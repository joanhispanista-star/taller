// Para cuándo queda el carro, sacado de lo dictado. La regla de toda la parte de mecánica: no se adivina. Si la hora
// se puede leer de dos maneras, sale sin fecha y con las dos opciones para que el mecánico toque una; si se calculó
// («se demora hora y media»), sale marcada para que la confirme.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fichas } from '../js/mecanica/palabras.js';
import { leerEntrega } from '../js/mecanica/entrega.js';

// Lunes 28 de diciembre de 2026, 9:00 de la mañana, hora del teléfono.
const LUNES = new Date(2026, 11, 28, 9, 0);
const leer = (texto, ahora = LUNES) => leerEntrega(fichas(texto), ahora, texto);
const dos = (n) => String(n).padStart(2, '0');
const corta = (d) => d && `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())} ${dos(d.getHours())}:${dos(d.getMinutes())}`;
const cuando = (texto, ahora) => corta(leer(texto, ahora)?.cuando);

test('la hora de hoy, dicha de todas las maneras', () => {
  for (const [dicho, hora] of [
    ['para las cinco', '17:00'],
    ['para las 5', '17:00'],
    ['queda a las cinco de la tarde', '17:00'],
    ['a las 5 p. m.', '17:00'],
    ['a las 5pm', '17:00'],
    ['a las 5:30', '17:30'],
    ['a las 5:00 de la tarde', '17:00'],
    ['para las cinco y media', '17:30'],
    ['para las cinco y cuarto', '17:15'],
    ['para las tres y veinte', '15:20'],
    ['para un cuarto para las cinco', '16:45'],
    ['a las 17:00', '17:00'],
    ['a las diez', '10:00'],
    ['a las 11 de la mañana', '11:00'],
    ['a la una', '13:00'],
    ['al mediodía', '12:00'],
    ['antes del medio día', '12:00'],
    ['antes de las seis', '18:00'],
    ['queda listo tipo cuatro de la tarde', '16:00'],
    ['a las 4 en punto', '16:00'],
    ['hoy a las cuatro', '16:00'],
    ['a las siete de la noche', '19:00'],
  ]) {
    const e = leer(dicho);
    assert.equal(corta(e?.cuando), '2026-12-28 ' + hora, dicho);
    assert.equal(e.conHora, true, dicho);
    assert.equal(e.calculada, false, dicho);
  }
});

test('mañana, pasado mañana, un día de la semana y una fecha, con su hora', () => {
  for (const [dicho, fecha] of [
    ['para mañana a las diez', '2026-12-29 10:00'],
    ['mañana a las tres', '2026-12-29 15:00'],
    ['mañana a las diez de la mañana', '2026-12-29 10:00'],
    ['a las diez de la mañana de mañana', '2026-12-29 10:00'],
    ['pasado mañana a las tres de la tarde', '2026-12-30 15:00'],
    ['el miércoles a las 4', '2026-12-30 16:00'],
    ['el viernes al mediodía', '2027-01-01 12:00'],
    ['el 30 de diciembre a las 9', '2026-12-30 09:00'],
    ['para el 5 de enero a las 9', '2027-01-05 09:00'],
  ]) assert.equal(cuando(dicho), fecha, dicho);
});

test('«a las diez de la mañana» es hoy: esa mañana no es el día de mañana', () => {
  assert.equal(cuando('a las diez de la mañana'), '2026-12-28 10:00');
});

test('un día sin hora sale con el día y avisa que falta la hora', () => {
  for (const [dicho, dia] of [
    ['se lo entrego mañana', '2026-12-29'],
    ['para el viernes', '2027-01-01'],
    ['el lunes que viene', '2027-01-04'],
    ['en dos días', '2026-12-30'],
    ['en una semana', '2027-01-04'],
    ['mañana por la tarde', '2026-12-29'],
    ['para el 30', '2026-12-30'],
    ['para el 5', '2027-01-05'],
  ]) {
    const e = leer(dicho);
    assert.equal(corta(e?.cuando)?.slice(0, 10), dia, dicho);
    assert.equal(e.conHora, false, dicho);
  }
});

