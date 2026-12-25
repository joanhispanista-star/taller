// La copia de seguridad (fase 5, 25-dic-2026): lo que sale de un teléfono tiene que volver igual en otro. Todo pasa por los
// almacenes de verdad sobre fake-indexeddb, y el archivo es el ZIP de verdad: nada está de mentira salvo el teléfono.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import AdmZip from 'adm-zip';
import { CLAVE_GUARDADO } from '../js/estado.js';
import { VERSION_BD, abrirAlmacen, crearCarro, serializarCarro } from '../js/garaje.js';
import { abrirEscaneos } from '../js/escaneos.js';
import { guardarTaller, leerTaller } from '../js/marca.js';
import { cargarDemo } from '../js/demo.js';
import { empezarZip, leerZip } from '../js/copia-zip.js';
import { FORMATO, abrirCopia, compararCopia, contarLoQueHay, hacerCopia, meterCopia, operacionesDeCopia } from '../js/copia.js';

const dia = (d, hora = 10) => new Date(2026, 11, d, hora, 5, 7, 345).toISOString();
const HOY = new Date(2026, 11, 25, 15, 40, 0);
const bytesDe = (semilla, cuantos = 900) => Uint8Array.from({ length: cuantos }, (_, i) => (i * semilla + semilla) % 256);
const foto = (semilla, cuantos, tipo = 'image/jpeg') => new Blob([bytesDe(semilla, cuantos)], { type: tipo });

function cajon() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

// Un teléfono: sus dos bases y su localStorage.
async function telefono() {
  const fabrica = new IDBFactory();
  const almacen = await abrirAlmacen({ indexedDB: fabrica, mas: operacionesDeCopia });
  const escaneos = await abrirEscaneos({ indexedDB: fabrica });
  return { almacen, escaneos, local: cajon(), fabrica };
}

// Las imágenes que de verdad hay en la base, también las que ninguna pantalla muestra.
async function imagenesEnLaBase({ fabrica }) {
  const listo = (p) => new Promise((ok, no) => { p.onsuccess = () => ok(p.result); p.onerror = () => no(p.error); });
  const bd = await listo(fabrica.open('taller-pintura'));
  const cuantas = async (nombre) => listo(bd.transaction(nombre).objectStore(nombre).count());
  const cuenta = { fotos: await cuantas('fotos'), recibos: await cuantas('recibos') };
  bd.close();
  return cuenta;
}

const ESCANEO = {
  carroceria: 'hatchback', medidas: { largo: 3730 }, medidasDibujo: { largo: 3.7 }, volteado: false, escalaAjustada: null, fueraDeRango: false, ejeArriba: 'y', ajustes: { piso: 0.1 },
  posiciones: Float32Array.from([0, 0.25, -1.5, 1, 2, 3, 4, 5, 6]), indices: Uint32Array.from([0, 1, 2]), colores: Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9]),
  uvs: Float32Array.from([0, 0, 0.5, 1, 1, 0]), textura: foto(11, 700), etiquetas: Uint8Array.from([3, 3, 3]), nombres: ['capo', 'techo'], catalogo: { id: 'x' },
};
const MECANICA = { dicho: 'cambiar las pastillas de adelante, 280 mil, para las cinco', trabajos: [{ nombre: 'Cambiar las pastillas de freno delanteras', accion: 'cambiar', pieza: 'pastillas', eje: 'del', incluye: [] }], valor: 280000, entrega: dia(26, 17), entregaConHora: true, anotado: dia(25) };

