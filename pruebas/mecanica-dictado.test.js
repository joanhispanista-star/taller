// El micrófono para dictar (js/mecanica/dictado.js), con un reconocedor de mentira y el reloj parado. Lo que cuida: que no
// se pierda ni se repita una palabra, que el micrófono nunca se quede abierto solo, y que en el iPhone no se encienda uno
// que no entrega nada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comoSeDicta, crearDictado } from '../js/mecanica/dictado.js';
import { crearVoz } from './voz-de-mentira.js';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 27_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.1 Mobile/15E148 Safari/604.1';
const CHROME_EN_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/145.0.0.0 Mobile/15E148 Safari/604.1';
const IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15';
const ANDROID = 'Mozilla/5.0 (Linux; Android 16; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36';
const COMPUTADOR = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36';

// Abre el dictado con el reloj parado. `estado` es lo último que supo la pantalla.
function abrir(t, { android = false } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const voz = crearVoz();
  const visto = [];
  const dictado = crearDictado({ Reconocedor: voz.Reconocedor, android, alCambiar: (e) => visto.push(e) });
  // El reloj de Node salta de una vez: lo que se programe durante el salto espera al siguiente. De ahí los 20 de más.
  const pasan = (ms) => {
    t.mock.timers.tick(ms);
    if (ms > 100) t.mock.timers.tick(20);
  };
  return { voz, dictado, visto, pasan, get estado() { return visto.at(-1); } };
}

test('dónde se dicta: en iPhone y iPad con el micrófono del teclado, y en lo demás con el botón', () => {
  const R = crearVoz().Reconocedor;
  assert.equal(comoSeDicta({ userAgent: IPHONE, maxTouchPoints: 5, Reconocedor: R }), 'teclado');
  assert.equal(comoSeDicta({ userAgent: CHROME_EN_IPHONE, maxTouchPoints: 5, Reconocedor: R }), 'teclado');
  assert.equal(comoSeDicta({ userAgent: IPAD, maxTouchPoints: 5, Reconocedor: R }), 'teclado');
  assert.equal(comoSeDicta({ userAgent: ANDROID, maxTouchPoints: 5, Reconocedor: R }), 'android');
  assert.equal(comoSeDicta({ userAgent: COMPUTADOR, maxTouchPoints: 0, Reconocedor: R }), 'computador');
  // Sin reconocedor (Firefox), queda la caja.
  assert.equal(comoSeDicta({ userAgent: ANDROID, maxTouchPoints: 5, Reconocedor: undefined }), 'teclado');
});

test('en el computador: se ve lo que va oyendo, y al parar llega completo', (t) => {
  const a = abrir(t);
  a.dictado.empezar();
  assert.equal(a.estado.estado, 'abriendo');
  a.pasan(10);
  assert.equal(a.estado.estado, 'oyendo');
  const { lang, continuous, interimResults, maxAlternatives } = a.voz.ultima;
  assert.deepEqual({ lang, continuous, interimResults, maxAlternatives }, { lang: 'es-CO', continuous: true, interimResults: true, maxAlternatives: 1 });
  a.voz.ultima.di([{ t: 'cambiarle las pastillas' }]);
  assert.equal(a.estado.texto, 'Cambiarle las pastillas');
  a.voz.ultima.di([{ t: 'cambiarle las pastillas de adelante', f: true }, { t: ' doscientos ochenta' }]);
  assert.equal(a.estado.texto, 'Cambiarle las pastillas de adelante, doscientos ochenta', 'una pausa es una coma: separa la pieza del valor');
  a.dictado.parar();
  assert.equal(a.estado.estado, 'cerrando');
  a.pasan(20);
  assert.deepEqual([a.estado.estado, a.estado.texto, a.estado.aviso], ['quieto', 'Cambiarle las pastillas de adelante, doscientos ochenta', '']);
  assert.equal(a.voz.abiertas.length, 1);
});

