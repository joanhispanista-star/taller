// Lo que lleva un carro por dentro, para los rayos X: motor atravesado adelante, caja, radiador, batería, dirección,
// escape, tanque y las líneas del freno. Son bultos reconocibles, no planos: van de fondo, tenues, para que se vea DÓNDE
// queda la pieza de la que se habla. Lo que va en cada rueda está en frenos.js.
//
// `d` son las medidas de paraAdentro (piezas-3d.js). En un carro de trompa corta el motor y la caja van más pequeños.
import * as THREE from 'three';
import { Fundidor } from '../generico/rueda.js';

const nada = new THREE.MeshBasicMaterial();
const pon = (g, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(g, nada);
  m.position.set(x, y, z);
  return m;
};
const grupo = (nombre, ...hijos) => {
  const g = new THREE.Group();
  g.name = nombre;
  if (hijos.length) g.add(...hijos);
  return g;
};

function caja(w, h, l, r = 0.02) {
  const s = new THREE.Shape();
  const [a, b] = [w / 2 - r, h / 2 - r];
  s.moveTo(-a, -h / 2);
  s.lineTo(a, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -b);
  s.lineTo(w / 2, b);
  s.quadraticCurveTo(w / 2, h / 2, a, h / 2);
  s.lineTo(-a, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, b);
  s.lineTo(-w / 2, -b);
  s.quadraticCurveTo(-w / 2, -h / 2, -a, -h / 2);
  const bisel = r * 0.7;
  const g = new THREE.ExtrudeGeometry(s, { depth: l - 2 * bisel, bevelEnabled: true, bevelSize: bisel, bevelThickness: bisel, bevelOffset: -bisel, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -l / 2 + bisel);
  return g;
}

// Un cuerpo redondo a lo largo de x. `perfil`: [x, radio].
function giro(perfil, n = 24) {
  const f = new Fundidor();
  f.revolver(perfil, n, 40);
  return f.geometria();
}
const cilindro = (x1, x0, r, n) => giro([[x1, 1e-4], [x1, r], [x0, r], [x0, 1e-4]], n);

const curva = (puntos, cerrada = false) => new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p)), cerrada, 'catmullrom', 0.3);
const tubo = (puntos, r, n = 40) => new THREE.TubeGeometry(curva(puntos), n, r, r < 0.01 ? 5 : 8);

// La correa: el borde de afuera de las poleas. Cada polea es [y, z, radio].
function correa(poleas, x, grueso) {
  const p = poleas.flatMap(([y, z, r]) => Array.from({ length: 28 }, (_, i) => [y + r * Math.cos((i * Math.PI) / 14), z + r * Math.sin((i * Math.PI) / 14)])).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const mitad = (lista) => {
    const h = [];
    for (const q of lista) {
      while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop();
      h.push(q);
    }
    return h.slice(0, -1);
  };
  const borde = [...mitad(p), ...mitad(p.reverse())];
  return new THREE.TubeGeometry(curva(borde.map(([y, z]) => [x, y, z]), true), 90, grueso, 6, true);
}

