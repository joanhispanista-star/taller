// La pestaña Vehículos (9-nov-2026): los modelos que la app tiene en 3D, su miniatura, el carro de muestra que abre
// "Ver en 3D" (DEM006, la Captiva) y lo que cambia en la demostración por eso. Joan abrió en su iPhone el enlace de
// prueba de JPX248 y no vio la camioneta: con este carro se ve el modelo sin depender de cómo esté guardado otro carro
// en ese teléfono.
//
// La pantalla del tablero corre de verdad (js/tablero-pantalla.js) sobre un DOM de mentira y la base de fake-indexeddb.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { archivosApp } from '../herramientas/sellar-version.mjs';
import { CATALOGO } from '../js/catalogo-carros.js';
import { datosDeEntrada, entradaDe } from '../js/catalogo.js';
import { CLAVE_GUARDADO } from '../js/estado.js';
import { ajustesDelEscaneo } from '../js/escaneo.js';
import { escaneoDeCatalogo } from '../js/escaneo-catalogo.js';
import { abrirAlmacen, crearCarro, crearEmpleado, deserializarCarro, serializarCarro } from '../js/garaje.js';
import { MODELOS, MODELOS_EN_OBRA, colorQueSeVe, leerModeloGlb, miniaturaDelCarro, modeloQueLeToca, textoDeMegas, textoDelCredito, textosDeLaTarjeta } from '../js/modelos-catalogo.js';
import { PIEZAS } from '../js/piezas.js';
import { nombreDeColor } from '../js/color-foto.js';
import { nominaSemanal, semanaDe } from '../js/tablero.js';
import { actualizarLaDemostracion, asegurarCarroDeMuestra, cargarDemo, carroDeMuestra, carrosDemo, comoSeVen, empleadosDemo, estadoDemo, numerosDeQuien, ofertaDeLaDemo, quitarLaDemostracion } from '../js/demo.js';
import { gastosDelTaller } from '../js/demo-gastos.js';
import { lineaConLaMarcaDeMas } from '../js/ficha-carro.js';

const CAPTIVA = MODELOS[0];
const HOY = new Date(2026, 10, 9, 10, 0, 0);
const bytesDe = (ruta) => fs.readFileSync(new URL('../' + ruta, import.meta.url));
const nuevoAlmacen = () => abrirAlmacen({ indexedDB: new IDBFactory() });

// Ancho y alto de un JPEG, de su marca SOF: sin librerías.
function medidasJpeg(bytes) {
  assert.equal(bytes[0], 0xff);
  assert.equal(bytes[1], 0xd8, 'no empieza como JPEG');
  let i = 2;
  while (i < bytes.length) {
    if (bytes[i] !== 0xff) throw new Error('JPEG raro en ' + i);
    const marca = bytes[i + 1];
    const largo = bytes.readUInt16BE(i + 2);
    if (marca >= 0xc0 && marca <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marca)) return { alto: bytes.readUInt16BE(i + 5), ancho: bytes.readUInt16BE(i + 7) };
    i += 2 + largo;
  }
  throw new Error('JPEG sin SOF');
}

// ---------- La tabla y la miniatura ----------

test('cada modelo dice cuántas piezas trae, y son las que trae su archivo', () => {
  for (const m of MODELOS) {
    const e = escaneoDeCatalogo(leerModeloGlb(bytesDe(m.archivo)), ajustesDelEscaneo);
    const cuentas = new Map();
    for (const etiqueta of e.etiquetas) cuentas.set(etiqueta, (cuentas.get(etiqueta) || 0) + 1);
    const presentes = PIEZAS.filter((p) => (cuentas.get(e.nombres.indexOf(p.id)) || 0) > 50).length;
    assert.equal(m.piezas, presentes, m.nombre + ': la tabla dice ' + m.piezas + ' y el archivo trae ' + presentes);
  }
});

test('cada modelo tiene su miniatura: JPEG de unos 700 x 380, liviana, al lado de la app y dentro de la precarga', () => {
  const precarga = archivosApp();
  for (const m of MODELOS) {
    assert.match(m.miniatura, /^vehiculos\/[a-z0-9-]+\.jpg$/, 'la ruta va en la tabla');
    // Con el nombre del archivo del modelo: un GLB nuevo pide una foto nueva, y así no se queda la vieja por descuido.
    assert.equal(m.miniatura.slice('vehiculos/'.length, -'.jpg'.length), m.archivo.slice('modelos/'.length, -'.glb'.length));
    const bytes = bytesDe(m.miniatura);
    assert.ok(bytes.length < 80 * 1024, m.miniatura + ' pesa ' + bytes.length);
    assert.deepEqual(medidasJpeg(bytes), { ancho: 700, alto: 380 });
    // Sin señal la pestaña abre: tiene que estar en la precarga. El GLB no, a propósito (4,5 MB).
    assert.ok(precarga.includes(m.miniatura), m.miniatura + ' no está en la precarga');
    assert.ok(!precarga.includes(m.archivo));
  }
});

test('la tabla de los que siguen está vacía hoy, y si un día tiene algo, es de verdad y no repite un modelo', () => {
  assert.ok(Array.isArray(MODELOS_EN_OBRA));
  // Si esto falla porque alguien agregó un modelo en obra: que sea uno que de verdad se está haciendo, con sus fotos.
  assert.equal(MODELOS_EN_OBRA.length, 0, 'la pestaña dice "se están haciendo sus modelos": que sea verdad');
  for (const m of MODELOS_EN_OBRA) {
    assert.ok(m.nombre && m.de);
    assert.ok(!MODELOS.some((x) => x.nombre === m.nombre));
  }
});

test('lo que dice la tarjeta sale de la tabla y no dice "escaneado"', () => {
  const t = textosDeLaTarjeta(CAPTIVA);
  assert.equal(t.nombre, 'Chevrolet Captiva LT 2020');
  assert.equal(t.detalle, 'Para la Captiva de 2019 en adelante · 17 piezas · 4,5 MB la primera vez');
  assert.equal(t.linea, 'Chevrolet Captiva (nueva)');
  // Al botón, y no a Datos del carro: en un carro creado como "Chevrolet Captiva" esa receta dejaba la carrocería de cajas.
  assert.match(t.uso, /^En un carro del taller: toca «Usar en un carro» y elígelo\. Le pone la línea «Chevrolet Captiva \(nueva\)», y la Captiva sale sola en ese carro\./);
  assert.ok(!/Datos del carro/.test(t.uso));
  assert.match(t.uso, /Las de otros años pueden tener otra trompa\./);
  for (const texto of Object.values(t)) assert.ok(!/escanead/i.test(texto), texto);
  assert.equal(textoDeMegas(4.46), '4,5 MB');
  assert.equal(textoDeMegas(12), '12 MB');
});

