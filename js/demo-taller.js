// El taller de demostración: cinco empleados y los carros de ocho semanas, para que quien abre la app por primera
// vez la vea como la vería un taller que ya la usa (pedido de Joan del 5-dic-2026: «un taller funcional con
// empleados de prueba, trabajos hechos con su historial, los que se están haciendo y los que están pendientes»).
//
// Todo es inventado: placas DEM0xx (no existen en Colombia), nombres de mentira, y cada carro y cada empleado lleva
// `demo: true`, que es lo que deja quitarlos en bloque sin tocar lo real (demo.js).
//
// Las fechas se cuentan hacia atrás desde hoy, POR SEMANAS: una semana pasada trae siempre los mismos carros
// entregados, la misma plata y las mismas piezas terminadas, se cargue un lunes o un sábado. Así las cuentas se
// pueden escribir y probar (pruebas/demo-taller.test.js): vistas en la semana del 30-nov-2026, las cuatro semanas
// de noviembre dan los $ 21.300.000 en 14 carros y las 95 piezas del plan (PLAN-NEGOCIO.md, «Las cuentas de la
// demostración nueva»). Lo de esta semana se cuenta en días («hace 2 días») y se queda siempre dentro de la
// semana: un lunes temprano la demostración no amanece con la nómina en cero.
//
// Sin DOM: lo usan demo.js y las pruebas.
import { datosDeEntrada, entradaDe } from './catalogo.js';
import { crearCarro } from './garaje.js';
import { PIEZAS_POR_ID } from './piezas.js';
import { inicioDeSemana } from './tablero.js';

export const EMPLEADOS_DEL_TALLER = [
  { id: 'demo-carlos', nombre: 'Carlos Pérez', rol: 'pintor' },
  { id: 'demo-yeison', nombre: 'Yeison Rojas', rol: 'pintor' },
  { id: 'demo-andres', nombre: 'Andrés Mora', rol: 'latonero' },
  { id: 'demo-wilmer', nombre: 'Wilmer Díaz', rol: 'latonero' },
  // La ayudante anota; no pinta, así que no tiene piezas. Sale en Empleados con su nómina en cero.
  { id: 'demo-luisa', nombre: 'Luisa Gómez', rol: 'asistente' },
];

// Quién hace cada pieza, con una letra para que la tabla se lea de corrido. El guion es «nadie todavía».
const QUIEN = { C: 'demo-carlos', Y: 'demo-yeison', A: 'demo-andres', W: 'demo-wilmer', '-': '' };

// ---------- Las tablas ----------
//
// Las piezas van como «pieza:quién», separadas por espacios; un + después de quién dice que lleva latonería además
// de pintura (y entonces quién es un latonero: la pieza le paga a uno solo, LEEME, decisión 9).

