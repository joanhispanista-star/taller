// La pantalla Garaje: todos los carros del registro, la puerta por placa y
// la puerta con foto (la app propone qué carro es, de qué color y qué
// carrocería; la persona confirma).
//
// Esta pantalla no sabe de Three.js: lee el registro (garaje.js), pinta
// filas y manda al visor con ?placa=. El reconocedor (reconocer.js, con su
// motor de 28 MB y su modelo de 89 MB) se carga solo cuando alguien toca
// "Nuevo carro con foto": el Garaje tiene que abrir al instante.
import { CLAVE_GUARDADO, formatearPlaca, normalizarPlaca } from './estado.js';
import { PIEZA_CARRO, abrirAlmacen, crearCarro, deserializarCarro, detalleDelError, faltaFotoDeVerdad, fechaCorta, mensajeDelRegistro, mensajeParaLaPantalla, nombreCompletoDelCarro, resumen, serializarCarro } from './garaje.js';
import { CARROCERIAS, normalizarCarroceria } from './carrocerias.js';
import { catalogoOrdenado, datosDeEntrada, entradaEscrita, entradaExacta, familiaDe, marcaDelCatalogo, mejorDeFamilia, nombreDeLinea } from './catalogo.js';
import { colorDeFoto, nombreDeColor } from './color-foto.js';
import { reducirFoto } from './fotos.js';
import { PREGUNTA_AL_PONER_AL_DIA, PREGUNTA_AL_QUITAR, actualizarLaDemostracion, cargarDemo, estadoDemo, ofertaDeLaDemo, quitarLaDemostracion } from './demo.js';
import { GRUPOS, enlaceDelCarro, faltaEntregarlo, fechaDeEntrada, grupoInicial, huellaDeTrabajos, loDeMecanica, partirTrabajos, quienTrabaja, textoDeGrupoVacio, textoDeLosDeAntes } from './trabajos.js';
import { pesos } from './tablero.js';
import { almacenDelNavegador, comoVaLaCopia, ultimaCopia } from './copia-aviso.js';
import { logoQueQueda, puntoEnFoto } from './logo.js';
import { zonaDelLogo } from './placa-foto.js';
import { versionInstalada } from './instalable.js';
import { colorElegido, colorQueSeVe, hexDeColor, miniaturaDelCarro, modeloQueLeToca } from './modelos-catalogo.js';

const ui = {
  demo: document.getElementById('demo'),
  demoTexto: document.getElementById('demo-texto'),
  demoBoton: document.getElementById('demo-boton'),
  demoQuitar: document.getElementById('demo-quitar'),
  formulario: document.getElementById('registro'),
  placa: document.getElementById('placa'),
  marca: document.getElementById('marca'),
  lista: document.getElementById('carros'),
  vacio: document.getElementById('vacio'),
  // Pendientes · En curso · Hechos: cada botón con su cuenta de carros.
  grupos: document.getElementById('grupos'),
  botonesDeGrupo: GRUPOS.map((g) => ({ id: g.id, boton: document.getElementById('grupo-' + g.id), cuantos: document.getElementById('cuantos-' + g.id) })),
  grupoVacio: document.getElementById('grupo-vacio'),
  hechosAntes: document.getElementById('hechos-antes'),
  hechosAntesTexto: document.getElementById('hechos-antes-texto'),
  borrador: document.getElementById('borrador'),
  // La copia de seguridad: la franja que la pide y la fila que está siempre.
  pideCopia: document.getElementById('pide-copia'),
  pideCopiaTitulo: document.getElementById('pide-copia-titulo'),
  pideCopiaDetalle: document.getElementById('pide-copia-detalle'),
  filaCopiaDetalle: document.getElementById('fila-copia-detalle'),
  aviso: document.getElementById('aviso'),
  nuevoConFoto: document.getElementById('nuevo-con-foto'),
  fotoCarro: document.getElementById('foto-carro'),
  ficha: {
    dialogo: document.getElementById('ficha-nueva'),
    foto: document.getElementById('ficha-foto'),
    marco: document.getElementById('ficha-foto-marco'),
    toque: document.getElementById('ficha-toque'),
    pistaLogo: document.getElementById('ficha-pista-logo'),
    marcaTexto: document.getElementById('ficha-marca-texto'),
    marcas: document.getElementById('ficha-marcas'),
    fotoLogo: document.getElementById('ficha-foto-logo'),
    archivoLogo: document.getElementById('foto-logo'),
    ayuda: document.getElementById('ficha-ayuda'),
    placaNota: document.getElementById('ficha-placa-nota'),
    detalle: document.getElementById('ficha-detalle'),
    detalleTexto: document.getElementById('ficha-detalle-texto'),
    copiarDetalle: document.getElementById('ficha-copiar-detalle'),
    progreso: document.getElementById('ficha-progreso'),
    estado: document.getElementById('ficha-estado'),
    placa: document.getElementById('ficha-placa'),
    color: document.getElementById('ficha-color'),
    colorNombre: document.getElementById('ficha-color-nombre'),
    ayuda: document.getElementById('ficha-ayuda'),
    sugerencias: document.getElementById('ficha-sugerencias'),
    linea: document.getElementById('ficha-linea'),
    version: document.getElementById('ficha-version'),
    lineas: document.getElementById('lineas-catalogo'),
    carrocerias: document.getElementById('ficha-carrocerias'),
    cancelar: document.querySelector('#ficha-nueva [data-accion="cancelar"]'),
    seguir: document.querySelector('#ficha-nueva [data-accion="seguir"]'),
    // El segundo paso: ¿qué se le va a hacer?
    datos: document.getElementById('ficha-datos'),
    oficio: document.getElementById('ficha-oficio'),
    corregir: document.getElementById('ficha-corregir'),
    resumenCarro: document.getElementById('ficha-resumen-carro'),
    resumenPlaca: document.getElementById('ficha-resumen-placa'),
    mecanica: document.querySelector('#ficha-nueva [data-accion="mecanica"]'),
    abrir: document.querySelector('#ficha-nueva [data-accion="abrir"]'),
    avisoOficio: document.getElementById('ficha-oficio-aviso'),
  },
};

let almacen = null;

function avisar(texto) {
  ui.aviso.textContent = texto;
  ui.aviso.hidden = !texto;
}

function enlaceAlVisor(placa) {
  return 'index.html?placa=' + encodeURIComponent(placa);
}

// El registro no responde ni reconectando (en un iPhone pasa, y a veces solo se arregla
// reiniciándolo). El 3D es lo que la persona vino a ver: el carro se deja como borrador, que es de
// donde lee el visor cuando no hay registro, y el visor dice lo que pasó. Da false si tampoco hay
// dónde dejar el borrador (ventana de incógnito).
function dejarBorrador(placa, datos) {
  try {
    localStorage.setItem(CLAVE_GUARDADO, serializarCarro(crearCarro({ ...datos, placa })));
    return true;
  } catch {
    return false;
  }
}

// ---------- La lista ----------

// El borrador del visor (un carro sin placa, en localStorage) no está en el
// registro, pero existe: si tiene piezas marcadas se le dice al dueño, para
// que no crea que se perdieron al venir al Garaje.
function leerBorrador() {
  try {
    return deserializarCarro(localStorage.getItem(CLAVE_GUARDADO));
  } catch {
    return null;
  }
}

function pintarBorrador() {
  const borrador = leerBorrador();
  const cuantas = borrador && !borrador.placa ? Object.keys(borrador.piezas).length : 0;
  ui.borrador.hidden = cuantas === 0;
  if (cuantas) {
    ui.borrador.querySelector('span').textContent =
      'Hay un carro sin placa con ' + (cuantas === 1 ? '1 pieza marcada' : cuantas + ' piezas marcadas') + '.';
  }
}

function cuenta(estado, n, singular, plural) {
  const s = document.createElement('span');
  s.className = 'cuenta estado-' + estado + (n === 0 ? ' vacia' : '');
  s.textContent = n + ' ' + (n === 1 ? singular : plural);
  return s;
}

let urlsPortadas = [];
const comoPorPlaca = new Map(); // el renglón "3D de verdad / carrocería de referencia" de cada fila, para cuando llegue lo de los escaneos