test('lo que ya estaba escrito no se borra', (t) => {
  const a = abrir(t);
  a.dictado.empezar('Cambiar el aceite.  ');
  a.pasan(10);
  a.voz.ultima.di([{ t: 'y las bujías', f: true }]);
  assert.equal(a.estado.texto, 'Cambiar el aceite. y las bujías');
  // Si no dijo nada, queda lo que había.
  const b = abrir({ mock: { timers: { enable() {}, tick: t.mock.timers.tick.bind(t.mock.timers) } } });
  b.dictado.empezar('Cambiar el aceite');
  b.pasan(10);
  b.dictado.parar();
  b.pasan(20);
  assert.equal(b.estado.texto, 'Cambiar el aceite');
});

test('en el computador el micrófono no se queda abierto: a los 15 segundos callado se cierra solo y entrega', (t) => {
  const a = abrir(t);
  a.dictado.empezar();
  a.pasan(10);
  a.voz.ultima.di([{ t: 'cambiar la batería' }]);
  a.pasan(14000);
  assert.equal(a.estado.estado, 'oyendo', 'pensar un rato no es haber terminado');
  a.voz.ultima.di([{ t: 'cambiar la batería cuatrocientos mil' }]);
  a.pasan(14000);
  assert.equal(a.estado.estado, 'oyendo', 'cada palabra nueva vuelve a contar');
  a.pasan(1100);
  assert.deepEqual([a.estado.estado, a.estado.texto], ['quieto', 'Cambiar la batería cuatrocientos mil']);
  assert.equal(a.estado.aviso, 'callado');
});

test('si se enciende y no entrega nada, lo dice a los 8 segundos y se cierra a los 20', (t) => {
  const a = abrir(t);
  a.dictado.empezar();
  a.pasan(10);
  a.pasan(7900);
  assert.equal(a.estado.aviso, '');
  a.pasan(200);
  assert.deepEqual([a.estado.estado, a.estado.aviso], ['oyendo', 'no-oigo']);
  // Si al fin oye algo, el aviso se quita.
  a.voz.ultima.di([{ t: 'cambiar' }]);
  assert.equal(a.estado.aviso, '');

  const b = abrir({ mock: { timers: { enable() {}, tick: t.mock.timers.tick.bind(t.mock.timers) } } });
  b.dictado.empezar();
  b.pasan(10);
  b.pasan(20100);
  assert.deepEqual([b.estado.estado, b.estado.aviso, b.estado.texto], ['quieto', 'no-oigo', '']);
});

test('en Android cada frase es una sesión: se vuelve a abrir, y lo que repite no se escribe dos veces', (t) => {
  const a = abrir(t, { android: true });
  a.dictado.empezar();
  a.pasan(10);
  assert.equal(a.voz.ultima.continuous, false);
  // Android da por definitivo cada borrador, y cada uno trae otra vez el anterior.
  a.voz.ultima.di([{ t: 'cambiarle', f: true }]);
  a.voz.ultima.di([{ t: 'cambiarle', f: true }, { t: 'cambiarle las pastillas', f: true }]);
  a.voz.ultima.di([{ t: 'cambiarle', f: true }, { t: 'cambiarle las pastillas', f: true }, { t: 'cambiarle las pastillas de adelante', f: true }]);
  assert.equal(a.estado.texto, 'Cambiarle las pastillas de adelante');
  a.voz.ultima.acaba();
  assert.equal(a.voz.abiertas.length, 2, 'se vuelve a abrir solo');
  assert.equal(a.estado.estado, 'oyendo', 'la pantalla no parpadea mientras tanto');
  a.pasan(10);
  a.voz.ultima.di([{ t: 'dos ochenta con todo', f: true }]);
  assert.equal(a.estado.texto, 'Cambiarle las pastillas de adelante, dos ochenta con todo');
  a.dictado.parar();
  a.pasan(20);
  assert.deepEqual([a.estado.estado, a.estado.texto], ['quieto', 'Cambiarle las pastillas de adelante, dos ochenta con todo']);
  assert.equal(a.voz.abiertas.length, 2);
});

