// Cómo sale el archivo de la copia del navegador. En cada aparato sirve una cosa distinta, y las otras fallan en silencio o
// dejan a la persona encerrada: lo que se averiguó, con sus fuentes, está en js/copia-guardar.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { comoSeGuarda, esCelular, guardarArchivo } from '../js/copia-guardar.js';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15';
const archivo = new File(['x'], 'Cabina 25-dic-2026.zip', { type: 'application/zip' });
const sePuedeCompartir = { canShare: () => true, share: async () => {} };
const aborto = () => Object.assign(new Error('Share canceled'), { name: 'AbortError' });

test('cada aparato tiene su camino', () => {
  const casos = [
    ['iPhone', { navigator: { userAgent: IPHONE, maxTouchPoints: 5, ...sePuedeCompartir } }, 'compartir'],
    ['iPad, que se presenta como Mac', { navigator: { userAgent: MAC, maxTouchPoints: 5, ...sePuedeCompartir } }, 'compartir'],
    ['Android con Chrome al día: ahí compartir un .zip dice que sí y después falla', { navigator: { userAgent: ANDROID, ...sePuedeCompartir }, showSaveFilePicker: () => {} }, 'escoger'],
    ['Android de antes', { navigator: { userAgent: ANDROID, ...sePuedeCompartir } }, 'descargar'],
    ['Mac', { navigator: { userAgent: MAC, maxTouchPoints: 0, ...sePuedeCompartir } }, 'descargar'],
    ['iPhone que no sabe compartir archivos', { navigator: { userAgent: IPHONE, maxTouchPoints: 5 } }, 'descargar'],
  ];
  for (const [quien, ventana, camino] of casos) assert.equal(comoSeGuarda(archivo, ventana), camino, quien);
});

test('sabe si es un celular o un computador, para no decir «este teléfono» en un PC', () => {
  const es = (userAgent, maxTouchPoints = 0) => esCelular({ navigator: { userAgent, maxTouchPoints } });
  assert.deepEqual([es(IPHONE, 5), es(ANDROID, 5), es(MAC, 5), es(MAC), es('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0.0.0', 10)], [true, true, true, false, false]);
});

test('en el iPhone comparte el archivo solo: con un texto al lado, «Guardar en Archivos» guarda dos cosas', async () => {
  const mandado = [];
  const ventana = { navigator: { userAgent: IPHONE, canShare: () => true, share: async (que) => mandado.push(que) } };
  assert.equal(await guardarArchivo(archivo, ventana), true);
  assert.deepEqual(mandado, [{ files: [archivo] }]);
});

test('donde se puede escoger el sitio, escribe el archivo completo y lo cierra', async () => {
  const pasos = [];
  const ventana = {
    navigator: { userAgent: ANDROID },
    showSaveFilePicker: async (opciones) => (pasos.push(opciones.suggestedName), { createWritable: async () => ({ write: async (que) => pasos.push(que), close: async () => pasos.push('cerrado') }) }),
  };
  assert.equal(await guardarArchivo(archivo, ventana), true);
  assert.deepEqual(pasos, ['Cabina 25-dic-2026.zip', archivo, 'cerrado']);
});

test('lo demás lo descarga, y suelta la dirección cuando ya no hace falta', async () => {
  const pasos = [];
  const ventana = {
    navigator: { userAgent: ANDROID },
    document: { createElement: () => ({ click() { pasos.push(['toque', this.href, this.download]); } }) },
    URL: { createObjectURL: () => 'blob:1', revokeObjectURL: (u) => pasos.push(['suelta', u]) },
    setTimeout: (fn) => fn(),
  };
  assert.equal(await guardarArchivo(archivo, ventana), true);
  assert.deepEqual(pasos, [['toque', 'blob:1', 'Cabina 25-dic-2026.zip'], ['suelta', 'blob:1']]);
});

test('si la persona cancela no es un error, pero tampoco quedó guardada', async () => {
  assert.equal(await guardarArchivo(archivo, { navigator: { userAgent: IPHONE, canShare: () => true, share: async () => { throw aborto(); } } }), false);
  assert.equal(await guardarArchivo(archivo, { navigator: { userAgent: ANDROID }, showSaveFilePicker: async () => { throw aborto(); } }), false);
});

test('si falla de verdad, falla: no se dice que quedó', async () => {
  const conSalida = (salida) => ({ navigator: { userAgent: ANDROID }, showSaveFilePicker: async () => ({ createWritable: async () => ({ write: async () => {}, close: async () => {}, ...salida }) }) });
  await assert.rejects(guardarArchivo(archivo, conSalida({ write: async () => { throw new DOMException('lleno', 'QuotaExceededError'); } })), { name: 'QuotaExceededError' });
  // Chrome también dice «AbortError» cuando no deja terminar de escribir: ahí nadie se arrepintió.
  await assert.rejects(guardarArchivo(archivo, conSalida({ close: async () => { throw aborto(); } })), { name: 'AbortError' });
});
