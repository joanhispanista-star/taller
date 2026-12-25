// La copia de seguridad (fase 5, 25-dic-2026): saca a un archivo lo que el taller tiene en este teléfono, y lo vuelve a meter en
// este mismo, en otro o en otra dirección web. No pasa por ningún servidor.
//
// Qué entra: los carros con sus piezas, su mecánica, sus fotos y su escaneo; los empleados; los gastos con sus recibos; los
// locales; el nombre del taller, y el carro sin placa que esté a medias. Qué no: la demostración, y lo que la app vuelve a
// bajar sola (los modelos de catálogo y el reconocedor de fotos).
//
// Volver a meterla es JUNTAR: entra lo que falta, un carro que está en los dos lados se queda con la versión que se tocó de
// última, y lo demás que ya está aquí no se toca. Nada se borra, y meter dos veces la misma no repite nada.
//
// Sin pantalla: la pantalla es copia-pantalla.js. El archivo, por dentro, es de copia-zip.js.

import { CLAVE_GUARDADO, normalizarPlaca } from './estado.js';
import { PIEZAS_POR_ID } from './piezas.js';
import { PIEZA_CARRO, VERSION_BD, crearCarro, crearEmpleado, deserializarCarro, serializarCarro } from './garaje.js';
import { crearGasto, crearLocal } from './gastos.js';
import { guardarTaller, leerTaller, limpiarNombre } from './marca.js';
import { aBytes, seCayoLaConexion } from './conexion-bd.js';
import { empezarZip, leerZip } from './copia-zip.js';

// Sube solo si una app de antes no pudiera leer el archivo nuevo. Junto con VERSION_BD, es lo que hace que una app vieja diga
// «actualiza» en vez de meter la mitad.
export const FORMATO = 1;
const QUE_ES = 'copia de Cabina';

// ---------- Lo que se le pide a la base ----------

// Lo que la copia necesita y el registro no tenía: van por la misma conexión (abrirAlmacen, garaje.js), que se reabre si se
// cae. `donde` es 'fotos' o 'recibos'.
export function operacionesDeCopia({ transaccion, pedir, esperarTransaccion }) {
  const en = (nombre) => transaccion(nombre, 'readonly').objectStore(nombre);
  return {
    // Cuáles fotos tiene un carro, sin traerlas.
    clavesDeFotos: (placa) => pedir(en('fotos').index('placa').getAllKeys(placa)),
    verImagen: (donde, id) => pedir(en(donde).get(id)),

    // Se espera a que la transacción termine y no solo a que la base conteste: cuando no hay espacio, el teléfono a veces dice
    // que sí y se arrepiente al final.
    async agregarImagen(donde, registro) {
      const tx = transaccion(donde, 'readwrite');
      const [id] = await Promise.all([pedir(tx.objectStore(donde).add(registro)), esperarTransaccion(tx)]);
      return id;
    },
    async borrarImagen(donde, id) {
      const tx = transaccion(donde, 'readwrite');
      tx.objectStore(donde).delete(id);
      await esperarTransaccion(tx);
    },

    // Todo lo que no es imagen, en UNA transacción: o queda todo o no queda nada. Un recibo que ya estuviera con el número de
    // un gasto que apenas entra es de una vez que se apagó en la mitad: se cambia por el de ahora.
    async ponerRegistros({ carros, empleados, gastos, locales }) {
      const tx = transaccion(['carros', 'empleados', 'gastos', 'locales', 'recibos'], 'readwrite');
      const fin = esperarTransaccion(tx);
      for (const [nombre, lista] of Object.entries({ carros, empleados, gastos, locales })) {
        for (const registro of lista) tx.objectStore(nombre).put(registro);
      }
      const recibos = tx.objectStore('recibos');
      for (const gasto of gastos) {
        for (const id of await pedir(recibos.index('gasto').getAllKeys(gasto.id))) if (id !== gasto.recibo) recibos.delete(id);
      }
      await fin;
    },
  };
}

