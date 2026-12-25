// Lo de mecánica dentro del registro del taller: qué se guarda con el carro (js/garaje.js) y qué dice su fila en
// Trabajos (js/trabajos.js). Lo que se dicta y se corrige está en mecanica-entender y mecanica-revision.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { abrirAlmacen, crearCarro, deserializarCarro, serializarCarro } from '../js/garaje.js';
import { enlaceDelCarro, entradaAMecanica, loDeMecanica, textoDeEntrega } from '../js/trabajos.js';

const PASTILLAS = { accion: 'cambiar', pieza: 'pastillas-freno', eje: 'del', lado: '', cantidad: 0, varias: true, incluye: [], falla: '', valor: 0, nombre: 'Cambiar las pastillas de freno delanteras' };
const HOY = new Date(2026, 11, 28, 14, 5);
const LAS_CINCO = new Date(2026, 11, 28, 17, 0).toISOString();
const DICTADO = {
  dicho: 'cambiarle las pastillas de adelante, dos ochenta, para las cinco',
  trabajos: [PASTILLAS],
  valor: 280000,
  manoDeObra: 90000,
  repuestos: 190000,
  abono: 0,
  entrega: LAS_CINCO,
  entregaConHora: true,
  garantia: { meses: 3, dias: 0, km: 0, ninguna: false },
  anotado: HOY.toISOString(),
};

test('un carro guarda lo de mecánica entero, y sale igual del registro y del borrador', async () => {
  const carro = crearCarro({ placa: 'DEM006', mecanica: DICTADO });
  assert.deepEqual(carro.mecanica, DICTADO);
  assert.deepEqual(deserializarCarro(serializarCarro(carro)).mecanica, DICTADO);
  const almacen = await abrirAlmacen({ indexedDB: new IDBFactory() });
  await almacen.guardar(carro);
  assert.deepEqual((await almacen.obtener('DEM006')).mecanica, DICTADO);
  // Volver a entrar por la misma placa, con otra foto, no le borra lo que ya tenía.
  const { carro: otraVez, nuevo } = await almacen.abrirOCrear('DEM006', { marca: 'Chevrolet' });
  assert.equal(nuevo, false);
  assert.deepEqual(otraVez.mecanica, DICTADO);
  assert.equal(otraVez.marca, 'Chevrolet');
  almacen.cerrar();
});

test('un carro sin mecánica lo dice con null, y uno que entró por mecánica y no se ha dictado queda marcado', () => {
  assert.equal(crearCarro({ placa: 'ABC123' }).mecanica, null);
  for (const nada of [undefined, null, 'cambiar', 7, []]) assert.equal(crearCarro({ mecanica: nada }).mecanica, null, String(nada));
  const vacia = crearCarro({ mecanica: {} }).mecanica;
  assert.deepEqual(vacia, { dicho: '', trabajos: [], valor: 0, manoDeObra: 0, repuestos: 0, abono: 0, entrega: '', entregaConHora: false, garantia: null, anotado: '' });
});

test('lo que no sirve de la mecánica se descarta, sin reventar ni perder lo bueno', () => {
  const { mecanica: m } = crearCarro({
    mecanica: {
      dicho: 'x'.repeat(900),
      trabajos: [
        { ...PASTILLAS, eje: 'arriba', lado: 'centro', cantidad: -4, varias: 'sí', incluye: ['disco-clutch', 7, ''], valor: 'gratis', otro: 'dato' },
        { accion: 'cambiar', pieza: 'x' }, // sin nombre no hay cómo mostrarlo
        null,
        'texto',
      ],
      valor: -5,
      manoDeObra: '90000',
      entrega: 'mañana',
      entregaConHora: 'sí',
      garantia: { meses: -3, km: '5000' },
      anotado: 'ayer',
    },
  });
  assert.equal(m.dicho.length, 600);
  assert.deepEqual(m.trabajos, [{ ...PASTILLAS, eje: '', varias: null, incluye: ['disco-clutch'] }]);
  assert.equal(m.valor, 0);
  assert.equal(m.manoDeObra, 90000);
  assert.equal(m.entrega, '');
  assert.equal(m.entregaConHora, false, 'sin fecha no hay hora');
  assert.deepEqual(m.garantia, { meses: 0, dias: 0, km: 5000, ninguna: false });
  assert.equal(m.anotado, '');
});

