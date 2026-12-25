// El registro de carros del taller: cada carro por placa, con el estado de
// cada pieza, guardado en el teléfono.
//
// Dos mitades a propósito:
//
// - El MODELO (crearCarro, alternarPieza, fijarEstado, resumen...): funciones
//   puras sobre un objeto plano, sin DOM ni base de datos, probadas en Node.
//   Es el mismo objeto que guarda el almacén y el que la semana del 26 viaja
//   a la nube; por eso no tiene clases ni Sets, solo lo que cabe en JSON.
// - El ALMACÉN (abrirAlmacen): ese objeto en IndexedDB. IndexedDB y no
//   localStorage porque las fotos de las piezas pesan unos 200 KB cada una
//   y localStorage tope en unos 5 MB en total: con veinte fotos se llena.
//
// La placa es la llave: si la placa ya existe se abre el que había. El visor
// sigue aceptando un carro sin placa (un borrador en localStorage, como
// antes), pero sin placa no entra al registro ni puede tener fotos.
import { PIEZAS, PIEZAS_POR_ID } from './piezas.js';
import { crearEstado, normalizarPlaca } from './estado.js';
import { aBlob, aBytes, conTope, conexionViva } from './conexion-bd.js';
import { normalizarCarroceria } from './carrocerias.js';
import { crearAlmacenesDeGastos, operacionesDeGastos } from './gastos.js';

// Las fotos van por pieza; esta "pieza" especial es la foto del carro
// entero (la que toma el dueño al registrarlo).
export const PIEZA_CARRO = 'carro';

export const ESTADOS = ['pendiente', 'en-proceso', 'terminada'];
export const NOMBRE_ESTADO = {
  pendiente: 'Pendiente',
  'en-proceso': 'En proceso',
  terminada: 'Terminada',
};

// Qué trabajo lleva la pieza: solo pintura, o latonería (enderezar el
// golpe) y después pintura. La nómina de la semana del 26 lo necesita:
// la latonería se paga aparte de los 90.000 de la pintura.
export const TRABAJOS = ['pintura', 'latoneria'];
export const NOMBRE_TRABAJO = {
  pintura: 'Solo pintura',
  latoneria: 'Latonería y pintura',
};

export const NOMBRE_BD = 'taller-pintura';
// Versión 2 (15-oct-2026): se suma el almacén de empleados. Subir la versión
// dispara `onupgradeneeded` en los teléfonos que ya tenían la 1, sin tocar
// los carros ni las fotos que ya estaban.
// Versión 3 (5-dic-2026): se suman los gastos, los locales y las fotos de los recibos (gastos.js). Igual que la 2:
// los almacenes que ya estaban no se tocan. Ojo con el camino de vuelta: un teléfono que ya abrió la 3 no puede
// volver a abrir la base con el código de la 2 (el navegador responde VersionError), así que esta versión no se
// puede «despublicar» devolviendo el código anterior.
export const VERSION_BD = 3;

// Lo que se paga por pieza terminada, la misma para pintura y latonería,
// exterior e interior (decisión de Joan del 15-oct-2026, dos veces: la
// tarifa y que fuera pareja).
export const TARIFA_PIEZA = 90000;

export const ROLES = ['pintor', 'latonero', 'asistente'];
export const NOMBRE_ROL = { pintor: 'Pintor', latonero: 'Latonero', asistente: 'Asistente' };

// ---------- Modelo ----------

function fechaValida(valor) {
  return typeof valor === 'string' && !Number.isNaN(Date.parse(valor)) ? valor : null;
}

function limpiarMarca(valor) {
  return typeof valor === 'string' ? valor.slice(0, 40) : '';
}

function limpiarColor(valor) {
  return typeof valor === 'string' && /^#[0-9a-fA-F]{6}$/.test(valor) ? valor.toLowerCase() : '';
}

// Medidas de la línea (del catálogo), en milímetros. Solo las que vengan
// como número positivo; si no viene ninguna, null y el visor usa las
// típicas de la carrocería.
function limpiarMedidas(valor) {
  if (!valor || typeof valor !== 'object') return null;
  const medidas = {};
  let alguna = false;
  for (const campo of ['largo', 'ancho', 'alto', 'entreEjes']) {
    const n = Number(valor[campo]);
    if (n > 0) {
      medidas[campo] = n;
      alguna = true;
    }
  }
  return alguna ? medidas : null;
}

