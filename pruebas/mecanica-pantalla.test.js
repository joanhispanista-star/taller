// La página donde el mecánico dice qué se le va a hacer al carro (mecanica.html con js/mecanica/pantalla.js), sobre el
// navegador de mentira, con el registro sobre fake-indexeddb y un reconocedor de voz falso. El 3D (carro-por-dentro.js)
// pide una tarjeta de video: aquí se cambia por uno que anota lo que le piden, y el de verdad se mira en Edge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb';
import { abrirAlmacen, crearCarro, deserializarCarro, serializarCarro } from '../js/garaje.js';
import { CLAVE_GUARDADO } from '../js/estado.js';
import { escoger, escribir, espera, ponerPagina, tocar } from './dom-de-mentira.js';
import { crearVoz } from './voz-de-mentira.js';

const TRES_D = `export const irTrayendo = async (carro) => { globalThis.__tresD.calientes.push(carro.placa); };
export async function abrirCarroPorDentro(o) {
  const v = globalThis.__tresD;
  v.abiertos.push(o);
  o.alDecir('Armando las piezas…');
  await v.espera;
  if (v.falla) throw new Error(v.falla);
  return { credito: 'Fotos: alguien', deVerdad: true, aviso: '', ...v.sale, ver: (vista, trabajo) => v.vistas.push(vista + ' ' + trabajo.pieza), soltar: () => v.soltados++ };
}`;
registerHooks({
  resolve(especificador, contexto, siguiente) {
    if (especificador.endsWith('/carro-por-dentro.js')) return { url: 'data:text/javascript,' + encodeURIComponent(TRES_D), shortCircuit: true };
    return siguiente(especificador, contexto);
  },
});

const PAGINA = new URL('../mecanica.html', import.meta.url);
const LUNES = new Date(2026, 11, 28, 14, 5);
const IPHONE = { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Version/27.0 Mobile/15E148 Safari/604.1', maxTouchPoints: 5 };
const ANDROID = { userAgent: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36', maxTouchPoints: 5 };
const FRASE = 'cambiarle las pastillas de freno de adelante y el chiflador, dos ochenta con todo, noventa de mano de obra, para las cinco';
const CLARA = 'cambiarle las pastillas de freno de adelante, 280 mil, para las 5 de la tarde';
let vez = 0;

async function abrir(t, { placa = 'DEM006', mas = '', aparato = IPHONE, voz = crearVoz(), fabrica = new IDBFactory(), local = new Map(), sesion = new Map(), historia = null, confirmar = () => true, tresD = {} } = {}) {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ['Date'], now: LUNES });
  t.mock.method(console, 'warn', () => {});
  const pagina = ponerPagina({ archivo: PAGINA, url: 'http://x/taller/mecanica.html?placa=' + placa + mas, local, sesion, historia, confirmar });
  Object.defineProperty(globalThis, 'navigator', { value: aparato, configurable: true });
  globalThis.webkitSpeechRecognition = voz.Reconocedor;
  globalThis.indexedDB = fabrica;
  globalThis.__tresD = { abiertos: [], vistas: [], calientes: [], soltados: 0, falla: '', espera: null, sale: {}, ...tresD };
  vez += 1;
  await import('../js/mecanica/pantalla.js?vez=' + vez);
  await window.__mecanica.listo;
  const { n } = pagina;
  // El botón (o enlace) que dice eso, de los que se pueden tocar ahora.
  const boton = (texto) => {
    const hay = pagina.documento.body.todos((x) => /^(BUTTON|A)$/.test(x.tagName) && x.seVe && x.alAlcance && (x.texto === texto || x.getAttribute('aria-label') === texto));
    assert.equal(hay.length, 1, `«${texto}» está ${hay.length} veces. Hay: ` + pagina.documento.body.todos((x) => /^(BUTTON|A)$/.test(x.tagName) && x.seVe && x.alAlcance).map((x) => x.texto || x.getAttribute('aria-label')).join(' | '));
    return hay[0];
  };
  const decir = async (texto) => {
    await escribir(n('dicho'), texto);
    await tocar(n('listo'));
  };
  const enElRegistro = async () => (await abrirAlmacen({ indexedDB: fabrica })).obtener(placa);
  return Object.assign(pagina, { boton, decir, voz, fabrica, local, sesion, enElRegistro, toca: (texto) => tocar(boton(texto)) });
}

const seVe = (p) => ['decir', 'trabajo', 'dentro', 'sola', 'video'].filter((id) => p.n(id).seVe).join();

async function conTrabajo(t, mecanica, datos = {}) {
  const fabrica = new IDBFactory();
  const almacen = await abrirAlmacen({ indexedDB: fabrica });
  await almacen.guardar(crearCarro({ placa: 'DEM006', marca: 'Chevrolet', linea: 'Captiva', ...datos }));
  await almacen.guardarMecanica('DEM006', mecanica, new Date(2026, 11, 28, 9, 0).toISOString());
  return fabrica;
}
const PASTILLAS = { accion: 'cambiar', pieza: 'pastillas-freno', eje: 'del', nombre: 'Cambiar las pastillas de freno delanteras' };

// ---------- Decirlo ----------

test('En el iPhone el botón redondo lleva a la caja y no enciende el micrófono de la página, que ahí no entrega nada', async (t) => {
  const p = await abrir(t);
  const { n } = p;
  assert.equal(seVe(p), 'decir');
  assert.equal(document.title, 'Cabina · Mecánica DEM 006');
  assert.match(n('decir').texto, /^Dime qué se le va a hacer El trabajo, cuánto vale y para cuándo\./);
  assert.equal(n('volver').texto, '‹ Trabajos');
  assert.equal(n('volver').href, 'garaje.html');
  assert.equal(n('placa').texto, 'DEM 006');
  assert.equal(n('listo').hidden, true, 'no hay nada que entender todavía');
  await tocar(n('microfono'));
  assert.equal(document.activeElement, n('dicho'));
  assert.equal(p.voz.abiertas.length, 0);
  assert.match(n('microfono').texto, /teclado/);
  await p.decir(FRASE);
  assert.equal(seVe(p), 'trabajo');
});

