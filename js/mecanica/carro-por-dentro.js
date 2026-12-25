// El carro por dentro, en 3D: pintado, en rayos X con la pieza encendida en su sitio, la pieza sola, y con las que la
// acompañan. Aquí se dibuja y se atienden los dedos. Qué se enciende lo dice donde-queda.js; las piezas las arma
// piezas-3d.js; el carro lo trae el-carro.js, y desde dónde se mira sale de camara.js.
//
// Cuida al celular: dibuja solo cuando algo cambia, y si no alcanza baja la nitidez mientras se mueve y la devuelve al
// quedar quieto.
import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';
import { crearPisoVitrina } from '../piso-vitrina.js';
import { LENTE, distanciaPara, encuadre, enVuelo, haciaLaCamara, miradaDeLaPieza, miradaDelCarro, puntasDe } from './camara.js';
import { dondeQueda } from './donde-queda.js';
import { traerCarro } from './el-carro.js';
import { armarPiezas, paraAdentro } from './piezas-3d.js';
import { crearRayosX } from './rayosx.js';

export { irTrayendo } from './el-carro.js';

const FONDO = 0x131416; // el --fondo de css/estilos.css
const NARANJA = 0xff5a0a; // encendida; al alumbrar se aclara
const NARANJA_SIN_LUZ = 0xe2500a; // la misma, pintada: de cerca se le siguen viendo los filos
const GRIS = 0x4d4a47;
const MENOS_NEGRO = 0.024; // el caucho de verdad es tan oscuro como el fondo, y no se le veía la forma

// Cada cosa en su capa: la cámara dibuja una por pasada.
const [PINTADO, PISO, VELO, LATA, DETALLE, ADENTRO, LLANTAS, ENCENDIDA, CERCA, JUNTO, RESPLANDOR] = Array.from({ length: 11 }, (_, i) => i);

// Del carro de referencia, lo que no hace la lata de vidrio: el forro, los vanos y las sombras la ensucian.
const NO_ES_LATA = /-int$|^(tapiz|vano|base-puertas|marco|forro|sombra|juntas|serigrafia|negro|placa|aleron)|^$/;
const COLOR_DE_LOS_ASIENTOS = 0x2a2c31;

// Cómo queda todo en cada vista. rayos: el carro de vidrio; brasa: cuánto alumbra la pieza; tinte: cuánto va pintada de
// naranja; junto: las que la acompañan; separa: las pastillas, apartadas del disco; destapa: la campana, afuera.
const POR_DENTRO = { rayos: 1, piso: 1, brasa: 1, tinte: 0, junto: 0, separa: 0, destapa: 0 };
const ASI = {
  pintado: POR_DENTRO,
  dentro: POR_DENTRO,
  sola: { rayos: 0, piso: 0, brasa: 0, tinte: 0, junto: 0, separa: 1, destapa: 0 },
  conjunto: { rayos: 0, piso: 0, brasa: 0, tinte: 0.85, junto: 1, separa: 0, destapa: 1 },
};
const NO_ENCUADRA = /^manguera$/; // larga y delgada: con ella adentro, el freno quedaba chiquito
const DEL_CARRO = new Set(['pintado', 'dentro']);

// Lo que tapan el rótulo y las indicaciones, en píxeles.
const MARGEN_DEL_CARRO = { arriba: 8, abajo: 84, lados: 10 };
const MARGEN_DE_LA_PIEZA = { arriba: 16, abajo: 40, lados: 18 };
const conRaton = () => globalThis.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
const INDICACION = { carro: () => 'Arrastra para girar el carro', pieza: () => `Arrastra para girarla · ${conRaton() ? 'con la rueda del ratón la acercas' : 'pellizca para acercarla'}` };

const ENTRADA = 650; // cuánto se ve pintado, recién abierto, antes de volverse de vidrio
const VUELO = 620;
const ANTES_DE_ARMAR = 900;
const ESPERA_POR_SOMBREADORES = 9000;
const MAS_CERCA = 0.25; // hasta dónde deja acercar y alejar el pellizco
const MAS_LEJOS = 1.5;
const NARANJA_DE_MARCA = '#ff7a1a';
const RAD = Math.PI / 180;
const entre = (n, a, b) => Math.min(b, Math.max(a, n));
const suave = (s) => (s < 0.5 ? 4 * s ** 3 : 1 - (2 - 2 * s) ** 3 / 2);

const nodo = (etiqueta, clase, texto = '') => {
  const n = document.createElement(etiqueta);
  n.className = clase;
  n.textContent = texto;
  return n;
};
const deSvg = (etiqueta, atributos) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) n.setAttribute(nombre, valor);
  return n;
};
const mallasDe = (objetos) => {
  const mallas = [];
  for (const o of objetos) o.traverse((x) => x.isMesh && mallas.push(x));
  return mallas;
};
const cajaDe = (objetos) => {
  const caja = new THREE.Box3();
  for (const o of objetos) caja.expandByObject(o, true);
  return caja;
};
const enArreglos = ({ min, max }) => ({ min: min.toArray(), max: max.toArray() });

