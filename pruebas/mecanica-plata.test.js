// La plata de lo dictado: el total, la mano de obra, los repuestos, el abono y la garantía. En un taller se dicen los
// números cortos («vale doscientos ochenta») y se dicen otros que no son plata (kilómetros, el modelo, un celular).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entender } from '../js/mecanica/entender.js';

const leer = (texto) => entender(texto, { ahora: new Date(2026, 11, 28, 9, 0) });
const total = (texto) => leer(texto).valor?.total ?? null;
const codigos = (texto) => leer(texto).dudas.filter((d) => d.sobre === 'valor').map((d) => d.codigo);

test('el valor dicho completo queda sin preguntar', () => {
  for (const [texto, valor] of [
    ['cambiar batería, vale trescientos ochenta mil', 380000],
    ['cambiar batería $380.000', 380000],
    ['cambiar batería, 380 mil pesos', 380000],
    ['cambiar batería, trescientas ochenta lucas', 380000],
    ['reparar la caja, un millón doscientos', 1200000],
    ['reparar la caja, dos millones y medio', 2500000],
  ]) {
    assert.equal(total(texto), valor, texto);
    assert.deepEqual(codigos(texto), [], texto);
  }
});

test('«vale doscientos ochenta» son miles, y se pregunta para confirmar', () => {
  for (const [texto, valor] of [
    ['cambiar batería, vale doscientos ochenta', 280000],
    ['cambiar batería, le queda en trescientos', 300000],
    ['cambiar batería, son 280', 280000],
    ['cambiar batería, vale dos ochenta', 280000],
    ['cambiar batería, cuesta tres cincuenta', 350000],
    ['reparar motor, vale mil doscientos', 1200000],
  ]) {
    assert.equal(total(texto), valor, texto);
    assert.deepEqual(codigos(texto), ['miles'], texto);
  }
  const d = leer('cambiar batería, vale doscientos ochenta').dudas.find((x) => x.sobre === 'valor');
  assert.equal(d.pregunta, 'Dijiste «doscientos ochenta»: ¿son $ 280.000?');
});

test('un número suelto que nadie dijo que era plata no se vuelve el valor', () => {
  for (const texto of [
    'cambiar batería, el carro tiene ciento veinte mil kilómetros',
    'cambiar batería, es un Spark 2014',
    'cambiar batería, modelo dos mil quince',
    'cambiar batería, el celular es 310 555 1234',
    'cambiar batería, el celular es 3105551234',
    'cambiar aceite 20W50',
    'cambiar batería, motor 1.600',
    'cambiar batería, queda para las cinco',
    'cambiar cuatro bujías',
  ]) assert.equal(total(texto), null, texto);
  assert.equal(total('tiene 80 mil kilómetros, cambiar batería, 380 mil'), 380000);
});

test('el valor pegado a otras cosas no se pierde', () => {
  assert.equal(total('reparación del motor de arranque, ciento ochenta mil, mañana a las nueve'), 180000);
  assert.equal(total('cambiar rodamiento de la rueda delantera derecha ciento cincuenta mil una hora y media'), 150000);
  assert.equal(total('cambiar el soporte del motor 90 mil'), 90000);
});

test('un número redondo y solo, sin decir «vale», se pregunta como valor', () => {
  for (const [texto, valor] of [['cambiar batería doscientos ochenta para las cuatro', 280000], ['bandas de atrás, cambiarlas, ciento treinta', 130000]]) {
    assert.equal(total(texto), valor, texto);
    assert.deepEqual(codigos(texto), ['miles'], texto);
  }
  const dos = leer('cambiar pastillas de adelante 280 y rectificar discos de adelante 80');
  assert.deepEqual(dos.trabajos.map((t) => t.valor), [280000, 80000]);
  assert.equal(dos.valor.total, 360000);
  // Pero un Mazda 323 o un Peugeot 206 no valen eso, ni cuenta si ya se dijo un valor completo.
  assert.equal(total('cambiar batería al Mazda 323'), null);
  assert.equal(total('cambiar batería al Volvo 240, trescientos mil'), 300000);
});

