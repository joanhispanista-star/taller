// Los dos nombres que salen en el letrero: el de la app y el del taller que la usa.
//
// El de la app es «Cabina» desde el 5-dic-2026 (antes «Taller de Pintura», que era
// provisional): lo escogió Joan. Vive aquí y en los títulos de las páginas y el manifest;
// pruebas/letrero.test.js falla si alguno se queda con otro.
//
// El del taller NO está en el código: lo escribe cada taller en su teléfono (tocando el
// letrero) y se guarda en ese teléfono, en localStorage. Así una misma app publicada le
// sirve a cualquier taller sin llevar la marca de ninguno, y el nombre de un negocio de
// verdad nunca viaja a GitHub ni a ninguna parte.
//
// Puro: sin pantalla ni navegador, para probarlo en Node. La pantalla es js/letrero.js.

export const NOMBRE_APP = 'Cabina';
// El oficio, debajo del nombre del taller: lo que dice el letrero de una fachada.
export const OFICIO = 'Latonería y pintura';

// Con el mismo prefijo de las otras claves de la app ('taller-pintura:visor'). No se
// renombra aunque la app ya no se llame así: cambiarla le borraría el nombre a quien ya lo puso.
export const CLAVE_TALLER = 'taller-pintura:taller';

// «Latonería y Pintura El Diamante» son 31 letras: con 30 se le cortaba la última al
// guardarlo. Con la letra más chica caben unas 35 en un celular angosto; de ahí a 40 el
// letrero lo termina con puntos, pero el nombre queda guardado entero.
export const LARGO_MAXIMO = 40;

// De la letra más grande a la más chica (css: .letrero-nombre[data-talla]).
export const TALLAS = ['grande', 'media', 'chica', 'minima'];

// Los caracteres raros van nombrados por su número y no con una secuencia de escape: en el
// equipo donde se escribe este código las herramientas se comen las barras invertidas al
// escribir archivos (ver LEEME.md), y aquí llegaron a dejar un separador de línea suelto
// dentro de una expresión regular, que es un error de sintaxis.
const letra = (codigo) => String.fromCharCode(codigo);
const tramo = (desde, hasta) => letra(desde) + '-' + letra(hasta);
// Saltos de línea y caracteres de control.
const DE_CONTROL = new RegExp('[' + tramo(0x0000, 0x001f) + tramo(0x007f, 0x009f) + letra(0x2028) + letra(0x2029) + ']', 'g');
// Lo que no se ve: el espacio de ancho cero, las marcas de dirección del texto y la marca de orden de bytes.
const INVISIBLES = new RegExp('[' + letra(0x200b) + letra(0x200e) + letra(0x200f) + tramo(0x202a, 0x202e) + tramo(0x2060, 0x206f) + letra(0xfeff) + ']', 'g');
// Las tildes y diéresis sueltas que quedan al separar una letra de su tilde (NFD).
const TILDES = new RegExp('[' + tramo(0x0300, 0x036f) + ']', 'g');
// Todo lo que es un espacio, seguido: el corriente, el que no parte renglón, los de imprenta.
const ESPACIOS = new RegExp('[ ' + letra(0x00a0) + letra(0x1680) + tramo(0x2000, 0x200a) + letra(0x202f) + letra(0x205f) + letra(0x3000) + ']+', 'g');

// Lo que la persona escribió, listo para guardar: un nombre pegado desde WhatsApp trae
// saltos de línea (se vuelven un espacio) y a veces marcas invisibles de dirección del
// texto (se quitan: no se ven y pueden voltear las letras). Queda con un solo espacio
// entre palabras y cortado al largo máximo, contando por letras y no por unidades de
// JavaScript para no partir un emoji por la mitad.
export function limpiarNombre(texto) {
  const limpio = String(texto ?? '')
    .normalize('NFC')
    .replace(DE_CONTROL, ' ')
    .replace(INVISIBLES, '')
    .replace(ESPACIOS, ' ')
    .trim();
  return Array.from(limpio).slice(0, LARGO_MAXIMO).join('').trim();
}

// El nombre guardado en este teléfono, o '' si no hay (o si lo guardado está dañado o el
// navegador no deja leer: una ventana de incógnito de Safari lanza al tocar localStorage).
export function leerTaller(almacen) {
  try {
    const crudo = almacen && almacen.getItem(CLAVE_TALLER);
    if (!crudo) return '';
    const dato = JSON.parse(crudo);
    return dato && typeof dato.nombre === 'string' ? limpiarNombre(dato.nombre) : '';
  } catch {
    return '';
  }
}

// Guarda el nombre (vacío = quitarlo: el letrero vuelve a decir el de la app). Devuelve
// lo que quedó y si de verdad se guardó: la pantalla no puede pintar un nombre que al
// recargar ya no va a estar.
export function guardarTaller(almacen, texto) {
  const nombre = limpiarNombre(texto);
  try {
    if (!almacen) return { nombre, guardado: false };
    if (nombre) almacen.setItem(CLAVE_TALLER, JSON.stringify({ nombre }));
    else almacen.removeItem(CLAVE_TALLER);
    return { nombre, guardado: true };
  } catch {
    return { nombre, guardado: false };
  }
}

// La letra con la que arranca un nombre según su largo: un rotulista achica las letras
// antes que cortar el nombre. La pantalla todavía la baja si con esa no cabe (una M ocupa
// el doble que una I, y eso solo se sabe midiendo).
export function tallaDelNombre(nombre) {
  const largo = Array.from(nombre).length;
  if (largo <= 12) return TALLAS[0];
  if (largo <= 16) return TALLAS[1];
  if (largo <= 22) return TALLAS[2];
  return TALLAS[3];
}

// Sin tildes y en minúsculas, para comparar: «LATONERIA» y «Latonería» son lo mismo.
const sinTildes = (texto) => texto.normalize('NFD').replace(TILDES, '').toLowerCase();

// ¿El nombre ya dice el oficio? («Latonería y Pintura El Diamante», «Pinturas Díaz»).
function yaDiceElOficio(nombre) {
  const llano = sinTildes(nombre);
  return llano.includes('latoner') || llano.includes('pintura');
}

// Lo que dice el letrero. `bajo` va por partes para que la pantalla resalte el nombre de
// la app sin armar HTML con lo que escribió la persona (todo entra como texto).
export function textosDelLetrero(nombreDelTaller) {
  const taller = limpiarNombre(nombreDelTaller);
  if (!taller) {
    return {
      nombre: NOMBRE_APP,
      talla: TALLAS[0],
      bajo: [{ texto: 'Toca para poner el nombre del taller' }],
      etiqueta: NOMBRE_APP + '. Toca para poner el nombre del taller.',
    };
  }
  // Un letrero no repite: si el nombre ya trae el oficio, debajo va solo la app.
  const bajo = yaDiceElOficio(taller)
    ? [{ texto: 'Con ' }, { texto: NOMBRE_APP, fuerte: true }]
    : [{ texto: OFICIO + ' · con ' }, { texto: NOMBRE_APP, fuerte: true }];
  return {
    nombre: taller,
    talla: tallaDelNombre(taller),
    bajo,
    etiqueta: taller + ', con ' + NOMBRE_APP + '. Toca para cambiar el nombre del taller.',
  };
}

// El título de la pestaña del navegador: «Cabina · Trabajos».
export function tituloDePagina(seccion) {
  return seccion ? NOMBRE_APP + ' · ' + seccion : NOMBRE_APP;
}