test('la miniatura va de portada solo en un carro al que le toca el modelo', () => {
  const linea = datosDeEntrada(entradaDe('Chevrolet', 'Captiva (nueva)'));
  assert.equal(miniaturaDelCarro(crearCarro({ placa: 'JPX248', ...linea })), CAPTIVA.miniatura);
  // Escrito en el campo Marca del Garaje, también es de la línea.
  assert.equal(miniaturaDelCarro(crearCarro({ placa: 'JPX248', marca: 'Chevrolet Captiva (nueva)' })), CAPTIVA.miniatura);
  // Pidió la carrocería de referencia: la miniatura no sería su carro.
  assert.equal(miniaturaDelCarro(crearCarro({ placa: 'JPX248', ...linea, sinModeloDeCatalogo: true })), '');
  // "Chevrolet Captiva" a secas puede ser la de 2007 a 2018: el modelo no se le pone sin preguntar, ni su foto tampoco.
  assert.equal(miniaturaDelCarro(crearCarro({ placa: 'JPX248', marca: 'Chevrolet Captiva' })), '');
  assert.equal(miniaturaDelCarro(crearCarro({ placa: 'LOG123', ...datosDeEntrada(entradaDe('Renault', 'Symbol II')) })), '');
});

// ---------- El carro de muestra ----------

test('DEM006 es la Captiva del catálogo, en el café del modelo, y cada modelo tiene su carro de muestra', () => {
  const dem = carroDeMuestra(CAPTIVA, HOY);
  assert.equal(dem.placa, 'DEM006');
  assert.equal(dem.demo, true);
  const ficha = datosDeEntrada(entradaDe('Chevrolet', 'Captiva (nueva)'));
  assert.deepEqual({ marca: dem.marca, linea: dem.linea, carroceria: dem.carroceria, medidas: dem.medidas }, ficha);
  assert.equal(modeloQueLeToca(dem), CAPTIVA);
  // Sin color elegido: el 3D sale en el de las fotos, y el Garaje dice café.
  assert.equal(dem.color, '');
  assert.equal(nombreDeColor(colorQueSeVe(dem)), 'café');
  for (const m of MODELOS) assert.ok(carroDeMuestra(m, HOY), 'sin carro de muestra: ' + m.nombre);
});

test('DEM006 creado solo no deja plata "sin pintor" en la nómina, y con los demás tampoco', () => {
  const dem = carroDeMuestra(CAPTIVA, HOY);
  const piezas = Object.values(dem.piezas);
  // Las seis del carro de la demostración (demo-taller.js), como llegan a un taller de verdad: nada terminado y sin pintores.
  assert.equal(piezas.length, 6);
  assert.ok(piezas.some((p) => p.estado === 'en-proceso') && piezas.some((p) => p.estado === 'pendiente'));
  assert.ok(!piezas.some((p) => p.estado === 'terminada'), 'una terminada sin sus empleados sale como "sin pintor"');
  // Ningún pintor: llega solo a un taller real, donde los de la demostración no existen (revisión del 9-nov).
  assert.ok(piezas.every((p) => !p.pintor), 'con un pintor que no existe, el menú solo ofrece a los reales');
  assert.equal(nominaSemanal([dem], [], semanaDe(HOY)).sinPintor.length, 0);
  assert.equal(nominaSemanal(carrosDemo(HOY), empleadosDemo(HOY), semanaDe(HOY)).sinPintor.length, 0);
  // En la demostración entera ese mismo carro sí trae quién pinta cada pieza y una ya terminada: allá sus empleados existen.
  const enLaDemo = Object.values(carrosDemo(HOY).find((c) => c.placa === 'DEM006').piezas);
  assert.equal(enLaDemo.length, 6);
  assert.ok(enLaDemo.every((p) => p.pintor) && enLaDemo.some((p) => p.estado === 'terminada'));
});

test('"Ver en 3D" crea solo DEM006: ni el resto de la demostración ni sus empleados, y no pisa lo que ya está', async () => {
  const almacen = await nuevoAlmacen();
  const real = crearCarro({ placa: 'JPX248', marca: 'Chevrolet', linea: 'Captiva (nueva)', piezas: { capo: { estado: 'terminada' } } });
  await almacen.guardar(real);
  const antes = await almacen.obtener('JPX248');

  const primera = await asegurarCarroDeMuestra(almacen, CAPTIVA, HOY);
  assert.equal(primera.como, 'creado');
  assert.deepEqual((await almacen.listar()).map((c) => c.placa).sort(), ['DEM006', 'JPX248']);
  assert.deepEqual(await almacen.listarEmpleados(), []);
  assert.deepEqual(await almacen.obtener('JPX248'), antes, 'el carro real no se toca');

  // Alguien marcó el techo para probar: la segunda vez no se lo borra.
  const dem = await almacen.obtener('DEM006');
  dem.piezas.techo = { estado: 'pendiente', desde: HOY.toISOString(), trabajo: 'pintura', pintor: '' };
  await almacen.guardar(dem);
  assert.equal((await asegurarCarroDeMuestra(almacen, CAPTIVA, HOY)).como, 'estaba');
  assert.ok((await almacen.obtener('DEM006')).piezas.techo);

  // Le pidieron la carrocería de referencia: "Ver en 3D" no abriría la Captiva. Se le devuelve, con sus piezas.
  await almacen.guardar({ ...(await almacen.obtener('DEM006')), sinModeloDeCatalogo: true });
  const arreglado = await asegurarCarroDeMuestra(almacen, CAPTIVA, HOY);
  assert.equal(arreglado.como, 'arreglado');
  assert.equal(modeloQueLeToca(await almacen.obtener('DEM006')), CAPTIVA);
  assert.ok((await almacen.obtener('DEM006')).piezas.techo);
  almacen.cerrar();
});

test('un carro real con la placa DEM006 no se toca nunca', async () => {
  const almacen = await nuevoAlmacen();
  await almacen.guardar(crearCarro({ placa: 'DEM006', marca: 'Fiat' }));
  const antes = await almacen.obtener('DEM006');
  const r = await asegurarCarroDeMuestra(almacen, CAPTIVA, HOY);
  assert.equal(r.como, 'real');
  assert.deepEqual(await almacen.obtener('DEM006'), antes);
  almacen.cerrar();
});

