// Las cuentas y los textos de la pantalla Gastos: las compras partidas por semana, el arriendo de cada local (pagado,
// por pagar o vencido), los servicios de cada mes, y cuánta plata salió en un rango. Todo son funciones puras sobre
// los gastos y los locales del registro (gastos.js): sin DOM, probadas en Node. La pantalla (gastos-pantalla.js) solo
// las pinta, y el Panel de la fase 4 usa las mismas para decir en qué se fue la plata.
//
// Quien llama ya escogió de quién son los gastos: lo del taller o lo de la demostración, nunca las dos cosas sumadas
// (demo.js, numerosDeQuien). Aquí no se mira `demo`.
import { INSUMOS, SERVICIOS, mesDe } from './gastos.js';
import { etiquetaDeSemana, inicioDeSemana, semanaDe } from './tablero.js';

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const aFecha = (valor) => (valor instanceof Date ? valor : new Date(valor));
const conMayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);

// ---------- Fechas ----------

// «vie 4-dic», y con el año si no es el de hoy: un recibo de diciembre del año pasado no se confunde con el de este.
export function diaCorto(fecha, ahora = new Date()) {
  const d = aFecha(fecha);
  if (Number.isNaN(d.getTime())) return '';
  const base = DIAS[d.getDay()] + ' ' + d.getDate() + '-' + MESES_CORTOS[d.getMonth()];
  return d.getFullYear() === ahora.getFullYear() ? base : base + '-' + d.getFullYear();
}

function partesDelMes(mes) {
  const [ano, numero] = String(mes).split('-').map(Number);
  return { ano, indice: numero - 1 };
}

export function nombreDelMes(mes) {
  return MESES[partesDelMes(mes).indice] || '';
}

// «Diciembre de 2026»
export function tituloDelMes(mes) {
  return conMayuscula(nombreDelMes(mes)) + ' de ' + partesDelMes(mes).ano;
}

// «Dic», para la fila de los meses anteriores de un local.
export function mesCorto(mes) {
  return conMayuscula(MESES_CORTOS[partesDelMes(mes).indice] || '');
}

// El mes de `cuantos` meses atrás (o adelante, con un número negativo), como «2026-11».
export function mesAnterior(mes, cuantos = 1) {
  const { ano, indice } = partesDelMes(mes);
  return mesDe(new Date(ano, indice - cuantos, 1));
}

// Del primer día del mes a las 0:00 al primero del siguiente (que ya no entra).
export function rangoDelMes(mes) {
  const { ano, indice } = partesDelMes(mes);
  return { inicio: new Date(ano, indice, 1), fin: new Date(ano, indice + 1, 1) };
}

// Días enteros de calendario de `desde` a `hasta`: del 5 al 10 son 5, a la hora que sea.
function diasEntre(desde, hasta) {
  const dia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((dia(aFecha(hasta)) - dia(aFecha(desde))) / 86400000);
}

// «faltan 5 días», «vence hoy», «venció hace 3 días»: cuánto falta para un vencimiento, o cuánto hace que pasó.
function cuantoFalta(dias) {
  if (dias > 1) return 'faltan ' + dias + ' días';
  if (dias === 1) return 'falta 1 día';
  if (dias === 0) return 'vence hoy';
  if (dias === -1) return 'venció ayer';
  return 'venció hace ' + -dias + ' días';
}

