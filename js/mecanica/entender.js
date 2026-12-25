// De lo que dicta el mecánico a los renglones de la orden: qué se le hace a qué pieza, cuánto vale y para cuándo.
//
//   «Le cambio las pastillas de adelante, los discos están buenos, doscientos ochenta, para las cinco»
//     trabajos    Cambiar las pastillas de freno delanteras
//     descartado  los discos de freno
//     valor       $ 280.000 (y pregunta: dijo «doscientos ochenta»)
//     entrega     hoy, 5:00 p. m.
//
// No usa inteligencia artificial ni internet: son reglas y una lista de piezas, y por eso corre en el teléfono, gratis.
// Lo que no reconoce lo dice (`noEntendi`) y lo que se puede leer de dos maneras lo pregunta (`dudas`). Nunca escoge por
// el mecánico, y nada de lo que sale de aquí le llega al cliente sin que él lo confirme.
//
// Cómo se mide si de verdad entiende: pruebas/datos-externos/mecanico/medir-dictado (frases habladas por una voz y
// escritas por un reconocedor). Falta lo que manda: un mecánico dictando en su taller.
import { fichas, hallar, pedazo, raiz } from './palabras.js';
import { leerEntrega } from './entrega.js';
import { leerGarantia, leerPlata } from './plata.js';
import { ACCIONES, AMBIGUAS, PIEZAS_MECANICAS, SERVICIOS, SISTEMAS, buscarPiezas, hallarPiezas, nombreDeLaPieza, nombreDelTrabajo, piezaMecanica } from './catalogo-mecanico.js';

// ---------- Las palabras de la frase ----------

const FIN_DE_VERBO = '(?:r|rle|rles|rlo|rla|rlos|rlas|rselo|rsela|rselos|rselas|rse|o|a|e|an|en|amos|emos|ale|ele|elo|ela|elos|elas|aron|ado|ada|ados|adas|aria|ando)?$';
const VERBOS = [
  ['cambiar', /^(cambi(?!os$)|rem?plaz|sustitu)/],
  ['poner', new RegExp('^(pon(e|go|ga)?|colo(c|qu)[ae]?|instal[ae]?|mont[ae]?)' + FIN_DE_VERBO)],
  ['rectificar', /^(rectific|torne)/],
  ['revisar', new RegExp('^(revis.*|cheque.*|inspecc.*|verific.*|diagnost.*|mir[ae]?' + FIN_DE_VERBO.replace('$', '') + '|prob[ae]?' + FIN_DE_VERBO.replace('$', '') + ')$')],
  ['ajustar', /^(ajust|gradu|templ|calibr|apret(ar|ada)|tensionar)/],
  ['limpiar', /^(limpi(?!a?(brisas|parabrisas))|lav(ar|ado|amos)|soplete|destap|sonde(ar|ada|arlo))/],
  ['engrasar', /^(engras|lubric)/],
  ['purgar', /^(purg|sangr)/],
  ['cargar', /^carg(ar|a|arle|arla|arlo|amos|ada|ue|uele)$/],
  ['completar', /^(ech(ar|a|o|arle|amos|ele)|llen(ar|arle|o|amos)|rellen|completar|nivelar)/],
  ['reparar', /^(repar(?!t)|prepar(ar|arle|arlo|arla|o|amos)$|arregl|compon(er|erle|go|emos)|sold(ar|ada|arle|arlo|arla|adura))/],
  ['desmontar', /^(desmont|baj(ar|arle|arla|arlo|amos)$|quit(ar|arle|arla|arlo|amos)$|desarm)/],
];
const DE_SERVICIO = [
  ['alinear', /^aline/],
  ['balancear', /^balance/],
  ['rotar', /^rot(ar|acion|arlas|amos)$/],
  ['sincronizar', /^sincroni/],
  ['escanear', /^(escane|escaner|scan)/],
];
const LATONERIA = /^(pint(ar|a|o|amos|arle|arla|ada|ura)|latone|desaboll|desabol|porcelaniz|masill)/;
// Las piezas que se marcan tocando el carro en 3D (js/piezas.js). Ojo con «bómper», que termina como un verbo.
const DE_CARROCERIA = /^(bomper(es)?|parachoques?|capo|capot|guardafangos?|guardabarros?|baul(es)?|puertas?|compuertas?|techos?|estribos?|espejos?|costados?)$/;

const DELANTE = /^(delanter[oa]s?|adelante|alante|delante|frontal(es)?|frente)$/;
const ATRAS = /^(traser[oa]s?|atras|detras|posterior(es)?)$/;
const IZQUIERDO = /^(izquierd[oa]s?|conductor|chofer|piloto)$/;
const DERECHO = /^(derech[oa]s?|pasajero|copiloto|acompanante)$/;

const ARTICULO = /^(el|la|los|las|un|unos|unas|su|sus|esos?|esas?|estos?|estas?)$/;
const ESTADO = /^(estan?|se|ven|ve|quedaron|siguen?|andan?|vienen?|salieron|tienen?)$/;
const DE_RELLENO = /^(todavia|aun|muy|bastante|bien|en|como|ya|mas|tan)$/;
const SANO = /^(buen[oa]s?|bien|buen|perfect[oa]s?|nuev[oa]s?|san[oa]s?|excelentes?|ok|impecables?)$/;
const AGUANTA = /^(aguantan?|aguanta)$/;
const FALLA =
  /(^| )(mal[oa]?s?|danad\w+|gastad\w+|desgastad\w+|rot[oa]s?|quemad\w+|vencid\w+|cristalizad\w+|torcid\w+|picad\w+|suelt\w+|floj\w+|reventad\w+|pegad\w+|tapad\w+|sulfatad\w+|acabad\w+|lis[oa]s|partid\w+|fisurad\w+|rajad\w+|sec[oa]s?|suenan?|chillan?|vibran?|traquean?|gotean?|botan?|no (sirven?|funcionan?|cargan?|prenden?|dan? mas|frenan?|agarran?))( |$)/;
const EMPIEZA_LA_FALLA = /^(estan?|ya|no|se|vienen?|tienen?|suenan?|chillan?|vibran?|traquean?|gotean?|botan?)$/;

// Entre «no» y el verbo: «no hay que cambiarlos», «no le vamos a cambiar», «no necesitan cambio».
const AUXILIAR =
  /^(hay|que|le|les|se|lo|la|los|las|te|me|toca|tocan|va|van|vamos|voy|a|necesitan?|hace|falta|es|necesario|quiere|quiso|quisieron|vale|pena|tienen?|debe|deben|para|requieren?|ameritan?|por|ahora|todavia)$/;
