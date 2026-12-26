// Las cuentas del taller de demostración (js/demo-taller.js).
//
// Lo que el plan le prometió a Joan está aquí con números (PLAN-NEGOCIO.md, «Las cuentas de la demostración nueva»:
// noviembre con $ 21.300.000 en 14 carros y 95 piezas pagadas). Si alguien cambia una fila de la tabla y la plata
// deja de dar, falla esto, antes de que el panel le muestre otra cosa al dueño de un taller.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EMPLEADOS_DEL_TALLER, PLACAS_DE_MUESTRA, carrosDelTaller } from '../js/demo-taller.js';
import { TARIFA_PIEZA, crearEmpleado } from '../js/garaje.js';
import { MODELOS, modeloQueLeToca } from '../js/modelos-catalogo.js';
import { cuentasDe, semanasDe } from '../js/plata.js';
import { etiquetaDeSemana, historial, nominaSemanal, semanaDe } from '../js/tablero.js';

// El sábado en que se hicieron los bocetos, y otros días donde las cuentas se podían torcer: el primer medio minuto
// de un lunes, un lunes antes de abrir, un martes, un domingo por la noche y un año nuevo.
const SABADO = new Date(2026, 11, 5, 10, 55);
const DIAS = [SABADO, new Date(2026, 11, 7, 0, 0, 30), new Date(2026, 11, 7, 6, 30), new Date(2026, 11, 8, 15, 0), new Date(2026, 11, 13, 20, 0), new Date(2027, 0, 1, 9, 0)];

const empleados = (ahora) => EMPLEADOS_DEL_TALLER.map((e) => crearEmpleado({ ...e, demo: true }, ahora.toISOString()));
const piezasDe = (carros) => carros.flatMap((c) => Object.entries(c.piezas).map(([id, p]) => ({ id, placa: c.placa, ...p })));

test('el taller de demostración: 34 carros y 5 empleados, todo marcado «demo» y con placas que no existen', () => {
  const carros = carrosDelTaller(SABADO);
  assert.equal(carros.length, 34);
  assert.equal(new Set(carros.map((c) => c.placa)).size, 34);
  assert.ok(carros.every((c) => c.demo && /^DEM0[0-9][0-9]$/.test(c.placa)));
  // Cada uno salió del catálogo: con línea, carrocería y medidas (si no, el visor dibujaría el sedán gris).
  assert.ok(carros.every((c) => c.marca && c.linea && c.carroceria && c.medidas));
  assert.equal(new Set(carros.map((c) => c.marca)).size, 7);
  assert.ok(new Set(carros.map((c) => c.color).filter(Boolean)).size >= 8);
  // 15 salen en 3D de verdad (las Spark, los Logan y las Captiva); el resto, con la carrocería de referencia.
  assert.equal(carros.filter((c) => modeloQueLeToca(c)).length, 15);

  const entregados = carros.filter((c) => c.entregado);
  assert.equal(entregados.length, 26);
  assert.ok(entregados.every((c) => c.cobro > 0));
  const abiertos = carros.filter((c) => !c.entregado);
  assert.equal(abiertos.length, 8);
  // Los cinco que se están haciendo ya tienen escrito lo que se le va a cobrar al cliente: son los $ 4.150.000 «Por
  // cobrar» del Panel. A los tres que nadie ha empezado todavía no se les ha puesto precio.
  assert.deepEqual(abiertos.map((c) => c.cobro), [1150000, 900000, 800000, 750000, 550000, 0, 0, 0]);

  // Ninguna pieza se perdió por el camino: son las de la tabla, una por una.
  assert.equal(piezasDe(carros).length, 185);

  assert.deepEqual(EMPLEADOS_DEL_TALLER.map((e) => e.rol), ['pintor', 'pintor', 'latonero', 'latonero', 'asistente']);
  assert.ok(EMPLEADOS_DEL_TALLER.every((e) => e.id.startsWith('demo-') && e.nombre));
});

