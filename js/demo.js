// Los carros, los empleados y los gastos de demostración: para ver Trabajos, la
// nómina, el historial, los gastos y el Panel con algo adentro antes de
// que el taller los llene. Todo lo que se crea lleva `demo: true` y se quita en
// bloque; lo real nunca se toca. Qué carros y qué empleados son, con sus fechas
// y sus cuentas, está en demo-taller.js, y los gastos (locales, compras,
// arriendo y servicios) en demo-gastos.js; aquí está lo que se hace con ellos:
// cargarlos, decir qué hay, ponerlos al día, quitarlos, y el carro de muestra
// de cada modelo en 3D.
//
// Sin DOM: lo usan Trabajos, el tablero y las pruebas.
import { CLAVE_GUARDADO } from './estado.js';
import { crearCarro, crearEmpleado, deserializarCarro } from './garaje.js';
import { modeloDeLaLinea, modeloQueLeToca } from './modelos-catalogo.js';
import { EMPLEADOS_DEL_TALLER, PLACAS_DE_MUESTRA, carrosDelTaller } from './demo-taller.js';
import { gastosDelTaller, localesDelTaller, reciboDibujado } from './demo-gastos.js';
import { etiquetaDeSemana, inicioDeSemana, semanaDe } from './tablero.js';

export const EMPLEADOS_DEMO = EMPLEADOS_DEL_TALLER;

// Los carros de la demostración, con las fechas contadas hacia atrás desde `ahora` (demo-taller.js).
export function carrosDemo(ahora = new Date()) {
  return carrosDelTaller(ahora);
}

export function empleadosDemo(ahora = new Date()) {
  return EMPLEADOS_DEMO.map((e) => crearEmpleado({ ...e, demo: true }, ahora.toISOString()));
}

// El carro de muestra como llega solo a un taller de verdad con «Ver en 3D»: las mismas piezas, sin pintores y sin
// nada terminado. Los pintores de la demostración allá no existen: con uno de ellos en una pieza, su menú solo
// ofrecía a los pintores reales, y una terminada salía «sin pintor» pidiendo que se la asignaran a uno de ellos
// (revisión del 9-nov-2026). Y sin cobro: es un carro para mirar, no una plata por cobrar.
function soloParaVer(carro) {
  const piezas = {};
  for (const [id, p] of Object.entries(carro.piezas)) piezas[id] = { ...p, estado: p.estado === 'terminada' ? 'en-proceso' : p.estado, pintor: '' };
  return crearCarro({ ...carro, piezas, cobro: 0 });
}

// Qué piezas tiene un carro, en qué va cada una y con qué trabajo, sin fechas ni pintores: para comparar dos carros.
const firma = (piezas) => Object.entries(piezas).map(([id, p]) => id + ':' + p.estado + ':' + p.trabajo).sort().join(' ');

// Las piezas con que «Ver en 3D» creaba el carro de muestra hasta el 5-dic-2026 (la versión publicada el 4-dic). El
// teléfono de quien lo abrió entonces lo tiene así; sin esta tabla, al cargar la demostración ese carro se quedaba
// con sus tres piezas sin pintor en medio de un taller donde todas las demás tienen quién las pinta.
const MUESTRAS_DE_ANTES = {
  DEM006: 'capo:en-proceso:pintura puerta-del-der:pendiente:latoneria guardafango-del-der:pendiente:pintura',
  DEM007: 'bomper-del:en-proceso:pintura guardafango-del-izq:pendiente:latoneria',
  DEM008: 'puerta-del-der:en-proceso:pintura bomper-tras:pendiente:pintura',
};

// ¿Sigue este carro como lo dejó «Ver en 3D», el de hoy o el de la versión anterior, sin que nadie le haya marcado
// nada? Las fechas no cuentan.
function sigueDeMuestra(guardado, muestra) {
  if (!guardado.demo || guardado.entregado || guardado.cobro || guardado.sinModeloDeCatalogo) return false;
  if (guardado.marca !== muestra.marca || guardado.linea !== muestra.linea) return false;
  if (Object.values(guardado.piezas).some((p) => p.pintor)) return false;
  const suya = firma(guardado.piezas);
  const deAntes = (MUESTRAS_DE_ANTES[guardado.placa] || '').split(' ').sort().join(' ');
  return suya === firma(muestra.piezas) || suya === deAntes;
}