// ---------- La demostración a medias ----------

test('la demostración dice lo que hay y ofrece lo que falta: nada, a medias, entera', async () => {
  const almacen = await nuevoAlmacen();
  let oferta = ofertaDeLaDemo(await estadoDemo(almacen, HOY), { ahora: HOY });
  assert.equal(oferta.accion, 'cargar');
  assert.equal(oferta.boton, 'Cargar demostración');
  // Dice cuántos salen en 3D de verdad: Joan pidió carros reales. Desde el 5-dic son 15, las Spark, los Logan y las Captiva del taller de demostración.
  assert.equal(oferta.texto, 'Para ver la app como la tendría un taller andando puedes cargar la demostración: 34 carros de las últimas ocho semanas (pendientes, en curso y entregados), 5 empleados, con quién pintó cada pieza, y los gastos de esas semanas (insumos, arriendo de dos locales y servicios). De los carros, 15 en 3D de verdad (la Spark, el Logan y la Captiva) y 19 con la carrocería de referencia. Todo es inventado y se quita en bloque cuando quieras.');
  assert.equal('oculto' in oferta, false, 'se ofrece siempre, también en el Garaje con carros reales: decisión de Joan');

  // Solo DEM006 (de "Ver en 3D"), con un carro real: se puede cargar el resto o quitarla, y dice cómo se ven los que faltan.
  await almacen.guardar(crearCarro({ placa: 'JPX248', marca: 'Chevrolet' }));
  await asegurarCarroDeMuestra(almacen, CAPTIVA, HOY);
  oferta = ofertaDeLaDemo(await estadoDemo(almacen, HOY), { ahora: HOY });
  assert.equal(oferta.boton, 'Cargar el resto');
  assert.equal(oferta.accion, 'cargar');
  assert.equal(oferta.quitarAparte, true);
  assert.equal(oferta.texto, 'Hay 1 carro de demostración (el marcado «demo»). Puedes cargar los otros: 33 carros y 5 empleados (de esos, 14 en 3D de verdad: la Spark, el Logan y la Captiva, y 19 con la carrocería de referencia), y los gastos del taller de demostración. Lo real no se toca, ni al cargar ni al quitar.');
  assert.ok(!/Falta/.test(oferta.texto), '"falta" suena a que algo se dañó');

  await cargarDemo(almacen, HOY);
  oferta = ofertaDeLaDemo(await estadoDemo(almacen, HOY), { ahora: HOY });
  assert.equal(oferta.accion, 'quitar');
  assert.equal(oferta.quitarAparte, false);
  // Desde la fase 3 la demostración trae gastos, y quitarla se los lleva: el texto lo dice.
  assert.equal(oferta.texto, 'Hay 34 carros y 5 empleados de demostración, con sus gastos (los marcados «demo»). Lo real no se toca al quitarlos.');
  almacen.cerrar();
});

test('una demostración de otra semana, o de la versión anterior, se ofrece poner al día; hacerlo la cambia entera y deja lo real', async () => {
  const almacen = await nuevoAlmacen();
  const real = crearCarro({ placa: 'JPX248', marca: 'Chevrolet', linea: 'Captiva (nueva)', piezas: { capo: { estado: 'en-proceso' } } });
  await almacen.guardar(real);
  const antes = await almacen.obtener('JPX248');
  await cargarDemo(almacen, HOY);
  assert.equal((await estadoDemo(almacen, HOY)).deAntes, false);
  // El sábado de esa misma semana sigue siendo la de hoy; el lunes siguiente ya no: sus «esta semana» son de la pasada.
  assert.equal((await estadoDemo(almacen, new Date(2026, 10, 14, 18, 0))).deAntes, false);
  const LUNES = new Date(2026, 10, 16, 8, 0);
  let estado = await estadoDemo(almacen, LUNES);
  assert.equal(estado.deAntes, true);
  assert.equal(estado.semanaDeCarga, '9 nov al 15 nov');
  let oferta = ofertaDeLaDemo(estado, { ahora: LUNES });
  assert.deepEqual({ accion: oferta.accion, boton: oferta.boton, quitarAparte: oferta.quitarAparte }, { accion: 'actualizar', boton: 'Poner la demostración al día', quitarAparte: true });
  assert.equal(oferta.texto, 'Hay 34 carros y 5 empleados de demostración, con sus gastos (los marcados «demo»), cargados la semana del 9 nov al 15 nov: sus fechas ya no son de esta semana. Ponerla al día la quita y la carga de nuevo con las fechas de hoy: lo que hayas marcado o anotado en ella se pierde. Lo real no se toca.');

  // Alguien le marcó el bómper a DEM003: ponerla al día se lo lleva (la pantalla lo avisa antes), y lo real queda igual.
  const dem = await almacen.obtener('DEM003');
  dem.piezas['bomper-del'] = { estado: 'pendiente', desde: HOY.toISOString(), trabajo: 'pintura', pintor: '' };
  await almacen.guardar(dem);
  const local = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
  const hecho = await actualizarLaDemostracion(almacen, { local, abrirEscaneos: async () => ({ borrar: async () => {} }) }, LUNES);
  assert.deepEqual(hecho, { carros: 34, empleados: 5, puestosAlDia: 0, gastos: gastosDelTaller(LUNES).length, locales: 2 });
  assert.equal((await almacen.obtener('DEM003')).piezas['bomper-del'], undefined);
  assert.deepEqual(await almacen.obtener('JPX248'), antes);
  estado = await estadoDemo(almacen, LUNES);
  assert.equal(estado.deAntes, false);
  assert.equal(ofertaDeLaDemo(estado, { ahora: LUNES }).accion, 'quitar');
  // Y la nómina de esa semana vuelve a tener plata: es para lo que se pone al día.
  assert.ok(nominaSemanal(await almacen.listar(), await almacen.listarEmpleados(), semanaDe(LUNES)).total > 0);
  almacen.cerrar();

  // La de la versión publicada hasta el 4-dic: tres empleados y ocho carros. Le faltan dos empleados, y eso la delata.
  const viejo = await nuevoAlmacen();
  for (const e of empleadosDemo(HOY).slice(0, 3)) await viejo.guardarEmpleado(e);
  for (const c of carrosDemo(HOY).slice(0, 8)) await viejo.guardar(c);
  estado = await estadoDemo(viejo, HOY);
  assert.equal(estado.deAntes, true);
  assert.equal(estado.semanaDeCarga, '');
  oferta = ofertaDeLaDemo(estado, { ahora: HOY });
  assert.equal(oferta.accion, 'actualizar');
  assert.equal(oferta.texto, 'Hay 8 carros y 3 empleados de demostración (los marcados «demo»), de una versión anterior de la app: la de ahora es un taller completo, con 34 carros de ocho semanas, 5 empleados y sus gastos. Ponerla al día la quita y la carga de nuevo con las fechas de hoy: lo que hayas marcado o anotado en ella se pierde. Lo real no se toca.');
  viejo.cerrar();

  // Solo carros de muestra de «Ver en 3D», sin empleados: no hay demostración cargada, así que no es «de antes».
  const soloMuestra = await nuevoAlmacen();
  await asegurarCarroDeMuestra(soloMuestra, CAPTIVA, HOY);
  assert.equal((await estadoDemo(soloMuestra, LUNES)).deAntes, false);
  soloMuestra.cerrar();
});

