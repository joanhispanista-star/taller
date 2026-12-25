// El nombre «Cabina», el letrero con el nombre del taller y los colores de la fachada
// (5-dic-2026). Tres cosas que se rompen sin que nadie las vea:
//
//  1. El nombre de la app vive en ocho sitios (los títulos, el manifest, el texto de
//     WhatsApp, la etiqueta de iPhone): si uno se queda con el viejo, la app tiene dos nombres.
//  2. El negro del letrero y el carbón del fondo están en el CSS, pero también escritos a
//     mano donde el CSS no llega: el theme-color, el manifest, el fondo del 3D y el icono.
//     Si se separan, sale una franja de otro color arriba o el carro flota sobre otro gris.
//  3. El nombre del taller lo escribe una persona: tiene que guardarse limpio, quedarse en
//     el teléfono y entrar a la pantalla como texto, nunca como HTML.
//
// Todo en Node, sin navegador: marca.js es puro y letrero.js se monta sobre una página de
// mentira. Cómo se ve de verdad se mira con los pantallazos (LEEME, «El letrero»).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { RAIZ } from '../herramientas/sellar-version.mjs';
import { CLAVE_GUARDADO, textoParaAsistente, crearEstado } from '../js/estado.js';
import { CLAVE_TALLER, LARGO_MAXIMO, NOMBRE_APP, OFICIO, TALLAS, guardarTaller, leerTaller, limpiarNombre, tallaDelNombre, textosDelLetrero, tituloDePagina } from '../js/marca.js';
import { montarLetrero } from '../js/letrero.js';

const leer = (archivo) => fs.readFileSync(path.join(RAIZ, archivo), 'utf8');
const letra = (codigo) => String.fromCharCode(codigo);
const PAGINAS = ['index.html', 'garaje.html', 'tablero.html', 'gastos.html', 'copia.html'];
const CON_LETRERO = ['garaje.html', 'tablero.html', 'gastos.html'];

// Un localStorage de mentira que recuerda lo que se le guarda.
function almacenFalso(inicial = {}) {
  const datos = new Map(Object.entries(inicial));
  return {
    datos,
    getItem: (k) => datos.get(k) ?? null,
    setItem: (k, v) => datos.set(k, String(v)),
    removeItem: (k) => datos.delete(k),
  };
}
// El de una ventana privada, o con el disco lleno: lee, pero no deja escribir.
function almacenQueNoGuarda(inicial = {}) {
  const base = almacenFalso(inicial);
  return {
    ...base,
    setItem() {
      throw new Error('QuotaExceededError');
    },
    removeItem() {
      throw new Error('QuotaExceededError');
    },
  };
}

// ---------- marca.js: el nombre, limpio y guardado ----------

test('el nombre del taller se guarda limpio: sin saltos, sin invisibles, con un espacio y sin pasarse del largo', () => {
  assert.equal(limpiarNombre('  Taller   Los Pinos  '), 'Taller Los Pinos');
  // Pegado desde WhatsApp: un salto de línea, un tabulador y un espacio que no parte renglón.
  assert.equal(limpiarNombre('Taller' + letra(10) + 'Los' + letra(9) + 'Pinos' + letra(0x00a0) + 'S.A.S.'), 'Taller Los Pinos S.A.S.');
  // Un espacio de ancho cero y una marca que voltea el texto: no se ven, se quitan sin dejar hueco.
  assert.equal(limpiarNombre('Ta' + letra(0x200b) + 'ller' + letra(0x202e) + ' Díaz'), 'Taller Díaz');
  // Un separador de línea de los que rompen un JSON pegado en una página.
  assert.equal(limpiarNombre('Taller' + letra(0x2028) + 'Díaz'), 'Taller Díaz');
  // La tilde escrita aparte (como la manda un iPhone) queda como una sola letra.
  assert.equal(limpiarNombre('Latoneri' + letra(0x0301) + 'a'), 'Latonería');
  assert.equal(Array.from(limpiarNombre('Latoneri' + letra(0x0301) + 'a')).length, 9);

  assert.equal(Array.from(limpiarNombre('a'.repeat(LARGO_MAXIMO + 15))).length, LARGO_MAXIMO);
  // El corte no deja un espacio colgando ni parte un emoji (que son dos unidades de JavaScript).
  const conEmoji = 'a'.repeat(LARGO_MAXIMO - 1) + String.fromCodePoint(0x1f697) + 'zzz';
  assert.equal(limpiarNombre(conEmoji), 'a'.repeat(LARGO_MAXIMO - 1) + String.fromCodePoint(0x1f697));
  assert.equal(limpiarNombre('a'.repeat(LARGO_MAXIMO - 1) + ' bbb'), 'a'.repeat(LARGO_MAXIMO - 1));
  // «Latonería y Pintura El Diamante» (31 letras) cabe entera: con 30 perdía la última.
  assert.equal(limpiarNombre('Latonería y Pintura El Diamante'), 'Latonería y Pintura El Diamante');

  for (const nada of [null, undefined, '', '   ', letra(10) + letra(0x200b)]) assert.equal(limpiarNombre(nada), '');
  assert.equal(limpiarNombre(2026), '2026');
});