// ---------- El carro que está en el borrador ----------

// El borrador (visor.js) es el espejo del último carro abierto. Tiene algo que no está en otra parte en dos casos: un carro
// que todavía no tiene placa, y uno que se siguió marcando mientras el registro no respondía.
function leerBorrador(local) {
  try {
    return deserializarCarro(local.getItem(CLAVE_GUARDADO));
  } catch {
    return crearCarro();
  }
}

const sinPlacaYConAlgo = (carro) => !carro.placa && (Object.keys(carro.piezas).length > 0 || Boolean(carro.mecanica));
const vaAdelante = (borrador, registrado) => Boolean(borrador.placa) && !borrador.demo && !(registrado && registrado.actualizado >= borrador.actualizado);

// ---------- Hacerla ----------

const sinDemo = (lista) => lista.filter((x) => !x.demo);

// Lo que va en la copia; de las imágenes y los escaneos, solo cuáles son.
async function loQueVa({ almacen, escaneos, local }) {
  let carros = sinDemo(await almacen.listar());
  const borrador = leerBorrador(local);
  if (vaAdelante(borrador, carros.find((c) => c.placa === borrador.placa))) carros = [borrador, ...carros.filter((c) => c.placa !== borrador.placa)];
  const placas = new Set(carros.map((c) => c.placa));
  const fotos = [];
  for (const placa of placas) fotos.push(...(await almacen.clavesDeFotos(placa)));
  const gastos = sinDemo(await almacen.listarGastos());
  return {
    taller: leerTaller(local),
    borrador: sinPlacaYConAlgo(borrador) ? borrador : null,
    carros,
    fotos,
    empleados: sinDemo(await almacen.listarEmpleados()),
    gastos,
    recibos: gastos.map((g) => g.recibo).filter(Boolean),
    locales: sinDemo(await almacen.listarLocales()),
    escaneos: (await escaneos.placas()).filter((placa) => placas.has(placa)),
  };
}

const ALMACENES = ['carros', 'fotos', 'gastos', 'recibos', 'locales', 'empleados', 'escaneos'];
const contar = (datos) => ({ ...Object.fromEntries(ALMACENES.map((n) => [n, datos[n].length])), sinPlaca: datos.borrador ? 1 : 0 });

// Las cuentas de lo que entraría, sin leer ni una foto.
export async function contarLoQueHay(telefono) {
  return contar(await loQueVa(telefono));
}

// El tipo de una imagen va en la terminación de su archivo, para que se abra con dos toques en un computador.
const terminacionDe = (tipo) => (tipo === 'image/jpeg' ? 'jpg' : tipo.replace('image/', ''));
const tipoDe = (ruta) => {
  const terminacion = ruta.slice(ruta.lastIndexOf('.') + 1);
  return 'image/' + (terminacion === 'jpg' ? 'jpeg' : terminacion);
};
// Y el de los números de una malla (escaneos.js), también.
const NUMEROS = { f32: Float32Array, u32: Uint32Array, u16: Uint16Array, u8: Uint8Array };

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const diaDe = (fecha) => fecha.getDate() + '-' + MESES[fecha.getMonth()] + '-' + fecha.getFullYear();

const leeme = (taller, fecha) => `Copia de seguridad de Cabina${taller ? ' · ' + taller : ''}
Hecha el ${diaDe(fecha)}.

Para recuperarla: abre Cabina, entra a «Copia de seguridad» y toca «Buscar el archivo».
Escoge el archivo .zip completo, sin cambiarle nada.

Las fotos están en la carpeta «fotos», una carpeta por placa, y los recibos en «recibos».
Aquí van las placas, las fotos y la plata del taller: no se lo mandes a nadie que no deba verlas.
`;