test('quitar la demostración se lleva DEM006, sus escaneos y su borrador, y deja lo real', async () => {
  const almacen = await nuevoAlmacen();
  const real = crearCarro({ placa: 'JPX248', marca: 'Chevrolet', linea: 'Captiva (nueva)', piezas: { capo: { estado: 'en-proceso' } } });
  await almacen.guardar(real);
  await cargarDemo(almacen, HOY);
  const antes = await almacen.obtener('JPX248');
  const guardado = new Map([[CLAVE_GUARDADO, serializarCarro(await almacen.obtener('DEM006'))]]);
  const local = { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, v), removeItem: (k) => guardado.delete(k) };
  const borrados = [];
  const quitado = await quitarLaDemostracion(almacen, { local, abrirEscaneos: async () => ({ borrar: async (placa) => borrados.push(placa) }) });
  assert.deepEqual(quitado, { carros: 34, empleados: 5, gastos: gastosDelTaller(HOY).length, locales: 2 });
  assert.deepEqual((await almacen.listar()).map((c) => c.placa), ['JPX248']);
  assert.deepEqual(await almacen.obtener('JPX248'), antes);
  assert.equal(guardado.has(CLAVE_GUARDADO), false, 'el visor sin placa la volvería a crear');
  await new Promise((listo) => setTimeout(listo, 10));
  assert.deepEqual(borrados.sort(), carrosDemo(HOY).map((c) => c.placa).sort());
  assert.equal(borrados.length, 34);

  // Con un carro real en el borrador, el borrador se queda.
  await cargarDemo(almacen, HOY);
  guardado.set(CLAVE_GUARDADO, serializarCarro(real));
  await quitarLaDemostracion(almacen, { local, abrirEscaneos: async () => ({ borrar: async () => {} }) });
  assert.equal(deserializarCarro(guardado.get(CLAVE_GUARDADO)).placa, 'JPX248');
  almacen.cerrar();
});

// ---------- La pantalla, con un DOM de mentira ----------

class Nodo {
  constructor(etiqueta = 'div', id = '') {
    this.tagName = etiqueta.toUpperCase();
    this.id = id;
    this.children = [];
    this.oyentes = {};
    this.style = {};
    this.dataset = {};
    this.atributos = {};
    this.hidden = false;
    this.disabled = false;
    this.textContent = '';
    this.className = '';
  }
  addEventListener(tipo, oyente) {
    (this.oyentes[tipo] ||= []).push(oyente);
  }
  click() {
    for (const oyente of this.oyentes.click || []) oyente({ type: 'click', target: this, preventDefault() {} });
  }
  append(...nodos) {
    this.children.push(...nodos.map((n) => (typeof n === 'string' ? Object.assign(new Nodo('#texto'), { textContent: n }) : n)));
  }
  replaceChildren(...nodos) {
    this.children = [];
    this.append(...nodos);
  }
  setAttribute(nombre, valor) {
    this.atributos[nombre] = String(valor);
  }
  getAttribute(nombre) {
    return this.atributos[nombre] ?? null;
  }
  removeAttribute(nombre) {
    delete this.atributos[nombre];
  }
  querySelectorAll() {
    return [];
  }
  // Todo el texto de adentro, como innerText.
  get texto() {
    return [this.textContent, ...this.children.map((h) => h.texto)].filter(Boolean).join(' ');
  }
  buscar(condicion) {
    if (condicion(this)) return this;
    for (const h of this.children) {
      const r = h.buscar(condicion);
      if (r) return r;
    }
    return null;
  }
}

const nodos = new Map();
const nodo = (clave) => {
  if (!nodos.has(clave)) nodos.set(clave, new Nodo('div', clave));
  return nodos.get(clave);
};
const espera = (ms = 30) => new Promise((listo) => setTimeout(listo, ms));
// Espera a que pase algo, y no un rato fijo: con el PC ocupado, 60 ms no alcanzaban y la prueba fallaba sola. Si en cinco
// segundos no pasó, sigue: el assert de después dice qué faltó.
async function hasta(yaPaso) {
  for (let i = 0; i < 500 && !yaPaso(); i += 1) await espera(10);
}
// Cargar o quitar la demostración apaga su botón y lo vuelve a prender al terminar, salga bien o mal. Con 19 pruebas corriendo
// a la vez, cargarla pasó de medio segundo 91 de 228 veces, y quitarla 4: esperar 500 ms fijos fallaba solo (25-dic-2026).
const terminaLaDemo = () => hasta(() => !nodo('demo-boton').disabled);

function ponerPagina(url, guardado) {
  globalThis.window = globalThis;
  globalThis.document = {
    getElementById: nodo,
    querySelector: nodo,
    querySelectorAll: (selector) => (selector === '.pestana' ? ['vehiculos', 'empleados', 'historial', 'panel'].map(nodo) : []),
    createElement: (etiqueta) => new Nodo(etiqueta),
    title: '',
  };
  globalThis.location = { href: url };
  globalThis.history = { replaceState: (_, __, nueva) => (globalThis.location.href = String(nueva)) };
  globalThis.localStorage = { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, v), removeItem: (k) => guardado.delete(k) };
  globalThis.confirm = () => true;
}

