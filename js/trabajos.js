// Trabajos en tres grupos: los carros que esperan, los que se están haciendo y los que ya se entregaron. Y, de cada
// carro, quién lo pinta y cuántas piezas no tienen a nadie.
//
// Lo pidió Joan el 5-dic-2026: que el ayudante anote «qué empleado pintó qué pieza» y que el administrador vea «los
// trabajos hechos, los que se están haciendo y los que están pendientes». Quién pinta cada pieza ya se anotaba en el
// carro (el menú de la pieza, en el 3D); lo que faltaba era verlo sin abrir carro por carro.
//
// Sin DOM: lo usa la pantalla Trabajos (garaje-pantalla.js) y se prueba en Node.
import { inicioDeSemana, pesos } from './tablero.js';

export const GRUPOS = [
  { id: 'pendientes', nombre: 'Pendientes' },
  { id: 'en-curso', nombre: 'En curso' },
  { id: 'hechos', nombre: 'Hechos' },
];

const ES_GRUPO = new Set(GRUPOS.map((g) => g.id));

// En qué grupo va un carro:
// - hechos: se entregó (lo dice el botón «Entregar» de su ficha);
// - en curso: alguna de sus piezas ya se empezó o se terminó;
// - pendientes: lo demás. Entró y nadie ha empezado, o todavía no le marcaron piezas.
export function grupoDelCarro(carro) {
  if (carro.entregado) return 'hechos';
  return Object.values(carro.piezas).some((p) => p.estado !== 'pendiente') ? 'en-curso' : 'pendientes';
}

// Todas sus piezas terminadas y sigue en el taller: lo que falta es entregarlo (y anotar lo que se cobró).
export function faltaEntregarlo(carro) {
  const piezas = Object.values(carro.piezas);
  return !carro.entregado && piezas.length > 0 && piezas.every((p) => p.estado === 'terminada');
}

// «Hechos» lista los entregados de esta semana y de las cuatro anteriores. Con un año de uso un taller tiene cientos
// de entregados, y una lista así, con foto en cada fila, ya no es para mirar en el celular: los de antes están en
// Historial, y la pantalla lo dice con cuántos son. Por semanas y no por días: así la cuenta del botón no cambia a
// media tarde.
const SEMANAS_DE_HECHOS = 4;

export function desdeCuandoHechos(ahora = new Date()) {
  const desde = inicioDeSemana(ahora);
  desde.setDate(desde.getDate() - 7 * SEMANAS_DE_HECHOS);
  return desde;
}

// Los carros partidos en los tres grupos, cada uno en el orden en que sirve mirarlo: los que esperan y los que se
// hacen, del que lleva más tiempo en el taller al más nuevo (el que más espera, arriba); los hechos, del último
// entregado hacia atrás. `hechosAntes`: cuántos entregados quedaron por fuera, para decirlo.
export function partirTrabajos(carros, { ahora = new Date() } = {}) {
  const grupos = { pendientes: [], 'en-curso': [], hechos: [] };
  for (const c of carros) grupos[grupoDelCarro(c)].push(c);
  const porEntrada = (a, b) => (a.creado < b.creado ? -1 : a.creado > b.creado ? 1 : a.placa < b.placa ? -1 : 1);
  grupos.pendientes.sort(porEntrada);
  grupos['en-curso'].sort(porEntrada);
  const desde = desdeCuandoHechos(ahora).getTime();
  const entregados = grupos.hechos.sort((a, b) => (a.entregado < b.entregado ? 1 : a.entregado > b.entregado ? -1 : a.placa < b.placa ? -1 : 1));
  grupos.hechos = entregados.filter((c) => new Date(c.entregado).getTime() >= desde);
  return { ...grupos, hechosAntes: entregados.length - grupos.hechos.length, desde: new Date(desde) };
}

// ---------- En qué grupo abre la pantalla ----------

// Lo último que se movió en el registro, dicho en una línea: para saber si algo cambió desde la última vez.
export function huellaDeTrabajos(carros) {
  let ultimo = null;
  for (const c of carros) if (!ultimo || c.actualizado > ultimo.actualizado) ultimo = c;
  return ultimo ? ultimo.placa + ' ' + ultimo.actualizado : '';
}

// El grupo en que abre Trabajos. Abre donde quedó el último carro que se tocó: quien acaba de crear un carro lo
// encuentra en Pendientes, quien acaba de marcarle una pieza lo encuentra en En curso, quien lo entregó lo ve arriba
// en Hechos. Con un grupo fijo, el carro recién creado quedaba escondido detrás de otro botón.
//
// `recordado` es lo que la persona escogió a mano la última vez ({ grupo, huella }): se respeta mientras no haya
// cambiado nada en el registro. Abrir un carro solo para mirarlo y volver no la saca de donde estaba.
export function grupoInicial(carros, recordado = null, { ahora = new Date() } = {}) {
  const huella = huellaDeTrabajos(carros);
  if (recordado && ES_GRUPO.has(recordado.grupo) && recordado.huella === huella) return recordado.grupo;
  const partes = partirTrabajos(carros, { ahora });
  let ultimo = null;
  for (const c of carros) if (!ultimo || c.actualizado > ultimo.actualizado) ultimo = c;
  const suyo = ultimo ? grupoDelCarro(ultimo) : 'en-curso';
  if (partes[suyo].length) return suyo;
  // El último que se tocó ya no sale en la lista (un entregado de hace meses): el primer grupo que tenga algo.
  return ['en-curso', 'pendientes', 'hechos'].find((g) => partes[g].length) || 'en-curso';
}

