// La página de mecánica (mecanica.html): el mecánico dice hablando qué se le va a hacer al carro, revisa lo que la app
// entendió, lo guarda y ve la pieza por dentro del carro.
//
// Aquí solo se pinta y se atienden los toques. Lo que se entiende está en entender.js; las preguntas y las correcciones,
// en revision.js; el micrófono, en dictado.js; y el 3D, en carro-por-dentro.js, que se pide al llegar allá.
//
// Reglas:
//   · Nada se guarda mientras quede algo por contestar. Lo que ya estaba guardado sí se corrige y queda de una vez.
//   · Lo dictado y lo contestado se recuerdan en esta pestaña: el iPhone recarga la página cuando le falta memoria.
//   · Aquí no se escriben datos del cliente.
import { CLAVE_GUARDADO, formatearPlaca, normalizarPlaca } from '../estado.js';
import { abrirAlmacen, avisoDeBorrador, crearCarro, deserializarCarro, mensajeDelRegistro, nombreCompletoDelCarro, piezasDelCarro, serializarCarro } from '../garaje.js';
import { campoDeFecha, miles, pesosEscritos } from '../gastos-cuentas.js';
import { tituloDePagina } from '../marca.js';
import { pesos } from '../tablero.js';
import { textoDeEntrega } from '../trabajos.js';
import { ACCIONES, buscarPiezas, nombreDelTrabajo, piezaMecanica } from './catalogo-mecanico.js';
import { comoSeDicta, crearDictado } from './dictado.js';
import { dondeQueda } from './donde-queda.js';
import { normalizar } from './palabras.js';
import { SERVICIOS, accionesPara, agregarTrabajo, cambiarTrabajo, contestar, desdeGuardado, loQueFalta, paraGuardar, ponerEntrega, ponerGarantia, ponerValor, preguntas, quitar, revisar, sumar } from './revision.js';
import { videoDe } from './videos.js';

const $ = (id) => document.getElementById(id);
const ui = {
  volver: $('volver'), placa: $('placa'), aviso: $('aviso'),
  decir: $('decir'), decirTitulo: $('decir-titulo'), dicho: $('dicho'), dictadoAviso: $('dictado-aviso'), listo: $('listo'), microfono: $('microfono'), microfonoTexto: $('microfono-texto'), notaTeclado: $('nota-teclado'),
  trabajo: $('trabajo'), trabajoTitulo: $('trabajo-titulo'), carro: $('carro'), trabajoNota: $('trabajo-nota'), tarjetas: $('tarjetas'), agregar: $('agregar'), dijiste: $('dijiste'), dijisteTexto: $('dijiste-texto'),
  guardar: $('guardar'), verDentro: $('ver-dentro'), decirMas: $('decir-mas'), latoneria: $('latoneria'),
  ver: $('ver'), visor: $('visor-mec'), visorDice: $('visor-dice'), visorTexto: $('visor-texto'), visorOtraVez: $('visor-otra-vez'),
  dentro: $('dentro'), dentroVistas: $('dentro-vistas'), verPintado: $('ver-pintado'), verPorDentro: $('ver-por-dentro'), dentroAviso: $('dentro-aviso'), cuales: $('cuales'), dentroTitulo: $('dentro-titulo'), dentroDonde: $('dentro-donde'), dentroNota: $('dentro-nota'), dentroHace: $('dentro-hace'), verSola: $('ver-sola'), verVideo: $('ver-video'), verVideoDura: $('ver-video-dura'), verVideoPesa: $('ver-video-pesa'), dentroFaltan: $('dentro-faltan'), dentroReferencia: $('dentro-referencia'), dentroCredito: $('dentro-credito'),
  sola: $('sola'), solaVistas: $('sola-vistas'), verElla: $('ver-ella'), verConjunto: $('ver-conjunto'), solaTitulo: $('sola-titulo'), solaHace: $('sola-hace'), solaVolver: $('sola-volver'),
  video: $('video'), pelicula: $('pelicula'), videoFalla: $('video-falla'), videoOtraVez: $('video-otra-vez'), videoTitulo: $('video-titulo'), videoCuenta: $('video-cuenta'), videoDura: $('video-dura'), videoMuestra: $('video-muestra'), videoVolver: $('video-volver'),
};
const uiPieza = { hoja: $('hoja-pieza'), titulo: $('pieza-titulo'), busca: $('pieza-busca'), buscar: $('pieza-buscar'), lista: $('pieza-lista'), escogida: $('pieza-escogida'), nombre: $('pieza-nombre'), senas: $('pieza-senas'), otra: $('pieza-otra'), falta: $('pieza-falta'), listo: $('pieza-listo'), cancelar: $('pieza-cancelar'), quitar: $('pieza-quitar') };
const uiValor = { hoja: $('hoja-valor'), titulo: $('valor-titulo'), total: $('valor-total'), mano: $('valor-mano'), abono: $('valor-abono'), falta: $('valor-falta'), cancelar: $('valor-cancelar') };
const uiEntrega = { hoja: $('hoja-entrega'), titulo: $('entrega-titulo'), dias: $('entrega-dias'), dia: $('entrega-dia'), hora: $('entrega-hora'), falta: $('entrega-falta'), cancelar: $('entrega-cancelar'), nada: $('entrega-nada') };
const uiGarantia = { hoja: $('hoja-garantia'), titulo: $('garantia-titulo'), opciones: $('garantia-opciones'), cancelar: $('garantia-cancelar') };

const direccion = new URL(location.href);
const placa = normalizarPlaca(direccion.searchParams.get('placa') || '');

let almacen = null; // sin registro, el carro vive en el borrador (localStorage)
let carro = crearCarro({ placa });
let pantalla = '';
let guardando = false;

// Lo que se está revisando y no está guardado todavía. `dictada` es el texto de donde salió; vacío si lo que cambió fue a
// mano. `base` es lo que ya había cuando se va a decir otra cosa.
let revision = null;
let dictada = '';
let base = null;

const loGuardado = () => (carro.mecanica && carro.mecanica.trabajos.length ? carro.mecanica : null);
const vigente = () => revision || desdeGuardado(loGuardado());
const conPlaca = (pagina) => pagina + '?placa=' + placa;
const conMayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);

// ---------- Armar nodos ----------

