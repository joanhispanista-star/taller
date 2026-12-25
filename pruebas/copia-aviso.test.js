// Lo que Trabajos dice de la copia de seguridad: de cuándo es la última y cuándo ya toca otra. Un aviso que sale sin razón se
// aprende a no mirar, y uno que no sale cuando toca no sirve de nada: aquí se prueban los dos lados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { anotarCopia, comoVaLaCopia, haceCuanto, ultimaCopia } from '../js/copia-aviso.js';

const HOY = new Date(2026, 11, 25, 9, 0, 0);
const dia = (d, hora = 18) => new Date(2026, 11, d, hora, 10).toISOString();
const carro = (creado, actualizado = creado, resto = {}) => ({ placa: 'AAA' + creado + actualizado, creado, actualizado, demo: false, ...resto });
const gasto = (creado, resto = {}) => ({ id: creado, creado, demo: false, ...resto });
const como = (datos) => comoVaLaCopia({ ultima: '', carros: [], gastos: [], ahora: HOY, ...datos });

function cajon() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

test('se cuenta por días del calendario, no por horas', () => {
  assert.equal(haceCuanto(dia(25, 8), HOY), 'hoy');
  assert.equal(haceCuanto(dia(24, 23), HOY), 'ayer');
  assert.equal(haceCuanto(dia(16), HOY), 'hace 9 días');
  assert.equal(haceCuanto(dia(26), HOY), 'hoy', 'el reloj del teléfono estaba adelantado');
});

test('a la semana, si cambió algo, la pide y dice qué se perdería', () => {
  const e = como({ ultima: dia(16), carros: [carro(dia(10)), carro(dia(10), dia(17)), carro(dia(20))], gastos: [gasto(dia(12)), gasto(dia(18))] });
  assert.equal(e.fila, 'Última: hace 9 días');
  assert.deepEqual(e.pide, { titulo: 'Hace 9 días que no guardas una copia', detalle: 'Si se pierde este teléfono, se pierde lo de 2 carros y 1 gasto.' });
});

test('antes de la semana no molesta', () => {
  assert.equal(como({ ultima: dia(19), carros: [carro(dia(20))] }).pide, null);
  assert.ok(como({ ultima: dia(18), carros: [carro(dia(20))] }).pide);
});

test('si no ha cambiado nada desde la última, no la pide: esa copia sigue completa', () => {
  const e = como({ ultima: dia(1), carros: [carro(dia(1, 9))], gastos: [gasto(dia(1, 10))] });
  assert.deepEqual([e.fila, e.pide], ['Última: hace 24 días', null]);
});

test('si nunca ha guardado una, la pide a los dos días de tener algo', () => {
  assert.equal(como({ carros: [carro(dia(24))] }).pide, null);
  const e = como({ carros: [carro(dia(23)), carro(dia(24))] });
  assert.equal(e.fila, 'Todavía no has guardado ninguna');
  assert.deepEqual(e.pide, { titulo: 'Todavía no has guardado una copia', detalle: 'Si se pierde este teléfono, se pierde lo de 2 carros.' });
  assert.equal(como({ gastos: [gasto(dia(20))] }).pide.detalle, 'Si se pierde este teléfono, se pierde lo de 1 gasto.');
});

test('la demostración no cuenta: no se copia y no se pierde nada con ella', () => {
  const e = como({ carros: [carro(dia(1), dia(2), { demo: true })], gastos: [gasto(dia(1), { demo: true })] });
  assert.equal(e.pide, null);
  assert.equal(e.fila, '¿Teléfono nuevo? Recupera aquí lo que tenías.');
});

test('con el teléfono vacío, la fila dice para qué sirve ahí', () => {
  assert.deepEqual(como({}), { fila: '¿Teléfono nuevo? Recupera aquí lo que tenías.', pide: null });
});

test('se anota de cuándo es la copia, y una más vieja no le gana', () => {
  const local = cajon();
  assert.equal(ultimaCopia(local), '');
  anotarCopia(local, dia(20));
  anotarCopia(local, dia(16));
  assert.equal(ultimaCopia(local), dia(20));
  // Se anotó con el reloj del teléfono adelantado un año: la siguiente de verdad sí la reemplaza.
  anotarCopia(local, new Date(2027, 11, 20).toISOString(), HOY);
  anotarCopia(local, dia(22), HOY);
  assert.equal(ultimaCopia(local), dia(22));
  local.setItem('taller-pintura:copia', '{dañado');
  assert.equal(ultimaCopia(local), '');
  // Una ventana de incógnito de Safari lanza al tocar el almacenamiento: no puede tumbar Trabajos.
  const roto = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } };
  assert.equal(ultimaCopia(roto), '');
  anotarCopia(roto, dia(20));
});
