// «Esto entendí» por dentro (js/mecanica/revision.js): lo que se dictó, las preguntas que quedan y cómo se corrige. Aquí no
// hay pantalla. La regla es la del dictado: nada se da por hecho, y no se guarda mientras quede algo por contestar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearCarro } from '../js/garaje.js';
import { accionesPara, agregarTrabajo, cambiarTrabajo, contestar, desdeGuardado, paraGuardar, ponerEntrega, ponerGarantia, ponerValor, preguntas, quitar, loQueFalta, revisar, sumar } from '../js/mecanica/revision.js';

const LUNES = new Date(2026, 11, 28, 14, 5);
const leer = (texto) => revisar(texto, { ahora: LUNES });
const nombres = (r) => r.trabajos.map((t) => t.nombre);
const claves = (r) => preguntas(r).map((p) => p.clave);
const responder = (r, codigo, valor) => {
  const p = preguntas(r).find((x) => x.codigo === codigo);
  assert.ok(p, 'no pregunta por ' + codigo + ': ' + claves(r));
  return contestar(r, p.clave, valor);
};
const hora = (iso) => {
  const d = new Date(iso);
  return d.getDate() + ' ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
};

const LA_DE_LA_HOJA = 'cambiarle las pastillas de freno de adelante y el chiflador, dos ochenta con todo, noventa de mano de obra, para las cinco';

test('la frase de la hoja: un trabajo, el valor, la hora y dos preguntas', () => {
  const r = leer(LA_DE_LA_HOJA);
  assert.equal(r.dicho, LA_DE_LA_HOJA);
  assert.deepEqual(nombres(r), ['Cambiar las pastillas de freno delanteras']);
  assert.deepEqual([r.valor.total, r.valor.manoDeObra], [280000, 90000]);
  assert.equal(hora(r.entrega.cuando), '28 17:00');
  const [valor, chiflador] = preguntas(r);
  assert.equal(preguntas(r).length, 2);
  assert.deepEqual([valor.tarjeta, valor.codigo, valor.pregunta], ['valor', 'miles', 'Dijiste «dos ochenta»: ¿son $ 280.000?']);
  assert.deepEqual([chiflador.tarjeta, chiflador.codigo, chiflador.dicho], [chiflador.clave, 'no-entendi', 'el chiflador']);

  const si = contestar(r, valor.clave, 280000);
  assert.equal(si.valor.total, 280000);
  assert.deepEqual(claves(si), [chiflador.clave]);
  assert.equal(preguntas(r).length, 2, 'contestar no daña lo de antes');
  assert.deepEqual(preguntas(quitar(si, chiflador.clave)), []);
});

test('si no dijo cuál día, se le pregunta el día; y «la próxima semana» no se busca entre las piezas', () => {
  const r = leer('cambiar la batería, 300 mil, para la próxima semana');
  const [q, ...otras] = preguntas(r);
  assert.deepEqual([q.codigo, q.tarjeta, q.pregunta, q.opciones], ['sin-dia', 'entrega', 'Dijiste «para la próxima semana»: ¿qué día queda?', []]);
  assert.deepEqual(otras, []);
  assert.deepEqual(preguntas(ponerEntrega(r, null)), [], '«todavía no se sabe» también contesta');
});

test('lo que no conoce se vuelve la pieza que se escoja, con el verbo que ya se había dicho', () => {
  const r = leer(LA_DE_LA_HOJA);
  const x = preguntas(r).find((p) => p.codigo === 'no-entendi');
  const con = agregarTrabajo(r, { pieza: 'correa-accesorios' }, { enVezDe: x.clave });
  assert.deepEqual(nombres(con), ['Cambiar las pastillas de freno delanteras', 'Cambiar la correa de accesorios']);
  assert.equal(preguntas(con).some((p) => p.codigo === 'no-entendi'), false);
  // Si la pieza que se escogió tiene adelante y atrás, se pregunta también ahí.
  const discos = agregarTrabajo(r, { pieza: 'discos-freno' }, { enVezDe: x.clave });
  assert.ok(preguntas(discos).some((p) => p.codigo === 'eje' && p.pregunta === 'Discos de freno: ¿los de adelante o los de atrás?'));
});

