// Un navegador de mentira para probar una pantalla entera sin abrir ninguno: el módulo de verdad de la pantalla
// (js/…-pantalla.js) corriendo sobre la página de verdad, leída de su .html. No es una prueba (el nombre no termina
// en .test.js): es la herramienta de las pruebas de pantalla. Nació con la de Gastos (fase 3, 5-dic-2026).
//
// Por qué leer el .html y no fabricar los nodos a medida que la pantalla los pide (como hace vehiculos.test.js): así
// un id mal escrito da null, como en el navegador, y el módulo revienta al cargar en vez de pasar en verde sobre un
// nodo inventado. Y lo que arranca escondido en la página (`hidden`) arranca escondido aquí.
//
// Lo que imita:
// - Los oyentes (click, input, change, submit, close) y el foco.
// - `tocar()` hace de dedo y no de programa: no deja tocar lo que no se ve (ni lo escondido, ni lo que está dentro de
//   una hoja cerrada o de un grupo cerrado), ni un botón apagado, ni lo que queda debajo de una hoja abierta. Una
//   prueba que «toca» algo que la persona no puede tocar no prueba nada.
// - Los <dialog>: showModal() dos veces seguidas falla, como en el navegador, y el aviso «close» llega DESPUÉS de
//   close(), no adentro (el navegador lo deja para la siguiente vuelta).
// - Los <details>: el toque en el <summary> abre o cierra el grupo después de avisar a los oyentes.
// - El botón de enviar (type="submit") envía su formulario; la casilla cambia y avisa.
// - querySelector con lo que usa la app: `etiqueta`, `#id`, `.clase`, `[atributo="valor"]` y uno adentro de otro.
// - Un <video>: play(), pause() y load(). Con `falla` en true, no baja: play() rechaza y avisa «error».
// - El «atrás» del teléfono: pushState, replaceState, back y go, con su aviso popstate, que también llega después. Si se
//   devuelve más allá de la página, `pagina.salio` queda en true.
//
// Lo que NO imita: las hojas de estilo. Que algo de verdad no se vea, que quepa en un celular de 320 px o que se
// pueda leer lo mira Edge sin ventana (pruebas/datos-externos/fase3-gastos/capturar.mjs), no esto.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SIN_CIERRE = new Set(['meta', 'link', 'input', 'img', 'br', 'hr', 'source']);
// Espacios, tabuladores y saltos de renglón, seguidos: en la página valen por un solo espacio.
const BLANCOS = new RegExp('[ ' + String.fromCharCode(9, 10, 13) + ']+', 'g');

const enDataset = (nombre) => nombre.slice(5).replace(/-([a-z])/g, (_, l) => l.toUpperCase());

// Lo que da querySelectorAll: se recorre y se cuenta, pero no es un arreglo. Quien le pida find() o map() falla aquí como
// en el navegador.
class ListaDeNodos {
  constructor(nodos) {
    Object.assign(this, nodos);
    Object.defineProperty(this, 'length', { value: nodos.length });
  }
  item(i) {
    return this[i] || null;
  }
  forEach(que) {
    [...this].forEach(que);
  }
  *[Symbol.iterator]() {
    for (let i = 0; i < this.length; i++) yield this[i];
  }
}

export class Nodo {
  constructor(etiqueta = 'div', documento = null) {
    this.tagName = etiqueta.toUpperCase();
    this.documento = documento;
    this.id = '';
    this.padre = null;
    this.children = [];
    this.oyentes = {};
    this.style = {};
    this.dataset = {};
    this.atributos = {};
    this.hidden = false;
    this.disabled = false;
    this.className = '';
    this.type = '';
    this.value = '';
    this.checked = false;
    this.open = false;
    this.files = null;
    this.toques = 0;
    this.suTexto = '';
    const clases = () => new Set(this.className.split(' ').filter(Boolean));
    const poner = (nombre, si) => {
      const c = clases();
      if (si) c.add(nombre);
      else c.delete(nombre);
      this.className = [...c].join(' ');
      return si;
    };
    this.classList = {
      add: (...n) => n.forEach((x) => poner(x, true)),
      remove: (...n) => n.forEach((x) => poner(x, false)),
      toggle: (n, si = !clases().has(n)) => poner(n, si),
      contains: (n) => clases().has(n),
    };
    if (this.tagName === 'VIDEO') this.serVideo();
  }

