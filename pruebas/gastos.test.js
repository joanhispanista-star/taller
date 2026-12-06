// Los gastos del taller (fase 3, 5-dic-2026): el modelo, lo que se guarda en la base (con la subida a la versión 3),
// las cuentas por semana y por mes, y la demostración con sus gastos. La pantalla tiene sus pruebas aparte
// (gastos-pantalla.test.js).
//
// Todo lo que toca la base usa el almacén de verdad sobre fake-indexeddb: un almacén de mentira hecho a mano prueba
// lo que uno cree que hace IndexedDB, no lo que hace.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { NOMBRE_BD, VERSION_BD, abrirAlmacen, crearCarro } from '../js/garaje.js';
import { INSUMOS, SERVICIOS, crearGasto, crearLocal, faltaEnElGasto, mesDe, nombreDelLocal } from '../js/gastos.js';
import {
  arriendoAlMes,
  campoDeFecha,
  cortoDelGasto,
  cuandoDelServicio,
  diaCorto,
  dondeDelGasto,
  estadoDelArriendo,
  estadoDelRecibo,
  fechaDeCampo,
  filtrarCompras,
  filtrosDeCompras,
  mesAnterior,
  mesesAnteriores,
  miles,
  nombreDelGasto,
  pesosEscritos,
  porPagar,
  rangoDelMes,
  salidasPorGastos,
  semanasDeCompras,
  serviciosPorMes,
  tituloDelMes,
  venceEl,
} from '../js/gastos-cuentas.js';
import { LOCALES_DEL_TALLER, gastosDelTaller, localesDelTaller, reciboDibujado } from '../js/demo-gastos.js';
import { actualizarLaDemostracion, cargarDemo, carrosDemo, estadoDemo, numerosDeQuien, ofertaDeLaDemo, quitarLaDemostracion } from '../js/demo.js';
import { inicioDeSemana } from '../js/tablero.js';

// Sábado 5 de diciembre de 2026, 11:00 hora local: el día en que Joan pidió los gastos, y la semana para la que el
// plan escribió las cuentas de la demostración (PLAN-NEGOCIO.md).
const HOY = new Date(2026, 11, 5, 11, 0, 0);
const iso = (d) => d.toISOString();
const dia = (ano, mes, numero, hora = 10) => iso(new Date(ano, mes - 1, numero, hora, 0, 0));
const nuevoAlmacen = () => abrirAlmacen({ indexedDB: new IDBFactory() });
const sinEscaneos = { local: { getItem: () => null, setItem: () => {}, removeItem: () => {} }, abrirEscaneos: async () => ({ borrar: async () => {} }) };
// Una «foto» de recibo: los bytes dan igual, lo que se prueba es que vuelvan los mismos.
const foto = (texto, tipo = 'image/jpeg') => new Blob([texto], { type: tipo });

// ---------- El modelo ----------

test('un gasto sale limpio de lo que sea: tipo, valor en pesos enteros, mes solo en lo de cada mes', () => {
  const g = crearGasto({ tipo: 'insumo', que: 'pintura', detalle: '  base gris, 1 galón  ', valor: '285000.4', fecha: dia(2026, 12, 4), local: 'loc-2', placa: 'dem 007' }, iso(HOY));
  assert.deepEqual(
    { tipo: g.tipo, que: g.que, detalle: g.detalle, valor: g.valor, fecha: g.fecha, mes: g.mes, local: g.local, placa: g.placa, recibo: g.recibo, pagado: g.pagado, demo: g.demo, creado: g.creado },
    { tipo: 'insumo', que: 'pintura', detalle: 'base gris, 1 galón', valor: 285000, fecha: dia(2026, 12, 4), mes: '', local: 'loc-2', placa: 'DEM007', recibo: 0, pagado: true, demo: false, creado: iso(HOY) },
  );
  assert.ok(g.id.startsWith('gas-'));
  assert.notEqual(crearGasto({}, iso(HOY)).id, crearGasto({}, iso(HOY)).id, 'dos gastos del mismo milisegundo no comparten id');

  // Una compra que no es de la lista de insumos es «otro», y lo dice su detalle.
  assert.equal(crearGasto({ tipo: 'insumo', que: 'tornillos', detalle: 'Tornillos' }).tipo, 'otro');
  assert.equal(crearGasto({ que: 'luz' }).tipo, 'otro', 'la luz no es un insumo');
  // Basura: nunca lanza, y lo que no sirve se descarta.
  const basura = crearGasto({ tipo: 'regalo', valor: -5, fecha: 'ayer', recibo: 'sí', pagado: false, demo: 'true', local: 7 }, iso(HOY));
  assert.deepEqual([basura.tipo, basura.valor, basura.fecha, basura.recibo, basura.pagado, basura.demo, basura.local], ['otro', 0, iso(HOY), 0, true, false, '']);
  assert.equal(crearGasto(undefined).valor, 0);

  // El arriendo y los servicios dicen qué mes cubren. El arriendo de diciembre pagado el 30 de noviembre es de diciembre.
  assert.equal(crearGasto({ tipo: 'arriendo', valor: 1800000, fecha: dia(2026, 11, 30), mes: '2026-12', local: 'loc-1' }).mes, '2026-12');
  assert.equal(crearGasto({ tipo: 'arriendo', fecha: dia(2026, 12, 3) }).mes, '2026-12', 'sin decirlo, el mes de la fecha');
  assert.equal(crearGasto({ tipo: 'servicio', que: 'luz', fecha: dia(2026, 12, 2), mes: '2026-13' }).mes, '2026-12', 'un mes que no existe no se guarda');
  // Solo un servicio puede estar sin pagar: el recibo llegó y vence tal día.
  assert.equal(crearGasto({ tipo: 'servicio', que: 'agua', pagado: false }).pagado, false);
  assert.equal(crearGasto({ tipo: 'insumo', que: 'lija', pagado: false }).pagado, true);
  assert.equal(crearGasto({ tipo: 'arriendo', pagado: false }).pagado, true);
});

test('el mes de una fecha es el de la hora del teléfono, no el de Londres', () => {
  // El 30 de noviembre a las 9 de la noche en Colombia ya es 1 de diciembre en UTC: el recibo es de noviembre.
  assert.equal(mesDe(new Date(2026, 10, 30, 21, 0, 0)), '2026-11');
  assert.equal(mesDe(iso(new Date(2026, 0, 1, 0, 30, 0))), '2026-01');
  assert.equal(mesDe('no es fecha'), '');
});

