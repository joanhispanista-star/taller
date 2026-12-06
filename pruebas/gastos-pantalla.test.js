// La pantalla Gastos entera (gastos.html + js/gastos-pantalla.js), sin abrir ningún navegador: el módulo de verdad
// sobre la página de verdad (pruebas/dom-de-mentira.js) y el almacén de verdad sobre fake-indexeddb. Aquí se prueba
// lo que la persona hace con el dedo (anotar una compra con la foto del recibo, pagar el arriendo, cargar la
// demostración) y lo que la pantalla le contesta. Las cuentas solas están en gastos.test.js.
//
// El reloj se para en el sábado 5-dic-2026 a las 11:00: la demostración se arma con «hoy», y así da siempre las
// cifras del plan (PLAN-NEGOCIO.md, fase 3). Solo se para la fecha: los temporizadores siguen andando, que
// fake-indexeddb los necesita.
//
// Lo que estas pruebas NO miran es que se vea bien: eso lo mira Edge sin ventana (LEEME, «Gastos: cómo se probó»).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { abrirAlmacen } from '../js/garaje.js';
import { INSUMOS, SERVICIOS } from '../js/gastos.js';
import { campoDeFecha } from '../js/gastos-cuentas.js';
import { PREGUNTA_AL_QUITAR, cargarDemo } from '../js/demo.js';
import { escoger, escribir, espera, ponerArchivo, ponerPagina, tocar } from './dom-de-mentira.js';

const PAGINA = new URL('../gastos.html', import.meta.url);
const HOY = new Date(2026, 11, 5, 11, 0, 0);
const CLAVE_VISTA = 'taller-pintura:vista';
const NOTA_DE_CONTROL = 'Es el control interno del taller: no es contabilidad ni factura electrónica (DIAN). Los gastos y las fotos de los recibos se guardan solo en este teléfono.';
// Los primeros bytes de un JPEG y algo más: en Node no hay cómo reducir una foto, así que se guarda como vino.
const BYTES_DE_FOTO = [255, 216, 255, 224, 1, 2, 3];
const unaFoto = () => new Blob([new Uint8Array(BYTES_DE_FOTO)], { type: 'image/jpeg' });

let vez = 0;

// Abre la pantalla como si alguien entrara a gastos.html. Cada prueba recibe una copia nueva del módulo (el «?vez=»):
// la pantalla guarda su estado en el módulo, como en el navegador lo guarda la pestaña.
async function abrirGastos(t, { url = 'http://x/taller/gastos.html', fabrica = new IDBFactory(), ...resto } = {}) {
  t.mock.timers.enable({ apis: ['Date'], now: HOY.getTime() });
  t.mock.method(console, 'warn', () => {});
  const pagina = ponerPagina({ archivo: PAGINA, url, ...resto });
  globalThis.indexedDB = fabrica;
  vez += 1;
  await import('../js/gastos-pantalla.js?vez=' + vez);
  const pantalla = window.__gastos;
  await pantalla.listo;
  return { ...pagina, pantalla };
}

// Un registro que ya trae cosas guardadas de antes de abrir la pantalla.
async function registroCon(preparar) {
  const fabrica = new IDBFactory();
  const almacen = await abrirAlmacen({ indexedDB: fabrica });
  await preparar(almacen);
  almacen.cerrar();
  return fabrica;
}

const conLaDemo = () => registroCon((almacen) => cargarDemo(almacen, HOY));

const esFila = (x) => x.className === 'gasto';
const elBoton = (texto) => (x) => x.tagName === 'BUTTON' && x.textContent === texto;
const chipDe = (caja, texto) => caja.children.find((b) => b.textContent === texto);
const textos = (caja) => caja.children.map((x) => x.textContent);
const oprimido = (boton) => boton.getAttribute('aria-pressed') === 'true';
// Los grupos (semanas de compras o meses de servicios): si están abiertos y lo que dice su título.
const titulos = (caja) => caja.children.map((g) => (g.open ? '▾ ' : '▸ ') + g.children[0].texto);
// Lo que quedó guardado de un gasto, sin las fechas exactas (la hora depende de cuándo se anotó).
const loGuardado = (g) => ({ tipo: g.tipo, que: g.que, detalle: g.detalle, valor: g.valor, dia: campoDeFecha(g.fecha), mes: g.mes, local: g.local, placa: g.placa, pagado: g.pagado, demo: g.demo });

test('gastos.html: dice que no es contabilidad, y el recibo se puede tomar o escoger', async (t) => {
  const { documento, n } = await abrirGastos(t);
  assert.equal(documento.title, 'Cabina · Gastos');
  // La nota va en la página, a la vista, no en una hoja que haya que abrir.
  assert.ok(documento.body.buscar((x) => x.tagName === 'MAIN').texto.includes(NOTA_DE_CONTROL));
  // Sin `capture`: con él, el celular solo deja tomar la foto, y el recibo del arriendo suele ser un pantallazo.
  const archivo = n('gasto-recibo-archivo');
  assert.equal(archivo.type, 'file');
  assert.equal(archivo.accept, 'image/*');
  assert.equal(archivo.getAttribute('capture'), null);
  assert.equal(archivo.hidden, true);
  // La plata se escribe con el teclado de números, y lo que falta lo dice la app, no el globo del navegador.
  for (const id of ['gasto-valor', 'local-arriendo', 'local-dia']) assert.equal(n(id).getAttribute('inputmode'), 'numeric', id);
  for (const id of ['gasto-forma', 'local-forma']) assert.notEqual(n(id).getAttribute('novalidate'), null, id);
  assert.deepEqual(documento.raiz.todos((x) => x.getAttribute('required') !== null), []);
  // Las tres páginas con letrero traen las mismas cinco pestañas, y aquí la de Gastos es la que está puesta.
  const pestanas = documento.raiz.buscar((x) => x.tagName === 'NAV').children;
  assert.deepEqual(pestanas.map((a) => a.textContent), ['Trabajos', 'Gastos', 'Empleados', 'Historial', 'Indicadores']);
  assert.deepEqual(pestanas.filter((a) => a.getAttribute('aria-current') === 'page').map((a) => a.textContent), ['Gastos']);
});

