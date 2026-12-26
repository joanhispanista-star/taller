# Plan: el taller completo (ayudante, gastos, arriendo y ganancias), con nombre y diseño nuevos

Plan escrito el sáb 5-dic-2026 y **aprobado por Joan ese mismo día**: a la pregunta «¿Arranco a construir con el
nombre Cabina y el letrero de la opción A?» contestó «Sí, arranca». **Las fases 1, 2 y 3 quedaron hechas el 5-dic** (ver
los tres «Estado», abajo) **y se publicaron el vie 25-dic-2026**, cuando Joan contestó «Sí, publica» (ver «Publicado»,
abajo). Ese mismo 25-dic quedaron hechos el Panel de ganancias (fase 4) y la copia de seguridad (de la fase 5), **y se
publicaron el sáb 26-dic-2026**, cuando Joan contestó «Publica todo» (ver el otro «Publicado»). Faltan los modos Ayudante y
Administrador.

## El pedido, en palabras de Joan (5-dic, con la foto de la fachada de un taller)

> quiero que el ayudante del administrador tenga la opcion de anotar que empleado pinto que pieza y dejar que las
> piezas se vean en 3d y dejame en la demo un taller funcional con empleados de prueba trabajos hechos con su
> historial y los trabajos que se estan haciendo y los que estan pendientes de esa forma el administrador pordra
> ver como realmente funcionaria si fuera su app, tambien quiero un grafico de entradas de dinero trabajos hechos
> con su panel de control y con algunos datos demo y ver las ganancias e incluso agregar lo del arriendo de dos
> locales con sus recibos, el ayudante tambien debe de tener un registro de los gastos de insumos como pintura y
> demas. y que el administrador tenga un mejor control de gastos y salidas y ver el restante que son ganancias, y
> que se vea bien detallada la app y ponle un nombre a la app y un diseño como esta foto

## Qué existe hoy y qué falta

| Lo que pidió | Hoy | Falta |
|---|---|---|
| Anotar qué empleado pintó qué pieza, con las piezas en 3D | **Existe.** Se toca la pieza (o su chip), se le pone estado y pintor; la pieza se pinta de verde, amarillo o naranja en el carro | Nada de fondo. En la demostración de hoy las piezas de los carros en 3D no traen pintor y están del lado que no se ve |
| Qué pintó cada empleado y cuánto se le paga | **Existe** (pestaña Empleados): $ 90.000 por pieza terminada, semana por semana | Nada |
| Trabajos hechos con su historial | **Existe** (pestaña Historial), con cobrado, pintores y «queda» | La demostración solo trae 3 carros entregados |
| Trabajos que se están haciendo y pendientes | A medias: el Garaje los lista todos juntos | Partir la lista en Pendientes · En curso · Hechos; avisar las piezas sin pintor |
| Taller de demostración que funcione | 3 empleados y 8 carros | 5 empleados y unas diez semanas de carros; que la demostración no se sume con lo real |
| Gráfica de entradas de dinero y panel de control | A medias (Indicadores): cobrado, pagado a pintores, «queda», dos gráficas de barras | Entró contra salió, la ganancia de verdad, en qué se fue la plata |
| Gastos de insumos (pintura y demás) que anota el ayudante | **No existe** | Todo: anotar, listar, foto del recibo |
| Arriendo de dos locales con sus recibos | **No existe** | Todo: locales, pago del mes, recibo guardado, servicios |
| «Ayudante» y «administrador» | **No existe.** No hay cuentas ni permisos; «asistente» es solo un rol de empleado | Dos modos en el mismo teléfono (ver «Lo que frena») |
| Nombre de la app | «Taller de Pintura», provisional (LEEME, decisión 6) | Escogerlo |
| Diseño como la foto | Gris azulado con naranja | Carbón, blanco y cian, con letrero |

La tabla es la del 5-dic por la mañana, antes de construir. **Al cierre de la fase 3** ya están hechos el nombre, el
diseño, el taller de demostración, los tres grupos de Trabajos, los gastos de insumos y el arriendo de los dos locales
con sus recibos. **Desde el 25-dic también** la ganancia y su gráfica (el Panel, fase 4). Faltan los modos Ayudante y
Administrador (fase 5).

## Lo que se decidió (Joan, 5-dic: el nombre Cabina, el letrero de la opción A y este plan)

1. **Nombre de la app: «Cabina»** (decidido; las otras eran «Barniz» y «Taller al Día»). Búsqueda rápida en internet el 5-dic: no
   salió ningún programa de talleres con esos nombres. **No se consultó el registro de marcas (SIC)**: se mira antes de
   pagar un dominio, un aviso o tarjetas.
2. **El nombre del taller lo escribe cada taller en su teléfono** y sale arriba, grande, como un letrero (opción A,
   la que escogió Joan); el nombre de la app va pequeño debajo. La opción B era al revés. El nombre de un taller de verdad
   nunca va en el código ni en la página publicada: la foto de Joan es de un taller real y de ahí solo se tomaron los
   colores y el estilo del letrero, no el nombre ni el logo.
3. **Colores**: fondo `#131416`, panel `#1d1f22`, panel 2 `#282b2f`, texto `#f4f6f8`, texto suave `#a2aab4`, acento
   cian `#22b8f0` (letra sobre el acento `#04151d`), borde `#383c42`, letrero `#0a0b0c`. El naranja, el amarillo y el
   verde quedan solo para el estado de la pieza (hoy el naranja es también el acento).