// Los entregados en semanas pasadas: [placa, marca, línea del catálogo, versión, color, hace cuántas semanas se
// entregó, qué día (0 = lunes ... 5 = sábado), lo cobrado, piezas]. Todas las piezas quedaron terminadas, menos la
// que diga :P (se entregó con eso sin hacer, y el Historial lo cuenta).
const ENTREGADOS = [
  // Hace siete semanas: $ 4.600.000
  ['DEM009', 'Chevrolet', 'Sail', '2017', '#f2f2f0', 7, 2, 1300000, 'baul:A+ bomper-tras:C costado-der:W+ costado-izq:Y'],
  ['DEM010', 'Chevrolet', 'Spark GT', '2016', '#b8232a', 7, 3, 1450000, 'puerta-del-der:A+ puerta-tras-der:Y guardafango-del-der:C estribo-der:W+ espejo-der:C'],
  ['DEM011', 'Nissan', 'Versa (N17)', '2018', '#b9bcc0', 7, 5, 1850000, 'capo:C techo:Y guardafango-del-izq:C guardafango-del-der:Y bomper-del:C puerta-del-izq:A+ puerta-del-der:W+'],
  // Hace seis: $ 5.900.000
  ['DEM012', 'Renault', 'Logan II', '2018', '#1f4e9c', 6, 1, 1200000, 'capo:A+ bomper-del:C guardafango-del-izq:W+ guardafango-del-der:Y'],
  ['DEM013', 'Mazda', '3 (3ª gen BM/BN) sedán', '2017', '#6d7278', 6, 2, 1700000, 'puerta-del-izq:A+ puerta-tras-izq:W+ costado-izq:C estribo-izq:Y espejo-izq:C guardafango-del-izq:Y'],
  ['DEM014', 'Toyota', 'Corolla (E170)', '2016', '#f2f2f0', 6, 3, 650000, 'baul:C bomper-tras:Y'],
  ['DEM015', 'Chevrolet', 'Tracker (2ª generación)', '2022', '#1b1d21', 6, 5, 2350000, 'capo:C techo:C baul:Y bomper-del:Y bomper-tras:C puerta-del-izq:Y puerta-del-der:C puerta-tras-izq:Y puerta-tras-der:C guardafango-del-izq:A+ guardafango-del-der:W+'],
  // Hace cinco: $ 4.100.000
  ['DEM016', 'Hyundai', 'Accent i25 (4ª gen RB sedán)', '2015', '#b9bcc0', 5, 1, 1000000, 'puerta-del-der:W+ puerta-tras-der:C costado-der:Y bomper-tras:C'],
  ['DEM017', 'Chevrolet', 'Spark GT', '2018', '#f2f2f0', 5, 3, 1200000, 'capo:Y bomper-del:C guardafango-del-der:A+ guardafango-del-izq:C techo:Y'],
  ['DEM018', 'Chevrolet', 'Captiva (nueva)', 'Premier 2021', '#1b1d21', 5, 4, 1900000, 'techo:C capo:Y baul:C puerta-del-izq:A+ puerta-tras-izq:Y costado-izq:W+ guardafango-del-izq:C'],
  // Hace cuatro: $ 5.200.000
  ['DEM019', 'Renault', 'Duster II', '2022', '#6d7278', 4, 3, 2300000, 'capo:C techo:Y bomper-del:C bomper-tras:Y guardafango-del-izq:A+ guardafango-del-der:C puerta-del-izq:W+ puerta-del-der:Y puerta-tras-izq:C puerta-tras-der:Y'],
  ['DEM020', 'Renault', 'Logan II', '2021', '#b9bcc0', 4, 4, 1250000, 'baul:A+ bomper-tras:C costado-izq:Y costado-der:W+ puerta-tras-izq:C'],
  ['DEM021', 'Kia', 'Sportage (4ª gen QL)', '2019', '#1b1d21', 4, 5, 1650000, 'capo:Y bomper-del:C guardafango-del-izq:Y espejo-izq:C puerta-del-izq:A+ guardafango-del-der:C bomper-tras:Y'],
  // Hace tres: $ 4.400.000
  ['DEM005', 'Kia', 'Picanto (3ª gen JA) / New Picanto', '2020', '#1f4e9c', 3, 1, 1000000, 'puerta-tras-izq:Y estribo-izq:Y costado-izq:C puerta-del-izq:W+'],
  ['DEM022', 'Nissan', 'Frontier / NP300 (D23) doble cabina', '2020', '#f2f2f0', 3, 3, 1850000, 'capo:A+ guardafango-del-der:W+ bomper-del:C puerta-del-der:Y puerta-tras-der:C costado-der:Y estribo-der:W+ espejo-der:C'],
  ['DEM023', 'Chevrolet', 'Spark GT', '2015', '#6b1f2a', 3, 5, 1550000, 'techo:C capo:Y baul:C bomper-del:Y bomper-tras:C guardafango-del-izq:A+'],
  // Hace dos: $ 6.300.000. El Logan salió con el espejo sin hacer: así se ve en el Historial un carro que se fue con algo pendiente.
  ['DEM002', 'Renault', 'Logan II', '2019', '#f2f2f0', 2, 1, 1300000, 'puerta-del-der:A+ puerta-tras-der:Y costado-der:C bomper-tras:C espejo-der:-:P'],
  ['DEM024', 'Toyota', 'Hilux (AN120) doble cabina', '2021', '#b9bcc0', 2, 3, 2750000, 'capo:C techo:Y bomper-del:C guardafango-del-izq:A+ guardafango-del-der:W+ puerta-del-izq:Y puerta-del-der:C puerta-tras-izq:Y puerta-tras-der:C costado-izq:A+ costado-der:Y baul:C'],
  ['DEM025', 'Mazda', '2 (DJ) hatchback / Mazda 2 Sport', '2019', '#b8232a', 2, 4, 1000000, 'bomper-del:C guardafango-del-izq:Y capo:C guardafango-del-der:Y'],
  ['DEM026', 'Chevrolet', 'Spark GT', '2017', '#1f4e9c', 2, 5, 1250000, 'capo:Y techo:C puerta-del-izq:W+ puerta-tras-izq:C costado-izq:Y'],
  // La semana pasada: $ 5.400.000
  ['DEM001', 'Chevrolet', 'Onix (hatchback 2ª generación)', '2022', '#b8232a', 1, 1, 1100000, 'capo:A+ bomper-del:C guardafango-del-izq:Y guardafango-del-der:C'],
  ['DEM027', 'Hyundai', 'Tucson (3ª gen TL)', '2018', '#6d7278', 1, 2, 1550000, 'puerta-del-izq:W+ puerta-tras-izq:A+ costado-izq:C estribo-izq:Y guardafango-del-izq:C espejo-izq:Y bomper-del:C'],
  ['DEM028', 'Renault', 'Logan II', '2020', '#1b1d21', 1, 3, 1200000, 'baul:C bomper-tras:Y costado-der:W+ costado-izq:C puerta-tras-der:A+'],
  ['DEM029', 'Chevrolet', 'Captiva (nueva)', 'LT 2022', '#b9bcc0', 1, 5, 1550000, 'capo:C bomper-del:Y guardafango-del-izq:A+ puerta-del-izq:C puerta-tras-izq:Y techo:C costado-izq:Y'],
];

