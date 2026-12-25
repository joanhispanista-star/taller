// Lo que lleva el carro por dentro, armado por código (js/mecanica/piezas-3d.js, con frenos.js y adentro.js). Sin tarjeta
// de video: aquí se prueba que cada pieza de la lista exista, quede en su lado y no atraviese a la de al lado, en las
// cuatro carrocerías y en los tres carros de verdad. Cómo se ve, se mira en Edge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { disposicion } from '../js/carro.js';
import { armarPiezas, paraAdentro } from '../js/mecanica/piezas-3d.js';
import { CON_3D, dondeQueda } from '../js/mecanica/donde-queda.js';
import { piezaMecanica } from '../js/mecanica/catalogo-mecanico.js';

// Las medidas de los tres son las que saca la app de sus archivos (ajustesDelEscaneo).
const CARROS = {
  sedan: disposicion('sedan'),
  hatchback: disposicion('hatchback'),
  suv: disposicion('suv'),
  camioneta: disposicion('camioneta'),
  Captiva: disposicion('suv', { largo: 4.655, ancho: 1.835, alto: 1.76 }, { ejeDel: -1.36, ejeTras: 1.39, piso: 0.311 }),
  Logan: disposicion('sedan', { largo: 4.359, ancho: 1.735, alto: 1.529 }, { ejeDel: -1.4045, ejeTras: 1.3205, piso: 0.215 }),
  Spark: disposicion('hatchback', { largo: 3.64, ancho: 1.597, alto: 1.522 }, { ejeDel: -1.195, ejeTras: 1.305, piso: 0.182 }),
};
const armados = Object.entries(CARROS).map(([nombre, d]) => [nombre, d, armarPiezas(paraAdentro(d))]);

const cajaDe = (objetos) => {
  const caja = new THREE.Box3();
  for (const o of objetos) caja.expandByObject(o, true);
  return caja;
};
const triangulos = (o) => {
  let n = 0;
  o.traverse((x) => x.isMesh && (n += (x.geometry.index ? x.geometry.index.count : x.geometry.attributes.position.count) / 3));
  return n;
};
// Three.js no revienta con lo que no entiende: lo dice por la consola y sigue.
test.beforeEach((t) => t.mock.method(console, 'error', (...x) => assert.fail(x.join(' '))));
function* todas() {
  for (const id of CON_3D) {
    const p = piezaMecanica(id);
    for (const eje of p.eje ? ['del', 'tras', 'ambos'] : ['']) for (const lado of p.lado ? ['izq', 'der', 'ambos'] : ['']) yield [[id, eje, lado].join(' ').trim(), dondeQueda({ pieza: id, eje, lado, varias: true })];
  }
}

test('todo lo que la lista manda encender existe, tiene cuerpo y queda dentro del carro y de su lado', () => {
  for (const [carro, d, piezas] of armados) {
    for (const [cual, v] of todas()) {
      piezas.ponerTambor(v.tambor);
      for (const nombre of v.prende) {
        const objetos = piezas.cuales(nombre);
        assert.ok(objetos.length, `${carro}: ${cual}: no hay «${nombre}»`);
        assert.ok(objetos.reduce((n, o) => n + triangulos(o), 0) > 10, `${carro}: «${nombre}» no tiene cuerpo`);
        const caja = cajaDe(objetos);
        const medio = caja.getCenter(new THREE.Vector3());
        assert.ok(caja.min.y > -0.001 && caja.max.y < d.alto - 0.1, `${carro}: «${nombre}» de ${caja.min.y.toFixed(2)} a ${caja.max.y.toFixed(2)} de alto`);
        assert.ok(Math.max(-caja.min.x, caja.max.x) < d.ancho / 2 + 0.03, `${carro}: «${nombre}» se sale por un lado`);
        assert.ok(caja.min.z > d.punta + 0.02 && caja.max.z < d.cola + 0.02, `${carro}: «${nombre}» se sale por una punta: ${caja.min.z.toFixed(2)} a ${caja.max.z.toFixed(2)}`);
        const esquina = /^([dt])([id])\./.exec(nombre);
        if (!esquina) continue;
        assert.equal(medio.x < 0, esquina[2] === 'i', `${carro}: «${nombre}» está del otro lado`);
        assert.equal(medio.z < (d.ejeDel + d.ejeTras) / 2, esquina[1] === 'd', `${carro}: «${nombre}» está en el otro eje`);
      }
    }
  }
});

test('las piezas grandes no se atraviesan, en ninguno de los carros', () => {
  const PAREJAS = [
    ['radiador', 'motor'], ['radiador', 'bateria'], ['radiador', 'caja-cambios'], ['bateria', 'motor'], ['bateria', 'caja-cambios'], ['filtro-aire', 'motor'], ['filtro-aire', 'bateria'],
    ['bomba-freno', 'motor'], ['servofreno', 'motor'], ['servofreno', 'filtro-aire'], ['caja-direccion', 'motor'], ['tanque', 'mofle'], ['tanque', 'caja-direccion'], ['tanque', 'ti.disco'], ['mofle', 'ti.disco'], ['bateria', 'di.llanta'], ['radiador', 'di.llanta'],
  ];
  for (const [carro, , piezas] of armados) {
    piezas.ponerTambor(false);
    for (const [a, b] of PAREJAS) {
      const [ca, cb] = [a, b].map((n) => cajaDe(piezas.cuales(n)));
      const cruce = ca.clone().intersect(cb);
      const hondo = cruce.isEmpty() ? 0 : Math.min(...cruce.getSize(new THREE.Vector3()).toArray());
      assert.ok(hondo < 0.02, `${carro}: «${a}» se mete ${(hondo * 100).toFixed(0)} cm en «${b}»`);
    }
  }
});

