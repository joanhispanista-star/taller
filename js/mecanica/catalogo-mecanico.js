// Las piezas mecánicas de un carro, con los nombres que se usan en un taller en Colombia (clutch y croche, bandas y
// campanas, exhosto, mofle, repartición, axial, punta de eje) y no los del manual del fabricante.
//
// OJO: la lista la armó Claude el 24-dic-2026 y todavía no la ha visto un mecánico. Es lo primero que se le muestra en
// la cita (PLAN-MECANICO.md): qué nombre sobra, cuál falta y cuál se dice distinto.
//
// Es otra lista que la de latonería (js/piezas.js), a propósito: esas se pintan y se pagan a $ 90.000 por pieza; estas
// no tienen tarifa ni pago al mecánico, porque todavía no se sabe y no se inventa.
//
// Sin DOM y sin Three.js: lo usan el dictado (entender.js), la búsqueda a mano y, cuando exista, el carro en rayos X.
import { fichas, normalizar, raiz } from './palabras.js';

// En el orden en que se muestran.
export const SISTEMAS = {
  frenos: 'Frenos',
  suspension: 'Suspensión',
  direccion: 'Dirección',
  llantas: 'Llantas',
  aceite: 'Aceite y filtros',
  motor: 'Motor',
  encendido: 'Encendido y gasolina',
  refrigeracion: 'Refrigeración',
  transmision: 'Clutch, caja y ejes',
  escape: 'Escape',
  electrico: 'Eléctrico',
  aire: 'Aire acondicionado',
};

// Lo que se le hace a una pieza.
export const ACCIONES = {
  cambiar: 'Cambiar',
  revisar: 'Revisar',
  reparar: 'Reparar',
  rectificar: 'Rectificar',
  ajustar: 'Ajustar',
  limpiar: 'Limpiar',
  completar: 'Completar',
  cargar: 'Cargar',
  purgar: 'Purgar',
  engrasar: 'Engrasar',
  desmontar: 'Desmontar',
};

// Los trabajos que no son de una pieza.
export const SERVICIOS = {
  alinear: 'Alineación',
  balancear: 'Balanceo',
  rotar: 'Rotación de llantas',
  sincronizar: 'Sincronización',
  escanear: 'Escáner de fallas',
  mantenimiento: 'Mantenimiento general',
  revision: 'Revisión general',
};

// Cómo se declara una pieza: [id, género, singular, plural, maneras de decirla, y lo demás].
//   plural   si de una pieza se habla casi siempre en plural (las bujías, los discos)
//   juego    si se cambia siempre por juego: nunca se escribe «la pastilla»
//   eje      si hay adelante y atrás, y hay que saber cuál
//   lado     si hay una a cada lado
//   liquido  si es un líquido: se completa, se cambia o se purga
//   general  si es todo un sistema: hace falta decir qué se le hace
// En `dichos` sobran las tildes, el plural y los «de la»: hallarPiezas los salta.
const P = (sistema, filas) =>
  filas.map(([id, genero, uno, varios, dichos, resto = {}]) => ({ id, sistema, genero, uno, varios, dichos, ...resto }));

