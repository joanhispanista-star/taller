// «Probar color» (js/probar-color.js): ver el carro en otro color sin cambiarle nada. El panel corre aquí de verdad, sobre un DOM de
// mentira; lo que toca el 3D y los dedos se prueba en un Edge sin ventana (pruebas/datos-externos, fuera de git).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PALETA } from '../js/color-foto.js';
import { conMayuscula, crearProbarColor } from '../js/probar-color.js';

const leer = (ruta) => fs.readFileSync(new URL('../' + ruta, import.meta.url), 'utf8');
const HTML = leer('index.html');

class Nodo {
  constructor(id, hidden = false) {
    Object.assign(this, { id, hidden, hijos: [], oyentes: {}, atributos: {}, textContent: '', className: '', enfocado: 0 });
    const clases = new Set();
    this.classList = { toggle: (c, si) => (si ? clases.add(c) : clases.delete(c)), contains: (c) => clases.has(c) };
    this.style = { background: '', propias: {}, setProperty: (n, v) => (this.style.propias[n] = v) };
  }
  append(...hijos) {
    this.hijos.push(...hijos);
  }
  replaceChildren(...hijos) {
    this.hijos = hijos;
  }
  setAttribute(n, v) {
    this.atributos[n] = v;
  }
  addEventListener(tipo, oyente) {
    (this.oyentes[tipo] ||= []).push(oyente);
  }
  click() {
    for (const o of this.oyentes.click || []) o({});
  }
  focus() {
    this.enfocado += 1;
  }
}

// La página: cada nodo escondido o no como viene en index.html.
function montar(t) {
  const nodos = new Map();
  const nodo = (id) => {
    if (!nodos.has(id)) {
      const etiqueta = new RegExp('<[^>]*\\sid="' + id + '"[^>]*>').exec(HTML);
      assert.ok(etiqueta, 'index.html no tiene #' + id);
      nodos.set(id, new Nodo(id, /\shidden\b/.test(etiqueta[0])));
    }
    return nodos.get(id);
  };
  const acciones = { 'su-color': new Nodo('su-color'), listo: new Nodo('listo') };
  const teclas = [];
  let dialogo = null;
  globalThis.document = {
    getElementById: nodo,
    createElement: (tipo) => new Nodo(tipo),
    querySelector(sel) {
      if (sel === 'dialog[open]') return dialogo;
      const accion = /\[data-accion="([\w-]+)"\]$/.exec(sel);
      assert.ok(accion && sel.startsWith('#panel-color '), 'selector que esta prueba no conoce: ' + sel);
      assert.ok(new RegExp('id="panel-color"[\\s\\S]*?data-accion="' + accion[1] + '"').test(HTML), 'index.html no tiene ese botón en el panel: ' + accion[1]);
      return acciones[accion[1]];
    },
    addEventListener: (tipo, oyente) => tipo === 'keydown' && teclas.push(oyente),
  };
  t.after(() => delete globalThis.document);
  const cambios = [];
  let abierto = 0;
  const p = crearProbarColor({ alCambiar: () => cambios.push(p.color), alAbrir: () => (abierto += 1) });
  return {
    p,
    nodo,
    acciones,
    cambios,
    vecesAbierto: () => abierto,
    muestra: (nombre) => nodo('panel-color-rejilla').hijos[PALETA.findIndex((c) => c.nombre === nombre)],
    tecla: (key) => teclas.forEach((o) => o({ key })),
    conDialogo: (d) => (dialogo = d),
  };
}
const hexDe = (nombre) => PALETA.find((c) => c.nombre === nombre).hex;

test('sin un modelo que se pueda pintar no hay botón, y el panel no se abre', (t) => {
  const { p, nodo, vecesAbierto } = montar(t);
  assert.equal(nodo('probar-color').hidden, true);
  assert.equal(nodo('panel-color').hidden, true);
  p.abrir();
  assert.equal(p.abierto, false);
  assert.equal(vecesAbierto(), 0);
  p.elegir('rojo');
  assert.equal(p.color, null);
});

