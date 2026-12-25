// El archivo de la copia de seguridad (copia.js): un ZIP corriente y sin comprimir. Un ZIP, y no un formato propio, porque se
// abre en cualquier computador: ahí están las fotos y las cuentas del taller aunque un día no haya app. Sin comprimir, porque
// lo que pesa son fotos JPEG, que no se achican más.
//
// Se escribe foto por foto y se lee a pedazos: en un celular, tener todas las fotos en la memoria a la vez cierra la página.

const CABEZA = 0x04034b50; // antes de cada archivo
const EN_EL_INDICE = 0x02014b50; // su renglón en el índice del final
const FIN = 0x06054b50; // la última: cuántos son y dónde empieza el índice
const NOMBRES_UTF8 = 0x0800;
const TOPE = 0xffffffff; // un ZIP de los de siempre no pasa de 4 GB ni de 65.535 archivos

const TABLA = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});

export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = TABLA[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// Lo que quien llama reconoce por el nombre y dice a su manera.
function danado(detalle) {
  return Object.assign(new Error(detalle), { name: 'ZipDanado' });
}

// Escribe números seguidos: 2 y 4 son los bytes que ocupa cada uno.
function numeros(pares) {
  const vista = new DataView(new ArrayBuffer(pares.reduce((suma, [, ancho]) => suma + ancho, 0)));
  let i = 0;
  for (const [valor, ancho] of pares) {
    if (ancho === 2) vista.setUint16(i, valor, true);
    else vista.setUint32(i, valor, true);
    i += ancho;
  }
  return vista.buffer;
}

export function empezarZip(fecha = new Date()) {
  const hora = (fecha.getHours() << 11) | (fecha.getMinutes() << 5) | (fecha.getSeconds() >> 1);
  const dia = ((fecha.getFullYear() - 1980) << 9) | ((fecha.getMonth() + 1) << 5) | fecha.getDate();
  const partes = [];
  const indice = [];
  let largo = 0;
  return {
    // Cada archivo queda en un Blob apenas entra, que el navegador guarda fuera de la memoria de la página.
    agregar(nombre, contenido) {
      const bytes = contenido instanceof Uint8Array ? contenido : new Uint8Array(contenido);
      const letras = new TextEncoder().encode(nombre);
      const datos = numeros([[20, 2], [NOMBRES_UTF8, 2], [0, 2], [hora, 2], [dia, 2], [crc32(bytes), 4], [bytes.length, 4], [bytes.length, 4], [letras.length, 2], [0, 2]]);
      indice.push(numeros([[EN_EL_INDICE, 4], [20, 2]]), datos, numeros([[0, 2], [0, 2], [0, 2], [0, 4], [largo, 4]]), letras);
      const parte = new Blob([numeros([[CABEZA, 4]]), datos, letras, bytes]);
      partes.push(parte);
      largo += parte.size;
      if (largo > TOPE || partes.length > 0xffff) throw new Error('La copia es muy grande para un solo archivo.');
    },
    terminar() {
      const final = new Blob(indice);
      return new Blob([...partes, final, numeros([[FIN, 4], [0, 2], [0, 2], [partes.length, 2], [partes.length, 2], [final.size, 4], [largo, 4], [0, 2]])], { type: 'application/zip' });
    },
  };
}

// Abre un ZIP sin leer lo que trae: solo el índice, que va al final. Cada archivo se lee cuando se pide, y ahí se comprueba
// con su suma de control. Un archivo cortado no tiene el final, y en uno al que le falta un pedazo el índice no está donde dice.
export async function leerZip(archivo) {
  const dame = async (de, a) => new DataView(await archivo.slice(de, a).arrayBuffer());
  const desde = Math.max(0, archivo.size - 22 - 0xffff);
  const cola = await dame(desde, archivo.size);
  let f = cola.byteLength - 22;
  while (f >= 0 && cola.getUint32(f, true) !== FIN) f--;
  if (f < 0) throw danado('No tiene el final de un ZIP.');
  const cuantos = cola.getUint16(f + 10, true);
  const pesaIndice = cola.getUint32(f + 12, true);
  const dondeIndice = cola.getUint32(f + 16, true);

  const vista = await dame(dondeIndice, dondeIndice + pesaIndice);
  const archivos = new Map();
  for (let i = 0, n = 0; n < cuantos; n++) {
    if (i + 46 > vista.byteLength || vista.getUint32(i, true) !== EN_EL_INDICE) throw danado('El índice está dañado.');
    const letras = vista.getUint16(i + 28, true);
    const nombre = new TextDecoder().decode(new Uint8Array(vista.buffer, i + 46, letras));
    archivos.set(nombre, {
      clave: vista.getUint16(i + 8, true) & 1,
      metodo: vista.getUint16(i + 10, true),
      suma: vista.getUint32(i + 16, true),
      ocupa: vista.getUint32(i + 20, true),
      pesa: vista.getUint32(i + 24, true),
      donde: vista.getUint32(i + 42, true),
    });
    i += 46 + letras + vista.getUint16(i + 30, true) + vista.getUint16(i + 32, true);
  }

  return {
    nombres: [...archivos.keys()],
    pesa: (nombre) => archivos.get(nombre)?.pesa ?? 0,
    async leer(nombre) {
      const a = archivos.get(nombre);
      if (!a) throw danado('Falta ' + nombre + '.');
      const cabeza = await dame(a.donde, a.donde + 30);
      if (a.clave || cabeza.byteLength < 30 || cabeza.getUint32(0, true) !== CABEZA) throw danado('No se puede leer ' + nombre + '.');
      const inicio = a.donde + 30 + cabeza.getUint16(26, true) + cabeza.getUint16(28, true);
      let bytes = new Uint8Array(await archivo.slice(inicio, inicio + a.ocupa).arrayBuffer());
      if (a.metodo === 8) bytes = await inflar(bytes, a.pesa, nombre);
      else if (a.metodo !== 0) throw danado('No se puede leer ' + nombre + '.');
      if (bytes.length !== a.pesa || crc32(bytes) !== a.suma) throw danado('Está dañado ' + nombre + '.');
      return bytes;
    },
  };
}

// Uno que otro programa volvió a comprimir: en el iPhone, tocar el ZIP en «Archivos» lo vuelve una carpeta, y la persona la
// comprime otra vez. El descompresor es el mismo de los escaneos.
async function inflar(bytes, pesa, nombre) {
  const { inflateSync } = await import('./vendor/libs/fflate.module.js');
  try {
    return inflateSync(bytes, { out: new Uint8Array(pesa) });
  } catch {
    throw danado('Está dañado ' + nombre + '.');
  }
}