test('guardar y leer el nombre: va y vuelve, vacío lo quita, y lo dañado o lo ajeno se lee como «sin nombre»', () => {
  const almacen = almacenFalso();
  assert.equal(leerTaller(almacen), '');
  assert.deepEqual(guardarTaller(almacen, '  Taller   Demo '), { nombre: 'Taller Demo', guardado: true });
  assert.equal(almacen.datos.get(CLAVE_TALLER), JSON.stringify({ nombre: 'Taller Demo' }));
  assert.equal(leerTaller(almacen), 'Taller Demo');

  assert.deepEqual(guardarTaller(almacen, '   '), { nombre: '', guardado: true });
  assert.equal(almacen.datos.has(CLAVE_TALLER), false, 'vacío borra la clave, no guarda un nombre vacío');
  assert.equal(leerTaller(almacen), '');

  for (const danado of ['{', 'null', '"Taller"', '[]', '{"nombre":5}', '{"otro":"x"}', '']) {
    assert.equal(leerTaller(almacenFalso({ [CLAVE_TALLER]: danado })), '', 'guardado: ' + danado);
  }
  // Lo guardado a mano (o por una versión vieja) se limpia igual al leerlo.
  assert.equal(leerTaller(almacenFalso({ [CLAVE_TALLER]: JSON.stringify({ nombre: '  Taller' + letra(10) + 'Díaz ' }) })), 'Taller Díaz');
});

test('si el navegador no deja guardar, se dice (guardado: false) en vez de reventar', () => {
  assert.deepEqual(guardarTaller(almacenQueNoGuarda(), 'Taller Demo'), { nombre: 'Taller Demo', guardado: false });
  assert.deepEqual(guardarTaller(almacenQueNoGuarda({ [CLAVE_TALLER]: JSON.stringify({ nombre: 'Antes' }) }), ''), { nombre: '', guardado: false });
  assert.deepEqual(guardarTaller(null, 'Taller Demo'), { nombre: 'Taller Demo', guardado: false });
  assert.equal(leerTaller(null), '');
  const queLanza = {
    getItem() {
      throw new Error('SecurityError');
    },
  };
  assert.equal(leerTaller(queLanza), '');
});

test('la clave del nombre es de esta app y no es la del carro abierto', () => {
  assert.ok(CLAVE_TALLER.startsWith('taller-pintura:'), 'con el prefijo de siempre: renombrarla le borra el nombre a quien ya lo puso');
  assert.notEqual(CLAVE_TALLER, CLAVE_GUARDADO);
});

test('la letra del nombre se achica con el largo, antes de cortarlo', () => {
  assert.deepEqual(TALLAS, ['grande', 'media', 'chica', 'minima']);
  assert.equal(tallaDelNombre('Taller Demo'), 'grande');
  assert.equal(tallaDelNombre('a'.repeat(12)), 'grande');
  assert.equal(tallaDelNombre('a'.repeat(13)), 'media');
  assert.equal(tallaDelNombre('Latonería Díaz'), 'media');
  assert.equal(tallaDelNombre('a'.repeat(17)), 'chica');
  assert.equal(tallaDelNombre('Taller Hermanos Ruiz'), 'chica');
  assert.equal(tallaDelNombre('a'.repeat(23)), 'minima');
  // Por letras, no por unidades: un emoji cuenta una.
  assert.equal(tallaDelNombre('a'.repeat(11) + String.fromCodePoint(0x1f697)), 'grande');
});

