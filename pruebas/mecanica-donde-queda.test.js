// Dónde queda cada pieza y qué hace (js/mecanica/donde-queda.js), y que lo que esa lista manda a encender exista de verdad
// en el carro que se arma (js/mecanica/piezas-3d.js). La lista la escribió Claude y no la ha visto un mecánico: aquí se
// prueba que no se contradiga con el catálogo ni con el 3D, no que un mecánico la dé por buena.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CON_3D, dondeQueda } from '../js/mecanica/donde-queda.js';
import { PIEZAS_MECANICAS, piezaMecanica } from '../js/mecanica/catalogo-mecanico.js';

const ver = (pieza, senas = {}) => dondeQueda({ accion: 'cambiar', pieza, eje: '', lado: '', cantidad: 0, varias: true, ...senas });

test('las pastillas de adelante: las cuatro, con el nombre, el sitio y para qué sirven', () => {
  const v = ver('pastillas-freno', { eje: 'del' });
  assert.equal(v.titulo, 'Pastillas de freno delanteras');
  assert.equal(v.corto, 'Pastillas de freno');
  assert.equal(v.donde, 'Detrás de cada rueda de adelante. Son 4: dos por rueda.');
  assert.equal(v.hace, 'Aprietan el disco para frenar la rueda. Lo gris es lo que se gasta: cuando se acaba, roza el metal.');
  assert.deepEqual(v.prende, ['di.afuera', 'di.adentro', 'dd.afuera', 'dd.adentro']);
  assert.equal(v.nota, '', 'es la pieza misma y no la zona donde va');
  assert.equal(v.sola, true);
  assert.equal(v.junto.texto, 'Con el disco');
});

test('atrás, adelante y atrás, o de un solo lado: se enciende y se cuenta lo que es', () => {
  assert.deepEqual(ver('pastillas-freno', { eje: 'tras' }).prende, ['ti.afuera', 'ti.adentro', 'td.afuera', 'td.adentro']);
  const todas = ver('pastillas-freno', { eje: 'ambos' });
  assert.equal(todas.prende.length, 8);
  assert.equal(todas.donde, 'Detrás de cada rueda. Son 8: dos por rueda.');
  const una = ver('mordazas', { eje: 'del', lado: 'der', varias: false, cantidad: 1 });
  assert.equal(una.titulo, 'Mordaza de freno delantera derecha');
  assert.equal(una.corto, 'Mordaza de freno');
  assert.deepEqual(una.prende, ['dd.mordaza']);
  assert.match(una.donde, /la rueda de adelante del pasajero/);
  assert.doesNotMatch(una.donde, /Son /, 'es una sola');
  assert.deepEqual(ver('rotulas', { lado: 'izq', varias: false }).prende, ['di.rotula']);
  assert.equal(ver('mordazas', { eje: 'ambos', lado: 'izq' }).donde, 'Detrás de cada rueda del lado del conductor, abrazando el disco. Son 2: una por rueda.');
  // Sin decir de cuál eje: de los dos.
  assert.equal(ver('discos-freno').prende.length, 4);
});

test('las bandas, las campanas y los cilindros son de atrás, y esas ruedas se dibujan con campana y no con disco', () => {
  for (const pieza of ['bandas-freno', 'campanas-freno', 'cilindros-rueda']) {
    const v = ver(pieza);
    assert.equal(v.tambor, true, pieza);
    assert.ok(v.prende.every((x) => x[0] === 't'), pieza);
  }
  assert.equal(ver('pastillas-freno', { eje: 'tras' }).tambor, false);
});

test('lo que va por dentro de otra pieza lo dice, y no se ofrece ver sola', () => {
  for (const pieza of ['correa-reparticion', 'aceite-motor', 'clutch', 'bujias', 'bomba-gasolina', 'homocineticas', 'rodamiento-rueda', 'empaque-culata']) {
    const v = ver(pieza);
    assert.match(v.nota, /^Lo encendido /, pieza);
    assert.equal(v.sola, false, pieza);
    assert.equal(v.junto, null, pieza);
  }
  for (const pieza of ['radiador', 'bateria', 'motor', 'caja-cambios', 'mofle']) assert.deepEqual([ver(pieza).nota, ver(pieza).sola], ['', false], pieza);
});

test('los bujes, el semieje con sus puntas y el múltiple se encienden ellos, y no la zona', () => {
  assert.deepEqual([ver('bujes', { lado: 'izq' }).prende, ver('bujes').nota, ver('bujes').sola], [['di.buje'], '', true]);
  assert.equal(ver('bujes').junto.texto, 'Con la tijera');
  assert.deepEqual(ver('semiejes', { lado: 'der' }).prende, ['dd.eje', 'dd.guardapolvo-del-eje']);
  assert.deepEqual([ver('multiple-escape').prende, ver('multiple-escape').nota], [['multiple-escape'], '']);
});

test('lo que todavía no está en 3D, un servicio y lo que no se conoce dan null', () => {
  for (const pieza of ['elevavidrios', 'plumillas', 'soportes-motor', '', undefined, 'no-existe']) assert.equal(ver(pieza), null, String(pieza));
  assert.equal(dondeQueda({ accion: 'alinear', pieza: '' }), null);
});

test('cada pieza de la lista está en el catálogo, y sus textos son cortos, completos y sin señas de sobra', () => {
  const delCatalogo = new Set(PIEZAS_MECANICAS.map((p) => p.id));
  assert.ok(CON_3D.length >= 55, 'hay ' + CON_3D.length);
  for (const id of CON_3D) {
    assert.ok(delCatalogo.has(id), id + ' no está en el catálogo');
    const p = piezaMecanica(id);
    for (const eje of p.eje ? ['del', 'tras', 'ambos'] : ['']) {
      for (const lado of p.lado ? ['izq', 'der', 'ambos'] : ['']) {
        const v = ver(id, { eje, lado });
        const cual = [id, eje, lado].join(' ');
        assert.ok(v.prende.length, cual);
        assert.equal(new Set(v.prende).size, v.prende.length, cual);
        for (const texto of [v.donde, v.hace, ...(v.nota ? [v.nota] : [])]) {
          assert.match(texto, /^[A-ZÁÉÍÓÚ].*\.$/, cual + ': ' + texto);
          assert.ok(texto.length <= 150, `${cual}: ${texto.length} letras: ${texto}`);
          assert.doesNotMatch(texto, /undefined|null|\s\s|\.\./, cual);
        }
      }
    }
  }
});