// Las piezas se guardan como objeto { id: { estado, desde } } y no como
// lista: así "¿está marcado el capó?" es una mirada y el JSON se lee solo.
// Acepta también el formato viejo del borrador (`seleccion: [ids]`, el del
// visor del 15 de octubre): esas piezas entran como pendientes.
function limpiarPiezas(piezas, seleccion, ahora) {
  const limpias = {};
  if (piezas && typeof piezas === 'object' && !Array.isArray(piezas)) {
    for (const [id, datos] of Object.entries(piezas)) {
      if (!PIEZAS_POR_ID.has(id)) continue;
      const estado = datos && ESTADOS.includes(datos.estado) ? datos.estado : ESTADOS[0];
      const trabajo = datos && TRABAJOS.includes(datos.trabajo) ? datos.trabajo : TRABAJOS[0];
      // `pintor` es el id del empleado que la pintó (o la va a pintar); vacío
      // mientras no se asigne. La nómina solo cuenta piezas con pintor.
      const pintor = datos && typeof datos.pintor === 'string' ? datos.pintor.slice(0, 40) : '';
      limpias[id] = { estado, desde: (datos && fechaValida(datos.desde)) || ahora, trabajo, pintor };
    }
  } else if (Array.isArray(seleccion)) {
    for (const id of seleccion) {
      if (PIEZAS_POR_ID.has(id)) limpias[id] = { estado: ESTADOS[0], desde: ahora, trabajo: TRABAJOS[0], pintor: '' };
    }
  }
  return limpias;
}

