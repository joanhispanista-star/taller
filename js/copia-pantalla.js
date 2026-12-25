// La pantalla de la copia de seguridad: guardar una o recuperar una. El trabajo lo hacen copia.js (armar el archivo, abrirlo y
// volverlo a meter) y copia-guardar.js (cómo sale del navegador); aquí, lo que se ve y lo que se dice.
//
// Guardarla son dos toques y no uno: el iPhone solo abre su menú si la persona ACABA de tocar, y armarla puede tardar. Y lo que
// la app no puede ver (dónde quedó el archivo, si ya subió) no lo afirma.
import { abrirAlmacen, detalleDelError, mensajeDelRegistro, mensajeParaLaPantalla } from './garaje.js';
import { abrirEscaneos } from './escaneos.js';
import { textoDeEntrega } from './trabajos.js';
import { abrirCopia, compararCopia, contarLoQueHay, hacerCopia, meterCopia, operacionesDeCopia } from './copia.js';
import { comoSeGuarda, esCelular, guardarArchivo } from './copia-guardar.js';
import { almacenDelNavegador, anotarCopia, comoVaLaCopia, haceCuanto, ultimaCopia } from './copia-aviso.js';

const n = (id) => document.getElementById(id);
const CELULAR = esCelular();
const APARATO = CELULAR ? 'teléfono' : 'computador';
const HACER = n('hacer').textContent;
const BUSCAR = n('buscar').textContent;
const GUARDARLA = n('guardarla').textContent;
const METERLA = 'Meterla en este ' + APARATO;

const local = almacenDelNavegador();
const telefono = { almacen: null, escaneos: null, local };

let hecha = null; // la copia recién armada: { archivo, creada, guardada }
let traida = null; // la que se escogió para recuperar: { copia, plan }

// ---------- Las palabras ----------

const SEIS = ['carros', 'fotos', 'gastos', 'recibos', 'locales', 'empleados'];
const NOMBRES = {
  carros: ['carro', 'carros'],
  fotos: ['foto', 'fotos'],
  gastos: ['gasto', 'gastos'],
  recibos: ['recibo', 'recibos'],
  locales: ['local', 'locales'],
  empleados: ['empleado', 'empleados'],
  escaneos: ['escaneo 3D', 'escaneos 3D'],
};
const cuantos = (k, [uno, varios]) => k + ' ' + (k === 1 ? uno : varios);
const nombrados = (cuentas, cuales) => cuales.filter((que) => cuentas[que]).map((que) => cuantos(cuentas[que], NOMBRES[que]));
const enLista = (partes) => partes.slice(0, -1).join(', ') + (partes.length > 1 ? ' y ' : '') + (partes.at(-1) || '');
const unoSolo = (partes) => partes.length === 1 && /^(1|el) /.test(partes[0]);
const entran = (partes) => (unoSolo(partes) ? 'Entra ' : 'Entran ') + enLista(partes);
const entraron = (partes) => (unoSolo(partes) ? 'Entró ' : 'Entraron ') + enLista(partes);
const conMayuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);
// Con espacios que no se parten: si no, en un celular «p. m.» cae solo en el otro renglón.
const fechaYHora = (iso) => textoDeEntrega(iso).replace(/ ([ap][.]) m[.]$/, '\u00a0$1\u00a0m.');
const peso = (bytes) => (bytes < 1e6 ? Math.max(1, Math.round(bytes / 1e3)) + ' KB' : (bytes / 1e6).toFixed(1).replace('.', ',') + ' MB');

// Hasta cuatro placas se dicen; si son más, las tres primeras y cuántas faltan.
const placasDe = (carros) => enLista(carros.length > 4 ? [...carros.slice(0, 3).map((c) => c.placa), carros.length - 3 + ' más'] : carros.map((c) => c.placa));

