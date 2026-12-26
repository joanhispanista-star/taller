// La plata del Panel: cuánto entró, cuánto salió y cuánto quedó en un período, semana por semana, en qué se fue y qué
// está pendiente. Son funciones puras sobre los carros, los empleados, los gastos y los locales: sin DOM, probadas en
// Node (pruebas/plata.test.js). La pantalla (panel-pantalla.js) solo las pinta.
//
// Las reglas de la cuenta:
// - ENTRÓ el cobro de los carros que se entregaron en el período. Lo que el taller le dijo al cliente
//   (`carro.mecanica.valor`) no es plata cobrada y no se suma.
// - SALIÓ el pago de las piezas que quedaron terminadas en el período (tablero.js) más los gastos que se pagaron en él
//   (gastos-cuentas.js). Un recibo sin pagar no ha salido de la caja: se dice aparte.
// - Cuánto gana un mecánico no se sabe todavía: no se resta, y se cuenta en cuántos carros faltó para avisarlo.
//
// Quien llama ya escogió de quién son los números, lo del taller o la demostración (numerosDeQuien, en demo.js): aquí
// no se mira `demo`. Es control interno del taller, no contabilidad, y la pantalla lo dice.
import { INSUMOS, SERVICIOS, mesDe } from './gastos.js';
import { cuandoDelServicio, diaCorto, esCompra, estadoDelArriendo, mesAnterior, nombreDelGasto, nombreDelMes, porPagar, rangoDelMes, salidasPorGastos, textoDeCompras } from './gastos-cuentas.js';
import { enRango, etiquetaDeSemana, pagoDePieza, pesos, semanaDe } from './tablero.js';
import { faltaEntregarlo, grupoDelCarro } from './trabajos.js';

const conMayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// «luz», «luz y agua», «luz, agua e internet».
function enLista(partes) {
  if (partes.length < 2) return partes.join('');
  const ultima = partes[partes.length - 1];
  return partes.slice(0, -1).join(', ') + (/^h?i/i.test(ultima) ? ' e ' : ' y ') + ultima;
}

// Los primeros tres y cuántos más: una lista de veinte placas no se lee en un renglón.
const algunos = (partes) => (partes.length > 4 ? partes.slice(0, 3).join(', ') + ' y ' + (partes.length - 3) + ' más' : enLista(partes));

// ---------- Los períodos ----------

// Los tres botones de arriba. `enCurso`: el período no ha terminado y lo que se ve va hasta hoy.
export function periodos(ahora = new Date()) {
  const deUnMes = (id, mes, enCurso) => ({ id, nombre: nombreDelMes(mes), boton: conMayuscula(nombreDelMes(mes)), enCurso, rango: rangoDelMes(mes) });
  const mes = mesDe(ahora);
  return [{ id: 'semana', nombre: 'esta semana', boton: 'Esta semana', enCurso: true, rango: semanaDe(ahora) }, deUnMes('mes', mes, true), deUnMes('mes-pasado', mesAnterior(mes), false)];
}

// ---------- La cuenta ----------

export function cuentasDe({ carros, gastos }, rango) {
  const entregados = carros.filter((c) => c.entregado && enRango(c.entregado, rango));
  let piezas = 0;
  let nomina = 0;
  for (const carro of carros) {
    for (const [id, pieza] of Object.entries(carro.piezas)) {
      const pago = enRango(pieza.desde, rango) ? pagoDePieza(pieza, id) : 0;
      if (!pago) continue;
      piezas += 1;
      nomina += pago;
    }
  }
  const { insumos, arriendo, servicios, otros, total } = salidasPorGastos(gastos, rango);
  const entro = entregados.reduce((s, c) => s + c.cobro, 0);
  const salio = nomina + total;
  const conMecanica = entregados.filter((c) => c.mecanica && c.mecanica.trabajos.length > 0).length;
  return { entro, entregados: entregados.length, conMecanica, nomina, piezas, insumos, arriendo, servicios, otros, salio, quedo: entro - salio };
}

// Lo que falta pagar dentro de un período que no ha terminado, contando lo que ya se venció: con esa plata no se cuenta.
export function faltaPagar({ gastos, locales }, periodo, ahora = new Date()) {
  if (!periodo.enCurso) return 0;
  return porPagar(gastos, locales, ahora).filter((x) => x.vence < periodo.rango.fin).reduce((s, x) => s + x.valor, 0);
}