export function crearAdentro(d) {
  const { ejeDel: E, ejeTras: T, radioRueda: R, ruedaX: X, piso: suelo } = d;
  const trompa = E - d.punta;
  const k = Math.min(1, trompa / 0.85, d.cintura / 1.05);
  const corto = Math.min(1, trompa / 0.9675);
  const zr = d.punta + Math.min(0.33, trompa * 0.34); // el radiador
  const my = R + 0.015 + 0.255 * k; // el centro del bloque: el cárter queda justo encima del eje
  const mz = Math.max(E - 0.2 * k, zr + 0.06 + 0.17 * k);
  const g = grupo('adentro');

  // ---------- el motor ----------
  const bobinas = grupo('bobinas');
  const multiple = grupo('multiple', pon(cilindro(0.2, -0.2, 0.042), 0.17, 0.05, 0.27));
  for (let i = 0; i < 4; i++) {
    const x = 0.02 + i * 0.1;
    bobinas.add(pon(cilindro(0.03, -0.03, 0.017, 12).rotateZ(Math.PI / 2), x, 0.31, 0.01));
    multiple.add(pon(tubo([[x, 0.2, 0.13], [x, 0.25, 0.2], [x, 0.18, 0.27], [x + 0.01, 0.06, 0.26]], 0.02, 14)));
  }
  const RUEDAS = [[-0.12, 0, 0.075], [0.1, 0.1, 0.045], [0.02, -0.13, 0.04]];
  const poleas = grupo('poleas', ...RUEDAS.map(([y, z, r]) => pon(giro([[0.012, 1e-4], [0.012, r], [0, r * 0.92], [-0.012, r], [-0.012, 1e-4]]), 0.415, y, z)), pon(correa(RUEDAS, 0.415, 0.0055)));
  const motor = grupo('motor',
    pon(caja(0.44, 0.3, 0.3, 0.025), 0.17, 0, 0),
    grupo('culata', pon(caja(0.42, 0.11, 0.24, 0.02), 0.17, 0.2, 0.01)),
    grupo('tapa-valvulas', pon(caja(0.36, 0.05, 0.17, 0.02), 0.17, 0.275, 0.01)),
    grupo('carter', pon(caja(0.38, 0.11, 0.24, 0.03), 0.17, -0.2, 0)),
    bobinas, multiple, poleas);
  motor.scale.setScalar(k);
  motor.position.set(0, my, mz);
  g.add(motor);

  // ---------- la caja, del lado del conductor ----------
  const cuerpo = grupo('', grupo('campana-caja', pon(giro([[0.13, 1e-4], [0.13, 0.17], [0.1, 0.17], [0.05, 0.15], [0.05, 1e-4]]))), pon(giro([[0.05, 1e-4], [0.05, 0.15], [-0.12, 0.125], [-0.16, 0.1], [-0.16, 1e-4]])));
  cuerpo.scale.setScalar(k);
  cuerpo.position.set(-0.19 * k, my - 0.08 * k, mz + 0.03 * k);
  g.add(grupo('caja-cambios', cuerpo, pon(giro([[0.09, 1e-4], [0.09, 0.09], [-0.09, 0.09], [-0.1, 0.07], [-0.1, 1e-4]]), -0.16, R + 0.005, E + 0.02)));
  g.add(pon(cilindro(0.27, -0.07, 0.0125, 10), 0, R, E)); // el eje largo, hasta donde empieza el de la rueda

  // ---------- radiador, batería, filtro de aire ----------
  g.add(grupo('radiador', pon(caja(0.68, 0.4, 0.05, 0.012), 0, R + 0.24, zr), ...[0.13, 0.19, 0.25, 0.31, 0.37].map((y) => pon(tubo([[-0.33, R + y, zr - 0.03], [0.33, R + y, zr - 0.03]], 0.006, 1)))));
  const ventilador = grupo('ventilador', pon(new THREE.TorusGeometry(0.155, 0.009, 6, 32)), pon(new THREE.CylinderGeometry(0.035, 0.035, 0.026, 16).rotateX(Math.PI / 2)));
  for (let i = 0; i < 7; i++) {
    const aspa = new THREE.BoxGeometry(0.12, 0.034, 0.003).rotateX(0.5).translate(0.092, 0, 0).rotateZ((i * Math.PI * 2) / 7);
    ventilador.add(pon(aspa));
  }
  ventilador.position.set(0.06, R + 0.24, zr + 0.042);
  g.add(ventilador);
  const manguera = (a, b, alza) => pon(tubo([a, [(a[0] + b[0]) / 2 + 0.03, Math.max(a[1], b[1]) + alza, (a[2] + b[2]) / 2], b], 0.02, 20));
  g.add(grupo('mangueras-radiador', manguera([0.27, R + 0.4, zr + 0.02], [0.12 * k, my + 0.2 * k, mz - 0.12 * k], 0.04), manguera([-0.27, R + 0.08, zr + 0.02], [-0.02 * k, my - 0.1 * k, mz - 0.14 * k], -0.03)));
  g.add(grupo('bateria', pon(caja(0.24, 0.18, 0.17, 0.015), -Math.max(0.42, X - 0.29), my + 0.13 * k, E - 0.36 * corto), pon(caja(0.03, 0.02, 0.03, 0.006), -Math.max(0.42, X - 0.29) - 0.08, my + 0.13 * k + 0.098, E - 0.36 * corto), pon(caja(0.03, 0.02, 0.03, 0.006), -Math.max(0.42, X - 0.29) + 0.08, my + 0.13 * k + 0.098, E - 0.36 * corto)));
  g.add(grupo('filtro-aire', pon(caja(0.26, 0.15, 0.24, 0.03), -0.36, my + 0.17 * k, E + 0.05)));
  g.add(pon(tubo([[-0.24, my + 0.19 * k, E + 0.06], [-0.12, my + 0.17 * k, E + 0.09], [-0.03 * k, my + 0.05 * k, mz + 0.27 * k]], 0.026, 16))); // de ahí al múltiple

  // ---------- la dirección ----------
  const zc = E + 0.13;
  g.add(grupo('caja-direccion', pon(giro([[0.33, 1e-4], [0.33, 0.026], [-0.12, 0.026], [-0.13, 0.036], [-0.2, 0.036], [-0.21, 0.026], [-0.33, 0.026], [-0.33, 1e-4]]), 0, R + 0.012, zc), pon(cilindro(0.05, -0.03, 0.02, 14).rotateZ(Math.PI / 2 - 0.35), -0.17, R + 0.06, zc)));
  const centro = [-0.36, d.cintura - 0.06, d.puertaDel + 0.36];
  const aro = grupo('', pon(new THREE.TorusGeometry(0.182, 0.0135, 8, 44)), pon(caja(0.34, 0.05, 0.03, 0.01)));
  aro.position.set(...centro);
  aro.rotation.x = -0.42;
  g.add(grupo('timon', aro, pon(tubo([[-0.18, R + 0.09, zc], [-0.26, R + 0.24, zc + 0.16], [-0.355, centro[1] - 0.1, centro[2] - 0.2], centro], 0.014, 30))));

  // ---------- el escape ----------
  const y0 = Math.max(0.2, suelo - 0.035);
  const catalizador = grupo('catalizador', pon(giro([[0.2, 0.03], [0.14, 0.07], [-0.14, 0.07], [-0.2, 0.03]])));
  catalizador.position.set(0.07, y0, E + 0.62);
  catalizador.rotation.y = Math.PI / 2;
  // Donde empieza: un tubo por cilindro, que se juntan en uno.
  const multipleDeEscape = grupo('multiple-escape', pon(cilindro(0.025, -0.025, 0.034, 14).rotateZ(Math.PI / 2), 0.17 * k, my - 0.01 * k, mz - 0.18 * k));
  for (let i = 0; i < 4; i++) {
    const x = (0.02 + i * 0.1) * k;
    multipleDeEscape.add(pon(tubo([[x, my + 0.2 * k, mz - 0.1 * k], [x, my + 0.18 * k, mz - 0.165 * k], [(x + 0.17 * k) / 2, my + 0.1 * k, mz - 0.185 * k], [0.17 * k, my, mz - 0.18 * k]], 0.018, 14)));
  }
  g.add(grupo('escape',
    multipleDeEscape,
    grupo('tubo-escape', pon(tubo([[0.17 * k, my - 0.02 * k, mz - 0.18 * k], [0.12, my - 0.2 * k, mz - 0.2 * k], [0.08, y0 + 0.05, mz + 0.02], [0.07, y0, E + 0.35], [0.07, y0, E + 0.7], [0.07, y0, T - 0.75], [0.2, y0 + 0.02, T - 0.3], [0.3, y0 + 0.06, T + 0.1], [0.3, y0 + 0.06, d.cola - 0.4]], 0.027, 110))),
    catalizador,
    grupo('mofle', pon(caja(0.42, 0.17, 0.24, 0.06), 0.16, y0 + 0.075, d.cola - 0.32), pon(tubo([[0.33, y0 + 0.05, d.cola - 0.22], [0.42, y0 + 0.04, d.cola - 0.1], [0.44, y0 + 0.03, d.cola - 0.01]], 0.027, 14)))));

  // ---------- el tanque, y el eje que une las dos ruedas de atrás ----------
  g.add(grupo('tanque', pon(caja(0.98, 0.17, 0.46, 0.06), -0.06, Math.max(0.23, suelo + 0.05), T - 0.52)));
  g.add(pon(tubo([[-X + 0.12, R - 0.01, T], [-X + 0.22, R - 0.02, T - 0.02], [0, R - 0.03, T - 0.1], [X - 0.22, R - 0.02, T - 0.02], [X - 0.12, R - 0.01, T]], 0.035, 30)));

  // ---------- el freno, desde el pedal ----------
  const zm = d.capoTras - 0.12;
  const yb = d.cintura - 0.17;
  const acostado = (geo) => geo.rotateY(-Math.PI / 2);
  g.add(grupo('servofreno', pon(acostado(giro([[0.03, 1e-4], [0.03, 0.115], [-0.04, 0.1], [-0.055, 0.03], [-0.055, 1e-4]], 32)), -0.4, yb, zm + 0.04)));
  g.add(grupo('bomba-freno', pon(acostado(cilindro(0.09, -0.05, 0.022, 16)), -0.4, yb, zm - 0.1)));
  g.add(grupo('deposito-frenos', pon(caja(0.07, 0.06, 0.12, 0.015), -0.4, yb + 0.055, zm - 0.1)));
  g.add(grupo('pedal', pon(tubo([[-0.4, yb, zm + 0.06], [-0.41, yb - 0.06, zm + 0.2], [-0.42, suelo + 0.2, zm + 0.26]], 0.011, 12)), pon(caja(0.08, 0.05, 0.015, 0.006), -0.42, suelo + 0.19, zm + 0.25)));
  const yl = suelo + 0.05;
  const LINEAS = [
    [[-0.4, yb, zm - 0.14], [-0.5, yb - 0.03, zm - 0.2], [-X + 0.27, R + 0.4, E + 0.2], [-X + 0.25, R + 0.3, E + 0.09]],
    [[-0.38, yb, zm - 0.13], [-0.2, yb + 0.02, zm - 0.02], [0.3, yb + 0.02, zm - 0.02], [X - 0.3, R + 0.42, E + 0.24], [X - 0.25, R + 0.3, E + 0.09]],
    [[-0.42, yb, zm - 0.12], [-0.44, yb - 0.12, zm], [-0.4, yl, zm + 0.12], [-0.4, yl, T - 0.7], [-X + 0.26, R + 0.05, T - 0.2], [-X + 0.12, R + 0.1, T - 0.05]],
    [[-0.41, yb, zm - 0.11], [-0.42, yb - 0.12, zm + 0.02], [-0.36, yl, zm + 0.13], [-0.36, yl, T - 0.78], [0.1, yl + 0.02, T - 0.76], [X - 0.26, R + 0.05, T - 0.2], [X - 0.12, R + 0.1, T - 0.05]],
  ];
  g.add(grupo('tuberia-frenos', ...LINEAS.map((c) => pon(tubo(c, 0.006, 60)))));
  return g;
}
