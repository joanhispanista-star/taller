// La plata del Panel (js/plata.js): cuánto entró, cuánto salió y cuánto quedó.
//
// Es la cifra con la que el dueño decide, así que aquí van los casos en que se puede torcer: un carro entregado el
// último minuto del mes, una pieza terminada de un carro que sigue en el taller, un recibo que todavía no se paga, lo que
// la mecánica le dijo al cliente (que no es plata cobrada) y un mes en que salió más de lo que entró.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearCarro } from '../js/garaje.js';
import { crearGasto, crearLocal } from '../js/gastos.js';
import { rangoDelMes } from '../js/gastos-cuentas.js';
import { carrosDelTaller } from '../js/demo-taller.js';
import { gastosDelTaller, localesDelTaller } from '../js/demo-gastos.js';
import { pesos } from '../js/tablero.js';
import { cuentasDe, ejeDe, enQueSeFue, faltaPagar, loQueQuedo, loQueSeLee, mejorSemana, paraEstarPendiente, periodos, semanasDe, trabajosDe } from '../js/plata.js';

// El sábado de los bocetos: con la demostración cargada ese día, noviembre da las cuentas del plan.
const SABADO = new Date(2026, 11, 5, 11, 0);
const NOVIEMBRE = rangoDelMes('2026-11');
const iso = (mes, dia, hora = 10, minuto = 0) => new Date(2026, mes - 1, dia, hora, minuto).toISOString();
const deLaDemo = (ahora) => ({ carros: carrosDelTaller(ahora), gastos: gastosDelTaller(ahora).map((g) => ({ ...g.gasto, recibo: g.conRecibo ? 1 : 0 })), locales: localesDelTaller(ahora) });

const carro = (placa, datos = {}) => crearCarro({ placa, creado: iso(10, 1), ...datos }, iso(10, 1));
const terminada = (desde, mas = {}) => ({ estado: 'terminada', desde, trabajo: 'pintura', pintor: 'emp-1', ...mas });
const gasto = (datos) => crearGasto({ pagado: true, ...datos }, iso(10, 1));
const LOCAL_1 = crearLocal({ id: 'loc-1', nombre: 'Local 1', arriendo: 1800000, diaDePago: 5, creado: iso(9, 1) }, iso(9, 1));
const LOCAL_2 = crearLocal({ id: 'loc-2', nombre: 'Bodega', arriendo: 1400000, diaDePago: 10, creado: iso(9, 1) }, iso(9, 1));

test('noviembre de la demostración da las cuentas del plan: entraron 21.300.000, salieron 15.870.000, quedaron 5.430.000', () => {
  const n = cuentasDe(deLaDemo(SABADO), NOVIEMBRE);
  assert.equal(n.entro, 21300000);
  assert.equal(n.entregados, 14);
  assert.deepEqual([n.nomina, n.piezas], [8550000, 95]);
  assert.deepEqual([n.insumos, n.arriendo, n.servicios, n.otros], [3460000, 3200000, 660000, 0]);
  assert.equal(n.salio, 15870000);
  assert.equal(n.quedo, 5430000);
});

test('cada cosa cuenta el día en que pasó: la entrega, la pieza terminada y el gasto pagado', () => {
  const datos = {
    carros: [
      carro('AAA111', { cobro: 700000, entregado: iso(11, 30, 23, 59) }),
      carro('BBB222', { cobro: 900000, entregado: iso(12, 1, 0, 0) }),
      // Sigue en el taller: no ha entrado su plata, pero la pieza que ya se terminó sí se le debe a quien la pintó.
      carro('CCC333', { cobro: 500000, piezas: { capo: terminada(iso(11, 10)), techo: terminada(iso(12, 2)), baul: { estado: 'en-proceso', desde: iso(11, 11), trabajo: 'pintura', pintor: 'emp-1' } } }),
    ],
    gastos: [
      gasto({ tipo: 'insumo', que: 'pintura', valor: 100000, fecha: iso(11, 1, 0, 0) }),
      gasto({ tipo: 'insumo', que: 'lija', valor: 7000, fecha: iso(10, 31, 23, 59) }),
      gasto({ tipo: 'servicio', que: 'luz', valor: 200000, fecha: iso(11, 20), mes: '2026-11', pagado: false }),
      gasto({ tipo: 'otro', detalle: 'Arreglo del compresor', valor: 30000, fecha: iso(11, 15) }),
    ],
  };
  const n = cuentasDe(datos, NOVIEMBRE);
  assert.deepEqual([n.entro, n.entregados], [700000, 1]);
  assert.deepEqual([n.nomina, n.piezas], [90000, 1]);
  assert.deepEqual([n.insumos, n.servicios, n.otros], [100000, 0, 30000], 'la luz sin pagar no ha salido de la caja');
  assert.equal(n.salio, 220000);
  assert.equal(n.quedo, 480000);
});

