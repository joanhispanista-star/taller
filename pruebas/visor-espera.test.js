// Al abrir un carro, el 3D muestra primero el borrador (el último carro que se vio) y un momento después el que se pidió.
// Hasta el 25-dic-2026 en ese rato, de medio segundo a uno y medio, se podía tocar todo: quien abría los datos ahí y
// guardaba le ponía al carro nuevo la marca, el cobro y la entrega del anterior, y el Panel contaba esa plata dos veces.
//
// El visor necesita una tarjeta de video y aquí no corre: se miran el código y la página. Con el dedo se prueba en el
// navegador de verdad (pruebas/datos-externos/panel/datos-de-otro-2.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (archivo) => readFileSync(new URL('../' + archivo, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const VISOR = leer('js/visor.js').replace(/\/\/.*$/gm, '');

test('mientras llega el carro que se pidió, no se puede tocar nada del anterior; solo volver a Trabajos', () => {
  assert.match(VISOR, /const quietos = placaDeLaDireccion && placaDeLaDireccion !== carro\.placa \? document\.querySelectorAll\('\.barra > :not\(a\), #escena, \.vistas, \.hoja'\) : \[\];/);
  assert.match(VISOR, /for \(const e of quietos\) e\.inert = true;/);

  // Lo que queda por fuera de esas cuatro partes, y no arranca escondido ni es un diálogo: solo el camino de vuelta.
  let afuera = /<body[\s\S]*<\/body>/.exec(leer('index.html'))[0].replace(/<!--[\s\S]*?-->/g, '').replace(/<dialog[\s\S]*?<\/dialog>/g, '');
  const partes = [/<main id="escena">[\s\S]*?<\/main>/, /<nav class="vistas"[\s\S]*?<\/nav>/, /<section class="hoja"[\s\S]*?<\/section>/];
  const escondidas = [
    /<section id="panel-color"[^>]* hidden>[\s\S]*?<\/section>/,
    /<div id="previa-escaneo"[^>]* hidden>[\s\S]*?<\/div>\s*<\/div>/,
    /<input id="camara"[^>]* hidden>/,
    /<div id="hud-escaneo"[^>]* hidden>[\s\S]*?\n {2}<\/div>/,
  ];
  for (const parte of [...partes, ...escondidas]) {
    assert.match(afuera, parte);
    afuera = afuera.replace(parte, '');
  }
  const barra = /<header class="barra">([\s\S]*?)<\/header>/.exec(afuera);
  assert.deepEqual([...barra[1].matchAll(/^ {4}<(\w+)/gm)].map((m) => m[1]), ['a', 'label', 'button']);
  assert.deepEqual([...afuera.replace(barra[0], '').matchAll(/<(a|button|input|select|textarea|canvas)\b[^>]*>/g)].map((m) => m[0]), []);
});

test('se puede tocar apenas el carro es el que se pidió, también si el registro no abre', () => {
  const arrancar = /async function arrancar\(\) \{[\s\S]*?\n\}/.exec(VISOR)[0];
  const suelta = arrancar.indexOf('for (const e of quietos) e.inert = false;');
  assert.ok(suelta > arrancar.lastIndexOf('} catch'), 'después de cargarlo, o de que el registro falle');
  assert.ok(suelta < arrancar.indexOf('refrescar();'), 'y antes de armar el 3D: si eso falla, la página no se queda quieta');
});

// Un registro que no contesta tarda 10 segundos en darse por perdido (conTope, en abrirAlmacen). Quieta y callada todo ese
// rato, y diciendo «Toca una pieza para marcarla», la página parecía dañada.
test('si el celular se demora en abrirlo, la página dice cuál y que espere; al abrir, ese aviso se va', () => {
  const demora = /const demora = quietos\.length \? setTimeout\(\(\) => hoja\.avisar\('([^']+)' \+ placaDeLaDireccion \+ '([^']+)'\), TOPE_DE_LA_TAPA\) : 0;/.exec(VISOR);
  assert.ok(demora, 'el aviso, a los mismos 3 segundos en que se destapa el lienzo');
  assert.equal(demora[1] + 'BBB222' + demora[2], 'Este celular se está demorando en abrir el carro BBB222. Espera un momento: apenas abra, se puede tocar.');
  const arrancar = /async function arrancar\(\) \{[\s\S]*?\n\}/.exec(VISOR)[0];
  const alSoltar = arrancar.slice(arrancar.indexOf('e.inert = false;'), arrancar.indexOf('refrescar();'));
  // Queda el del registro si falló, y ninguno si abrió bien.
  assert.match(alSoltar, /if \(quietos\.length\) \{\s*clearTimeout\(demora\);\s*hoja\.avisar\(avisoDelRegistro\);\s*\}/);
});
