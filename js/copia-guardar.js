// Cómo sale del navegador el archivo de la copia. Cada aparato deja un camino, y los otros fallan callados o dejan a la persona
// encerrada (averiguado el 25-dic-2026; sin probar en un iPhone de verdad):
//
// - iPhone y iPad: la hoja de compartir, que trae «Guardar en Archivos». Una descarga, con la app abierta desde la pantalla de
//   inicio, muestra el archivo en una pantalla sin salida (WebKit 290847, sin arreglar). Compartir exige un toque reciente:
//   por eso armar la copia es un toque y guardarla es otro.
// - Android con Chrome al día (132, de enero de 2025): escoger dónde se guarda, que deja ponerla en Google Drive. Ahí
//   compartir no sirve: Chrome no comparte un .zip, y `canShare` dice que sí y `share` falla después (ShareServiceImpl.java).
//   Los computadores con Chrome o Edge van por aquí también.
// - Lo demás (un Android de antes, Firefox, un Mac): una descarga de las de siempre.

// El iPad se presenta como un Mac; lo delata la pantalla táctil.
const esDeApple = ({ userAgent = '', maxTouchPoints = 0 }) => /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);

// Un celular (o una tableta), y no un computador.
export const esCelular = ({ navigator } = globalThis) => esDeApple(navigator) || /Android/.test(navigator.userAgent);

export function comoSeGuarda(archivo, ventana = globalThis) {
  const { navigator } = ventana;
  if (esDeApple(navigator) && navigator.canShare && navigator.canShare({ files: [archivo] })) return 'compartir';
  return ventana.showSaveFilePicker ? 'escoger' : 'descargar';
}

const seArrepintio = (error) => {
  if (error.name === 'AbortError') return false;
  throw error;
};

// Se llama directo desde el toque, sin esperar nada antes. Devuelve false si la persona cerró sin guardar. True quiere decir
// que el teléfono recibió el archivo; dónde quedó, la app no lo puede ver.
export async function guardarArchivo(archivo, ventana = globalThis) {
  const como = comoSeGuarda(archivo, ventana);
  // El archivo solo: con un título o un texto al lado, «Guardar en Archivos» guarda dos cosas.
  if (como === 'compartir') return ventana.navigator.share({ files: [archivo] }).then(() => true, seArrepintio);
  if (como === 'escoger') {
    const sitio = await ventana.showSaveFilePicker({ suggestedName: archivo.name, types: [{ description: 'Copia de Cabina', accept: { 'application/zip': ['.zip'] } }] }).catch(seArrepintio);
    if (!sitio) return false;
    const salida = await sitio.createWritable();
    await salida.write(archivo);
    await salida.close();
    return true;
  }
  const enlace = ventana.document.createElement('a');
  enlace.href = ventana.URL.createObjectURL(archivo);
  enlace.download = archivo.name;
  enlace.click();
  // No de una vez: algunos navegadores todavía lo están leyendo.
  ventana.setTimeout(() => ventana.URL.revokeObjectURL(enlace.href), 60000);
  return true;
}
