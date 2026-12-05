// El letrero: la barra de arriba de Trabajos y del tablero, con el nombre del taller en
// letras blancas gruesas, la línea cian y debajo el oficio y el nombre de la app (el diseño
// sale de la foto de una fachada que mandó Joan el 5-dic-2026). Tocarlo abre la ficha
// donde se escribe el nombre.
//
// Es un módulo aparte, con su propia etiqueta <script> en cada página, y no un pedazo de
// garaje-pantalla.js o tablero-pantalla.js: así el letrero se pinta apenas carga (no espera
// al registro ni al catálogo) y esas dos pantallas no cambian.
//
// Qué dice y cómo se guarda lo decide js/marca.js (puro y probado); aquí solo se pinta. Lo
// que escribe la persona entra SIEMPRE como texto (textContent), nunca como HTML.
import { CLAVE_TALLER, LARGO_MAXIMO, NOMBRE_APP, TALLAS, guardarTaller, leerTaller, textosDelLetrero } from './marca.js';

// Una ventana privada de Safari, o un navegador con el almacenamiento bloqueado, lanza con
// solo nombrar localStorage: sin almacén el letrero dice el nombre de la app y la ficha
// avisa que no pudo guardar.
function almacenDelNavegador(ventana) {
  try {
    return ventana.localStorage || null;
  } catch {
    return null;
  }
}

export function montarLetrero({ documento = document, ventana = window, almacen = almacenDelNavegador(ventana) } = {}) {
  const boton = documento.getElementById('letrero');
  if (!boton) return null;

  const crear = (etiqueta, clase = '', texto = '') => {
    const nodo = documento.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto) nodo.textContent = texto;
    return nodo;
  };

  const nombre = crear('span', 'letrero-nombre');
  const linea = crear('span', 'letrero-linea');
  linea.setAttribute('aria-hidden', 'true');
  const bajo = crear('span', 'letrero-bajo');
  boton.replaceChildren(nombre, linea, bajo);

  // ¿El nombre cabe en el letrero con la letra que tiene puesta? Se mide el texto mismo (un
  // rango da su ancho de verdad, aunque esté cortado) contra el ancho del letrero, y no
  // scrollWidth contra clientWidth: en Chrome un texto que cabe justo da a veces un píxel de
  // más por el redondeo, y con eso la letra bajaba hasta la más chica sin necesidad. El
  // relleno de la derecha es el sitio de la última letra inclinada (css: .letrero-nombre).
  // Sin medidas (la página sin pintar, o una prueba sin navegador) se da por bueno.
  function cabe() {
    if (!documento.createRange || !ventana.getComputedStyle || !boton.clientWidth) return true;
    const rango = documento.createRange();
    rango.selectNodeContents(nombre);
    const relleno = parseFloat(ventana.getComputedStyle(nombre).paddingRight) || 0;
    return rango.getBoundingClientRect().width + relleno + 1 <= boton.clientWidth;
  }

  // La letra arranca en la que le toca por el largo y baja hasta que el nombre quepa: un
  // «TALLER MMMM» ocupa mucho más que un «TALLER IIII» con las mismas letras, y eso solo se
  // sabe midiendo. Si ni con la más chica cabe, el CSS lo corta con puntos.
  function ajustar(talla) {
    let i = Math.max(0, TALLAS.indexOf(talla));
    nombre.dataset.talla = TALLAS[i];
    while (i < TALLAS.length - 1 && !cabe()) {
      i += 1;
      nombre.dataset.talla = TALLAS[i];
    }
  }

  function pintar() {
    const textos = textosDelLetrero(leerTaller(almacen));
    nombre.textContent = textos.nombre;
    bajo.replaceChildren(...textos.bajo.map((parte) => (parte.fuerte ? crear('b', '', parte.texto) : parte.texto)));
    boton.setAttribute('aria-label', textos.etiqueta);
    ajustar(textos.talla);
  }

  // ---------- La ficha donde se escribe el nombre ----------

  // Se arma la primera vez que se toca el letrero: casi nunca se abre, y así las dos
  // páginas no cargan con un diálogo más. Usa las clases de la ficha de «Carro nuevo».
  let ficha = null;
  function armarFicha() {
    const dialogo = crear('dialog', 'ficha-nueva ficha-letrero');
    dialogo.setAttribute('aria-label', 'El nombre de tu taller');
    // Un formulario, para que «Listo» en el teclado del celular guarde igual que el botón.
    const formulario = crear('form', 'ficha-cuerpo');
    formulario.setAttribute('novalidate', '');
    const campo = crear('label', 'campo');
    const entrada = crear('input');
    entrada.type = 'text';
    entrada.maxLength = LARGO_MAXIMO;
    entrada.placeholder = 'Como sale en la fachada';
    entrada.setAttribute('autocomplete', 'off');
    entrada.setAttribute('autocapitalize', 'words');
    entrada.setAttribute('enterkeyhint', 'done');
    campo.append(crear('span', '', 'Nombre del taller (hasta ' + LARGO_MAXIMO + ' letras)'), entrada);
    const aviso = crear('p', 'ayuda aviso-letrero');
    aviso.hidden = true;
    const acciones = crear('div', 'acciones');
    const cancelar = crear('button', '', 'Cancelar');
    cancelar.type = 'button';
    const guardar = crear('button', 'primario', 'Guardar');
    guardar.type = 'submit';
    acciones.append(cancelar, guardar);
    formulario.append(
      crear('h2', 'titulo-dialogo', 'El nombre de tu taller'),
      campo,
      // Lo que promete este párrafo es lo que hace marca.js: localStorage y nada más.
      crear('p', 'ayuda', 'Sale arriba en el letrero, en Trabajos y en las demás pestañas. Se guarda solo en este teléfono: no se publica ni se manda a ninguna parte. Para cambiarlo, toca el letrero otra vez; si lo dejas vacío, vuelve a decir ' + NOMBRE_APP + '.'),
      aviso,
      acciones,
    );
    dialogo.append(formulario);
    documento.body.append(dialogo);

    cancelar.addEventListener('click', () => dialogo.close());
    formulario.addEventListener('submit', (e) => {
      e.preventDefault();
      const { guardado } = guardarTaller(almacen, entrada.value);
      if (!guardado) {
        // No se pinta un nombre que al recargar ya no va a estar.
        aviso.textContent = 'Este navegador no dejó guardar el nombre (puede ser una ventana privada). El letrero queda como estaba.';
        aviso.hidden = false;
        return;
      }
      dialogo.close();
      pintar();
    });
    return { dialogo, entrada, aviso };
  }

  function abrir() {
    ficha ||= armarFicha();
    ficha.entrada.value = leerTaller(almacen);
    ficha.aviso.hidden = true;
    // showModal pone el cursor en el primer campo: en el celular sale el teclado de una vez.
    ficha.dialogo.showModal();
  }

  boton.addEventListener('click', abrir);

  // El nombre se cambió en otra pestaña del navegador, o se volvió con «atrás» a una página
  // que el navegador tenía guardada tal cual (ahí este módulo no vuelve a correr).
  ventana.addEventListener('storage', (e) => {
    if (!e.key || e.key === CLAVE_TALLER) pintar();
  });
  ventana.addEventListener('pageshow', (e) => {
    if (e.persisted) pintar();
  });
  // Al acostar el teléfono cambia el ancho: la letra que cabía puede sobrar, o no caber.
  ventana.addEventListener('resize', pintar);

  pintar();
  return { pintar, abrir };
}

// En las pruebas (Node, sin página) el módulo se importa y se monta a mano.
if (typeof document !== 'undefined') montarLetrero();
