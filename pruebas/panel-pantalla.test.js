// La pestaña Panel entera (tablero.html + js/tablero-pantalla.js + js/panel-pantalla.js), sin abrir ningún navegador: los
// módulos de verdad sobre la página de verdad (pruebas/dom-de-mentira.js) y el almacén de verdad sobre fake-indexeddb.
// Aquí va lo que el dueño hace con el dedo y lo que la pantalla le contesta. Las cuentas solas están en plata.test.js.
//
// El reloj se para en el sábado 5-dic-2026 a las 11:00: la demostración se arma con «hoy», y así noviembre da siempre las
// cuentas del plan (PLAN-NEGOCIO.md, «Las cuentas de la demostración nueva»).
//
// Lo que estas pruebas NO miran es que se vea bien: eso lo mira Edge sin ventana (LEEME, «El Panel: cómo se probó»).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { IDBFactory } from 'fake-indexeddb';
import { abrirAlmacen, crearCarro } from '../js/garaje.js';
import { crearGasto } from '../js/gastos.js';
import { cargarDemo } from '../js/demo.js';
import { ponerPagina, tocar } from './dom-de-mentira.js';

const PAGINA = new URL('../tablero.html', import.meta.url);
const HOY = new Date(2026, 11, 5, 11, 0, 0);
const dia = (mes, d, hora = 10) => new Date(2026, mes - 1, d, hora).toISOString();

let vez = 0;

// Abre el tablero como si alguien entrara a esa dirección. Cada prueba recibe una copia nueva del módulo (el «?vez=»).
async function abrirPanel(t, { url = 'http://x/taller/tablero.html?p=panel', fabrica = new IDBFactory(), ...resto } = {}) {
  t.mock.timers.enable({ apis: ['Date'], now: HOY.getTime() });
  t.mock.method(console, 'warn', () => {});
  const pagina = ponerPagina({ archivo: PAGINA, url, ...resto });
  globalThis.indexedDB = fabrica;
  vez += 1;
  await import('../js/tablero-pantalla.js?panel=' + vez);
  const pantalla = window.__tablero;
  await pantalla.listo;
  return { ...pagina, pantalla };
}

async function registroCon(preparar) {
  const fabrica = new IDBFactory();
  const almacen = await abrirAlmacen({ indexedDB: fabrica });
  await preparar(almacen);
  almacen.cerrar();
  return fabrica;
}

const conLaDemo = () => registroCon((almacen) => cargarDemo(almacen, HOY));
const entregado = (placa, cobro, cuando, mas = {}) => crearCarro({ placa, marca: 'Chevrolet', cobro, creado: dia(11, 2), entregado: cuando, ...mas }, dia(11, 2));

const oprimido = (nodo) => nodo.getAttribute('aria-pressed') === 'true';
const cifras = (n) => [n('panel-entro').textContent, n('panel-salio').textContent, n('panel-quedo-valor').textContent];
const loQueDice = (n) => [n('panel-quedo-titulo').textContent, n('panel-quedo-detalle').textContent];
const pares = (n) => n('panel-pares').todos((x) => x.tagName === 'BUTTON');
const elPar = (n, corta) => pares(n).find((b) => b.textContent === corta);
// De 0 a 1: cuánto del alto de la gráfica mide la barra de lo que entró ('entra') o de lo que salió ('sale').
const alto = (par, cual) => Number(par.buscar((x) => x.className === cual).getAttribute('style').replace('--v:', ''));
const reparto = (n) => n('panel-reparto').children.map((li) => [li.children[0].textContent, li.children[1].textContent]);
const pendientes = (n) => n('panel-para-hacer').children.map((li) => {
  const a = li.children[0];
  const [texto, valor] = a.children;
  return [texto.texto, valor ? valor.textContent : '', a.href];
});