test('lo de latonería se dice aparte: no es una pieza que buscar', () => {
  const [p] = preguntas(leer('cambiarle el bómper'));
  assert.deepEqual([p.codigo, p.dicho, p.opciones], ['latoneria', 'el bómper', []]);
});

test('una palabra que puede ser varias piezas: al escoger, vuelve a mirar qué falta de esa pieza', () => {
  let r = leer('cambiarle la bomba, trescientos mil, mañana a las diez');
  assert.deepEqual(nombres(r), ['Cambiar «la bomba»']);
  r = responder(r, 'pieza', 'bomba-agua');
  assert.deepEqual(nombres(r), ['Cambiar la bomba de agua']);
  assert.deepEqual(preguntas(r), []);
  // Con un sistema entero, igual: «cambiarle los frenos» no dice qué se cambia.
  r = responder(leer('cambiarle los frenos'), 'general', 'pastillas-freno');
  assert.deepEqual(nombres(r), ['Cambiar las pastillas de freno']);
  r = responder(r, 'eje', 'tras');
  assert.deepEqual(nombres(r), ['Cambiar las pastillas de freno traseras']);
});

test('las preguntas de una misma pieza salen de a una, y en el orden en que se contestan', () => {
  let r = leer('el amortiguador, cuatrocientos cincuenta mil');
  assert.deepEqual(preguntas(r).map((p) => p.codigo), ['accion', 'eje', 'lado']);
  assert.equal(new Set(preguntas(r).map((p) => p.tarjeta)).size, 1);
  r = responder(r, 'accion', 'cambiar');
  r = responder(r, 'eje', 'del');
  r = responder(r, 'lado', 'izq');
  assert.deepEqual(nombres(r), ['Cambiar el amortiguador delantero izquierdo']);
  assert.deepEqual(preguntas(r), []);
  // «Los dos lados» ya no es uno.
  const dos = contestar(leer('cambiar el amortiguador de adelante'), 't1:lado', 'ambos');
  assert.deepEqual(nombres(dos), ['Cambiar los amortiguadores delanteros de los dos lados']);
  // Para revisar no hace falta saber cuál.
  assert.deepEqual(preguntas(responder(leer('el amortiguador'), 'accion', 'revisar')), []);
});

test('corregir un trabajo a mano: otra pieza no se queda con el lado de la anterior', () => {
  let r = leer('cambiar el amortiguador delantero izquierdo, y el aceite');
  assert.deepEqual(nombres(r), ['Cambiar el amortiguador delantero izquierdo', 'Cambiar el aceite del motor']);
  r = cambiarTrabajo(r, 't1', { pieza: 'bateria' });
  assert.deepEqual(nombres(r), ['Cambiar la batería', 'Cambiar el aceite del motor']);
  assert.deepEqual([r.trabajos[0].eje, r.trabajos[0].lado], [null, null]);
  r = cambiarTrabajo(r, 't2', { accion: 'completar' });
  assert.deepEqual(nombres(r), ['Cambiar la batería', 'Completar el aceite del motor']);
  // Una acción que no le sirve a la pieza nueva se pregunta otra vez: una batería no se «completa».
  r = cambiarTrabajo(r, 't2', { pieza: 'bujias' });
  assert.deepEqual(preguntas(r).map((p) => p.codigo), ['accion']);
  assert.deepEqual(nombres(quitar(r, 't2')), ['Cambiar la batería']);
  // Y un servicio no lleva pieza.
  assert.deepEqual(nombres(cambiarTrabajo(r, 't1', { servicio: 'alinear' })), ['Alineación', 'Bujías']);
});

test('lo que se le puede hacer a cada pieza', () => {
  assert.deepEqual(accionesPara('aceite-motor'), ['cambiar', 'completar', 'revisar']);
  assert.deepEqual(accionesPara('liquido-frenos'), ['cambiar', 'completar', 'purgar', 'revisar']);
  assert.deepEqual(accionesPara('gas-aire'), ['cargar', 'revisar']);
  assert.deepEqual(accionesPara('discos-freno').slice(0, 4), ['cambiar', 'revisar', 'reparar', 'rectificar']);
  assert.equal(accionesPara('bateria').includes('completar'), false);
});