test('En Android se toca, se habla, se vuelve a tocar y sale lo que entendió', async (t) => {
  const p = await abrir(t, { aparato: ANDROID });
  const { n, voz } = p;
  assert.equal(n('microfono').texto, 'Toca y dímelo');
  await tocar(n('microfono'));
  await espera(25);
  assert.equal(n('microfono').texto, 'Te estoy oyendo · toca para parar');
  assert.equal(n('dicho').readOnly, true, 'mientras oye no se escribe encima');
  voz.ultima.di([{ t: 'cambiarle las pastillas de freno de adelante' }]);
  assert.equal(n('dicho').value, 'Cambiarle las pastillas de freno de adelante');
  assert.equal(n('listo').hidden, true, 'todavía está hablando');
  await tocar(n('microfono'));
  await espera(40);
  assert.equal(seVe(p), 'trabajo');
  assert.match(n('tarjetas').texto, /Cambiar las pastillas de freno delanteras/);
  assert.equal(n('dicho').readOnly, false);
});

test('Si el micrófono no se deja usar, lo dice y queda la caja', async (t) => {
  const p = await abrir(t, { aparato: ANDROID });
  const { n, voz } = p;
  voz.niega = 'error';
  await tocar(n('microfono'));
  await espera(40);
  assert.equal(seVe(p), 'decir');
  assert.match(n('dictado-aviso').texto, /no deja usar el micrófono/);
  assert.equal(n('microfono').texto, 'Toca y dímelo');
  await tocar(n('microfono'));
  await espera(25);
  assert.equal(n('dictado-aviso').hidden, true, 'al volver a intentarlo se quita');
  voz.ultima.di([{ t: 'cambiar la batería' }]);
  voz.ultima.acaba('network');
  await espera(20);
  assert.match(n('dictado-aviso').texto, /[Ii]nternet/);
  assert.equal(seVe(p), 'decir', 'si se cortó solo, él decide si ya terminó');
  await tocar(n('listo'));
  assert.match(n('tarjetas').texto, /Cambiar la batería/);
});

test('Al salir de la pantalla el micrófono se apaga', async (t) => {
  const p = await abrir(t, { aparato: ANDROID, fabrica: await conTrabajo(t, { trabajos: [PASTILLAS] }) });
  await p.toca('Decir otra cosa');
  await tocar(p.n('microfono'));
  await espera(25);
  await tocar(p.n('volver'));
  await espera(20);
  assert.equal(seVe(p), 'trabajo');
  assert.equal(p.voz.abortos, 1);
});

// ---------- «Esto entendí» ----------

test('«Esto entendí»: cada cosa en su tarjeta, con lo que falta por contestar, y no deja guardar hasta que se conteste', async (t) => {
  const p = await abrir(t);
  const { n } = p;
  await p.decir(FRASE);
  assert.equal(n('trabajo-titulo').texto, 'Esto entendí');
  assert.equal(n('volver').texto, '‹ Hablar otra vez');
  assert.equal(
    n('tarjetas').texto,
    'Trabajo Cambiar las pastillas de freno delanteras ' +
      'Valor $ 280.000 de eso, mano de obra $ 90.000 Dijiste «dos ochenta»: ¿son $ 280.000? Sí No, corregir ' +
      'Entrega Hoy, 5:00 p. m. ' +
      'No conozco «el chiflador» No lo anoto hasta que me digas qué es. Buscar la pieza Quitar'
  );
  assert.equal(n('guardar').texto, 'Faltan 2 respuestas');
  assert.equal(n('guardar').disabled, true);
  await p.toca('Sí');
  assert.equal(n('guardar').texto, 'Falta 1 respuesta');
  await p.toca('Quitar');
  assert.equal(n('guardar').texto, 'Guardar y ver la pieza');
  assert.equal((await p.enElRegistro())?.mecanica ?? null, null, 'nada se guarda antes de confirmar');
  await tocar(n('guardar'));
  const { mecanica } = await p.enElRegistro();
  assert.deepEqual(
    [mecanica.trabajos.map((x) => x.nombre), mecanica.valor, mecanica.manoDeObra, new Date(mecanica.entrega).getHours(), mecanica.dicho],
    [['Cambiar las pastillas de freno delanteras'], 280000, 90000, 17, FRASE]
  );
  assert.equal(seVe(p), 'dentro');
});

test('Cada tarjeta pregunta una cosa a la vez, y lo que se contesta con un número se contesta con un número', async (t) => {
  const p = await abrir(t);
  const { n } = p;
  await p.decir('cambiar la bomba y los amortiguadores, para las tres de la mañana');
  assert.match(n('tarjetas').texto, /¿Cuál bomba\? Bomba de agua Bomba de gasolina .* Es otra pieza/);
  assert.match(n('tarjetas').texto, /¿para cuándo queda\? martes 29, 3:00 a\. m\. Corregir/);
  await p.toca('Bomba de agua');
  await p.toca('Atrás');
  await p.toca('martes 29, 3:00 a. m.');
  assert.match(n('tarjetas').texto, /^Trabajo Cambiar la bomba de agua Trabajo Cambiar los amortiguadores traseros /);
  assert.equal(n('guardar').disabled, false);
});