// El punto de esas mallas que queda más cerca de `centro`: el medio de un tubo largo y doblado cae en el aire.
function enLaPieza(mallas, centro) {
  const mejor = new THREE.Vector3();
  const punto = new THREE.Vector3();
  const lado = new THREE.Triangle();
  let lejos = Infinity;
  for (const m of mallas) {
    const { position: P } = m.geometry.attributes;
    const I = m.geometry.index;
    const n = I ? I.count : P.count;
    for (let i = 0; i < n; i += 3) {
      [lado.a, lado.b, lado.c].forEach((v, k) => v.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(m.matrixWorld));
      const este = lado.closestPointToPoint(centro, punto).distanceToSquared(centro);
      if (este < lejos) {
        lejos = este;
        mejor.copy(punto);
      }
    }
  }
  return mejor;
}

// Copias de los materiales de unas piezas, para encenderlas, teñirlas o desvanecerlas sin tocar los de las demás.
function crearTinta() {
  const copias = new Map();
  const base = new THREE.MeshStandardMaterial({ color: GRIS, roughness: 0.55, metalness: 0.2 });
  const naranja = new THREE.Color(NARANJA_SIN_LUZ);
  const copiaDe = (suyo) => {
    if (!copias.has(suyo)) {
      const de = suyo.isMeshStandardMaterial ? suyo : base; // lo de adentro no trae material: siempre va de vidrio
      const m = de.clone();
      m.onBeforeCompile = de.onBeforeCompile;
      m.customProgramCacheKey = de.customProgramCacheKey;
      m.transparent = true;
      m.forceSinglePass = true;
      m.emissive = new THREE.Color(NARANJA);
      const color = de.color.clone();
      const claro = Math.max(color.r, color.g, color.b);
      if (claro < MENOS_NEGRO) color.multiplyScalar(MENOS_NEGRO / Math.max(claro, 1e-4));
      m.userData = { color, metal: de.metalness };
      copias.set(suyo, m);
    }
    return copias.get(suyo);
  };
  return {
    copiaDe,
    pintar(mallas) {
      for (const malla of mallas) {
        if (!malla.userData.suyo) malla.userData.suyo = malla.material;
        malla.material = copiaDe(malla.userData.suyo);
      }
    },
    poner({ brasa = 0, tinte = 0, opacidad = 1 }) {
      const pinta = Math.max(tinte, brasa * 0.7);
      for (const m of copias.values()) {
        m.emissiveIntensity = brasa * 0.59;
        m.metalness = m.userData.metal * (1 - 0.8 * pinta);
        m.color.copy(m.userData.color).lerp(naranja, pinta);
        m.opacity = opacidad;
      }
    },
    soltar() {
      base.dispose();
      for (const m of copias.values()) m.dispose();
    },
  };
}

function crearHalo() {
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 128;
  const x = lienzo.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [donde, cuanto] of [[0, 0.85], [0.25, 0.34], [0.6, 0.08], [1, 0]]) g.addColorStop(donde, `rgba(255,255,255,${cuanto})`);
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(lienzo);
}

function crearRenderizador(lienzo) {
  let r;
  try {
    r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    throw new Error('sin-3d', { cause: e });
  }
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.05;
  r.autoClear = false;
  return r;
}

