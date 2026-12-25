// Desde dónde se mira el carro por dentro y cada pieza, a qué distancia para que quepa, y el vuelo de uno a la otra.
//
// Una mirada es { mira, az, el, dist }: el punto que queda en el centro, por dónde (az: 0 es la cara del carro, 90 el lado
// del conductor, 180 desde atrás), qué tan alto (el) y a cuántos metros. Los ángulos van en grados.
//
// Sin Three.js y sin DOM.
const RAD = Math.PI / 180;

// Cerrado, como en las fotos de catálogo: con el lente de un celular la trompa sale enorme.
export const LENTE = 27;

export const haciaLaCamara = (az, el) => [-Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), -Math.cos(az * RAD) * Math.cos(el * RAD)];

// Esos puntos como los ve la cámara, desde `mira`: cuánto a la derecha, cuánto hacia arriba y cuánto se le acercan.
function comoSeVen(puntos, mira, az, el) {
  const n = haciaLaCamara(az, el);
  const derecha = [-Math.cos(az * RAD), 0, Math.sin(az * RAD)];
  const arriba = [n[1] * derecha[2] - n[2] * derecha[1], n[2] * derecha[0] - n[0] * derecha[2], n[0] * derecha[1] - n[1] * derecha[0]];
  return puntos.map((punto) => [derecha, arriba, n].map((eje) => eje.reduce((suma, v, i) => suma + v * (punto[i] - mira[i]), 0)));
}

// Las 8 esquinas de una caja { min, max }.
export const puntasDe = ({ min, max }) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2]]);

const VUELTA = Array.from({ length: 24 }, (_, i) => i * 15);

// La distancia a la que caben esos puntos vistos desde `az`; sin `az`, aunque se les dé la vuelta entera. Los márgenes, en
// píxeles: es lo que tapan el rótulo y las indicaciones. Quien dibuja corre la imagen (setViewOffset) la mitad de lo que hay
// de más abajo que arriba.
export function distanciaPara({ puntos, mira, az = null, el, ancho, alto, arriba = 0, abajo = 0, lados = 0, fov = LENTE }) {
  const foco = alto / 2 / Math.tan((fov * RAD) / 2);
  const mitadH = Math.max(20, ancho / 2 - lados) / foco;
  const mitadV = Math.max(20, (alto - arriba - abajo) / 2) / foco;
  let dist = 0;
  for (const giro of az === null ? VUELTA : [az]) {
    for (const [aLaDerecha, haciaArriba, cerca] of comoSeVen(puntos, mira, giro, el)) {
      // El punto queda a dist − cerca de la cámara, y cabe si no se aparta más que la mitad.
      dist = Math.max(dist, cerca + Math.max(Math.abs(aLaDerecha) / mitadH, Math.abs(haciaArriba) / mitadV));
    }
  }
  return dist;
}

// Vistos desde un solo sitio: la distancia a la que esos puntos llenan lo que dejan libre los márgenes, y cuánto se corre la
// imagen, en píxeles (setViewOffset), para que queden en la mitad.
export function encuadre({ puntos, mira, az, el, ancho, alto, arriba = 0, abajo = 0, lados = 0, fov = LENTE }) {
  const foco = alto / 2 / Math.tan((fov * RAD) / 2);
  const P = comoSeVen(puntos, mira, az, el);
  const extremos = (dist, eje, signo) => {
    const en = P.map((p) => (signo * p[eje] * foco) / (dist - p[2]));
    return [Math.min(...en), Math.max(...en)];
  };
  let dist = distanciaPara({ puntos, mira, az, el, ancho, alto, arriba, abajo, lados, fov });
  for (let vez = 0; vez < 12; vez++) {
    const [[x0, x1], [y0, y1]] = [extremos(dist, 0, 1), extremos(dist, 1, -1)];
    const llena = Math.max((x1 - x0) / Math.max(40, ancho - 2 * lados), (y1 - y0) / Math.max(40, alto - arriba - abajo));
    if (Math.abs(llena - 1) < 1e-4) break;
    dist *= llena;
  }
  const medio = ([a, b]) => (a + b) / 2;
  return { dist, corre: [medio(extremos(dist, 0, 1)), medio(extremos(dist, 1, -1)) + (abajo - arriba) / 2] };
}

// Por dónde se mira el carro para que se vea lo encendido. `cajas`: la de cada cosa encendida.
export function miradaDelCarro(cajas) {
  const medio = (eje) => cajas.reduce((suma, c) => suma + (c.min[eje] + c.max[eje]) / 2, 0) / (cajas.length || 1);
  const soloDelPasajero = cajas.length > 0 && cajas.every((c) => c.min[0] > 0.2);
  const desdeAtras = medio(2) > 0.35;
  return { az: (desdeAtras ? 153 : 27) * (soloDelPasajero ? -1 : 1), el: 14 };
}

// Por dónde se mira la pieza sola, y con las que la acompañan: [az, el, cuántos metros alrededor de ella se muestran]. Lo
// que no está aquí se ve bien de medio lado; lo que va detrás del disco, desde adentro del carro.
const DE_LA_PIEZA = {
  'pastillas-freno': { sola: [150, 26] },
  amortiguadores: { conjunto: [122, 20, 1] },
  espirales: { conjunto: [122, 20, 1] },
  rotulas: { conjunto: [-48, 6] },
  tijeras: { sola: [-60, 46], conjunto: [-52, 24] },
  bujes: { sola: [-60, 24], conjunto: [-60, 38] },
  mangueta: { sola: [-50, 14], conjunto: [-48, 12] },
  terminales: { conjunto: [-128, 24] },
  semiejes: { sola: [-40, 18], conjunto: [-48, 16] },
  guardapolvos: { sola: [-40, 18], conjunto: [-48, 16] },
};
const ALREDEDOR = 0.2;
const DE_MEDIO_LADO = { sola: [130, 20], conjunto: [122, 24] };
export function miradaDeLaPieza(pieza, vista, lado) {
  const [az, el, alrededor = ALREDEDOR] = (DE_LA_PIEZA[pieza] || {})[vista] || DE_MEDIO_LADO[vista];
  return { az: lado === 'd' ? -az : az, el, alrededor };
}

// La mirada a medio camino entre dos; `s` va de 0 a 1. Se acerca como quien apunta a la pieza: lo que se corre el centro va
// con lo que cambia la distancia, y así la pieza nunca se sale de la imagen.
export function enVuelo(desde, hasta, s) {
  const q = hasta.dist / desde.dist;
  const corrido = Math.abs(q - 1) < 1e-3 ? s : (1 - q ** s) / (1 - q);
  const giro = ((((hasta.az - desde.az) % 360) + 540) % 360) - 180;
  return {
    mira: desde.mira.map((v, i) => v + (hasta.mira[i] - v) * corrido),
    az: desde.az + giro * s,
    el: desde.el + (hasta.el - desde.el) * s,
    dist: desde.dist * q ** s,
  };
}