test('a un gasto incompleto se le dice qué le falta, con palabras de taller', () => {
  assert.equal(faltaEnElGasto(crearGasto({ tipo: 'insumo', que: 'pintura' })), 'Falta cuánto costó.');
  assert.equal(faltaEnElGasto(crearGasto({ tipo: 'arriendo', local: 'loc-1' })), 'Falta cuánto se pagó.');
  assert.equal(faltaEnElGasto(crearGasto({ tipo: 'otro', valor: 180000 })), 'Escribe qué se compró.');
  assert.equal(faltaEnElGasto(crearGasto({ tipo: 'servicio', valor: 50000 })), 'Escribe cuál servicio es.');
  assert.equal(faltaEnElGasto(crearGasto({ tipo: 'servicio', valor: 50000, detalle: 'Vigilancia' })), '', 'un servicio que no es de la lista vale con su nombre escrito');
  assert.equal(faltaEnElGasto(crearGasto({ tipo: 'arriendo', valor: 1800000 })), 'Falta de cuál local es el arriendo.');
  assert.equal(faltaEnElGasto(crearGasto({ tipo: 'insumo', que: 'lija', valor: 58000 })), '', 'una compra de la lista no necesita detalle, local ni recibo');
});

test('un local sale limpio: día de pago del 1 al 31, y un local propio no paga arriendo', () => {
  const l = crearLocal({ nombre: '  Local 2 ', uso: 'Pintura y cabina', arriendo: '1400000', diaDePago: 10 }, iso(HOY));
  assert.deepEqual({ nombre: l.nombre, uso: l.uso, arriendo: l.arriendo, diaDePago: l.diaDePago, activo: l.activo, demo: l.demo, creado: l.creado }, { nombre: 'Local 2', uso: 'Pintura y cabina', arriendo: 1400000, diaDePago: 10, activo: true, demo: false, creado: iso(HOY) });
  assert.ok(l.id.startsWith('loc-'));
  assert.equal(nombreDelLocal(l), 'Local 2 · Pintura y cabina');
  assert.equal(nombreDelLocal(crearLocal({ nombre: 'Bodega' })), 'Bodega');
  assert.equal(nombreDelLocal(null), '');
  assert.equal(crearLocal({ diaDePago: 40 }).diaDePago, 5);
  assert.equal(crearLocal({ diaDePago: 'el cinco' }).diaDePago, 5);
  assert.equal(crearLocal({ diaDePago: 31 }).diaDePago, 31);
  assert.equal(crearLocal({ nombre: 'Propio', arriendo: -1 }).arriendo, 0);
  assert.equal(crearLocal({ activo: false }).activo, false);
});

// ---------- La base ----------

test('el almacén guarda un gasto con la foto de su recibo, la cambia y la borra con el gasto', async () => {
  const almacen = await nuevoAlmacen();
  // Sin foto: queda anotado y dice que falta el recibo.
  const lija = await almacen.guardarGasto({ tipo: 'insumo', que: 'lija', valor: 58000, fecha: dia(2026, 12, 2) }, null, iso(HOY));
  assert.equal(lija.recibo, 0);
  assert.deepEqual(await almacen.obtenerGasto(lija.id), lija);
  assert.equal(estadoDelRecibo(lija).texto, 'falta el recibo');

  // Con foto: el gasto guarda el id del recibo, y la foto vuelve con sus bytes y su tipo.
  const pintura = await almacen.guardarGasto({ tipo: 'insumo', que: 'pintura', valor: 285000, fecha: dia(2026, 12, 4) }, { foto: foto('recibo grande'), miniatura: foto('chico'), ancho: 900, alto: 1280 }, iso(HOY));
  assert.ok(pintura.recibo > 0);
  let recibo = await almacen.verRecibo(pintura.recibo);
  assert.equal(await recibo.foto.text(), 'recibo grande');
  assert.equal(await recibo.miniatura.text(), 'chico');
  assert.deepEqual([recibo.foto.type, recibo.gasto, recibo.ancho, recibo.alto], ['image/jpeg', pintura.id, 900, 1280]);

  // Corregir el valor sin tocar la foto: el recibo se queda.
  const corregido = await almacen.guardarGasto({ ...pintura, valor: 290000 });
  assert.equal(corregido.recibo, pintura.recibo);
  assert.equal((await almacen.obtenerGasto(pintura.id)).valor, 290000);

  // Cambiar la foto: la vieja se va (no queda ocupando el teléfono) y el gasto apunta a la nueva.
  const conOtra = await almacen.guardarGasto(corregido, { foto: foto('la buena') });
  assert.notEqual(conOtra.recibo, pintura.recibo);
  assert.equal(await almacen.verRecibo(pintura.recibo), null);
  recibo = await almacen.verRecibo(conOtra.recibo);
  assert.equal(await recibo.foto.text(), 'la buena');
  assert.equal(await recibo.miniatura.text(), 'la buena', 'sin miniatura aparte, la misma foto');

  // Ponerle la foto al que no tenía.
  const lijaConFoto = await almacen.guardarGasto(lija, { foto: foto('recibo de la lija') });
  assert.equal(estadoDelRecibo(lijaConFoto).texto, 'recibo guardado');

  // La lista va de lo más nuevo a lo más viejo.
  assert.deepEqual((await almacen.listarGastos()).map((g) => g.que), ['pintura', 'lija']);

  // Borrar el gasto se lleva su foto.
  await almacen.borrarGasto(pintura.id);
  assert.equal(await almacen.obtenerGasto(pintura.id), null);
  assert.equal(await almacen.verRecibo(conOtra.recibo), null);
  assert.ok(await almacen.verRecibo(lijaConFoto.recibo), 'la foto del otro gasto sigue');
  assert.equal(await almacen.verRecibo(0), null);
  assert.equal(await almacen.obtenerGasto(''), null);
  almacen.cerrar();
});

test('un gasto al que le falta algo no se guarda, y el error dice qué', async () => {
  const almacen = await nuevoAlmacen();
  await assert.rejects(() => almacen.guardarGasto({ tipo: 'insumo', que: 'pintura' }), { message: 'Falta cuánto costó.' });
  await assert.rejects(() => almacen.guardarGasto({ tipo: 'otro', valor: 20000 }, { foto: foto('x') }), { message: 'Escribe qué se compró.' });
  assert.deepEqual(await almacen.listarGastos(), []);
  await assert.rejects(() => almacen.guardarLocal({ nombre: '   ' }), { message: 'El local necesita un nombre' });
  assert.deepEqual(await almacen.listarLocales(), []);
  almacen.cerrar();
});

test('los locales se guardan, se listan por nombre («Local 2» antes que «Local 10») y se borran', async () => {
  const almacen = await nuevoAlmacen();
  await almacen.guardarLocal({ nombre: 'Local 10', arriendo: 500000 });
  const dos = await almacen.guardarLocal({ nombre: 'Local 2', uso: 'Pintura y cabina', arriendo: 1400000, diaDePago: 10 });
  await almacen.guardarLocal({ nombre: 'Local 1', uso: 'Latonería', arriendo: 1800000 });
  assert.deepEqual((await almacen.listarLocales()).map((l) => l.nombre), ['Local 1', 'Local 2', 'Local 10']);
  // Editarlo lo pisa, no lo duplica.
  await almacen.guardarLocal({ ...dos, arriendo: 1500000 });
  const locales = await almacen.listarLocales();
  assert.equal(locales.length, 3);
  assert.equal(locales[1].arriendo, 1500000);
  assert.equal(arriendoAlMes(locales), 3800000);
  await almacen.borrarLocal(dos.id);
  assert.deepEqual((await almacen.listarLocales()).map((l) => l.nombre), ['Local 1', 'Local 10']);
  almacen.cerrar();
});