// Un taller con de todo un poco.
async function llenar({ almacen, escaneos, local }) {
  await almacen.guardarEmpleado({ id: 'emp-1', nombre: 'Wilmer Rojas', rol: 'pintor', creado: dia(1) });
  await almacen.guardarEmpleado({ id: 'emp-2', nombre: 'Yeison Cano', rol: 'latonero', activo: false, creado: dia(1) });
  await almacen.guardar(crearCarro({ placa: 'KXP482', marca: 'Chevrolet', linea: 'Onix', color: '#b3262b', creado: dia(10), cobro: 450000, entregado: dia(20), piezas: { capo: { estado: 'terminada', desde: dia(18), trabajo: 'latoneria', pintor: 'emp-1' } } }), dia(20));
  await almacen.guardar(crearCarro({ placa: 'HTR915', marca: 'Mazda', linea: '3', creado: dia(22) }), dia(22));
  await almacen.guardarMecanica('HTR915', MECANICA, dia(23));
  await almacen.guardarFoto({ placa: 'KXP482', pieza: 'carro', foto: foto(3), miniatura: foto(5, 200), ancho: 1280, alto: 960 }, dia(10, 11));
  await almacen.guardarFoto({ placa: 'KXP482', pieza: 'capo', foto: foto(7, 1200, 'image/png'), miniatura: null, ancho: 640, alto: 480 }, dia(11));
  await almacen.guardarFoto({ placa: 'HTR915', pieza: 'carro', foto: foto(9), miniatura: foto(13, 210), ancho: 1280, alto: 960, automatica: true }, dia(22, 12));
  await almacen.guardarLocal({ id: 'loc-1', nombre: 'Local 1', uso: 'Latonería', arriendo: 1400000, diaDePago: 5, creado: dia(1) });
  await almacen.guardarGasto({ id: 'gas-1', tipo: 'insumo', que: 'pintura', valor: 185000, fecha: dia(12), placa: 'KXP482', local: 'loc-1', creado: dia(12) }, { foto: foto(17), miniatura: foto(19, 150), ancho: 600, alto: 800 }, dia(12));
  await almacen.guardarGasto({ id: 'gas-2', tipo: 'arriendo', valor: 1400000, fecha: dia(5), local: 'loc-1', creado: dia(5) });
  await escaneos.guardar('KXP482', ESCANEO, { origen: 'archivo', archivo: 'onix.glb', creado: dia(15) });
  guardarTaller(local, 'Taller de Muestra');
}

// Todo lo que se ve en un teléfono, con las fotos en bytes y sin los números que cada base les pone.
async function retrato({ almacen, escaneos, local }) {
  const enBytes = async (blob) => (blob ? { tipo: blob.type, bytes: [...new Uint8Array(await blob.arrayBuffer())] } : null);
  const carros = await almacen.listar();
  const fotos = {};
  for (const c of carros) {
    fotos[c.placa] = [];
    for (const { id, ...f } of await almacen.listarFotos(c.placa)) fotos[c.placa].push({ ...f, foto: await enBytes(f.foto), miniatura: await enBytes(f.miniatura) });
  }
  const gastos = [];
  for (const { recibo, ...g } of await almacen.listarGastos()) {
    const papel = await almacen.verRecibo(recibo);
    if (papel) assert.equal(papel.gasto, g.id);
    gastos.push({ ...g, papel: papel && { ancho: papel.ancho, alto: papel.alto, creado: papel.creado, foto: await enBytes(papel.foto), miniatura: await enBytes(papel.miniatura) } });
  }
  const mallas = {};
  for (const placa of await escaneos.placas()) {
    const e = await escaneos.obtener(placa);
    mallas[placa] = { ...e, textura: await enBytes(e.textura) };
  }
  return { carros, fotos, gastos, mallas, empleados: await almacen.listarEmpleados(), locales: await almacen.listarLocales(), taller: leerTaller(local), borrador: local.getItem(CLAVE_GUARDADO) };
}

async function copiaDe(tel, opciones = {}) {
  const { archivo, resumen } = await hacerCopia({ ...tel, ahora: HOY, ...opciones });
  return { archivo, resumen };
}

async function meter(archivo, tel) {
  const copia = await abrirCopia(archivo);
  const plan = await compararCopia(copia, tel);
  return { copia, plan, hecho: await meterCopia(copia, plan, tel) };
}

test('ida y vuelta: en un teléfono vacío queda todo igual, con las fotos byte por byte', async () => {
  const viejo = await telefono();
  await llenar(viejo);
  const antes = await retrato(viejo);
  const { archivo, resumen } = await copiaDe(viejo);
  assert.equal(archivo.name, 'Cabina 25-dic-2026.zip');
  assert.equal(archivo.type, 'application/zip');
  assert.deepEqual(resumen, { carros: 2, fotos: 3, gastos: 2, recibos: 1, locales: 1, empleados: 2, escaneos: 1, sinPlaca: 0 });

  const nuevo = await telefono();
  const { copia, hecho } = await meter(archivo, nuevo);
  assert.deepEqual(copia.resumen, resumen);
  assert.equal(copia.creada, HOY.toISOString());
  assert.equal(copia.taller, 'Taller de Muestra');
  assert.deepEqual(await retrato(nuevo), antes);
  assert.deepEqual(await retrato(viejo), antes, 'sacar la copia no toca nada');
  assert.deepEqual({ carros: hecho.carros, fotos: hecho.fotos }, { carros: 2, fotos: 3 });
});