  serVideo() {
    const cargar = () => Object.assign(this, { paused: true, currentTime: 0, error: null });
    let src = '';
    Object.defineProperty(this, 'src', { get: () => src, set: (nuevo) => { src = nuevo; cargar(); } });
    Object.assign(this, { poster: '', falla: false, load: cargar, pause: () => (this.paused = true) });
    cargar();
    this.play = async () => {
      this.paused = false;
      if (!this.falla) return;
      this.error = { code: 4 };
      this.despachar('error');
      throw new Error('NotSupportedError: no se pudo cargar');
    };
  }

  // Como en el navegador: leerlo da todo el texto de adentro; ponerlo borra lo que había adentro.
  get textContent() {
    return this.suTexto + this.children.map((h) => h.textContent).join('');
  }
  set textContent(valor) {
    for (const h of this.children) h.padre = null;
    this.children = [];
    this.suTexto = valor === null || valor === undefined ? '' : String(valor);
  }

  addEventListener(tipo, oyente) {
    (this.oyentes[tipo] ||= []).push(oyente);
  }

  // Avisa a todos los oyentes, uno tras otro y sin esperar (como el navegador), y devuelve lo que cada uno devolvió:
  // las promesas de los que guardan o borran, para que la prueba pueda esperar a que terminen.
  despachar(tipo, datos = {}) {
    const evento = { type: tipo, target: this, preventDefault() {}, ...datos };
    return (this.oyentes[tipo] || []).map((oyente) => oyente(evento));
  }

  // El click que da un programa (el.click()), no el dedo: el dedo es tocar(). La pantalla lo usa para abrir el
  // selector de archivos; aquí solo queda anotado en `toques`.
  click() {
    this.toques += 1;
    this.despachar('click');
  }

  focus() {
    if (this.documento) this.documento.activeElement = this;
  }
  blur() {
    if (this.documento && this.documento.activeElement === this) this.documento.activeElement = null;
  }
  // Aquí no hay pantalla que se corra.
  scrollIntoView() {}

  append(...nodos) {
    for (const n of nodos) {
      const hijo = typeof n === 'string' ? Object.assign(new Nodo('#texto', this.documento), { suTexto: n }) : n;
      if (hijo.padre) hijo.padre.children = hijo.padre.children.filter((h) => h !== hijo);
      hijo.padre = this;
      this.children.push(hijo);
    }
  }

  replaceChildren(...nodos) {
    for (const h of this.children) h.padre = null;
    this.children = [];
    this.append(...nodos);
  }

  setAttribute(nombre, valor) {
    this.atributos[nombre] = String(valor);
    if (nombre.startsWith('data-')) this.dataset[enDataset(nombre)] = String(valor);
  }
  getAttribute(nombre) {
    return this.atributos[nombre] ?? null;
  }
  removeAttribute(nombre) {
    delete this.atributos[nombre];
  }
  querySelector(selector) {
    return buscarPor(this, selector)[0] || null;
  }
  querySelectorAll(selector) {
    return new ListaDeNodos(buscarPor(this, selector));
  }
  getBoundingClientRect() {
    return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
  }

  showModal() {
    if (this.open) throw new Error('InvalidStateError: showModal() sobre una hoja que ya está abierta (' + this.senas + ')');
    this.open = true;
    if (this.documento) this.documento.modales.push(this);
  }

  close() {
    if (!this.open) return;
    this.open = false;
    if (this.documento) this.documento.modales = this.documento.modales.filter((m) => m !== this);
    // El navegador no avisa «close» dentro de close(): lo deja para después. Quien cuente con lo contrario falla aquí.
    setTimeout(() => this.despachar('close'), 0);
  }

  dentroDe(otro) {
    for (let n = this; n; n = n.padre) if (n === otro) return true;
    return false;
  }

  // Si la persona lo tiene a la vista: ni él ni nada de lo que lo contiene está escondido, cerrado o suelto (un nodo
  // que la pantalla creó y nunca puso en la página no se ve).
  get seVe() {
    if (this.hidden) return false;
    if (this.tagName === 'DIALOG' && !this.open) return false;
    const p = this.padre;
    if (!p) return Boolean(this.documento) && this.documento.raiz === this;
    if (p.tagName === 'DETAILS' && !p.open && this.tagName !== 'SUMMARY') return false;
    return p.seVe;
  }