function fila(carro, empleados = []) {
  const item = document.createElement('li');

  const enlace = document.createElement('a');
  enlace.className = 'carro';
  enlace.href = enlaceDelCarro(carro);

  // La foto del carro, si la hay (la de "Nuevo carro con foto", o la que sacó la app de su propio escaneo). Si no, y su
  // línea trae modelo (la Captiva), la miniatura del modelo, que es lo que se ve al abrirlo: un cuadro café al lado de
  // "Captiva" no decía nada. Y si tampoco, un cuadro con su color. La foto de verdad siempre manda: llega después, del
  // registro, y reemplaza lo que haya.
  const portada = document.createElement('div');
  portada.className = 'carro-portada';
  const color = colorQueSeVe(carro);
  const miniatura = miniaturaDelCarro(carro);
  if (miniatura) {
    const imagen = document.createElement('img');
    imagen.src = miniatura;
    imagen.alt = '';
    portada.append(imagen);
    // La miniatura está en el color del modelo (café). Con otro color elegido, el 3D sale en ese color y la miniatura no:
    // un punto con el color de verdad, para que la foto no diga otro color que el renglón de al lado.
    const elegido = colorElegido(carro);
    if (elegido && elegido.toLowerCase() !== hexDeColor(modeloQueLeToca(carro).colorFoto)) {
      const punto = document.createElement('b');
      punto.className = 'portada-color';
      punto.style.background = elegido;
      portada.append(punto);
    }
  } else if (color) {
    portada.style.background = color;
  }
  if (almacen) {
    almacen.portada(carro.placa).then((foto) => {
      if (!foto) return;
      const imagen = document.createElement('img');
      const url = URL.createObjectURL(foto.miniatura || foto.foto);
      urlsPortadas.push(url);
      imagen.src = url;
      imagen.alt = '';
      portada.replaceChildren(imagen);
    });
  }

  const placa = document.createElement('strong');
  placa.textContent = carro.placa;
  if (carro.demo) {
    const insignia = document.createElement('small');
    insignia.className = 'insignia-demo';
    insignia.textContent = 'demo';
    placa.append(' ', insignia);
  }
  const fecha = document.createElement('time');
  // Un carro entregado muestra su fecha de entrega. Uno que sigue en el taller, el día en que entró: hasta el
  // 5-dic-2026 mostraba el último toque, que no dice cuál lleva más tiempo esperando.
  fecha.dateTime = carro.entregado || carro.creado;
  fecha.textContent = carro.entregado ? 'entregado ' + fechaCorta(carro.entregado) : fechaDeEntrada(carro);

  const descripcion = document.createElement('span');
  descripcion.className = 'carro-marca';
  const partes = [nombreCompletoDelCarro(carro) || 'Sin datos todavía'];
  if (carro.carroceria) partes.push(CARROCERIAS[normalizarCarroceria(carro.carroceria)].nombre);
  if (color) partes.push(nombreDeColor(color));
  descripcion.textContent = partes.join(' · ');

  const cuentas = document.createElement('div');
  cuentas.className = 'cuentas';
  const r = resumen(carro);
  // Lo de mecánica, si entró por ahí: qué se le hace, cuánto vale y para cuándo (trabajos.js).
  const mecanica = loDeMecanica(carro);
  if (mecanica) {
    for (const [clase, texto] of [['trabajo-mecanico' + (mecanica.falta ? ' falta' : ''), mecanica.trabajo], ['cuenta-latoneria', mecanica.valor], ['cuenta-latoneria', mecanica.entrega]]) {
      if (!texto) continue;
      const dato = document.createElement('span');
      dato.className = 'cuenta ' + clase;
      dato.textContent = texto;
      cuentas.append(dato);
    }
  }
  if (r.total === 0) {
    if (!mecanica) cuentas.textContent = 'Sin piezas marcadas';
  } else {
    cuentas.append(
      cuenta('pendiente', r.pendientes, 'pendiente', 'pendientes'),
      cuenta('en-proceso', r.enProceso, 'en proceso', 'en proceso'),
      cuenta('terminada', r.terminadas, 'terminada', 'terminadas'),
    );
    if (r.latoneria > 0) {
      const l = document.createElement('span');
      l.className = 'cuenta cuenta-latoneria';
      l.textContent = r.latoneria + ' con latonería';
      cuentas.append(l);
    }
  }
  if (carro.entregado) {
    const cobro = document.createElement('span');
    cobro.className = 'cuenta cuenta-latoneria';
    cobro.textContent = carro.cobro ? 'cobrado ' + pesos(carro.cobro) : 'entregado sin cobro anotado';
    cuentas.append(cobro);
  }
  if (faltaEntregarlo(carro)) {
    const listo = document.createElement('span');
    listo.className = 'cuenta cuenta-latoneria listo';
    listo.textContent = 'todo terminado, falta entregarlo';
    cuentas.append(listo);
  }

  // Quién lo pinta y cuántas piezas no tienen a nadie (trabajos.js): los nombres van en claro y lo que falta, en el
  // naranja de «pendiente». Si no hay nada que decir queda vacío, y vacío no ocupa renglón.
  const quien = document.createElement('span');
  quien.className = 'quien';
  for (const parte of quienTrabaja(carro, empleados).partes) {
    if (parte.tipo === 'texto') {
      quien.append(parte.texto);
      continue;
    }
    const trozo = document.createElement(parte.tipo === 'nombre' ? 'b' : 'span');
    if (parte.tipo === 'falta') trozo.className = 'falta';
    trozo.textContent = parte.texto;
    quien.append(trozo);
  }

  // Cómo sale al abrirlo: en 3D de verdad (el modelo de su línea), con su propio escaneo, o con la carrocería de referencia.
  // Joan pidió carros "reales, no carritos de juguete", y de la demostración solo DEM006 tiene modelo: sin esto, 5 de 6 filas
  // prometían lo mismo y abrían la carrocería de cajas (revisión del 9-nov). El escaneo vive en otra base y llega después
  // (marcarComoSeVe); hasta saberlo, un carro sin modelo no dice nada.
  const como = document.createElement('span');
  como.className = 'carro-3d';
  comoPorPlaca.set(carro.placa, como);
  if (modeloQueLeToca(carro)) {
    como.textContent = '3D de verdad';
    como.className = 'carro-3d de-verdad';
  }

  enlace.append(portada, placa, fecha, descripcion, cuentas, quien, como);

  const borrar = document.createElement('button');
  borrar.type = 'button';
  borrar.className = 'borrar';
  borrar.textContent = '×';
  borrar.setAttribute('aria-label', 'Borrar el carro ' + carro.placa);
  borrar.title = 'Borrar el carro ' + carro.placa;
  borrar.addEventListener('click', () => borrarCarro(carro.placa));

  item.append(enlace, borrar);
  return item;
}

// ---------- Los tres grupos: Pendientes, En curso y Hechos ----------

// El grupo que se ve. Se decide al abrir (grupoInicial, en trabajos.js) y de ahí en adelante solo lo cambia la persona:
// borrar un carro o cargar la demostración no la sacan de donde está.
let grupoALaVista = null;
const CLAVE_GRUPO = 'taller-pintura:grupo';

// Lo que la persona escogió la última vez, mientras dure la pestaña del navegador. Sin almacenamiento (una ventana de
// incógnito estricta) no se recuerda, y la pantalla abre donde le toca.
function grupoRecordado() {
  try {
    return JSON.parse(sessionStorage.getItem(CLAVE_GRUPO));
  } catch {
    return null;
  }
}

function recordarGrupo(grupo, carros) {
  try {
    sessionStorage.setItem(CLAVE_GRUPO, JSON.stringify({ grupo, huella: huellaDeTrabajos(carros) }));
  } catch {
    // La próxima vez abre donde le toca.
  }
}

function pintarGrupos(partes, hayCarros) {
  // Sin ningún carro, tres botones en cero no dicen nada: lo que se lee es «Todavía no hay carros».
  ui.grupos.hidden = !hayCarros;
  for (const g of ui.botonesDeGrupo) {
    g.cuantos.textContent = String(partes[g.id].length);
    g.boton.setAttribute('aria-pressed', String(g.id === grupoALaVista));
  }
  ui.grupoVacio.textContent = textoDeGrupoVacio(grupoALaVista, partes);
  ui.grupoVacio.hidden = !hayCarros || partes[grupoALaVista].length > 0;
  // Hechos lista los entregados de las últimas semanas; si hay más viejos, se dice cuántos y dónde están.
  const antes = grupoALaVista === 'hechos' ? textoDeLosDeAntes(partes) : '';
  ui.hechosAntesTexto.textContent = antes;
  ui.hechosAntes.hidden = !antes;
}

for (const g of ui.botonesDeGrupo) {
  g.boton.addEventListener('click', async () => {
    grupoALaVista = g.id;
    try {
      if (almacen) recordarGrupo(g.id, await almacen.listar());
      await pintar();
    } catch (e) {
      avisar('No se pudo: ' + mensajeParaLaPantalla(e, 'vuelve a intentarlo.'));
    }
  });
}

