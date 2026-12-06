// La pantalla Gastos (fase 3, 5-dic-2026): lo que el taller compra cada día (pintura, lija, lo que anota el
// ayudante, con la foto del recibo) y lo fijo de cada mes (el arriendo de cada local con su recibo, y los servicios).
// Las cuentas y los textos los hacen gastos.js y gastos-cuentas.js, puros y probados; aquí solo se lee el registro,
// se pinta y se atienden las hojas de anotar. Sin Three.js: tiene que abrir al instante.
//
// Dos reglas que mandan en todo el archivo:
// - Lo del taller y lo de la demostración nunca se suman (demo.js, numerosDeQuien). Un gasto es de donde se anota:
//   mirando la demostración es de práctica, y la hoja lo dice antes de guardar y deja pasarlo a lo del taller.
// - Es control interno: ni contabilidad ni factura electrónica. La pantalla lo dice (gastos.html) y aquí no hay nada
//   que haga parecer lo contrario.
import { abrirAlmacen, mensajeParaLaPantalla, nombreCompletoDelCarro } from './garaje.js';
import { INSUMOS, SERVICIOS, crearGasto, faltaEnElGasto, mesDe, nombreDelLocal } from './gastos.js';
import {
  arriendoAlMes,
  campoDeFecha,
  cortoDelGasto,
  cuandoDelServicio,
  dondeDelGasto,
  esCompra,
  estadoDelArriendo,
  estadoDelRecibo,
  fechaDeCampo,
  filtrarCompras,
  filtrosDeCompras,
  mesesAnteriores,
  miles,
  nombreDelGasto,
  nombreDelMes,
  pesosEscritos,
  porPagar,
  semanasDeCompras,
  serviciosPorMes,
  textoDeCompras,
  tituloDelMes,
} from './gastos-cuentas.js';
import { PREGUNTA_AL_PONER_AL_DIA, PREGUNTA_AL_QUITAR, actualizarLaDemostracion, cargarDemo, estadoDemo, numerosDeQuien, ofertaDeLaDemo, quitarLaDemostracion } from './demo.js';
import { reducirFoto } from './fotos.js';
import { tituloDePagina } from './marca.js';
import { pesos, semanaDe } from './tablero.js';

const $ = (id) => document.getElementById(id);
const ui = {
  aviso: $('aviso'),
  // De quién son los gastos: del taller o de la demostración
  vistas: $('vistas'),
  vistaReal: $('vista-real'),
  vistaDemo: $('vista-demo'),
  vistaNota: $('vista-nota'),
  // Las dos mitades
  parteInsumos: $('parte-insumos'),
  parteFijos: $('parte-fijos'),
  fijosCuenta: $('fijos-cuenta'),
  // Insumos
  insumos: $('insumos'),
  anotarGasto: $('anotar-gasto'),
  filtros: $('filtros'),
  semanas: $('semanas'),
  insumosVacio: $('insumos-vacio'),
  // Arriendo y servicios
  fijos: $('fijos'),
  mesTitulo: $('mes-titulo'),
  mesArriendo: $('mes-arriendo'),
  locales: $('locales'),
  localesVacio: $('locales-vacio'),
  agregarLocal: $('agregar-local'),
  servicios: $('servicios'),
  serviciosVacio: $('servicios-vacio'),
  anotarServicio: $('anotar-servicio'),
  // Demostración
  demo: $('demo'),
  demoTexto: $('demo-texto'),
  demoBoton: $('demo-boton'),
  demoQuitar: $('demo-quitar'),
  // La hoja de un gasto
  g: {
    dialogo: $('hoja-gasto'),
    forma: $('gasto-forma'),
    titulo: $('gasto-titulo'),
    nota: $('gasto-nota'),
    practica: $('gasto-practica'),
    practicaTexto: $('gasto-practica-texto'),
    deVerdadCaja: $('gasto-de-verdad-caja'),
    deVerdad: $('gasto-de-verdad'),
    queCaja: $('gasto-que-caja'),
    queTitulo: $('gasto-que-titulo'),
    que: $('gasto-que'),
    detalleCaja: $('gasto-detalle-caja'),
    detalleTitulo: $('gasto-detalle-titulo'),
    detalle: $('gasto-detalle'),
    valorTitulo: $('gasto-valor-titulo'),
    valor: $('gasto-valor'),
    fechaTitulo: $('gasto-fecha-titulo'),
    fecha: $('gasto-fecha'),
    pagadoCaja: $('gasto-pagado-caja'),
    pagado: $('gasto-pagado'),
    localCaja: $('gasto-local-caja'),
    local: $('gasto-local'),
    placaCaja: $('gasto-placa-caja'),
    placa: $('gasto-placa'),
    reciboVer: $('gasto-recibo-ver'),
    reciboFoto: $('gasto-recibo-foto'),
    reciboTexto: $('gasto-recibo-texto'),
    reciboBoton: $('gasto-recibo-boton'),
    archivo: $('gasto-recibo-archivo'),
    falta: $('gasto-falta'),
    cancelar: $('gasto-cancelar'),
    guardar: $('gasto-guardar'),
    borrar: $('gasto-borrar'),
  },
  // La hoja de un local
  l: {
    dialogo: $('hoja-local'),
    forma: $('local-forma'),
    titulo: $('local-titulo'),
    practica: $('local-practica'),
    practicaTexto: $('local-practica-texto'),
    deVerdadCaja: $('local-de-verdad-caja'),
    deVerdad: $('local-de-verdad'),
    nombre: $('local-nombre'),
    uso: $('local-uso'),
    arriendo: $('local-arriendo'),
    dia: $('local-dia'),
    falta: $('local-falta'),
    cancelar: $('local-cancelar'),
    guardar: $('local-guardar'),
    quitar: $('local-quitar'),
  },
  // La foto del recibo, a pantalla entera
  foto: {
    dialogo: $('foto-entera'),
    foto: $('foto-entera-foto'),
    cerrar: $('foto-entera-cerrar'),
  },
};