function crear(etiqueta, { clase = '', texto = '', alTocar = null, ...atributos } = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  if (etiqueta === 'button') nodo.type = 'button';
  if (clase) nodo.className = clase;
  if (texto) nodo.textContent = texto;
  for (const [nombre, valor] of Object.entries(atributos)) nodo.setAttribute(nombre, valor);
  if (alTocar) nodo.addEventListener('click', alTocar);
  nodo.append(...hijos.filter(Boolean));
  return nodo;
}
const icono = (cual) => crear('i', { clase: 'icono i-' + cual, 'aria-hidden': 'true' });

// Un grupo de opciones de las que se escoge una.
function opciones(titulo, lista, escogida, alEscoger) {
  const botones = lista.map(([valor, nombre]) => crear('button', { clase: 'opcion-mec', texto: nombre, 'aria-pressed': String(valor === escogida), alTocar: () => alEscoger(valor) }));
  return crear('div', { clase: 'opciones-mec', role: 'group', 'aria-label': titulo }, ...botones);
}

let avisoDeSiempre = '';
function avisar(texto = '', bueno = false) {
  const dice = texto || avisoDeSiempre;
  ui.aviso.textContent = dice;
  ui.aviso.hidden = !dice;
  ui.aviso.classList.toggle('buena', Boolean(bueno && texto));
}

// ---------- Recordar, por si se recarga ----------

const CLAVE_SESION = 'taller-pintura:mecanica:' + placa;

function recordar() {
  try {
    if (!revision && !ui.dicho.value.trim()) sessionStorage.removeItem(CLAVE_SESION);
    else sessionStorage.setItem(CLAVE_SESION, JSON.stringify({ escrito: ui.dicho.value, dictada, base, revision }));
  } catch {
    /* sin ese almacén, lo dictado solo se pierde si se recarga */
  }
}

function acordarse() {
  try {
    const s = JSON.parse(sessionStorage.getItem(CLAVE_SESION) || 'null');
    if (!s) return;
    ui.dicho.value = s.escrito || '';
    dictada = s.dictada || '';
    base = s.base && Array.isArray(s.base.trabajos) ? s.base : null;
    revision = s.revision && Array.isArray(s.revision.trabajos) ? s.revision : null;
  } catch {
    /* lo que había no se entiende: se empieza de nuevo */
  }
}

// ---------- Ir y volver ----------

const PANTALLAS = { decir: [ui.decir], trabajo: [ui.trabajo], dentro: [ui.ver, ui.dentro], sola: [ui.ver, ui.sola], video: [ui.video] };
const TITULOS = { decir: ui.decirTitulo, trabajo: ui.trabajoTitulo, dentro: ui.dentroTitulo, sola: ui.solaTitulo, video: ui.videoTitulo };

const SI_NO_SE_PUEDE = { video: 'dentro', sola: 'dentro', dentro: 'trabajo' };

const sePuedeVer = (r) => r.trabajos.some((t) => dondeQueda(t));
function sePuede(nombre) {
  if (nombre === 'decir') return true;
  if (nombre === 'trabajo') return Boolean(revision || loGuardado());
  if (!PANTALLAS[nombre] || !loGuardado() || !sePuedeVer(loGuardado())) return false;
  if (nombre === 'video') return Boolean(videoDe(elQueSeMira().t));
  return nombre === 'dentro' || (elQueSeMira().v.sola && !noAbre);
}

const pila = () => (history.state && Array.isArray(history.state.pila) ? history.state.pila : [pantalla]);

function ir(nombre) {
  history.pushState({ ...history.state, pila: [...pila(), nombre] }, '');
  mostrar(nombre);
}

// Si por ahí se vino, se devuelve por ahí: así el «atrás» del teléfono y el de la pantalla son el mismo.
function volverA(nombre) {
  const camino = pila();
  const donde = camino.slice(0, -1).lastIndexOf(nombre);
  if (donde >= 0) {
    history.go(donde - (camino.length - 1));
    return;
  }
  history.replaceState({ pila: [nombre] }, '');
  mostrar(nombre);
}

function ponerVolver() {
  const [texto, destino] = {
    decir: loGuardado() ? ['El trabajo', 'trabajo'] : ['Trabajos', ''],
    trabajo: dictada ? ['Hablar otra vez', 'decir'] : ['Trabajos', ''],
    dentro: ['El trabajo', 'trabajo'],
    sola: ['El carro por dentro', 'dentro'],
    video: ['El carro por dentro', 'dentro'],
  }[pantalla];
  ui.volver.textContent = '‹ ' + texto;
  volverAdentro = destino;
}
let volverAdentro = '';
ui.volver.addEventListener('click', (e) => {
  if (!volverAdentro) return;
  e.preventDefault();
  volverA(volverAdentro);
});

function mostrar(pedida) {
  let nombre = pedida;
  while (!sePuede(nombre)) nombre = SI_NO_SE_PUEDE[nombre] || 'decir';
  const cambio = nombre !== pantalla;
  if (cambio) {
    callarElMicrofono();
    ui.pelicula.pause();
    avisar();
  }
  pantalla = nombre;
  for (const partes of Object.values(PANTALLAS)) for (const parte of partes) parte.hidden = true;
  for (const parte of PANTALLAS[nombre]) parte.hidden = false;
  ({ decir: pintarDecir, trabajo: pintarTrabajo, dentro: pintarDentro, sola: pintarSola, video: pintarVideo })[nombre]();
  ponerVolver();
  if (enEl3d()) verEn3d();
  else if (nombre === 'trabajo' && sePuedeVer(vigente())) setTimeout(calentar, 250); // que primero se pinte esto
  if (!cambio) return;
  $('cuerpo').scrollTop = 0;
  if (yaArranco) TITULOS[nombre].focus({ preventScroll: true });
}

// ---------- Decirlo ----------

const Reconocedor = window.SpeechRecognition || window.webkitSpeechRecognition;
const modo = comoSeDicta({ userAgent: navigator.userAgent, maxTouchPoints: navigator.maxTouchPoints, Reconocedor });
const dictado = modo === 'teclado' ? null : crearDictado({ Reconocedor, android: modo === 'android', alCambiar: alOir });
const EN_SILENCIO = { estado: 'quieto', aviso: '' };
let oido = EN_SILENCIO;

