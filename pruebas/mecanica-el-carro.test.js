// El carro que se muestra por dentro (js/mecanica/el-carro.js): el de sus fotos si la app tiene su línea, o el de
// referencia de su carrocería. Aquí, con los archivos de verdad de modelos/ y sin tarjeta de video.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { MODELOS, OPCIONES_LIVIANAS, SIN_CUPO, FOTO_COMPLETA, fijarCupo, nivelDeCupo } from '../js/modelos-catalogo.js';
import { irTrayendo, traerCarro } from '../js/mecanica/el-carro.js';

const RAIZ = new URL('../', import.meta.url);
const CAPTIVA = { placa: 'DEM006', marca: 'Chevrolet', linea: 'Captiva (nueva)', carroceria: 'suv', color: '#7a4f37' };
const MODELO = MODELOS.find((m) => m.corto === 'la Captiva');
const deDisco = async (ruta) => new Response(readFileSync(new URL(ruta, RAIZ)));
const sinRed = async () => {
  throw new TypeError('Failed to fetch');
};

function conFotos(t, { falla = false } = {}) {
  const fotos = { pedidas: [], cerradas: 0 };
  globalThis.createImageBitmap = async (_blob, opciones) => {
    fotos.pedidas.push(opciones);
    if (falla) throw new Error('no cupo');
    return { width: 4, height: 4, close: () => fotos.cerradas++ };
  };
  t.after(() => {
    delete globalThis.createImageBitmap;
    fijarCupo(MODELO, FOTO_COMPLETA);
  });
  return fotos;
}
const quieto = (t) => t.mock.method(console, 'warn', () => {});

test('un carro de una línea que la app no tiene sale con la carrocería y el color de su ficha, y se sabe que es de referencia', async () => {
  const c = await traerCarro({ placa: 'ABC123', marca: 'Mazda', linea: '3', carroceria: 'hatchback', color: '#2255aa' }, { pedir: sinRed });
  assert.equal(c.deVerdad, false);
  assert.equal(c.disposicion.tipo, 'hatchback');
  assert.equal(c.credito, '');
  assert.equal(c.aviso, '', 'no falló nada');
  assert.equal(c.foto, null);
  const { r, g, b } = c.grupo.getObjectByName('capo').userData.colorBase;
  assert.ok(b > 2 * g && g > r, 'el azul que se escogió');
  c.soltar();
});

test('la Captiva sale con sus fotos: dice lo que pesa, abre la foto liviana y trae el crédito que pide la licencia', async (t) => {
  const fotos = conFotos(t);
  const dicho = [];
  const c = await traerCarro(CAPTIVA, { pedir: deDisco, alDecir: (texto) => dicho.push(texto) });
  assert.equal(c.deVerdad, true);
  assert.equal(c.aviso, '');
  assert.match(c.credito, /^Fotos: Autosdeprimera, CC BY 3\.0 \(Wikimedia Commons\), modificadas$/);
  assert.deepEqual(dicho, ['Bajando el modelo de la Captiva (4 MB)…', 'Abriendo el modelo de la Captiva…']);
  assert.deepEqual(fotos.pedidas, [OPCIONES_LIVIANAS]);
  assert.ok(c.foto, 'la foto, para las líneas de los rayos X');
  assert.ok(c.grupo.visible);
  // Las medidas son las suyas, y los ejes, los de su archivo.
  assert.ok(Math.abs(c.disposicion.largo - 4.655) < 0.01);
  assert.ok(Math.abs(c.disposicion.ejeDel + 1.36) < 0.02 && Math.abs(c.disposicion.ejeTras - 1.39) < 0.02);
  c.dibujado();
  c.soltar();
  assert.equal(fotos.cerradas, 1, 'la foto abierta son 12 MB: se suelta');
});

test('los tres carros que tiene la app salen, cada uno con sus ruedas donde van', async (t) => {
  conFotos(t);
  for (const m of MODELOS) {
    const c = await traerCarro({ placa: 'DEM001', marca: m.marca, linea: m.linea }, { pedir: deDisco });
    assert.equal(c.deVerdad, true, m.corto);
    assert.ok(c.disposicion.ejeDel < -1 && c.disposicion.ejeTras > 1 && c.disposicion.radioRueda > 0.25, m.corto);
    c.dibujado();
    c.soltar();
  }
});