const OBJETO = /^(lo|la|los|las)$/;
// «Cambiarlos», «cambiárselas», «revíselo»; y «cambiarle» no, porque ahí la pieza viene después.
const CON_OBJETO = /(?:[aei]r(?:se|me|te)?|[ae](?:me)?)(?:l[oa]s?)$/;
const TERMINA_EN_LA = /^(instal[ao]|templ[ao]|recicl[ao])s?$/;
const SUSTANTIVO = /(cion|sion|ada|ura|ieza|aje)$/;

// Botar, gastar o quemar aceite es la falla, no el trabajo.
const PIERDE = /^(bot(a|ando|o|an)|gast(a|ando|an)|quem(a|ando|an)|consum(e|iendo|en)|fugas?|escapes?|goteos?|gotea|goteando|pierde|perdiendo|tir(a|ando)|riega|regando|huele|olor|falta|falto|baj(o|a|on)|manchas?)$/;

// Lo que explica y no ordena: de ahí en adelante no se buscan piezas desconocidas.
const EXPLICA = /^(porque|pues|cuando|si|aunque|entonces|donde|quien|mientras)$/;
const RAZON = /^(porque|cuando|aunque|mientras|donde)$/;

// Un infinitivo que no está en la lista («encamisar el bloque») es un trabajo que la app no conoce: se dice. Estos no
// son trabajos del carro.
const INFINITIVO = /^\p{L}{2,}[aei]r(?:se)?(?:l[eao]s?)?$/u;
const NO_ES_TRABAJO =
  /^(hacer|dar|echar|pasar|llevar|traer|dejar|quedar|ver|tener|entregar|recoger|salir|esperar|comprar|pedir|conseguir|buscar|llamar|avisar|pagar|cobrar|decir|poder|ser|estar|volver|empezar|terminar|acabar|venir|parar|andar|rodar|manejar|prender|arrancar|apagar|frenar|sonar|chillar|fallar|seguir|necesitar|usar|mandar|enviar|mostrar|explicar|saber|querer|creer|aprovechar|recalentar|vibrar|botar|gastar|durar|ir|taller|lugar|particular|regular|ayer|primer|tercer|cualquier|mujer|similar|familiar|auxiliar|popular|chofer|super|master|inter)(se)?(l[eao]s?)?$/;
const NEUTRA_VERBAL = /^(entreg|recog|recoj|sal(e|en|ga|dria)$|termin|acab|qued|llev|tra(er|igo|e|en)$|demor|hac(er|e|en|emos)|hag(o|a)|dar|doy|dan?$|goteando|gotear|incluy|puede|pueden|debe|va$)/;
const SEPARA = /^(y|e|o|con|mas|pero|ademas|tambien|solo|solamente|unicamente|sino|junto|incluye|incluido|incluida)$/;

const NEUTRAS = new Set(
  (
    'a ante bajo con contra de desde en entre hacia hasta para por segun sin sobre tras al del el la los las un una unos unas y e ni o u ' +
    'que se le les lo me te nos mi su sus tu este esta estos estas ese esa esos esas eso esto aqui aca ahi alla ya no si muy mas menos mucho mucha poco poca ' +
    'bien mal bueno buena buenos buenas nuevo nueva nuevos nuevas original originales generico generica genericos genericas homologado marca calidad primera ' +
    'todo toda todos todas completo completa completos completas cada ambos ambas juego kit par pareja lado lados parte rueda ruedas adelante atras ' +
    'hay toca tocan va van vamos voy vaya vamonos necesita necesitan hace falta hacer hacerle hago haga hagale debe tiene tienen tenga es son esta estan estaba queda quedan quede quedo ser sea fue ' +
    'carro vehiculo auto camioneta campero moto taxi bus camion maquina automovil cliente senor senora senorita don dona doctor doctora dueno duena patron jefe amigo ' +
    'dice dijo quiere pide pidio trajo trae favor gracias listo listos lista entonces pues porque bueno buenas dias tardes noches oiga mire vea ok dale vale eh este pasar pasarle dar darle echar ojo ' +
    'mano obra repuesto repuestos material materiales trabajo servicio arreglo general mantenimiento preventivo garantia abono total precio valor pesos mil ' +
    'yo nosotros valen cobro cobramos cobra cuesta cuestan sale salen saldo ' +
    'ruido ruidos sonido chillido falla fallas problema dano golpe golpeteo vibracion fuga goteo tiempo hoy manana tarde noche hora horas minutos dia semana ' +
    'ahora ahorita ahoritica urgente rapido rapidito pronto posible ' +
    'primero segundo despues luego antes tambien ademas igual igualmente mismo misma solo solamente asi tanto cuando como donde bien mejor aparte incluido incluye junto juntos ' +
    'sensor sensores tornillo tornillos arandela arandelas grasa usado usada viejo vieja viejos viejas modelo placa kilometros kilometraje km viscosidad am pm porciento'
  )
    .split(' ')
    .map(raiz),
);
// Dos de esas son repuestos de verdad cuando van solos después del verbo: «cambiar el sensor».
const SOLO_ACOMPANAN = new Set(['sensor', 'tornillo', 'arandela'].map(raiz));

const una = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);

// ---------- Leer la frase ----------

