// Trabajos en tres grupos y la línea de quién pinta cada carro (js/trabajos.js).
//
// El boceto que Joan aprobó el 5-dic-2026 está aquí con sus mismas frases («Pintan: Carlos (4) y Yeison (2)»,
// «2 piezas sin pintor»): si la pantalla deja de decirlas, falla esto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearCarro, crearEmpleado } from '../js/garaje.js';
import { carroDeMuestra, carrosDemo, empleadosDemo } from '../js/demo.js';
import { MODELOS } from '../js/modelos-catalogo.js';
import { GRUPOS, faltaEntregarlo, fechaDeEntrada, grupoDelCarro, grupoInicial, huellaDeTrabajos, partirTrabajos, quienTrabaja, textoDeGrupoVacio, textoDeLosDeAntes } from '../js/trabajos.js';

// El sábado de los bocetos.
const HOY = new Date(2026, 11, 5, 10, 55);
const hace = (dias, hora = 9) => new Date(2026, 11, 5 - dias, hora, 0).toISOString();
const pieza = (estado, pintor = '', trabajo = 'pintura') => ({ estado, pintor, trabajo, desde: hace(1) });
const carro = (placa, datos = {}) => crearCarro({ placa, marca: 'Chevrolet', creado: hace(3), actualizado: hace(1), ...datos });

const CARLOS = crearEmpleado({ id: 'carlos', nombre: 'Carlos Pérez', rol: 'pintor' });
const YEISON = crearEmpleado({ id: 'yeison', nombre: 'Yeison Rojas', rol: 'pintor' });
const ANDRES = crearEmpleado({ id: 'andres', nombre: 'Andrés Mora', rol: 'latonero' });

test('los tres grupos, en el orden de la pantalla', () => {
  assert.deepEqual(GRUPOS.map((g) => g.id), ['pendientes', 'en-curso', 'hechos']);
  assert.deepEqual(GRUPOS.map((g) => g.nombre), ['Pendientes', 'En curso', 'Hechos']);
});

test('un carro va a Pendientes mientras nadie empiece, a En curso con la primera pieza que se mueva, y a Hechos al entregarlo', () => {
  assert.equal(grupoDelCarro(carro('AAA111')), 'pendientes', 'recién creado, sin piezas marcadas');
  assert.equal(grupoDelCarro(carro('AAA112', { piezas: { capo: pieza('pendiente'), techo: pieza('pendiente', 'carlos') } })), 'pendientes', 'tener pintor no es haber empezado');
  assert.equal(grupoDelCarro(carro('AAA113', { piezas: { capo: pieza('pendiente'), techo: pieza('en-proceso') } })), 'en-curso');
  assert.equal(grupoDelCarro(carro('AAA114', { piezas: { capo: pieza('terminada') } })), 'en-curso', 'todo terminado y sin entregar sigue en el taller');
  // Entregado con algo sin hacer: se fue, es un hecho. Lo que quedó pendiente lo cuenta el Historial.
  assert.equal(grupoDelCarro(carro('AAA115', { entregado: hace(0), piezas: { capo: pieza('pendiente') } })), 'hechos');
});

test('«falta entregarlo» es todo terminado y el carro todavía en el taller', () => {
  assert.equal(faltaEntregarlo(carro('AAA111')), false, 'sin piezas no hay nada terminado');
  assert.equal(faltaEntregarlo(carro('AAA112', { piezas: { capo: pieza('terminada'), techo: pieza('en-proceso') } })), false);
  assert.equal(faltaEntregarlo(carro('AAA113', { piezas: { capo: pieza('terminada'), techo: pieza('terminada') } })), true);
  assert.equal(faltaEntregarlo(carro('AAA114', { entregado: hace(0), piezas: { capo: pieza('terminada') } })), false);
});