test('la base sube de la versión 2 a la 3 sin perder los carros, las fotos ni los empleados', async () => {
  assert.equal(VERSION_BD, 3);
  const fabrica = new IDBFactory();
  // Un teléfono con la versión publicada hasta hoy: carros, fotos y empleados, con algo en cada uno.
  await new Promise((resolver, rechazar) => {
    const p = fabrica.open(NOMBRE_BD, 2);
    p.onupgradeneeded = () => {
      p.result.createObjectStore('carros', { keyPath: 'placa' });
      p.result.createObjectStore('fotos', { keyPath: 'id', autoIncrement: true }).createIndex('placa', 'placa');
      p.result.createObjectStore('empleados', { keyPath: 'id' });
    };
    p.onsuccess = () => {
      const tx = p.result.transaction(['carros', 'fotos', 'empleados'], 'readwrite');
      tx.objectStore('carros').put(crearCarro({ placa: 'JPX248', marca: 'Chevrolet', linea: 'Captiva (nueva)', cobro: 900000, piezas: { capo: { estado: 'terminada', pintor: 'emp-1' } } }, dia(2026, 12, 1)));
      tx.objectStore('fotos').add({ placa: 'JPX248', pieza: 'capo', foto: { bytes: new Uint8Array([1, 2, 3]).buffer, tipo: 'image/jpeg' }, miniatura: { bytes: new Uint8Array([4]).buffer, tipo: 'image/jpeg' }, ancho: 3, alto: 1, automatica: false, creado: dia(2026, 12, 1) });
      tx.objectStore('empleados').put({ id: 'emp-1', nombre: 'Marta Díaz', rol: 'pintor', demo: false, creado: dia(2026, 12, 1) });
      tx.oncomplete = () => { p.result.close(); resolver(); };
      tx.onerror = () => rechazar(tx.error);
    };
    p.onerror = () => rechazar(p.error);
  });

  const almacen = await abrirAlmacen({ indexedDB: fabrica });
  const carro = await almacen.obtener('JPX248');
  assert.deepEqual([carro.marca, carro.cobro, carro.piezas.capo.estado, carro.piezas.capo.pintor], ['Chevrolet', 900000, 'terminada', 'emp-1']);
  const fotos = await almacen.listarFotos('JPX248');
  assert.equal(fotos.length, 1);
  assert.deepEqual([...new Uint8Array(await fotos[0].foto.arrayBuffer())], [1, 2, 3]);
  assert.deepEqual((await almacen.listarEmpleados()).map((e) => e.nombre), ['Marta Díaz']);
  // Y lo nuevo llega vacío y sirve.
  assert.deepEqual([await almacen.listarGastos(), await almacen.listarLocales()], [[], []]);
  const local = await almacen.guardarLocal({ nombre: 'Local 1', arriendo: 1800000 });
  const gasto = await almacen.guardarGasto({ tipo: 'arriendo', valor: 1800000, local: local.id, fecha: dia(2026, 12, 3) }, { foto: foto('recibo') });
  assert.equal((await almacen.listarGastos())[0].id, gasto.id);
  almacen.cerrar();

  // Abrirla otra vez (ya en la 3) no vuelve a crear nada ni borra lo guardado.
  const otraVez = await abrirAlmacen({ indexedDB: fabrica });
  assert.equal((await otraVez.listarGastos()).length, 1);
  assert.equal((await otraVez.listar()).length, 1);
  otraVez.cerrar();
});

// ---------- Fechas y plata escrita ----------

test('las fechas se dicen cortas, con el año solo si no es el de hoy', () => {
  assert.equal(diaCorto(dia(2026, 12, 4), HOY), 'vie 4-dic');
  assert.equal(diaCorto(new Date(2025, 11, 30, 9, 0), HOY), 'mar 30-dic-2025');
  assert.equal(diaCorto('nada', HOY), '');
  assert.equal(tituloDelMes('2026-12'), 'Diciembre de 2026');
  assert.equal(mesAnterior('2026-01'), '2025-12');
  assert.equal(mesAnterior('2026-12', 3), '2026-09');
  assert.equal(mesAnterior('2026-12', -1), '2027-01');
  const noviembre = rangoDelMes('2026-11');
  assert.deepEqual([noviembre.inicio, noviembre.fin], [new Date(2026, 10, 1), new Date(2026, 11, 1)]);
});

test('el campo de fecha: hoy se guarda con la hora de ahora, otro día a mediodía', () => {
  assert.equal(campoDeFecha(HOY), '2026-12-05');
  assert.equal(fechaDeCampo('2026-12-05', HOY), iso(HOY));
  assert.equal(fechaDeCampo('2026-12-02', HOY), iso(new Date(2026, 11, 2, 12, 0, 0)));
  assert.equal(fechaDeCampo('', HOY), iso(HOY), 'sin fecha escrita, hoy');
  // De ida y vuelta no cambia de día, a la hora que sea.
  assert.equal(campoDeFecha(fechaDeCampo('2026-11-30', new Date(2026, 11, 5, 23, 50))), '2026-11-30');
});

test('la plata que se escribe: solo cuentan los dígitos, y se muestra con puntos de miles', () => {
  assert.equal(pesosEscritos('290.000'), 290000);
  assert.equal(pesosEscritos('$ 1.800.000,'), 1800000);
  assert.equal(pesosEscritos('doscientos'), 0);
  assert.equal(pesosEscritos(''), 0);
  assert.equal(miles(290000), '290.000');
  assert.equal(miles(1800000), '1.800.000');
  assert.equal(miles(950), '950');
  assert.equal(miles(0), '', 'un campo vacío, no «0»');
});

// ---------- Las cuentas ----------

const L1 = crearLocal({ id: 'l1', nombre: 'Local 1', uso: 'Latonería', arriendo: 1800000, diaDePago: 5, creado: dia(2026, 6, 1) });
const L2 = crearLocal({ id: 'l2', nombre: 'Local 2', uso: 'Pintura y cabina', arriendo: 1400000, diaDePago: 10, creado: dia(2026, 6, 1) });