// Arma el archivo. Va foto por foto: nunca hay dos en la memoria. `avanza(van, total)` es para la pantalla. Devuelve
// { archivo, resumen, perdidas }: las perdidas son las imágenes que este teléfono ya no pudo leer; por una dañada no se queda
// el taller sin copia, pero la pantalla lo dice.
export async function hacerCopia({ almacen, escaneos, local, ahora = new Date(), avanza = () => {} }) {
  const va = await loQueVa({ almacen, escaneos, local });
  const zip = empezarZip(ahora);
  const datos = { que: QUE_ES, formato: FORMATO, base: VERSION_BD, creada: ahora.toISOString(), ...va, fotos: [], recibos: [], escaneos: [] };
  const total = va.fotos.length + va.recibos.length + va.escaneos.length;
  let van = 0;
  let perdidas = 0;

  const meterImagen = async (valor, nombre) => {
    const { bytes, tipo } = await aBytes(valor);
    const ruta = nombre + '.' + terminacionDe(tipo);
    zip.agregar(ruta, bytes);
    return ruta;
  };
  // La grande y la chica. Si son la misma, va una sola vez.
  const meterFoto = async ({ foto, miniatura, id, ...registro }, nombre) => {
    const grande = await meterImagen(foto, nombre);
    return { ...registro, foto: grande, chica: miniatura && miniatura !== foto ? await meterImagen(miniatura, nombre + '-chica') : grande };
  };
  const meterEscaneo = async (placa) => {
    const { textura, ...registro } = await escaneos.obtener(placa);
    const nombre = 'escaneos/' + placa + '/';
    const archivos = {};
    for (const [campo, valor] of Object.entries(registro)) {
      if (!ArrayBuffer.isView(valor)) continue;
      archivos[campo] = nombre + campo + '.' + Object.keys(NUMEROS).find((n) => valor instanceof NUMEROS[n]);
      zip.agregar(archivos[campo], new Uint8Array(valor.buffer, valor.byteOffset, valor.byteLength));
      delete registro[campo];
    }
    if (textura) archivos.textura = await meterImagen(textura, nombre + 'textura');
    return { ...registro, archivos };
  };
  const cadaUno = async (lista, destino, hacer) => {
    for (const cual of lista) {
      try {
        destino.push(await hacer(cual));
      } catch (e) {
        // Si lo que se cayó es la base, no hay copia que valga: faltarían todas.
        if (seCayoLaConexion(e)) throw e;
        console.warn('No se pudo leer para la copia:', cual, e);
        perdidas += 1;
      }
      avanza(++van, total);
    }
  };

  await cadaUno(va.fotos, datos.fotos, async (id) => {
    const registro = await almacen.verImagen('fotos', id);
    return meterFoto(registro, 'fotos/' + registro.placa + '/' + id + '-' + registro.pieza);
  });
  await cadaUno(va.recibos, datos.recibos, async (id) => meterFoto(await almacen.verImagen('recibos', id), 'recibos/' + id));
  await cadaUno(va.escaneos, datos.escaneos, meterEscaneo);

  const texto = (t) => new TextEncoder().encode(t);
  zip.agregar('LEEME.txt', texto(leeme(va.taller, ahora)));
  zip.agregar('cabina.json', texto(JSON.stringify(datos)));
  return { archivo: new File([zip.terminar()], 'Cabina ' + diaDe(ahora) + '.zip', { type: 'application/zip' }), resumen: contar(datos), perdidas };
}

// ---------- Abrirla ----------

const POR_QUE_NO = {
  danada: 'Este archivo está dañado o quedó incompleto, y no se metió nada. Búscalo otra vez donde lo guardaste, o usa una copia anterior.',
  'otra-cosa': 'Este archivo no es una copia de Cabina. Busca uno que se llame «Cabina» con una fecha y termine en .zip.',
  'mas-nueva': 'Esta copia la hizo una versión más nueva de Cabina, y no se metió nada. Actualiza la app en este teléfono y vuelve a buscar el archivo.',
  'no-esta': 'El archivo ya no se deja leer: lo movieron, lo borraron o la nube lo quitó de aquí. Toca «Cancelar» y búscalo otra vez.',
};
const copiaMala = (motivo) => Object.assign(new Error(POR_QUE_NO[motivo]), { name: 'CopiaMala', motivo });