test('Pendientes y En curso van del que más lleva esperando al más nuevo; Hechos, del último entregado hacia atrás', () => {
  const carros = [
    carro('NUE001', { creado: hace(0, 8) }),
    carro('VIE001', { creado: hace(6) }),
    carro('MED001', { creado: hace(2) }),
    carro('CUR002', { creado: hace(1), piezas: { capo: pieza('en-proceso') } }),
    carro('CUR001', { creado: hace(4), piezas: { capo: pieza('terminada') } }),
    carro('HEC001', { creado: hace(9), entregado: hace(5, 16) }),
    carro('HEC002', { creado: hace(5), entregado: hace(1, 16) }),
  ];
  const partes = partirTrabajos(carros, { ahora: HOY });
  assert.deepEqual(partes.pendientes.map((c) => c.placa), ['VIE001', 'MED001', 'NUE001']);
  assert.deepEqual(partes['en-curso'].map((c) => c.placa), ['CUR001', 'CUR002']);
  assert.deepEqual(partes.hechos.map((c) => c.placa), ['HEC002', 'HEC001']);
  assert.equal(partes.hechosAntes, 0);
  assert.equal(textoDeLosDeAntes(partes), '');
});

test('Hechos lista esta semana y las cuatro anteriores, y dice cuántos entregados quedan en Historial', () => {
  // La semana del sábado 5-dic empieza el lunes 30-nov: cuatro semanas atrás es el lunes 2-nov.
  const elDia = (mes, dia, hora = 16) => new Date(2026, mes, dia, hora, 0).toISOString();
  const carros = [
    carro('HEC001', { creado: elDia(9, 20), entregado: elDia(10, 2, 0) }), // el lunes 2-nov a las 0:00: entra
    carro('HEC002', { creado: elDia(9, 20), entregado: elDia(10, 1, 23) }), // el domingo 1-nov: ya no
    carro('HEC003', { creado: elDia(8, 1), entregado: elDia(8, 15) }),
    carro('HEC004', { creado: elDia(10, 20), entregado: elDia(11, 4) }),
  ];
  for (const ahora of [HOY, new Date(2026, 10, 30, 0, 0, 30), new Date(2026, 11, 6, 23, 59)]) {
    const partes = partirTrabajos(carros, { ahora });
    assert.deepEqual(partes.hechos.map((c) => c.placa), ['HEC004', 'HEC001'], ahora.toString());
    assert.equal(partes.hechosAntes, 2);
    assert.equal(partes.desde.getTime(), new Date(2026, 10, 2).getTime());
    assert.equal(textoDeLosDeAntes(partes), 'Los 2 entregados antes del 2 nov están en Historial.');
  }
  // La semana siguiente la ventana se corre una semana, y HEC001 pasa al Historial.
  const despues = partirTrabajos(carros, { ahora: new Date(2026, 11, 7, 8, 0) });
  assert.deepEqual(despues.hechos.map((c) => c.placa), ['HEC004']);
  assert.equal(textoDeLosDeAntes(despues), 'Los 3 entregados antes del 9 nov están en Historial.');
  assert.equal(textoDeLosDeAntes(partirTrabajos(carros.slice(2), { ahora: HOY })), 'El entregado antes del 2 nov está en Historial.');
});

test('lo que dice un grupo sin carros', () => {
  const partes = partirTrabajos([], { ahora: HOY });
  assert.equal(textoDeGrupoVacio('pendientes', partes), 'Ningún carro espera turno.');
  assert.equal(textoDeGrupoVacio('en-curso', partes), 'No hay carros en curso.');
  assert.equal(textoDeGrupoVacio('hechos', partes), 'No se ha entregado ningún carro desde el 2 nov.');
});