// Qué va a ver la persona cuando toque «Guardarla». Entre asteriscos, lo que tiene que buscar con los ojos.
const PASOS = {
  compartir: ['Se abre el menú de compartir. Toca *Guardar en Archivos*.', 'Escoge *iCloud Drive* y toca *Guardar*.'],
  escoger: [CELULAR ? 'Se abre la ventana de guardar. Toca las tres rayitas de arriba y escoge *Drive*.' : 'Se abre la ventana de guardar. Escoge tu *Drive*, tu *OneDrive* o una *memoria USB*.', 'Toca *Guardar*.'],
  descargar: CELULAR
    ? ['El archivo baja a *Descargas*, en este mismo celular.', 'Compártelo desde allá a tu *Drive* o a tu propio *WhatsApp*.']
    : ['El archivo baja a *Descargas*, en este mismo computador.', 'Pásalo a tu *Drive*, a tu *OneDrive* o a una *memoria USB*.'],
};
// Y qué se le dice cuando el aparato ya lo recibió: solo lo que se sabe.
const QUEDO = {
  compartir: ['bien', 'El teléfono ya la recibió', 'Mira una vez que esté donde la pusiste: desde aquí no se ve.'],
  escoger: ['bien', 'Quedó donde escogiste', 'Si fue en Drive, mira más tarde que ya haya subido.'],
  descargar: ['falta', 'Falta sacarla de este ' + APARATO, 'Quedó en «Descargas». Si se pierde, la copia se va con él.'],
};

// ---------- Lo que se pinta ----------

function nodo(etiqueta, ...dentro) {
  const x = document.createElement(etiqueta);
  x.append(...dentro);
  return x;
}
const conNegrilla = (texto) => texto.split('*').map((trozo, i) => (i % 2 ? nodo('b', trozo) : trozo));

// Un recuadro con raya: naranja si falta algo, verde si quedó. Sin título, se esconde.
function raya(id, tono = '', titulo = '', detalle = '') {
  n(id).hidden = !titulo;
  n(id).className = 'copia-raya ' + tono;
  n(id).replaceChildren(nodo('b', titulo), detalle);
}

const ponerCuentas = (id, cuentas) => n(id).replaceChildren(...SEIS.map((que) => nodo('div', nodo('b', String(cuentas[que])), NOMBRES[que][cuentas[que] === 1 ? 0 : 1])));

function mostrar(paso) {
  for (const id of ['inicio', 'armada', 'trae', 'hecho']) n(id).hidden = id !== paso;
  document.querySelector('main').scrollTop = 0;
  // Para quien oye la pantalla y no la ve: cambió, y este es el título de la nueva.
  n(paso).querySelector('h1').focus();
}

// Mientras trabaja no se puede tocar nada, y el botón va diciendo por dónde va.
async function trabajando(boton, alTerminarDice, hacer) {
  const botones = ['hacer', 'buscar', 'guardarla', 'meter', 'cancelar'].map(n);
  for (const b of botones) b.disabled = true;
  try {
    return await hacer((texto, van = 0, total = 0) => (boton.textContent = texto + (total ? ' ' + van + ' de ' + total : '')));
  } finally {
    boton.textContent = alTerminarDice;
    for (const b of botones) b.disabled = false;
  }
}

// ---------- 1. Guardar o recuperar ----------

async function pintarInicio() {
  const hay = await contarLoQueHay(telefono);
  const carros = await telefono.almacen.listar();
  const vacio = !Object.values(hay).some(Boolean);
  const ultima = ultimaCopia(local);

  if (ultima) {
    const tono = comoVaLaCopia({ ultima, carros, gastos: await telefono.almacen.listarGastos() }).pide ? 'falta' : 'bien';
    const cuando = fechaYHora(ultima);
    // «hoy» y «ayer» ya vienen en la fecha.
    const hace = haceCuanto(ultima);
    if (cuando.startsWith(hace)) raya('ultima', tono, 'Última copia: ' + cuando);
    else raya('ultima', tono, 'Última copia: ' + hace, cuando);
  } else {
    raya('ultima', 'falta', vacio ? '' : 'Todavía no has guardado ninguna', 'Si se pierde este ' + APARATO + ', se pierde todo.');
  }
  ponerCuentas('cuentas', hay);
  const ademas = nombrados(hay, ['escaneos']);
  if (hay.sinPlaca) ademas.push('el carro sin placa que está a medias');
  n('tambien').textContent = 'Y también ' + enLista(ademas) + '.';
  n('tambien').hidden = !ademas.length;
  n('hacer-nota').textContent = (vacio ? 'Todavía no hay nada que guardar.' : 'Todo en un solo archivo.') + (carros.some((c) => c.demo) ? ' La demostración no entra.' : '');
  n('cuentas').hidden = vacio;
  n('hacer').hidden = vacio;
  // Con el teléfono vacío, a lo que se viene es a recuperar: va de primero y con el botón grande.
  n('cajas').append(n(vacio ? 'guardar' : 'recuperar'));
  n('buscar').classList.toggle('linea', !vacio);
  n('cajas').hidden = false;
}

