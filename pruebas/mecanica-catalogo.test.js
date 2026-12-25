// El catálogo de piezas mecánicas: los nombres que usa el gremio en Colombia, cómo se escribe cada trabajo para que lo
// lea el cliente, y la búsqueda a mano para cuando la app no reconoce lo que se dictó.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACCIONES, AMBIGUAS, PIEZAS_MECANICAS, SERVICIOS, SISTEMAS, buscarPiezas, hallarPiezas, nombreDelTrabajo, piezaMecanica } from '../js/mecanica/catalogo-mecanico.js';
import { fichas } from '../js/mecanica/palabras.js';

const ids = (texto) => hallarPiezas(fichas(texto)).map((h) => h.pieza || h.opciones.join('|'));

test('cada pieza está completa y ninguna se repite', () => {
  const vistos = new Set();
  for (const p of PIEZAS_MECANICAS) {
    assert.match(p.id, /^[a-z]+(-[a-z]+)*$/, p.id);
    assert.ok(!vistos.has(p.id), 'repetida: ' + p.id);
    vistos.add(p.id);
    assert.ok(SISTEMAS[p.sistema], p.id + ': sistema ' + p.sistema);
    assert.ok(p.genero === 'm' || p.genero === 'f', p.id);
    assert.ok(p.uno && p.varios, p.id);
    assert.ok(p.dichos.length > 0, p.id);
  }
  for (const [palabra, a] of Object.entries(AMBIGUAS)) for (const id of a.opciones) assert.ok(vistos.has(id), palabra + ' → ' + id);
});

test('ninguna manera de decirla sirve para dos piezas', () => {
  const de = new Map();
  for (const p of PIEZAS_MECANICAS) {
    for (const dicho of p.dichos) {
      const hallada = ids(dicho);
      assert.deepEqual(hallada, [p.id], `«${dicho}» debería ser ${p.id} y sale ${hallada}`);
      assert.ok(!de.has(dicho) || de.get(dicho) === p.id, `«${dicho}» está en ${de.get(dicho)} y en ${p.id}`);
      de.set(dicho, p.id);
    }
  }
});

test('las piezas por su nombre de taller, en singular, en plural y con «de», «del» o «de los»', () => {
  for (const [dicho, id] of [
    ['las pastillas de los frenos', 'pastillas-freno'],
    ['pastilla del freno', 'pastillas-freno'],
    ['las bandas', 'bandas-freno'],
    ['los amortiguadores', 'amortiguadores'],
    ['el amortiguador', 'amortiguadores'],
    ['la correa de repartición', 'correa-reparticion'],
    ['correa de los tiempos', 'correa-reparticion'],
    ['kit de distribución', 'correa-reparticion'],
    ['el empaque de la culata', 'empaque-culata'],
    ['la culata', 'culata'],
    ['bomba de agua', 'bomba-agua'],
    ['bomba del agua', 'bomba-agua'],
    ['pila de la gasolina', 'bomba-gasolina'],
    ['bombillos', 'bombillos'],
    ['las puntas de eje', 'homocineticas'],
    ['los lápices de la barra estabilizadora', 'bieletas'],
    ['motor de arranque', 'arranque'],
    ['caja de cambios', 'caja-cambios'],
    ['caja de dirección', 'caja-direccion'],
    ['aceite de la caja', 'aceite-caja'],
    ['aceite 20W50', 'aceite-motor'],
    ['las bujías', 'bujias'],
    ['mofle', 'mofle'],
    ['guaya del clutch', 'guaya-clutch'],
  ]) assert.deepEqual(ids(dicho), [id], dicho);
});

test('como lo escribe mal el dictado, o como se dice en otra parte', () => {
  for (const [dicho, id] of [
    ['el croche', 'clutch'],
    ['cloche', 'clutch'],
    ['el embrague', 'clutch'],
    ['las guallas del clutch', 'guaya-clutch'],
    ['asiales', 'axiales'],
    ['las bugías', 'bujias'],
    ['el exosto', 'exhosto'],
    ['valinera de la rueda', 'rodamiento-rueda'],
    ['rodamiento de la rueda', 'rodamiento-rueda'],
    ['la bomba de combustible', 'bomba-gasolina'],
  ]) assert.deepEqual(ids(dicho), [id], dicho);
});

test('una palabra sola que puede ser varias piezas no se escoge: salen todas', () => {
  assert.deepEqual(ids('la bomba'), ['bomba-agua|bomba-gasolina|bomba-freno|bomba-direccion|bomba-aceite']);
  assert.deepEqual(ids('un empaque'), ['empaque-culata|empaque-tapa-valvulas|empaque-carter']);
  assert.deepEqual(ids('la correa'), ['correa-reparticion|correa-accesorios']);
});

