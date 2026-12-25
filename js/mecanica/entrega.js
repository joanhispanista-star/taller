// Para cuándo queda el carro, sacado de lo que el mecánico dictó: «para las cinco», «mañana a las diez», «se demora hora
// y media», «en ocho días».
//
// La regla es la de toda la parte de mecánica: no se adivina. «Para las ocho», dicho a las 3 de la tarde, puede ser hoy
// de noche o mañana temprano: `cuando` sale vacío y `opciones` trae las dos, para que él toque una. Y lo que sale de una
// suma («se demora dos horas») va marcado como calculado, porque el trabajo puede no empezar ya.
//
// Trabaja sobre las fichas de palabras.js, sin DOM, y recibe la hora de ahora: se prueba en Node con cualquier reloj.
import { hallar, pedazo, raiz } from './palabras.js';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];

const PARTE = '(?: en punto)?(?: (?:(?:de|en|por|a) la (?<parte>manana|tarde|noche|madrugada)|(?<ampm>am|pm)|del (?<dia>mediodia|medio dia|dia)))?';
const ANTES = '(?:(?:para|a|antes|despues|de|desde|como|tipo|sobre|hacia|por ahi|mas tardar) )*';
const FIN = '(?= |$)';
const CUANTO = '(?:para|en|dentro de|demora|demoro|demoramos|tarda|toma|dura|son|gasto|necesito|unos|unas|como|mas o menos)';
const re = (texto) => new RegExp('(?<= |^)' + texto + FIN, 'gu');

const HORAS = [
  // «Un cuarto para las cinco», «faltando diez para las tres»
  { regla: re(ANTES + '(?:faltando )?(?:(?:1 )?(?<falta>cuarto)|(?<faltan>5|10|20|25)(?: minutos)?) para las? (?<h>\\d{1,2})' + PARTE) },
  { regla: re(ANTES + 'las? (?<h>\\d{1,2})(?::(?<mm>\\d{2}))?(?: y (?<y>media|cuarto|\\d{1,2}))?' + PARTE) },
  // Sin «las»: solo si dice de qué parte del día o lo escribió con dos puntos.
  { regla: re(ANTES + '(?<h>\\d{1,2})(?::(?<mm>\\d{2}))?(?: y (?<y>media|cuarto|\\d{1,2}))?' + PARTE), conParte: true },
  // «Al mediodía», pero no «se demora medio día», que es un pedazo del día y no una hora.
  { regla: new RegExp('(?<= |^)(?<!(?:demora|demoro|demoramos|tarda|toma|dura|gasto|necesito|en|unos|como|todo) )(?:(?:para|a|antes|de) )*(?:al |del |el )?(?<medio>mediodia|medio dia)' + FIN, 'g') },
];

const EN_LA = '(?: (?:temprano|(?:por|en|a) la (?<parte>manana|tarde|noche)))?';
const OTRA_SEMANA = 'la (?:(?:otra|proxima|siguiente) semana|semana (?:que viene|que entra|entrante|proxima|siguiente))';
const DIAS_DICHOS = [
  // «La otra semana el martes», «esta semana, el jueves»
  { regla: re('(?:para )?(?:(?<otro>' + OTRA_SEMANA + ')|esta semana) (?:el )?(?<semana>' + DIAS.join('|') + ')' + EN_LA) },
  { regla: re('(?:para )?(?<pasado>pasado manana)' + EN_LA) },
  // La mañana de «diez de la mañana» no es el día de mañana.
  { regla: new RegExp('(?<= |^)(?<!(?:de|por|en|a) la )(?:(?:para|de) )?(?<manana>manana)' + EN_LA + FIN, 'g') },
  { regla: re('(?:para )?(?<hoy>hoy)(?: mismo)?' + EN_LA) },
  { regla: re('(?:para )?esta (?<parte>tarde|noche)(?<hoy>)') },
  { regla: re('(?:para )?(?:el |este |el proximo )?(?<semana>' + DIAS.join('|') + ')(?<otro> que viene| proximo| siguiente| de ' + OTRA_SEMANA + ')?' + EN_LA) },
  { regla: re('(?:para )?el (?<num>\\d{1,2}) de (?<mes>' + MESES.join('|') + ')') },
  { regla: re('para el (?<num>\\d{1,2})(?! (?:por|mil|de)(?: |$))') },
  { regla: re('el (?<num>\\d{1,2})(?= (?:(?:se|te|le|lo|la|los|esta|ya) )*(?:entreg|qued|list|recog|recoj)\\p{L}*)') },
  { regla: re('de hoy en (?<dias>\\d{1,2})(?: dias?)?') },
  { regla: re('(?:' + CUANTO + ' )+(?<dias>\\d{1,2}) dias?') },
  { regla: re('(?:' + CUANTO + ' )+(?<semanas>\\d) semanas?') },
  // «Dos millones, dos días»: solo si va suelto, porque «lleva tres días varado» es otra cosa.
  { regla: re('(?<dias>\\d{1,2}) dias?'), suelto: true },
  // «Para la tarde» es la de hoy. «Por la noche no prende» no habla de la entrega: solo vale si dice que lo entrega.
  { regla: re('(?<para>para )?(?:(?:por|en) )?la (?<parte>tarde|noche)(?<hoy>)'), siEntrega: true },
];