test('la portada muestra lo que entra sin leer las fotos', async () => {
  const tel = await telefono();
  await llenar(tel);
  assert.deepEqual(await contarLoQueHay(tel), { carros: 2, fotos: 3, gastos: 2, recibos: 1, locales: 1, empleados: 2, escaneos: 1, sinPlaca: 0 });
});

test('un archivo que se abre en cualquier computador: las fotos por placa y un papel que explica qué es', async () => {
  const tel = await telefono();
  await llenar(tel);
  const { archivo } = await copiaDe(tel);
  const zip = new AdmZip(Buffer.from(await archivo.arrayBuffer()));
  assert.equal(zip.test(), true);
  const nombres = zip.getEntries().map((e) => e.entryName);
  assert.ok(nombres.includes('LEEME.txt') && nombres.includes('cabina.json'), nombres.join(' '));
  assert.equal(nombres.filter((n) => /^fotos\/KXP482\/.*\.(jpg|png)$/.test(n)).length, 3, 'la del capó no tiene miniatura aparte');
  assert.match(zip.readAsText('LEEME.txt'), /Copia de seguridad de Cabina/);
});

test('la demostración no entra, ni sus fotos, ni sus recibos', async () => {
  const tel = await telefono();
  await llenar(tel);
  await cargarDemo(tel.almacen, HOY);
  await tel.almacen.guardarFoto({ placa: 'DEM001', pieza: 'carro', foto: foto(21), miniatura: foto(23), ancho: 10, alto: 10 }, dia(2));
  const { resumen, archivo } = await copiaDe(tel);
  assert.deepEqual(resumen, { carros: 2, fotos: 3, gastos: 2, recibos: 1, locales: 1, empleados: 2, escaneos: 1, sinPlaca: 0 });
  assert.deepEqual(await contarLoQueHay(tel), resumen);
  assert.ok(!Buffer.from(await archivo.arrayBuffer()).toString('latin1').includes('DEM0'));
});

test('una foto que el teléfono ya no puede leer no deja sin copia a las demás, y se dice', async () => {
  const tel = await telefono();
  await llenar(tel);
  await tel.almacen.agregarImagen('fotos', { placa: 'KXP482', pieza: 'techo', foto: null, miniatura: null, ancho: 0, alto: 0, automatica: false, creado: dia(12) });
  const { resumen, perdidas } = await hacerCopia({ ...tel, ahora: HOY });
  assert.deepEqual([resumen.fotos, perdidas], [3, 1]);
});

test('las fotos de antes, guardadas como Blob, salen igual que las demás', async () => {
  const viejo = await telefono();
  await viejo.almacen.guardar(crearCarro({ placa: 'KXP482', creado: dia(1) }), dia(1));
  await viejo.almacen.agregarImagen('fotos', { placa: 'KXP482', pieza: 'capo', foto: foto(33), miniatura: foto(35, 100), ancho: 9, alto: 9, automatica: false, creado: dia(1) });
  const nuevo = await telefono();
  await meter((await copiaDe(viejo)).archivo, nuevo);
  assert.deepEqual(await retrato(nuevo), await retrato(viejo));
});

test('una foto o un escaneo que quedó de un carro borrado no viaja', async () => {
  const tel = await telefono();
  await llenar(tel);
  await tel.almacen.guardarFoto({ placa: 'ZZZ999', pieza: 'carro', foto: foto(25), miniatura: null, ancho: 1, alto: 1 }, dia(3));
  await tel.escaneos.guardar('ZZZ999', ESCANEO, { creado: dia(3) });
  const { resumen } = await copiaDe(tel);
  assert.deepEqual([resumen.fotos, resumen.escaneos], [3, 1]);
});