function limpiarPesos(valor) {
  const n = Number(valor);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

const unTexto = (valor, largo) => (typeof valor === 'string' ? valor.trim().slice(0, largo) : '');

// Un trabajo de mecánica («Cambiar las pastillas de freno delanteras»). El nombre viaja escrito: la fila de Trabajos lo
// muestra sin cargar la lista de piezas mecánicas, que no va en la precarga. Sin nombre no hay cómo mostrarlo.
function limpiarTrabajoMecanico(t) {
  const nombre = unTexto(t && t.nombre, 160);
  if (!nombre) return null;
  return {
    accion: unTexto(t.accion, 20),
    pieza: unTexto(t.pieza, 40),
    eje: ['del', 'tras', 'ambos'].includes(t.eje) ? t.eje : '',
    lado: ['izq', 'der', 'ambos'].includes(t.lado) ? t.lado : '',
    cantidad: limpiarPesos(t.cantidad),
    varias: typeof t.varias === 'boolean' ? t.varias : null,
    incluye: (Array.isArray(t.incluye) ? t.incluye : []).filter((id) => typeof id === 'string' && id).slice(0, 10),
    falla: unTexto(t.falla, 160),
    valor: limpiarPesos(t.valor),
    nombre,
  };
}

// Lo de mecánica de este carro, como lo confirmó el mecánico en mecanica.html: qué se le hace, cuánto vale y para
// cuándo. Aquí solo se limpia; entender lo dictado y corregirlo es de js/mecanica/. null: el carro no entró por mecánica.
// Sin trabajos: entró por mecánica y todavía no se ha dicho qué se le hace.
//
// `valor` es lo que se le dijo al cliente, no lo cobrado (eso es `cobro`), y no toca la nómina: los 90.000 son de la
// pieza pintada, y cuánto gana un mecánico Joan no lo ha dicho.
function limpiarMecanica(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return null;
  const entrega = fechaValida(m.entrega) || '';
  const g = m.garantia && typeof m.garantia === 'object' ? m.garantia : null;
  return {
    dicho: unTexto(m.dicho, 600),
    trabajos: (Array.isArray(m.trabajos) ? m.trabajos : []).map(limpiarTrabajoMecanico).filter(Boolean).slice(0, 30),
    valor: limpiarPesos(m.valor),
    manoDeObra: limpiarPesos(m.manoDeObra),
    repuestos: limpiarPesos(m.repuestos),
    abono: limpiarPesos(m.abono),
    entrega,
    entregaConHora: Boolean(entrega) && m.entregaConHora === true,
    garantia: g ? { meses: limpiarPesos(g.meses), dias: limpiarPesos(g.dias), km: limpiarPesos(g.km), ninguna: g.ninguna === true } : null,
    anotado: fechaValida(m.anotado) || '',
  };
}

// Un carro limpio a partir de lo que sea (un registro guardado, un borrador
// viejo, nada). Nunca lanza: lo que no sirve se descarta.
export function crearCarro(datos = {}, ahora = new Date().toISOString()) {
  const creado = fechaValida(datos.creado) || ahora;
  return {
    placa: normalizarPlaca(datos.placa),
    marca: limpiarMarca(datos.marca),
    // Línea (Onix, Logan...), carrocería y color vienen del catálogo y de la
    // foto; vacíos significan "no se sabe", y el visor dibuja el sedán gris.
    linea: limpiarMarca(datos.linea),
    // La versión es texto libre del dueño ("5 puestos", "LT 2023"): el
    // catálogo no distingue versiones y es lo que diferencia dos carros de
    // la misma línea.
    version: limpiarMarca(datos.version),
    carroceria: typeof datos.carroceria === 'string' && datos.carroceria ? normalizarCarroceria(datos.carroceria) : '',
    color: limpiarColor(datos.color),
    medidas: limpiarMedidas(datos.medidas),
    // Lo que se le cobró al cliente por este carro (pesos), y cuándo se le
    // entregó: con eso el historial y los indicadores tienen con qué contar.
    cobro: limpiarPesos(datos.cobro),
    entregado: fechaValida(datos.entregado) || '',
    // Un carro de demostración se ve igual pero se puede quitar en bloque.
    demo: datos.demo === true,
    // Para ESTE carro no se usa el modelo de su línea (modelos-catalogo.js), porque no se le parece: se ve el
    // genérico. Lo decide la persona en el diálogo de Escanear. Tiene que estar aquí: lo que crearCarro no conoce se
    // pierde al guardar, al leer del registro y en el borrador.
    sinModeloDeCatalogo: datos.sinModeloDeCatalogo === true,
    creado,
    actualizado: fechaValida(datos.actualizado) || creado,
    piezas: limpiarPiezas(datos.piezas, datos.seleccion, ahora),
    mecanica: limpiarMecanica(datos.mecanica),
  };
}

// Un empleado limpio: id estable (para que las piezas lo citen aunque se
// corrija el nombre), nombre, rol y si sigue activo.
export function crearEmpleado(datos = {}, ahora = new Date().toISOString()) {
  const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim().slice(0, 40) : '';
  const id = typeof datos.id === 'string' && datos.id ? datos.id.slice(0, 40) : 'emp-' + ahora.replace(/[^0-9]/g, '').slice(0, 17);
  return {
    id,
    nombre,
    rol: ROLES.includes(datos.rol) ? datos.rol : 'pintor',
    activo: datos.activo !== false,
    demo: datos.demo === true,
    creado: fechaValida(datos.creado) || ahora,
  };
}

// Asigna (o quita, con '') el pintor de una pieza; si no estaba marcada, la
// marca pendiente. Devuelve true si cambió.
export function asignarPintor(carro, id, pintor, ahora = new Date().toISOString()) {
  if (!PIEZAS_POR_ID.has(id) || typeof pintor !== 'string') return false;
  const actual = carro.piezas[id];
  if (actual && actual.pintor === pintor) return false;
  carro.piezas[id] = actual ? { ...actual, pintor } : { estado: ESTADOS[0], desde: ahora, trabajo: TRABAJOS[0], pintor };
  return true;
}

// Marca el carro como entregado al cliente (o lo reabre con null) y guarda
// lo cobrado. No toca las piezas: lo que quedó pendiente queda pendiente, y
// el historial lo dice.
export function entregarCarro(carro, { cobro, fecha = new Date().toISOString() } = {}) {
  if (cobro !== undefined) carro.cobro = limpiarPesos(cobro);
  carro.entregado = fecha === null ? '' : fechaValida(fecha) || new Date().toISOString();
  return carro;
}

// Lo que se ve en una fila o en una ficha: "Chevrolet Onix" o solo la marca.
export function nombreDelCarro(carro) {
  return [carro.marca, carro.linea].map((t) => (t || '').trim()).filter(Boolean).join(' ');
}

// Con la versión, si la hay: "Chevrolet Captiva (nueva) · 5 puestos".
export function nombreCompletoDelCarro(carro) {
  return [nombreDelCarro(carro), (carro.version || '').trim()].filter(Boolean).join(' · ');
}

export function tienePieza(carro, id) {
  return Object.hasOwn(carro.piezas, id);
}

// ¿Se puede desmarcar esta pieza con un toque, sin preguntar? Solo si quitarla no borra
// nada que haya costado trabajo: pendiente y sin pintor, es un toque de más y otro toque
// lo arregla. En proceso, terminada o con pintor ya es trabajo del taller, y una terminada
// con pintor son 90.000 pesos en la nómina (tablero.js, pagoDePieza). Hasta el 9-nov-2026
// un toque sobre el carro o la × del renglón la borraba con su estado, su fecha y su
// pintor, sin preguntar, y la plata se iba de la nómina sin que nadie lo notara.
export function seQuitaConUnToque(pieza) {
  return !pieza || (pieza.estado === ESTADOS[0] && !pieza.pintor);
}

// Marca la pieza (pendiente) o la quita, pero solo si quitarla no cuesta nada
// (seQuitaConUnToque). Una pieza que ya es trabajo del taller se queda como está: el
// visor abre su menú y ahí quitarla pide confirmar (quitarPieza). Por eso la regla vive
// aquí y no en la pantalla: ningún botón nuevo puede volver a borrarla de un toque.
// Devuelve true si quedó marcada.
export function alternarPieza(carro, id, ahora = new Date().toISOString()) {
  if (!PIEZAS_POR_ID.has(id)) return false;
  if (tienePieza(carro, id)) {
    if (!seQuitaConUnToque(carro.piezas[id])) return true;
    delete carro.piezas[id];
    return false;
  }
  carro.piezas[id] = { estado: ESTADOS[0], desde: ahora, trabajo: TRABAJOS[0], pintor: '' };
  return true;
}

// Quita la pieza, esté como esté. Solo para después de que la persona confirmó con el
// aviso de lo que sale de la nómina (textoParaQuitar, en tablero.js). Devuelve true si
// estaba marcada.
export function quitarPieza(carro, id) {
  if (!tienePieza(carro, id)) return false;
  delete carro.piezas[id];
  return true;
}

// Cambia el estado de una pieza; si no estaba marcada, la marca con ese
// estado. `desde` es la fecha del último cambio: la nómina necesita saber
// cuándo se terminó cada pieza. Devuelve true si algo cambió.
export function fijarEstado(carro, id, estado, ahora = new Date().toISOString()) {
  if (!PIEZAS_POR_ID.has(id) || !ESTADOS.includes(estado)) return false;
  const actual = carro.piezas[id];
  if (actual && actual.estado === estado) return false;
  carro.piezas[id] = { trabajo: TRABAJOS[0], pintor: '', ...actual, estado, desde: ahora };
  return true;
}

// Cambia el trabajo de una pieza (solo pintura, o latonería y pintura); si
// no estaba marcada, la marca pendiente con ese trabajo. No mueve `desde`:
// decir que una pieza necesita latonería no es avanzar en ella.
export function fijarTrabajo(carro, id, trabajo, ahora = new Date().toISOString()) {
  if (!PIEZAS_POR_ID.has(id) || !TRABAJOS.includes(trabajo)) return false;
  const actual = carro.piezas[id];
  if (actual && actual.trabajo === trabajo) return false;
  carro.piezas[id] = actual ? { ...actual, trabajo } : { estado: ESTADOS[0], desde: ahora, trabajo, pintor: '' };
  return true;
}

export function siguienteEstado(estado) {
  const i = ESTADOS.indexOf(estado);
  return ESTADOS[(i + 1) % ESTADOS.length];
}

export function quitarTodas(carro) {
  carro.piezas = {};
}

// En el orden del catálogo, con el estado de cada una (en estado.js está el
// porqué del orden: la lista siempre se lee igual).
export function piezasDelCarro(carro) {
  return PIEZAS.filter((p) => tienePieza(carro, p.id)).map((p) => ({ ...p, ...carro.piezas[p.id] }));
}

export function resumen(carro) {
  const cuenta = { total: 0, pendientes: 0, enProceso: 0, terminadas: 0, latoneria: 0 };
  for (const { estado, trabajo } of Object.values(carro.piezas)) {
    cuenta.total += 1;
    if (estado === 'pendiente') cuenta.pendientes += 1;
    else if (estado === 'en-proceso') cuenta.enProceso += 1;
    else cuenta.terminadas += 1;
    if (trabajo === 'latoneria') cuenta.latoneria += 1;
  }
  return cuenta;
}

// El nombre de la pieza como va en la orden al asistente: con "(latonería y
// pintura)" cuando hay que enderezar antes de pintar.
export function nombreDePiezaEnOrden(carro, id, nombreBase) {
  const pieza = carro.piezas[id];
  return pieza && pieza.trabajo === 'latoneria' ? nombreBase + ' (latonería y pintura)' : nombreBase;
}

// La orden para el asistente sale del mismo texto de siempre
// (textoParaAsistente, en estado.js); esto convierte el carro del registro
// al estado que esa función entiende.
export function estadoParaOrden(carro) {
  // Para pintar va solo lo que falta (pendiente o en proceso). Hasta el 9-nov-2026 iban
  // todas las marcadas, también las terminadas, y una orden se sigue al pie de la letra:
  // el asistente pintaba dos veces. Las terminadas van aparte, nombradas, para que sepa
  // que no se le olvidaron sino que ya están.
  const ids = Object.keys(carro.piezas);
  const terminada = (id) => carro.piezas[id].estado === 'terminada';
  // La orden lleva el carro completo ("Chevrolet Captiva (nueva) · 5
  // puestos"), no solo la marca: el asistente tiene que saber cuál es.
  return crearEstado({
    placa: carro.placa,
    marca: nombreCompletoDelCarro(carro),
    seleccion: ids.filter((id) => !terminada(id)),
    terminadas: ids.filter(terminada),
  });
}

export function serializarCarro(carro) {
  return JSON.stringify(crearCarro(carro));
}

// Nunca revienta: un borrador corrupto, vacío o del formato viejo devuelve
// un carro limpio en vez de dejar el visor en blanco.
export function deserializarCarro(texto) {
  try {
    const datos = JSON.parse(texto);
    return crearCarro(datos && typeof datos === 'object' && !Array.isArray(datos) ? datos : {});
  } catch {
    return crearCarro();
  }
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// "hoy 10:32", "ayer 16:05", "12 oct" o "12 oct 2025": lo que cabe en la
// fila del Garaje y le dice al dueño cuándo se movió el carro por última vez.
export function fechaCorta(iso, ahora = new Date()) {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return '';
  const inicio = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dias = Math.round((inicio(ahora) - inicio(fecha)) / 86400000);
  const hora = fecha.getHours() + ':' + String(fecha.getMinutes()).padStart(2, '0');
  if (dias === 0) return 'hoy ' + hora;
  if (dias === 1) return 'ayer ' + hora;
  const dia = fecha.getDate() + ' ' + MESES[fecha.getMonth()];
  return fecha.getFullYear() === ahora.getFullYear() ? dia : dia + ' ' + fecha.getFullYear();
}

// ¿Le falta a este carro su foto de verdad? La portada que sacó la app de un escaneo
// (`automatica`) no cuenta: «Nuevo carro con foto» es el único camino que crea la foto del
// carro, y con solo preguntar si había portada la automática nunca le cedía el puesto y la
// foto se tiraba sin aviso.
export function faltaFotoDeVerdad(portada) {
  return !portada || Boolean(portada.automatica);
}

// Lo que dicen las librerías y el navegador cuando fallan ("invalid zip data", "THREE.GLTFLoader:
// No DRACOLoader instance provided", "Cannot read properties of null") no le sirve a nadie en
// un taller: va en inglés, habla de tripas y no dice qué hacer. Lo que escribe la app va en
// español. Nada los marca, y una lista de mensajes en inglés nunca estaría completa porque
// cada navegador tiene los suyos: por eso solo pasa lo que se lee en español y no trae
// nada de inglés; lo demás se cambia por `siNo`, que dice qué hacer, y el original queda en la
// consola para quien lo vaya a arreglar.
const SE_LEE_EN_ESPANOL = /[áéíóúñ¿]|\b(el|la|los|las|un|una|del|de|que|en|con|sin|para|por|ese|esa|este|esta|se|lo|es)\b/i;
const TRAE_INGLES = /\b(the|of|to|is|was|not|and|for|with|from|this|that|on|in|at|an|be|can|cannot|could|failed|invalid|unexpected|undefined|null|instance|provided)\b|THREE\.|\w+Error\b|https?:/i;
export function mensajeParaLaPantalla(error, siNo) {
  const mensaje = String((error && error.message) || '').trim();
  if (SE_LEE_EN_ESPANOL.test(mensaje) && !TRAE_INGLES.test(mensaje)) return mensaje;
  console.warn(error);
  return siNo;
}

// Lo que dijo el navegador, tal cual, para que se pueda arreglar desde lejos con un pantallazo. Es
// la excepción a lo de arriba, y a propósito: el iPhone de Joan dijo "revisa que el teléfono tenga
// espacio libre" para un error que no era de espacio, y sin el original no había cómo saber cuál era.
export function detalleDelError(error) {
  const nombre = (error && error.name) || 'Error';
  const mensaje = String((error && error.message) || error || '').trim();
  return (nombre + ': ' + mensaje).slice(0, 160);
}

// Por qué no se pudo guardar en el registro. El espacio solo se nombra cuando es el espacio: era el
// texto de cualquier error, y es falso en un celular con espacio de sobra.
export function mensajeDelRegistro(error, queHacer) {
  if (error && error.name === 'QuotaExceededError') return 'este celular no le da más espacio a la app. Libera espacio y ' + queHacer + '.';
  const siNo = 'el navegador no dejó guardar. Recarga la página y ' + queHacer + '. Dato para revisar: ' + detalleDelError(error);
  return mensajeParaLaPantalla(error, siNo);
}

// Cuando el registro no responde ni reconectando, el carro se abre como borrador.
export function avisoDeBorrador(error) {
  return 'Este celular no está dejando usar el registro: este carro queda como borrador en este celular, y pasa al registro cuando vuelva a responder. Si sigue igual, reinicia el celular. Dato para revisar: ' + detalleDelError(error);
}

// ---------- Almacén (IndexedDB) ----------

// Una petición de IndexedDB como promesa. Las peticiones de una misma
// transacción se pueden encadenar con await: la transacción sigue viva
// mientras cada respuesta encole la siguiente petición sin esperar nada
// externo (un fetch o un setTimeout en medio sí la cerrarían).
function pedir(peticion) {
  return new Promise((resolver, rechazar) => {
    peticion.onsuccess = () => resolver(peticion.result);
    peticion.onerror = () => rechazar(peticion.error || new Error('IndexedDB falló'));
  });
}

function esperarTransaccion(tx) {
  return new Promise((resolver, rechazar) => {
    tx.oncomplete = () => resolver();
    tx.onerror = () => rechazar(tx.error || new Error('La transacción falló'));
    tx.onabort = () => rechazar(tx.error || new Error('La transacción se canceló'));
  });
}

// Abre (o crea) la base de datos y devuelve el almacén. `indexedDB` se
// inyecta para probarlo en Node con fake-indexeddb; en el navegador se toma
// el de verdad. `mas` le suma operaciones a la misma conexión (las de la copia de seguridad, copia.js).
export function abrirAlmacen({ indexedDB: fabrica = globalThis.indexedDB, nombre = NOMBRE_BD, mas } = {}) {
  if (!fabrica) return Promise.reject(new Error('Este navegador no tiene IndexedDB'));
  const abrir = () => new Promise((resolver, rechazar) => {
    let peticion;
    try {
      peticion = fabrica.open(nombre, VERSION_BD);
    } catch (e) {
      rechazar(e);
      return;
    }
    peticion.onupgradeneeded = () => {
      const bd = peticion.result;
      if (!bd.objectStoreNames.contains('carros')) {
        bd.createObjectStore('carros', { keyPath: 'placa' });
      }
      if (!bd.objectStoreNames.contains('fotos')) {
        const fotos = bd.createObjectStore('fotos', { keyPath: 'id', autoIncrement: true });
        fotos.createIndex('placa', 'placa');
      }
      if (!bd.objectStoreNames.contains('empleados')) {
        bd.createObjectStore('empleados', { keyPath: 'id' });
      }
      crearAlmacenesDeGastos(bd);
    };
    peticion.onsuccess = () => resolver(peticion.result);
    peticion.onerror = () => rechazar(peticion.error || new Error('No se pudo abrir el registro'));
    peticion.onblocked = () => rechazar(new Error('El registro está abierto en otra pestaña con una versión vieja'));
  });
  return conTope(abrir(), 10000).then((bd) => crearAlmacen(conexionViva(bd, abrir), mas));
}

function crearAlmacen(conexion, mas = () => ({})) {
  const transaccion = (almacenes, modo) => conexion.actual.transaction(almacenes, modo);
  const carros = (modo = 'readonly') => transaccion('carros', modo).objectStore('carros');
  const fotos = (modo = 'readonly') => transaccion('fotos', modo).objectStore('fotos');
  const empleados = (modo = 'readonly') => transaccion('empleados', modo).objectStore('empleados');

  async function obtener(placa) {
    const clave = normalizarPlaca(placa);
    if (!clave) return null;
    const registro = await pedir(carros().get(clave));
    return registro ? crearCarro(registro) : null;
  }

  // Guarda el carro (lo pisa si ya estaba) con la fecha de actualización.
  // Devuelve la copia limpia que quedó guardada.
  //
  // De un carro que ya estaba no se pisa la mecánica: esa la escribe solo guardarMecanica. Quien llama aquí (el 3D, la
  // ficha de datos) puede tener una copia de antes de dictarla: se vuelve con «atrás» y la página sigue como estaba.
  async function guardar(carro, ahora = new Date().toISOString()) {
    const limpio = crearCarro({ ...carro, actualizado: ahora });
    if (!limpio.placa) throw new Error('Un carro sin placa no se puede guardar en el registro');
    const lugar = carros('readwrite');
    const antes = await pedir(lugar.get(limpio.placa));
    if (antes) limpio.mecanica = limpiarMecanica(antes.mecanica);
    carro.actualizado = limpio.actualizado;
    carro.mecanica = limpio.mecanica;
    await pedir(lugar.put(limpio));
    return limpio;
  }

  // Lo de mecánica de una placa, y nada más del carro: se lee, se cambia y se guarda en la misma transacción. Con null se
  // quita; con {} queda marcado que entró por mecánica. Si el carro no estaba, se crea. Devuelve el carro como quedó.
  async function guardarMecanica(placa, mecanica, ahora = new Date().toISOString()) {
    const clave = normalizarPlaca(placa);
    if (!clave) throw new Error('Falta la placa');
    const lugar = carros('readwrite');
    const antes = await pedir(lugar.get(clave));
    const carro = crearCarro({ ...(antes || { placa: clave, creado: ahora }), mecanica, actualizado: ahora });
    await pedir(lugar.put(carro));
    return carro;
  }

  // El registro por placa: si existe, se abre el que había (y toma los datos
  // que no tenía: marca, línea, carrocería, color, medidas); si no, se crea.
  // `datos` puede ser solo la marca (texto) o un objeto con esos campos.
  // Devuelve { carro, nuevo }.
  async function abrirOCrear(placa, datos = '') {
    const clave = normalizarPlaca(placa);
    if (!clave) throw new Error('Falta la placa');
    const nuevos = crearCarro(typeof datos === 'string' ? { marca: datos } : datos);
    const existente = await obtener(clave);
    if (existente) {
      let cambio = false;
      for (const campo of ['marca', 'linea', 'version', 'carroceria', 'color', 'medidas']) {
        if (!existente[campo] && nuevos[campo]) {
          existente[campo] = nuevos[campo];
          cambio = true;
        }
      }
      if (cambio) await guardar(existente);
      return { carro: existente, nuevo: false };
    }
    const nuevo = await guardar(crearCarro({ ...nuevos, placa: clave, piezas: {} }));
    return { carro: nuevo, nuevo: true };
  }

  // Del más reciente al más viejo: el carro que se tocó hoy va arriba.
  async function listar() {
    const todos = await pedir(carros().getAll());
    return todos
      .map((registro) => crearCarro(registro))
      .sort((a, b) => (a.actualizado < b.actualizado ? 1 : a.actualizado > b.actualizado ? -1 : 0));
  }

  // Borra el carro y todas sus fotos en una sola transacción: o se va todo
  // o no se va nada.
  async function borrar(placa) {
    const clave = normalizarPlaca(placa);
    if (!clave) return;
    const tx = transaccion(['carros', 'fotos'], 'readwrite');
    const fin = esperarTransaccion(tx);
    tx.objectStore('carros').delete(clave);
    const claves = await pedir(tx.objectStore('fotos').index('placa').getAllKeys(clave));
    for (const id of claves) tx.objectStore('fotos').delete(id);
    await fin;
  }

  // Una foto de una pieza de un carro. `foto` es la imagen reducida (1280 px
  // de lado mayor) y `miniatura` la pequeña para la lista; las dos son
  // Blobs, y a IndexedDB van como bytes (conexion-bd.js). Devuelve el id de la foto.
  // `automatica`: la saca la app del escaneo, para la portada. No es una foto de nadie: no
  // va en la lista de fotos del carro, y cede el puesto a una de verdad.
  async function guardarFoto({ placa, pieza, foto, miniatura, ancho = 0, alto = 0, automatica = false }, ahora = new Date().toISOString()) {
    const clave = normalizarPlaca(placa);
    if (!clave) throw new Error('Una foto necesita la placa del carro');
    if (!PIEZAS_POR_ID.has(pieza) && pieza !== PIEZA_CARRO) throw new Error('Pieza fuera del catálogo: ' + pieza);
    if (!foto) throw new Error('Falta la foto');
    // Los bytes se leen antes de abrir la transacción: esperar otra cosa en medio la cerraría.
    const grande = await aBytes(foto);
    const chica = miniatura && miniatura !== foto ? await aBytes(miniatura) : grande;
    return pedir(fotos('readwrite').add({ placa: clave, pieza, foto: grande, miniatura: chica, ancho, alto, automatica, creado: ahora }));
  }

  // Las fotos de un carro, de la más vieja a la más nueva (el id crece con
  // cada foto).
  async function listarFotos(placa) {
    const clave = normalizarPlaca(placa);
    if (!clave) return [];
    const lista = await pedir(fotos().index('placa').getAll(clave));
    return lista.sort((a, b) => a.id - b.id).map((f) => ({ ...f, foto: aBlob(f.foto), miniatura: aBlob(f.miniatura) }));
  }

  async function borrarFoto(id) {
    await pedir(fotos('readwrite').delete(id));
  }

  // Quitar el escaneo se lleva el cuadro que la app sacó de él. Todas, y no solo la que dé
  // portada(): con una foto de verdad encima la automática queda escondida de respaldo, y
  // volvería a salir, ya sin escaneo, al borrar esa foto.
  async function borrarPortadasAutomaticas(placa) {
    for (const foto of await listarFotos(placa)) {
      if (foto.automatica) await borrarFoto(foto.id);
    }
  }

  // La foto del carro entero (la del registro), o null si no la hay.
  async function portada(placa) {
    const lista = await listarFotos(placa);
    const delCarro = lista.filter((f) => f.pieza === PIEZA_CARRO);
    return delCarro.find((f) => !f.automatica) || delCarro[0] || null;
  }

  // ---- Empleados ----

  async function listarEmpleados() {
    const todos = await pedir(empleados().getAll());
    return todos.map((e) => crearEmpleado(e)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }

  async function guardarEmpleado(empleado) {
    const limpio = crearEmpleado(empleado);
    if (!limpio.nombre) throw new Error('El empleado necesita un nombre');
    await pedir(empleados('readwrite').put(limpio));
    return limpio;
  }

  async function borrarEmpleado(id) {
    await pedir(empleados('readwrite').delete(id));
  }

  // ---- Gastos, locales y recibos (gastos.js) ----

  const deGastos = operacionesDeGastos({ transaccion, pedir, esperarTransaccion });

  // Quita de un tajo todo lo que entró como demostración: carros (con sus
  // fotos), empleados, y gastos y locales (con las fotos de sus recibos). Lo
  // real no se toca.
  async function quitarDemo() {
    const carrosDemo = (await listar()).filter((c) => c.demo);
    for (const c of carrosDemo) await borrar(c.placa);
    const empleadosDemo = (await listarEmpleados()).filter((e) => e.demo);
    for (const e of empleadosDemo) await borrarEmpleado(e.id);
    return { carros: carrosDemo.length, empleados: empleadosDemo.length, ...(await deGastos.quitarGastosDemo()) };
  }

  const operaciones = {
    ...deGastos,
    obtener,
    guardar,
    guardarMecanica,
    abrirOCrear,
    listar,
    borrar,
    guardarFoto,
    listarFotos,
    borrarFoto,
    borrarPortadasAutomaticas,
    portada,
    listarEmpleados,
    guardarEmpleado,
    borrarEmpleado,
    quitarDemo,
    ...mas({ transaccion, pedir, esperarTransaccion }),
  };
  const almacen = { cerrar: () => conexion.cerrar() };
  for (const [nombre, operacion] of Object.entries(operaciones)) almacen[nombre] = conexion.protegida(operacion);
  return almacen;
}