test('toda pieza terminada se resta: la de latonería, la de interior y la que nadie ha dicho quién hizo', () => {
  const cuando = iso(11, 10);
  const piezas = { capo: terminada(cuando), techo: terminada(cuando, { trabajo: 'latoneria' }), 'baul-int': terminada(cuando), 'bomper-del': terminada(cuando, { pintor: '' }) };
  const n = cuentasDe({ carros: [carro('AAA111', { piezas })], gastos: [] }, NOVIEMBRE);
  assert.deepEqual([n.piezas, n.nomina], [4, 360000]);
});

test('lo que la mecánica le dijo al cliente no es plata cobrada: solo cuenta el cobro', () => {
  const mecanica = { trabajos: [{ id: 'pastillas-del', nombre: 'Cambio de pastillas delanteras' }], valor: 280000, dicho: 'cambiarle las pastillas' };
  const enElTaller = carro('AAA111', { mecanica });
  const entregado = carro('BBB222', { mecanica, cobro: 450000, entregado: iso(11, 12) });
  assert.equal(cuentasDe({ carros: [enElTaller], gastos: [] }, NOVIEMBRE).entro, 0);
  const n = cuentasDe({ carros: [enElTaller, entregado], gastos: [] }, NOVIEMBRE);
  assert.equal(n.entro, 450000);
  // Cuánto gana el mecánico no se sabe: la cuenta dice cuántos de esos carros llevaron mecánica, y la pantalla lo avisa.
  assert.equal(n.conMecanica, 1);
  // Entró por mecánica pero nadie dijo qué se le hizo: no hay trabajo de mecánico que avisar.
  const sinTrabajos = carro('CCC333', { mecanica: { trabajos: [], dicho: 'suena raro' }, cobro: 90000, entregado: iso(11, 12) });
  assert.equal(cuentasDe({ carros: [sinTrabajos], gastos: [] }, NOVIEMBRE).conMecanica, 0);
});

test('sin nada guardado todo da cero, sin fallar', () => {
  const n = cuentasDe({ carros: [], gastos: [] }, NOVIEMBRE);
  assert.deepEqual([n.entro, n.salio, n.quedo, n.entregados, n.piezas], [0, 0, 0, 0, 0]);
});

test('los tres períodos: esta semana, este mes y el pasado, con su nombre', () => {
  const [semana, mes, pasado] = periodos(SABADO);
  assert.deepEqual([semana.boton, mes.boton, pasado.boton], ['Esta semana', 'Diciembre', 'Noviembre']);
  assert.deepEqual([semana.enCurso, mes.enCurso, pasado.enCurso], [true, true, false]);
  assert.deepEqual([semana.rango.inicio, semana.rango.fin], [new Date(2026, 10, 30), new Date(2026, 11, 7)]);
  assert.deepEqual([mes.rango.inicio, mes.rango.fin], [new Date(2026, 11, 1), new Date(2027, 0, 1)]);
  assert.deepEqual([pasado.rango.inicio, pasado.rango.fin], [new Date(2026, 10, 1), new Date(2026, 11, 1)]);
  // En enero, el mes pasado es diciembre del año anterior.
  const enEnero = periodos(new Date(2027, 0, 2, 9, 0));
  assert.deepEqual(enEnero.map((p) => p.boton), ['Esta semana', 'Enero', 'Diciembre']);
  assert.deepEqual(enEnero[2].rango.inicio, new Date(2026, 11, 1));
});