// Abre el carro dentro de `visor` (ahí pone el lienzo, las marcas y el rótulo, y al soltar los quita) y da
// { credito, deVerdad, aviso, ver(vista, trabajo), soltar() }. Las vistas son las de ASI.
//   alTocar   tocaron la pieza encendida
//   alDecir   en qué va, mientras abre
//   alCaerse  el navegador tiró el 3D (pasa al volver de otra app): hay que soltar este y abrir otro
// Sin tarjeta de video lanza Error('sin-3d'); si el navegador lo tira mientras abre, Error('se-cayo').
export async function abrirCarroPorDentro({ visor, carro, alTocar = () => {}, alDecir = () => {}, alCaerse = () => {} }) {
  const lienzo = nodo('canvas', 'lienzo-mec');
  lienzo.setAttribute('role', 'img');
  const r = crearRenderizador(lienzo);
  let elCarro = null;
  let piezas;
  try {
    elCarro = await traerCarro(carro, { alDecir });
    alDecir('Armando las piezas…');
    await new Promise((ya) => setTimeout(ya, 30)); // que se alcance a leer: armar deja quieta la página un momento
    piezas = armarPiezas(paraAdentro(elCarro.disposicion));
  } catch (e) {
    if (elCarro) elCarro.soltar();
    r.dispose();
    r.forceContextLoss();
    throw e;
  }
  const d = elCarro.disposicion;
  const sinMovimiento = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // ---------- la escena ----------
  const escena = new THREE.Scene();
  escena.matrixWorldAutoUpdate = false; // casi nada se mueve: se actualiza cuando toca, y no once veces por cuadro
  const pm = new THREE.PMREMGenerator(r);
  const entorno = pm.fromScene(new RoomEnvironment(), 0.04);
  pm.dispose();
  escena.environment = entorno.texture;
  const sol = new THREE.DirectionalLight(0xffffff, 1.5);
  sol.position.set(-3, 6, -4);
  const relleno = new THREE.DirectionalLight(0xcfe8ff, 0.5);
  relleno.position.set(4, 1.5, 5);
  for (const luz of [new THREE.HemisphereLight(0xffffff, 0x3a4048, 0.6), sol, relleno]) {
    luz.layers.enableAll();
    escena.add(luz);
  }

  // El carro: sus mallas van pintadas, y las de la lata además de vidrio.
  elCarro.grupo.traverse((o) => {
    if (!o.isMesh || (o.parent && o.parent.name === 'ruedas')) return;
    if (elCarro.deVerdad || !NO_ES_LATA.test(o.name)) o.layers.enable(LATA);
    else if (o.name === 'juntas' || o.name === 'cromo') o.layers.enable(DETALLE);
    else if (o.name === '' && o.material.color && o.material.color.getHex() === COLOR_DE_LOS_ASIENTOS) o.layers.enable(ADENTRO);
  });
  const piso = crearPisoVitrina(r, escena, { fondo: FONDO });
  piso.malla.layers.set(PISO);
  piso.ponerHuella(elCarro.grupo, d);
  piezas.grupo.traverse((o) => (o.layers.mask = 0)); // de estas se dibuja solo la que se enciende
  for (const m of piezas.fondo.adentro) m.layers.set(ADENTRO);
  piezas.fondo.llantas.layers.set(LLANTAS);
  const velo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uColor: { value: new THREE.Color(FONDO) }, uAlfa: { value: 0 } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform vec3 uColor; uniform float uAlfa; void main(){ gl_FragColor = vec4(uColor, uAlfa);\n#include <colorspace_fragment>\n}', transparent: true, depthTest: false, depthWrite: false, toneMapped: false }));
  velo.frustumCulled = false;
  velo.layers.set(VELO);
  escena.add(elCarro.grupo, piso.malla, piezas.grupo, ...piezas.fondo.adentro, piezas.fondo.llantas, velo);

  const rx = {
    lata: crearRayosX({ color: 0x1c9fe0, base: 0.022, borde: 0.8, potencia: 2.4, foto: elCarro.foto, ruedas: [d.ejeDel, d.ejeTras, d.radioRueda, d.ruedaX - 0.13] }),
    adentro: crearRayosX({ color: 0x9fc4d4, base: 0.03, borde: 0.4, potencia: 1.6 }),
    llantas: crearRayosX({ color: 0x2fa8e2, base: 0.016, borde: 0.62, potencia: 2.1 }),
    detalle: crearRayosX({ color: 0x35c0f5, base: 0.16, borde: 0.2, potencia: 1.5 }),
  };
  const marcaMaciza = new THREE.MeshBasicMaterial({ colorWrite: false });
  const tintas = { encendida: crearTinta(), cerca: crearTinta(), junto: crearTinta() };
  const mapaDelHalo = crearHalo();
  const halos = [];

  // ---------- lo que va encima del lienzo ----------
  const copia = nodo('canvas', 'copia-mec'); // la imagen de antes, que se va borrando encima de la nueva
  copia.hidden = true;
  const marcas = deSvg('svg', { class: 'marcas-mec', 'aria-hidden': 'true' });
  const rotulo = nodo('button', 'rotulo-mec');
  rotulo.type = 'button';
  const indicacion = nodo('p', 'indicacion-mec');
  visor.append(lienzo, copia, marcas, rotulo, indicacion);

  const camara = new THREE.PerspectiveCamera(LENTE, 1, 0.02, 60);
  const controles = new OrbitControls(camara, lienzo);
  controles.enablePan = false;
  controles.enableDamping = true;
  controles.dampingFactor = 0.09;
  controles.rotateSpeed = 0.75;

  // ---------- el estado ----------
  const ahora = { ...POR_DENTRO, correX: 0, correY: 0 }; // corre: cuánto va movida la imagen, para dejarle sitio al rótulo
  let ancho = 0;
  let alto = 0;
  let vista = '';
  let vuelo = null;
  let holgura = 1; // qué tan lejos se está de donde cabe justo: 1 es justo; el pellizco la cambia
  let puesta = 1; // la distancia en que quedó la cámara la última vez
  let elegida = null; // { clave, t, v, encendidas, racimos, mirada }
  let cerca = null; // la rueda con todo su detalle, mientras se ve una pieza suelta
  let esquinaTocada = '';
  let alCarroDeAntes = null; // cómo se estaba viendo el carro, para volver ahí
  let foco = null; // a cuál de las encendidas se acerca el pellizco
  let entrando = false;
  let relojEntrada = 0;
  let relojCerca = 0;
  let seVio = false;
  let soltado = false;

  // ---------- dibujar ----------
  const capa = (...cuales) => {
    camara.layers.disableAll();
    cuales.forEach((c) => camara.layers.enable(c));
  };
  const pasada = (cual, material = null) => {
    capa(cual);
    escena.overrideMaterial = material;
    r.render(escena, camara);
    escena.overrideMaterial = null;
  };
  const deVidrio = (cual, { marca, vidrio, ponerFuerza }, fuerza, conMarca = true) => {
    ponerFuerza(fuerza);
    if (conMarca) pasada(cual, marca);
    pasada(cual, vidrio);
  };

  function dibujar() {
    camara.setViewOffset(ancho, alto, ahora.correX, ahora.correY, ancho, alto);
    camara.updateMatrixWorld();
    r.setClearColor(FONDO, 1); // cada vez: después de dibujar en otra parte (el entorno) queda puesto en otro espacio de color
    r.clear();
    if (vista === 'pintado') {
      capa(PISO, PINTADO);
      r.render(escena, camara);
      return;
    }
    if (ahora.piso > 0.003) {
      pasada(PISO);
      if (ahora.piso < 0.997) {
        velo.material.uniforms.uAlfa.value = 1 - ahora.piso;
        pasada(VELO);
      }
    }
    const conRayos = ahora.rayos > 0.003;
    if (conRayos) {
      deVidrio(ADENTRO, rx.adentro, ahora.rayos);
      // La pieza va por delante de lo que la tapa.
      r.clearDepth();
      tintas.encendida.poner({ brasa: ahora.brasa, opacidad: ahora.rayos });
      pasada(ENCENDIDA);
      deVidrio(LATA, rx.lata, ahora.rayos);
      deVidrio(DETALLE, rx.detalle, ahora.rayos * 0.8, false);
      deVidrio(LLANTAS, rx.llantas, ahora.rayos);
    }
    if (cerca) {
      // Y de cerca, por delante de todo lo de vidrio: con las líneas de la llanta encima, el disco parecía transparente.
      r.clearDepth();
      tintas.cerca.poner({ brasa: ahora.brasa, tinte: ahora.tinte });
      tintas.junto.poner({ opacidad: ahora.junto });
      pasada(CERCA);
      if (ahora.junto > 0.003) {
        // A medio aparecer: primero su profundidad y luego el color, para que no se les vean las tripas.
        if (ahora.junto < 0.997) pasada(JUNTO, marcaMaciza);
        pasada(JUNTO);
      }
    }
    if (conRayos && halos.length) {
      for (const h of halos) h.material.opacity = h.userData.fuerza * ahora.rayos;
      pasada(RESPLANDOR);
    }
  }

  // ---------- las marcas y el rótulo ----------
  const enPantalla = (punto) => {
    const p = punto.clone().project(camara);
    return [(p.x * 0.5 + 0.5) * ancho, (0.5 - p.y * 0.5) * alto];
  };
  const radioEnPantalla = ({ centro, radio }) => (radio * alto) / 2 / Math.tan((LENTE * RAD) / 2) / camara.position.distanceTo(centro);

  function pintarMarcas() {
    const si = vista === 'dentro' && !vuelo && Boolean(elegida.racimos.length);
    marcas.classList.toggle('se-ve', si);
    rotulo.classList.toggle('se-ve', si);
    rotulo.tabIndex = si && elegida.v.sola ? 0 : -1;
    if (!si) return;
    const punta = [ancho / 2, rotulo.offsetTop];
    const conLinea = elegida.racimos.length <= 4;
    const radios = elegida.racimos.map((racimo) => Math.max(17, radioEnPantalla(racimo) + 5));
    const grande = Math.max(...radios) > 46; // sin círculos: un punto encima de cada una
    for (const [i, racimo] of elegida.racimos.entries()) {
      const radio = radios[i];
      const [x, y] = enPantalla(grande ? racimo.punto : racimo.centro);
      racimo.circulo.setAttribute('cx', x);
      racimo.circulo.setAttribute('cy', y);
      racimo.circulo.setAttribute('r', grande ? 4 : radio);
      racimo.circulo.setAttribute('fill', grande ? NARANJA_DE_MARCA : 'none');
      const lejos = Math.hypot(punta[0] - x, punta[1] - y);
      const desde = (grande ? 4 : radio) / (lejos || 1);
      const cabe = conLinea && lejos > radio + 6 && punta[1] > y;
      racimo.linea.setAttribute('d', cabe ? `M${x + (punta[0] - x) * desde} ${y + (punta[1] - y) * desde}L${punta[0]} ${punta[1]}` : '');
    }
  }

  // ---------- la cámara ----------
  const centroDelCarro = [0, d.alto * 0.42, (d.punta + d.cola) / 2];

  function ponerCamara({ mira, az, el, dist }) {
    const n = haciaLaCamara(az, el);
    controles.target.set(...mira);
    camara.position.set(...mira.map((v, i) => v + n[i] * dist));
    camara.lookAt(controles.target);
  }
  function miradaDeAhora() {
    const p = camara.position.clone().sub(controles.target);
    const dist = p.length();
    return { mira: controles.target.toArray(), az: Math.atan2(-p.x, -p.z) / RAD, el: Math.asin(entre(p.y / dist, -1, 1)) / RAD, dist };
  }
  const enMedio = ({ arriba, abajo }) => ({ correX: 0, correY: (abajo - arriba) / 2 });

  // El carro desde ahí, a `holgura` de donde cabe justo. De frente es angosto y de lado es largo: se aleja lo justo mientras
  // se gira. Al acercarse, la mira se va del centro del carro a la pieza encendida que quedaba más a la mano.
  function elCarroDesde({ az, el }) {
    const { dist, corre } = encuadre({ puntos: elCarro.puntas, mira: centroDelCarro, az, el, ancho, alto, ...MARGEN_DEL_CARRO });
    const { correY } = enMedio(MARGEN_DEL_CARRO);
    const s = foco ? entre((1 - holgura) / 0.5, 0, 1) : 0;
    return {
      mirada: { mira: centroDelCarro.map((v, i) => v + ((foco ? foco.centro.getComponent(i) : v) - v) * s), az, el, dist: dist * holgura },
      corrida: { correX: corre[0] * (1 - s), correY: corre[1] + (correY - corre[1]) * s },
    };
  }
  // Desde dónde se ve esa vista recién llegado, y cuánto va corrida la imagen.
  function llegada(cual) {
    if (DEL_CARRO.has(cual)) {
      holgura = 1;
      return elCarroDesde(elegida.mirada);
    }
    const { alrededor, ...mirada } = miradaDeLaPieza(elegida.t.pieza, cual, cerca.esquina[1]);
    ponerPartes(ASI[cual]);
    const ella = cajaDe(cual === 'sola' && elegida.v.una ? cerca.propias.slice(0, 1) : cerca.propias);
    if (cual === 'conjunto') ella.expandByScalar(alrededor).intersect(cajaDe([...cerca.propias, ...cerca.otras.filter((o) => !NO_ENCUADRA.test(o.name))]));
    ponerPartes(ahora);
    const caja = enArreglos(ella);
    const mira = caja.min.map((v, i) => (v + caja.max[i]) / 2);
    // Una pieza no cambia de tamaño al girarla: la distancia sirve para la vuelta entera.
    const dist = distanciaPara({ puntos: puntasDe(caja), mira, el: mirada.el, ancho, alto, ...MARGEN_DE_LA_PIEZA });
    cerca.justa = dist;
    return { mirada: { mira, ...mirada, dist }, corrida: enMedio(MARGEN_DE_LA_PIEZA) };
  }
  function ponerTopes() {
    // Al carro no se le mira por debajo del piso; una pieza suelta se le da la vuelta que se quiera.
    controles.minPolarAngle = DEL_CARRO.has(vista) ? 5 * RAD : 2 * RAD;
    controles.maxPolarAngle = DEL_CARRO.has(vista) ? 88 * RAD : 178 * RAD;
  }
  // Después de cada giro o pellizco (o si cambió el tamaño de la pantalla): lo que se ve, a la distancia que le toca.
  function acomodar() {
    const m = miradaDeAhora();
    holgura = entre((holgura * m.dist) / puesta, MAS_CERCA, MAS_LEJOS);
    let queda = { ...m, dist: holgura * cerca?.justa };
    if (DEL_CARRO.has(vista)) {
      if (holgura > 0.97 || !foco) foco = laMasCercana(elegida.racimos);
      const { mirada, corrida } = elCarroDesde(m);
      Object.assign(ahora, corrida);
      queda = mirada;
    }
    puesta = queda.dist;
    const seCorrio = Math.abs(queda.dist - m.dist) + Math.hypot(...queda.mira.map((v, i) => v - m.mira[i]));
    if (seCorrio > puesta * 1e-4) ponerCamara(queda);
  }
  const laMasCercana = (racimos) => [...racimos].sort((a, b) => a.centro.distanceTo(camara.position) - b.centro.distanceTo(camara.position))[0] || null;
  const frenar = () => controles._sphericalDelta.set(0, 0, 0); // la inercia de OrbitControls 0.169

  function ponerPartes({ separa, destapa }) {
    if (!cerca) return;
    cerca.separar(separa);
    cerca.destapar(destapa);
  }
  function aplicar(estado) {
    Object.assign(ahora, estado);
    ponerPartes(ahora);
  }

  // Va de como está a como tiene que quedar, y al llegar hace lo que falte.
  function volar(hasta, mirada, alLlegar = () => {}) {
    frenar();
    controles.enabled = false;
    vuelo = { desde: { ...ahora }, hasta, miradas: [miradaDeAhora(), mirada], alLlegar, empezo: 0 };
    if (sinMovimiento) llegar();
    pedirCuadro();
  }
  function llegar() {
    const { hasta, miradas, alLlegar } = vuelo;
    vuelo = null;
    aplicar(hasta);
    ponerCamara(miradas[1]);
    ponerTopes();
    alLlegar();
    controles.enabled = true;
    controles.update();
    puesta = miradas[1].dist;
  }
  function seguirVolando(t) {
    if (!vuelo.empezo) vuelo.empezo = t;
    const s = (t - vuelo.empezo) / VUELO;
    if (s >= 1) return llegar();
    const e = suave(s);
    const estado = {};
    for (const [que, hasta] of Object.entries(vuelo.hasta)) estado[que] = vuelo.desde[que] + (hasta - vuelo.desde[que]) * e;
    aplicar(estado);
    return ponerCamara(enVuelo(...vuelo.miradas, e));
  }

  // ---------- cuándo se dibuja ----------
  const NITIDEZ = [...new Set([2, 1.5, 1, 0.75].map((n) => Math.min(n, globalThis.devicePixelRatio || 1)))];
  let nivel = 0; // qué tan nítido va mientras se mueve
  let lentos = 0;
  let cuadroAnterior = 0;
  let pedido = 0;
  let relojQuieto = 0;
  const dedos = new Map();

  function ponerNitidez(n) {
    if (r.getPixelRatio() !== n) r.setPixelRatio(n);
  }
  function pedirCuadro() {
    if (!pedido && !soltado) pedido = requestAnimationFrame(cuadro);
  }
  function cuadro(t) {
    pedido = 0;
    if (!ancho || !vista) return;
    const volaba = Boolean(vuelo);
    if (vuelo) seguirVolando(t);
    const sigue = Boolean(vuelo) || (!volaba && controles.update());
    if (!vuelo && !volaba) acomodar();
    const seMueve = sigue || volaba || dedos.size > 0;
    if (seMueve) {
      const paso = t - cuadroAnterior;
      // Con pausas largas no se mide: venía quieto, o estaba armando un sombreador.
      if (paso < 250) lentos = paso > 36 ? lentos + 1 : Math.max(0, lentos - 1);
      if (lentos > 5 && nivel < NITIDEZ.length - 1) {
        nivel++;
        lentos = 0;
      }
    }
    cuadroAnterior = t;
    ponerNitidez(NITIDEZ[seMueve ? nivel : 0]);
    dibujar();
    pintarMarcas();
    if (!seVio) {
      seVio = true;
      elCarro.dibujado(); // con el primer cuadro en pantalla se sabe que cupo
      if (entrando) relojEntrada = setTimeout(() => ver('dentro'), ENTRADA);
    }
    clearTimeout(relojQuieto);
    if (sigue) pedirCuadro();
    else if (seMueve) relojQuieto = setTimeout(pedirCuadro, 160);
  }

  function ajustar() {
    const [w, h] = [visor.clientWidth, visor.clientHeight];
    if (!w || !h || (w === ancho && h === alto)) return;
    ancho = w;
    alto = h;
    if (vuelo) llegar();
    r.setSize(ancho, alto, false);
    camara.aspect = ancho / alto;
    marcas.setAttribute('viewBox', `0 0 ${ancho} ${alto}`);
    if (vista) {
      if (!DEL_CARRO.has(vista)) llegada(vista); // la distancia justa de la pieza, con el tamaño nuevo
      acomodar();
    }
    pedirCuadro();
  }

  // La imagen de ahora se queda encima y se va borrando mientras debajo ya está la nueva.
  let relojCopia = 0;
  function quitarCopia() {
    clearTimeout(relojCopia);
    copia.hidden = true;
    copia.width = copia.height = 0;
  }
  function disolver() {
    if (sinMovimiento || !vista) return;
    quitarCopia();
    dibujar(); // se copia en la misma vuelta: después el navegador puede borrar el lienzo
    copia.width = lienzo.width;
    copia.height = lienzo.height;
    copia.getContext('2d').drawImage(lienzo, 0, 0);
    copia.classList.remove('se-va');
    copia.hidden = false;
    void copia.offsetWidth; // para que el cambio de opacidad se anime
    copia.classList.add('se-va');
    relojCopia = setTimeout(quitarCopia, 450);
  }

  // ---------- qué se enciende ----------
  function apagar() {
    if (!elegida) return;
    for (const malla of elegida.encendidas) malla.layers.mask = 0;
    marcas.replaceChildren();
    for (const h of halos.splice(0)) {
      escena.remove(h);
      h.material.dispose();
    }
  }
  function escoger(t) {
    const clave = JSON.stringify([t.pieza, t.eje, t.lado, t.cantidad, t.varias]);
    if (elegida && elegida.clave === clave) return false;
    apagar();
    soltarLaDeCerca();
    esquinaTocada = '';
    foco = null;
    const v = dondeQueda(t) || { prende: [], sola: false, titulo: '', corto: '', tambor: false };
    piezas.ponerTambor(v.tambor);
    const porSitio = new Map();
    for (const nombre of v.prende) {
      const [esquina, parte] = nombre.split('.');
      porSitio.set(esquina, { esquina: parte ? esquina : '', objetos: [...(porSitio.has(esquina) ? porSitio.get(esquina).objetos : []), ...piezas.cuales(nombre)] });
    }
    const encendidas = [];
    const racimos = [...porSitio.values()].map(({ esquina, objetos }) => {
      const mallas = mallasDe(objetos);
      encendidas.push(...mallas);
      const caja = cajaDe(objetos);
      const centro = caja.getCenter(new THREE.Vector3());
      const racimo = { esquina, caja: enArreglos(caja), centro, punto: enLaPieza(mallas, centro), radio: caja.getSize(new THREE.Vector3()).length() / 2 };
      racimo.linea = deSvg('path', { stroke: NARANJA_DE_MARCA, 'stroke-width': 1.8, fill: 'none' });
      racimo.circulo = deSvg('circle', { stroke: NARANJA_DE_MARCA, 'stroke-width': 2.4 });
      marcas.append(racimo.linea, racimo.circulo);
      if (racimo.radio < 0.4) {
        const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: mapaDelHalo, color: NARANJA, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, toneMapped: false }));
        h.layers.set(RESPLANDOR);
        h.position.copy(racimo.centro);
        h.scale.setScalar(0.3 + racimo.radio * 1.8);
        h.userData.fuerza = 0.62 * entre(0.12 / racimo.radio, 0.25, 1);
        h.updateMatrixWorld();
        halos.push(h);
        escena.add(h);
      }
      return racimo;
    });
    tintas.encendida.pintar(encendidas);
    for (const malla of encendidas) malla.layers.set(ENCENDIDA);
    elegida = { clave, t, v, encendidas, racimos, mirada: miradaDelCarro(racimos.map((x) => x.caja)) };
    rotulo.textContent = v.corto;
    rotulo.disabled = !v.sola;
    return true;
  }

  // La rueda de cerca: la que tocaron, o la que le queda más a mano a quien mira.
  const cualDeCerca = () => esquinaTocada || laMasCercana(elegida.racimos.filter((x) => x.esquina)).esquina;
  function ponerLaDeCerca() {
    const esquina = cualDeCerca();
    if (cerca && cerca.esquina === esquina) return;
    soltarLaDeCerca();
    const { grupo, partes, separar, destapar } = piezas.deCerca(esquina);
    const { v } = elegida;
    const propias = v.partes.flatMap(partes);
    const otras = v.junto ? v.junto.partes.filter((p) => !v.partes.includes(p)).flatMap(partes) : [];
    cerca = { esquina, grupo, separar, destapar, propias, otras, justa: 1 };
    grupo.traverse((o) => (o.layers.mask = 0));
    const suyas = new Set(mallasDe(propias)); // los bujes van dentro de la tijera
    for (const [mallas, tinta, cual] of [[[...suyas], tintas.cerca, CERCA], [mallasDe(otras).filter((m) => !suyas.has(m)), tintas.junto, JUNTO]]) {
      tinta.pintar(mallas);
      for (const malla of mallas) malla.layers.set(cual);
    }
    escena.add(grupo);
  }
  function soltarLaDeCerca() {
    if (!cerca) return;
    ponerPartes(POR_DENTRO);
    for (const o of cerca.propias) o.visible = true;
    escena.remove(cerca.grupo);
    cerca = null;
  }

  // ---------- ver ----------
  function ver(pedida, trabajo) {
    if (soltado) return;
    clearTimeout(relojEntrada);
    clearTimeout(relojCerca);
    // Recién abierto se ve pintado un momento, y ahí mismo la lata se vuelve de vidrio.
    entrando = !vista && pedida === 'dentro' && !sinMovimiento;
    const cual = entrando ? 'pintado' : pedida;
    if (vuelo) llegar();
    const antes = vista;
    const cambio = trabajo ? escoger(trabajo) : false;
    if (!elegida) return;
    if (antes === cual && !cambio) {
      ajustar();
      return;
    }
    const alCarro = DEL_CARRO.has(cual);
    // Mientras se mira por dentro se va armando la rueda de cerca, y al tocar la pieza responde de una vez.
    if (cual === 'dentro' && elegida.v.sola) relojCerca = setTimeout(() => piezas.deCerca(cualDeCerca()), ANTES_DE_ARMAR);
    if ((antes === 'pintado') !== (cual === 'pintado')) disolver();
    if (DEL_CARRO.has(antes) && !alCarro) alCarroDeAntes = { mirada: miradaDeAhora(), corrida: { correX: ahora.correX, correY: ahora.correY }, holgura };
    vista = cual;
    lienzo.setAttribute('aria-label', `${{ pintado: 'El carro en 3D', dentro: 'El carro por dentro, con lo encendido', sola: 'La pieza sola', conjunto: 'La pieza en su sitio' }[cual]}: ${elegida.v.titulo}`);
    indicacion.textContent = INDICACION[alCarro ? 'carro' : 'pieza']();
    if (!ancho) ajustar();
    if (!alCarro) {
      ponerLaDeCerca();
      if (elegida.v.una) cerca.propias.forEach((o, i) => (o.visible = !i || cual !== 'sola'));
    }
    // Pintado o por dentro es el mismo carro, visto desde el mismo sitio; si cambió la pieza, se va a mirarla.
    if (antes && DEL_CARRO.has(antes) && alCarro && !cambio) {
      pedirCuadro();
      return;
    }
    let { mirada, corrida } = llegada(cual);
    if (alCarro && !cambio && alCarroDeAntes) ({ mirada, corrida, holgura } = alCarroDeAntes);
    else holgura = 1;
    const estado = { ...ASI[cual], ...corrida };
    if (antes) volar(estado, mirada, alCarro ? soltarLaDeCerca : undefined);
    else {
      aplicar(estado);
      ponerCamara(mirada);
      ponerTopes();
      controles.update();
      puesta = mirada.dist;
      pedirCuadro();
    }
  }

  // ---------- los dedos ----------
  let toque = null;
  let abierto = false;
  let seCayo = false;
  const donde = (e) => {
    const c = lienzo.getBoundingClientRect();
    return [e.clientX - c.left, e.clientY - c.top];
  };
  function tocaron(x, y) {
    if (vista !== 'dentro' || vuelo || !elegida.v.sola) return;
    const cerquita = elegida.racimos
      .map((racimo) => [racimo, Math.hypot(...enPantalla(racimo.centro).map((v, i) => v - [x, y][i]))])
      .filter(([racimo, lejos]) => racimo.esquina && lejos < Math.max(44, radioEnPantalla(racimo) + 18))
      .sort((a, b) => a[1] - b[1])[0];
    if (!cerquita) return;
    esquinaTocada = cerquita[0].esquina;
    alTocar();
  }
  const oyentes = [
    [lienzo, 'pointerdown', (e) => {
      quitarCopia();
      dedos.set(e.pointerId, 1);
      toque = dedos.size === 1 ? { donde: donde(e), cuando: e.timeStamp } : null;
    }],
    [lienzo, 'pointerup', (e) => {
      dedos.delete(e.pointerId);
      const [x, y] = donde(e);
      const corto = toque && e.timeStamp - toque.cuando < 500 && Math.hypot(x - toque.donde[0], y - toque.donde[1]) < 8;
      toque = null;
      if (corto) tocaron(x, y);
      pedirCuadro();
    }],
    [lienzo, 'pointercancel', (e) => {
      dedos.delete(e.pointerId);
      toque = null;
      pedirCuadro();
    }],
    [rotulo, 'click', () => {
      esquinaTocada = '';
      alTocar();
    }],
    [lienzo, 'webglcontextlost', () => {
      seCayo = true;
      if (abierto) alCaerse();
    }],
    [document, 'visibilitychange', () => document.visibilityState === 'visible' && pedirCuadro()],
  ];
  for (const [quien, que, hace] of oyentes) quien.addEventListener(que, hace);
  controles.addEventListener('change', pedirCuadro);
  ajustar(); // antes de pedir los sombreadores: cambiarle el tamaño al lienzo con ellos en camino los espera a todos
  const mirador = new ResizeObserver(ajustar);
  mirador.observe(visor);
  escena.updateMatrixWorld(true);

  function soltar() {
    if (soltado) return;
    soltado = true;
    cancelAnimationFrame(pedido);
    for (const reloj of [relojQuieto, relojEntrada, relojCerca]) clearTimeout(reloj);
    quitarCopia();
    mirador.disconnect();
    for (const [quien, que, hace] of oyentes) quien.removeEventListener(que, hace);
    controles.dispose();
    apagar();
    soltarLaDeCerca();
    elCarro.soltar();
    piezas.soltar();
    piso.liberar();
    for (const x of [...Object.values(rx), ...Object.values(tintas)]) x.soltar();
    marcaMaciza.dispose();
    mapaDelHalo.dispose();
    velo.geometry.dispose();
    velo.material.dispose();
    entorno.dispose();
    r.dispose();
    r.forceContextLoss();
    for (const n of [lienzo, copia, marcas, rotulo, indicacion]) n.remove();
  }

  // La primera vez que se usa un sombreador, la página se queda quieta mientras se arma. Aquí se piden de una vez los de
  // todas las vistas y se espera con la página viva.
  async function armarSombreadores() {
    const deTodo = new THREE.Group();
    const vidrios = Object.values(rx).flatMap(({ marca, vidrio }) => [marca, vidrio]);
    const macizos = Object.values(piezas.materiales).map(tintas.encendida.copiaDe);
    for (const m of [marcaMaciza, velo.material, ...vidrios, ...macizos]) deTodo.add(new THREE.Mesh(piezas.fondo.llantas.geometry, m));
    for (const que of [elCarro.grupo, piso.malla, deTodo]) r.compile(que, camara, escena);
    const tope = performance.now() + ESPERA_POR_SOMBREADORES;
    while (!seCayo && performance.now() < tope && r.info.programs.some((p) => !p.isReady())) await new Promise((ya) => setTimeout(ya, 16));
  }
  await armarSombreadores();
  if (seCayo) {
    soltar();
    throw new Error('se-cayo');
  }
  abierto = true;
  return { credito: elCarro.credito, deVerdad: elCarro.deVerdad, aviso: elCarro.aviso, ver, soltar };
}
