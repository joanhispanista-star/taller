// Dónde queda cada pieza en el carro y qué hace, dicho para el dueño del carro. Y qué se enciende para mostrarla en el
// carro por dentro (los nombres son los de piezas-3d.js).
//
// OJO: la escribió Claude el 25-dic-2026 y no la ha revisado un mecánico. Es de lo que se le muestra en la cita.
//
// Lo que no está aquí no se puede ver todavía, y la pantalla lo dice. Lo que va por dentro de otra pieza enciende la
// zona y lleva una `nota` que lo dice: no se dibuja una pieza que no se tiene.
//
// Sin DOM y sin Three.js.
import { nombreDeLaPieza, piezaMecanica } from './catalogo-mecanico.js';

// Las esquinas del carro: d, adelante, y t, atrás; i, del conductor, y d, del pasajero.
const EJES = { del: ['d'], tras: ['t'], ambos: ['d', 't'] };
const LADOS = { izq: ['i'], der: ['d'], ambos: ['i', 'd'] };
const DE_ADELANTE = 'de adelante';
const DE_ATRAS = 'de atrás';

const DEL_DISCO = ['disco', 'manzana', 'porta', 'mordaza', 'manguera', 'afuera', 'adentro'];
const DE_LA_ESQUINA = [...DEL_DISCO, 'portamanguetas', 'amortiguador', 'resorte', 'tijera', 'rotula', 'terminal', 'eje', 'guardapolvo-del-eje', 'brazo-trasero'];
const CON_EL_DISCO = { texto: 'Con el disco', partes: DEL_DISCO };
const EN_SU_SITIO = { texto: 'En su sitio', partes: DE_LA_ESQUINA };