n('hacer').addEventListener('click', () =>
  trabajando(n('hacer'), HACER, async (dice) => {
    raya('aviso');
    try {
      dice('Haciendo la copia…');
      const { archivo, perdidas } = await hacerCopia({ ...telefono, avanza: (van, total) => dice('Haciendo la copia…', van, total) });
      // Se vuelve a abrir como se abriría el día que haga falta: una copia que no abre es peor que no tener ninguna.
      dice('Revisando que quedó bien…');
      const copia = await abrirCopia(archivo);
      hecha = { archivo, creada: copia.creada, guardada: false };
      pintarLista(copia.resumen, perdidas);
      mostrar('armada');
    } catch (e) {
      raya('aviso', 'falta', 'No se pudo hacer la copia', e.name === 'CopiaMala' ? 'Quedó incompleta. Vuelve a intentarlo.' : mensajeParaLaPantalla(e, 'Vuelve a intentarlo. Dato para revisar: ' + detalleDelError(e)));
    }
  }),
);

// ---------- 2. Sacarla de aquí ----------

function pintarLista(resumen, perdidas) {
  const { archivo } = hecha;
  const como = comoSeGuarda(archivo);
  n('archivo-nombre').textContent = archivo.name;
  n('archivo-detalle').textContent = peso(archivo.size) + ' · ' + enLista(nombrados(resumen, SEIS).slice(0, 3));
  if (perdidas === 1) raya('perdidas', 'falta', '1 imagen no entró', 'Está dañada y este teléfono ya no la puede leer. Lo demás sí va.');
  else raya('perdidas', 'falta', perdidas ? perdidas + ' imágenes no entraron' : '', 'Están dañadas y este teléfono ya no las puede leer. Lo demás sí va.');
  raya('resultado');
  raya('fuera', 'falta', 'Que no quede solo en este ' + APARATO, 'Si se pierde o se daña, la copia se va con él.' + (como === 'compartir' ? ' También puedes mandártela a tu propio WhatsApp.' : ''));
  n('pasos').replaceChildren(...PASOS[como].map((paso) => nodo('li', ...conNegrilla(paso))));
  n('pasos').hidden = false;
  n('volver-armada').hidden = true;
  n('guardarla').textContent = GUARDARLA;
  n('guardarla').classList.remove('linea');
}

n('guardarla').addEventListener('click', () => {
  const boton = n('guardarla');
  const como = comoSeGuarda(hecha.archivo);
  // Directo desde el toque, sin esperar nada antes: si no, el iPhone no abre el menú.
  const guardando = guardarArchivo(hecha.archivo);
  boton.disabled = true;
  return guardando
    .then(
      (quedo) => {
        if (!quedo && !hecha.guardada) raya('resultado', 'falta', 'Todavía no está guardada', 'Cerraste la ventana antes de escoger dónde. Toca «' + GUARDARLA + '» otra vez.');
        if (!quedo) return;
        hecha.guardada = true;
        anotarCopia(local, hecha.creada);
        raya('resultado', ...QUEDO[como]);
        raya('fuera');
        n('pasos').hidden = como !== 'descargar';
        n('volver-armada').hidden = false;
        boton.textContent = 'Guardarla en otro sitio';
        boton.classList.add('linea');
      },
      (e) => raya('resultado', 'falta', 'No se pudo guardar', mensajeParaLaPantalla(e, 'Toca «' + boton.textContent + '» otra vez.')),
    )
    .finally(() => {
      boton.disabled = false;
    });
});