test('la pestaña Vehículos: una tarjeta por modelo, sin "Los que siguen", y "Ver en 3D" crea solo DEM006 y lo abre', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const guardado = new Map();
  ponerPagina('http://x/taller/tablero.html?p=vehiculos', guardado);
  globalThis.indexedDB = new IDBFactory();
  await import('../js/tablero-pantalla.js?con-registro');
  await window.__tablero.listo;

  assert.equal(nodo('vehiculos').hidden, false);
  assert.equal(nodo('empleados').hidden, true);
  assert.equal(nodo('subtitulo').textContent, 'Modelos en 3D');
  const tarjetas = nodo('vehiculos-lista').children;
  assert.equal(tarjetas.length, MODELOS.length);
  const foto = tarjetas[0].buscar((n) => n.tagName === 'IMG');
  assert.equal(foto.src, CAPTIVA.miniatura);
  const texto = tarjetas[0].texto;
  assert.match(texto, /En 3D de verdad Chevrolet Captiva LT 2020 Para la Captiva de 2019 en adelante · 17 piezas · 4,5 MB la primera vez Ver en 3D/);
  assert.match(texto, /Abre DEM006, un carro de demostración/);
  assert.match(texto, /CC BY 3\.0/, 'la miniatura sale de fotos CC BY: va con su crédito');
  assert.ok(!/escanead/i.test(texto));
  // El crédito entero en cada tarjeta, con la licencia enlazada. Hasta el 18-nov la pantalla lo partía con split por el
  // nombre de la licencia y podía perder el final, el «No es un modelo oficial…», sin que esta prueba lo viera.
  for (const [i, m] of MODELOS.entries()) {
    const parrafo = tarjetas[i].buscar((n) => n.className.includes('credito-modelo')).children[0];
    assert.equal(parrafo.children.map((h) => h.textContent).join(''), textoDelCredito(m), m.nombre);
    const enlace = parrafo.buscar((n) => n.tagName === 'A');
    assert.equal(enlace.textContent, m.credito.licencia);
    assert.equal(enlace.href, m.credito.enlaceLicencia);
  }
  assert.equal(nodo('vehiculos-en-obra').hidden, true, 'con la tabla vacía no se anuncia nada');
  // Sin prometer un camino que un iPhone no tiene: el escáner de la app pide un Android con ARCore.
  assert.equal(nodo('vehiculos-demas').textContent, 'Las demás líneas del catálogo (' + (CATALOGO.length - MODELOS.length).toLocaleString('es-CO') + ') se ven con la carrocería de referencia. Para un carro exacto hay que escanearlo: con la app, en un Android con ARCore, o con RealityScan subiendo el archivo, que todavía no se ha probado con uno sacado de un celular. En el carro, «Escanear» dice cómo.');
  assert.equal(nodo('vehiculos-enlace').hidden, true, 'sin venir del enlace no hay aviso');
  assert.equal(nodo('demo').hidden, false);
  assert.equal(nodo('demo-boton').textContent, 'Cargar demostración');

  tarjetas[0].buscar((n) => n.tagName === 'BUTTON' && n.textContent === 'Ver en 3D').click();
  await hasta(() => location.href === 'index.html?placa=DEM006');
  assert.equal(location.href, 'index.html?placa=DEM006');
  const almacen = window.__tablero.almacen;
  assert.deepEqual((await almacen.listar()).map((c) => c.placa), ['DEM006']);
  assert.deepEqual(await almacen.listarEmpleados(), []);
  assert.equal(modeloQueLeToca(await almacen.obtener('DEM006')), CAPTIVA);
});

test('sin registro, "Ver en 3D" deja DEM006 de borrador, que es de donde lee el visor, y abre igual', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const guardado = new Map();
  ponerPagina('http://x/taller/tablero.html?p=vehiculos', guardado);
  const fabrica = globalThis.indexedDB;
  globalThis.indexedDB = undefined;
  try {
    await import('../js/tablero-pantalla.js?sin-registro');
    await window.__tablero.listo;
  } finally {
    globalThis.indexedDB = fabrica;
  }
  assert.equal(window.__tablero.almacen, null);
  assert.equal(nodo('demo').hidden, true);
  nodo('vehiculos-lista').children[0].buscar((n) => n.tagName === 'BUTTON' && n.textContent === 'Ver en 3D').click();
  await hasta(() => location.href === 'index.html?placa=DEM006');
  assert.equal(location.href, 'index.html?placa=DEM006');
  const borrador = deserializarCarro(guardado.get(CLAVE_GUARDADO));
  assert.equal(borrador.placa, 'DEM006');
  assert.equal(borrador.demo, true);
  assert.equal(modeloQueLeToca(borrador), CAPTIVA, 'el visor lo abre con la línea, y le toca la Captiva');
});

// ---------- Lo que arregló la revisión del 9-nov ----------

test('"Cargar el resto" no pisa lo que se marcó en DEM006, ni vuelve a cargar lo que ya está', async () => {
  const almacen = await nuevoAlmacen();
  await asegurarCarroDeMuestra(almacen, CAPTIVA, HOY);
  const dem = await almacen.obtener('DEM006');
  dem.piezas.techo = { estado: 'pendiente', desde: HOY.toISOString(), trabajo: 'pintura', pintor: '' };
  await almacen.guardar(dem, '2026-11-09T15:00:00.000Z');
  const antes = await almacen.obtener('DEM006');
  assert.deepEqual(await cargarDemo(almacen, HOY), { carros: 33, empleados: 5, puestosAlDia: 0, gastos: gastosDelTaller(HOY).length, locales: 2 });
  assert.deepEqual(await almacen.obtener('DEM006'), antes, 'el techo y su fecha se quedan');
  assert.deepEqual(await cargarDemo(almacen, HOY), { carros: 0, empleados: 0, puestosAlDia: 0, gastos: 0, locales: 0 });
  almacen.cerrar();
});