// Lo que quedó, dicho con palabras. `falta`: salió más de lo que entró.
export function loQueQuedo({ entro, salio, quedo, entregados }, { nombre, enCurso }, { porPagar: pendiente = 0 } = {}) {
  const falta = quedo < 0;
  const hasta = enCurso ? ', hasta hoy' : '';
  const titulo = falta ? conMayuscula(nombre) + hasta + ': salió más de lo que entró' : 'Ganancia de ' + nombre + (hasta || ': lo que te quedó');
  let detalle;
  if (!entro && !salio && !entregados) detalle = 'No hay carros entregados ni gastos en ' + nombre + '.';
  else if (!entro) detalle = (enCurso ? 'Todavía no se ha entregado' : 'No se entregó') + ' ningún carro con su cobro.';
  else if (falta) detalle = 'Es lo que ' + (enCurso ? 'falta' : 'faltó') + ' para quedar a ras.';
  else if (!quedo) detalle = 'Salió lo mismo que entró.';
  else {
    const deCien = Math.round((quedo / entro) * 100);
    const cuanto = deCien === 100 && salio ? 'quedaron más de $ 99' : deCien > 1 ? 'quedaron $ ' + deCien : deCien === 1 ? 'quedó $ 1' : 'quedó menos de $ 1';
    detalle = 'De cada $ 100 que entraron te ' + cuanto + '.';
  }
  if (pendiente) detalle += ' Falta pagar ' + pesos(pendiente) + ' que todavía no está restado.';
  return { titulo, valor: pesos(quedo), detalle, falta };
}

// ---------- Semana por semana ----------

// Las últimas `cuantas` semanas, de la más vieja a esta, cada una con la misma cuenta del período. `corta` es lo que
// cabe debajo de su par de barras: el lunes en que empezó.
export function semanasDe(datos, ahora = new Date(), cuantas = 8) {
  return Array.from({ length: cuantas }, (_, i) => {
    const semana = semanaDe(ahora, i + 1 - cuantas);
    const esta = i === cuantas - 1;
    return { semana, esta, corta: esta ? 'esta' : diaCorto(semana.inicio, semana.inicio).split(' ')[1], ...cuentasDe(datos, semana) };
  });
}

export function mejorSemana(semanas) {
  const mejor = semanas.reduce((a, b) => (b.entro > a.entro ? b : a));
  return mejor.entro ? mejor : null;
}

// Las rayas de fondo de la gráfica: números redondos (de a 1, 2 o 5), entre dos y cuatro encima del cero, y el techo un
// poco más arriba que la barra más alta.
export function ejeDe(semanas) {
  const mayor = Math.max(...semanas.map((s) => Math.max(s.entro, s.salio)));
  if (!mayor) return { tope: 1, marcas: [0] };
  const orden = 10 ** Math.floor(Math.log10(mayor));
  const paso = orden * (mayor < 2 * orden ? 0.5 : mayor < 5 * orden ? 1 : 2);
  return { tope: mayor * 1.1, marcas: Array.from({ length: Math.floor(mayor / paso) + 1 }, (_, i) => i * paso) };
}

// «los dos locales», «Bodega», «2 locales» si hay más y no se pagaron todos.
function deQueLocales(arriendos, locales) {
  const suyos = [...new Set(arriendos.map((g) => g.local))];
  if (suyos.length === 1) return (locales.find((l) => l.id === suyos[0]) || { nombre: 'un local' }).nombre;
  const todos = suyos.length >= locales.filter((l) => l.activo && l.arriendo).length;
  return (todos ? 'los ' : '') + (todos && suyos.length === 2 ? 'dos' : suyos.length) + ' locales';
}

const pagadosEn = (gastos, rango) => gastos.filter((g) => g.pagado && enRango(g.fecha, rango));

// Lo que dice una semana al tocarla. El porqué solo sale si es cierto: sin el arriendo esa semana habría alcanzado.
export function loQueSeLee(semana, { gastos, locales }) {
  const { entro, salio, quedo, arriendo } = semana;
  const porElArriendo = quedo < 0 && quedo + arriendo >= 0;
  return {
    titulo: semana.esta ? 'Esta semana' : 'Semana del ' + etiquetaDeSemana(semana.semana),
    entro: pesos(entro),
    salio: pesos(salio),
    queda: !entro && !salio ? 'sin movimiento' : quedo < 0 ? 'faltaron ' + pesos(-quedo) : 'quedaron ' + pesos(quedo),
    porque: porElArriendo ? 'se pagó el arriendo de ' + deQueLocales(pagadosEn(gastos, semana.semana).filter((g) => g.tipo === 'arriendo'), locales) : '',
  };
}

// ---------- En qué se fue ----------