test('«en ocho días» es una semana, y «en quince días» son dos: así se cuenta en Colombia', () => {
  assert.equal(cuando('en ocho días').slice(0, 10), '2027-01-04');
  assert.equal(cuando('en quince días').slice(0, 10), '2027-01-11');
  // Pero con otro número son esos días.
  assert.equal(cuando('en diez días').slice(0, 10), '2027-01-07');
});

test('lo que se demora se vuelve una hora, marcada como calculada, a los siguientes cinco minutos', () => {
  for (const [dicho, hora, minutos] of [
    ['se demora dos horas', '11:00', 120],
    ['en hora y media', '10:30', 90],
    ['en una hora y media', '10:30', 90],
    ['dos horas y media', '11:30', 150],
    ['en media hora está', '09:30', 30],
    ['me demoro 45 minutos', '09:45', 45],
    ['en una hora', '10:00', 60],
    ['en tres horas y cuarto', '12:15', 195],
  ]) {
    const e = leer(dicho);
    assert.equal(corta(e?.cuando), '2026-12-28 ' + hora, dicho);
    assert.equal(e.calculada, true, dicho);
    assert.equal(e.demora, minutos, dicho);
  }
  assert.equal(cuando('en media hora', new Date(2026, 11, 28, 9, 2)), '2026-12-28 09:35');
});

test('si dice las dos cosas, manda la hora prometida y la demora queda anotada', () => {
  const e = leer('se demora dos horas, queda para las cinco de la tarde');
  assert.equal(corta(e.cuando), '2026-12-28 17:00');
  assert.equal(e.demora, 120);
  assert.equal(e.calculada, false);
});

test('si la hora se puede leer de dos maneras, no se escoge: salen las opciones', () => {
  // Son las 3 de la tarde y dice «para las ocho»: ¿hoy de noche o mañana temprano?
  const e = leer('para las ocho', new Date(2026, 11, 28, 15, 0));
  assert.equal(e.cuando, null);
  assert.deepEqual(e.opciones.map(corta), ['2026-12-28 20:00', '2026-12-29 08:00']);
  // Ya pasaron las cinco: tiene que ser otro día, pero lo dice él.
  const tarde = leer('para las cinco', new Date(2026, 11, 28, 18, 0));
  assert.equal(tarde.cuando, null);
  assert.deepEqual(tarde.opciones.map(corta), ['2026-12-29 17:00']);
  // Hoy es lunes: ¿«el lunes» es hoy o el otro?
  const lunes = leer('el lunes a las tres');
  assert.equal(lunes.cuando, null);
  assert.deepEqual(lunes.opciones.map(corta), ['2026-12-28 15:00', '2027-01-04 15:00']);
});

test('una hora que ya pasó y venía completa no se corre sola para otro día', () => {
  const e = leer('para las ocho de la mañana');
  assert.equal(e.cuando, null);
  assert.deepEqual(e.opciones.map(corta), ['2026-12-29 08:00']);
});

test('lo que se cuenta no es una hora: las dos ruedas, las cuatro llantas, los dos lados', () => {
  for (const dicho of [
    'cambiar las pastillas a las dos ruedas de adelante',
    'alineación a las cuatro llantas',
    'cambiarle las 4 bujías',
    'cambiar los bujes a las dos tijeras',
    'cambiar pastillas y discos, doscientos ochenta mil',
    'el carro tiene 80 mil kilómetros',
    'garantía de tres meses',
  ]) assert.equal(leer(dicho), null, dicho);
});

test('de varias horas o varios días, el de la entrega', () => {
  assert.equal(cuando('lo recibí a las ocho, se lo entrego a las cinco'), '2026-12-28 17:00');
  assert.equal(cuando('para el viernes, mañana no puedo').slice(0, 10), '2027-01-01');
  assert.equal(cuando('el 30 se lo entrego').slice(0, 10), '2026-12-30');
});

test('«medio día» de trabajo no es el mediodía: se muestra lo que dijo y se pide la hora', () => {
  for (const [dicho, usado] of [
    ['se demora medio día', 'demora medio día'],
    ['se demora todo el día', 'demora todo el día'],
    ['eso toma medio día', 'toma medio día'],
  ]) {
    const e = leer(dicho);
    assert.equal(e?.cuando, null, dicho);
    assert.deepEqual(e.opciones, [], dicho);
    assert.equal(e.conHora, false, dicho);
    assert.equal(e.dicho, usado, dicho);
  }
  assert.equal(cuando('queda al medio día'), '2026-12-28 12:00');
});