test('mano de obra y repuestos, dichos antes o después del número', () => {
  for (const texto of [
    'cambiar batería, ciento veinte mil la mano de obra y ochenta mil el repuesto',
    'cambiar batería, la mano de obra ciento veinte mil y los repuestos ochenta mil',
    'cambiar batería mano de obra 120 mil repuestos 80 mil',
    'cambiar batería 120 mil la mano de obra 80 mil los repuestos',
  ]) {
    const { valor } = leer(texto);
    assert.deepEqual([valor.manoDeObra, valor.repuestos, valor.total], [120000, 80000, 200000], texto);
    assert.deepEqual(codigos(texto), [], texto);
  }
  // Con el total dicho, manda el total; y si no cuadra con la suma, se pregunta.
  assert.equal(total('mano de obra 120 mil, repuestos 80 mil, total 200 mil, cambiar batería'), 200000);
  assert.deepEqual(codigos('mano de obra 120 mil, repuestos 80 mil, total 250 mil, cambiar batería'), ['no-cuadra']);
});

test('el abono no es el valor', () => {
  for (const texto of ['cambiar batería, vale trescientos mil, dejó cien mil de abono', 'cambiar batería, abonó 100 mil, son 300 mil en total', 'dejó cien mil, cambiar batería, vale trescientos mil']) {
    const e = leer(texto);
    assert.deepEqual([e.valor.total, e.abono], [300000, 100000], texto);
  }
  const mas = leer('cambiar batería, vale cien mil, abonó trescientos mil');
  assert.ok(mas.dudas.some((d) => d.codigo === 'abono-mayor'));
});

test('un valor por cada trabajo: se suman, y se pregunta', () => {
  const e = leer('cambiar pastillas de adelante 280 mil y cambio de aceite 120 mil');
  assert.deepEqual(e.trabajos.map((t) => t.valor), [280000, 120000]);
  assert.equal(e.valor.total, 400000);
  assert.deepEqual(e.dudas.map((d) => d.codigo), ['suma']);
});

test('se corrigió hablando: vale lo último, y se pregunta', () => {
  for (const texto of ['cambiar batería, vale doscientos mil, no, doscientos ochenta mil', 'cambiar batería, vale 200 mil, perdón, 280 mil', 'cambiar batería vale 200 mil mejor dicho 280 mil']) {
    assert.equal(total(texto), 280000, texto);
    assert.deepEqual(codigos(texto), ['corregido'], texto);
  }
});

test('«cada uno» se multiplica solo si dijo cuántos', () => {
  const e = leer('cambiar los dos amortiguadores de atrás a doscientos mil cada uno');
  assert.equal(e.valor.total, 400000);
  assert.deepEqual(e.dudas.map((d) => d.codigo), ['cada']);
  const sin = leer('cambiar las bujías a veinte mil cada una');
  assert.equal(sin.valor.total, null);
  assert.deepEqual(sin.dudas.map((d) => d.codigo), ['cada']);
  assert.ok(sin.falta.includes('valor'));
});

test('una cifra fuera de lo que cuesta un arreglo se pregunta', () => {
  assert.deepEqual(codigos('cambiar batería, vale ochenta millones'), ['muy-alto']);
});

test('la garantía: meses, días, kilómetros, y la que no se quiere dar', () => {
  assert.deepEqual(leer('cambiar batería, garantía de tres meses').garantia, { meses: 3, dias: null, km: null, ninguna: false, dicho: 'garantía de tres meses' });
  assert.equal(leer('cambiar batería con 90 días de garantía').garantia.dias, 90);
  const doble = leer('cambiar batería, garantía de seis meses o diez mil kilómetros').garantia;
  assert.deepEqual([doble.meses, doble.km], [6, 10000]);
  assert.equal(leer('cambiar batería, un año de garantía').garantia.meses, 12);
  // La garantía no se come ni el valor ni la hora.
  const todo = leer('cambiar batería, trescientos mil, garantía de tres meses, para las cinco');
  assert.deepEqual([todo.valor.total, todo.garantia.meses, todo.entrega.cuando.getHours()], [300000, 3, 17]);
  // Ley 1480, artículo 8: sin garantía solo vale si el cliente lo acepta por escrito; si no, son tres meses.
  const sin = leer('cambiar batería sin garantía');
  assert.equal(sin.garantia.ninguna, true);
  assert.match(sin.dudas.find((d) => d.sobre === 'garantia').pregunta, /tres meses/);
});