const TEXTO_DEL_MICROFONO = { quieto: 'Toca y dímelo', abriendo: 'Un momento…', oyendo: 'Te estoy oyendo · toca para parar', cerrando: 'Ya casi…' };
const AVISO_DEL_DICTADO = {
  'no-oigo': 'No te oigo. Acércate el celular, o escríbelo en la caja.',
  callado: 'Como dejaste de hablar, cerré el micrófono. Tócalo si falta algo.',
  bloqueado: 'El navegador no deja usar el micrófono. Dale permiso en los ajustes de la página, o toca la caja y usa el del teclado.',
  'sin-internet': 'Sin internet no te puedo oír. Escríbelo en la caja.',
  'sin-microfono': 'Este aparato no tiene micrófono. Escríbelo en la caja.',
  'no-sirve': 'El dictado falló. Tócalo otra vez, o escríbelo en la caja.',
};

function crecer() {
  if (!ui.dicho.scrollHeight) return;
  ui.dicho.style.height = 'auto';
  ui.dicho.style.height = ui.dicho.scrollHeight + 4 + 'px';
}

function pintarDecir() {
  const oyendo = oido.estado !== 'quieto';
  ui.decirTitulo.textContent = loGuardado() ? '¿Qué más se le hace?' : 'Dime qué se le va a hacer';
  ui.microfonoTexto.textContent = dictado ? TEXTO_DEL_MICROFONO[oido.estado] : 'Toca y usa el micrófono del teclado';
  ui.microfono.classList.toggle('oyendo', oido.estado === 'oyendo');
  ui.microfono.setAttribute('aria-pressed', String(oyendo));
  ui.dicho.readOnly = oyendo;
  ui.dictadoAviso.textContent = AVISO_DEL_DICTADO[oido.aviso] || '';
  ui.dictadoAviso.hidden = !oido.aviso;
  ui.listo.hidden = oyendo || !ui.dicho.value.trim();
  ui.notaTeclado.hidden = Boolean(dictado);
  crecer();
}

function alOir({ estado, texto, aviso }) {
  const loParo = oido.estado === 'cerrando';
  oido = { estado, aviso };
  ui.dicho.value = texto;
  recordar();
  pintarDecir();
  ui.dicho.scrollTop = ui.dicho.scrollHeight || 0;
  // Lo paró él: ya dijo todo. Si se cerró solo, se queda aquí y él decide.
  if (estado === 'quieto' && loParo && !aviso && texto.trim()) entenderLoDicho();
}

function callarElMicrofono() {
  if (!dictado || !dictado.activo) return;
  dictado.soltar();
  oido = EN_SILENCIO;
}

ui.microfono.addEventListener('click', () => {
  if (!dictado) ui.dicho.focus();
  else if (dictado.activo) dictado.parar();
  else dictado.empezar(ui.dicho.value);
});
ui.dicho.addEventListener('input', () => {
  recordar();
  pintarDecir();
});

function entenderLoDicho() {
  const texto = ui.dicho.value.trim();
  if (!texto) return;
  // Volvió a la caja y no cambió nada: lo que ya contestó sigue contestado.
  if (!revision || dictada !== texto) {
    const antes = base || (loGuardado() && desdeGuardado(loGuardado()));
    const nueva = revisar(texto);
    revision = antes ? sumar(antes, nueva) : nueva;
    dictada = texto;
  }
  recordar();
  ir('trabajo');
}
ui.listo.addEventListener('click', entenderLoDicho);

ui.decirMas.addEventListener('click', () => {
  base = vigente();
  dictada = '';
  ui.dicho.value = '';
  recordar();
  ir('decir');
});

// ---------- «Esto entendí» ----------

// Cuando la pregunta ya dice la respuesta («¿son $ 280.000?») se contesta con «Sí».
const SE_CONTESTA_CON_SI = new Set(['miles', 'corregido', 'muy-alto', 'cada', 'suma', 'calculada']);

function pregunta(d) {
  const boton = (texto, alTocar, si = false) => crear('button', { clase: 'boton' + (si ? ' si' : ''), texto, alTocar });
  const responder = (valor) => () => cambiar(contestar(vigente(), d.clave, valor), d.tarjeta);
  const quitarla = () => cambiar(quitar(vigente(), d.clave), d.tarjeta);
  const conSi = d.opciones.length === 1 && SE_CONTESTA_CON_SI.has(d.codigo);
  const deUnTrabajo = vigente().trabajos.find((t) => t.clave === d.tarjeta);
  let nota = '';
  let botones = d.opciones.map((o) => boton(conSi ? 'Sí' : o.nombre, responder(o.valor), conSi || o.valor === d.sugerencia));
  if (d.codigo === 'no-entendi') {
    nota = 'No lo anoto hasta que me digas qué es.';
    botones = [boton('Buscar la pieza', () => abrirPieza({ raro: d })), boton('Quitar', quitarla)];
  } else if (d.codigo === 'latoneria') {
    nota = 'Eso se marca tocando el carro, en «Latonería y pintura». Aquí solo va la mecánica.';
    botones = [boton('Entendido', quitarla)];
  } else if (d.codigo === 'otro-numero') botones = [boton('Es otra cosa', quitarla), boton('Es plata', abrirValor)];
  else if (d.codigo === 'sin-dia') botones = [boton('Poner el día', abrirEntrega)];
  else if (d.codigo === 'sin-hora') botones = [boton('Poner la hora', abrirEntrega), ...botones];
  else if (deUnTrabajo && ['pieza', 'general'].includes(d.codigo)) botones.push(boton('Es otra pieza', () => abrirPieza({ trabajo: deUnTrabajo, buscar: true })));
  else if (d.tarjeta === 'valor') botones.push(boton(conSi ? 'No, corregir' : 'Corregir', abrirValor));
  else if (d.tarjeta === 'entrega') botones.push(boton(conSi ? 'No, corregir' : 'Corregir', abrirEntrega));
  return crear('div', { clase: 'ojo', role: 'group', 'aria-label': d.pregunta, 'data-tarjeta': d.tarjeta }, crear('b', { texto: d.pregunta }), nota && crear('p', { clase: 'suave', texto: nota }), crear('div', { clase: 'botones' }, ...botones));
}

function tarjeta({ titulo, principal, detalles = [], corregir, alCorregir, duda }) {
  return crear(
    'section',
    { clase: 'tarjeta-mec' },
    crear(
      'div',
      { clase: 'dato' },
      crear('small', { texto: titulo }),
      crear('b', { texto: principal }),
      ...detalles.map((d) => crear('span', { clase: d.ojo ? 'falta' : '', texto: d.texto })),
      crear('button', { clase: 'corregir', 'aria-label': corregir, alTocar: alCorregir }, icono('lapiz'))
    ),
    duda && pregunta(duda)
  );
}