test('un gasto se nombra como lo diría el taller', () => {
  const pintura = crearGasto({ tipo: 'insumo', que: 'pintura', detalle: 'base gris, 1 galón', valor: 285000, fecha: dia(2026, 12, 4), local: 'l2', placa: 'DEM007' });
  assert.equal(nombreDelGasto(pintura, [L1, L2]), 'Pintura · base gris, 1 galón');
  assert.equal(cortoDelGasto(pintura), 'Pin');
  assert.equal(dondeDelGasto(pintura, [L1, L2], HOY), 'Vie 4-dic · Local 2 · para DEM007');
  assert.equal(nombreDelGasto(crearGasto({ tipo: 'insumo', que: 'lija' })), 'Lija');
  const compresor = crearGasto({ tipo: 'otro', detalle: 'Arreglo del compresor', valor: 180000, fecha: dia(2026, 10, 24) });
  assert.deepEqual([nombreDelGasto(compresor), cortoDelGasto(compresor), dondeDelGasto(compresor, [L1, L2], HOY)], ['Arreglo del compresor', 'Otro', 'Sáb 24-oct']);
  const luz = crearGasto({ tipo: 'servicio', que: 'luz', valor: 312000, fecha: dia(2026, 12, 2), local: 'l2' });
  assert.deepEqual([nombreDelGasto(luz, [L1, L2]), cortoDelGasto(luz)], ['Luz · Local 2', 'Luz']);
  assert.equal(nombreDelGasto(crearGasto({ tipo: 'servicio', detalle: 'Vigilancia', local: 'l1' }), [L1]), 'Vigilancia · Local 1');
  const arriendo = crearGasto({ tipo: 'arriendo', valor: 1800000, fecha: dia(2026, 12, 3), local: 'l1' });
  assert.deepEqual([nombreDelGasto(arriendo, [L1, L2]), cortoDelGasto(arriendo)], ['Arriendo de diciembre · Local 1', 'Arr']);
  // Todos los insumos y servicios de la lista tienen nombre y letras para el cuadro.
  for (const x of [...INSUMOS, ...SERVICIOS]) assert.ok(x.nombre && x.corto && x.corto.length <= 4, x.id);
});

test('las compras se parten por semana, de lunes a domingo, con su cuenta y su total', () => {
  const compra = (fecha, valor, mas = {}) => crearGasto({ tipo: 'insumo', que: 'lija', valor, fecha, ...mas });
  const gastos = [
    compra(dia(2026, 11, 30), 72000, { local: 'l2', recibo: 1 }), // lunes de esta semana
    compra(dia(2026, 12, 4), 285000, { local: 'l2', recibo: 2 }),
    compra(dia(2026, 12, 2), 58000, { local: 'l1' }), // sin recibo
    compra(dia(2026, 11, 29), 100000, { recibo: 3 }), // domingo: todavía es la semana pasada
    compra(dia(2026, 11, 18), 50000, { recibo: 4 }),
    crearGasto({ tipo: 'otro', detalle: 'Arreglo del compresor', valor: 180000, fecha: dia(2026, 11, 18, 15), recibo: 5 }),
    // El arriendo y los servicios no son compras: no entran en esta lista.
    crearGasto({ tipo: 'arriendo', valor: 1800000, fecha: dia(2026, 12, 3), local: 'l1' }),
    crearGasto({ tipo: 'servicio', que: 'luz', valor: 312000, fecha: dia(2026, 12, 2), local: 'l2' }),
  ];
  const semanas = semanasDeCompras(gastos, HOY);
  assert.deepEqual(semanas.map((s) => [s.titulo, s.compras, s.total]), [
    ['Esta semana', 3, 415000],
    ['La semana pasada', 1, 100000],
    ['Semana del 16 nov al 22 nov', 2, 230000],
  ]);
  assert.deepEqual(semanas[0].gastos.map((g) => g.valor), [285000, 58000, 72000], 'dentro de la semana, lo último arriba');
  assert.deepEqual(semanasDeCompras([], HOY), []);

  // Los filtros: todos, cada local con compras, y las que no tienen recibo con su cuenta.
  assert.deepEqual(filtrosDeCompras(gastos, [L1, L2]), [{ id: 'todos', texto: 'Todos' }, { id: 'local:l1', texto: 'Local 1' }, { id: 'local:l2', texto: 'Local 2' }, { id: 'sin-recibo', texto: 'Sin recibo · 1' }]);
  assert.deepEqual(filtrarCompras(gastos, 'local:l2').map((g) => g.valor), [72000, 285000]);
  assert.deepEqual(filtrarCompras(gastos, 'sin-recibo').map((g) => g.valor), [58000]);
  assert.equal(filtrarCompras(gastos).length, 6);
  // Sin nada que escoger no sale ningún botón.
  assert.deepEqual(filtrosDeCompras([compra(dia(2026, 12, 4), 1000, { recibo: 9 })], [L1, L2]), []);
});