4. **Pestañas**: Trabajos · Gastos · Empleados · Historial · Panel. «Garaje» pasa a llamarse Trabajos; «Vehículos»
   (los modelos en 3D) pasa a ser un botón dentro de Trabajos, porque seis pestañas no caben en un teléfono de 320.
   **En la fase 1 las pestañas son Trabajos · Vehículos · Empleados · Historial · Indicadores**: Gastos y Panel
   aparecen cuando existan (fases 3 y 4), no antes; una pestaña que no abre nada sería prometer lo que no hay.
   **Desde la fase 3 son Trabajos · Gastos · Empleados · Historial · Indicadores**, y «Vehículos» ya es el botón
   «Modelos en 3D» de Trabajos. **Desde la fase 4 (25-dic), Panel tomó el lugar de Indicadores.**
5. **Dos modos en el mismo teléfono**: Ayudante (anota trabajos y gastos) y Administrador (además ve el Panel, el
   arriendo y lo cobrado), con una clave para pasar a Administrador.

## Fases y fechas (Joan dijo «arranca» el sáb 5-dic; el mar 8 es festivo)

| Fase | Qué queda funcionando en la app | Lista |
|---|---|---|
| 1 | Nombre y diseño: colores, letrero, «nombre del taller», pestañas con sus nombres nuevos, iconos | **hecha el sáb 5-dic** (era para el lun 7) · **publicada el vie 25-dic** |
| 2 | Taller de demostración completo (5 empleados y 34 carros en ocho semanas, cada pieza con su pintor) y Trabajos en tres grupos | **hecha el sáb 5-dic** (era para el mié 9) · **publicada el vie 25-dic** |
| 3 | Gastos: insumos con foto del recibo; arriendo de los dos locales con su recibo de cada mes; servicios | **hecha el sáb 5-dic** (era para el vie 11) · **publicada el vie 25-dic** |
| 4 | Panel del administrador: entró, salió y ganancia; gráfica por semana; en qué se fue la plata; por cobrar y avisos | **hecha el vie 25-dic** (era para el dom 27; antes, el lun 14) · **publicada el sáb 26-dic** · falta cómo se acomoda en un computador |
| 5 | Copia de seguridad: sacar y volver a meter todo en un archivo | **hecha el vie 25-dic** (era para el mar 29) · **publicada el sáb 26-dic** |
| 5 | Ayudante y Administrador con clave | mar 29-dic (era mar 15-dic) |
| — | Publicar los modos Ayudante y Administrador, **solo con el «publica» de Joan**: `npm test`, `npm run sellar`, `git push`, y mirarlo en un iPhone | mié 30-dic (era mié 16-dic) |

Cada fase termina con las pruebas en verde, una hoja de pantallazos de la app DE VERDAD para Joan y un commit local.
Con lo publicado el vie 25 y el sáb 26-dic (las fases 1 a 4 y la copia de seguridad) ya se le puede mostrar a un taller, en su
propio teléfono, con los gastos, el arriendo y el Panel de ganancias funcionando de verdad. Las fechas de las fases 4 y 5 se
movieron unas dos semanas: nadie las arrancó mientras las tres primeras esperaban el «publica».

## Estado: fase 1 hecha (sáb 5-dic-2026), publicada el vie 25-dic

Para arrancar la fase 2 desde cero, esto es lo que hay:

- **La app se llama Cabina** en los títulos, el manifest (el `id` sigue siendo `taller-pintura`), la etiqueta de
  iPhone y el texto de WhatsApp («Enviado desde Cabina»). «Garaje» se llama **Trabajos** en las pestañas, en el
  camino de vuelta del visor y en los avisos; los archivos (`garaje.html`, `garaje.js`) no se renombraron.
- **El letrero** (`js/marca.js`, puro; `js/letrero.js`, la pantalla): arriba el nombre del taller, que se escribe
  tocándolo y se guarda en `localStorage` (`taller-pintura:taller`); debajo «Latonería y pintura · con Cabina». Sin
  nombre dice «Cabina» y «Toca para poner el nombre del taller». Está en Trabajos y en el tablero; el visor conserva
  su barra de placa y datos.
- **Los colores**: `css/estilos.css` (`:root`), el `theme-color`, el manifest, el fondo y el piso del 3D
  (`js/visor.js`, `js/piso-vitrina.js`), `diagnostico.html`, `probar-carro.html` y los iconos
  (`herramientas/generar-iconos.mjs`, `npm run iconos`).
- **Pruebas**: `pruebas/letrero.test.js` (23 pruebas nuevas); la suite completa en verde. Sellado (`npm run sellar`).
- **Mirado en la app de verdad**, con un Edge sin ventana, tocando y escribiendo como una persona
  (`pruebas/datos-externos/fase1-letrero/capturar.mjs app | medir | hojas`, fuera de git): las hojas
  `fase1-hoja-1.png` y `fase1-hoja-2.png` de esa carpeta son las que vio Joan. Medido de 320 a 412 px: la barra mide
  lo mismo con cualquier nombre, nada se sale de la pantalla, y un nombre solo termina en puntos con más de unas 35
  letras en un celular de 320 a 360 px.
