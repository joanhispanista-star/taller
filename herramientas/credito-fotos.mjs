// De dónde puede salir la foto de un crédito, y qué tiene que decir el crédito para que la pantalla no afirme algo falso.
//
// La app arma «Fotos: AUTOR, LICENCIA (FUENTE)» con lo que diga la tabla (js/modelos-catalogo.js y js/modelos-lote.js) y pone un
// enlace por foto. Si la tabla dice «Wikimedia Commons» y la foto enlaza a otro lado, la pantalla miente sin que nada falle.
// Esta regla la corren las pruebas (pruebas/credito-fotos.test.js y pruebas/modelos-catalogo.test.js), y la puede llamar la
// herramienta de carros en lote antes de meter un carro, para no tener otra copia de lo que la app acepta.
//
// Vive en herramientas/ y no en js/: la app no la usa al andar, y todo lo que hay en js/ entra a la precarga y cambia el sello
// de la versión.
//
// Hasta el 14-nov-2026 solo valía Wikimedia Commons, donde cada foto tiene una página con su autor y su licencia. Las fotos de
// la NHTSA casi nunca están en Commons (de los 94 carros bajados ese día, ninguno), pero el archivo es público y estable en
// nrd-static.nhtsa.dot.gov. Su permiso no sale de una página: sale de quién las hizo, el gobierno de EE. UU. Por eso una foto
// de ahí solo vale si el crédito nombra a la NHTSA como autora y enlaza a sus términos. Sigue abierta, para el abogado, la
// duda de que las fotos las toma un contratista.

const TERMINOS_NHTSA = 'https://www.nhtsa.gov/';

// Sin espacios, comillas ni signos de consulta: el enlace va tal cual a un href y a modelos/CREDITOS.txt.
const FUENTES = [
  { id: 'commons', nombre: 'Wikimedia Commons', enlace: /^https:\/\/commons\.wikimedia\.org\/wiki\/File:[^\s"<>?#]+$/, enLaFuente: /Commons/i },
  { id: 'nhtsa', nombre: 'la NHTSA', enlace: /^https:\/\/nrd-static\.nhtsa\.dot\.gov\/photos\/vehdb\/[^\s"<>?#]+\.(jpe?g|png)$/i, enLaFuente: /NHTSA/ },
];

// Atajos para salirse de la página de la foto sin cambiar de sitio: «..», la barra al revés (el navegador la lee como barra)
// y sus formas escritas con %. El enlace tiene que ser el de la foto, no uno que termine en otra página del mismo sitio.
const CON_ATAJOS = /(^|\/)\.{1,2}(\/|$)|\\|%2e|%2f|%5c/i;

// 'commons', 'nhtsa' o null: a qué sitio conocido enlaza una foto.
export function fuenteDeLaFoto(enlace) {
  if (typeof enlace !== 'string' || CON_ATAJOS.test(enlace.replace(/^https:\/\//, ''))) return null;
  const fuente = FUENTES.find((f) => f.enlace.test(enlace));
  return fuente ? fuente.id : null;
}

// Lo que está mal en un crédito, en palabras. Vacía: la app lo puede mostrar tal cual, sin decir nada que no sea cierto.
export function problemasDelCredito(credito) {
  if (!credito || typeof credito !== 'object') return ['no hay crédito'];
  const c = credito;
  const problemas = [];
  for (const [campo, que] of [['autor', 'el autor'], ['licencia', 'la licencia'], ['fuente', 'la fuente'], ['cambios', 'qué se les hizo a las fotos'], ['marcaDe', 'de quién es la marca']]) {
    if (typeof c[campo] !== 'string' || !c[campo].trim()) problemas.push('falta ' + que);
  }
  if (typeof c.enlaceLicencia !== 'string' || !c.enlaceLicencia.startsWith('https://')) problemas.push('el enlace de la licencia no es https');
  // La licencia, una sola vez. Hasta el 18-nov las dos pantallas (el diálogo de Escanear y la pestaña Vehículos) partían el
  // texto por su nombre y se quedaban con dos pedazos: nombrada otra vez, se perdía el «No es un modelo oficial…» sin que nada
  // fallara. Desde entonces parten donde se arma el texto (`partesDelCredito`, js/modelos-catalogo.js) y ya no se pierde nada.
  // La regla se queda por lo que sí sigue pasando: quien lee ve la licencia dos veces y solo una lleva el enlace.
  if (typeof c.licencia === 'string' && c.licencia.trim()) {
    for (const campo of ['autor', 'fuente', 'cambios', 'marcaDe']) {
      if (typeof c[campo] === 'string' && c[campo].includes(c.licencia)) problemas.push('la licencia «' + c.licencia + '» sale también en «' + campo + '»: se leería dos veces y solo una lleva el enlace');
    }
  }

  const fotos = Array.isArray(c.fotos) ? c.fotos : [];
  if (!fotos.length) problemas.push('no trae ninguna foto');
  const usadas = new Set();
  for (const f of fotos) {
    const nombre = f && typeof f.nombre === 'string' && f.nombre.trim() ? f.nombre : null;
    if (!nombre) problemas.push('una foto sin nombre');
    const fuente = fuenteDeLaFoto(f && f.enlace);
    if (fuente) usadas.add(fuente);
    else problemas.push('la foto «' + (nombre || '?') + '» no enlaza a su página de Wikimedia Commons ni al archivo de la NHTSA: ' + (f && f.enlace));
  }

  // Lo que va entre paréntesis en la pantalla tiene que nombrar el sitio al que de verdad llevan los enlaces.
  const fuente = typeof c.fuente === 'string' ? c.fuente : '';
  for (const f of FUENTES) {
    if (usadas.has(f.id) && !f.enLaFuente.test(fuente)) problemas.push('hay fotos de ' + f.nombre + ' y la fuente dice «' + fuente + '»');
  }
  // Al revés solo se mira Commons: «NHTSA» puede salir en la fuente por ser la autora, como en la Spark.
  if (/Commons/i.test(fuente) && !usadas.has('commons')) problemas.push('la fuente dice Wikimedia Commons y ninguna foto enlaza allá');

  // La app de hoy muestra un solo autor y una sola licencia: un crédito con fotos del archivo de la NHTSA es todo de la NHTSA.
  if (usadas.has('nhtsa')) {
    if (!/^NHTSA\b/.test(c.autor || '')) problemas.push('las fotos del archivo de la NHTSA solo valen con la NHTSA como autora: su permiso es ser obra del gobierno de EE. UU.');
    if (!String(c.enlaceLicencia || '').startsWith(TERMINOS_NHTSA)) problemas.push('con fotos del archivo de la NHTSA, la licencia enlaza a sus términos (' + TERMINOS_NHTSA + '…)');
  }
  return problemas;
}