test('el carro sin placa, que solo vive en el borrador, también se salva', async () => {
  const viejo = await telefono();
  viejo.local.setItem(CLAVE_GUARDADO, serializarCarro(crearCarro({ marca: 'Renault', piezas: { capo: { estado: 'pendiente', desde: dia(24) } }, creado: dia(24), actualizado: dia(24) })));
  const { archivo, resumen } = await copiaDe(viejo);
  assert.equal(resumen.sinPlaca, 1);
  const nuevo = await telefono();
  await meter(archivo, nuevo);
  assert.equal(nuevo.local.getItem(CLAVE_GUARDADO), viejo.local.getItem(CLAVE_GUARDADO));

  const ocupado = await telefono();
  const suyo = serializarCarro(crearCarro({ marca: 'Kia', piezas: { techo: { estado: 'pendiente', desde: dia(25) } }, creado: dia(25), actualizado: dia(25) }));
  ocupado.local.setItem(CLAVE_GUARDADO, suyo);
  const { plan } = await meter(archivo, ocupado);
  assert.equal(ocupado.local.getItem(CLAVE_GUARDADO), suyo, 'no pisa el que ya hay');
  assert.equal(plan.sinPlaca, 'se-queda');
});

test('lo que se marcó mientras el registro no respondía va adelante en el borrador, y es lo que sale', async () => {
  const viejo = await telefono();
  await llenar(viejo);
  const adelantado = { ...(await viejo.almacen.obtener('HTR915')), color: '#ffffff', actualizado: dia(24) };
  viejo.local.setItem(CLAVE_GUARDADO, serializarCarro(adelantado));
  const { archivo, resumen } = await copiaDe(viejo);
  assert.deepEqual([resumen.carros, resumen.sinPlaca], [2, 0]);
  const nuevo = await telefono();
  await meter(archivo, nuevo);
  assert.equal((await nuevo.almacen.obtener('HTR915')).color, '#ffffff');
});

test('un borrador que ya está en el registro no se cuenta como un carro más', async () => {
  const tel = await telefono();
  await llenar(tel);
  tel.local.setItem(CLAVE_GUARDADO, serializarCarro(await tel.almacen.obtener('KXP482')));
  assert.equal((await copiaDe(tel)).resumen.sinPlaca, 0);
});

test('meter dos veces la misma copia no repite nada', async () => {
  const viejo = await telefono();
  await llenar(viejo);
  const { archivo } = await copiaDe(viejo);
  const nuevo = await telefono();
  // Un recibo que se borró corre los números: el mismo gasto queda con otro número de recibo que en el viejo.
  await nuevo.almacen.borrarImagen('recibos', await nuevo.almacen.agregarImagen('recibos', { gasto: 'x', creado: dia(1) }));
  await meter(archivo, nuevo);
  const una = await retrato(nuevo);
  const { plan } = await meter(archivo, nuevo);
  assert.equal(plan.nada, true);
  assert.equal(plan.distintos, 0, 'el número del recibo es de cada teléfono: no hace distinto un gasto');
  assert.deepEqual(await retrato(nuevo), una);
});