// Los entregados esta semana: se terminaron casi todos la semana pasada (:S) y el cliente pasó por ellos hace
// `entregaHace` días. :T3 es «terminada hace 3 días».
const ENTREGADOS_ESTA_SEMANA = [
  { placa: 'DEM030', marca: 'Mazda', linea: 'CX-5 (2ª gen KF)', version: '2020', color: '#b8232a', entregaHace: 2, cobro: 1650000, piezas: 'puerta-del-der:A+:T3 puerta-tras-der:C:S costado-der:Y:S bomper-tras:C:S guardafango-del-der:W+:T3' },
  { placa: 'DEM031', marca: 'Renault', linea: 'Sandero Stepway', version: '2019', color: '#d8c9a3', entregaHace: 1, cobro: 1250000, piezas: 'capo:Y:S bomper-del:C:S guardafango-del-der:Y:S espejo-der:C:S' },
];

// Los que están en el taller. `entraHace`: hace cuántos días entró. Cada pieza dice cómo va: :P pendiente, :E1 en
// proceso desde hace un día, :T2 terminada hace dos. `cobro`: lo que se le va a cobrar al cliente. Lo traen los cinco que
// se están haciendo, y suman los $ 4.150.000 «Por cobrar» del Panel; a los pendientes nadie les ha puesto precio.
//
// `muestra`: es el carro que abre «Ver en 3D» en la pestaña Vehículos para el modelo de su línea (demo.js,
// carroDeMuestra). Sus piezas están del lado que se ve al abrir el 3D (el izquierdo y el frente): antes estaban del
// derecho, y el carro abría sin una sola pieza de color a la vista.
const EN_EL_TALLER = [
  { placa: 'DEM006', marca: 'Chevrolet', linea: 'Captiva (nueva)', version: 'LT 2020', color: '', entraHace: 5, muestra: true, cobro: 1150000, piezas: 'capo:C:T1 bomper-del:C:E1 guardafango-del-izq:C:E1 puerta-del-izq:Y:E0 puerta-tras-izq:Y:P costado-izq:C:P' },
  { placa: 'DEM007', marca: 'Renault', linea: 'Logan II', version: 'Intens 2020', color: '', entraHace: 4, muestra: true, cobro: 900000, piezas: 'bomper-del:Y:T2 capo:Y:T1 guardafango-del-izq:Y:E0 puerta-del-izq:-+:E1 espejo-izq:-:P' },
  { placa: 'DEM008', marca: 'Chevrolet', linea: 'Spark GT', version: '2014', color: '', entraHace: 3, muestra: true, cobro: 800000, piezas: 'puerta-del-izq:C:T2 puerta-tras-izq:C:T1 costado-izq:C:T1 estribo-izq:C:T0 guardafango-del-izq:C:E0' },
  { placa: 'DEM003', marca: 'Mazda', linea: 'CX-30', version: '2021', color: '#6d7278', entraHace: 2, cobro: 750000, piezas: 'puerta-del-izq:A+:E1 costado-izq:A+:P techo:C:P capo:C:P' },
  { placa: 'DEM004', marca: 'Toyota', linea: 'Hilux (AN120) doble cabina', version: '2018', color: '#1b1d21', entraHace: 1, cobro: 550000, piezas: 'baul:W+:E0 costado-izq:-:P bomper-tras:-:P' },
  // Los pendientes: entraron y nadie ha empezado. Uno ya tiene a quién, otro a medias y otro a nadie.
  { placa: 'DEM034', marca: 'Renault', linea: 'Duster I', version: '2016', color: '#6b1f2a', entraHace: 1, piezas: 'capo:C:P techo:C:P puerta-del-izq:A+:P puerta-tras-izq:A+:P' },
  { placa: 'DEM032', marca: 'Renault', linea: 'Logan II', version: '2022', color: '#f2f2f0', entraHace: 0, piezas: 'guardafango-del-der:W+:P puerta-del-der:Y:P bomper-del:Y:P' },
  { placa: 'DEM033', marca: 'Chevrolet', linea: 'Spark GT', version: '2019', color: '#b8232a', entraHace: 0, piezas: 'baul:-:P bomper-tras:-:P' },
];

