// El archivo de la copia de seguridad es un ZIP corriente: lo hace y lo lee js/copia-zip.js, sin librerías. Aquí lo abre
// además un programa ajeno (adm-zip): un ZIP que solo entiende quien lo escribió no es una copia, es una trampa.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import AdmZip from 'adm-zip';
import { crc32, empezarZip, leerZip } from '../js/copia-zip.js';

const bytes = (texto) => new TextEncoder().encode(texto);
const texto = (b) => new TextDecoder().decode(b);
const FECHA = new Date(2026, 11, 25, 15, 40, 30);
const deBlob = async (blob) => Buffer.from(await blob.arrayBuffer());

async function zipDe(archivos) {
  const zip = empezarZip(FECHA);
  for (const [nombre, contenido] of Object.entries(archivos)) zip.agregar(nombre, contenido);
  return zip.terminar();
}

test('la suma de control es la de todos los ZIP', () => {
  assert.equal(crc32(bytes('123456789')), 0xcbf43926);
  assert.equal(crc32(new Uint8Array(0)), 0);
});

test('lo que se guarda lo abre otro programa, con sus nombres, sus bytes y su fecha', async () => {
  const foto = Uint8Array.from({ length: 5000 }, (_, i) => (i * 37) % 256);
  const blob = await zipDe({ 'cabina.json': bytes('{"a":"ñandú"}'), 'fotos/KXP482/1.jpg': foto, 'vacio.txt': new Uint8Array(0) });
  assert.equal(blob.type, 'application/zip');
  const ajeno = new AdmZip(await deBlob(blob));
  assert.equal(ajeno.test(), true);
  assert.deepEqual(ajeno.getEntries().map((e) => e.entryName), ['cabina.json', 'fotos/KXP482/1.jpg', 'vacio.txt']);
  assert.equal(ajeno.readAsText('cabina.json'), '{"a":"ñandú"}');
  assert.deepEqual(new Uint8Array(ajeno.readFile('fotos/KXP482/1.jpg')), foto);
  const fecha = ajeno.getEntry('cabina.json').header.time;
  assert.deepEqual([fecha.getFullYear(), fecha.getMonth(), fecha.getDate(), fecha.getHours(), fecha.getMinutes()], [2026, 11, 25, 15, 40]);
});

test('acepta un ArrayBuffer y no toca el que le dieron', async () => {
  const original = Uint8Array.from([1, 2, 3, 4]);
  const blob = await zipDe({ a: original.buffer });
  const zip = await leerZip(blob);
  assert.deepEqual(await zip.leer('a'), original);
  assert.equal(original.byteLength, 4);
});

test('se lee de vuelta igual, y se sabe qué trae sin leer lo que pesa', async () => {
  const pesado = new Uint8Array(400000).fill(7);
  const blob = await zipDe({ 'cabina.json': bytes('{}'), 'fotos/1.jpg': pesado, 'fotos/2.jpg': pesado });
  let leidos = 0;
  const contado = { size: blob.size, slice: (de, a) => ({ arrayBuffer: async () => { leidos += a - de; return blob.slice(de, a).arrayBuffer(); } }) };
  const zip = await leerZip(contado);
  assert.deepEqual(zip.nombres, ['cabina.json', 'fotos/1.jpg', 'fotos/2.jpg']);
  assert.equal(zip.pesa('fotos/1.jpg'), 400000);
  assert.ok(leidos < 70000, 'abrirlo leyó ' + leidos + ' bytes');
  assert.equal(texto(await zip.leer('cabina.json')), '{}');
  assert.deepEqual(await zip.leer('fotos/2.jpg'), pesado);
  await assert.rejects(zip.leer('no-esta.jpg'), /no-esta/);
});

test('un archivo cortado no se abre', async () => {
  const blob = await zipDe({ 'cabina.json': bytes('{}'), 'fotos/1.jpg': new Uint8Array(3000).fill(9) });
  for (const hasta of [blob.size - 1, blob.size - 30, 1500, 10, 0]) await assert.rejects(leerZip(blob.slice(0, hasta)), { name: 'ZipDanado' });
});

test('un archivo que no es un ZIP no se abre', async () => {
  await assert.rejects(leerZip(new Blob([bytes('Hola, esto es una carta. '.repeat(40))])), { name: 'ZipDanado' });
});

test('un solo byte cambiado se nota al leer', async () => {
  const crudo = await deBlob(await zipDe({ 'cabina.json': bytes('{}'), 'fotos/1.jpg': new Uint8Array(3000).fill(9) }));
  crudo[1500] ^= 1;
  const zip = await leerZip(new Blob([crudo]));
  assert.equal(texto(await zip.leer('cabina.json')), '{}');
  await assert.rejects(zip.leer('fotos/1.jpg'), { name: 'ZipDanado' });
});

// En el iPhone, tocar un ZIP en «Archivos» lo vuelve una carpeta. Si la persona la comprime otra vez, llega con la carpeta
// por delante y comprimido de verdad.
test('sirve también el que otro programa volvió a comprimir', async () => {
  const ajeno = new AdmZip();
  ajeno.addFile('Cabina 25-dic-2026/cabina.json', Buffer.from('{"hola":"' + 'a'.repeat(5000) + '"}'));
  ajeno.addFile('Cabina 25-dic-2026/fotos/1.jpg', Buffer.from(new Uint8Array(3000).fill(9)));
  const crudo = ajeno.toBuffer();
  assert.ok(crudo.length < 2000, 'quedó comprimido');
  const zip = await leerZip(new Blob([crudo]));
  assert.equal(JSON.parse(texto(await zip.leer('Cabina 25-dic-2026/cabina.json'))).hola.length, 5000);
  assert.deepEqual(await zip.leer('Cabina 25-dic-2026/fotos/1.jpg'), new Uint8Array(3000).fill(9));
});