export function entender(texto, { ahora = new Date() } = {}) {
  const dicho = String(texto ?? '');
  const fs = fichas(dicho);
  const v = (i) => fs[i]?.v ?? '';
  const ocupadas = new Set();
  const ocupar = (lista) => lista.forEach((i) => ocupadas.add(i));

  const conGarantia = leerGarantia(fs, dicho);
  if (conGarantia) ocupar(conGarantia.usadas);
  const entrega = leerEntrega(fs, ahora, dicho, ocupadas);
  if (entrega) ocupar(entrega.usadas);

  const deLatoneria = trozosDeLatoneria(fs, ocupadas);
  const enLatoneria = (i) => deLatoneria.some((l) => i >= l.de && i < l.hasta);

  // --- Qué piezas, qué verbos y qué servicios se nombraron, en orden ---
  let piezas = hallarPiezas(fs, ocupadas)
    .filter((p) => !enLatoneria(p.de))
    .map((p) => ({ ...p, tipo: 'pieza', verbo: null, eje: null, lado: null, cantidad: null, falla: '', no: false }));
  // En «la fuga de aceite de la caja de dirección», el aceite es la falla y la pieza es la caja.
  piezas = piezas.flatMap((p) => {
    if (!esLaFalla(p, fs)) return [p];
    const resto = hallarPiezas(fs, new Set([...ocupadas, ...fs.keys()].filter((i) => ocupadas.has(i) || i <= p.de || i >= p.hasta)));
    return resto.filter((r) => r.pieza && !piezaMecanica(r.pieza).general).map((r) => ({ ...p, ...r }));
  });
  // «A las cuatro llantas»: es dónde, no una pieza.
  const dondes = piezas.filter((p) => p.pieza === 'llantas' && /^(a|en|de)$/.test(v(p.de - (/^(las|la)$/.test(v(p.de - 1)) || fs[p.de - 1]?.n ? (/^(las|la)$/.test(v(p.de - 2)) ? 3 : 2) : 1))));

  const enPieza = new Set(piezas.flatMap((p) => Array.from({ length: p.hasta - p.de }, (_, k) => p.de + k)));
  const verbos = [];
  const servicios = [];
  for (let i = 0; i < fs.length; i++) {
    if (enPieza.has(i) || ocupadas.has(i) || enLatoneria(i) || fs[i].n !== undefined) continue;
    const s = DE_SERVICIO.find(([, regla]) => regla.test(v(i)));
    if (s) {
      servicios.push({ tipo: 'servicio', accion: s[0], de: i, hasta: i + 1 });
      continue;
    }
    if (v(i) === 'mantenimiento') {
      servicios.push({ tipo: 'servicio', accion: 'mantenimiento', de: i, hasta: /^(general|preventivo|completo)$/.test(v(i + 1)) ? i + 2 : i + 1 });
      continue;
    }
    const w = VERBOS.find(([, regla]) => regla.test(v(i)));
    if (!w) {
      if (INFINITIVO.test(v(i)) && !NO_ES_TRABAJO.test(v(i)) && !DE_CARROCERIA.test(v(i))) verbos.push({ tipo: 'verbo', accion: null, raro: true, de: i, hasta: i + 1, objeto: false, no: negado(fs, i), atras: false });
      continue;
    }
    const todo = w[0] === 'revisar' ? hastaTodo(fs, i, enPieza) : 0;
    if (todo) {
      servicios.push({ tipo: 'servicio', accion: 'revision', de: i, hasta: todo });
      continue;
    }
    if (cuentaLaFalla(fs, i, piezas)) continue;
    // «Está cambiado», «bien montado»: cuenta cómo está, no ordena nada.
    if (/^(esta|estan|fue|fueron|estaba)$/.test(v(i - 1)) && /ad[oa]s?$/.test(v(i))) continue;
    let accion = w[0];
    if (accion === 'completar' && /^(ojo|ojito|mirada)$/.test(v(i + 2))) accion = 'revisar';
    verbos.push({ tipo: 'verbo', accion, de: i, hasta: i + 1, objeto: conObjeto(fs, i), no: negado(fs, i), atras: false });
  }
  // Con alineación o balanceo, las llantas, la dirección o el motor dicen de qué, no piden otro trabajo.
  if (servicios.length) {
    piezas = piezas.filter((p) => {
      const antes = [...servicios, ...verbos].filter((x) => x.de < p.de).sort((x, y) => y.de - x.de)[0];
      return !(antes?.tipo === 'servicio' && (piezaMecanica(p.pieza)?.sistema === 'llantas' || piezaMecanica(p.pieza)?.general));
    });
  }
  piezas = piezas.filter((p) => !dondes.includes(p));

  ponerDonde(fs, piezas, dondes, ocupadas);
  aclarar(piezas);
  repartirVerbos(fs, piezas, verbos);
  mirarElEstado(fs, dicho, piezas, verbos, ocupadas);
  propagarElEje(fs, piezas);

  // --- Los renglones ---
  const trabajos = [];
  for (const s of servicios) if (!trabajos.some((t) => t.accion === s.accion)) trabajos.push({ accion: s.accion, pieza: null, opciones: [], eje: null, lado: null, cantidad: null, falla: '', incluye: [], de: s.de, hasta: s.hasta });
  const descartadas = [];
  for (const p of piezas) {
    if (p.no) {
      if (!descartadas.some((d) => d.pieza === p.pieza)) descartadas.push(p);
      continue;
    }
    const pm = piezaMecanica(p.pieza);
    // Un sistema entero sin verbo («le suenan los frenos») es lo que cuenta el cliente. Lo que va con un verbo que la
    // app no conoce sale completo en lo que no entendí.
    if (p.verbo?.raro || (!p.verbo && (pm?.general || p.explica))) continue;
    const renglon = (accion) => ({
      accion: accionPara(accion, pm),
      pieza: p.pieza,
      opciones: p.pieza ? [] : p.opciones,
      eje: p.eje,
      lado: p.lado,
      cantidad: p.cantidad,
      varias: p.varias,
      falla: p.falla,
      incluye: [],
      sugerencia: p.sugerencia || null,
      de: p.de,
      hasta: p.fin || p.hasta,
    });
    if (p.otroVerbo) trabajos.push(renglon(p.otroVerbo.accion));
    trabajos.push(renglon(p.verbo?.accion));
  }
  const solos = verbosSinPieza(fs, verbos, piezas, ocupadas);
  for (const r of solos.revisar) trabajos.push({ accion: 'revisar', pieza: null, opciones: [], eje: null, lado: null, cantidad: null, falla: '', incluye: [], ...r });
  const renglones = juntar(trabajos.sort((x, y) => x.de - y.de)).filter((t) => !descartadas.some((d) => d.pieza === t.pieza && d.pieza && !t.accion));

  const plata = leerPlata(fs, dicho, new Set([...ocupadas, ...enPieza]), renglones, (i) => piezas.some((p) => p.numero === i) || /^(las?|los)$/.test(v(i - 1)));
  const salida = renglones.map((t) => {
    const deLaPieza = pedazo(dicho, fs, [t.pieza || t.opciones.length ? conSuArticulo(fs, t.de) : t.de, t.hasta - 1]);
    const r = {
      accion: t.accion,
      pieza: t.pieza,
      opciones: t.opciones,
      eje: t.eje,
      lado: t.lado,
      cantidad: t.cantidad,
      varias: t.varias,
      incluye: t.incluye,
      falla: t.falla,
      valor: t.valor ?? null,
      sugerencia: t.sugerencia || null,
      dicho: deLaPieza,
    };
    return { ...r, nombre: nombreDelTrabajo(r) };
  });
  // «Revisar el sonido de la puerta» ya quedó como trabajo, con sus palabras: la puerta no es otra cosa por aclarar.
  const conSusPalabras = salida.filter((t) => !t.pieza && !t.opciones.length).map((t) => t.dicho);
  const noEntendi = loQueNoEntendi(fs, dicho, { piezas, verbos, servicios, deLatoneria, ocupadas, plata: plata.usadas, solos: solos.nada }).filter((x) => !conSusPalabras.some((d) => d.includes(x.dicho)));
  const descartado = descartadas
    .filter((d) => !renglones.some((t) => t.pieza === d.pieza && t.eje === d.eje && t.accion))
    .map((d) => ({ pieza: d.pieza, nombre: una(nombreDeLaPieza(d)), dicho: pedazo(dicho, fs, [conSuArticulo(fs, d.de), (d.fin || d.hasta) - 1]) }));

  const garantia = conGarantia?.garantia || null;
  if (!salida.length && !descartado.length && !noEntendi.length && fs.length) {
    // Ningún trabajo. Si dijo el valor o la hora, eso se entendió: queda por aclarar lo demás, si hubo.
    if (plata.valor || plata.abono || entrega || garantia) noEntendi.push(...loQueSobro(fs, dicho, enPieza, new Set([...ocupadas, ...plata.usadas])));
    else noEntendi.push({ dicho: dicho.trim(), parecidas: [], latoneria: false, accion: null });
  }

  const total = plata.valor?.total ?? null;
  return {
    texto: dicho,
    trabajos: salida,
    descartado,
    valor: plata.valor,
    abono: plata.abono,
    entrega,
    garantia,
    dudas: [
      ...renglones.flatMap((t, k) => dudasDelTrabajo({ ...t, dicho: salida[k].dicho }).map((d) => ({ sobre: d.codigo, trabajo: k, ...d }))),
      ...plata.dudas,
      ...dudasDeLaEntrega(entrega),
      ...dudasDeLaGarantia(garantia),
    ],
    noEntendi,
    falta: [...(salida.length ? [] : ['trabajo']), ...(total === null ? ['valor'] : []), ...(entrega ? [] : ['entrega'])],
  };
}