test('«un millón doscientos» que el dictado escribe «1.200» se pregunta', () => {
  assert.equal(total('Cambiar el empaque de la culata, 1.200 para el jueves a las 2.'), 1200000);
  assert.deepEqual(codigos('Cambiar el empaque de la culata, 1.200 para el jueves a las 2.'), ['miles']);
  assert.equal(total('cambiar pastillas del Spark 2015'), null);
  assert.equal(total('cambiar aceite cada 5.000 kilómetros'), null);
});

test('la mano de obra nunca es más que el total: si el dictado se comió la coma, se pregunta', () => {
  for (const texto of ['Cambiar el termostato, 200.000 mano de obra 80.000.', 'Cambiar el termostato, 200.000 mano de obra, 80.000.']) {
    const e = leer(texto);
    assert.equal(e.valor.total, 200000, texto);
    assert.equal(e.valor.manoDeObra, 80000, texto);
    assert.deepEqual(e.dudas.filter((d) => d.sobre === 'valor').map((d) => d.opciones.map((o) => o.valor)), [[200000, 280000]], texto);
  }
});

test('después de un valor completo, la parte se dice corta: «doscientos ochenta mil con todo, noventa de mano de obra»', () => {
  for (const texto of ['cambiar pastillas delanteras, doscientos ochenta mil con todo, noventa de mano de obra', 'cambiar pastillas delanteras, 280.000 con todo, 90 de mano de obra']) {
    const e = leer(texto);
    assert.deepEqual([e.valor.total, e.valor.manoDeObra], [280000, 90000], texto);
  }
  const r = leer('cambiar pastillas delanteras, doscientos ochenta mil en total, ciento noventa de repuestos');
  assert.deepEqual([r.valor.total, r.valor.repuestos], [280000, 190000]);
  const a = leer('cambiar pastillas delanteras, doscientos ochenta mil, cien de abono');
  assert.deepEqual([a.valor.total, a.abono], [280000, 100000]);
});

test('«doscientos ochenta con todo y noventa mil de mano de obra»: el valor es el de todo, no el de la parte', () => {
  for (const texto of [
    'cambiar pastillas delanteras, doscientos ochenta con todo y noventa mil de mano de obra',
    'cambiar pastillas delanteras, 280 y la mano de obra vale noventa mil',
    'cambiar pastillas delanteras, 280, mano de obra 90',
  ]) {
    const e = leer(texto);
    assert.deepEqual([e.valor.total, e.valor.manoDeObra], [280000, 90000], texto);
    assert.ok(e.dudas.some((d) => d.codigo === 'miles' && /280\.000/.test(d.pregunta)), texto);
  }
  const a = leer('cambiar pastillas delanteras 280, dejó cien mil');
  assert.deepEqual([a.valor.total, a.abono], [280000, 100000]);
});

test('un número que podría ser plata y no se usó, se pregunta: no se bota callado', () => {
  const e = leer('cambiar pastillas del BMW 320, vale doscientos mil');
  assert.equal(e.valor.total, 200000);
  assert.deepEqual(e.dudas.filter((d) => d.sobre === 'valor').map((d) => d.codigo), ['otro-numero']);
  assert.match(e.dudas.find((d) => d.codigo === 'otro-numero').pregunta, /«320»/);
  // Lo que claramente no es plata sigue sin preguntarse.
  assert.deepEqual(codigos('cambiar pastillas del Mazda 323, vale doscientos mil'), []);
  assert.deepEqual(codigos('cambiar aceite cada 5.000 kilómetros, vale doscientos mil'), []);
});

test('«dejó cien de abono» se entiende entero', () => {
  const e = leer('cambiar pastillas delanteras, doscientos ochenta mil, dejó cien de abono');
  assert.deepEqual([e.valor.total, e.abono], [280000, 100000]);
  assert.deepEqual(e.noEntendi, []);
});