test('varias piezas en una frase, cada una en su sitio', () => {
  assert.deepEqual(ids('pastillas y discos de freno, y el líquido de frenos'), ['pastillas-freno', 'discos-freno', 'liquido-frenos']);
  const texto = 'cambiar las pastillas de freno y la batería';
  const fs = fichas(texto);
  const [pastillas, bateria] = hallarPiezas(fs);
  assert.equal(texto.slice(fs[pastillas.de].a, fs[pastillas.hasta - 1].b), 'pastillas de freno');
  assert.equal(texto.slice(fs[bateria.de].a, fs[bateria.hasta - 1].b), 'batería');
  assert.equal(pastillas.varias, true);
  assert.equal(bateria.varias, false);
});

test('de dos nombres que se pisan, el que dice más: «aceite de la caja de dirección»', () => {
  assert.deepEqual(ids('fuga por la bomba de la dirección'), ['bomba-direccion']);
  assert.deepEqual(ids('el aceite de la caja de dirección'), ['aceite-direccion']);
  assert.deepEqual(ids('el aceite de la caja'), ['aceite-caja']);
  assert.deepEqual(ids('el tensor de la correa de repartición'), ['tensor', 'correa-reparticion']);
  assert.deepEqual(ids('gas al aire acondicionado'), ['gas-aire']);
});

test('una coma parte el nombre: «cambiar la bomba, agua y aceite» no es la bomba de agua', () => {
  assert.notDeepEqual(ids('la bomba, agua'), ['bomba-agua']);
});

test('el nombre del trabajo concuerda en género y número', () => {
  for (const [trabajo, nombre] of [
    [{ accion: 'cambiar', pieza: 'pastillas-freno', eje: 'del' }, 'Cambiar las pastillas de freno delanteras'],
    [{ accion: 'rectificar', pieza: 'discos-freno', eje: 'del' }, 'Rectificar los discos de freno delanteros'],
    [{ accion: 'cambiar', pieza: 'amortiguadores', eje: 'tras', lado: 'izq', varias: false }, 'Cambiar el amortiguador trasero izquierdo'],
    [{ accion: 'cambiar', pieza: 'amortiguadores', eje: 'ambos' }, 'Cambiar los amortiguadores de adelante y de atrás'],
    [{ accion: 'cambiar', pieza: 'rotulas', lado: 'der', varias: false }, 'Cambiar la rótula derecha'],
    [{ accion: 'cambiar', pieza: 'rotulas', lado: 'ambos' }, 'Cambiar las rótulas de los dos lados'],
    [{ accion: 'cambiar', pieza: 'bujias', cantidad: 4 }, 'Cambiar las 4 bujías'],
    [{ accion: 'cambiar', pieza: 'aceite-motor' }, 'Cambiar el aceite del motor'],
    [{ accion: 'reparar', pieza: 'caja-cambios' }, 'Reparar la caja de cambios'],
    [{ accion: 'revisar', pieza: 'frenos' }, 'Revisar los frenos'],
    [{ accion: null, pieza: 'pastillas-freno', eje: 'del' }, 'Pastillas de freno delanteras'],
    [{ accion: 'alinear', pieza: null }, 'Alineación'],
    [{ accion: 'cambiar', pieza: null, dicho: 'la bomba' }, 'Cambiar «la bomba»'],
  ]) assert.equal(nombreDelTrabajo(trabajo), nombre);
});

test('buscar a mano: por el principio, por una palabra y con un error de dedo', () => {
  const primeras = (q, n = 3) => buscarPiezas(q, n).map((p) => p.id);
  assert.equal(primeras('repart')[0], 'correa-reparticion');
  assert.equal(primeras('amortiguadro')[0], 'amortiguadores');
  assert.equal(primeras('bateria')[0], 'bateria');
  assert.ok(primeras('freno', 20).length >= 6, 'freno trae las piezas de freno');
  assert.equal(primeras('bomba de ag')[0], 'bomba-agua');
  assert.deepEqual(primeras('zzzz'), []);
  assert.deepEqual(primeras(''), []);
  assert.equal(buscarPiezas('freno', 2).length, 2);
});

test('acciones y servicios tienen su nombre, y una pieza que no existe no rompe nada', () => {
  for (const nombre of [...Object.values(ACCIONES), ...Object.values(SERVICIOS)]) assert.match(nombre, /^[A-ZÁÉÍÓÚ]/);
  assert.equal(piezaMecanica('no-existe'), null);
  assert.equal(piezaMecanica('bateria').uno, 'batería');
});