let almacen = null;
let carros = [];
let empleados = [];
let gastos = [];
let locales = [];
// La misma memoria que el tablero (`taller-pintura:vista`): quien escogió «Demostración» allá la sigue viendo aquí, y
// dura lo que dure la visita. Mañana la app abre otra vez en lo del taller.
const CLAVE_VISTA = 'taller-pintura:vista';
let preferida = 'real';
try {
  if (sessionStorage.getItem(CLAVE_VISTA) === 'demo') preferida = 'demo';
} catch {
  // Sin almacenamiento, lo del taller.
}
let numeros = numerosDeQuien([], [], preferida, { gastos: [], locales: [] });
let parte = 'insumos'; // 'insumos' o 'fijos'
let filtro = 'todos';
// Los grupos (semanas de compras, meses de servicios) que la persona abrió o cerró a mano. Los demás salen como
// vienen: abiertos los dos primeros.
const abiertos = new Map();

function avisar(texto) {
  ui.aviso.textContent = texto;
  ui.aviso.hidden = !texto;
}

function elemento(etiqueta, clase, texto) {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function boton(clase, texto, alTocar) {
  const b = elemento('button', clase, texto);
  b.type = 'button';
  b.addEventListener('click', alTocar);
  return b;
}

const conMayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// ---------- De quién son los gastos ----------

function preferir(cual) {
  preferida = cual === 'demo' ? 'demo' : 'real';
  try {
    sessionStorage.setItem(CLAVE_VISTA, preferida);
  } catch {
    // Sin almacenamiento dura hasta que se cierre la página.
  }
  numeros = numerosDeQuien(carros, empleados, preferida, { gastos, locales });
}

// El interruptor solo sale cuando hay de los dos. Mirando la demostración, la nota dice que todo es inventado.
function pintarVista() {
  ui.vistas.hidden = !numeros.elegir;
  ui.vistaReal.setAttribute('aria-pressed', String(numeros.vista === 'real'));
  ui.vistaDemo.setAttribute('aria-pressed', String(numeros.vista === 'demo'));
  const deDemo = numeros.vista === 'demo';
  ui.vistaNota.textContent = deDemo ? 'Estos gastos son de la demostración: locales, compras y recibos inventados.' : '';
  ui.vistaNota.hidden = !deDemo;
}

for (const [b, cual] of [[ui.vistaReal, 'real'], [ui.vistaDemo, 'demo']]) {
  b.addEventListener('click', () => {
    preferir(cual);
    pintar();
  });
}

// ---------- Las dos mitades ----------

function pintarPartes() {
  ui.parteInsumos.setAttribute('aria-pressed', String(parte === 'insumos'));
  ui.parteFijos.setAttribute('aria-pressed', String(parte === 'fijos'));
  ui.insumos.hidden = parte !== 'insumos';
  ui.fijos.hidden = parte !== 'fijos';
  // Cuántas cosas esperan pago: el arriendo de este mes que falta y los servicios sin pagar.
  const esperan = porPagar(numeros.gastos, numeros.locales, new Date()).length;
  ui.fijosCuenta.textContent = esperan ? String(esperan) : '';
  ui.fijosCuenta.hidden = !esperan;
  ui.parteFijos.setAttribute('aria-label', 'Arriendo y servicios' + (esperan ? ', ' + esperan + ' por pagar' : ''));
}

function mostrarParte(nombre) {
  parte = nombre === 'fijos' ? 'fijos' : 'insumos';
  const url = new URL(location.href);
  if (parte === 'fijos') url.searchParams.set('p', 'fijos');
  else url.searchParams.delete('p');
  history.replaceState(null, '', url);
  return pintar();
}

ui.parteInsumos.addEventListener('click', () => mostrarParte('insumos'));
ui.parteFijos.addEventListener('click', () => mostrarParte('fijos'));

// ---------- Las filas y los grupos ----------

// Una fila: el cuadro con las letras, qué fue y dónde (o cuándo vence, en un servicio), la plata y cómo va el recibo.
// Tocarla abre el gasto. El nombre del local se busca en todos los locales, no solo en los de la vista: un gasto no
// debe quedarse sin el nombre de su local.
function filaDeGasto(gasto, ahora) {
  const fila = boton('gasto', undefined, () => abrirGasto(gasto));
  const cuadro = elemento('span', 'gasto-cuadro', cortoDelGasto(gasto));
  cuadro.setAttribute('aria-hidden', 'true');
  const texto = elemento('span', 'gasto-texto');
  texto.append(
    elemento('b', '', nombreDelGasto(gasto, locales)),
    elemento('small', '', gasto.tipo === 'servicio' ? cuandoDelServicio(gasto, ahora) : dondeDelGasto(gasto, locales, ahora)),
  );
  const estado = estadoDelRecibo(gasto);
  const plata = elemento('span', 'gasto-plata');
  plata.append(elemento('b', '', pesos(gasto.valor)), elemento('small', 'estado-recibo' + (estado.falta ? ' falta' : ''), estado.texto));
  fila.append(cuadro, texto, plata);
  const li = elemento('li');
  li.append(fila);
  return li;
}

// Un grupo que se abre y se cierra: una semana de compras o un mes de servicios. `abierto` es como sale si la
// persona no lo ha tocado.
function grupoDeGastos({ clave, titulo, detalle = '', falta = false, total, filas, abierto }) {
  const grupo = elemento('details', 'grupo-gastos');
  grupo.open = abiertos.has(clave) ? abiertos.get(clave) : abierto;
  const resumen = elemento('summary');
  const nombre = elemento('span', 'grupo-titulo', titulo);
  if (detalle) nombre.append(elemento('small', falta ? 'falta' : '', detalle));
  resumen.append(nombre, elemento('b', '', pesos(total)));
  // Con el toque (y no con `toggle`, que también salta cuando la app lo abre sola): solo se recuerda lo que la
  // persona hizo. El toque llega antes de que cambie, así que lo que queda es lo contrario de lo que hay.
  resumen.addEventListener('click', () => abiertos.set(clave, !grupo.open));
  const lista = elemento('ul', 'gastos');
  lista.append(...filas);
  grupo.append(resumen, lista);
  return grupo;
}

// ---------- Insumos ----------

function pintarInsumos() {
  const ahora = new Date();
  const filtros = filtrosDeCompras(numeros.gastos, numeros.locales);
  if (!filtros.some((f) => f.id === filtro)) filtro = 'todos';
  ui.filtros.replaceChildren(
    ...filtros.map((f) => {
      const b = boton('', f.texto, () => {
        filtro = f.id;
        pintarInsumos();
      });
      b.setAttribute('aria-pressed', String(f.id === filtro));
      return b;
    }),
  );
  ui.filtros.hidden = !filtros.length;
  const semanas = semanasDeCompras(filtrarCompras(numeros.gastos, filtro), ahora);
  ui.semanas.replaceChildren(
    ...semanas.map((s, i) =>
      grupoDeGastos({
        // Con un filtro puesto se abren todas: lo que se busca puede estar en una semana vieja.
        clave: (filtro === 'todos' ? 'compras ' : 'filtro ' + filtro + ' ') + s.clave,
        titulo: s.titulo + ' · ' + textoDeCompras(s.compras),
        total: s.total,
        filas: s.gastos.map((g) => filaDeGasto(g, ahora)),
        abierto: filtro !== 'todos' || i < 2,
      }),
    ),
  );
  ui.insumosVacio.hidden = numeros.gastos.some(esCompra);
}

// ---------- Arriendo y servicios ----------

function tarjetaDeLocal(local, ahora) {
  const tarjeta = elemento('article', 'local');
  const cabeza = elemento('div', 'local-cabeza');
  const editar = boton('enlace', 'Editar', () => abrirLocal(local));
  editar.setAttribute('aria-label', 'Editar ' + local.nombre);
  cabeza.append(elemento('h3', '', nombreDelLocal(local)), editar);
  tarjeta.append(cabeza);

  const estado = estadoDelArriendo(local, numeros.gastos, ahora);
  if (local.arriendo) {
    const renglon = elemento('p', 'local-arriendo');
    renglon.append(elemento('span', '', 'Arriendo · se paga el ' + local.diaDePago + ' de cada mes'), elemento('b', '', pesos(local.arriendo)));
    tarjeta.append(renglon);
  }
  if (estado.clase === 'propio') {
    tarjeta.append(elemento('p', 'ayuda', estado.titulo + '. ' + estado.detalle));
  } else {
    const caja = elemento('div', 'local-mes ' + estado.clase);
    caja.append(elemento('b', '', estado.titulo), elemento('small', '', estado.detalle));
    if (estado.pago) caja.append(boton('enlace', estado.pago.recibo ? 'Ver recibo' : 'Ponerle la foto del recibo', () => abrirGasto(estado.pago)));
    else caja.append(boton('primario', 'Marcar pagado y guardar el recibo', () => abrirArriendo(local, estado.mes)));
    tarjeta.append(caja);
  }

  const antes = mesesAnteriores(local, numeros.gastos, ahora);
  if (antes.length) {
    const fila = elemento('div', 'meses');
    for (const m of antes) {
      const chip = boton('mes-chip ' + (m.pago ? 'pago' : 'debe'), m.corto + ' ' + m.texto, () => (m.pago ? abrirGasto(m.pago) : abrirArriendo(local, m.mes)));
      chip.setAttribute('aria-label', 'Arriendo de ' + nombreDelMes(m.mes) + ': ' + m.texto + (m.pago ? '. Ver el pago' : '. Anotar el pago'));
      fila.append(chip);
    }
    tarjeta.append(fila);
  }
  return tarjeta;
}

function pintarFijos() {
  const ahora = new Date();
  // Un local que ya no se usa no sale en la lista, pero sus gastos siguen diciendo su nombre.
  const enUso = numeros.locales.filter((l) => l.activo);
  const alMes = arriendoAlMes(enUso);
  ui.mesTitulo.textContent = tituloDelMes(mesDe(ahora));
  ui.mesArriendo.textContent = alMes ? 'arriendo: ' + pesos(alMes) : '';
  ui.locales.replaceChildren(...enUso.map((l) => tarjetaDeLocal(l, ahora)));
  ui.localesVacio.hidden = enUso.length > 0;

  const meses = serviciosPorMes(numeros.gastos, ahora);
  ui.servicios.replaceChildren(
    ...meses.map((m, i) =>
      grupoDeGastos({
        clave: 'servicios ' + m.mes,
        titulo: m.titulo,
        // Lo que ya salió y lo que falta, solo cuando falta algo: con todo pago, el total lo dice todo. Y sin nada
        // pago todavía no se escribe «pagado $ 0».
        detalle: m.porPagar ? (m.pagado ? 'pagado ' + pesos(m.pagado) + ' · ' : '') + 'falta pagar ' + pesos(m.porPagar) : '',
        falta: m.porPagar > 0,
        total: m.pagado + m.porPagar,
        filas: m.gastos.map((g) => filaDeGasto(g, ahora)),
        abierto: i === 0 || m.porPagar > 0,
      }),
    ),
  );
  ui.serviciosVacio.hidden = meses.length > 0;
}

// ---------- La hoja de un gasto ----------

// Lo que se está anotando o mirando; null con la hoja cerrada.
//   modo      'compra' (insumo u otro), 'servicio' o 'arriendo'
//   original  el gasto guardado, si se abrió uno; null si es nuevo
//   demo      si es de la demostración (de práctica)
//   escoger   si la persona puede pasarlo a lo del taller: uno nuevo, anotado mirando la demostración
//   que       el insumo o el servicio escogido, 'otro', o '' si todavía no escoge
//   foto      la foto nueva del recibo ({ foto, miniatura, ancho, alto }), si tomó una
let forma = null;
// La dirección de la foto que se está mostrando (la guardada o la nueva), para soltarla al cerrar.
let urlFoto = '';

function ponerUrl(url) {
  if (urlFoto) URL.revokeObjectURL(urlFoto);
  urlFoto = url;
}

function faltaEnLaForma(texto, campo) {
  ui.g.falta.textContent = texto;
  ui.g.falta.hidden = !texto;
  if (texto && campo && campo.focus) campo.focus();
}

// «Estás mirando la demostración…»: igual en la hoja del gasto y en la del local.
function pintarPractica(partes, estado, cosa) {
  partes.practica.hidden = !(estado.demo || estado.escoger);
  partes.practicaTexto.textContent = estado.demo
    ? estado.escoger
      ? 'Estás mirando la demostración: ' + cosa + ' es de práctica y se quita con ella.'
      : conMayuscula(cosa) + ' es de la demostración: se quita con ella.'
    : conMayuscula(cosa) + ' queda en lo del taller, aparte de la demostración.';
  partes.deVerdadCaja.hidden = !estado.escoger;
  partes.deVerdad.checked = estado.escoger && !estado.demo;
}

const localDeLaForma = () => locales.find((l) => l.id === forma.local) || null;

function chip(texto, activo, alTocar) {
  const b = boton('chip-sugerencia' + (activo ? ' activo' : ''), texto, alTocar);
  b.setAttribute('aria-pressed', String(activo));
  return b;
}

function pintarFoto() {
  const hay = Boolean(urlFoto);
  ui.g.reciboVer.hidden = !hay;
  if (hay) ui.g.reciboFoto.src = urlFoto;
  ui.g.reciboTexto.textContent = hay
    ? forma.foto
      ? 'Foto nueva: queda guardada al tocar «Guardar».'
      : 'Toca la foto para verla grande.'
    : 'Todavía sin foto. Se puede guardar así y ponerla después.';
  ui.g.reciboBoton.textContent = hay ? 'Cambiar la foto' : 'Tomar o escoger la foto';
}

// Pone en la hoja lo que depende de lo escogido (la clase de gasto, si ya se pagó, si es de práctica). Lo que la
// persona escribe (detalle, valor, fecha) no se toca aquí: se llena una vez, al abrir.
function pintarForma() {
  const { modo, original } = forma;
  const otro = forma.que === 'otro';
  const pagado = modo !== 'servicio' || ui.g.pagado.checked;
  const local = localDeLaForma();

  ui.g.titulo.textContent = original
    ? nombreDelGasto(original, locales)
    : modo === 'arriendo'
      ? 'Arriendo de ' + nombreDelMes(forma.mes) + (local ? ' · ' + local.nombre : '')
      : modo === 'servicio'
        ? 'Anotar servicio'
        : 'Anotar gasto';
  // Un renglón de ayuda donde hace falta: de cuál local es el arriendo, o qué hacer con un servicio sin pagar.
  const nota = modo === 'arriendo' && local
    ? nombreDelLocal(local) + (local.arriendo ? ' · se paga el ' + local.diaDePago + ' de cada mes' : '')
    : modo === 'servicio' && original && !original.pagado && !pagado
      ? 'Cuando se pague, marca «Ya se pagó» y ponle la foto del recibo.'
      : '';
  ui.g.nota.textContent = nota;
  ui.g.nota.hidden = !nota;
  pintarPractica(ui.g, forma, 'este gasto');

  // Qué se compró, o cuál servicio.
  ui.g.queCaja.hidden = modo === 'arriendo';
  ui.g.queTitulo.textContent = modo === 'servicio' ? '¿Cuál servicio?' : '¿Qué se compró?';
  const lista = modo === 'servicio' ? SERVICIOS : INSUMOS;
  ui.g.que.replaceChildren(
    ...[...lista, { id: 'otro', nombre: 'Otro' }].map((x) =>
      chip(x.nombre, forma.que === x.id, () => {
        forma.que = x.id;
        faltaEnLaForma('');
        pintarForma();
      }),
    ),
  );
  // El detalle: en un insumo es opcional (el color, la cantidad); en «Otro» es el nombre del gasto, y hace falta.
  ui.g.detalleCaja.hidden = modo === 'arriendo' || (modo === 'servicio' && !otro);
  ui.g.detalleTitulo.textContent = otro ? (modo === 'servicio' ? '¿Cuál? Escríbelo' : '¿Qué fue? Escríbelo') : 'Detalle (color, cantidad…)';
  ui.g.detalle.placeholder = otro ? (modo === 'servicio' ? 'Vigilancia' : 'Arreglo del compresor') : 'base gris, 1 galón';

  ui.g.valorTitulo.textContent = modo === 'arriendo' ? '¿Cuánto se pagó?' : modo === 'servicio' ? '¿De cuánto es?' : '¿Cuánto costó?';
  ui.g.fechaTitulo.textContent = modo === 'compra' ? '¿Cuándo?' : pagado ? '¿Cuándo se pagó?' : '¿Cuándo vence?';
  // Lo pagado no puede ser de mañana; un servicio sin pagar sí vence después.
  ui.g.fecha.max = pagado ? campoDeFecha(new Date()) : '';
  ui.g.pagadoCaja.hidden = modo !== 'servicio';

  // Los locales y los carros son los de su misma clase: a un gasto del taller no se le pone un local inventado.
  const susLocales = locales.filter((l) => l.demo === forma.demo && (l.activo || l.id === forma.local));
  ui.g.localCaja.hidden = modo === 'arriendo' || !susLocales.length;
  ui.g.local.replaceChildren(
    ...susLocales.map((l) =>
      chip(l.nombre, forma.local === l.id, () => {
        // Tocar el escogido lo suelta: una compra puede no ser de ningún local.
        forma.local = forma.local === l.id ? '' : l.id;
        pintarForma();
      }),
    ),
  );
  const susCarros = carros.filter((c) => Boolean(c.demo) === forma.demo && !c.entregado).sort((a, b) => (a.placa < b.placa ? -1 : 1));
  const opciones = [['', 'Ninguno: fue para el taller'], ...susCarros.map((c) => [c.placa, c.placa + ' · ' + (nombreCompletoDelCarro(c) || 'Sin marca')])];
  // El carro que ya tenía anotado sigue saliendo aunque ya lo hayan entregado.
  if (forma.placa && !opciones.some(([placa]) => placa === forma.placa)) opciones.push([forma.placa, forma.placa]);
  ui.g.placaCaja.hidden = modo !== 'compra' || opciones.length < 2;
  ui.g.placa.replaceChildren(
    ...opciones.map(([placa, texto]) => {
      const opcion = elemento('option', '', texto);
      opcion.value = placa;
      return opcion;
    }),
  );
  ui.g.placa.value = forma.placa;

  pintarFoto();
  ui.g.guardar.textContent = modo === 'servicio' ? 'Guardar servicio' : modo === 'arriendo' ? 'Guardar el pago' : 'Guardar gasto';
  ui.g.borrar.hidden = !original;
  ui.g.borrar.textContent = modo === 'arriendo' ? 'Borrar este pago' : modo === 'servicio' ? 'Borrar este servicio' : 'Borrar este gasto';
}

function abrirForma({ modo, original = null, local = '', mes = '', demo, valor = 0 }) {
  if (!almacen) return;
  const ahora = new Date();
  const enDemo = numeros.vista === 'demo';
  forma = {
    modo,
    original,
    demo: original ? original.demo : demo === undefined ? enDemo : demo,
    escoger: !original && modo !== 'arriendo' && enDemo,
    que: original ? (original.tipo === 'otro' || (original.tipo === 'servicio' && !original.que) ? 'otro' : original.que) : '',
    local: original ? original.local : local,
    placa: original ? original.placa : '',
    mes: original ? original.mes : mes,
    foto: null,
  };
  ponerUrl('');
  ui.g.detalle.value = original ? original.detalle : '';
  ui.g.valor.value = miles(original ? original.valor : valor);
  ui.g.fecha.value = campoDeFecha(original ? original.fecha : ahora);
  ui.g.pagado.checked = original ? original.pagado : true;
  ui.g.guardar.disabled = false;
  faltaEnLaForma('');
  pintarForma();
  ui.g.dialogo.showModal();
  // showModal pone el cursor en el primer campo. En el pago del arriendo ese campo es el valor, que ya viene escrito:
  // en el celular saldría el teclado tapando media hoja, cuando lo que falta es la foto. El foco va al título.
  ui.g.titulo.focus();
  mostrarFotoGuardada(forma);
}

// La foto que el gasto ya tenía. Se pide después de abrir: la hoja no espera a la foto para salir.
async function mostrarFotoGuardada(deEsta) {
  if (!deEsta.original || !deEsta.original.recibo) return;
  try {
    const recibo = await almacen.verRecibo(deEsta.original.recibo);
    // Mientras llegaba pudieron cerrar la hoja, abrir otro gasto o tomar una foto nueva.
    if (forma !== deEsta || deEsta.foto || !recibo) return;
    ponerUrl(URL.createObjectURL(recibo.foto));
    pintarFoto();
  } catch (e) {
    console.warn(e);
  }
}

const abrirCompra = () => abrirForma({ modo: 'compra' });
const abrirServicio = () => abrirForma({ modo: 'servicio' });
// El pago del arriendo de un local en un mes: llega con lo que el local paga, y es de donde sea el local.
const abrirArriendo = (local, mes) => abrirForma({ modo: 'arriendo', local: local.id, mes, demo: local.demo, valor: local.arriendo });
const abrirGasto = (gasto) => abrirForma({ modo: gasto.tipo === 'arriendo' ? 'arriendo' : gasto.tipo === 'servicio' ? 'servicio' : 'compra', original: gasto });

ui.anotarGasto.addEventListener('click', abrirCompra);
ui.anotarServicio.addEventListener('click', abrirServicio);

// «290.000» mientras se escribe: con los puntos se ve si sobra o falta un cero.
for (const campo of [ui.g.valor, ui.l.arriendo]) {
  campo.addEventListener('input', () => {
    campo.value = miles(pesosEscritos(campo.value));
  });
}

ui.g.pagado.addEventListener('change', () => {
  if (!forma) return;
  // Al marcarlo pagado, la fecha deja de ser la del vencimiento: se pagó hoy, mientras no digan otra cosa.
  if (ui.g.pagado.checked) ui.g.fecha.value = campoDeFecha(new Date());
  faltaEnLaForma('');
  pintarForma();
});

ui.g.deVerdad.addEventListener('change', () => {
  if (!forma || !forma.escoger) return;
  forma.demo = !ui.g.deVerdad.checked;
  // El local y el carro escogidos eran de la otra clase.
  forma.local = '';
  forma.placa = '';
  pintarForma();
});

ui.g.placa.addEventListener('change', () => {
  if (forma) forma.placa = ui.g.placa.value;
});

ui.g.reciboBoton.addEventListener('click', () => ui.g.archivo.click());

ui.g.archivo.addEventListener('change', async () => {
  const archivo = ui.g.archivo.files && ui.g.archivo.files[0];
  // Se vacía para que escoger otra vez la misma foto vuelva a avisar.
  ui.g.archivo.value = '';
  if (!archivo || !forma) return;
  if (!String(archivo.type || '').startsWith('image/')) {
    faltaEnLaForma('Eso no es una foto. Si el recibo está en PDF, tómale un pantallazo y escoge el pantallazo.');
    return;
  }
  const deEsta = forma;
  faltaEnLaForma('');
  ui.g.reciboTexto.textContent = 'Preparando la foto…';
  let reducida;
  try {
    reducida = await reducirFoto(archivo);
  } catch (e) {
    // Sin memoria de imagen no hay cómo reducirla, pero la foto ya está: se guarda como vino.
    console.warn(e);
    reducida = { foto: archivo, miniatura: archivo, ancho: 0, alto: 0 };
  }
  if (forma !== deEsta) return;
  forma.foto = reducida;
  ponerUrl(URL.createObjectURL(reducida.foto));
  pintarFoto();
});

ui.g.reciboVer.addEventListener('click', () => {
  if (!urlFoto) return;
  ui.foto.foto.src = urlFoto;
  ui.foto.dialogo.showModal();
});
ui.foto.cerrar.addEventListener('click', () => ui.foto.dialogo.close());
ui.foto.foto.addEventListener('click', () => ui.foto.dialogo.close());

ui.g.cancelar.addEventListener('click', () => ui.g.dialogo.close());
// Se cierre como se cierre (Cancelar, Guardar o la tecla Esc), se suelta la foto y se olvida lo que había.
ui.g.dialogo.addEventListener('close', () => {
  forma = null;
  ponerUrl('');
});

ui.g.forma.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!forma || !almacen) return;
  const { modo, original } = forma;
  const ahora = new Date();
  const otro = forma.que === 'otro';
  const pagado = modo !== 'servicio' || ui.g.pagado.checked;
  const escrita = ui.g.fecha.value;
  // Si no le cambiaron el día, la fecha se queda con la hora que tenía: el orden de la lista no se mueve.
  const fecha = original && campoDeFecha(original.fecha) === escrita ? original.fecha : fechaDeCampo(escrita, ahora);
  const datos = {
    ...(original || {}),
    tipo: modo === 'arriendo' ? 'arriendo' : modo === 'servicio' ? 'servicio' : otro ? 'otro' : 'insumo',
    que: otro ? '' : forma.que,
    detalle: ui.g.detalleCaja.hidden ? '' : ui.g.detalle.value,
    valor: pesosEscritos(ui.g.valor.value),
    fecha,
    mes: modo === 'compra' ? '' : forma.mes || mesDe(fecha),
    local: forma.local,
    placa: modo === 'compra' ? forma.placa : '',
    pagado,
    demo: forma.demo,
  };
  if (modo !== 'arriendo' && !forma.que) {
    faltaEnLaForma(modo === 'servicio' ? 'Escoge cuál servicio es.' : 'Escoge qué se compró.');
    return;
  }
  const falta = faltaEnElGasto(crearGasto(datos, ahora.toISOString()));
  if (falta) {
    faltaEnLaForma(falta, /costó|pagó/.test(falta) ? ui.g.valor : ui.g.detalle);
    return;
  }
  if (pagado && campoDeFecha(fecha) > campoDeFecha(ahora)) {
    faltaEnLaForma(modo === 'servicio' ? 'Ese día todavía no llega. Si aún no se paga, quítale la marca a «Ya se pagó».' : 'Ese día todavía no llega.', ui.g.fecha);
    return;
  }
  ui.g.guardar.disabled = true;
  try {
    const guardado = await almacen.guardarGasto(datos, forma.foto, ahora.toISOString());
    // Lo que se acaba de anotar tiene que verse: sin filtro que lo esconda y con su semana abierta.
    if (!original) filtro = 'todos';
    if (esCompra(guardado)) abiertos.set('compras ' + semanaDe(new Date(guardado.fecha)).inicio.getTime(), true);
    else if (guardado.tipo === 'servicio') abiertos.set('servicios ' + guardado.mes, true);
    const pasoALoDelTaller = !original && !guardado.demo && numeros.vista === 'demo';
    ui.g.dialogo.close();
    if (pasoALoDelTaller) preferir('real');
    await recargar();
    avisar(pasoALoDelTaller && numeros.elegir ? 'Quedó anotado en lo del taller. La demostración sigue aparte: para verla, toca «Demostración».' : '');
  } catch (error) {
    faltaEnLaForma('No se pudo guardar: ' + mensajeParaLaPantalla(error, 'vuelve a intentarlo.'));
  } finally {
    ui.g.guardar.disabled = false;
  }
});