// ---------- Los verbos ----------

// «Cambiarlos», «los cambio», «se la cambio»: habla de una pieza que ya nombró.
function conObjeto(fs, i) {
  const v = fs[i].v;
  if (CON_OBJETO.test(v) && !TERMINA_EN_LA.test(v)) return true;
  // «Llevarlo a sondear», «mandarla a rectificar».
  if (i > 1 && fs[i - 1].v === 'a' && /^(llev|mand|pon)\w*l[oa]s?$/.test(fs[i - 2].v)) return true;
  const antes = fs[i - 1];
  return Boolean(antes && !fs[i].corte && OBJETO.test(antes.v) && !SUSTANTIVO.test(v) && !/r$/.test(v));
}

// «El alternador no carga», «no limpian», «la caja no cambia bien»: cuenta la falla. La orden de no hacerlo se dice de otra
// manera: «no cambiar», «no le cambie», «no se cambian».
function cuentaLaFalla(fs, i, piezas) {
  if (fs[i - 1]?.v !== 'no' || fs[i].corte || !/(?<!ad)an?$/.test(fs[i].v)) return false;
  if (/^(carg|limpi|ajust)/.test(fs[i].v)) return true;
  return piezas.some((p) => p.hasta < i && !fs.slice(p.hasta, i).some((f) => f.corte));
}

function negado(fs, i) {
  for (let k = i - 1; k >= 0 && i - k <= 7; k--) {
    if (/^(no|tampoco|ni)$/.test(fs[k].v)) return true;
    if (fs[k].v === 'sin') return k === i - 1;
    if (!AUXILIAR.test(fs[k].v) || fs[k + 1].corte) return false;
  }
  return false;
}

// «Revisarle todo», «revisión general del carro»: hasta dónde llega, o 0 si lo que sigue es una pieza.
function hastaTodo(fs, i, enPieza) {
  let j = i + 1;
  while (j < fs.length && !fs[j].corte && /^(de|del|al|el|la|este|esta)$/.test(fs[j].v)) j++;
  if (j >= fs.length || fs[j].corte || !/^(tod[oa]|general|complet[oa]|total|carro|vehiculo|camioneta|moto)$/.test(fs[j].v)) return 0;
  j++;
  for (let k = j; k < fs.length && !fs[k].corte && k < j + 6; k++) {
    if (enPieza.has(k)) return 0;
    if (fs[k].v === 'y') break;
  }
  while (j < fs.length && !fs[j].corte && /^(de|del|al|el|la|carro|vehiculo|camioneta|moto)$/.test(fs[j].v)) j++;
  return j;
}

// Los verbos que se quedaron sin pieza. «Revisar por qué no prende» es un trabajo de verdad, y muy común; «cambiar lo que
// haga falta» no dice qué, y va a lo que no se entendió.
function verbosSinPieza(fs, verbos, piezas, ocupadas) {
  const revisar = [];
  const nada = [];
  for (const w of verbos) {
    if (w.no || w.atras || w.raro || piezas.some((p) => p.verbo === w || p.otroVerbo === w)) continue;
    let hasta = w.hasta;
    while (hasta < fs.length && !fs[hasta].corte && !ocupadas.has(hasta) && !verbos.some((o) => o !== w && o.de === hasta)) hasta++;
    const sigue = fs.slice(w.hasta, hasta).map((f) => f.v);
    if (w.accion === 'revisar' && (/^(porque|por que)( |$)/.test(sigue.join(' ')) || sigue.some((v) => /^(ruidos?|falla|sonido|golpe|golpeteo|vibracion|chillido|goteo|fuga)$/.test(v)))) revisar.push({ de: w.hasta, hasta });
    else if (w.accion === 'revisar' && /^(que|si|como|bien)$/.test(sigue[0] || '')) continue;
    else if (!piezas.some((p) => p.de >= w.hasta && p.de < hasta)) nada.push({ verbo: w, hasta });
  }
  return { revisar, nada };
}

export const accionPara = (accion, pieza) => {
  if (accion === 'poner') return pieza?.liquido ? 'completar' : 'cambiar';
  // «Completar» es de líquidos; a lo demás se le entiende que se pone.
  if (accion === 'completar' && pieza && !pieza.liquido) return 'cambiar';
  return accion || null;
};

