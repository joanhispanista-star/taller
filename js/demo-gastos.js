// Los gastos del taller de demostración: los dos locales con su arriendo, las compras de insumos de ocho semanas y
// los servicios, para que la pantalla Gastos (y después el Panel) se vea como la de un taller que ya la usa. Va con
// los carros y los empleados de demo-taller.js: los carga y los quita demo.js, todo junto.
//
// Todo es inventado y cada gasto y cada local lleva `demo: true`. Los recibos son DIBUJOS que dicen «recibo de
// demostración»: nunca la foto ni el nombre de un negocio de verdad.
//
// Las cuentas están escritas para que cuadren con el plan (PLAN-NEGOCIO.md, «Las cuentas de la demostración nueva») y
// pruebas/gastos.test.js las vigila: cargada en la semana del 30-nov-2026, noviembre da $ 3.460.000 en insumos,
// $ 3.200.000 de arriendo y $ 660.000 en servicios, y la semana en curso 7 compras por $ 961.000, una sin recibo.
//
// Dos relojes distintos, a propósito:
// - Las compras van POR SEMANAS hacia atrás desde hoy, como los carros: una semana pasada trae siempre las mismas.
// - El arriendo y los servicios van POR MES de calendario: el arriendo se paga el día tal de cada mes, se mire cuando
//   se mire.
//
// Sin DOM: lo usan demo.js y las pruebas.
import { crearGasto, crearLocal, mesDe } from './gastos.js';
import { diaCorto, nombreDelGasto } from './gastos-cuentas.js';
import { alDia, estaSemana } from './demo-taller.js';
import { inicioDeSemana, pesos } from './tablero.js';

export const LOCALES_DEL_TALLER = [
  { id: 'demo-local-1', nombre: 'Local 1', uso: 'Latonería', arriendo: 1800000, diaDePago: 5 },
  { id: 'demo-local-2', nombre: 'Local 2', uso: 'Pintura y cabina', arriendo: 1400000, diaDePago: 10 },
];

const LOCAL = { 1: 'demo-local-1', 2: 'demo-local-2' };

// ---------- Las tablas ----------