test('las que se ven solas tienen todas sus partes en la rueda de cerca, y las que las acompañan', () => {
  const [, , piezas] = armados[0];
  for (const [cual, v] of todas()) {
    if (!v.sola) continue;
    piezas.ponerTambor(v.tambor);
    const cerca = piezas.deCerca(v.prende[0].split('.')[0]);
    const falta = [...v.partes, ...(v.junto ? v.junto.partes : [])].filter((parte) => !cerca.partes(parte).length);
    // «En su sitio» nombra lo de adelante y lo de atrás: con que esté lo que hay en esa rueda, basta.
    if (v.junto && v.junto.texto === 'En su sitio') assert.deepEqual(v.partes.filter((parte) => falta.includes(parte)), [], cual);
    else assert.deepEqual(falta, [], cual);
  }
});

test('lo de adentro se dibuja de fondo en pocas mallas y pocos triángulos: va dos veces por cuadro, y es un celular', () => {
  for (const [carro, d, piezas] of armados) {
    for (const tambor of [false, true]) {
      piezas.ponerTambor(tambor);
      const fondo = [...piezas.fondo.adentro, piezas.fondo.llantas].filter((m) => m.visible);
      assert.ok(fondo.length <= 3, `${carro}: ${fondo.length} mallas`);
      const n = fondo.reduce((suma, m) => suma + triangulos(m), 0);
      assert.ok(n > 30000 && n < 60000, `${carro}: ${n} triángulos`);
      // Son las mismas piezas, en el mismo sitio.
      const caja = cajaDe(fondo);
      const suelta = cajaDe([piezas.adentro, ...Object.values(piezas.esquinas)]);
      for (const punta of ['min', 'max']) assert.ok(caja[punta].distanceTo(suelta[punta]) < 0.01, `${carro}: ${punta}`);
      assert.ok(caja.min.y > -0.001 && caja.max.z < d.cola + 0.02);
    }
    // Lo que se puede encender sigue suelto, para pintarlo aparte.
    assert.ok(piezas.cuales('di.disco')[0].isObject3D);
  }
});

test('las pastillas se pueden apartar del disco para verlas, y vuelven a su sitio', () => {
  const piezas = armarPiezas(paraAdentro(CARROS.sedan));
  for (const k of ['di', 'dd']) {
    const cerca = piezas.deCerca(k);
    const donde = () => ['afuera', 'adentro', 'disco'].map((parte) => cajaDe(cerca.partes(parte)));
    const [afuera, adentro, disco] = donde();
    const lado = k === 'di' ? -1 : 1;
    const hueco = ([a, b]) => (lado < 0 ? b.min.x - a.max.x : a.min.x - b.max.x);
    assert.ok(hueco([afuera, adentro]) > 0 && hueco([afuera, adentro]) < disco.max.x - disco.min.x, 'armadas, van contra el disco');
    cerca.separar(1);
    const apartadas = donde();
    assert.ok(Math.abs(hueco(apartadas) - hueco([afuera, adentro]) - 0.044) < 1e-6);
    cerca.separar(0);
    assert.ok(donde()[0].min.distanceTo(afuera.min) < 1e-9 && donde()[1].max.distanceTo(adentro.max) < 1e-9);
  }
  // Donde no hay pastillas no hace nada.
  piezas.ponerTambor(true);
  piezas.deCerca('ti').separar(1);
});

test('la campana se puede sacar, como cuando la quita el mecánico: así se ven las bandas', () => {
  const piezas = armarPiezas(paraAdentro(CARROS.Logan));
  piezas.ponerTambor(true);
  for (const [k, lado] of [['ti', -1], ['td', 1]]) {
    const cerca = piezas.deCerca(k);
    const donde = (parte) => cajaDe(cerca.partes(parte));
    const [puesta, bandas] = [donde('campana'), donde('banda')];
    assert.ok(puesta.containsBox(bandas.clone().expandByScalar(-0.01)), 'puesta, las tapa');
    cerca.destapar(1);
    const afuera = donde('campana');
    assert.ok(lado * afuera.getCenter(new THREE.Vector3()).x > lado * puesta.getCenter(new THREE.Vector3()).x + 0.1, 'sale hacia afuera del carro');
    assert.ok(lado < 0 ? afuera.max.x < bandas.min.x : afuera.min.x > bandas.max.x, 'y las destapa del todo');
    cerca.destapar(0);
    assert.ok(donde('campana').min.distanceTo(puesta.min) < 1e-9);
  }
  piezas.ponerTambor(false);
  piezas.deCerca('di').destapar(1);
});

test('al soltarlas no queda nada en la tarjeta de video: ni las de lejos, ni las de fondo, ni las de cerca', () => {
  const piezas = armarPiezas(paraAdentro(CARROS.sedan));
  const cerca = piezas.deCerca('di').grupo;
  const formas = new Set();
  for (const raiz of [piezas.grupo, cerca, ...piezas.fondo.adentro, piezas.fondo.llantas]) raiz.traverse((o) => o.isMesh && formas.add(o.geometry));
  const pinturas = new Set(Object.values(piezas.materiales).filter((m) => m && m.isMaterial));
  assert.ok(formas.size > 50 && pinturas.size > 3);
  let quedan = formas.size + pinturas.size;
  for (const x of [...formas, ...pinturas]) x.addEventListener('dispose', () => quedan--);
  piezas.soltar();
  assert.equal(quedan, 0);
});
