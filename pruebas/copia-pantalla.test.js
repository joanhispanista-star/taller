// La pantalla de la copia de seguridad (copia.html + js/copia-pantalla.js) con el dedo, sin abrir ningún navegador: el módulo
// de verdad sobre la página de verdad (dom-de-mentira.js) y las bases de verdad sobre fake-indexeddb. Que el archivo salga y
// vuelva completo lo prueba copia.test.js; aquí, que la pantalla no diga nada que no sea cierto. El reloj está parado en el
// vie 25-dic-2026 a las 3:40 p. m. Cómo se ve lo mira Edge sin ventana (LEEME, «La copia de seguridad»).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import FDBObjectStore from 'fake-indexeddb/lib/FDBObjectStore';
import { crearCarro } from '../js/garaje.js';
import { cargarDemo } from '../js/demo.js';
import { abrirCopia, hacerCopia } from '../js/copia.js';
import { anotarCopia, ultimaCopia } from '../js/copia-aviso.js';
import { ponerArchivo, ponerPagina, tocar } from './dom-de-mentira.js';
import { HOY, dia, foto, llenar, retrato, telefono } from './telefono-de-mentira.js';

const PAGINA = new URL('../copia.html', import.meta.url);
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36';
const COMPUTADOR = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
const falla = (nombre, mensaje = '') => Object.assign(new Error(mensaje), { name: nombre });

// La descarga suelta su dirección al minuto (copia-guardar.js): que las pruebas no se queden esperándola.
const ponerReloj = globalThis.setTimeout;
globalThis.setTimeout = (que, ms, ...resto) => {
  const reloj = ponerReloj(que, ms, ...resto);
  return ms >= 60000 ? reloj.unref() : reloj;
};

let vez = 0;

// Abre la pantalla en ese teléfono. `compartir` es lo que hace el menú del iPhone; `escoger`, la ventana de guardar de Chrome.
async function abrirLaCopia(t, tel, { userAgent = IPHONE, compartir = async () => {}, escoger } = {}) {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ['Date'], now: HOY.getTime() });
  t.mock.method(console, 'warn', () => {});
  const pagina = ponerPagina({ archivo: PAGINA, url: 'http://x/taller/copia.html', local: tel.local.mapa });
  const mandado = [];
  const share = async (que) => {
    mandado.push(que);
    await compartir();
  };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent, maxTouchPoints: 5, canShare: () => true, share } });
  globalThis.showSaveFilePicker = escoger;
  globalThis.indexedDB = tel.fabrica;
  vez += 1;
  await import('../js/copia-pantalla.js?vez=' + vez);
  await window.__copia.listo;
  const { n } = pagina;
  const aLaVista = () => ['inicio', 'armada', 'trae', 'hecho'].filter((id) => !n(id).hidden).join();
  const escogerArchivo = async (archivo) => {
    await tocar(n('buscar'));
    await ponerArchivo(n('archivo'), archivo);
  };
  const lineas = () => n('que').children.map((li) => li.dataset.s + ' ' + li.textContent);
  return { ...pagina, mandado, aLaVista, escogerArchivo, lineas };
}

async function lleno() {
  const tel = await telefono();
  await llenar(tel);
  return tel;
}
const copiaDe = async (tel) => (await hacerCopia({ ...tel, ahora: HOY })).archivo;

test('guardar una copia en el iPhone son dos toques, y ahí sí queda anotada', async (t) => {
  const tel = await lleno();
  const { n, documento, mandado, aLaVista } = await abrirLaCopia(t, tel);
  assert.equal(documento.title, 'Cabina · Copia de seguridad');
  assert.equal(n('ultima').texto, 'Todavía no has guardado ninguna Si se pierde este teléfono, se pierde todo.');
  assert.equal(n('cuentas').texto, '2 carros 3 fotos 2 gastos 1 recibo 1 local 2 empleados');
  assert.equal(n('tambien').texto, 'Y también 1 escaneo 3D.');

  await tocar(n('hacer'));
  assert.equal(aLaVista(), 'armada');
  assert.equal(n('archivo-nombre').texto, 'Cabina 25-dic-2026.zip');
  assert.match(n('archivo-detalle').texto, /^\d+ KB · 2 carros, 3 fotos y 2 gastos$/);
  assert.equal(n('perdidas').hidden, true);
  assert.equal(ultimaCopia(tel.local), '', 'hecha no es guardada');
  assert.equal(n('volver-armada').seVe, false);

  await tocar(n('guardarla'));
  assert.deepEqual(mandado.map((m) => Object.keys(m)), [['files']], 'el archivo solo, sin título ni texto');
  assert.equal((await abrirCopia(mandado[0].files[0])).resumen.carros, 2);
  assert.equal(ultimaCopia(tel.local), HOY.toISOString());
  assert.match(n('resultado').texto, /^El teléfono ya la recibió /);
  assert.ok(n('volver-armada').seVe);
});