test('lo que dice el letrero: sin nombre, el de la app y cómo ponerlo; con nombre, el taller arriba y la app abajo', () => {
  const vacio = textosDelLetrero('');
  assert.equal(vacio.nombre, NOMBRE_APP);
  assert.equal(vacio.talla, 'grande');
  assert.deepEqual(vacio.bajo, [{ texto: 'Toca para poner el nombre del taller' }]);
  assert.ok(vacio.etiqueta.includes('Toca para poner el nombre'));
  assert.deepEqual(textosDelLetrero('   '), vacio);
  assert.deepEqual(textosDelLetrero(undefined), vacio);

  const demo = textosDelLetrero(' Taller  Demo ');
  assert.equal(demo.nombre, 'Taller Demo', 'como se escribió: las mayúsculas las pone el CSS');
  assert.equal(demo.talla, 'grande');
  assert.deepEqual(demo.bajo, [{ texto: OFICIO + ' · con ' }, { texto: NOMBRE_APP, fuerte: true }]);
  assert.ok(demo.etiqueta.startsWith('Taller Demo, con ' + NOMBRE_APP));
  assert.ok(demo.etiqueta.includes('cambiar el nombre'));
});

test('un letrero no repite: si el nombre ya dice el oficio, debajo va solo la app', () => {
  const soloApp = [{ texto: 'Con ' }, { texto: NOMBRE_APP, fuerte: true }];
  for (const nombre of ['Latonería y Pintura El Diamante', 'LATONERIA DIAZ', 'Pinturas Díaz', 'Taller de pintura automotriz']) {
    assert.deepEqual(textosDelLetrero(nombre).bajo, soloApp, nombre);
  }
  for (const nombre of ['Taller Demo', 'Autos Ruiz', 'El Pintor']) {
    assert.equal(textosDelLetrero(nombre).bajo[0].texto, OFICIO + ' · con ', nombre);
  }
});

// ---------- El nombre de la app, en todos los sitios donde vive ----------

const sinComentarios = (html) =>
  html
    .split('<!--')
    .map((pedazo, i) => (i === 0 ? pedazo : pedazo.slice(pedazo.indexOf('-->') + 3)))
    .join('');
const tituloDe = (html) => html.slice(html.indexOf('<title>') + 7, html.indexOf('</title>'));
// Los rótulos de las pestañas, en orden.
function pestanasDe(html) {
  const nav = html.slice(html.indexOf('<nav class="pestanas"'), html.indexOf('</nav>'));
  return nav
    .split('<a ')
    .slice(1)
    .map((a) => a.slice(a.indexOf('>') + 1, a.indexOf('</a>')));
}

test('la app se llama Cabina en los títulos, el manifest, iPhone y el texto que se manda', () => {
  assert.equal(NOMBRE_APP, 'Cabina');
  assert.equal(tituloDePagina('Trabajos'), 'Cabina · Trabajos');
  assert.equal(tituloDePagina(''), 'Cabina');
  for (const pagina of PAGINAS) {
    const html = leer(pagina);
    assert.ok(tituloDe(html).startsWith(NOMBRE_APP + ' · '), pagina + ': el título es «' + tituloDe(html) + '»');
    assert.ok(html.includes('<meta name="apple-mobile-web-app-title" content="' + NOMBRE_APP + '">'), pagina + ': el nombre bajo el icono en iPhone');
    assert.ok(!html.includes('Taller de Pintura'), pagina + ' todavía dice el nombre viejo');
  }
  assert.equal(tituloDe(leer('garaje.html')), tituloDePagina('Trabajos'));
  const manifest = JSON.parse(leer('manifest.webmanifest'));
  assert.equal(manifest.name, NOMBRE_APP);
  assert.equal(manifest.short_name, NOMBRE_APP);
  // El id NO cambia con el nombre: es lo que le dice a Android que es la misma app ya
  // instalada. Con otro id, quien la tiene quedaría con dos iconos.
  assert.equal(manifest.id, 'taller-pintura');
  assert.ok(!JSON.stringify(manifest).includes('Garaje'), 'el manifest nombra una pantalla que ya no se llama así');

  const lineas = textoParaAsistente(crearEstado()).split(letra(10));
  assert.equal(lineas.at(-1), 'Enviado desde ' + NOMBRE_APP);
});

test('ningún texto del código dice el nombre viejo (los comentarios pueden contar la historia)', () => {
  for (const archivo of fs.readdirSync(path.join(RAIZ, 'js')).filter((n) => n.endsWith('.js'))) {
    leer('js/' + archivo)
      .split(letra(10))
      .forEach((renglon, i) => {
        if (renglon.includes('Taller de Pintura')) assert.ok(renglon.trim().startsWith('//'), 'js/' + archivo + ':' + (i + 1) + ' dice «Taller de Pintura» fuera de un comentario');
      });
  }
});