async function pintar() {
  pintarBorrador();
  if (!almacen) return;
  for (const url of urlsPortadas) URL.revokeObjectURL(url);
  urlsPortadas = [];
  const carros = await almacen.listar();
  const empleados = await almacen.listarEmpleados();
  ui.vacio.hidden = carros.length > 0;
  comoPorPlaca.clear();
  const partes = partirTrabajos(carros);
  if (!grupoALaVista) grupoALaVista = grupoInicial(carros, grupoRecordado());
  pintarGrupos(partes, carros.length > 0);
  const lista = partes[grupoALaVista];
  ui.lista.replaceChildren(...lista.map((carro) => fila(carro, empleados)));
  marcarComoSeVe(lista);
  await pintarCopia(carros);
  await pintarDemo();
}

async function pintarCopia(carros) {
  const { fila, pide } = comoVaLaCopia({ ultima: ultimaCopia(almacenDelNavegador()), carros, gastos: await almacen.listarGastos() });
  ui.filaCopiaDetalle.textContent = fila;
  ui.pideCopiaTitulo.textContent = pide ? pide.titulo : '';
  ui.pideCopiaDetalle.textContent = pide ? pide.detalle : '';
  ui.pideCopia.hidden = !pide;
}

// Se volvió con «atrás» a esta página tal como el navegador la tenía guardada: lo que se le marcó al carro no está en
// la lista, y el carro pudo cambiar de grupo. Se pinta otra vez y el grupo se decide de nuevo.
if (typeof window.addEventListener === 'function') {
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    grupoALaVista = null;
    pintar().catch(() => {});
  });
}

// Lo que no se sabe sin la base de los escaneos: si el carro tiene el suyo, que manda sobre el modelo de la línea
// (escaneo-pantalla.js). Si esa base no contesta en 3 s, los carros sin modelo se quedan sin decir nada: no se sabe.
async function marcarComoSeVe(lista) {
  let escaneos = null;
  let placas;
  try {
    escaneos = await Promise.race([import('./escaneos.js').then((m) => m.abrirEscaneos()), new Promise((_, no) => setTimeout(() => no(new Error('tarde')), 3000))]);
    placas = new Set(await escaneos.placas());
  } catch {
    return;
  } finally {
    if (escaneos) escaneos.cerrar();
  }
  for (const carro of lista) {
    const como = comoPorPlaca.get(carro.placa);
    if (!como) continue;
    if (placas.has(carro.placa)) {
      como.textContent = 'Con su propio escaneo';
      como.className = 'carro-3d de-verdad';
    } else if (!modeloQueLeToca(carro)) {
      como.textContent = 'Carrocería de referencia';
    }
  }
}

// ---------- Demostración ----------

// Se ofrece siempre, también debajo de carros reales: lo decidió Joan el 15-oct ("ya tiene su Captiva y aun así quiere ver
// los carros demo al lado") y lo volvió a pedir el 9-nov. Del 5 al 9-nov solo salía con el Garaje vacío, por una revisión
// (db72438), y con su JPX248 en el teléfono no veía nada distinto. El texto dice cuáles salen en 3D de verdad (ofertaDeLaDemo).
async function pintarDemo() {
  const oferta = ofertaDeLaDemo(await estadoDemo(almacen));
  ui.demoTexto.textContent = oferta.texto;
  ui.demoBoton.textContent = oferta.boton;
  ui.demoBoton.dataset.accion = oferta.accion;
  ui.demoQuitar.hidden = !oferta.quitarAparte;
  ui.demo.hidden = false;
}

async function demoHacer(accion, boton) {
  if (!almacen) return;
  boton.disabled = true;
  try {
    if (accion === 'quitar') {
      if (!confirm(PREGUNTA_AL_QUITAR)) return;
      await quitarLaDemostracion(almacen);
    } else if (accion === 'actualizar') {
      // La que hay es de otra semana o de una versión anterior (demo.js, `deAntes`): se cambia entera.
      if (!confirm(PREGUNTA_AL_PONER_AL_DIA)) return;
      await actualizarLaDemostracion(almacen);
    } else {
      await cargarDemo(almacen);
    }
    await pintar();
  } catch (e) {
    avisar('No se pudo: ' + mensajeParaLaPantalla(e, 'vuelve a intentarlo.'));
  } finally {
    boton.disabled = false;
  }
}

ui.demoBoton.addEventListener('click', () => demoHacer(ui.demoBoton.dataset.accion, ui.demoBoton));
ui.demoQuitar.addEventListener('click', () => demoHacer('quitar', ui.demoQuitar));

async function borrarCarro(placa) {
  if (!confirm('¿Borrar el carro ' + placa + ' con sus piezas y sus fotos? No se puede deshacer.')) return;
  try {
    await almacen.borrar(placa);
    // Su escaneo (vive en otra base, escaneos.js) se va con él. Si falla,
    // el carro ya se borró: un escaneo huérfano solo ocupa espacio.
    import('./escaneos.js')
      .then(({ abrirEscaneos }) => abrirEscaneos())
      .then((escaneos) => escaneos.borrar(placa))
      .catch(() => {});
    // Si el visor tenía ese carro abierto, su borrador lo volvería a crear
    // al entrar: se limpia también.
    const borrador = leerBorrador();
    if (borrador && borrador.placa === placa) localStorage.removeItem(CLAVE_GUARDADO);
    await pintar();
  } catch (e) {
    avisar('No se pudo borrar: ' + mensajeParaLaPantalla(e, 'vuelve a intentarlo.'));
  }
}

// ---------- Por placa ----------

ui.formulario.addEventListener('submit', async (e) => {
  e.preventDefault();
  const placa = normalizarPlaca(ui.placa.value);
  ui.placa.value = placa;
  if (!placa) {
    ui.placa.focus();
    return;
  }
  // Sin registro (navegador sin IndexedDB) el visor igual abre la placa
  // como borrador.
  if (!almacen) {
    location.href = enlaceAlVisor(placa);
    return;
  }
  try {
    // Si lo escrito es una línea del catálogo (el campo la sugiere), se guarda como tal, con su carrocería y sus medidas: como marca
    // suelta, el carro salía sin carrocería y la hoja llamaba «Baúl» a la compuerta de una camioneta.
    const delCatalogo = entradaExacta(ui.marca.value);
    const { carro } = await almacen.abrirOCrear(placa, delCatalogo ? datosDeEntrada(delCatalogo) : ui.marca.value);
    location.href = enlaceAlVisor(carro.placa);
  } catch (error) {
    console.warn(error);
    if (dejarBorrador(placa, { marca: ui.marca.value })) location.href = enlaceAlVisor(placa);
    else avisar('No se pudo abrir el carro: ' + mensajeDelRegistro(error, 'vuelve a intentarlo'));
  }
});

// ---------- Con foto ----------

// Lo que la persona va confirmando en la ficha. La regla de la casa: lo
// hecho a mano manda sobre lo que la app propone. Por eso cada dato lleva
// de dónde salió: `lineaPor` y `carroceriaPor` son 'mano' (tocó o escribió)
// o 'app' (propuesta automática) o ''; `marcaPor` es 'logo' (tocó el
// emblema y se reconoció), 'mano' (la eligió o la escribió) o ''.
// `marcasLineas` son las marcas del catálogo cuyas líneas se proponen
// (vacío = todas). La app solo elige sola donde la persona no ha elegido,
// y solo reemplaza lo que ella misma propuso.
let ficha = null;
let urlFicha = '';
let reconocedor = null; // el módulo, importado la primera vez que hace falta

// El reconocedor se importa aquí y no arriba: su motor pesa 28 MB y solo
// hace falta cuando hay una foto.
function cargarReconocedor() {
  if (!reconocedor) reconocedor = import('./reconocer.js');
  return reconocedor;
}

function estadoFicha(texto, porcentaje) {
  ui.ficha.estado.textContent = texto;
  ui.ficha.estado.hidden = !texto;
  if (typeof porcentaje === 'number') ui.ficha.progreso.style.width = Math.max(0, Math.min(100, porcentaje)) + '%';
}

// ---- Qué vio la app en la foto ----

// Cada paso del reconocimiento deja una línea (con el segundo en que
// pasó): qué placa vio y dónde, qué logo y con cuánto, qué leyó, qué
// falló. Es lo que Joan copia y manda cuando "no reconoció": sin esto no
// hay forma de saber desde lejos si falló la placa, el logo o la versión.
function anotar(texto) {
  if (!ficha) return;
  const s = ((performance.now() - ficha.abiertaEn) / 1000).toFixed(1).padStart(5);
  ficha.detalle.push(s + ' s  ' + texto);
  ui.ficha.detalleTexto.textContent = ficha.detalle.join('\n');
}