test('semana por semana: ocho, la última es esta, y las cuatro de noviembre son las del boceto', () => {
  const semanas = semanasDe(deLaDemo(SABADO), SABADO);
  assert.deepEqual(semanas.map((s) => s.corta), ['12-oct', '19-oct', '26-oct', '2-nov', '9-nov', '16-nov', '23-nov', 'esta']);
  assert.deepEqual(semanas.map((s) => s.esta), [false, false, false, false, false, false, false, true]);
  assert.deepEqual(semanas.slice(3, 7).map((s) => s.entro), [5200000, 4400000, 6300000, 5400000]);
  assert.equal(mejorSemana(semanas).corta, '16-nov');
  // Cada una es la misma cuenta del mes, partida: la del 2-nov lleva el arriendo de los dos locales.
  assert.equal(semanas[3].arriendo, 1800000);
  assert.equal(semanas[4].arriendo, 1400000);
  for (const s of semanas) assert.equal(s.quedo, s.entro - s.salio, s.corta);
  assert.equal(mejorSemana(semanasDe({ carros: [], gastos: [] }, SABADO)), null, 'sin plata no hay mejor semana');
});

test('las rayas de la gráfica: números redondos, pocas, y con aire encima de la barra más alta', () => {
  const con = (mayor, menor = 0) => ejeDe([{ entro: mayor, salio: menor }, { entro: 0, salio: 0 }]);
  const M = 1000000;
  assert.deepEqual(con(6.3 * M).marcas, [0, 2 * M, 4 * M, 6 * M]);
  assert.deepEqual(con(12 * M).marcas, [0, 5 * M, 10 * M]);
  assert.deepEqual(con(1.5 * M).marcas, [0, 0.5 * M, M, 1.5 * M]);
  assert.deepEqual(con(58000).marcas, [0, 20000, 40000]);
  // Manda la barra más alta, sea de lo que entró o de lo que salió.
  assert.deepEqual(con(0, 3 * M).marcas, [0, M, 2 * M, 3 * M]);
  // Del taller más chiquito al más grande: entre dos y cuatro rayas por encima del cero, y ninguna barra toca el techo.
  for (let mayor = 1000; mayor < 900 * M; mayor = Math.round(mayor * 1.07)) {
    const { tope, marcas } = con(mayor);
    assert.ok(marcas.length >= 3 && marcas.length <= 5, mayor + ': ' + marcas);
    assert.ok(marcas[marcas.length - 1] <= mayor && tope > mayor, mayor + ' con el techo en ' + tope);
  }
  // Sin plata no hay nada que medir: solo el piso, y nadie divide por cero.
  assert.deepEqual(con(0), { tope: 1, marcas: [0] });
});

test('lo que se lee de una semana: lo que entró, lo que salió y, si faltó, por qué', () => {
  const datos = {
    carros: [carro('AAA111', { cobro: 2000000, entregado: iso(11, 4) }), carro('BBB222', { cobro: 900000, entregado: iso(11, 11) })],
    gastos: [
      gasto({ tipo: 'arriendo', local: 'loc-1', valor: 1800000, fecha: iso(11, 5), mes: '2026-11' }),
      gasto({ tipo: 'arriendo', local: 'loc-2', valor: 1400000, fecha: iso(11, 6), mes: '2026-11' }),
      gasto({ tipo: 'insumo', que: 'pintura', valor: 1000000, fecha: iso(11, 11) }),
      gasto({ tipo: 'insumo', que: 'pintura', valor: 50000, fecha: iso(11, 18) }),
    ],
    locales: [LOCAL_1, LOCAL_2],
  };
  const semanas = semanasDe(datos, new Date(2026, 10, 20, 9, 0));
  const lee = (corta) => loQueSeLee(semanas.find((s) => s.corta === corta), datos);
  assert.deepEqual(lee('2-nov'), {
    titulo: 'Semana del 2 nov al 8 nov',
    entro: '$ 2.000.000',
    salio: '$ 3.200.000',
    queda: 'faltaron $ 1.200.000',
    porque: 'se pagó el arriendo de los dos locales',
  });
  // Sin el arriendo también habría faltado (o no hubo arriendo): no se inventa una razón.
  assert.equal(lee('9-nov').queda, 'faltaron $ 100.000');
  assert.equal(lee('9-nov').porque, '');
  assert.equal(lee('esta').titulo, 'Esta semana');
  assert.equal(lee('esta').queda, 'faltaron $ 50.000');
  assert.equal(lee('26-oct').queda, 'sin movimiento');

  // Con un solo local, por su nombre.
  const solo = { ...datos, gastos: datos.gastos.filter((g) => g.local !== 'loc-2'), carros: [carro('AAA111', { cobro: 1000000, entregado: iso(11, 4) })] };
  const deUno = semanasDe(solo, new Date(2026, 10, 20, 9, 0)).find((s) => s.corta === '2-nov');
  assert.equal(loQueSeLee(deUno, solo).porque, 'se pagó el arriendo de Local 1');
});