test('la pantalla de entrada se llama Trabajos en las pestañas y en el camino de vuelta, y ya nadie lee «Garaje»', () => {
  // Desde el 5-dic-2026 la segunda es Gastos. «Vehículos» salió de las pestañas (seis no caben en un celular de
  // 320) y es el botón «Modelos en 3D» de Trabajos: sigue a un toque, y lleva a la misma sección del tablero.
  const esperadas = ['Trabajos', 'Gastos', 'Empleados', 'Historial', 'Indicadores'];
  for (const pagina of CON_LETRERO) assert.deepEqual(pestanasDe(leer(pagina)), esperadas, pagina);
  assert.ok(leer('garaje.html').includes('<a id="modelos-3d" class="boton-modelos" href="tablero.html?p=vehiculos">'), 'los modelos en 3D se abren desde Trabajos');
  assert.ok(sinComentarios(leer('tablero.html')).includes('<h2>Modelos en 3D</h2>'), 'la sección dice cómo se llama, ahora que ninguna pestaña la nombra');
  for (const pagina of CON_LETRERO) assert.ok(!sinComentarios(leer(pagina)).includes('Vehículos'), pagina + ' todavía muestra «Vehículos»');
  assert.ok(leer('index.html').includes('<a class="marca-app" href="garaje.html">‹ Trabajos</a>'), 'el visor vuelve a Trabajos');
  // «Garaje» sigue siendo el nombre de los archivos y de los comentarios; lo que no puede
  // es salir en pantalla, donde la persona ya no tiene nada que se llame así.
  for (const pagina of PAGINAS) assert.ok(!sinComentarios(leer(pagina)).includes('Garaje'), pagina + ' muestra «Garaje»');
  for (const archivo of fs.readdirSync(path.join(RAIZ, 'js')).filter((n) => n.endsWith('.js'))) {
    leer('js/' + archivo)
      .split(letra(10))
      .forEach((renglon, i) => {
        const codigo = renglon.includes('//') ? renglon.slice(0, renglon.indexOf('//')) : renglon;
        assert.ok(!codigo.includes('Garaje'), 'js/' + archivo + ':' + (i + 1) + ' muestra «Garaje»');
      });
  }
});

// ---------- Los colores de la fachada, donde el CSS no llega ----------

// El valor de una variable de :root (la primera vez que se declara).
function variable(nombre) {
  const css = leer('css/estilos.css');
  const i = css.indexOf('--' + nombre + ':');
  assert.ok(i >= 0, 'estilos.css no declara --' + nombre);
  return css.slice(i + nombre.length + 3, css.indexOf(';', i)).trim();
}

test('el negro del letrero y el carbón del fondo son los mismos en el CSS, las páginas, el manifest, el 3D y el icono', () => {
  const letrero = variable('letrero');
  const fondo = variable('fondo');
  assert.equal(letrero, '#0a0b0c');
  assert.equal(fondo, '#131416');
  assert.equal(variable('acento'), '#22b8f0');

  // La barra del sistema, arriba, del color del letrero: sin franja de otro tono.
  for (const pagina of PAGINAS) assert.ok(leer(pagina).includes('<meta name="theme-color" content="' + letrero + '">'), pagina);
  const manifest = JSON.parse(leer('manifest.webmanifest'));
  assert.equal(manifest.theme_color, letrero);
  // La pantalla de arranque de la app instalada, del color del fondo: sin parpadeo al abrir.
  assert.equal(manifest.background_color, fondo);

  // El 3D no puede leer el CSS antes de pintar: lleva el fondo escrito.
  const hexa = '0x' + fondo.slice(1);
  assert.ok(leer('js/visor.js').includes('escena.background = new THREE.Color(' + hexa + ');'), 'visor.js pinta otro fondo');
  assert.ok(leer('js/piso-vitrina.js').includes('fondo = ' + hexa + ','), 'el piso se funde con otro fondo');

  // El icono se genera: la herramienta lleva los colores, y el SVG guardado es el que ella deja.
  const herramienta = leer('herramientas/generar-iconos.mjs');
  assert.ok(herramienta.includes("const FONDO = '" + letrero + "';"), 'generar-iconos.mjs');
  assert.ok(herramienta.includes("const ACENTO = '" + variable('acento') + "';"), 'generar-iconos.mjs');
  assert.ok(herramienta.includes("const CARRO = '" + variable('texto') + "';"), 'generar-iconos.mjs');
  const svg = leer('iconos/icono.svg');
  assert.ok(svg.includes('fill="' + letrero + '"') && svg.includes(variable('acento')), 'iconos/icono.svg es de antes del cambio: corre `npm run iconos`');
  assert.ok(!svg.includes('#1a1e24') && !svg.includes('#ff7a1a'), 'el icono sigue con los colores viejos: corre `npm run iconos`');
});