test('Trabajos abre en el grupo del último carro que se tocó: el recién creado no queda escondido detrás de otro botón', () => {
  const enCurso = carro('CUR001', { actualizado: hace(2), piezas: { capo: pieza('en-proceso') } });
  const pendiente = carro('PEN001', { actualizado: hace(1) });
  const hecho = carro('HEC001', { actualizado: hace(3, 16), entregado: hace(3, 16) });
  assert.equal(grupoInicial([], null, { ahora: HOY }), 'en-curso', 'sin carros, el del medio');
  assert.equal(grupoInicial([enCurso, pendiente, hecho], null, { ahora: HOY }), 'pendientes');
  assert.equal(grupoInicial([enCurso, hecho], null, { ahora: HOY }), 'en-curso');
  assert.equal(grupoInicial([{ ...enCurso, actualizado: hace(5) }, hecho], null, { ahora: HOY }), 'hechos', 'lo último fue una entrega');

  // Lo último que se tocó es un entregado de hace meses, que Hechos ya no lista: el primer grupo que tenga algo.
  const viejo = carro('VIE001', { creado: '2026-06-01T15:00:00.000Z', actualizado: '2026-12-04T15:00:00.000Z', entregado: '2026-06-10T15:00:00.000Z' });
  assert.equal(grupoInicial([viejo, { ...pendiente, actualizado: hace(3) }], null, { ahora: HOY }), 'pendientes');
  assert.equal(grupoInicial([viejo], null, { ahora: HOY }), 'en-curso', 'ninguno tiene nada: el del medio, y Hechos dice que hay uno en Historial');
});

test('el grupo que la persona escogió se respeta mientras no cambie nada en el registro', () => {
  const carros = [carro('CUR001', { actualizado: hace(2), piezas: { capo: pieza('en-proceso') } }), carro('HEC001', { actualizado: hace(3, 16), entregado: hace(3, 16) })];
  const huella = huellaDeTrabajos(carros);
  assert.equal(huella, 'CUR001 ' + hace(2));
  assert.equal(huellaDeTrabajos([]), '');
  // Escogió Hechos, abrió un carro para mirarlo y volvió: sigue en Hechos.
  assert.equal(grupoInicial(carros, { grupo: 'hechos', huella }, { ahora: HOY }), 'hechos');
  // Marcó una pieza en otro carro: la lista vuelve a donde quedó lo que tocó.
  const tocado = [carros[0], carros[1], carro('PEN001', { actualizado: hace(0, 10) })];
  assert.equal(grupoInicial(tocado, { grupo: 'hechos', huella }, { ahora: HOY }), 'pendientes');
  // Lo que venga dañado del almacenamiento no cuenta.
  for (const malo of [null, undefined, 'hechos', { grupo: 'otro', huella }, { grupo: 'hechos' }, {}]) assert.equal(grupoInicial(carros, malo, { ahora: HOY }), 'en-curso');
});

test('quién pinta: los nombres con sus piezas, la latonería aparte, y cuántas piezas no tienen a nadie', () => {
  const gente = [CARLOS, YEISON, ANDRES];
  const texto = (piezas, datos = {}, quienes = gente) => quienTrabaja(carro('AAA111', { ...datos, piezas }), quienes).texto;
  assert.equal(texto({}), '', 'sin piezas no hay nada que decir');
  assert.equal(texto({ capo: pieza('en-proceso', 'carlos') }), 'Pinta: Carlos (1)');
  assert.equal(texto({ capo: pieza('en-proceso', 'carlos'), techo: pieza('pendiente', 'carlos'), baul: pieza('pendiente', 'yeison') }), 'Pintan: Carlos (2) y Yeison (1)');
  // Empatados, por orden alfabético.
  assert.equal(texto({ capo: pieza('pendiente', 'yeison'), techo: pieza('pendiente', 'carlos') }), 'Pintan: Carlos (1) y Yeison (1)');
  // La latonería va primero, que es lo que se hace primero, y se agrupa por el trabajo de la pieza.
  assert.equal(texto({ capo: pieza('pendiente', 'carlos'), techo: pieza('en-proceso', 'andres', 'latoneria') }), 'Latonería: Andrés (1) · Pinta: Carlos (1)');
  assert.equal(texto({ capo: pieza('pendiente', 'andres', 'latoneria'), techo: pieza('pendiente') }), 'Latonería: Andrés (1) · 1 pieza sin pintor');
  assert.equal(texto({ capo: pieza('pendiente'), techo: pieza('pendiente') }), '2 piezas sin pintor');
  // Un pintor que ya se borró de Empleados es nadie: la nómina tampoco tiene a quién pagarle.
  assert.equal(texto({ capo: pieza('terminada', 'se-fue'), techo: pieza('pendiente', 'carlos') }), 'Pinta: Carlos (1) · 1 pieza sin pintor');

  // Tres personas: «A (3), B (2) y C (1)».
  const MARTA = crearEmpleado({ id: 'marta', nombre: 'Marta Díaz', rol: 'pintor' });
  const tres = { capo: pieza('pendiente', 'carlos'), techo: pieza('pendiente', 'carlos'), baul: pieza('pendiente', 'carlos'), 'bomper-del': pieza('pendiente', 'yeison'), 'bomper-tras': pieza('pendiente', 'yeison'), 'espejo-izq': pieza('pendiente', 'marta') };
  assert.equal(texto(tres, {}, [...gente, MARTA]), 'Pintan: Carlos (3), Yeison (2) y Marta (1)');

  // Dos Carlos en el mismo carro: con el apellido, para saber cuál.
  const OTRO = crearEmpleado({ id: 'carlos-2', nombre: 'Carlos Gómez', rol: 'pintor' });
  assert.equal(texto({ capo: pieza('pendiente', 'carlos'), techo: pieza('pendiente', 'carlos-2'), baul: pieza('pendiente', 'yeison') }, {}, [...gente, OTRO]), 'Pintan: Carlos Gómez (1), Carlos Pérez (1) y Yeison (1)');
  // Y si el otro Carlos no está en este carro, el nombre solo basta.
  assert.equal(texto({ capo: pieza('pendiente', 'carlos') }, {}, [...gente, OTRO]), 'Pinta: Carlos (1)');
});