test('sin nada anotado: lo dice en las dos mitades, ofrece la demostración y no inventa cifras', async (t) => {
  const { documento, n } = await abrirGastos(t);
  assert.equal(n('insumos').hidden, false);
  assert.equal(n('fijos').hidden, true);
  assert.equal(oprimido(n('parte-insumos')), true);
  assert.equal(n('vistas').hidden, true, 'sin demostración no hay nada que escoger');
  assert.equal(n('vista-nota').hidden, true);
  assert.equal(n('aviso').hidden, true);
  assert.equal(n('insumos-vacio').hidden, false);
  assert.equal(n('filtros').hidden, true);
  assert.deepEqual(n('semanas').children, []);
  assert.equal(n('fijos-cuenta').hidden, true);
  assert.equal(n('parte-fijos').getAttribute('aria-label'), 'Arriendo y servicios');
  assert.equal(n('demo').hidden, false);
  assert.equal(n('demo-boton').textContent, 'Cargar demostración');
  assert.equal(n('demo-quitar').hidden, true);
  assert.ok(n('demo-texto').textContent.includes('y los gastos de esas semanas (insumos, arriendo de dos locales y servicios)'));

  await tocar(n('parte-fijos'));
  assert.equal(location.href, 'http://x/taller/gastos.html?p=fijos', 'la mitad queda en la dirección: al recargar se vuelve a ella');
  assert.equal(n('insumos').hidden, true);
  assert.equal(n('fijos').hidden, false);
  assert.equal(n('mes-titulo').textContent, 'Diciembre de 2026');
  assert.equal(n('mes-arriendo').textContent, '');
  assert.equal(n('locales-vacio').hidden, false);
  assert.equal(n('servicios-vacio').hidden, false);
  assert.deepEqual(n('locales').children, []);
  assert.deepEqual(n('servicios').children, []);
  assert.ok(documento.body.texto.includes(NOTA_DE_CONTROL), 'la nota se lee también en la otra mitad');

  await tocar(n('parte-insumos'));
  assert.equal(location.href, 'http://x/taller/gastos.html');
});

test('anotar una compra del taller con la foto del recibo: lo que falta se dice, y queda en su semana', async (t) => {
  const { documento, n, pantalla } = await abrirGastos(t);
  await tocar(n('anotar-gasto'));
  assert.equal(n('hoja-gasto').open, true);
  assert.equal(n('gasto-titulo').textContent, 'Anotar gasto');
  // En lo del taller no hay nada de práctica que avisar, ni locales ni carros que ofrecer todavía.
  assert.equal(n('gasto-practica').hidden, true);
  assert.equal(n('gasto-nota').hidden, true);
  assert.equal(n('gasto-local-caja').hidden, true);
  assert.equal(n('gasto-placa-caja').hidden, true);
  assert.equal(n('gasto-pagado-caja').hidden, true);
  assert.equal(n('gasto-borrar').hidden, true);
  assert.equal(n('gasto-que-titulo').textContent, '¿Qué se compró?');
  assert.deepEqual(textos(n('gasto-que')), [...INSUMOS.map((x) => x.nombre), 'Otro']);
  assert.equal(textos(n('gasto-que'))[0], 'Pintura');
  assert.equal(n('gasto-valor-titulo').textContent, '¿Cuánto costó?');
  assert.equal(n('gasto-fecha-titulo').textContent, '¿Cuándo?');
  assert.equal(n('gasto-fecha').value, '2026-12-05', 'llega con la fecha de hoy');
  assert.equal(n('gasto-fecha').max, '2026-12-05');
  assert.equal(n('gasto-recibo-ver').hidden, true);
  assert.equal(n('gasto-recibo-texto').textContent, 'Todavía sin foto. Se puede guardar así y ponerla después.');
  assert.equal(n('gasto-recibo-boton').textContent, 'Tomar o escoger la foto');
  assert.equal(n('gasto-guardar').textContent, 'Guardar gasto');

  // Guardar sin escoger qué fue, y después sin decir cuánto.
  await tocar(n('gasto-guardar'));
  assert.equal(n('gasto-falta').hidden, false);
  assert.equal(n('gasto-falta').textContent, 'Escoge qué se compró.');
  await tocar(chipDe(n('gasto-que'), 'Pintura'));
  assert.equal(n('gasto-falta').hidden, true, 'al escoger, el aviso se va');
  assert.deepEqual(n('gasto-que').children.filter(oprimido).map((b) => b.textContent), ['Pintura']);
  assert.equal(n('gasto-detalle-titulo').textContent, 'Detalle (color, cantidad…)');
  await tocar(n('gasto-guardar'));
  assert.equal(n('gasto-falta').textContent, 'Falta cuánto costó.');
  assert.equal(documento.activeElement, n('gasto-valor'), 'y deja el cursor donde falta');

  await escribir(n('gasto-valor'), '290000');
  assert.equal(n('gasto-valor').value, '290.000', 'con los puntos se ve si sobra o falta un cero');
  await escribir(n('gasto-detalle'), 'base gris, 1 galón');

  // El recibo: un PDF no es una foto, y se dice qué hacer; una foto sí.
  await tocar(n('gasto-recibo-boton'));
  await ponerArchivo(n('gasto-recibo-archivo'), new Blob(['%PDF-1.4'], { type: 'application/pdf' }));
  assert.equal(n('gasto-falta').textContent, 'Eso no es una foto. Si el recibo está en PDF, tómale un pantallazo y escoge el pantallazo.');
  assert.equal(n('gasto-recibo-ver').hidden, true);
  await tocar(n('gasto-recibo-boton'));
  await ponerArchivo(n('gasto-recibo-archivo'), unaFoto());
  assert.equal(n('gasto-falta').hidden, true);
  assert.equal(n('gasto-recibo-ver').hidden, false);
  assert.ok(n('gasto-recibo-foto').src.startsWith('blob:'));
  assert.equal(n('gasto-recibo-texto').textContent, 'Foto nueva: queda guardada al tocar «Guardar».');
  assert.equal(n('gasto-recibo-boton').textContent, 'Cambiar la foto');

  // Una compra no puede ser de mañana.
  await escoger(n('gasto-fecha'), '2026-12-06');
  await tocar(n('gasto-guardar'));
  assert.equal(n('gasto-falta').textContent, 'Ese día todavía no llega.');
  assert.equal(documento.activeElement, n('gasto-fecha'));
  assert.deepEqual(await pantalla.almacen.listarGastos(), [], 'con algo mal no se guarda nada');

  await escoger(n('gasto-fecha'), '2026-12-04');
  await tocar(n('gasto-guardar'));
  assert.equal(n('hoja-gasto').open, false);
  assert.equal(pantalla.forma, null);

  const guardados = await pantalla.almacen.listarGastos();
  assert.equal(guardados.length, 1);
  assert.deepEqual(loGuardado(guardados[0]), { tipo: 'insumo', que: 'pintura', detalle: 'base gris, 1 galón', valor: 290000, dia: '2026-12-04', mes: '', local: '', placa: '', pagado: true, demo: false });
  const recibo = await pantalla.almacen.verRecibo(guardados[0].recibo);
  assert.deepEqual([...new Uint8Array(await recibo.foto.arrayBuffer())], BYTES_DE_FOTO, 'la foto que se guardó es la que se escogió');
  assert.equal(recibo.foto.type, 'image/jpeg');

  // Y se ve: en la semana de hoy, abierta, con su recibo.
  assert.equal(n('insumos-vacio').hidden, true);
  assert.equal(n('aviso').hidden, true);
  assert.equal(n('vistas').hidden, true, 'solo hay de lo del taller: no hay nada que escoger');
  assert.equal(n('filtros').hidden, true, 'con una sola compra, con recibo y sin locales, no hay por qué filtrar');
  assert.deepEqual(titulos(n('semanas')), ['▾ Esta semana · 1 compra $ 290.000']);
  assert.equal(n('semanas').buscar(esFila).texto, 'Pin Pintura · base gris, 1 galón Vie 4-dic $ 290.000 recibo guardado');
  // La demostración sigue ofreciéndose aparte: lo anotado no la carga ni la toca.
  assert.equal(n('demo-boton').textContent, 'Cargar demostración');
});