test('lo que quedó, dicho con palabras: ganancia, pérdida, y un mes que no ha terminado', () => {
  const [semana, diciembre, noviembre] = periodos(SABADO);
  const demo = deLaDemo(SABADO);
  assert.deepEqual(loQueQuedo(cuentasDe(demo, noviembre.rango), noviembre), {
    titulo: 'Ganancia de noviembre: lo que te quedó',
    valor: '$ 5.430.000',
    detalle: 'De cada $ 100 que entraron te quedaron $ 25.',
    falta: false,
  });
  // Lo que va corrido no es el mes: se dice, y se dice cuánto falta por pagar todavía.
  const vaCorrido = loQueQuedo({ entro: 2900000, salio: 1000000, quedo: 1900000 }, diciembre, { porPagar: 1496000 });
  assert.equal(vaCorrido.titulo, 'Ganancia de diciembre, hasta hoy');
  assert.equal(vaCorrido.detalle, 'De cada $ 100 que entraron te quedaron $ 66. Falta pagar $ 1.496.000 que todavía no está restado.');
  assert.equal(loQueQuedo({ entro: 10, salio: 5, quedo: 5 }, semana).titulo, 'Ganancia de esta semana, hasta hoy');

  const mal = loQueQuedo({ entro: 1000000, salio: 1700000, quedo: -700000 }, noviembre);
  assert.deepEqual([mal.titulo, mal.valor, mal.detalle, mal.falta], ['Noviembre: salió más de lo que entró', '-$ 700.000', 'Es lo que faltó para quedar a ras.', true]);
  // El mes va corriendo: todavía puede alcanzar, y lo que falta por pagar lo aleja.
  const vaMal = loQueQuedo({ entro: 2900000, salio: 3716000, quedo: -816000 }, diciembre, { porPagar: 1400000 });
  assert.deepEqual([vaMal.titulo, vaMal.detalle], ['Diciembre, hasta hoy: salió más de lo que entró', 'Es lo que falta para quedar a ras. Falta pagar $ 1.400.000 que todavía no está restado.']);
  const sinEntrar = loQueQuedo({ entro: 0, salio: 1700000, quedo: -1700000 }, diciembre);
  assert.deepEqual([sinEntrar.titulo, sinEntrar.valor, sinEntrar.detalle, sinEntrar.falta], ['Diciembre, hasta hoy: salió más de lo que entró', '-$ 1.700.000', 'Todavía no se ha entregado ningún carro con su cobro.', true]);
  const aRas = loQueQuedo({ entro: 100, salio: 100, quedo: 0 }, noviembre);
  assert.deepEqual([aRas.valor, aRas.detalle, aRas.falta], ['$ 0', 'Salió lo mismo que entró.', false]);
  const nada = loQueQuedo({ entro: 0, salio: 0, quedo: 0 }, noviembre);
  assert.deepEqual([nada.valor, nada.detalle, nada.falta], ['$ 0', 'No hay carros entregados ni gastos en noviembre.', false]);
  // Una ganancia de menos de un peso por cada cien no se dice «te quedaron $ 0».
  assert.equal(loQueQuedo({ entro: 1000000, salio: 998000, quedo: 2000 }, noviembre).detalle, 'De cada $ 100 que entraron te quedó menos de $ 1.');
  assert.equal(loQueQuedo({ entro: 1000, salio: 988, quedo: 12 }, noviembre).detalle, 'De cada $ 100 que entraron te quedó $ 1.');
  // Y si salió algo, por poquito que sea, no se dice que quedó todo.
  assert.equal(loQueQuedo({ entro: 220000000, salio: 180000, quedo: 219820000 }, noviembre).detalle, 'De cada $ 100 que entraron te quedaron más de $ 99.');
  assert.equal(loQueQuedo({ entro: 1000, salio: 0, quedo: 1000 }, noviembre).detalle, 'De cada $ 100 que entraron te quedaron $ 100.');
});