test('para cuándo quedó: hoy, mañana, ayer u otro día; con hora o solo el día', () => {
  const dia = (d, h = 17, min = 0) => new Date(2026, 11, d, h, min).toISOString();
  assert.equal(textoDeEntrega(dia(28), true, HOY), 'hoy, 5:00 p. m.');
  assert.equal(textoDeEntrega(dia(29, 10, 30), true, HOY), 'mañana, 10:30 a. m.');
  assert.equal(textoDeEntrega(dia(27, 0, 5), true, HOY), 'ayer, 12:05 a. m.');
  assert.equal(textoDeEntrega(dia(30, 12), true, HOY), 'mié 30 dic, 12:00 p. m.');
  assert.equal(textoDeEntrega(dia(29), false, HOY), 'mañana');
  assert.equal(textoDeEntrega(new Date(2027, 0, 4, 9).toISOString(), true, HOY), 'lun 4 ene 2027, 9:00 a. m.');
  assert.equal(textoDeEntrega('', true, HOY), '');
});

test('la fila dice el trabajo, el valor y para cuándo', () => {
  const carro = crearCarro({ placa: 'DEM006', mecanica: DICTADO });
  assert.deepEqual(loDeMecanica(carro, HOY), { trabajo: 'Cambiar las pastillas de freno delanteras', valor: '$ 280.000', entrega: 'para hoy, 5:00 p. m.', falta: false });
  const dos = crearCarro({ mecanica: { trabajos: [PASTILLAS, { ...PASTILLAS, nombre: 'Rectificar los discos' }] } });
  assert.deepEqual(loDeMecanica(dos, HOY), { trabajo: 'Cambiar las pastillas de freno delanteras y 1 trabajo más', valor: '', entrega: '', falta: false });
  const tres = crearCarro({ mecanica: { trabajos: [PASTILLAS, PASTILLAS, PASTILLAS] } });
  assert.equal(loDeMecanica(tres, HOY).trabajo, 'Cambiar las pastillas de freno delanteras y 2 trabajos más');
  // Entregado, la hora prometida ya no es noticia.
  assert.equal(loDeMecanica(crearCarro({ ...carro, entregado: LAS_CINCO }), HOY).entrega, '');
});

test('un carro que entró por mecánica y nadie ha dictado lo dice; si ya lleva piezas de pintura, no estorba', () => {
  const sinDictar = crearCarro({ placa: 'ABC123', mecanica: {} });
  assert.deepEqual(loDeMecanica(sinDictar, HOY), { trabajo: 'Mecánica: falta decir qué se le va a hacer', valor: '', entrega: '', falta: true });
  assert.equal(loDeMecanica(crearCarro({ placa: 'ABC123' }), HOY), null);
  assert.equal(loDeMecanica(crearCarro({ mecanica: {}, piezas: { capo: { estado: 'pendiente' } } }), HOY), null);
});

test('la fila abre donde está el trabajo: solo mecánica va a su página, y con piezas de pintura al 3D de siempre', () => {
  assert.equal(enlaceDelCarro(crearCarro({ placa: 'DEM006', mecanica: DICTADO })), 'mecanica.html?placa=DEM006');
  assert.equal(enlaceDelCarro(crearCarro({ placa: 'DEM006', mecanica: {} })), 'mecanica.html?placa=DEM006');
  assert.equal(enlaceDelCarro(crearCarro({ placa: 'DEM006' })), 'index.html?placa=DEM006');
  assert.equal(enlaceDelCarro(crearCarro({ placa: 'DEM006', mecanica: DICTADO, piezas: { capo: { estado: 'pendiente' } } })), 'index.html?placa=DEM006');
});

test('desde el 3D se llega a la mecánica: ofrece agregarla, o dice la que ya tiene', () => {
  assert.deepEqual(entradaAMecanica(crearCarro({ placa: 'DEM006' })), { href: 'mecanica.html?placa=DEM006', texto: '¿También lleva mecánica? Dilo hablando' });
  assert.deepEqual(entradaAMecanica(crearCarro({ placa: 'DEM006', mecanica: {} })), { href: 'mecanica.html?placa=DEM006', texto: '¿También lleva mecánica? Dilo hablando' });
  assert.deepEqual(entradaAMecanica(crearCarro({ placa: 'DEM006', mecanica: DICTADO })), { href: 'mecanica.html?placa=DEM006', texto: 'Mecánica: Cambiar las pastillas de freno delanteras' });
  assert.equal(entradaAMecanica(crearCarro()), null, 'sin placa no hay dónde guardarla');
});