// ---------- 3. Qué trae y qué va a pasar ----------

// Un renglón por cada cosa que va a pasar: [signo, lo que resalta, lo demás].
function loQueVaAPasar(copia, plan) {
  const { entran: nuevos, cambian, seQuedan } = plan.carros;
  const iguales = copia.carros.length - nuevos.length - cambian.length - seQuedan.length;
  const deNuevos = new Set(nuevos.map((c) => c.placa));
  const conNuevos = plan.fotos.filter((f) => deNuevos.has(f.placa)).length;
  const sueltas = plan.fotos.length - conNuevos;
  const sus = conNuevos === 0 ? '' : ', con ' + (conNuevos > 1 ? 'sus ' + conNuevos + ' fotos' : nuevos.length > 1 ? '1 foto' : 'su foto');
  const que = [];

  if (plan.nada) que.push(['✓', 'Ya está todo aquí.', ' No hay nada que meter.']);
  if (nuevos.length === 1) que.push(['＋', 'Entra 1 carro', ' que aquí no está: ' + nuevos[0].placa + sus + '.']);
  if (nuevos.length > 1) que.push(['＋', 'Entran ' + nuevos.length + ' carros', ' que aquí no están' + sus + '.']);
  if (cambian.length === 1) que.push(['↻', cambian[0].placa + ' cambia:', ' en la copia está más nuevo.']);
  if (cambian.length > 1) que.push(['↻', 'Cambian ' + cambian.length + ' carros', ' (' + placasDe(cambian) + '): en la copia están más nuevos.']);
  if (seQuedan.length === 1) que.push(['=', seQuedan[0].placa + ' se queda como está:', ' aquí está más nuevo.']);
  if (seQuedan.length > 1) que.push(['=', seQuedan.length + ' carros se quedan como están', ' (' + placasDe(seQuedan) + '): aquí están más nuevos.']);
  if (iguales && !plan.nada) que.push(['=', iguales === 1 ? '1 carro ya está igual.' : iguales + ' carros ya están iguales.', '']);
  if (sueltas) que.push(['＋', entran([cuantos(sueltas, NOMBRES.fotos)]), sueltas === 1 ? ' de un carro que ya está aquí.' : ' de carros que ya están aquí.']);

  const cuentas = { gastos: plan.gastos.length, locales: plan.locales.length, empleados: plan.empleados.length, escaneos: plan.escaneos.length };
  const otros = nombrados(cuentas, ['gastos', 'locales', 'empleados']);
  if (otros.length) que.push(['＋', entran(otros) + '.', '']);
  if (cuentas.escaneos) que.push(['＋', entran(nombrados(cuentas, ['escaneos'])) + '.', '']);
  if (plan.taller) que.push(['＋', 'El letrero dirá', ' «' + copia.taller + '».']);
  if (plan.sinPlaca === 'entra') que.push(['＋', 'Entra el carro sin placa', ' que estaba a medias.']);
  if (plan.sinPlaca === 'se-queda') que.push(['=', 'El carro sin placa de la copia no entra:', ' aquí ya hay otro a medias.']);
  if (plan.distintos === 1) que.push(['=', '1 empleado, gasto o local', ' dice algo distinto en la copia: se queda como está aquí.']);
  if (plan.distintos > 1) que.push(['=', plan.distintos + ' empleados, gastos o locales', ' dicen algo distinto en la copia: se quedan como están aquí.']);
  if (!plan.nada) que.push(['✓', 'No se borra ningún carro, foto ni gasto.', '']);
  return que;
}

function pintarTraida() {
  const { copia, plan } = traida;
  const cuando = fechaYHora(copia.creada);
  n('trae-cuando').textContent = 'Copia ' + (copia.taller ? 'de ' + copia.taller + ', ' : '') + 'hecha ' + (/^(hoy|ayer|mañana)/.test(cuando) ? '' : 'el ') + cuando;
  ponerCuentas('trae-cuentas', copia.resumen);
  n('que').replaceChildren(
    ...loQueVaAPasar(copia, plan).map(([signo, fuerte, resto]) => {
      const li = nodo('li', nodo('b', fuerte), resto);
      li.dataset.s = signo;
      return li;
    }),
  );
  raya('meter-aviso');
  n('meter').textContent = METERLA;
  n('meter').hidden = plan.nada;
  n('cancelar').textContent = plan.nada ? 'Volver' : 'Cancelar';
}