// Las compras de las semanas pasadas: [hace cuántas semanas, qué día (0 = lunes ... 5 = sábado), qué, detalle, valor,
// local, y la placa si fue para un solo carro]. Todas con recibo. Las cuatro semanas de noviembre (de la 4 a la 1)
// suman $ 3.293.000; con los $ 167.000 del lunes 30 de la semana en curso, noviembre da los $ 3.460.000 del plan.
const COMPRAS_DE_ANTES = [
  // Hace siete semanas: $ 614.000
  [7, 0, 'pintura', 'rojo, 1/4 de galón', 88000, 2, 'DEM010'],
  [7, 1, 'barniz', '2K, 1 galón', 238000, 2],
  [7, 1, 'thinner', '5 galones', 162000, 2],
  [7, 2, 'cinta', 'de enmascarar, 12 rollos', 70000, 2],
  [7, 4, 'lija', '400 y 600, 1 caja', 56000, 1],
  // Hace seis: $ 941.000 en insumos y el arreglo del compresor, que no es un insumo
  [6, 0, 'pintura', 'blanco, 1 galón', 262000, 2, 'DEM014'],
  [6, 1, 'barniz', '2K, 1 galón', 238000, 2],
  [6, 2, 'pintura', 'negro, 1/4 de galón', 86000, 2, 'DEM015'],
  [6, 2, 'thinner', '5 galones', 162000, 2],
  [6, 3, 'masilla', 'poliéster, 1 galón', 45000, 1],
  [6, 3, 'lija', '400 y 600, 1 caja', 56000, 1],
  [6, 4, 'pulimento', '1 litro', 92000, 2],
  [6, 5, 'otro', 'Arreglo del compresor', 180000, 2],
  // Hace cinco: $ 718.000
  [5, 0, 'pintura', 'negro, 1 galón', 272000, 2, 'DEM018'],
  [5, 1, 'barniz', '2K, 1 galón', 238000, 2],
  [5, 1, 'masilla', 'poliéster, 1 galón', 45000, 1, 'DEM017'],
  [5, 2, 'lija', '400 y 600, 1 caja', 56000, 1],
  [5, 3, 'cinta', 'de enmascarar, 12 rollos', 70000, 2],
  [5, 4, 'thinner', '1 galón', 37000, 2],
  // Hace cuatro: $ 743.000
  [4, 0, 'pintura', 'gris, 1 galón', 268000, 2, 'DEM019'],
  [4, 0, 'thinner', '5 galones', 162000, 2],
  [4, 1, 'masilla', 'poliéster, 1 galón', 45000, 1, 'DEM020'],
  [4, 2, 'cinta', 'de enmascarar, 12 rollos', 70000, 2],
  [4, 3, 'lija', '400 y 600, 1 caja', 56000, 1],
  [4, 4, 'pulimento', '1 litro', 92000, 2],
  [4, 5, 'lija', 'discos para pulidora, 10', 50000, 1],
  // Hace tres: $ 688.000
  [3, 0, 'pintura', 'blanco, 1 galón', 262000, 2, 'DEM022'],
  [3, 1, 'barniz', '2K, 1 galón', 238000, 2],
  [3, 2, 'masilla', 'poliéster, 1 galón', 45000, 1],
  [3, 3, 'lija', '400 y 600, 1 caja', 56000, 1],
  [3, 4, 'thinner', '1 galón', 37000, 2],
  [3, 5, 'cinta', 'papel de enmascarar, 1 rollo', 50000, 2],
  // Hace dos: $ 742.000
  [2, 0, 'pintura', 'rojo, 1/4 de galón', 88000, 2, 'DEM025'],
  [2, 0, 'barniz', '2K, 1 galón', 238000, 2],
  [2, 1, 'masilla', 'poliéster, 1 galón', 45000, 1, 'DEM024'],
  [2, 1, 'pintura', 'azul, 1/4 de galón', 85000, 2, 'DEM026'],
  [2, 2, 'thinner', '5 galones', 162000, 2],
  [2, 3, 'lija', '320 y 400, 1 caja', 54000, 1],
  [2, 4, 'cinta', 'de enmascarar, 12 rollos', 70000, 2],
  // La semana pasada: 9 compras, $ 1.120.000
  [1, 0, 'pintura', 'negro, 1 galón', 272000, 2, 'DEM028'],
  [1, 0, 'barniz', '2K, 1 galón', 238000, 2],
  [1, 0, 'masilla', 'poliéster, 1 galón', 45000, 1, 'DEM027'],
  [1, 1, 'thinner', '5 galones', 162000, 2],
  [1, 1, 'lija', '400 y 600, 1 caja', 56000, 1],
  [1, 3, 'cinta', 'de enmascarar, 12 rollos', 70000, 2],
  [1, 3, 'pintura', 'gris plata, 1/4 de galón', 86000, 2, 'DEM029'],
  [1, 4, 'pulimento', '1 litro', 92000, 2],
  [1, 5, 'lija', 'discos para pulidora, 20', 99000, 1],
];

// Las de esta semana: 7 compras, $ 961.000, una sin recibo (para que se vea el aviso). `hace`: hace cuántos días, sin
// salirse de la semana: un lunes todas caen en lunes, y «Esta semana» sigue diciendo 7 compras.
const COMPRAS_DE_ESTA_SEMANA = [
  { hace: 1, hora: 11, que: 'pintura', detalle: 'base gris, 1 galón', valor: 285000, local: 2, placa: 'DEM007' },
  { hace: 1, hora: 10, que: 'barniz', detalle: '2K, 1 galón', valor: 240000, local: 2 },
  { hace: 2, hora: 9, que: 'masilla', detalle: 'poliéster, 1 galón', valor: 46000, local: 1, placa: 'DEM003' },
  { hace: 3, hora: 15, que: 'thinner', detalle: '5 galones', valor: 165000, local: 2 },
  { hace: 3, hora: 10, que: 'lija', detalle: '400 y 600, 1 caja', valor: 58000, local: 1, sinRecibo: true },
  { hace: 5, hora: 16, que: 'cinta', detalle: 'de enmascarar, 12 rollos', valor: 72000, local: 2 },
  { hace: 5, hora: 9, que: 'pulimento', detalle: '1 litro', valor: 95000, local: 2 },
];

