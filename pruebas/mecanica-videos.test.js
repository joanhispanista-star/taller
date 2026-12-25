// Qué video le toca a cada trabajo (js/mecanica/videos.js), y que el archivo sea el que la pantalla dice: lo que dura, lo
// que pesa, y que un iPhone lo pueda ir viendo mientras baja.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VIDEOS, videoDe } from '../js/mecanica/videos.js';

const RAIZ = new URL('../', import.meta.url);

// Las cajas de un MP4: [tipo, dónde empieza lo de adentro, dónde acaba].
function cajas(b, de = 0, a = b.length) {
  const hay = [];
  while (de + 8 <= a) {
    const largo = b.readUInt32BE(de);
    hay.push([b.toString('latin1', de + 4, de + 8), de + 8, de + largo]);
    if (largo < 8) break;
    de += largo;
  }
  return hay;
}

test('cambiar las pastillas de adelante tiene video; las de atrás, revisarlas y lo demás, todavía no', () => {
  const v = videoDe({ accion: 'cambiar', pieza: 'pastillas-freno', eje: 'del' });
  assert.equal(v.titulo, 'Cambio de pastillas de freno delanteras');
  assert.equal(videoDe({ accion: 'cambiar', pieza: 'pastillas-freno', eje: 'ambos' }), v, 'si van las cuatro ruedas, también');
  assert.equal(videoDe({ accion: '', pieza: 'pastillas-freno', eje: 'del' }), v, '«pastillas de adelante, 280 mil» es cambiarlas');
  for (const t of [
    { accion: 'cambiar', pieza: 'pastillas-freno', eje: 'tras' },
    { accion: 'revisar', pieza: 'pastillas-freno', eje: 'del' },
    { accion: 'cambiar', pieza: 'discos-freno', eje: 'del' },
    { accion: 'alinear', pieza: '' },
  ]) assert.equal(videoDe(t), null, JSON.stringify(t));
});

test('cada video existe, dura y pesa lo que se dice, y se puede ir viendo mientras baja', () => {
  for (const v of VIDEOS) {
    const b = readFileSync(new URL(v.archivo, RAIZ));
    assert.ok(Math.abs(b.length / 1e6 - v.megas) < 0.06, `${v.archivo} pesa ${(b.length / 1e6).toFixed(2)} MB`);
    assert.ok(b.length < 8e6, 'más pesado, con los datos de un celular no se ve de corrido');
    const orden = cajas(b);
    const [, de, a] = orden.find(([tipo]) => tipo === 'moov');
    assert.ok(orden.findIndex(([tipo]) => tipo === 'moov') < orden.findIndex(([tipo]) => tipo === 'mdat'), 'con el índice al final no arranca hasta bajar entero');
    const [, m] = cajas(b, de, a).find(([tipo]) => tipo === 'mvhd');
    assert.equal(b[m], 0, 'la cabecera corta');
    const dura = b.readUInt32BE(m + 16) / b.readUInt32BE(m + 12);
    assert.equal(Math.round(dura), v.segundos);
    const indice = b.toString('latin1', de, a);
    assert.ok(indice.includes('avc1') && indice.includes('mp4a'), 'H.264 con voz en AAC: lo abren todos los celulares');
    const portada = readFileSync(new URL(v.portada, RAIZ));
    assert.equal(portada.readUInt16BE(0), 0xffd8, 'la portada es un JPEG');
    assert.ok(portada.length < 130000, `la portada pesa ${portada.length}`);
  }
});

// El MP4 y su portada se pueden bajar sueltos, y el carro sale de fotos con licencia CC BY: el crédito va al lado.
test('cada video lleva su crédito al lado, y dice si ya lo revisó un mecánico', () => {
  const creditos = readFileSync(new URL('videos/CREDITOS.txt', RAIZ), 'utf8');
  for (const v of VIDEOS) {
    for (const archivo of [v.archivo, v.portada]) assert.ok(creditos.includes(archivo.replace('videos/', '')), archivo);
    assert.equal(/ningún mecánico lo ha revisado/.test(creditos), !v.revisado);
  }
  assert.match(creditos, /Autosdeprimera.*CC BY 3\.0 - https:\/\/creativecommons\.org\/licenses\/by\/3\.0\//);
  assert.match(creditos, /modificadas/i);
});