// Mete en el almacén lo que falta de la demostración, y solo eso. No pisa
// un carro real con la misma placa (las placas DEM0xx no existen en
// Colombia, pero por si acaso), ni uno de demostración que ya esté: "Cargar
// el resto" le devolvía a DEM006 sus piezas de fábrica y se llevaba lo que
// alguien marcó para probar (revisión del 9-nov). Ni un empleado de la
// demostración que ya esté.
//
// La excepción (5-dic-2026): el carro de muestra que nadie tocó. «Ver en 3D» lo dejó sin pintores (soloParaVer); al
// cargar la demostración entera llegan sus pintores, y ese carro pasa a ser el de la demostración, con cada pieza a
// nombre de alguien (`puestosAlDia`). Si alguien le marcó algo, se queda como está.
export async function cargarDemo(almacen, ahora = new Date()) {
  let carros = 0;
  let puestosAlDia = 0;
  for (const carro of carrosDemo(ahora)) {
    const guardado = await almacen.obtener(carro.placa);
    if (guardado) {
      if (!PLACAS_DE_MUESTRA.includes(carro.placa) || !sigueDeMuestra(guardado, soloParaVer(carro))) continue;
      // Le cambian las piezas, el cobro y el día en que entró, nada más: el color o la versión que le hayan puesto en la ficha se quedan.
      await almacen.guardar({ ...guardado, piezas: carro.piezas, cobro: carro.cobro, creado: carro.creado }, carro.actualizado);
      puestosAlDia += 1;
      continue;
    }
    await almacen.guardar(carro, carro.actualizado);
    carros += 1;
  }
  const ya = new Set((await almacen.listarEmpleados()).map((e) => e.id));
  let empleados = 0;
  for (const e of empleadosDemo(ahora)) {
    if (ya.has(e.id)) continue;
    await almacen.guardarEmpleado(e);
    empleados += 1;
  }
  return { carros, empleados, puestosAlDia, ...(await cargarGastosDemo(almacen, ahora)) };
}

// Los gastos del taller de demostración (demo-gastos.js): sus dos locales y lo que falte de sus compras, su arriendo y
// sus servicios, cada uno con su recibo dibujado. Como con los carros, lo que ya está no se pisa.
//
// El arriendo tiene además su propia regla: si ese local ya tiene pagado ese mes, no se le carga otro pago. La tabla de
// la demostración «paga» el arriendo el día 9; quien lo marcó pagado el 7 para probar tiene ya su pago, con otro id, y
// con los dos el mes saldría pagado dos veces.
async function cargarGastosDemo(almacen, ahora) {
  const locales = localesDelTaller(ahora);
  const localesQueHay = new Set((await almacen.listarLocales()).map((l) => l.id));
  let localesNuevos = 0;
  for (const local of locales) {
    if (localesQueHay.has(local.id)) continue;
    await almacen.guardarLocal(local);
    localesNuevos += 1;
  }
  const guardados = await almacen.listarGastos();
  const gastosQueHay = new Set(guardados.map((g) => g.id));
  const arriendosPagados = new Set(guardados.filter((g) => g.tipo === 'arriendo').map((g) => g.local + ' ' + g.mes));
  let gastos = 0;
  for (const { gasto, conRecibo } of gastosDelTaller(ahora)) {
    if (gastosQueHay.has(gasto.id)) continue;
    if (gasto.tipo === 'arriendo' && arriendosPagados.has(gasto.local + ' ' + gasto.mes)) continue;
    await almacen.guardarGasto(gasto, conRecibo ? reciboDibujado(gasto, locales, ahora) : null, gasto.creado);
    gastos += 1;
  }
  return { gastos, locales: localesNuevos };
}