// Lo que trae el archivo pasa por las mismas reglas de la app: lo que no conoce se cae, y nada raro llega a la base.
function limpiar(datos) {
  const lista = (x) => (Array.isArray(x) ? x.filter((y) => y && typeof y === 'object') : []);
  const carros = lista(datos.carros).map((c) => crearCarro(c)).filter((c) => c.placa && !c.demo);
  const gastos = lista(datos.gastos).map((g) => ({ ...crearGasto(g), recibo: 0 })).filter((g) => !g.demo);
  const placas = new Set(carros.map((c) => c.placa));
  const conGasto = new Set(gastos.map((g) => g.id));
  const imagen = (f) => ({ ancho: Number(f.ancho) || 0, alto: Number(f.alto) || 0, creado: String(f.creado || datos.creada), foto: String(f.foto), chica: String(f.chica || f.foto) });
  const borrador = datos.borrador && typeof datos.borrador === 'object' ? crearCarro(datos.borrador) : null;
  return {
    creada: datos.creada,
    taller: typeof datos.taller === 'string' ? limpiarNombre(datos.taller) : '',
    borrador: borrador && sinPlacaYConAlgo(borrador) ? borrador : null,
    carros,
    // Una pieza que esta app no conoce no bota la foto: queda como una del carro entero.
    fotos: lista(datos.fotos)
      .map((f) => ({ placa: normalizarPlaca(f.placa), pieza: PIEZAS_POR_ID.has(f.pieza) ? f.pieza : PIEZA_CARRO, automatica: f.automatica === true, ...imagen(f) }))
      .filter((f) => placas.has(f.placa)),
    empleados: lista(datos.empleados).map((e) => crearEmpleado(e)).filter((e) => e.nombre && !e.demo),
    gastos,
    recibos: lista(datos.recibos).map((r) => ({ gasto: r.gasto, ...imagen(r) })).filter((r) => conGasto.has(r.gasto)),
    locales: lista(datos.locales).map((l) => crearLocal(l)).filter((l) => l.nombre && !l.demo),
    escaneos: lista(datos.escaneos).filter((e) => placas.has(e.placa) && e.archivos),
  };
}

// Abre el archivo y lo revisa ENTERO antes de decir que sirve: cada foto se lee y se compara con su suma de control. Lo que
// está dañado, cortado, es de otra cosa o viene de una app más nueva se rechaza aquí, con un error 'CopiaMala' que ya trae el
// mensaje para la persona. Aquí no se escribe nada.
export async function abrirCopia(archivo, { avanza = () => {} } = {}) {
  try {
    const zip = await leerZip(archivo);
    // Si alguien lo abrió y lo volvió a comprimir, todo viene dentro de una carpeta.
    const indice = zip.nombres.find((n) => /(^|[/])cabina[.]json$/.test(n));
    if (!indice) throw copiaMala('otra-cosa');
    const datos = JSON.parse(new TextDecoder().decode(await zip.leer(indice)));
    if (!datos || datos.que !== QUE_ES) throw copiaMala('otra-cosa');
    if (!(datos.formato <= FORMATO && datos.base <= VERSION_BD)) throw copiaMala('mas-nueva');
    const carpeta = indice.slice(0, -'cabina.json'.length);
    const copia = { ...limpiar(datos), leer: (ruta) => zip.leer(carpeta + ruta), pesa: (ruta) => zip.pesa(carpeta + ruta) };
    const rutas = new Set([...copia.fotos, ...copia.recibos].flatMap((f) => [f.foto, f.chica]).concat(copia.escaneos.flatMap((e) => Object.values(e.archivos))));
    let van = 0;
    for (const ruta of rutas) {
      await copia.leer(ruta);
      avanza(++van, rutas.size);
    }
    // De aquí en adelante, si no se puede leer es que el archivo se fue: ya se vio que estaba sano.
    const leer = (ruta) => copia.leer(ruta).catch(() => { throw copiaMala('no-esta'); });
    return { ...copia, leer, resumen: contar(copia) };
  } catch (e) {
    if (e.name !== 'ZipDanado' && !(e instanceof SyntaxError)) throw e;
    // Un ZIP que no abre es una copia dañada; lo que ni empieza como un ZIP nunca fue una copia.
    const principio = new Uint8Array(await archivo.slice(0, 2).arrayBuffer());
    throw copiaMala(principio[0] === 0x50 && principio[1] === 0x4b ? 'danada' : 'otra-cosa');
  }
}

