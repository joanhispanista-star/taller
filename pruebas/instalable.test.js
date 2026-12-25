// Lo instalable, probado en Node sin navegador: que el manifest sea válido y
// apunte a iconos que existen, que las tres páginas lo enlacen con rutas
// relativas, que sw.js esté sellado con la lista real de archivos, y que el
// service worker decida bien qué toca y qué no (Hugging Face, nunca).
//
// sw.js se ejecuta de verdad dentro de un `vm` con un `self`, unas `caches`
// y un `fetch` de mentira: así la prueba mira lo que el navegador haría, no
// una copia de la lógica.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { RAIZ, archivosMotor, leerSello, rutaEnDisco, sellos } from '../herramientas/sellar-version.mjs';

const leer = (archivo) => fs.readFileSync(path.join(RAIZ, archivo), 'utf8');
const PAGINAS = ['index.html', 'garaje.html', 'tablero.html', 'gastos.html', 'copia.html'];
// La de mecánica no se baja al instalar: se guarda entera la primera vez que se abre (ver «La mecánica» más abajo).
const MECANICA = 'mecanica.html';

// Ancho y alto de un PNG, de su cabecera (IHDR): sin librerías.
function medidasPng(archivo) {
  const bytes = fs.readFileSync(path.join(RAIZ, archivo));
  assert.equal(bytes.toString('latin1', 1, 4), 'PNG', archivo + ' no es un PNG');
  return { ancho: bytes.readUInt32BE(16), alto: bytes.readUInt32BE(20) };
}

test('el manifest es JSON válido, relativo a la carpeta y con lo que piden Android y iPhone', () => {
  const m = JSON.parse(leer('manifest.webmanifest'));
  assert.equal(m.name, 'Cabina');
  assert.ok(m.short_name && m.short_name.length <= 12, 'short_name corto para el nombre bajo el icono');
  assert.equal(m.display, 'standalone');
  assert.equal(m.lang, 'es');
  // Relativas: la app vive en /taller/ en GitHub Pages, no en la raíz.
  assert.ok(m.start_url.startsWith('./'), 'start_url relativa');
  assert.ok(m.scope.startsWith('./'), 'scope relativo');
  assert.ok(PAGINAS.includes(m.start_url.slice(2)), 'start_url es una de las páginas');
  // El negro del letrero arriba (la barra del sistema) y el carbón del fondo al abrir: no son el mismo color.
  assert.equal(m.theme_color, '#0a0b0c');
  assert.equal(m.background_color, '#131416');
});

test('los iconos del manifest existen, miden lo que dicen y hay 192 y 512 maskable', () => {
  const m = JSON.parse(leer('manifest.webmanifest'));
  const maskables = new Set();
  for (const icono of m.icons) {
    assert.ok(!icono.src.startsWith('/'), icono.src + ' debe ser relativo');
    const [ancho, alto] = icono.sizes.split('x').map(Number);
    const medidas = medidasPng(icono.src);
    assert.deepEqual(medidas, { ancho, alto }, icono.src + ' no mide ' + icono.sizes);
    assert.equal(icono.type, 'image/png');
    if ((icono.purpose || 'any').includes('maskable')) maskables.add(ancho);
  }
  assert.ok(maskables.has(192) && maskables.has(512), 'Android pide maskable de 192 y de 512');
  assert.deepEqual(medidasPng('iconos/icono-180.png'), { ancho: 180, alto: 180 }, 'el de iPhone');
});