// Qué hay de demostración en el almacén, para el botón de cargar/quitar:
// cuántos carros y empleados demo, si el registro está vacío del todo, y
// cuánto falta para tenerla entera. Falta desde el 9-nov: "Ver en 3D" de la
// pestaña Vehículos crea solo su carro, y con eso la demostración queda a
// medias. Una placa que ocupa un carro real no "falta": cargarDemo no la pisa.
//
// `deAntes` (5-dic-2026): la demostración que hay no es la de hoy. O es la de una versión anterior de la app (le
// faltan empleados: traía tres), o se cargó otra semana y sus fechas, que se cuentan desde el día en que se cargó,
// ya no son de esta: la nómina de «esta semana» saldría en cero. Cuándo se cargó lo dicen sus empleados, que se
// crean en ese momento. Sin empleados no hay demostración cargada, solo carros de muestra de «Ver en 3D», y eso no
// es «de antes»: se le carga el resto, como siempre.
//
// `faltanGastos` (fase 3): la demostración que hay se cargó cuando la app todavía no tenía gastos, y no trae ninguno.
// Solo ese caso: con algún gasto de demostración ya guardado no «falta» nada, aunque la tabla de hoy traiga uno que
// ayer no traía (un recibo de la luz que acaba de llegar) o alguien haya borrado uno para probar. Si eso contara, el
// bloque pasaría la semana ofreciendo «cargar el resto».
export async function estadoDemo(almacen, ahora = new Date()) {
  const carros = await almacen.listar();
  const empleados = await almacen.listarEmpleados();
  const gastosDemo = (await almacen.listarGastos()).filter((g) => g.demo).length;
  const localesDemo = (await almacen.listarLocales()).filter((l) => l.demo).length;
  const placas = new Set(carros.map((c) => c.placa));
  const ids = new Set(empleados.map((e) => e.id));
  const deDemo = empleados.filter((e) => e.demo);
  const faltanEmpleados = EMPLEADOS_DEMO.filter((e) => !ids.has(e.id)).length;
  const cargada = deDemo.map((e) => e.creado).sort().pop() || '';
  const deOtraSemana = Boolean(cargada) && inicioDeSemana(new Date(cargada)).getTime() !== inicioDeSemana(ahora).getTime();
  return {
    carros: carros.filter((c) => c.demo).length,
    empleados: deDemo.length,
    vacio: carros.length === 0 && empleados.length === 0,
    hayCarros: carros.length > 0,
    faltanCarros: carrosDemo(ahora).filter((c) => !placas.has(c.placa)).length,
    placas: [...placas],
    faltanEmpleados,
    gastos: gastosDemo,
    locales: localesDemo,
    faltanGastos: gastosDemo + localesDemo === 0 ? gastosDelTaller(ahora).length : 0,
    deAntes: deDemo.length > 0 && (faltanEmpleados > 0 || deOtraSemana),
    // Para decirlo: «cargados la semana del 30 nov al 6 dic». Vacío cuando lo que pasa es que es de otra versión.
    semanaDeCarga: faltanEmpleados === 0 && deOtraSemana ? etiquetaDeSemana(semanaDe(new Date(cargada))) : '',
  };
}

const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);

// Cómo se ven estos carros, dicho así: cuántos salen en 3D de verdad (con el modelo de su línea) y cuántos con la carrocería
// de referencia. Joan pidió carros "reales, no carritos de juguete", y de los 6 de la demostración solo la Captiva tiene modelo:
// cargarlos sin decirlo era prometerle lo contrario de lo que iba a ver (revisión del 9-nov).
export function comoSeVen(carros) {
  const deVerdad = carros.filter((c) => modeloQueLeToca(c));
  const resto = carros.length - deVerdad.length;
  if (!resto) return deVerdad.length === 1 ? 'sale en 3D de verdad' : 'salen todos en 3D de verdad';
  if (!deVerdad.length) return (resto === 1 ? 'se ve' : 'se ven') + ' con la carrocería de referencia, no en 3D de verdad';
  const lista = [...new Set(deVerdad.map((c) => modeloQueLeToca(c).corto))];
  const nombres = lista.length > 1 ? lista.slice(0, -1).join(', ') + ' y ' + lista[lista.length - 1] : lista[0];
  return deVerdad.length + ' en 3D de verdad (' + nombres + ') y ' + resto + ' con la carrocería de referencia';
}