ui.g.borrar.addEventListener('click', async () => {
  if (!forma || !forma.original || !almacen) return;
  const gasto = forma.original;
  if (!confirm('¿Borrar «' + nombreDelGasto(gasto, locales) + '», de ' + pesos(gasto.valor) + '? Se va también la foto de su recibo. No se puede deshacer.')) return;
  try {
    await almacen.borrarGasto(gasto.id);
    ui.g.dialogo.close();
    await recargar();
  } catch (error) {
    faltaEnLaForma('No se pudo borrar: ' + mensajeParaLaPantalla(error, 'vuelve a intentarlo.'));
  }
});

// ---------- La hoja de un local ----------

let formaLocal = null; // { original, demo, escoger }

function faltaEnElLocal(texto, campo) {
  ui.l.falta.textContent = texto;
  ui.l.falta.hidden = !texto;
  if (texto && campo && campo.focus) campo.focus();
}

function abrirLocal(original = null) {
  if (!almacen) return;
  const enDemo = numeros.vista === 'demo';
  formaLocal = { original, demo: original ? original.demo : enDemo, escoger: !original && enDemo };
  ui.l.titulo.textContent = original ? 'Editar ' + original.nombre : 'Agregar local';
  ui.l.nombre.value = original ? original.nombre : '';
  ui.l.uso.value = original ? original.uso : '';
  ui.l.arriendo.value = miles(original ? original.arriendo : 0);
  ui.l.dia.value = original && original.arriendo ? String(original.diaDePago) : '';
  ui.l.quitar.hidden = !original;
  ui.l.guardar.disabled = false;
  faltaEnElLocal('');
  pintarPractica(ui.l, formaLocal, 'este local');
  ui.l.dialogo.showModal();
  // En un local nuevo el cursor queda en el nombre, que es lo primero que se escribe (lo pone showModal). Al
  // corregir uno no: saldría el teclado encima de lo que se vino a mirar.
  if (original) ui.l.titulo.focus();
}