// ---------- Quién lo pinta ----------

const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);

function enLista(nombres) {
  if (nombres.length < 2) return nombres;
  // «Carlos (4), Yeison (2) y Andrés (1)»: los separadores van como texto entre un nombre y el siguiente.
  return nombres.flatMap((n, i) => (i === 0 ? [n] : [i === nombres.length - 1 ? ' y ' : ', ', n]));
}

// Quién trabaja en este carro, para la fila de Trabajos: «Latonería: Andrés (2) · Pintan: Carlos (4) y Yeison (2)», y
// al final cuántas piezas no tienen a nadie. Se agrupa por el trabajo de la pieza, no por el cargo de la persona: la
// pieza con latonería es de quien la tiene asignada (una pieza le paga a uno solo; LEEME, decisión 9).
//
// Devuelve las partes ya en orden, para que la pantalla ponga en negrita los nombres y en naranja lo que falta:
// [{ tipo: 'texto' | 'nombre' | 'falta', texto }]. Vacío si no hay nada que decir.
//
// Lo que falta («2 piezas sin pintor») solo se dice cuando alguien puede arreglarlo:
// - en un carro que sigue en el taller (en uno entregado ya no es un pendiente del ayudante: lo cuenta Empleados);
// - si el taller tiene a quién ponerle. Un taller que no anota empleados no tiene que ver un aviso en cada carro. Y a
//   un carro de demostración solo se le pueden poner los empleados de la demostración (la nómina no le paga un carro
//   inventado a una persona real): el carro de muestra que «Ver en 3D» deja solo no pide nada.
export function quienTrabaja(carro, empleados = []) {
  const porId = new Map(empleados.map((e) => [e.id, e]));
  const cuenta = { latoneria: new Map(), pintura: new Map() };
  let sinNadie = 0;
  for (const p of Object.values(carro.piezas)) {
    const persona = p.pintor ? porId.get(p.pintor) : null;
    // Un pintor que ya se borró de Empleados es nadie: la nómina tampoco tiene a quién pagarle esa pieza.
    if (!persona) {
      sinNadie += 1;
      continue;
    }
    const grupo = cuenta[p.trabajo === 'latoneria' ? 'latoneria' : 'pintura'];
    grupo.set(persona.id, (grupo.get(persona.id) || 0) + 1);
  }

  // El primer nombre basta en la fila («Carlos»), salvo que en este carro haya dos con el mismo.
  const enElCarro = [...new Set([...cuenta.latoneria.keys(), ...cuenta.pintura.keys()])].map((id) => porId.get(id));
  const primero = (e) => e.nombre.trim().split(' ')[0];
  const repetidos = new Set(enElCarro.map(primero).filter((n, i, todos) => todos.indexOf(n) !== i));
  const comoSeLlama = (e) => (repetidos.has(primero(e)) ? e.nombre.trim() : primero(e));

  const partes = [];
  const grupoDe = (mapa, titulo) => {
    if (!mapa.size) return;
    if (partes.length) partes.push({ tipo: 'texto', texto: ' · ' });
    const gente = [...mapa.entries()].map(([id, n]) => ({ nombre: comoSeLlama(porId.get(id)), n })).sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre, 'es'));
    partes.push({ tipo: 'texto', texto: titulo(gente.length) + ': ' });
    for (const trozo of enLista(gente)) {
      if (typeof trozo === 'string') partes.push({ tipo: 'texto', texto: trozo });
      else partes.push({ tipo: 'nombre', texto: trozo.nombre }, { tipo: 'texto', texto: ' (' + trozo.n + ')' });
    }
  };
  grupoDe(cuenta.latoneria, () => 'Latonería');
  grupoDe(cuenta.pintura, (cuantos) => (carro.entregado ? (cuantos === 1 ? 'Pintó' : 'Pintaron') : cuantos === 1 ? 'Pinta' : 'Pintan'));

  const hayAQuien = empleados.some((e) => e.activo !== false && Boolean(e.demo) === Boolean(carro.demo));
  if (sinNadie && !carro.entregado && hayAQuien) {
    if (partes.length) partes.push({ tipo: 'texto', texto: ' · ' });
    partes.push({ tipo: 'falta', texto: plural(sinNadie, 'pieza sin pintor', 'piezas sin pintor') });
  }
  // Las piezas juntas se unen en una sola parte de texto, para que la pantalla no arme un nodo por cada paréntesis.
  const juntas = [];
  for (const p of partes) {
    const anterior = juntas[juntas.length - 1];
    if (anterior && anterior.tipo === 'texto' && p.tipo === 'texto') anterior.texto += p.texto;
    else juntas.push({ ...p });
  }
  return { partes: juntas, texto: juntas.map((p) => p.texto).join(''), sinPintor: sinNadie };
}