test('una semana, un fin de mes o «unos días» no son un día: se muestra lo que dijo y se pregunta', () => {
  for (const dicho of [
    'para la próxima semana', 'para la otra semana', 'la otra semana', 'para la semana que viene', 'para la semana entrante', 'esta semana', 'para el fin de semana', 'este fin de semana',
    'para fin de mes', 'a fin de mes', 'para fin de año', 'en unos días', 'en un par de días',
  ]) {
    const e = leer(dicho);
    assert.equal(e?.cuando, null, dicho);
    assert.equal(e.sinDia, true, dicho);
    assert.deepEqual(e.opciones, [], dicho);
    assert.equal(e.dicho, dicho);
  }
  // Con el día dicho, ya no hay qué preguntar. Hoy es lunes 28.
  assert.equal(cuando('la otra semana el martes a las 10 de la mañana'), '2027-01-05 10:00');
  assert.equal(cuando('para la próxima semana, el viernes').slice(0, 10), '2027-01-08');
  assert.equal(cuando('el martes de la semana que viene').slice(0, 10), '2027-01-05');
  assert.equal(cuando('esta semana, el jueves').slice(0, 10), '2026-12-31');
  for (const nada of ['hace una semana', 'desde la otra semana suena', 'lleva una semana varado', 'la semana pasada le cambiaron las pastillas']) assert.equal(leer(nada), null, nada);
});

test('«para la tarde» es hoy por la tarde y falta la hora; «por la noche», si no habla de la entrega, no es nada', () => {
  for (const dicho of ['para la tarde', 'se lo entrego por la tarde', 'queda en la tarde']) {
    const e = leer(dicho);
    assert.equal(corta(e?.cuando).slice(0, 10), '2026-12-28', dicho);
    assert.deepEqual([e.conHora, e.parte], [false, 'tarde'], dicho);
  }
  assert.equal(leer('para la mañana')?.sinDia, true, 'la de hoy ya pasó o ya casi: que diga el día');
  assert.equal(cuando('para el jueves en la tarde').slice(0, 10), '2026-12-31');
  for (const nada of ['por la noche no prende', 'suena en la noche', 'llegó por la tarde']) assert.equal(leer(nada), null, nada);
});

test('«de hoy en ocho», «eso son tres días», y la medianoche', () => {
  assert.equal(cuando('de hoy en ocho').slice(0, 10), '2027-01-04');
  assert.equal(cuando('eso son tres días').slice(0, 10), '2026-12-31');
  assert.equal(cuando('a las doce de la noche'), '2026-12-29 00:00');
});

test('hace cuánto le pasa no es cuánto se demora', () => {
  for (const dicho of ['hace dos horas se varó', 'hace tres días que chilla', 'desde hace una semana suena', 'lleva tres días varado', 'tiene dos días con ese ruido']) assert.equal(leer(dicho), null, dicho);
});

test('«dos días», dicho solo, es lo que se demora', () => {
  assert.equal(cuando('cambiar el clutch, dos millones, dos días').slice(0, 10), '2026-12-30');
});

test('«las cuatro», sin «a» ni «para», no es una hora', () => {
  assert.equal(leer('cambiar las bujías, las cuatro, y limpiar los inyectores'), null);
  assert.equal(cuando('queda listo a las cuatro'), '2026-12-28 16:00');
});

test('dice qué palabras usó, para mostrarlas y para no contarlas como plata', () => {
  const texto = 'Cambiar pastillas, doscientos mil, para mañana a las 10 de la mañana.';
  const e = leer(texto);
  assert.equal(e.dicho, 'para mañana a las 10 de la mañana');
  const fs = fichas(texto);
  assert.deepEqual(e.usadas.map((i) => fs[i].v), ['para', 'manana', 'a', 'las', '10', 'de', 'la', 'manana']);
});

test('sin hora ni día no se inventa nada', () => {
  for (const nada of ['', 'cambiar las pastillas de adelante', 'un ratico', 'ahora más tarde', 'vale doscientos ochenta mil']) assert.equal(leer(nada), null, nada);
});