ui.agregarLocal.addEventListener('click', () => abrirLocal());
ui.l.cancelar.addEventListener('click', () => ui.l.dialogo.close());
ui.l.dialogo.addEventListener('close', () => {
  formaLocal = null;
});

ui.l.deVerdad.addEventListener('change', () => {
  if (!formaLocal || !formaLocal.escoger) return;
  formaLocal.demo = !ui.l.deVerdad.checked;
  pintarPractica(ui.l, formaLocal, 'este local');
});

ui.l.forma.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!formaLocal || !almacen) return;
  const { original } = formaLocal;
  const nombre = ui.l.nombre.value.trim();
  if (!nombre) {
    faltaEnElLocal('Ponle un nombre al local, por ejemplo «Local 1».', ui.l.nombre);
    return;
  }
  const arriendo = pesosEscritos(ui.l.arriendo.value);
  const dia = pesosEscritos(ui.l.dia.value);
  if (arriendo && !(dia >= 1 && dia <= 31)) {
    faltaEnElLocal('¿Qué día del mes se paga el arriendo? Un número del 1 al 31.', ui.l.dia);
    return;
  }
  ui.l.guardar.disabled = true;
  try {
    const guardado = await almacen.guardarLocal({ ...(original || {}), nombre, uso: ui.l.uso.value, arriendo, diaDePago: dia || (original ? original.diaDePago : 5), demo: formaLocal.demo });
    const pasoALoDelTaller = !original && !guardado.demo && numeros.vista === 'demo';
    ui.l.dialogo.close();
    if (pasoALoDelTaller) preferir('real');
    await recargar();
    avisar(pasoALoDelTaller && numeros.elegir ? 'El local quedó en lo del taller. La demostración sigue aparte: para verla, toca «Demostración».' : '');
  } catch (error) {
    faltaEnElLocal('No se pudo guardar: ' + mensajeParaLaPantalla(error, 'vuelve a intentarlo.'));
  } finally {
    ui.l.guardar.disabled = false;
  }
});