test('el valor: se confirma, se escoge o se escribe; y no deja guardar cuentas que no dan', () => {
  // Con dos valores posibles, el que se toque.
  const dos = leer('cambiar la batería, mano de obra ochenta mil, repuestos cien mil, en total doscientos mil');
  assert.equal(preguntas(dos)[0].codigo, 'no-cuadra');
  assert.equal(responder(dos, 'no-cuadra', 180000).valor.total, 180000);
  // Escribirlo a mano contesta lo que hubiera pendiente del valor.
  const r = ponerValor(leer('cambiar las bujías, ciento veinte cada una'), { total: 480000, manoDeObra: 90000, abono: 100000 });
  assert.deepEqual([r.valor.total, r.valor.manoDeObra, r.abono], [480000, 90000, 100000]);
  assert.equal(preguntas(r).some((p) => p.tarjeta === 'valor'), false);
  assert.throws(() => ponerValor(r, { total: 80000, manoDeObra: 90000 }), /La mano de obra no puede ser más que el valor/);
  assert.throws(() => ponerValor(r, { total: 80000, abono: 90000 }), /El abono no puede ser más que el valor/);
  // En cero es «todavía no sé», y eso se puede.
  assert.deepEqual(ponerValor(r, { total: 0 }).valor, { total: 0, manoDeObra: 0, repuestos: 0 });
  // Los repuestos que se dictaron valen mientras sumen; si ya no, se quitan en vez de guardar una cuenta falsa.
  const partes = leer('cambiar la batería, mano de obra ochenta mil y los repuestos ciento veinte mil');
  assert.deepEqual(partes.valor, { total: 200000, manoDeObra: 80000, repuestos: 120000 });
  assert.deepEqual(ponerValor(partes, { total: 250000, manoDeObra: 80000 }).valor, { total: 250000, manoDeObra: 80000, repuestos: 0 });
});

test('un número que podría ser plata: «es otra cosa» lo suelta', () => {
  const r = leer('cambiar las pastillas de adelante del BMW 320, doscientos ochenta mil, para mañana a las 9');
  const p = preguntas(r).find((x) => x.codigo === 'otro-numero');
  assert.ok(p);
  const fuera = quitar(r, p.clave);
  assert.equal(fuera.valor.total, 280000);
  assert.deepEqual(preguntas(fuera), []);
});

test('la entrega: la hora que falta, la que se calculó y ponerla a mano', () => {
  const dia = leer('cambiar la batería, cuatrocientos mil, para el viernes');
  assert.deepEqual(preguntas(dia).map((p) => p.codigo), ['sin-hora']);
  // «Solo el día» también vale.
  const sinHora = contestar(dia, 'entrega:sin-hora', 'solo-el-dia');
  assert.deepEqual([preguntas(sinHora).length, sinHora.entrega.conHora], [0, false]);
  const puesta = ponerEntrega(dia, { cuando: new Date(2027, 0, 1, 16, 30), conHora: true });
  assert.deepEqual([hora(puesta.entrega.cuando), puesta.entrega.conHora, preguntas(puesta).length], ['1 16:30', true, 0]);
  const calculada = leer('cambiar la batería, cuatrocientos mil, se demora tres horas');
  assert.equal(preguntas(calculada)[0].codigo, 'calculada');
  assert.equal(hora(responder(calculada, 'calculada', calculada.entrega.cuando).entrega.cuando), '28 17:05');
  assert.equal(ponerEntrega(dia, null).entrega.cuando, '');
});