export const PIEZAS_MECANICAS = [
  ...P('frenos', [
    ['pastillas-freno', 'f', 'pastilla de freno', 'pastillas de freno', ['pastilla freno', 'pastilla', 'pasta freno'], { eje: true, juego: true }],
    ['discos-freno', 'm', 'disco de freno', 'discos de freno', ['disco freno', 'disco ventilado'], { eje: true, plural: true }],
    ['bandas-freno', 'f', 'banda de freno', 'bandas de freno', ['banda freno', 'banda'], { juego: true }],
    ['campanas-freno', 'f', 'campana de freno', 'campanas de freno', ['campana freno', 'campana', 'tambor freno', 'tambor'], { plural: true }],
    ['mordazas', 'f', 'mordaza de freno', 'mordazas de freno', ['mordaza freno', 'mordaza', 'pinza freno'], { eje: true, lado: true, plural: true }],
    ['cilindros-rueda', 'm', 'cilindro de rueda', 'cilindros de rueda', ['cilindro rueda', 'cilindro freno'], { plural: true }],
    ['bomba-freno', 'f', 'bomba de freno', 'bombas de freno', ['bomba freno', 'cilindro maestro', 'bomba principal freno']],
    ['liquido-frenos', 'm', 'líquido de frenos', 'líquidos de frenos', ['liquido freno', 'liga freno'], { liquido: true }],
    ['mangueras-freno', 'f', 'manguera de freno', 'mangueras de freno', ['manguera freno', 'flexible freno'], { plural: true }],
    ['freno-mano', 'm', 'freno de mano', 'frenos de mano', ['freno mano', 'freno parqueo', 'freno emergencia', 'guaya freno mano', 'guaya freno']],
    ['servofreno', 'm', 'servofreno', 'servofrenos', ['servofreno', 'servo freno', 'booster', 'hidrovac']],
    ['frenos', 'm', 'freno', 'frenos', ['freno', 'sistema freno'], { general: true, juego: true }],
  ]),
  ...P('suspension', [
    ['amortiguadores', 'm', 'amortiguador', 'amortiguadores', ['amortiguador'], { eje: true, lado: true, plural: true }],
    ['espirales', 'm', 'espiral', 'espirales', ['espiral', 'resorte suspension', 'resorte'], { eje: true, lado: true, plural: true }],
    ['ballestas', 'f', 'hoja de resorte', 'hojas de resorte', ['hoja resorte', 'hoja muelle', 'ballesta', 'muelle'], { lado: true, plural: true }],
    ['rotulas', 'f', 'rótula', 'rótulas', ['rotula'], { lado: true, plural: true }],
    ['tijeras', 'f', 'tijera de suspensión', 'tijeras de suspensión', ['tijera suspension', 'tijera', 'brazo suspension'], { lado: true, plural: true }],
    ['bujes', 'm', 'buje de suspensión', 'bujes de suspensión', ['buje suspension', 'buje tijera', 'buje', 'caucho tijera'], { lado: true, plural: true }],
    ['barra-estabilizadora', 'f', 'barra estabilizadora', 'barras estabilizadoras', ['barra estabilizadora']],
    ['bieletas', 'm', 'lápiz de la barra estabilizadora', 'lápices de la barra estabilizadora', ['lapiz barra estabilizadora', 'lapiz estabilizadora', 'lapiz suspension', 'lapiz', 'bieleta'], { lado: true, plural: true }],
    ['cauchos-estabilizadora', 'm', 'caucho de la barra estabilizadora', 'cauchos de la barra estabilizadora', ['caucho barra estabilizadora', 'buje barra estabilizadora', 'caucho estabilizadora'], { plural: true }],
    ['copelas', 'f', 'base del amortiguador', 'bases de los amortiguadores', ['base amortiguador', 'soporte amortiguador', 'copela'], { lado: true, plural: true }],
    ['rodamiento-rueda', 'm', 'rodamiento de rueda', 'rodamientos de rueda', ['balinera rueda'], { eje: true, lado: true }],
    ['mangueta', 'f', 'mangueta', 'manguetas', ['mangueta', 'portamangueta', 'muneco'], { lado: true }],
    ['suspension', 'f', 'suspensión', 'suspensiones', ['suspension', 'sistema suspension'], { general: true }],
  ]),
  ...P('direccion', [
    ['terminales', 'm', 'terminal de dirección', 'terminales de dirección', ['terminal direccion', 'terminal'], { lado: true, plural: true }],
    ['axiales', 'm', 'axial de dirección', 'axiales de dirección', ['axial direccion', 'axial', 'brazo axial'], { lado: true, plural: true }],
    ['caja-direccion', 'f', 'caja de dirección', 'cajas de dirección', ['caja direccion', 'cremallera direccion', 'cremallera', 'cajetin direccion', 'cajetin']],
    ['bomba-direccion', 'f', 'bomba de la dirección hidráulica', 'bombas de la dirección hidráulica', ['bomba direccion hidraulica', 'bomba direccion', 'bomba hidraulica', 'bomba hidraulico']],
    ['aceite-direccion', 'm', 'aceite de la dirección hidráulica', 'aceites de la dirección hidráulica', ['aceite direccion hidraulica', 'aceite caja direccion', 'aceite direccion', 'aceite hidraulico', 'liquido direccion', 'liquido hidraulico'], { liquido: true }],
    ['direccion', 'f', 'dirección', 'direcciones', ['direccion', 'direccion hidraulica', 'sistema direccion'], { general: true }],
  ]),
  ...P('llantas', [
    ['llantas', 'f', 'llanta', 'llantas', ['llanta', 'neumatico'], { eje: true, lado: true, plural: true }],
    ['rines', 'm', 'rin', 'rines', ['rin'], { eje: true, lado: true, plural: true }],
  ]),
  ...P('aceite', [
    ['aceite-motor', 'm', 'aceite del motor', 'aceites del motor', ['aceite motor', 'aceite 20w50', 'aceite sintetico', 'aceite semisintetico', 'aceite mineral', 'aceite'], { liquido: true }],
    ['filtro-aceite', 'm', 'filtro de aceite', 'filtros de aceite', ['filtro aceite']],
    ['filtro-aire', 'm', 'filtro de aire', 'filtros de aire', ['filtro aire motor', 'filtro aire']],
    ['filtro-gasolina', 'm', 'filtro de gasolina', 'filtros de gasolina', ['filtro gasolina', 'filtro acpm', 'filtro diesel']],
    ['filtro-cabina', 'm', 'filtro del aire acondicionado', 'filtros del aire acondicionado', ['filtro aire acondicionado', 'filtro cabina', 'filtro polen', 'filtro antipolen']],
  ]),
  ...P('motor', [
    ['correa-reparticion', 'f', 'correa de repartición', 'correas de repartición', ['correa reparticion', 'correa distribucion', 'correa tiempo', 'correa dentada', 'kit reparticion', 'kit distribucion', 'kit tiempo', 'reparticion']],
    ['cadena-reparticion', 'f', 'cadena de repartición', 'cadenas de repartición', ['cadena reparticion', 'cadena distribucion', 'cadena tiempo', 'cadenilla']],
    ['correa-accesorios', 'f', 'correa de accesorios', 'correas de accesorios', ['correa accesorio', 'correa alternador', 'correa unica', 'correa ventilador']],
    ['tensor', 'm', 'tensor de la correa', 'tensores de la correa', ['tensor correa', 'tensor', 'tensionador', 'polea tensora']],
    ['empaque-culata', 'm', 'empaque de culata', 'empaques de culata', ['empaque culata', 'junta culata']],
    ['culata', 'f', 'culata', 'culatas', ['culata']],
    ['empaque-tapa-valvulas', 'm', 'empaque de la tapa de válvulas', 'empaques de la tapa de válvulas', ['empaque tapa valvula', 'empaque tapavalvula', 'empaque valvula']],
    ['tapa-valvulas', 'f', 'tapa de válvulas', 'tapas de válvulas', ['tapa valvula']],
    ['valvulas', 'f', 'válvula del motor', 'válvulas del motor', ['valvula motor', 'valvula'], { plural: true }],
    ['empaque-carter', 'm', 'empaque del cárter', 'empaques del cárter', ['empaque carter']],
    ['carter', 'm', 'cárter', 'cárteres', ['carter']],
    ['retenedores', 'm', 'retenedor', 'retenedores', ['retenedor ciguenal', 'retenedor']],
    ['soportes-motor', 'm', 'soporte del motor', 'soportes del motor', ['soporte motor', 'base motor', 'pata motor'], { plural: true }],
    ['anillos', 'm', 'anillo de pistón', 'anillos de pistón', ['anillo piston', 'anillo motor', 'anillo'], { plural: true }],
    ['pistones', 'm', 'pistón', 'pistones', ['piston'], { plural: true }],
    ['casquetes', 'm', 'casquete', 'casquetes', ['casquete biela', 'casquete bancada', 'casquete'], { plural: true }],
    ['bomba-aceite', 'f', 'bomba de aceite', 'bombas de aceite', ['bomba aceite']],
    ['motor', 'm', 'motor', 'motores', ['motor'], { general: true }],
  ]),
  ...P('encendido', [
    ['bujias', 'f', 'bujía', 'bujías', ['bujia'], { plural: true }],
    ['cables-bujia', 'm', 'cable de bujía', 'cables de bujía', ['cable bujia', 'cable alta', 'cable encendido', 'instalacion alta'], { plural: true }],
    ['bobinas', 'f', 'bobina de encendido', 'bobinas de encendido', ['bobina encendido', 'bobina ignicion', 'bobina']],
    ['inyectores', 'm', 'inyector', 'inyectores', ['inyector'], { plural: true }],
    ['bomba-gasolina', 'f', 'bomba de gasolina', 'bombas de gasolina', ['bomba gasolina', 'bomba acpm', 'pila gasolina']],
    ['cuerpo-aceleracion', 'm', 'cuerpo de aceleración', 'cuerpos de aceleración', ['cuerpo aceleracion', 'cuerpo mariposa', 'mariposa']],
    ['sensor-oxigeno', 'm', 'sensor de oxígeno', 'sensores de oxígeno', ['sensor oxigeno', 'sonda lambda']],
    ['carburador', 'm', 'carburador', 'carburadores', ['carburador']],
    ['tanque', 'm', 'tanque de gasolina', 'tanques de gasolina', ['tanque gasolina', 'tanque']],
  ]),
  ...P('refrigeracion', [
    ['radiador', 'm', 'radiador', 'radiadores', ['radiador']],
    ['bomba-agua', 'f', 'bomba de agua', 'bombas de agua', ['bomba agua']],
    ['termostato', 'm', 'termostato', 'termostatos', ['termostato']],
    ['refrigerante', 'm', 'refrigerante', 'refrigerantes', ['liquido refrigerante', 'refrigerante', 'agua radiador'], { liquido: true }],
    ['mangueras-radiador', 'f', 'manguera del radiador', 'mangueras del radiador', ['manguera radiador', 'manguera agua', 'manguera refrigerante']],
    ['ventilador', 'm', 'ventilador del radiador', 'ventiladores del radiador', ['ventilador radiador', 'electroventilador', 'motoventilador', 'ventilador']],
  ]),
  ...P('transmision', [
    ['clutch', 'm', 'clutch', 'clutches', ['kit clutch', 'clutch']],
    ['prensa-clutch', 'f', 'prensa del clutch', 'prensas del clutch', ['prensa clutch', 'prensa']],
    ['disco-clutch', 'm', 'disco del clutch', 'discos del clutch', ['disco clutch']],
    ['balinera-clutch', 'f', 'balinera del clutch', 'balineras del clutch', ['balinera clutch', 'collarin']],
    ['bombin-clutch', 'm', 'bombín del clutch', 'bombines del clutch', ['bombin clutch', 'bombin', 'bomba clutch', 'cilindro clutch']],
    ['guaya-clutch', 'f', 'guaya del clutch', 'guayas del clutch', ['guaya clutch', 'cable clutch']],
    ['volante-motor', 'f', 'volante del motor', 'volantes del motor', ['volante motor', 'volante inercia', 'bimasa']],
    ['aceite-caja', 'm', 'aceite de la caja', 'aceites de la caja', ['aceite caja', 'aceite transmision', 'valvulina'], { liquido: true }],
    ['soporte-caja', 'm', 'soporte de la caja', 'soportes de la caja', ['soporte caja', 'base caja']],
    ['caja-cambios', 'f', 'caja de cambios', 'cajas de cambios', ['caja cambio', 'caja velocidad', 'caja automatica', 'caja mecanica', 'caja', 'transmision']],
    ['homocineticas', 'f', 'punta de eje', 'puntas de eje', ['punta eje', 'junta homocinetica', 'homocinetica', 'tripoide', 'tulipa'], { lado: true }],
    ['semiejes', 'm', 'semieje', 'semiejes', ['semieje', 'eje homocinetico'], { lado: true }],
    ['guardapolvos', 'm', 'guardapolvo', 'guardapolvos', ['guardapolvo', 'guarda polvo'], { lado: true }],
    ['cardan', 'm', 'cardán', 'cardanes', ['eje cardan', 'barra cardan', 'cardan']],
    ['crucetas', 'f', 'cruceta del cardán', 'crucetas del cardán', ['cruceta cardan', 'cruceta'], { plural: true }],
    ['diferencial', 'm', 'diferencial', 'diferenciales', ['diferencial']],
  ]),
  ...P('escape', [
    ['mofle', 'm', 'mofle', 'mofles', ['mofle', 'silenciador', 'resonador']],
    ['exhosto', 'm', 'exhosto', 'exhostos', ['tubo exhosto', 'exhosto', 'tubo escape', 'escape']],
    ['catalizador', 'm', 'catalizador', 'catalizadores', ['catalizador']],
    ['multiple-escape', 'm', 'múltiple de escape', 'múltiples de escape', ['multiple escape', 'multiple exhosto', 'multiple']],
  ]),
  ...P('electrico', [
    ['bateria', 'f', 'batería', 'baterías', ['bateria']],
    ['alternador', 'm', 'alternador', 'alternadores', ['alternador']],
    ['arranque', 'm', 'motor de arranque', 'motores de arranque', ['motor arranque', 'arranque', 'starter']],
    ['bombillos', 'm', 'bombillo', 'bombillos', ['bombillo', 'bombilla'], { plural: true }],
    ['fusibles', 'm', 'fusible', 'fusibles', ['fusible'], { plural: true }],
    ['plumillas', 'f', 'plumilla', 'plumillas', ['plumilla', 'limpiabrisas', 'limpiaparabrisas'], { juego: true }],
    ['elevavidrios', 'm', 'elevavidrios', 'elevavidrios', ['elevavidrios', 'eleva vidrio', 'motor vidrio', 'motor ventana'], { lado: true }],
  ]),
  ...P('aire', [
    ['compresor-aire', 'm', 'compresor del aire', 'compresores del aire', ['compresor aire acondicionado', 'compresor aire', 'compresor']],
    ['gas-aire', 'm', 'gas del aire acondicionado', 'gases del aire acondicionado', ['gas aire acondicionado', 'gas aire', 'gas'], { liquido: true }],
    ['aire', 'm', 'aire acondicionado', 'aires acondicionados', ['aire acondicionado'], { general: true }],
  ]),
];