test('la página: la pestaña Panel, sus tres períodos y la nota de que no es contabilidad', async (t) => {
  const { documento, n, pantalla } = await abrirPanel(t, { fabrica: await conLaDemo() });
  assert.equal(documento.title, 'Cabina · Panel');
  assert.equal(n('subtitulo').textContent, 'Panel');
  const pestanas = documento.raiz.buscar((x) => x.tagName === 'NAV').children;
  assert.deepEqual(pestanas.map((a) => a.textContent), ['Trabajos', 'Gastos', 'Empleados', 'Historial', 'Panel']);
  assert.deepEqual(pestanas.filter((a) => a.getAttribute('aria-current') === 'page').map((a) => a.textContent), ['Panel']);
  assert.deepEqual(['semana', 'mes', 'mes-pasado'].map((x) => n('panel-' + x).textContent), ['Esta semana', 'Diciembre', 'Noviembre']);
  assert.ok(n('panel').texto.endsWith('Es el control interno del taller: no es contabilidad ni factura electrónica.'));
  // Los números son inventados, y se dice donde se leen.
  assert.equal(n('vista-nota').seVe, true);
  assert.equal(n('vista-nota').textContent, 'Estos números son de la demostración: carros, empleados y gastos inventados.');
  await pantalla.mostrar('historial');
  assert.equal(n('panel').hidden, true);
});

test('abre en el mes que va corriendo: lo que va hasta hoy, y lo que falta pagar que todavía no está restado', async (t) => {
  const { n } = await abrirPanel(t, { fabrica: await conLaDemo() });
  assert.deepEqual([oprimido(n('panel-semana')), oprimido(n('panel-mes')), oprimido(n('panel-mes-pasado'))], [false, true, false]);
  assert.deepEqual(cifras(n), ['$ 2.900.000', '$ 3.716.000', '-$ 816.000']);
  assert.equal(n('panel-entregados').textContent, '2 carros entregados');
  assert.deepEqual(loQueDice(n), ['Diciembre, hasta hoy: salió más de lo que entró', 'Es lo que falta para quedar a ras. Falta pagar $ 1.496.000 que todavía no está restado.']);
  assert.equal(n('panel-quedo').className, 'tarjeta quedo falta');
  // El último renglón de «en qué se fue» no puede decir «lo que te quedó» si no quedó nada.
  assert.deepEqual(reparto(n).at(-1), ['Lo que falta · entró menos salió', '-$ 816.000']);
});

test('noviembre: las cuentas del plan, en qué se fue la plata y los trabajos', async (t) => {
  const { n } = await abrirPanel(t, { fabrica: await conLaDemo() });
  await tocar(n('panel-mes-pasado'));
  assert.deepEqual([oprimido(n('panel-semana')), oprimido(n('panel-mes')), oprimido(n('panel-mes-pasado'))], [false, false, true]);
  assert.deepEqual(cifras(n), ['$ 21.300.000', '$ 15.870.000', '$ 5.430.000']);
  assert.equal(n('panel-entregados').textContent, '14 carros entregados');
  assert.deepEqual(loQueDice(n), ['Ganancia de noviembre: lo que te quedó', 'De cada $ 100 que entraron te quedaron $ 25.']);
  assert.equal(n('panel-quedo').className, 'tarjeta quedo gano');
  assert.equal(n('panel-en-que').textContent, 'En qué se fue la plata de noviembre');
  assert.deepEqual(reparto(n), [
    ['Pago a pintores y latoneros · 95 piezas', '$ 8.550.000'],
    ['Insumos · pintura, barniz, thinner… 31 compras', '$ 3.460.000'],
    ['Arriendo · los dos locales', '$ 3.200.000'],
    ['Servicios · luz, agua e internet', '$ 660.000'],
    ['Lo que te quedó · entró menos salió', '$ 5.430.000'],
  ]);
  // La tira mide su parte de lo que salió: 8.550.000 de 15.870.000.
  const tira = n('panel-reparto').children[0].buscar((x) => x.tagName === 'I');
  assert.equal(tira.getAttribute('style'), 'width:53.9%');
  assert.deepEqual([n('panel-hechos-titulo').textContent, n('panel-hechos').textContent], ['Hechos en noviembre', '14']);
  assert.deepEqual([n('panel-en-curso').textContent, n('panel-pendientes').textContent], ['5', '3']);

  await tocar(n('panel-semana'));
  assert.deepEqual(cifras(n), ['$ 2.900.000', '$ 3.883.000', '-$ 983.000']);
  assert.equal(n('panel-hechos-titulo').textContent, 'Hechos esta semana');
  assert.equal(n('panel-en-que').textContent, 'En qué se fue la plata de esta semana');
});

