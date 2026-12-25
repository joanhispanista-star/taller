// «Esto entendí», por dentro: lo que el mecánico dictó, vuelto algo que se puede revisar, corregir y guardar.
//
// entender.js dice qué se oyó y qué quedó en duda; aquí se contesta. Dos reglas:
//   1. Nada se da por hecho. Mientras quede una pregunta o algo sin entender, no se guarda (paraGuardar lo impide, no solo
//      la pantalla).
//   2. Las preguntas de un trabajo se vuelven a mirar después de cada respuesta: al escoger cuál bomba es puede faltar el
//      lado, y al decir que solo se revisa ya no hace falta.
//
// La revisión es un objeto que cabe en JSON y ninguna función lo cambia: todas devuelven otro. Así la pantalla lo puede
// guardar por si el iPhone recarga la página, y volver atrás. Sin DOM: se prueba en Node.
import { SERVICIOS, nombreDelTrabajo, piezaMecanica } from './catalogo-mecanico.js';
import { accionPara, dudasDeLaEntrega, dudasDelTrabajo, entender } from './entender.js';
import { pesos } from '../tablero.js';

const TRABAJO = { accion: null, pieza: null, opciones: [], eje: null, lado: null, cantidad: null, varias: null, incluye: [], falla: '', valor: null, dicho: '', sugerencia: null, listo: false };

const vacia = () => ({
  dicho: '',
  trabajos: [], // { clave, ...TRABAJO, nombre }
  descartado: [], // lo que nombró para decir que está bueno
  raros: [], // lo que no se entendió: { clave, dicho, parecidas, latoneria, accion }
  valor: { total: 0, manoDeObra: 0, repuestos: 0 }, // en cero es que no se ha dicho
  valorAntes: 0, // el que estaba guardado, cuando se dicta algo más con otro valor
  abono: 0,
  entrega: { cuando: '', conHora: false, dicho: '' },
  garantia: null,
  dudas: [], // las del valor, la entrega y la garantía; las de los trabajos se calculan
  siguiente: 1,
});

const conNombre = (t) => ({ ...t, nombre: nombreDelTrabajo(t) });
const enteros = (n) => Math.max(0, Math.round(Number(n) || 0));

// Las preguntas que entran, con su clave. Puede haber dos iguales («el BMW 320, el Mazda 650»).
function conClave(dudas) {
  const vistas = {};
  return dudas.map((d) => {
    const clave = d.sobre + ':' + d.codigo;
    vistas[clave] = (vistas[clave] || 0) + 1;
    return { ...d, clave: vistas[clave] > 1 ? clave + '-' + vistas[clave] : clave, tarjeta: d.sobre };
  });
}

// Si solo dijo el día, eso también vale como respuesta.
const deLaEntrega = (cuando, dudas) =>
  dudas.map((d) => (d.codigo === 'sin-hora' && cuando ? { ...d, opciones: [{ valor: 'solo-el-dia', nombre: 'Solo el día' }] } : d));

export function revisar(texto, { ahora = new Date() } = {}) {
  const e = entender(texto, { ahora });
  const r = vacia();
  r.dicho = e.texto.trim();
  r.trabajos = e.trabajos.map((t) => ({ ...TRABAJO, ...t, falla: t.falla || '', clave: 't' + r.siguiente++ }));
  r.raros = e.noEntendi.map((x) => ({ ...x, clave: 'x' + r.siguiente++ }));
  r.descartado = e.descartado;
  if (e.valor) r.valor = { total: enteros(e.valor.total), manoDeObra: enteros(e.valor.manoDeObra), repuestos: enteros(e.valor.repuestos) };
  r.abono = enteros(e.abono);
  if (e.entrega) r.entrega = { cuando: e.entrega.cuando ? e.entrega.cuando.toISOString() : '', conHora: e.entrega.conHora, dicho: e.entrega.dicho };
  if (e.garantia) r.garantia = limpiarGarantia(e.garantia);
  // La del abono se calcula en preguntas(): cambia con cada corrección.
  const sueltas = e.dudas.filter((d) => d.trabajo === undefined && d.codigo !== 'abono-mayor');
  r.dudas = conClave(deLaEntrega(r.entrega.cuando, sueltas));
  return r;
}