// Las palabras que solas pueden ser varias piezas. `cerca`: si en la misma frase se nombró esa pieza, es esta otra
// («cambio de aceite y filtro» es el de aceite). `plural`: lo que se entiende cuando se dice en plural o de adelante.
export const AMBIGUAS = {
  bomba: { opciones: ['bomba-agua', 'bomba-gasolina', 'bomba-freno', 'bomba-direccion', 'bomba-aceite'] },
  filtro: { opciones: ['filtro-aceite', 'filtro-aire', 'filtro-gasolina', 'filtro-cabina'], cerca: { 'aceite-motor': 'filtro-aceite' } },
  correa: { opciones: ['correa-reparticion', 'correa-accesorios'] },
  empaque: { opciones: ['empaque-culata', 'empaque-tapa-valvulas', 'empaque-carter'] },
  soporte: { opciones: ['soportes-motor', 'soporte-caja', 'copelas'] },
  guaya: { opciones: ['guaya-clutch', 'freno-mano'] },
  manguera: { opciones: ['mangueras-radiador', 'mangueras-freno'] },
  liquido: { opciones: ['liquido-frenos', 'refrigerante', 'aceite-direccion'] },
  cilindro: { opciones: ['cilindros-rueda', 'bombin-clutch'] },
  eje: { opciones: ['semiejes', 'homocineticas'] },
  disco: { opciones: ['discos-freno', 'disco-clutch'], cerca: { clutch: 'disco-clutch', 'prensa-clutch': 'disco-clutch', 'pastillas-freno': 'discos-freno' }, plural: 'discos-freno' },
  balinera: { opciones: ['rodamiento-rueda', 'balinera-clutch'], cerca: { clutch: 'balinera-clutch', 'prensa-clutch': 'balinera-clutch' }, conEje: 'rodamiento-rueda' },
};

