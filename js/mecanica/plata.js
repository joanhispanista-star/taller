// La plata y la garantía de lo dictado: cuánto vale, cuánto es mano de obra y cuánto repuestos, cuánto dejaron de abono.
//
// En un taller el valor se dice corto: «vale doscientos ochenta» son $ 280.000, y «dos ochenta» también. La app lo
// entiende así, pero lo pregunta: el número que lee el cliente lo confirma el mecánico. Y no todo número es plata: hay
// kilómetros, modelos, celulares, «cuatro bujías», «motor 1.600».
//
// Sin DOM: pruebas/mecanica-plata.test.js.
import { hallar, pedazo } from './palabras.js';
import { pesos } from '../tablero.js';

// ---------- La garantía ----------

const TIEMPO = '(?<n>\\d{1,3}) (?<unidad>mes(?:es)?|dias?|anos?)';
const KM = '(?<km>\\d{3,6}) (?:kilometros?|km|kms)';
const g = (texto) => ({ regla: new RegExp('(?<= |^)' + texto + '(?= |$)', 'gu') });
const GARANTIAS = [
  g('garantia (?:de |por |es de |son |es por )*' + TIEMPO + '(?: (?:o|y) (?:de )?' + KM + ')?'),
  g('garantia (?:de |por |es de |son )*' + KM + '(?: (?:o|y) (?:de )?' + TIEMPO + ')?'),
  g(TIEMPO + '(?: (?:o|y) ' + KM + ')? de garantia'),
  g(KM + '(?: (?:o|y) ' + TIEMPO + ')? de garantia'),
  { ...g('(?:sin (?:ninguna |dar(?:le)? )?|no (?:tiene|lleva|hay|doy|damos|da|le doy|le damos) )garantia'), ninguna: true },
];

export function leerGarantia(fs, texto, ocupadas = new Set()) {
  const [h] = hallar(fs, GARANTIAS, ocupadas);
  if (!h) return null;
  const n = Number(h.g.n) || null;
  const unidad = h.g.unidad || '';
  return {
    garantia: {
      meses: unidad.startsWith('mes') ? n : unidad.startsWith('ano') ? n * 12 : null,
      dias: unidad.startsWith('dia') ? n : null,
      km: Number(h.g.km) || null,
      ninguna: Boolean(h.ninguna),
      dicho: pedazo(texto, fs, h.usadas),
    },
    usadas: h.usadas,
  };
}

// ---------- Qué números son plata ----------

// Lo que se mide o se cuenta: el número de adelante no es plata.
const SE_MIDE =
  /^(km|kms|kilometros?|kilometraje|millas?|anos?|mes(es)?|dias?|horas?|minutos?|valvulas?|cilindros?|puertas?|porciento|pulgadas?|litros?|cuartos?|galon(es)?|amperios?|voltios?|psi|libras?|cc|mm|cm|milimetros|centimetros|ruedas?|llantas?|lados?|veces|vez|cambios|velocidades|pasajeros|tuercas?|pernos?|tornillos?)$/;
// «Motor 1.600», «modelo 2014»: justo antes del número. Y un celular, aunque haya un «es» o un «del cliente» en la mitad.
const NO_ES_PLATA = /^(modelo|ano|placa|motor|version|referencia|serie|chasis)$/;
const DE_KILOMETROS = /^(kilometraje|lleva|tiene)$/;
const DE_TELEFONO = /^(celular|telefono|cel|whatsapp|numero|nequi|cedula|nit)$/;
// Antes de un número corto, dice que es plata.
const PLATA_FUERTE = /^(vale|valen|valdria|cuestan?|costaria|cobr(o|a|amos|arle|ando)|son|serian?|salen?|saldria|total|precio|valor|presupuesto|cotiz(o|e|acion)|abon(o|a|aron|e)|dej(o|a|aron)|obra|repuestos?)$/;
const PLATA_SUAVE = /^(en|por|a|quedan?|quedaria|como|unos)$/;
const CORRIGE = /^(no|perdon|digo|dicho|corrijo|mentiras?|espere|espera)$/;
const ENTRE_CORRECCION = /^(no|perdon|digo|dicho|corrijo|mentiras?|espere|espera|mejor|osea|o|sea|son|vale|que|es|a|en|queda)$/;