test('el naranja, el amarillo y el verde quedan solo para el estado de la pieza: el acento ya no es ninguno', () => {
  const estados = [variable('estado-pendiente'), variable('estado-en-proceso'), variable('estado-terminada')];
  assert.deepEqual(estados, ['#ff7a1a', '#ffd23f', '#3ddc84'], 'los colores de estado no se tocaron');
  assert.ok(!estados.includes(variable('acento')), 'un botón del color de un estado no dice cuál es cuál');
});

// ---------- El letrero en las páginas ----------

test('Trabajos y el tablero llevan el letrero vacío (lo llena el módulo), y el visor no lo lleva', () => {
  for (const pagina of CON_LETRERO) {
    const html = leer(pagina);
    assert.ok(html.includes('<header class="barra letrero">'), pagina + ' sin la barra del letrero');
    // Vacío: ni «Cabina» ni el nombre de ningún taller escrito en la página.
    assert.ok(html.includes('<button type="button" id="letrero" class="letrero-marca" aria-label="El nombre del taller"></button>'), pagina + ': el letrero no viene vacío');
    const letreroJs = html.indexOf('<script type="module" src="js/letrero.js"></script>');
    const pantalla = html.indexOf('<script type="module" src="js/' + pagina.replace('.html', '') + '-pantalla.js"></script>');
    assert.ok(letreroJs > 0 && letreroJs < pantalla, pagina + ': letrero.js va antes que la pantalla, para pintarse sin esperarla');
  }
  const visor = leer('index.html');
  assert.ok(!visor.includes('id="letrero"') && !visor.includes('js/letrero.js'), 'en el visor la barra es para la placa y los datos del carro');
  // El tablero sigue diciendo en qué pestaña está, para quien lo oye (tablero-pantalla.js lo escribe).
  assert.ok(leer('tablero.html').includes('<h1 class="solo-lector" id="subtitulo">'));
});

test('el CSS tiene una letra para cada talla que el módulo puede pedir', () => {
  const css = leer('css/estilos.css');
  for (const clase of ['.barra.letrero', '.letrero-marca', '.letrero-nombre', '.letrero-linea', '.letrero-bajo', '.ficha-letrero', '.solo-lector']) {
    assert.ok(css.includes(clase + ' ') || css.includes(clase + ' {'), 'estilos.css sin ' + clase);
  }
  for (const talla of TALLAS.slice(1)) assert.ok(css.includes('.letrero-nombre[data-talla="' + talla + '"]'), 'sin letra para la talla ' + talla);
  // La regla de arriba del archivo: una clase con display le gana al `hidden` del navegador.
  assert.ok(css.includes('[hidden] { display: none !important; }'));
});

// ---------- letrero.js, sobre una página de mentira ----------

class Nodo {
  constructor(etiqueta) {
    this.tagName = etiqueta.toUpperCase();
    this.children = [];
    this.oyentes = {};
    this.dataset = {};
    this.atributos = {};
    this.className = '';
    this.textContent = '';
    this.hidden = false;
    this.value = '';
    this.abierto = false;
    this.clientWidth = 0;
  }
  addEventListener(tipo, oyente) {
    (this.oyentes[tipo] ||= []).push(oyente);
  }
  emitir(tipo, datos = {}) {
    const evento = { type: tipo, target: this, prevenido: false, preventDefault() { this.prevenido = true; }, ...datos };
    for (const oyente of this.oyentes[tipo] || []) oyente(evento);
    return evento;
  }
  append(...nodos) {
    this.children.push(...nodos.map((n) => (typeof n === 'string' ? Object.assign(new Nodo('#texto'), { textContent: n }) : n)));
  }
  replaceChildren(...nodos) {
    this.children = [];
    this.append(...nodos);
  }
  setAttribute(nombre, valor) {
    this.atributos[nombre] = String(valor);
  }
  getAttribute(nombre) {
    return this.atributos[nombre] ?? null;
  }
  showModal() {
    this.abierto = true;
  }
  close() {
    this.abierto = false;
  }
  // Todo el texto de adentro, pegado como lo pinta el navegador.
  get texto() {
    return this.textContent + this.children.map((h) => h.texto).join('');
  }
  buscar(condicion) {
    if (condicion(this)) return this;
    for (const h of this.children) {
      const r = h.buscar(condicion);
      if (r) return r;
    }
    return null;
  }
}