test('en Android dos sesiones seguidas en silencio son que ya terminó', (t) => {
  const a = abrir(t, { android: true });
  a.dictado.empezar();
  a.pasan(10);
  a.voz.ultima.di([{ t: 'cambiar la batería', f: true }]);
  a.voz.ultima.acaba();
  a.pasan(10);
  a.voz.ultima.acaba('no-speech');
  assert.equal(a.voz.abiertas.length, 3);
  a.pasan(10);
  a.voz.ultima.acaba('no-speech');
  assert.equal(a.voz.abiertas.length, 3);
  assert.deepEqual([a.estado.estado, a.estado.texto, a.estado.aviso], ['quieto', 'Cambiar la batería', 'callado']);
});

test('hay teléfonos que solo abren el micrófono con un toque: al reabrir no es que esté bloqueado', (t) => {
  for (const niega of ['lanza', 'error']) {
    const reloj = { mock: { timers: { enable() {}, tick: (ms) => t.mock.timers.tick(ms) } } };
    if (niega === 'lanza') t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
    const a = abrir(reloj, { android: true });
    a.dictado.empezar();
    a.pasan(10);
    a.voz.ultima.di([{ t: 'cambiar la batería', f: true }]);
    a.voz.niega = niega;
    a.voz.ultima.acaba();
    a.pasan(20);
    assert.deepEqual([a.estado.estado, a.estado.texto, a.estado.aviso], ['quieto', 'Cambiar la batería', ''], niega);
  }
});

test('lo que no deja oír se dice con su nombre, y lo que ya se había oído queda', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const reloj = { mock: { timers: { enable() {}, tick: (ms) => t.mock.timers.tick(ms) } } };
  for (const niega of ['lanza', 'error']) {
    const a = abrir(reloj);
    a.voz.niega = niega;
    a.dictado.empezar();
    a.pasan(20);
    assert.deepEqual([a.estado.estado, a.estado.aviso], ['quieto', 'bloqueado'], niega);
  }
  for (const [error, aviso] of [['network', 'sin-internet'], ['audio-capture', 'sin-microfono'], ['language-not-supported', 'no-sirve'], ['algo-raro', 'no-sirve']]) {
    const a = abrir(reloj);
    a.dictado.empezar();
    a.pasan(10);
    a.voz.ultima.di([{ t: 'cambiar la batería', f: true }, { t: ' y las' }]);
    a.voz.ultima.acaba(error);
    assert.deepEqual([a.estado.estado, a.estado.aviso, a.estado.texto], ['quieto', aviso, 'Cambiar la batería, y las'], error);
  }
});

test('si al parar no contesta, a los 4 segundos se cierra con lo que había', (t) => {
  const a = abrir(t);
  a.voz.sorda = true;
  a.dictado.empezar();
  a.pasan(10);
  a.voz.ultima.di([{ t: 'cambiar la batería' }]);
  a.dictado.parar();
  a.pasan(3900);
  assert.equal(a.estado.estado, 'cerrando');
  a.pasan(200);
  assert.deepEqual([a.estado.estado, a.estado.texto, a.voz.abortos], ['quieto', 'Cambiar la batería', 1]);
});

test('salir de la pantalla suelta el micrófono y no se vuelve a saber de él', (t) => {
  const a = abrir(t);
  a.dictado.empezar();
  a.pasan(10);
  a.voz.ultima.di([{ t: 'cambiar' }]);
  const cuantos = a.visto.length;
  a.dictado.soltar();
  a.pasan(30000);
  assert.equal(a.visto.length, cuantos);
  assert.equal(a.voz.abortos, 1);
  assert.equal(a.voz.ultima.viva, false);
  // Y tocar dos veces no abre dos.
  a.dictado.empezar();
  a.dictado.empezar();
  assert.equal(a.voz.abiertas.length, 2);
});

test('una pausa en la mitad de un número no lo parte', (t) => {
  const a = abrir(t);
  a.dictado.empezar();
  a.pasan(10);
  a.voz.ultima.di([{ t: 'cambiar la batería doscientos', f: true }, { t: ' ochenta mil', f: true }, { t: ' con todo' }]);
  assert.equal(a.estado.texto, 'Cambiar la batería doscientos ochenta mil, con todo');
  // Un borrador que Chrome parte en dos (lo seguro y lo que apenas adivina) no lleva coma.
  a.voz.ultima.di([{ t: 'cambiar la' }, { t: ' batería' }]);
  assert.equal(a.estado.texto, 'Cambiar la batería');
});