// Otra manera de decir la misma palabra, o como la escribe mal el dictado.
const ALIAS = Object.fromEntries(
  Object.entries({
    clutch: 'croche cloche cloch cluch clotch closh clach embrague',
    axial: 'asial axiar',
    bujia: 'bugia bujilla buguia',
    exhosto: 'exosto esosto escosto exhausto',
    mofle: 'mufle mofler mufler mofre',
    guaya: 'gualla guaia',
    gasolina: 'combustible',
    balinera: 'valinera balinero rodamiento rolinera',
    banda: 'zapata',
    mordaza: 'caliper',
    amortiguador: 'mortiguador amortiguadora',
    estabilizadora: 'estabilizador',
    silenciador: 'cilenciador',
    transmision: 'trasmision',
  }).flatMap(([buena, otras]) => otras.split(' ').map((o) => [raiz(o), raiz(buena)])),
);

const CONECTORES = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'al']);
const clave = (palabra) => {
  const r = raiz(palabra);
  return ALIAS[r] || r;
};

// Por la primera palabra, y las maneras más largas primero: «bomba de agua» le gana a «bomba».
const POR_PRIMERA = new Map();
for (const p of PIEZAS_MECANICAS) {
  for (const dicho of p.dichos) {
    const seguidas = fichas(dicho).filter((f) => !CONECTORES.has(f.v)).map((f) => clave(f.v));
    if (!POR_PRIMERA.has(seguidas[0])) POR_PRIMERA.set(seguidas[0], []);
    POR_PRIMERA.get(seguidas[0]).push({ seguidas, pieza: p.id });
  }
}
for (const lista of POR_PRIMERA.values()) lista.sort((x, y) => y.seguidas.length - x.seguidas.length);
const AMBIGUAS_POR_CLAVE = new Map(Object.entries(AMBIGUAS).map(([palabra, a]) => [clave(palabra), a]));

