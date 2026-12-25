// De una frase dictada a fichas: palabras sin tildes, números ya leídos y dónde estaba cada cosa en lo que se dijo.
//
// Es el primer paso para entender lo que el mecánico dicta (entender.js). Los números van aquí porque el dictado los
// escribe de muchas maneras: el iPhone pone «280.000», otro teclado «280 mil», y a veces salen en palabras, «doscientos
// ochenta mil». Y porque en el taller se dicen de otra: «un millón doscientos» es 1.200.000, no 1.000.200.
//
// Sin DOM y sin dependencias: se prueba en Node (pruebas/mecanica-numeros.test.js).

const sinTildes = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Para comparar textos: minúsculas, sin tildes ni signos, un solo espacio.
export function normalizar(texto) {
  return sinTildes(String(texto ?? '')).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

// La raíz de una palabra ya normalizada: la misma para el singular y el plural («soporte» y «soportes», «lápiz» y
// «lápices»). No es gramática: solo sirve para comparar palabras entre sí.
export function raiz(palabra) {
  let p = palabra;
  if (p.length > 3 && p.endsWith('s')) p = p.slice(0, -1);
  if (p.length > 3 && p.endsWith('e')) p = p.slice(0, -1);
  if (p.length === 3 && p.endsWith('e')) p = p.slice(0, -1);
  return p.endsWith('z') ? p.slice(0, -1) + 'c' : p;
}

// ---------- Los números en palabras ----------

const UNIDADES = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9 };
const HASTA_VEINTINUEVE = {
  diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19,
  veinte: 20, veintiun: 21, veintiuno: 21, veintiuna: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25,
  veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29,
};
const DECENAS = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
const CENTENAS = {
  cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600,
  setecientos: 700, ochocientos: 800, novecientos: 900,
};
for (const [c, n] of Object.entries(CENTENAS)) if (c.endsWith('os')) CENTENAS[c.slice(0, -2) + 'as'] = n;

const ES_MILLON = { millon: 1, millones: 1, palo: 1, palos: 1 };
// «Doscientas lucas» son doscientos mil pesos.
const ES_LUCA = { luca: 1, lucas: 1, barra: 1, barras: 1 };

// ---------- Partir la frase ----------