test('el arriendo de este mes: pagado, por pagar, vencido, o de un local propio', () => {
  // Local 1 pagó el jueves 3; Local 2 vence el jueves 10 y hoy es sábado 5.
  const pagoL1 = crearGasto({ tipo: 'arriendo', valor: 1800000, fecha: dia(2026, 12, 3), local: 'l1', recibo: 8 });
  const gastos = [pagoL1, crearGasto({ tipo: 'arriendo', valor: 1800000, fecha: dia(2026, 11, 4), local: 'l1', recibo: 7 }), crearGasto({ tipo: 'arriendo', valor: 1400000, fecha: dia(2026, 10, 9), local: 'l2', recibo: 6 })];
  const uno = estadoDelArriendo(L1, gastos, HOY);
  assert.deepEqual([uno.clase, uno.titulo, uno.detalle, uno.pago.id], ['pago', 'Diciembre: pagado', 'El jue 3-dic · recibo guardado', pagoL1.id]);
  const dos = estadoDelArriendo(L2, gastos, HOY);
  assert.deepEqual([dos.clase, dos.titulo, dos.detalle, dos.dias], ['debe', 'Diciembre: falta pagarlo', 'Vence el jue 10-dic · faltan 5 días', 5]);
  assert.equal(estadoDelArriendo(L2, gastos, new Date(2026, 11, 9, 8)).detalle, 'Vence el jue 10-dic · falta 1 día');
  assert.equal(estadoDelArriendo(L2, gastos, new Date(2026, 11, 10, 8)).detalle, 'Vence hoy, jue 10-dic');
  const tarde = estadoDelArriendo(L2, gastos, new Date(2026, 11, 13, 8));
  assert.deepEqual([tarde.clase, tarde.titulo, tarde.detalle], ['vencido', 'Diciembre: está vencido', 'Venció el jue 10-dic · hace 3 días']);
  assert.equal(estadoDelArriendo(L2, gastos, new Date(2026, 11, 11, 8)).detalle, 'Venció el jue 10-dic · ayer');
  // Pagado sin foto: lo dice, para que alguien la tome.
  const sinFoto = estadoDelArriendo(L2, [crearGasto({ tipo: 'arriendo', valor: 1400000, fecha: dia(2026, 12, 9), local: 'l2' })], new Date(2026, 11, 12));
  assert.equal(sinFoto.detalle, 'El mié 9-dic · falta el recibo');
  // El arriendo de diciembre pagado por adelantado, el 30 de noviembre: diciembre sale pagado.
  const adelantado = crearGasto({ tipo: 'arriendo', valor: 1400000, fecha: dia(2026, 11, 30), mes: '2026-12', local: 'l2', recibo: 4 });
  assert.equal(estadoDelArriendo(L2, [adelantado], HOY).detalle, 'El lun 30-nov · recibo guardado');

  // Un local propio no debe nada. Y uno que se agregó hoy, con el día de pago ya pasado, no sale «vencido»: nadie
  // le ha dicho a la app si se pagó.
  const propio = crearLocal({ id: 'l3', nombre: 'Bodega', creado: dia(2026, 6, 1) });
  assert.deepEqual([estadoDelArriendo(propio, [], HOY).clase, estadoDelArriendo(propio, [], HOY).titulo], ['propio', 'No paga arriendo']);
  const nuevo = crearLocal({ id: 'l4', nombre: 'Local 3', arriendo: 900000, diaDePago: 2, creado: iso(HOY) });
  const recien = estadoDelArriendo(nuevo, [], HOY);
  assert.deepEqual([recien.clase, recien.titulo, recien.detalle], ['debe', 'Diciembre: falta anotarlo', 'Se pagaba el mié 2-dic. Si ya se pagó, márcalo con su recibo.']);
  // El mes siguiente ya no hay excusa: si no hay pago, está vencido.
  assert.equal(estadoDelArriendo(nuevo, [], new Date(2027, 0, 6)).clase, 'vencido');

  // Un local que paga «el 31» vence el último día en los meses que no lo tienen.
  const el31 = crearLocal({ nombre: 'Local 9', arriendo: 1, diaDePago: 31 });
  assert.deepEqual([venceEl(el31, '2026-11').getDate(), venceEl(el31, '2027-02').getDate(), venceEl(el31, '2026-12').getDate()], [30, 28, 31]);

  // Los meses anteriores, del más viejo al más nuevo: de lo que no hay pago anotado dice «sin pago».
  assert.deepEqual(mesesAnteriores(L1, gastos, HOY).map((m) => [m.corto, m.texto]), [['Sep', 'sin pago'], ['Oct', 'sin pago'], ['Nov', 'pagado']]);
  assert.deepEqual(mesesAnteriores(L2, gastos, HOY).map((m) => [m.corto, m.texto]), [['Sep', 'sin pago'], ['Oct', 'pagado'], ['Nov', 'sin pago']]);
  // De antes de que el local estuviera en la app no se sabe nada: no se le inventa una deuda.
  assert.deepEqual(mesesAnteriores(nuevo, [], HOY), []);
  assert.deepEqual(mesesAnteriores(propio, [], HOY), []);

  // Lo que falta pagar, de lo más urgente a lo menos: el arriendo de Local 2 y el agua, que vence el 15. Un local
  // propio y uno que ya se dejó no deben nada.
  const agua = crearGasto({ tipo: 'servicio', que: 'agua', valor: 96000, fecha: dia(2026, 12, 15), local: 'l1', pagado: false });
  const falta = porPagar([...gastos, agua], [L1, L2, propio, crearLocal({ ...L2, id: 'l5', nombre: 'Local viejo', activo: false })], HOY);
  assert.deepEqual(falta.map((p) => [p.tipo, p.local.nombre, p.valor, p.dias]), [['arriendo', 'Local 2', 1400000, 5], ['servicio', 'Local 1', 96000, 10]]);
});

test('los servicios van por mes, primero lo que falta pagar, y dicen cuándo vencen', () => {
  const luz = crearGasto({ tipo: 'servicio', que: 'luz', valor: 312000, fecha: dia(2026, 12, 2), local: 'l2', recibo: 3 });
  const agua = crearGasto({ tipo: 'servicio', que: 'agua', valor: 96000, fecha: dia(2026, 12, 15), local: 'l1', pagado: false });
  const luzNov = crearGasto({ tipo: 'servicio', que: 'luz', valor: 298000, fecha: dia(2026, 11, 2), local: 'l2', recibo: 2 });
  const meses = serviciosPorMes([luz, luzNov, agua, crearGasto({ tipo: 'insumo', que: 'lija', valor: 1 })], HOY);
  assert.deepEqual(meses.map((m) => [m.titulo, m.actual, m.pagado, m.porPagar, m.gastos.map((g) => g.que)]), [
    ['Servicios de diciembre', true, 312000, 96000, ['agua', 'luz']],
    ['Servicios de noviembre', false, 298000, 0, ['luz']],
  ]);
  assert.equal(cuandoDelServicio(luz, HOY), 'Se pagó el mié 2-dic');
  assert.equal(cuandoDelServicio(agua, HOY), 'Vence el mar 15-dic · faltan 10 días');
  assert.equal(cuandoDelServicio(agua, new Date(2026, 11, 15, 7)), 'Vence hoy, mar 15-dic');
  assert.equal(cuandoDelServicio(agua, new Date(2026, 11, 18, 7)), 'Venció el mar 15-dic · hace 3 días');
  assert.deepEqual(estadoDelRecibo(agua), { texto: 'falta pagar', falta: true });
  assert.deepEqual(estadoDelRecibo(luz), { texto: 'recibo guardado', falta: false });
});

test('la plata que salió en un mes cuenta solo lo pagado, repartido por clase de gasto', () => {
  const gastos = [
    crearGasto({ tipo: 'insumo', que: 'pintura', valor: 285000, fecha: dia(2026, 12, 4) }),
    crearGasto({ tipo: 'otro', detalle: 'Arreglo del compresor', valor: 180000, fecha: dia(2026, 12, 1) }),
    crearGasto({ tipo: 'arriendo', valor: 1800000, fecha: dia(2026, 12, 3), local: 'l1' }),
    crearGasto({ tipo: 'servicio', que: 'luz', valor: 312000, fecha: dia(2026, 12, 2) }),
    // El agua todavía no se paga: no ha salido de la caja.
    crearGasto({ tipo: 'servicio', que: 'agua', valor: 96000, fecha: dia(2026, 12, 15), pagado: false }),
    // De noviembre: fuera del rango. El del 30 a las 11 de la noche es de noviembre, aunque en UTC ya sea diciembre.
    crearGasto({ tipo: 'insumo', que: 'lija', valor: 58000, fecha: iso(new Date(2026, 10, 30, 23, 0)) }),
  ];
  assert.deepEqual(salidasPorGastos(gastos, rangoDelMes('2026-12')), { insumos: 285000, arriendo: 1800000, servicios: 312000, otros: 180000, total: 2577000, cuantos: 4 });
  assert.equal(salidasPorGastos(gastos, rangoDelMes('2026-11')).total, 58000);
  assert.deepEqual(salidasPorGastos([], rangoDelMes('2026-12')), { insumos: 0, arriendo: 0, servicios: 0, otros: 0, total: 0, cuantos: 0 });
});