// Las tres marcas que más votó un logo, como texto: "Chevrolet 40 %, Hyundai 12 %, Kia 8 %".
function votosDeLogo(r) {
  return r.marcas.slice(0, 3).map((m) => m.nombre + ' ' + Math.round(m.p * 100) + ' %').join(', ') + (r.seguro ? ' · seguro' : ' · no seguro') + (r.fondo > 0 ? ' · fondo ' + Math.round(r.fondo * 100) + ' %' : '') + ' · ' + (r.milisegundos / 1000).toFixed(1) + ' s';
}

function cajaComoTexto(c) {
  return 'x ' + Math.round(c.x * 100) + ' % y ' + Math.round(c.y * 100) + ' %, ' + Math.round(c.w * 100) + ' × ' + Math.round(c.h * 100) + ' % de la foto';
}

async function copiarDetalle() {
  const texto = ui.ficha.detalleTexto.textContent;
  const boton = ui.ficha.copiarDetalle;
  try {
    await navigator.clipboard.writeText(texto);
    boton.textContent = 'Copiado: pégalo en el chat';
  } catch {
    // Sin permiso de portapapeles (http en la red del PC): se selecciona
    // el texto para copiarlo con el dedo.
    const rango = document.createRange();
    rango.selectNodeContents(ui.ficha.detalleTexto);
    const seleccion = window.getSelection();
    seleccion.removeAllRanges();
    seleccion.addRange(rango);
    boton.textContent = 'Texto seleccionado: cópialo';
  }
  setTimeout(() => (boton.textContent = 'Copiar el detalle'), 2500);
}

function chip(texto, detalle, activo) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'chip-sugerencia' + (activo ? ' activo' : '');
  b.textContent = texto;
  if (detalle) {
    const s = document.createElement('small');
    s.textContent = detalle;
    b.append(s);
  }
  return b;
}

function pintarCarrocerias() {
  ui.ficha.carrocerias.replaceChildren(
    ...Object.entries(CARROCERIAS).map(([tipo, info]) => {
      const b = chip(info.nombre, '', ficha.carroceria === tipo);
      b.setAttribute('aria-pressed', String(ficha.carroceria === tipo));
      b.addEventListener('click', () => {
        ficha.carroceria = tipo;
        ficha.carroceriaPor = 'mano';
        pintarCarrocerias();
      });
      return b;
    }),
  );
}

// `por`: 'mano' (tocó un chip o la escribió) o 'app' (propuesta automática).
function elegirEntrada(entrada, por = 'mano') {
  const datos = datosDeEntrada(entrada);
  ficha.marca = datos.marca;
  ficha.linea = datos.linea;
  ficha.medidas = datos.medidas;
  ficha.entrada = entrada;
  ficha.lineaPor = por;
  ui.ficha.linea.value = nombreDeLinea(entrada);
  ficha.ultimoTexto = ui.ficha.linea.value;
  // La carrocería: la que la persona tocó manda. Si no tocó, la que votó
  // la foto (desde el frente un sedán y un hatchback se parecen, y ahí la
  // foto sabe más que el catálogo) y, si la foto no votó, la del catálogo.
  if (ficha.carroceriaPor !== 'mano') ficha.carroceria = ficha.carroceriaVotada || datos.carroceria;
  pintarCarrocerias();
  pintarSugerencias();
}

function pintarSugerencias() {
  const lista = ficha.sugerencias || [];
  ui.ficha.sugerencias.replaceChildren(
    ...lista.map((s) => {
      // La sugerencia es una familia (Logan); se abre su entrada más común y reciente.
      const entrada = mejorDeFamilia(s.marca, s.linea);
      const activo = Boolean(ficha.entrada && entrada && ficha.entrada === entrada);
      // Con la marca ya sabida, el chip no la repite: "Captiva", no "Chevrolet Captiva".
      const texto = ficha.marcasLineas.length ? s.linea : s.marca + ' ' + s.linea;
      const b = chip(texto, CARROCERIAS[normalizarCarroceria(s.carroceria)].nombre, activo);
      b.addEventListener('click', () => {
        if (entrada) elegirEntrada(entrada, 'mano');
      });
      return b;
    }),
  );
}

// ---- La marca ----

// La marca NO sale de la foto entera: medido, con la Captiva de Joan
// proponía Hyundai, y decir "parece Hyundai" con el corbatín a la vista
// hizo que la app pareciera equivocada (16-oct). La marca la da el logo
// (tocado en la foto o fotografiado de cerca) o la persona.
function pintarMarcaTexto() {
  const t = ui.ficha.marcaTexto;
  const logo = ficha.logo && ficha.logoSeguro ? ficha.logo[0] : null;
  if (ficha.marcaPor === 'logo') {
    t.textContent = 'Marca por el logo: ' + ficha.marca + '. Abajo van solo las líneas de ' + ficha.marca + '; si no es, toca otra.';
  } else if (ficha.marcaPor === 'mano' && ficha.marca) {
    const contradice = logo && !logo.marcas.includes(ficha.marca) ? ' El logo parecía ' + logo.nombre + '; si es, tócala arriba.' : '';
    t.textContent = 'Marca: ' + ficha.marca + (ficha.marcasLineas.length ? '. Abajo van solo sus líneas.' : ' (escrita).') + contradice;
  } else if (ficha.marcaSoltada) {
    t.textContent = 'Sin marca fija: escribe la marca y la línea, o toca una marca abajo.';
  } else if (ficha.logo && !ficha.logoSeguro) {
    const nombres = ficha.logo.slice(0, 3).map((m) => m.nombre);
    t.textContent = 'El logo no se ve claro. ¿Es ' + nombres.slice(0, -1).join(', ') + ' o ' + nombres[nombres.length - 1] + '? Toca una, toca el logo en la foto o tómale una foto de cerca.';
  } else {
    t.textContent = 'Marca: toca el logo en la foto, tómale una foto de cerca, o elige abajo.';
  }
}

// Las marcas que más ruedan en Colombia, para elegir con un toque sin
// esperar al reconocedor.
const MARCAS_COMUNES = ['Chevrolet', 'Renault', 'Mazda', 'Kia', 'Hyundai', 'Toyota', 'Nissan', 'Ford', 'Suzuki', 'Volkswagen'];

// Los chips de marca: las tres que más votó el logo (o, sin logo, las más
// comunes de Colombia), la elegida si no está entre ellas, y "Otra".
function pintarMarcas() {
  const candidatas = [];
  const agregar = (nombre, marcas, detalle) => {
    if (!candidatas.some((c) => c.nombre === nombre)) candidatas.push({ nombre, marcas, detalle });
  };
  if (ficha.logo) for (const m of ficha.logo.slice(0, 3)) agregar(m.nombre, m.marcas, Math.round(m.p * 100) + ' %');
  else for (const m of MARCAS_COMUNES) agregar(m, [m], '');
  if (ficha.marca && !candidatas.some((c) => c.marcas.includes(ficha.marca))) {
    candidatas.unshift({ nombre: ficha.marca, marcas: [ficha.marca], detalle: '' });
  }
  const chips = candidatas.map((c) => {
    const activo = ficha.marcasLineas.length > 0 && c.marcas.includes(ficha.marca);
    const b = chip(c.nombre, c.detalle, activo);
    b.setAttribute('aria-pressed', String(activo));
    b.addEventListener('click', () => elegirMarca(c.marcas, 'mano'));
    return b;
  });
  const otra = chip('Otra marca', '', false);
  otra.addEventListener('click', soltarMarca);
  ui.ficha.marcas.replaceChildren(...chips, otra);
}

function soltarLinea() {
  ficha.entrada = null;
  ficha.linea = '';
  ficha.medidas = null;
  ficha.lineaPor = '';
  ui.ficha.linea.value = '';
  ficha.ultimoTexto = '';
}

// Fija la marca (una o varias del catálogo que comparten logo): el buscador
// de líneas y las sugerencias pasan a ser solo de esa marca. Si la marca
// viene del logo y la persona ya había escrito o tocado una línea de OTRA
// marca, lo suyo manda: el logo queda en los chips, sin aplicarse.
async function elegirMarca(marcas, por) {
  const marcaActual = ficha.entrada ? ficha.entrada.marca : ficha.marca;
  if (por === 'logo' && ficha.lineaPor === 'mano' && marcaActual && !marcas.includes(marcaActual)) {
    pintarMarcaTexto();
    pintarMarcas();
    return;
  }
  ficha.marcasLineas = marcas;
  ficha.marcaPor = por;
  ficha.marcaSoltada = false;
  ficha.marca = marcas[0];
  // Una línea de otra marca ya no vale (la persona acaba de decir que la
  // marca es otra, o el logo lo dijo y ella no había elegido nada).
  if (ficha.entrada && !marcas.includes(ficha.entrada.marca)) soltarLinea();
  llenarCatalogo(marcas);
  pintarMarcaTexto();
  pintarMarcas();
  await actualizarSugerencias();
}