// Los nombres de lo que se compró o se pagó, de lo que más pesó a lo que menos: «pintura, barniz, thinner…».
function nombresDe(gastos, lista) {
  const suma = new Map();
  for (const g of gastos) suma.set(g.que, (suma.get(g.que) || 0) + g.valor);
  const nombres = [...suma].sort((a, b) => b[1] - a[1]).map(([que]) => (lista.find((x) => x.id === que) || { nombre: 'otros' }).nombre.toLowerCase());
  return nombres.length > 3 ? nombres.slice(0, 3).join(', ') + '…' : enLista(nombres);
}

// Cada parte de lo que salió, con su tajada del total (de 0 a 1). Las cuatro de siempre salen aunque estén en cero: un
// arriendo sin anotar se nota porque dice «nada anotado». Los otros gastos, solo si hay.
export function enQueSeFue({ gastos, locales }, rango, cuentas) {
  const pagados = pagadosEn(gastos, rango);
  const de = (tipo) => pagados.filter((g) => g.tipo === tipo);
  const [insumos, arriendos, servicios, otros] = ['insumo', 'arriendo', 'servicio', 'otro'].map(de);
  const nombres = nombresDe(insumos, INSUMOS);
  const { piezas, nomina, salio } = cuentas;
  const filas = [
    ['Pago a pintores y latoneros', piezas === 0 ? 'ninguna pieza terminada' : piezas === 1 ? '1 pieza' : piezas + ' piezas', nomina],
    ['Insumos', insumos.length ? nombres + (nombres.endsWith('…') ? ' ' : ' · ') + textoDeCompras(insumos.length) : 'nada anotado', cuentas.insumos],
    ['Arriendo', arriendos.length ? deQueLocales(arriendos, locales) : 'nada anotado', cuentas.arriendo],
    ['Servicios', servicios.length ? nombresDe(servicios, SERVICIOS) : 'nada anotado', cuentas.servicios],
  ];
  if (otros.length) filas.push(['Otros gastos', textoDeCompras(otros.length), cuentas.otros]);
  return filas.map(([nombre, detalle, valor]) => ({ nombre, detalle, valor, parte: salio ? valor / salio : 0 }));
}

// ---------- Trabajos ----------

// Los hechos son los que se entregaron en el período; en curso y pendientes, los que hay ahora en el taller.
export function trabajosDe(carros, rango) {
  const cuenta = { hechos: 0, enCurso: 0, pendientes: 0 };
  for (const c of carros) {
    const grupo = grupoDelCarro(c);
    if (grupo === 'en-curso') cuenta.enCurso += 1;
    else if (grupo === 'pendientes') cuenta.pendientes += 1;
    else if (enRango(c.entregado, rango)) cuenta.hechos += 1;
  }
  return cuenta;
}

// ---------- Para estar pendiente ----------

// Un carro que entró solo por mecánica: su fila abre mecanica.html, que todavía no tiene dónde entregarlo ni cobrarlo. De
// ahí se sale al 3D por el botón que dice AL_3D (js/mecanica/pantalla.js; pruebas/plata.test.js vigila que diga lo mismo).
const soloMecanica = (c) => Boolean(c.mecanica && c.mecanica.trabajos.length && !Object.keys(c.piezas).length);
const AL_3D = '¿También lleva latonería o pintura?';