const NOMBRES_DE_PIEZAS = (ids) => ids.map((id) => piezaMecanica(id)).filter(Boolean).map((p) => (p.plural ? p.varios : p.uno));
const enLista = (cosas) => (cosas.length > 1 ? cosas.slice(0, -1).join(', ') + ' y ' + cosas.at(-1) : cosas.join(''));

function tarjetaDelTrabajo(t, duda) {
  const detalles = [
    t.falla && { texto: '«' + t.falla + '»' },
    t.incluye.length && { texto: 'incluye ' + enLista(NOMBRES_DE_PIEZAS(t.incluye)) },
    t.valor && { texto: 'vale ' + pesos(t.valor) },
  ].filter(Boolean);
  return tarjeta({ titulo: 'Trabajo', principal: t.nombre, detalles, corregir: 'Corregir: ' + t.nombre, alCorregir: () => abrirPieza({ trabajo: t }), duda });
}

function tarjetaDelValor({ valor, abono }, duda) {
  const detalles = [
    valor.manoDeObra && { texto: (valor.total ? 'de eso, mano de obra ' : 'mano de obra ') + pesos(valor.manoDeObra) },
    valor.repuestos && { texto: 'repuestos ' + pesos(valor.repuestos) },
    abono && { texto: 'abonó ' + pesos(abono) + (valor.total > abono ? ', faltan ' + pesos(valor.total - abono) : '') },
  ].filter(Boolean);
  return tarjeta({ titulo: 'Valor', principal: valor.total ? pesos(valor.total) : 'Sin valor todavía', detalles, corregir: 'Corregir el valor', alCorregir: abrirValor, duda });
}

const finDelDia = (fecha) => new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + 1).getTime();
const yaPaso = (cuando, conHora, ahora) => (conHora ? cuando.getTime() : finDelDia(cuando)) <= ahora.getTime();

function tarjetaDeLaEntrega({ entrega }, duda) {
  const ahora = new Date();
  const principal = entrega.cuando ? conMayuscula(textoDeEntrega(entrega.cuando, entrega.conHora, ahora)) : 'Todavía no se sabe';
  const paso = entrega.cuando && yaPaso(new Date(entrega.cuando), entrega.conHora, ahora);
  return tarjeta({ titulo: 'Entrega', principal, detalles: paso ? [{ ojo: true, texto: entrega.conHora ? 'esa hora ya pasó' : 'ese día ya pasó' }] : [], corregir: 'Corregir la entrega', alCorregir: abrirEntrega, duda });
}

function textoDeGarantia(g) {
  if (g.ninguna) return 'Sin garantía';
  const { meses, dias, km } = g;
  const tiempo = meses ? (meses % 12 ? plural(meses, 'mes', 'meses') : plural(meses / 12, 'año', 'años')) : dias ? plural(dias, 'día', 'días') : '';
  return [tiempo, km ? miles(km) + ' km' : ''].filter(Boolean).join(' o ');
}

function pintarTrabajo() {
  const r = vigente();
  const faltan = preguntas(r);
  const primera = (cual) => faltan.find((d) => d.tarjeta === cual);
  const raros = faltan.filter((d) => r.raros.some((x) => x.clave === d.tarjeta));
  const garantia = r.garantia || primera('garantia');
  // Lo que no conoció va después; pero si es lo único que se dijo que se le hace, es lo primero.
  const alFinal = r.trabajos.length > 0;
  ui.tarjetas.replaceChildren(
    ...[
      ...(alFinal ? [] : raros.map(pregunta)),
      !r.trabajos.length &&
        !raros.length &&
        crear(
          'div',
          { clase: 'ojo' },
          crear('b', { texto: 'No oí qué se le va a hacer' }),
          crear('p', { clase: 'suave', texto: 'Dilo otra vez, o búscalo.' }),
          crear('div', { clase: 'botones' }, crear('button', { clase: 'boton', texto: 'Hablar otra vez', alTocar: () => volverA('decir') }), crear('button', { clase: 'boton', texto: 'Buscar la pieza', alTocar: () => abrirPieza({}) }))
        ),
      ...r.trabajos.map((t) => tarjetaDelTrabajo(t, primera(t.clave))),
      tarjetaDelValor(r, primera('valor')),
      tarjetaDeLaEntrega(r, primera('entrega')),
      garantia && tarjeta({ titulo: 'Garantía', principal: r.garantia ? textoDeGarantia(r.garantia) : 'Sin garantía', corregir: 'Corregir la garantía', alCorregir: abrirGarantia, duda: primera('garantia') }),
      ...(alFinal ? raros.map(pregunta) : []),
      r.descartado.length && crear('p', { clase: 'suave', texto: 'Dijiste que estas no se tocan: ' + enLista(r.descartado.map((d) => d.nombre.toLowerCase())) + '.' }),
    ].filter(Boolean)
  );

  ui.trabajoTitulo.textContent = dictada ? 'Esto entendí' : 'Lo que se le va a hacer';
  ui.trabajoNota.hidden = !dictada;
  const nombre = dictada ? '' : nombreCompletoDelCarro(carro);
  ui.carro.textContent = nombre;
  ui.carro.hidden = !nombre;
  ui.dijisteTexto.textContent = r.dicho;
  ui.dijiste.hidden = !r.dicho;

  const falta = loQueFalta(r);
  ui.guardar.hidden = !revision;
  ui.guardar.disabled = Boolean(falta) || guardando;
  ui.guardar.textContent = falta || (sePuedeVer(r) ? 'Guardar y ver la pieza' : 'Guardar');
  ui.verDentro.hidden = Boolean(revision) || !sePuedeVer(r);
  ui.decirMas.hidden = Boolean(revision);
  ui.latoneria.hidden = Boolean(revision);
  const marcadas = piezasDelCarro(carro).length;
  ui.latoneria.textContent = marcadas ? 'Latonería y pintura: ' + plural(marcadas, 'pieza', 'piezas') : '¿También lleva latonería o pintura?';
  ui.latoneria.href = conPlaca('index.html');
}

