// «Nuevo carro con foto» desde el 25-dic-2026: después de confirmar qué carro es, la app pregunta qué se le va a hacer.
// Mecánica abre la página donde se dice hablando (mecanica.html); Latonería y pintura, el 3D de siempre. Es la pantalla de
// verdad (garaje.html con js/garaje-pantalla.js) sobre el navegador de mentira, con el registro sobre fake-indexeddb.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { IDBFactory } from 'fake-indexeddb';
import { abrirAlmacen, crearCarro } from '../js/garaje.js';
import { escribir, espera, ponerArchivo, ponerPagina, tocar } from './dom-de-mentira.js';

// El reconocedor (28 MB de motor) y el lector de placas no entran aquí: la pantalla sigue como en un celular sin señal.
const FALSOS = {
  'reconocer.js': `const no = async () => { throw new Error('sin reconocedor en esta prueba'); };
    export const hilosEnUso = () => 1;
    export const reconocerCarro = no, reconocerMarcaPorLogo = no, reconocerMarcaCercaDePlaca = no, reconocerMarcaBarriendo = no, reconocerMarcaEnFotoDeCerca = no, lineasDeMarca = no;`,
  'placa-ocr.js': `const no = async () => { throw new Error('sin lector de placas en esta prueba'); };
    export const ubicarPlaca = no, leerPlacaDeFoto = no;`,
};
registerHooks({
  resolve(especificador, contexto, siguiente) {
    const resuelto = siguiente(especificador, contexto);
    for (const [archivo, fuente] of Object.entries(FALSOS)) {
      if (resuelto.url.endsWith('/js/' + archivo)) return { url: 'data:text/javascript,' + encodeURIComponent(fuente), shortCircuit: true };
    }
    return resuelto;
  },
});

const PAGINA = new URL('../garaje.html', import.meta.url);
const unaFoto = () => new File([new Uint8Array([255, 216, 255, 224, 1, 2, 3])], 'carro.jpg', { type: 'image/jpeg' });
let vez = 0;

async function abrirTrabajos(t, { fabrica = new IDBFactory(), local = new Map() } = {}) {
  t.mock.method(console, 'warn', () => {});
  const pagina = ponerPagina({ archivo: PAGINA, url: 'http://x/taller/garaje.html', local });
  globalThis.indexedDB = fabrica;
  vez += 1;
  await import('../js/garaje-pantalla.js?oficio=' + vez);
  await window.__garaje.listo;
  const accion = (cual) => document.querySelector('#ficha-nueva [data-accion="' + cual + '"]');
  return { ...pagina, accion, fabrica, local };
}

// Toma la foto y espera a que el reconocedor (que aquí no hay) diga que no pudo.
async function tomarFoto({ n }) {
  await tocar(n('nuevo-con-foto'));
  await ponerArchivo(n('foto-carro'), unaFoto());
  await espera(40);
}

async function llegarALaPregunta(p) {
  await tomarFoto(p);
  await escribir(p.n('ficha-placa'), 'dem-006');
  p.n('ficha-linea').value = 'Chevrolet Captiva (nueva)';
  await tocar(p.accion('seguir'));
}

const registro = (fabrica) => abrirAlmacen({ indexedDB: fabrica });

test('después de confirmar el carro pregunta qué se le va a hacer, y deja volver a corregir', async (t) => {
  const p = await abrirTrabajos(t);
  await tomarFoto(p);
  assert.equal(p.n('ficha-nueva').open, true);
  assert.equal(p.n('ficha-datos').hidden, false);
  assert.equal(p.n('ficha-oficio').hidden, true, 'la pregunta espera a que se confirme el carro');

  // Sin placa no hay dónde guardar nada: se queda, y lo dice.
  await tocar(p.accion('seguir'));
  assert.equal(p.n('ficha-oficio').hidden, true);
  assert.equal(p.n('ficha-estado').texto, 'Falta la placa.');

  await escribir(p.n('ficha-placa'), 'dem-006');
  p.n('ficha-linea').value = 'Chevrolet Captiva (nueva)';
  p.n('ficha-color').value = '#5a3a28';
  p.n('ficha-color').despachar('input');
  await tocar(p.accion('seguir'));
  assert.equal(p.n('ficha-datos').hidden, true);
  assert.equal(p.n('ficha-oficio').hidden, false);
  assert.equal(p.n('ficha-resumen-carro').texto, 'Chevrolet Captiva (nueva)');
  assert.equal(p.n('ficha-resumen-placa').texto, 'Placa DEM 006 · café');
  const texto = p.n('ficha-oficio').texto;
  for (const dice of ['¿Qué se le va a hacer?', 'Mecánica Dilo hablando: qué es, cuánto vale y para cuándo.', 'Latonería y pintura', '¿Las dos cosas? Empieza por una y agrega la otra después.']) assert.ok(texto.includes(dice), dice + ' no está en: ' + texto);

  // La tarjeta del carro es el camino de vuelta, con lo que se había escrito.
  await tocar(p.n('ficha-corregir'));
  assert.equal(p.n('ficha-datos').hidden, false);
  assert.equal(p.n('ficha-oficio').hidden, true);
  assert.equal(p.n('ficha-placa').value, 'DEM006');
  assert.equal(p.n('ficha-linea').value, 'Chevrolet Captiva (nueva)');
  assert.equal(location.href, 'http://x/taller/garaje.html', 'todavía no ha salido de la página');
  assert.equal((await window.__garaje.almacen.listar()).length, 0, 'ni ha creado el carro');
});