test('la garantía: la dicha queda, y «sin garantía» se pregunta porque la ley pide que el cliente lo acepte', () => {
  assert.deepEqual(leer('cambiar la batería, seis meses de garantía').garantia, { meses: 6, dias: 0, km: 0, ninguna: false });
  const sin = leer('cambiar la batería, sin garantía');
  assert.match(preguntas(sin)[0].pregunta, /Ley 1480/);
  assert.deepEqual(responder(sin, 'sin-garantia', 3).garantia, { meses: 3, dias: 0, km: 0, ninguna: false });
  assert.deepEqual(responder(sin, 'sin-garantia', 0).garantia, { meses: 0, dias: 0, km: 0, ninguna: true });
  assert.equal(ponerGarantia(sin, null).garantia, null);
  assert.deepEqual(preguntas(ponerGarantia(sin, null)), []);
});

test('se guarda lo que se ve, y el registro del taller lo recibe sin perder nada', () => {
  let r = leer('cambiarle las pastillas de adelante, que están gastadas, doscientos ochenta mil, noventa de mano de obra, para las cinco, abonó cien mil, tres meses de garantía');
  r = preguntas(r).reduce((x, p) => (p.opciones.length ? contestar(x, p.clave, p.opciones[0].valor) : quitar(x, p.clave)), r);
  const guardar = paraGuardar(r, LUNES);
  assert.deepEqual(crearCarro({ placa: 'DEM006', mecanica: guardar }).mecanica, guardar, 'el registro le quitó o le cambió algo');
  assert.equal(guardar.trabajos[0].nombre, 'Cambiar las pastillas de freno delanteras');
  assert.deepEqual([guardar.valor, guardar.manoDeObra, guardar.abono, hora(guardar.entrega), guardar.entregaConHora], [280000, 90000, 100000, '28 17:00', true]);
  assert.equal(guardar.anotado, LUNES.toISOString());
  // Y al abrirlo otro día es lo mismo, sin volver a preguntar.
  const otroDia = desdeGuardado(guardar);
  assert.deepEqual(preguntas(otroDia), []);
  assert.deepEqual(nombres(otroDia), nombres(r));
  assert.deepEqual(paraGuardar(otroDia, LUNES), guardar);
});

test('con algo por contestar, o sin ningún trabajo, no se guarda', () => {
  assert.throws(() => paraGuardar(leer(LA_DE_LA_HOJA), LUNES), /Faltan 2 respuestas/);
  assert.throws(() => paraGuardar(leer(''), LUNES), /Falta decir qué se le hace/);
  assert.throws(() => paraGuardar(desdeGuardado(null), LUNES), /Falta decir qué se le hace/);
});

test('decir algo más: los trabajos se agregan, la hora que ya estaba queda, y del valor se pregunta', () => {
  const antes = desdeGuardado(paraGuardar(contestar(leer('cambiarle las pastillas de adelante, doscientos ochenta mil, para las cinco'), 'valor:miles', 280000), LUNES));
  const mas = sumar(antes, leer('y el aceite del motor, ahora son trescientos cincuenta mil'));
  assert.deepEqual(nombres(mas), ['Cambiar las pastillas de freno delanteras', 'Aceite del motor']);
  assert.equal(hora(mas.entrega.cuando), '28 17:00', 'de la hora no dijo nada: queda la que estaba');
  assert.deepEqual(preguntas(mas).map((p) => p.tarjeta), ['t2', 'valor'], 'pregunta solo por lo nuevo');
  const p = preguntas(mas)[1];
  assert.equal(p.pregunta, 'Tenías $ 280.000 y ahora dijiste $ 350.000: ¿cuánto vale todo?');
  assert.deepEqual(p.opciones, [{ valor: 350000, nombre: 'Todo vale $ 350.000' }, { valor: 630000, nombre: 'Se suman: $ 630.000' }]);
  assert.equal(contestar(mas, p.clave, 630000).valor.total, 630000);
  assert.deepEqual(preguntas(contestar(mas, p.clave, 350000)).map((x) => x.tarjeta), ['t2']);
  // El mismo valor dicho otra vez no se pregunta; y «dos ochenta» no se pregunta dos veces.
  assert.deepEqual(preguntas(sumar(antes, leer('son doscientos ochenta mil'))), []);
  assert.deepEqual(preguntas(sumar(antes, leer('cambiar la batería, cuatro cincuenta'))).map((x) => x.codigo), ['otro-valor']);
  assert.equal(new Set(mas.trabajos.map((t) => t.clave)).size, 2);
  // Repetir lo que ya estaba no lo duplica.
  assert.equal(sumar(antes, leer('cambiarle las pastillas de adelante y la batería')).trabajos.length, 2);
  assert.match(mas.dicho, /para las cinco.*trescientos cincuenta mil/s);
});

