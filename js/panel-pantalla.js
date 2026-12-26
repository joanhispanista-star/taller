// La pestaña Panel del tablero (fase 4, 25-dic-2026), para el dueño: cuánto entró, cuánto salió y cuánto quedó; las
// últimas ocho semanas en barras; en qué se fue la plata y qué está pendiente. Las cuentas las hace plata.js (puro y
// probado); aquí solo se pintan. El registro lo lee tablero-pantalla.js, que también decide de quién son los números,
// del taller o de la demostración, y llama a pintar() con ellos.
//
// Todo se arma con nodos y no con innerHTML: los nombres de los locales y de los gastos los escribe la persona.
import { cuentasDe, ejeDe, enQueSeFue, faltaPagar, loQueQuedo, loQueSeLee, mejorSemana, paraEstarPendiente, periodos, semanasDe, trabajosDe } from './plata.js';
import { pesos, pesosCortos } from './tablero.js';

const SEMANAS = 8;

function elemento(etiqueta, clase = '', ...adentro) {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  e.append(...adentro);
  return e;
}

function conEstilo(nodo, estilo) {
  nodo.setAttribute('style', estilo);
  return nodo;
}

// Lo que mide una barra, de 0 a 1. Lo que hubo se ve aunque sea poquito: al lado de 5 millones, un gasto de $ 3.000
// mediría menos de un pixel y parecería que no hubo nada.
const largo = (parte) => (parte ? Math.max(parte, 0.015) : 0);