test('semana por semana: ocho pares de barras, y tocar una dice cuánto entró, cuánto salió y por qué', async (t) => {
  const { n } = await abrirPanel(t, { fabrica: await conLaDemo() });
  assert.deepEqual(pares(n).map((b) => b.textContent), ['12-oct', '19-oct', '26-oct', '2-nov', '9-nov', '16-nov', '23-nov', 'esta']);
  assert.deepEqual(pares(n).filter(oprimido).map((b) => b.textContent), ['esta']);
  assert.equal(n('panel-lectura').textContent, 'Esta semanaEntró $ 2.900.000 y salió $ 3.883.000: faltaron $ 983.000, porque se pagó el arriendo de Local 1.');
  assert.equal(n('panel-mejor').textContent, 'Mejor semana: 16-nov, $ 6.300.000');
  assert.deepEqual(n('panel-eje').children.map((x) => x.textContent), ['0', '2 M', '4 M', '6 M']);
  assert.equal(n('panel-rayas').children.length, 4);

  // Las barras miden lo que dicen: 6,3 millones contra 5,4, y las dos series con la misma regla.
  const mejor = elPar(n, '16-nov');
  assert.ok(Math.abs(alto(mejor, 'entra') / alto(elPar(n, '23-nov'), 'entra') - 6300000 / 5400000) < 0.001);
  assert.ok(Math.abs(alto(mejor, 'entra') / alto(mejor, 'sale') - 6300000 / 3262000) < 0.001);
  assert.ok(pares(n).every((b) => alto(b, 'entra') < 1 && alto(b, 'sale') < 1), 'ninguna se sale por arriba');

  await tocar(mejor);
  assert.deepEqual(pares(n).filter(oprimido).map((b) => b.textContent), ['16-nov']);
  assert.equal(n('panel-lectura').textContent, 'Semana del 16 nov al 22 novEntró $ 6.300.000 y salió $ 3.262.000: quedaron $ 3.038.000.');
  // Quien no ve las barras las oye completas, sin tener que tocarlas una por una; en el computador sale al pasar el ratón.
  assert.equal(mejor.getAttribute('aria-label'), 'Semana del 16 nov al 22 nov: entró $ 6.300.000, salió $ 3.262.000, quedaron $ 3.038.000');
  assert.equal(mejor.title, mejor.getAttribute('aria-label'));
  // Las semanas no dependen del período de arriba: la que se tocó sigue ahí.
  await tocar(n('panel-mes-pasado'));
  assert.deepEqual(pares(n).filter(oprimido).map((b) => b.textContent), ['16-nov']);
});

test('una semana sin movimiento no dibuja barra, y una con poquito se alcanza a ver', async (t) => {
  const fabrica = await registroCon(async (almacen) => {
    await almacen.guardar(entregado('AAA111', 5000000, dia(12, 1)));
    await almacen.guardarGasto(crearGasto({ tipo: 'insumo', que: 'lija', valor: 3000, fecha: dia(11, 24), pagado: true }, dia(11, 24)));
  });
  const { n } = await abrirPanel(t, { fabrica });
  assert.deepEqual([alto(elPar(n, '16-nov'), 'entra'), alto(elPar(n, '16-nov'), 'sale')], [0, 0]);
  const poquito = alto(elPar(n, '23-nov'), 'sale');
  assert.ok(poquito >= 0.015 && poquito < 0.05, String(poquito));
  await tocar(elPar(n, '16-nov'));
  assert.equal(n('panel-lectura').textContent, 'Semana del 16 nov al 22 novEntró $ 0 y salió $ 0: sin movimiento.');
});

