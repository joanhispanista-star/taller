// El registro de gastos del taller: los insumos que anota el ayudante (pintura, barniz, lija...), el arriendo de
// cada local con el recibo de cada mes, y los servicios (pedido de Joan del 5-dic-2026). Es control interno del
// taller: ni contabilidad ni factura electrónica, y la pantalla lo dice.
//
// Dos mitades, como garaje.js:
//
// - El MODELO (crearGasto, crearLocal): objetos planos, sin DOM ni base de datos, probados en Node.
// - Las OPERACIONES sobre la base (operacionesDeGastos). La base es una sola (`taller-pintura`) y quien la abre y la
//   protege de las caídas de Safari es abrirAlmacen, en garaje.js: por eso aquí no se abre nada, se recibe con qué
//   hacer una transacción y se devuelven las operaciones, que garaje.js suma a su almacén.
//
// Este módulo NO importa garaje.js ni tablero.js: garaje.js lo importa a él, y un círculo de módulos funciona hasta el
// día en que alguien usa algo del otro al cargar. Las cuentas por semana y por mes están en gastos-cuentas.js.
import { normalizarPlaca } from './estado.js';
import { aBlob, aBytes } from './conexion-bd.js';

// Qué clase de gasto es. `insumo` y `otro` son las compras del día a día (las anota el ayudante); `arriendo` y
// `servicio` son los fijos de cada local. El Panel reparte la plata que salió con estos cuatro nombres.
export const TIPOS = ['insumo', 'arriendo', 'servicio', 'otro'];

// Lo que más se compra en un taller de latonería y pintura, para anotarlo con un toque. `corto` es lo que cabe en el
// cuadro de la lista. Lo que no está aquí se anota como «Otro», con su detalle escrito.
export const INSUMOS = [
  { id: 'pintura', nombre: 'Pintura', corto: 'Pin' },
  { id: 'barniz', nombre: 'Barniz', corto: 'Bar' },
  { id: 'thinner', nombre: 'Thinner', corto: 'Thi' },
  { id: 'lija', nombre: 'Lija', corto: 'Lij' },
  { id: 'masilla', nombre: 'Masilla', corto: 'Mas' },
  { id: 'cinta', nombre: 'Cinta', corto: 'Cin' },
  { id: 'pulimento', nombre: 'Pulimento', corto: 'Pul' },
];

export const SERVICIOS = [
  { id: 'luz', nombre: 'Luz', corto: 'Luz' },
  { id: 'agua', nombre: 'Agua', corto: 'Agua' },
  { id: 'internet', nombre: 'Internet', corto: 'Int' },
  { id: 'gas', nombre: 'Gas', corto: 'Gas' },
];

// Largo de lo que escribe la persona. El detalle es corto a propósito: es un renglón de la lista, no una nota.
export const LARGO_DETALLE = 60;
export const LARGO_NOMBRE_LOCAL = 24;
export const LARGO_USO_LOCAL = 30;

// ---------- Modelo ----------

function fechaValida(valor) {
  return typeof valor === 'string' && !Number.isNaN(Date.parse(valor)) ? valor : null;
}

function texto(valor, largo) {
  return typeof valor === 'string' ? valor.trim().slice(0, largo) : '';
}