// Lo que se escribe en el campo de fecha (<input type="date">, «2026-12-05») y lo que se guarda. Hoy se guarda con
// la hora de ahora; otro día, a mediodía: un gasto no tiene hora, y el mediodía no se cambia de día por la zona horaria.
export function campoDeFecha(fecha = new Date()) {
  const d = aFecha(fecha);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

export function fechaDeCampo(texto, ahora = new Date()) {
  const [ano, mes, dia] = String(texto || '').split('-').map(Number);
  if (!ano || !mes || !dia) return ahora.toISOString();
  if (campoDeFecha(ahora) === campoDeFecha(new Date(ano, mes - 1, dia))) return ahora.toISOString();
  return new Date(ano, mes - 1, dia, 12, 0, 0).toISOString();
}

// ---------- Plata escrita ----------

// «290.000» mientras se escribe, y el número que es. Solo cuentan los dígitos: un punto, una coma o el signo de pesos
// que meta el teclado no cambian la cifra (en Colombia nadie anota centavos en un recibo de pintura).
export function pesosEscritos(texto) {
  const digitos = String(texto || '').replace(/[^0-9]/g, '').slice(0, 10);
  return digitos ? Number(digitos) : 0;
}

export function miles(n) {
  const digitos = String(Math.round(Math.abs(n || 0)));
  let salida = '';
  for (let i = 0; i < digitos.length; i++) {
    if (i > 0 && (digitos.length - i) % 3 === 0) salida += '.';
    salida += digitos[i];
  }
  return n ? salida : '';
}

// ---------- Cómo se nombra un gasto ----------

const deLista = (lista, id) => lista.find((x) => x.id === id) || null;
const localDe = (gasto, locales) => locales.find((l) => l.id === gasto.local) || null;

// El renglón grande de la fila: «Pintura · base gris, 1 galón», «Luz · Local 2», «Arriendo de diciembre · Local 1».
// Una compra que no es de la lista se llama como la escribieron.
export function nombreDelGasto(gasto, locales = []) {
  const local = localDe(gasto, locales);
  if (gasto.tipo === 'insumo') {
    const insumo = deLista(INSUMOS, gasto.que);
    return [insumo ? insumo.nombre : 'Insumo', gasto.detalle].filter(Boolean).join(' · ');
  }
  if (gasto.tipo === 'servicio') {
    const servicio = deLista(SERVICIOS, gasto.que);
    return [servicio ? servicio.nombre : '', gasto.detalle, local ? local.nombre : ''].filter(Boolean).join(' · ') || 'Servicio';
  }
  if (gasto.tipo === 'arriendo') return ['Arriendo de ' + nombreDelMes(gasto.mes), local ? local.nombre : ''].filter(Boolean).join(' · ');
  return gasto.detalle || 'Otro gasto';
}

// Las letras del cuadro de la izquierda de la fila.
export function cortoDelGasto(gasto) {
  if (gasto.tipo === 'insumo') return (deLista(INSUMOS, gasto.que) || { corto: 'Ins' }).corto;
  if (gasto.tipo === 'servicio') return (deLista(SERVICIOS, gasto.que) || { corto: 'Ser' }).corto;
  return gasto.tipo === 'arriendo' ? 'Arr' : 'Otro';
}

// El renglón chico de una compra: «Vie 4-dic · Local 2 · para DEM006».
export function dondeDelGasto(gasto, locales = [], ahora = new Date()) {
  const local = localDe(gasto, locales);
  return [conMayuscula(diaCorto(gasto.fecha, ahora)), local ? local.nombre : '', gasto.placa ? 'para ' + gasto.placa : ''].filter(Boolean).join(' · ');
}

// El renglón chico de un servicio: cuándo se pagó, o cuándo vence y cuánto falta.
export function cuandoDelServicio(gasto, ahora = new Date()) {
  if (gasto.pagado) return 'Se pagó el ' + diaCorto(gasto.fecha, ahora);
  const dias = diasEntre(ahora, gasto.fecha);
  if (dias === 0) return 'Vence hoy, ' + diaCorto(gasto.fecha, ahora);
  return (dias > 0 ? 'Vence el ' : 'Venció el ') + diaCorto(gasto.fecha, ahora) + ' · ' + cuantoFalta(dias).replace('venció ', '');
}

// Lo que dice la fila a la derecha, y si es algo que falta (va en naranja) o está al día (en verde).
export function estadoDelRecibo(gasto) {
  if (!gasto.pagado) return { texto: 'falta pagar', falta: true };
  return gasto.recibo ? { texto: 'recibo guardado', falta: false } : { texto: 'falta el recibo', falta: true };
}

// ---------- Compras (insumos y otros), por semana ----------

export const esCompra = (gasto) => gasto.tipo === 'insumo' || gasto.tipo === 'otro';

export const textoDeCompras = (n) => plural(n, 'compra', 'compras');

// Las compras partidas por semana (de lunes a domingo, como la nómina), de la más nueva a la más vieja, cada una con
// su cuenta y su total: «Esta semana · 7 compras · $ 961.000». Dentro de la semana, lo último va arriba.
export function semanasDeCompras(gastos, ahora = new Date()) {
  const grupos = new Map();
  for (const g of gastos) {
    if (!esCompra(g)) continue;
    const semana = semanaDe(new Date(g.fecha));
    const clave = semana.inicio.getTime();
    if (!grupos.has(clave)) grupos.set(clave, { clave, semana, gastos: [], total: 0 });
    const grupo = grupos.get(clave);
    grupo.gastos.push(g);
    grupo.total += g.valor;
  }
  const esta = inicioDeSemana(ahora).getTime();
  const pasada = semanaDe(ahora, -1).inicio.getTime();
  const reciente = (a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : a.creado < b.creado ? 1 : a.creado > b.creado ? -1 : 0);
  return [...grupos.values()]
    .sort((a, b) => b.clave - a.clave)
    .map((g) => ({
      clave: String(g.clave),
      titulo: g.clave === esta ? 'Esta semana' : g.clave === pasada ? 'La semana pasada' : 'Semana del ' + etiquetaDeSemana(g.semana),
      compras: g.gastos.length,
      total: g.total,
      gastos: g.gastos.sort(reciente),
    }));
}

// Los botones de arriba de la lista: todos, uno por cada local que tenga compras, y las que no tienen recibo. Sin
// nada que escoger (ningún local con compras y todas con recibo) no sale ninguno.
export function filtrosDeCompras(gastos, locales = []) {
  const compras = gastos.filter(esCompra);
  const conCompras = new Set(compras.map((g) => g.local).filter(Boolean));
  const filtros = [{ id: 'todos', texto: 'Todos' }];
  for (const l of locales) if (conCompras.has(l.id)) filtros.push({ id: 'local:' + l.id, texto: l.nombre });
  const sinRecibo = compras.filter((g) => !g.recibo).length;
  if (sinRecibo) filtros.push({ id: 'sin-recibo', texto: 'Sin recibo · ' + sinRecibo });
  return filtros.length > 1 ? filtros : [];
}

export function filtrarCompras(gastos, filtro = 'todos') {
  const compras = gastos.filter(esCompra);
  if (filtro === 'sin-recibo') return compras.filter((g) => !g.recibo);
  if (filtro.startsWith('local:')) return compras.filter((g) => g.local === filtro.slice(6));
  return compras;
}

// ---------- Arriendo ----------

// El día en que vence el arriendo de ese mes. Un local que paga «el 31» vence el último día en los meses de 30.
export function venceEl(local, mes) {
  const { ano, indice } = partesDelMes(mes);
  const ultimo = new Date(ano, indice + 1, 0).getDate();
  return new Date(ano, indice, Math.min(local.diaDePago, ultimo));
}

// El pago del arriendo de ese local en ese mes, o null. Si alguien lo anotó dos veces, el más reciente.
export function pagoDelArriendo(local, gastos, mes) {
  const pagos = gastos.filter((g) => g.tipo === 'arriendo' && g.local === local.id && g.mes === mes);
  return pagos.sort((a, b) => (a.fecha < b.fecha ? 1 : -1))[0] || null;
}

// Cómo va el arriendo de este mes de un local, con las palabras de la tarjeta:
//   pago     «Diciembre: pagado» · «El jue 3-dic · recibo guardado»
//   debe     «Diciembre: falta pagarlo» · «Vence el jue 10-dic · faltan 5 días»
//   vencido  «Diciembre: está vencido» · «Venció el jue 10-dic · hace 3 días»
//   propio   el local no paga arriendo
// Un local que se agregó cuando su día de pago de este mes ya había pasado no sale «vencido»: nadie le ha dicho a la
// app si se pagó, y acusar una mora que no existe es peor que preguntar.
export function estadoDelArriendo(local, gastos, ahora = new Date()) {
  const mes = mesDe(ahora);
  const nombre = conMayuscula(nombreDelMes(mes));
  const pago = pagoDelArriendo(local, gastos, mes);
  if (pago) {
    return { mes, clase: 'pago', pago, titulo: nombre + ': pagado', detalle: 'El ' + diaCorto(pago.fecha, ahora) + ' · ' + estadoDelRecibo(pago).texto };
  }
  if (!local.arriendo) return { mes, clase: 'propio', pago: null, titulo: 'No paga arriendo', detalle: 'Si empieza a pagarlo, ponle el valor en «Editar».' };
  const vence = venceEl(local, mes);
  const dias = diasEntre(ahora, vence);
  if (dias < 0 && mesDe(local.creado) === mes && diasEntre(local.creado, vence) < 0) {
    return { mes, clase: 'debe', pago: null, vence, dias, titulo: nombre + ': falta anotarlo', detalle: 'Se pagaba el ' + diaCorto(vence, ahora) + '. Si ya se pagó, márcalo con su recibo.' };
  }
  if (dias < 0) return { mes, clase: 'vencido', pago: null, vence, dias, titulo: nombre + ': está vencido', detalle: 'Venció el ' + diaCorto(vence, ahora) + ' · ' + cuantoFalta(dias).replace('venció ', '') };
  return { mes, clase: 'debe', pago: null, vence, dias, titulo: nombre + ': falta pagarlo', detalle: dias === 0 ? 'Vence hoy, ' + diaCorto(vence, ahora) : 'Vence el ' + diaCorto(vence, ahora) + ' · ' + cuantoFalta(dias) };
}

// Los meses anteriores de un local, del más viejo al más nuevo, cada uno «pagado» o «sin pago». Un mes de antes de
// que el local estuviera en la app no sale (no se sabe si se pagó), a menos que alguien le haya anotado el pago.
export function mesesAnteriores(local, gastos, ahora = new Date(), cuantos = 3) {
  const desde = mesDe(local.creado);
  const lista = [];
  for (let i = cuantos; i >= 1; i--) {
    const mes = mesAnterior(mesDe(ahora), i);
    const pago = pagoDelArriendo(local, gastos, mes);
    if (!pago && (mes < desde || !local.arriendo)) continue;
    lista.push({ mes, corto: mesCorto(mes), pago, texto: pago ? 'pagado' : 'sin pago' });
  }
  return lista;
}

// Lo que el taller paga de arriendo cada mes, sumando sus locales en uso.
export function arriendoAlMes(locales) {
  return locales.filter((l) => l.activo).reduce((s, l) => s + l.arriendo, 0);
}

// ---------- Servicios ----------

// Los servicios partidos por el mes que cubren, del más nuevo al más viejo: «Servicios de diciembre». En cada mes,
// primero lo que falta pagar. `pagado` es lo que ya salió y `porPagar` lo que falta.
export function serviciosPorMes(gastos, ahora = new Date()) {
  const grupos = new Map();
  for (const g of gastos) {
    if (g.tipo !== 'servicio') continue;
    if (!grupos.has(g.mes)) grupos.set(g.mes, { mes: g.mes, gastos: [], pagado: 0, porPagar: 0 });
    const grupo = grupos.get(g.mes);
    grupo.gastos.push(g);
    if (g.pagado) grupo.pagado += g.valor;
    else grupo.porPagar += g.valor;
  }
  const orden = (a, b) => (a.pagado !== b.pagado ? (a.pagado ? 1 : -1) : a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0);
  const actual = mesDe(ahora);
  return [...grupos.values()]
    .sort((a, b) => (a.mes < b.mes ? 1 : -1))
    .map((g) => ({ ...g, actual: g.mes === actual, titulo: 'Servicios de ' + nombreDelMes(g.mes), gastos: g.gastos.sort(orden) }));
}

// ---------- Lo que falta pagar ----------

// El arriendo de este mes que no se ha pagado (de los locales en uso) y los servicios sin pagar, de lo más urgente a
// lo menos. Con esto la pantalla dice cuántas cosas esperan en «Arriendo y servicios», y el Panel dará sus avisos.
export function porPagar(gastos, locales, ahora = new Date()) {
  const lista = [];
  for (const local of locales) {
    if (!local.activo || !local.arriendo) continue;
    const estado = estadoDelArriendo(local, gastos, ahora);
    if (estado.pago) continue;
    lista.push({ tipo: 'arriendo', local, gasto: null, valor: local.arriendo, vence: estado.vence, dias: estado.dias });
  }
  for (const g of gastos) {
    if (g.tipo !== 'servicio' || g.pagado) continue;
    lista.push({ tipo: 'servicio', local: localDe(g, locales), gasto: g, valor: g.valor, vence: aFecha(g.fecha), dias: diasEntre(ahora, g.fecha) });
  }
  return lista.sort((a, b) => a.dias - b.dias);
}

// ---------- Cuánta plata salió ----------

// La plata que salió por gastos en un rango ({ inicio, fin }, el fin ya no entra), repartida como la va a mostrar el
// Panel. Solo cuenta lo pagado: un recibo de la luz que todavía no se paga no ha salido de la caja.
export function salidasPorGastos(gastos, { inicio, fin }) {
  const salidas = { insumos: 0, arriendo: 0, servicios: 0, otros: 0, total: 0, cuantos: 0 };
  const nombre = { insumo: 'insumos', arriendo: 'arriendo', servicio: 'servicios', otro: 'otros' };
  for (const g of gastos) {
    if (!g.pagado) continue;
    const t = new Date(g.fecha).getTime();
    if (Number.isNaN(t) || t < inicio.getTime() || t >= fin.getTime()) continue;
    salidas[nombre[g.tipo]] += g.valor;
    salidas.total += g.valor;
    salidas.cuantos += 1;
  }
  return salidas;
}