- **Lo que NO se hizo en la fase 1, a propósito**: la píldora «Ayudante / Administrador» del boceto (fase 5), las
  pestañas Gastos y Panel (fases 3 y 4) y el botón «Modelos en 3D» dentro de Trabajos (cuando Vehículos deje de ser
  pestaña). Y un detalle pendiente para la fase 2: las miniaturas de `vehiculos/` se sacaron con el fondo gris azulado
  de antes; se rehacen con la demostración completa.
- **No comprobado**: cómo se ve en un iPhone y en un Android de verdad (solo Edge sin ventana en el PC), y el
  registro de marcas de la SIC para «Cabina».

## Estado: fase 2 hecha (sáb 5-dic-2026), publicada el vie 25-dic

Para arrancar la fase 3 desde cero, esto es lo que hay además de lo de la fase 1:

- **La demostración es un taller completo** (`js/demo-taller.js`, las tablas; `js/demo.js`, cargarla, quitarla y
  ponerla al día): 34 carros en las últimas ocho semanas (26 entregados, 5 en curso y 3 pendientes) y 5 empleados. El
  plan decía «~22 carros en diez semanas»: quedaron ocho semanas, que son las que dibuja Indicadores, y 34 carros,
  porque las cifras de noviembre de los bocetos (14 carros entregados y $ 21.300.000) piden tres o cuatro entregas por
  semana. Cobrado por semana: 4,6 · 5,9 · 4,1 · 5,2 · 4,4 · 6,3 · 5,4 millones y 2,9 en la semana en curso. En total,
  $ 38.800.000 cobrados y $ 14.310.000 pagados a pintores y latoneros (159 piezas); «queda» $ 24.490.000, sin gastos
  todavía. Tres carros traen piezas sin pintor, a propósito, para que se vea el aviso.
- **Trabajos en tres grupos** (`js/trabajos.js`, puro; `js/garaje-pantalla.js` y `garaje.html`, la pantalla):
  Pendientes, En curso y Hechos, con quién pinta cada carro y, en naranja, las piezas sin pintor. Hechos trae esta
  semana y las cuatro anteriores; lo más viejo queda en Historial.
- **Lo real y la demostración no se suman** (`numerosDeQuien`, en `js/demo.js`; el interruptor «Del taller ·
  Demostración» de `tablero.html`): Empleados, Historial y el Panel cuentan lo uno o lo otro. **La fase 3 tiene que
  respetarlo**: un gasto de demostración lleva `demo: true` y solo cuenta en la vista «Demostración»; `js/plata.js`
  recibe los carros y los gastos ya escogidos, no los escoge por su cuenta.
- **Una demostración vieja se pone al día**: la de otra semana, o la de la versión publicada (8 carros y 3
  empleados), se ofrece quitar y cargar de nuevo con las fechas de hoy, preguntando antes. Los gastos de demostración
  de la fase 3 tienen que entrar en ese mismo «quitar y cargar» (`quitarLaDemostracion`, `cargarDemo`).
- **Las gráficas por semana** quedaron a escala y con la cifra corta encima (`pesosCortos`, en `js/tablero.js`). Se fueron
  con Indicadores: el Panel (fase 4) trae la suya.
- **La fila de la lista** (Trabajos, Historial, «En el taller ahora») cabe en un celular de 320: foto, y a su derecha
  placa, fecha y marca; lo demás, por debajo y a todo el ancho.
- **Las miniaturas de `vehiculos/`** se rehicieron con el carbón nuevo (las tres de la tabla).
- **Pruebas**: `pruebas/demo-taller.test.js` (8) y `pruebas/trabajos.test.js` (14), nuevas; la suite completa son
  565: 564 pasan y 1 se salta (la de siempre). Sellado (`npm run sellar`).
- **Mirado en la app de verdad** con un Edge sin ventana (`pruebas/datos-externos/fase2-trabajos/capturar.mjs app |
  medir | hojas`, fuera de git): `fase2-hoja-1.png` y `fase2-hoja-2.png` de esa carpeta son las hojas para Joan. De
  320 a 412 px nada se sale de su tarjeta en ninguno de los tres grupos.
- **Lo que NO se hizo, a propósito**: Gastos, arriendo y Panel (fases 3 y 4) y los modos Ayudante y Administrador
  (fase 5). El rol se sigue llamando «Asistente» en la pantalla y Joan dice «ayudante»: se decide en la fase 5.
- **Pendientes menores, vistos y dejados** (no eran de esta fase): en Historial y en «En el taller ahora» la foto del
  carro es un cuadro de su color aunque el carro tenga modelo en 3D (en Trabajos sí sale la miniatura); la Spark de
  muestra dice «gris» y su miniatura se ve beige (el nombre sale de `colorFoto`); y en la precarga siguen cuatro
  miniaturas de modelos anteriores (unos 105 KB) que ninguna entrada de la tabla usa.
- **No comprobado**: un iPhone y un Android de verdad (solo Edge sin ventana en el PC).

## Estado: fase 3 hecha (sáb 5-dic-2026), publicada el vie 25-dic

Para arrancar la fase 4 desde cero, esto es lo que hay además de lo de las fases 1 y 2:

- **La pestaña Gastos** (`gastos.html`; `js/gastos-pantalla.js`, la pantalla; `css/negocio.css`, sus estilos). Dos
  mitades. **Insumos**: «＋ Anotar gasto» (qué se compró, detalle, cuánto, cuándo, para cuál local, para cuál carro y la
  foto del recibo), las compras por semana con su total, y filtros por local y «Sin recibo». **Arriendo y servicios**
  (`?p=fijos`): una tarjeta por local con lo que paga, qué día y cómo va este mes («pagado», «falta pagarlo», «está
  vencido»), el botón «Marcar pagado y guardar el recibo», los tres meses anteriores, y los servicios mes por mes; un
  servicio se puede anotar antes de pagarlo. El botón de esa mitad lleva en un círculo cuántas cosas esperan pago. La
  página dice, siempre a la vista, que es control interno y no contabilidad ni factura electrónica.
- **El modelo y la base** (`js/gastos.js`, sin DOM): `crearGasto`, `crearLocal`, `faltaEnElGasto`, y las operaciones
  que `js/garaje.js` suma al almacén (`listarGastos`, `guardarGasto(gasto, recibo)`, `borrarGasto`, `verRecibo`,
  `listarLocales`, `guardarLocal`, `borrarLocal`). **La base `taller-pintura` es la versión 3**: almacenes `gastos`,
  `locales` y `recibos`, creados sin tocar carros, fotos ni empleados (probado subiendo una base de la versión 2). El
  recibo es una foto reducida a 1.280 px, guardada aparte del gasto y en la misma transacción. Un gasto es `{ id,
  tipo: insumo | arriendo | servicio | otro, que, detalle, valor, fecha, mes, local, placa, recibo, pagado, demo,
  creado }`: `fecha` es el día de la compra o del pago (en un servicio sin pagar, el día en que vence); `mes`
  («2026-12», solo en arriendo y servicio) es el mes que cubre; `recibo` es el id de la foto, 0 si no hay; solo un
  servicio puede tener `pagado: false`. Un local es `{ id, nombre, uso, arriendo, diaDePago, activo, demo, creado }`;
  el que se deja de usar queda con `activo: false`, porque sus gastos lo siguen nombrando.
- **Las cuentas** (`js/gastos-cuentas.js`, puro). Lo que la fase 4 necesita ya está:
  **`salidasPorGastos(gastos, { inicio, fin })`** devuelve `{ insumos, arriendo, servicios, otros, total, cuantos }`
  con lo PAGADO en ese rango (el `fin` no entra; un servicio que todavía no se paga no cuenta). `rangoDelMes('2026-11')`
  da el rango de un mes; `porPagar(gastos, locales, ahora)` da los arriendos del mes y los servicios que esperan pago
  (los «avisos» del Panel); `estadoDelArriendo`, `serviciosPorMes` y `semanasDeCompras` son lo que pinta Gastos.
- **Lo real y la demostración tampoco se suman aquí**: Gastos usa `numerosDeQuien(carros, empleados, preferida,
  { gastos, locales })` (`js/demo.js`) y el mismo interruptor «Del taller · Demostración», con la misma memoria
  (`sessionStorage`, `taller-pintura:vista`). Un gasto o un local es de la vista donde se anota: mirando la demostración
  es de práctica (`demo: true`, se va con ella) y la hoja lo dice; la casilla «Anotarlo en lo del taller, de verdad» lo
  pasa a lo real. **El Panel recibe los carros y los gastos ya escogidos; no los escoge por su cuenta.**
- **La demostración trae sus gastos** (`js/demo-gastos.js`): dos locales (Local 1 · Latonería, $ 1.800.000, se paga el
  5; Local 2 · Pintura y cabina, $ 1.400.000, se paga el 10) y, cargada el 5-dic-2026, 79 gastos: 54 compras de insumos
  y 1 «otro» en ocho semanas, 7 arriendos y 17 servicios; 77 con un recibo dibujado que dice «RECIBO DE DEMOSTRACIÓN»
  (sin recibo: una caja de lija de $ 58.000 y el agua de diciembre, $ 96.000, que además está sin pagar). Entra y sale
  con `cargarDemo`, `quitarLaDemostracion` y `actualizarLaDemostracion`; a una demostración cargada antes de la fase 3
  se le ofrece «Cargar los gastos de demostración».
- **Las cifras que da la app** (demostración cargada el 5-dic-2026; son las del boceto del plan):

  | Lo pagado en | Insumos | Arriendo | Servicios | Otros | Total |
  |---|---|---|---|---|---|
  | Septiembre | 0 | $ 3.200.000 | $ 657.000 | 0 | $ 3.857.000 |
  | Octubre (compras desde el 12) | $ 2.273.000 | $ 3.200.000 | $ 655.000 | $ 180.000 | $ 6.308.000 |
  | **Noviembre** | **$ 3.460.000** | **$ 3.200.000** | **$ 660.000** | 0 | **$ 7.320.000** |
  | Diciembre, al 5 | $ 794.000 | $ 1.800.000 | $ 312.000 | 0 | $ 2.906.000 |

  Con los $ 8.550.000 de pintores y latoneros de noviembre, «salió» da los $ 15.870.000 del boceto, y contra los
  $ 21.300.000 que entraron queda $ 5.430.000 (25 %): **es la cifra que el Panel tiene que mostrar en noviembre**. En
  la semana del 30-nov: 7 compras por $ 961.000 y una sin recibo; el Local 1 pagado el 3-dic con su recibo; el Local 2
  vence el 10; esperan pago 2 cosas (ese arriendo y el agua).