test('mirar, corregir y borrar una compra: la foto se ve en grande y se va con el gasto', async (t) => {
  let respuesta = false;
  const fechaDeLaCompra = new Date(2026, 11, 2, 9, 30, 0).toISOString();
  const fabrica = await registroCon((almacen) =>
    almacen.guardarGasto({ id: 'compra-1', tipo: 'insumo', que: 'lija', detalle: '400, 1 caja', valor: 58000, fecha: fechaDeLaCompra }, { foto: unaFoto(), miniatura: unaFoto(), ancho: 0, alto: 0 }, HOY.toISOString()),
  );
  const { n, pantalla, preguntas } = await abrirGastos(t, { fabrica, confirmar: () => respuesta });
  assert.equal(n('semanas').buscar(esFila).texto, 'Lij Lija · 400, 1 caja Mié 2-dic $ 58.000 recibo guardado');

  await tocar(n('semanas').buscar(esFila));
  assert.equal(n('gasto-titulo').textContent, 'Lija · 400, 1 caja');
  assert.deepEqual(n('gasto-que').children.filter(oprimido).map((b) => b.textContent), ['Lija']);
  assert.equal(n('gasto-detalle').value, '400, 1 caja');
  assert.equal(n('gasto-valor').value, '58.000');
  assert.equal(n('gasto-fecha').value, '2026-12-02');
  assert.equal(n('gasto-practica').hidden, true);
  assert.equal(n('gasto-borrar').hidden, false);
  assert.equal(n('gasto-borrar').textContent, 'Borrar este gasto');
  // La foto guardada llega un momento después de abrir la hoja, y se puede ver grande.
  await espera(20);
  assert.equal(n('gasto-recibo-ver').hidden, false);
  assert.equal(n('gasto-recibo-texto').textContent, 'Toca la foto para verla grande.');
  assert.equal(n('gasto-recibo-boton').textContent, 'Cambiar la foto');
  await tocar(n('gasto-recibo-ver'));
  assert.equal(n('foto-entera').open, true);
  assert.ok(n('foto-entera-foto').src.startsWith('blob:'));
  assert.equal(n('foto-entera-foto').src, n('gasto-recibo-foto').src);
  await tocar(n('foto-entera-cerrar'));
  assert.equal(n('foto-entera').open, false);
  assert.equal(n('hoja-gasto').open, true, 'cerrar la foto no cierra el gasto');

  // Corregir el valor: es el mismo gasto, con su misma foto y su misma hora.
  await escribir(n('gasto-valor'), '61000');
  await tocar(n('gasto-guardar'));
  const [corregido] = await pantalla.almacen.listarGastos();
  assert.equal((await pantalla.almacen.listarGastos()).length, 1);
  assert.equal(corregido.id, 'compra-1');
  assert.equal(corregido.valor, 61000);
  assert.equal(corregido.fecha, fechaDeLaCompra, 'sin cambiarle el día, la fecha conserva su hora');
  assert.ok(corregido.recibo > 0);
  assert.deepEqual([...new Uint8Array(await (await pantalla.almacen.verRecibo(corregido.recibo)).foto.arrayBuffer())], BYTES_DE_FOTO);
  assert.equal(n('semanas').buscar(esFila).texto, 'Lij Lija · 400, 1 caja Mié 2-dic $ 61.000 recibo guardado');

  // Borrar pregunta primero, diciendo qué se va. Con un «no», nada cambia.
  await tocar(n('semanas').buscar(esFila));
  await tocar(n('gasto-borrar'));
  assert.deepEqual(preguntas, ['¿Borrar «Lija · 400, 1 caja», de $ 61.000? Se va también la foto de su recibo. No se puede deshacer.']);
  assert.equal(n('hoja-gasto').open, true);
  assert.equal((await pantalla.almacen.listarGastos()).length, 1);
  respuesta = true;
  await tocar(n('gasto-borrar'));
  assert.equal(n('hoja-gasto').open, false);
  assert.deepEqual(await pantalla.almacen.listarGastos(), []);
  assert.equal(await pantalla.almacen.verRecibo(corregido.recibo), null, 'la foto del recibo se fue con el gasto');
  assert.equal(n('insumos-vacio').hidden, false);
  assert.deepEqual(n('semanas').children, []);
});