// ---------- La demostración ----------

test('la demostración trae dos locales y los gastos de ocho semanas, todo marcado como inventado', () => {
  const locales = localesDelTaller(HOY);
  assert.deepEqual(locales.map((l) => [l.id, nombreDelLocal(l), l.arriendo, l.diaDePago, l.demo]), [
    ['demo-local-1', 'Local 1 · Latonería', 1800000, 5, true],
    ['demo-local-2', 'Local 2 · Pintura y cabina', 1400000, 10, true],
  ]);
  assert.equal(arriendoAlMes(locales), 3200000);
  assert.equal(LOCALES_DEL_TALLER.length, 2);
  const lista = gastosDelTaller(HOY);
  assert.equal(lista.length, 79);
  assert.ok(lista.every((x) => x.gasto.demo === true));
  assert.equal(new Set(lista.map((x) => x.gasto.id)).size, lista.length, 'ningún id repetido');
  assert.ok(lista.every((x) => faltaEnElGasto(x.gasto) === ''), 'todos se pueden guardar');
  assert.ok(lista.every((x) => !x.gasto.local || locales.some((l) => l.id === x.gasto.local)), 'cada uno es de un local que existe');
  // Nada pagado en el futuro: lo único con fecha después de hoy es un servicio que todavía no vence.
  for (const { gasto, conRecibo } of lista) {
    if (gasto.fecha > iso(HOY)) assert.deepEqual([gasto.tipo, gasto.pagado, conRecibo], ['servicio', false, false], gasto.id);
    assert.ok(gasto.creado <= iso(HOY), gasto.id + ': nadie anota un gasto mañana');
  }
  // Sin recibo quedan dos: la lija que el ayudante compró sin pedirlo, y el agua que todavía no se paga.
  assert.deepEqual(lista.filter((x) => !x.conRecibo).map((x) => x.gasto.id), ['demo-compra-0-5', 'demo-servicio-agua-1-2026-12']);
});

test('las cuentas de la demostración son las del plan: noviembre y la semana del 30 de noviembre', async () => {
  const almacen = await nuevoAlmacen();
  assert.deepEqual(await cargarDemo(almacen, HOY), { carros: 34, empleados: 5, puestosAlDia: 0, gastos: 79, locales: 2 });
  const gastos = await almacen.listarGastos();
  const locales = await almacen.listarLocales();

  // Noviembre de 2026 (PLAN-NEGOCIO.md): insumos $ 3.460.000, arriendo $ 3.200.000, servicios $ 660.000.
  assert.deepEqual(salidasPorGastos(gastos, rangoDelMes('2026-11')), { insumos: 3460000, arriendo: 3200000, servicios: 660000, otros: 0, total: 7320000, cuantos: 38 });

  // La semana en curso: 7 compras por $ 961.000, una sin recibo. La pasada: 9 por $ 1.120.000.
  const semanas = semanasDeCompras(gastos, HOY);
  assert.deepEqual(semanas.slice(0, 3).map((s) => [s.titulo, s.compras, s.total]), [['Esta semana', 7, 961000], ['La semana pasada', 9, 1120000], ['Semana del 16 nov al 22 nov', 7, 742000]]);
  assert.equal(semanas.length, 8, 'ocho semanas, como los carros');
  assert.deepEqual(filtrosDeCompras(gastos, locales).map((f) => f.texto), ['Todos', 'Local 1', 'Local 2', 'Sin recibo · 1']);
  const primera = semanas[0].gastos[0];
  assert.deepEqual([cortoDelGasto(primera), nombreDelGasto(primera, locales), primera.valor, dondeDelGasto(primera, locales, HOY), estadoDelRecibo(primera).texto], ['Pin', 'Pintura · base gris, 1 galón', 285000, 'Vie 4-dic · Local 2 · para DEM007', 'recibo guardado']);
  const sinRecibo = filtrarCompras(gastos, 'sin-recibo');
  assert.deepEqual(sinRecibo.map((g) => [nombreDelGasto(g, locales), dondeDelGasto(g, locales, HOY)]), [['Lija · 400 y 600, 1 caja', 'Mié 2-dic · Local 1']]);

  // El arriendo: Local 1 se pagó el jueves 3 con su recibo; Local 2 vence el jueves 10. Los tres meses de antes, pagados.
  const [uno, dos] = locales.map((l) => estadoDelArriendo(l, gastos, HOY));
  assert.deepEqual([uno.titulo, uno.detalle], ['Diciembre: pagado', 'El jue 3-dic · recibo guardado']);
  assert.deepEqual([dos.titulo, dos.detalle], ['Diciembre: falta pagarlo', 'Vence el jue 10-dic · faltan 5 días']);
  for (const l of locales) assert.deepEqual(mesesAnteriores(l, gastos, HOY).map((m) => m.corto + ' ' + m.texto), ['Sep pagado', 'Oct pagado', 'Nov pagado']);

  // Los servicios de diciembre: la luz del Local 2 pagada, el agua del Local 1 por pagar.
  const diciembre = serviciosPorMes(gastos, HOY)[0];
  assert.deepEqual([diciembre.titulo, diciembre.pagado, diciembre.porPagar], ['Servicios de diciembre', 312000, 96000]);
  assert.deepEqual(diciembre.gastos.map((g) => [nombreDelGasto(g, locales), g.valor, cuandoDelServicio(g, HOY), estadoDelRecibo(g).texto]), [
    ['Agua · Local 1', 96000, 'Vence el mar 15-dic · faltan 10 días', 'falta pagar'],
    ['Luz · Local 2', 312000, 'Se pagó el mié 2-dic', 'recibo guardado'],
  ]);
  assert.deepEqual(porPagar(gastos, locales, HOY).map((p) => [p.tipo, p.local.nombre, p.valor, p.dias]), [['arriendo', 'Local 2', 1400000, 5], ['servicio', 'Local 1', 96000, 10]]);

  // Una compra «para DEM007» cae en los días en que ese carro estuvo en el taller: si no, el historial se contradice.
  const carros = new Map(carrosDemo(HOY).map((c) => [c.placa, c]));
  const paraUnCarro = gastos.filter((g) => g.placa);
  assert.equal(paraUnCarro.length, 16);
  for (const g of paraUnCarro) {
    const carro = carros.get(g.placa);
    assert.ok(carro, g.id + ': ' + g.placa + ' no es un carro de la demostración');
    assert.ok(g.fecha >= carro.creado && g.fecha <= (carro.entregado || iso(HOY)), g.id + ': ' + g.placa + ' no estaba en el taller ese día');
  }
  almacen.cerrar();
});

