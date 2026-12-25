// Lo que va detrás de cada rueda, hecho por código: el freno de disco, el de campana, la manzana y la suspensión. Son
// piezas de REFERENCIA: las medidas son las de un carro mediano cualquiera, no las de ninguna marca.
//
// Todo va en metros, con el centro de la rueda en el origen: x hacia afuera del carro, y hacia arriba, z hacia atrás. Es
// el lado del pasajero; el del conductor es su espejo (piezas-3d.js). La mordaza se arma arriba y se gira a su lugar.
//
// `formas(1)` hace las piezas con todo su detalle, para verlas de cerca; con menos, las del carro entero.
import * as THREE from 'three';
import { Fundidor } from '../generico/rueda.js';

const D = { radio: 0.145, adentro: 0.09 }; // el disco
const CARA = 0.013; // del medio del disco a cada pista
const PASTA = 0.011; // el grueso de una pastilla nueva
const RESPALDO = 0.0055; // y el de su lámina
const GIRO_DE_LA_MORDAZA = 0.95; // va atrás y arriba
const GUIA = 0.087; // del medio a cada pasador

// ---------- materiales ----------

// Un grano fino en el color y en el brillo, sin imágenes: hierro fundido, pasta de freno, caucho. Va con la posición de la
// pieza. Lo que cambia de un material a otro va en uniforms: así todos comparten un sombreador, y armar cada uno deja
// quieto al celular un momento.
function conGrano(m, { escala = 900, fuerza = 0.25, pintas = 0, colorPintas = 0xffffff, anillos = 0 } = {}) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uPintas = { value: new THREE.Color(colorPintas) };
    s.uniforms.uGrano = { value: new THREE.Vector4(escala, fuerza, pintas, anillos) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPL = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vPL; uniform vec3 uPintas; uniform vec4 uGrano;
float gA(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float gR(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(gA(i), gA(i + vec3(1,0,0)), f.x), mix(gA(i + vec3(0,1,0)), gA(i + vec3(1,1,0)), f.x), f.y), mix(mix(gA(i + vec3(0,0,1)), gA(i + vec3(1,0,1)), f.x), mix(gA(i + vec3(0,1,1)), gA(i + vec3(1,1,1)), f.x), f.y), f.z); }
float grano = 0.;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
grano = gR(vPL * uGrano.x + 400.) * .65 + gR(vPL * uGrano.x * .23 + 90.) * .35 - .5;
if (uGrano.w > 0.) grano = grano * .35 + (gR(vec3(length(vPL.yz) * uGrano.w, 3., 7.)) - .5) * .9;
diffuseColor.rgb *= 1. + grano * uGrano.y * 2.;
if (uGrano.z > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, uPintas, smoothstep(1. - uGrano.z, 1., gR(vPL * uGrano.x * 1.7 + 700.)) * .8);`)
      // Encendida, alumbra más por los bordes: así no se vuelve una mancha plana.
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mix(0.42, 1.9, pow(1. - abs(dot(normalize(vViewPosition), normal)), 1.6));')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + grano * .3, .06, 1.);');
  };
  m.customProgramCacheKey = () => 'con-grano';
  return m;
}
const metal = (color, rug = 0.5, met = 0.75, grano = {}) => conGrano(new THREE.MeshStandardMaterial({ color, roughness: rug, metalness: met }), grano);

export function crearMateriales() {
  const M = {
    pista: metal(0x868c93, 0.4, 0.92, { anillos: 2300, fuerza: 0.12, escala: 1500 }),
    fundido: metal(0x74787d, 0.62, 0.7, { escala: 1300, fuerza: 0.22 }),
    mordaza: metal(0x8d9399, 0.52, 0.72, { escala: 1200, fuerza: 0.2 }),
    portamordaza: metal(0x5e646a, 0.6, 0.65, { escala: 1200, fuerza: 0.22 }),
    respaldo: metal(0x24272b, 0.5, 0.45, { escala: 1500, fuerza: 0.15 }),
    pasta: metal(0x4d4a47, 0.92, 0.05, { escala: 1500, fuerza: 0.5, pintas: 0.26, colorPintas: 0xb08a5c }),
    piston: metal(0xd9dee3, 0.18, 1, { escala: 900, fuerza: 0.05 }),
    acero: metal(0xc3c8ce, 0.3, 0.95, { escala: 1200, fuerza: 0.1 }),
    caucho: metal(0x17181a, 0.85, 0, { escala: 1400, fuerza: 0.25 }),
    resorte: metal(0x3f4a57, 0.42, 0.5, { escala: 900, fuerza: 0.1 }),
    brazo: metal(0x3a3f45, 0.55, 0.6, { escala: 1000, fuerza: 0.2 }),
    lamina: metal(0x6b7075, 0.5, 0.7, { escala: 1100, fuerza: 0.16 }),
    // Lo hueco se ve por las dos caras.
    fundidoPorDentro: metal(0x74787d, 0.62, 0.7, { escala: 1300, fuerza: 0.22 }),
    pistonPorDentro: metal(0xd9dee3, 0.18, 1, { escala: 900, fuerza: 0.05 }),
  };
  M.fundidoPorDentro.side = M.pistonPorDentro.side = THREE.DoubleSide;
  return M;
}

// ---------- formas ----------

function malla(g, m, nombre = '', x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, m);
  o.name = nombre;
  o.position.set(x, y, z);
  return o;
}
function conjunto(nombre, ...hijos) {
  const g = new THREE.Group();
  g.name = nombre;
  if (hijos.length) g.add(...hijos);
  return g;
}

// Un contorno con las esquinas redondas. Cada punto es [z, y, radio].
function contorno(puntos) {
  const s = new THREE.Shape();
  const n = puntos.length;
  const v = (i) => new THREE.Vector2(-puntos[(i + n) % n][0], puntos[(i + n) % n][1]);
  for (let i = 0; i < n; i++) {
    const p = v(i);
    const a = v(i - 1).sub(p);
    const b = v(i + 1).sub(p);
    const r = Math.min(puntos[i][2] ?? 0.003, a.length() * 0.49, b.length() * 0.49);
    const p1 = p.clone().add(a.setLength(r));
    const p2 = p.clone().add(b.setLength(r));
    if (i === 0) s.moveTo(p1.x, p1.y);
    else s.lineTo(p1.x, p1.y);
    s.quadraticCurveTo(p.x, p.y, p2.x, p2.y);
  }
  s.closePath();
  return s;
}

export function formas(detalle = 1) {
  const fino = detalle >= 1;
  const partes = (n, minimo) => Math.max(minimo, Math.round(n * detalle));

  // Lo saca de x0 a x1, con el filo matado. `huecos`: círculos [z, y, radio], que de lejos no se ven.
  function bloque(puntos, x0, x1, { bisel = 0.0016, huecos = [] } = {}) {
    const forma = Array.isArray(puntos) ? contorno(puntos) : puntos;
    for (const [z, y, r] of fino ? huecos : []) {
      const h = new THREE.Path();
      h.absarc(-z, y, r, 0, Math.PI * 2, true);
      forma.holes.push(h);
    }
    const g = new THREE.ExtrudeGeometry(forma, { depth: Math.max(1e-4, x1 - x0 - 2 * bisel), bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelOffset: -bisel, bevelSegments: fino ? 3 : 1, curveSegments: fino ? 8 : 1 });
    g.translate(0, 0, x0 + bisel);
    g.rotateY(Math.PI / 2);
    return g;
  }

  // Un pedazo de anillo (radios r0 a r1, ángulos en radianes desde arriba hacia atrás).
  function arco(r0, r1, a0, a1) {
    const s = new THREE.Shape();
    const n = partes(26, 6);
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      const [x, y] = [-r1 * Math.sin(a), r1 * Math.cos(a)];
      if (i) s.lineTo(x, y);
      else s.moveTo(x, y);
    }
    for (let i = n; i >= 0; i--) {
      const a = a0 + ((a1 - a0) * i) / n;
      s.lineTo(-r0 * Math.sin(a), r0 * Math.cos(a));
    }
    s.closePath();
    return s;
  }

  // Un cilindro a lo largo de x. `perfil`: [x, radio] de afuera hacia adentro del carro.
  function torno(perfil, n = 40, quiebre = 35) {
    const f = new Fundidor();
    f.revolver(perfil, partes(n, 9), quiebre);
    return f.geometria();
  }
  const barra = (x1, x0, r, n = 24, bisel = 0.001) => torno([[x1, 1e-4], [x1, r - bisel], [x1 - bisel, r], [x0 + bisel, r], [x0, r - bisel], [x0, 1e-4]], n);

  // Una cabeza de tornillo de seis lados.
  function hexagono(r, x0, x1) {
    const s = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      if (i) s.lineTo(r * Math.cos(a), r * Math.sin(a));
      else s.moveTo(r, 0);
    }
    s.closePath();
    return bloque(s, x0, x1, { bisel: 0.0008 });
  }

  const tubo = (puntos, r, n = 60) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(...p))), partes(n, 8), r, partes(14, 6), false);

  // Un resorte a lo largo de x.
  function helice(x0, x1, radio, alambre, vueltas) {
    const p = [];
    const n = Math.ceil(vueltas * 16);
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * vueltas * Math.PI * 2;
      p.push(new THREE.Vector3(x0 + ((x1 - x0) * i) / n, radio * Math.cos(a), radio * Math.sin(a)));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), partes(vueltas * 60, Math.ceil(vueltas * 14)), alambre, partes(10, 5), false);
  }

  // Un fuelle de caucho entre x1 y x0, de radio a a radio b.
  function fuelle(x1, x0, a, b, ondas) {
    const p = [[x1, a * 0.8]];
    const n = ondas * partes(6, 3);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      p.push([x1 + (x0 - x1) * t, (a + (b - a) * t) * (1 + 0.13 * Math.cos(t * ondas * Math.PI * 2))]);
    }
    p.push([x0, b * 0.8]);
    return torno(p, 26, 80);
  }

  return { fino, partes, bloque, arco, torno, barra, hexagono, tubo, helice, fuelle };
}

// ---------- el freno de disco ----------

// El disco: dos pistas con aletas en medio (por ahí se enfría) y la copa que lo une a la manzana.
function crearDisco(M, { fino, partes, torno }) {
  const r0 = D.adentro;
  const r1 = D.radio;
  const pared = 0.0075;
  const n = partes(120, 28);
  const pista = new Fundidor();
  pista.revolver([[CARA, r0 + 0.002], [CARA, r1 - 0.0025]], n);
  pista.revolver([[-CARA, r1 - 0.0025], [-CARA, r0 + 0.002]], n);
  const cuerpo = new Fundidor();
  cuerpo.revolver([[CARA, r1 - 0.0025], [CARA - 0.001, r1], [CARA - pared, r1], [CARA - pared, r0]], n);
  cuerpo.revolver([[-CARA + pared, r0], [-CARA + pared, r1], [-CARA + 0.001, r1], [-CARA, r1 - 0.0025]], n);
  cuerpo.revolver([[-CARA, r0 + 0.002], [-CARA + 0.003, r0], [-CARA + pared, r0]], n);
  cuerpo.revolver([[0.046, 0.034], [0.046, 0.07], [0.0445, 0.0745], [0.04, 0.0775], [CARA + 0.004, 0.0805], [CARA - 0.001, 0.084], [CARA, r0 + 0.002]], n, 50);
  cuerpo.revolver([[CARA - pared, r0], [CARA - pared, 0.0755], [0.0385, 0.071], [0.0385, 0.034], [0.046, 0.034]], n, 50);
  const g = conjunto('disco', malla(pista.geometria(), M.pista), malla(cuerpo.geometria(), M.fundido));
  if (!fino) {
    // De lejos, el espacio entre las pistas se ve oscuro y ya.
    g.add(malla(torno([[CARA - pared, r1 - 0.004], [-CARA + pared, r1 - 0.004]], 70), M.respaldo));
    return g;
  }
  const aletas = new Fundidor();
  const cuantas = 40;
  const x0 = -CARA + pared - 0.0005;
  const x1 = CARA - pared + 0.0005;
  for (let k = 0; k < cuantas; k++) {
    const pasos = 5;
    let antes = null;
    for (let i = 0; i <= pasos; i++) {
      const t = i / pasos;
      const r = r0 + 0.001 + (r1 - r0 - 0.003) * t;
      const a = (k / cuantas) * Math.PI * 2 + 0.24 * t * t;
      const e = 0.0021 / r;
      const este = [[r * Math.cos(a - e), r * Math.sin(a - e)], [r * Math.cos(a + e), r * Math.sin(a + e)]];
      if (antes) {
        const [p, q] = antes;
        const [s, u] = este;
        aletas.cara([[x0, ...p], [x0, ...s], [x1, ...s], [x1, ...p]].reverse());
        aletas.cara([[x0, ...q], [x0, ...u], [x1, ...u], [x1, ...q]]);
        if (i === pasos) aletas.cara([[x0, ...s], [x0, ...u], [x1, ...u], [x1, ...s]].reverse());
      }
      antes = este;
    }
  }
  g.add(malla(aletas.geometria(), M.fundidoPorDentro));
  return g;
}

// La manzana, con los cinco espárragos donde se atornilla la rueda. Adentro lleva el rodamiento.
function crearManzana(M, { fino, torno }) {
  const g = conjunto('manzana', malla(torno([[0.057, 1e-4], [0.057, 0.027], [0.055, 0.03], [0.046, 0.0315], [0.0384, 0.0315], [0.0384, 0.069], [0.029, 0.069], [0.029, 0.036], [-0.05, 0.036], [-0.05, 1e-4]], 60), M.fundido));
  const rosca = fino ? Array.from({ length: 26 }, (_, i) => [0.0725 - i * 0.00102, i % 2 ? 0.0055 : 0.0062]) : [[0.0725, 0.006]];
  const esparrago = torno([[0.075, 1e-4], [0.075, 0.0042], [0.073, 0.006], ...rosca, [0.0455, 0.0062]], 14, 20);
  for (let k = 0; k < 5; k++) {
    const a = (k * Math.PI * 2) / 5 + 0.3;
    g.add(malla(esparrago, M.acero, '', 0, 0.05 * Math.cos(a), 0.05 * Math.sin(a)));
  }
  return g;
}

// Una pastilla: la lámina de atrás y la pasta. La de adentro es la del lado del pistón.
function crearPastilla(M, { bloque, arco }, nombre) {
  const a = 0.43;
  const lamina = [
    [-0.0585, 0.0905, 0.006], [0.0585, 0.0905, 0.006], [0.0615, 0.108, 0.002], [0.0735, 0.1085, 0.002], [0.0735, 0.123, 0.002], [0.062, 0.1235, 0.002],
    [0.0585, 0.138, 0.006], [0.031, 0.1432, 0.012], [0, 0.1452, 0.02], [-0.031, 0.1432, 0.012], [-0.0585, 0.138, 0.006], [-0.062, 0.1235, 0.002], [-0.0735, 0.123, 0.002], [-0.0735, 0.1085, 0.002], [-0.0615, 0.108, 0.002],
  ];
  const cuerpo = conjunto('', malla(bloque(lamina, 0, RESPALDO, { bisel: 0.0008 }), M.respaldo));
  // La pasta, en dos bloques con la ranura del medio, mirando al disco.
  for (const [b0, b1] of [[-a, -0.013], [0.013, a]]) cuerpo.add(malla(bloque(arco(0.0945, 0.1405, b0, b1), -PASTA, 0, { bisel: 0.0011 }), M.pasta));
  // El avisador de desgaste.
  cuerpo.add(malla(bloque([[0.028, 0.139, 0.001], [0.036, 0.139, 0.001], [0.036, 0.1515, 0.001], [0.028, 0.1515, 0.001]], RESPALDO - 0.001, RESPALDO + 0.0006, { bisel: 0.0002 }), M.acero));
  const lado = nombre === 'adentro' ? -1 : 1;
  if (lado < 0) cuerpo.rotation.y = Math.PI;
  const g = conjunto(nombre, cuerpo);
  g.position.x = lado * (CARA + PASTA);
  return g;
}

// La mordaza flotante: el puente por encima del disco, las uñas que jalan la de afuera y el cilindro con el pistón que
// empuja la de adentro.
function crearMordaza(M, { fino, bloque, arco, torno, barra, hexagono, fuelle }) {
  const g = conjunto('mordaza');
  const af = CARA + PASTA + RESPALDO; // contra la lámina de la pastilla
  const pon = (...x) => g.add(malla(...x));
  // El puente: dos lados enteros y la ventana del medio.
  for (const s of [-1, 1]) pon(bloque(arco(0.1505, 0.1665, s < 0 ? -0.41 : 0.15, s < 0 ? -0.15 : 0.41), -0.06, af + 0.016, { bisel: 0.0028 }), M.mordaza);
  pon(bloque(arco(0.1505, 0.1665, -0.2, 0.2), af - 0.001, af + 0.016, { bisel: 0.0028 }), M.mordaza);
  pon(bloque(arco(0.1505, 0.1665, -0.2, 0.2), -0.06, -af + 0.004, { bisel: 0.0028 }), M.mordaza);
  // Las dos uñas de afuera, y la nervadura que las une por arriba.
  for (const s of [-1, 1]) pon(bloque([[s * 0.0085, 0.1625, 0.004], [s * 0.059, 0.155, 0.004], [s * 0.05, 0.104, 0.011], [s * 0.0135, 0.1005, 0.009]], af + 0.0002, af + 0.016, { bisel: 0.003 }), M.mordaza);
  pon(bloque(arco(0.144, 0.1665, -0.36, 0.36), af + 0.0004, af + 0.013, { bisel: 0.0026 }), M.mordaza);
  // El cuerpo de adentro y el cilindro.
  pon(bloque([[-0.06, 0.156, 0.008], [0.06, 0.156, 0.008], [0.05, 0.088, 0.02], [-0.05, 0.088, 0.02]], -0.057, -af - 0.004, { bisel: 0.003, huecos: [[0, 0.1185, 0.0292]] }), M.mordaza);
  pon(torno([[-0.05, 0.0375], [-0.078, 0.0365], [-0.0835, 0.0325], [-0.085, 0.026], [-0.085, 1e-4]], 56, 50), M.mordaza, '', 0, 0.1185, 0);
  // Las orejas.
  for (const s of [-1, 1]) pon(bloque([[s * 0.045, 0.148, 0.006], [s * 0.078, 0.139, 0.008], [s * 0.099, 0.133, 0.009], [s * 0.099, 0.115, 0.009], [s * 0.078, 0.111, 0.008], [s * 0.045, 0.1, 0.006]], -0.063, -0.051, { bisel: 0.0026 }), M.mordaza);
  if (!fino) return g;
  // Lo que solo se ve de cerca: los tornillos, la camisa, el pistón (un vaso cromado) con su guardapolvo, y el purgador.
  for (const s of [-1, 1]) {
    pon(hexagono(0.0085, -0.071, -0.063), M.acero, '', 0, 0.124, s * GUIA);
    pon(barra(-0.0635, -0.0655, 0.0115), M.acero, '', 0, 0.124, s * GUIA);
  }
  pon(torno([[-0.075, 1e-4], [-0.075, 0.0292], [-af - 0.0035, 0.0292]], 48), M.fundidoPorDentro, '', 0, 0.1185, 0);
  pon(torno([[-0.0295, 0.02], [-0.0295, 0.0265], [-0.0305, 0.0284], [-0.073, 0.0284]], 56, 50), M.piston, '', 0, 0.1185, 0);
  pon(torno([[-0.05, 1e-4], [-0.05, 0.02], [-0.0295, 0.02]], 48), M.pistonPorDentro, '', 0, 0.1185, 0);
  pon(fuelle(-af - 0.0005, -af - 0.007, 0.0305, 0.0312, 2), M.caucho, '', 0, 0.1185, 0);
  const purga = malla(torno([[0.022, 1e-4], [0.022, 0.0032], [0.012, 0.0042], [0.01, 0.0055], [0, 0.0055]], 18), M.caucho, '', -0.068, 0.15, 0.022);
  purga.rotation.z = Math.PI / 2 + 0.25;
  g.add(purga);
  return g;
}

// El portamordaza: el puente fijo que carga las pastillas. No se quita en un cambio de pastillas.
function crearPortamordaza(M, { fino, bloque, barra, hexagono, fuelle }) {
  const g = conjunto('porta');
  const pon = (...x) => g.add(malla(...x));
  for (const s of [-1, 1]) {
    const lado = [[s * 0.0665, 0.103, 0.002], [s * 0.0665, 0.1075, 0.0005], [s * 0.0745, 0.1078, 0.0005], [s * 0.0745, 0.1238, 0.0005], [s * 0.0665, 0.1242, 0.0005], [s * 0.0665, 0.1465, 0.003], [s * 0.0705, 0.159, 0.005], [s * 0.098, 0.146, 0.007], [s * 0.1, 0.112, 0.008], [s * 0.088, 0.094, 0.008]];
    pon(bloque(lado, -0.043, -CARA - 0.0035, { bisel: 0.0018 }), M.portamordaza);
    pon(bloque(lado, CARA + 0.0035, 0.034, { bisel: 0.0018 }), M.portamordaza);
    pon(bloque([[s * 0.066, 0.1495, 0.002], [s * 0.0705, 0.1605, 0.004], [s * 0.098, 0.1475, 0.004], [s * 0.0925, 0.1355, 0.002]], -0.043, 0.034, { bisel: 0.0018 }), M.portamordaza);
    if (!fino) continue;
    // El resorte de lámina donde corre la oreja de la pastilla; el pasador y su guardapolvo; y el tornillo.
    pon(bloque([[s * 0.0735, 0.1072, 0.0004], [s * 0.0748, 0.1072, 0.0004], [s * 0.0748, 0.1246, 0.0004], [s * 0.0735, 0.1246, 0.0004]], -0.036, 0.036, { bisel: 0.0002 }), M.acero);
    pon(barra(-0.012, -0.053, 0.0052), M.acero, '', 0, 0.124, s * GUIA);
    pon(fuelle(-0.0415, -0.0505, 0.0088, 0.0088, 3), M.caucho, '', 0, 0.124, s * GUIA);
    pon(hexagono(0.0098, -0.056, -0.0455), M.acero, '', 0, 0.0915, s * 0.052);
  }
  pon(bloque([[-0.09, 0.106, 0.006], [0.09, 0.106, 0.006], [0.082, 0.083, 0.008], [0.03, 0.0765, 0.02], [-0.03, 0.0765, 0.02], [-0.082, 0.083, 0.008]], -0.045, -0.034, { bisel: 0.002, huecos: [[0.052, 0.0915, 0.005], [-0.052, 0.0915, 0.005]] }), M.portamordaza);
  return g;
}

// El freno de disco de una rueda, ya armado. Los grupos con nombre son los que se encienden o se muestran solos.
export function crearFrenoDeDisco(M, F) {
  const quieto = conjunto('', crearPortamordaza(M, F), crearPastilla(M, F, 'afuera'), crearPastilla(M, F, 'adentro'), crearMordaza(M, F));
  quieto.rotation.x = GIRO_DE_LA_MORDAZA;
  quieto.updateMatrix();
  // La manguera, de la mordaza al carro.
  const punta = new THREE.Vector3(-0.08, 0.128, 0.014).applyMatrix4(quieto.matrix);
  const sale = new THREE.Vector3(-0.118, 0.136, 0.018).applyMatrix4(quieto.matrix);
  const fin = new THREE.Vector3(-0.25, 0.3, 0.09);
  const medio = sale.clone().lerp(fin, 0.5).add(new THREE.Vector3(-0.025, -0.035, 0.03));
  const manguera = malla(F.tubo([punta, sale, medio, new THREE.Vector3(-0.235, 0.25, 0.092), fin].map((p) => p.toArray()), 0.0052, 48), M.caucho, 'manguera');
  return conjunto('freno', crearDisco(M, F), crearManzana(M, F), quieto, manguera);
}

// ---------- el freno de campana ----------

// El de atrás en muchos carros pequeños: dos bandas que el cilindro abre contra la campana.
export function crearFrenoDeCampana(M, F) {
  const { bloque, arco, torno, barra, helice, fuelle } = F;
  const R = 0.1; // por dentro de la campana
  const campana = conjunto('campana', malla(torno([
    [0.047, 0.034], [0.047, 0.076], [0.045, 0.081], [0.039, 0.085], [0.037, 0.106], [0.033, 0.111], [0.018, 0.111], [0.0165, 0.1135], [0.0135, 0.1135], [0.012, 0.111], [-0.004, 0.111], [-0.0055, 0.1155], [-0.0125, 0.1155], [-0.0135, 0.114], [-0.0135, R + 0.001], [-0.0125, R], [0.029, R], [0.031, 0.097], [0.033, 0.082], [0.0395, 0.076], [0.0395, 0.034], [0.047, 0.034],
  ], 96, 40), M.fundido));

  const plato = conjunto('plato', malla(torno([[-0.013, 0.037], [-0.013, 0.058], [-0.0175, 0.064], [-0.0175, 0.09], [-0.0125, 0.096], [-0.0125, 0.1175], [-0.0145, 0.1175], [-0.0145, 0.0965], [-0.0195, 0.0905], [-0.0195, 0.0635], [-0.015, 0.0575], [-0.015, 0.037], [-0.013, 0.037]], 72, 30), M.lamina));
  // El tope de abajo, donde se apoyan las bandas.
  plato.add(malla(bloque([[-0.018, -0.07, 0.003], [0.018, -0.07, 0.003], [0.022, -0.088, 0.004], [-0.022, -0.088, 0.004]], -0.014, 0.014, { bisel: 0.002 }), M.lamina));

  // Cada banda: el alma de lámina, la mesa curva y la pasta remachada encima.
  const banda = conjunto('banda');
  for (const s of [-1, 1]) {
    const medio = s * (Math.PI / 2);
    banda.add(malla(bloque(arco(0.066, 0.0915, medio - 0.93, medio + 0.93), 0.006, 0.0095, { bisel: 0.0006, huecos: [[s * 0.079, 0.012, 0.004], [s * 0.0745, 0.033, 0.0035], [s * 0.0745, -0.03, 0.0035]] }), M.portamordaza));
    banda.add(malla(bloque(arco(0.0905, 0.0932, medio - 0.99, medio + 0.99), -0.0085, 0.0245, { bisel: 0.0004 }), M.portamordaza));
    banda.add(malla(bloque(arco(0.0933, 0.0985, medio - 0.88, medio + 0.88), -0.0075, 0.0235, { bisel: 0.0007 }), M.pasta));
  }

  // El cilindro: a lo largo de z, con un pistón que sale por cada punta.
  const cilindro = conjunto('cilindro');
  const acostado = conjunto('', malla(torno([[0.026, 1e-4], [0.026, 0.0128], [0.0225, 0.0138], [-0.0225, 0.0138], [-0.026, 0.0128], [-0.026, 1e-4]], 36), M.fundido));
  for (const s of [-1, 1]) {
    acostado.add(malla(s > 0 ? fuelle(0.0345, 0.0255, 0.005, 0.0132, 1) : fuelle(-0.0255, -0.0345, 0.0132, 0.005, 1), M.caucho));
    acostado.add(malla(s > 0 ? barra(0.043, 0.033, 0.0045, 16) : barra(-0.033, -0.043, 0.0045, 16), M.acero));
  }
  acostado.rotation.y = Math.PI / 2;
  acostado.position.set(0.0075, 0.075, 0);
  cilindro.add(acostado, malla(bloque([[-0.019, 0.087, 0.003], [0.019, 0.087, 0.003], [0.019, 0.063, 0.003], [-0.019, 0.063, 0.003]], -0.0135, 0.0015, { bisel: 0.0015 }), M.fundido));

  // Los resortes que las devuelven, y el graduador con su rueda dentada.
  const resortes = conjunto('resortes');
  const entre = (y, x, z, radio, vueltas) => {
    const r = conjunto('', malla(helice(-z * 0.55, z * 0.55, radio, 0.0011, vueltas), M.acero), malla(barra(z, z * 0.55, 0.0011, 8, 0.0002), M.acero), malla(barra(-z * 0.55, -z, 0.0011, 8, 0.0002), M.acero));
    r.rotation.y = Math.PI / 2;
    r.position.set(x, y, 0);
    return r;
  };
  resortes.add(entre(0.051, 0.0135, 0.062, 0.0048, 9), entre(-0.062, 0.0135, 0.05, 0.0042, 7));
  const graduador = conjunto('', malla(barra(0.068, -0.068, 0.0036, 14), M.acero), malla(torno([[0.006, 1e-4], [0.006, 0.0095], [0, 0.0095], [0, 1e-4]], 18, 20), M.acero));
  graduador.rotation.y = Math.PI / 2;
  graduador.position.set(0.0075, 0.035, 0);
  resortes.add(graduador);

  return conjunto('freno', campana, plato, banda, cilindro, resortes, crearManzana(M, F));
}

// ---------- la suspensión ----------

// Un amortiguador entre dos puntos. `platos`: los que cargan el resorte, si lo lleva encima.
function amortiguador(M, { barra, torno, helice }, pie, cima, { platos = false, grueso = 0.026 } = {}) {
  const [a, b] = [new THREE.Vector3(...pie), new THREE.Vector3(...cima)];
  const largo = a.distanceTo(b);
  const pata = conjunto('');
  pata.position.copy(a);
  pata.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), b.clone().sub(a).normalize());
  const cuerpo = conjunto('amortiguador', malla(barra(largo * 0.62, -0.02, grueso), M.brazo), malla(barra(largo * 0.98, largo * 0.55, 0.0105), M.piston));
  pata.add(cuerpo);
  if (platos) {
    cuerpo.add(malla(barra(largo * 0.43, largo * 0.415, 0.072, 40), M.brazo), malla(barra(largo * 0.985, largo * 0.955, 0.07, 40), M.brazo));
    pata.add(malla(helice(largo * 0.435, largo * 0.955, 0.06, 0.0062, 5.2), M.resorte, 'resorte'));
  } else {
    // El de atrás: con la funda de arriba y un ojo con buje en cada punta.
    cuerpo.add(malla(torno([[largo * 0.93, 0.012], [largo * 0.93, grueso + 0.004], [largo * 0.5, grueso + 0.004], [largo * 0.5, grueso + 0.001]], 36), M.caucho));
    for (const x of [-0.028, largo]) {
      const ojo = malla(torno([[0.017, 0.0075], [0.017, 0.0165], [-0.017, 0.0165], [-0.017, 0.0075], [0.017, 0.0075]], 28), M.brazo, '', x, 0, 0);
      ojo.rotation.z = Math.PI / 2;
      cuerpo.add(ojo);
    }
  }
  return pata;
}

// Lo que carga la rueda de adelante. `torre`: dónde se agarra el amortiguador en la lata; `caja`: hasta dónde llegan el
// eje y la dirección. Las dos, contadas desde el centro de la rueda.
export function crearSuspensionDelantera(M, F, { torre, caja }) {
  const { fino, partes, bloque, torno, barra, tubo, fuelle } = F;
  const g = conjunto('suspension');
  g.add(conjunto('portamanguetas',
    malla(torno([[-0.036, 0.034], [-0.036, 0.05], [-0.04, 0.054], [-0.088, 0.054], [-0.092, 0.05], [-0.092, 0.03]], 44), M.brazo),
    malla(bloque([[-0.035, 0.02, 0.01], [-0.03, 0.15, 0.01], [0.03, 0.15, 0.01], [0.045, 0.02, 0.01]], -0.086, -0.06, { bisel: 0.004 }), M.brazo),
    malla(bloque([[-0.04, -0.02, 0.01], [-0.026, -0.128, 0.012], [0.026, -0.128, 0.012], [0.04, -0.02, 0.01]], -0.082, -0.056, { bisel: 0.004 }), M.brazo),
    malla(bloque([[0.03, 0.03, 0.01], [0.13, 0.012, 0.01], [0.13, -0.02, 0.01], [0.03, -0.035, 0.01]], -0.08, -0.058, { bisel: 0.004 }), M.brazo)));
  g.add(amortiguador(M, F, [-0.085, 0.1, 0], torre, { platos: true }));
  // La tijera, con un buje en cada una de sus dos puntas de adentro.
  const placa = new THREE.Shape();
  [[0, 0], [0.12, 0.05], [0.33, 0.17], [0.37, 0.16], [0.36, 0.11], [0.25, 0.04], [0.3, -0.05], [0.37, -0.08], [0.375, -0.13], [0.33, -0.135], [0.1, -0.04]].forEach(([x, y], i) => (i ? placa.lineTo(-x, y) : placa.moveTo(-x, y)));
  placa.closePath();
  const tij = new THREE.ExtrudeGeometry(placa, { depth: 0.018, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: partes(3, 1) });
  tij.rotateX(Math.PI / 2);
  const tijera = conjunto('tijera', malla(tij, M.brazo, '', -0.055, -0.125, 0));
  for (const z of [0.14, -0.108]) {
    // En la punta, el ojo; metido en él, el buje: el caucho y, por el centro, el tubo de acero por donde pasa el tornillo.
    const ojo = malla(torno([[0.017, 0.0205], [0.017, 0.027], [-0.017, 0.027], [-0.017, 0.0205], [0.017, 0.0205]], 30), M.brazo);
    const buje = conjunto('buje', malla(torno([[0.0225, 0.0078], [0.0225, 0.0175], [0.0185, 0.0205], [-0.0185, 0.0205], [-0.0225, 0.0175], [-0.0225, 0.0078]], 30), M.caucho), malla(torno([[0.028, 0.0052], [0.028, 0.008], [-0.028, 0.008], [-0.028, 0.0052], [0.028, 0.0052]], 20), M.acero));
    for (const o of [ojo, buje]) {
      o.position.set(-0.437, -0.137, z);
      o.rotation.y = Math.PI / 2;
      tijera.add(o);
    }
  }
  g.add(tijera);
  // La rótula: la bola en su copa, con el guardapolvo y el perno que entra al portamanguetas.
  const rotula = conjunto('', malla(torno([[0.046, 1e-4], [0.046, 0.0048], [0.022, 0.0062], [0.02, 0.0085]], 20), M.acero), malla(fuelle(0.022, 0.006, 0.0095, 0.0185, 1), M.caucho), malla(torno([[0.006, 0.0185], [0.004, 0.0215], [-0.012, 0.0215], [-0.016, 0.017], [-0.017, 1e-4]], 30), M.acero));
  rotula.rotation.z = Math.PI / 2;
  rotula.name = 'rotula';
  rotula.position.set(-0.069, -0.143, 0);
  g.add(rotula);
  // El terminal: la cabeza con su bola y el brazo que viene de la caja de dirección.
  const cabeza = conjunto('', malla(torno([[0.03, 1e-4], [0.03, 0.0042], [0.012, 0.0055], [0.01, 0.008]], 18), M.acero), malla(torno([[0.01, 0.0125], [0.007, 0.0165], [-0.009, 0.0165], [-0.012, 0.0125], [-0.0125, 1e-4]], 26), M.brazo));
  cabeza.rotation.z = Math.PI / 2;
  cabeza.position.set(-0.07, -0.028, 0.118);
  g.add(conjunto('terminal', cabeza, malla(tubo([[-0.084, -0.028, 0.119], [-0.17, -0.012, 0.124], [caja, 0.012, 0.13]], 0.0085, 40), M.brazo), ...(fino ? [malla(barra(-0.158, -0.186, 0.0125, 6), M.acero, '', 0, -0.012, 0.1245)] : [])));
  g.add(malla(fuelle(-0.27, -0.42, 0.02, 0.03, 8), M.caucho, 'guardapolvo-de-direccion', 0, 0.007, 0.127));
  // El eje, con los guardapolvos de las dos puntas.
  g.add(malla(barra(-0.05, caja, 0.0125), M.brazo, 'eje'));
  g.add(conjunto('guardapolvo-del-eje', malla(fuelle(-0.1, -0.185, 0.046, 0.02, 4), M.caucho), malla(fuelle(caja + 0.11, caja + 0.02, 0.021, 0.044, 4), M.caucho)));
  return g;
}

// La de atrás: el amortiguador y el resorte van aparte, y un brazo que viene de adelante. `alto`: dónde se agarra arriba.
export function crearSuspensionTrasera(M, F, { alto }) {
  const resorte = malla(F.helice(0, 0.27, 0.052, 0.0062, 5), M.resorte, 'resorte');
  resorte.rotation.z = Math.PI / 2;
  resorte.position.set(-0.24, 0.045, -0.075);
  return conjunto('suspension', amortiguador(M, F, [-0.17, 0.02, 0.06], [-0.23, alto, 0.11], { grueso: 0.022 }), resorte, malla(F.tubo([[-0.13, -0.01, 0], [-0.2, -0.02, -0.25], [-0.24, 0, -0.46]], 0.024, 30), M.brazo, 'brazo-trasero'));
}