test('cada pieza está a nombre de alguien que existe: la pintura de un pintor, la latonería de un latonero', () => {
  const rol = new Map(EMPLEADOS_DEL_TALLER.map((e) => [e.id, e.rol]));
  const piezas = piezasDe(carrosDelTaller(SABADO));
  for (const p of piezas) {
    if (!p.pintor) continue;
    assert.ok(rol.has(p.pintor), p.placa + ' ' + p.id + ': ' + p.pintor);
    assert.equal(rol.get(p.pintor), p.trabajo === 'latoneria' ? 'latonero' : 'pintor', p.placa + ' ' + p.id);
  }
  // La ayudante anota, no pinta: sale en Empleados con la nómina en cero.
  assert.equal(piezas.filter((p) => p.pintor === 'demo-luisa').length, 0);
  // Y toda pieza terminada tiene quién la cobre: en la demostración no hay plata «sin pintor».
  assert.ok(piezas.filter((p) => p.estado === 'terminada').every((p) => p.pintor));
});

test('lo que entró y lo que se pagó cada semana no depende del día en que se mire', () => {
  for (const ahora of DIAS) {
    const carros = carrosDelTaller(ahora);
    const dicho = ahora.toString();
    const serie = semanasDe({ carros, gastos: [] }, ahora, 8);
    // De la semana de hace siete a esta.
    assert.deepEqual(serie.map((s) => s.entro), [4600000, 5900000, 4100000, 5200000, 4400000, 6300000, 5400000, 2900000], dicho);
    assert.deepEqual(serie.map((s) => s.piezas), [20, 23, 12, 26, 18, 25, 26, 9], dicho);
    const entregas = historial(carros);
    const porSemana = serie.map((s) => entregas.filter((e) => new Date(e.fecha) >= s.semana.inicio && new Date(e.fecha) < s.semana.fin).length);
    assert.deepEqual(porSemana, [3, 4, 3, 3, 3, 4, 4, 2], dicho);
    // Nada antes de esas ocho semanas... y nada después de hoy.
    const siempre = cuentasDe({ carros, gastos: [] }, { inicio: new Date(0), fin: new Date(2100, 0, 1) });
    assert.equal(serie.reduce((s, x) => s + x.entro, 0), siempre.entro, dicho);
    assert.deepEqual([serie.reduce((s, x) => s + x.piezas, 0), siempre.piezas], [159, 159], dicho);
  }
});

test('ninguna fecha está en el futuro ni en desorden: entró, se pintó, se entregó', () => {
  for (const ahora of DIAS) {
    for (const c of carrosDelTaller(ahora)) {
      const dicho = c.placa + ' visto el ' + ahora.toString();
      const fechas = [c.creado, c.actualizado, c.entregado, ...Object.values(c.piezas).map((p) => p.desde)].filter(Boolean);
      assert.ok(fechas.every((f) => new Date(f).getTime() <= ahora.getTime()), dicho);
      for (const p of Object.values(c.piezas)) {
        assert.ok(p.desde >= c.creado, dicho + ': una pieza se movió antes de que el carro entrara');
        // Menor o igual: en el primer minuto de un lunes, lo de «esta semana» cae todo en las 0:00 de ese lunes.
        if (c.entregado && p.estado === 'terminada') assert.ok(p.desde <= c.entregado, dicho + ': una pieza se terminó después de entregarlo');
      }
      if (c.entregado) assert.equal(c.actualizado, c.entregado, dicho);
    }
  }
});

test('vistas en la semana del 30-nov-2026, las cuatro semanas de noviembre dan las cuentas del plan', () => {
  const carros = carrosDelTaller(SABADO);
  // Del lunes 2 al domingo 29, y el mes de calendario: dan lo mismo, porque el 1 fue domingo y el 30 no se entregó nada.
  for (const [inicio, fin] of [[new Date(2026, 10, 2), new Date(2026, 10, 30)], [new Date(2026, 10, 1), new Date(2026, 11, 1)]]) {
    const n = cuentasDe({ carros, gastos: [] }, { inicio, fin });
    assert.equal(n.entregados, 14);
    assert.equal(n.entro, 21300000);
    assert.equal(n.piezas, 95);
    assert.equal(n.nomina, 95 * TARIFA_PIEZA);
    assert.equal(n.nomina, 8550000);
  }
  // Semana por semana, como las pinta la gráfica del boceto: 5,2 + 4,4 + 6,3 + 5,4 millones.
  const serie = semanasDe({ carros, gastos: [] }, SABADO, 8);
  assert.deepEqual(serie.slice(3, 7).map((s) => s.entro), [5200000, 4400000, 6300000, 5400000]);
  assert.deepEqual(serie.slice(3, 7).map((s) => etiquetaDeSemana(s.semana)), ['2 nov al 8 nov', '9 nov al 15 nov', '16 nov al 22 nov', '23 nov al 29 nov']);
});