// ---------- Lo que falta por contestar ----------

const EMPIEZA_CON_ARTICULO = /^(el|la|los|las|un|una|unos|unas|su|sus|ese|esa|esos|esas)\s/i;

function preguntaDelRaro(x) {
  const conocer = EMPIEZA_CON_ARTICULO.test(x.dicho) ? 'No conozco' : 'No entendí';
  return {
    clave: x.clave,
    tarjeta: x.clave,
    codigo: x.latoneria ? 'latoneria' : 'no-entendi',
    dicho: x.dicho,
    pregunta: x.latoneria ? `«${x.dicho}» es de latonería y pintura` : `${conocer} «${x.dicho}»`,
    opciones: [],
    parecidas: x.parecidas,
  };
}

// Cuentas que no dan, sin importar por dónde entraron. No tienen respuesta de un toque: hay que corregir.
function cuentasQueNoDan({ valor, abono }) {
  const mal = [];
  const no = (codigo, pregunta) => mal.push({ clave: 'valor:' + codigo, tarjeta: 'valor', sobre: 'valor', codigo, pregunta, opciones: [] });
  if (valor.total && valor.manoDeObra > valor.total) no('mano-mayor', `La mano de obra (${pesos(valor.manoDeObra)}) es más que el valor (${pesos(valor.total)}): ¿cuál está mal?`);
  if (valor.total && abono > valor.total) no('abono-mayor', `El abono (${pesos(abono)}) es más que el valor (${pesos(valor.total)}): ¿cuál está mal?`);
  return mal;
}

// Tenía un valor guardado y dictó otro: puede ser el nuevo de todo, o lo que vale lo que agregó.
function otroValor({ valor, valorAntes }) {
  if (!valorAntes || !valor.total || valorAntes === valor.total) return [];
  return [{
    clave: 'valor:otro-valor',
    tarjeta: 'valor',
    sobre: 'valor',
    codigo: 'otro-valor',
    pregunta: `Tenías ${pesos(valorAntes)} y ahora dijiste ${pesos(valor.total)}: ¿cuánto vale todo?`,
    opciones: [
      { valor: valor.total, nombre: `Todo vale ${pesos(valor.total)}` },
      { valor: valorAntes + valor.total, nombre: `Se suman: ${pesos(valorAntes + valor.total)}` },
    ],
  }];
}

// Todo lo que falta por contestar, en el orden de la pantalla: { clave, tarjeta, codigo, pregunta, opciones, … }.
// `tarjeta` es dónde va: la clave de un trabajo o de algo que no se entendió, 'valor', 'entrega' o 'garantia'.
export function preguntas(r) {
  const deLosTrabajos = r.trabajos.flatMap((t) => (t.listo ? [] : dudasDelTrabajo(t).map((d) => ({ ...d, clave: t.clave + ':' + d.codigo, tarjeta: t.clave }))));
  const delValor = r.dudas.filter((d) => d.sobre === 'valor');
  return [
    ...deLosTrabajos,
    ...delValor,
    ...(delValor.some((d) => d.campo === 'total') ? [] : otroValor(r)),
    ...cuentasQueNoDan(r),
    ...r.dudas.filter((d) => d.sobre !== 'valor'),
    ...r.raros.map(preguntaDelRaro),
  ];
}

// Por qué no se puede guardar todavía, para el botón: «Faltan 2 respuestas». Vacío si ya está.
export function loQueFalta(r) {
  const n = preguntas(r).length;
  if (n) return n === 1 ? 'Falta 1 respuesta' : `Faltan ${n} respuestas`;
  return r.trabajos.length ? '' : 'Falta decir qué se le hace';
}

// ---------- Los trabajos ----------

const RECTIFICA = new Set(['discos-freno', 'campanas-freno', 'culata', 'volante-motor', 'valvulas']);
const PURGA = new Set(['frenos', 'clutch', 'bombin-clutch']);
const CARGA = new Set(['bateria', 'aire']);

