// De lo que dicta el mecánico a los renglones de la orden. Dos reglas mandan en todo lo de aquí:
//   1. No se adivina: lo que no se reconoce sale en `noEntendi`, y lo que se puede leer de dos maneras, en `dudas`.
//   2. Nada le llega al cliente sin que el mecánico lo confirme, así que basta con que quede escrito y se pueda corregir.
// Las frases van con puntuación (el iPhone la pone) y sin ella (el teclado de otros celulares no).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entender } from '../js/mecanica/entender.js';

const LUNES = new Date(2026, 11, 28, 9, 0);
const leer = (texto, ahora = LUNES) => entender(texto, { ahora });
const corto = (t) => [t.accion || '¿?', t.pieza || (t.opciones?.length ? t.opciones.join('|') : ''), t.eje, t.lado, t.cantidad ? 'x' + t.cantidad : ''].filter(Boolean).join(' ');
const trabajos = (texto) => leer(texto).trabajos.map(corto);
const dudas = (texto, ahora) => leer(texto, ahora).dudas.map((d) => d.sobre);
const hora = (d) => d && `${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;

test('la frase completa del mecánico: trabajo, valor y hora, sin nada que preguntar', () => {
  for (const texto of [
    'Le voy a cambiar las pastillas de freno delanteras, vale doscientos ochenta mil, para las cinco de la tarde.',
    'le voy a cambiar las pastillas de freno delanteras vale doscientos ochenta mil para las cinco de la tarde',
    'Cambio de pastillas de adelante. $ 280.000. Queda para las 5:00 p. m.',
  ]) {
    const e = leer(texto);
    assert.deepEqual(e.trabajos.map(corto), ['cambiar pastillas-freno del'], texto);
    assert.equal(e.trabajos[0].nombre, 'Cambiar las pastillas de freno delanteras');
    assert.equal(e.valor.total, 280000, texto);
    assert.equal(hora(e.entrega.cuando), '28 17:00', texto);
    assert.deepEqual(e.dudas, [], texto);
    assert.deepEqual(e.noEntendi, [], texto);
    assert.deepEqual(e.falta, [], texto);
  }
});

test('un verbo para varias piezas, y cada pieza con su verbo', () => {
  for (const [texto, esperado] of [
    ['cambio de aceite, filtro de aceite y filtro de aire', ['cambiar aceite-motor', 'cambiar filtro-aceite', 'cambiar filtro-aire']],
    ['cambiarle la bomba de agua y la correa de repartición', ['cambiar bomba-agua', 'cambiar correa-reparticion']],
    ['cambiar las pastillas de adelante y rectificar los discos de adelante', ['cambiar pastillas-freno del', 'rectificar discos-freno del']],
    ['cambiar las bujías y limpiar los inyectores', ['cambiar bujias', 'limpiar inyectores']],
    ['bajar la caja y cambiar el clutch', ['desmontar caja-cambios', 'cambiar clutch']],
    ['revisar la batería y el alternador', ['revisar bateria', 'revisar alternador']],
    ['reparación de la caja de dirección', ['reparar caja-direccion']],
    ['le vamos a montar una batería nueva', ['cambiar bateria']],
  ]) assert.deepEqual(trabajos(texto), esperado, texto);
});

test('la pieza primero y el verbo después: «hay que cambiarlos», «se la cambio», «se rectifican»', () => {
  for (const [texto, esperado] of [
    ['los amortiguadores de atrás están malos, hay que cambiarlos', ['cambiar amortiguadores tras']],
    ['le suena la rótula izquierda, se la cambio', ['cambiar rotulas izq']],
    ['las pastillas de adelante se cambian y los discos de adelante se rectifican', ['cambiar pastillas-freno del', 'rectificar discos-freno del']],
    ['las bujías hay que cambiarlas', ['cambiar bujias']],
    ['el radiador toca repararlo', ['reparar radiador']],
    ['cambiar las pastillas de adelante y los discos rectificarlos', ['cambiar pastillas-freno del', 'rectificar discos-freno']],
    ['el termostato y la bomba de agua están dañados, toca cambiarlos', ['cambiar termostato', 'cambiar bomba-agua']],
  ]) assert.deepEqual(trabajos(texto), esperado, texto);
});

test('adelante y atrás, izquierda y derecha', () => {
  for (const [texto, esperado] of [
    ['cambiar pastillas y discos de adelante', ['cambiar pastillas-freno del', 'cambiar discos-freno del']],
    ['ponerle pastillas nuevas adelante y bandas atrás', ['cambiar pastillas-freno del', 'cambiar bandas-freno tras']],
    ['adelante las pastillas y atrás las bandas', ['¿? pastillas-freno del', '¿? bandas-freno tras']],
    ['cambiar los amortiguadores de adelante y de atrás', ['cambiar amortiguadores ambos']],
    ['cambiar los cuatro amortiguadores', ['cambiar amortiguadores ambos x4']],
    ['cambiar los dos amortiguadores de atrás', ['cambiar amortiguadores tras x2']],
    ['cambiar el amortiguador delantero derecho', ['cambiar amortiguadores del der']],
    ['cambiar la rótula del lado del conductor', ['cambiar rotulas izq']],
    ['cambiar el terminal del lado del pasajero', ['cambiar terminales der']],
    ['cambiar las rótulas de los dos lados', ['cambiar rotulas ambos']],
    ['cambiar pastillas a las cuatro ruedas', ['cambiar pastillas-freno ambos']],
    ['pastillas nuevas a las cuatro ruedas, cambiar', ['cambiar pastillas-freno ambos']],
    ['cambiar las cuatro bujías', ['cambiar bujias x4']],
    ['cambiar las bujías, las cuatro, y el filtro de aire', ['cambiar bujias x4', 'cambiar filtro-aire']],
  ]) assert.deepEqual(trabajos(texto), esperado, texto);
});

test('lo que se nombra para decir que NO se cambia no entra a la orden', () => {
  for (const [texto, esperado, fuera] of [
    ['cambiar las pastillas de adelante, los discos no', ['cambiar pastillas-freno del'], ['discos-freno']],
    ['cambiar las pastillas de adelante pero no los discos', ['cambiar pastillas-freno del'], ['discos-freno']],
    ['cambiar las pastillas de adelante, los discos están buenos', ['cambiar pastillas-freno del'], ['discos-freno']],
    ['no hay que cambiar los discos, solo las pastillas de adelante', ['cambiar pastillas-freno del'], ['discos-freno']],
    ['los discos no necesitan cambio', [], ['discos-freno']],
    ['los discos no hay que cambiarlos', [], ['discos-freno']],
    ['revisar los frenos, los discos están buenos, no hay que cambiarlos, solo las pastillas de adelante', ['revisar frenos', 'cambiar pastillas-freno del'], ['discos-freno']],
  ]) {
    const e = leer(texto);
    assert.deepEqual(e.trabajos.map(corto), esperado, texto);
    assert.deepEqual(e.descartado.map((d) => d.pieza), fuera, texto);
  }
});

test('«no» también se usa para contar la falla: eso no quita la pieza', () => {
  assert.deepEqual(trabajos('el carro no prende, cambiarle la batería'), ['cambiar bateria']);
  assert.deepEqual(trabajos('no frena bien, cambiar las pastillas de adelante'), ['cambiar pastillas-freno del']);
  const e = leer('las pastillas de adelante ya no sirven');
  assert.deepEqual(e.trabajos.map(corto), ['¿? pastillas-freno del']);
  assert.deepEqual(e.descartado, []);
  assert.equal(e.trabajos[0].falla, 'ya no sirven');
});

test('la falla que cuenta el cliente no es un trabajo: bota aceite, le suenan los frenos, se recalienta el motor', () => {
  for (const texto of ['el carro bota aceite', 'tiene una fuga de aceite', 'le suenan los frenos', 'se recalienta el motor', 'tiene un escape de aceite']) {
    assert.deepEqual(trabajos(texto), [], texto);
  }
  assert.deepEqual(trabajos('bota aceite, cambiar el empaque del cárter'), ['cambiar empaque-carter']);
});

test('los trabajos que no son de una pieza', () => {
  assert.deepEqual(trabajos('alineación y balanceo'), ['alinear', 'balancear']);
  assert.deepEqual(trabajos('alineación y balanceo a las cuatro llantas'), ['alinear', 'balancear']);
  assert.deepEqual(trabajos('sincronización y cambio de aceite 20W50'), ['sincronizar', 'cambiar aceite-motor']);
  assert.deepEqual(trabajos('pasarle el escáner'), ['escanear']);
  assert.deepEqual(trabajos('purgar los frenos'), ['purgar frenos']);
  assert.deepEqual(trabajos('echarle refrigerante'), ['completar refrigerante']);
});

test('«aceite y filtro», «filtros de aceite, aire y gasolina», y el clutch con lo que trae', () => {
  assert.deepEqual(trabajos('cambio de aceite y filtro'), ['cambiar aceite-motor', 'cambiar filtro-aceite']);
  assert.deepEqual(trabajos('cambiar filtros de aceite, aire y gasolina'), ['cambiar filtro-aceite', 'cambiar filtro-aire', 'cambiar filtro-gasolina']);
  const e = leer('se le cambia el clutch completo: prensa, disco y balinera, novecientos ochenta mil');
  assert.deepEqual(e.trabajos.map(corto), ['cambiar clutch']);
  assert.deepEqual(e.trabajos[0].incluye, ['prensa-clutch', 'disco-clutch', 'balinera-clutch']);
  assert.equal(e.valor.total, 980000);
  assert.deepEqual(e.dudas, []);
});

test('la misma pieza dicha dos veces es un solo renglón', () => {
  assert.deepEqual(trabajos('cambiar las pastillas de adelante, las pastillas de adelante van con sensor'), ['cambiar pastillas-freno del']);
});

test('lo que falta por saber sale como pregunta, con las respuestas para tocar', () => {
  const bomba = leer('cambiar la bomba');
  assert.deepEqual(bomba.trabajos.map(corto), ['cambiar bomba-agua|bomba-gasolina|bomba-freno|bomba-direccion|bomba-aceite']);
  assert.equal(bomba.dudas[0].sobre, 'pieza');
  assert.equal(bomba.dudas[0].pregunta, '¿Cuál bomba?');
  assert.equal(leer('cambiar los filtros').dudas[0].pregunta, '¿Cuáles filtros?');
  assert.deepEqual(bomba.dudas[0].opciones.map((o) => o.nombre).slice(0, 2), ['Bomba de agua', 'Bomba de gasolina']);

  assert.deepEqual(dudas('cambiar las pastillas'), ['eje']);
  assert.equal(leer('cambiar las pastillas').dudas[0].pregunta, 'Pastillas de freno: ¿las de adelante o las de atrás?');
  assert.deepEqual(dudas('cambiar la rótula'), ['lado']);
  assert.equal(leer('cambiar la rótula').dudas[0].pregunta, 'Rótula: ¿la izquierda o la derecha?');
  assert.deepEqual(dudas('empaque de culata'), ['accion']);
  assert.equal(leer('empaque de culata').dudas[0].pregunta, 'Empaque de culata: ¿qué se le hace?');
  assert.deepEqual(dudas('cambiar los frenos de adelante'), ['general']);
  // Para revisar no hace falta saber cuáles.
  assert.deepEqual(dudas('revisar las pastillas'), []);
});

test('la pieza que solo explica no es otro trabajo', () => {
  assert.deepEqual(trabajos('cambiar las pastillas de adelante porque los discos las gastaron'), ['cambiar pastillas-freno del']);
  assert.deepEqual(trabajos('revisar por qué no prende, puede ser la batería o el alternador'), ['revisar bateria', 'revisar alternador']);
});

test('el verbo que mira hacia atrás, aunque haya una falla en la mitad', () => {
  const e = leer('los amortiguadores traseros están reventados se los cambio por cuatrocientos ochenta mil');
  assert.deepEqual(e.trabajos.map(corto), ['cambiar amortiguadores tras']);
  assert.equal(e.trabajos[0].falla, 'están reventados');
  assert.equal(leer('el mofle está roto toca soldarlo').trabajos[0].falla, 'está roto');
});

test('gas del aire, mantenimiento y revisión general', () => {
  assert.deepEqual(trabajos('cargarle gas al aire acondicionado'), ['cargar gas-aire']);
  assert.equal(leer('cargarle gas al aire acondicionado').trabajos[0].nombre, 'Cargar el gas del aire acondicionado');
  assert.deepEqual(trabajos('hacerle mantenimiento general'), ['mantenimiento']);
  assert.deepEqual(trabajos('revisión general del carro'), ['revision']);
  assert.deepEqual(trabajos('revisarle todo'), ['revision']);
});

test('«revisar por qué no prende» es un trabajo, con las palabras de él', () => {
  assert.equal(leer('revisar por qué no prende').trabajos[0].nombre, 'Revisar «por qué no prende»');
  assert.equal(leer('mirarle un ruido que tiene adelante').trabajos[0].nombre, 'Revisar «un ruido que tiene adelante»');
});

test('dos trabajos sobre la misma pieza', () => {
  assert.deepEqual(trabajos('desmontar el radiador, limpiarlo y cambiarle el refrigerante'), ['desmontar radiador', 'limpiar radiador', 'cambiar refrigerante']);
  assert.deepEqual(trabajos('revisar las pastillas de adelante y cambiarlas'), ['cambiar pastillas-freno del']);
  assert.deepEqual(trabajos('desmontar el radiador, llevarlo a sondear y cambiarle el refrigerante'), ['desmontar radiador', 'limpiar radiador', 'cambiar refrigerante']);
});

test('«cambiar lo que haga falta» no dice qué: no se cobra a ciegas', () => {
  assert.deepEqual(leer('revisar los frenos y cambiar lo que haga falta').noEntendi.map((n) => n.dicho), ['cambiar lo que haga falta']);
});

test('arreglar la fuga es arreglar la pieza por donde se sale', () => {
  assert.deepEqual(trabajos('arreglar la fuga de aceite de la caja de dirección'), ['reparar caja-direccion']);
  // Pero la fuga de aceite del motor no es reparar el motor entero.
  assert.deepEqual(trabajos('arreglar la fuga de aceite del motor'), []);
  assert.deepEqual(leer('arreglar la fuga de aceite del motor').noEntendi.map((n) => n.dicho), ['la fuga de aceite del motor']);
});

test('un verbo de taller sin pieza conocida no se pierde: queda en lo que no entendí', () => {
  assert.deepEqual(leer('hay que empacar el motor').noEntendi.map((n) => n.dicho), ['empacar el motor']);
  assert.deepEqual(leer('cambiar la batería y encamisar el bloque').noEntendi.map((n) => n.dicho), ['encamisar el bloque']);
});

test('si la otra pieza dice de dónde es, se sugiere, pero se pregunta', () => {
  assert.equal(leer('cambiar las pastillas de adelante y rectificar los discos').dudas[0].sugerencia, 'del');
  const e = leer('cambiar las pastillas y rectificar los discos de adelante');
  assert.deepEqual(e.trabajos.map(corto), ['cambiar pastillas-freno', 'rectificar discos-freno del']);
  assert.equal(e.dudas[0].sobre, 'eje');
  assert.equal(e.dudas[0].sugerencia, 'del');
});

test('lo que no se reconoce se dice, no se cambia por algo parecido', () => {
  const e = leer('cambiarle el frumiscio de la tercera');
  assert.deepEqual(e.trabajos, []);
  assert.deepEqual(e.noEntendi.map((n) => n.dicho), ['el frumiscio de la tercera']);
  const mitad = leer('cambiar las pastillas de adelante y el frumiscio, doscientos mil');
  assert.deepEqual(mitad.trabajos.map(corto), ['cambiar pastillas-freno del']);
  assert.deepEqual(mitad.noEntendi.map((n) => n.dicho), ['el frumiscio']);
  // Con un nombre mal escrito, trae parecidas para que él toque una; no la toma.
  const casi = leer('cambiar el alternadro');
  assert.deepEqual(casi.trabajos, []);
  assert.equal(casi.noEntendi[0].dicho, 'el alternadro');
  assert.equal(casi.noEntendi[0].parecidas[0], 'alternador');
  // Y si no hubo ni una palabra de taller, todo lo dicho queda ahí.
  assert.deepEqual(leer('buenos días cómo le va').noEntendi.map((n) => n.dicho), ['buenos días cómo le va']);
});

test('lo que es de latonería se dice que va por el otro lado', () => {
  const e = leer('pintar la puerta izquierda y cambiar la batería');
  assert.deepEqual(e.trabajos.map(corto), ['cambiar bateria']);
  assert.equal(e.noEntendi[0].dicho, 'pintar la puerta izquierda');
  assert.equal(e.noEntendi[0].latoneria, true);
});

test('charla alrededor: no ensucia lo que no entendí', () => {
  for (const texto of [
    'bueno, a este carro toca cambiarle las pastillas de adelante porque están chillando mucho',
    'el señor dice que le suena adelante, entonces le voy a cambiar las pastillas de adelante para que quede bien',
    'a la camioneta de la señora le cambiamos la batería que ya no da más, listo',
    'cambiar la batería, se lo entrego el sábado al mediodía',
    'ponerle batería nueva, en media hora sale',
    'cambio de punta de eje del lado del conductor, incluye la grasa y la mano de obra',
    'cambiarle el aceite y mirar que no quede goteando',
  ]) assert.deepEqual(leer(texto).noEntendi, [], texto);
});

test('«ahora», «ahorita», «ya mismo»: es la prisa, no una pieza que no conozco', () => {
  for (const cuando of ['ahorita', 'ahorita mismo', 'ahora mismo', 'ahoritica', 'ya mismo', 'urgente', 'rápido', 'rapidito', 'lo más pronto posible']) {
    const texto = 'cambiarle las pastillas de adelante, 280 mil, ' + cuando;
    const e = leer(texto);
    assert.deepEqual([e.noEntendi, e.trabajos.map((t) => t.pieza)], [[], ['pastillas-freno']], texto);
  }
  // Y no se inventa la hora: «para ahorita» no dice cuándo.
  assert.equal(leer('cambiar las pastillas de adelante para ahorita').entrega, null);
  assert.deepEqual(leer('cambiar las pastillas de adelante para ahorita a las cinco').noEntendi, []);
});

test('sin nada, no hay nada', () => {
  for (const nada of ['', '   ', null, undefined, '...']) {
    const e = leer(nada);
    assert.deepEqual([e.trabajos, e.noEntendi, e.dudas, e.valor, e.entrega], [[], [], [], null, null]);
    assert.deepEqual(e.falta, ['trabajo', 'valor', 'entrega']);
  }
});

test('cada renglón recuerda lo que dijo, tal cual', () => {
  const e = leer('Hay que cambiarle los amortiguadores de atrás, 480 mil.');
  assert.equal(e.trabajos[0].dicho, 'los amortiguadores de atrás');
  assert.equal(e.texto, 'Hay que cambiarle los amortiguadores de atrás, 480 mil.');
});

// Lo que escribió un reconocedor de voz de verdad cuando se le dictaron treinta frases de taller (24-dic-2026).
test('los tropiezos del dictado no dañan lo que se dijo', () => {
  assert.deepEqual(trabajos('Le voy a cambiar las pastillas de freno de lanteras, vale 280.000'), ['cambiar pastillas-freno del']);
  assert.deepEqual(trabajos('cambiar los amortiguadores de tras'), ['cambiar amortiguadores tras']);
  assert.deepEqual(trabajos('Preparar el alternador, 180.000'), ['reparar alternador']);
  const e = leer('Reparar el alternador, 180.000 mañana a las 9.000.');
  assert.equal(e.entrega.cuando.getHours(), 9);
  assert.equal(e.valor.total, 180000);
});

// «Bómper» termina como un verbo («romper») y partía la frase en «cambiarle el» y «bómper». Las piezas de la carrocería
// se marcan tocando el carro en 3D: aquí se dice de cuál se trata, para mandar allá y no a buscarla entre las mecánicas.
test('las piezas de la carrocería no son mecánica: salen enteras y dicen que van por latonería', () => {
  const raro = (texto) => leer(texto).noEntendi.map((x) => (x.latoneria ? 'latonería: ' : '') + x.dicho);
  assert.deepEqual(raro('cambiarle el bómper y pintarlo, pa el viernes'), ['latonería: el bómper', 'latonería: pintarlo']);
  assert.deepEqual(raro('cambiar las pastillas de adelante y el bómper'), ['latonería: el bómper']);
  assert.deepEqual(raro('repararle el guardafango y cambiarle las bujías'), ['latonería: el guardafango']);
  assert.deepEqual(raro('arreglar el capó'), ['latonería: el capó']);
  assert.deepEqual(raro('cambiarle la puerta de adelante'), ['latonería: la puerta']);
  assert.deepEqual(raro('cambiarle el frumiscio'), ['el frumiscio']);
  assert.deepEqual(leer('repararle el guardafango y cambiarle las bujías').trabajos.map(corto), ['cambiar bujias']);
  assert.deepEqual(leer('cambiarle el bómper').noEntendi[0].parecidas, [], 'no se ofrece una pieza mecánica parecida');
});

test('«pa las cinco» y «pal viernes» son «para las cinco» y «para el viernes»', () => {
  for (const [texto, cuando] of [
    ['cambiarle las bujías, ciento veinte mil, pa las cinco', '28 17:00'],
    ['cambiarle las bujías, ciento veinte mil, pal viernes a las diez', '1 10:00'],
    ["cambiarle las bujías, ciento veinte mil, pa'l viernes a las diez", '1 10:00'],
  ]) {
    const e = leer(texto);
    assert.equal(hora(e.entrega?.cuando), cuando, texto);
    assert.deepEqual(e.noEntendi, [], texto);
    assert.equal(e.valor.total, 120000, texto);
  }
});

// Se dicta por partes: primero qué se le hace, y después cuánto vale. Eso último solo ya es algo, y no un «no entendí».
test('decir solo el valor, la hora o la garantía sí se entiende', () => {
  const raro = (texto) => leer(texto).noEntendi.map((x) => x.dicho);
  for (const texto of ['son doscientos ochenta mil', 'vale 280 mil con todo', 'la mano de obra son noventa mil', 'abonó cien mil', 'queda para mañana a las diez', 'se demora dos horas', 'tres meses de garantía'])
    assert.deepEqual(raro(texto), [], texto);
  // Pero lo que no se entendió sigue saliendo, aunque el valor sí.
  assert.deepEqual(raro('el frumiscio, doscientos ochenta mil'), ['el frumiscio']);
  assert.deepEqual(raro('el frumiscio, doscientos mil, y el chiflador'), ['el frumiscio', 'el chiflador']);
  assert.deepEqual(raro('le suenan los frenos, doscientos mil'), ['suenan los frenos']);
  assert.deepEqual(raro('buenos días cómo le va'), ['buenos días cómo le va']);
  assert.deepEqual(raro('le suenan los frenos'), ['le suenan los frenos']);
});

// El defecto más peligroso de los que salieron probando la pantalla (25-dic-2026): «el alternador no carga, cambiarlo» se
// leía como «no lo cargue», la pieza se botaba y nadie avisaba. Así es como se cuenta una falla en el taller.
test('«no carga», «no limpian», «la caja no cambia»: es la falla, y no una orden de no hacerlo', () => {
  const uno = (texto) => {
    const e = leer(texto);
    assert.deepEqual([e.trabajos.length, e.descartado.length, e.noEntendi.length], [1, 0, 0], texto + ' → ' + JSON.stringify([e.trabajos.map((t) => t.nombre), e.descartado, e.noEntendi]));
    return e.trabajos[0].nombre + (e.trabajos[0].falla ? ' · ' + e.trabajos[0].falla : '');
  };
  for (const [texto, sale] of [
    ['el alternador no carga, cambiarlo', 'Cambiar el alternador · no carga'],
    ['no carga el alternador, cambiarlo', 'Cambiar el alternador'],
    ['la batería no carga, hay que cambiarla', 'Cambiar la batería · no carga'],
    ['las plumillas no limpian, cambiarlas', 'Cambiar las plumillas · no limpian'],
    ['el clutch no ajusta, revisarlo', 'Revisar el clutch · no ajusta'],
    ['la caja no cambia bien, revisarla', 'Revisar la caja de cambios · no cambia bien'],
    ['el termostato no abre, toca cambiarlo', 'Cambiar el termostato · no abre'],
    ['el motor de arranque no engancha, cambiarlo', 'Cambiar el motor de arranque · no engancha'],
    ['el aire no enfría, cargarle gas', 'Cargar el gas del aire acondicionado'],
    ['el radiador no se cambia, solo se repara', 'Reparar el radiador'],
    ['las pastillas no se cambian, se revisan', 'Revisar las pastillas de freno'],
  ]) assert.equal(uno(texto), sale, texto);
  // Sin decir qué se le hace, se pregunta.
  assert.deepEqual(leer('la batería no carga').dudas.map((d) => [d.codigo, d.sugerencia]), [['accion', 'cambiar']]);
  // El elevavidrios termina en «s» y es uno solo: falta saber de cuál lado.
  assert.deepEqual(leer('el elevavidrios no sube, repararlo').dudas.map((d) => d.codigo), ['lado']);

  // Y las órdenes de no hacerlo siguen siéndolo.
  for (const texto of ['no cambiar las bandas', 'las bandas no se cambian', 'no le cambie las bandas', 'las bandas no hace falta cambiarlas', 'no cambia las bandas'])
    assert.deepEqual([leer(texto).trabajos.length, leer(texto).descartado.map((d) => d.pieza)], [0, ['bandas-freno']], texto);
});

test('Un ruido que se manda revisar es el trabajo, aunque nombre la puerta: no es de latonería', () => {
  const e = leer('revisar el sonido de la puerta');
  assert.deepEqual([e.trabajos.map((t) => t.nombre), e.noEntendi], [['Revisar «el sonido de la puerta»'], []]);
  assert.deepEqual(leer('cambiar la puerta').noEntendi.map((x) => x.latoneria), [true]);
});