test('en un entregado se dice quién lo pintó, en pasado, y ya no se pide ponerle pintor a nada', () => {
  const gente = [CARLOS, YEISON, ANDRES];
  const entregado = carro('HEC001', { entregado: hace(0, 16), piezas: { capo: pieza('terminada', 'carlos'), techo: pieza('terminada'), baul: pieza('terminada', 'andres', 'latoneria') } });
  assert.equal(quienTrabaja(entregado, gente).texto, 'Latonería: Andrés (1) · Pintó: Carlos (1)');
  assert.equal(quienTrabaja(entregado, gente).sinPintor, 1, 'la cuenta está, aunque la fila no la diga');
  const deDos = carro('HEC002', { entregado: hace(0, 16), piezas: { capo: pieza('terminada', 'carlos'), techo: pieza('terminada', 'yeison') } });
  assert.equal(quienTrabaja(deDos, gente).texto, 'Pintaron: Carlos (1) y Yeison (1)');
});

test('«sin pintor» solo se dice cuando hay a quién ponerle la pieza', () => {
  const piezas = { capo: pieza('pendiente'), techo: pieza('en-proceso') };
  const real = carro('AAA111', { piezas });
  const deDemo = carro('DEM099', { piezas, demo: true });
  const pintorDemo = crearEmpleado({ id: 'demo-carlos', nombre: 'Carlos Pérez', rol: 'pintor', demo: true });
  // Un taller que no anota empleados no tiene que ver un aviso en cada carro.
  assert.equal(quienTrabaja(real, []).texto, '');
  assert.equal(quienTrabaja(real, [CARLOS]).texto, '2 piezas sin pintor');
  // Todos retirados: no hay a quién.
  assert.equal(quienTrabaja(real, [{ ...CARLOS, activo: false }]).texto, '');
  // A un carro real no se le pone un empleado de la demostración, ni al revés: la nómina no paga un carro inventado.
  assert.equal(quienTrabaja(real, [pintorDemo]).texto, '');
  assert.equal(quienTrabaja(deDemo, [CARLOS]).texto, '');
  assert.equal(quienTrabaja(deDemo, [CARLOS, pintorDemo]).texto, '2 piezas sin pintor');
  // El carro de muestra que «Ver en 3D» deja solo en un taller de verdad no pide nada.
  for (const modelo of MODELOS) assert.equal(quienTrabaja(carroDeMuestra(modelo, HOY), [CARLOS, YEISON]).texto, '', modelo.nombre);
});