// El 3D guarda el carro entero cada vez que se marca una pieza. Si la persona dicta la mecánica y vuelve con «atrás», el
// 3D tiene en la mano una copia del carro de antes: sin esto, marcar el capó borraba lo que se acababa de dictar.
test('guardar un carro con una copia vieja no le borra la mecánica, ni revive la que se quitó', async () => {
  const almacen = await abrirAlmacen({ indexedDB: new IDBFactory() });
  await almacen.guardar(crearCarro({ placa: 'DEM006', marca: 'Chevrolet' }));
  const enEl3D = await almacen.obtener('DEM006'); // la copia vieja
  await almacen.guardarMecanica('dem-006', DICTADO);
  enEl3D.piezas = { capo: { estado: 'pendiente' } };
  await almacen.guardar(enEl3D);
  let quedo = await almacen.obtener('DEM006');
  assert.deepEqual(quedo.mecanica, DICTADO, 'la mecánica se perdió');
  assert.deepEqual(Object.keys(quedo.piezas), ['capo'], 'la pieza sí quedó');
  assert.deepEqual(enEl3D.mecanica, DICTADO, 'y quien guardó se entera');

  const conMecanica = await almacen.obtener('DEM006');
  await almacen.guardarMecanica('DEM006', null);
  await almacen.guardar(conMecanica);
  quedo = await almacen.obtener('DEM006');
  assert.equal(quedo.mecanica, null, 'la que se quitó volvió');
  almacen.cerrar();
});

test('guardar la mecánica no toca lo demás del carro, mueve la fecha y crea el carro si no estaba', async () => {
  const almacen = await abrirAlmacen({ indexedDB: new IDBFactory() });
  const antes = await almacen.guardar(crearCarro({ placa: 'DEM006', marca: 'Chevrolet', linea: 'Captiva (nueva)', cobro: 50000, piezas: { capo: { estado: 'en-proceso' } } }), '2026-12-20T10:00:00.000Z');
  const despues = await almacen.guardarMecanica('DEM006', DICTADO, '2026-12-28T19:05:00.000Z');
  assert.deepEqual(despues, { ...antes, mecanica: DICTADO, actualizado: '2026-12-28T19:05:00.000Z' });
  assert.deepEqual(await almacen.obtener('DEM006'), despues);

  const nuevo = await almacen.guardarMecanica('ABC123', {}, '2026-12-28T19:05:00.000Z');
  assert.equal(nuevo.creado, '2026-12-28T19:05:00.000Z');
  assert.deepEqual(nuevo.mecanica.trabajos, []);
  assert.equal((await almacen.listar()).length, 2);
  await assert.rejects(almacen.guardarMecanica('', DICTADO), /Falta la placa/);
  almacen.cerrar();
});

// El visor necesita una tarjeta de video y aquí no corre; que la puerta esté en la página y que el visor la pinte sí se
// puede mirar. Con el dedo se prueba en el navegador de verdad (pruebas/datos-externos/mecanico-app).
test('la página del 3D trae la puerta a la mecánica y el visor la pinta con entradaAMecanica', async () => {
  const { readFile } = await import('node:fs/promises');
  const leer = (archivo) => readFile(new URL('../' + archivo, import.meta.url), 'utf8');
  const [pagina, visor] = await Promise.all([leer('index.html'), leer('js/visor.js')]);
  const hoja = pagina.slice(pagina.indexOf('<section class="hoja"'), pagina.indexOf('</section>', pagina.indexOf('<section class="hoja"')));
  assert.match(hoja, /<a id="mecanica" class="puerta-mecanica" hidden>/);
  assert.match(visor, /import \{ entradaAMecanica \} from '\.\/trabajos\.js';/);
  assert.match(visor, /const mecanica = entradaAMecanica\(carro\);/);
});