// "Otra marca": quita el filtro. Lo que propuso la app se suelta (el campo
// queda vacío para escribir); lo que la persona escribió o tocó se queda.
function soltarMarca() {
  ficha.marcasLineas = [];
  ficha.marcaPor = '';
  ficha.marcaSoltada = true;
  if (ficha.lineaPor !== 'mano') {
    soltarLinea();
    ficha.marca = '';
  } else if (ficha.entrada) {
    ficha.marca = ficha.entrada.marca;
  }
  llenarCatalogo([]);
  ficha.sugerencias = [];
  pintarMarcaTexto();
  pintarMarcas();
  pintarSugerencias();
  ui.ficha.linea.focus();
}

// Las familias de una marca por lo común que son, para proponer algo
// mientras el reconocedor no ha mirado la foto (o si no pudo).
function familiasComunesDe(marcas) {
  const vistas = new Set();
  const salida = [];
  for (const e of catalogoOrdenado()) {
    if (!marcas.includes(e.marca)) continue;
    const familia = familiaDe(e);
    const clave = e.marca + '|' + familia;
    if (vistas.has(clave)) continue;
    vistas.add(clave);
    salida.push({ marca: e.marca, linea: familia, carroceria: e.carroceria, presencia: e.presencia });
  }
  const PESO = { 'muy comun': 0, comun: 1, 'poco comun': 2 };
  return salida.sort((a, b) => PESO[a.presencia] - PESO[b.presencia]);
}

// Las sugerencias de línea solo cuando se sabe la marca: con la foto ya
// mirada, las familias de la marca que más se parecen a la foto; sin foto
// mirada todavía, las más comunes de la marca. Sin marca no se propone
// ninguna línea: lo que votaba la foto entera traía marcas equivocadas
// (Hyundai Kona para una Captiva) y eso confundía más de lo que ayudaba.
// La app elige sola la primera solo si la persona no ha elegido ni escrito
// nada; lo que la propia app eligió antes se reemplaza por lo mejor de
// ahora (una marca nueva trae otra mejor línea).
async function actualizarSugerencias() {
  const sesion = ficha;
  if (ficha.marcasLineas.length && ficha.vector) {
    const { lineasDeMarca } = await cargarReconocedor();
    const lineas = await lineasDeMarca(ficha.vector, ficha.marcasLineas, ficha.carroceriaVotada);
    if (ficha !== sesion) return;
    ficha.sugerencias = lineas.slice(0, 6);
  } else if (ficha.marcasLineas.length) {
    ficha.sugerencias = familiasComunesDe(ficha.marcasLineas).slice(0, 6);
  } else {
    ficha.sugerencias = [];
  }
  ui.ficha.ayuda.textContent = ficha.marcasLineas.length ? 'La app propone; tú confirmas con un toque.' : 'Las líneas salen cuando se sepa la marca.';
  // Ni si la persona está escribiendo en el campo (lo escrito todavía no
  // se tomó: eso pasa al salir del campo): el barrido puede tardar medio
  // minuto en el teléfono, y encontrar la marca no puede borrarle lo que
  // lleva escrito (revisión del 17-oct).
  const escribiendo = ui.ficha.linea.value.trim() !== (ficha.ultimoTexto || '');
  if (ficha.lineaPor !== 'mano' && !escribiendo && ficha.sugerencias[0]) {
    const mejor = mejorDeFamilia(ficha.sugerencias[0].marca, ficha.sugerencias[0].linea);
    if (mejor && mejor !== ficha.entrada) elegirEntrada(mejor, 'app');
  }
  pintarSugerencias();
}

// Lo que sale del reconocedor del logo (por toque o por foto de cerca):
// si gana con claridad, la marca queda puesta; si no, se dice y se dejan
// las tres más probables para tocar una.
async function aplicarLogo(r, sesion) {
  ficha.logo = r.marcas;
  ficha.logoSeguro = r.seguro;
  if (r.seguro) {
    ui.ficha.pistaLogo.textContent = r.marcas[0].nombre + ' · ' + (r.milisegundos / 1000).toFixed(1) + ' s';
    await elegirMarca(r.marcas[0].marcas, 'logo');
  } else {
    ui.ficha.pistaLogo.textContent = 'No se ve claro · toca el logo otra vez o tómale foto de cerca';
    pintarMarcaTexto();
    pintarMarcas();
  }
  return sesion === ficha;
}

// ---- La placa, y el logo encima de ella, sin que la persona haga nada ----

// Pone el anillo sobre un punto de la foto (fracciones), descontando las
// franjas de object-fit: contain.
function anilloEn(punto) {
  const foto = ui.ficha.foto;
  if (!foto.naturalWidth) return;
  const rc = foto.getBoundingClientRect();
  const escala = Math.min(rc.width / foto.naturalWidth, rc.height / foto.naturalHeight);
  const w = foto.naturalWidth * escala;
  const h = foto.naturalHeight * escala;
  ui.ficha.toque.style.left = (rc.width - w) / 2 + punto.x * w + 'px';
  ui.ficha.toque.style.top = (rc.height - h) / 2 + punto.y * h + 'px';
  ui.ficha.toque.hidden = false;
}

function pintarPlacaLeida() {
  const p = ficha.placaFoto;
  const nota = ui.ficha.placaNota;
  if (!p) {
    nota.hidden = true;
    return;
  }
  nota.hidden = false;
  if (p.estado === 'leyendo') nota.textContent = 'Vi la placa en la foto; la estoy leyendo…';
  else if (p.estado === 'error') nota.textContent = 'Vi la placa en la foto pero no pude leerla: escríbela.';
  else if (!p.leida) nota.textContent = 'Vi la placa en la foto pero no entendí el número' + (p.crudo ? ' (leí "' + p.crudo + '")' : '') + ': escríbela.';
  else if (ficha.placaPor === 'mano' && ui.ficha.placa.value.trim().toUpperCase() !== p.leida) nota.textContent = 'La foto decía ' + p.leida + '; queda la que escribiste.';
  else nota.textContent = 'Placa leída de la foto: ' + p.leida + '. Revísala: el lector se equivoca en una letra de vez en cuando.';
}