- **Las pestañas son Trabajos · Gastos · Empleados · Historial · Indicadores.** «Vehículos» es el botón «Modelos en
  3D» de Trabajos (`tablero.html?p=vehiculos`; en esa pantalla ninguna pestaña queda marcada). **«Panel» entró en la
  fase 4 en el lugar de Indicadores**: la lista de pestañas está repetida en `garaje.html`, `tablero.html` y
  `gastos.html`, y `pruebas/letrero.test.js` la vigila en las tres.
- **Pruebas**: `pruebas/gastos.test.js` (23: modelo, base, cuentas y demostración) y
  `pruebas/gastos-pantalla.test.js` (12: la pantalla entera sobre `gastos.html` de verdad, con
  `pruebas/dom-de-mentira.js` y el reloj parado en el 5-dic-2026). La suite completa son 600: 599 pasan y 1 se salta
  (la de siempre). Sellado (`npm run sellar`). **`pruebas/dom-de-mentira.js` sirve tal cual para la pantalla del Panel.**
- **Mirado en la app de verdad** con un Edge sin ventana (`pruebas/datos-externos/fase3-gastos/capturar.mjs app |
  medir | hojas`, fuera de git; servidor propio en el puerto 8364, clics de verdad y una foto escogida de verdad):
  `fase3-hoja-1.png` y `fase3-hoja-2.png` de esa carpeta son las hojas que se le mandaron a Joan. De 320 a 412 px nada
  se corta ni se monta y las cinco pestañas caben en un renglón.
- **El Panel cupo en la precarga** (la duda de la fase 4): pesó 24 KB, porque vive en `tablero.html` y se llevó lo de
  Indicadores. Va en 4.145.307 bytes (91 archivos) y el tope de `pruebas/instalable.test.js` es de 4 MiB: **quedan 49 KB** para los
  modos Ayudante y Administrador. Si algo nuevo no cabe, la salida que ya funciona es la de la mecánica: por fuera de la precarga,
  con su propio paquete, que se guarda al abrirlo una vez con señal. Subir el tope no es la salida.
- **Lo que NO se hizo, a propósito**: el Panel, `js/plata.js` y la ganancia (fase 4: Gastos no resta nada todavía);
  los modos Ayudante y Administrador y la copia de seguridad (fase 5; la copia se hizo el 25-dic). Tampoco recibos en PDF (se guarda la imagen;
  la hoja dice que se le tome un pantallazo) ni gastos repartidos entre varios carros.
- **Pendientes menores, vistos y dejados**: los de la fase 2 siguen igual (el cuadro de color en Historial, la Spark
  «gris» que se ve beige, el rol «Asistente»). La página de NEXECO todavía dice «Taller de Pintura».
- **No comprobado**: un iPhone y un Android de verdad (solo Edge sin ventana en el PC). En el teléfono hay que mirar,
  sobre todo, que «Foto del recibo» deje escoger entre cámara y galería, que el teclado no tape la hoja al anotar, y
  cuánto pesa un recibo si el teléfono no logra reducir la foto.
- **Sin vuelta atrás al publicar**: un teléfono que abra esta versión sube su base a la versión 3 y ya no puede abrirla
  con una versión anterior de la app. Los arreglos, después de publicar, van siempre hacia adelante.

## Publicado: fases 1 a 3 (vie 25-dic-2026)

A la pregunta «¿Publico ya las fases 1 a 3 de Cabina?» Joan contestó «Sí, publica» el vie 25-dic. Esto es lo que salió y
cómo se comprobó:

- **Qué se subió**: hasta el commit `e639fc0` (fase 3), con `git push origin e639fc0…:refs/heads/master`. Van con él
  `9f838cc` (solo textos de «Probar color»; el botón sigue sin ofrecerse en el Logan y la Spark), `9b09834` (fase 1) y
  `c5e490d` (fase 2). **No se subió** `a2e7065` (lo que entiende lo dictado por un mecánico, de otra sesión, hecho ese mismo
  día): no era parte de la pregunta, ninguna pantalla lo usa y espera su propio «publica» (lo tuvo esa misma tarde, junto con las pantallas: ver «mecánica» en el
  LEEME). La versión en vivo pasó de
  `d8ea6de1774b` a `4677150670bf` (86 archivos en la precarga; el motor no cambió).
- **Antes de subir**, sobre una copia limpia de ese commit (no sobre el árbol de trabajo, que otra sesión estaba editando):
  la suite completa, 600 pruebas (599 pasan y 1 se salta, la de siempre); el sello, que ya estaba al día; y, porque habían
  pasado veinte días desde el 5-dic, la demostración cargada en diez fechas, del 25-dic al 1-mar-2027, cruzando el año
  (nada raro), y un recorrido de la app con un Edge sin ventana y la fecha del día (sin errores de página). Cargada el
  25-dic, la demostración muestra los dos arriendos de diciembre pagados y un solo pago pendiente: la luz del Local 2 de
  enero, que vence el 2-ene. «Marcar pagado y guardar el recibo» vuelve a verse del 1.º al 9 de cada mes (la demostración
  paga el Local 1 el día 3 y el Local 2 el día 9, a las 10:30).