test('Lo que no conoció se busca y se escoge; toma el verbo que él ya había dicho', async (t) => {
  const p = await abrir(t);
  const { n } = p;
  await p.decir('cambiarle el chiflador, 80 mil');
  await p.toca('Buscar la pieza');
  assert.equal(n('hoja-pieza').open, true);
  assert.equal(n('pieza-titulo').texto, '¿Qué es «el chiflador»?');
  await escribir(n('pieza-buscar'), 'rotulas');
  await p.toca('Rótulas');
  // La hoja muestra cómo va quedando.
  assert.equal(n('pieza-nombre').texto, 'Cambiar las rótulas');
  await p.toca('Revisar');
  assert.equal(n('pieza-nombre').texto, 'Revisar las rótulas');
  await p.toca('Del conductor');
  await p.toca('Listo');
  assert.equal(n('hoja-pieza').open, false);
  assert.match(n('tarjetas').texto, /^Trabajo Revisar la rótula izquierda Valor/);
  assert.doesNotMatch(n('tarjetas').texto, /chiflador/);
  assert.equal(n('guardar').disabled, false);
});

test('Buscar algo que no está: lo dice, y ofrece dejarlo con sus palabras', async (t) => {
  const p = await abrir(t);
  await p.decir('cambiarle el chiflador');
  assert.match(p.n('tarjetas').texto, /^No conozco «el chiflador»/, 'es lo único que se le hace: va de primero');
  await p.toca('Buscar la pieza');
  await escribir(p.n('pieza-buscar'), 'chiflador');
  assert.match(p.n('pieza-lista').texto, /No la tengo en la lista/);
  await p.toca('Cancelar');
  assert.match(p.n('tarjetas').texto, /^No conozco «el chiflador»/, 'cancelar no cambia nada');
  await p.toca('Buscar la pieza');
  await p.toca('Dejarlo como «el chiflador»');
  await p.toca('Listo');
  assert.match(p.n('tarjetas').texto, /^Trabajo Cambiar «el chiflador» Valor/);
  // No hay pieza que mostrar: guarda y se queda en el trabajo.
  await p.toca('Guardar');
  assert.equal(seVe(p), 'trabajo');
  assert.match(p.n('aviso').texto, /Guardado/);
  assert.equal(p.n('ver-dentro').hidden, true);
});

test('También se agregan servicios: alineación, escáner', async (t) => {
  const p = await abrir(t);
  await p.decir('cambiar la batería');
  await p.toca('＋ Agregar otro trabajo');
  await escribir(p.n('pieza-buscar'), 'aline');
  await p.toca('Alineación');
  await p.toca('Listo');
  assert.match(p.n('tarjetas').texto, /^Trabajo Cambiar la batería Trabajo Alineación/);
});

test('Corregir a mano el trabajo, el valor y la entrega', async (t) => {
  const p = await abrir(t);
  const { n } = p;
  await p.decir(FRASE);
  await p.toca('Quitar');

  await p.toca('Corregir: Cambiar las pastillas de freno delanteras');
  await p.toca('Atrás');
  await p.toca('Listo');
  assert.match(n('tarjetas').texto, /^Trabajo Cambiar las pastillas de freno traseras/);

  await p.toca('No, corregir');
  assert.equal(n('valor-total').value, '280.000');
  assert.equal(n('valor-mano').value, '90.000');
  await escribir(n('valor-total'), '60000');
  assert.equal(n('valor-total').value, '60.000');
  await p.toca('Listo');
  assert.equal(n('valor-falta').texto, 'La mano de obra no puede ser más que el valor.');
  await escribir(n('valor-total'), '320000');
  await escribir(n('valor-abono'), '100000');
  await p.toca('Listo');
  assert.match(n('tarjetas').texto, /Valor \$ 320\.000 de eso, mano de obra \$ 90\.000 abonó \$ 100\.000, faltan \$ 220\.000 Entrega/);

  await p.toca('Corregir la entrega');
  assert.deepEqual([n('entrega-dia').value, n('entrega-hora').value], ['2026-12-28', '17:00']);
  await escoger(n('entrega-hora'), '10:00');
  await p.toca('Listo');
  assert.equal(n('entrega-falta').texto, 'Esa hora ya pasó. Revisa el día y la hora.');
  await p.toca('Mañana');
  assert.equal(n('entrega-dia').value, '2026-12-29');
  await p.toca('Listo');
  assert.match(n('tarjetas').texto, /Entrega Mañana, 10:00 a\. m\./);
  assert.equal(n('guardar').disabled, false);
});

test('Lo que no dijo queda a la vista para ponerlo, y no estorba para guardar', async (t) => {
  const p = await abrir(t);
  await p.decir('cambiar la batería');
  assert.equal(p.n('tarjetas').texto, 'Trabajo Cambiar la batería Valor Sin valor todavía Entrega Todavía no se sabe');
  assert.equal(p.n('guardar').disabled, false);
  await p.toca('Corregir la entrega');
  await p.toca('Pasado mañana');
  await p.toca('Listo');
  assert.match(p.n('tarjetas').texto, /Entrega Mié 30 dic$/, 'sin hora es solo el día');
});

test('Si no oyó ningún trabajo, lo dice y no deja guardar', async (t) => {
  const p = await abrir(t);
  await p.decir('son doscientos ochenta mil');
  assert.match(p.n('tarjetas').texto, /^No oí qué se le va a hacer Dilo otra vez, o búscalo\. Hablar otra vez Buscar la pieza Valor \$ 280\.000/);
  assert.equal(p.n('guardar').texto, 'Falta decir qué se le hace');
  await p.toca('Hablar otra vez');
  assert.equal(seVe(p), 'decir');
  assert.equal(p.n('dicho').value, 'son doscientos ochenta mil', 'lo que ya dijo sigue ahí');
});

