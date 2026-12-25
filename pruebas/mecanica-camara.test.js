// Desde dónde se mira el carro por dentro y a qué distancia, para que quepa (js/mecanica/camara.js). Son cuentas: aquí
// se hacen con todas las piezas, los siete carros y varios celulares, y se proyecta de vuelta con la cámara de Three.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { disposicion } from '../js/carro.js';
import { LENTE, distanciaPara, encuadre, enVuelo, haciaLaCamara, miradaDeLaPieza, miradaDelCarro, puntasDe } from '../js/mecanica/camara.js';

const VISORES = { 'iPhone SE': [320, 261], 'iPhone 14': [390, 388], 'Android ancho': [412, 420], acostado: [844, 230], computador: [560, 430] };
const CARROS = ['sedan', 'hatchback', 'suv', 'camioneta'].map((c) => disposicion(c));

function camaraEn({ mira, az, el, dist, ancho, alto, arriba = 0, abajo = 0 }) {
  const c = new THREE.PerspectiveCamera(LENTE, ancho / alto, 0.02, 80);
  c.setViewOffset(ancho, alto, 0, (abajo - arriba) / 2, ancho, alto);
  const n = haciaLaCamara(az, el);
  c.position.set(...mira.map((v, i) => v + n[i] * dist));
  c.lookAt(...mira);
  c.updateMatrixWorld();
  c.updateProjectionMatrix();
  return c;
}
const enPixeles = (c, [x, y, z], ancho, alto) => {
  const p = new THREE.Vector3(x, y, z).project(c);
  return [(p.x * 0.5 + 0.5) * ancho, (0.5 - p.y * 0.5) * alto];
};

test('desde cero grados se le ve la cara al carro, y girando a la derecha del reloj se llega al lado del conductor', () => {
  // La trompa mira a -Z y el conductor va en -X.
  assert.deepEqual(haciaLaCamara(0, 0).map((v) => Math.round(v * 1000) / 1000 + 0), [0, 0, -1]);
  assert.deepEqual(haciaLaCamara(90, 0).map((v) => Math.round(v * 1000) / 1000 + 0), [-1, 0, 0]);
  assert.ok(haciaLaCamara(30, 90)[1] > 0.999);
});

test('el carro cabe entero desde cualquier lado, en cualquier pantalla, y no queda diminuto', () => {
  for (const d of CARROS) {
    const caja = { min: [-d.ancho / 2, 0, -d.largo / 2], max: [d.ancho / 2, d.alto, d.largo / 2] };
    const mira = [0, d.alto * 0.42, 0];
    for (const [cual, [ancho, alto]] of Object.entries(VISORES)) {
      const margen = { arriba: 8, abajo: 84, lados: 10 };
      const dist = distanciaPara({ puntos: puntasDe(caja), mira, el: 14, ancho, alto, ...margen });
      let ocupa = 0;
      for (let az = 0; az < 360; az += 15) {
        const c = camaraEn({ mira, az, el: 14, dist, ancho, alto, ...margen });
        const P = puntasDe(caja).map((p) => enPixeles(c, p, ancho, alto));
        const [xs, ys] = [P.map((p) => p[0]), P.map((p) => p[1])];
        assert.ok(Math.min(...xs) >= 9 && Math.max(...xs) <= ancho - 9, `${d.tipo}, ${cual}, ${az}°: de ${Math.min(...xs).toFixed(0)} a ${Math.max(...xs).toFixed(0)} de ${ancho}`);
        assert.ok(Math.min(...ys) >= 7 && Math.max(...ys) <= alto - 83, `${d.tipo}, ${cual}, ${az}°: de ${Math.min(...ys).toFixed(0)} a ${Math.max(...ys).toFixed(0)} de ${alto}`);
        ocupa = Math.max(ocupa, (Math.max(...xs) - Math.min(...xs)) / (ancho - 20), (Math.max(...ys) - Math.min(...ys)) / (alto - 92));
      }
      assert.ok(ocupa > 0.85, `${d.tipo}, ${cual}: ocupa ${(ocupa * 100).toFixed(0)} %`);
    }
  }
});