test('con cosas ya en el teléfono: entra lo que falta, gana el carro más nuevo y no se borra nada', async () => {
  const viejo = await telefono();
  await llenar(viejo);
  const { archivo } = await copiaDe(viejo);

  const otro = await telefono();
  guardarTaller(otro.local, 'Otro Nombre');
  await otro.almacen.guardar(crearCarro({ placa: 'KXP482', marca: 'Chevrolet', linea: 'Onix', creado: dia(10) }), dia(15)); // más viejo que el de la copia
  await otro.almacen.guardar(crearCarro({ placa: 'HTR915', marca: 'Mazda', linea: '3', cobro: 99000, creado: dia(22) }), dia(24)); // más nuevo
  await otro.almacen.guardar(crearCarro({ placa: 'JKL204', marca: 'Kia', creado: dia(24) }), dia(24)); // solo está aquí
  await otro.almacen.guardarFoto({ placa: 'JKL204', pieza: 'carro', foto: foto(27), miniatura: null, ancho: 5, alto: 5 }, dia(24));
  await otro.almacen.guardarEmpleado({ id: 'emp-1', nombre: 'Wilmer R.', rol: 'pintor', creado: dia(1) });
  await otro.almacen.guardarGasto({ id: 'gas-2', tipo: 'arriendo', valor: 1500000, fecha: dia(5), local: 'loc-1', creado: dia(5) });

  const { plan } = await meter(archivo, otro);
  const de = (lista) => lista.map((c) => c.placa);
  assert.deepEqual([de(plan.carros.entran), de(plan.carros.cambian), de(plan.carros.seQuedan)], [[], ['KXP482'], ['HTR915']]);
  assert.equal(plan.distintos, 2, 'el empleado y el arriendo están distintos en la copia, y se quedan como están');
  assert.equal(plan.nada, false);

  const { almacen, local } = otro;
  assert.equal((await almacen.obtener('KXP482')).cobro, 450000);
  assert.equal((await almacen.obtener('HTR915')).cobro, 99000);
  assert.equal((await almacen.obtener('HTR915')).mecanica, null);
  assert.equal((await almacen.listarFotos('HTR915')).length, 1, 'la foto que aquí faltaba sí entra');
  assert.equal((await almacen.listarFotos('JKL204')).length, 1);
  assert.equal((await almacen.listar()).length, 3);
  assert.deepEqual((await almacen.listarEmpleados()).map((e) => e.nombre), ['Wilmer R.', 'Yeison Cano']);
  assert.equal((await almacen.obtenerGasto('gas-2')).valor, 1500000);
  assert.ok(await almacen.verRecibo((await almacen.obtenerGasto('gas-1')).recibo));
  assert.equal(leerTaller(local), 'Otro Nombre');
});

test('un carro que se borró por error vuelve con sus fotos', async () => {
  const tel = await telefono();
  await llenar(tel);
  const antes = await retrato(tel);
  const { archivo } = await copiaDe(tel);
  await tel.almacen.borrar('KXP482');
  await tel.escaneos.borrar('KXP482');
  await tel.almacen.borrarGasto('gas-1');
  await meter(archivo, tel);
  assert.deepEqual(await retrato(tel), antes);
});

// ---------- Lo que no se mete ----------

const quejaDe = (promesa) => promesa.then(() => assert.fail('la aceptó'), (e) => e);

test('un archivo dañado, cortado o de otra cosa se rechaza al abrirlo, con un mensaje para la persona', async () => {
  const viejo = await telefono();
  await llenar(viejo);
  const { archivo } = await copiaDe(viejo);
  const crudo = new Uint8Array(await archivo.arrayBuffer());

  // En el medio de una foto: el índice está bien y solo lo dice la suma de control.
  const zip = await leerZip(archivo);
  const nombre = zip.nombres.find((n) => n.startsWith('fotos/HTR915'));
  const texto = Buffer.from(crudo).toString('latin1');
  const tocado = crudo.slice();
  tocado[texto.indexOf(nombre) + nombre.length + 300] ^= 4;

  const casos = [
    [new Blob([tocado]), 'danada'],
    [new Blob([crudo.slice(0, crudo.length - 200)]), 'danada'],
    [new Blob([crudo.slice(0, 900)]), 'danada'],
    [new Blob(['una carta cualquiera, bastante larga para que parezca algo']), 'otra-cosa'],
    [new Blob([]), 'otra-cosa'],
  ];
  const ajeno = new AdmZip();
  ajeno.addFile('fotos/paseo.jpg', Buffer.from('x'));
  casos.push([new Blob([ajeno.toBuffer()]), 'otra-cosa']);
  for (const [i, [malo, motivo]] of casos.entries()) {
    const e = await quejaDe(abrirCopia(malo));
    assert.equal(e.name, 'CopiaMala', 'caso ' + i + ': ' + e.message);
    assert.equal(e.motivo, motivo, 'caso ' + i);
    assert.match(e.message, /^[A-ZÉ].*\.$/, e.message);
  }
});

// Una copia escrita a mano, para lo que una versión de hoy no haría.
async function copiaAMano(cambios) {
  const zip = empezarZip(HOY);
  const datos = { que: 'copia de Cabina', formato: FORMATO, base: VERSION_BD, creada: HOY.toISOString(), taller: '', borrador: null, carros: [], empleados: [], gastos: [], locales: [], fotos: [], recibos: [], escaneos: [], ...cambios };
  zip.agregar('cabina.json', new TextEncoder().encode(JSON.stringify(datos)));
  return zip.terminar();
}