// ---------- Cuándo entró ----------

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// «entró hoy», «entró ayer», «entró el lun 30 nov». Un carro que espera se mide por el día en que llegó, no por la
// última vez que alguien lo tocó: eso es lo que le dice al taller cuál lleva más tiempo parado.
export function fechaDeEntrada(carro, ahora = new Date()) {
  const fecha = new Date(carro.creado);
  if (Number.isNaN(fecha.getTime())) return '';
  const inicio = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dias = Math.round((inicio(ahora) - inicio(fecha)) / 86400000);
  if (dias === 0) return 'entró hoy';
  if (dias === 1) return 'entró ayer';
  const dia = DIAS[fecha.getDay()] + ' ' + fecha.getDate() + ' ' + MESES[fecha.getMonth()];
  return 'entró el ' + (fecha.getFullYear() === ahora.getFullYear() ? dia : dia + ' ' + fecha.getFullYear());
}

const diaCorto = (fecha) => fecha.getDate() + ' ' + MESES[fecha.getMonth()];

// ---------- Lo de mecánica ----------

// Para cuándo se prometió: «hoy, 5:00 p. m.», «mañana, 10:00 a. m.», «mié 30 dic, 12:00 p. m.». Sin hora, solo el día.
export function textoDeEntrega(iso, conHora = true, ahora = new Date()) {
  const fecha = new Date(iso);
  if (!iso || Number.isNaN(fecha.getTime())) return '';
  const inicio = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dias = Math.round((inicio(fecha) - inicio(ahora)) / 86400000);
  const conAnno = fecha.getFullYear() === ahora.getFullYear() ? '' : ' ' + fecha.getFullYear();
  const dia = { 0: 'hoy', 1: 'mañana', '-1': 'ayer' }[dias] || DIAS[fecha.getDay()] + ' ' + diaCorto(fecha) + conAnno;
  if (!conHora) return dia;
  const h = fecha.getHours();
  return dia + ', ' + (h % 12 || 12) + ':' + String(fecha.getMinutes()).padStart(2, '0') + (h < 12 ? ' a. m.' : ' p. m.');
}

// Lo que dice la fila de un carro que entró por mecánica: el trabajo, cuánto vale y para cuándo. null si no hay nada que
// decir. `falta`: entró por mecánica y nadie ha dicho qué se le hace; si ya lleva piezas de pintura, eso se calla.
export function loDeMecanica(carro, ahora = new Date()) {
  const m = carro.mecanica;
  if (!m) return null;
  if (!m.trabajos.length) {
    return Object.keys(carro.piezas).length ? null : { trabajo: 'Mecánica: falta decir qué se le va a hacer', valor: '', entrega: '', falta: true };
  }
  const otros = m.trabajos.length - 1;
  const cuando = carro.entregado ? '' : textoDeEntrega(m.entrega, m.entregaConHora, ahora);
  return {
    trabajo: m.trabajos[0].nombre + (otros ? ' y ' + plural(otros, 'trabajo más', 'trabajos más') : ''),
    valor: m.valor ? pesos(m.valor) : '',
    entrega: cuando ? 'para ' + cuando : '',
    falta: false,
  };
}

const conPlaca = (pagina, carro) => pagina + '?placa=' + encodeURIComponent(carro.placa);

// A dónde lleva la fila: donde está el trabajo. Con piezas de pintura, al 3D de siempre, que tiene la puerta a la mecánica.
export function enlaceDelCarro(carro) {
  return conPlaca(carro.mecanica && !Object.keys(carro.piezas).length ? 'mecanica.html' : 'index.html', carro);
}

// La puerta desde el 3D: «¿Las dos cosas? Empieza por una y agrega la otra después» tiene que ser verdad.
export function entradaAMecanica(carro) {
  if (!carro.placa) return null;
  const m = carro.mecanica;
  return { href: conPlaca('mecanica.html', carro), texto: m && m.trabajos.length ? 'Mecánica: ' + loDeMecanica(carro).trabajo : '¿También lleva mecánica? Dilo hablando' };
}

// ---------- Lo que dice la pantalla cuando un grupo no tiene carros, y de los entregados que no lista ----------

// `partes` es lo que devuelve partirTrabajos.
export function textoDeGrupoVacio(grupo, partes) {
  if (grupo === 'pendientes') return 'Ningún carro espera turno.';
  if (grupo === 'hechos') return 'No se ha entregado ningún carro desde el ' + diaCorto(partes.desde) + '.';
  return 'No hay carros en curso.';
}

// Debajo de Hechos, si hay entregados más viejos que no salen: cuántos son y dónde están. Vacío si no hay.
export function textoDeLosDeAntes(partes) {
  if (!partes.hechosAntes) return '';
  const cuales = partes.hechosAntes === 1 ? 'El entregado antes del ' : 'Los ' + partes.hechosAntes + ' entregados antes del ';
  return cuales + diaCorto(partes.desde) + (partes.hechosAntes === 1 ? ' está' : ' están') + ' en Historial.';
}