test('un carro entregado sin cobro: no se dice que no hubo entregas, y en un mes que ya pasó no se dice «todavía»', () => {
  const [, diciembre, noviembre] = periodos(SABADO);
  const sinCobro = { entro: 0, salio: 0, quedo: 0, entregados: 1 };
  assert.equal(loQueQuedo(sinCobro, diciembre).detalle, 'Todavía no se ha entregado ningún carro con su cobro.');
  assert.equal(loQueQuedo(sinCobro, noviembre).detalle, 'No se entregó ningún carro con su cobro.');
  assert.equal(loQueQuedo({ ...sinCobro, salio: 90000, quedo: -90000 }, noviembre).detalle, 'No se entregó ningún carro con su cobro.');
});

test('en qué se fue la plata: cada parte con su tajada, y juntas dan todo lo que salió', () => {
  const demo = deLaDemo(SABADO);
  const n = cuentasDe(demo, NOVIEMBRE);
  const filas = enQueSeFue(demo, NOVIEMBRE, n);
  assert.deepEqual(filas.map((f) => [f.nombre, f.detalle, f.valor]), [
    ['Pago a pintores y latoneros', '95 piezas', 8550000],
    ['Insumos', 'pintura, barniz, thinner… 31 compras', 3460000],
    ['Arriendo', 'los dos locales', 3200000],
    ['Servicios', 'luz, agua e internet', 660000],
  ]);
  assert.equal(filas.reduce((s, f) => s + f.valor, 0), n.salio);
  assert.ok(Math.abs(filas.reduce((s, f) => s + f.parte, 0) - 1) < 1e-9);
  assert.equal(Math.round(filas[0].parte * 100), 54);
});

test('en qué se fue la plata: lo que nadie ha anotado se dice, y los otros gastos solo salen si hay', () => {
  const datos = {
    carros: [carro('AAA111', { piezas: { capo: terminada(iso(11, 10)) } })],
    gastos: [gasto({ tipo: 'insumo', que: 'lija', valor: 40000, fecha: iso(11, 3) }), gasto({ tipo: 'otro', detalle: 'Arreglo del compresor', valor: 180000, fecha: iso(11, 3) }), gasto({ tipo: 'arriendo', local: 'loc-2', valor: 1400000, fecha: iso(11, 3), mes: '2026-11' })],
    locales: [LOCAL_1, LOCAL_2],
  };
  assert.deepEqual(enQueSeFue(datos, NOVIEMBRE, cuentasDe(datos, NOVIEMBRE)).map((f) => [f.nombre, f.detalle, f.valor]), [
    ['Pago a pintores y latoneros', '1 pieza', 90000],
    ['Insumos', 'lija · 1 compra', 40000],
    ['Arriendo', 'Bodega', 1400000],
    ['Servicios', 'nada anotado', 0],
    ['Otros gastos', '1 compra', 180000],
  ]);
  const vacio = enQueSeFue({ carros: [], gastos: [], locales: [] }, NOVIEMBRE, cuentasDe({ carros: [], gastos: [] }, NOVIEMBRE));
  assert.deepEqual(vacio.map((f) => [f.detalle, f.parte]), [['ninguna pieza terminada', 0], ['nada anotado', 0], ['nada anotado', 0], ['nada anotado', 0]]);
});

test('los trabajos: los hechos son los del período; en curso y pendientes, los de ahora', () => {
  const demo = deLaDemo(SABADO);
  assert.deepEqual(trabajosDe(demo.carros, NOVIEMBRE), { hechos: 14, enCurso: 5, pendientes: 3 });
});