// Quitar un local: si ya tiene gastos anotados no se borra (sus gastos lo siguen nombrando), se deja de usar.
ui.l.quitar.addEventListener('click', async () => {
  if (!formaLocal || !formaLocal.original || !almacen) return;
  const local = formaLocal.original;
  const conGastos = gastos.some((g) => g.local === local.id);
  const pregunta = conGastos
    ? '¿Dejar de usar «' + local.nombre + '»? Sale de esta lista y no se le vuelve a pedir el arriendo. Los gastos que tiene anotados se quedan.'
    : '¿Quitar «' + local.nombre + '»? No tiene gastos anotados.';
  if (!confirm(pregunta)) return;
  try {
    if (conGastos) await almacen.guardarLocal({ ...local, activo: false });
    else await almacen.borrarLocal(local.id);
    ui.l.dialogo.close();
    await recargar();
  } catch (error) {
    faltaEnElLocal('No se pudo quitar: ' + mensajeParaLaPantalla(error, 'vuelve a intentarlo.'));
  }
});

// ---------- Demostración ----------

async function pintarDemo() {
  if (!almacen) {
    ui.demo.hidden = true;
    return;
  }
  const oferta = ofertaDeLaDemo(await estadoDemo(almacen));
  ui.demoTexto.textContent = oferta.texto;
  ui.demoBoton.textContent = oferta.boton;
  ui.demoBoton.dataset.accion = oferta.accion;
  ui.demoQuitar.hidden = !oferta.quitarAparte;
  ui.demo.hidden = false;
}

