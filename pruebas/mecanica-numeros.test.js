// Lo dictado, primer paso (24-dic-2026): partir la frase en palabras y leer los números como se dicen en un taller
// («un millón doscientos», «dos ochenta», «280 mil») y como los escribe el dictado del celular («280.000», «$ 280,000»).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fichas, normalizar, raiz } from '../js/mecanica/palabras.js';

const numeros = (texto) => fichas(texto).filter((f) => f.n !== undefined).map((f) => f.n);

test('normalizar quita tildes, mayúsculas y signos, y deja la eñe como ene', () => {
  assert.equal(normalizar('  Cámbiele las BUJÍAS, ¡ya!  Mañana. '), 'cambiele las bujias ya manana');
  assert.equal(normalizar(null), '');
});

test('la raíz junta el singular con el plural', () => {
  for (const [uno, varios] of [
    ['amortiguador', 'amortiguadores'],
    ['pastilla', 'pastillas'],
    ['soporte', 'soportes'],
    ['eje', 'ejes'],
    ['terminal', 'terminales'],
    ['lápiz', 'lápices'],
    ['cardán', 'cardanes'],
    ['inyector', 'inyectores'],
    ['buje', 'bujes'],
  ]) assert.equal(raiz(normalizar(uno)), raiz(normalizar(varios)), uno + ' / ' + varios);
  // Y no junta lo que es distinto.
  assert.notEqual(raiz('bomba'), raiz('bombillo'));
  assert.notEqual(raiz('bujia'), raiz('buje'));
});

test('los números en palabras, como se dicen', () => {
  for (const [dicho, valor] of [
    ['doscientos ochenta mil', 280000],
    ['ochenta mil', 80000],
    ['cien mil', 100000],
    ['ciento veinte mil', 120000],
    ['quinientos cincuenta y cinco mil', 555000],
    ['novecientos ochenta mil', 980000],
    ['un millón doscientos mil', 1200000],
    ['un millón ochenta mil', 1080000],
    ['treinta y dos', 32],
    ['veinte y cinco', 25],
    ['veintiún mil', 21000],
    ['dos mil quince', 2015],
    ['trescientas', 300],
    ['mil', 1000],
  ]) assert.deepEqual(numeros(dicho), [valor], dicho);
});

test('después de «un millón», lo que sigue son miles: así se habla', () => {
  assert.deepEqual(numeros('un millón doscientos'), [1200000]);
  assert.deepEqual(numeros('millón doscientos cincuenta'), [1250000]);
  assert.deepEqual(numeros('un millón ochenta'), [1080000]);
  assert.deepEqual(numeros('1 millón 200'), [1200000]);
});

test('«y medio» y «medio millón»', () => {
  assert.deepEqual(numeros('millón y medio'), [1500000]);
  assert.deepEqual(numeros('dos millones y medio'), [2500000]);
  assert.deepEqual(numeros('medio millón'), [500000]);
});

test('los números como los escribe el dictado del celular', () => {
  for (const [escrito, valor] of [
    ['280.000', 280000],
    ['$280.000', 280000],
    ['$ 280,000', 280000],
    ['280000', 280000],
    ['280 000', 280000],
    ['280 mil', 280000],
    ['280mil', 280000],
    ['1.200.000', 1200000],
    ["1'200.000", 1200000],
    ['1.2 millones', 1200000],
    ['2,5 millones', 2500000],
  ]) assert.deepEqual(numeros(escrito), [valor], escrito);
});

test('dos números seguidos no se pegan si en español no forman uno solo', () => {
  assert.deepEqual(numeros('para las cinco doscientos ochenta mil'), [5, 280000]);
  assert.deepEqual(numeros('a las diez ciento veinte mil'), [10, 120000]);
  assert.deepEqual(numeros('dos y treinta'), [2, 30]);
  // Un precio seguido de lo que se demora, sin coma: no son ciento cincuenta mil uno.
  assert.deepEqual(numeros('ciento cincuenta mil una hora'), [150000, 1]);
  assert.deepEqual(numeros('ochenta mil dos horas'), [80000, 2]);
});

test('ni la viscosidad del aceite ni una hora escrita son un número suelto', () => {
  assert.deepEqual(numeros('aceite 20W50'), []);
  assert.deepEqual(numeros('aceite 5w-30'), []);
  assert.deepEqual(numeros('a las 5:30'), []);
  assert.equal(fichas('a las 5:30 p. m.').map((f) => f.v).join(' '), 'a las 5:30 pm');
});

test('cada ficha recuerda dónde estaba en lo que se dijo, para poder mostrarlo tal cual', () => {
  const texto = 'Cámbiele las bujías, doscientos ochenta mil.';
  const fs = fichas(texto);
  const precio = fs.find((f) => f.n === 280000);
  assert.equal(texto.slice(precio.a, precio.b), 'doscientos ochenta mil');
  assert.equal(precio.corte, true, 'viene después de una coma');
  assert.equal(fs[1].corte, false);
});

test('un texto vacío o raro no rompe nada', () => {
  for (const nada of ['', '   ', null, undefined, '...', '¿?', '$', "'"]) assert.deepEqual(fichas(nada), []);
});