test('La garantía sale solo si la nombró; sin garantía avisa lo que dice la ley', async (t) => {
  const p = await abrir(t);
  await p.decir('cambiar la batería con garantía de seis meses');
  assert.match(p.n('tarjetas').texto, /Garantía 6 meses/);
  await tocar(p.n('volver'));
  await p.decir('cambiar la batería, sin garantía');
  assert.match(p.n('tarjetas').texto, /Garantía Sin garantía .*Ley 1480/);
  await p.toca('Tres meses');
  assert.match(p.n('tarjetas').texto, /Garantía 3 meses$/);
  await p.toca('Corregir la garantía');
  await p.toca('1 año');
  assert.match(p.n('tarjetas').texto, /Garantía 1 año$/);
});

test('Lo de latonería y lo que dijo que no, se dicen y no se anotan', async (t) => {
  const p = await abrir(t);
  await p.decir('cambiar la batería y el bómper, las bandas están buenas');
  assert.match(p.n('tarjetas').texto, /«el bómper» es de latonería y pintura .* Entendido/);
  assert.match(p.n('tarjetas').texto, /Dijiste que estas no se tocan: bandas de freno\./);
  await p.toca('Entendido');
  assert.equal(p.n('guardar').disabled, false);
});

// ---------- Ir, volver y recargar ----------

test('Volver a hablar no borra lo contestado si no cambió nada; si cambió, se entiende de nuevo', async (t) => {
  const p = await abrir(t);
  await p.decir(FRASE);
  await p.toca('Sí');
  await tocar(p.n('volver'));
  assert.equal(seVe(p), 'decir');
  assert.equal(p.n('dicho').value, FRASE);
  await tocar(p.n('listo'));
  assert.equal(p.n('guardar').texto, 'Falta 1 respuesta');
  await tocar(p.n('volver'));
  await p.decir('cambiar la batería');
  assert.match(p.n('tarjetas').texto, /^Trabajo Cambiar la batería/);
});

test('«La otra semana» pide el día', async (t) => {
  const p = await abrir(t);
  await p.decir('cambiar la batería, 300 mil, para la otra semana');
  assert.match(p.n('tarjetas').texto, /Dijiste «para la otra semana»: ¿qué día queda\?/);
  await p.toca('Poner el día');
  assert.equal(p.n('hoja-entrega').open, true);
  await escoger(p.n('entrega-dia'), '2027-01-05');
  await p.toca('Listo');
  assert.match(p.n('tarjetas').texto, /Entrega Mar 5 ene/);
  assert.equal(p.n('guardar').disabled, false);
});

test('Al contestar una pregunta, el que usa lector de pantalla sigue en la misma tarjeta', async (t) => {
  const p = await abrir(t);
  await p.decir('cambiar un amortiguador, 280 mil, para las 5 de la tarde');
  await p.toca('Adelante');
  const { activeElement } = document;
  assert.equal(activeElement.tagName, 'BUTTON');
  assert.equal(activeElement.seVe, true);
  assert.match(activeElement.padre.padre.texto, /lado/);
});

test('El «atrás» del teléfono va pantalla por pantalla y después sale a donde venía', async (t) => {
  const p = await abrir(t);
  await p.decir(CLARA);
  await tocar(p.n('guardar'));
  assert.equal(seVe(p), 'dentro');
  history.back();
  await espera();
  assert.equal(seVe(p), 'trabajo');
  assert.equal(p.n('trabajo-titulo').texto, 'Lo que se le va a hacer', 'ya quedó guardado');
  history.back();
  await espera();
  assert.equal(seVe(p), 'decir');
  assert.equal(p.n('dicho').value, '');
  assert.match(p.n('decir').texto, /^¿Qué más se le hace\?/);
  history.back();
  assert.equal(p.salio, true);
});

test('Si el iPhone recarga la página, no se pierde lo dictado ni lo contestado', async (t) => {
  const [sesion, fabrica] = [new Map(), new IDBFactory()];
  const p = await abrir(t, { sesion, fabrica });
  await p.decir(FRASE);
  await p.toca('Sí');
  const q = await abrir(t, { sesion, fabrica, historia: p.historia });
  assert.equal(seVe(q), 'trabajo');
  assert.equal(q.n('guardar').texto, 'Falta 1 respuesta');
  // A medio escribir, también.
  await tocar(q.n('volver'));
  await escribir(q.n('dicho'), 'cambiarle el');
  const z = await abrir(t, { sesion, fabrica, historia: q.historia });
  assert.equal(seVe(z), 'decir');
  assert.equal(z.n('dicho').value, 'cambiarle el');
  assert.equal(z.n('listo').hidden, false);
  // Y lo de un carro no aparece en otro.
  const otro = await abrir(t, { sesion, fabrica, placa: 'ABC123' });
  assert.equal(otro.n('dicho').value, '');
});

// ---------- Lo que ya está guardado ----------

test('Un carro que ya tiene trabajo abre en el trabajo; corregirlo lo guarda enseguida', async (t) => {
  const fabrica = await conTrabajo(t, { trabajos: [PASTILLAS], valor: 280000, entrega: new Date(2026, 11, 28, 17, 0).toISOString(), entregaConHora: true });
  const p = await abrir(t, { fabrica });
  const { n } = p;
  assert.equal(seVe(p), 'trabajo');
  assert.equal(n('trabajo-titulo').texto, 'Lo que se le va a hacer');
  assert.equal(n('carro').texto, 'Chevrolet Captiva');
  assert.equal(n('volver').texto, '‹ Trabajos');
  assert.equal(n('guardar').hidden, true);
  assert.equal(n('latoneria').href, 'index.html?placa=DEM006');
  await p.toca('Corregir el valor');
  await escribir(n('valor-total'), '300000');
  await p.toca('Listo');
  assert.equal((await p.enElRegistro()).mecanica.valor, 300000);
  assert.match(n('aviso').texto, /Guardado/);
  assert.equal(n('trabajo-titulo').texto, 'Lo que se le va a hacer');
  await p.toca('Ver el carro por dentro');
  assert.equal(seVe(p), 'dentro');
});