// Una respuesta o una corrección. `sobre` es la tarjeta que se tocó: ahí sigue el que usa lector de pantalla.
async function cambiar(r, sobre = '') {
  revision = r;
  avisar();
  recordar();
  // Lo que ya estaba guardado y se corrige a mano, queda guardado de una vez.
  if (loGuardado() && !dictada && !loQueFalta(r) && (await guardar())) avisar('Guardado.', true);
  pintarTrabajo();
  ponerVolver();
  const sigue = sobre && [...ui.tarjetas.querySelectorAll('.ojo')].find((x) => x.dataset.tarjeta === sobre);
  if (sigue) sigue.querySelector('button').focus({ preventScroll: true });
}

// ---------- Guardar ----------

function leerBorrador() {
  try {
    const borrador = deserializarCarro(localStorage.getItem(CLAVE_GUARDADO));
    return borrador.placa === placa ? borrador : null;
  } catch {
    return null;
  }
}

async function guardarEnElCarro(mecanica) {
  if (almacen) {
    carro = await almacen.guardarMecanica(placa, mecanica);
    return;
  }
  const nuevo = crearCarro({ ...carro, mecanica, actualizado: new Date().toISOString() });
  localStorage.setItem(CLAVE_GUARDADO, serializarCarro(nuevo));
  carro = nuevo;
}

// Deja guardado lo que se estaba revisando y dice si quedó.
async function guardar(mecanica = null) {
  if (guardando) return false;
  guardando = true;
  ui.guardar.disabled = true;
  try {
    await guardarEnElCarro(mecanica || paraGuardar(revision));
    revision = null;
    base = null;
    dictada = '';
    ui.dicho.value = '';
    recordar();
    return true;
  } catch (e) {
    avisar('No quedó guardado: ' + mensajeDelRegistro(e, 'vuelve a tocar «Guardar»'));
    return false;
  } finally {
    guardando = false;
  }
}

ui.guardar.addEventListener('click', async () => {
  if (!revision || loQueFalta(revision)) return;
  const quedo = await guardar();
  if (quedo && sePuede('dentro')) return ir('dentro');
  mostrar('trabajo');
  if (!quedo) return undefined;
  const piezas = loGuardado().trabajos.filter((t) => t.pieza).length;
  return avisar(['Guardado.', piezas && (piezas > 1 ? 'Estas piezas todavía no las tengo en 3D.' : 'Esta pieza todavía no la tengo en 3D.')].filter(Boolean).join(' '), true);
});

ui.verDentro.addEventListener('click', () => ir('dentro'));

// ---------- Las hojas ----------

function abrirHoja({ hoja, titulo }) {
  hoja.showModal();
  titulo.focus({ preventScroll: true });
}
const decirFalta = (donde, texto) => {
  donde.textContent = texto;
  donde.hidden = !texto;
};
for (const { hoja, cancelar } of [uiPieza, uiValor, uiEntrega, uiGarantia]) cancelar.addEventListener('click', () => hoja.close());

// La pieza: `armando.r` es la revisión como quedaría; no cambia nada hasta que se toque «Listo».
let armando = null;

const LO_MAS_COMUN = [{ pieza: 'pastillas-freno' }, { pieza: 'aceite-motor' }, { pieza: 'amortiguadores' }, { pieza: 'llantas' }, { pieza: 'bateria' }, { servicio: 'alinear' }];
const nombreEnLista = ({ pieza, servicio }) => {
  if (servicio) return SERVICIOS[servicio];
  const p = piezaMecanica(pieza);
  return nombreDelTrabajo({ pieza, varias: Boolean(p.plural || p.juego) });
};

function abrirPieza({ trabajo = null, raro = null, buscar = false }) {
  const enLosRaros = raro && vigente().raros.find((x) => x.clave === raro.tarjeta);
  armando = { r: vigente(), clave: trabajo ? trabajo.clave : null, corrige: Boolean(trabajo), raro: enLosRaros || null, buscando: buscar || !trabajo };
  uiPieza.titulo.textContent = raro ? `¿Qué es «${raro.dicho}»?` : trabajo ? 'Corregir el trabajo' : 'Agregar un trabajo';
  uiPieza.buscar.value = '';
  pintarPieza();
  abrirHoja(uiPieza);
}

function pintarLista() {
  const texto = uiPieza.buscar.value.trim();
  const boton = (que) => crear('button', { clase: 'opcion-mec', texto: nombreEnLista(que), alTocar: () => escogerPieza(que) });
  let hay = [];
  if (texto) {
    const consulta = normalizar(texto);
    const servicios = Object.keys(SERVICIOS).filter((id) => consulta.length > 2 && normalizar(SERVICIOS[id]).includes(consulta));
    hay = [...servicios.map((servicio) => ({ servicio })), ...buscarPiezas(texto).map((p) => ({ pieza: p.id }))];
  } else if (armando.raro) hay = armando.raro.parecidas.map((pieza) => ({ pieza }));
  else hay = LO_MAS_COMUN;
  const { raro, corrige } = armando;
  const dijo = raro ? raro.dicho : corrige && !texto ? armando.r.trabajos.find((t) => t.clave === armando.clave)?.dicho : texto;
  const aSuManera = dijo && (raro || !hay.length || corrige);
  uiPieza.lista.replaceChildren(
    ...[
      texto && !hay.length && crear('p', { clase: 'suave', texto: 'No la tengo en la lista.' }),
      !texto && raro && hay.length && crear('p', { clase: 'suave', texto: 'Se parece a:' }),
      hay.length && crear('div', { clase: 'opciones-mec' }, ...hay.map(boton)),
      aSuManera && crear('button', { clase: 'boton linea chico', texto: `Dejarlo como «${dijo}»`, alTocar: () => escogerPieza({ dicho: dijo }) }),
    ].filter(Boolean)
  );
}

function escogerPieza(que) {
  const { r, clave, raro } = armando;
  decirFalta(uiPieza.falta, '');
  const suClave = clave || 't' + r.siguiente;
  const nueva = clave ? cambiarTrabajo(r, clave, que) : agregarTrabajo(r, que, { enVezDe: raro ? raro.clave : null });
  // Ya había uno igual y quedaron juntos.
  if (!nueva.trabajos.some((t) => t.clave === suClave)) {
    armando.r = nueva;
    terminarPieza();
    return;
  }
  Object.assign(armando, { r: nueva, clave: suClave, raro: null, buscando: false });
  pintarPieza();
}

