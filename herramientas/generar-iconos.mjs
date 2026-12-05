// Genera los iconos de la app instalable (carpeta iconos/) a partir de un
// dibujo propio en SVG: un carro de perfil, blanco sobre el negro del letrero,
// con la línea de la puerta (la app es de piezas), una gota de pintura cayendo
// y debajo la línea cian del letrero. Nada de marcas ajenas.
//
//   node herramientas/generar-iconos.mjs
//
// Hasta el 5-dic-2026 el carro era naranja sobre gris azulado: eran los colores
// de «Taller de Pintura». Con el nombre Cabina la app tomó los de la fachada de
// un taller (negro, blanco y cian) y el naranja quedó solo para «pendiente».
//
// Usa `sharp`, que ya está en node_modules porque lo trae Transformers.js;
// no es una dependencia nueva. Dos variantes porque Android y iPhone no
// piden lo mismo:
//
//  - "maskable" (Android): el dibujo ocupa TODO el cuadrado y el sistema lo
//    recorta a su forma (círculo, gota, cuadrado redondeado). Por eso el
//    carro cabe en el círculo central del 80 %: lo que queda fuera de ese
//    círculo puede desaparecer en el recorte.
//  - "any" (lo demás, y el icono de la pestaña): cuadrado redondeado sobre
//    fondo transparente, que es lo que se ve bien cuando nadie recorta.
//  - 180 px para iPhone (apple-touch-icon): iOS no lee los iconos del
//    manifest; redondea las esquinas él mismo, así que va con fondo entero.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CARPETA = path.join(RAIZ, 'iconos');

// Los mismos de css/estilos.css: pruebas/letrero.test.js falla si se separan.
const FONDO = '#0a0b0c'; // --letrero, y el theme-color de las páginas
const CARRO = '#f4f6f8'; // --texto: las letras blancas del letrero
const ACENTO = '#22b8f0'; // --acento: la línea cian
const LLANTA = '#a2aab4'; // --texto-suave: blanca se perdía contra la lata blanca

// El dibujo, en un lienzo de 512. Todo lo importante está dentro del círculo
// de radio 205 centrado en (256, 256): la "zona segura" de los maskable.
function dibujo({ fondoRedondeado }) {
  const fondo = fondoRedondeado
    ? `<rect width="512" height="512" rx="96" fill="${FONDO}"/>`
    : `<rect width="512" height="512" fill="${FONDO}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <!-- como la del letrero (css: .letrero-linea): llena y se apaga al final -->
    <linearGradient id="linea" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="${ACENTO}"/>
      <stop offset="0.7" stop-color="${ACENTO}"/>
      <stop offset="1" stop-color="${ACENTO}" stop-opacity="0.15"/>
    </linearGradient>
  </defs>
  ${fondo}
  <!-- la gota de pintura, cayendo sobre el techo -->
  <path fill="${ACENTO}" d="M300 86 C300 86 272 126 272 146 A28 28 0 0 0 328 146 C328 126 300 86 300 86 Z"/>
  <!-- la carrocería: capó bajo adelante (izquierda), cabina, baúl atrás -->
  <path fill="${CARRO}" d="M96 330 L96 288 Q96 266 120 260 L184 248 L224 200 Q234 188 250 188 L326 188 Q344 188 356 202 L392 250 L410 256 Q430 262 430 288 L430 330 Q430 344 416 344 L110 344 Q96 344 96 330 Z"/>
  <!-- vidrios -->
  <path fill="${FONDO}" d="M238 204 L316 204 L316 246 L206 246 Z"/>
  <path fill="${FONDO}" d="M330 204 L348 204 L380 248 L330 248 Z"/>
  <!-- la línea de la puerta y la manija: la app marca piezas -->
  <rect x="254" y="254" width="5" height="76" fill="${FONDO}"/>
  <rect x="264" y="270" width="22" height="7" rx="3" fill="${FONDO}"/>
  <!-- faros: el de adelante en cian, la luz de atrás en rojo -->
  <rect x="98" y="276" width="20" height="12" rx="4" fill="${ACENTO}"/>
  <rect x="408" y="276" width="20" height="12" rx="4" fill="#ff3b30"/>
  <!-- ruedas: el pasarruedas oscuro, la llanta y el rin -->
  <circle cx="176" cy="338" r="42" fill="${FONDO}"/>
  <circle cx="176" cy="338" r="29" fill="${LLANTA}"/>
  <circle cx="176" cy="338" r="13" fill="${FONDO}"/>
  <circle cx="350" cy="338" r="42" fill="${FONDO}"/>
  <circle cx="350" cy="338" r="29" fill="${LLANTA}"/>
  <circle cx="350" cy="338" r="13" fill="${FONDO}"/>
  <!-- la línea cian del letrero, inclinada, debajo del carro -->
  <path fill="url(#linea)" d="M122 378 L414 378 L404 392 L112 392 Z"/>
</svg>`;
}

const SALIDAS = [
  { archivo: 'icono-192.png', tamano: 192, fondoRedondeado: true },
  { archivo: 'icono-512.png', tamano: 512, fondoRedondeado: true },
  { archivo: 'icono-192-maskable.png', tamano: 192, fondoRedondeado: false },
  { archivo: 'icono-512-maskable.png', tamano: 512, fondoRedondeado: false },
  { archivo: 'icono-180.png', tamano: 180, fondoRedondeado: false },
];

fs.mkdirSync(CARPETA, { recursive: true });
// El SVG también se guarda: es el original, por si hay que retocar el dibujo.
fs.writeFileSync(path.join(CARPETA, 'icono.svg'), dibujo({ fondoRedondeado: true }));
for (const s of SALIDAS) {
  const png = await sharp(Buffer.from(dibujo(s))).resize(s.tamano, s.tamano).png().toBuffer();
  fs.writeFileSync(path.join(CARPETA, s.archivo), png);
  console.log(s.archivo, s.tamano + ' px', png.length + ' bytes');
}