// ---------- Las fechas ----------

const MINUTO = 60000;

// El lunes de hace `semanas` semanas, más `dia` días, a esa hora. Con setDate y no con milisegundos: una semana
// con cambio de hora (no en Colombia, sí donde corran las pruebas) seguiría cayendo en su día. Lo usan también los
// gastos de la demostración (demo-gastos.js), que cuentan sus semanas igual.
export function alDia(lunes, semanas, dia, hora, minuto = 0) {
  const d = new Date(lunes);
  d.setDate(d.getDate() - 7 * semanas + dia);
  d.setHours(hora, minuto, 0, 0);
  return d;
}

// Hace `dias` días a esa hora, pero nunca en el futuro: a las 8 de la mañana, «hoy a las 11» todavía no pasó.
function hace(ahora, dias, hora, minuto = 0) {
  const d = new Date(ahora);
  d.setDate(d.getDate() - dias);
  d.setHours(hora, minuto, 0, 0);
  return new Date(Math.min(d.getTime(), ahora.getTime() - MINUTO));
}

// Lo mismo, sin salirse de esta semana: lo que la demostración dice que pasó «esta semana» cuenta en la nómina y
// en la gráfica de esta semana, también un lunes o un martes.
export function estaSemana(ahora, lunes, dias, hora, minuto = 0) {
  const pedida = hace(ahora, dias, hora, minuto).getTime();
  const piso = Math.min(alDia(lunes, 0, 0, 7, minuto).getTime(), ahora.getTime() - MINUTO);
  return new Date(Math.max(lunes.getTime(), pedida, piso));
}

// Un domingo no se trabaja: lo que caiga ahí se corre al sábado.
function sinDomingo(fecha) {
  const d = new Date(fecha);
  if (d.getDay() === 0) d.setDate(d.getDate() - 1);
  return d;
}

// ---------- De la tabla al carro ----------

// «capo:A+:T2» → { id: 'capo', pintor: 'demo-andres', trabajo: 'latoneria', como: 'T', dias: 2 }
//
// Una pieza que no existe o repetida revienta aquí: crearCarro la habría descartado callada, y la plata de esa
// semana daría 90.000 menos sin que nadie supiera por qué.
function leerPiezas(texto) {
  const vistas = new Set();
  return texto.split(' ').map((parte) => {
    const [id, quien = '-', estado = ''] = parte.split(':');
    const letra = quien.replace('+', '');
    if (!(letra in QUIEN)) throw new Error('La demostración cita a alguien que no existe: ' + parte);
    if (!PIEZAS_POR_ID.has(id) || vistas.has(id)) throw new Error('La demostración trae una pieza que no existe o repetida: ' + parte);
    vistas.add(id);
    return { id, pintor: QUIEN[letra], trabajo: quien.endsWith('+') ? 'latoneria' : 'pintura', como: estado.slice(0, 1), dias: Number(estado.slice(1)) || 0 };
  });
}

function ficha(marca, linea) {
  const entrada = entradaDe(marca, linea);
  if (!entrada) throw new Error('La demostración trae un carro que no está en el catálogo: ' + marca + ' ' + linea);
  return datosDeEntrada(entrada);
}

const iso = (fecha) => fecha.toISOString();