const EJES = [['del', 'Adelante'], ['tras', 'Atrás'], ['ambos', 'Adelante y atrás']];
const LADOS = [['izq', 'Del conductor'], ['der', 'Del pasajero'], ['ambos', 'Los dos lados']];

function pintarPieza() {
  const { r, clave, buscando, corrige } = armando;
  const t = r.trabajos.find((x) => x.clave === clave);
  uiPieza.busca.hidden = !buscando;
  uiPieza.escogida.hidden = buscando;
  uiPieza.listo.disabled = !t || buscando;
  uiPieza.quitar.hidden = !corrige;
  decirFalta(uiPieza.falta, '');
  if (buscando) return pintarLista();
  uiPieza.nombre.textContent = t.nombre;
  const pieza = piezaMecanica(t.pieza);
  const poner = (cambio) => {
    armando.r = cambiarTrabajo(armando.r, clave, cambio);
    pintarPieza();
  };
  const grupo = (titulo, lista, escogida, alEscoger) => crear('div', { clase: 'grupo-mec' }, crear('small', { texto: titulo }), opciones(titulo, lista, escogida, alEscoger));
  uiPieza.senas.replaceChildren(
    ...[
      !SERVICIOS[t.accion] && grupo('¿Qué se le hace?', accionesPara(t.pieza).map((a) => [a, ACCIONES[a]]), t.accion, (accion) => poner({ accion })),
      pieza && pieza.eje && grupo('¿De adelante o de atrás?', EJES, t.eje, (eje) => poner({ eje })),
      pieza && pieza.lado && grupo('¿De qué lado?', LADOS, t.lado, (lado) => poner({ lado })),
    ].filter(Boolean)
  );
}

function terminarPieza() {
  const { r, clave } = armando;
  uiPieza.hoja.close();
  cambiar(r, clave);
}

uiPieza.buscar.addEventListener('input', pintarLista);
uiPieza.otra.addEventListener('click', () => {
  armando.buscando = true;
  uiPieza.buscar.value = '';
  pintarPieza();
  uiPieza.buscar.focus();
});
uiPieza.listo.addEventListener('click', terminarPieza);
uiPieza.quitar.addEventListener('click', async () => {
  const { clave } = armando;
  const r = vigente();
  const t = r.trabajos.find((x) => x.clave === clave);
  // Sin guardar todavía se quita y ya: con decirlo otra vez vuelve.
  const guardado = loGuardado() && !dictada;
  if (guardado && !confirm(`¿Quitar «${t.nombre}»? ${r.trabajos.length === 1 ? 'Es lo único que hay anotado: se borran también el valor y la entrega.' : 'Ya está guardado.'}`)) return;
  uiPieza.hoja.close();
  if (!guardado || r.trabajos.length > 1) return cambiar(quitar(r, clave));
  if (!(await guardar({}))) return pintarTrabajo();
  history.replaceState({ pila: ['decir'] }, '');
  mostrar('decir');
  avisar('Guardado: a este carro ya no se le hace nada de mecánica.', true);
});

// El valor. Con los puntos mientras se escribe se ve si sobra o falta un cero.
for (const campo of [uiValor.total, uiValor.mano, uiValor.abono]) {
  campo.addEventListener('input', () => {
    campo.value = miles(pesosEscritos(campo.value));
  });
}
function abrirValor() {
  const { valor, abono } = vigente();
  uiValor.total.value = miles(valor.total);
  uiValor.mano.value = miles(valor.manoDeObra);
  uiValor.abono.value = miles(abono);
  decirFalta(uiValor.falta, '');
  abrirHoja(uiValor);
}
uiValor.hoja.querySelector('form').addEventListener('submit', (e) => {
  e.preventDefault();
  let r;
  try {
    r = ponerValor(vigente(), { total: pesosEscritos(uiValor.total.value), manoDeObra: pesosEscritos(uiValor.mano.value), abono: pesosEscritos(uiValor.abono.value) });
  } catch (error) {
    decirFalta(uiValor.falta, error.message + '.');
    return undefined;
  }
  uiValor.hoja.close();
  return cambiar(r, 'valor');
});

// La entrega.
const dosCifras = (n) => String(n).padStart(2, '0');
const enDias = (n, desde = new Date()) => new Date(desde.getFullYear(), desde.getMonth(), desde.getDate() + n);

function pintarDias() {
  const dias = [[campoDeFecha(enDias(0)), 'Hoy'], [campoDeFecha(enDias(1)), 'Mañana'], [campoDeFecha(enDias(2)), 'Pasado mañana']];
  uiEntrega.dias.replaceChildren(
    opciones('Día de entrega', dias, uiEntrega.dia.value, (dia) => {
      uiEntrega.dia.value = dia;
      decirFalta(uiEntrega.falta, '');
      pintarDias();
    })
  );
}
function abrirEntrega() {
  const { cuando, conHora } = vigente().entrega;
  const fecha = cuando ? new Date(cuando) : null;
  uiEntrega.dia.value = fecha ? campoDeFecha(fecha) : '';
  uiEntrega.hora.value = fecha && conHora ? dosCifras(fecha.getHours()) + ':' + dosCifras(fecha.getMinutes()) : '';
  decirFalta(uiEntrega.falta, '');
  pintarDias();
  abrirHoja(uiEntrega);
}
uiEntrega.dia.addEventListener('change', pintarDias);
uiEntrega.hoja.querySelector('form').addEventListener('submit', (e) => {
  e.preventDefault();
  const [ano, mes, dia] = uiEntrega.dia.value.split('-').map(Number);
  if (!ano) {
    decirFalta(uiEntrega.falta, 'Falta el día.');
    return undefined;
  }
  const conHora = Boolean(uiEntrega.hora.value);
  const [hora, minuto] = conHora ? uiEntrega.hora.value.split(':').map(Number) : [0, 0];
  const cuando = new Date(ano, mes - 1, dia, hora, minuto);
  if (yaPaso(cuando, conHora, new Date())) {
    decirFalta(uiEntrega.falta, conHora ? 'Esa hora ya pasó. Revisa el día y la hora.' : 'Ese día ya pasó.');
    return undefined;
  }
  uiEntrega.hoja.close();
  return cambiar(ponerEntrega(vigente(), { cuando, conHora }), 'entrega');
});
uiEntrega.nada.addEventListener('click', () => {
  uiEntrega.hoja.close();
  return cambiar(ponerEntrega(vigente(), null), 'entrega');
});