// Lo que se le puede hacer a una pieza, lo más común primero.
export function accionesPara(pieza) {
  const pm = piezaMecanica(pieza);
  if (!pm) return ['cambiar', 'revisar', 'reparar', 'ajustar', 'limpiar'];
  if (pieza === 'gas-aire') return ['cargar', 'revisar'];
  if (pm.liquido) return ['cambiar', 'completar', ...(pieza === 'liquido-frenos' ? ['purgar'] : []), 'revisar'];
  return [
    'cambiar', 'revisar', 'reparar',
    ...(RECTIFICA.has(pieza) ? ['rectificar'] : []),
    ...(PURGA.has(pieza) ? ['purgar'] : []),
    ...(CARGA.has(pieza) ? ['cargar'] : []),
    'ajustar', 'limpiar', 'engrasar', 'desmontar',
  ];
}

// Dos renglones con el mismo nombre son uno: pasa al contestar «adelante» cuando las de adelante ya estaban.
function sinRepetir(r, clave) {
  const yo = r.trabajos.find((t) => t.clave === clave);
  const otro = yo?.accion && r.trabajos.find((t) => t !== yo && t.nombre === yo.nombre);
  if (!otro) return r;
  const junto = { ...otro, falla: otro.falla || yo.falla, valor: otro.valor || yo.valor, incluye: [...new Set([...otro.incluye, ...yo.incluye])] };
  return { ...r, trabajos: r.trabajos.filter((t) => t !== yo).map((t) => (t === otro ? junto : t)) };
}

const conTrabajo = (r, clave, cambio) => sinRepetir({ ...r, trabajos: r.trabajos.map((t) => (t.clave === clave ? conNombre(cambio(t)) : t)) }, clave);

// Con otra pieza no sirve lo que se dijo de la anterior; y si a esta no se le hace eso, se vuelve a preguntar.
const conPieza = (t, pieza, resto = {}) => ({ ...t, opciones: [], ...resto, pieza, accion: accionesPara(pieza).includes(t.accion) ? t.accion : null });
const SIN_SENAS = { eje: null, lado: null, cantidad: null, varias: null, incluye: [], falla: '', sugerencia: null };

const enLosDos = (t, donde, cual) => ({ ...t, [donde]: cual, ...(cual === 'ambos' ? { varias: true, cantidad: t.cantidad > 1 ? t.cantidad : null } : {}) });

function contestarTrabajo(t, codigo, valor) {
  if (codigo === 'accion') return { ...t, accion: valor };
  if (codigo === 'pieza') return conPieza(t, valor);
  if (codigo === 'eje' || codigo === 'lado') return enLosDos(t, codigo, valor);
  // «Cambiarle los frenos»: o es una de sus piezas, o es el sistema completo.
  if (valor === t.pieza) return { ...t, listo: true };
  const pm = piezaMecanica(valor);
  return conPieza(t, valor, { eje: pm.eje ? t.eje : null, lado: pm.lado ? t.lado : null, cantidad: null, varias: null });
}

// Corregir a mano: otra pieza, otra acción, otro lado, un servicio que no es de una pieza (alineación, escáner), o algo
// que no está en la lista (`dicho`), que queda con sus palabras.
export function cambiarTrabajo(r, clave, { pieza, accion, servicio, eje, lado, dicho }) {
  return conTrabajo(r, clave, (antes) => {
    if (servicio) return { ...TRABAJO, clave, accion: servicio, valor: antes.valor };
    if (dicho) return { ...conPieza(antes, null, SIN_SENAS), dicho: dicho.trim(), listo: false };
    let t = { ...antes, listo: false };
    if (pieza && pieza !== t.pieza) t = conPieza(t, pieza, SIN_SENAS);
    if (accion) t.accion = accion;
    if (eje !== undefined) t = enLosDos(t, 'eje', eje);
    if (lado !== undefined) t = enLosDos(t, 'lado', lado);
    // De un solo lado es una, o las dos de ese lado.
    if ((lado || eje) && t.lado && t.lado !== 'ambos') t = { ...t, cantidad: null, varias: t.eje === 'ambos' };
    return t;
  });
}