test('la demostración en Gastos: las semanas, los filtros y lo fijo del mes, con las cifras del plan', async (t) => {
  const sesion = new Map();
  const { documento, n, pantalla, preguntas } = await abrirGastos(t, { sesion });
  await tocar(n('demo-boton'));
  assert.equal(sesion.get(CLAVE_VISTA), 'demo', 'quien la carga quiere verla');
  assert.equal(pantalla.gastos.length, 79);
  assert.equal(pantalla.locales.length, 2);
  assert.ok(pantalla.gastos.every((g) => g.demo) && pantalla.locales.every((l) => l.demo));
  // Solo hay demostración: no hay nada que escoger, pero se dice que todo es inventado.
  assert.equal(n('vistas').hidden, true);
  assert.equal(n('vista-nota').hidden, false);
  assert.equal(n('vista-nota').textContent, 'Estos gastos son de la demostración: locales, compras y recibos inventados.');

  // Ocho semanas, las dos primeras abiertas. La de esta semana es la del plan: 7 compras por $ 961.000, una sin recibo.
  assert.deepEqual(titulos(n('semanas')), [
    '▾ Esta semana · 7 compras $ 961.000',
    '▾ La semana pasada · 9 compras $ 1.120.000',
    '▸ Semana del 16 nov al 22 nov · 7 compras $ 742.000',
    '▸ Semana del 9 nov al 15 nov · 6 compras $ 688.000',
    '▸ Semana del 2 nov al 8 nov · 7 compras $ 743.000',
    '▸ Semana del 26 oct al 1 nov · 6 compras $ 718.000',
    '▸ Semana del 19 oct al 25 oct · 8 compras $ 1.121.000',
    '▸ Semana del 12 oct al 18 oct · 5 compras $ 614.000',
  ]);
  const deEstaSemana = n('semanas').children[0].todos(esFila);
  assert.equal(deEstaSemana.length, 7);
  assert.equal(deEstaSemana[0].texto, 'Pin Pintura · base gris, 1 galón Vie 4-dic · Local 2 · para DEM007 $ 285.000 recibo guardado');
  assert.equal(deEstaSemana.filter((f) => f.texto.endsWith('falta el recibo')).length, 1);
  assert.equal(n('insumos-vacio').hidden, true);

  // Los filtros: por local y lo que quedó sin recibo.
  assert.deepEqual(textos(n('filtros')), ['Todos', 'Local 1', 'Local 2', 'Sin recibo · 1']);
  assert.deepEqual(n('filtros').children.filter(oprimido).map((b) => b.textContent), ['Todos']);
  await tocar(chipDe(n('filtros'), 'Sin recibo · 1'));
  assert.deepEqual(n('filtros').children.filter(oprimido).map((b) => b.textContent), ['Sin recibo · 1']);
  assert.deepEqual(titulos(n('semanas')), ['▾ Esta semana · 1 compra $ 58.000']);
  const sinRecibo = n('semanas').todos(esFila);
  assert.deepEqual(sinRecibo.map((f) => f.texto), ['Lij Lija · 400 y 600, 1 caja Mié 2-dic · Local 1 $ 58.000 falta el recibo']);
  assert.equal(sinRecibo[0].buscar((x) => x.textContent === 'falta el recibo').className, 'estado-recibo falta', 'lo que falta va marcado');
  await tocar(chipDe(n('filtros'), 'Local 1'));
  const delLocal1 = n('semanas').todos(esFila);
  assert.ok(delLocal1.length > 5 && delLocal1.every((f) => f.textContent.includes('· Local 1')), 'solo las compras del Local 1');
  assert.ok(n('semanas').children.every((g) => g.open), 'con un filtro puesto se abren todas las semanas');
  await tocar(chipDe(n('filtros'), 'Todos'));

  // Lo que espera pago se anuncia desde la otra mitad: el arriendo del Local 2 y el agua.
  assert.equal(n('fijos-cuenta').hidden, false);
  assert.equal(n('fijos-cuenta').textContent, '2');
  assert.equal(n('parte-fijos').getAttribute('aria-label'), 'Arriendo y servicios, 2 por pagar');

  await tocar(n('parte-fijos'));
  assert.equal(n('mes-titulo').textContent, 'Diciembre de 2026');
  assert.equal(n('mes-arriendo').textContent, 'arriendo: $ 3.200.000');
  assert.equal(n('locales-vacio').hidden, true);
  assert.deepEqual(
    n('locales').children.map((tarjeta) => tarjeta.texto),
    [
      'Local 1 · Latonería Editar Arriendo · se paga el 5 de cada mes $ 1.800.000 Diciembre: pagado El jue 3-dic · recibo guardado Ver recibo Sep pagado Oct pagado Nov pagado',
      'Local 2 · Pintura y cabina Editar Arriendo · se paga el 10 de cada mes $ 1.400.000 Diciembre: falta pagarlo Vence el jue 10-dic · faltan 5 días Marcar pagado y guardar el recibo Sep pagado Oct pagado Nov pagado',
    ],
  );
  assert.deepEqual(n('locales').children.map((tarjeta) => tarjeta.buscar((x) => x.className.startsWith('local-mes')).className), ['local-mes pago', 'local-mes debe']);
  assert.deepEqual(titulos(n('servicios')), [
    '▾ Servicios de diciembre pagado $ 312.000 · falta pagar $ 96.000 $ 408.000',
    '▸ Servicios de noviembre $ 660.000',
    '▸ Servicios de octubre $ 655.000',
    '▸ Servicios de septiembre $ 657.000',
  ]);
  assert.deepEqual(
    n('servicios').children[0].todos(esFila).map((f) => f.texto),
    ['Agua Agua · Local 1 Vence el mar 15-dic · faltan 10 días $ 96.000 falta pagar', 'Luz Luz · Local 2 Se pagó el mié 2-dic $ 312.000 recibo guardado'],
    'primero lo que falta pagar',
  );
  assert.equal(n('servicios-vacio').hidden, true);
  assert.ok(documento.body.texto.includes(NOTA_DE_CONTROL));

  // Un recibo de la demostración es un dibujo que dice que lo es.
  await tocar(n('locales').buscar(elBoton('Ver recibo')));
  assert.equal(n('gasto-titulo').textContent, 'Arriendo de diciembre · Local 1');
  assert.equal(n('gasto-practica-texto').textContent, 'Este gasto es de la demostración: se quita con ella.');
  await espera(20);
  assert.equal(n('gasto-recibo-ver').hidden, false);
  const dibujo = await pantalla.almacen.verRecibo(pantalla.forma.original.recibo);
  assert.equal(dibujo.foto.type, 'image/svg+xml');
  assert.ok((await dibujo.foto.text()).includes('RECIBO DE DEMOSTRACIÓN'));
  await tocar(n('gasto-cancelar'));
  assert.equal(pantalla.forma, null);

  // Con la demostración entera, el bloque de abajo ofrece quitarla. Quitarla pregunta, y se lleva los gastos.
  assert.equal(n('demo-texto').textContent, 'Hay 34 carros y 5 empleados de demostración, con sus gastos (los marcados «demo»). Lo real no se toca al quitarlos.');
  const quitar = [n('demo-boton'), n('demo-quitar')].find((b) => !b.hidden && b.textContent === 'Quitar la demostración');
  await tocar(quitar);
  assert.deepEqual(preguntas, [PREGUNTA_AL_QUITAR]);
  assert.deepEqual(await pantalla.almacen.listarGastos(), []);
  assert.deepEqual(await pantalla.almacen.listarLocales(), []);
  assert.deepEqual(await pantalla.almacen.listar(), []);
  assert.equal(sesion.get(CLAVE_VISTA), 'real');
  assert.equal(n('vista-nota').hidden, true);
  assert.equal(n('locales-vacio').hidden, false);
  assert.equal(n('servicios-vacio').hidden, false);
  assert.equal(n('fijos-cuenta').hidden, true);
  assert.equal(n('demo-boton').textContent, 'Cargar demostración');
});

test('los grupos recuerdan lo que la persona abrió o cerró, aunque la pantalla se vuelva a pintar', async (t) => {
  const { n } = await abrirGastos(t, { fabrica: await conLaDemo() });
  const abiertos = () => n('semanas').children.map((g) => g.open);
  assert.deepEqual(abiertos(), [true, true, false, false, false, false, false, false]);
  // Abre la tercera semana y cierra la primera.
  await tocar(n('semanas').children[2].children[0]);
  await tocar(n('semanas').children[0].children[0]);
  assert.deepEqual(abiertos(), [false, true, true, false, false, false, false, false]);
  // Ir a la otra mitad y volver pinta todo de nuevo: queda como la dejó.
  await tocar(n('parte-fijos'));
  await tocar(n('parte-insumos'));
  assert.deepEqual(abiertos(), [false, true, true, false, false, false, false, false]);
  // Lo de una semana cerrada no se puede tocar (ni se lee): el dedo no llega.
  const escondida = n('semanas').children[0].buscar(esFila);
  assert.equal(escondida.seVe, false);
  assert.equal(n('semanas').children[0].texto, 'Esta semana · 7 compras $ 961.000');
  // Pero lo que se acaba de anotar tiene que verse: su semana se abre sola.
  await tocar(n('anotar-gasto'));
  await tocar(chipDe(n('gasto-que'), 'Cinta'));
  await escribir(n('gasto-valor'), '12000');
  await tocar(n('gasto-guardar'));
  assert.deepEqual(abiertos(), [true, true, true, false, false, false, false, false]);
  assert.equal(n('semanas').children[0].children[0].texto, 'Esta semana · 8 compras $ 973.000');
  assert.equal(n('semanas').buscar(esFila).texto, 'Cin Cinta Sáb 5-dic $ 12.000 falta el recibo', 'lo de hoy va arriba');
});