test('trae los puntos de más afuera del carro, para encuadrarlo sin que sobre pantalla', async (t) => {
  conFotos(t);
  for (const carro of [CAPTIVA, { placa: 'ABC123', carroceria: 'sedan' }, { placa: 'ABC124', carroceria: 'camioneta' }]) {
    const c = await traerCarro(carro, { pedir: deDisco });
    assert.ok(c.puntas.length > 20 && c.puntas.length < 80, `${c.puntas.length} puntos`);
    const v = new THREE.Vector3();
    for (const hacia of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1], [0.7, 0, 0.7], [-0.45, 0.2, -0.87], [0.45, 0.24, -0.86], [0, 0.6, 0.8]]) {
      const n = new THREE.Vector3(...hacia).normalize();
      let todo = -9;
      c.grupo.traverse((o) => {
        if (!o.isMesh || !o.visible || o.userData.decorativo) return;
        const P = o.geometry.attributes.position;
        for (let i = 0; i < P.count; i++) todo = Math.max(todo, v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).dot(n));
      });
      const puntas = Math.max(...c.puntas.map((p) => v.fromArray(p).dot(n)));
      assert.ok(puntas <= todo + 1e-6 && todo - puntas < 0.06, `${carro.carroceria}, hacia ${hacia}: el carro llega a ${todo.toFixed(3)} y los puntos a ${puntas.toFixed(3)}`);
    }
    c.dibujado();
    c.soltar();
  }
});

test('sin internet y sin haberlo bajado, sale el de referencia y dice por qué', async (t) => {
  conFotos(t);
  quieto(t);
  const c = await traerCarro(CAPTIVA, { pedir: sinRed });
  assert.equal(c.deVerdad, false);
  assert.equal(c.disposicion.tipo, 'suv');
  assert.match(c.aviso, /Sin internet/);
  assert.match(c.aviso, /la Captiva/);
  c.soltar();
});

test('si la foto no abre, sale el de referencia y dice qué hacer', async (t) => {
  const fotos = conFotos(t, { falla: true });
  quieto(t);
  const c = await traerCarro(CAPTIVA, { pedir: deDisco });
  assert.equal(c.deVerdad, false);
  assert.match(c.aviso, /Cierra otras apps/);
  assert.equal(fotos.cerradas, 0);
  c.soltar();
});

test('si la vez pasada el celular se cayó abriéndolo, esta vez no se arriesga', async (t) => {
  const fotos = conFotos(t);
  // La página murió antes del primer cuadro: nadie alcanzó a decir dibujado().
  await traerCarro(CAPTIVA, { pedir: deDisco });
  const c = await traerCarro(CAPTIVA, { pedir: deDisco });
  assert.equal(c.deVerdad, false);
  assert.match(c.aviso, /no alcanzó/);
  assert.equal(fotos.pedidas.length, 1, 'ni la abrió');
  c.soltar();
  // Y la próxima, otra vez el suyo: pudo ser que tenía otras apps abiertas.
  const otra = await traerCarro(CAPTIVA, { pedir: deDisco });
  assert.equal(otra.deVerdad, true);
  otra.dibujado();
  otra.soltar();
});

test('en un celular que ya dijo que no le cabe, no se baja', async (t) => {
  conFotos(t);
  fijarCupo(MODELO, SIN_CUPO);
  const c = await traerCarro(CAPTIVA, { pedir: () => assert.fail('fue a la red') });
  assert.equal(c.deVerdad, false);
  assert.match(c.aviso, /no alcanzó/);
  assert.equal(nivelDeCupo(MODELO), SIN_CUPO);
  c.soltar();
});

test('mientras se revisa el trabajo se va bajando el modelo de ese carro, y solo si lo tiene y le cabe', async () => {
  const pedidas = [];
  const pedir = async (ruta) => {
    pedidas.push(ruta);
    return deDisco(ruta);
  };
  await irTrayendo({ placa: 'ABC123', marca: 'Mazda', linea: '3', carroceria: 'hatchback' }, { pedir });
  assert.deepEqual(pedidas, [], 'no hay modelo que bajar');
  await irTrayendo(CAPTIVA, { pedir });
  assert.equal(pedidas.length, 1);
  assert.match(pedidas[0], /captiva/);
  fijarCupo(MODELO, SIN_CUPO);
  await irTrayendo(CAPTIVA, { pedir });
  fijarCupo(MODELO, FOTO_COMPLETA);
  assert.equal(pedidas.length, 1, 'en este celular no cabe: bajarlo era gastar datos');
});

test('la carrocería de referencia que pidió la persona se respeta', async () => {
  const c = await traerCarro({ ...CAPTIVA, sinModeloDeCatalogo: true }, { pedir: () => assert.fail('fue a la red') });
  assert.equal(c.deVerdad, false);
  assert.equal(c.aviso, '');
  c.soltar();
});
