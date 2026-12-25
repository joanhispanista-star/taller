// La copia de seguridad en Trabajos (garaje.html): la fila que está siempre y la franja que sale cuando ya toca hacer una. Las
// reglas de cuándo toca son de copia-aviso.test.js; aquí, que se vea y que lleve a donde dice. El reloj, en el vie 25-dic-2026.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargarDemo } from '../js/demo.js';
import { anotarCopia } from '../js/copia-aviso.js';
import { ponerPagina } from './dom-de-mentira.js';
import { HOY, dia, llenar, telefono } from './telefono-de-mentira.js';

const PAGINA = new URL('../garaje.html', import.meta.url);
let vez = 0;

async function abrirTrabajos(t, tel) {
  t.mock.timers.enable({ apis: ['Date'], now: HOY.getTime() });
  t.mock.method(console, 'warn', () => {});
  const pagina = ponerPagina({ archivo: PAGINA, url: 'http://x/taller/garaje.html', local: tel.local.mapa });
  globalThis.indexedDB = tel.fabrica;
  vez += 1;
  await import('../js/garaje-pantalla.js?copia=' + vez);
  await window.__garaje.listo;
  return pagina;
}

test('a los 9 días sin copia la pide arriba, y la fila dice de cuándo es la última', async (t) => {
  const tel = await telefono();
  await llenar(tel);
  anotarCopia(tel.local, dia(16));
  const { n, documento } = await abrirTrabajos(t, tel);
  assert.ok(n('pide-copia').seVe);
  assert.equal(n('pide-copia').texto, 'Hace 9 días que no guardas una copia Si se pierde este teléfono, se pierde lo de 2 carros. Guardar');
  assert.equal(n('fila-copia').texto, 'Copia de seguridad Última: hace 9 días ›');
  for (const id of ['pide-copia', 'fila-copia']) assert.equal(n(id).getAttribute('href'), 'copia.html');
  // La franja, de primera; la fila, después de los carros y antes de la demostración.
  const orden = documento.querySelector('main').children.map((x) => x.id);
  assert.deepEqual(orden.slice(0, 2), ['actualizar', 'pide-copia']);
  assert.ok(orden.indexOf('carros') < orden.indexOf('fila-copia') && orden.indexOf('fila-copia') < orden.indexOf('demo'), orden.join());
});

test('con la copia al día no hay franja', async (t) => {
  const tel = await telefono();
  await llenar(tel);
  anotarCopia(tel.local, dia(24));
  const { n } = await abrirTrabajos(t, tel);
  assert.equal(n('pide-copia').seVe, false);
  assert.equal(n('fila-copia').texto, 'Copia de seguridad Última: ayer ›');
});

test('con el teléfono vacío, o con sola la demostración, la fila dice que ahí se recupera', async (t) => {
  const tel = await telefono();
  await cargarDemo(tel.almacen, HOY);
  const { n } = await abrirTrabajos(t, tel);
  assert.equal(n('pide-copia').seVe, false);
  assert.equal(n('fila-copia').texto, 'Copia de seguridad ¿Teléfono nuevo? Recupera aquí lo que tenías. ›');
});