// La placa amarilla se ubica por color en un instante. Con ella: el
// emblema va encima (en la parrilla), así que se busca ahí sin que nadie
// toque nada; y la placa se endereza y se lee. Si la persona ya tocó el
// logo o eligió marca mientras tanto, lo suyo manda y lo automático no lo
// pisa. Sin placa a la vista (foto de lado), queda el toque de siempre.
async function leerPlacaYLogo(archivo) {
  const sesion = ficha;
  // Mientras la persona no toque el logo ni elija marca, lo automático
  // puede proponer; en cuanto lo haga, lo suyo manda y lo que venga de
  // aquí se descarta (y el barrido se aborta).
  const vigente = () => ficha === sesion && ficha.toqueN === 0 && !ficha.marcasLineas.length && !ficha.marcaSoltada;
  let ubicacion = null;
  let fallo = false;
  try {
    const { ubicarPlaca } = await import('./placa-ocr.js');
    ubicacion = await ubicarPlaca(archivo);
  } catch (e) {
    console.warn('No se pudo buscar la placa:', e);
    fallo = true;
    if (ficha === sesion) anotar('Error buscando la placa: ' + e.message);
  }
  if (ficha !== sesion) return;
  if (!ubicacion) {
    if (!fallo) anotar('Placa: no vi ninguna placa amarilla (ni clara, ni en sombra, ni chica)');
    ficha.placaFoto = null;
    pintarPlacaLeida();
    await buscarLogoSinPlaca(archivo, sesion, vigente);
    return;
  }
  anotar('Placa: la vi (' + ubicacion.pasada + ') en ' + cajaComoTexto(ubicacion.placa));
  ficha.placaFoto = { ubicacion, leida: '', crudo: '', estado: 'leyendo' };
  pintarPlacaLeida();

  // 1. El logo encima de la placa.
  let logoClaro = false;
  if (vigente()) {
    try {
      ui.ficha.pistaLogo.textContent = 'Buscando el logo encima de la placa…';
      const { reconocerMarcaCercaDePlaca } = await cargarReconocedor();
      const r = await reconocerMarcaCercaDePlaca(archivo, zonaDelLogo(ubicacion.placa), (texto, pct) => estadoFicha(texto, 10 + pct * 0.8));
      if (ficha !== sesion) return;
      if (r) anotar('Logo encima de la placa: ' + votosDeLogo(r) + ' en ' + puntoComoTexto(r.punto));
      else anotar('Logo encima de la placa: la placa está pegada al borde de arriba, no hay dónde buscar');
      if (r && vigente()) {
        anilloEn(r.punto);
        await aplicarLogo(r, sesion);
        logoClaro = r.seguro;
        if (!r.seguro) ui.ficha.pistaLogo.textContent = 'El logo encima de la placa no se ve claro · tócalo tú';
      } else if (!r) {
        ui.ficha.pistaLogo.textContent = 'Toca el logo de la marca';
      } else {
        soltarPistaDeBusqueda(); // la persona eligió mientras se miraba
      }
    } catch (e) {
      if (ficha !== sesion) return;
      console.warn('No se pudo buscar el logo encima de la placa:', e);
      anotar('Error buscando el logo encima de la placa: ' + e.message);
      ui.ficha.pistaLogo.textContent = 'Toca el logo de la marca';
    }
  }

  // 2. Leer la placa.
  try {
    const { leerPlacaDeFoto } = await import('./placa-ocr.js');
    // El avance de la lectura va en la nota de la placa, no en la línea de
    // estado general (que es la del reconocedor del carro).
    const lectura = await leerPlacaDeFoto(archivo, ubicacion, (texto) => {
      if (ficha === sesion) ui.ficha.placaNota.textContent = texto;
    });
    if (ficha !== sesion) return;
    ficha.placaFoto = { ubicacion, leida: (lectura && lectura.placa) || '', crudo: (lectura && lectura.crudo) || '', estado: 'leida' };
    anotar(lectura ? 'Placa leída: "' + lectura.crudo + '" → ' + (lectura.placa || 'sin formato de placa') + ' (letra menos segura ' + Math.round(lectura.confianza * 100) + ' %, ' + (lectura.milisegundos / 1000).toFixed(1) + ' s)' : 'Placa leída: no se pudo enderezar');
    if (ficha.placaFoto.leida && ficha.placaPor !== 'mano') {
      ui.ficha.placa.value = ficha.placaFoto.leida;
      ficha.placaPor = 'foto';
    }
    pintarPlacaLeida();
  } catch (e) {
    if (ficha !== sesion) return;
    console.warn('No se pudo leer la placa:', e);
    anotar('Error leyendo la placa: ' + e.message);
    ficha.placaFoto = { ...ficha.placaFoto, estado: 'error' };
    pintarPlacaLeida();
  }

  // 3. Si encima de la placa el logo no quedó claro, se barre la foto
  // entera como si no hubiera placa (el emblema puede estar corrido: foto
  // de tres cuartos, placa en el bómper de un lado).
  if (!logoClaro && BARRER_SI_NO_ES_CLARO) await buscarLogoSinPlaca(archivo, sesion, vigente);
}

// Medido el 16-oct-2026 (herramientas/medir-barrido.mjs): ver LEEME.
const BARRER_SI_NO_ES_CLARO = true;

function puntoComoTexto(p) {
  return 'x ' + Math.round(p.x * 100) + ' %, y ' + Math.round(p.y * 100) + ' %';
}

// La pista sobre la foto no puede quedarse prometiendo una búsqueda que
// ya no corre (la persona eligió marca, escribió, o tocó "Otra marca"
// mientras la app miraba). Solo se cambia si sigue siendo el texto de la
// búsqueda automática: si la persona tocó el logo, la pista es la de su
// toque y no se pisa (revisión del 17-oct).
function soltarPistaDeBusqueda() {
  if (/^(Buscando el logo|Mirando de cerca el logo)/.test(ui.ficha.pistaLogo.textContent)) ui.ficha.pistaLogo.textContent = 'Toca el logo de la marca';
}

// El logo sin placa que diga dónde está: barrer la foto (reconocer.js,
// reconocerMarcaBarriendo). Tarda, así que avisa cuánto va y se aborta si
// la persona ya tocó el logo o eligió marca. Lo que sale compite con lo
// que ya hubiera (el logo encima de la placa, no claro): se queda el que
// gane con más fuerza.
async function buscarLogoSinPlaca(archivo, sesion, vigente) {
  if (!vigente()) {
    soltarPistaDeBusqueda();
    return;
  }
  try {
    ui.ficha.pistaLogo.textContent = 'Buscando el logo en la foto…';
    const { reconocerMarcaBarriendo } = await cargarReconocedor();
    const r = await reconocerMarcaBarriendo(archivo, {
      alAvanzar: (texto) => {
        if (ficha === sesion) ui.ficha.pistaLogo.textContent = texto;
      },
      sigueVigente: vigente,
    });
    if (ficha !== sesion) return;
    if (!r) {
      anotar('Barrido de la foto: cancelado (ya tocaste el logo o elegiste marca)');
      soltarPistaDeBusqueda();
      return;
    }
    anotar('Logo barriendo la foto: ' + votosDeLogo(r) + ' en ' + puntoComoTexto(r.punto));
    if (!vigente()) {
      // Se canceló durante la última pasada: el resultado llegó, pero ya no manda.
      soltarPistaDeBusqueda();
      return;
    }
    const anterior = ficha.logo ? { marcas: ficha.logo, seguro: ficha.logoSeguro } : null;
    if (logoQueQueda(anterior, r) !== r) {
      ui.ficha.pistaLogo.textContent = 'No encontré el logo claro · tócalo tú o tómale foto de cerca';
      return;
    }
    anilloEn(r.punto);
    await aplicarLogo(r, sesion);
    if (!r.seguro) ui.ficha.pistaLogo.textContent = 'No encontré el logo claro · tócalo tú o tómale foto de cerca';
  } catch (e) {
    if (ficha !== sesion) return;
    console.warn('No se pudo barrer la foto buscando el logo:', e);
    anotar('Error barriendo la foto: ' + e.message);
    ui.ficha.pistaLogo.textContent = 'Toca el logo de la marca';
  }
}

// Una foto tomada de cerca al emblema: el camino más seguro, porque el
// logo llena la imagen y no depende de dónde cayó el dedo.
async function fotoDelLogo(archivo) {
  if (!ficha) return;
  const sesion = ficha;
  const n = ++ficha.toqueN;
  ui.ficha.toque.hidden = true;
  ui.ficha.pistaLogo.textContent = 'Mirando la foto del logo…';
  ui.ficha.marcaTexto.textContent = 'Mirando la foto del logo…';
  try {
    const { reconocerMarcaEnFotoDeCerca } = await cargarReconocedor();
    const r = await reconocerMarcaEnFotoDeCerca(archivo, (texto, pct) => estadoFicha(texto, 10 + pct * 0.8));
    if (ficha !== sesion || ficha.toqueN !== n) return;
    await aplicarLogo(r, sesion);
  } catch (err) {
    if (ficha !== sesion) return;
    ui.ficha.pistaLogo.textContent = 'No pude mirar el logo';
    ui.ficha.marcaTexto.textContent = 'No pude mirar la foto del logo (' + mensajeParaLaPantalla(err, 'algo falló al abrirla') + '). Elige la marca abajo o escríbela.';
  }
}

// El toque sobre la foto: se convierte a un punto de la foto real, se
// marca con el anillo y se manda al reconocedor con el recorte del logo.
async function tocarLogo(e) {
  if (!ui.ficha.oficio.hidden) return; // con el carro ya confirmado, la foto es solo la foto
  if (!ficha) return;
  const foto = ui.ficha.foto;
  if (!foto.naturalWidth) {
    ui.ficha.pistaLogo.textContent = 'Espera a que cargue la foto…';
    return;
  }
  const punto = puntoEnFoto(e.clientX, e.clientY, foto.getBoundingClientRect(), { width: foto.naturalWidth, height: foto.naturalHeight });
  if (!punto) {
    // La franja negra al lado de la foto no es foto.
    ui.ficha.pistaLogo.textContent = 'Toca encima del emblema, dentro de la foto';
    return;
  }
  const sesion = ficha;
  const n = ++ficha.toqueN;
  const marco = ui.ficha.marco.getBoundingClientRect();
  ui.ficha.toque.style.left = e.clientX - marco.left + 'px';
  ui.ficha.toque.style.top = e.clientY - marco.top + 'px';
  ui.ficha.toque.hidden = false;
  ui.ficha.toque.classList.add('mirando');
  ui.ficha.pistaLogo.textContent = 'Mirando el logo…';
  ui.ficha.marcaTexto.textContent = 'Mirando el logo…';
  try {
    const { reconocerMarcaPorLogo } = await cargarReconocedor();
    const r = await reconocerMarcaPorLogo(ficha.archivo, punto, (texto, pct) => estadoFicha(texto, 10 + pct * 0.8));
    if (ficha !== sesion || ficha.toqueN !== n) return; // otro toque, u otra foto
    ui.ficha.toque.classList.remove('mirando');
    await aplicarLogo(r, sesion);
  } catch (err) {
    if (ficha !== sesion) return;
    ui.ficha.toque.classList.remove('mirando');
    ui.ficha.pistaLogo.textContent = 'No pude mirar el logo';
    ui.ficha.marcaTexto.textContent = 'No pude mirar el logo (' + mensajeParaLaPantalla(err, 'algo falló al leerlo') + '). Elige la marca abajo o escríbela.';
  }
}