// El 5-dic-2026 la demostración pasó a ser un taller completo, donde cada pieza dice quién la pinta. El carro de muestra
// que «Ver en 3D» dejó solo (sin pintores, porque allá no existían) tiene que quedar como los demás.
test('el carro de muestra que nadie tocó recibe a sus pintores al cargar la demostración, y conserva lo que le pusieron en la ficha', async () => {
  const almacen = await nuevoAlmacen();
  await asegurarCarroDeMuestra(almacen, CAPTIVA, HOY);
  // Llegó solo a ver el 3D: en un taller de verdad no puede traer un cobro inventado, que el Panel lo daría «por cobrar».
  assert.equal((await almacen.obtener('DEM006')).cobro, 0);
  // Cambiarle el color o la versión en la ficha no es marcarle piezas: se pone al día y eso se queda.
  await almacen.guardar({ ...(await almacen.obtener('DEM006')), color: '#b8232a', version: 'Premier' });
  assert.deepEqual(await cargarDemo(almacen, HOY), { carros: 33, empleados: 5, puestosAlDia: 1, gastos: gastosDelTaller(HOY).length, locales: 2 });
  const dem = await almacen.obtener('DEM006');
  assert.deepEqual(dem.piezas, carrosDemo(HOY).find((c) => c.placa === 'DEM006').piezas);
  assert.ok(Object.values(dem.piezas).every((p) => p.pintor));
  assert.equal(dem.cobro, 1150000, 'y su cobro, como los demás que se están haciendo');
  assert.equal(dem.color, '#b8232a');
  assert.equal(dem.version, 'Premier');
  assert.equal(dem.demo, true);
  // Ya está al día: otra carga no lo vuelve a tocar.
  assert.deepEqual(await cargarDemo(almacen, HOY), { carros: 0, empleados: 0, puestosAlDia: 0, gastos: 0, locales: 0 });
  almacen.cerrar();

  // El de la versión publicada hasta el 4-dic traía otras piezas, las del lado derecho. Sin tocar, también se pone al día...
  const deAntes = { capo: { estado: 'en-proceso' }, 'puerta-del-der': { estado: 'pendiente', trabajo: 'latoneria' }, 'guardafango-del-der': { estado: 'pendiente' } };
  const otro = await nuevoAlmacen();
  await otro.guardar(crearCarro({ ...carroDeMuestra(CAPTIVA, HOY), piezas: deAntes }));
  assert.equal((await cargarDemo(otro, HOY)).puestosAlDia, 1);
  assert.equal(Object.keys((await otro.obtener('DEM006')).piezas).length, 6);
  otro.cerrar();

  // ...y con una pieza que alguien le pasó a «en proceso», no: es lo que marcó para probar.
  const tocado = await nuevoAlmacen();
  await tocado.guardar(crearCarro({ ...carroDeMuestra(CAPTIVA, HOY), piezas: { ...deAntes, 'guardafango-del-der': { estado: 'en-proceso' } } }));
  assert.equal((await cargarDemo(tocado, HOY)).puestosAlDia, 0);
  assert.equal(Object.keys((await tocado.obtener('DEM006')).piezas).length, 3);
  tocado.cerrar();
});

test('cómo se ven los carros, dicho en palabras: cuántos en 3D de verdad y cuántos con la carrocería de referencia', () => {
  const demo = carrosDemo(HOY);
  assert.equal(comoSeVen(demo), '15 en 3D de verdad (la Spark, el Logan y la Captiva) y 19 con la carrocería de referencia');
  assert.equal(comoSeVen(demo.filter((c) => !modeloQueLeToca(c))), 'se ven con la carrocería de referencia, no en 3D de verdad');
  assert.equal(comoSeVen(demo.filter((c) => ['DEM006', 'DEM008'].includes(c.placa))), 'salen todos en 3D de verdad');
  assert.equal(comoSeVen(demo.filter((c) => c.placa === 'DEM006')), 'sale en 3D de verdad');
});

test('Datos del carro: "Captiva (nueva)" en Línea con "Chevrolet Captiva" en Marca es la Captiva nueva del catálogo', () => {
  const entrada = lineaConLaMarcaDeMas('Chevrolet Captiva', 'Captiva (nueva)');
  assert.equal(entrada && entrada.marca + ' ' + entrada.linea, 'Chevrolet Captiva (nueva)');
  assert.equal(modeloQueLeToca(crearCarro({ placa: 'JPX248', ...datosDeEntrada(entrada) })), CAPTIVA);
  // Con la marca sola ya quedaba bien (y no se toca, para no pisar al guardar la carrocería que se eligió después).
  assert.equal(lineaConLaMarcaDeMas('Chevrolet', 'Captiva (nueva)'), null);
  assert.equal(lineaConLaMarcaDeMas('Chevrolet Captiva', 'Una que no existe'), null);
  assert.equal(lineaConLaMarcaDeMas('', 'Captiva (nueva)'), null);
});

// Una pantalla del tablero nueva, sobre un registro que ya trae `carros`.
//
// Con una página nueva de verdad: los nodos de las pruebas anteriores se sueltan. Cada prueba carga su propia copia
// de la pantalla, y todas le colgaban sus oyentes al mismo botón de mentira; un toque en «Cargar demostración» lo
// atendían las copias viejas también, cada una pintando sus números en los mismos nodos.
async function tableroCon(url, carros, sufijo) {
  nodos.clear();
  const fabrica = new IDBFactory();
  const previo = await abrirAlmacen({ indexedDB: fabrica });
  for (const c of carros) await previo.guardar(c);
  previo.cerrar();
  const guardado = new Map();
  ponerPagina(url, guardado);
  globalThis.indexedDB = fabrica;
  await import('../js/tablero-pantalla.js?' + sufijo);
  await window.__tablero.listo;
  const tarjeta = nodo('vehiculos-lista').children[0];
  // Con una placa en el enlace, la lista de carros se abre sola y se llena un momento después.
  if (url.includes('placa=')) await hasta(() => tarjeta.buscar((n) => n.className === 'usar-en').texto);
  const boton = (texto) => tarjeta.buscar((n) => n.tagName === 'BUTTON' && n.textContent.startsWith(texto));
  return { almacen: window.__tablero.almacen, tarjeta, boton, guardado };
}

test('con un carro del taller de placa DEM006, "Ver en 3D" no lo abre: lo dice, y ese carro queda igual', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const fiat = crearCarro({ placa: 'DEM006', marca: 'Fiat Uno', piezas: { capo: { estado: 'pendiente' } } });
  const { almacen, boton } = await tableroCon('http://x/taller/tablero.html?p=vehiculos', [fiat], 'dem-real');
  const antes = await almacen.obtener('DEM006');
  boton('Ver en 3D').click();
  await hasta(() => nodo('aviso').textContent);
  assert.equal(location.href, 'http://x/taller/tablero.html?p=vehiculos', 'abría el Fiat del taller mientras la tarjeta prometía uno de demostración');
  assert.match(nodo('aviso').textContent, /^Ya hay un carro del taller con la placa DEM006, que es la de la muestra de la Captiva: no se abre/);
  assert.equal(nodo('aviso').hidden, false);
  assert.deepEqual(await almacen.obtener('DEM006'), antes);
});