test('corregir la mano de obra no le cambia el valor a todo', () => {
  const r = leer('cambiar la batería, doscientos ochenta mil con todo, mano de obra noventa mil, no, ochenta mil');
  const p = preguntas(r).find((x) => x.codigo === 'corregido');
  assert.match(p.pregunta, /mano de obra/);
  const ochenta = contestar(r, p.clave, 80000);
  assert.deepEqual([ochenta.valor.total, ochenta.valor.manoDeObra], [280000, 80000]);
  assert.deepEqual([contestar(r, p.clave, 90000).valor.total, contestar(r, p.clave, 90000).valor.manoDeObra], [280000, 90000]);
});

test('si el valor salió de sumar las partes, confirmar una parte no se come la otra', () => {
  const r = leer('cambiar la batería, noventa la mano de obra y los repuestos ciento noventa');
  const p = preguntas(r).find((x) => x.codigo === 'miles');
  assert.ok(p, claves(r).join());
  const bien = contestar(r, p.clave, p.opciones[0].valor);
  assert.deepEqual(bien.valor, { total: 280000, manoDeObra: 90000, repuestos: 190000 });
});

test('quitar un trabajo que tenía su propio valor pregunta en cuánto queda', () => {
  let r = leer('cambiar las pastillas de adelante, doscientos ochenta mil, y el aceite del motor, ciento veinte mil');
  r = responder(r, 'suma', 400000);
  const aceite = r.trabajos.find((t) => t.pieza === 'aceite-motor');
  r = quitar(r, aceite.clave);
  const [p] = preguntas(r);
  assert.equal(p.pregunta, 'Quitaste algo que valía $ 120.000: ¿el valor queda en $ 280.000?');
  assert.equal(contestar(r, p.clave, 280000).valor.total, 280000);
  assert.equal(contestar(r, p.clave, 400000).valor.total, 400000);
});

test('un sistema entero también se cambia completo, y al abrirlo otra vez no vuelve a preguntar', () => {
  let r = leer('cambiarle el motor, tres millones');
  const p = preguntas(r).find((x) => x.codigo === 'general');
  assert.equal(p.opciones.at(-1).nombre, 'El motor completo');
  r = contestar(r, p.clave, p.opciones.at(-1).valor);
  assert.deepEqual(preguntas(r), []);
  assert.deepEqual(nombres(r), ['Cambiar el motor']);
  assert.deepEqual(preguntas(desdeGuardado(paraGuardar(r, LUNES))), []);
});

test('si al contestar queda igual a otro trabajo, es uno solo', () => {
  const antes = desdeGuardado(paraGuardar(leer('cambiar las pastillas de adelante, doscientos ochenta mil'), LUNES));
  const r = sumar(antes, leer('cambiar las pastillas'));
  assert.equal(r.trabajos.length, 2);
  assert.deepEqual(nombres(responder(r, 'eje', 'del')), ['Cambiar las pastillas de freno delanteras']);
  assert.equal(responder(r, 'eje', 'tras').trabajos.length, 2);
});

test('decir después la mano de obra no reemplaza el valor: pregunta si va por dentro', () => {
  const antes = desdeGuardado(paraGuardar(leer('cambiar la batería, doscientos ochenta mil'), LUNES));
  const r = sumar(antes, leer('la mano de obra son noventa mil'));
  assert.deepEqual([r.valor.total, r.valor.manoDeObra], [280000, 90000]);
  const p = preguntas(r).find((x) => x.codigo === 'parte');
  assert.deepEqual(p.opciones.map((o) => o.valor), [280000, 370000]);
  assert.deepEqual([contestar(r, p.clave, 370000).valor.total, contestar(r, p.clave, 370000).valor.manoDeObra], [370000, 90000]);
  // Y un abono solo tampoco toca el valor.
  const conAbono = sumar(antes, leer('abonó cien mil'));
  assert.deepEqual([conAbono.valor.total, conAbono.abono, preguntas(conAbono).length], [280000, 100000, 0]);
  assert.equal(preguntas(sumar(antes, leer('abonó quinientos mil')))[0].codigo, 'abono-mayor');
});