// A cada pieza, su verbo. Primero los que miran hacia atrás («hay que cambiarlos», «las pastillas se cambian») y después
// los demás, que mandan sobre todo lo que se nombra de ahí en adelante.
function repartirVerbos(fs, piezas, verbos) {
  // ¿Lo que hay entre a y b es puro relleno? Entonces van juntos.
  const seguido = (a, b, regla) => {
    for (let i = a; i < b; i++) if (!regla.test(fs[i].v) && fs[i].n === undefined) return false;
    return true;
  };
  const ENTRE_PIEZA_Y_VERBO = /^(se|le|les|lo|la|los|las|hay|que|toca|tocan|va|van|vamos|voy|a|tambien|ya|todos|todas|esta|estan|mal\w*|danad\w*|gastad\w*|rot[oa]s?|quemad\w*|no|necesitan?|requieren?|de|del|lado|adelante|atras|detras|delanter\w*|traser\w*|izquierd\w*|derech\w*|necesario|es|por|ahora|todavia|ruedas?|llantas?|nuev[oa]s?)$/;
  const ENTRE_PIEZAS = /^(y|e|el|la|los|las|de|del|con|un|una|adelante|atras|detras|delanter\w*|traser\w*|izquierd\w*|derech\w*|lado|nuev[oa]s?)$/;
  for (const w of verbos) {
    const k = piezas.findLastIndex((p) => p.de < w.de);
    if (k < 0) continue;
    const previa = piezas[k];
    if (verbos.some((o) => o !== w && o.de > previa.de && o.de < w.de && !o.atras && o.objeto)) continue;
    const siguiente = piezas.find((p) => p.de > w.de);
    const pegadaAdelante = siguiente && !fs.slice(w.hasta, siguiente.de + 1).some((f) => f.corte) && seguido(w.hasta, siguiente.de, /^(el|la|los|las|le|les|de|del|un|una|unos|unas|su|sus)$/);
    const pegadaAtras = seguido(previa.hasta, w.de, ENTRE_PIEZA_Y_VERBO);
    // «No se cambia, solo se repara»: la segunda es la que vale.
    const enCambio = previa.no && !w.no && !pegadaAdelante && seguido(previa.verbo.hasta, w.de, /^(solo|solamente|unicamente|sino|pero|que|se|y)$/);
    if (!w.objeto && !enCambio && !(pegadaAtras && !pegadaAdelante && !previa.verbo)) continue;
    w.atras = true;
    if (enCambio) previa.no = false;
    // «Desmontar el radiador, limpiarlo»: los dos. «Los discos rectificarlos»: solo ese.
    const deAntes = verbos.find((o) => o.de < previa.de && !o.atras && !o.no && !o.raro && fs.slice(o.hasta, previa.de).every((f) => ARTICULO.test(f.v) || f.v === 'le'));
    const aparte = fs.slice(previa.hasta, w.de + 1).some((f) => f.corte || f.v === 'y');
    if (deAntes && aparte && !w.no && deAntes.accion !== w.accion && deAntes.accion !== 'revisar') previa.otroVerbo = deAntes;
    previa.verbo = w;
    if (w.no) previa.no = true;
    // «El termostato y la bomba están dañados, toca cambiarlos»: los dos, si ningún verbo los venía mandando.
    const manda = verbos.some((o) => o.de < previa.de && !o.atras && !fs.slice(o.de + 1, previa.de + 1).some((f) => f.punto));
    for (let j = k - 1; j >= 0 && !manda; j--) {
      if (piezas[j].verbo || !seguido(piezas[j].hasta, piezas[j + 1].de, ENTRE_PIEZAS)) break;
      piezas[j].verbo = w;
      if (w.no) piezas[j].no = true;
    }
  }
  for (const p of piezas) {
    if (p.verbo) continue;
    const w = verbos.filter((o) => o.de < p.de && !o.atras).pop() || null;
    const cerca = verbos.filter((o) => o.de < p.de).pop();
    // Después de un «hay que cambiarlos», una pieza unida con «y» o «solo» hereda el verbo: «…, solo las pastillas».
    const heredado = cerca?.atras && /^(y|tambien|solo|solamente|unicamente|sino|igual)$/.test(fs[conSuArticulo(fs, p.de) - 1]?.v || '') ? cerca : null;
    let suyo = heredado || w;
    // «…porque los discos las gastaron»: los discos cuentan la razón, no son otro trabajo.
    for (let i = p.de - 1; i >= 0 && !fs[i + 1].corte && !verbos.some((o) => o.de === i); i--) if (RAZON.test(fs[i].v)) p.explica = true;
    if (p.explica) continue;
    if (suyo?.raro && fs.slice(suyo.hasta, p.de + 1).some((f) => f.corte || SEPARA.test(f.v))) suyo = null;
    if (!suyo) continue;
    p.verbo = suyo;
    if (suyo.no && !fs.slice(suyo.de, p.de).some((f, i, t) => /^(solo|solamente|unicamente|sino|pero)$/.test(f.v) && t[i - 1]?.v !== 'no')) p.no = true;
  }
}

// ---------- Las piezas ----------

const conSuArticulo = (fs, de) => {
  let i = de;
  while (i > 0 && !fs[i].corte && (ARTICULO.test(fs[i - 1].v) || (fs[i - 1].n !== undefined && fs[i - 1].n <= 24 && !fs[i - 1].plata))) i--;
  return i;
};

function esLaFalla(p, fs) {
  if (p.pieza === 'exhosto' && /^escapes?$/.test(fs[p.de].v) && fs[p.hasta]?.v === 'de') return true;
  if (!piezaMecanica(p.pieza)?.liquido) return false;
  for (let i = p.de - 1, k = 0; i >= 0 && k < 4; i--, k++) {
    if (PIERDE.test(fs[i].v)) return true;
    if (!/^(de|del|el|un|1|mucho|poco|poquito)$/.test(fs[i].v) || fs[i + 1].corte) return false;
  }
  return false;
}