// Las que van en las ruedas. `partes`: qué se enciende en cada una; `solo`: 'del' o 'tras' si no va en las cuatro;
// `porRueda`: cuántas son, para contarlas; `una`: son iguales y van lejos, así que sola se muestra una; `donde` recibe la rueda.
const EN_LAS_RUEDAS = {
  'pastillas-freno': {
    partes: ['afuera', 'adentro'], porRueda: 2, junto: CON_EL_DISCO,
    donde: (r) => `Detrás de ${r}.`,
    hace: 'Aprietan el disco para frenar la rueda. Lo gris es lo que se gasta: cuando se acaba, roza el metal.',
  },
  'discos-freno': {
    partes: ['disco'], porRueda: 1, junto: { texto: 'Con las pastillas', partes: DEL_DISCO },
    donde: (r) => `Detrás de ${r}, entre las pastillas.`,
    hace: 'Gira con la rueda, y las pastillas lo aprietan para frenar. Torcido, el pedal o el timón tiembla al frenar.',
  },
  mordazas: {
    partes: ['mordaza'], porRueda: 1, junto: CON_EL_DISCO,
    donde: (r) => `Detrás de ${r}, abrazando el disco.`,
    hace: 'Empuja las pastillas contra el disco cuando pisas el freno. Pegada, la rueda queda frenada y se calienta.',
  },
  'mangueras-freno': {
    partes: ['manguera'], junto: CON_EL_DISCO,
    donde: (r) => `Detrás de ${r}: va del carro a la mordaza.`,
    hace: 'Lleva el líquido de frenos hasta la rueda. Es flexible porque la rueda sube, baja y gira.',
  },
  'bandas-freno': {
    partes: ['banda'], solo: 'tras', porRueda: 2, junto: { texto: 'Con el cilindro', partes: ['banda', 'plato', 'cilindro', 'resortes', 'manzana'] },
    donde: (r) => `Dentro de la campana de ${r}.`,
    hace: 'Se abren contra la campana para frenar la rueda. Lo gris es lo que se gasta.',
  },
  'campanas-freno': {
    partes: ['campana'], solo: 'tras', porRueda: 1, junto: { texto: 'Con las bandas', partes: ['banda', 'plato', 'cilindro', 'resortes', 'campana'] },
    donde: (r) => `Detrás de ${r}, tapando las bandas.`,
    hace: 'Gira con la rueda, y las bandas la frenan por dentro.',
  },
  'cilindros-rueda': {
    partes: ['cilindro'], solo: 'tras', porRueda: 1, junto: { texto: 'Con las bandas', partes: ['banda', 'plato', 'cilindro', 'resortes', 'manzana'] },
    donde: (r) => `Dentro de la campana de ${r}, arriba.`,
    hace: 'Abre las bandas cuando pisas el pedal. Si gotea, el pedal se va al fondo.',
  },
  amortiguadores: {
    partes: ['amortiguador'], porRueda: 1, junto: EN_SU_SITIO,
    donde: (r) => `De pie, detrás de ${r}.`,
    hace: 'Frena los rebotes del resorte. Gastado, el carro queda brincando después de cada hueco.',
  },
  espirales: {
    partes: ['resorte'], porRueda: 1, junto: EN_SU_SITIO,
    donde: (r) => `De pie, detrás de ${r}.`,
    hace: 'Es el resorte que carga el peso del carro y recibe el golpe de los huecos. Partido, el carro queda caído de ese lado.',
  },
  copelas: {
    partes: ['amortiguador'], solo: 'del', porRueda: 1,
    donde: (r) => `Encima del amortiguador de ${r}, donde se agarra a la lata.`,
    hace: 'Es el apoyo de caucho del amortiguador. Gastada, suena al mover el timón o al pasar un hueco.',
    nota: 'Lo encendido es el amortiguador: esta pieza va en la punta de arriba.',
  },
  rotulas: {
    partes: ['rotula'], solo: 'del', porRueda: 1, junto: EN_SU_SITIO,
    donde: (r) => `Abajo, en la punta de la tijera de ${r}.`,
    hace: 'Deja que la rueda gire y suba al mismo tiempo. Con juego suena en los huecos, y si se suelta, la rueda se sale.',
  },
  tijeras: {
    partes: ['tijera'], solo: 'del', porRueda: 1, junto: EN_SU_SITIO,
    donde: (r) => `Abajo, detrás de ${r}: va del carro a la rueda.`,
    hace: 'Sostiene la rueda y la deja subir y bajar sin salirse de su sitio.',
  },
  bujes: {
    partes: ['buje'], solo: 'del', porRueda: 2, una: true, junto: { texto: 'Con la tijera', partes: ['tijera', 'rotula'] },
    donde: (r) => `En las puntas de la tijera de ${r}, donde se agarra al carro.`,
    hace: 'Son cauchos que quitan el golpe entre metal y metal. Gastados, suenan y el carro se va hacia un lado.',
  },
  'rodamiento-rueda': {
    partes: ['manzana'], porRueda: 1,
    donde: (r) => `En el centro de ${r}, dentro de la manzana.`,
    hace: 'Deja girar la rueda sin roce. Dañado, zumba, y el ruido sube con la velocidad.',
    nota: 'Lo encendido es la manzana, donde va metido.',
  },
  mangueta: {
    partes: ['portamanguetas'], solo: 'del', porRueda: 1, junto: EN_SU_SITIO,
    donde: (r) => `Detrás de ${r}: ahí se agarran el amortiguador, la tijera y la dirección.`,
    hace: 'Une la rueda con el carro. Torcida, el carro no se deja alinear.',
  },
  terminales: {
    partes: ['terminal'], solo: 'del', porRueda: 1, junto: EN_SU_SITIO,
    donde: (r) => `Detrás de ${r}, en la punta de la dirección.`,
    hace: 'Empuja la rueda cuando mueves el timón. Con juego, el timón queda flojo y las llantas se gastan disparejo.',
  },
  axiales: {
    partes: ['guardapolvo-de-direccion'], solo: 'del', porRueda: 1,
    donde: (r) => `Entre la caja de dirección y el terminal de ${r}.`,
    hace: 'Lleva el movimiento de la caja de dirección al terminal. Con juego, suena y el timón queda flojo.',
    nota: 'Lo encendido es el fuelle de la dirección: esta pieza va adentro.',
  },
  homocineticas: {
    partes: ['guardapolvo-del-eje'], solo: 'del',
    donde: (r) => `En las puntas del semieje de ${r}.`,
    hace: 'Lleva la fuerza a la rueda aunque esté girada. Gastada, suena «trac, trac» al dar la curva.',
    nota: 'Lo encendido son los guardapolvos: esta pieza va adentro.',
  },
  semiejes: {
    partes: ['eje', 'guardapolvo-del-eje'], solo: 'del', porRueda: 1, junto: EN_SU_SITIO,
    donde: (r) => `De la caja de cambios a ${r}.`,
    hace: 'Lleva la fuerza de la caja a la rueda.',
  },
  guardapolvos: {
    partes: ['guardapolvo-del-eje'], solo: 'del', junto: EN_SU_SITIO,
    donde: (r) => `En las puntas del semieje de ${r}.`,
    hace: 'Son los fuelles de caucho que guardan la grasa del eje. Rotos, entra tierra y la punta se daña.',
  },
  llantas: {
    partes: ['llanta'], porRueda: 1, junto: { texto: 'Con el rin', partes: ['llanta', 'rin'] },
    donde: (r) => `Es el caucho de ${r}.`,
    hace: 'Es lo único del carro que toca el piso. Lisa, patina con la lluvia y frena más largo.',
  },
  rines: {
    partes: ['rin'], porRueda: 1, junto: { texto: 'Con la llanta', partes: ['llanta', 'rin'] },
    donde: (r) => `Es el metal de ${r}, donde va montada la llanta.`,
    hace: 'Sostiene la llanta. Golpeado, pierde aire o hace temblar el timón.',
  },
};