// Agrega un trabajo escogido a mano. Con `enVezDe`, es lo que quería decir algo que no se entendió: toma el verbo que ya
// se había dicho («cambiarle el chiflador»). `dicho` es para lo que no está en la lista: queda con las palabras de él.
export function agregarTrabajo(r, { pieza = null, accion = null, servicio = null, dicho = '' }, { enVezDe = null } = {}) {
  const raro = r.raros.find((x) => x.clave === enVezDe);
  const clave = 't' + r.siguiente;
  const dicha = accion || (raro ? accionPara(raro.accion, piezaMecanica(pieza)) : null);
  const nuevo = servicio ? { ...TRABAJO, clave, accion: servicio } : conPieza({ ...TRABAJO, clave, accion: dicha, dicho: pieza ? '' : dicho.trim() }, pieza);
  return sinRepetir({ ...r, trabajos: [...r.trabajos, conNombre(nuevo)], raros: r.raros.filter((x) => x !== raro), siguiente: r.siguiente + 1 }, clave);
}

function sinTrabajo(r, t) {
  const quedan = { ...r, trabajos: r.trabajos.filter((x) => x !== t) };
  const suma = r.trabajos.reduce((s, x) => s + (x.valor || 0), 0);
  // Si el valor era la suma de lo que vale cada uno, al quitar este baja; pero lo dice él.
  if (!t.valor || suma !== r.valor.total || suma === t.valor) return quedan;
  const queda = suma - t.valor;
  const duda = {
    sobre: 'valor',
    codigo: 'queda',
    campo: 'total',
    pregunta: `Quitaste algo que valía ${pesos(t.valor)}: ¿el valor queda en ${pesos(queda)}?`,
    opciones: [queda, r.valor.total].map((n) => ({ valor: n, nombre: pesos(n) })),
  };
  return { ...quedan, valor: { ...r.valor, total: queda }, dudas: [...conClave([duda]), ...r.dudas.filter((d) => d.campo !== 'total')] };
}

// ---------- El valor ----------

const sinDudas = (r, sobre) => r.dudas.filter((d) => d.sobre !== sobre);

// Un valor nuevo de todo. Las partes que ya no suman se sueltan: es mejor no tener el dato que guardar una cuenta falsa.
function conTotal(r, total) {
  const { manoDeObra, repuestos } = r.valor;
  const cuadra = manoDeObra + repuestos === total;
  const suma = r.trabajos.reduce((s, t) => s + (t.valor || 0), 0);
  return {
    ...r,
    valor: { total, manoDeObra, repuestos: cuadra ? repuestos : 0 },
    valorAntes: 0,
    trabajos: suma && suma !== total ? r.trabajos.map((t) => ({ ...t, valor: null })) : r.trabajos,
  };
}

function contestarValor(r, duda, n) {
  const campo = duda.campo || 'total';
  const resto = { ...r, dudas: r.dudas.filter((d) => d !== duda) };
  if (campo === 'abono') return { ...resto, abono: n };
  if (campo === 'saldo') return conTotal(resto, r.abono + n);
  if (campo === 'total') {
    // Escogió el número viéndolo completo: las otras preguntas de cuánto vale todo ya están contestadas.
    return conTotal({ ...resto, dudas: resto.dudas.filter((d) => d.sobre !== 'valor' || d.campo !== 'total' || d.codigo === 'otro-numero') }, n);
  }
  // Una parte. Si el valor salió de sumar las partes, sube o baja con ella.
  const { total, manoDeObra, repuestos } = r.valor;
  const valor = { ...r.valor, [campo]: n };
  if (total === manoDeObra + repuestos) valor.total = valor.manoDeObra + valor.repuestos;
  return { ...resto, valor };
}

// Lo que se escribe a mano: contesta todo lo que hubiera pendiente de la plata. En cero es «todavía no sé».
export function ponerValor(r, { total = 0, manoDeObra = 0, abono = 0 }) {
  const [t, m, a] = [total, manoDeObra, abono].map(enteros);
  if (t && m > t) throw new Error('La mano de obra no puede ser más que el valor');
  if (t && a > t) throw new Error('El abono no puede ser más que el valor');
  return conTotal({ ...r, valor: { ...r.valor, manoDeObra: m }, abono: a, dudas: sinDudas(r, 'valor') }, t);
}

// ---------- La entrega y la garantía ----------

