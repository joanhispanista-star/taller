// Estado del visor: qué carro es y qué piezas están marcadas para pintar.
//
// Es lógica pura, sin DOM ni Three.js, para poder probarla en Node y para
// que el registro por placa (la siguiente fase) la reutilice tal cual.
import { NOMBRE_APP } from './marca.js';
import { PIEZAS, PIEZAS_POR_ID, nombreDePieza } from './piezas.js';

export const CLAVE_GUARDADO = 'taller-pintura:visor';

// Salto de línea construido así y no con una secuencia de escape: en el
// equipo donde se escribe este código las herramientas se comen las barras
// invertidas al escribir archivos (ver LEEME.md), y un texto de WhatsApp
// con los saltos rotos llega como un solo renglón.
const NL = String.fromCharCode(10);

// `seleccion` son las piezas para pintar; `terminadas`, las que ya están y la orden nombra
// aparte para que el asistente no las pinte otra vez (ver estadoParaOrden en garaje.js).
export function crearEstado(inicial = {}) {
  const ids = Array.isArray(inicial.seleccion) ? inicial.seleccion : [];
  const listas = Array.isArray(inicial.terminadas) ? inicial.terminadas : [];
  const seleccion = new Set(ids.filter((id) => PIEZAS_POR_ID.has(id)));
  return {
    placa: normalizarPlaca(inicial.placa),
    marca: typeof inicial.marca === 'string' ? inicial.marca.slice(0, 40) : '',
    seleccion,
    // Una pieza no puede estar en las dos listas: si llegara así, manda la de pintar, que
    // es la que pide trabajo y no se puede perder.
    terminadas: new Set(listas.filter((id) => PIEZAS_POR_ID.has(id) && !seleccion.has(id))),
  };
}

// Devuelve true si la pieza quedó marcada, false si quedó desmarcada o no existe.
export function alternarPieza(estado, id) {
  if (!PIEZAS_POR_ID.has(id)) return false;
  if (estado.seleccion.has(id)) {
    estado.seleccion.delete(id);
    return false;
  }
  estado.seleccion.add(id);
  return true;
}

export function limpiarSeleccion(estado) {
  estado.seleccion.clear();
  estado.terminadas.clear();
}

// Cambiar a OTRA placa es cambiar de carro: las piezas marcadas y la marca
// eran del anterior y se limpian (si no, la orden del XYZ789 saldría con el
// capó del ABC123). Pasar de "sin placa" a una placa no limpia nada: es el
// dueño poniéndole nombre al carro que acaba de marcar. Devuelve true si
// limpió algo.
export function cambiarPlaca(estado, texto) {
  const nueva = normalizarPlaca(texto);
  const otroCarro = estado.placa !== '' && nueva !== estado.placa;
  estado.placa = nueva;
  if (!otroCarro) return false;
  const habiaAlgo = estado.seleccion.size > 0 || estado.terminadas.size > 0 || estado.marca !== '';
  estado.seleccion.clear();
  estado.terminadas.clear();
  estado.marca = '';
  return habiaAlgo;
}

// Placas colombianas: tres letras y tres números en carros (ABC123), tres
// letras, dos números y una letra en motos (ABC12D). Aquí solo se limpia lo
// que escribe la persona; la validación estricta llega con el registro.
export function normalizarPlaca(texto) {
  if (typeof texto !== 'string') return '';
  return texto.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

// Como se lee en la placa de verdad: "JRX 248", con el espacio después de
// las tres letras. Es lo que va pintado en la placa del carro en 3D.
export function formatearPlaca(texto) {
  const placa = normalizarPlaca(texto);
  return placa.length > 3 ? placa.slice(0, 3) + ' ' + placa.slice(3) : placa;
}

// En el orden del catálogo, no en el orden en que se tocaron: así la lista
// que recibe el pintor siempre se lee igual (capó, techo, baúl, bómperes,
// lado izquierdo, lado derecho).
export function piezasSeleccionadas(estado) {
  return PIEZAS.filter((p) => estado.seleccion.has(p.id));
}

// `nombreDe` deja poner el nombre según la carrocería (en un hatchback la
// pieza 'baul' se llama compuerta); sin él, los nombres del catálogo.
export function textoParaAsistente(estado, nombreDe = nombreDePieza) {
  const piezas = piezasSeleccionadas(estado);
  const terminadas = estado.terminadas ? PIEZAS.filter((p) => estado.terminadas.has(p.id)) : [];
  const carro = [estado.marca.trim(), estado.placa ? 'placa ' + estado.placa : '']
    .filter(Boolean)
    .join(', ');
  const lineas = ['ORDEN DE PINTURA' + (carro ? ' - ' + carro : '')];
  if (piezas.length === 0 && terminadas.length === 0) {
    lineas.push('Sin piezas marcadas.');
  } else if (piezas.length === 0) {
    lineas.push(terminadas.length === 1 ? 'Nada por pintar: la pieza marcada ya está terminada.' : 'Nada por pintar: las ' + terminadas.length + ' piezas marcadas ya están terminadas.');
  } else {
    lineas.push(piezas.length === 1 ? '1 pieza para pintar:' : piezas.length + ' piezas para pintar:');
    piezas.forEach((p, i) => lineas.push(i + 1 + '. ' + nombreDe(p.id)));
  }
  // Con guion y no con número: lo numerado es lo que hay que hacer, y así no se cuenta
  // de más. Van nombradas para que el asistente vea que no se olvidaron, sino que ya están.
  if (terminadas.length > 0) {
    lineas.push('', terminadas.length === 1 ? 'Ya terminada, no se pinta:' : 'Ya terminadas, no se pintan:');
    for (const p of terminadas) lineas.push('- ' + nombreDe(p.id));
  }
  // El nombre de la app y no el del taller: el del taller se queda en el teléfono (js/marca.js).
  lineas.push('', 'Enviado desde ' + NOMBRE_APP);
  return lineas.join(NL);
}

export function serializar(estado) {
  return JSON.stringify({
    placa: estado.placa,
    marca: estado.marca,
    seleccion: [...estado.seleccion],
    terminadas: [...estado.terminadas],
  });
}

// Nunca revienta: un guardado corrupto o de una versión vieja devuelve un
// estado vacío en vez de dejar la pantalla en blanco.
export function deserializar(texto) {
  try {
    const datos = JSON.parse(texto);
    return crearEstado(datos && typeof datos === 'object' ? datos : {});
  } catch {
    return crearEstado();
  }
}