test('pagar el arriendo del Local 2 y el servicio que estaba pendiente', async (t) => {
  const { documento, n, pantalla } = await abrirGastos(t, { fabrica: await conLaDemo(), url: 'http://x/taller/gastos.html?p=fijos' });
  assert.equal(n('fijos').hidden, false, '?p=fijos abre directo en la segunda mitad');
  assert.equal(n('fijos-cuenta').textContent, '2');

  // El arriendo: la hoja llega con lo que el local paga y con la fecha de hoy. No pregunta qué se compró ni para cuál local.
  await tocar(n('locales').buscar(elBoton('Marcar pagado y guardar el recibo')));
  assert.equal(n('gasto-titulo').textContent, 'Arriendo de diciembre · Local 2');
  // El valor ya viene escrito: el cursor no puede caer en él, o en el celular salta el teclado y tapa media hoja.
  assert.equal(documento.activeElement, n('gasto-titulo'));
  assert.equal(n('gasto-titulo').getAttribute('tabindex'), '-1', 'sin tabindex un título no recibe el foco');
  assert.equal(n('gasto-nota').hidden, false);
  assert.equal(n('gasto-nota').textContent, 'Local 2 · Pintura y cabina · se paga el 10 de cada mes');
  assert.equal(n('gasto-practica').hidden, false);
  assert.equal(n('gasto-practica-texto').textContent, 'Este gasto es de la demostración: se quita con ella.');
  assert.equal(n('gasto-de-verdad-caja').hidden, true, 'el pago de un local de la demostración no se puede pasar a lo del taller');
  assert.equal(n('gasto-que-caja').hidden, true);
  assert.equal(n('gasto-detalle-caja').hidden, true);
  assert.equal(n('gasto-local-caja').hidden, true);
  assert.equal(n('gasto-placa-caja').hidden, true);
  assert.equal(n('gasto-pagado-caja').hidden, true);
  assert.equal(n('gasto-valor-titulo').textContent, '¿Cuánto se pagó?');
  assert.equal(n('gasto-valor').value, '1.400.000');
  assert.equal(n('gasto-fecha-titulo').textContent, '¿Cuándo se pagó?');
  assert.equal(n('gasto-fecha').value, '2026-12-05');
  assert.equal(n('gasto-guardar').textContent, 'Guardar el pago');
  // Sin valor no se guarda.
  await escribir(n('gasto-valor'), '');
  await tocar(n('gasto-guardar'));
  assert.equal(n('gasto-falta').textContent, 'Falta cuánto se pagó.');
  await escribir(n('gasto-valor'), '1400000');
  await tocar(n('gasto-guardar'));
  assert.equal(n('hoja-gasto').open, false);

  const pago = pantalla.gastos.find((g) => g.tipo === 'arriendo' && g.local === 'demo-local-2' && g.mes === '2026-12');
  assert.deepEqual(loGuardado(pago), { tipo: 'arriendo', que: '', detalle: '', valor: 1400000, dia: '2026-12-05', mes: '2026-12', local: 'demo-local-2', placa: '', pagado: true, demo: true });
  const tarjeta = () => n('locales').children[1];
  assert.equal(tarjeta().texto, 'Local 2 · Pintura y cabina Editar Arriendo · se paga el 10 de cada mes $ 1.400.000 Diciembre: pagado El sáb 5-dic · falta el recibo Ponerle la foto del recibo Sep pagado Oct pagado Nov pagado');
  assert.equal(n('fijos-cuenta').textContent, '1', 'ya solo falta el agua');

  // Se guardó sin foto: se le puede poner después.
  await tocar(tarjeta().buscar(elBoton('Ponerle la foto del recibo')));
  assert.equal(n('gasto-titulo').textContent, 'Arriendo de diciembre · Local 2');
  assert.equal(n('gasto-borrar').textContent, 'Borrar este pago');
  await tocar(n('gasto-recibo-boton'));
  await ponerArchivo(n('gasto-recibo-archivo'), unaFoto());
  await tocar(n('gasto-guardar'));
  assert.equal(tarjeta().texto, 'Local 2 · Pintura y cabina Editar Arriendo · se paga el 10 de cada mes $ 1.400.000 Diciembre: pagado El sáb 5-dic · recibo guardado Ver recibo Sep pagado Oct pagado Nov pagado');
  assert.equal(pantalla.gastos.filter((g) => g.tipo === 'arriendo' && g.local === 'demo-local-2' && g.mes === '2026-12').length, 1, 'ponerle la foto no anota otro pago');

  // Un mes de antes se abre desde su ficha: es el pago de ese mes.
  await tocar(tarjeta().buscar(elBoton('Nov pagado')));
  assert.equal(n('gasto-titulo').textContent, 'Arriendo de noviembre · Local 2');
  await tocar(n('gasto-cancelar'));

  // El agua: llegó el recibo y no se había pagado. Al marcarla, la fecha pasa a ser la de hoy.
  await tocar(n('servicios').buscar((x) => esFila(x) && x.texto.startsWith('Agua')));
  assert.equal(n('gasto-titulo').textContent, 'Agua · Local 1');
  assert.equal(n('gasto-nota').textContent, 'Cuando se pague, marca «Ya se pagó» y ponle la foto del recibo.');
  assert.equal(n('gasto-que-titulo').textContent, '¿Cuál servicio?');
  assert.deepEqual(textos(n('gasto-que')), [...SERVICIOS.map((x) => x.nombre), 'Otro']);
  assert.deepEqual(n('gasto-que').children.filter(oprimido).map((b) => b.textContent), ['Agua']);
  assert.equal(n('gasto-detalle-caja').hidden, true);
  assert.equal(n('gasto-pagado-caja').hidden, false);
  assert.equal(n('gasto-pagado').checked, false);
  assert.equal(n('gasto-valor-titulo').textContent, '¿De cuánto es?');
  assert.equal(n('gasto-fecha-titulo').textContent, '¿Cuándo vence?');
  assert.equal(n('gasto-fecha').value, '2026-12-15');
  assert.equal(n('gasto-fecha').max, '', 'lo que vence puede ser de después de hoy');
  assert.deepEqual(n('gasto-local').children.filter(oprimido).map((b) => b.textContent), ['Local 1']);
  assert.equal(n('gasto-placa-caja').hidden, true);
  assert.equal(n('gasto-guardar').textContent, 'Guardar servicio');
  assert.equal(n('gasto-borrar').textContent, 'Borrar este servicio');
  await tocar(n('gasto-pagado'));
  assert.equal(n('gasto-fecha').value, '2026-12-05');
  assert.equal(n('gasto-fecha').max, '2026-12-05');
  assert.equal(n('gasto-fecha-titulo').textContent, '¿Cuándo se pagó?');
  assert.equal(n('gasto-nota').hidden, true);
  await tocar(n('gasto-guardar'));
  assert.deepEqual(titulos(n('servicios'))[0], '▾ Servicios de diciembre $ 408.000');
  assert.deepEqual(
    n('servicios').children[0].todos(esFila).map((f) => f.texto),
    ['Agua Agua · Local 1 Se pagó el sáb 5-dic $ 96.000 falta el recibo', 'Luz Luz · Local 2 Se pagó el mié 2-dic $ 312.000 recibo guardado'],
  );
  assert.equal(n('fijos-cuenta').hidden, true, 'ya no hay nada por pagar');
  assert.equal(n('parte-fijos').getAttribute('aria-label'), 'Arriendo y servicios');
});