// ---------- Compararla con lo que hay aquí ----------

// Dos registros de los que no guardan cuándo se tocaron (empleados, gastos, locales) son el mismo si dicen lo mismo. El número
// del recibo no cuenta, que es de cada teléfono; que tenga recibo, sí.
const loQueDice = (x, conRecibo) => JSON.stringify({ ...x, recibo: conRecibo });

// Qué pasaría al meterla aquí. No escribe nada: es lo que la pantalla muestra antes de preguntar, y lo que meterCopia hace.
export async function compararCopia(copia, { almacen, escaneos, local }) {
  const aqui = new Map(sinDemo(await almacen.listar()).map((c) => [c.placa, c]));
  const carros = { entran: [], cambian: [], seQuedan: [] };
  for (const carro of copia.carros) {
    const suyo = aqui.get(carro.placa);
    if (!suyo) carros.entran.push(carro);
    else if (carro.actualizado > suyo.actualizado) carros.cambian.push(carro);
    else if (carro.actualizado < suyo.actualizado) carros.seQuedan.push(carro);
  }

  // Una foto es la misma si es de la misma pieza, del mismo instante y pesa lo mismo.
  const fotos = [];
  for (const { placa } of copia.carros) {
    const suyas = new Set((await almacen.listarFotos(placa)).map((f) => [f.pieza, f.creado, f.foto && f.foto.size].join()));
    for (const f of copia.fotos) if (f.placa === placa && !suyas.has([f.pieza, f.creado, copia.pesa(f.foto)].join())) fotos.push(f);
  }

  const conRecibo = new Set(copia.recibos.map((r) => r.gasto));
  let distintos = 0;
  const losQueFaltan = (deLaCopia, deAqui) => {
    const porId = new Map(deAqui.map((x) => [x.id, x]));
    return deLaCopia.filter((x) => {
      const suyo = porId.get(x.id);
      if (suyo && loQueDice(suyo, Boolean(suyo.recibo)) !== loQueDice(x, conRecibo.has(x.id))) distintos += 1;
      return !suyo;
    });
  };
  const empleados = losQueFaltan(copia.empleados, await almacen.listarEmpleados());
  const locales = losQueFaltan(copia.locales, await almacen.listarLocales());
  const gastos = losQueFaltan(copia.gastos, await almacen.listarGastos());
  const entranGastos = new Set(gastos.map((g) => g.id));

  const conEscaneo = new Set(await escaneos.placas());
  const losEscaneos = [];
  for (const e of copia.escaneos) if (!conEscaneo.has(e.placa) || e.creado > (await escaneos.obtener(e.placa)).creado) losEscaneos.push(e);

  const plan = {
    carros,
    fotos,
    empleados,
    locales,
    gastos,
    recibos: copia.recibos.filter((r) => entranGastos.has(r.gasto)),
    escaneos: losEscaneos,
    distintos,
    taller: Boolean(copia.taller) && !leerTaller(local),
    sinPlaca: '',
  };
  if (copia.borrador) {
    const suyo = leerBorrador(local);
    const ocupado = sinPlacaYConAlgo(suyo) || vaAdelante(suyo, aqui.get(suyo.placa));
    plan.sinPlaca = !ocupado ? 'entra' : serializarCarro(suyo) === serializarCarro(copia.borrador) ? 'igual' : 'se-queda';
  }
  const entraAlgo = [carros.entran, carros.cambian, fotos, empleados, locales, gastos, losEscaneos].some((l) => l.length > 0);
  plan.nada = !entraAlgo && !plan.taller && plan.sinPlaca !== 'entra';
  return plan;
}