const pegada = (fs, i) => i < fs.length && i > 0 && !fs[i].corte;

// «Noventa de mano de obra», «doscientos ochenta con todo»: lo que sigue dice que es plata aunque no se diga «mil». La mano de
// obra va pegada, porque después de una coma ya es de otro número («280, mano de obra 90»); «con todo» aguanta la coma.
const PARTE_PEGADA = /^(de |en |por |para )?(la |los |el )?(mano de obra|repuestos?|materiales|abono|anticipo|adelanto)( |$)/;
const DE_TODO = /^(con todo|en total|por todo|todo)( |$)/;
function diceQueEsPlata(fs, i) {
  const sigue = (cabe) => {
    const palabras = [];
    for (let k = i + 1; k < fs.length && palabras.length < 6 && cabe(fs[k]); k++) palabras.push(fs[k].v);
    return palabras.join(' ');
  };
  return PARTE_PEGADA.test(sigue((f) => !f.corte)) || DE_TODO.test(sigue((f) => !f.punto));
}

// Devuelve los que son plata (`montos`) y los que podrían ser y nadie lo dijo (`sueltos`).
function laPlata(fs, ocupadas, esPieza) {
  const montos = [];
  const sueltos = [];
  let telefono = false;
  for (let i = 0; i < fs.length; i++) {
    const f = fs[i];
    if (f.n === undefined || ocupadas.has(i)) {
      telefono = false;
      continue;
    }
    // Los números de un celular van seguidos: «310 555 1234».
    if (telefono && !f.plata) continue;
    telefono = false;
    if (f.articulo || !Number.isInteger(f.n)) continue;
    const anterior = (k) => (i - k >= 0 ? fs[i - k].v : '');
    if (!f.plata && !f.corte && ((f.n < 10000 && NO_ES_PLATA.test(anterior(1))) || DE_KILOMETROS.test(anterior(1)))) continue;
    if (!f.plata && [1, 2, 3, 4].some((k) => DE_TELEFONO.test(anterior(k)) && !fs.slice(i - k + 1, i).some((x) => /^(vale|cobro|total|precio|valor)$/.test(x.v)))) {
      telefono = true;
      continue;
    }
    if (f.n >= 1e9) continue;
    const sigue = fs[i + 1];
    if (!f.plata && sigue && !sigue.corte && SE_MIDE.test(sigue.v)) continue;
    if (!f.plata && f.n <= 24 && esPieza(i)) continue;
    const fuerte = PLATA_FUERTE.test(anterior(1)) || (PLATA_SUAVE.test(anterior(1)) && PLATA_FUERTE.test(anterior(2)));
    const suave = fuerte || PLATA_SUAVE.test(anterior(1));
    // «Dos ochenta», «tres cincuenta»: doscientos ochenta, trescientos cincuenta.
    if (f.n >= 1 && f.n <= 9 && !f.grande && pegada(fs, i + 1) && sigue?.n !== undefined && !ocupadas.has(i + 1) && (suave || diceQueEsPlata(fs, i + 1))) {
      if (sigue.n >= 10 && sigue.n <= 99 && !sigue.grande) {
        montos.push({ n: (f.n * 100 + sigue.n) * 1000, de: i, hasta: i + 2, corto: true });
        i++;
        continue;
      }
      if (sigue.grande && sigue.n >= 10000 && sigue.n <= 99000 && sigue.n % 1000 === 0) {
        montos.push({ n: f.n * 100000 + sigue.n, de: i, hasta: i + 2, corto: true });
        i++;
        continue;
      }
    }
    const deAno = f.n >= 1950 && f.n <= 2035;
    if (f.plata || (f.n >= 10000 && f.grande) || f.n >= 100000) montos.push({ n: f.n, de: i, hasta: i + 1, corto: false });
    else if (f.n >= 20 && f.n < 10000 && (diceQueEsPlata(fs, i) || (suave && !(deAno && !fuerte)))) montos.push({ n: f.n * 1000, de: i, hasta: i + 1, corto: true });
    // Un número redondo y suelto, «cambiar pastillas 280»: puede ser. Un Mazda 323 o un Peugeot 206, no.
    else if (f.n >= 50 && f.n < 1000 && f.n % 10 === 0) sueltos.push({ n: f.n * 1000, de: i, hasta: i + 1, corto: true });
    // «Un millón doscientos», que el dictado escribe «1.200».
    else if (f.n >= 1000 && f.n < 10000 && f.n % 50 === 0 && !deAno) sueltos.push({ n: f.n * 1000, de: i, hasta: i + 1, corto: true });
  }
  return { montos, sueltos };
}