async function demoHacer(accion, b) {
  if (!almacen) return;
  b.disabled = true;
  try {
    if (accion === 'quitar') {
      if (!confirm(PREGUNTA_AL_QUITAR)) return;
      await quitarLaDemostracion(almacen);
      preferir('real');
    } else {
      if (accion === 'actualizar') {
        // La que hay es de otra semana o de una versión anterior (demo.js, `deAntes`): se cambia entera.
        if (!confirm(PREGUNTA_AL_PONER_AL_DIA)) return;
        await actualizarLaDemostracion(almacen);
      } else {
        await cargarDemo(almacen);
      }
      // Quien la carga quiere verla.
      preferir('demo');
    }
    avisar('');
    await recargar();
  } catch (e) {
    avisar('No se pudo: ' + mensajeParaLaPantalla(e, 'vuelve a intentarlo.'));
  } finally {
    b.disabled = false;
  }
}

ui.demoBoton.addEventListener('click', () => demoHacer(ui.demoBoton.dataset.accion, ui.demoBoton));
ui.demoQuitar.addEventListener('click', () => demoHacer('quitar', ui.demoQuitar));

// ---------- Arranque ----------

async function cargar() {
  if (!almacen) return;
  carros = await almacen.listar();
  empleados = await almacen.listarEmpleados();
  gastos = await almacen.listarGastos();
  locales = await almacen.listarLocales();
  numeros = numerosDeQuien(carros, empleados, preferida, { gastos, locales });
}

async function pintar() {
  pintarVista();
  pintarPartes();
  if (parte === 'insumos') pintarInsumos();
  else pintarFijos();
  await pintarDemo();
}

async function recargar() {
  await cargar();
  await pintar();
}

async function arrancar() {
  document.title = tituloDePagina('Gastos');
  try {
    almacen = await abrirAlmacen();
  } catch (e) {
    avisar('Este navegador no guarda el registro: ' + mensajeParaLaPantalla(e, 'puede ser una ventana de incógnito o que falte espacio') + '. Aquí no se pueden anotar gastos.');
    for (const b of [ui.anotarGasto, ui.agregarLocal, ui.anotarServicio]) b.disabled = true;
  }
  await cargar();
  await mostrarParte(new URL(location.href).searchParams.get('p'));
}

// Gancho para las pruebas automáticas.
window.__gastos = {
  listo: arrancar(),
  recargar,
  mostrarParte,
  abrirCompra,
  abrirServicio,
  get gastos() {
    return gastos;
  },
  get locales() {
    return locales;
  },
  get numeros() {
    return numeros;
  },
  get almacen() {
    return almacen;
  },
  get forma() {
    return forma;
  },
};