function limpiarPesos(valor) {
  const n = Number(valor);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

// El mes de una fecha, como «2026-12», en la hora del teléfono: un recibo pagado el 30 a las 9 de la noche es de ese
// mes, no del siguiente (en UTC ya sería el 1).
export function mesDe(fecha) {
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  if (Number.isNaN(d.getTime())) return '';
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

function mesValido(valor) {
  return typeof valor === 'string' && /^[0-9]{4}-(0[1-9]|1[0-2])$/.test(valor) ? valor : '';
}

// Un id que no se repite aunque se creen dos cosas en el mismo milisegundo (la demostración trae los suyos escritos).
let consecutivo = 0;
function idNuevo(prefijo, ahora) {
  consecutivo = (consecutivo + 1) % 1000;
  return prefijo + '-' + ahora.replace(/[^0-9]/g, '').slice(0, 17) + '-' + consecutivo;
}

// Un gasto limpio a partir de lo que sea. Nunca lanza: lo que no sirve se descarta.
//
// - `que`: el insumo o el servicio de la lista ('pintura', 'luz'...). Vacío cuando no es de la lista: lo dice el
//   detalle. Una compra que no es de la lista de insumos es de tipo `otro`.
// - `fecha`: el día de la compra o del pago. En un servicio sin pagar, el día en que vence.
// - `mes` (solo arriendo y servicio): el mes que cubre, «2026-12». El arriendo de diciembre pagado el 30 de noviembre
//   sigue siendo el de diciembre.
// - `local`: el id del local, o vacío. `placa`: el carro, si la compra fue para uno solo.
// - `recibo`: el id de la foto en el almacén `recibos`; 0 mientras no haya foto.
// - `pagado`: solo un servicio puede estar sin pagar (el recibo llegó y vence tal día). Una compra ya se pagó, y el
//   arriendo de un mes solo existe aquí cuando se pagó.
export function crearGasto(datos = {}, ahora = new Date().toISOString()) {
  let tipo = TIPOS.includes(datos.tipo) ? datos.tipo : 'insumo';
  const lista = tipo === 'insumo' ? INSUMOS : tipo === 'servicio' ? SERVICIOS : [];
  const que = lista.some((x) => x.id === datos.que) ? datos.que : '';
  if (tipo === 'insumo' && !que) tipo = 'otro';
  const fecha = fechaValida(datos.fecha) || ahora;
  const deCadaMes = tipo === 'arriendo' || tipo === 'servicio';
  return {
    id: typeof datos.id === 'string' && datos.id ? datos.id.slice(0, 60) : idNuevo('gas', ahora),
    tipo,
    que,
    detalle: texto(datos.detalle, LARGO_DETALLE),
    valor: limpiarPesos(datos.valor),
    fecha,
    mes: deCadaMes ? mesValido(datos.mes) || mesDe(fecha) : '',
    local: texto(datos.local, 60),
    placa: normalizarPlaca(datos.placa),
    recibo: Number.isInteger(datos.recibo) && datos.recibo > 0 ? datos.recibo : 0,
    pagado: tipo === 'servicio' ? datos.pagado !== false : true,
    demo: datos.demo === true,
    creado: fechaValida(datos.creado) || ahora,
  };
}

// Qué le falta a un gasto para poderse guardar, dicho para la persona; vacío si no le falta nada.
export function faltaEnElGasto(gasto) {
  if (!(gasto.valor > 0)) return gasto.tipo === 'arriendo' ? 'Falta cuánto se pagó.' : 'Falta cuánto costó.';
  if (gasto.tipo === 'otro' && !gasto.detalle) return 'Escribe qué se compró.';
  if (gasto.tipo === 'servicio' && !gasto.que && !gasto.detalle) return 'Escribe cuál servicio es.';
  if (gasto.tipo === 'arriendo' && !gasto.local) return 'Falta de cuál local es el arriendo.';
  return '';
}

// Un local del taller: su nombre corto («Local 1»), para qué es («Latonería»), lo que paga de arriendo al mes (0 si
// es propio) y qué día se paga. `activo`: un local que se dejó no se borra, porque sus gastos lo siguen citando.
export function crearLocal(datos = {}, ahora = new Date().toISOString()) {
  const dia = Math.round(Number(datos.diaDePago));
  return {
    id: typeof datos.id === 'string' && datos.id ? datos.id.slice(0, 60) : idNuevo('loc', ahora),
    nombre: texto(datos.nombre, LARGO_NOMBRE_LOCAL),
    uso: texto(datos.uso, LARGO_USO_LOCAL),
    arriendo: limpiarPesos(datos.arriendo),
    diaDePago: dia >= 1 && dia <= 31 ? dia : 5,
    activo: datos.activo !== false,
    demo: datos.demo === true,
    creado: fechaValida(datos.creado) || ahora,
  };
}

// «Local 2 · Pintura y cabina»: el nombre entero, para donde hay sitio. En las filas va solo `local.nombre`.
export function nombreDelLocal(local) {
  if (!local) return '';
  return local.uso ? local.nombre + ' · ' + local.uso : local.nombre;
}

// ---------- La base ----------

// Los tres almacenes que la versión 3 de la base suma a los de carros, fotos y empleados. Se llama dentro de
// `onupgradeneeded` (garaje.js): los que ya existen no se tocan, así que subir de versión no borra nada.
export function crearAlmacenesDeGastos(bd) {
  if (!bd.objectStoreNames.contains('gastos')) bd.createObjectStore('gastos', { keyPath: 'id' });
  if (!bd.objectStoreNames.contains('locales')) bd.createObjectStore('locales', { keyPath: 'id' });
  if (!bd.objectStoreNames.contains('recibos')) {
    // La foto del recibo va aparte del gasto, como las fotos de las piezas van aparte del carro: la lista de gastos
    // se lee entera cada vez que se pinta, y con las fotos adentro serían megas en cada lectura.
    const recibos = bd.createObjectStore('recibos', { keyPath: 'id', autoIncrement: true });
    recibos.createIndex('gasto', 'gasto');
  }
}

// Las operaciones de gastos, locales y recibos. `transaccion(almacenes, modo)`, `pedir(peticion)` y
// `esperarTransaccion(tx)` son los de garaje.js: la conexión y su protección son las del almacén.
export function operacionesDeGastos({ transaccion, pedir, esperarTransaccion }) {
  const en = (nombre, modo = 'readonly') => transaccion(nombre, modo).objectStore(nombre);

  // Del más reciente al más viejo: lo que se compró hoy va arriba. Con la misma fecha, lo último que se anotó.
  async function listarGastos() {
    const todos = await pedir(en('gastos').getAll());
    return todos
      .map((g) => crearGasto(g))
      .sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : a.creado < b.creado ? 1 : a.creado > b.creado ? -1 : a.id < b.id ? 1 : -1));
  }

  async function obtenerGasto(id) {
    if (!id) return null;
    const registro = await pedir(en('gastos').get(id));
    return registro ? crearGasto(registro) : null;
  }

  // Guarda el gasto (lo pisa si ya estaba) y, si viene, la foto de su recibo: `recibo` es { foto, miniatura, ancho,
  // alto }, con los dos Blobs que da reducirFoto (fotos.js). Las dos cosas van en UNA transacción: o queda el gasto
  // con su foto o no queda nada; un gasto que dice «recibo guardado» sin foto sería peor que no tenerlo. Si el gasto
  // ya tenía foto, la nueva la reemplaza. Devuelve la copia limpia que quedó guardada.
  async function guardarGasto(gasto, recibo = null, ahora = new Date().toISOString()) {
    const limpio = crearGasto(gasto, ahora);
    const falta = faltaEnElGasto(limpio);
    if (falta) throw new Error(falta);
    if (!recibo || !recibo.foto) {
      await pedir(en('gastos', 'readwrite').put(limpio));
      return limpio;
    }
    // Los bytes se leen antes de abrir la transacción: esperar otra cosa en medio la cerraría.
    const grande = await aBytes(recibo.foto);
    const chica = recibo.miniatura && recibo.miniatura !== recibo.foto ? await aBytes(recibo.miniatura) : grande;
    const tx = transaccion(['gastos', 'recibos'], 'readwrite');
    const fin = esperarTransaccion(tx);
    const fotos = tx.objectStore('recibos');
    for (const vieja of await pedir(fotos.index('gasto').getAllKeys(limpio.id))) fotos.delete(vieja);
    limpio.recibo = await pedir(fotos.add({ gasto: limpio.id, foto: grande, miniatura: chica, ancho: recibo.ancho || 0, alto: recibo.alto || 0, creado: ahora }));
    tx.objectStore('gastos').put(limpio);
    await fin;
    return limpio;
  }

  // Borra el gasto y la foto de su recibo en una sola transacción.
  async function borrarGasto(id) {
    if (!id) return;
    const tx = transaccion(['gastos', 'recibos'], 'readwrite');
    const fin = esperarTransaccion(tx);
    tx.objectStore('gastos').delete(id);
    const fotos = tx.objectStore('recibos');
    for (const clave of await pedir(fotos.index('gasto').getAllKeys(id))) fotos.delete(clave);
    await fin;
  }

  // La foto de un recibo, con sus dos tamaños como Blobs, o null si ya no está.
  async function verRecibo(id) {
    if (!id) return null;
    const registro = await pedir(en('recibos').get(id));
    return registro ? { ...registro, foto: aBlob(registro.foto), miniatura: aBlob(registro.miniatura) } : null;
  }

  // Por nombre, y «Local 2» antes que «Local 10».
  async function listarLocales() {
    const todos = await pedir(en('locales').getAll());
    return todos.map((l) => crearLocal(l)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es', { numeric: true }) || (a.id < b.id ? -1 : 1));
  }

  async function guardarLocal(local, ahora = new Date().toISOString()) {
    const limpio = crearLocal(local, ahora);
    if (!limpio.nombre) throw new Error('El local necesita un nombre');
    await pedir(en('locales', 'readwrite').put(limpio));
    return limpio;
  }

  async function borrarLocal(id) {
    if (!id) return;
    await pedir(en('locales', 'readwrite').delete(id));
  }

  // Lo que entró como demostración: sus gastos (con las fotos de sus recibos) y sus locales. Lo real no se toca.
  async function quitarGastosDemo() {
    const gastos = (await listarGastos()).filter((g) => g.demo);
    for (const g of gastos) await borrarGasto(g.id);
    const locales = (await listarLocales()).filter((l) => l.demo);
    for (const l of locales) await borrarLocal(l.id);
    return { gastos: gastos.length, locales: locales.length };
  }

  return { listarGastos, obtenerGasto, guardarGasto, borrarGasto, verRecibo, listarLocales, guardarLocal, borrarLocal, quitarGastosDemo };
}