// Lo que dice y ofrece el bloque de la demostración, igual en el Garaje y en
// el tablero: el texto, el botón principal (`accion` 'cargar' o 'quitar', con
// su `boton`) y si va además "Quitar la demostración" aparte (`quitarAparte`,
// solo a medias: el principal carga el resto). Se ofrece siempre, también
// con carros reales en el Garaje: es decisión de Joan (15-oct: "ya tiene su
// Captiva y aun así quiere ver los carros demo al lado"), y el 9-nov volvió
// a pedir "vehículos en garaje como demo de prueba". Una revisión la había
// escondido el 5-nov (db72438) sin que él lo decidiera.
export function ofertaDeLaDemo(estado, { ahora = new Date() } = {}) {
  const demo = carrosDemo(ahora);
  if (estado.carros + estado.empleados === 0) {
    return {
      texto: 'Para ver la app como la tendría un taller andando puedes cargar la demostración: ' + plural(demo.length, 'carro', 'carros') + ' de las últimas ocho semanas (pendientes, en curso y entregados), ' + plural(EMPLEADOS_DEMO.length, 'empleado', 'empleados') + ', con quién pintó cada pieza, y los gastos de esas semanas (insumos, arriendo de dos locales y servicios). De los carros, ' + comoSeVen(demo) + '. Todo es inventado y se quita en bloque cuando quieras.',
      accion: 'cargar',
      boton: 'Cargar demostración',
      // Sin carros ni empleados de demostración puede haber quedado un gasto suyo (una carga que se cortó a la mitad):
      // con el botón de quitar al lado se puede limpiar sin tener que cargarla entera primero.
      quitarAparte: (estado.gastos || 0) + (estado.locales || 0) > 0,
    };
  }
  const lo = [estado.carros && plural(estado.carros, 'carro', 'carros'), estado.empleados && plural(estado.empleados, 'empleado', 'empleados')].filter(Boolean).join(' y ');
  // «con sus gastos»: quitar la demostración se los lleva también, y el texto de al lado del botón tiene que decirlo.
  const conGastos = (estado.gastos || 0) + (estado.locales || 0) > 0 ? ', con sus gastos' : '';
  const hay = 'Hay ' + lo + ' de demostración' + conGastos + ' (' + (estado.carros + estado.empleados === 1 ? 'el marcado' : 'los marcados') + ' «demo»).';
  // La que hay no es la de hoy (estadoDemo, `deAntes`): cargarle «el resto» dejaría carros de dos demostraciones
  // distintas, con cuentas que no cuadran. Se ofrece cambiarla entera, diciendo antes lo que se pierde.
  if (estado.deAntes) {
    const porque = estado.semanaDeCarga
      ? ', cargados la semana del ' + estado.semanaDeCarga + ': sus fechas ya no son de esta semana'
      : ', de una versión anterior de la app: la de ahora es un taller completo, con ' + plural(demo.length, 'carro', 'carros') + ' de ocho semanas, ' + plural(EMPLEADOS_DEMO.length, 'empleado', 'empleados') + ' y sus gastos';
    return {
      texto: hay.slice(0, -1) + porque + '. Ponerla al día la quita y la carga de nuevo con las fechas de hoy: lo que hayas marcado o anotado en ella se pierde. Lo real no se toca.',
      accion: 'actualizar',
      boton: 'Poner la demostración al día',
      quitarAparte: true,
    };
  }
  if (estado.faltanCarros + estado.faltanEmpleados === 0) {
    // Carros y empleados completos, pero cargados antes de que la app tuviera gastos: se le cargan, sin tocar lo demás.
    if (estado.faltanGastos) {
      return {
        texto: hay + ' Todavía no tiene los gastos del taller de demostración (insumos, arriendo de dos locales y servicios): puedes cargarlos. Lo real no se toca, ni al cargar ni al quitar.',
        accion: 'cargar',
        boton: 'Cargar los gastos de demostración',
        quitarAparte: true,
      };
    }
    return { texto: hay + ' Lo real no se toca al quitarlos.', accion: 'quitar', boton: 'Quitar la demostración', quitarAparte: false };
  }
  const otros = [estado.faltanCarros && plural(estado.faltanCarros, 'carro', 'carros'), estado.faltanEmpleados && plural(estado.faltanEmpleados, 'empleado', 'empleados')].filter(Boolean).join(' y ');
  // Los carros que faltan, para decir cómo se ven: los que ya están no se vuelven a cargar (cargarDemo).
  const faltan = demo.filter((c) => !(estado.placas || []).includes(c.placa));
  // Con números ("3 en 3D de verdad...") va "de esos, ..."; con "se ven...", "esos carros se ven...". Y sin un paréntesis dentro de
  // otro: desde el 12-nov lo que falta puede traer modelos, y salía "(esos carros 3 en 3D de verdad (el Logan y la Spark) y 4...)".
  const como = comoSeVen(faltan);
  const dicho = /^\d/.test(como) ? 'de esos, ' + como.replace(/ \(([^)]*)\) y /, ': $1, y ') : (faltan.length === 1 ? 'ese carro ' : 'esos carros ') + como;
  const seVen = faltan.length && faltan.length === estado.faltanCarros ? ' (' + dicho + ')' : '';
  return {
    texto: hay + ' Puedes cargar ' + (estado.faltanCarros + estado.faltanEmpleados === 1 ? 'el otro' : 'los otros') + ': ' + otros + seVen + (estado.faltanGastos ? ', y los gastos del taller de demostración' : '') + '. Lo real no se toca, ni al cargar ni al quitar.',
    accion: 'cargar',
    boton: 'Cargar el resto',
    quitarAparte: true,
  };
}