function contestarEntrega(r, duda, valor) {
  const resto = sinDudas(r, 'entrega');
  if (duda.codigo === 'sin-hora' && valor === 'solo-el-dia') return { ...r, dudas: resto };
  const entrega = { ...r.entrega, cuando: new Date(valor).toISOString(), conHora: duda.codigo === 'sin-hora' || r.entrega.conHora };
  // «El lunes», dicho un lunes: ya se sabe cuál, y falta la hora.
  const faltan = dudasDeLaEntrega({ cuando: new Date(valor), conHora: entrega.conHora, calculada: false, opciones: [], dicho: r.entrega.dicho });
  return { ...r, entrega, dudas: [...resto, ...conClave(deLaEntrega(entrega.cuando, faltan))] };
}

// `cuando` es una fecha; con null queda sin hora de entrega.
export function ponerEntrega(r, entrega) {
  const cuando = entrega ? new Date(entrega.cuando).toISOString() : '';
  return { ...r, entrega: { cuando, conHora: Boolean(cuando && entrega.conHora), dicho: '' }, dudas: sinDudas(r, 'entrega') };
}

const limpiarGarantia = (g) => (g ? { meses: enteros(g.meses), dias: enteros(g.dias), km: enteros(g.km), ninguna: Boolean(g.ninguna) } : null);

export function ponerGarantia(r, garantia) {
  return { ...r, garantia: limpiarGarantia(garantia), dudas: sinDudas(r, 'garantia') };
}

// ---------- Contestar y quitar ----------

export function contestar(r, clave, valor) {
  const [tarjeta, codigo] = clave.split(':');
  if (r.trabajos.some((t) => t.clave === tarjeta)) return conTrabajo(r, tarjeta, (t) => contestarTrabajo(t, codigo, valor));
  const duda = preguntas(r).find((d) => d.clave === clave);
  if (!duda) return r;
  if (duda.sobre === 'valor') return contestarValor(r, r.dudas.find((d) => d.clave === clave) || duda, valor);
  if (duda.sobre === 'entrega') return contestarEntrega(r, duda, valor);
  return ponerGarantia(r, valor ? { meses: valor } : { ninguna: true });
}

// Quita un trabajo, algo que no se entendió, o una pregunta que no viene al caso («ese número no es plata»).
export function quitar(r, clave) {
  const t = r.trabajos.find((x) => x.clave === clave);
  if (t) return sinTrabajo(r, t);
  return { ...r, raros: r.raros.filter((x) => x.clave !== clave), dudas: r.dudas.filter((d) => d.clave !== clave) };
}

// ---------- Decir algo más ----------

// Lo que se dictó después, sobre lo que ya estaba. Los trabajos se agregan; la entrega y la garantía nuevas reemplazan a
// las de antes; y con la plata se pregunta, porque «el aceite, ciento veinte» puede ser lo que vale el aceite.
export function sumar(antes, nueva) {
  let { siguiente } = antes;
  const trabajos = [...antes.trabajos];
  for (const t of nueva.trabajos) if (!(t.accion && trabajos.some((o) => o.nombre === t.nombre))) trabajos.push({ ...t, clave: 't' + siguiente++ });
  const raros = [...antes.raros, ...nueva.raros.map((x) => ({ ...x, clave: 'x' + siguiente++ }))];
  const habla = (sobre) => nueva.dudas.some((d) => d.sobre === sobre);

  let { valor, valorAntes } = antes;
  let delValor = antes.dudas.filter((d) => d.sobre === 'valor');
  const estaba = antes.valor.total;
  const soloParte = ['manoDeObra', 'repuestos'].find((p) => nueva.valor[p] && nueva.valor[p] === nueva.valor.total);
  if (soloParte && estaba) {
    const n = nueva.valor.total;
    valor = { ...antes.valor, [soloParte]: n };
    delValor = conClave([{
      sobre: 'valor',
      codigo: 'parte',
      campo: 'total',
      pregunta: `Dijiste ${pesos(n)} ${soloParte === 'repuestos' ? 'en repuestos' : 'de mano de obra'}: ¿van dentro de los ${pesos(estaba)} que ya estaban?`,
      opciones: [{ valor: estaba, nombre: `Van dentro: ${pesos(estaba)}` }, { valor: estaba + n, nombre: `Se suman: ${pesos(estaba + n)}` }],
    }]);
  } else if (nueva.valor.total || habla('valor')) {
    valor = nueva.valor;
    valorAntes = estaba;
    // «¿Son $ 120.000?» sobra: la pregunta de cuánto vale todo ya trae el número escrito completo.
    delValor = nueva.dudas.filter((d) => d.sobre === 'valor' && !(estaba && d.codigo === 'miles' && d.campo === 'total'));
  }
  if (antes.abono && nueva.abono && antes.abono !== nueva.abono) {
    delValor = [...delValor, ...conClave([{
      sobre: 'valor',
      codigo: 'otro-abono',
      campo: 'abono',
      pregunta: `Ya tenías un abono de ${pesos(antes.abono)} y ahora dijiste ${pesos(nueva.abono)}: ¿cuánto ha abonado?`,
      opciones: [{ valor: nueva.abono, nombre: `En total ${pesos(nueva.abono)}` }, { valor: antes.abono + nueva.abono, nombre: `Se suman: ${pesos(antes.abono + nueva.abono)}` }],
    }])];
  }
  const cual = (sobre, dijo) => (dijo || habla(sobre) ? nueva : antes);
  const deEntrega = cual('entrega', nueva.entrega.cuando);
  const deGarantia = cual('garantia', nueva.garantia);
  return {
    dicho: [antes.dicho, nueva.dicho].filter(Boolean).join('\n'),
    trabajos,
    raros,
    descartado: [...antes.descartado, ...nueva.descartado],
    valor,
    valorAntes,
    abono: nueva.abono || antes.abono,
    entrega: deEntrega.entrega,
    garantia: deGarantia.garantia,
    dudas: [...delValor, ...deEntrega.dudas.filter((d) => d.sobre === 'entrega'), ...deGarantia.dudas.filter((d) => d.sobre === 'garantia')],
    siguiente,
  };
}