export function crearPanel() {
  const $ = (id) => document.getElementById('panel-' + id);
  const poner = (id, texto) => {
    $(id).textContent = texto;
  };

  let datos = { carros: [], empleados: [], gastos: [], locales: [] };
  let cual = 'mes';
  let semanas = [];
  let tocada = SEMANAS - 1; // la última es esta

  // ---------- El período de arriba ----------

  function pintarPeriodo(ahora) {
    const todos = periodos(ahora);
    const periodo = todos.find((p) => p.id === cual);
    for (const p of todos) {
      poner(p.id, p.boton);
      $(p.id).setAttribute('aria-pressed', String(p === periodo));
    }

    const n = cuentasDe(datos, periodo.rango);
    const q = loQueQuedo(n, periodo, { porPagar: faltaPagar(datos, periodo, ahora) });
    const tono = n.quedo > 0 ? ' gano' : n.quedo < 0 ? ' falta' : '';
    poner('entro', pesos(n.entro));
    poner('entregados', n.entregados === 0 ? 'ningún carro entregado' : n.entregados === 1 ? '1 carro entregado' : n.entregados + ' carros entregados');
    poner('salio', pesos(n.salio));
    $('quedo').className = 'tarjeta quedo' + tono;
    poner('quedo-titulo', q.titulo);
    poner('quedo-valor', q.valor);
    poner('quedo-detalle', q.detalle);

    poner('en-que', 'En qué se fue la plata de ' + periodo.nombre);
    const renglon = (clase, nombre, detalle, valor, ...tira) => elemento('li', clase, elemento('span', '', nombre + ' ', elemento('small', '', '· ' + detalle)), elemento('b', '', valor), ...tira);
    $('reparto').replaceChildren(
      ...enQueSeFue(datos, periodo.rango, n).map((f) => renglon('', f.nombre, f.detalle, pesos(f.valor), elemento('span', 'tira', conEstilo(elemento('i'), 'width:' + (largo(f.parte) * 100).toFixed(1) + '%')))),
      renglon('total' + tono, n.quedo < 0 ? 'Lo que falta' : 'Lo que te quedó', 'entró menos salió', q.valor),
    );
    poner('mecanica', (n.conMecanica === 1 ? 'Uno de los carros entregados llevó mecánica' : n.conMecanica + ' de los carros entregados llevaron mecánica') + '. Lo que le toca al mecánico no está restado: la app todavía no sabe cuánto gana.');
    $('mecanica').hidden = !n.conMecanica;

    const t = trabajosDe(datos.carros, periodo.rango);
    poner('hechos-titulo', 'Hechos ' + (periodo.id === 'semana' ? '' : 'en ') + periodo.nombre);
    poner('hechos', String(t.hechos));
    poner('en-curso', String(t.enCurso));
    poner('pendientes', String(t.pendientes));
  }

  // ---------- Las ocho semanas ----------

  // Los ocho botones se hacen una vez y después solo cambian: si se rehicieran al tocarlos, quien va con el teclado o
  // con el lector de pantalla perdería el sitio.
  const pares = Array.from({ length: SEMANAS }, (_, i) => {
    const par = elemento('button', 'par', elemento('i', 'entra'), elemento('i', 'sale'), elemento('small'));
    par.type = 'button';
    par.addEventListener('click', () => {
      tocada = i;
      leerSemana();
    });
    return par;
  });
  $('pares').append(...pares);

  function pintarSemanas(ahora) {
    semanas = semanasDe(datos, ahora, SEMANAS);
    const { tope, marcas } = ejeDe(semanas);
    const aLaAltura = (nodo, parte) => conEstilo(nodo, '--v:' + parte);
    $('eje').replaceChildren(...marcas.map((m) => aLaAltura(elemento('span', '', m ? pesosCortos(m) : '0'), m / tope)));
    $('rayas').replaceChildren(...marcas.map((m) => aLaAltura(elemento('i'), m / tope)));
    pares.forEach((par, i) => {
      const s = semanas[i];
      const l = loQueSeLee(s, datos);
      const [entra, sale, cuando] = par.children;
      aLaAltura(entra, largo(s.entro / tope));
      aLaAltura(sale, largo(s.salio / tope));
      cuando.textContent = s.corta;
      par.title = l.titulo + ': entró ' + l.entro + ', salió ' + l.salio + ', ' + l.queda;
      par.setAttribute('aria-label', par.title);
    });
    const mejor = mejorSemana(semanas);
    poner('mejor', mejor ? 'Mejor semana: ' + mejor.corta + ', ' + pesos(mejor.entro) : '');
    $('numeros').replaceChildren(
      ...[...semanas].reverse().map((s) => {
        const semana = elemento('th', '', s.esta ? 'Esta semana' : 'Del ' + s.corta);
        semana.setAttribute('scope', 'row');
        return elemento('tr', '', semana, ...[s.entro, s.salio, s.quedo].map((x) => elemento('td', x < 0 ? 'falta' : '', pesos(x))));
      }),
    );
    leerSemana();
  }

  function leerSemana() {
    pares.forEach((par, i) => par.setAttribute('aria-pressed', String(i === tocada)));
    const l = loQueSeLee(semanas[tocada], datos);
    const cifra = (texto) => elemento('b', '', texto);
    $('lectura').replaceChildren(elemento('strong', '', l.titulo), 'Entró ', cifra(l.entro), ' y salió ', cifra(l.salio), ': ', cifra(l.queda), (l.porque ? ', porque ' + l.porque : '') + '.');
  }

  // ---------- Para estar pendiente ----------

  function pintarPendientes(ahora) {
    const lista = paraEstarPendiente(datos, ahora);
    $('nada').hidden = lista.length > 0;
    $('para-hacer').replaceChildren(
      ...lista.map((x) => {
        const a = elemento('a', '', elemento('span', '', x.titulo, elemento('small', '', x.texto)));
        if (x.valor) a.append(elemento('b', '', pesos(x.valor)));
        a.href = x.enlace;
        return elemento('li', '', a);
      }),
    );
  }

  for (const id of ['semana', 'mes', 'mes-pasado']) {
    $(id).addEventListener('click', () => {
      cual = id;
      pintarPeriodo(new Date());
    });
  }

  return {
    // `numeros` es lo que da numerosDeQuien (demo.js): lo del taller o lo de la demostración, ya escogido.
    pintar(numeros) {
      datos = numeros;
      const ahora = new Date();
      const vacio = ![datos.carros, datos.gastos, datos.locales].some((lista) => lista.length);
      $('vacio').hidden = !vacio;
      $('periodos').hidden = vacio;
      $('cuentas').hidden = vacio;
      pintarPeriodo(ahora);
      pintarSemanas(ahora);
      pintarPendientes(ahora);
    },
  };
}