test('una copia de una versión más nueva no se mete a medias: pide actualizar', async () => {
  for (const cambios of [{ formato: FORMATO + 1 }, { base: VERSION_BD + 1 }]) {
    const e = await quejaDe(abrirCopia(await copiaAMano(cambios)));
    assert.deepEqual([e.name, e.motivo], ['CopiaMala', 'mas-nueva']);
    assert.match(e.message, /[Aa]ctualiza/);
  }
});

test('si le falta una foto que nombra, está dañada', async () => {
  const e = await quejaDe(abrirCopia(await copiaAMano({ carros: [crearCarro({ placa: 'AAA111' }, dia(1))], fotos: [{ placa: 'AAA111', pieza: 'carro', creado: dia(1), foto: 'fotos/AAA111/1.jpg', chica: 'fotos/AAA111/1.jpg' }] })));
  assert.equal(e.motivo, 'danada');
});

test('la foto de una pieza que esta app no conoce no se bota: queda como del carro entero', async () => {
  const viejo = await telefono();
  await viejo.almacen.guardar(crearCarro({ placa: 'KXP482', creado: dia(1) }), dia(1));
  await viejo.almacen.agregarImagen('fotos', { placa: 'KXP482', pieza: 'aleron-del-futuro', foto: foto(3), miniatura: foto(5), ancho: 1, alto: 1, automatica: false, creado: dia(1) });
  const nuevo = await telefono();
  await meter((await copiaDe(viejo)).archivo, nuevo);
  assert.deepEqual((await nuevo.almacen.listarFotos('KXP482')).map((f) => f.pieza), ['carro']);
});

test('lo raro que traiga un archivo se limpia con las mismas reglas de la app', async () => {
  const nuevo = await telefono();
  await meter(await copiaAMano({ taller: { x: 1 }, borrador: 7, carros: [{ placa: ' abc-123 ', marca: 5, piezas: { capo: { estado: 'volando' }, ala: {} } }, { marca: 'sin placa' }, null], empleados: [{ id: 'e1', nombre: 'Ana' }, { id: 'e2' }], gastos: [{ id: 'g1', tipo: 'insumo', que: 'lija', valor: 5000 }, 'x'], locales: 'nada' }), nuevo);
  const carros = await nuevo.almacen.listar();
  assert.deepEqual(carros.map((c) => [c.placa, c.marca, Object.keys(c.piezas)]), [['ABC123', '', ['capo']]]);
  assert.deepEqual((await nuevo.almacen.listarEmpleados()).map((e) => e.nombre), ['Ana']);
  assert.deepEqual((await nuevo.almacen.listarGastos()).map((g) => [g.id, g.valor, g.recibo]), [['g1', 5000, 0]]);
});

// ---------- Lo que falla a la mitad ----------

test('si algo falla a la mitad no queda nada metido: o todo o nada', async () => {
  const viejo = await telefono();
  await llenar(viejo);
  viejo.local.setItem(CLAVE_GUARDADO, serializarCarro(crearCarro({ marca: 'Renault', piezas: { capo: { estado: 'pendiente', desde: dia(24) } }, creado: dia(24) })));
  const { archivo } = await copiaDe(viejo);
  for (const [cual, cuando] of [['ponerRegistros', 1], ['agregarImagen', 2]]) {
    const nuevo = await telefono();
    await nuevo.almacen.guardar(crearCarro({ placa: 'KXP482', creado: dia(2) }), dia(3));
    await nuevo.almacen.guardarFoto({ placa: 'KXP482', pieza: 'techo', foto: foto(31), miniatura: null, ancho: 1, alto: 1 }, dia(3));
    nuevo.local.setItem(CLAVE_GUARDADO, serializarCarro(await nuevo.almacen.obtener('KXP482')));
    const antes = await retrato(nuevo);
    const deVerdad = nuevo.almacen[cual];
    let vez = 0;
    nuevo.almacen[cual] = async (...a) => { if (++vez === cuando) throw new DOMException('sin sitio', 'QuotaExceededError'); return deVerdad(...a); };
    const e = await quejaDe(meter(archivo, nuevo));
    assert.equal(e.name, 'QuotaExceededError', cual);
    assert.deepEqual(await retrato(nuevo), antes, cual);
    assert.deepEqual(await imagenesEnLaBase(nuevo), { fotos: 1, recibos: 0 }, cual + ' dejó fotos sueltas');
    // Y con sitio, la misma copia entra completa.
    nuevo.almacen[cual] = deVerdad;
    const { plan } = await meter(archivo, nuevo);
    assert.equal(plan.sinPlaca, 'entra', 'el borrador de aquí es solo el espejo de un carro que ya está en el registro');
    assert.equal((await nuevo.almacen.listarFotos('KXP482')).length, 3);
  }
});

