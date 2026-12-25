// Junta lo que lleva el carro por dentro y lo deja buscar por nombre: `di.disco` es el disco de adelante del conductor;
// `radiador`, el del carro. Los nombres son los que usa donde-queda.js.
//
// Las esquinas: d, adelante, y t, atrás; i, del conductor, y d, del pasajero.
//
// Con Three.js y sin pantalla: carro-por-dentro.js lo dibuja, y las pruebas lo revisan en Node.
import * as THREE from 'three';
import { crearRuedas } from '../generico/rueda.js';
import { crearAdentro } from './adentro.js';
import { crearFrenoDeCampana, crearFrenoDeDisco, crearMateriales, crearSuspensionDelantera, crearSuspensionTrasera, formas } from './frenos.js';

const ATRAS_MAS_CHICO = 0.92; // el freno de atrás
const APARTADAS = 0.022; // las pastillas, del disco
const AFUERA_LA_CAMPANA = 0.13; // de las bandas
const HASTA_EL_CENTRO = 0.27; // de la mitad del carro a donde empiezan el eje y la dirección de cada rueda

// De la disposición de un carro (js/carro.js) a las medidas para repartir lo de adentro. La cintura no pasa del 62 % del
// alto: en un carro real sale de la foto, y con la del vidrio la bomba de freno quedaba por encima del capó.
export function paraAdentro(d) {
  return { tipo: d.tipo, largo: d.largo, ancho: d.ancho, alto: d.alto, punta: d.punta, cola: d.cola, ruedaX: d.ruedaX, radioRueda: d.radioRueda, piso: d.piso, cintura: Math.min(d.cintura, d.alto * 0.62), ejeDel: d.ejeDel, ejeTras: d.ejeTras, puertaDel: d.puertaDel, capoTras: d.capoTras };
}

// La misma forma en otro lado, sin volver a calcularla.
function copia(o) {
  const c = o.isMesh ? new THREE.Mesh(o.geometry, o.material) : new THREE.Group();
  c.name = o.name;
  c.position.copy(o.position);
  c.quaternion.copy(o.quaternion);
  c.scale.copy(o.scale);
  for (const hijo of o.children) c.add(copia(hijo));
  return c;
}

// Muchas mallas en una sola, ya en su lugar. Lo de fondo va todo del mismo material: así son dos órdenes de dibujo por
// cuadro y no seiscientas.
function fundir(raices) {
  const mallas = [];
  for (const raiz of raices) raiz.traverse((o) => o.isMesh && mallas.push(o));
  const deCada = (m) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count);
  const posicion = new Float32Array(mallas.reduce((n, m) => n + m.geometry.attributes.position.count, 0) * 3);
  const normal = new Float32Array(posicion.length);
  const indice = new Uint32Array(mallas.reduce((n, m) => n + deCada(m), 0));
  const v = new THREE.Vector3();
  const giro = new THREE.Matrix3();
  let base = 0;
  let van = 0;
  for (const m of mallas) {
    const { position: P, normal: N } = m.geometry.attributes;
    giro.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld).toArray(posicion, (base + i) * 3);
      v.fromBufferAttribute(N, i).applyMatrix3(giro).normalize().toArray(normal, (base + i) * 3);
    }
    const I = m.geometry.index;
    const cuantos = deCada(m);
    for (let i = 0; i < cuantos; i++) indice[van + i] = base + (I ? I.getX(i) : i);
    base += P.count;
    van += cuantos;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(posicion, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  g.setIndex(new THREE.BufferAttribute(indice, 1));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial());
}

// Lo que tiene ese nombre y se ve. No sigue por dentro de lo que ya halló.
function porNombre(raiz, nombre) {
  const hay = [];
  (function mirar(o) {
    if (!o.visible) return;
    if (o.name === nombre) hay.push(o);
    else o.children.forEach(mirar);
  })(raiz);
  return hay;
}

// Una rueda sola: la llanta y el rin, sin el disco ni la mordaza de adorno que trae (aquí van los de verdad).
function crearRueda(d) {
  const todo = crearRuedas('sedan', d.radioRueda, d.tipo === 'suv' || d.tipo === 'camioneta' ? 0.225 : 0.2, [[0, 0, 0, false]]);
  const [llanta, rin, tapa, , , letras] = todo.children;
  const g = new THREE.Group();
  g.name = 'rueda';
  for (const [malla, nombre] of [[llanta, 'llanta'], [letras, 'llanta'], [rin, 'rin'], [tapa, 'rin']]) {
    if (!malla) continue;
    malla.name = nombre;
    g.add(malla);
  }
  // La llanta de la app dice «185/65 R15», que es una medida, y aquí no se sabe la de este carro.
  const lienzo = letras && letras.material.map.image;
  if (lienzo) {
    const x = lienzo.getContext('2d');
    x.clearRect(lienzo.width / 2, 0, lienzo.width / 2, lienzo.height);
    x.fillText('RADIAL TUBELESS', lienzo.width * 0.75, 22);
  }
  return g;
}