// Adelante o atrás, izquierda o derecha, y cuántas. Lo de cada pieza se dice casi siempre después («las pastillas de
// adelante»), pero también antes («adelante las pastillas y atrás las bandas»).
function ponerDonde(fs, piezas, dondes, ocupadas) {
  const PASA = /^(y|e|de|del|la|las|el|los|lado|lados|parte|a|en|por|nuev[oa]s?|original(es)?|generic[oa]s?|tod[oa]s?|complet[oa]s?|rueda|ruedas|llantas?|esta|estan|mal[oa]s?|gastad[oa]s?|ambos|ambas|2|4|juego|par)$/;
  const agregar = (p, campo, valor, antes) => {
    if (p[campo] && p[campo] !== valor) p[campo] = 'ambos';
    else p[campo] = valor;
    if (antes) p[campo + 'Antes'] = true;
  };
  for (const p of piezas) {
    // «Las cuatro bujías», «dos rótulas», «un amortiguador».
    let i = p.de - 1;
    if (i >= 0 && !fs[p.de].corte && fs[i].n !== undefined && Number.isInteger(fs[i].n) && fs[i].n <= 24 && !fs[i].grande && !ocupadas.has(i)) {
      if (fs[i].n > 1) {
        p.cantidad = fs[i].n;
        p.varias = true;
      } else p.varias = false;
      p.numero = i;
    }
    // «Las bujías, las cuatro».
    i = p.hasta;
    if (!p.cantidad && fs[i] && /^(las|los)$/.test(fs[i].v) && fs[i + 1]?.n > 1 && fs[i + 1].n <= 24 && !fs[i + 1].grande && (!fs[i + 2] || fs[i + 2].corte || fs[i + 2].v === 'y')) {
      p.cantidad = fs[i + 1].n;
      p.numero = i + 1;
    }
  }
  const aplica = (p) => p && !(piezaMecanica(p.pieza)?.liquido);
  for (let i = 0; i < fs.length; i++) {
    if (ocupadas.has(i) || piezas.some((p) => i >= p.de && i < p.hasta)) continue;
    const w = fs[i].v;
    let campo = DELANTE.test(w) || ATRAS.test(w) ? 'eje' : IZQUIERDO.test(w) || DERECHO.test(w) ? 'lado' : null;
    let valor = DELANTE.test(w) ? 'del' : ATRAS.test(w) ? 'tras' : IZQUIERDO.test(w) ? 'izq' : 'der';
    if (/^(ruedas|llantas)$/.test(w) && fs[i - 1]?.n === 4) [campo, valor] = ['eje', 'ambos'];
    else if (/^lados?$/.test(w) && (/^(ambos|cada)$/.test(fs[i - 1]?.v || '') || fs[i - 1]?.n === 2)) [campo, valor] = ['lado', 'ambos'];
    if (!campo) continue;
    const antes = piezas.filter((p) => p.hasta <= i).pop();
    const despues = piezas.find((p) => p.de > i);
    const seguidaDePieza = despues && !fs.slice(i + 1, despues.de + 1).some((f) => f.corte) && fs.slice(i + 1, despues.de).every((f) => /^(el|la|los|las|un|una|unos|unas|cambiar\w*|poner\w*)$/.test(f.v) || f.n !== undefined);
    const alcanza = antes && fs.slice(antes.hasta, i).every((f) => PASA.test(f.v) || DELANTE.test(f.v) || ATRAS.test(f.v) || IZQUIERDO.test(f.v) || DERECHO.test(f.v));
    const deLaOtra = seguidaDePieza && (!alcanza || antes[campo] || fs[i].corte);
    if (deLaOtra) {
      if (aplica(despues)) agregar(despues, campo, valor, true);
    } else if (alcanza && aplica(antes)) {
      if (antes[campo + 'Antes']) continue;
      agregar(antes, campo, valor);
      antes.fin = i + 1;
    }
  }
  for (const d of dondes) {
    const antes = piezas.filter((p) => p.hasta <= d.de).pop();
    if (antes && fs[d.de - 1]?.n === 4 && aplica(antes)) antes.eje = 'ambos';
  }
  for (const p of piezas) {
    const pm = piezaMecanica(p.pieza);
    if (p.cantidad === 4 && pm?.eje && !p.eje) p.eje = 'ambos';
  }
}

// «Disco» con el clutch es el del clutch; «filtro» con el aceite, el de aceite. Si la frase no lo aclara, se pregunta.
function aclarar(piezas) {
  for (const p of piezas) {
    if (p.pieza) continue;
    const a = AMBIGUAS[p.palabra];
    if (!a) continue;
    const cerca = piezas
      .filter((o) => o !== p && a.cerca?.[o.pieza])
      .sort((x, y) => Math.abs(x.de - p.de) - Math.abs(y.de - p.de))[0];
    // «Aceite y filtros», en plural, ya no es solo el de aceite.
    if (cerca && !(p.palabra === 'filtro' && p.varias)) p.pieza = a.cerca[cerca.pieza];
    else if (a.plural && (p.varias || p.eje)) p.pieza = a.plural;
    else if (a.conEje && (p.eje || p.lado)) p.pieza = a.conEje;
  }
}

// Lo que dijo de cómo está: «los discos están buenos» la saca de la orden; «las pastillas ya no sirven» es la falla.
function mirarElEstado(fs, texto, piezas, verbos, ocupadas) {
  piezas.forEach((p, k) => {
    const hastaDonde = Math.min(fs.length, piezas[k + 1]?.de ?? fs.length, ...verbos.filter((w) => w.de >= p.hasta).map((w) => w.de));
    let i = p.fin || p.hasta;
    // «Los discos no», «pero no los discos», «menos el filtro».
    const antes = conSuArticulo(fs, p.de);
    if (!fs[antes].corte && /^(no|menos|excepto|salvo|ni|tampoco)$/.test(fs[antes - 1]?.v || '')) {
      p.no = true;
      return;
    }
    if (fs[i]?.v === 'no' && (i + 1 >= fs.length || fs[i + 1].corte || /^(solo|pero|y|sino)$/.test(fs[i + 1].v))) {
      p.no = true;
      return;
    }
    const mandada = p.verbo && p.verbo.atras && !p.verbo.no;
    const palabras = [];
    for (; i < hastaDonde && !ocupadas.has(i) && !(palabras.length && fs[i].corte); i++) palabras.push({ i, v: fs[i].v });
    const negada = palabras.some((x) => x.v === 'no');
    const estado = palabras.findIndex((x) => ESTADO.test(x.v));
    if (!negada && !mandada) {
      let j = estado + 1;
      while (estado >= 0 && j < palabras.length && DE_RELLENO.test(palabras[j].v) && !(palabras[j].v === 'bien' && !palabras[j + 1])) j++;
      if ((estado >= 0 && SANO.test(palabras[j]?.v || '')) || palabras.some((x) => AGUANTA.test(x.v))) {
        p.no = true;
        return;
      }
    }
    const empieza = palabras.findIndex((x) => EMPIEZA_LA_FALLA.test(x.v));
    if (empieza >= 0) {
      const lo = palabras.slice(empieza);
      while (lo.length && /^(se|le|les|lo|la|los|las|hay|que|toca|va|vamos|voy|a|y|entonces|por|eso|pero|de|una|1)$/.test(lo[lo.length - 1].v)) lo.pop();
      // «No enfría», «no sube», «no abre»: cualquier cosa que no hace.
      const noHace = lo[0]?.v === 'no' && lo[1] && /[ae]n?$/.test(lo[1].v) && !AUXILIAR.test(lo[1].v);
      if (noHace || FALLA.test(lo.map((x) => x.v).join(' '))) p.falla = pedazo(texto, fs, [lo[0].i, lo[lo.length - 1].i]);
    }
  });
}