// ---------- De qué es cada valor ----------

const DEL_SALDO = /^(quedan?|quedaria|faltan?|falta|restan?|debe|deben|debiendo|saldo)$/;

function etiquetas(fs, montos, ocupadas) {
  const v = (i) => fs[i]?.v || '';
  const halladas = [];
  const ARTICULO = /^(el|la|los|las|de)$/;
  const obraEn = (i) => v(i) === 'mano' && v(i + 1) === 'de' && v(i + 2) === 'obra';
  // «90 mil de mano de obra y repuestos 190 mil»: con un número a cada lado, cada palabra es del suyo.
  const entreNumeros = (de, hasta) => {
    const antes = ARTICULO.test(v(de - 1)) ? de - 2 : de - 1;
    const despues = /^(son|vale|valen|a|en)$/.test(v(hasta)) ? hasta + 1 : hasta;
    return fs[antes]?.n !== undefined && !fs.slice(antes + 1, de + 1).some((f) => f.corte) && fs[despues]?.n !== undefined;
  };
  for (let i = 0; i < fs.length; i++) {
    // «Mano de obra y repuestos, trescientos mil», o al revés: un solo valor por todo.
    const primera = obraEn(i) ? 3 : /^repuestos?$/.test(v(i)) ? 1 : 0;
    if (primera && v(i + primera) === 'y') {
      const j = i + primera + (ARTICULO.test(v(i + primera + 1)) ? 2 : 1);
      const hasta = primera === 3 ? (/^repuestos?$/.test(v(j)) ? j + 1 : 0) : obraEn(j) ? j + 3 : 0;
      if (hasta && !entreNumeros(i, hasta)) {
        halladas.push({ de: i, hasta, que: 'total' });
        i = hasta - 1;
        continue;
      }
    }
    if (obraEn(i)) {
      halladas.push({ de: i, hasta: i + 3, que: 'manoDeObra' });
      i += 2;
    } else if (/^(repuestos?|materiales)$/.test(v(i))) {
      // «Seiscientos mil con repuestos» es el valor de todo.
      if (!/^(con|incluye|incluidos?|incluyendo|y)$/.test(v(i - 1)) && !/^(con|incluye|incluidos?)$/.test(v(i - 2))) halladas.push({ de: i, hasta: i + 1, que: 'repuestos' });
      else if (v(i - 1) === 'y') halladas.push({ de: i, hasta: i + 1, que: 'repuestos' });
    } else if (/^(total|todo)$/.test(v(i))) halladas.push({ de: i, hasta: i + 1, que: 'total' });
    else if (/^(abon(o|a|aron|e|ar|ado)|adelant(o|aron|ado)|anticipo|dej(o|a|aron)|separo)$/.test(v(i))) halladas.push({ de: i, hasta: i + 1, que: 'abono' });
  }
  // Lo que queda después de un abono es el saldo: «quedan ciento ochenta». Sin abono, «queda en trescientos» es el precio; y «queda
  // para las cinco» es la hora, así que la palabra tiene que ir pegada a su valor.
  if (halladas.some((h) => h.que === 'abono')) {
    const pegadaA = (i, m) => (m.de > i ? m.de - i <= 4 && !fs.slice(i + 1, m.de + 1).some((f) => f.corte) : i - m.hasta <= 1 && !fs.slice(m.hasta, i + 1).some((f) => f.corte));
    const esLaHora = (i) => ocupadas.has(i + 1) || /^(en|para|list[oa]s?|hoy|manana)$/.test(v(i + 1));
    for (let i = 0; i < fs.length; i++) if (DEL_SALDO.test(v(i)) && !esLaHora(i) && montos.some((m) => pegadaA(i, m))) halladas.push({ de: i, hasta: i + 1, que: 'saldo' });
    halladas.sort((a, b) => a.de - b.de);
  }
  return halladas;
}