test('si cierra el menú sin guardar, no dice que quedó y deja repetir', async (t) => {
  const tel = await lleno();
  let cerrar = true;
  const { n } = await abrirLaCopia(t, tel, { compartir: async () => { if (cerrar) throw falla('AbortError', 'Share canceled'); } });
  await tocar(n('hacer'));
  await tocar(n('guardarla'));
  assert.match(n('resultado').texto, /^Todavía no está guardada /);
  assert.equal(ultimaCopia(tel.local), '');
  assert.ok(n('pasos').seVe, 'los pasos siguen ahí');
  cerrar = false;
  await tocar(n('guardarla'));
  assert.equal(ultimaCopia(tel.local), HOY.toISOString());
  // Ya guardada, arrepentirse de ponerla en otro sitio no la pierde.
  cerrar = true;
  await tocar(n('guardarla'));
  assert.match(n('resultado').texto, /^El teléfono ya la recibió /);
});

test('mientras trabaja no se puede tocar nada', async (t) => {
  let soltar;
  const { n } = await abrirLaCopia(t, await lleno(), { compartir: () => new Promise((listo) => (soltar = listo)) });
  const haciendo = n('hacer').despachar('click');
  assert.deepEqual([n('hacer').disabled, n('buscar').disabled], [true, true]);
  await Promise.all(haciendo);
  assert.deepEqual([n('hacer').disabled, n('buscar').disabled, n('hacer').texto], [false, false, 'Hacer la copia']);
  const guardando = n('guardarla').despachar('click');
  assert.equal(n('guardarla').disabled, true, 'el iPhone no deja abrir el menú dos veces');
  soltar();
  await Promise.all(guardando);
  assert.equal(n('guardarla').disabled, false);
});

test('la revisa antes de darla por lista: si quedó mal, no la entrega', async (t) => {
  const { n, aLaVista } = await abrirLaCopia(t, await lleno());
  const mala = t.mock.method(Blob.prototype, 'slice', () => new Blob([]));
  await tocar(n('hacer'));
  assert.equal(aLaVista(), 'inicio');
  assert.equal(n('aviso').texto, 'No se pudo hacer la copia Quedó incompleta. Vuelve a intentarlo.');
  mala.mock.restore();
  await tocar(n('hacer'));
  assert.equal(aLaVista(), 'armada');
});

test('si el teléfono no deja guardarla, lo dice en español y no la anota', async (t) => {
  const tel = await lleno();
  const { n } = await abrirLaCopia(t, tel, { compartir: async () => { throw falla('NotAllowedError', 'Permission denied'); } });
  await tocar(n('hacer'));
  await tocar(n('guardarla'));
  assert.equal(n('resultado').texto, 'No se pudo guardar Toca «Guardarla» otra vez.');
  assert.equal(ultimaCopia(tel.local), '');
});

test('cada aparato con sus pasos, y ninguno se queda sin saber que falta sacarla de ahí', async (t) => {
  const sitio = { createWritable: async () => ({ write: async () => {}, close: async () => {} }) };
  const casos = [
    [{}, /Guardar en Archivos.*iCloud Drive/, /en este teléfono.*WhatsApp/, /^El teléfono ya la recibió/],
    [{ userAgent: ANDROID, escoger: async () => sitio }, /tres rayitas.*Drive/, /en este teléfono/, /^Quedó donde escogiste/],
    [{ userAgent: ANDROID }, /Descargas.*celular.*WhatsApp/, /en este teléfono/, /^Falta sacarla de este teléfono Quedó en «Descargas»/],
    [{ userAgent: COMPUTADOR, escoger: async () => sitio }, /Drive.*memoria USB/, /en este computador/, /^Quedó donde escogiste/],
    [{ userAgent: COMPUTADOR }, /Descargas.*computador.*memoria USB/, /en este computador/, /^Falta sacarla de este computador/],
  ];
  for (const [aparato, pasos, fuera, resultado] of casos) {
    const tel = await lleno();
    await t.test(JSON.stringify(aparato).slice(0, 80), async (t2) => {
      t2.mock.method(URL, 'createObjectURL', () => 'blob:1');
      const { n } = await abrirLaCopia(t2, tel, aparato);
      const esPc = aparato.userAgent === COMPUTADOR;
      assert.equal(/teléfono/.test(n('inicio').texto), !esPc, 'en un computador no se habla del teléfono');
      assert.equal(/computador/.test(n('inicio').texto), esPc);
      await tocar(n('hacer'));
      assert.match(n('pasos').texto, pasos);
      assert.match(n('fuera').texto, fuera);
      await tocar(n('guardarla'));
      assert.match(n('resultado').texto, resultado);
      assert.equal(n('fuera').seVe, false, 'ya no pide lo que ya se hizo');
      assert.equal(n('pasos').seVe, n('resultado').texto.startsWith('Falta'), 'los pasos se quedan solo si falta uno');
    });
  }
});