const POR_ID = new Map(PIEZAS_MECANICAS.map((p) => [p.id, p]));
export const piezaMecanica = (id) => POR_ID.get(id) || null;

// Hasta dónde llega una manera de decir la pieza que empieza en la ficha i, o -1. Se salta los «de la» de la mitad,
// pero no una coma: «la bomba, agua y aceite» no nombra la bomba de agua.
function llega(fs, i, seguidas) {
  let j = i + 1;
  for (let k = 1; k < seguidas.length; k++) {
    while (j < fs.length && !fs[j].corte && CONECTORES.has(fs[j].v)) j++;
    if (j >= fs.length || fs[j].corte || clave(fs[j].v) !== seguidas[k]) return -1;
    j++;
  }
  return j;
}

// «Filtros de aceite, aire y gasolina»: dicho en plural, lo que sigue son más filtros y no el aceite ni la gasolina.
const OTRO_FILTRO = { aceite: 'filtro-aceite', aire: 'filtro-aire', gasolina: 'filtro-gasolina', cabina: 'filtro-cabina' };
function masFiltros(fs, i, ocupadas) {
  const mas = [];
  while (i < fs.length && !ocupadas.has(i)) {
    if (CONECTORES.has(fs[i].v) || fs[i].v === 'y' || fs[i].v === 'e') {
      i++;
      continue;
    }
    const id = OTRO_FILTRO[Object.keys(OTRO_FILTRO).find((palabra) => clave(palabra) === clave(fs[i].v))];
    if (!id) break;
    mas.push({ pieza: id, opciones: [], de: i, hasta: i + 1, varias: false, palabra: 'filtro' });
    i++;
  }
  return mas;
}