test('el panel trae los 13 colores con su nombre, y tocar uno repinta con ese', (t) => {
  const { p, nodo, cambios, muestra } = montar(t);
  p.alVer('JPX248|1');
  assert.equal(nodo('probar-color').hidden, false);
  const muestras = nodo('panel-color-rejilla').hijos;
  assert.deepEqual(muestras.map((m) => m.hijos[1].textContent), PALETA.map((c) => conMayuscula(c.nombre)));
  assert.deepEqual(muestras.map((m) => m.hijos[0].style.propias['--muestra']), PALETA.map((c) => c.hex));
  nodo('probar-color-abrir').click();
  assert.equal(p.abierto, true);
  muestra('rojo').click();
  assert.deepEqual(cambios, [hexDe('rojo')]);
  assert.equal(p.color, hexDe('rojo'));
  assert.deepEqual(muestras.filter((m) => m.atributos['aria-pressed'] === 'true'), [muestra('rojo')]);
  // Tocar el mismo otra vez no repinta.
  muestra('rojo').click();
  assert.equal(cambios.length, 1);
});

test('«Listo» deja el color puesto y lo dice en el lienzo; el regreso está al lado', (t) => {
  const { p, nodo, acciones, cambios, muestra } = montar(t);
  p.alVer('JPX248|1');
  p.abrir();
  assert.equal(nodo('probar-color').hidden, true, 'con el panel abierto, el botón sobra');
  muestra('azul oscuro').click();
  acciones.listo.click();
  assert.equal(p.abierto, false);
  assert.equal(p.color, hexDe('azul oscuro'));
  assert.equal(nodo('probar-color').hidden, false);
  assert.equal(nodo('probar-color').classList.contains('probando'), true);
  assert.equal(nodo('probar-color-nombre').textContent, 'Probando: Azul oscuro');
  assert.equal(nodo('probar-color-rueda').style.background, hexDe('azul oscuro'));
  assert.equal(nodo('probar-color-volver').hidden, false);
  nodo('probar-color-volver').click();
  assert.equal(p.color, null);
  assert.deepEqual(cambios, [hexDe('azul oscuro'), null]);
  assert.equal(nodo('probar-color-nombre').textContent, 'Probar color');
  assert.equal(nodo('probar-color-rueda').style.background, '', 'vuelve la rueda de colores');
  assert.equal(nodo('probar-color-volver').hidden, true);
});

test('«Su color» vuelve sin cerrar el panel', (t) => {
  const { p, acciones, cambios, muestra } = montar(t);
  p.alVer('JPX248|1');
  p.abrir();
  assert.equal(acciones['su-color'].atributos['aria-pressed'], 'true');
  muestra('verde').click();
  assert.equal(acciones['su-color'].atributos['aria-pressed'], 'false');
  acciones['su-color'].click();
  assert.deepEqual(cambios, [hexDe('verde'), null]);
  assert.equal(acciones['su-color'].atributos['aria-pressed'], 'true');
  assert.equal(p.abierto, true);
});

test('la prueba es de lo que se está viendo: con otro carro, otro modelo o por dentro se acaba sola', (t) => {
  const { p, nodo, muestra } = montar(t);
  p.alVer('JPX248|1');
  p.abrir();
  muestra('rojo').click();
  // Lo mismo otra vez (guardar el modelo, refrescar): sigue.
  p.alVer('JPX248|1');
  assert.equal(p.color, hexDe('rojo'));
  // Por dentro, la carrocería de referencia o una vista previa: no hay qué pintar, y el panel se va.
  p.alVer('');
  assert.equal(p.color, null);
  assert.equal(p.abierto, false);
  assert.equal(nodo('probar-color').hidden, true);
  // Al volver, su color.
  p.alVer('JPX248|1');
  assert.equal(p.color, null);
  p.elegir('rojo');
  p.alVer('ABC123|2');
  assert.equal(p.color, null, 'el rojo era del otro carro');
  assert.equal(nodo('probar-color').hidden, false);
});