// En este orden: lo que parece un número y no lo es (la viscosidad del aceite, una hora) va antes que los números.
const TROZOS = /(?<visco>\d{1,2}\s?w\s?-?\s?\d{2}(?!\d))|(?<hora>\d{1,2}:\d{2})|(?<ampm>[ap]\.?\s?m(?!\p{L})\.?)|(?<num>(?:\$\s?)?\d+(?:[.,'’]\d+)*)|(?<por>%)|(?<pal>\p{L}+)|(?<punto>[.;!?\n]+)|(?<coma>[,:()¡¿–—-])/giu;

// «Pa las cinco», «pal viernes».
const COMO_SE_DICE = { pa: 'para', pal: 'para' };

function valorEscrito(crudo) {
  const t = crudo.replace(/[$\s]/g, '');
  if (/^\d{1,3}(?:[.,'’]\d{3})+$/.test(t)) return { n: Number(t.replace(/\D/g, '')), miles: true };
  if (/^\d+[.,]\d+$/.test(t)) return { n: Number(t.replace(',', '.')), decimal: true };
  return /^\d+$/.test(t) ? { n: Number(t), miles: t.length > 3 } : null;
}

function partir(texto) {
  const trozos = [];
  let corte = false;
  let punto = false;
  for (const m of texto.matchAll(TROZOS)) {
    const g = m.groups;
    if (g.punto || g.coma) {
      corte = trozos.length > 0;
      punto = punto || (corte && Boolean(g.punto));
      continue;
    }
    const t = { a: m.index, b: m.index + m[0].length, corte, punto };
    if (g.visco) t.v = 'viscosidad';
    else if (g.hora) t.v = g.hora;
    else if (g.ampm) t.v = sinTildes(g.ampm)[0] + 'm';
    else if (g.por) t.v = 'porciento';
    else if (g.num) {
      const leido = valorEscrito(g.num);
      if (!leido) continue;
      const [penultimo, ultimo] = trozos.slice(-2).map((x) => x.v);
      // «A las 9.000»: el dictado le pegó un mil a la hora.
      if (leido.miles && leido.n % 1000 === 0 && leido.n <= 12000 && !corte && /^las?$/.test(ultimo) && /^(a|para)$/.test(penultimo)) Object.assign(leido, { n: leido.n / 1000, miles: false });
      Object.assign(t, leido, { v: String(leido.n), escrito: true, plata: g.num.includes('$') });
    } else t.v = COMO_SE_DICE[sinTildes(g.pal)] || sinTildes(g.pal);
    // «De lanteras», «a tras»: el dictado las parte en dos.
    const antes = trozos[trozos.length - 1];
    if (antes && !corte && /^(de|a)$/.test(antes.v) && /^(lanter[oa]s?|lante|tras)$/.test(t.v)) {
      Object.assign(antes, { v: antes.v + t.v, b: t.b });
      continue;
    }
    trozos.push(t);
    corte = false;
    punto = false;
  }
  return trozos;
}

// Un grupo menor de mil a partir de la ficha i: «doscientos ochenta», «treinta y dos», «280». Devuelve null si ahí no
// hay número. Una coma en la mitad lo corta: «vale doscientos, cuatro bujías» son dos números.
function grupo(t, i) {
  const pegada = (j) => j < t.length && (j === i || !t[j].corte);
  if (!t[i]) return null;
  if (t[i].escrito) return { n: t[i].n, fin: i + 1, escrito: true, miles: t[i].miles, decimal: t[i].decimal };
  let j = i;
  let n = 0;
  if (CENTENAS[t[j].v]) n += CENTENAS[t[j++].v];
  if (pegada(j) && DECENAS[t[j].v]) {
    n += DECENAS[t[j++].v];
    if (pegada(j) && t[j].v === 'y' && pegada(j + 1) && UNIDADES[t[j + 1].v]) {
      n += UNIDADES[t[j + 1].v];
      j += 2;
    }
  } else if (pegada(j) && HASTA_VEINTINUEVE[t[j].v]) {
    const veinte = t[j].v === 'veinte';
    n += HASTA_VEINTINUEVE[t[j++].v];
    if (veinte && pegada(j) && t[j].v === 'y' && pegada(j + 1) && UNIDADES[t[j + 1].v]) {
      n += UNIDADES[t[j + 1].v];
      j += 2;
    }
  } else if (pegada(j) && UNIDADES[t[j].v]) n += UNIDADES[t[j++].v];
  return n ? { n, fin: j } : null;
}

// Lo que sigue después de «millón»: «doscientos mil», «doscientos» (que también son miles), «y medio» o nada.
function despuesDelMillon(t, i) {
  const pegada = (j) => j < t.length && !t[j].corte;
  if (pegada(i) && t[i].v === 'y' && pegada(i + 1) && t[i + 1].v === 'medio') return { n: 500000, fin: i + 2 };
  const g = pegada(i) ? grupo(t, i) : null;
  if (!g || g.decimal) return { n: 0, fin: i };
  if (g.miles) return g.n < 1e6 ? { n: g.n, fin: g.fin } : { n: 0, fin: i };
  if (g.n >= 1000) return { n: 0, fin: i };
  if (pegada(g.fin) && (t[g.fin].v === 'mil' || ES_LUCA[t[g.fin].v])) return { n: g.n * 1000, fin: g.fin + 1 };
  return { n: g.n * 1000, fin: g.fin };
}

function numero(t, i) {
  const pegada = (j) => j < t.length && !t[j].corte;
  if (t[i].v === 'medio' && pegada(i + 1) && ES_MILLON[t[i + 1].v]) return { n: 500000, fin: i + 2, grande: true };
  if (t[i].v === 'millon') {
    const resto = despuesDelMillon(t, i + 1);
    return { n: 1e6 + resto.n, fin: resto.fin, grande: true };
  }
  const g = t[i].v === 'mil' ? { n: 1, fin: i } : grupo(t, i);
  if (!g) return null;
  const j = g.fin;
  if (pegada(j) && ES_MILLON[t[j].v] && g.n < 1000) {
    const resto = despuesDelMillon(t, j + 1);
    return { n: Math.round(g.n * 1e6) + resto.n, fin: resto.fin, grande: true };
  }
  if ((j === i || pegada(j)) && t[j] && t[j].v === 'mil' && g.n < 1000) {
    // «Dos mil quince»: lo que sigue se suma, si no es ya el principio de otro número de miles. Un resto chiquito solo
    // se suma a un año: en «ciento cincuenta mil una hora», la hora es aparte.
    const s = pegada(j + 1) && !t[j + 1].escrito ? grupo(t, j + 1) : null;
    const otro = s && pegada(s.fin) && (t[s.fin].v === 'mil' || ES_MILLON[t[s.fin].v]);
    if (s && !otro && (s.n >= 100 || g.n <= 2)) return { n: g.n * 1000 + s.n, fin: s.fin, grande: true };
    return { n: g.n * 1000, fin: j + 1, grande: true };
  }
  if (pegada(j) && ES_LUCA[t[j].v] && g.n < 1000) return { n: g.n * 1000, fin: j + 1, grande: true, plata: true };
  // «280 000», con espacio.
  if (g.escrito && !g.miles && !g.decimal && g.n < 1000 && pegada(j) && t[j].escrito && t[j].b - t[j].a === 3 && t[j].n === 0) {
    return { n: g.n * 1000, fin: j + 1, grande: true };
  }
  return { n: g.n, fin: j, grande: Boolean(g.miles), decimal: g.decimal };
}

// Las fichas de una frase. Cada una trae:
//   v      la palabra sin tildes, o el número en cifras («280000»), o «5:30», «am», «pm», «viscosidad»
//   n      el número, solo si es un número suelto (una hora como «5:30» no lo es)
//   grande true si los miles se dijeron o se escribieron: «280 mil» sí, «280» no
//   plata  true si se dijo o se escribió que son pesos
//   a, b   dónde empieza y dónde termina en el texto original
//   corte  true si antes había una coma o un punto; punto: true si era un punto
export function fichas(texto) {
  const t = partir(String(texto ?? ''));
  const salida = [];
  for (let i = 0; i < t.length; ) {
    const leido = numero(t, i);
    if (!leido) {
      const { v, a, b, corte, punto } = t[i];
      salida.push({ v, a, b, corte, punto });
      i++;
      continue;
    }
    const plata = Boolean(leido.plata || t.slice(i, leido.fin).some((x) => x.plata) || (t[leido.fin] && /^pesos?$/.test(t[leido.fin].v) && !t[leido.fin].corte));
    salida.push({
      v: String(leido.n),
      n: leido.n,
      grande: Boolean(leido.grande),
      plata,
      articulo: leido.fin === i + 1 && /^una?$/.test(t[i].v),
      a: t[i].a,
      b: t[leido.fin - 1].b,
      corte: t[i].corte,
      punto: t[i].punto,
    });
    i = leido.fin;
  }
  return salida;
}

// ---------- Buscar reglas en la frase ----------

// Todas las veces que una regla (una expresión sobre las fichas unidas con espacios) aparece en la frase, con las fichas
// que ocupa. Las que pisan una ficha ya ocupada no cuentan.
export function hallar(fs, reglas, ocupadas = new Set()) {
  const linea = fs.map((f) => f.v).join(' ');
  const desde = [];
  let p = 0;
  for (const f of fs) {
    desde.push(p);
    p += f.v.length + 1;
  }
  const hallados = [];
  for (const [orden, { regla, ...resto }] of reglas.entries()) {
    for (const m of linea.matchAll(regla)) {
      const de = desde.indexOf(m.index);
      let hasta = de;
      while (hasta < fs.length && desde[hasta] < m.index + m[0].length) hasta++;
      const usadas = [];
      for (let i = de; i < hasta; i++) usadas.push(i);
      if (de < 0 || usadas.some((i) => ocupadas.has(i))) continue;
      hallados.push({ g: m.groups || {}, de, hasta, usadas, orden, ...resto });
    }
  }
  // De dos que se pisan, la más larga; y si empatan, la regla que va primero.
  hallados.sort((x, y) => y.usadas.length - x.usadas.length || x.orden - y.orden);
  const libres = [];
  for (const h of hallados) if (!libres.some((l) => h.de < l.hasta && l.de < h.hasta)) libres.push(h);
  return libres.sort((x, y) => x.de - y.de);
}

// Lo que se dijo, tal cual, de la primera a la última de esas fichas. Si están salteadas («mañana, cuando pueda, a las
// diez») va también lo de la mitad.
export function pedazo(texto, fs, usadas) {
  if (!usadas.length) return '';
  return texto.slice(fs[usadas[0]].a, fs[usadas[usadas.length - 1]].b).trim();
}