test('Decir otra cosa se suma a lo que había, y pregunta por el valor', async (t) => {
  const p = await abrir(t, { fabrica: await conTrabajo(t, { trabajos: [PASTILLAS], valor: 280000, dicho: 'pastillas' }) });
  await p.toca('Decir otra cosa');
  assert.equal(p.n('volver').texto, '‹ El trabajo');
  await p.decir('cambiar el aceite, 120 mil');
  assert.match(p.n('tarjetas').texto, /^Trabajo Cambiar las pastillas de freno delanteras Trabajo Cambiar el aceite del motor Valor/);
  assert.equal((await p.enElRegistro()).mecanica.trabajos.length, 1, 'hasta que no conteste, sigue lo de antes');
  // Corregir lo dictado parte otra vez de lo guardado: no se suma dos veces.
  await tocar(p.n('volver'));
  await p.decir('cambiar el aceite y el filtro de aire, 120 mil');
  await p.toca('Se suman: $ 400.000');
  await tocar(p.n('guardar'));
  const { mecanica } = await p.enElRegistro();
  assert.deepEqual([mecanica.trabajos.map((x) => x.pieza), mecanica.valor], [['pastillas-freno', 'aceite-motor', 'filtro-aire'], 400000]);
});

test('Quitar el único trabajo pregunta antes, y el carro queda esperando que le digan qué se le hace', async (t) => {
  let dice = false;
  const p = await abrir(t, { fabrica: await conTrabajo(t, { trabajos: [PASTILLAS], valor: 280000 }), confirmar: () => dice });
  await p.toca('Corregir: Cambiar las pastillas de freno delanteras');
  await p.toca('Quitar este trabajo');
  assert.match(p.preguntas[0], /¿Quitar «Cambiar las pastillas de freno delanteras»\?/);
  assert.equal((await p.enElRegistro()).mecanica.trabajos.length, 1);
  dice = true;
  await p.toca('Quitar este trabajo');
  assert.equal((await p.enElRegistro()).mecanica.trabajos.length, 0);
  assert.equal(seVe(p), 'decir');
});

test('Una entrega que ya pasó se dice', async (t) => {
  const p = await abrir(t, { fabrica: await conTrabajo(t, { trabajos: [PASTILLAS], entrega: new Date(2026, 11, 28, 12, 0).toISOString(), entregaConHora: true }) });
  assert.match(p.n('tarjetas').texto, /Entrega Hoy, 12:00 p\. m\. esa hora ya pasó/);
});

// ---------- El carro por dentro y la pieza sola ----------

const BATERIA = { accion: 'cambiar', pieza: 'bateria', nombre: 'Cambiar la batería' };
const ELEVAVIDRIOS = { accion: 'reparar', pieza: 'elevavidrios', nombre: 'Reparar el elevavidrios' };
const aprietan = (p, ...ids) => ids.map((id) => p.n(id).getAttribute('aria-pressed')).join();

async function porDentro(t, trabajos, opciones = {}) {
  const p = await abrir(t, { fabrica: await conTrabajo(t, { trabajos }), ...opciones });
  await p.toca('Ver el carro por dentro');
  return p;
}

test('El carro por dentro: qué se enciende, dónde queda, y que las piezas son de referencia', async (t) => {
  const p = await porDentro(t, [PASTILLAS]);
  const { n } = p;
  assert.equal(seVe(p), 'dentro');
  assert.equal(n('volver').texto, '‹ El trabajo');
  assert.equal(__tresD.abiertos.length, 1);
  assert.equal(__tresD.abiertos[0].visor, n('visor-mec'));
  assert.equal(__tresD.abiertos[0].carro.linea, 'Captiva');
  assert.deepEqual(__tresD.vistas, ['dentro pastillas-freno']);
  assert.equal(aprietan(p, 'ver-pintado', 'ver-por-dentro'), 'false,true');
  assert.equal(
    n('dentro').texto,
    'Pintado Por dentro Pastillas de freno delanteras Detrás de cada rueda de adelante. Son 4: dos por rueda. Ver la pieza sola ' +
      'Ver el video de la reparación · 38 s con voz · 5,7 MB Piezas de referencia: las de este carro pueden verse distintas. Fotos: alguien'
  );
  assert.equal(n('visor-dice').hidden, true);
  await p.toca('Pintado');
  assert.equal(aprietan(p, 'ver-pintado', 'ver-por-dentro'), 'true,false');
  await p.toca('Por dentro');
  assert.deepEqual(__tresD.vistas.slice(1), ['pintado pastillas-freno', 'dentro pastillas-freno']);
});

test('La pieza sola: para qué sirve, con el disco, y que no es la de este carro', async (t) => {
  const p = await porDentro(t, [PASTILLAS]);
  const { n } = p;
  await p.toca('Pintado');
  await p.toca('Ver la pieza sola');
  assert.equal(seVe(p), 'sola');
  assert.equal(n('volver').texto, '‹ El carro por dentro');
  assert.equal(
    n('sola').texto,
    'Sola Con el disco Pastillas de freno Aprietan el disco para frenar la rueda. Lo gris es lo que se gasta: cuando se acaba, roza el metal. ' +
      'Es una pieza de referencia No es la de este carro: la suya puede tener otra forma. Volver al trabajo'
  );
  assert.equal(aprietan(p, 'ver-ella', 'ver-conjunto'), 'true,false');
  await p.toca('Con el disco');
  assert.equal(aprietan(p, 'ver-ella', 'ver-conjunto'), 'false,true');
  assert.deepEqual(__tresD.vistas.slice(-2), ['sola pastillas-freno', 'conjunto pastillas-freno']);
  // Vuelve al carro por dentro, que es donde se ve dónde va, aunque lo hubiera dejado pintado.
  await tocar(n('volver'));
  assert.equal(seVe(p), 'dentro');
  assert.equal(__tresD.vistas.at(-1), 'dentro pastillas-freno');
  assert.equal(aprietan(p, 'ver-pintado', 'ver-por-dentro'), 'false,true');
  // Tocar la pieza encendida también lleva a verla sola, y otra vez empieza sola.
  __tresD.abiertos[0].alTocar();
  await espera();
  assert.equal(seVe(p), 'sola');
  assert.equal(__tresD.vistas.at(-1), 'sola pastillas-freno');
  await p.toca('Volver al trabajo');
  assert.equal(seVe(p), 'trabajo');
  assert.equal(__tresD.abiertos.length, 1, 'el 3D se abre una sola vez');
  assert.equal(__tresD.soltados, 0);
  await p.toca('Ver el carro por dentro');
  assert.equal(__tresD.abiertos.length, 1);
  assert.equal(__tresD.vistas.at(-1), 'dentro pastillas-freno');
});