// La manera más larga de nombrar una pieza que empieza en la ficha i. Si le quita la primera palabra a otra que dice más
// («aceite de la caja» en «fuga de aceite de la caja de dirección»), se prueba con una más corta.
function manera(fs, i, ocupadas) {
  if (ocupadas.has(i)) return null;
  const todas = (en) => (POR_PRIMERA.get(clave(fs[en].v)) || []).map(({ seguidas, pieza }) => ({ pieza, hasta: llega(fs, en, seguidas) })).filter((m) => m.hasta > 0);
  const mias = todas(i);
  return mias.find((m) => {
    for (let j = i + 1; j < m.hasta; j++) if (todas(j).some((otra) => otra.hasta > m.hasta)) return false;
    return true;
  }) || mias[0] || null;
}

// Las piezas nombradas, en orden: { pieza, opciones, de, hasta, varias, palabra }. Cuando la palabra puede ser varias
// piezas, `pieza` va en null y `opciones` trae cuáles; entender.js mira si el resto de la frase lo aclara.
export function hallarPiezas(fs, ocupadas = new Set()) {
  const halladas = [];
  for (let i = 0; i < fs.length; ) {
    const k = ocupadas.has(i) ? null : clave(fs[i].v);
    const m = manera(fs, i, ocupadas);
    // «El elevavidrios» es uno, aunque termine en «s».
    const terminaEnS = m && normalizar(piezaMecanica(m.pieza).uno).split(' ')[0] === fs[i].v;
    const varias = terminaEnS ? /^([lsu]\p{L}{1,2}s)$/u.test(fs[i - 1]?.v || '') : fs[i].v.length > 3 && fs[i].v.endsWith('s');
    let hasta = m ? m.hasta : -1;
    if (m) {
      halladas.push({ pieza: m.pieza, opciones: [], de: i, hasta, varias, palabra: k });
      if (varias && m.pieza.startsWith('filtro-')) {
        halladas[halladas.length - 1].varias = false;
        const mas = masFiltros(fs, hasta, ocupadas);
        halladas.push(...mas);
        if (mas.length) hasta = mas[mas.length - 1].hasta;
      }
    } else if (AMBIGUAS_POR_CLAVE.has(k)) halladas.push({ pieza: null, opciones: AMBIGUAS_POR_CLAVE.get(k).opciones, de: i, hasta: (hasta = i + 1), varias, palabra: k });
    i = hasta > 0 ? hasta : i + 1;
  }
  return halladas;
}