  // Si se puede tocar: con una hoja abierta, solo lo que está dentro de la de encima.
  get alAlcance() {
    const encima = this.documento ? this.documento.modales.at(-1) : null;
    return !encima || this.dentroDe(encima);
  }

  // Lo que se lee: el texto de adentro sin lo escondido, sin las hojas cerradas y sin lo de adentro de un grupo
  // cerrado (de ese solo se lee su título). Los pedazos van separados por un espacio.
  get texto() {
    const partes = [this.suTexto.replace(BLANCOS, ' ').trim()];
    for (const h of this.children) {
      if (h.hidden) continue;
      if (h.tagName === 'DIALOG' && !h.open) continue;
      if (this.tagName === 'DETAILS' && !this.open && h.tagName !== 'SUMMARY') continue;
      partes.push(h.texto);
    }
    return partes.filter(Boolean).join(' ');
  }

  // Unas señas del nodo, para que un fallo diga cuál fue.
  get senas() {
    const texto = this.textContent.replace(BLANCOS, ' ').trim();
    return '<' + this.tagName.toLowerCase() + (this.id ? '#' + this.id : '') + (this.className ? '.' + this.className.split(' ').join('.') : '') + '>' + (texto ? ' «' + texto.slice(0, 50) + '»' : '');
  }

  buscar(condicion) {
    if (condicion(this)) return this;
    for (const h of this.children) {
      const r = h.buscar(condicion);
      if (r) return r;
    }
    return null;
  }

  todos(condicion, hallados = []) {
    if (condicion(this)) hallados.push(this);
    for (const h of this.children) h.todos(condicion, hallados);
    return hallados;
  }
}