test('las partes vienen listas para pintar: texto, nombres en negrita y lo que falta aparte', () => {
  const c = carro('AAA111', { piezas: { capo: pieza('pendiente', 'carlos'), techo: pieza('pendiente', 'yeison'), baul: pieza('pendiente') } });
  assert.deepEqual(quienTrabaja(c, [CARLOS, YEISON]).partes, [
    { tipo: 'texto', texto: 'Pintan: ' },
    { tipo: 'nombre', texto: 'Carlos' },
    { tipo: 'texto', texto: ' (1) y ' },
    { tipo: 'nombre', texto: 'Yeison' },
    { tipo: 'texto', texto: ' (1) · ' },
    { tipo: 'falta', texto: '1 pieza sin pintor' },
  ]);
  assert.deepEqual(quienTrabaja(carro('AAA112'), [CARLOS]).partes, []);
});

test('cuándo entró: hoy, ayer, o el día con su fecha', () => {
  assert.equal(fechaDeEntrada({ creado: hace(0, 8) }, HOY), 'entró hoy');
  assert.equal(fechaDeEntrada({ creado: hace(1, 18) }, HOY), 'entró ayer');
  assert.equal(fechaDeEntrada({ creado: hace(2) }, HOY), 'entró el jue 3 dic');
  assert.equal(fechaDeEntrada({ creado: hace(5) }, HOY), 'entró el lun 30 nov');
  assert.equal(fechaDeEntrada({ creado: new Date(2025, 11, 20, 9, 0).toISOString() }, HOY), 'entró el sáb 20 dic 2025');
  assert.equal(fechaDeEntrada({ creado: 'no es una fecha' }, HOY), '');
});

test('la demostración, como en el boceto: 3 pendientes, 5 en curso y las frases de cada carro', () => {
  const carros = carrosDemo(HOY);
  const gente = empleadosDemo(HOY);
  const partes = partirTrabajos(carros, { ahora: HOY });
  assert.deepEqual(partes.pendientes.map((c) => c.placa), ['DEM034', 'DEM032', 'DEM033']);
  assert.deepEqual(partes['en-curso'].map((c) => c.placa), ['DEM006', 'DEM007', 'DEM008', 'DEM003', 'DEM004']);
  // Los de esta semana y las cuatro anteriores: 2 + 4 + 4 + 3 + 3. Los 10 de octubre quedan para el Historial.
  assert.equal(partes.hechos.length, 16);
  assert.equal(partes.hechosAntes, 10);
  assert.deepEqual(partes.hechos.slice(0, 2).map((c) => c.placa), ['DEM031', 'DEM030']);
  assert.equal(grupoInicial(carros, null, { ahora: HOY }), 'en-curso');

  const dice = Object.fromEntries([...partes.pendientes, ...partes['en-curso']].map((c) => [c.placa, fechaDeEntrada(c, HOY) + ' | ' + quienTrabaja(c, gente).texto]));
  assert.deepEqual(dice, {
    DEM034: 'entró ayer | Latonería: Andrés (2) · Pinta: Carlos (2)',
    DEM032: 'entró hoy | Latonería: Wilmer (1) · Pinta: Yeison (2)',
    DEM033: 'entró hoy | 2 piezas sin pintor',
    DEM006: 'entró el lun 30 nov | Pintan: Carlos (4) y Yeison (2)',
    DEM007: 'entró el mar 1 dic | Pinta: Yeison (3) · 2 piezas sin pintor',
    DEM008: 'entró el mié 2 dic | Pinta: Carlos (5)',
    DEM003: 'entró el jue 3 dic | Latonería: Andrés (2) · Pinta: Carlos (2)',
    DEM004: 'entró ayer | Latonería: Wilmer (1) · 2 piezas sin pintor',
  });
  // Sin los empleados de la demostración (alguien los borró uno por uno), sus carros no piden pintor.
  assert.ok(partes['en-curso'].every((c) => quienTrabaja(c, []).texto === ''));
  // Ninguno de la demostración está «todo terminado, falta entregarlo»: eso se ve cuando el taller lo use.
  assert.equal(carros.filter(faltaEntregarlo).length, 0);
});