test('las ocho semanas en números: de esta para atrás, con la que quedó debiendo marcada', async (t) => {
  const { documento, n } = await abrirPanel(t, { fabrica: await conLaDemo() });
  const grupo = documento.raiz.buscar((x) => x.className === 'semanas-numeros');
  assert.equal(n('panel-numeros').seVe, false);
  await tocar(grupo.children[0]);
  assert.equal(n('panel-numeros').seVe, true);
  const filas = n('panel-numeros').children.map((tr) => tr.children.map((c) => c.textContent));
  assert.equal(filas.length, 8);
  assert.deepEqual(filas[0], ['Esta semana', '$ 2.900.000', '$ 3.883.000', '-$ 983.000']);
  assert.deepEqual(filas[2], ['Del 16-nov', '$ 6.300.000', '$ 3.262.000', '$ 3.038.000']);
  assert.deepEqual(n('panel-numeros').children.map((tr) => tr.children[3].className), ['falta', '', '', '', '', '', '', '']);
});

test('para estar pendiente: lo que falta por cobrar y por pagar, cada cosa con la pantalla donde se arregla', async (t) => {
  const { n } = await abrirPanel(t, { fabrica: await conLaDemo() });
  assert.deepEqual(pendientes(n), [
    ['Por cobrar 5 carros en el taller · otros 3 sin su cobro anotado', '$ 4.150.000', 'garaje.html'],
    ['Arriendo · Local 2 Vence el jue 10-dic · faltan 5 días', '$ 1.400.000', 'gastos.html?p=fijos'],
    ['Agua · Local 1 Vence el mar 15-dic · faltan 10 días', '$ 96.000', 'gastos.html?p=fijos'],
    ['Un gasto sin recibo Lija · 400 y 600, 1 caja, mié 2-dic', '$ 58.000', 'gastos.html'],
  ]);
  assert.equal(n('panel-nada').hidden, true);
});

test('sin nada pendiente lo dice, y un renglón sin plata no muestra un cero', async (t) => {
  const { n, pantalla } = await abrirPanel(t, { fabrica: await registroCon((almacen) => almacen.guardar(entregado('AAA111', 700000, dia(12, 1)))) });
  assert.deepEqual(pendientes(n), []);
  assert.equal(n('panel-nada').seVe, true);
  assert.equal(n('panel-nada').textContent, 'Con lo que está anotado no hay nada pendiente. Aquí salen los cobros, los pagos que se vencen y lo que quedó sin anotar.');
  await pantalla.almacen.guardar(entregado('BBB222', 0, dia(12, 1)));
  await pantalla.recargar();
  assert.deepEqual(pendientes(n), [['Entregado sin cobro anotado BBB222. Esa plata no está en lo que entró.', '', 'index.html?placa=BBB222']]);
  assert.equal(n('panel-nada').hidden, true);
});

test('un taller que solo hace mecánica no lee «no hay nada pendiente»: el Panel dice qué falta para que su plata cuente', async (t) => {
  const mecanica = { trabajos: [{ id: 'pastillas-del', nombre: 'Cambio de pastillas delanteras' }], valor: 280000, dicho: 'cambiarle las pastillas' };
  const deMecanica = (mas = {}) => crearCarro({ placa: 'AAA111', mecanica, creado: dia(12, 1), ...mas });
  const { n, pantalla } = await abrirPanel(t, { fabrica: await registroCon((almacen) => almacen.guardar(deMecanica())) });
  assert.deepEqual(cifras(n), ['$ 0', '$ 0', '$ 0'], 'lo que se le dijo al cliente no se suma');
  assert.equal(n('panel-nada').hidden, true);
  assert.deepEqual(pendientes(n), [
    ['Un carro de mecánica sin entregar AAA111. Cuando lo entregues, toca aquí: arriba a la derecha anotas el cobro y lo marcas entregado. Sin eso su plata no cuenta.', '', 'index.html?placa=AAA111'],
  ]);
  // Entregado y con su cobro, su plata entra y el aviso se va.
  await pantalla.almacen.guardar(deMecanica({ cobro: 300000, entregado: dia(12, 4) }));
  await pantalla.recargar();
  assert.deepEqual(cifras(n), ['$ 300.000', '$ 0', '$ 300.000']);
  assert.deepEqual(pendientes(n), []);
  assert.equal(n('panel-nada').seVe, true);
});