// Un entregado de una semana pasada. Si se entregó de miércoles en adelante, sus piezas se terminaron esa misma
// semana, repartidas entre el lunes y la víspera; si se entregó lunes o martes, se terminaron de jueves a sábado de
// la semana anterior. Con esa regla, cuántas piezas paga cada semana sale de la tabla y no del día en que se mire.
function carroEntregado([placa, marca, linea, version, color, semanas, dia, cobro, piezas], lunes) {
  const lista = leerPiezas(piezas);
  const hechas = lista.filter((p) => p.como !== 'P');
  const entregado = alDia(lunes, semanas, dia, 16 + (hechas.length % 2));
  const cuando = (i) => (dia >= 2 ? alDia(lunes, semanas, Math.floor((i * dia) / hechas.length), 9 + (i % 8)) : alDia(lunes, semanas + 1, 3 + Math.floor((i * 3) / hechas.length), 9 + (i % 8)));
  const entro = sinDomingo(new Date(cuando(0).getTime() - 2 * 86400000));
  entro.setHours(8, 0, 0, 0);
  const lasPiezas = {};
  let i = 0;
  for (const p of lista) {
    const terminada = p.como !== 'P';
    lasPiezas[p.id] = { estado: terminada ? 'terminada' : 'pendiente', desde: iso(terminada ? cuando(i) : entro), trabajo: p.trabajo, pintor: p.pintor };
    if (terminada) i += 1;
  }
  return crearCarro({ placa, ...ficha(marca, linea), version, color, cobro, entregado: iso(entregado), demo: true, creado: iso(entro), actualizado: iso(entregado), piezas: lasPiezas });
}

function carroDeEstaSemana(c, ahora, lunes) {
  const entregado = estaSemana(ahora, lunes, c.entregaHace, 16);
  const entro = alDia(lunes, 1, 2, 8);
  const lasPiezas = {};
  leerPiezas(c.piezas).forEach((p, i) => {
    // :S, la semana pasada (viernes o sábado); :T3, hace tres días, antes de entregarlo y sin salirse de esta semana.
    const desde = p.como === 'S' ? alDia(lunes, 1, 4 + (i % 2), 10 + i) : new Date(Math.max(lunes.getTime(), Math.min(estaSemana(ahora, lunes, p.dias, 10, i).getTime(), entregado.getTime() - (i + 1) * MINUTO)));
    lasPiezas[p.id] = { estado: 'terminada', desde: iso(desde), trabajo: p.trabajo, pintor: p.pintor };
  });
  return crearCarro({ placa: c.placa, ...ficha(c.marca, c.linea), version: c.version, color: c.color, cobro: c.cobro, entregado: iso(entregado), demo: true, creado: iso(entro), actualizado: iso(entregado), piezas: lasPiezas });
}

function carroEnElTaller(c, ahora, lunes) {
  const entro = sinDomingo(hace(ahora, c.entraHace, 8));
  let ultimo = entro;
  const lasPiezas = {};
  leerPiezas(c.piezas).forEach((p, i) => {
    let desde = entro;
    if (p.como === 'T') desde = estaSemana(ahora, lunes, p.dias, 10, i);
    else if (p.como === 'E') desde = hace(ahora, p.dias, 9, i);
    // Ninguna pieza se movió antes de que el carro entrara.
    if (desde.getTime() < entro.getTime()) desde = entro;
    if (desde.getTime() > ultimo.getTime()) ultimo = desde;
    lasPiezas[p.id] = { estado: p.como === 'T' ? 'terminada' : p.como === 'E' ? 'en-proceso' : 'pendiente', desde: iso(desde), trabajo: p.trabajo, pintor: p.pintor };
  });
  return crearCarro({ placa: c.placa, ...ficha(c.marca, c.linea), version: c.version, color: c.color, cobro: c.cobro || 0, demo: true, creado: iso(entro), actualizado: iso(ultimo), piezas: lasPiezas });
}

// Los carros de la demostración, del que entró hace más tiempo al más nuevo.
export function carrosDelTaller(ahora = new Date()) {
  const lunes = inicioDeSemana(ahora);
  return [
    ...ENTREGADOS.map((fila) => carroEntregado(fila, lunes)),
    ...ENTREGADOS_ESTA_SEMANA.map((c) => carroDeEstaSemana(c, ahora, lunes)),
    ...EN_EL_TALLER.map((c) => carroEnElTaller(c, ahora, lunes)),
  ];
}

// Las placas de los carros de muestra de la pestaña Vehículos (DEM006, DEM007 y DEM008).
export const PLACAS_DE_MUESTRA = EN_EL_TALLER.filter((c) => c.muestra).map((c) => c.placa);