- **Después de subir** (GitHub Pages sirvió lo nuevo en menos de un minuto): los 105 archivos que cambian o van en la
  precarga, comparados byte por byte con los del commit, iguales tanto saltándose la caché de la red como con la
  dirección tal cual la pide un teléfono; y la dirección pública abierta en un Edge sin ventana con un perfil nuevo: título
  y manifest «Cabina», las cinco pestañas, la precarga completa guardada (`taller-app-4677150670bf`, 86 archivos), la
  demostración cargada, y Gastos e Indicadores abriendo sin internet. Las herramientas están en
  `pruebas/datos-externos/publicar-25-dic/` (fuera de git); cómo se usan, en el LEEME, «Trampas conocidas».
- **No comprobado**: un iPhone y un Android de verdad. Es lo que le toca a Joan: abrirla, tocar la franja «Hay una versión
  nueva», cargar la demostración, anotar un gasto con «Foto del recibo» (que deje escoger cámara o galería y que el
  teclado no tape la hoja) y mirar Arriendo y servicios. En el iPhone, el nombre «Cabina» bajo el ícono solo cambia
  quitando la app de la pantalla de inicio y agregándola otra vez (Android a veces lo refresca solo, días después), **y
  quitarla se lleva lo que esa app tenga guardado** (sus carros y sus gastos viven dentro de ella, aparte de Safari):
  no se quita de un teléfono que tenga algo que importe.
- **Este documento es público**: el repositorio lo es (GitHub Pages gratis lo exige) y con la fase 1 entró este plan. No
  trae claves, teléfonos, datos de clientes ni el nombre del taller de la foto. Lo que es del negocio (quién paga, cuánto,
  qué se le dijo a quién) no va aquí.
- **La precarga, medida como la sirve GitHub** (finales de línea LF): 4.145.015 bytes, a 49.289 del tope de 4 MiB. En el
  PC, con algunos archivos en CRLF, la prueba mide 4.147.196.

## Estado: fase 4 hecha (vie 25-dic-2026), publicada el sáb 26-dic

- **Qué quedó**: la pestaña **Panel** (`tablero.html?p=panel`): entró, salió y quedó de esta semana, de este mes o del mes pasado;
  las últimas ocho semanas en barras, y en una tabla; en qué se fue la plata; los trabajos; y lo que está pendiente de cobrar, de
  pagar o de anotar. Qué cuenta y qué no, y cómo se probó: LEEME, «El Panel». Las cuentas están en `js/plata.js` y la pantalla en
  `js/panel-pantalla.js`.
- **No es una página aparte**, como decía el plan (`panel.html`): vive dentro del tablero, así que pesa menos, abre sin recargar y usa el
  mismo interruptor «Del taller · Demostración». Ese interruptor decide ahora contando también los gastos y los locales: con un solo
  recibo de verdad anotado, las tres pestañas muestran lo del taller.
- **Noviembre da las cifras del boceto** (demostración cargada el 5-dic-2026): entró $ 21.300.000, salió $ 15.870.000, quedó
  $ 5.430.000. **Una cosa que decía el boceto no era cierta**: en la semana del 2-nov no salió más de lo que entró; quedaron $ 19.000.
  Cargada otro día las cifras cambian, porque sus fechas se corren con ella: el 30-dic, diciembre da $ 24.200.000, $ 16.346.000 y
  $ 7.854.000.
- **La demostración cambió en una cosa**: los 5 carros en curso traen su cobro ($ 4.150.000 en total), para que «Por cobrar» tenga qué
  mostrar. A una cargada antes le falta hasta que se ponga al día.
- **Lo que se fue con Indicadores**: el rango «Todo», la gráfica de piezas terminadas por semana y la lista de los carros en el taller
  (está en Trabajos).
- **Dos cosas se corrigieron el mismo 25-dic.** (1) Un taller que solo hace mecánica veía «Entró $ 0» y «no hay nada pendiente»: esos
  carros se cobran y se entregan en la página del 3D, y nadie se lo decía. Ahora el Panel avisa los que faltan por entregar y dice dónde.
  (2) Al abrir un carro en el 3D, por cerca de un segundo se podían guardar los datos en el carro que no era, con su cobro; eso venía de
  antes, estuvo en la versión publicada y **salió corregido el sáb 26-dic**. Un carro que haya quedado con los datos de otro no se
  arregla solo: se abren sus datos y se le ponen los suyos.
- **Falta**: cómo se acomoda en un computador. Hoy sale en una columna, de lado a lado; hay dos dibujos hechos
  (`pruebas/datos-externos/panel/`, fuera de git) y Joan escoge.
- **No comprobado**: un iPhone y un Android de verdad.

## Estado: la copia de seguridad (fase 5), hecha el vie 25-dic-2026, publicada el sáb 26-dic

- **Qué quedó**: en Trabajos, la fila «Copia de seguridad» (siempre) y una franja cuando ya toca hacer una; `copia.html`, para
  guardarla y para recuperarla. Joan escogió el sitio, «En Trabajos», mirando los bocetos. Qué hace, qué entra y cómo se probó:
  LEEME, «La copia de seguridad».
- **La base sigue en la versión 3**: la copia no le agregó nada.
- **No comprobado**: un iPhone y un Android de verdad. Lo que hay que mirar en el iPhone: que «Guardarla» abra el menú, que
  «Guardar en Archivos» deje escoger iCloud Drive, que el archivo esté ahí, y que «Buscar el archivo» lo encuentre.
- **Lo que falta de la fase 5**: los modos Ayudante y Administrador.

## Publicado: el Panel y la copia de seguridad (sáb 26-dic-2026)