test('el recibo de un gasto de demostración es un dibujo que dice que es de demostración', async () => {
  const almacen = await nuevoAlmacen();
  await cargarDemo(almacen, HOY);
  const gastos = await almacen.listarGastos();
  // Cada gasto pagado tiene su recibo, menos la lija; el agua sin pagar no tiene.
  assert.deepEqual(gastos.filter((g) => !g.recibo).map((g) => g.id).sort(), ['demo-compra-0-5', 'demo-servicio-agua-1-2026-12']);
  assert.equal(new Set(gastos.filter((g) => g.recibo).map((g) => g.recibo)).size, 77, 'un recibo por gasto, ninguno compartido');
  const pintura = gastos.find((g) => g.id === 'demo-compra-0-1');
  const recibo = await almacen.verRecibo(pintura.recibo);
  assert.equal(recibo.foto.type, 'image/svg+xml');
  const dibujo = await recibo.foto.text();
  assert.ok(dibujo.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
  for (const texto of ['RECIBO DE DEMOSTRACIÓN', 'Inventado: no es un documento de verdad', 'vie 4-dic · Local 2', 'Pintura · base gris, 1 galón', 'Para el carro DEM007', '$ 285.000', 'Taller de demostración · Cabina']) {
    assert.ok(dibujo.includes(texto), 'el recibo dice «' + texto + '»');
  }
  // Un detalle con signos raros no rompe el dibujo.
  const raro = await reciboDibujado(crearGasto({ tipo: 'otro', detalle: 'Tornillos <8mm> & "arandelas"', valor: 12000, fecha: dia(2026, 12, 4) }), [], HOY).foto.text();
  assert.ok(raro.includes('Tornillos &lt;8mm&gt; &amp; &quot;arandelas&quot;'));
  assert.ok(!raro.includes('<8mm>'));
  almacen.cerrar();
});

test('la demostración de gastos sirve cualquier día: nada pagado en el futuro y esta semana siempre con sus 7 compras', () => {
  // De un lunes a las 7:30 a mediados de enero, pasando por el cambio de año.
  for (let i = 0; i < 48; i++) {
    const ahora = new Date(2026, 10, 30, 7 + (i % 14), 30, 0);
    ahora.setDate(ahora.getDate() + i);
    const lista = gastosDelTaller(ahora);
    const cuando = iso(ahora);
    assert.equal(new Set(lista.map((x) => x.gasto.id)).size, lista.length, cuando + ': ids repetidos');
    for (const { gasto, conRecibo } of lista) {
      if (gasto.fecha > cuando) assert.deepEqual([gasto.tipo, gasto.pagado, conRecibo], ['servicio', false, false], cuando + ' ' + gasto.id);
      else if (gasto.tipo !== 'servicio') assert.equal(gasto.pagado, true);
    }
    const gastos = lista.map((x) => x.gasto);
    const esta = semanasDeCompras(gastos, ahora)[0];
    assert.deepEqual([esta.titulo, esta.compras, esta.total], ['Esta semana', 7, 961000], cuando);
    assert.ok(esta.gastos.every((g) => new Date(g.fecha) >= inicioDeSemana(ahora)), cuando + ': una compra de «esta semana» cayó en la pasada');
    // Los tres meses anteriores, con el arriendo pagado en los dos locales.
    for (const l of localesDelTaller(ahora)) assert.deepEqual(mesesAnteriores(l, gastos, ahora).map((m) => m.texto), ['pagado', 'pagado', 'pagado'], cuando + ' ' + l.nombre);
  }
  // El 12 de diciembre los dos locales ya pagaron, y esperan cuatro recibos de servicios.
  const el12 = new Date(2026, 11, 12, 9, 0);
  const gastos = gastosDelTaller(el12).map((x) => x.gasto);
  const locales = localesDelTaller(el12);
  assert.deepEqual(locales.map((l) => estadoDelArriendo(l, gastos, el12).clase), ['pago', 'pago']);
  assert.deepEqual(porPagar(gastos, locales, el12).map((p) => [p.gasto.que, p.local.nombre, p.dias]), [['agua', 'Local 1', 3], ['luz', 'Local 1', 6], ['internet', 'Local 1', 8], ['agua', 'Local 2', 10]]);
  // Y el 2 de enero, a las 9 (la luz se «paga» a las 10): enero todavía sin arriendo, diciembre pagado.
  const enero = new Date(2027, 0, 2, 9, 0);
  const deEnero = gastosDelTaller(enero).map((x) => x.gasto);
  assert.deepEqual(localesDelTaller(enero).map((l) => estadoDelArriendo(l, deEnero, enero).titulo), ['Enero: falta pagarlo', 'Enero: falta pagarlo']);
  assert.equal(salidasPorGastos(deEnero, rangoDelMes('2026-12')).arriendo, 3200000);
});

test('cargar, quitar y poner al día la demostración llevan y traen sus gastos, y lo real no se toca', async () => {
  const almacen = await nuevoAlmacen();
  // Lo del taller de verdad: un local, una compra con su foto y un carro.
  const local = await almacen.guardarLocal({ nombre: 'Mi local', arriendo: 2000000, diaDePago: 1 });
  const real = await almacen.guardarGasto({ tipo: 'insumo', que: 'pintura', valor: 300000, fecha: dia(2026, 12, 4), local: local.id }, { foto: foto('recibo de verdad') });
  await almacen.guardar(crearCarro({ placa: 'JPX248', marca: 'Chevrolet' }));

  assert.deepEqual(await cargarDemo(almacen, HOY), { carros: 34, empleados: 5, puestosAlDia: 0, gastos: 79, locales: 2 });
  assert.equal((await almacen.listarGastos()).length, 80);
  assert.deepEqual((await almacen.listarLocales()).map((l) => [l.nombre, l.demo]), [['Local 1', true], ['Local 2', true], ['Mi local', false]]);
  // Otra carga no duplica nada.
  assert.deepEqual(await cargarDemo(almacen, HOY), { carros: 0, empleados: 0, puestosAlDia: 0, gastos: 0, locales: 0 });
  let estado = await estadoDemo(almacen, HOY);
  assert.deepEqual([estado.gastos, estado.locales, estado.faltanGastos], [79, 2, 0]);

  // Alguien practica en la demostración: borra un gasto, y marca pagado el arriendo del Local 2 con su propio pago.
  await almacen.borrarGasto('demo-compra-3-2');
  const practica = await almacen.guardarGasto({ tipo: 'arriendo', valor: 1400000, fecha: dia(2026, 12, 7), mes: '2026-12', local: 'demo-local-2', demo: true });
  // No «falta» nada por eso: el bloque no se pasa la semana ofreciendo cargar el resto.
  estado = await estadoDemo(almacen, HOY);
  assert.equal(estado.faltanGastos, 0);
  assert.equal(ofertaDeLaDemo(estado, { ahora: HOY }).accion, 'quitar');
  // Cargar otra vez el jueves 10 (la tabla ya «paga» el Local 2 el 9): diciembre no queda pagado dos veces.
  const jueves = new Date(2026, 11, 10, 11, 0);
  const otra = await cargarDemo(almacen, jueves);
  assert.equal(otra.locales, 0);
  const diciembreL2 = (await almacen.listarGastos()).filter((g) => g.tipo === 'arriendo' && g.local === 'demo-local-2' && g.mes === '2026-12');
  assert.deepEqual(diciembreL2.map((g) => g.id), [practica.id]);

  // Quitarla se lleva todo lo suyo, también lo que se anotó practicando, con sus recibos; lo real queda igual.
  const quitado = await quitarLaDemostracion(almacen, sinEscaneos);
  assert.deepEqual([quitado.carros, quitado.empleados, quitado.locales], [34, 5, 2]);
  assert.ok(quitado.gastos >= 79);
  assert.deepEqual(await almacen.listarGastos(), [real]);
  assert.deepEqual(await almacen.listarLocales(), [local]);
  assert.equal(await (await almacen.verRecibo(real.recibo)).foto.text(), 'recibo de verdad');
  assert.deepEqual((await almacen.listar()).map((c) => c.placa), ['JPX248']);
  estado = await estadoDemo(almacen, HOY);
  assert.deepEqual([estado.gastos, estado.locales], [0, 0]);

  // Ponerla al día (otra semana): vuelve entera, con las fechas de ese día.
  await cargarDemo(almacen, HOY);
  const lunes = new Date(2026, 11, 7, 8, 0);
  assert.equal((await estadoDemo(almacen, lunes)).deAntes, true);
  const hecho = await actualizarLaDemostracion(almacen, sinEscaneos, lunes);
  assert.deepEqual(hecho, { carros: 34, empleados: 5, puestosAlDia: 0, gastos: gastosDelTaller(lunes).length, locales: 2 });
  const despues = await almacen.listarGastos();
  assert.equal(despues.filter((g) => !g.demo).length, 1);
  assert.deepEqual(semanasDeCompras(despues.filter((g) => g.demo), lunes).slice(0, 1).map((s) => [s.titulo, s.compras, s.total]), [['Esta semana', 7, 961000]]);
  almacen.cerrar();
});

test('una demostración cargada antes de que la app tuviera gastos ofrece cargarlos, sin tocar lo demás', async () => {
  const almacen = await nuevoAlmacen();
  await cargarDemo(almacen, HOY);
  // Como la dejó la versión publicada hasta hoy: carros y empleados, ningún gasto.
  await almacen.quitarGastosDemo();
  let estado = await estadoDemo(almacen, HOY);
  assert.deepEqual([estado.faltanCarros, estado.faltanEmpleados, estado.deAntes, estado.faltanGastos], [0, 0, false, 79]);
  let oferta = ofertaDeLaDemo(estado, { ahora: HOY });
  assert.deepEqual({ accion: oferta.accion, boton: oferta.boton, quitarAparte: oferta.quitarAparte }, { accion: 'cargar', boton: 'Cargar los gastos de demostración', quitarAparte: true });
  assert.equal(oferta.texto, 'Hay 34 carros y 5 empleados de demostración (los marcados «demo»). Todavía no tiene los gastos del taller de demostración (insumos, arriendo de dos locales y servicios): puedes cargarlos. Lo real no se toca, ni al cargar ni al quitar.');
  const antes = await almacen.listar();
  assert.deepEqual(await cargarDemo(almacen, HOY), { carros: 0, empleados: 0, puestosAlDia: 0, gastos: 79, locales: 2 });
  assert.deepEqual(await almacen.listar(), antes, 'los carros quedan como estaban');
  oferta = ofertaDeLaDemo(await estadoDemo(almacen, HOY), { ahora: HOY });
  assert.deepEqual([oferta.accion, oferta.texto], ['quitar', 'Hay 34 carros y 5 empleados de demostración, con sus gastos (los marcados «demo»). Lo real no se toca al quitarlos.']);
  almacen.cerrar();

  // Una carga que se cortó a la mitad puede dejar un gasto suelto sin carros ni empleados: se puede quitar.
  const suelto = await nuevoAlmacen();
  await suelto.guardarGasto({ tipo: 'insumo', que: 'lija', valor: 58000, demo: true });
  oferta = ofertaDeLaDemo(await estadoDemo(suelto, HOY), { ahora: HOY });
  assert.deepEqual([oferta.accion, oferta.quitarAparte], ['cargar', true]);
  const limpio = await nuevoAlmacen();
  assert.equal(ofertaDeLaDemo(await estadoDemo(limpio, HOY), { ahora: HOY }).quitarAparte, false);
  suelto.cerrar();
  limpio.cerrar();
});

test('los gastos del taller y los de la demostración nunca se suman', () => {
  const deVerdad = crearGasto({ tipo: 'insumo', que: 'pintura', valor: 300000, fecha: dia(2026, 12, 4), local: 'mi-local' });
  const miLocal = crearLocal({ id: 'mi-local', nombre: 'Mi local', arriendo: 2000000 });
  const demo = gastosDelTaller(HOY).map((x) => x.gasto);
  const locales = localesDelTaller(HOY);
  const cuenta = (n) => [n.vista, n.elegir, n.gastos.length, n.locales.length];

  // Solo la demostración: son sus gastos, sin nada que escoger.
  assert.deepEqual(cuenta(numerosDeQuien([], [], 'real', { gastos: demo, locales })), ['demo', false, 79, 2]);
  // Solo lo del taller.
  assert.deepEqual(cuenta(numerosDeQuien([], [], 'demo', { gastos: [deVerdad], locales: [miLocal] })), ['real', false, 1, 1]);
  // De los dos: se escoge, y mientras nadie escoja, lo del taller. Un solo gasto de verdad basta para que haya de dónde escoger.
  const delTaller = numerosDeQuien([], [], 'real', { gastos: [deVerdad, ...demo], locales: [miLocal, ...locales] });
  assert.deepEqual(cuenta(delTaller), ['real', true, 1, 1]);
  assert.equal(salidasPorGastos(delTaller.gastos, rangoDelMes('2026-12')).total, 300000);
  const deLaDemo = numerosDeQuien([], [], 'demo', { gastos: [deVerdad, ...demo], locales: [miLocal, ...locales] });
  assert.deepEqual(cuenta(deLaDemo), ['demo', true, 79, 2]);
  assert.ok(deLaDemo.gastos.every((g) => g.demo) && deLaDemo.locales.every((l) => l.demo));
  assert.equal(salidasPorGastos(deLaDemo.gastos, rangoDelMes('2026-11')).insumos, 3460000, 'ni un peso de lo real en las cuentas de la demostración');
  // Quien no pasa gastos (Empleados, Historial, Indicadores) recibe las listas vacías, no un error.
  assert.deepEqual(numerosDeQuien([], [], 'real').gastos, []);
});