test('Mecánica: el carro queda en el registro con su foto, marcado para mecánica, y abre su página', async (t) => {
  const p = await abrirTrabajos(t);
  await llegarALaPregunta(p);
  await tocar(p.accion('mecanica'));
  await espera(40);
  assert.equal(location.href, 'mecanica.html?placa=DEM006');
  const almacen = await registro(p.fabrica);
  const carro = await almacen.obtener('DEM006');
  assert.equal(carro.linea, 'Captiva (nueva)');
  assert.deepEqual(carro.mecanica.trabajos, []);
  assert.deepEqual(carro.piezas, {});
  assert.ok(await almacen.portada('DEM006'), 'la foto que tomó');
  almacen.cerrar();
});

test('Latonería y pintura: abre el 3D como siempre, sin marcarlo de mecánica', async (t) => {
  const p = await abrirTrabajos(t);
  await llegarALaPregunta(p);
  await tocar(p.accion('abrir'));
  await espera(40);
  assert.equal(location.href, 'index.html?placa=DEM006');
  const almacen = await registro(p.fabrica);
  assert.equal((await almacen.obtener('DEM006')).mecanica, null);
  almacen.cerrar();
});

test('volver a tomarle la foto a un carro que ya tiene mecánica no le borra lo dictado', async (t) => {
  const fabrica = new IDBFactory();
  const antes = await registro(fabrica);
  await antes.guardarMecanica('DEM006', { trabajos: [{ accion: 'cambiar', pieza: 'bateria', nombre: 'Cambiar la batería' }], valor: 420000 });
  antes.cerrar();
  const p = await abrirTrabajos(t, { fabrica });
  await llegarALaPregunta(p);
  await tocar(p.accion('mecanica'));
  await espera(40);
  assert.equal(location.href, 'mecanica.html?placa=DEM006');
  const almacen = await registro(fabrica);
  assert.equal((await almacen.obtener('DEM006')).mecanica.valor, 420000);
  almacen.cerrar();
});

test('sin registro (el iPhone a veces no lo deja abrir) la mecánica se abre igual, con el carro de borrador', async (t) => {
  const p = await abrirTrabajos(t, { fabrica: null });
  await llegarALaPregunta(p);
  await tocar(p.accion('mecanica'));
  await espera(40);
  assert.equal(location.href, 'mecanica.html?placa=DEM006');
  const borrador = JSON.parse(p.local.get('taller-pintura:visor'));
  assert.equal(borrador.placa, 'DEM006');
  assert.equal(borrador.linea, 'Captiva (nueva)');
  assert.deepEqual(borrador.mecanica.trabajos, []);
});

test('otra foto empieza otra vez por los datos, no por la pregunta', async (t) => {
  const p = await abrirTrabajos(t);
  await llegarALaPregunta(p);
  p.n('ficha-nueva').close();
  await espera(20);
  await tomarFoto(p);
  assert.equal(p.n('ficha-datos').hidden, false);
  assert.equal(p.n('ficha-oficio').hidden, true);
  assert.equal(p.n('ficha-placa').value, '');
});

test('en la lista, el carro de mecánica dice el trabajo, el valor y para cuándo, y se abre en su página', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 28, 14, 5).getTime() });
  const fabrica = new IDBFactory();
  const almacen = await registro(fabrica);
  await almacen.guardar(crearCarro({ placa: 'ABC123' }));
  await almacen.guardarMecanica('XYZ789', {});
  await almacen.guardarMecanica('DEM006', { trabajos: [{ accion: 'cambiar', pieza: 'pastillas-freno', eje: 'del', nombre: 'Cambiar las pastillas de freno delanteras' }], valor: 280000, entrega: new Date(2026, 11, 28, 17).toISOString(), entregaConHora: true });
  almacen.cerrar();
  const { n } = await abrirTrabajos(t, { fabrica });
  const filas = new Map(n('carros').children.map((li) => [li.querySelector('strong').texto, li.children[0]]));
  assert.deepEqual([...filas.keys()].sort(), ['ABC123', 'DEM006', 'XYZ789']);
  const dem = filas.get('DEM006');
  assert.equal(dem.href, 'mecanica.html?placa=DEM006');
  assert.equal(dem.querySelector('.cuentas').texto, 'Cambiar las pastillas de freno delanteras $ 280.000 para hoy, 5:00 p. m.');
  assert.equal(filas.get('XYZ789').href, 'mecanica.html?placa=XYZ789');
  assert.equal(filas.get('XYZ789').querySelector('.cuentas').texto, 'Mecánica: falta decir qué se le va a hacer');
  assert.equal(filas.get('ABC123').href, 'index.html?placa=ABC123');
  assert.equal(filas.get('ABC123').querySelector('.cuentas').texto, 'Sin piezas marcadas');
});