// «Pastillas y discos de adelante»: lo de adelante es de las dos si van unidas y con el mismo verbo. Con verbos
// distintos solo se sugiere.
function propagarElEje(fs, piezas) {
  for (let k = piezas.length - 2; k >= 0; k--) {
    const p = piezas[k];
    const q = piezas[k + 1];
    if (!piezaMecanica(p.pieza)?.eje || p.eje || !q.eje || q.ejeAntes || q.eje === 'ambos') continue;
    const unidas = fs.slice(p.hasta, q.de).every((f) => /^(y|e|el|la|los|las|con)$/.test(f.v));
    if (unidas && p.verbo === q.verbo && p.no === q.no) p.eje = q.eje;
    else if (!q.no) p.sugerencia = q.eje;
  }
  // «Las pastillas de adelante y rectificar los discos»: es probable que sean los de adelante, pero se pregunta.
  for (let k = 1; k < piezas.length; k++) {
    const [p, q] = [piezas[k - 1], piezas[k]];
    const [a, b] = [piezaMecanica(p.pieza), piezaMecanica(q.pieza)];
    if (b?.eje && !q.eje && !p.no && /^(del|tras)$/.test(p.eje || '') && a?.sistema === b.sistema) q.sugerencia = q.sugerencia || p.eje;
  }
}

// Una misma pieza dicha dos veces es un renglón; el clutch se come su prensa, su disco y su balinera; y «cambiarle los
// frenos: pastillas y discos» son las pastillas y los discos.
const TRAE = { clutch: ['prensa-clutch', 'disco-clutch', 'balinera-clutch'], 'correa-reparticion': ['tensor'] };
function juntar(trabajos) {
  const salida = [];
  for (const t of trabajos) {
    const igual = t.pieza && salida.find((o) => o.pieza === t.pieza && (o.accion === t.accion || !t.accion || !o.accion) && (o.eje === t.eje || !o.eje || !t.eje) && (o.lado === t.lado || !o.lado || !t.lado));
    if (igual) {
      for (const campo of ['accion', 'eje', 'lado', 'cantidad', 'falla']) igual[campo] = igual[campo] || t[campo];
      continue;
    }
    salida.push(t);
  }
  for (const [grande, chicas] of Object.entries(TRAE)) {
    const g = salida.find((t) => t.pieza === grande && t.accion);
    if (!g) continue;
    for (const c of salida.filter((t) => chicas.includes(t.pieza) && (t.accion === g.accion || !t.accion))) {
      g.incluye.push(c.pieza);
      salida.splice(salida.indexOf(c), 1);
    }
  }
  return salida.filter((t) => {
    const pm = piezaMecanica(t.pieza);
    if (t.pieza && t.accion === 'revisar' && salida.some((o) => o !== t && o.pieza === t.pieza && o.accion && (o.eje === t.eje || !t.eje))) return false;
    return !(pm?.general && t.accion === 'cambiar' && salida.some((o) => o !== t && o.accion && piezaMecanica(o.pieza)?.sistema === pm.sistema));
  });
}

// ---------- Lo que no se entendió ----------

function trozosDeLatoneria(fs, ocupadas) {
  const trozos = [];
  for (let i = 0; i < fs.length; i++) {
    if (ocupadas.has(i) || !LATONERIA.test(fs[i].v)) continue;
    let j = i + 1;
    while (j < fs.length && !fs[j].corte && !ocupadas.has(j) && fs[j].n === undefined && !(fs[j].v === 'y' && VERBOS.some(([, r]) => r.test(fs[j + 1]?.v || '')))) j++;
    trozos.push({ de: i, hasta: j });
    i = j - 1;
  }
  return trozos;
}

const esRara = (f) => f.n === undefined && f.v.length > 1 && !NEUTRAS.has(raiz(f.v)) && !NEUTRA_VERBAL.test(f.v);

// Las piezas que se parecen a esas palabras, para ofrecerlas. Nunca se toma una por su cuenta.
const parecidasA = (fs, cuales) => [...new Set([...buscarPiezas(cuales.map((i) => fs[i].v).join(' '), 3), ...cuales.flatMap((i) => buscarPiezas(fs[i].v, 2))].map((p) => p.id))].slice(0, 4);

// En una frase sin verbo, los pedazos que no son plata, hora ni garantía: «el frumiscio, doscientos mil».
function loQueSobro(fs, texto, enPieza, usadas) {
  const pedazos = [];
  let corta = true;
  fs.forEach((f, i) => {
    if (f.corte || usadas.has(i)) corta = true;
    if (usadas.has(i) || !(enPieza.has(i) || esRara(f))) return;
    if (corta) pedazos.push([]);
    pedazos[pedazos.length - 1].push(i);
    corta = false;
  });
  return pedazos.map((p) => ({ dicho: pedazo(texto, fs, [conSuArticulo(fs, p[0]), p[p.length - 1]]), parecidas: parecidasA(fs, p), latoneria: false, accion: null }));
}

// Lo que un verbo mandó hacer y no es ninguna pieza de la lista («cambiarle el frumiscio»), y los verbos de taller que la
// app no conoce («encamisar el bloque»).
function loQueNoEntendi(fs, texto, { piezas, verbos, servicios, deLatoneria, ocupadas, plata, solos }) {
  const salida = deLatoneria.map((l) => ({ dicho: pedazo(texto, fs, [l.de, l.hasta - 1]), parecidas: [], latoneria: true, accion: null, de: l.de }));
  const verboEn = new Map(verbos.map((w) => [w.de, w]));
  const conocida = (i) => piezas.some((p) => i >= p.de && i < (p.fin || p.hasta)) || servicios.some((s) => i >= s.de && i < s.hasta);
  const fuera = (i) => ocupadas.has(i) || plata.has(i) || deLatoneria.some((l) => i >= l.de && i < l.hasta);
  const rara = (i) => esRara(fs[i]);
  const decir = (de, hasta, buscar, verbo) => {
    const latoneria = buscar.length > 0 && DE_CARROCERIA.test(fs[buscar[0]].v);
    const parecidas = latoneria ? [] : parecidasA(fs, buscar);
    salida.push({ dicho: pedazo(texto, fs, [de, hasta]), parecidas, latoneria, accion: verbo?.accion || null, de });
  };
  let manda = null; // el verbo que manda en este trozo
  let trozo = [];
  const cerrar = () => {
    if (manda?.raro) {
      if (!manda.dicho) decir(manda.de, trozo.length ? trozo[trozo.length - 1] : manda.de, trozo.filter((i) => rara(i) || conocida(i)), manda);
      manda.dicho = true;
      manda = null;
    } else if (manda && trozo.length && !trozo.some(conocida)) {
      const raras = trozo.filter(rara);
      const solas = raras.length ? raras : trozo.filter((i) => SOLO_ACOMPANAN.has(raiz(fs[i].v)));
      if (solas.length) decir(trozo[0], solas[solas.length - 1], solas, manda);
    }
    trozo = [];
  };
  for (let i = 0; i < fs.length; i++) {
    const w = verboEn.get(i);
    if (fs[i].corte || w || fuera(i) || SEPARA.test(fs[i].v) || EXPLICA.test(fs[i].v)) cerrar();
    if (fs[i].punto) manda = null;
    if (w) {
      manda = w.atras || w.no ? null : w;
      continue;
    }
    if (EXPLICA.test(fs[i].v) || (fs[i].v === 'que' && trozo.length)) {
      cerrar();
      manda = null;
      continue;
    }
    if (fuera(i) || SEPARA.test(fs[i].v)) continue;
    trozo.push(i);
  }
  cerrar();
  // «Cambiar lo que haga falta»: el verbo se entendió, pero no dijo qué.
  for (const { verbo, hasta } of solos) {
    if (salida.some((x) => x.de >= verbo.de && x.de < hasta)) continue;
    let fin = hasta - 1;
    while (fin > verbo.de && (SEPARA.test(fs[fin].v) || plata.has(fin))) fin--;
    decir(verbo.de, fin, [], verbo);
  }
  return salida.sort((x, y) => x.de - y.de).map(({ de, ...resto }) => resto);
}