// Lo que no dice ni el día ni la hora no se convierte en uno: se le pregunta. «Desde la otra semana suena» habla de la falla.
const VAGAS = [
  { regla: re('(?:demora|demoro|demoramos|tarda|toma|dura|gasto|necesito) (?:(?:como|unos|mas o menos) )*(?:medio|todo el) dia') },
  {
    sinDia: true,
    regla: new RegExp(
      '(?<= |^)(?<!(?:desde|hace) )(?:' + ['(?:para )?(?:' + OTRA_SEMANA + '|esta semana)', '(?:para )?(?:el |este |a )?(?:fin de semana|fin(?:es)? de (?:mes|ano))', 'para la manana', '(?:para|en|dentro de) (?:unos|varios|1 par de) dias'].join('|') + ')' + FIN,
      'gu',
    ),
  },
];

// «Hace dos horas se varó» cuenta lo que ya pasó, no lo que falta.
const demora = (texto) => new RegExp('(?<= |^)(?<!(?:hace|lleva|tiene) (?:(?:como|unas?|unos|mas de|1) )*)(?:' + CUANTO + ' )*' + texto + FIN, 'gu');
const DEMORAS = [
  { regla: demora('(?<h>\\d{1,2}) horas?(?: y (?<y>media|cuarto|\\d{1,2})(?: minutos)?)?') },
  { regla: demora('hora y (?<y>media|cuarto)'), una: true },
  { regla: demora('(?:1 )?(?<par>par) de horas') },
  { regla: demora('(?<media>media) hora') },
  { regla: demora('(?<min>\\d{1,3}) minutos?') },
];

// «A las dos ruedas», «a las cuatro de adelante»: eso se cuenta, no es una hora.
const SE_CUENTAN = new Set(
  ('rueda llanta rin lado puerta tijera pastilla banda campana disco bujia rotula amortiguador espiral terminal axial eje farola pieza esquina ' +
    'balinera rodamiento buje soporte valvula cilindro inyector bobina manguera correa guaya vez carro moto mano tuerca pernos tornillo')
    .split(' ')
    .map(raiz),
);
const DE_DONDE = /^(adelante|alante|atras|delante|frente)$/;

const PROMETE = /^(para|entreg|qued|list|recog|recoj|pasar?$|sal(e|dria)$|termin|acab)/;
const LLEGO = /^(recib|lleg|entr(o|e)$|ingres|traj|dej(o|e|aron)$|vin(o|e)$)/;

const minutosDe = (y) => (y === 'media' ? 30 : y === 'cuarto' ? 15 : Number(y) || 0);
const enElDia = (dia, minutos) => new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), 0, minutos);
const masDias = (fecha, n) => new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + n);