// Quita la demostración en bloque, con lo que cuelga de ella fuera del
// registro. Sus escaneos viven en otra base (escaneos.js): si se quedaran,
// volverían pegados al mismo DEM00x al cargarla otra vez; no se esperan, un
// escaneo huérfano solo ocupa espacio. Y el borrador del visor: si el último
// carro abierto era de demostración, abrir el visor sin placa lo volvía a
// crear, ya quitado. Lo real no se toca.
export async function quitarLaDemostracion(almacen, { local = globalThis.localStorage, abrirEscaneos = () => import('./escaneos.js').then((m) => m.abrirEscaneos()) } = {}) {
  const placas = (await almacen.listar()).filter((c) => c.demo).map((c) => c.placa);
  const quitado = await almacen.quitarDemo();
  try {
    const borrador = deserializarCarro(local.getItem(CLAVE_GUARDADO));
    if (borrador.demo || (borrador.placa && placas.includes(borrador.placa))) local.removeItem(CLAVE_GUARDADO);
  } catch {
    // Sin almacenamiento no hay borrador que lo vuelva a crear.
  }
  Promise.resolve()
    .then(abrirEscaneos)
    .then(async (escaneos) => {
      for (const placa of placas) await escaneos.borrar(placa);
    })
    .catch(() => {});
  return quitado;
}

// Lo que se le pregunta a quien va a quitarla o a ponerla al día. Es el mismo texto en las tres pantallas que traen
// el bloque de la demostración (Trabajos, el tablero y Gastos), y dice TODO lo que se va: desde la fase 3 también los
// gastos, los locales y los recibos, y lo que alguien haya anotado en ella para practicar.
export const PREGUNTA_AL_QUITAR = '¿Quitar la demostración? Se van sus carros, sus empleados y sus gastos, con lo que hayas marcado o anotado en ella. Lo real se queda.';
export const PREGUNTA_AL_PONER_AL_DIA = '¿Poner la demostración al día? Se quitan sus carros, sus empleados y sus gastos y se cargan de nuevo con las fechas de hoy: lo que hayas marcado o anotado en ella se pierde. Lo real se queda.';

// Cambia la demostración que hay por la de hoy: la quita entera y la carga otra vez. Lo que alguien marcó en esos
// carros o anotó en sus gastos se pierde (la pantalla lo dice antes de llamar); lo real no se toca.
export async function actualizarLaDemostracion(almacen, opciones = {}, ahora = new Date()) {
  await quitarLaDemostracion(almacen, opciones);
  return cargarDemo(almacen, ahora);
}

// ---- De quién son los números ----