export function armarPiezas(d) {
  const M = crearMateriales();
  const LUGARES = { di: [-1, d.ejeDel], dd: [1, d.ejeDel], ti: [-1, d.ejeTras], td: [1, d.ejeTras] };
  const suspension = (k, F) => (k[0] === 'd' ? crearSuspensionDelantera(M, F, { torre: [-0.17, d.cintura - d.radioRueda - 0.09, 0.03], caja: HASTA_EL_CENTRO - d.ruedaX }) : crearSuspensionTrasera(M, F, { alto: d.cintura - d.radioRueda - 0.18 }));
  const freno = (k, F, deCampana) => {
    const f = deCampana ? crearFrenoDeCampana(M, F) : crearFrenoDeDisco(M, F);
    if (k[0] === 't') f.scale.setScalar(ATRAS_MAS_CHICO);
    return f;
  };
  const enSuLugar = (k, ...partes) => {
    const [lado, z] = LUGARES[k];
    const g = new THREE.Group();
    g.name = 'esquina-' + k;
    g.position.set(lado * d.ruedaX, d.radioRueda, z);
    g.scale.x = lado; // la izquierda es el espejo de la derecha
    g.add(...partes);
    return g;
  };
  const rueda = crearRueda(d);
  const laRueda = (k) => {
    const w = copia(rueda);
    w.scale.z = LUGARES[k][0]; // dentro del espejo, la deja girada y no volteada: las letras se leen al derecho
    return w;
  };

  const lejos = formas(0.27);
  const esquinas = {};
  const frenos = {}; // los de atrás: [de disco, de campana]
  for (const [una, otra] of [['di', 'dd'], ['ti', 'td']]) {
    const partes = [suspension(una, lejos), ...(una === 'ti' ? [freno(una, lejos, false), freno(una, lejos, true)] : [freno(una, lejos, false)])];
    for (const k of [una, otra]) {
      const mias = k === una ? partes : partes.map(copia);
      esquinas[k] = enSuLugar(k, ...mias, laRueda(k));
      if (una === 'ti') frenos[k] = mias.slice(1);
    }
  }
  const adentro = crearAdentro(d);
  const grupo = new THREE.Group();
  grupo.name = 'piezas';
  grupo.add(adentro, ...Object.values(esquinas));
  grupo.updateMatrixWorld(true);

  // Todo eso otra vez, fundido, para dibujarlo de fondo: lo que no cambia, los frenos de disco de atrás y los de campana.
  const ruedas = Object.values(esquinas).map((e) => e.children.at(-1));
  const cambian = Object.values(frenos).flat();
  const fijas = Object.values(esquinas).flatMap((e) => e.children).filter((o) => !ruedas.includes(o) && !cambian.includes(o));
  const fondo = { adentro: [fundir([adentro, ...fijas]), ...[0, 1].map((i) => fundir(Object.values(frenos).map((f) => f[i])))], llantas: fundir(ruedas) };

  let deCampana = null;
  const cercanas = new Map();
  const piezas = {
    grupo, adentro, esquinas, fondo, materiales: M,
    // Las dos ruedas de atrás, con freno de campana o de disco.
    ponerTambor(si) {
      if (deCampana === Boolean(si)) return;
      deCampana = Boolean(si);
      for (const [disco, campana] of Object.values(frenos)) {
        disco.visible = !deCampana;
        campana.visible = deCampana;
      }
      fondo.adentro[1].visible = !deCampana;
      fondo.adentro[2].visible = deCampana;
    },
    cuales(nombre) {
      const [k, parte] = nombre.split('.');
      return parte ? porNombre(esquinas[k], parte) : porNombre(adentro, nombre);
    },
    // Esa misma rueda con todo su detalle, en su sitio, para verla de cerca. Se arma al pedirla y se queda.
    deCerca(k) {
      const cual = k + (k[0] === 't' && deCampana ? '-campana' : '');
      if (!cercanas.has(cual)) {
        const F = formas(1);
        const g = enSuLugar(k, suspension(k, F), freno(k, F, cual.endsWith('-campana')), laRueda(k));
        g.updateMatrixWorld(true);
        const partes = (parte) => porNombre(g, parte);
        // De su sitio (0) hacia afuera (1).
        const correr = (cuales) => {
          const lista = cuales.flatMap(([parte, hasta]) => partes(parte).map((o) => [o, o.position.x, hasta]));
          return (cuanto) => {
            for (const [o, enSuSitio, hasta] of lista) {
              o.position.x = enSuSitio + hasta * cuanto;
              o.updateMatrixWorld(true);
            }
          };
        };
        cercanas.set(cual, { grupo: g, partes, separar: correr([['afuera', APARTADAS], ['adentro', -APARTADAS]]), destapar: correr([['campana', AFUERA_LA_CAMPANA]]) });
      }
      return cercanas.get(cual);
    },
    soltar() {
      const sueltos = new Set(Object.values(M));
      for (const raiz of [grupo, ...fondo.adentro, fondo.llantas, ...[...cercanas.values()].map((c) => c.grupo)]) {
        raiz.traverse((o) => {
          if (!o.isMesh) return;
          sueltos.add(o.geometry).add(o.material);
          if (o.material.map) sueltos.add(o.material.map);
        });
      }
      for (const x of sueltos) x.dispose();
    },
  };
  piezas.ponerTambor(false);
  return piezas;
}