test('para estar pendiente: lo que falta por cobrar, por pagar y por anotar', () => {
  const ahora = new Date(2026, 10, 8, 9, 0);
  const datos = {
    carros: [
      carro('AAA111', { cobro: 700000, piezas: { capo: terminada(iso(11, 2)) } }),
      carro('BBB222', { cobro: 450000 }),
      carro('CCC333'),
      carro('DDD444', { entregado: iso(11, 3) }),
      carro('EEE555', { cobro: 300000, entregado: iso(11, 3), piezas: { techo: terminada(iso(11, 2), { pintor: '' }) } }),
    ],
    gastos: [
      gasto({ tipo: 'servicio', que: 'agua', valor: 96000, fecha: iso(11, 9), mes: '2026-11', pagado: false, local: 'loc-2' }),
      gasto({ tipo: 'insumo', que: 'lija', detalle: 'caja de 400', valor: 58000, fecha: iso(11, 4) }),
      gasto({ tipo: 'insumo', que: 'pintura', valor: 90000, fecha: iso(11, 4), recibo: 7 }),
    ],
    locales: [LOCAL_1, LOCAL_2],
    empleados: [{ id: 'emp-1' }],
  };
  assert.deepEqual(paraEstarPendiente(datos, ahora), [
    { id: 'cobrar', titulo: 'Por cobrar', texto: '2 carros en el taller · otro sin su cobro anotado', valor: 1150000, enlace: 'garaje.html' },
    { id: 'sin-cobro', titulo: 'Entregado sin cobro anotado', texto: 'DDD444. Esa plata no está en lo que entró.', valor: 0, enlace: 'index.html?placa=DDD444' },
    { id: 'pagar', titulo: 'Arriendo · Local 1', texto: 'Venció el jue 5-nov · hace 3 días', valor: 1800000, enlace: 'gastos.html?p=fijos' },
    { id: 'pagar', titulo: 'Agua · Bodega', texto: 'Vence el lun 9-nov · falta 1 día', valor: 96000, enlace: 'gastos.html?p=fijos' },
    { id: 'pagar', titulo: 'Arriendo · Bodega', texto: 'Vence el mar 10-nov · faltan 2 días', valor: 1400000, enlace: 'gastos.html?p=fijos' },
    { id: 'sin-recibo', titulo: 'Un gasto sin recibo', texto: 'Lija · caja de 400, mié 4-nov', valor: 58000, enlace: 'gastos.html' },
    { id: 'sin-pintor', titulo: 'Una pieza terminada sin pintor', texto: 'Está restada, pero no le sale a nadie en Empleados.', valor: 90000, enlace: 'tablero.html?p=empleados' },
  ]);
});

test('para estar pendiente: varios de lo mismo van en un solo renglón, y sin nada pendiente la lista sale vacía', () => {
  const ahora = new Date(2026, 10, 8, 9, 0);
  const datos = {
    carros: [
      carro('DDD444', { entregado: iso(11, 3) }),
      carro('EEE555', { entregado: iso(11, 3) }),
      carro('FFF666', { cobro: 500000 }),
      carro('GGG777'),
      carro('HHH888'),
      carro('III999', { cobro: 200000, entregado: iso(11, 3), piezas: { techo: terminada(iso(11, 2), { pintor: '' }), capo: terminada(iso(11, 2), { pintor: '' }) } }),
    ],
    gastos: [gasto({ tipo: 'insumo', que: 'lija', valor: 58000, fecha: iso(11, 4) }), gasto({ tipo: 'insumo', que: 'barniz', valor: 90000, fecha: iso(11, 4) })],
    locales: [],
    empleados: [],
  };
  assert.deepEqual(paraEstarPendiente(datos, ahora).map((x) => [x.titulo, x.texto, x.valor, x.enlace]), [
    ['Por cobrar', '1 carro en el taller · otros 2 sin su cobro anotado', 500000, 'garaje.html'],
    ['2 entregados sin cobro anotado', 'DDD444 y EEE555. Esa plata no está en lo que entró.', 0, 'tablero.html?p=historial'],
    ['2 gastos sin recibo', 'Lija y barniz.', 148000, 'gastos.html'],
    ['2 piezas terminadas sin pintor', 'Están restadas, pero no le salen a nadie en Empleados.', 180000, 'tablero.html?p=empleados'],
  ]);
  // Un taller que solo anota el cobro al entregar no ve un «por cobrar» en cero.
  assert.deepEqual(paraEstarPendiente({ carros: [carro('GGG777')], gastos: [], locales: [], empleados: [] }, ahora), []);
  const muchos = ['A', 'B', 'C', 'D', 'E'].map((x) => carro(x + 'AA111', { entregado: iso(11, 3) }));
  assert.equal(paraEstarPendiente({ carros: muchos, gastos: [], locales: [], empleados: [] }, ahora)[0].texto, 'AAA111, BAA111, CAA111 y 2 más. Esa plata no está en lo que entró.');
});