// El teléfono sin espacio a veces contesta que sí a cada petición y cancela la transacción al final.
test('una foto no se da por guardada hasta que la base termina de escribirla', async () => {
  const seArrepiente = (con) => operacionesDeCopia({ ...con, pedir: (peticion) => con.pedir(peticion).then((r) => (peticion.transaction.abort(), r)) });
  const almacen = await abrirAlmacen({ indexedDB: new IDBFactory(), mas: seArrepiente });
  await assert.rejects(almacen.agregarImagen('fotos', { placa: 'KXP482', pieza: 'carro', creado: dia(1) }));
});

test('si lo que se cae es la base, no sale una copia sin fotos: no sale copia', async () => {
  const tel = await telefono();
  await llenar(tel);
  tel.almacen.verImagen = async () => { throw new DOMException('Connection to Indexed Database server lost', 'UnknownError'); };
  await assert.rejects(hacerCopia({ ...tel, ahora: HOY }), { name: 'UnknownError' });
});

test('si se apagó en la mitad, volver a meterla completa lo que falta sin repetir fotos', async () => {
  const viejo = await telefono();
  await llenar(viejo);
  const { archivo } = await copiaDe(viejo);
  const nuevo = await telefono();
  // Lo que alcanzó a entrar antes de que se apagara: dos fotos y el recibo, sin el carro ni el gasto.
  const copia = await abrirCopia(archivo);
  const apagado = { ...nuevo, almacen: { ...nuevo.almacen, ponerRegistros: () => new Promise(() => {}) } };
  const plan = await compararCopia(copia, nuevo);
  meterCopia(copia, plan, apagado);
  for (let i = 0; i < 100 && (await imagenesEnLaBase(nuevo)).recibos === 0; i++) await new Promise((ok) => setTimeout(ok, 5));
  assert.deepEqual(await imagenesEnLaBase(nuevo), { fotos: 3, recibos: 1 });
  assert.deepEqual(await nuevo.almacen.listar(), []);

  await meter(archivo, nuevo);
  assert.deepEqual(await imagenesEnLaBase(nuevo), { fotos: 3, recibos: 1 });
  assert.equal((await nuevo.almacen.listar()).length, 2);
});

test('si la app guarda algo nuevo en la base, la copia tiene que enterarse', async () => {
  const fabrica = new IDBFactory();
  (await abrirAlmacen({ indexedDB: fabrica })).cerrar();
  const nombres = await new Promise((ok) => {
    const p = fabrica.open('taller-pintura');
    p.onsuccess = () => ok([...p.result.objectStoreNames]);
  });
  assert.deepEqual(nombres.sort(), ['carros', 'empleados', 'fotos', 'gastos', 'locales', 'recibos'], 'js/copia.js no sabe de un almacén nuevo: lo que guarde no saldría en la copia');
});

test('va contando cómo avanza, al hacerla y al meterla', async () => {
  const viejo = await telefono();
  await llenar(viejo);
  const pasos = [];
  const { archivo } = await copiaDe(viejo, { avanza: (hecho, total) => pasos.push([hecho, total]) });
  assert.deepEqual(pasos.at(-1), [5, 5], 'tres fotos, un recibo y un escaneo');
  assert.ok(pasos.every(([h], i) => i === 0 || h >= pasos[i - 1][0]));
  const alMeter = [];
  const nuevo = await telefono();
  const copia = await abrirCopia(archivo);
  await meterCopia(copia, await compararCopia(copia, nuevo), { ...nuevo, avanza: (h, t) => alMeter.push([h, t]) });
  assert.deepEqual(alMeter.at(-1), [5, 5]);
});