test('con el teléfono vacío lo primero es recuperar, y no ofrece hacer una copia de nada', async (t) => {
  const { n } = await abrirLaCopia(t, await telefono());
  assert.deepEqual(n('cajas').children.map((c) => c.id), ['recuperar', 'guardar']);
  assert.equal(n('buscar').classList.contains('linea'), false, 'es el botón grande');
  assert.equal(n('hacer').seVe, false);
  assert.equal(n('ultima').seVe, false);
  assert.equal(n('hacer-nota').texto, 'Todavía no hay nada que guardar.');
});

test('la demostración no entra, y solo se nombra si está puesta', async (t) => {
  const tel = await lleno();
  assert.equal((await abrirLaCopia(t, tel)).n('hacer-nota').texto, 'Todo en un solo archivo.');
  await cargarDemo(tel.almacen, HOY);
  const { n } = await abrirLaCopia(t, tel);
  assert.equal(n('hacer-nota').texto, 'Todo en un solo archivo. La demostración no entra.');
  assert.match(n('cuentas').texto, /^2 carros 3 fotos 2 gastos/);
  const solaLaDemo = await telefono();
  await cargarDemo(solaLaDemo.almacen, HOY);
  assert.equal((await abrirLaCopia(t, solaLaDemo)).n('hacer-nota').texto, 'Todavía no hay nada que guardar. La demostración no entra.');
});

test('dice de cuándo es la última, y a la semana lo dice en naranja', async (t) => {
  const tel = await lleno();
  anotarCopia(tel.local, dia(16, 18));
  const vieja = await abrirLaCopia(t, tel);
  assert.equal(vieja.n('ultima').texto, 'Última copia: hace 9 días mié 16 dic, 6:05\u00a0p.\u00a0m.', 'con espacios que no se parten: si no, «p. m.» cae solo en el otro renglón');
  assert.ok(vieja.n('ultima').classList.contains('falta'));
  anotarCopia(tel.local, dia(25, 8));
  const deHoy = await abrirLaCopia(t, tel);
  assert.equal(deHoy.n('ultima').texto, 'Última copia: hoy, 8:05\u00a0a.\u00a0m.');
  assert.ok(deHoy.n('ultima').classList.contains('bien'));
});

test('una imagen que el teléfono ya no puede leer no se calla', async (t) => {
  const tel = await lleno();
  await tel.almacen.agregarImagen('fotos', { placa: 'KXP482', pieza: 'capo', foto: null, miniatura: null, ancho: 0, alto: 0, creado: dia(12) });
  const { n } = await abrirLaCopia(t, tel);
  await tocar(n('hacer'));
  assert.equal(n('perdidas').texto, '1 imagen no entró Está dañada y este teléfono ya no la puede leer. Lo demás sí va.');
  assert.match(n('archivo-detalle').texto, /3 fotos/, 'cuenta las que sí van');
});