test('Con varios trabajos se escoge cuál se mira, y lo que no está en 3D se dice', async (t) => {
  const p = await porDentro(t, [PASTILLAS, BATERIA, ELEVAVIDRIOS, { accion: 'alinear', pieza: '', nombre: 'Alineación' }]);
  const { n } = p;
  assert.equal(n('cuales').texto, 'Pastillas de freno delanteras Batería');
  assert.equal(n('dentro-faltan').texto, 'Todavía no tengo en 3D: elevavidrios.');
  await p.toca('Batería');
  assert.equal(n('dentro-titulo').texto, 'Batería');
  assert.equal(document.activeElement.texto, 'Batería', 'el que usa lector de pantalla sigue en el botón que tocó');
  assert.equal(__tresD.vistas.at(-1), 'dentro bateria');
  // Esa no se ve sola: aquí mismo se dice para qué sirve, y tocarla no lleva a nada.
  assert.equal(n('ver-sola').hidden, true);
  assert.match(n('dentro').texto, /Debajo del capó, a un lado del motor\. Da la corriente para prender el carro/);
  __tresD.abiertos[0].alTocar();
  await espera();
  assert.equal(seVe(p), 'dentro');
  // Si el iPhone recarga la página, sigue en la que se estaba mirando.
  const q = await abrir(t, { fabrica: p.fabrica, historia: p.historia });
  assert.equal(seVe(q), 'dentro');
  assert.equal(q.n('dentro-titulo').texto, 'Batería');
});

test('Cuando lo encendido es la zona y no la pieza, lo dice', async (t) => {
  const p = await porDentro(t, [{ accion: 'cambiar', pieza: 'bujias', nombre: 'Cambiar las bujías' }]);
  assert.match(p.n('dentro').texto, /Lo encendido son las bobinas: las bujías van debajo\./);
  assert.equal(p.n('cuales').hidden, true, 'es una sola: no hay qué escoger');
});

test('Mientras abre dice en qué va; si se devuelve antes de que abra, no pasa nada', async (t) => {
  let abrio;
  const p = await porDentro(t, [PASTILLAS], { tresD: { espera: new Promise((ya) => (abrio = ya)) } });
  const { n } = p;
  assert.equal(n('visor-texto').texto, 'Armando las piezas…');
  assert.equal(n('visor-dice').seVe, true);
  await tocar(n('volver'));
  abrio();
  await espera(20);
  assert.equal(seVe(p), 'trabajo');
  assert.deepEqual(__tresD.vistas, [], 'nadie lo está mirando');
  await p.toca('Ver el carro por dentro');
  assert.equal(__tresD.abiertos.length, 1);
  assert.deepEqual(__tresD.vistas, ['dentro pastillas-freno']);
  assert.equal(n('visor-dice').hidden, true);
});

test('Un carro que la app no tiene sale como de referencia, y si faltó internet dice por qué', async (t) => {
  let p = await porDentro(t, [PASTILLAS], { tresD: { sale: { deVerdad: false, credito: '' } } });
  assert.match(p.n('dentro').texto, /El carro y las piezas son de referencia: los de verdad pueden verse distintos\.$/);
  assert.equal(p.n('dentro-aviso').hidden, true);
  p = await porDentro(t, [PASTILLAS], { tresD: { sale: { deVerdad: false, credito: '', aviso: 'Sin internet para bajar el modelo de la Captiva. Se ve un carro de referencia.' } } });
  assert.equal(p.n('dentro-aviso').texto, 'Sin internet para bajar el modelo de la Captiva. Se ve un carro de referencia.');
});

test('En un navegador sin 3D quedan los textos, y no se ofrece lo que no se puede ver', async (t) => {
  const p = await porDentro(t, [PASTILLAS], { tresD: { falla: 'sin-3d' } });
  const { n } = p;
  assert.equal(seVe(p), 'dentro');
  assert.match(n('visor-texto').texto, /no deja ver el 3D/);
  assert.equal(n('visor-otra-vez').hidden, true, 'intentarlo otra vez daría lo mismo');
  assert.equal(n('dentro').texto, 'Pastillas de freno delanteras Detrás de cada rueda de adelante. Son 4: dos por rueda. Aprietan el disco para frenar la rueda. Lo gris es lo que se gasta: cuando se acaba, roza el metal. Ver el video de la reparación · 38 s con voz · 5,7 MB');
  await tocar(n('ver-video')); // no necesita 3D
  assert.equal(seVe(p), 'video');
  await p.toca('Volver al trabajo');
  await p.toca('Ver el carro por dentro');
  assert.equal(__tresD.abiertos.length, 1, 'ya se sabe que no puede');
});