test('guardar la ficha acaba la prueba, sin repintar por su cuenta', (t) => {
  const { p, cambios } = montar(t);
  p.alVer('JPX248|1');
  p.elegir('amarillo');
  p.terminar();
  assert.equal(p.color, null);
  assert.deepEqual(cambios, [hexDe('amarillo')], 'repinta quien llama (refrescar)');
});

test('Escape cierra el panel, menos con un diálogo encima; y abrir un diálogo lo cierra', (t) => {
  const { p, nodo, tecla, conDialogo, vecesAbierto } = montar(t);
  p.alVer('JPX248|1');
  p.abrir();
  assert.equal(nodo('panel-color').enfocado, 1);
  assert.equal(vecesAbierto(), 1);
  conDialogo({});
  tecla('Escape');
  assert.equal(p.abierto, true);
  conDialogo(null);
  tecla('a');
  assert.equal(p.abierto, true);
  tecla('Escape');
  assert.equal(p.abierto, false);
  assert.equal(nodo('probar-color-abrir').enfocado, 1, 'el foco vuelve al botón');
  for (const id of ['datos', 'ficha', 'escanear']) {
    p.abrir();
    nodo(id).click();
    assert.equal(p.abierto, false, '#' + id);
  }
  assert.equal(nodo('probar-color-abrir').enfocado, 1, 'el foco es del diálogo');
});

test('nada de lo que se prueba llega al carro', () => {
  // Este archivo no tiene con qué: ni el registro, ni la ficha, ni el almacenamiento del navegador.
  const fuente = leer('js/probar-color.js').replace(/\/\/.*$/gm, '');
  assert.deepEqual([...fuente.matchAll(/from '([^']+)'/g)].map((m) => m[1]), ['./color-foto.js']);
  assert.doesNotMatch(fuente, /localStorage|indexedDB|carro/i);
  // Y el visor lo usa en un solo sitio: para pintar lo que se ve.
  const visor = leer('js/visor.js').replace(/\/\/.*$/gm, '');
  assert.equal(visor.match(/probarColor\.color\b/g).length, 1);
  assert.match(visor, /modelo\.repintar\(\{ color: probarColor\.color \|\| colorElegido\(carro\), placa/);
  // Un carro que se arma sale siempre de su color: la prueba solo repinta.
  assert.match(visor, /modeloDesdeEscaneo\(escaneoVisto, \{ colorBase: colorDelModelo\(\), color: colorElegido\(carro\)/);
  // Guardar la ficha, cambiar de placa y abrir otro carro pasan por refrescar: ahí se acaba, antes de repintar.
  const refrescar = /function refrescar\(\) \{[\s\S]*?\n\}/.exec(visor)[0];
  assert.ok(refrescar.indexOf('probarColor.terminar()') >= 0 && refrescar.indexOf('probarColor.terminar()') < refrescar.indexOf('reconstruirModelo()'));
  // Con el panel abierto, la hoja no está: un toque no puede marcar nada.
  assert.match(visor, /function alTocar\(x, y\) \{\s*if \(probarColor\.abierto\) return;/);
});

test('la pantalla dice que es solo para ver, y el panel va en el flujo: no tapa el carro', () => {
  const panel = /<section id="panel-color"[\s\S]*?<\/section>/.exec(HTML)[0];
  assert.match(panel, /Solo para ver: no cambia la ficha ni la pintura del carro\./);
  // Antes de las vistas y de la hoja: las reglas que las esconden miran hacia adelante.
  assert.ok(HTML.indexOf('id="panel-color"') > HTML.indexOf('</main>'));
  assert.ok(HTML.indexOf('id="panel-color"') < HTML.indexOf('class="vistas"'));
  const css = leer('css/estilos.css');
  assert.match(css, /\.panel-color:not\(\[hidden\]\) ~ \.vistas\b/);
  assert.match(css, /\.panel-color:not\(\[hidden\]\) ~ \.hoja > :not\(#aviso\)/);
  const regla = /\n\.panel-color \{([\s\S]*?)\}/.exec(css)[1];
  assert.doesNotMatch(regla, /position:\s*(fixed|absolute)/);
});