// Los minutos desde la medianoche. `supuesta` dice que no se dijo si era de mañana o de tarde: se toma la hora en que
// un taller está abierto (de 7 a. m. a 6 p. m.).
function horaDicha({ g, de, hasta, conParte }, fs) {
  if (g.medio) return { minutos: 720 };
  let h = Number(g.h);
  const mm = g.mm !== undefined ? Number(g.mm) : minutosDe(g.y);
  const parte = g.dia ? 'tarde' : g.parte || g.ampm;
  // «Las bujías, las cuatro»: sin «a» ni «para», y sin nada que diga que es la entrega, son cuatro y no las cuatro.
  if (/^las?$/.test(fs[de].v) && !parte && g.mm === undefined && g.y === undefined && !fs.slice(Math.max(0, de - 2), de).some((f) => PROMETE.test(f.v))) return null;
  if (h > 23 || h < 1 || mm > 59 || (h > 12 && parte && parte !== 'tarde' && parte !== 'pm' && parte !== 'noche')) return null;
  if (conParte && !parte && g.mm === undefined) return null;
  const sigue = fs[hasta];
  if (!parte && g.mm === undefined && g.y === undefined && sigue && !sigue.corte) {
    if (SE_CUENTAN.has(raiz(sigue.v)) || (sigue.v === 'de' && fs[hasta + 1] && DE_DONDE.test(fs[hasta + 1].v))) return null;
  }
  if (g.y !== undefined && /^\d+$/.test(g.y) && (Number(g.y) > 59 || Number(g.y) < 5)) return null;
  let supuesta = false;
  if (h <= 12) {
    if (h === 12 && parte === 'noche') h = 24;
    else if (parte === 'manana' || parte === 'am' || parte === 'madrugada') h %= 12;
    else if (parte) h = (h % 12) + 12;
    else {
      supuesta = true;
      if (h < 7) h += 12;
    }
  }
  const resta = g.falta ? 15 : Number(g.faltan) || 0;
  return { minutos: h * 60 + mm - resta, supuesta, de };
}

function diaDicho(g, ahora) {
  const hoy = masDias(ahora, 0);
  if (g.pasado) return { dia: masDias(hoy, 2) };
  if (g.manana) return { dia: masDias(hoy, 1) };
  if (g.hoy !== undefined) return { dia: hoy, esHoy: true };
  if (g.semana) {
    const faltan = (DIAS.indexOf(g.semana) - hoy.getDay() + 7) % 7;
    if (g.otro && /semana/.test(g.otro)) {
      const lunes = masDias(hoy, 8 - (hoy.getDay() || 7));
      return { dia: masDias(lunes, (DIAS.indexOf(g.semana) + 6) % 7) };
    }
    if (faltan === 0) return g.otro ? { dia: masDias(hoy, 7) } : { dia: hoy, tambien: masDias(hoy, 7) };
    return { dia: masDias(hoy, faltan) };
  }
  if (g.num) {
    const numero = Number(g.num);
    const mes = g.mes ? MESES.indexOf(g.mes) : hoy.getMonth();
    let dia = new Date(hoy.getFullYear(), mes, numero);
    if (dia < hoy) dia = g.mes ? new Date(hoy.getFullYear() + 1, mes, numero) : new Date(hoy.getFullYear(), mes + 1, numero);
    return dia.getDate() === numero ? { dia } : null;
  }
  // «En ocho días» es el mismo día de la otra semana, y «en quince», dos semanas.
  if (g.dias) return { dia: masDias(hoy, { 8: 7, 15: 14 }[g.dias] || Number(g.dias)) };
  if (g.semanas) return { dia: masDias(hoy, Number(g.semanas) * 7) };
  return null;
}

function minutosDeDemora({ g, una }) {
  if (g.min) return Number(g.min);
  if (g.media) return 30;
  if (g.par) return 120;
  return (una ? 1 : Number(g.h)) * 60 + minutosDe(g.y);
}

// Entre varias horas («lo recibí a las ocho, se lo entrego a las cinco»), la que viene con una palabra de entrega; y vale
// más si la palabra va pegada («para el viernes, mañana no puedo»).
function laDeEntrega(horas, fs) {
  const puntos = ({ de, usadas }) => {
    let p = 0;
    for (let i = Math.max(0, de - 4); i < de + usadas.length; i++) {
      if (PROMETE.test(fs[i].v)) p += i >= de ? 3 : 2;
      if (LLEGO.test(fs[i].v)) p -= 4;
    }
    return p;
  };
  return horas.reduce((mejor, h) => (!mejor || puntos(h) >= puntos(mejor) ? h : mejor), null);
}