// ---------- Meterla ----------

const imagenDe = async (copia, ruta) => ({ bytes: (await copia.leer(ruta)).buffer, tipo: tipoDe(ruta) });

async function conSusImagenes(copia, { foto, chica, ...registro }) {
  const grande = await imagenDe(copia, foto);
  return { ...registro, foto: grande, miniatura: chica === foto ? grande : await imagenDe(copia, chica) };
}

async function conSuMalla(copia, { archivos, ...registro }) {
  const escaneo = { ...registro };
  for (const [campo, ruta] of Object.entries(archivos)) {
    const Numeros = NUMEROS[ruta.slice(ruta.lastIndexOf('.') + 1)];
    escaneo[campo] = Numeros ? new Numeros((await copia.leer(ruta)).buffer) : await imagenDe(copia, ruta);
  }
  return escaneo;
}

// Hace lo que dice el plan. Primero lo que pesa, que mientras no esté su carro o su gasto ninguna pantalla lo muestra; y al
// final, de un solo golpe, los registros. Si algo falla (casi siempre, que no hay espacio) se quita lo que se alcanzó a poner
// y el teléfono queda como estaba. Si se apaga en la mitad, meterla otra vez completa lo que falta.
export async function meterCopia(copia, plan, { almacen, escaneos, local, avanza = () => {} }) {
  const total = plan.fotos.length + plan.recibos.length + plan.escaneos.length;
  let van = 0;
  const deshacer = [];
  const ponerImagen = async (donde, registro) => {
    const id = await almacen.agregarImagen(donde, await conSusImagenes(copia, registro));
    deshacer.push(() => almacen.borrarImagen(donde, id));
    avanza(++van, total);
    return id;
  };
  try {
    for (const foto of plan.fotos) await ponerImagen('fotos', foto);
    const recibos = new Map();
    for (const recibo of plan.recibos) recibos.set(recibo.gasto, await ponerImagen('recibos', recibo));
    for (const registro of plan.escaneos) {
      const { placa } = registro;
      const antes = await escaneos.obtener(placa);
      deshacer.push(() => (antes ? escaneos.guardar(placa, antes, antes) : escaneos.borrar(placa)));
      await escaneos.guardar(placa, await conSuMalla(copia, registro), registro);
      avanza(++van, total);
    }
    if (plan.taller) {
      deshacer.push(() => guardarTaller(local, ''));
      guardarTaller(local, copia.taller);
    }
    if (plan.sinPlaca === 'entra') {
      const antes = local.getItem(CLAVE_GUARDADO);
      deshacer.push(() => (antes === null ? local.removeItem(CLAVE_GUARDADO) : local.setItem(CLAVE_GUARDADO, antes)));
      local.setItem(CLAVE_GUARDADO, serializarCarro(copia.borrador));
    }
    const carros = [...plan.carros.entran, ...plan.carros.cambian];
    const gastos = plan.gastos.map((g) => ({ ...g, recibo: recibos.get(g.id) || 0 }));
    await almacen.ponerRegistros({ carros, empleados: plan.empleados, gastos, locales: plan.locales });
    return { ...contar({ ...plan, carros }), sinPlaca: plan.sinPlaca === 'entra' ? 1 : 0 };
  } catch (e) {
    for (const volver of deshacer.reverse()) {
      try {
        await volver();
      } catch (otro) {
        console.warn('Al deshacer la copia:', otro);
      }
    }
    throw e;
  }
}