test('desde cualquier lado que se mire, el carro llena lo que hay de pantalla y queda centrado', () => {
  for (const d of CARROS) {
    const puntos = puntasDe({ min: [-d.ancho / 2, 0, -d.largo / 2], max: [d.ancho / 2, d.alto, d.largo / 2] });
    const mira = [0, d.alto * 0.42, 0];
    for (const [cual, [ancho, alto]] of Object.entries(VISORES)) {
      for (const [az, el] of [[0, 14], [27, 14], [90, 14], [153, 14], [27, 80], [200, 2], [-27, 14]]) {
        const { dist, corre } = encuadre({ puntos, mira, az, el, ancho, alto, arriba: 8, abajo: 84, lados: 10 });
        const c = camaraEn({ mira, az, el, dist, ancho, alto });
        c.setViewOffset(ancho, alto, ...corre, ancho, alto);
        const P = puntos.map((p) => enPixeles(c, p, ancho, alto));
        const [xs, ys] = [P.map((p) => p[0]), P.map((p) => p[1])];
        const sobra = { izq: Math.min(...xs) - 10, der: ancho - 10 - Math.max(...xs), arriba: Math.min(...ys) - 8, abajo: alto - 84 - Math.max(...ys) };
        const dice = `${d.tipo}, ${cual}, ${az}°, ${el}°: sobra ${JSON.stringify(sobra)}`;
        assert.ok(Math.abs(sobra.izq - sobra.der) < 1 && Math.abs(sobra.arriba - sobra.abajo) < 1, dice);
        assert.ok(Math.abs(Math.min(sobra.izq, sobra.arriba)) < 1, dice);
      }
    }
  }
});

test('lo de atrás se mira desde atrás, y lo que solo va del lado del pasajero, desde ese lado', () => {
  const en = (x, z) => ({ min: [x - 0.1, 0.2, z - 0.1], max: [x + 0.1, 0.5, z + 0.1] });
  const az = (...cajas) => miradaDelCarro(cajas).az;
  assert.ok(az(en(-0.8, -1.4), en(0.8, -1.4)) > 0 && az(en(-0.8, -1.4), en(0.8, -1.4)) < 60);
  assert.ok(az(en(0.8, -1.4)) < 0 && az(en(0.8, -1.4)) > -60);
  assert.ok(az(en(-0.8, 1.4), en(0.8, 1.4)) > 120);
  assert.ok(az(en(0.8, 1.4)) < -120);
  // De las cuatro ruedas: por delante.
  assert.ok(Math.abs(az(en(-0.8, -1.4), en(0.8, -1.4), en(-0.8, 1.4), en(0.8, 1.4))) < 60);
  assert.ok(Math.abs(miradaDelCarro([]).az) < 60, 'sin nada encendido también hay desde dónde mirar');
});

test('la pieza se mira por donde se entiende, y la del otro lado, en espejo', () => {
  for (const vista of ['sola', 'conjunto']) {
    const izq = miradaDeLaPieza('pastillas-freno', vista, 'i');
    const der = miradaDeLaPieza('pastillas-freno', vista, 'd');
    assert.equal(der.az, -izq.az);
    assert.equal(der.el, izq.el);
    // Una que no tiene mirada propia también se puede ver.
    const otra = miradaDeLaPieza('rotulas', vista, 'i');
    assert.ok(Number.isFinite(otra.az) && otra.el > 0 && otra.el < 60);
  }
});

test('el vuelo del carro a la pieza empieza y termina donde es, da el giro corto y no pierde la pieza de vista', () => {
  const desde = { mira: [0, 0.7, 0], az: 27, el: 14, dist: 11 };
  const hasta = { mira: [-0.79, 0.42, -1.26], az: 150, el: 26, dist: 0.5 };
  const igual = (a, b) => {
    for (const k of ['az', 'el', 'dist']) assert.ok(Math.abs(a[k] - b[k]) < 1e-6, k);
    a.mira.forEach((v, i) => assert.ok(Math.abs(v - b.mira[i]) < 1e-6));
  };
  igual(enVuelo(desde, hasta, 0), desde);
  igual(enVuelo(desde, hasta, 1), hasta);
  igual(enVuelo(hasta, desde, 1), desde);
  // Si gira el dedo, la cámara pudo quedar a más de una vuelta: el camino es el corto.
  const medio = enVuelo({ ...desde, az: 350 }, { ...hasta, az: 10 }, 0.5);
  assert.ok(Math.abs(((medio.az + 180) % 360) - 180) < 1e-6, 'a medio camino entre 350 y 10 está el 0, y dio ' + medio.az);
  // Cuánto se aparta la pieza del centro de la imagen: nunca más de lo que estaba al empezar.
  const lejos = (c) => Math.hypot(...c.mira.map((v, i) => v - hasta.mira[i])) / c.dist;
  for (const [a, b] of [[desde, hasta], [hasta, desde]]) {
    for (let s = 0; s <= 1; s += 0.05) assert.ok(lejos(enVuelo(a, b, s)) <= lejos(desde) + 1e-6, `en ${s.toFixed(2)} se aparta ${lejos(enVuelo(a, b, s)).toFixed(2)}`);
  }
});