test('la nómina de cada semana reparte toda la plata entre los cuatro que pintan y latonean', () => {
  for (const ahora of DIAS) {
    const carros = carrosDelTaller(ahora);
    const gente = empleados(ahora);
    const esperadas = [20, 23, 12, 26, 18, 25, 26, 9];
    for (let k = 7; k >= 0; k--) {
      const nomina = nominaSemanal(carros, gente, semanaDe(ahora, -k));
      const dicho = 'hace ' + k + ' semanas, visto el ' + ahora.toString();
      assert.equal(nomina.sinPintor.length, 0, dicho);
      assert.equal(nomina.total, esperadas[7 - k] * TARIFA_PIEZA, dicho);
      // Los cinco salen en la lista; los cuatro que pintan y latonean cobran algo todas las semanas, la ayudante no.
      assert.equal(nomina.filas.length, 5, dicho);
      assert.equal(nomina.filas.filter((f) => f.total > 0).length, 4, dicho);
      assert.equal(nomina.filas.find((f) => f.empleado.id === 'demo-luisa').total, 0, dicho);
    }
  }
});

test('en el taller hay de todo para mostrar: en curso, pendientes, uno listo a medias y piezas sin pintor', () => {
  for (const ahora of DIAS) {
    const abiertos = carrosDelTaller(ahora).filter((c) => !c.entregado);
    const estados = (c) => Object.values(c.piezas).map((p) => p.estado);
    const sinEmpezar = abiertos.filter((c) => estados(c).every((e) => e === 'pendiente'));
    assert.deepEqual(sinEmpezar.map((c) => c.placa), ['DEM034', 'DEM032', 'DEM033']);
    const enCurso = abiertos.filter((c) => estados(c).some((e) => e !== 'pendiente'));
    assert.deepEqual(enCurso.map((c) => c.placa), ['DEM006', 'DEM007', 'DEM008', 'DEM003', 'DEM004']);
    // Los que ya tienen algo terminado esta semana y algo en proceso: el taller se ve andando.
    assert.ok(enCurso.filter((c) => estados(c).includes('terminada') && estados(c).includes('en-proceso')).length >= 3);
    // Piezas sin nadie, para que el aviso «sin pintor» tenga qué mostrar: en un carro en curso y en uno pendiente.
    const sinNadie = (c) => Object.values(c.piezas).filter((p) => !p.pintor).length;
    assert.ok(enCurso.some((c) => sinNadie(c) > 0));
    assert.ok(sinEmpezar.some((c) => sinNadie(c) === Object.keys(c.piezas).length));
    assert.ok(sinEmpezar.some((c) => sinNadie(c) === 0));
    // Un entregado que se fue con algo sin hacer: el Historial lo cuenta, no lo esconde.
    const conPendiente = historial(carrosDelTaller(ahora)).filter((h) => h.pendientes > 0);
    assert.deepEqual(conPendiente.map((h) => h.placa), ['DEM002']);
  }
});

test('los carros de muestra de la pestaña Vehículos son de la demostración: uno por modelo, en el taller y con color a la vista', () => {
  const carros = carrosDelTaller(SABADO);
  assert.deepEqual(PLACAS_DE_MUESTRA, ['DEM006', 'DEM007', 'DEM008']);
  const muestras = carros.filter((c) => PLACAS_DE_MUESTRA.includes(c.placa));
  assert.deepEqual(muestras.map((c) => modeloQueLeToca(c)), MODELOS);
  for (const c of muestras) {
    assert.equal(c.entregado, '', c.placa);
    // Sin color elegido: se ven con la pintura de su foto, que es como salen en las miniaturas.
    assert.equal(c.color, '', c.placa);
    const piezas = Object.entries(c.piezas);
    assert.ok(piezas.some(([, p]) => p.estado === 'en-proceso'), c.placa);
    // El 3D abre mostrando el frente y el lado izquierdo: una pieza del derecho no se vería al entrar.
    assert.ok(piezas.every(([id]) => !id.endsWith('-der')), c.placa);
  }
});