// La garantía.
const GARANTIAS = [[1, '1 mes'], [3, '3 meses'], [6, '6 meses'], [12, '1 año'], [0, 'Sin garantía']];
function abrirGarantia() {
  const g = vigente().garantia;
  const tiene = !g ? null : g.ninguna ? 0 : g.km || g.dias ? null : g.meses;
  uiGarantia.opciones.replaceChildren(
    opciones('Garantía', GARANTIAS, tiene, (meses) => {
      uiGarantia.hoja.close();
      cambiar(ponerGarantia(vigente(), meses ? { meses } : { ninguna: true }), 'garantia');
    })
  );
  abrirHoja(uiGarantia);
}

ui.agregar.addEventListener('click', () => abrirPieza({}));

// ---------- El carro por dentro y la pieza sola ----------

let vistaDelCarro = 'dentro'; // o 'pintado'
let vistaDeLaPieza = 'sola'; // o 'conjunto'

// Los trabajos que se pueden ver, cada uno con lo que se dice de él. Dos de la misma pieza salen una vez.
function losQueSeVen() {
  const hay = new Map();
  for (const t of loGuardado().trabajos) {
    const v = dondeQueda(t);
    if (v && !hay.has(v.titulo)) hay.set(v.titulo, { t, v });
  }
  return [...hay.values()];
}
// Cuál de ellos va en el historial: el «atrás» y la recarga vuelven al mismo.
function elQueSeMira() {
  const hay = losQueSeVen();
  return hay[(history.state && history.state.cual) || 0] || hay[0];
}

const ponerTexto = (nodo, texto) => {
  nodo.textContent = texto;
  nodo.hidden = !texto;
};
const apretar = (boton, si) => boton.setAttribute('aria-pressed', String(si));

function pintarDentro() {
  const hay = losQueSeVen();
  const { t, v } = elQueSeMira();
  const seVeSola = v.sola && !noAbre;
  const video = videoDe(t);
  ui.dentroVistas.hidden = Boolean(noAbre);
  apretar(ui.verPintado, vistaDelCarro === 'pintado');
  apretar(ui.verPorDentro, vistaDelCarro === 'dentro');
  ui.cuales.hidden = hay.length < 2;
  ui.cuales.replaceChildren(
    ...hay.map(({ v: { titulo } }, i) => crear('button', { clase: 'opcion-mec', texto: titulo, 'aria-pressed': String(titulo === v.titulo), alTocar: () => mirarOtro(i) }))
  );
  ui.dentroTitulo.textContent = v.titulo;
  ui.dentroDonde.textContent = v.donde;
  ponerTexto(ui.dentroNota, v.nota);
  ponerTexto(ui.dentroHace, seVeSola ? '' : v.hace); // si se ve sola, lo dice allá
  ui.verSola.hidden = !seVeSola;
  ui.verVideo.hidden = !video;
  if (video) {
    ui.verVideoDura.textContent = `Ver el video de la reparación · ${video.segundos} s`;
    ui.verVideoPesa.textContent = `con voz · ${pesa(video)}`;
  }
  const faltan = NOMBRES_DE_PIEZAS(loGuardado().trabajos.filter((t) => !dondeQueda(t)).map((t) => t.pieza));
  ponerTexto(ui.dentroFaltan, faltan.length ? `Todavía no tengo en 3D: ${enLista(faltan)}.` : '');
  const { aviso = '', credito = '', deVerdad = true } = carro3d || {};
  ponerTexto(ui.dentroAviso, aviso);
  ponerTexto(ui.dentroReferencia, noAbre ? '' : deVerdad ? 'Piezas de referencia: las de este carro pueden verse distintas.' : 'El carro y las piezas son de referencia: los de verdad pueden verse distintos.');
  ponerTexto(ui.dentroCredito, credito);
}

function pintarSola() {
  const { v } = elQueSeMira();
  ui.solaVistas.hidden = !v.junto;
  ui.verConjunto.textContent = v.junto ? v.junto.texto : '';
  apretar(ui.verElla, vistaDeLaPieza === 'sola');
  apretar(ui.verConjunto, vistaDeLaPieza === 'conjunto');
  ui.solaTitulo.textContent = v.corto;
  ui.solaHace.textContent = v.hace;
}

function mirarOtro(cual) {
  history.replaceState({ ...history.state, cual }, '');
  mostrar('dentro');
  ui.cuales.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
}
function verComo(vista) {
  if (pantalla === 'dentro') vistaDelCarro = vista;
  else vistaDeLaPieza = vista;
  mostrar(pantalla);
}
// Al devolverse, el carro por dentro: ahí es donde se ve dónde va.
function irALaPieza() {
  if (pantalla !== 'dentro' || !sePuede('sola')) return;
  vistaDeLaPieza = 'sola';
  vistaDelCarro = 'dentro';
  ir('sola');
}
for (const [boton, vista] of [[ui.verPintado, 'pintado'], [ui.verPorDentro, 'dentro'], [ui.verElla, 'sola'], [ui.verConjunto, 'conjunto']]) boton.addEventListener('click', () => verComo(vista));
ui.verSola.addEventListener('click', irALaPieza);
ui.solaVolver.addEventListener('click', () => volverA('trabajo'));

// ---------- El video de la reparación ----------

const pesa = (video) => String(video.megas).replace('.', ',') + ' MB';
let puesto = null; // el que tiene la pantalla: si ya está, no se carga otra vez y sigue donde iba

function pintarVideo() {
  const video = videoDe(elQueSeMira().t);
  ui.videoTitulo.textContent = video.titulo;
  ui.videoCuenta.textContent = video.cuenta;
  ui.videoDura.textContent = `${video.segundos} segundos, con voz. Pesa ${pesa(video)}.`;
  ui.videoMuestra.hidden = Boolean(video.revisado);
  if (puesto === video) return;
  puesto = video;
  ui.pelicula.poster = video.portada;
  ui.pelicula.src = video.archivo;
}