test('"Usar en un carro" lista los carros del taller (no los de demostración) y le pone la línea al que se toque', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const jpx = crearCarro({ placa: 'JPX248', marca: 'Chevrolet Captiva', color: '#1f4e9c', piezas: { capo: { estado: 'en-proceso' } } });
  const { almacen, tarjeta, boton } = await tableroCon('http://x/taller/tablero.html?p=vehiculos', [jpx, carroDeMuestra(CAPTIVA, HOY)], 'usar');
  const caja = tarjeta.buscar((n) => n.className === 'usar-en');
  assert.equal(caja.hidden, true);
  boton('Usar en un carro').click();
  await hasta(() => caja.texto);
  assert.equal(caja.hidden, false);
  assert.match(caja.texto, /Le pone la línea «Chevrolet Captiva \(nueva\)» con su carrocería y sus medidas\. Las piezas marcadas y el color se quedan\./);
  assert.equal(caja.buscar((n) => n.tagName === 'BUTTON' && n.textContent.startsWith('DEM006')), null, 'los de demostración no');
  const opcion = caja.buscar((n) => n.tagName === 'BUTTON' && n.textContent.startsWith('JPX248'));
  assert.equal(opcion.textContent, 'JPX248 · Chevrolet Captiva');
  opcion.click();
  await hasta(() => location.href === 'index.html?placa=JPX248');
  assert.equal(location.href, 'index.html?placa=JPX248');
  const nuevo = await almacen.obtener('JPX248');
  assert.equal(modeloQueLeToca(nuevo), CAPTIVA, 'con "Chevrolet Captiva" escrito, la receta vieja dejaba la carrocería de cajas');
  assert.equal(nuevo.color, '#1f4e9c');
  assert.equal(nuevo.piezas.capo.estado, 'en-proceso');
});

test('del enlace de prueba con un JPX248 que en este teléfono no está: dice por qué y ofrece crearlo con la Captiva', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const { almacen, tarjeta } = await tableroCon('http://x/taller/tablero.html?p=vehiculos&placa=JPX248', [], 'enlace-no-esta');
  assert.equal(nodo('vehiculos-enlace').hidden, false);
  assert.equal(
    nodo('vehiculos-enlace').textContent,
    'En este celular no hay ningún carro JPX248, y por eso el enlace mostraba el carro de siempre (Safari y la app de la pantalla de inicio guardan los carros aparte). «Ver en 3D» muestra la Captiva, y abajo puedes crear JPX248 con ella.',
  );
  const caja = tarjeta.buscar((n) => n.className === 'usar-en');
  assert.equal(caja.hidden, false, 'la lista ya abierta, con JPX248 a mano');
  const crear = caja.buscar((n) => n.tagName === 'BUTTON' && n.textContent === 'Crear JPX248 como Chevrolet Captiva (nueva)');
  assert.ok(crear);
  crear.click();
  await hasta(() => location.href === 'index.html?placa=JPX248');
  assert.equal(location.href, 'index.html?placa=JPX248');
  assert.equal(modeloQueLeToca(await almacen.obtener('JPX248')), CAPTIVA);
});

test('del enlace con un JPX248 que dice "Chevrolet Captiva": dice que falta el año, y ofrece ponérsela', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const jpx = crearCarro({ placa: 'JPX248', marca: 'Chevrolet Captiva' });
  const { tarjeta } = await tableroCon('http://x/taller/tablero.html?p=vehiculos&placa=JPX248', [jpx], 'enlace-parecido');
  assert.equal(nodo('vehiculos-enlace').textContent, 'JPX248 dice «Chevrolet Captiva», sin decir si es la de 2019 en adelante, y por eso el enlace mostraba el carro de siempre. «Ver en 3D» muestra la Captiva, y abajo puedes ponérsela a JPX248.');
  const caja = tarjeta.buscar((n) => n.className === 'usar-en');
  assert.equal(caja.hidden, false);
  assert.ok(caja.buscar((n) => n.tagName === 'BUTTON' && n.textContent === 'JPX248 · Chevrolet Captiva'));
});

// ---------- Lo del taller y lo de la demostración no se suman (5-dic-2026) ----------

test('los números son los del taller o los de la demostración, nunca los dos sumados', () => {
  const real = crearCarro({ placa: 'JPX248', marca: 'Chevrolet', cobro: 900000, entregado: HOY.toISOString(), piezas: { capo: { estado: 'terminada' } } });
  const marta = crearEmpleado({ id: 'marta', nombre: 'Marta Díaz', rol: 'pintor' });
  const demo = carrosDemo(HOY);
  const gente = empleadosDemo(HOY);
  const resumen = (n) => [n.vista, n.elegir, n.carros.length, n.empleados.length, Boolean(n.nota)];

  // Un teléfono sin nada: lo del taller, vacío, sin nada que escoger ni que advertir.
  assert.deepEqual(numerosDeQuien([], []), { vista: 'real', elegir: false, carros: [], empleados: [], gastos: [], locales: [], nota: '' });
  // Solo lo del taller: aunque alguien haya escogido «Demostración» antes de quitarla.
  assert.deepEqual(resumen(numerosDeQuien([real], [marta], 'demo')), ['real', false, 1, 1, false]);
  // Solo la demostración: son sus números, y se dice que son inventados.
  const sola = numerosDeQuien(demo, gente);
  assert.deepEqual(resumen(sola), ['demo', false, 34, 5, true]);
  assert.equal(sola.nota, 'Estos números son de la demostración: carros, empleados y gastos inventados.');
  // De los dos: se escoge, y mientras nadie escoja, lo del taller.
  const delTaller = numerosDeQuien([real, ...demo], [marta, ...gente]);
  assert.deepEqual(resumen(delTaller), ['real', true, 1, 1, false]);
  assert.deepEqual([delTaller.carros[0].placa, delTaller.empleados[0].id], ['JPX248', 'marta']);
  const deLaDemo = numerosDeQuien([real, ...demo], [marta, ...gente], 'demo');
  assert.deepEqual(resumen(deLaDemo), ['demo', true, 34, 5, true]);
  assert.ok(deLaDemo.carros.every((c) => c.demo) && deLaDemo.empleados.every((e) => e.demo));

  // El carro de muestra de «Ver en 3D», solo, en un taller con carros: no hay demostración que contar, y ese carro
  // inventado no entra en las cuentas del taller (hasta el 5-dic salía como un carro más «en el taller»).
  const conMuestra = numerosDeQuien([real, carroDeMuestra(CAPTIVA, HOY)], [marta], 'demo');
  assert.deepEqual(resumen(conMuestra), ['real', false, 1, 1, false]);
  // El mismo carro de muestra en un teléfono sin nada más: es lo único que hay para mostrar, y se dice que es demostración.
  assert.deepEqual(resumen(numerosDeQuien([carroDeMuestra(CAPTIVA, HOY)], [])), ['demo', false, 1, 0, true]);
  // Con una pieza que alguien le terminó para probar, ya hay algo que contar: se puede escoger.
  const tocado = carroDeMuestra(CAPTIVA, HOY);
  tocado.piezas.capo.estado = 'terminada';
  assert.deepEqual(resumen(numerosDeQuien([real, tocado], [marta])), ['real', true, 1, 1, false]);
});