test('mirando la demostración, lo que se anota es de práctica; con la casilla queda en lo del taller y no se suma', async (t) => {
  const sesion = new Map();
  const { n, pantalla } = await abrirGastos(t, { fabrica: await conLaDemo(), sesion });
  assert.equal(pantalla.numeros.vista, 'demo', 'sin nada del taller, lo que se ve es la demostración');

  // De práctica: se dice antes de guardar, y ofrece los locales y los carros de la demostración.
  await tocar(n('anotar-gasto'));
  assert.equal(n('gasto-practica').hidden, false);
  assert.equal(n('gasto-practica-texto').textContent, 'Estás mirando la demostración: este gasto es de práctica y se quita con ella.');
  assert.equal(n('gasto-de-verdad-caja').hidden, false);
  assert.equal(n('gasto-de-verdad').checked, false);
  assert.deepEqual(textos(n('gasto-local')), ['Local 1', 'Local 2']);
  assert.equal(n('gasto-placa-caja').hidden, false);
  assert.equal(n('gasto-placa').children[0].textContent, 'Ninguno: fue para el taller');
  assert.ok(n('gasto-placa').children.some((o) => o.value === 'DEM007' && o.textContent === 'DEM007 · Renault Logan II · Intens 2020'));
  await tocar(chipDe(n('gasto-que'), 'Lija'));
  await escribir(n('gasto-valor'), '18000');
  await tocar(chipDe(n('gasto-local'), 'Local 2'));
  assert.deepEqual(n('gasto-local').children.filter(oprimido).map((b) => b.textContent), ['Local 2']);
  await escoger(n('gasto-placa'), 'DEM007');
  await tocar(n('gasto-guardar'));
  const dePractica = pantalla.gastos.find((g) => g.valor === 18000);
  assert.deepEqual(loGuardado(dePractica), { tipo: 'insumo', que: 'lija', detalle: '', valor: 18000, dia: '2026-12-05', mes: '', local: 'demo-local-2', placa: 'DEM007', pagado: true, demo: true });
  assert.equal(n('aviso').hidden, true);
  assert.equal(pantalla.numeros.vista, 'demo');
  assert.equal(n('semanas').children[0].children[0].texto, 'Esta semana · 8 compras $ 979.000');
  assert.equal(n('semanas').buscar(esFila).texto, 'Lij Lija Sáb 5-dic · Local 2 · para DEM007 $ 18.000 falta el recibo');

  // De verdad: con la casilla. Los locales y los carros de la demostración dejan de ofrecerse.
  await tocar(n('anotar-gasto'));
  await tocar(chipDe(n('gasto-local'), 'Local 1'));
  await tocar(n('gasto-de-verdad'));
  assert.equal(n('gasto-practica-texto').textContent, 'Este gasto queda en lo del taller, aparte de la demostración.');
  assert.equal(n('gasto-local-caja').hidden, true, 'a un gasto del taller no se le pone un local inventado');
  assert.equal(n('gasto-placa-caja').hidden, true);
  assert.equal(pantalla.forma.local, '');
  await tocar(chipDe(n('gasto-que'), 'Otro'));
  assert.equal(n('gasto-detalle-titulo').textContent, '¿Qué fue? Escríbelo');
  await escribir(n('gasto-valor'), '150000');
  await tocar(n('gasto-guardar'));
  assert.equal(n('gasto-falta').textContent, 'Escribe qué se compró.');
  await escribir(n('gasto-detalle'), 'Arreglo del compresor');
  await tocar(n('gasto-guardar'));
  const deVerdad = pantalla.gastos.find((g) => g.valor === 150000);
  assert.deepEqual(loGuardado(deVerdad), { tipo: 'otro', que: '', detalle: 'Arreglo del compresor', valor: 150000, dia: '2026-12-05', mes: '', local: '', placa: '', pagado: true, demo: false });

  // Ya hay de los dos: aparece el interruptor, la pantalla pasa a lo del taller y avisa por qué cambió.
  assert.equal(n('vistas').hidden, false);
  assert.equal(oprimido(n('vista-real')), true);
  assert.equal(oprimido(n('vista-demo')), false);
  assert.equal(sesion.get(CLAVE_VISTA), 'real');
  assert.equal(n('aviso').hidden, false);
  assert.equal(n('aviso').textContent, 'Quedó anotado en lo del taller. La demostración sigue aparte: para verla, toca «Demostración».');
  assert.equal(n('vista-nota').hidden, true);
  // Lo del taller es UNA compra de $ 150.000: nada de la demostración se le suma.
  assert.deepEqual(titulos(n('semanas')), ['▾ Esta semana · 1 compra $ 150.000']);
  assert.equal(n('semanas').buscar(esFila).texto, 'Otro Arreglo del compresor Sáb 5-dic $ 150.000 falta el recibo');
  assert.equal(n('fijos-cuenta').hidden, true, 'lo que la demostración debe no es del taller');
  await tocar(n('parte-fijos'));
  assert.equal(n('locales-vacio').hidden, false);
  assert.equal(n('mes-arriendo').textContent, '');
  assert.deepEqual(n('servicios').children, []);
  await tocar(n('parte-insumos'));

  // Y la demostración sigue con lo suyo, sin la compra del taller.
  await tocar(n('vista-demo'));
  assert.equal(sesion.get(CLAVE_VISTA), 'demo');
  assert.equal(n('vista-nota').hidden, false);
  assert.equal(n('semanas').children[0].children[0].texto, 'Esta semana · 8 compras $ 979.000');
  assert.ok(!n('semanas').texto.includes('Arreglo del compresor'));
  assert.equal(n('fijos-cuenta').textContent, '2');

  // Al quitar la demostración se va la compra de práctica y se queda la del taller.
  await tocar([n('demo-boton'), n('demo-quitar')].find((b) => !b.hidden && b.textContent === 'Quitar la demostración'));
  assert.deepEqual((await pantalla.almacen.listarGastos()).map(loGuardado), [loGuardado(deVerdad)]);
  assert.equal(n('vistas').hidden, true);
  assert.deepEqual(titulos(n('semanas')), ['▾ Esta semana · 1 compra $ 150.000']);
});