// Los servicios de cada mes: qué día se pagan y lo que costaron este mes y los tres anteriores. Los de noviembre
// (la segunda cifra de cada uno) suman los $ 660.000 del plan.
const SERVICIOS_DE_CADA_MES = [
  { que: 'luz', local: 2, dia: 2, valores: [312000, 298000, 305000, 301000] },
  { que: 'agua', local: 1, dia: 15, valores: [96000, 92000, 89000, 90000] },
  { que: 'luz', local: 1, dia: 18, valores: [126000, 124000, 118000, 121000] },
  { que: 'internet', local: 1, dia: 20, valores: [85000, 85000, 85000, 85000] },
  { que: 'agua', local: 2, dia: 22, valores: [63000, 61000, 58000, 60000] },
];

// El taller de la demostración paga el arriendo un par de días antes de que venza: el Local 1 (vence el 5) el día 3,
// y el Local 2 (vence el 10) el día 9. Hasta ese día, el arriendo del mes sale «falta pagarlo».
const DIA_EN_QUE_PAGA = { 1: 3, 2: 9 };

// Con cuántos días de anticipación llega el recibo de un servicio: antes de eso todavía no existe.
const DIAS_DE_AVISO = 12;
const MESES_DE_HISTORIA = 3;
const MINUTO = 60000;
const DIA = 86400000;

// ---------- De la tabla al gasto ----------

const iso = (fecha) => fecha.toISOString();

export function localesDelTaller(ahora = new Date()) {
  // Llevan medio año en la app: así los tres meses anteriores salen con su pago, y no como «antes de existir».
  const creado = iso(new Date(ahora.getFullYear(), ahora.getMonth() - 6, 1, 8, 0, 0));
  return LOCALES_DEL_TALLER.map((l) => crearLocal({ ...l, demo: true, creado }, creado));
}

// El día `dia` del mes de hace `meses` meses, a esa hora. Con un número negativo, del mes que viene.
function delMes(ahora, meses, dia, hora, minuto = 0) {
  return new Date(ahora.getFullYear(), ahora.getMonth() - meses, dia, hora, minuto, 0, 0);
}

// Los gastos de la demostración, cada uno con `conRecibo`: si la demostración le guarda su recibo dibujado.
export function gastosDelTaller(ahora = new Date()) {
  const lunes = inicioDeSemana(ahora);
  const lista = [];
  // `creado`: el día del gasto. El de un servicio que todavía no vence es de hoy: su recibo ya llegó, no llega el día 15.
  const hoy = iso(ahora);
  const poner = (datos, conRecibo) => {
    const creado = datos.fecha < hoy ? datos.fecha : hoy;
    lista.push({ gasto: crearGasto({ ...datos, demo: true, creado }, creado), conRecibo });
  };

  const cuenta = new Map();
  for (const [semanas, dia, que, detalle, valor, local, placa = ''] of COMPRAS_DE_ANTES) {
    const n = (cuenta.get(semanas) || 0) + 1;
    cuenta.set(semanas, n);
    const fecha = iso(alDia(lunes, semanas, dia, 9 + (n % 7), 10 * (n % 5)));
    poner({ id: 'demo-compra-' + semanas + '-' + n, tipo: que === 'otro' ? 'otro' : 'insumo', que, detalle, valor, fecha, local: LOCAL[local], placa }, true);
  }
  COMPRAS_DE_ESTA_SEMANA.forEach((c, i) => {
    const fecha = iso(estaSemana(ahora, lunes, c.hace, c.hora, i));
    poner({ id: 'demo-compra-0-' + (i + 1), tipo: 'insumo', que: c.que, detalle: c.detalle, valor: c.valor, fecha, local: LOCAL[c.local], placa: c.placa || '' }, !c.sinRecibo);
  });

  // El arriendo: los tres meses anteriores, pagados; el de este mes, solo si ya llegó el día en que este taller paga.
  for (const [numero, diaDePago] of Object.entries(DIA_EN_QUE_PAGA)) {
    const local = LOCALES_DEL_TALLER[numero - 1];
    for (let meses = MESES_DE_HISTORIA; meses >= 0; meses--) {
      const fecha = delMes(ahora, meses, diaDePago, 10, 30);
      if (fecha.getTime() > ahora.getTime() - MINUTO) continue;
      const mes = mesDe(fecha);
      poner({ id: 'demo-arriendo-' + numero + '-' + mes, tipo: 'arriendo', valor: local.arriendo, fecha: iso(fecha), mes, local: local.id }, true);
    }
  }

  // Los servicios: pagados si su día ya pasó; sin pagar si el recibo ya llegó (vence en menos de doce días); y si
  // falta más, todavía no existen. El mes que viene entra por si su primer recibo ya está por vencer.
  for (const s of SERVICIOS_DE_CADA_MES) {
    for (let meses = MESES_DE_HISTORIA; meses >= -1; meses--) {
      const fecha = delMes(ahora, meses, s.dia, 10, 0);
      const pagado = fecha.getTime() <= ahora.getTime() - MINUTO;
      if (!pagado && fecha.getTime() - ahora.getTime() > DIAS_DE_AVISO * DIA) continue;
      const mes = mesDe(fecha);
      const valor = s.valores[Math.max(0, meses)];
      poner({ id: 'demo-servicio-' + s.que + '-' + s.local + '-' + mes, tipo: 'servicio', que: s.que, valor, fecha: iso(fecha), mes, local: LOCAL[s.local], pagado }, pagado);
    }
  }
  return lista;
}