test('un taller sin nada anotado: no inventa cifras, dice de dónde salen, y la demostración se carga desde aquí', async (t) => {
  const { n } = await abrirPanel(t);
  assert.equal(n('panel-vacio').seVe, true);
  assert.equal(n('panel-vacio').textContent, 'Todavía no hay plata que contar. Sale sola: lo que entró, cuando entregas un carro con su cobro; lo que salió, cuando una pieza queda terminada o anotas un gasto.');
  assert.equal(n('panel-cuentas').hidden, true);
  assert.equal(n('panel-periodos').hidden, true);
  assert.equal(n('demo-boton').textContent, 'Cargar demostración');
  await tocar(n('demo-boton'));
  assert.equal(n('panel-vacio').hidden, true);
  assert.equal(n('panel-periodos').seVe, true);
  assert.deepEqual(cifras(n), ['$ 2.900.000', '$ 3.716.000', '-$ 816.000']);
});

test('un taller que ya tiene carros pero no ha cobrado ni gastado: ceros, sin verde ni naranja', async (t) => {
  const { n } = await abrirPanel(t, { fabrica: await registroCon((almacen) => almacen.guardar(crearCarro({ placa: 'AAA111', marca: 'Mazda' }))) });
  assert.equal(n('panel-vacio').hidden, true);
  assert.deepEqual(cifras(n), ['$ 0', '$ 0', '$ 0']);
  assert.equal(n('panel-entregados').textContent, 'ningún carro entregado');
  assert.equal(n('panel-quedo').className, 'tarjeta quedo');
  assert.deepEqual(n('panel-eje').children.map((x) => x.textContent), ['0']);
  assert.equal(n('panel-mejor').textContent, '');
  assert.deepEqual(reparto(n).at(-1), ['Lo que te quedó · entró menos salió', '$ 0']);
});

test('lo del taller y lo de la demostración no se suman, y el interruptor cambia todo el Panel', async (t) => {
  const fabrica = await registroCon(async (almacen) => {
    await cargarDemo(almacen, HOY);
    await almacen.guardar(entregado('JPX248', 900000, dia(12, 2)));
    await almacen.guardarGasto(crearGasto({ tipo: 'insumo', que: 'pintura', valor: 150000, fecha: dia(12, 3), pagado: true }, dia(12, 3)));
  });
  const { n } = await abrirPanel(t, { fabrica });
  assert.equal(n('vistas').seVe, true);
  assert.deepEqual(cifras(n), ['$ 900.000', '$ 150.000', '$ 750.000']);
  assert.equal(n('panel-entregados').textContent, '1 carro entregado');
  assert.deepEqual(pendientes(n), [['Un gasto sin recibo Pintura, jue 3-dic', '$ 150.000', 'gastos.html']]);
  await tocar(n('vista-demo'));
  assert.deepEqual(cifras(n), ['$ 2.900.000', '$ 3.716.000', '-$ 816.000']);
  assert.equal(pendientes(n).length, 4);
  await tocar(n('vista-real'));
  assert.deepEqual(cifras(n), ['$ 900.000', '$ 150.000', '$ 750.000']);
});

test('un gasto del taller, solo, ya cuenta como lo del taller en las tres pestañas de esta página', async (t) => {
  // Con la demostración cargada y un solo recibo de verdad: si cada pestaña decidiera por su cuenta, el Panel hablaría
  // del taller y el Historial de la demostración, con el mismo interruptor encima.
  const fabrica = await registroCon(async (almacen) => {
    await cargarDemo(almacen, HOY);
    await almacen.guardarGasto(crearGasto({ tipo: 'insumo', que: 'pintura', valor: 150000, fecha: dia(12, 3), pagado: true }, dia(12, 3)));
  });
  const { n, pantalla } = await abrirPanel(t, { fabrica });
  assert.deepEqual(cifras(n), ['$ 0', '$ 150.000', '-$ 150.000']);
  assert.deepEqual([n('vistas').seVe, oprimido(n('vista-real'))], [true, true]);
  await pantalla.mostrar('historial');
  assert.deepEqual([n('vistas').seVe, oprimido(n('vista-real')), n('hist-carros').textContent], [true, true, '0']);
});