// Un taller que solo hace mecánica, o que anota el cobro al entregar, leía «$ 0» y «no hay nada pendiente» con los carros
// listos en la puerta (25-dic-2026). La pantalla de la mecánica todavía no tiene dónde entregar: el aviso dice por dónde.
test('para estar pendiente: los carros a los que les falta la entrega y el cobro, y dónde se anota', () => {
  const ahora = new Date(2026, 11, 30, 15, 0);
  const mecanica = { trabajos: [{ id: 'pastillas-del', nombre: 'Cambio de pastillas delanteras' }], valor: 280000, dicho: 'cambiarle las pastillas' };
  const piezas = { capo: terminada(iso(12, 20)) };
  const con = (...carros) => paraEstarPendiente({ carros, gastos: [], locales: [], empleados: [{ id: 'emp-1' }] }, ahora);

  assert.deepEqual(con(carro('AAA111', { mecanica })), [
    {
      id: 'mecanica',
      titulo: 'Un carro de mecánica sin entregar',
      texto: 'AAA111. Cuando lo entregues, toca aquí: arriba a la derecha anotas el cobro y lo marcas entregado. Sin eso su plata no cuenta.',
      valor: 0,
      enlace: 'index.html?placa=AAA111',
    },
  ]);
  assert.deepEqual(con(...['A', 'B', 'C', 'D', 'E'].map((x) => carro(x + 'AA111', { mecanica }))), [
    {
      id: 'mecanica',
      titulo: '5 carros de mecánica sin entregar',
      texto: 'AAA111, BAA111, CAA111 y 2 más. Cuando entregues uno, ábrelo y toca «¿También lleva latonería o pintura?»: arriba a la derecha anotas el cobro y lo marcas entregado. Sin eso su plata no cuenta.',
      valor: 0,
      enlace: 'garaje.html',
    },
  ]);
  assert.deepEqual(con(carro('DDD444', { piezas })), [
    {
      id: 'terminados',
      titulo: 'Un carro terminado sin entregar',
      texto: 'DDD444. Cuando lo entregues, toca aquí: arriba a la derecha anotas el cobro y lo marcas entregado. Sin eso su plata no cuenta.',
      valor: 0,
      enlace: 'index.html?placa=DDD444',
    },
  ]);
  assert.deepEqual(con(carro('DDD444', { piezas }), carro('EEE555', { piezas })).map((x) => [x.titulo, x.texto, x.enlace]), [
    ['2 carros terminados sin entregar', 'DDD444 y EEE555. Cuando entregues uno, ábrelo: arriba a la derecha anotas el cobro y lo marcas entregado. Sin eso su plata no cuenta.', 'garaje.html'],
  ]);

  // El botón que nombra el aviso es el que se lee en la mecánica de un carro sin piezas de pintura.
  assert.ok(readFileSync(new URL('../js/mecanica/pantalla.js', import.meta.url), 'utf8').includes(": '¿También lleva latonería o pintura?'"), 'cambió el botón de mecanica.html: hay que cambiar AL_3D en js/plata.js');

  // Los que se nombran son los que llevan más tiempo, en el mismo orden de Trabajos: el registro los entrega al revés.
  const entro = (placa, dia) => carro(placa, { mecanica, creado: iso(12, dia) });
  assert.match(con(entro('NUEVO1', 29), entro('MEDIO2', 20), entro('VIEJO3', 2))[0].texto, /^VIEJO3, MEDIO2 y NUEVO1\. /);
  assert.match(con(entro('NUEVO1', 29), entro('NUEVO2', 28), entro('MEDIO3', 20), entro('MEDIO4', 19), entro('VIEJO5', 2))[0].texto, /^VIEJO5, MEDIO4, MEDIO3 y 2 más\. /);

  // Cada carro sale una sola vez, y solo si le falta eso.
  const ids = (...carros) => con(...carros).map((x) => x.id);
  assert.deepEqual(ids(carro('AAA111', { mecanica, cobro: 300000 }), carro('DDD444', { piezas, cobro: 500000 })), ['cobrar'], 'con el cobro escrito ya están en lo que falta por cobrar');
  assert.deepEqual(ids(carro('AAA111', { mecanica, piezas })), ['terminados'], 'con piezas de pintura es de los de siempre: su fila abre el 3D');
  assert.deepEqual(ids(carro('AAA111', { mecanica, piezas: { capo: { estado: 'en-proceso', desde: iso(12, 20), trabajo: 'pintura', pintor: 'emp-1' } } })), []);
  assert.deepEqual(ids(carro('AAA111', { mecanica: {} })), [], 'nadie ha dicho qué se le hace: eso lo dice su fila en Trabajos');
  assert.deepEqual(ids(carro('AAA111', { mecanica, entregado: iso(12, 29) })), ['sin-cobro']);
  assert.deepEqual(ids(carro('AAA111', { mecanica, entregado: iso(12, 29), cobro: 300000 })), []);
});