// Una página con su letrero vacío, como viene en el HTML. `anchoDe` hace de navegador que
// mide: cuántos píxeles ocupa cada letra según la talla puesta.
function paginaFalsa({ conLetrero = true, ancho = 0, anchoDe = null } = {}) {
  const boton = new Nodo('button');
  boton.clientWidth = ancho;
  const cuerpo = new Nodo('body');
  const ventana = new Nodo('#ventana');
  ventana.getComputedStyle = () => ({ paddingRight: '6px' });
  const documento = {
    body: cuerpo,
    getElementById: (id) => (conLetrero && id === 'letrero' ? boton : null),
    createElement: (etiqueta) => new Nodo(etiqueta),
  };
  if (anchoDe) {
    documento.createRange = () => ({
      selectNodeContents(nodo) {
        this.nodo = nodo;
      },
      getBoundingClientRect() {
        return { width: Array.from(this.nodo.textContent).length * anchoDe[this.nodo.dataset.talla] };
      },
    });
  }
  const parte = (clase) => boton.buscar((n) => n.className === clase);
  const ficha = () => cuerpo.buscar((n) => n.tagName === 'DIALOG');
  return { boton, cuerpo, ventana, documento, parte, ficha };
}

test('sin nombre guardado el letrero dice Cabina y cómo poner el del taller', () => {
  const p = paginaFalsa();
  const letrero = montarLetrero({ documento: p.documento, ventana: p.ventana, almacen: almacenFalso() });
  assert.ok(letrero, 'se montó');
  assert.deepEqual(p.boton.children.map((h) => h.className), ['letrero-nombre', 'letrero-linea', 'letrero-bajo']);
  assert.equal(p.parte('letrero-nombre').textContent, 'Cabina');
  assert.equal(p.parte('letrero-nombre').dataset.talla, 'grande');
  assert.equal(p.parte('letrero-bajo').texto, 'Toca para poner el nombre del taller');
  assert.equal(p.parte('letrero-linea').getAttribute('aria-hidden'), 'true', 'la línea es adorno: no se le lee a nadie');
  assert.ok(p.boton.getAttribute('aria-label').includes('Toca para poner el nombre'));
  assert.equal(p.ficha(), null, 'la ficha no existe hasta que se toca el letrero');
});

test('con nombre guardado sale el taller arriba y «con Cabina» abajo, con la app resaltada', () => {
  const p = paginaFalsa();
  montarLetrero({ documento: p.documento, ventana: p.ventana, almacen: almacenFalso({ [CLAVE_TALLER]: JSON.stringify({ nombre: 'Taller Hermanos Ruiz' }) }) });
  assert.equal(p.parte('letrero-nombre').textContent, 'Taller Hermanos Ruiz');
  assert.equal(p.parte('letrero-nombre').dataset.talla, 'chica');
  assert.equal(p.parte('letrero-bajo').texto, 'Latonería y pintura · con Cabina');
  const fuerte = p.parte('letrero-bajo').buscar((n) => n.tagName === 'B');
  assert.equal(fuerte.textContent, 'Cabina');
  assert.ok(p.boton.getAttribute('aria-label').startsWith('Taller Hermanos Ruiz, con Cabina'));
});

test('una página sin letrero (el visor) no monta nada ni revienta', () => {
  const p = paginaFalsa({ conLetrero: false });
  assert.equal(montarLetrero({ documento: p.documento, ventana: p.ventana, almacen: almacenFalso() }), null);
  assert.deepEqual(p.ventana.oyentes, {});
});