// Lo que cuentan Empleados, Historial, Gastos y el Panel: lo del taller o lo de la demostración, nunca las dos cosas
// sumadas. La demostración trae 26 carros entregados y $ 38.800.000 cobrados: sumados a lo de un taller de verdad, el
// dueño leería plata que nunca entró (5-dic-2026). Trabajos sí lista los dos juntos, con la marca «demo» en cada
// fila: eso lo decidió Joan el 15-oct, y una lista con marcas no suma nada.
//
// `preferida` es lo que la persona escogió ('real' o 'demo'). Solo se puede escoger (`elegir`) cuando hay de los dos:
// - sin nada real, los números son los de la demostración, y se dice (`nota`);
// - sin demostración que contar, son los del taller. Un carro de muestra de «Ver en 3D» solo, sin nada terminado ni
//   entregado, no es una demostración que contar: en un taller con carros de verdad no entra en ninguna cuenta.
//
// Los gastos y los locales (fase 3) entran en la misma decisión y salen partidos igual. Los pasan todas las pantallas,
// también las que no los cuentan: si no, con un solo recibo de verdad el Panel hablaría del taller y el Historial de la
// demostración, con el mismo interruptor encima.
export function numerosDeQuien(carros, empleados, preferida = 'real', { gastos = [], locales = [] } = {}) {
  const hayReal = [carros, empleados, gastos, locales].some((lista) => lista.some((x) => !x.demo));
  const hayDemo = [carros, empleados, gastos, locales].some((lista) => lista.some((x) => x.demo));
  const demoCuenta = [empleados, gastos, locales].some((lista) => lista.some((x) => x.demo)) || carros.some((c) => c.demo && (c.entregado || Object.values(c.piezas).some((p) => p.estado === 'terminada')));
  const elegir = hayReal && demoCuenta;
  const vista = (!hayReal && hayDemo) || (elegir && preferida === 'demo') ? 'demo' : 'real';
  const suyo = (x) => Boolean(x.demo) === (vista === 'demo');
  return {
    vista,
    elegir,
    carros: carros.filter(suyo),
    empleados: empleados.filter(suyo),
    gastos: gastos.filter(suyo),
    locales: locales.filter(suyo),
    nota: vista === 'demo' ? 'Estos números son de la demostración: carros, empleados y gastos inventados.' : '',
  };
}

// ---- El carro de muestra de cada modelo (pestaña Vehículos) ----

// El carro de demostración de la línea de este modelo (DEM006 para la
// Captiva), o null. Se busca por la línea y no con una placa escrita en la
// tabla MODELOS: así el carro y su modelo no se pueden desencontrar.
//
// Llega sin pintores y sin nada terminado (soloParaVer): "Ver en 3D" lo crea
// solo, sin los empleados de la demostración, y una pieza terminada sin su
// pintor sale "sin pintor" en la nómina. Hasta el 5-dic-2026 era «el carro de
// esa línea que no tiene nada terminado»; en la demostración de un taller
// completo hay varios Logan y varias Spark, y el de muestra va marcado en la
// tabla (demo-taller.js, `muestra`).
export function carroDeMuestra(modelo, ahora = new Date()) {
  const carro = carrosDemo(ahora).find((c) => PLACAS_DE_MUESTRA.includes(c.placa) && modeloDeLaLinea(c) === modelo);
  return carro ? soloParaVer(carro) : null;
}

// "Ver en 3D": deja en el registro el carro de muestra del modelo, y SOLO ese
// (ni el resto de la demostración ni sus empleados). Si ya está, no lo pisa:
// puede tener piezas que alguien marcó para probar. Si es de demostración pero
// ya no le toca el modelo (le cambiaron la línea, o pidieron la carrocería de
// referencia), se le devuelve la línea con sus piezas: si no, "Ver en 3D"
// abriría otra cosa. Un carro real con esa placa no se toca nunca.
// `como`: 'creado', 'estaba', 'arreglado' o 'real'.
export async function asegurarCarroDeMuestra(almacen, modelo, ahora = new Date()) {
  const muestra = carroDeMuestra(modelo, ahora);
  if (!muestra) throw new Error('No hay carro de demostración para ' + modelo.nombre);
  const existente = await almacen.obtener(muestra.placa);
  if (!existente) return { carro: await almacen.guardar(muestra, muestra.actualizado), como: 'creado' };
  if (!existente.demo) return { carro: existente, como: 'real' };
  if (modeloQueLeToca(existente) === modelo) return { carro: existente, como: 'estaba' };
  const { marca, linea, carroceria, medidas } = muestra;
  return { carro: await almacen.guardar({ ...existente, marca, linea, carroceria, medidas, sinModeloDeCatalogo: false }), como: 'arreglado' };
}