// Desde el toque: el iPhone solo deja sonar lo que alguien tocó. Si no lo deja, quedan los controles del video.
function ponerASonar() {
  if (ui.pelicula.error) ui.pelicula.load();
  ui.videoFalla.hidden = true;
  ui.pelicula.play().catch(() => {});
}
ui.verVideo.addEventListener('click', () => {
  ir('video');
  ponerASonar();
});
ui.pelicula.addEventListener('error', () => (ui.videoFalla.hidden = false));
ui.videoOtraVez.addEventListener('click', () => {
  ponerASonar();
  ui.pelicula.focus({ preventScroll: true });
});
ui.videoVolver.addEventListener('click', () => volverA('trabajo'));

// ---------- El 3D: se pide al llegar allá, y si no abre quedan los textos ----------

let carro3d = null; // lo que da abrirCarroPorDentro
let abriendo = false;
let noAbre = ''; // por qué: 'sin-3d', 'fallo' o 'caido'
let abrioA = 0;
let caidas = 0; // seguidas

const NO_ABRE = {
  'sin-3d': 'Este navegador no deja ver el 3D. Abajo queda dónde va la pieza y para qué sirve.',
  fallo: 'No se pudo abrir el 3D. Revisa el internet.',
  caido: 'A este aparato no le alcanzó la memoria para el 3D. Cierra otras apps.',
};
const ALCANZO_A_VERSE = 20000;

const enEl3d = () => pantalla === 'dentro' || pantalla === 'sola';

function decirEnElVisor(texto) {
  ponerTexto(ui.visorTexto, texto);
  ui.visorDice.hidden = !texto;
  ui.visorDice.classList.toggle('abriendo', Boolean(texto) && !noAbre);
  ui.visorOtraVez.hidden = !noAbre || noAbre === 'sin-3d';
  ui.visor.classList.toggle('sin-3d', Boolean(noAbre));
}

function verEn3d() {
  if (carro3d) {
    decirEnElVisor('');
    carro3d.ver(pantalla === 'dentro' ? vistaDelCarro : vistaDeLaPieza, elQueSeMira().t);
  } else if (noAbre) decirEnElVisor(NO_ABRE[noAbre]);
  else if (!abriendo && document.visibilityState !== 'hidden') abrir3d();
}

async function abrir3d() {
  abriendo = true;
  decirEnElVisor('Abriendo el carro…');
  try {
    const { abrirCarroPorDentro } = await import('./carro-por-dentro.js');
    carro3d = await abrirCarroPorDentro({ visor: ui.visor, carro, alTocar: irALaPieza, alDecir: decirEnElVisor, alCaerse: seCayo });
    abrioA = performance.now();
  } catch (e) {
    console.warn(e);
    noAbre = { 'sin-3d': 'sin-3d', 'se-cayo': 'caido' }[e.message] || 'fallo';
  }
  abriendo = false;
  if (enEl3d()) mostrar(pantalla);
}

function soltar3d() {
  if (carro3d) carro3d.soltar();
  carro3d = null;
}
// El navegador lo tiró: pasa al volver de otra app, o si no alcanza la memoria. Se abre otra vez; si se vuelve a caer
// enseguida, no se insiste.
function seCayo() {
  soltar3d();
  caidas = performance.now() - abrioA > ALCANZO_A_VERSE ? 1 : caidas + 1;
  if (caidas > 1) noAbre = 'caido';
  if (enEl3d()) mostrar(pantalla);
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'hidden' && enEl3d() && !carro3d) verEn3d();
});
window.addEventListener('pagehide', soltar3d);
// Recargar vuelve a esta misma pantalla, con la memoria limpia y lo que no bajó por bajar.
ui.visorOtraVez.addEventListener('click', () => location.reload());

// Mientras se revisa el trabajo se va bajando, y al llegar allá ya está.
let caliente = false;
async function calentar() {
  if (caliente || abriendo || carro3d || (navigator.connection && navigator.connection.saveData)) return;
  caliente = true;
  try {
    const { irTrayendo } = await import('./carro-por-dentro.js');
    await irTrayendo(carro);
  } catch (e) {
    console.warn(e); // al abrirlo se vuelve a intentar, y ahí sí se dice
  }
}

// ---------- Arrancar ----------

let yaArranco = false;

// El carro, del registro. Lo que se dictó mientras el registro no respondía vive en el borrador y pasa aquí.
async function leerElCarro() {
  const borrador = leerBorrador();
  if (!almacen) {
    carro = borrador || crearCarro({ placa });
    return;
  }
  const guardado = await almacen.obtener(placa);
  if (!guardado) {
    carro = borrador ? await almacen.guardar(borrador) : crearCarro({ placa });
    return;
  }
  carro = guardado;
  const masNueva = borrador && borrador.mecanica && borrador.actualizado > guardado.actualizado && borrador.mecanica.anotado > (guardado.mecanica ? guardado.mecanica.anotado : '');
  if (masNueva) carro = await almacen.guardarMecanica(placa, borrador.mecanica);
}

async function arrancar() {
  const sinFoto = direccion.searchParams.has('sinfoto');
  if (!placa) {
    avisar('No sé de cuál carro es. Vuelve a Trabajos y ábrelo desde ahí.');
    return;
  }
  ui.placa.textContent = formatearPlaca(placa);
  document.title = tituloDePagina('Mecánica ' + formatearPlaca(placa));
  try {
    almacen = await abrirAlmacen();
    await leerElCarro();
  } catch (e) {
    almacen = null;
    avisoDeSiempre = avisoDeBorrador(e);
    await leerElCarro();
  }
  acordarse();
  const camino = pila();
  const primera = sePuede(camino.at(-1)) && camino.at(-1) ? camino : [sePuede('trabajo') ? 'trabajo' : 'decir'];
  direccion.searchParams.delete('sinfoto');
  history.replaceState({ ...history.state, pila: primera }, '', direccion.href);
  mostrar(primera.at(-1));
  if (sinFoto) avisar('El carro quedó creado, pero su foto no se pudo guardar en este celular. Para ponerla, vuelve a «Nuevo carro con foto» con esta placa.');
  yaArranco = true;
}

window.addEventListener('popstate', () => mostrar(pila().at(-1)));
// Volver desde el 3D de latonería puede traer la página tal como estaba: se lee otra vez el carro.
window.addEventListener('pageshow', async (e) => {
  if (!e.persisted || !yaArranco) return;
  if (!revision) await leerElCarro();
  mostrar(pantalla);
});

// Gancho para las pruebas automáticas.
window.__mecanica = {
  listo: arrancar(),
  get carro() {
    return carro;
  },
  get revision() {
    return revision;
  },
};