// ---------- Guardar y volver a abrir ----------

// Lo que va al registro del taller, con la forma de limpiarMecanica (js/garaje.js). Con algo pendiente no se guarda.
export function paraGuardar(r, ahora = new Date()) {
  const falta = loQueFalta(r);
  if (falta) throw new Error(falta);
  return {
    // Si se dictó muchas veces, se queda con lo último.
    dicho: r.dicho.trim().slice(-600).trim(),
    trabajos: r.trabajos.map((t) => ({
      accion: t.accion || '',
      pieza: t.pieza || '',
      eje: t.eje || '',
      lado: t.lado || '',
      cantidad: t.cantidad || 0,
      varias: t.varias ?? null,
      incluye: t.incluye,
      falla: t.falla.trim().slice(0, 160).trim(),
      valor: t.valor || 0,
      nombre: t.nombre.slice(0, 160).trim(),
    })),
    valor: r.valor.total,
    manoDeObra: r.valor.manoDeObra,
    repuestos: r.valor.repuestos,
    abono: r.abono,
    entrega: r.entrega.cuando,
    entregaConHora: Boolean(r.entrega.cuando) && r.entrega.conHora,
    garantia: r.garantia,
    anotado: ahora.toISOString(),
  };
}

// Lo guardado, para corregirlo o decir algo más. Lo que ya se confirmó no se vuelve a preguntar.
export function desdeGuardado(m) {
  const r = vacia();
  if (!m) return r;
  r.dicho = m.dicho || '';
  r.trabajos = (m.trabajos || []).map((t) => ({
    ...TRABAJO,
    clave: 't' + r.siguiente++,
    accion: t.accion || null,
    pieza: t.pieza || null,
    eje: t.eje || null,
    lado: t.lado || null,
    cantidad: t.cantidad || null,
    varias: t.varias ?? null,
    incluye: t.incluye || [],
    falla: t.falla || '',
    valor: t.valor || null,
    dicho: /«(.+)»/.exec(t.nombre)?.[1] || '',
    listo: true,
    nombre: t.nombre,
  }));
  r.valor = { total: m.valor || 0, manoDeObra: m.manoDeObra || 0, repuestos: m.repuestos || 0 };
  r.abono = m.abono || 0;
  r.entrega = { cuando: m.entrega || '', conHora: Boolean(m.entregaConHora), dicho: '' };
  r.garantia = limpiarGarantia(m.garantia);
  return r;
}

export { SERVICIOS };