test('en un teléfono nuevo: dice qué trae y qué va a pasar, y hasta que no se toca no escribe nada', async (t) => {
  const viejo = await lleno();
  const nuevo = await telefono();
  const { n, aLaVista, escogerArchivo, lineas } = await abrirLaCopia(t, nuevo);
  assert.equal(n('archivo').accept, '.zip,application/zip');
  await escogerArchivo(await copiaDe(viejo));
  assert.equal(aLaVista(), 'trae');
  assert.equal(n('trae-cuando').texto, 'Copia de Taller de Muestra, hecha hoy, 3:40\u00a0p.\u00a0m.');
  assert.equal(n('trae-cuentas').texto, '2 carros 3 fotos 2 gastos 1 recibo 1 local 2 empleados');
  assert.deepEqual(lineas(), [
    '＋ Entran 2 carros que aquí no están, con sus 3 fotos.',
    '＋ Entran 2 gastos, 1 local y 2 empleados.',
    '＋ Entra 1 escaneo 3D.',
    '＋ El letrero dirá «Taller de Muestra».',
    '✓ No se borra ningún carro, foto ni gasto.',
  ]);
  assert.deepEqual(await nuevo.almacen.listar(), []);

  await tocar(n('meter'));
  assert.equal(aLaVista(), 'hecho');
  assert.equal(n('hecho-detalle').texto, 'Entraron 2 carros, 3 fotos, 2 gastos, 1 recibo, 1 local, 2 empleados, 1 escaneo 3D y el nombre del taller.');
  assert.deepEqual(await retrato(nuevo), await retrato(viejo));
  assert.equal(ultimaCopia(nuevo.local), HOY.toISOString(), 'todo lo de aquí está en esa copia: cuenta como la última');
});

test('con cosas en los dos lados: qué entra, qué cambia y qué se queda, con su placa', async (t) => {
  const viejo = await lleno();
  const aqui = await telefono();
  await aqui.almacen.guardar(crearCarro({ placa: 'KXP482', marca: 'Chevrolet', linea: 'Onix', creado: dia(10) }), dia(10));
  await aqui.almacen.guardar(crearCarro({ placa: 'HTR915', marca: 'Mazda', linea: '3', creado: dia(22) }), dia(24));
  await aqui.almacen.guardar(crearCarro({ placa: 'ZZZ999', marca: 'Kia', creado: dia(3) }), dia(3));
  await aqui.almacen.guardarEmpleado({ id: 'emp-1', nombre: 'Wilmer Rojas Díaz', rol: 'pintor', creado: dia(1) });
  await viejo.almacen.guardar(crearCarro({ placa: 'JKL204', marca: 'Renault', creado: dia(21) }), dia(21));
  const { n, escogerArchivo, lineas } = await abrirLaCopia(t, aqui);
  await escogerArchivo(await copiaDe(viejo));
  assert.deepEqual(lineas(), [
    '＋ Entra 1 carro que aquí no está: JKL204.',
    '↻ KXP482 cambia: en la copia está más nuevo.',
    '= HTR915 se queda como está: aquí está más nuevo.',
    '＋ Entran 3 fotos de carros que ya están aquí.',
    '＋ Entran 2 gastos, 1 local y 1 empleado.',
    '＋ Entra 1 escaneo 3D.',
    '＋ El letrero dirá «Taller de Muestra».',
    '= 1 empleado, gasto o local dice algo distinto en la copia: se queda como está aquí.',
    '✓ No se borra ningún carro, foto ni gasto.',
  ]);
  await tocar(n('meter'));
  assert.match(n('hecho-detalle').texto, /^Entraron 1 carro, 3 fotos.* Cambió 1 carro\.$/);
  assert.deepEqual((await aqui.almacen.listar()).map((c) => c.placa).sort(), ['HTR915', 'JKL204', 'KXP482', 'ZZZ999']);
});

test('la que se acaba de meter cuenta como la última solo si trae todo lo de aquí', async (t) => {
  const viejo = await lleno();
  await viejo.almacen.guardar(crearCarro({ placa: 'JKL204', marca: 'Renault', creado: dia(21) }), dia(21));
  const casos = [
    ['lo mismo, menos lo que entra', await lleno(), HOY.toISOString()],
    ['un carro que no está en la copia', await lleno().then(async (tel) => (await tel.almacen.guardar(crearCarro({ placa: 'ZZZ999', creado: dia(3) }), dia(3)), tel)), ''],
    ['un carro que aquí está más nuevo', await lleno().then(async (tel) => (await tel.almacen.guardarMecanica('HTR915', null, dia(24)), tel)), ''],
  ];
  for (const [que, tel, ultima] of casos) {
    const { n, aLaVista, escogerArchivo } = await abrirLaCopia(t, tel);
    await escogerArchivo(await copiaDe(viejo));
    await tocar(n('meter'));
    assert.equal(aLaVista(), 'hecho', que);
    assert.equal(ultimaCopia(tel.local), ultima, que);
  }
});