test('lo que no entendió guarda el verbo con que se dijo', () => {
  const verbo = (texto) => leer(texto).raros.map((x) => x.accion);
  assert.deepEqual(verbo('cambiarle el frumiscio'), ['cambiar']);
  assert.deepEqual(verbo('ponerle un frumiscio'), ['poner']);
  assert.deepEqual(verbo('encamisar el bloque'), [null]);
  // «Ponerle» un líquido es completarlo, y ponerle otra cosa es cambiarla.
  const r = leer('ponerle un frumiscio');
  assert.deepEqual(nombres(agregarTrabajo(r, { pieza: 'refrigerante' }, { enVezDe: r.raros[0].clave })), ['Completar el refrigerante']);
  assert.deepEqual(nombres(agregarTrabajo(r, { pieza: 'bateria' }, { enVezDe: r.raros[0].clave })), ['Cambiar la batería']);
  const m = leer('encamisar el bloque');
  assert.deepEqual(preguntas(agregarTrabajo(m, { pieza: 'pistones' }, { enVezDe: m.raros[0].clave })).map((p) => p.codigo), ['accion']);
});

test('Lo que no está en la lista se puede dejar con sus palabras: no frena al que está trabajando', () => {
  let r = leer('cambiarle el chiflador y revisar los frenos');
  const raro = r.raros[0].clave;
  r = agregarTrabajo(r, { dicho: 'el chiflador' }, { enVezDe: raro });
  assert.deepEqual([nombres(r), r.raros.length, loQueFalta(r)], [['Revisar los frenos', 'Cambiar «el chiflador»'], 0, '']);
  assert.equal(paraGuardar(r, LUNES).trabajos[1].nombre, 'Cambiar «el chiflador»');
  // Escrito a mano y sin decir qué se le hace: se pregunta.
  r = agregarTrabajo(leer('revisar los frenos'), { dicho: 'sensor MAP' });
  assert.deepEqual(preguntas(r).map((d) => [d.codigo, d.pregunta]), [['accion', '«sensor MAP»: ¿qué se le hace?']]);
  r = contestar(r, preguntas(r)[0].clave, 'cambiar');
  assert.deepEqual(nombres(r), ['Revisar los frenos', 'Cambiar «sensor MAP»']);
});

test('«¿Cuál bomba?»: si no es ninguna de esas, queda con sus palabras y no vuelve a preguntar', () => {
  let r = leer('cambiar la bomba');
  assert.equal(preguntas(r)[0].codigo, 'pieza');
  r = cambiarTrabajo(r, r.trabajos[0].clave, { dicho: 'la bomba de vacío' });
  assert.deepEqual([nombres(r), loQueFalta(r)], [['Cambiar «la bomba de vacío»'], '']);
});

test('Al escoger un lado a mano queda una sola pieza; con los dos ejes, las dos de ese lado', () => {
  let r = leer('cambiar los 4 amortiguadores');
  const { clave } = r.trabajos[0];
  r = cambiarTrabajo(r, clave, { eje: 'del' });
  r = cambiarTrabajo(r, clave, { lado: 'izq' });
  assert.deepEqual(nombres(r), ['Cambiar el amortiguador delantero izquierdo']);
  r = cambiarTrabajo(r, clave, { eje: 'ambos' });
  assert.deepEqual(nombres(r), ['Cambiar los amortiguadores izquierdos de adelante y de atrás']);
  r = cambiarTrabajo(r, clave, { lado: 'ambos', eje: 'tras' });
  assert.deepEqual(nombres(r), ['Cambiar los amortiguadores traseros de los dos lados']);
});