n('buscar').addEventListener('click', () => {
  // Sin esto, escoger otra vez el mismo archivo no avisa.
  n('archivo').value = '';
  n('archivo').click();
});

n('archivo').addEventListener('change', () => {
  const [archivo] = n('archivo').files;
  if (!archivo) return null;
  return trabajando(n('buscar'), BUSCAR, async (dice) => {
    raya('buscar-aviso');
    try {
      dice('Revisando el archivo…');
      const copia = await abrirCopia(archivo, { avanza: (van, total) => dice('Revisando el archivo…', van, total) });
      traida = { copia, plan: await compararCopia(copia, telefono) };
      pintarTraida();
      mostrar('trae');
    } catch (e) {
      raya('buscar-aviso', 'falta', 'No se pudo abrir', mensajeParaLaPantalla(e, 'Búscalo otra vez. Si está en iCloud o en Drive, espera a que termine de bajar. Dato para revisar: ' + detalleDelError(e)));
    }
  });
});

n('cancelar').addEventListener('click', async () => {
  traida = null;
  await pintarInicio();
  mostrar('inicio');
});

// ---------- 4. Meterla ----------

// La copia que se acaba de meter vale como la última de este teléfono solo si todo lo que hay aquí está en ella.
async function anotarSiEstaTodo({ copia, plan }) {
  const hay = await contarLoQueHay(telefono);
  const ganoLoDeAqui = plan.carros.seQuedan.length > 0 || plan.distintos > 0 || plan.sinPlaca === 'se-queda';
  if (!ganoLoDeAqui && Object.keys(hay).every((que) => hay[que] === copia.resumen[que])) anotarCopia(local, copia.creada);
}

function pintarHecho(plan, hecho) {
  const cambian = plan.carros.cambian.length;
  const partes = nombrados({ ...hecho, carros: plan.carros.entran.length }, [...SEIS, 'escaneos']);
  if (plan.taller) partes.push('el nombre del taller');
  if (hecho.sinPlaca) partes.push('el carro sin placa');
  const frases = [];
  if (partes.length) frases.push(entraron(partes) + '.');
  if (cambian) frases.push(cambian === 1 ? 'Cambió 1 carro.' : 'Cambiaron ' + cambian + ' carros.');
  n('hecho-detalle').textContent = frases.join(' ');
}

n('meter').addEventListener('click', async () => {
  const hecho = await trabajando(n('meter'), METERLA, async (dice) => {
    raya('meter-aviso');
    try {
      dice('Metiendo…');
      return await meterCopia(traida.copia, traida.plan, { ...telefono, avanza: (van, total) => dice('Metiendo…', van, total) });
    } catch (e) {
      raya('meter-aviso', 'falta', 'No se metió nada', conMayuscula(mensajeDelRegistro(e, 'vuelve a intentarlo')));
      return null;
    }
  });
  if (!hecho) return;
  pintarHecho(traida.plan, hecho);
  mostrar('hecho');
  await anotarSiEstaTodo(traida).catch((e) => console.warn('No se pudo anotar la copia:', e));
});

// ---------- Al abrir ----------

async function arrancar() {
  for (const x of document.querySelectorAll('.aparato')) x.textContent = APARATO;
  try {
    telefono.almacen = await abrirAlmacen({ mas: operacionesDeCopia });
    telefono.escaneos = await abrirEscaneos();
    await pintarInicio();
  } catch (e) {
    raya('aviso', 'falta', 'No se pudo abrir lo guardado', 'Cierra la app y vuelve a abrirla. Dato para revisar: ' + detalleDelError(e));
  }
}

// Gancho para las pruebas automáticas.
window.__copia = { listo: arrancar() };