// A qué distancia queda una etiqueta de un valor, o Infinity si en la mitad hay otro valor.
function lejos(fs, etiqueta, monto, montos) {
  const [a, b] = etiqueta.de < monto.de ? [etiqueta.hasta, monto.de] : [monto.hasta, etiqueta.de];
  if (montos.some((m) => m !== monto && m.de >= a && m.de < b)) return Infinity;
  let costo = b - a;
  for (let i = a; i <= Math.min(b, fs.length - 1); i++) {
    if (fs[i].corte) costo += fs[i].punto ? 6 : 3;
    if (i < b && fs[i].v === 'y') costo += 2;
  }
  return costo > 7 ? Infinity : costo;
}

// Reparte las etiquetas entre los valores buscando el reparto que menos se estira. Son tan pocos que se prueban todos.
function repartir(fs, montos, rotulos) {
  let mejor = { costo: Infinity, de: [] };
  const probar = (i, costo, de) => {
    if (costo >= mejor.costo) return;
    if (i === rotulos.length) {
      const sinRotulo = montos.filter((_, m) => !de.some((x) => x === m)).length;
      if (costo + sinRotulo < mejor.costo) mejor = { costo: costo + sinRotulo, de };
      return;
    }
    probar(i + 1, costo + 2.5, [...de, -1]);
    montos.forEach((m, j) => {
      const c = lejos(fs, rotulos[i], m, montos);
      const choca = de.some((x, k) => x === j && rotulos[k].que !== rotulos[i].que);
      if (c < Infinity && !choca) probar(i + 1, costo + c, [...de, j]);
    });
  };
  probar(0, 0, []);
  mejor.de.forEach((m, i) => {
    if (m >= 0) Object.assign(montos[m], { que: rotulos[i].que, rotulo: rotulos[i] });
  });
}

const MUY_ALTO = 30000000;