test('para estar pendiente: a quien ya no está en Empleados no se le paga, y lo de hace meses no se saca a relucir', () => {
  const ahora = new Date(2026, 11, 5, 11, 0);
  const suPieza = carro('AAA111', { cobro: 300000, entregado: iso(12, 2), piezas: { capo: terminada(iso(12, 1), { pintor: 'emp-borrado' }) } });
  assert.deepEqual(paraEstarPendiente({ carros: [suPieza], gastos: [], locales: [], empleados: [{ id: 'emp-1' }] }, ahora).map((x) => x.id), ['sin-pintor']);
  // El Panel muestra el mes pasado y ocho semanas: lo que falta por anotar de antes ya no cambia nada de lo que se ve.
  const viejo = {
    carros: [carro('BBB222', { entregado: iso(9, 20), piezas: { capo: terminada(iso(9, 18), { pintor: '' }) } })],
    gastos: [gasto({ tipo: 'insumo', que: 'lija', valor: 58000, fecha: iso(9, 20) })],
    locales: [],
    empleados: [],
  };
  assert.deepEqual(paraEstarPendiente(viejo, ahora), []);
  // El recibo del arriendo o de un servicio se guarda en la otra parte de Gastos.
  const fijo = { carros: [], gastos: [gasto({ tipo: 'servicio', que: 'luz', valor: 312000, fecha: iso(12, 3), mes: '2026-12' })], locales: [], empleados: [] };
  assert.deepEqual(paraEstarPendiente(fijo, ahora), [{ id: 'sin-recibo', titulo: 'Un gasto sin recibo', texto: 'Luz, jue 3-dic', valor: 312000, enlace: 'gastos.html?p=fijos' }]);
});

test('lo que falta pagar en el período: lo que vence antes de que termine, y lo que ya se venció', () => {
  const ahora = new Date(2026, 11, 5, 11, 0);
  const [semana, mes, pasado] = periodos(ahora);
  const datos = {
    carros: [],
    gastos: [
      gasto({ tipo: 'servicio', que: 'agua', valor: 96000, fecha: iso(12, 6), mes: '2026-12', pagado: false }),
      gasto({ tipo: 'servicio', que: 'luz', valor: 300000, fecha: iso(11, 28), mes: '2026-11', pagado: false }),
      gasto({ tipo: 'servicio', que: 'gas', valor: 40000, fecha: iso(1, 4 + 365), mes: '2027-01', pagado: false }),
    ],
    locales: [LOCAL_2],
  };
  assert.equal(faltaPagar(datos, semana, ahora), 396000, 'el agua de mañana y la luz vencida');
  assert.equal(faltaPagar(datos, mes, ahora), 1796000, 'y el arriendo del 10');
  assert.equal(faltaPagar(datos, pasado, ahora), 0, 'un mes cerrado ya no espera nada');
});

test('la plata se escribe como en el resto de la app', () => {
  // `pesos` pone el menos antes del signo: -$ 700.000. Si cambiara, cambiarían el Historial y el Panel a la vez.
  assert.equal(pesos(-700000), '-$ 700.000');
});