A la pregunta «¿Publico ya la copia de seguridad, el Panel de ganancias y el arreglo del 3D?» Joan contestó «Publica todo» el sáb
26-dic. Esto es lo que salió y cómo se comprobó:

- **Qué se subió**: hasta el commit `7a25f50`, con `git push origin 7a25f50…:refs/heads/master`, a las 9:07 a. m.; a las 9:08 ya se servía.
  Van la copia de seguridad (`56de6f0` y `644a6bd`), el Panel (`2a733e0`, `c8f328e` y `698a566`) y el arreglo del 3D (`d941f85`). La versión
  en vivo pasó de `63e75eaee074` a `a62db9031919` (91 archivos en la precarga; el motor y la mecánica no cambiaron).
- **Antes de subir**, sobre una copia limpia de ese commit: la suite completa, 950 pruebas (949 pasan y 1 se salta, la de siempre); el
  sello, que ya estaba al día; y dos teléfonos con versiones de antes, la del 25-dic y la del 4-dic (base en la versión 2), que
  reciben esta de un salto y conservan todo.
- **Después de subir**: los 132 archivos de la app, iguales byte por byte a los del commit, también pedidos tal como los pide un
  teléfono. Y en la dirección pública, con un Edge sin ventana: el teléfono que ya tenía la versión del 25-dic avisa, espera el toque, se actualiza y
  conserva carros, fotos, mecánica, gastos y recibo; el Panel cuenta lo que ya había; la copia se hace, se baja, se vacía el teléfono y se
  vuelve a meter, igual foto por foto; sin internet abren Trabajos, el Panel y la copia; y los datos de un carro ya no quedan en otro. Los
  recorridos completos, como teléfono nuevo: Panel (98 comprobaciones), copia de seguridad (46), un taller que solo hace mecánica (23) y de la foto
  al video (el único aviso es de antes: el nombre largo de un carro sale recortado con «…» en la barra del 3D).
- **No comprobado**: un iPhone y un Android de verdad. Le toca a Joan: tocar la franja «Hay una versión nueva», mirar el Panel con la
  demostración cargada y hacer una copia de seguridad hasta verla en Archivos.
- **La precarga, como la sirve GitHub** (finales de línea LF): 4.143.125 bytes, a 51.179 del tope de 4 MiB. En el PC, con algunos archivos en
  CRLF, mide 4.145.307.

## Lo que frena, dicho de una vez

1. **Todo vive en UN teléfono.** No hay nube ni cuentas: si el ayudante anota en su celular, el administrador no lo ve
   en el suyo. Para la demostración no importa (se muestra en un aparato). Para que un taller la use con dos personas
   hay dos caminos: (a) una tableta o un teléfono del taller que usan los dos, con clave para el Panel: es lo que
   construye este plan; (b) cada uno en su teléfono con los datos en internet: es otro proyecto (cuentas, servidor
   con costo mensual, Ley 1581), unas tres semanas más. Recomendación: (a) ahora y (b) cuando un taller lo necesite
   de verdad.
2. **La clave del administrador es una cortesía, no seguridad**: los datos están en el teléfono y quien sepa buscar
   los ve. La pantalla lo tiene que decir así.
3. **Si se pierde el teléfono, se pierde todo lo que no esté en una copia de seguridad guardada en otra parte.** La copia está
   hecha y publicada (26-dic), pero no es automática: una página web no puede guardar sola en iCloud ni en Drive. La app
   la pide cada semana; si nadie la hace, no hay copia. «Todo» incluye los recibos, que para un taller son el soporte de lo que pagó.
4. **Es control interno, no contabilidad ni factura electrónica** (DIAN). El Panel lo dice en la pantalla.
5. **Falta la fecha de la cita con un taller.** Este pedido son unas dos semanas de trabajo: vale la pena si hay un
   taller que lo va a ver, y con esa fecha se ordenan las fases. (El estado del negocio no va en este documento, que
   es público: ver «Publicado».)
6. Decisiones viejas del LEEME que este plan toca y no resuelve: una sola tarifa de $ 90.000 por pieza (3), un solo
   pago por pieza aunque trabajen latonero y pintor (9), un solo número de cobro por carro (10).
7. Existe algo parecido de un fabricante de pintura (Axalta, «Drivus Bodyshop Cockpit»: ventas, costos, carga del
   personal y de la cabina). No es un problema: confirma que los talleres piden esto. Sin revisar a fondo.

## Las cuentas de la demostración nueva (ya cuadran en el boceto)

- Noviembre: entró $ 21.300.000 (14 carros entregados; semanas 5,2 + 4,4 + 6,3 + 5,4 millones). Salió $ 15.870.000:
  pago a pintores y latoneros $ 8.550.000 (95 piezas a $ 90.000), insumos $ 3.460.000, arriendo $ 3.200.000
  (Local 1 · Latonería $ 1.800.000, se paga el 5; Local 2 · Pintura y cabina $ 1.400.000, se paga el 10), servicios
  $ 660.000. Queda $ 5.430.000 (25 %).
- Semana del 30-nov: 7 compras de insumos por $ 961.000 (una sin recibo); arriendo del Local 1 pagado el 3-dic; el del
  Local 2 vence el 10-dic.
- Empleados: Carlos Pérez y Yeison Rojas (pintores), Andrés Mora y Wilmer Díaz (latoneros), Luisa Gómez (ayudante).
  Todo con `demo: true`, placas DEM y nombres inventados, como hoy.