test('las tres páginas enlazan el manifest, el icono de iPhone y el registro, con rutas relativas', () => {
  for (const pagina of [...PAGINAS, MECANICA]) {
    const html = leer(pagina);
    assert.ok(html.includes('<link rel="manifest" href="manifest.webmanifest">'), pagina + ' sin manifest');
    assert.ok(html.includes('<link rel="apple-touch-icon" href="iconos/icono-180.png">'), pagina + ' sin apple-touch-icon');
    assert.ok(html.includes('<meta name="apple-mobile-web-app-capable" content="yes">'), pagina + ' sin apple-mobile-web-app-capable');
    assert.ok(html.includes('<script type="module" src="js/instalable.js"></script>'), pagina + ' sin instalable.js');
    assert.ok(html.includes('<meta name="theme-color" content="#0a0b0c">'), pagina + ' con otro theme-color que el manifest');
    assert.ok(!/href="\/|src="\//.test(html), pagina + ' tiene una ruta absoluta (rompería bajo /taller/)');
  }
  assert.ok(leer('garaje.html').includes('id="actualizar"'), 'el Garaje tiene el aviso de versión nueva');
  assert.ok(leer('js/instalable.js').includes("new URL('../sw.js', import.meta.url)"), 'sw.js se busca al lado de las páginas, no en la raíz del dominio');
});

test('sw.js está sellado con la lista y la huella reales (si falla: npm run sellar)', () => {
  const sello = leerSello(leer('sw.js'));
  assert.ok(sello, 'sw.js no tiene sello');
  const real = sellos();
  assert.deepEqual(sello.archivos, real.archivos, 'la lista de archivos de sw.js no es la de la carpeta: corre `npm run sellar`');
  assert.equal(sello.version, real.version, 'la versión de sw.js no es la del contenido actual: corre `npm run sellar`');
  assert.equal(sello.versionMotor, real.versionMotor, 'la versión del motor en sw.js no es la actual: corre `npm run sellar`');
  assert.deepEqual(sello.mecanica, real.mecanica, 'la lista de la mecánica en sw.js no es la de la carpeta: corre `npm run sellar`');
  assert.equal(sello.versionMecanica, real.versionMecanica, 'la versión de la mecánica en sw.js no es la actual: corre `npm run sellar`');
});

test('todo lo que el service worker precarga existe, y nada pesado va en la precarga', () => {
  const { archivos, motor } = sellos();
  for (const a of archivos) assert.ok(fs.existsSync(path.join(RAIZ, rutaEnDisco(a))), a + ' no existe');
  for (const pagina of PAGINAS) assert.ok(archivos.includes(pagina), pagina + ' no está en la precarga');
  for (const necesario of ['./', 'css/estilos.css', 'js/vendor/three.module.min.js', 'js/etiquetas-clip.json', 'manifest.webmanifest']) {
    assert.ok(archivos.includes(necesario), necesario + ' no está en la precarga');
  }
  // Todo módulo propio que importe alguna página o módulo tiene que estar.
  for (const modulo of fs.readdirSync(path.join(RAIZ, 'js')).filter((n) => n.endsWith('.js'))) {
    assert.ok(archivos.includes('js/' + modulo), 'js/' + modulo + ' no está en la precarga');
  }
  // Los .wasm del motor van aparte (al primer uso), nunca en la precarga.
  assert.ok(!archivos.some((a) => a.endsWith('.wasm')), 'un .wasm en la precarga');
  assert.ok(motor.some((a) => a.endsWith('.asyncify.wasm')), 'el motor incluye el wasm que usa Transformers.js');
  assert.deepEqual(motor, archivosMotor());
  const total = archivos.reduce((s, a) => s + fs.statSync(path.join(RAIZ, rutaEnDisco(a))).size, 0);
  assert.ok(total < 4 * 1024 * 1024, 'la precarga pesa ' + total + ' bytes; más de 4 MB es sospechoso');
});

// Lo que un archivo pide al cargarse o al usarse: los import de los módulos (también los que se piden después, con
// import()), y los src y href de una página.
function loQuePide(archivo) {
  const texto = leer(archivo);
  const pide = archivo.endsWith('.html')
    ? [...texto.matchAll(/(?:src|href)="([^"#?:]+)"/g)].map((m) => m[1]).filter((r) => !r.endsWith('.html'))
    : [...texto.matchAll(/(?:^|[^.\w])(?:import|export)\b[^'"`;]*?from\s*'([^']+)'|import\(\s*'([^']+)'\s*\)|^import\s*'([^']+)'/gm)].map((m) => m[1] || m[2] || m[3]);
  return pide
    .map((r) => (r === 'three' ? 'js/vendor/three.module.min.js' : r))
    .filter((r) => r.startsWith('.') || r.includes('/'))
    .map((r) => (r.startsWith('.') ? path.posix.normalize(path.posix.join(path.posix.dirname(archivo), r)) : r));
}

test('la mecánica va aparte: nada suyo se baja al instalar, y sin señal no le falta ni un archivo', () => {
  const { archivos, mecanica } = sellos();
  assert.ok(mecanica.includes(MECANICA));
  for (const m of fs.readdirSync(path.join(RAIZ, 'js/mecanica'))) assert.ok(mecanica.includes('js/mecanica/' + m), m + ' no está en la lista de la mecánica');
  for (const a of mecanica) assert.ok(fs.existsSync(path.join(RAIZ, a)) && !archivos.includes(a), a);
  assert.ok(mecanica.some((a) => /^videos\/.*\.jpg$/.test(a)) && !mecanica.some((a) => a.endsWith('.mp4')), 'las portadas sí; los videos, solo al tocarlos');
  for (const a of mecanica.filter((x) => /\.(js|html)$/.test(x))) {
    for (const pide of loQuePide(a)) assert.ok(archivos.includes(pide) || mecanica.includes(pide), a + ' pide ' + pide + ', que no queda guardado');
  }
  // Y al revés: las páginas de siempre abren sin señal aunque la de mecánica nunca se haya abierto.
  for (const a of archivos.filter((x) => /^(js\/[^/]+\.js|js\/generico\/.*|.*\.html)$/.test(x))) {
    for (const pide of loQuePide(a)) assert.ok(!mecanica.includes(pide), a + ' pide ' + pide + ', que es de la mecánica');
  }
  const total = mecanica.reduce((s, a) => s + fs.statSync(path.join(RAIZ, a)).size, 0);
  assert.ok(total < 600 * 1024, 'la mecánica pesa ' + total + ' bytes');
});

// ---------- El service worker corriendo en un vm ----------

// El cuerpo lleva la etiqueta: así sobrevive a que el SW rehaga la
// respuesta para ponerle las cabeceras de aislamiento (conAislamiento).
function respuestaFalsa(etiqueta, { ok = true, status = 200 } = {}) {
  return { etiqueta, ok, status, type: 'basic', body: { etiqueta }, headers: new Headers(), clone() { return this; } };
}
class RespuestaFalsa {
  constructor(cuerpo, init = {}) {
    this.etiqueta = cuerpo && cuerpo.etiqueta;
    this.body = cuerpo;
    this.status = init.status;
    this.ok = init.status >= 200 && init.status < 300;
    this.type = 'basic';
    this.headers = new Headers(init.headers);
  }
  clone() {
    return this;
  }
}

// Un navegador de mentira: `self` con sus eventos, `caches` que recuerda lo
// que se abre, guarda y borra, y `fetch` que devuelve lo que se le diga.
function navegadorFalso({ ubicacion, cachesIniciales = {}, red = () => respuestaFalsa('de la red'), sinRed = false }) {
  const manejadores = {};
  const almacenes = {};
  const registro = { puts: [], matches: [], borradas: [], fetches: [], addAll: [], skipWaiting: 0, claim: 0, esperas: [] };
  for (const [nombre, contenido] of Object.entries(cachesIniciales)) almacenes[nombre] = new Map(Object.entries(contenido));
  const abrir = async (nombre) => {
    almacenes[nombre] ||= new Map();
    const mapa = almacenes[nombre];
    return {
      async match(clave) {
        registro.matches.push({ nombre, clave });
        return mapa.get(clave) || undefined;
      },
      async keys() {
        return [...mapa.keys()].map((url) => ({ url }));
      },
      async put(clave, respuesta) {
        registro.puts.push({ nombre, clave, etiqueta: respuesta.etiqueta });
        mapa.set(clave, respuesta);
      },
      async addAll(peticiones) {
        registro.addAll.push(...peticiones);
        for (const p of peticiones) mapa.set(p.url, respuestaFalsa('precargada'));
      },
    };
  };
  const self = {
    location: new URL(ubicacion),
    addEventListener(tipo, fn) {
      manejadores[tipo] = fn;
    },
    skipWaiting() {
      registro.skipWaiting++;
    },
    clients: {
      async claim() {
        registro.claim++;
      },
    },
  };
  class Request {
    constructor(url, init = {}) {
      this.url = String(url);
      this.cache = init.cache;
      this.method = init.method || 'GET';
      this.mode = init.mode || 'cors';
      this.destination = init.destination || '';
    }
  }
  const contexto = vm.createContext({
    self,
    URL,
    Request,
    Headers,
    Response: RespuestaFalsa,
    caches: {
      open: abrir,
      async keys() {
        return Object.keys(almacenes);
      },
      async delete(nombre) {
        registro.borradas.push(nombre);
        return delete almacenes[nombre];
      },
    },
    async fetch(peticion) {
      registro.fetches.push(peticion.url);
      if (sinRed) throw new TypeError('Failed to fetch');
      return red(peticion);
    },
  });
  vm.runInContext(leer('sw.js'), contexto, { filename: 'sw.js' });
  // Lo que el navegador haría con una petición: null si el SW no se metió.
  const pedir = async (url, init = {}) => {
    const evento = { request: new Request(url, init), respuesta: null, respondWith(p) { this.respuesta = p; }, waitUntil(p) { registro.esperas.push(p); } };
    manejadores.fetch(evento);
    return evento.respuesta ? await evento.respuesta : null;
  };
  const esperar = async (tipo, datos = {}) => {
    let promesa = null;
    manejadores[tipo]({ ...datos, waitUntil(p) { promesa = p; } });
    await promesa;
  };
  return { pedir, esperar, registro, almacenes, manejadores };
}

const PUBLICA = 'https://joanhispanista-star.github.io/taller/sw.js';
const LOCAL = 'http://127.0.0.1:8310/sw.js';

test('el service worker no toca Hugging Face, otros orígenes, otros métodos ni lo que no es de la app', async () => {
  const { pedir, registro } = navegadorFalso({ ubicacion: PUBLICA });
  assert.equal(await pedir('https://huggingface.co/Xenova/clip-vit-base-patch32/resolve/main/onnx/vision_model_quantized.onnx'), null);
  assert.equal(await pedir('https://cdn-lfs.huggingface.co/repos/abc/def'), null);
  assert.equal(await pedir('https://joanhispanista-star.github.io/otro/cosa.js'), null, 'misma máquina, otra carpeta');
  assert.equal(await pedir('https://joanhispanista-star.github.io/taller/js/visor.js', { method: 'POST' }), null);
  assert.equal(await pedir('https://joanhispanista-star.github.io/taller/pruebas/fotos-reconocer/duster.jpg'), null, 'no es de la app');
  assert.equal(registro.fetches.length, 0, 'ni un fetch desde el SW');
});

test('en la dirección pública lo propio sale de la caché sin ir a la red, con o sin ?placa=', async () => {
  const { archivos } = sellos();
  const base = 'https://joanhispanista-star.github.io/taller/';
  const cachesIniciales = { ['taller-app-' + leerSello(leer('sw.js')).version]: Object.fromEntries(archivos.map((a) => [new URL(a, base).href, respuestaFalsa('precargada ' + a)])) };
  const { pedir, registro } = navegadorFalso({ ubicacion: PUBLICA, cachesIniciales });
  assert.equal((await pedir(base + 'js/visor.js')).etiqueta, 'precargada js/visor.js');
  assert.equal((await pedir(base + 'index.html?placa=JRX248')).etiqueta, 'precargada index.html');
  assert.equal((await pedir(base + 'tablero.html?p=empleados#x')).etiqueta, 'precargada tablero.html');
  assert.equal((await pedir(base)).etiqueta, 'precargada ./', 'la carpeta sola es index.html');
  assert.equal((await pedir(base + 'js/vendor/transformers/transformers.min.js')).etiqueta, 'precargada js/vendor/transformers/transformers.min.js');
  assert.equal(registro.fetches.length, 0, 'todo salió de la caché');
});

test('el motor ONNX (wasm y mjs) se guarda al primer uso en su propia caché, y la segunda vez no va a la red', async () => {
  const base = 'https://joanhispanista-star.github.io/taller/';
  const { pedir, registro, almacenes } = navegadorFalso({ ubicacion: PUBLICA });
  const wasm = base + 'js/vendor/transformers/ort-wasm-simd-threaded.asyncify.wasm';
  assert.equal((await pedir(wasm)).etiqueta, 'de la red');
  assert.deepEqual(registro.fetches, [wasm]);
  const nombreMotor = Object.keys(almacenes).find((n) => n.startsWith('taller-motor-'));
  assert.ok(nombreMotor, 'una caché taller-motor-*');
  assert.equal(registro.puts[0].nombre, nombreMotor);
  assert.equal((await pedir(wasm)).etiqueta, 'de la red', 'la segunda vez devuelve lo guardado (que fue lo de la red)');
  assert.equal(registro.fetches.length, 1, 'la segunda vez no fue a la red');
  const mjs = base + 'js/vendor/transformers/ort-wasm-simd-threaded.asyncify.mjs';
  await pedir(mjs);
  assert.equal(registro.fetches.length, 2);
});

test('una respuesta rota (404 o parcial) no se guarda', async () => {
  const base = 'https://joanhispanista-star.github.io/taller/';
  let siguiente = respuestaFalsa('404', { ok: false, status: 404 });
  const { pedir, registro } = navegadorFalso({ ubicacion: PUBLICA, red: () => siguiente });
  await pedir(base + 'js/vendor/transformers/ort-wasm-simd-threaded.wasm');
  siguiente = respuestaFalsa('206', { ok: true, status: 206 });
  await pedir(base + 'js/vendor/transformers/ort-wasm-simd-threaded.wasm');
  assert.equal(registro.puts.length, 0);
});

test('en el PC va primero a la red (para ver lo editado) y usa la caché solo si el servidor está apagado', async () => {
  const base = 'http://127.0.0.1:8310/';
  const conRed = navegadorFalso({ ubicacion: LOCAL });
  assert.equal((await conRed.pedir(base + 'garaje.html')).etiqueta, 'de la red');
  assert.equal(conRed.registro.puts.length, 1, 'y la guarda para cuando no haya servidor');
  assert.equal(conRed.registro.puts[0].clave, base + 'garaje.html');

  const sinRed = navegadorFalso({
    ubicacion: LOCAL,
    sinRed: true,
    cachesIniciales: { ['taller-app-' + leerSello(leer('sw.js')).version]: { [base + 'garaje.html']: respuestaFalsa('guardada') } },
  });
  assert.equal((await sinRed.pedir(base + 'garaje.html?x=1')).etiqueta, 'guardada');
  await assert.rejects(sinRed.pedir(base + 'tablero.html'), /Failed to fetch/, 'lo que no está guardado falla como sin SW');
});

test('al instalar precarga todos los archivos saltándose la caché HTTP, y al activar borra solo las cachés taller-* viejas', async () => {
  const { archivos } = sellos();
  const n = navegadorFalso({
    ubicacion: PUBLICA,
    cachesIniciales: { 'taller-app-vieja': {}, 'taller-motor-vieja': {}, 'transformers-cache': {}, 'otra-app': {} },
  });
  await n.esperar('install');
  assert.equal(n.registro.addAll.length, archivos.length);
  assert.ok(n.registro.addAll.every((p) => p.cache === 'reload'), "todas con cache: 'reload'");
  assert.ok(n.registro.addAll.some((p) => p.url === 'https://joanhispanista-star.github.io/taller/'), 'la carpeta sola');
  assert.ok(n.registro.addAll.some((p) => p.url === 'https://joanhispanista-star.github.io/taller/js/visor.js'));

  await n.esperar('activate');
  assert.deepEqual(n.registro.borradas.sort(), ['taller-app-vieja', 'taller-motor-vieja']);
  assert.ok(n.almacenes['transformers-cache'], 'la caché de Transformers.js sigue ahí');
  assert.equal(n.registro.claim, 1);

  n.manejadores.message({ data: { tipo: 'activar' } });
  n.manejadores.message({ data: { tipo: 'otra' } });
  n.manejadores.message({ data: null });
  assert.equal(n.registro.skipWaiting, 1, 'solo el mensaje del botón activa la versión que espera');
});

test('la página y los workers salen con las cabeceras de aislamiento; el .wasm sale tal cual; y el SW dice su versión', async () => {
  const base = 'https://joanhispanista-star.github.io/taller/';
  const { pedir, manejadores } = navegadorFalso({ ubicacion: PUBLICA });
  for (const [url, init] of [[base + 'garaje.html', { mode: 'navigate', destination: 'document' }], [base + 'js/vendor/transformers/ort-wasm-simd-threaded.asyncify.mjs', { destination: 'worker' }]]) {
    const r = await pedir(url, init);
    assert.equal(r.headers.get('Cross-Origin-Opener-Policy'), 'same-origin', url);
    assert.equal(r.headers.get('Cross-Origin-Embedder-Policy'), 'require-corp', url);
    assert.equal(r.etiqueta, 'de la red', 'el cuerpo es el mismo');
  }
  // El .wasm (y cualquier subrecurso) no se rehace: Chrome guarda su código
  // compilado junto a la respuesta de la caché.
  const wasm = await pedir(base + 'js/vendor/transformers/ort-wasm-simd-threaded.asyncify.wasm', { destination: '' });
  assert.ok(!(wasm instanceof RespuestaFalsa), 'el wasm sale tal cual, sin rehacer la respuesta');
  assert.equal(wasm.headers.get('Cross-Origin-Embedder-Policy'), null);
  assert.equal(wasm.etiqueta, 'de la red');
  const recibidos = [];
  manejadores.message({ data: { tipo: 'version' }, source: { postMessage: (m) => recibidos.push(m) } });
  assert.equal(recibidos.length, 1);
  assert.equal(recibidos[0].version, leerSello(leer('sw.js')).version);
  manejadores.message({ data: { tipo: 'version' } }); // sin source no revienta
});

// ---------- La mecánica: se guarda entera la primera vez que se abre con señal ----------

const BASE = 'https://joanhispanista-star.github.io/taller/';
const DE_MECANICA = 'taller-mecanica-' + (leerSello(leer('sw.js')) || {}).versionMecanica;
const abrirLaPagina = (n) => n.pedir(BASE + 'mecanica.html?placa=DEM006', { mode: 'navigate', destination: 'document' });
const corta = () => {
  throw new TypeError('Failed to fetch');
};

test('la primera vez que se abre la mecánica con señal queda toda guardada, y después abre sin señal', async () => {
  const { mecanica } = sellos();
  let red = () => respuestaFalsa('de la red');
  const n = navegadorFalso({ ubicacion: PUBLICA, red: (p) => red(p) });
  const pagina = await abrirLaPagina(n);
  assert.equal(pagina.etiqueta, 'de la red');
  assert.equal(pagina.headers.get('Cross-Origin-Embedder-Policy'), 'require-corp', 'como las demás páginas');
  assert.equal((await n.pedir(BASE + 'js/mecanica/pantalla.js')).etiqueta, 'de la red');
  await Promise.all(n.registro.esperas);
  assert.deepEqual([...n.almacenes[DE_MECANICA].keys()].sort(), mecanica.map((a) => BASE + a).sort());
  assert.deepEqual(n.registro.fetches.map((u) => u.replace(/[?].*/, '')).sort(), mecanica.map((a) => BASE + a).sort(), 'cada archivo se baja una sola vez, lo pida la página o el que guarda');
  red = corta;
  const pedidos = n.registro.fetches.length;
  assert.equal((await abrirLaPagina(n)).etiqueta, 'de la red', 'la que se guardó');
  for (const a of mecanica) assert.ok(await n.pedir(BASE + a), a);
  await Promise.all(n.registro.esperas);
  assert.equal(n.registro.fetches.length, pedidos, 'ya no sale a la red');
});

test('la mecánica se pide preguntando si cambió: la memoria del navegador puede tener la versión de hace diez minutos', async () => {
  const como = [];
  const n = navegadorFalso({ ubicacion: PUBLICA, red: (p) => (como.push(p.cache), respuestaFalsa('de la red')) });
  await abrirLaPagina(n);
  await Promise.all(n.registro.esperas);
  assert.deepEqual([...new Set(como)], ['no-cache']);
});

test('si la señal se corta a la mitad, sin señal no abre a medias; y al volver termina lo que falta', async () => {
  const { mecanica } = sellos();
  let red = (p) => (/(revision|frenos)\.js$/.test(p.url) ? corta() : respuestaFalsa('de la red'));
  const n = navegadorFalso({ ubicacion: PUBLICA, red: (p) => red(p) });
  await abrirLaPagina(n);
  await Promise.all(n.registro.esperas);
  assert.equal(n.almacenes[DE_MECANICA].size, mecanica.length - 2, 'lo que alcanzó a llegar se queda');
  red = corta;
  const sinSenal = await abrirLaPagina(n);
  assert.equal(sinSenal.status, 503);
  assert.match(String(sinSenal.body), /necesita internet la primera vez/);
  assert.match(String(sinSenal.body), /href="garaje\.html"/);
  assert.match(sinSenal.headers.get('content-type'), /text\/html; charset=utf-8/);
  await Promise.all(n.registro.esperas);
  red = () => respuestaFalsa('de la red');
  const antes = n.registro.fetches.length;
  await abrirLaPagina(n);
  await Promise.all(n.registro.esperas);
  assert.equal(n.registro.fetches.length - antes, 3, 'los dos que faltaban y la página');
  assert.equal(n.almacenes[DE_MECANICA].size, mecanica.length);
});

test('el video no se guarda ni se toca: el navegador lo pide por partes', async () => {
  const n = navegadorFalso({ ubicacion: PUBLICA });
  assert.equal(await n.pedir(BASE + 'videos/pastillas-delanteras.mp4', { destination: 'video' }), null);
  assert.equal((await n.pedir(BASE + 'videos/pastillas-delanteras.jpg')).etiqueta, 'de la red', 'la portada sí es de lo guardado');
});

test('con una versión nueva, el que ya usa la mecánica la recibe entera antes de cambiar; el que no, no baja nada', async () => {
  const { mecanica } = sellos();
  const usa = navegadorFalso({ ubicacion: PUBLICA, cachesIniciales: { 'taller-app-vieja': {}, 'taller-mecanica-vieja': { [BASE + 'mecanica.html']: respuestaFalsa('vieja') } } });
  await usa.esperar('install');
  assert.equal(usa.almacenes[DE_MECANICA].size, mecanica.length);
  await usa.esperar('activate');
  assert.deepEqual(usa.registro.borradas.sort(), ['taller-app-vieja', 'taller-mecanica-vieja']);
  assert.equal((await abrirLaPagina(usa)).etiqueta, 'de la red', 'la nueva');

  const noUsa = navegadorFalso({ ubicacion: PUBLICA, cachesIniciales: { 'taller-app-vieja': {} } });
  await noUsa.esperar('install');
  assert.equal(noUsa.registro.fetches.length, 0);
  assert.equal(noUsa.almacenes[DE_MECANICA], undefined);
});

test('en el PC la mecánica también va primero a la red, y con el servidor apagado abre lo guardado', async () => {
  const pc = 'http://127.0.0.1:8310/';
  let red = () => respuestaFalsa('de la red');
  const n = navegadorFalso({ ubicacion: LOCAL, red: (p) => red(p) });
  await n.pedir(pc + 'mecanica.html', { mode: 'navigate', destination: 'document' });
  await Promise.all(n.registro.esperas);
  red = () => respuestaFalsa('editada');
  assert.equal((await n.pedir(pc + 'js/mecanica/pantalla.js')).etiqueta, 'editada');
  red = corta;
  assert.equal((await n.pedir(pc + 'js/mecanica/pantalla.js')).etiqueta, 'editada');
  assert.equal((await n.pedir(pc + 'mecanica.html?placa=DEM006', { mode: 'navigate', destination: 'document' })).status, 200);
});