// ---------- Las preguntas ----------

const QUE_SE_LE_HACE = ['cambiar', 'revisar', 'reparar'].map((a) => ({ valor: a, nombre: ACCIONES[a] }));

// Lo que falta saber de un trabajo, en el orden en que se pregunta. `dicho` son sus palabras. La usa también la revisión
// (revision.js), que vuelve a mirar cada vez que algo se contesta: al escoger la pieza puede faltar el lado.
export function dudasDelTrabajo(t) {
  const dudas = [];
  const pm = piezaMecanica(t.pieza);
  const preguntar = (codigo, pregunta, opciones, sugerencia = null) => dudas.push({ codigo, pregunta, opciones, sugerencia });
  if (!pm) {
    if (t.opciones.length) preguntar('pieza', `¿${t.varias ? 'Cuáles' : 'Cuál'} ${soloLaPalabra(t.dicho)}?`, t.opciones.map((id) => ({ valor: id, nombre: una(piezaMecanica(id)[piezaMecanica(id).plural || piezaMecanica(id).juego ? 'varios' : 'uno']) })));
    if (!t.accion) preguntar('accion', `${t.opciones.length ? una(soloLaPalabra(t.dicho)) : '«' + t.dicho + '»'}: ¿qué se ${t.varias ? 'les' : 'le'} hace?`, QUE_SE_LE_HACE);
    return dudas;
  }
  const plural = pm.juego || (t.cantidad ? t.cantidad > 1 : (t.varias ?? Boolean(pm.plural)));
  const f = pm.genero === 'f';
  const nombre = una(nombreDeLaPieza({ ...t, cantidad: null, varias: plural }));
  const art = plural ? (f ? 'las' : 'los') : f ? 'la' : 'el';
  if (!t.accion) preguntar('accion', `${nombre}: ¿qué se ${plural ? 'les' : 'le'} hace?`, QUE_SE_LE_HACE, t.falla ? 'cambiar' : null);
  if (pm.general && t.accion === 'cambiar') {
    const delSistema = PIEZAS_MECANICAS.filter((p) => p.sistema === pm.sistema && !p.general).slice(0, 6);
    // «Cambiarle el motor» también puede ser el motor entero.
    const completo = { valor: pm.id, nombre: `${una(art)} ${plural ? pm.varios : pm.uno} complet${f ? 'a' : 'o'}${plural ? 's' : ''}` };
    preguntar('general', `${nombre}: ¿qué se ${plural ? 'les' : 'le'} cambia?`, [...delSistema.map((p) => ({ valor: p.id, nombre: una(p.plural || p.juego ? p.varios : p.uno) })), completo]);
    return dudas;
  }
  // Para revisar o limpiar no hace falta saber cuáles; para cambiar, sí: de eso depende el repuesto y el valor.
  if (!['cambiar', 'reparar', 'rectificar', null].includes(t.accion)) return dudas;
  if (pm.eje && !t.eje) preguntar('eje', `${nombre}: ¿${art} de adelante o ${art} de atrás?`, [{ valor: 'del', nombre: 'Adelante' }, { valor: 'tras', nombre: 'Atrás' }, { valor: 'ambos', nombre: 'Adelante y atrás' }], t.sugerencia);
  if (pm.lado && !plural && !t.lado) preguntar('lado', `${nombre}: ¿${art} ${f ? 'izquierda' : 'izquierdo'} o ${art} ${f ? 'derecha' : 'derecho'}?`, [{ valor: 'izq', nombre: 'Del conductor' }, { valor: 'der', nombre: 'Del pasajero' }, { valor: 'ambos', nombre: 'Los dos lados' }]);
  return dudas;
}

const soloLaPalabra = (dicho) => dicho.split(/\s+/).filter((p) => !ARTICULO.test(p.toLowerCase()) && !/^\d+$/.test(p) && !/^una?$/i.test(p)).join(' ');

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
function cuandoCorto(d) {
  const h = d.getHours();
  const doce = h % 12 || 12;
  return `${DIAS[d.getDay()]} ${d.getDate()}, ${doce}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

export function dudasDeLaEntrega(e) {
  if (!e) return [];
  const duda = (codigo, pregunta, opciones = []) => [{ sobre: 'entrega', codigo, pregunta, opciones }];
  if (!e.cuando && e.opciones.length) {
    const nombre = (d) => (e.conHora ? cuandoCorto(d) : `${DIAS[d.getDay()]} ${d.getDate()}`);
    return duda('cual', `Dijiste «${e.dicho}»: ¿para cuándo queda?`, e.opciones.map((d) => ({ valor: d.toISOString(), nombre: nombre(d) })));
  }
  if (e.sinDia) return duda('sin-dia', `Dijiste «${e.dicho}»: ¿qué día queda?`);
  if (!e.cuando || !e.conHora) return duda('sin-hora', `Dijiste «${e.dicho}»: ¿a qué hora se lo prometes?`);
  if (e.calculada) return duda('calculada', `Dijiste «${e.dicho}»: ¿se lo prometes para el ${cuandoCorto(e.cuando)}?`, [{ valor: e.cuando.toISOString(), nombre: cuandoCorto(e.cuando) }]);
  return [];
}

function dudasDeLaGarantia(garantia) {
  if (!garantia?.ninguna) return [];
  return [{
    sobre: 'garantia',
    codigo: 'sin-garantia',
    pregunta: 'Sin garantía solo vale si el cliente lo acepta por escrito; si no, la ley le da tres meses (Ley 1480, artículo 8). ¿Se la dejas en tres meses?',
    opciones: [{ valor: 3, nombre: 'Tres meses' }, { valor: 0, nombre: 'Sin garantía, que él lo acepte' }],
  }];
}

export { SERVICIOS, SISTEMAS };