// ---------- Cómo se escribe un trabajo ----------

const EJES = { del: ['delantero', 'delantera'], tras: ['trasero', 'trasera'] };
const LADOS = { izq: ['izquierdo', 'izquierda'], der: ['derecho', 'derecha'] };
const conMayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// «pastillas de freno delanteras», con el artículo si hace falta.
export function nombreDeLaPieza({ pieza, eje, lado, varias, cantidad }, { articulo = false } = {}) {
  const p = piezaMecanica(pieza);
  if (!p) return '';
  const plural = p.juego || (cantidad ? cantidad > 1 : (varias ?? Boolean(p.plural)));
  const f = p.genero === 'f' ? 1 : 0;
  const s = plural ? 's' : '';
  const art = articulo ? (plural ? ['los ', 'las '][f] : ['el ', 'la '][f]) : '';
  // «Delanteros izquierdos», y «izquierdos de adelante y de atrás»: lo de una palabra va primero.
  const donde = [
    EJES[eje] ? EJES[eje][f] + s : '',
    LADOS[lado] ? LADOS[lado][f] + s : '',
    eje === 'ambos' ? 'de adelante y de atrás' : '',
    lado === 'ambos' ? 'de los dos lados' : '',
  ].filter(Boolean);
  return art + (cantidad > 1 ? cantidad + ' ' : '') + [plural ? p.varios : p.uno, ...donde].join(' ');
}

// «Cambiar las pastillas de freno delanteras»: así sale en la pantalla del mecánico y en la orden que lee el cliente.
export function nombreDelTrabajo(t) {
  if (SERVICIOS[t.accion]) return SERVICIOS[t.accion];
  const verbo = ACCIONES[t.accion] || '';
  if (!t.pieza) return [verbo, t.dicho ? '«' + t.dicho + '»' : ''].filter(Boolean).join(' ');
  return verbo ? verbo + ' ' + nombreDeLaPieza(t, { articulo: true }) : conMayuscula(nombreDeLaPieza(t));
}

// ---------- Buscar a mano ----------

const pares = (t) => {
  const p = [];
  for (let i = 0; i < t.length - 1; i++) p.push(t.slice(i, i + 2));
  return p;
};
function parecido(a, b) {
  const x = pares(a);
  const y = pares(b);
  if (!x.length || !y.length) return 0;
  const quedan = [...y];
  let iguales = 0;
  for (const par of x) {
    const i = quedan.indexOf(par);
    if (i >= 0) {
      iguales++;
      quedan.splice(i, 1);
    }
  }
  return (2 * iguales) / (x.length + y.length);
}

const palabrasDe = (texto) => normalizar(texto).split(' ').filter((p) => p && !CONECTORES.has(p));
const MANERAS = PIEZAS_MECANICAS.map((p) => ({ p, maneras: [...new Set([p.uno, p.varios, ...p.dichos])].map(palabrasDe) }));

function puntaje(consulta, manera) {
  const q = consulta.map(clave);
  const m = manera.map(clave);
  if (q.join(' ') === m.join(' ')) return 100;
  // Cada palabra escrita empieza alguna palabra del nombre: «bomba de ag», «repart».
  if (consulta.every((c) => manera.some((w) => w.startsWith(c)) || m.includes(clave(c)))) return 80 - Math.min(20, manera.join('').length - consulta.join('').length);
  const s = parecido(consulta.join(' '), manera.join(' '));
  return s >= 0.55 ? 55 * s : 0;
}

// Las piezas que se parecen a lo escrito, la mejor primero. Es para que el mecánico escoja: el dictado nunca toma una
// de aquí por su cuenta.
export function buscarPiezas(texto, cuantas = 6) {
  const consulta = palabrasDe(texto);
  if (!consulta.length) return [];
  return MANERAS.map(({ p, maneras }) => ({ p, puntos: Math.max(...maneras.map((m) => puntaje(consulta, m))) }))
    .filter((x) => x.puntos > 0)
    .sort((x, y) => y.puntos - x.puntos)
    .slice(0, cuantas)
    .map((x) => x.p);
}