// ---------- El recibo dibujado ----------

const paraXml = (t) => String(t).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;').split('"').join('&quot;');

// Parte un renglón largo en varios que quepan en el papel, sin cortar palabras.
function enRenglones(texto, largo) {
  const renglones = [];
  let actual = '';
  for (const palabra of String(texto).split(' ')) {
    if (actual && (actual + ' ' + palabra).length > largo) {
      renglones.push(actual);
      actual = palabra;
    } else {
      actual = actual ? actual + ' ' + palabra : palabra;
    }
  }
  if (actual) renglones.push(actual);
  return renglones;
}

// El recibo de un gasto de demostración: un papel dibujado (SVG) que dice lo que se compró y, bien grande, que es de
// demostración. Va al mismo almacén y por el mismo camino que la foto de un recibo de verdad, para que «Ver recibo»
// se pueda mostrar sin tener un recibo de nadie. Devuelve lo mismo que reducirFoto: { foto, miniatura, ancho, alto }.
export function reciboDibujado(gasto, locales = [], ahora = new Date()) {
  const ancho = 360;
  const alto = 480;
  const local = locales.find((l) => l.id === gasto.local);
  const renglones = enRenglones(nombreDelGasto(gasto, []), 30);
  const letra = 'font-family="ui-monospace, Menlo, Consolas, monospace"';
  let y = 148;
  const cuerpo = renglones.map((r) => '<text x="28" y="' + (y += 24) + '" font-size="16" ' + letra + ' fill="#1d1d1b">' + paraXml(r) + '</text>').join('');
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + ancho + '" height="' + alto + '" viewBox="0 0 ' + ancho + ' ' + alto + '">',
    '<rect width="' + ancho + '" height="' + alto + '" fill="#f4f2ea"/>',
    '<text x="180" y="52" text-anchor="middle" font-size="19" font-weight="bold" ' + letra + ' fill="#1d1d1b">RECIBO DE DEMOSTRACIÓN</text>',
    '<text x="180" y="76" text-anchor="middle" font-size="12" ' + letra + ' fill="#5d5a52">Inventado: no es un documento de verdad</text>',
    '<line x1="28" y1="98" x2="332" y2="98" stroke="#8d8b84" stroke-width="2" stroke-dasharray="5 5"/>',
    '<text x="28" y="132" font-size="13" ' + letra + ' fill="#5d5a52">' + paraXml(diaCorto(gasto.fecha, ahora) + (local ? ' · ' + local.nombre : '')) + '</text>',
    cuerpo,
    gasto.placa ? '<text x="28" y="' + (y += 24) + '" font-size="13" ' + letra + ' fill="#5d5a52">' + paraXml('Para el carro ' + gasto.placa) + '</text>' : '',
    '<line x1="28" y1="' + (y + 28) + '" x2="332" y2="' + (y + 28) + '" stroke="#8d8b84" stroke-width="2" stroke-dasharray="5 5"/>',
    '<text x="28" y="' + (y + 68) + '" font-size="15" ' + letra + ' fill="#1d1d1b">TOTAL</text>',
    '<text x="332" y="' + (y + 68) + '" text-anchor="end" font-size="24" font-weight="bold" ' + letra + ' fill="#1d1d1b">' + paraXml(pesos(gasto.valor)) + '</text>',
    '<text x="180" y="' + (alto - 30) + '" text-anchor="middle" font-size="12" ' + letra + ' fill="#5d5a52">Taller de demostración · Cabina</text>',
    '</svg>',
  ].join('');
  const foto = new Blob([svg], { type: 'image/svg+xml' });
  return { foto, miniatura: foto, ancho, alto };
}