// Fija la marca a partir de lo escrito (sin tocar la línea, que ya quedó:
// actualizarSugerencias no elige sola porque la línea es de la persona).
function fijarMarcaEscrita(marcas) {
  ficha.marcasLineas = marcas;
  ficha.marcaPor = 'mano';
  ficha.marcaSoltada = false;
  llenarCatalogo(marcas);
  pintarMarcaTexto();
  pintarMarcas();
  actualizarSugerencias();
}

// Lo que escribió la persona en "Marca y línea". Si casa con el catálogo
// (nombre completo, marca + familia, o solo la línea cuando la marca ya se
// sabe), se toma la entrada entera, carrocería y medidas incluidas; si no,
// queda como texto libre. Lo escrito manda sobre la marca del logo: si
// escribe "Renault Logan" con la marca en Chevrolet, la marca pasa a
// Renault. Vaciar el campo es dejar el carro sin línea, y la app no lo
// vuelve a llenar. Y si el campo no cambió, no se toca nada: "Seguir"
// vuelve a llamar aquí y no debe pisar lo elegido.
function tomarLineaEscrita() {
  const texto = ui.ficha.linea.value.trim();
  if (texto === ficha.ultimoTexto) return;
  ficha.ultimoTexto = texto;
  if (!texto) {
    ficha.entrada = null;
    ficha.linea = '';
    ficha.medidas = null;
    ficha.lineaPor = 'mano';
    if (!ficha.marcasLineas.length) ficha.marca = '';
    pintarSugerencias();
    return;
  }
  const encontrada = entradaEscrita(texto, ficha.marcasLineas);
  if (encontrada) {
    elegirEntrada(encontrada, 'mano');
    if (!ficha.marcasLineas.includes(encontrada.marca)) fijarMarcaEscrita([encontrada.marca]);
    return;
  }
  // Texto libre: con la marca ya sabida y sin marca al inicio, es solo la
  // línea; si empieza por una marca, esa es la marca y el resto la línea.
  const [primera, ...resto] = texto.split(/\s+/);
  const marcaEscrita = marcaDelCatalogo(primera);
  ficha.entrada = null;
  ficha.medidas = null;
  ficha.lineaPor = 'mano';
  if (ficha.marcasLineas.length && !marcaEscrita) {
    ficha.linea = texto;
  } else {
    ficha.marca = marcaEscrita || primera;
    ficha.linea = resto.join(' ');
    if (marcaEscrita && !ficha.marcasLineas.includes(marcaEscrita)) fijarMarcaEscrita([marcaEscrita]);
    else if (!marcaEscrita) fijarMarcaEscrita([]);
  }
  pintarSugerencias();
}

async function abrirFicha(archivo) {
  if (urlFicha) URL.revokeObjectURL(urlFicha);
  urlFicha = URL.createObjectURL(archivo);
  ficha = {
    archivo,
    color: '',
    marca: '',
    linea: '',
    carroceria: '',
    medidas: null,
    entrada: null,
    sugerencias: [],
    lineaPor: '',
    carroceriaPor: '',
    marcasLineas: [],
    marcaPor: '',
    marcaSoltada: false,
    logo: null,
    logoSeguro: false,
    vector: null,
    carroceriaVotada: '',
    toqueN: 0,
    ultimoTexto: '',
    placaFoto: null, // { ubicacion, leida, crudo, estado }
    placaPor: '', // 'foto' (la leyó la app) o 'mano' (la escribió la persona)
    detalle: [], // las líneas de "qué vio la app" (anotar)
    abiertaEn: performance.now(),
  };
  const sesionAbierta = ficha;
  ui.ficha.detalle.open = false;
  ui.ficha.detalleTexto.textContent = '';
  anotar('Foto: ' + (archivo.name || 'sin nombre') + ', ' + Math.round(archivo.size / 1024) + ' KB, ' + (archivo.type || 'tipo desconocido'));
  anotar('Teléfono: ' + navigator.userAgent.replace(/^Mozilla\/5\.0 /, '').slice(0, 90));
  cargarReconocedor()
    .then(({ hilosEnUso }) => {
      if (ficha !== sesionAbierta) return;
      const hilos = hilosEnUso();
      anotar('Motor: ' + (hilos > 1 ? hilos + ' hilos' : 'un solo hilo') + (window.crossOriginIsolated ? '' : ' (página sin aislamiento: primera visita o http)') + ', ' + (navigator.hardwareConcurrency || '?') + ' núcleos');
    })
    .catch(() => {});
  versionInstalada().then((v) => {
    if (ficha === sesionAbierta) anotar('Versión de la app: ' + (v === null ? 'sin service worker (http, o primera visita)' : v || 'el service worker no dijo su versión (es uno anterior al 17-oct: toca "Hay una versión nueva" o recarga)'));
  });
  ui.ficha.foto.onload = () => {
    if (ficha === sesionAbierta) anotar('Foto de ' + ui.ficha.foto.naturalWidth + ' × ' + ui.ficha.foto.naturalHeight + ' px');
  };
  ui.ficha.foto.src = urlFicha;
  ui.ficha.toque.hidden = true;
  ui.ficha.toque.classList.remove('mirando');
  ui.ficha.pistaLogo.textContent = 'Toca el logo de la marca';
  ui.ficha.placa.value = '';
  ui.ficha.linea.value = '';
  ui.ficha.version.value = '';
  ui.ficha.color.value = '#cfd4da';
  ui.ficha.colorNombre.textContent = 'plateado';
  pasoDeLaFicha('datos');
  llenarCatalogo([]);
  pintarCarrocerias();
  pintarSugerencias();
  pintarMarcaTexto();
  pintarMarcas();
  pintarPlacaLeida();
  estadoFicha('Mirando el color…', 5);
  ui.ficha.dialogo.showModal();

  // La placa y el logo encima, en paralelo con el color y el carro entero.
  leerPlacaYLogo(archivo);

  try {
    const color = await colorDeFoto(archivo);
    ficha.color = color.hex;
    ui.ficha.color.value = color.hex;
    ui.ficha.colorNombre.textContent = color.nombre;
  } catch {
    // Sin color no pasa nada: la persona lo elige.
  }

  try {
    estadoFicha('Reconociendo el carro…', 10);
    const { reconocerCarro } = await cargarReconocedor();
    const resultado = await reconocerCarro(archivo, (texto, pct) => estadoFicha(texto, 10 + pct * 0.8));
    if (!ficha || ficha.archivo !== archivo) return; // la persona cerró o abrió otra foto
    ficha.vector = resultado.vector;
    anotar('Carro entero: carrocería ' + resultado.carrocerias.slice(0, 2).map((c) => CARROCERIAS[c.tipo].nombre + ' ' + Math.round(c.p * 100) + ' %').join(', ') + '; se parece a ' + resultado.lineas.slice(0, 3).map((l) => l.marca + ' ' + l.linea).join(', ') + ' (' + (resultado.milisegundos / 1000).toFixed(1) + ' s; esto NO decide la marca)');
    if (resultado.carrocerias[0] && resultado.carrocerias[0].p > 0.6) {
      ficha.carroceriaVotada = resultado.carrocerias[0].tipo;
      if (ficha.carroceriaPor !== 'mano') {
        ficha.carroceria = ficha.carroceriaVotada;
        pintarCarrocerias();
      }
    }
    // Si ya tocó el logo (o eligió marca) mientras cargaba, las líneas de
    // esa marca se ordenan ahora por parecido con la foto; sin marca no se
    // propone ninguna (la marca por la foto entera no es de fiar).
    await actualizarSugerencias();
    pintarMarcaTexto();
    pintarMarcas();
    estadoFicha('Esto propone la app (' + (resultado.milisegundos / 1000).toFixed(1) + ' s). Corrige lo que no sea.', 100);
  } catch (e) {
    if (ficha && ficha.archivo === archivo) anotar('Error del reconocedor: ' + e.message);
    estadoFicha('No pude reconocer el carro (' + mensajeParaLaPantalla(e, 'algo falló al mirar la foto') + '). Escribe la marca y la línea.', 100);
  }
}