test('Si el navegador lo tira mientras abre, dice que no le alcanzó la memoria', async (t) => {
  const p = await porDentro(t, [PASTILLAS], { tresD: { falla: 'se-cayo' } });
  assert.match(p.n('visor-texto').texto, /no le alcanzó la memoria/);
  assert.equal(p.n('visor-otra-vez').hidden, false);
});

test('Si el 3D falla por otra cosa, lo dice y deja intentarlo otra vez', async (t) => {
  const p = await porDentro(t, [PASTILLAS], { tresD: { falla: 'Failed to fetch dynamically imported module' } });
  const { n } = p;
  assert.match(n('visor-texto').texto, /No se pudo abrir el 3D/);
  assert.equal(n('ver-sola').hidden, true);
  // Volver a intentarlo recarga la página, y sigue en la misma pantalla.
  let recargas = 0;
  location.reload = () => recargas++;
  await p.toca('Volver a intentarlo');
  assert.equal(recargas, 1);
  const q = await abrir(t, { fabrica: p.fabrica, historia: p.historia });
  await espera(20);
  assert.equal(seVe(q), 'dentro');
  assert.equal(q.n('visor-dice').hidden, true);
  assert.equal(q.n('ver-sola').seVe, true);
  assert.deepEqual(__tresD.vistas, ['dentro pastillas-freno']);
});

test('Si se cae viendo la pieza sola, queda en el carro por dentro con sus textos', async (t) => {
  const p = await porDentro(t, [PASTILLAS]);
  await p.toca('Ver la pieza sola');
  __tresD.abiertos[0].alCaerse();
  await espera(20);
  assert.deepEqual([seVe(p), __tresD.vistas.at(-1)], ['sola', 'sola pastillas-freno'], 'la primera vez se abre donde estaba');
  __tresD.abiertos[1].alCaerse();
  await espera(20);
  assert.equal(seVe(p), 'dentro');
  assert.match(p.n('dentro').texto, /Aprietan el disco para frenar/);
  assert.equal(p.n('volver').texto, '‹ El trabajo');
});

test('Si el navegador tira el 3D, se abre otra vez solo; si lo vuelve a tirar, se queda en los textos', async (t) => {
  const p = await porDentro(t, [PASTILLAS]);
  const { n } = p;
  __tresD.abiertos[0].alCaerse();
  await espera(20);
  assert.deepEqual([__tresD.soltados, __tresD.abiertos.length], [1, 2]);
  assert.equal(__tresD.vistas.at(-1), 'dentro pastillas-freno');
  __tresD.abiertos[1].alCaerse();
  await espera(20);
  assert.deepEqual([__tresD.soltados, __tresD.abiertos.length], [2, 2]);
  assert.match(n('visor-texto').texto, /Cierra otras apps/);
  assert.equal(n('visor-otra-vez').seVe, true);
});

test('Si lo tira con el celular en otra app, espera a que vuelva', async (t) => {
  const p = await porDentro(t, [PASTILLAS]);
  document.visibilityState = 'hidden';
  __tresD.abiertos[0].alCaerse();
  await espera(20);
  assert.equal(__tresD.abiertos.length, 1);
  document.visibilityState = 'visible';
  document.avisar('visibilitychange');
  await espera(20);
  assert.equal(__tresD.abiertos.length, 2);
  assert.equal(seVe(p), 'dentro');
});

test('Al salir de la página el 3D se suelta, y al volver se abre de nuevo', async (t) => {
  const p = await porDentro(t, [PASTILLAS]);
  p.avisarALaVentana('pagehide');
  assert.equal(__tresD.soltados, 1);
  await Promise.all(p.avisarALaVentana('pageshow', { persisted: true }));
  await espera(20);
  assert.equal(__tresD.abiertos.length, 2);
  assert.equal(seVe(p), 'dentro');
});

test('El 3D se va bajando mientras se revisa el trabajo, y no antes', async (t) => {
  await espera(300); // que acaben las páginas de las pruebas de antes: comparten el 3D de mentira
  const p = await abrir(t);
  await espera(300);
  assert.deepEqual(__tresD.calientes, []);
  await p.decir(CLARA);
  await espera(300);
  assert.deepEqual(__tresD.calientes, ['DEM006']);
  await tocar(p.n('guardar'));
  await tocar(p.n('volver'));
  await espera(300);
  assert.deepEqual(__tresD.calientes, ['DEM006'], 'una sola vez');
  // Con el ahorro de datos encendido, solo si lo pide.
  const q = await abrir(t, { aparato: { ...ANDROID, connection: { saveData: true } }, placa: 'ABC123' });
  await q.decir(CLARA);
  await espera(300);
  assert.deepEqual(__tresD.calientes, []);
});

test('Una pieza que no está en 3D: guarda, se queda en el trabajo y lo dice', async (t) => {
  const p = await abrir(t);
  await p.decir('arreglar el elevavidrios, 80 mil');
  if (p.n('guardar').disabled) await tocar(p.n('tarjetas').querySelector('.ojo button'));
  await p.toca('Guardar');
  assert.equal(seVe(p), 'trabajo');
  assert.equal(p.n('aviso').texto, 'Guardado. Esta pieza todavía no la tengo en 3D.');
  assert.equal(p.n('ver-dentro').hidden, true);
  await espera(300);
  assert.equal(__tresD.calientes.length, 0);
});

// ---------- El video de la reparación ----------

