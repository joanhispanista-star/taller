// Lo que Trabajos dice de la copia de seguridad: de cuándo es la última y si ya toca otra. Va aparte de copia.js, que pesa
// 20 KB: Trabajos carga esto siempre y tiene que abrir al instante.
const CLAVE_COPIA = 'taller-pintura:copia';

// Cuántos días se esperan: la primera se pide a los dos de tener algo anotado; las demás, cada semana.
const PRIMERA = 2;
const SIGUIENTES = 7;

const inicioDelDia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const diasDesde = (iso, ahora) => Math.max(0, Math.round((inicioDelDia(ahora) - inicioDelDia(new Date(iso))) / 86400000));
const cuantos = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);

// En una ventana de incógnito de Safari, con solo nombrar localStorage lanza.
export function almacenDelNavegador() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

// Por días del calendario: lo de anoche es «ayer», aunque hayan pasado diez horas.
export function haceCuanto(iso, ahora = new Date()) {
  const dias = diasDesde(iso, ahora);
  return ['hoy', 'ayer'][dias] || 'hace ' + dias + ' días';
}

// De cuándo es la última copia de lo que hay en este teléfono, o '' si no hay ninguna anotada.
export function ultimaCopia(local) {
  try {
    const guardada = local.getItem(CLAVE_COPIA) || '';
    return Number.isNaN(Date.parse(guardada)) ? '' : guardada;
  } catch {
    return '';
  }
}

// Volver a meter una copia vieja no borra que hay otra más nueva. Una anotada con el reloj adelantado no cuenta: si no, le
// ganaría a todas las que vengan.
export function anotarCopia(local, creada, ahora = new Date()) {
  const antes = ultimaCopia(local);
  if (antes > creada && antes <= ahora.toISOString()) return;
  try {
    local.setItem(CLAVE_COPIA, creada);
  } catch {
    // Sin dónde anotarla, la app la volverá a pedir: estorba, pero no pierde nada.
  }
}

// `fila`: lo que dice el botón, que está siempre. `pide`: la franja de arriba, o null si todavía no toca. Se mira lo que
// cambió después de la última copia; una foto suelta no cambia la fecha de su carro, así que sola no la hace salir.
export function comoVaLaCopia({ ultima, carros, gastos, ahora = new Date() }) {
  const nuevos = (lista, fecha) => lista.filter((x) => !x.demo && x[fecha] > ultima);
  const sinCopiar = { carros: nuevos(carros, 'actualizado'), gastos: nuevos(gastos, 'creado') };
  const primero = [...sinCopiar.carros, ...sinCopiar.gastos].map((x) => x.creado).sort()[0];

  let fila = 'Última: ' + haceCuanto(ultima, ahora);
  if (!ultima) fila = primero ? 'Todavía no has guardado ninguna' : '¿Teléfono nuevo? Recupera aquí lo que tenías.';
  if (!primero || (ultima ? diasDesde(ultima, ahora) < SIGUIENTES : diasDesde(primero, ahora) < PRIMERA)) return { fila, pide: null };

  const que = [
    sinCopiar.carros.length && cuantos(sinCopiar.carros.length, 'carro', 'carros'),
    sinCopiar.gastos.length && cuantos(sinCopiar.gastos.length, 'gasto', 'gastos'),
  ].filter(Boolean);
  return {
    fila,
    pide: {
      titulo: ultima ? 'Hace ' + diasDesde(ultima, ahora) + ' días que no guardas una copia' : 'Todavía no has guardado una copia',
      detalle: 'Si se pierde este teléfono, se pierde lo de ' + que.join(' y ') + '.',
    },
  };
}