test('en el tablero: con carros del taller y la demostración, el interruptor dice de quién son los números', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const real = crearCarro({ placa: 'JPX248', marca: 'Chevrolet', cobro: 900000, entregado: new Date().toISOString(), piezas: { capo: { estado: 'terminada' } } });
  await tableroCon('http://x/taller/tablero.html?p=historial', [real], 'numeros');
  const oprimidos = () => [nodo('vista-real').getAttribute('aria-pressed'), nodo('vista-demo').getAttribute('aria-pressed')];
  const historial = () => [nodo('hist-carros').textContent, nodo('hist-cobrado').textContent];

  // Solo lo del taller: sin interruptor y sin nota.
  assert.equal(nodo('vistas').hidden, true);
  assert.equal(nodo('vista-nota').hidden, true);
  assert.deepEqual(historial(), ['1', '$ 900.000']);

  // Se carga la demostración desde aquí: se ve lo que se acaba de cargar, y la pantalla dice que es inventado.
  assert.equal(nodo('demo-boton').textContent, 'Cargar demostración');
  nodo('demo-boton').click();
  await terminaLaDemo();
  assert.equal(nodo('vistas').hidden, false);
  assert.deepEqual(oprimidos(), ['false', 'true']);
  assert.equal(nodo('vista-nota').hidden, false);
  assert.equal(nodo('vista-nota').textContent, 'Estos números son de la demostración: carros, empleados y gastos inventados.');
  assert.deepEqual(historial(), ['26', '$ 38.800.000'], 'los 900.000 del carro de verdad no están sumados');

  // De vuelta a lo del taller: el carro de verdad, solo.
  nodo('vista-real').click();
  await hasta(() => oprimidos()[0] === 'true');
  assert.deepEqual(oprimidos(), ['true', 'false']);
  assert.equal(nodo('vista-nota').hidden, true);
  assert.deepEqual(historial(), ['1', '$ 900.000']);

  // El Panel cuenta igual (lo suyo está en panel-pantalla.test.js), y la nómina también.
  await window.__tablero.mostrar('panel');
  nodo('panel-semana').click();
  assert.deepEqual([nodo('panel-entregados').textContent, nodo('panel-entro').textContent], ['1 carro entregado', '$ 900.000']);
  nodo('vista-demo').click();
  await hasta(() => oprimidos()[1] === 'true');
  assert.deepEqual([nodo('panel-entregados').textContent, nodo('panel-entro').textContent], ['2 carros entregados', '$ 2.900.000']);
  await window.__tablero.mostrar('empleados');
  assert.equal(nodo('nomina').children.length, 5, 'los cinco de la demostración');
  assert.equal(nodo('nomina-vacia').hidden, true);
  nodo('vista-real').click();
  await hasta(() => oprimidos()[0] === 'true');
  assert.equal(nodo('nomina').children.length, 0);
  assert.equal(nodo('nomina-vacia').hidden, false, 'el taller todavía no tiene empleados, y se dice');
  assert.equal(nodo('nomina-total').textContent, '$ 0');

  // En Vehículos no hay números: ni interruptor ni nota.
  nodo('vista-demo').click();
  await hasta(() => oprimidos()[1] === 'true');
  await window.__tablero.mostrar('vehiculos');
  assert.equal(nodo('vistas').hidden, true);
  assert.equal(nodo('vista-nota').hidden, true);

  // Quitar la demostración: quedan los números del taller, sin interruptor.
  await window.__tablero.mostrar('historial');
  assert.deepEqual(historial(), ['26', '$ 38.800.000']);
  assert.equal(nodo('demo-boton').textContent, 'Quitar la demostración');
  nodo('demo-boton').click();
  await terminaLaDemo();
  assert.equal(nodo('vistas').hidden, true);
  assert.equal(nodo('vista-nota').hidden, true);
  assert.deepEqual(historial(), ['1', '$ 900.000']);
  assert.deepEqual((await window.__tablero.almacen.listar()).map((c) => c.placa), ['JPX248']);
});

test('en el tablero: con solo la demostración no hay interruptor, pero sí la nota de que los números son inventados', async (t) => {
  t.mock.method(console, 'warn', () => {});
  await tableroCon('http://x/taller/tablero.html?p=historial', [], 'solo-demo');
  assert.equal(nodo('vistas').hidden, true);
  assert.equal(nodo('vista-nota').hidden, true);
  nodo('demo-boton').click();
  await terminaLaDemo();
  assert.equal(nodo('vistas').hidden, true, 'no hay nada del taller entre lo que escoger');
  assert.equal(nodo('vista-nota').hidden, false);
  assert.equal(nodo('hist-carros').textContent, '26');
  // Se agrega un empleado de verdad: los números pasan a ser los del taller, que es donde está él.
  await window.__tablero.mostrar('empleados');
  nodo('empleado-nombre').value = 'Marta Díaz';
  nodo('empleado-rol').value = 'pintor';
  for (const oyente of nodo('nuevo-empleado').oyentes.submit || []) await oyente({ preventDefault() {} });
  await hasta(() => !nodo('vistas').hidden);
  assert.equal(nodo('vistas').hidden, false);
  assert.equal(nodo('vista-real').getAttribute('aria-pressed'), 'true');
  assert.equal(nodo('nomina').children.length, 1);
  assert.equal(nodo('vista-nota').hidden, true);
});