test('si un carro entregado llevó mecánica, avisa que lo del mecánico no está restado', async (t) => {
  const mecanica = { trabajos: [{ id: 'pastillas-del', nombre: 'Cambio de pastillas delanteras' }], valor: 280000, dicho: 'cambiarle las pastillas' };
  const { n, pantalla } = await abrirPanel(t, { fabrica: await registroCon((almacen) => almacen.guardar(entregado('AAA111', 700000, dia(12, 1)))) });
  assert.equal(n('panel-mecanica').hidden, true);
  await pantalla.almacen.guardar(entregado('BBB222', 450000, dia(12, 1), { mecanica }));
  await pantalla.recargar();
  assert.equal(n('panel-mecanica').seVe, true);
  assert.equal(n('panel-mecanica').textContent, 'Uno de los carros entregados llevó mecánica. Lo que le toca al mecánico no está restado: la app todavía no sabe cuánto gana.');
  await pantalla.almacen.guardar(entregado('CCC333', 450000, dia(12, 1), { mecanica }));
  await pantalla.recargar();
  assert.equal(n('panel-mecanica').textContent, '2 de los carros entregados llevaron mecánica. Lo que le toca al mecánico no está restado: la app todavía no sabe cuánto gana.');
  // En un período sin esos carros no hay nada que avisar.
  await tocar(n('panel-mes-pasado'));
  assert.equal(n('panel-mecanica').hidden, true);
});

test('el enlace de antes, ?p=indicadores, abre el Panel', async (t) => {
  const { n } = await abrirPanel(t, { url: 'http://x/taller/tablero.html?p=indicadores', fabrica: await conLaDemo() });
  assert.equal(n('panel').seVe, true);
  assert.equal(location.href, 'http://x/taller/tablero.html?p=panel');
});

test('al devolverse de la pantalla donde se arregló algo, el Panel vuelve a contar', async (t) => {
  const { n, pantalla, avisarALaVentana } = await abrirPanel(t, { fabrica: await registroCon((almacen) => almacen.guardar(entregado('AAA111', 0, dia(12, 1)))) });
  assert.equal(cifras(n)[0], '$ 0');
  await pantalla.almacen.guardar(entregado('AAA111', 700000, dia(12, 1)));
  // Al abrirla de cero el navegador también avisa, sin `persisted`: ahí ya se leyó todo.
  await Promise.all(avisarALaVentana('pageshow', { persisted: false }));
  assert.equal(cifras(n)[0], '$ 0');
  await Promise.all(avisarALaVentana('pageshow', { persisted: true }));
  assert.equal(cifras(n)[0], '$ 700.000');
});

test('tablero.html carga css/negocio.css, y de ahí solo le caen los estilos del Panel', async () => {
  const [pagina, negocio] = await Promise.all(['tablero.html', 'css/negocio.css'].map((ruta) => readFile(new URL('../' + ruta, import.meta.url), 'utf8')));
  assert.ok(pagina.indexOf('css/negocio.css') > pagina.indexOf('css/estilos.css'), 'después de estilos.css, que es de donde toma los colores');
  const [deGastos, delPanel] = negocio.split('/* ---------- El Panel');
  assert.ok(delPanel, 'los estilos del Panel van juntos, al final');
  const tiene = new Set([...pagina.matchAll(/\b(id|class)="([^"]+)"/g)].flatMap(([, que, nombres]) => nombres.split(/\s+/).map((x) => (que === 'id' ? '#' : '.') + x)));
  const reglas = deGastos.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]+(?=\{)/g).flatMap((r) => r.split(',')).map((r) => r.trim());
  const leCaen = reglas.filter((r) => (r.match(/[#.][a-z][\w-]*/gi) || []).every((x) => tiene.has(x)));
  assert.deepEqual(leCaen, ['.nota-control']);
});