test('tocar el letrero abre la ficha con el nombre puesto; guardar lo cambia y vacío lo devuelve a Cabina', () => {
  const p = paginaFalsa();
  const almacen = almacenFalso({ [CLAVE_TALLER]: JSON.stringify({ nombre: 'Taller Demo' }) });
  montarLetrero({ documento: p.documento, ventana: p.ventana, almacen });

  p.boton.emitir('click');
  const ficha = p.ficha();
  assert.ok(ficha && ficha.abierto, 'la ficha se abrió');
  assert.ok(ficha.className.includes('ficha-nueva') && ficha.className.includes('ficha-letrero'));
  const campo = ficha.buscar((n) => n.tagName === 'INPUT');
  const formulario = ficha.buscar((n) => n.tagName === 'FORM');
  const aviso = ficha.buscar((n) => n.className.includes('aviso-letrero'));
  assert.equal(campo.value, 'Taller Demo', 'trae el nombre que hay, para corregirlo');
  assert.equal(campo.maxLength, LARGO_MAXIMO);
  assert.equal(aviso.hidden, true);
  // La promesa de la ficha, que es lo que hace marca.js: solo este teléfono.
  assert.ok(ficha.texto.includes('Se guarda solo en este teléfono'));
  assert.ok(ficha.texto.includes('hasta ' + LARGO_MAXIMO + ' letras'));

  campo.value = '  Latonería   Díaz ';
  const envio = formulario.emitir('submit');
  assert.equal(envio.prevenido, true, 'el formulario no recarga la página');
  assert.equal(ficha.abierto, false);
  assert.equal(leerTaller(almacen), 'Latonería Díaz');
  assert.equal(p.parte('letrero-nombre').textContent, 'Latonería Díaz');
  assert.equal(p.parte('letrero-nombre').dataset.talla, 'media');
  assert.equal(p.parte('letrero-bajo').texto, 'Con Cabina', 'el nombre ya dice el oficio');

  // Otra vez: es la misma ficha (no se arma una por toque) y trae el nombre nuevo.
  p.boton.emitir('click');
  assert.equal(p.cuerpo.children.filter((n) => n.tagName === 'DIALOG').length, 1);
  assert.equal(campo.value, 'Latonería Díaz');
  campo.value = '   ';
  formulario.emitir('submit');
  assert.equal(almacen.datos.has(CLAVE_TALLER), false);
  assert.equal(p.parte('letrero-nombre').textContent, 'Cabina');
  assert.equal(p.parte('letrero-bajo').texto, 'Toca para poner el nombre del taller');

  // Cancelar no guarda lo escrito.
  p.boton.emitir('click');
  campo.value = 'No guardar';
  ficha.buscar((n) => n.tagName === 'BUTTON' && n.textContent === 'Cancelar').emitir('click');
  assert.equal(ficha.abierto, false);
  assert.equal(leerTaller(almacen), '');
  assert.equal(p.parte('letrero-nombre').textContent, 'Cabina');
});

test('si el navegador no deja guardar, la ficha lo dice, sigue abierta y el letrero no promete un nombre que no quedó', () => {
  const p = paginaFalsa();
  montarLetrero({ documento: p.documento, ventana: p.ventana, almacen: almacenQueNoGuarda() });
  p.boton.emitir('click');
  const ficha = p.ficha();
  const aviso = ficha.buscar((n) => n.className.includes('aviso-letrero'));
  ficha.buscar((n) => n.tagName === 'INPUT').value = 'Taller Demo';
  ficha.buscar((n) => n.tagName === 'FORM').emitir('submit');
  assert.equal(ficha.abierto, true);
  assert.equal(aviso.hidden, false);
  assert.ok(aviso.textContent.includes('no dejó guardar'));
  assert.equal(p.parte('letrero-nombre').textContent, 'Cabina');
  // Al abrirla de nuevo el aviso viejo no sigue ahí.
  ficha.close();
  p.boton.emitir('click');
  assert.equal(aviso.hidden, true);
});

test('un navegador que ni deja nombrar su almacenamiento: el letrero dice Cabina y no revienta', () => {
  const p = paginaFalsa();
  Object.defineProperty(p.ventana, 'localStorage', {
    get() {
      throw new Error('SecurityError');
    },
  });
  montarLetrero({ documento: p.documento, ventana: p.ventana });
  assert.equal(p.parte('letrero-nombre').textContent, 'Cabina');
  p.boton.emitir('click');
  p.ficha().buscar((n) => n.tagName === 'INPUT').value = 'Taller Demo';
  p.ficha().buscar((n) => n.tagName === 'FORM').emitir('submit');
  assert.equal(p.ficha().buscar((n) => n.className.includes('aviso-letrero')).hidden, false);
});