// Las demás: [qué se enciende, dónde queda, qué hace, y la nota si lo encendido es la zona].
const EN_LAS_POLEAS = 'Lo encendido son las poleas, el costado del motor donde va.';
const DENTRO_DEL_MOTOR = 'Lo encendido es el motor: va por dentro.';
const EN_LA_CAMPANA = 'Lo encendido es la parte de la caja que se pega al motor: va por dentro.';
const FRENOS_DE_LAS_RUEDAS = ['di', 'dd', 'ti', 'td'].flatMap((e) => ['disco', 'afuera', 'adentro', 'mordaza'].map((p) => e + '.' + p));
const EN_EL_CARRO = {
  'bomba-freno': [['bomba-freno'], 'Debajo del capó, al fondo, frente al pedal del freno.', 'Cuando pisas el pedal, manda el líquido de frenos a las cuatro ruedas. Si falla, el pedal se va al fondo.'],
  servofreno: [['servofreno'], 'Debajo del capó, al fondo, entre el pedal y la bomba de freno.', 'Te ayuda a pisar el freno. Si falla, el pedal queda duro.'],
  'liquido-frenos': [['deposito-frenos', 'tuberia-frenos'], 'En un depósito debajo del capó, y de ahí a las cuatro ruedas.', 'Lleva la fuerza de tu pie hasta las ruedas. Con el tiempo coge agua y frena menos: por eso se cambia.'],
  frenos: [[...FRENOS_DE_LAS_RUEDAS, 'bomba-freno', 'servofreno', 'tuberia-frenos'], 'En las cuatro ruedas, y de ahí hasta el pedal.', 'Paran el carro: al pisar el pedal, las pastillas aprietan el disco. Atrás, muchos carros llevan bandas y campana.'],
  suspension: [['di', 'dd', 'ti', 'td'].flatMap((e) => ['amortiguador', 'resorte', ...(e[0] === 'd' ? ['tijera', 'rotula'] : ['brazo-trasero'])].map((p) => e + '.' + p)), 'Detrás de las cuatro ruedas.', 'Carga el carro, recibe los huecos y mantiene las ruedas pegadas al piso.'],

  'caja-direccion': [['caja-direccion'], 'Abajo, detrás del motor, de lado a lado.', 'Convierte el giro del timón en el movimiento de las ruedas. Dañada, gotea o pone dura la dirección.'],
  direccion: [['caja-direccion', 'timon', 'di.terminal', 'dd.terminal'], 'Del timón a las ruedas de adelante.', 'Gira las ruedas cuando mueves el timón.'],

  'aceite-motor': [['carter'], 'Dentro del motor. Se guarda abajo, en el cárter.', 'Engrasa el motor por dentro y le quita calor. Viejo, deja de protegerlo y el motor se gasta.', 'Lo encendido es el cárter, donde se guarda.'],
  'filtro-aceite': [['motor'], 'Enroscado en el motor. El sitio cambia según el carro.', 'Detiene la mugre del aceite. Se cambia cada vez que se cambia el aceite.', 'Lo encendido es el motor, donde va enroscado.'],
  'filtro-aire': [['filtro-aire'], 'Debajo del capó, dentro de una caja plástica.', 'Detiene el polvo del aire que respira el motor. Tapado, el carro pierde fuerza.'],
  'filtro-gasolina': [['tanque'], 'Entre el tanque y el motor. En muchos carros va dentro del tanque.', 'Detiene la mugre de la gasolina. Tapado, el carro se ahoga o no prende.', 'Lo encendido es el tanque, de donde sale la gasolina.'],

  'correa-reparticion': [['poleas'], 'A un costado del motor, detrás de una tapa.', 'Mueve las válvulas a la par con los pistones. Si se parte, el motor se puede dañar: por eso se cambia antes.', EN_LAS_POLEAS],
  'cadena-reparticion': [['poleas'], 'Dentro del motor, a un costado.', 'Mueve las válvulas a la par con los pistones. Estirada, suena al prender el carro.', EN_LAS_POLEAS],
  'correa-accesorios': [['poleas'], 'A un costado del motor, por fuera.', 'Mueve el alternador y, según el carro, el aire, la dirección y la bomba de agua. Gastada, chilla.', 'Lo encendido son las poleas que mueve.'],
  tensor: [['poleas'], 'A un costado del motor, apoyado en la correa.', 'Mantiene templada la correa. Gastado, suena, y la correa se puede salir.', EN_LAS_POLEAS],
  culata: [['culata'], 'Es la parte de arriba del motor.', 'Tapa los cilindros y lleva las válvulas. Se puede torcer si el motor se recalienta.'],
  'empaque-culata': [['culata'], 'Arriba en el motor, entre el bloque y la culata.', 'No deja que se junten el agua, el aceite y los gases. Quemado, el carro se recalienta o bota humo blanco.', 'Lo encendido es la culata: el empaque va debajo.'],
  valvulas: [['culata'], 'Dentro de la culata, arriba en el motor.', 'Dejan entrar el aire y la gasolina, y salir el humo. Quemadas o torcidas, el motor pierde fuerza.', 'Lo encendido es la culata: van por dentro.'],
  'tapa-valvulas': [['tapa-valvulas'], 'Encima del motor.', 'Cubre las válvulas y no deja salir el aceite.'],
  'empaque-tapa-valvulas': [['tapa-valvulas'], 'Encima del motor, debajo de la tapa de válvulas.', 'No deja que el aceite se salga por arriba. Dañado, el motor se ve engrasado y huele a quemado.', 'Lo encendido es la tapa de válvulas: el empaque va debajo.'],
  carter: [['carter'], 'Debajo del motor.', 'Es la olla donde se guarda el aceite. Un golpe por debajo la puede romper.'],
  'empaque-carter': [['carter'], 'Debajo del motor, entre el bloque y el cárter.', 'No deja que el aceite se salga por debajo. Dañado, el carro mancha el piso.', 'Lo encendido es el cárter: el empaque va encima.'],
  anillos: [['motor'], 'Dentro del motor, alrededor de cada pistón.', 'Sellan el pistón contra el cilindro. Gastados, el carro bota humo azul y gasta aceite.', DENTRO_DEL_MOTOR],
  pistones: [['motor'], 'Dentro del motor, uno por cilindro.', 'Suben y bajan con cada explosión: de ahí sale la fuerza del carro.', DENTRO_DEL_MOTOR],
  casquetes: [['motor'], 'Dentro del motor, donde gira el cigüeñal.', 'Dejan girar el cigüeñal sin roce. Gastados, el motor golpea.', DENTRO_DEL_MOTOR],
  'bomba-aceite': [['motor'], 'Dentro del motor, abajo.', 'Manda el aceite a todo el motor. Si falla, el motor se funde.', DENTRO_DEL_MOTOR],
  motor: [['motor'], 'Debajo del capó.', 'Quema la gasolina y mueve el carro.'],

  bujias: [['bobinas'], 'Enroscadas arriba en el motor, una por cilindro.', 'Dan la chispa que prende la gasolina. Gastadas, el carro tiembla, gasta más o le cuesta prender.', 'Lo encendido son las bobinas: las bujías van debajo.'],
  'cables-bujia': [['bobinas'], 'Arriba en el motor, uno para cada bujía.', 'Llevan la corriente hasta las bujías. Dañados, el carro tiembla.', 'Lo encendido es el sitio donde van, encima de las bujías.'],
  bobinas: [['bobinas'], 'Arriba en el motor, encima de las bujías.', 'Suben la corriente de la batería para que la bujía dé la chispa. Si falla una, el carro tiembla.'],
  inyectores: [['multiple'], 'En el motor, en la punta del múltiple. Uno por cilindro.', 'Riegan la gasolina en cada cilindro. Sucios, el carro tiembla y gasta más.', 'Lo encendido es el múltiple, por donde entra el aire: van en la punta.'],
  'cuerpo-aceleracion': [['multiple'], 'A la entrada del múltiple, después del filtro de aire.', 'Deja pasar el aire cuando aceleras. Sucio, el motor queda inestable cuando el carro está quieto.', 'Lo encendido es el múltiple: va a la entrada.'],
  'bomba-gasolina': [['tanque'], 'Dentro del tanque, en la mayoría de los carros.', 'Manda la gasolina al motor. Si falla, el carro se apaga o no prende.', 'Lo encendido es el tanque: va por dentro.'],
  tanque: [['tanque'], 'Debajo del carro, delante de las ruedas de atrás.', 'Guarda la gasolina.'],
  'sensor-oxigeno': [['tubo-escape'], 'Enroscado en el tubo de escape.', 'Mide los gases para que el motor queme bien la gasolina. Dañado, el carro gasta más.', 'Lo encendido es el tubo de escape, donde va enroscado.'],

  radiador: [['radiador'], 'Adelante, detrás de la parrilla.', 'Enfría el agua del motor con el aire que entra. Tapado o roto, el carro se recalienta.'],
  'mangueras-radiador': [['mangueras-radiador'], 'Entre el radiador y el motor.', 'Llevan el agua caliente al radiador y la fría de vuelta. Con los años se tuestan y se revientan.'],
  termostato: [['mangueras-radiador'], 'En el motor, donde llega la manguera del radiador.', 'Abre el paso del agua cuando el motor ya calentó. Pegado, el carro se recalienta.', 'Lo encendido es la manguera que llega hasta él.'],
  refrigerante: [['radiador', 'mangueras-radiador'], 'Da vueltas entre el motor y el radiador.', 'Le saca el calor al motor y no deja que se oxide por dentro.', 'Lo encendido es el radiador y su manguera, por donde pasa.'],
  ventilador: [['ventilador'], 'Pegado al radiador.', 'Enfría el radiador cuando el carro está quieto. Si no prende, el carro se recalienta en los trancones.'],
  'bomba-agua': [['poleas'], 'A un costado del motor.', 'Mueve el agua entre el motor y el radiador. Si falla, el carro se recalienta.', EN_LAS_POLEAS],

  clutch: [['campana-caja'], 'Entre el motor y la caja.', 'Une el motor con las ruedas y lo suelta cuando pisas el pedal. Gastado, el motor se acelera y el carro no corre.', EN_LA_CAMPANA],
  'prensa-clutch': [['campana-caja'], 'Entre el motor y la caja.', 'Aprieta el disco contra el volante, para que la fuerza del motor pase a la caja.', EN_LA_CAMPANA],
  'disco-clutch': [['campana-caja'], 'Entre el motor y la caja.', 'Es lo que se gasta del clutch: por él pasa la fuerza del motor a la caja. Acabado, patina.', EN_LA_CAMPANA],
  'balinera-clutch': [['campana-caja'], 'Entre el motor y la caja.', 'Empuja la prensa cuando pisas el pedal. Dañada, suena al pisar el clutch.', EN_LA_CAMPANA],
  'volante-motor': [['campana-caja'], 'Entre el motor y el clutch.', 'Mantiene el motor girando parejo, y en él se apoya el disco del clutch.', EN_LA_CAMPANA],
  arranque: [['campana-caja'], 'Donde se juntan el motor y la caja.', 'Le da las primeras vueltas al motor para que prenda. Dañado, el carro no da arranque.', 'Lo encendido es la parte de la caja que se pega al motor: va a un lado.'],
  'caja-cambios': [['caja-cambios'], 'Pegada al motor.', 'Pasa la fuerza del motor a las ruedas, con más fuerza o con más velocidad según el cambio.'],
  'aceite-caja': [['caja-cambios'], 'Dentro de la caja de cambios.', 'Engrasa los piñones de la caja. Bajito o viejo, los cambios entran duros.', 'Lo encendido es la caja: va por dentro.'],

  exhosto: [['escape'], 'Debajo del carro, del motor hasta atrás.', 'Saca los gases del motor. Con huecos, suena.'],
  mofle: [['mofle'], 'Atrás, debajo del carro.', 'Le baja el ruido al motor. Roto, el carro suena duro.'],
  catalizador: [['catalizador'], 'Debajo del carro, en el tubo de escape.', 'Limpia los gases antes de que salgan. Tapado, el carro pierde fuerza.'],
  'multiple-escape': [['multiple-escape'], 'Pegado al motor, donde empieza el escape.', 'Recoge los gases de todos los cilindros.'],

  bateria: [['bateria'], 'Debajo del capó, a un lado del motor.', 'Da la corriente para prender el carro. Acabada, no da arranque.'],
  alternador: [['poleas'], 'En el motor, movido por la correa.', 'Carga la batería mientras el carro anda. Si falla, la batería se descarga y el carro se apaga.', EN_LAS_POLEAS],
  'compresor-aire': [['poleas'], 'En el motor, movido por la correa.', 'Mueve el gas que enfría el aire. Dañado, el aire sale caliente.', EN_LAS_POLEAS],
};

