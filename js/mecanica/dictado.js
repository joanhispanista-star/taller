// El micrófono para dictar qué se le va a hacer al carro.
//
// En el iPhone NO se enciende el de la página: desde iOS 27 se prende y no entrega una sola palabra (WebKit 321436, sin
// arreglar al 25-dic-2026), y antes de eso no servía con la app instalada. Ahí se toca la caja y se usa el micrófono del
// teclado, que entiende igual y siempre está. En Android y en el computador sí hay botón.
//
// Lo que se sabe de los reconocedores, medido en Academia y en Vera (Gerencia, compartido/lecciones.md):
//   · El de Chrome en el computador no se cierra solo: se queda abierto y a veces acaba en un error sin entregar nada.
//     Por eso aquí hay relojes; y parar() siempre entrega lo que lleve oído.
//   · En Android cada sesión dura una frase, y cada resultado repite el anterior dándolo por definitivo. Se vuelve a abrir
//     mientras siga hablando; si ya no deja abrirlo sin un toque, no es que el micrófono esté bloqueado.
//
// Sin DOM y con el reconocedor por fuera: se prueba en Node con uno de mentira (pruebas/voz-de-mentira.js).

const CALLADO_MS = 15000; // ya había oído algo y pasa este rato sin nada nuevo: terminó
const SIN_OIR_MS = 8000; // se encendió y no ha llegado nada: se le dice
const NADA_MS = 20000; // y a este rato se cierra
const SEGURO_MS = 4000; // lo que se espera a que conteste al pedirle que pare
const CALLADAS = 2; // sesiones seguidas en silencio, en Android

// Dónde se dicta en este aparato: 'teclado' (sin botón de micrófono), 'android' o 'computador'.
export function comoSeDicta({ userAgent = '', maxTouchPoints = 0, Reconocedor }) {
  // El iPad se presenta como un Mac; lo delata la pantalla táctil.
  if (/iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) return 'teclado';
  if (!Reconocedor) return 'teclado';
  return /Android/i.test(userAgent) ? 'android' : 'computador';
}

const AVISOS = {
  'not-allowed': 'bloqueado',
  'service-not-allowed': 'bloqueado',
  network: 'sin-internet',
  'audio-capture': 'sin-microfono',
};
const NO_ES_FALLA = new Set(['', 'no-speech', 'aborted']);

const CIENTOS = /(?:^|\s)(?:cien|ciento|\p{L}*cient[oa]s|quinient[oa]s|mil)$/iu;
const SIGUE_EL_NUMERO = /^(?:mil|diez|once|doce|trece|catorce|quince|dieci\p{L}+|veint\p{L}+|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa)(?:\s|$)/iu;

// Dos pedazos dichos con una pausa en la mitad. La pausa es una coma: separa la pieza del valor. Menos en la mitad de un
// número, «doscientos… ochenta mil».
function unir(a, b) {
  const [antes, sigue] = [a.trimEnd(), b.trim()];
  if (!antes || !sigue) return antes || sigue;
  if (/[.,;:!?]$/.test(antes) || (CIENTOS.test(antes) && SIGUE_EL_NUMERO.test(sigue))) return antes + ' ' + sigue;
  return antes + ', ' + sigue;
}

// Lo que lleva oído una sesión.
function loOido(results, android) {
  let todo = '';
  let anterior = '';
  let definitivo = false;
  for (let i = 0; i < results.length; i++) {
    const t = String(results[i]?.[0]?.transcript || '').trim();
    if (!t) continue;
    if (android && anterior && t.toLowerCase().startsWith(anterior.toLowerCase())) todo = todo.slice(0, todo.length - anterior.length) + t;
    else if (definitivo) todo = unir(todo, t);
    else todo = todo ? todo + ' ' + t : t;
    anterior = t;
    definitivo = Boolean(results[i].isFinal);
  }
  return todo;
}