ui.nuevoConFoto.addEventListener('click', () => ui.fotoCarro.click());
ui.fotoCarro.addEventListener('change', () => {
  const archivo = ui.fotoCarro.files && ui.fotoCarro.files[0];
  ui.fotoCarro.value = '';
  if (archivo) abrirFicha(archivo);
});
ui.ficha.foto.addEventListener('click', tocarLogo);
// Lo que la persona escriba en la placa manda sobre lo leído.
ui.ficha.placa.addEventListener('input', () => {
  if (!ficha) return;
  ficha.placaPor = 'mano';
  pintarPlacaLeida();
});
ui.ficha.copiarDetalle.addEventListener('click', copiarDetalle);
ui.ficha.fotoLogo.addEventListener('click', () => ui.ficha.archivoLogo.click());
ui.ficha.archivoLogo.addEventListener('change', () => {
  const archivo = ui.ficha.archivoLogo.files && ui.ficha.archivoLogo.files[0];
  ui.ficha.archivoLogo.value = '';
  if (archivo) fotoDelLogo(archivo);
});

ui.ficha.color.addEventListener('input', () => {
  ficha.color = ui.ficha.color.value;
  ui.ficha.colorNombre.textContent = nombreDeColor(ficha.color);
});
ui.ficha.linea.addEventListener('change', tomarLineaEscrita);
ui.ficha.cancelar.addEventListener('click', () => ui.ficha.dialogo.close());
// Por 'close' pasan Cancelar, la tecla Escape y el atrás del teléfono. La lista de líneas es la misma del formulario por
// placa: si la ficha la dejó con una sola marca, ahí seguían saliendo solo las líneas de esa marca (revisión del 6-nov).
ui.ficha.dialogo.addEventListener('close', () => {
  ficha = null;
  llenarCatalogo([]);
  ui.ficha.foto.removeAttribute('src');
  if (urlFicha) URL.revokeObjectURL(urlFicha);
  urlFicha = '';
});

// La foto de portada: la pone si el carro no tenía una de verdad. La automática no se borra: pesa unos
// 20 KB y es la que vuelve a salir si un día se borra esta foto. Da false si no quedó guardada: una foto
// no puede dejar a la persona sin su carro, y el visor le dice que no quedó.
async function guardarPortada(carro, archivo) {
  try {
    if (!faltaFotoDeVerdad(await almacen.portada(carro.placa))) return true;
    avisoDelOficio('Guardando la foto…');
    let reducida;
    try {
      reducida = await reducirFoto(archivo);
    } catch (e) {
      // Sin memoria de imagen no hay cómo reducirla, pero la foto ya está: se guarda como vino.
      anotar('No se pudo reducir la foto: ' + detalleDelError(e));
      reducida = { foto: archivo, miniatura: archivo, ancho: ui.ficha.foto.naturalWidth || 0, alto: ui.ficha.foto.naturalHeight || 0 };
    }
    await almacen.guardarFoto({ placa: carro.placa, pieza: PIEZA_CARRO, ...reducida });
    return true;
  } catch (e) {
    anotar('No se pudo guardar la foto: ' + detalleDelError(e));
    console.warn(e);
    return false;
  }
}

// ---------- El segundo paso: ¿qué se le va a hacer? ----------

function avisoDelOficio(texto) {
  ui.ficha.avisoOficio.textContent = texto;
  ui.ficha.avisoOficio.hidden = !texto;
}

function pasoDeLaFicha(paso) {
  const oficio = paso === 'oficio';
  ui.ficha.datos.hidden = oficio;
  ui.ficha.oficio.hidden = !oficio;
  ui.ficha.dialogo.classList.toggle('con-oficio', oficio);
  ui.ficha.dialogo.scrollTop = 0;
  ui.ficha.mecanica.disabled = false;
  ui.ficha.abrir.disabled = false;
  avisoDelOficio('');
  if (!oficio && ficha) ficha.confirmado = null;
}

ui.ficha.seguir.addEventListener('click', () => {
  if (!ficha) return;
  tomarLineaEscrita();
  const placa = normalizarPlaca(ui.ficha.placa.value);
  ui.ficha.placa.value = placa;
  if (!placa) {
    ui.ficha.placa.focus();
    estadoFicha('Falta la placa.', 100);
    return;
  }
  const datos = {
    marca: ficha.marca,
    linea: ficha.linea,
    version: ui.ficha.version.value.trim(),
    carroceria: ficha.carroceria,
    color: ficha.color,
    medidas: ficha.medidas,
  };
  ui.ficha.resumenCarro.textContent = nombreCompletoDelCarro(datos) || 'Sin marca ni línea';
  ui.ficha.resumenPlaca.textContent = ['Placa ' + formatearPlaca(placa), datos.color && nombreDeColor(datos.color)].filter(Boolean).join(' · ');
  pasoDeLaFicha('oficio');
  // Lo que dice la tarjeta es lo que se guarda, aunque el reconocedor siga trabajando y proponga otra cosa.
  ficha.confirmado = { placa, datos };
});
ui.ficha.corregir.addEventListener('click', () => pasoDeLaFicha('datos'));

// El carro se crea al escoger, no antes: hasta ahí se puede corregir, o cancelar sin dejar un carro vacío en la lista.
async function crearYAbrir(conMecanica) {
  if (!ficha || !ficha.confirmado) return;
  const { archivo, confirmado } = ficha;
  const { placa, datos } = confirmado;
  const abrir = (cual, extra = '') => {
    location.href = (conMecanica ? 'mecanica.html?placa=' + encodeURIComponent(cual) : enlaceAlVisor(cual)) + extra;
  };
  ui.ficha.mecanica.disabled = true;
  ui.ficha.abrir.disabled = true;
  try {
    // Si no abrió al cargar la página, puede que ahora sí.
    if (!almacen) almacen = await abrirAlmacen();
    const { carro } = await almacen.abrirOCrear(placa, datos);
    if (conMecanica && !carro.mecanica) await almacen.guardarMecanica(carro.placa, {});
    const conFoto = await guardarPortada(carro, archivo);
    abrir(carro.placa, conFoto ? '' : '&sinfoto=1');
  } catch (e) {
    anotar('No se pudo crear el carro en el registro: ' + detalleDelError(e));
    console.warn(e);
    if (dejarBorrador(placa, conMecanica ? { ...datos, mecanica: {} } : datos)) {
      abrir(placa);
      return;
    }
    ui.ficha.mecanica.disabled = false;
    ui.ficha.abrir.disabled = false;
    avisoDelOficio('No se pudo crear el carro: ' + mensajeDelRegistro(e, 'vuelve a intentarlo'));
  }
}
ui.ficha.mecanica.addEventListener('click', () => crearYAbrir(true));
ui.ficha.abrir.addEventListener('click', () => crearYAbrir(false));

// ---------- Arranque ----------

// El buscador de líneas: todo el catálogo, o solo las líneas de las marcas
// dadas cuando la marca ya se sabe (así "Captiva" no compite con 1.100).
function llenarCatalogo(marcas = []) {
  const entradas = marcas.length ? catalogoOrdenado().filter((e) => marcas.includes(e.marca)) : catalogoOrdenado();
  ui.ficha.lineas.replaceChildren(
    ...entradas.map((e) => {
      const opcion = document.createElement('option');
      opcion.value = nombreDeLinea(e);
      opcion.label = CARROCERIAS[normalizarCarroceria(e.carroceria)].nombre;
      return opcion;
    }),
  );
}

async function arrancar() {
  llenarCatalogo();
  try {
    almacen = await abrirAlmacen();
  } catch (e) {
    avisar('Este navegador no guarda el registro: ' + mensajeParaLaPantalla(e, 'puede ser una ventana de incógnito o que falte espacio') + '. Los carros no se pueden listar aquí.');
  }
  try {
    await pintar();
  } catch (e) {
    // El registro abrió pero no responde. La pantalla no se puede quedar muda, sin lista y sin
    // decir por qué; y un carro nuevo se puede seguir creando, como borrador.
    console.warn(e);
    avisar('Este celular no está dejando leer el registro, así que los carros no se pueden mostrar ahora. Recarga la página; si sigue igual, reinicia el celular. Dato para revisar: ' + detalleDelError(e));
  }
}

// Gancho para las pruebas automáticas.
window.__garaje = {
  listo: arrancar(),
  pintar,
  abrirFicha,
  get almacen() {
    return almacen;
  },
  get ficha() {
    return ficha;
  },
};