test('los locales del taller: agregar, corregir, pagar, dejar de usar y quitar', async (t) => {
  const { documento, n, pantalla, preguntas } = await abrirGastos(t, { url: 'http://x/taller/gastos.html?p=fijos' });
  await tocar(n('agregar-local'));
  assert.equal(n('hoja-local').open, true);
  assert.equal(n('local-titulo').textContent, 'Agregar local');
  assert.equal(n('local-practica').hidden, true);
  assert.equal(n('local-quitar').hidden, true);

  // Sin nombre no hay local, y con arriendo hace falta el día.
  await tocar(n('local-guardar'));
  assert.equal(n('local-falta').textContent, 'Ponle un nombre al local, por ejemplo «Local 1».');
  assert.equal(documento.activeElement, n('local-nombre'));
  await escribir(n('local-nombre'), 'Local 1');
  await escribir(n('local-arriendo'), '1500000');
  assert.equal(n('local-arriendo').value, '1.500.000');
  await tocar(n('local-guardar'));
  assert.equal(n('local-falta').textContent, '¿Qué día del mes se paga el arriendo? Un número del 1 al 31.');
  assert.equal(documento.activeElement, n('local-dia'));
  await escribir(n('local-dia'), '40');
  await tocar(n('local-guardar'));
  assert.equal(n('local-falta').hidden, false);
  assert.deepEqual(await pantalla.almacen.listarLocales(), []);
  await escribir(n('local-dia'), '5');
  await tocar(n('local-guardar'));
  assert.equal(n('hoja-local').open, false);
  const [local1] = pantalla.locales;
  assert.deepEqual(
    { nombre: local1.nombre, uso: local1.uso, arriendo: local1.arriendo, diaDePago: local1.diaDePago, activo: local1.activo, demo: local1.demo },
    { nombre: 'Local 1', uso: '', arriendo: 1500000, diaDePago: 5, activo: true, demo: false },
  );
  assert.equal(n('locales-vacio').hidden, true);
  assert.equal(n('mes-arriendo').textContent, 'arriendo: $ 1.500.000');
  assert.equal(n('locales').children[0].texto, 'Local 1 Editar Arriendo · se paga el 5 de cada mes $ 1.500.000 Diciembre: falta pagarlo Vence hoy, sáb 5-dic Marcar pagado y guardar el recibo');
  assert.equal(n('fijos-cuenta').textContent, '1');

  // Un local propio: sin arriendo no pide día, ni se le cobra nada.
  await tocar(n('agregar-local'));
  assert.equal(n('local-nombre').value, '', 'la hoja llega limpia');
  await escribir(n('local-nombre'), 'Bodega');
  await tocar(n('local-guardar'));
  assert.deepEqual(pantalla.locales.map((l) => [l.nombre, l.arriendo]), [['Bodega', 0], ['Local 1', 1500000]]);
  assert.equal(n('locales').children[0].texto, 'Bodega Editar No paga arriendo. Si empieza a pagarlo, ponle el valor en «Editar».');
  assert.equal(n('fijos-cuenta').textContent, '1', 'un local propio no debe nada');

  // Corregir: la hoja llega con lo que tenía.
  await tocar(n('locales').buscar((x) => x.getAttribute('aria-label') === 'Editar Local 1'));
  assert.equal(n('local-titulo').textContent, 'Editar Local 1');
  assert.equal(documento.activeElement, n('local-titulo'), 'al corregir, el cursor no cae en un campo');
  assert.equal(n('local-titulo').getAttribute('tabindex'), '-1');
  assert.equal(n('local-nombre').value, 'Local 1');
  assert.equal(n('local-arriendo').value, '1.500.000');
  assert.equal(n('local-dia').value, '5');
  assert.equal(n('local-quitar').hidden, false);
  await escribir(n('local-uso'), 'Latonería');
  await tocar(n('local-guardar'));
  assert.equal(pantalla.locales.length, 2, 'corregir no crea otro local');
  assert.equal(n('locales').children[1].buscar((x) => x.tagName === 'H3').textContent, 'Local 1 · Latonería');

  // Pagar su arriendo: es del taller, sin nada de práctica.
  await tocar(n('locales').buscar(elBoton('Marcar pagado y guardar el recibo')));
  assert.equal(n('gasto-titulo').textContent, 'Arriendo de diciembre · Local 1');
  assert.equal(n('gasto-practica').hidden, true);
  assert.equal(n('gasto-valor').value, '1.500.000');
  await tocar(n('gasto-guardar'));
  assert.deepEqual(loGuardado(pantalla.gastos[0]), { tipo: 'arriendo', que: '', detalle: '', valor: 1500000, dia: '2026-12-05', mes: '2026-12', local: local1.id, placa: '', pagado: true, demo: false });
  assert.equal(n('fijos-cuenta').hidden, true);
  assert.equal(n('vistas').hidden, true);

  // Quitar un local que ya tiene pagos: no se borra, se deja de usar, y sus pagos se quedan.
  await tocar(n('locales').buscar((x) => x.getAttribute('aria-label') === 'Editar Local 1'));
  await tocar(n('local-quitar'));
  assert.equal(preguntas.at(-1), '¿Dejar de usar «Local 1»? Sale de esta lista y no se le vuelve a pedir el arriendo. Los gastos que tiene anotados se quedan.');
  assert.deepEqual(n('locales').children.map((tarjeta) => tarjeta.buscar((x) => x.tagName === 'H3').textContent), ['Bodega']);
  assert.equal(n('mes-arriendo').textContent, '');
  assert.deepEqual((await pantalla.almacen.listarLocales()).map((l) => [l.nombre, l.activo]), [['Bodega', true], ['Local 1', false]]);
  assert.equal((await pantalla.almacen.listarGastos()).length, 1, 'el pago anotado no se va con el local');

  // Quitar uno sin gastos: ese sí se borra.
  await tocar(n('locales').buscar((x) => x.getAttribute('aria-label') === 'Editar Bodega'));
  await tocar(n('local-quitar'));
  assert.equal(preguntas.at(-1), '¿Quitar «Bodega»? No tiene gastos anotados.');
  assert.deepEqual((await pantalla.almacen.listarLocales()).map((l) => l.nombre), ['Local 1']);
  assert.equal(n('locales-vacio').hidden, false);
});