- **Desde la fase 2 la app da esas mismas entradas y pagos de noviembre** (14 carros, $ 21.300.000 y 95 piezas,
  cargando la demostración entre el 3 y el 6-dic-2026; `pruebas/demo-taller.test.js` lo vigila). **Desde la fase 3 da también los
  insumos, el arriendo y los servicios de esta lista** (`pruebas/gastos.test.js` lo vigila), y **desde la fase 4 el Panel los
  resta** y da los $ 5.430.000 (`pruebas/plata.test.js`).

## Cómo se construye (para la sesión que lo haga)

- **Archivos nuevos siempre que se pueda** (otras sesiones editan este repo): `js/gastos.js` (registro, sin DOM),
  `js/plata.js` (cuentas puras: entradas, salidas, ganancia, por semana, reparto), `js/letrero.js` (la barra y las
  pestañas, hoy repetidas en `garaje.html` y `tablero.html`), `gastos.html` y `panel.html` con su pantalla,
  `css/negocio.css`, y sus pruebas (`pruebas/gastos.test.js`, `pruebas/plata.test.js`). A los archivos que ya existen
  se les toca lo mínimo y de último, con `git status` antes. **Hechos en la fase 3**: `js/gastos.js`,
  `js/gastos-cuentas.js` (las cuentas de gastos, que el plan no nombraba), `js/gastos-pantalla.js`, `js/demo-gastos.js`,
  `gastos.html`, `css/negocio.css` y sus pruebas. **Hechos en la fase 4**: `js/plata.js`, `js/panel-pantalla.js` (dentro de
  `tablero.html`, sin página propia) y sus pruebas.
- **Base** (hecho en la fase 3; el gasto lleva además `mes`): `taller-pintura` pasa de la versión 2 a la 3 con los almacenes `gastos` (`{ id, tipo: insumo | arriendo |
  servicio | otro, que, detalle, valor, fecha, local, placa, recibo, pagado, demo, creado }`), `locales` y `recibos`
  (la foto, como las fotos de las piezas). Se crean en `onupgradeneeded` y se prueban como en `tablero.test.js`.
  **No se renombran** la base, las claves de `localStorage` ni el prefijo `taller-` de la caché: los teléfonos
  perderían lo guardado.
- **Qué es «entró» y qué es «salió»**: entró = el cobro de los carros entregados en el período (como hoy). Salió = lo
  que pagan las piezas terminadas en el período (`pagoDePieza`, como hoy) más los gastos con fecha en el período.
- **La demostración no se suma con lo real** (hecho en la fase 2): el 5-dic por la mañana los indicadores y el historial mezclaban
  los carros demo con los de verdad. Con plata de por medio eso dejó de ser aceptable.
- **El nombre** (hecho en la fase 1): cambió lo que se lee (`manifest.webmanifest`, los `<title>`,
  `apple-mobile-web-app-title`, `garaje.html`, `diagnostico.html`, `estado.js` «Enviado desde…»). El `name` de
  `package.json` (`taller-pintura`) se dejó: es el nombre de la carpeta y del repositorio, no se lee en la app.
- **Colores escritos en el código** (hecho en la fase 1), fuera de la hoja de estilos: `js/visor.js` (fondo de la
  escena), `js/piso-vitrina.js` (`fondo` y `piso`), `herramientas/generar-iconos.mjs`, el `theme-color` de cada
  página y el del manifest. `pruebas/letrero.test.js` falla si alguno se separa del CSS.
- La precarga tiene tope de 4 MiB y **el 25-dic, con el Panel, va en 3,95** (ver «Estado: fase 3»). Las fotos de recibos no van en
  la precarga.
- Textos al usuario en español; nada que borre trabajo con un solo toque; los empleados se citan por su id.

## Los bocetos

En `pruebas/datos-externos/diseno-negocio/` (fuera de git): `hoja-1.png` a `hoja-4.png` son lo que vio Joan antes
de decir «arranca». Los pantallazos de la app de verdad de cada fase van aparte, en
`pruebas/datos-externos/` (`fase1-letrero/`, `fase2-trabajos/` y `fase3-gastos/`). `tema.css` sigue sirviendo de fuente para el CSS de las pantallas de las
fases 2 a 4 (gastos, locales, panel).

- `tema.css`: los colores y las piezas nuevas (letrero, gastos, locales, panel), encima de `css/estilos.css`.
- `trabajos.html`, `gastos.html` (`?anotar` muestra el formulario), `locales.html`, `panel.html`: pantallas
  dibujadas a mano. `marco.mjs`: el letrero y las pestañas.
- `capturar.mjs app | bocetos | hojas`: saca los pantallazos con un Edge sin ventana. Las pantallas «ya existe» son
  la app de verdad servida con `tema.css` encima (no se toca ningún archivo del repo); las «nuevo» son dibujos.

## Lo que este plan NO hace

- No publica nada por su cuenta: el «arranca» de Joan (5-dic) fue para construir; publicar es otro sí, su «publica». Lo
  dio el vie 25-dic para las fases 1 a 3 y el sáb 26-dic para el Panel y la copia de seguridad; los modos piden el suyo.
- No pone la nube, cuentas ni usuarios. No factura ni lleva contabilidad. No cotiza a clientes.
- No usa el nombre ni el logo del taller de la foto.