export const CON_3D = [...Object.keys(EN_LAS_RUEDAS), ...Object.keys(EN_EL_CARRO)];

const conMayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const CUANTAS = ['', 'una', 'dos'];

// «la rueda de adelante del conductor», «cada rueda de atrás», «cada rueda del lado del pasajero».
function laRueda(ejes, lados) {
  const eje = ejes.length > 1 ? '' : ejes[0] === 'd' ? DE_ADELANTE : DE_ATRAS;
  const quien = lados.length > 1 ? '' : lados[0] === 'i' ? 'del conductor' : 'del pasajero';
  if (eje && quien) return `la rueda ${eje} ${quien}`;
  return ['cada rueda', eje || (quien && 'del lado ' + quien)].filter(Boolean).join(' ');
}

function enLasRuedas(p, t, genero) {
  const ejes = EJES[p.solo || t.eje] || EJES.ambos;
  const lados = LADOS[t.lado] || LADOS.ambos;
  const esquinas = ejes.flatMap((e) => lados.map((l) => e + l));
  const prende = esquinas.flatMap((e) => p.partes.map((parte) => e + '.' + parte));
  const son = esquinas.length * (p.porRueda || 0);
  const porRueda = CUANTAS[p.porRueda] === 'una' && genero === 'm' ? 'uno' : CUANTAS[p.porRueda];
  const cuenta = son < 2 ? '' : esquinas.length > 1 ? ` Son ${son}: ${porRueda} por rueda.` : ` Son ${son}.`;
  return { prende, donde: p.donde(laRueda(ejes, lados)) + cuenta, hace: p.hace, nota: p.nota || '', sola: !p.nota, una: Boolean(p.una), junto: p.junto || null, partes: p.partes, tambor: p.solo === 'tras' };
}