test('El video: se toca y suena; dice cuánto dura, cuánto pesa y que falta que un mecánico lo revise', async (t) => {
  const p = await porDentro(t, [PASTILLAS]);
  const { n } = p;
  const pelicula = n('pelicula');
  assert.equal(pelicula.src, '', 'no se baja nada antes de pedirlo');
  await tocar(n('ver-video'));
  assert.equal(seVe(p), 'video');
  assert.deepEqual([pelicula.src, pelicula.poster, pelicula.paused], ['videos/pastillas-delanteras.mp4', 'videos/pastillas-delanteras.jpg', false]);
  assert.equal(
    n('video').texto,
    'Cambio de pastillas de freno delanteras Qué son, por qué suenan al frenar y cómo se cambian. 38 segundos, con voz. Pesa 5,7 MB. ' +
      'Es una muestra Falta que un mecánico la revise. Mientras tanto, no se la muestres a un cliente. Volver al trabajo'
  );
  assert.equal(document.activeElement, n('video-titulo'));
  // Al devolverse se calla, y si vuelve sigue donde iba: no se carga otra vez.
  assert.equal(n('volver').texto, '‹ El carro por dentro');
  pelicula.currentTime = 12;
  await tocar(n('volver'));
  assert.deepEqual([seVe(p), pelicula.paused], ['dentro', true]);
  await tocar(n('ver-video'));
  assert.deepEqual([pelicula.paused, pelicula.currentTime], [false, 12]);
  await p.toca('Volver al trabajo');
  assert.deepEqual([seVe(p), pelicula.paused], ['trabajo', true]);
});

test('Hay video solo para lo que lo tiene, y se dice según el trabajo que se mira', async (t) => {
  let p = await porDentro(t, [{ ...PASTILLAS, eje: 'tras', nombre: 'Cambiar las pastillas de freno traseras' }]);
  assert.equal(p.n('ver-video').hidden, true, 'el que hay es de las de adelante');
  p = await porDentro(t, [BATERIA, PASTILLAS]);
  assert.equal(p.n('ver-video').hidden, true);
  await p.toca('Pastillas de freno delanteras');
  await tocar(p.n('ver-video'));
  assert.equal(p.n('video-titulo').texto, 'Cambio de pastillas de freno delanteras');
});

test('Si el video no baja, lo dice y se puede volver a intentar', async (t) => {
  const p = await porDentro(t, [PASTILLAS]);
  const { n } = p;
  n('pelicula').falla = true;
  await tocar(n('ver-video'));
  assert.equal(n('video-falla').seVe, true);
  assert.match(n('video-falla').texto, /^No se pudo bajar el video\. Revisa el internet\./);
  n('pelicula').falla = false;
  await p.toca('Volver a intentarlo');
  assert.deepEqual([n('video-falla').hidden, n('pelicula').paused], [true, false]);
  assert.equal(document.activeElement, n('pelicula'), 'el botón se fue: el que usa teclado sigue en el video');
  // Si falló y se devolvió, al volver lo intenta de nuevo.
  n('pelicula').falla = true;
  await n('pelicula').play().catch(() => {});
  await tocar(n('volver'));
  n('pelicula').falla = false;
  await tocar(n('ver-video'));
  assert.deepEqual([n('video-falla').hidden, n('pelicula').paused], [true, false]);
});

test('Si se recarga viendo el video, sigue en él pero no suena hasta que lo toquen', async (t) => {
  const p = await porDentro(t, [PASTILLAS]);
  await tocar(p.n('ver-video'));
  const q = await abrir(t, { fabrica: p.fabrica, historia: p.historia });
  assert.equal(seVe(q), 'video');
  assert.deepEqual([q.n('pelicula').src, q.n('pelicula').paused], ['videos/pastillas-delanteras.mp4', true]);
  await tocar(q.n('volver'));
  assert.equal(seVe(q), 'dentro');
});

// ---------- Cuando algo falla ----------

test('Sin registro se guarda en el borrador, y pasa al registro cuando vuelve', async (t) => {
  const local = new Map([[CLAVE_GUARDADO, serializarCarro(crearCarro({ placa: 'DEM006', marca: 'Mazda', mecanica: {} }, LUNES.toISOString()))]]);
  const p = await abrir(t, { local, fabrica: { open: () => { throw new Error('no se puede'); } } });
  assert.match(p.n('aviso').texto, /borrador/);
  await p.decir(CLARA);
  await tocar(p.n('guardar'));
  const borrador = deserializarCarro(local.get(CLAVE_GUARDADO));
  assert.deepEqual([borrador.marca, borrador.mecanica.trabajos.length, borrador.mecanica.valor], ['Mazda', 1, 280000]);

  const q = await abrir(t, { local });
  assert.equal(seVe(q), 'trabajo');
  const carro = await q.enElRegistro();
  assert.deepEqual([carro.marca, carro.mecanica.valor], ['Mazda', 280000]);
});

test('Si el registro falla al guardar, lo dice y no se pierde: se puede volver a intentar', async (t) => {
  const p = await abrir(t);
  await p.decir(CLARA);
  const poner = IDBObjectStore.prototype.put;
  t.after(() => (IDBObjectStore.prototype.put = poner));
  IDBObjectStore.prototype.put = () => { throw Object.assign(new Error('lleno'), { name: 'QuotaExceededError' }); };
  await tocar(p.n('guardar'));
  assert.equal(seVe(p), 'trabajo');
  assert.match(p.n('aviso').texto, /No quedó guardado.*espacio/);
  IDBObjectStore.prototype.put = poner;
  await tocar(p.n('guardar'));
  assert.equal(seVe(p), 'dentro');
});

test('La foto que no quedó se avisa una vez', async (t) => {
  const p = await abrir(t, { mas: '&sinfoto=1' });
  assert.match(p.n('aviso').texto, /su foto no se pudo guardar/);
  assert.equal(location.href, 'http://x/taller/mecanica.html?placa=DEM006');
});

test('Sin placa no hay de quién hablar: manda a Trabajos', async (t) => {
  const p = await abrir(t, { placa: '' });
  assert.equal(seVe(p), '');
  assert.match(p.n('aviso').texto, /No sé de cuál carro es/);
  assert.equal(p.n('volver').href, 'garaje.html');
});