// Lo que el dueño tiene que cobrar, pagar o mandar anotar, cada cosa con la pantalla donde se arregla. Lo que falta por
// anotar solo se saca a relucir si es de lo que el Panel muestra (el mes pasado y las ocho semanas de la gráfica).
export function paraEstarPendiente({ carros, gastos, locales, empleados }, ahora = new Date()) {
  const lista = [];
  const agregar = (id, titulo, texto, valor, enlace) => lista.push({ id, titulo, texto, valor, enlace });
  const desde = new Date(Math.min(rangoDelMes(mesAnterior(mesDe(ahora))).inicio, semanaDe(ahora, -7).inicio));
  const reciente = { inicio: desde, fin: semanaDe(ahora, 1).fin };

  // Por cobrar: los del taller que ya tienen escrito el cobro. Quien lo anota al entregar no ve este renglón en cero.
  const enElTaller = carros.filter((c) => !c.entregado);
  const conCobro = enElTaller.filter((c) => c.cobro);
  if (conCobro.length) {
    const sin = enElTaller.length - conCobro.length;
    const cuantos = conCobro.length === 1 ? '1 carro en el taller' : conCobro.length + ' carros en el taller';
    agregar('cobrar', 'Por cobrar', cuantos + (sin ? ' · ' + (sin === 1 ? 'otro' : 'otros ' + sin) + ' sin su cobro anotado' : ''), conCobro.reduce((s, c) => s + c.cobro, 0), 'garaje.html');
  }

  // Los que se cobran al entregar: sin este renglón, un taller con los carros listos leía «no hay nada pendiente». En el 3D
  // el botón de arriba a la derecha lleva el nombre del carro, o «Datos del carro» si no tiene: por eso se dice dónde está.
  // Se nombran los que llevan más tiempo, en el orden de Trabajos.
  const porEntregar = (id, clase, suyos, paso = '') => {
    if (!suyos.length) return;
    const uno = suyos.length === 1;
    const placas = suyos.sort((a, b) => (a.creado < b.creado ? -1 : a.creado > b.creado ? 1 : a.placa < b.placa ? -1 : 1)).map((c) => c.placa);
    const como = uno ? 'Cuando lo entregues, toca aquí' : 'Cuando entregues uno, ábrelo' + paso;
    agregar(
      id,
      (uno ? 'Un carro ' : suyos.length + ' carros ') + clase + ' sin entregar',
      algunos(placas) + '. ' + como + ': arriba a la derecha anotas el cobro y lo marcas entregado. Sin eso su plata no cuenta.',
      0,
      uno ? 'index.html?placa=' + placas[0] : 'garaje.html',
    );
  };
  const sinAnotar = enElTaller.filter((c) => !c.cobro);
  const terminados = sinAnotar.filter(faltaEntregarlo);
  porEntregar('terminados', terminados.length === 1 ? 'terminado' : 'terminados', terminados);
  porEntregar('mecanica', 'de mecánica', sinAnotar.filter(soloMecanica), ' y toca «' + AL_3D + '»');

  const sinCobro = carros.filter((c) => c.entregado && !c.cobro && enRango(c.entregado, reciente)).map((c) => c.placa);
  if (sinCobro.length) {
    const uno = sinCobro.length === 1;
    agregar('sin-cobro', uno ? 'Entregado sin cobro anotado' : sinCobro.length + ' entregados sin cobro anotado', algunos(sinCobro) + '. Esa plata no está en lo que entró.', 0, uno ? 'index.html?placa=' + sinCobro[0] : 'tablero.html?p=historial');
  }

  // Con las mismas palabras de Gastos: a un local recién agregado no se le dice «vencido», nadie ha dicho si se pagó.
  for (const { gasto, local, valor } of porPagar(gastos, locales, ahora)) {
    const [titulo, texto] = gasto ? [nombreDelGasto(gasto, locales), cuandoDelServicio(gasto, ahora)] : ['Arriendo · ' + local.nombre, estadoDelArriendo(local, gastos, ahora).detalle];
    agregar('pagar', titulo, texto, valor, 'gastos.html?p=fijos');
  }

  const sinRecibo = pagadosEn(gastos, reciente).filter((g) => !g.recibo);
  if (sinRecibo.length) {
    const uno = sinRecibo.length === 1;
    const nombres = [...new Set(sinRecibo.map((g) => nombreDelGasto(g).split(' · ')[0].toLowerCase()))];
    agregar(
      'sin-recibo',
      uno ? 'Un gasto sin recibo' : sinRecibo.length + ' gastos sin recibo',
      uno ? nombreDelGasto(sinRecibo[0], locales) + ', ' + diaCorto(sinRecibo[0].fecha, ahora) : conMayuscula(algunos(nombres)) + '.',
      sinRecibo.reduce((s, g) => s + g.valor, 0),
      sinRecibo.some(esCompra) ? 'gastos.html' : 'gastos.html?p=fijos',
    );
  }

  // Una pieza terminada sin pintor, o de alguien que ya no está en Empleados: se resta aquí y nadie la cobra allá.
  const quienes = new Set(empleados.map((e) => e.id));
  let sueltas = 0;
  let valor = 0;
  for (const c of carros) {
    for (const [id, p] of Object.entries(c.piezas)) {
      if (quienes.has(p.pintor) || !enRango(p.desde, reciente) || !pagoDePieza(p, id)) continue;
      sueltas += 1;
      valor += pagoDePieza(p, id);
    }
  }
  if (sueltas === 1) agregar('sin-pintor', 'Una pieza terminada sin pintor', 'Está restada, pero no le sale a nadie en Empleados.', valor, 'tablero.html?p=empleados');
  else if (sueltas) agregar('sin-pintor', sueltas + ' piezas terminadas sin pintor', 'Están restadas, pero no le salen a nadie en Empleados.', valor, 'tablero.html?p=empleados');
  return lista;
}