test('un servicio del taller: sin pagar vence, y lo pagado no puede ser de mañana', async (t) => {
  const { documento, n, pantalla } = await abrirGastos(t, { url: 'http://x/taller/gastos.html?p=fijos' });
  await tocar(n('anotar-servicio'));
  assert.equal(n('gasto-titulo').textContent, 'Anotar servicio');
  assert.deepEqual(textos(n('gasto-que')), [...SERVICIOS.map((x) => x.nombre), 'Otro']);
  assert.equal(textos(n('gasto-que'))[0], 'Luz');
  assert.equal(n('gasto-detalle-caja').hidden, true, 'en un servicio de la lista no hay nada más que escribir');
  assert.equal(n('gasto-pagado-caja').hidden, false);
  assert.equal(n('gasto-pagado').checked, true, 'lo corriente es anotarlo cuando se paga');
  assert.equal(n('gasto-placa-caja').hidden, true, 'un servicio no es de un carro');
  assert.equal(n('gasto-fecha-titulo').textContent, '¿Cuándo se pagó?');

  await tocar(n('gasto-guardar'));
  assert.equal(n('gasto-falta').textContent, 'Escoge cuál servicio es.');
  // «Otro» pide el nombre.
  await tocar(chipDe(n('gasto-que'), 'Otro'));
  assert.equal(n('gasto-detalle-caja').hidden, false);
  assert.equal(n('gasto-detalle-titulo').textContent, '¿Cuál? Escríbelo');
  await escribir(n('gasto-valor'), '80000');
  await tocar(n('gasto-guardar'));
  assert.equal(n('gasto-falta').textContent, 'Escribe cuál servicio es.');
  assert.equal(documento.activeElement, n('gasto-detalle'));
  await escribir(n('gasto-detalle'), 'Vigilancia');
  // Se arrepiente: era la luz. Lo escrito en «Otro» no se queda pegado.
  await tocar(chipDe(n('gasto-que'), 'Luz'));
  assert.equal(n('gasto-detalle-caja').hidden, true);

  // Todavía no se paga: vence el 20.
  await tocar(n('gasto-pagado'));
  assert.equal(n('gasto-pagado').checked, false);
  assert.equal(n('gasto-fecha-titulo').textContent, '¿Cuándo vence?');
  assert.equal(n('gasto-fecha').max, '');
  await escoger(n('gasto-fecha'), '2026-12-20');
  await tocar(n('gasto-guardar'));
  assert.equal(n('hoja-gasto').open, false);
  assert.deepEqual(loGuardado(pantalla.gastos[0]), { tipo: 'servicio', que: 'luz', detalle: '', valor: 80000, dia: '2026-12-20', mes: '2026-12', local: '', placa: '', pagado: false, demo: false });
  assert.deepEqual(titulos(n('servicios')), ['▾ Servicios de diciembre falta pagar $ 80.000 $ 80.000']);
  assert.equal(n('servicios').buscar(esFila).texto, 'Luz Luz Vence el dom 20-dic · faltan 15 días $ 80.000 falta pagar');
  assert.equal(n('fijos-cuenta').textContent, '1');
  assert.equal(n('servicios-vacio').hidden, true);

  // Pagarlo «el 9» cuando hoy es 5 no se puede: o se pagó o todavía vence.
  await tocar(n('servicios').buscar(esFila));
  assert.equal(n('gasto-fecha').value, '2026-12-20');
  await tocar(n('gasto-pagado'));
  assert.equal(n('gasto-fecha').value, '2026-12-05');
  await escoger(n('gasto-fecha'), '2026-12-09');
  await tocar(n('gasto-guardar'));
  assert.equal(n('gasto-falta').textContent, 'Ese día todavía no llega. Si aún no se paga, quítale la marca a «Ya se pagó».');
  assert.equal(pantalla.gastos[0].pagado, false);
  await escoger(n('gasto-fecha'), '2026-12-05');
  await tocar(n('gasto-guardar'));
  assert.equal(pantalla.gastos.length, 1);
  assert.deepEqual(loGuardado(pantalla.gastos[0]), { tipo: 'servicio', que: 'luz', detalle: '', valor: 80000, dia: '2026-12-05', mes: '2026-12', local: '', placa: '', pagado: true, demo: false });
  assert.deepEqual(titulos(n('servicios')), ['▾ Servicios de diciembre $ 80.000']);
  assert.equal(n('servicios').buscar(esFila).texto, 'Luz Luz Se pagó el sáb 5-dic $ 80.000 falta el recibo');
  assert.equal(n('fijos-cuenta').hidden, true);
});

test('lo escogido en el tablero («Demostración») vale aquí, y cambiar aquí vale allá', async (t) => {
  const fabrica = await registroCon(async (almacen) => {
    await cargarDemo(almacen, HOY);
    await almacen.guardarGasto({ tipo: 'insumo', que: 'barniz', valor: 240000, fecha: new Date(2026, 11, 1, 10, 0, 0).toISOString() }, null, HOY.toISOString());
  });
  const sesion = new Map([[CLAVE_VISTA, 'demo']]);
  const { n } = await abrirGastos(t, { fabrica, sesion, url: 'http://x/taller/gastos.html?p=fijos' });
  assert.equal(n('vistas').hidden, false);
  assert.equal(oprimido(n('vista-demo')), true);
  assert.equal(n('vista-nota').hidden, false);
  assert.equal(n('locales').children.length, 2);
  assert.equal(n('mes-arriendo').textContent, 'arriendo: $ 3.200.000');

  await tocar(n('vista-real'));
  assert.equal(sesion.get(CLAVE_VISTA), 'real');
  assert.equal(oprimido(n('vista-real')), true);
  assert.equal(n('vista-nota').hidden, true);
  assert.deepEqual(n('locales').children, [], 'los locales de la demostración no son del taller');
  assert.equal(n('locales-vacio').hidden, false);
  assert.equal(n('mes-arriendo').textContent, '');
  assert.equal(n('fijos-cuenta').hidden, true);
  await tocar(n('parte-insumos'));
  assert.deepEqual(titulos(n('semanas')), ['▾ Esta semana · 1 compra $ 240.000']);
  assert.equal(n('filtros').hidden, false, 'una compra sin recibo ya da qué filtrar');
  assert.deepEqual(textos(n('filtros')), ['Todos', 'Sin recibo · 1']);
});

test('sin registro (una ventana de incógnito): lo dice y no deja anotar', async (t) => {
  const { documento, n, pantalla } = await abrirGastos(t, { fabrica: null });
  assert.equal(pantalla.almacen, null);
  assert.equal(n('aviso').hidden, false);
  assert.ok(n('aviso').textContent.startsWith('Este navegador no guarda el registro: '));
  assert.ok(n('aviso').textContent.endsWith('. Aquí no se pueden anotar gastos.'));
  for (const id of ['anotar-gasto', 'agregar-local', 'anotar-servicio']) assert.equal(n(id).disabled, true, id);
  assert.equal(n('demo').hidden, true, 'sin registro no hay dónde cargar la demostración');
  // Por si algo los llama de todos modos: no abre una hoja que no podría guardar.
  pantalla.abrirCompra();
  pantalla.abrirServicio();
  assert.equal(n('hoja-gasto').open, false);
  assert.ok(documento.body.texto.includes(NOTA_DE_CONTROL));
});