// Los de adentro de `desde` que casan con el selector, en el orden de la página. Lo que este juguete no entiende lo dice.
function buscarPor(desde, selector) {
  const pasos = selector.trim().split(/\s+/).map((paso) => {
    const partes = paso.match(/^[a-z0-9]+|#[-\w]+|\.[-\w]+|\[[-\w]+(?:="[^"]*")?\]/gi) || [];
    assert.equal(partes.join(''), paso, 'el navegador de mentira no entiende el selector ' + selector);
    return (n) =>
      partes.every((p) => {
        if (p[0] === '#') return n.id === p.slice(1);
        if (p[0] === '.') return n.className.split(' ').includes(p.slice(1));
        if (p[0] !== '[') return n.tagName === p.toUpperCase();
        const [, nombre, , valor] = /^\[([-\w]+)(="([^"]*)")?\]$/.exec(p);
        return valor === undefined ? nombre in n.atributos : n.atributos[nombre] === valor;
      });
  });
  return pasos.reduce((padres, casa) => [...new Set(padres.flatMap((p) => p.children.flatMap((h) => h.todos(casa))))], [desde]);
}

// La página, de texto a árbol. Es un analizador de juguete: sirve para las páginas de esta app (etiquetas bien
// cerradas, atributos entre comillas dobles, sin entidades), y si algún día no sirve, lo dice en vez de adivinar.
function analizar(html, documento) {
  const sinComentarios = html
    .split('<!--')
    .map((trozo, i) => {
      if (!i) return trozo;
      const fin = trozo.indexOf('-->');
      assert.ok(fin >= 0, 'un comentario de la página no cierra');
      return trozo.slice(fin + 3);
    })
    .join('');
  const etiquetas = /<([/]?)([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|[^>"])*)>/g;
  const atributo = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:="([^"]*)")?/g;
  const raiz = new Nodo('#documento', documento);
  const pila = [raiz];
  let ultimo = 0;
  const ponerTexto = (hasta) => {
    const texto = sinComentarios.slice(ultimo, hasta).replace(BLANCOS, ' ');
    // El <!doctype html> y los espacios entre etiquetas no son texto de la página.
    if (texto.trim() && !texto.trim().startsWith('<!')) pila.at(-1).append(texto);
  };
  let m;
  while ((m = etiquetas.exec(sinComentarios))) {
    ponerTexto(m.index);
    ultimo = etiquetas.lastIndex;
    const etiqueta = m[2].toLowerCase();
    if (m[1]) {
      const abierta = pila.pop();
      assert.equal(abierta.tagName.toLowerCase(), etiqueta, 'la página cierra </' + etiqueta + '> donde tocaba cerrar ' + abierta.senas);
      continue;
    }
    const nodo = new Nodo(etiqueta, documento);
    let a;
    atributo.lastIndex = 0;
    while ((a = atributo.exec(m[3]))) {
      const [, nombre, valor = ''] = a;
      nodo.atributos[nombre] = valor;
      if (nombre === 'id') nodo.id = valor;
      else if (nombre === 'class') nodo.className = valor;
      else if (nombre === 'hidden') nodo.hidden = true;
      else if (nombre === 'disabled') nodo.disabled = true;
      else if (nombre === 'checked') nodo.checked = true;
      else if (['type', 'value', 'placeholder', 'href', 'src', 'accept', 'max', 'alt'].includes(nombre)) nodo[nombre] = valor;
      if (nombre.startsWith('data-')) nodo.dataset[enDataset(nombre)] = valor;
    }
    pila.at(-1).append(nodo);
    // `<path … />`: dentro de un dibujo SVG una etiqueta se puede cerrar sola.
    if (!SIN_CIERRE.has(etiqueta) && !m[3].endsWith('/')) pila.push(nodo);
  }
  assert.equal(pila.length, 1, 'a la página le quedó abierta ' + pila.at(-1).senas);
  return raiz;
}

// Pone la página como si el navegador la acabara de abrir: document, location, history, los dos almacenes y confirm.
// `local` y `sesion` son Map (lo que habría en localStorage y en sessionStorage). `confirmar(pregunta)` contesta los
// confirm(); las preguntas quedan en `pagina.preguntas`, para mirar qué se le preguntó a la persona.
// Devuelve { documento, n(id), preguntas, avisarALaVentana(tipo, datos), salio, historia }: n(id) da el nodo, y falla si
// la página no lo tiene. Para recargarla, se vuelve a poner con la `historia` que tenía. Lo que el navegador le avisa al
// documento (que la página se dejó de ver, con document.visibilityState) se avisa con document.avisar(tipo).
export function ponerPagina({ archivo, url, local = new Map(), sesion = new Map(), confirmar = () => true, historia = null }) {
  const documento = { raiz: null, title: '', activeElement: null, modales: [], visibilityState: 'visible' };
  documento.raiz = analizar(readFileSync(archivo, 'utf8'), documento);
  const repetidos = documento.raiz.todos((x) => x.id).map((x) => x.id).filter((id, i, todos) => todos.indexOf(id) !== i);
  assert.deepEqual(repetidos, [], 'la página repite ids');
  const titulo = documento.raiz.buscar((x) => x.tagName === 'TITLE');
  documento.title = titulo ? titulo.textContent : '';
  documento.body = documento.raiz.buscar((x) => x.tagName === 'BODY');
  documento.getElementById = (id) => documento.raiz.buscar((x) => x.id === id);
  documento.querySelector = (selector) => documento.raiz.querySelector(selector);
  documento.querySelectorAll = (selector) => documento.raiz.querySelectorAll(selector);
  documento.createElement = (etiqueta) => new Nodo(etiqueta, documento);
  const delDocumento = {};
  documento.addEventListener = (tipo, oyente) => (delDocumento[tipo] ||= []).push(oyente);
  documento.avisar = (tipo) => (delDocumento[tipo] || []).map((oyente) => oyente({ type: tipo }));

  const almacenDe = (mapa) => ({
    getItem: (clave) => mapa.get(clave) ?? null,
    setItem: (clave, valor) => mapa.set(clave, String(valor)),
    removeItem: (clave) => mapa.delete(clave),
  });
  const preguntas = [];
  globalThis.window = globalThis;
  globalThis.document = documento;
  globalThis.location = { href: url };
  const deLaVentana = {};
  globalThis.addEventListener = (tipo, oyente) => (deLaVentana[tipo] ||= []).push(oyente);
  const avisarALaVentana = (tipo, datos = {}) => (deLaVentana[tipo] || []).map((oyente) => oyente({ type: tipo, ...datos }));
  const pagina = { documento, preguntas, avisarALaVentana, salio: false };
  const entradas = (historia || [{ estado: null }]).map((x) => ({ url, ...x }));
  let aqui = entradas.length - 1;
  Object.defineProperty(pagina, 'historia', { get: () => structuredClone(entradas.slice(0, aqui + 1)) });
  const poner = (nuevo, nueva) => {
    if (nueva !== undefined) globalThis.location.href = String(nueva);
    entradas[aqui] = { estado: structuredClone(nuevo), url: globalThis.location.href };
  };
  globalThis.history = {
    get state() {
      return entradas[aqui].estado;
    },
    replaceState: (nuevo, nada, nueva) => poner(nuevo, nueva),
    pushState(nuevo, nada, nueva) {
      aqui++;
      entradas.length = aqui;
      poner(nuevo, nueva);
    },
    go(pasos) {
      if (aqui + pasos < 0) {
        pagina.salio = true;
        return;
      }
      aqui = Math.min(entradas.length - 1, aqui + pasos);
      globalThis.location.href = entradas[aqui].url;
      setTimeout(() => avisarALaVentana('popstate', { state: entradas[aqui].estado }), 0);
    },
    back() {
      this.go(-1);
    },
  };
  globalThis.localStorage = almacenDe(local);
  globalThis.sessionStorage = almacenDe(sesion);
  globalThis.confirm = (pregunta) => {
    preguntas.push(pregunta);
    return Boolean(confirmar(pregunta));
  };

  const n = (id) => {
    const nodo = documento.getElementById(id);
    assert.ok(nodo, 'la página no tiene #' + id);
    return nodo;
  };
  return Object.assign(pagina, { n });
}

export const espera = (ms = 5) => new Promise((listo) => setTimeout(listo, ms));

function sePuedeUsar(nodo, que) {
  assert.ok(nodo, 'no hay qué ' + que);
  assert.ok(nodo.seVe, 'no se puede ' + que + ' lo que no se ve: ' + nodo.senas);
  assert.ok(!nodo.disabled, 'no se puede ' + que + ' lo que está apagado: ' + nodo.senas);
  assert.ok(nodo.alAlcance, 'no se puede ' + que + ' lo que queda debajo de una hoja abierta: ' + nodo.senas);
}

// Espera a lo que los oyentes dejaron andando (guardar, recargar, pintar) y a los avisos que el navegador da después
// (el «close» de una hoja).
async function terminar(pendientes) {
  await Promise.all(pendientes);
  await espera();
}

// El dedo. Toca el nodo como lo tocaría una persona y espera a que la pantalla termine lo que el toque desató.
export async function tocar(nodo) {
  sePuedeUsar(nodo, 'tocar');
  // La casilla ya cambió cuando sus oyentes se enteran.
  const casilla = nodo.tagName === 'INPUT' && nodo.type === 'checkbox';
  if (casilla) nodo.checked = !nodo.checked;
  nodo.toques += 1;
  const pendientes = nodo.despachar('click');
  if (casilla) pendientes.push(...nodo.despachar('input'), ...nodo.despachar('change'));
  if (nodo.tagName === 'SUMMARY' && nodo.padre && nodo.padre.tagName === 'DETAILS') nodo.padre.open = !nodo.padre.open;
  if (nodo.tagName === 'BUTTON' && nodo.type === 'submit') {
    let forma = nodo.padre;
    while (forma && forma.tagName !== 'FORM') forma = forma.padre;
    if (forma) pendientes.push(...forma.despachar('submit'));
  }
  await terminar(pendientes);
}

// Escribir en un campo: queda lo escrito (reemplaza lo que había) y el campo avisa, como al teclear.
export async function escribir(nodo, texto) {
  sePuedeUsar(nodo, 'escribir en');
  nodo.value = String(texto);
  await terminar(nodo.despachar('input'));
}

// Escoger en una lista (<select>) o cambiar un campo de fecha: queda el valor y el campo avisa el cambio.
export async function escoger(nodo, valor) {
  sePuedeUsar(nodo, 'escoger en');
  if (nodo.tagName === 'SELECT') {
    assert.ok(nodo.children.some((opcion) => opcion.value === valor), 'la lista no ofrece «' + valor + '»: ' + nodo.children.map((o) => o.value).join(', '));
  }
  nodo.value = valor;
  await terminar([...nodo.despachar('input'), ...nodo.despachar('change')]);
}

// Lo que pasa cuando la persona escoge una foto en el selector del celular. El campo de archivos está escondido en
// la página (lo abre un botón), así que aquí no se pide que se vea: se pide que la pantalla lo haya abierto antes.
export async function ponerArchivo(nodo, archivo) {
  assert.ok(nodo.toques > 0, 'nadie abrió el selector de archivos: ' + nodo.senas);
  nodo.files = [archivo];
  await terminar(nodo.despachar('change'));
}