// Qué quedó dicho de la entrega, o null si no se dijo nada. `ocupadas` son fichas que ya son otra cosa (la garantía).
//   cuando     la fecha, o null si hay que escoger entre `opciones`
//   sinDia     true si lo que dijo no dice cuál día («la otra semana»)
//   conHora    false si solo se dijo el día
//   calculada  true si salió de sumar lo que se demora
//   demora     los minutos que dijo que se demora, o null
//   dicho      las palabras de donde salió; usadas: qué fichas eran
export function leerEntrega(fs, ahora, texto = '', ocupadas = new Set()) {
  const horas = [];
  for (const h of hallar(fs, HORAS, ocupadas)) {
    const leida = horaDicha(h, fs);
    if (leida) horas.push({ ...h, ...leida });
  }
  const hora = laDeEntrega(horas, fs);
  const tomadas = new Set([...ocupadas, ...horas.flatMap((h) => h.usadas)]);
  const demoras = hallar(fs, DEMORAS, tomadas);
  for (const d of demoras) for (const i of d.usadas) tomadas.add(i);
  const dichos = hallar(fs, DIAS_DICHOS, tomadas);
  const dias = dichos
    .filter((d) => !d.suelto || d.de === 0 || fs[d.de].corte || fs[d.de - 1].n !== undefined)
    .filter((d) => !d.siEntrega || (dichos.length === 1 && !hora && (d.g.para || fs.slice(Math.max(0, d.de - 3), d.de).some((f) => PROMETE.test(f.v)))))
    .map((d) => ({ ...d, ...diaDicho(d.g, ahora) }))
    .filter((d) => d.dia);
  const dia = laDeEntrega(dias, fs);
  const demora = demoras.length ? minutosDeDemora(demoras[0]) : null;
  if (!hora && !dia && !demora) {
    const [vaga] = hallar(fs, VAGAS, ocupadas);
    if (!vaga) return null;
    return { cuando: null, conHora: false, calculada: false, demora: null, opciones: [], parte: null, sinDia: Boolean(vaga.sinDia), dicho: pedazo(texto, fs, vaga.usadas), usadas: vaga.usadas };
  }

  const partes = [hora, dia, ...(hora || dia ? [] : demoras.slice(0, 1))].filter(Boolean);
  const usadas = [...new Set([hora, dia, ...demoras].filter(Boolean).flatMap((p) => p.usadas))].sort((x, y) => x - y);
  const deLoDicho = partes.flatMap((p) => p.usadas).sort((x, y) => x - y);
  const salida = {
    cuando: null,
    conHora: true,
    calculada: false,
    demora,
    opciones: [],
    parte: dia?.g.parte || null,
    dicho: pedazo(texto, fs, deLoDicho),
    usadas,
  };

  if (!hora && !dia) {
    const total = ahora.getHours() * 60 + ahora.getMinutes() + demora;
    return { ...salida, cuando: enElDia(ahora, Math.ceil(total / 5) * 5), calculada: true };
  }
  if (!hora) {
    if (dia.tambien) return { ...salida, conHora: false, opciones: [dia.dia, dia.tambien] };
    return { ...salida, conHora: false, cuando: dia.dia };
  }
  const { minutos, supuesta } = hora;
  const futura = (f) => f > ahora;
  if (dia && !dia.esHoy) {
    // «Mañana por la tarde, a las siete»: la parte del día que dijo aparte también cuenta.
    const m = supuesta && dia.g.parte === 'noche' && minutos < 720 ? minutos + 720 : minutos;
    const uno = enElDia(dia.dia, m);
    if (!dia.tambien) return { ...salida, cuando: uno };
    return { ...salida, opciones: [uno, enElDia(dia.tambien, m)].filter(futura) };
  }
  const hoy = enElDia(ahora, minutos);
  if (futura(hoy)) return { ...salida, cuando: hoy };
  const deNoche = enElDia(ahora, minutos + 720);
  const cabeHoy = supuesta && minutos < 720 && minutos + 720 <= 22 * 60 && futura(deNoche);
  if (dia) return cabeHoy ? { ...salida, cuando: deNoche } : { ...salida, opciones: [enElDia(masDias(ahora, 1), minutos)] };
  return { ...salida, opciones: [...(cabeHoy ? [deNoche] : []), enElDia(masDias(ahora, 1), minutos)] };
}