// Lee la plata. `trabajos` son los renglones ya hallados, en orden, con `de` (dónde empezó cada uno): sirven para saber
// de cuál es cada valor cuando se dicta uno por trabajo.
export function leerPlata(fs, texto, ocupadas, trabajos, esPieza = () => false) {
  let { montos, sueltos: quedan } = laPlata(fs, ocupadas, esPieza);
  const dudas = [];
  const usadas = new Set();
  if (!montos.length) [montos, quedan] = [quedan, []];
  if (!montos.length) return { valor: null, abono: null, dudas, usadas };
  const rotulos = etiquetas(fs, montos.concat(quedan), ocupadas);
  repartir(fs, montos, rotulos);
  // «280, y la mano de obra noventa mil»: si todo lo que se dijo completo es una parte o el abono, el número suelto es el valor.
  // Sin esto el valor quedaba en $ 90.000 y nadie avisaba.
  if (quedan.length && montos.every((m) => m.que && m.que !== 'total')) {
    montos = [...montos, ...quedan].sort((a, b) => a.de - b.de);
    quedan = [];
    for (const m of montos) {
      delete m.que;
      delete m.rotulo;
    }
    repartir(fs, montos, rotulos);
  }
  for (const m of montos) for (let i = m.de; i < m.hasta; i++) usadas.add(i);
  const dicho = (m) => pedazo(texto, fs, [m.de, m.hasta - 1]);
  // `campo`: qué se pone con lo que conteste. Casi siempre es el valor de todo, pero «mano de obra noventa, no, ochenta» no.
  const duda = (codigo, pregunta, opciones = [], campo = 'total') => dudas.push({ sobre: 'valor', codigo, campo, pregunta, opciones });
  const opcion = (n) => ({ valor: n, nombre: pesos(n) });

  // «Vale doscientos, no, doscientos ochenta mil».
  const corregidos = new Set();
  for (let k = 1; k < montos.length; k++) {
    const a = montos[k - 1];
    const b = montos[k];
    const entre = fs.slice(a.hasta, b.de).map((f) => f.v);
    if (a.que && b.que && a.que !== b.que) continue;
    if (entre.length && entre.length <= 5 && entre.some((v) => CORRIGE.test(v)) && entre.every((v) => ENTRE_CORRECCION.test(v))) {
      corregidos.add(a);
      b.que = b.que || a.que;
      b.antes = a.n;
    }
  }
  const vivos = montos.filter((m) => !corregidos.has(m));
  const de = (que) => vivos.find((m) => m.que === que);
  const abono = de('abono') || null;
  // «Dejó el carro» no es un abono: si ningún valor lo es, tampoco hay saldo.
  if (!abono) for (const m of vivos) if (m.que === 'saldo') delete m.que;
  const sueltos = vivos.filter((m) => !m.que);
  // «Dejó cien de abono»: las dos palabras dicen lo mismo, y ninguna queda como «no entendí».
  const saldo = (abono && de('saldo')) || null;
  for (const r of rotulos) if ((abono && r.que === 'abono') || (saldo && r.que === 'saldo')) for (let i = r.de; i < r.hasta; i++) usadas.add(i);
  // La parte no puede ser más que el todo. «200.000 mano de obra 80.000»: la mano de obra es la otra. Pero en «los repuestos valen
  // 190.000 y yo cobro 90.000» la palabra ya va con su número: son dos partes, y se suman.
  let volteado = null;
  let aparte = null;
  const parte = vivos.find((m) => /^(manoDeObra|repuestos)$/.test(m.que));
  if (parte && sueltos.length === 1 && !vivos.some((m) => m !== parte && m.que && !/^(abono|saldo)$/.test(m.que)) && sueltos[0].n < parte.n) {
    const [uno, otro] = [parte, sueltos[0]].sort((a, b) => a.de - b.de);
    if (parte.rotulo.de > uno.de && parte.rotulo.de < otro.de) {
      sueltos[0].que = parte.que;
      parte.que = 'total';
      volteado = sueltos.pop();
    } else aparte = sueltos.pop();
  }
  const manoDeObra = de('manoDeObra') || null;
  const repuestos = de('repuestos') || null;
  const principal = de('total') || null;

  let total = null;
  let miles = null; // el valor corto que hay que confirmar
  const corregido = vivos.find((m) => m.antes);

  // De qué trabajo es cada valor suelto: el último que se nombró antes.
  const suyo = (m) => trabajos.filter((t) => t.de < m.de).pop() || null;
  const cada = sueltos.concat(principal || []).find((m) => /^cada$/.test(fs[m.hasta]?.v || ''));

  if (cada) {
    const t = suyo(cada);
    const cuantos = t?.cantidad || 0;
    if (t && cuantos > 1) {
      total = cada.n * cuantos;
      t.valor = total;
      duda('cada', `${pesos(cada.n)} cada uno por ${cuantos}: ¿son ${pesos(total)}?`, [opcion(total)]);
    } else duda('cada', `${pesos(cada.n)} cada uno: ¿cuántos son?`);
  } else if (principal) {
    total = principal.n;
    miles = principal.corto ? principal : null;
    if (manoDeObra && repuestos && manoDeObra.n + repuestos.n !== total) {
      const suma = manoDeObra.n + repuestos.n;
      duda('no-cuadra', `Mano de obra y repuestos suman ${pesos(suma)}, pero dijiste ${pesos(total)} en total: ¿cuál es?`, [opcion(total), opcion(suma)]);
    }
    for (const m of sueltos) {
      const t = suyo(m);
      if (t && !t.valor) t.valor = m.n;
    }
  } else if (aparte) {
    total = parte.n + aparte.n;
    duda('suma', `${pesos(parte.n)} ${parte.que === 'repuestos' ? 'en repuestos' : 'de mano de obra'} y ${pesos(aparte.n)} más: ¿suman ${pesos(total)}?`, [opcion(total), opcion(parte.n)]);
  } else if (sueltos.length === 1) {
    // «Trescientos mil, y los repuestos ochenta»: lo que se dijo suelto es el valor.
    total = sueltos[0].n;
    miles = sueltos[0].corto ? sueltos[0] : null;
    if (manoDeObra && repuestos && manoDeObra.n + repuestos.n !== total) {
      const suma = manoDeObra.n + repuestos.n;
      duda('no-cuadra', `Mano de obra y repuestos suman ${pesos(suma)}, pero dijiste ${pesos(total)}: ¿cuál es?`, [opcion(total), opcion(suma)]);
    }
  } else if (sueltos.length > 1) {
    const suyos = sueltos.map(suyo);
    if (suyos.every(Boolean) && new Set(suyos).size === sueltos.length) {
      sueltos.forEach((m, i) => (suyos[i].valor = m.n));
      total = sueltos.reduce((s, m) => s + m.n, 0);
      duda('suma', `${sueltos.map((m) => pesos(m.n)).join(' y ')}: ¿suman ${pesos(total)}?`, [opcion(total)]);
    } else duda('cual', `Dijiste ${sueltos.map((m) => pesos(m.n)).join(' y ')}: ¿cuál es el valor?`, sueltos.map((m) => opcion(m.n)));
  } else if (manoDeObra || repuestos) {
    total = (manoDeObra?.n || 0) + (repuestos?.n || 0);
    miles = [manoDeObra, repuestos].find((m) => m?.corto) || null;
  }

  // «Abonó cien y quedan ciento ochenta»: el valor es la suma. Si además dijo el valor, tiene que cuadrar.
  if (saldo) {
    const entero = abono.n + saldo.n;
    if (total === null) {
      total = entero;
      duda('saldo', `Abonó ${pesos(abono.n)} y quedan ${pesos(saldo.n)}: ¿el valor es ${pesos(entero)}?`, [opcion(entero), opcion(saldo.n)]);
    } else if (total !== entero) duda('no-cuadra', `El abono y lo que queda suman ${pesos(entero)}, pero dijiste ${pesos(total)}: ¿cuál es el valor?`, [opcion(total), opcion(entero)]);
  }
  const DE_QUE = { manoDeObra: 'la mano de obra', repuestos: 'los repuestos', abono: 'el abono', saldo: 'lo que falta' };
  if (corregido) {
    const { que, antes, n } = corregido;
    const queda = DE_QUE[que] ? `¿${DE_QUE[que]} ${que === 'repuestos' ? 'quedan' : 'queda'} en ${pesos(n)}?` : `¿queda en ${pesos(n)}?`;
    duda('corregido', `Dijiste ${pesos(antes)} y después ${pesos(n)}: ${queda}`, [opcion(n), opcion(antes)], DE_QUE[que] ? que : 'total');
  } else if (miles) duda('miles', `Dijiste «${dicho(miles)}»: ¿son ${pesos(miles.n)}?`, [opcion(miles.n)], /^(manoDeObra|repuestos)$/.test(miles.que) ? miles.que : 'total');
  // Un número que podría ser plata y no se usó, «el BMW 320»: se pregunta, no se bota callado.
  for (const m of quedan) {
    usadas.add(m.de);
    duda('otro-numero', `También dijiste «${dicho(m)}»: ¿es plata o es otra cosa?`, [opcion(m.n)]);
  }
  if (volteado) duda('cual', `${pesos(total)}, y de eso ${pesos(volteado.n)} ${volteado.que === 'repuestos' ? 'en repuestos' : 'de mano de obra'}: ¿así es?`, [opcion(total), opcion(total + volteado.n)]);
  if (total > MUY_ALTO) duda('muy-alto', `¿Seguro que son ${pesos(total)}?`, [opcion(total)]);
  if (abono && total && abono.n > total) duda('abono-mayor', `El abono (${pesos(abono.n)}) es más que el valor (${pesos(total)}): ¿cuál está mal?`);

  const hayValor = total !== null || manoDeObra || repuestos || dudas.length > 0;
  return {
    valor: hayValor ? { total, manoDeObra: manoDeObra?.n ?? null, repuestos: repuestos?.n ?? null, dicho: dicho(principal || sueltos[0] || manoDeObra || repuestos || vivos[0]) } : null,
    abono: abono ? abono.n : null,
    dudas,
    usadas,
  };
}