test('«abonó cien mil y quedan ciento ochenta mil»: lo que queda es el saldo, y el valor es la suma', () => {
  for (const texto of [
    'cambiar pastillas delanteras, abonó cien mil y quedan ciento ochenta mil',
    'cambiar pastillas delanteras, abonó cien mil y queda debiendo ciento ochenta',
    'cambiar pastillas delanteras, me dejó cien, faltan ciento ochenta',
    'cambiar pastillas delanteras, dejó cien de abono y el saldo son ciento ochenta mil',
  ]) {
    const e = leer(texto);
    assert.deepEqual([e.valor.total, e.abono], [280000, 100000], texto);
    const d = e.dudas.find((x) => x.codigo === 'saldo');
    assert.deepEqual(d?.opciones.map((o) => o.valor), [280000, 180000], texto);
    assert.deepEqual(e.noEntendi, [], texto);
  }
  // Si también dijo el valor y cuadra, no hay nada que preguntar; si no cuadra, se pregunta.
  const bien = leer('cambiar pastillas delanteras, vale 280 mil, abonó cien mil, quedan ciento ochenta mil');
  assert.deepEqual([bien.valor.total, bien.abono, codigos(bien.texto).length], [280000, 100000, 0]);
  assert.deepEqual(codigos('cambiar pastillas delanteras, vale 300 mil, abonó cien mil, quedan ciento ochenta mil'), ['no-cuadra']);
  // «Le queda en» es el precio, con abono o sin él.
  const precio = leer('cambiar pastillas delanteras, le queda en doscientos ochenta mil, abonó cien mil');
  assert.deepEqual([precio.valor.total, precio.abono], [280000, 100000]);
});

test('el valor y sus dos partes no cuadran: vale el que se dijo, y se pregunta', () => {
  const e = leer('cambiar pastillas delanteras, trescientos mil, mano de obra noventa mil, repuestos ciento noventa mil');
  assert.deepEqual([e.valor.total, e.valor.manoDeObra, e.valor.repuestos], [300000, 90000, 190000]);
  assert.deepEqual(e.dudas.find((d) => d.codigo === 'no-cuadra').opciones.map((o) => o.valor), [300000, 280000]);
  assert.deepEqual(codigos('cambiar pastillas delanteras, doscientos ochenta mil, mano de obra noventa mil, repuestos ciento noventa mil'), []);
});

test('«entre repuestos y mano de obra doscientos ochenta» es un solo valor', () => {
  for (const texto of ['cambiar pastillas delanteras, entre repuestos y mano de obra doscientos ochenta mil', 'cambiar pastillas delanteras, los repuestos y la mano de obra, doscientos ochenta mil']) {
    const e = leer(texto);
    assert.deepEqual([e.valor.total, e.valor.manoDeObra, e.valor.repuestos], [280000, null, null], texto);
  }
  // Pero con un número a cada lado son dos.
  for (const texto of ['cambiar pastillas delanteras, ciento noventa mil de repuestos y mano de obra noventa mil', 'cambiar pastillas delanteras, noventa mil de mano de obra y repuestos ciento noventa mil']) {
    const e = leer(texto);
    assert.deepEqual([e.valor.total, e.valor.manoDeObra, e.valor.repuestos], [280000, 90000, 190000], texto);
  }
});

test('«los repuestos valen ciento noventa y yo cobro noventa»: se suman, y se pregunta', () => {
  const e = leer('cambiar pastillas delanteras, los repuestos valen ciento noventa mil y yo cobro noventa mil');
  assert.deepEqual([e.valor.total, e.valor.repuestos], [280000, 190000]);
  assert.deepEqual(e.dudas.find((d) => d.codigo === 'suma').opciones.map((o) => o.valor), [280000, 190000]);
  assert.deepEqual(e.noEntendi, []);
});

test('«queda para las cinco» es la hora, no el saldo', () => {
  for (const texto of [
    'cambiar pastillas delanteras, 280 mil, queda para las cinco, dejó cien mil',
    'cambiar pastillas delanteras 280 mil queda para las cinco dejó cien mil',
    'cambiar pastillas delanteras, dejó cien mil, vale 280 mil y queda listo mañana a las diez',
    'cambiar pastillas delanteras, dejó cien mil, falta comprar el repuesto, vale 280 mil',
  ]) {
    const e = leer(texto);
    assert.deepEqual([e.valor.total, e.abono], [280000, 100000], texto);
    assert.deepEqual(codigos(texto), [], texto);
  }
  // «Dejó el carro» no es un abono, y el valor no se puede perder.
  const e = leer('cambiar pastillas delanteras, el cliente dejó el carro, vale 280 mil, queda para las cinco');
  assert.deepEqual([e.valor?.total, e.abono], [280000, null]);
});