// Lo que se muestra de un trabajo guardado, o null si su pieza todavía no está en 3D:
//   titulo   con su seña («Pastillas de freno delanteras»); corto, sin ella
//   donde, hace   en palabras del dueño del carro
//   prende   qué se enciende en el carro por dentro
//   nota     si lo encendido es la zona y no la pieza, qué es
//   sola     si se puede ver sola; `partes` son las suyas en una rueda (`una`: con mostrar una basta), y `junto`, con qué
//            más se puede mostrar
//   tambor   si va en un freno de bandas: esa rueda se dibuja con campana y no con disco
export function dondeQueda(t) {
  const p = piezaMecanica(t.pieza);
  const enRueda = p && EN_LAS_RUEDAS[t.pieza];
  const enCarro = p && EN_EL_CARRO[t.pieza];
  if (!enRueda && !enCarro) return null;
  const varias = Boolean(t.cantidad > 1 || t.varias);
  const nombres = { titulo: conMayuscula(nombreDeLaPieza({ ...t, varias, cantidad: 0 })), corto: conMayuscula(nombreDeLaPieza({ pieza: t.pieza, varias })) };
  if (enRueda) return { ...nombres, ...enLasRuedas(enRueda, t, p.genero) };
  const [prende, donde, hace, nota = ''] = enCarro;
  return { ...nombres, prende, donde, hace, nota, sola: false, una: false, junto: null, partes: [], tambor: false };
}