test('lo que escribe la persona entra como texto: un nombre con etiquetas se ve tal cual y no se vuelve página', () => {
  const malo = '<img src=x onerror=alert(1)>';
  const p = paginaFalsa();
  const almacen = almacenFalso();
  montarLetrero({ documento: p.documento, ventana: p.ventana, almacen });
  p.boton.emitir('click');
  p.ficha().buscar((n) => n.tagName === 'INPUT').value = malo;
  p.ficha().buscar((n) => n.tagName === 'FORM').emitir('submit');
  const nombre = p.parte('letrero-nombre');
  assert.equal(nombre.textContent, malo);
  assert.deepEqual(nombre.children, [], 'el nombre es un texto, sin hijos');
  assert.equal(p.boton.buscar((n) => n.tagName === 'IMG'), null);
  // Y el módulo no tiene por dónde hacerlo: no usa ninguna de las puertas que leen HTML.
  const fuente = leer('js/letrero.js');
  for (const puerta of ['innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document.write', 'DOMParser']) assert.ok(!fuente.includes(puerta), 'letrero.js usa ' + puerta);
});

test('la letra baja hasta que el nombre cabe, y no baja si ya cabe', () => {
  // Un navegador de mentira: cada letra mide tanto según la talla. El letrero mide 200.
  const anchoDe = { grande: 15, media: 13, chica: 11, minima: 9 };
  const montar = (nombre, ancho = 200) => {
    const p = paginaFalsa({ ancho, anchoDe });
    montarLetrero({ documento: p.documento, ventana: p.ventana, almacen: almacenFalso({ [CLAVE_TALLER]: JSON.stringify({ nombre }) }) });
    return p.parte('letrero-nombre').dataset.talla;
  };
  // 11 letras: 165 + 6 de relleno + 1 = 172, cabe en 200 con la grande.
  assert.equal(montar('Taller Demo'), 'grande');
  // 12 letras de las anchas en un letrero de 180: con la grande son 187; baja a la media (163).
  assert.equal(montar('MMMMMMMMMMMM', 180), 'media');
  // 16 letras: por el largo le toca la media (208 + 7, no cabe); baja a la chica (176 + 7).
  assert.equal(montar('Taller Los Pinos'), 'chica');
  // 21 letras: la chica son 231 + 7; baja a la mínima (189 + 7 = 196), y ahí sí cabe.
  assert.equal(montar('Taller Hermanos Rojas'), 'minima');
  // 23 letras: ni con la mínima (207 + 7): se queda en ella y el CSS pone los puntos.
  assert.equal(montar('Taller Hermanos Ruiz SA'), 'minima');
  // Sin medidas (la página sin pintar): la del largo, sin tocar.
  assert.equal(montar('Taller Los Pinos', 0), 'media');
});

test('el letrero se repinta si el nombre cambia en otra pestaña, al volver con «atrás» y al girar el teléfono', () => {
  const p = paginaFalsa();
  const almacen = almacenFalso();
  montarLetrero({ documento: p.documento, ventana: p.ventana, almacen });
  const nombre = () => p.parte('letrero-nombre').textContent;
  assert.equal(nombre(), 'Cabina');

  almacen.setItem(CLAVE_TALLER, JSON.stringify({ nombre: 'Taller Uno' }));
  p.ventana.emitir('storage', { key: CLAVE_GUARDADO });
  assert.equal(nombre(), 'Cabina', 'otra clave (el carro abierto) no es asunto del letrero');
  p.ventana.emitir('storage', { key: CLAVE_TALLER });
  assert.equal(nombre(), 'Taller Uno');

  almacen.setItem(CLAVE_TALLER, JSON.stringify({ nombre: 'Taller Dos' }));
  p.ventana.emitir('pageshow', { persisted: false });
  assert.equal(nombre(), 'Taller Uno', 'una carga normal ya pintó: no se repite');
  p.ventana.emitir('pageshow', { persisted: true });
  assert.equal(nombre(), 'Taller Dos');

  // Borrar todo el almacenamiento llega con la clave vacía.
  almacen.removeItem(CLAVE_TALLER);
  p.ventana.emitir('storage', { key: null });
  assert.equal(nombre(), 'Cabina');

  almacen.setItem(CLAVE_TALLER, JSON.stringify({ nombre: 'Taller Tres' }));
  p.ventana.emitir('resize');
  assert.equal(nombre(), 'Taller Tres');
});