test('la misma copia otra vez: dice que ya está todo y no ofrece meterla', async (t) => {
  const tel = await lleno();
  const { n, aLaVista, escogerArchivo, lineas } = await abrirLaCopia(t, tel);
  await escogerArchivo(await copiaDe(tel));
  assert.deepEqual(lineas(), ['✓ Ya está todo aquí. No hay nada que meter.']);
  assert.equal(n('meter').seVe, false);
  await tocar(n('cancelar'));
  assert.equal(aLaVista(), 'inicio');
});

test('un archivo dañado o de otra cosa: dice por qué, no escribe nada y deja buscar otro', async (t) => {
  const viejo = await lleno();
  const nuevo = await telefono();
  const { n, aLaVista, escogerArchivo } = await abrirLaCopia(t, nuevo);
  const buena = await copiaDe(viejo);
  await escogerArchivo(new File([buena.slice(0, buena.size - 300)], 'Cabina 25-dic-2026.zip'));
  assert.equal(aLaVista(), 'inicio');
  assert.match(n('buscar-aviso').texto, /dañado o quedó incompleto, y no se metió nada/);
  // El navegador no avisa si se escoge el mismo que ya estaba: se suelta antes de abrir el selector.
  n('archivo').value = 'C:/fakepath/Cabina.zip';
  await escogerArchivo(foto(3));
  assert.equal(n('archivo').value, '');
  assert.match(n('buscar-aviso').texto, /no es una copia de Cabina/);
  assert.deepEqual(await nuevo.almacen.listar(), []);
  await escogerArchivo(buena);
  assert.equal(aLaVista(), 'trae');
  await tocar(n('cancelar'));
  assert.equal(n('buscar-aviso').hidden, true, 'el aviso de antes ya no va');
});

test('si no cabe, lo dice, queda como estaba y se puede repetir', async (t) => {
  const viejo = await lleno();
  const nuevo = await telefono();
  const { n, aLaVista, escogerArchivo } = await abrirLaCopia(t, nuevo);
  await escogerArchivo(await copiaDe(viejo));
  const sinEspacio = t.mock.method(FDBObjectStore.prototype, 'add', () => { throw falla('QuotaExceededError'); });
  await tocar(n('meter'));
  assert.equal(aLaVista(), 'trae');
  assert.equal(n('meter-aviso').texto, 'No se metió nada Este celular no le da más espacio a la app. Libera espacio y vuelve a intentarlo.');
  assert.deepEqual(await nuevo.almacen.listar(), []);
  sinEspacio.mock.restore();
  await tocar(n('meter'));
  assert.equal(aLaVista(), 'hecho');
});

test('si lo guardado no abre, lo dice y no ofrece lo que no puede hacer', async (t) => {
  const tel = await telefono();
  tel.fabrica = { open: () => { throw falla('InvalidStateError', 'boom'); } };
  const { n } = await abrirLaCopia(t, tel);
  assert.match(n('aviso').texto, /^No se pudo abrir lo guardado .*InvalidStateError/);
  assert.equal(n('cajas').hidden, true);
});

// Las reglas de una hoja de estilos que le caen a una página: las que solo piden ids y clases que esa página tiene.
function leCaen(css, html) {
  const nombres = (atributo, signo) => [...html.matchAll(new RegExp(`\\b${atributo}="([^"]+)"`, 'g'))].flatMap((m) => m[1].split(/\s+/).map((x) => signo + x));
  const tiene = new Set([...nombres('id', '#'), ...nombres('class', '.')]);
  const reglas = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]+(?=\{)/g).flatMap((r) => r.split(',')).map((r) => r.trim().replace(/\s+/g, ' '));
  return reglas.filter((r) => {
    const pide = r.replace(/:not\([^)]*\)/g, '').match(/[#.][a-z][\w-]*/gi);
    return pide?.every((x) => tiene.has(x));
  });
}

test('ningún nombre de la página es ya de otra pantalla: sus estilos le caerían encima', async () => {
  const [copia, garaje, estilos, suyos] = await Promise.all(['copia.html', 'garaje.html', 'css/estilos.css', 'css/copia.css'].map((ruta) => readFile(new URL('../' + ruta, import.meta.url), 'utf8')));
  assert.deepEqual(leCaen(estilos, copia), []);
  // Y al revés: en Trabajos, css/copia.css solo viste la franja y la fila.
  assert.deepEqual(leCaen(suyos, garaje).filter((r) => !/^\.(pide|fila)-copia\b/.test(r)), []);
});