// `alCambiar({ estado, texto, aviso })` se llama con cada cambio. estado: 'abriendo', 'oyendo', 'cerrando' o 'quieto'.
// aviso: '', 'no-oigo', 'callado' (se cerró porque dejó de hablar), 'bloqueado', 'sin-internet', 'sin-microfono' o
// 'no-sirve'. `texto` es siempre el completo: lo que ya estaba escrito y lo que va oyendo.
export function crearDictado({ Reconocedor, android = false, alCambiar }) {
  let d = null; // el dictado en curso
  let turno = 0; // lo que llegue de una sesión vieja no cuenta
  const relojes = {};

  const quitarRelojes = () => {
    for (const k of Object.keys(relojes)) {
      clearTimeout(relojes[k]);
      delete relojes[k];
    }
  };
  const poner = (cual, ms, hacer) => {
    clearTimeout(relojes[cual]);
    relojes[cual] = setTimeout(hacer, ms);
  };

  function texto() {
    const dicho = [...d.hechos, d.oyendo].filter(Boolean).reduce(unir, '');
    if (!d.antes) return dicho.charAt(0).toUpperCase() + dicho.slice(1);
    return unir(d.antes, dicho);
  }
  const contar = () => alCambiar({ estado: d.estado, texto: texto(), aviso: d.aviso });

  // Cada vez que llega algo nuevo se vuelve a contar el silencio.
  function contarElSilencio() {
    if (d.cerrando) return;
    if (d.hechos.length || d.oyendo) {
      clearTimeout(relojes.aviso);
      poner('cierre', CALLADO_MS, () => parar('callado'));
      return;
    }
    if (relojes.cierre) return;
    poner('aviso', SIN_OIR_MS, () => {
      d.aviso = 'no-oigo';
      contar();
    });
    poner('cierre', NADA_MS, () => parar('no-oigo'));
  }

  function cerrar(aviso) {
    quitarRelojes();
    turno++;
    d.estado = 'quieto';
    d.aviso = aviso;
    const final = { estado: 'quieto', texto: texto(), aviso };
    d = null;
    alCambiar(final);
  }

  function abrirSesion() {
    const mio = ++turno;
    const vigente = () => mio === turno;
    let error = '';
    // Reabrir no siempre se puede: hay teléfonos que solo encienden el micrófono con un toque.
    const noAbrio = () => cerrar(d.sesiones > 1 ? '' : 'bloqueado');
    d.sesiones++;
    try {
      const r = new Reconocedor();
      Object.assign(r, { lang: 'es-CO', continuous: !android, interimResults: true, maxAlternatives: 1 });
      r.onstart = () => {
        if (!vigente() || d.cerrando) return;
        d.estado = 'oyendo';
        contarElSilencio();
        contar();
      };
      r.onresult = (ev) => {
        if (!vigente()) return;
        d.oyendo = loOido(ev.results, android);
        if (d.oyendo && !d.cerrando) d.aviso = '';
        contarElSilencio();
        contar();
      };
      r.onerror = (ev) => {
        error = ev?.error || 'error';
      };
      r.onend = () => {
        if (vigente()) seCerro(error, noAbrio);
      };
      d.reconocedor = r;
      r.start();
    } catch {
      noAbrio();
    }
  }

  function seCerro(error, noAbrio) {
    const oyo = Boolean(d.oyendo);
    if (oyo) d.hechos.push(d.oyendo);
    d.oyendo = '';
    if (AVISOS[error] === 'bloqueado') return noAbrio();
    if (!NO_ES_FALLA.has(error)) return cerrar(AVISOS[error] || 'no-sirve');
    if (d.cerrando) return cerrar(d.porque);
    d.calladas = oyo ? 0 : d.calladas + 1;
    if (d.calladas >= CALLADAS) return cerrar(d.hechos.length ? 'callado' : 'no-oigo');
    return abrirSesion();
  }

  function parar(porque = '') {
    if (!d || d.cerrando) return;
    Object.assign(d, { cerrando: true, porque, estado: 'cerrando' });
    quitarRelojes();
    poner('seguro', SEGURO_MS, () => {
      const r = d.reconocedor;
      cerrar(porque);
      try {
        r.abort();
      } catch {
        /* ya estaba cerrado */
      }
    });
    contar();
    try {
      d.reconocedor.stop();
    } catch {
      cerrar(porque);
    }
  }

  return {
    get activo() {
      return d !== null;
    },
    // `escrito` es lo que ya hay en la caja: lo dictado sigue después.
    empezar(escrito = '') {
      if (d) return;
      d = { antes: escrito.trimEnd(), hechos: [], oyendo: '', estado: 'abriendo', aviso: '', sesiones: 0, calladas: 0, cerrando: false, porque: '', reconocedor: null };
      contar();
      abrirSesion();
    },
    parar: () => parar(),
    // Al salir de la pantalla: se apaga ya, sin esperar ni avisar.
    soltar() {
      if (!d) return;
      const r = d.reconocedor;
      quitarRelojes();
      turno++;
      d = null;
      try {
        r.abort();
      } catch {
        /* ya estaba cerrado */
      }
    },
  };
}
