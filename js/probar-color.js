// «Probar color»: ver el carro en otro color, solo para mirar. Lo pidió Joan el 20-nov («la opción de cambiar el color de la
// camioneta solo como una funcionalidad interactiva») y el 23 escogió el botón con su panel entre dos bocetos.
//
// Nada de lo que se prueba es del carro: no va a la ficha, ni al registro, ni a la orden, y al recargar no queda. En un taller de
// pintura eso es lo que importa: un carro rojo en pantalla que en la ficha es café es como se termina pintando del color que no
// era. Por eso:
// - Mientras dura la prueba el lienzo lo dice («Probando: Rojo»), con el regreso al lado.
// - La prueba es de lo que se está viendo (la clave que da el visor). Otro carro, otro modelo, verlo por dentro o guardar la
//   ficha la acaban, sin que nadie tenga que acordarse.
// - Con el panel abierto la hoja no está, y un toque en el carro no marca nada (visor.js): una pieza marcada sin verla es plata
//   en la nómina.
//
// Solo hay botón donde el color que se pide es el que se ve, y al instante: un modelo de catálogo, que trae su pintura aparte
// (escaneo-catalogo.js), y de esos, los que lo dicen en la tabla (`probarColor`, modelos-catalogo.js). Un letrero que diga «Probando:
// Negro» sobre un carro café es peor que no tener botón. En un escaneo la pintura viene pegada con sus reflejos, y el color de la
// carrocería de referencia se cambia en la ficha.
//
// DOM puro, sin Three.js ni el carro: el visor le dice qué se ve y le pregunta de qué color pintar. Así este archivo no tiene cómo
// guardar nada.
import { PALETA } from './color-foto.js';

export function conMayuscula(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// `alCambiar`: se eligió otro color, o se volvió al suyo; el visor repinta. `alAbrir`: se abrió el panel.
export function crearProbarColor({ alCambiar, alAbrir = () => {} }) {
  const ui = {
    mando: document.getElementById('probar-color'),
    abrir: document.getElementById('probar-color-abrir'),
    rueda: document.getElementById('probar-color-rueda'),
    nombre: document.getElementById('probar-color-nombre'),
    volver: document.getElementById('probar-color-volver'),
    panel: document.getElementById('panel-color'),
    rejilla: document.getElementById('panel-color-rejilla'),
    suColor: document.querySelector('#panel-color [data-accion="su-color"]'),
    listo: document.querySelector('#panel-color [data-accion="listo"]'),
  };
  let clave = ''; // qué se está viendo, y '' si a eso no se le puede probar un color
  let prueba = null; // { nombre, hex } de la PALETA, o null: se ve su color

  const muestras = PALETA.map((color) => {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'muestra-color';
    const redondo = document.createElement('i');
    redondo.style.setProperty('--muestra', color.hex);
    const nombre = document.createElement('span');
    nombre.textContent = conMayuscula(color.nombre);
    boton.append(redondo, nombre);
    boton.addEventListener('click', () => elegir(color));
    return { boton, color };
  });
  ui.rejilla.replaceChildren(...muestras.map((m) => m.boton));

  function pintar() {
    ui.mando.hidden = !clave || !ui.panel.hidden;
    ui.mando.classList.toggle('probando', Boolean(prueba));
    ui.nombre.textContent = prueba ? 'Probando: ' + conMayuscula(prueba.nombre) : 'Probar color';
    ui.rueda.style.background = prueba ? prueba.hex : ''; // sin prueba, la rueda de colores de la hoja de estilos
    ui.volver.hidden = !prueba;
    ui.abrir.setAttribute('aria-expanded', String(!ui.panel.hidden));
    for (const { boton, color } of muestras) boton.setAttribute('aria-pressed', String(Boolean(prueba) && prueba.hex === color.hex));
    ui.suColor.setAttribute('aria-pressed', String(!prueba));
  }

  function elegir(color) {
    if (!clave || (prueba ? prueba.hex : null) === (color ? color.hex : null)) return;
    prueba = color;
    pintar();
    alCambiar();
  }

  function abrir() {
    if (!clave || !ui.panel.hidden) return;
    ui.panel.hidden = false;
    pintar();
    // El lector de pantalla anuncia el panel, y Escape y Tab quedan adentro. Sin desplazar: la página no tiene a dónde.
    ui.panel.focus({ preventScroll: true });
    alAbrir();
  }

  // Cerrar no es volver: quien tocó «Listo» quiere ver el carro en ese color desde todas las vistas. El letrero queda puesto.
  function cerrar({ foco = true } = {}) {
    if (ui.panel.hidden) return;
    ui.panel.hidden = true;
    pintar();
    if (foco && !ui.mando.hidden) ui.abrir.focus({ preventScroll: true });
  }

  ui.abrir.addEventListener('click', abrir);
  ui.volver.addEventListener('click', () => elegir(null));
  ui.suColor.addEventListener('click', () => elegir(null));
  ui.listo.addEventListener('click', () => cerrar());
  document.addEventListener('keydown', (e) => {
    // Con un diálogo encima, el Escape es del diálogo.
    if (e.key === 'Escape' && !document.querySelector('dialog[open]')) cerrar();
  });
  // Lo que abre un diálogo cierra el panel: si no, subir un escaneo dejaba dos paneles apilados y al lienzo sin alto.
  for (const id of ['datos', 'ficha', 'escanear']) document.getElementById(id).addEventListener('click', () => cerrar({ foco: false }));
  pintar();

  return {
    // Cambió lo que se ve (o su foto acaba de abrir). Con otra clave, la prueba de antes ya no es de esto.
    alVer(otra) {
      if (otra !== clave) prueba = null;
      clave = otra;
      if (!clave) ui.panel.hidden = true;
      pintar();
    },
    // Se guardó la ficha o se abrió otro carro: lo que se ve es lo guardado. Quien llama repinta.
    terminar() {
      prueba = null;
      pintar();
    },
    // El color que se está probando, o null.
    get color() {
      return prueba ? prueba.hex : null;
    },
    get abierto() {
      return !ui.panel.hidden;
    },
    abrir,
    cerrar,
    // Para las pruebas automáticas: por nombre de la PALETA, o null para volver al suyo.
    elegir: (nombre) => elegir(nombre ? PALETA.find((c) => c.nombre === nombre) || null : null),
  };
}
