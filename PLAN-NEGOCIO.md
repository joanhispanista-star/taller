# Plan: el taller completo (ayudante, gastos, arriendo y ganancias), con nombre y diseño nuevos

Plan escrito el sáb 5-dic-2026 y **aprobado por Joan ese mismo día**: a la pregunta «¿Arranco a construir con el
nombre Cabina y el letrero de la opción A?» contestó «Sí, arranca». **Las fases 1 y 2 quedaron hechas el 5-dic** (ver
los dos «Estado», abajo), en el PC de Joan y **sin publicar**: publicar pide su «publica». Las fases 3 a 5 siguen
siendo plan y bocetos.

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
5. **Dos modos en el mismo teléfono**: Ayudante (anota trabajos y gastos) y Administrador (además ve el Panel, el
   arriendo y lo cobrado), con una clave para pasar a Administrador.

## Fases y fechas (Joan dijo «arranca» el sáb 5-dic; el mar 8 es festivo)

| Fase | Qué queda funcionando en la app, en el PC de Joan y sin publicar | Lista |
|---|---|---|
| 1 | Nombre y diseño: colores, letrero, «nombre del taller», pestañas con sus nombres nuevos, iconos | **hecha el sáb 5-dic** (era para el lun 7) |
| 2 | Taller de demostración completo (5 empleados y 34 carros en ocho semanas, cada pieza con su pintor) y Trabajos en tres grupos | **hecha el sáb 5-dic** (era para el mié 9) |
| 3 | Gastos: insumos con foto del recibo; arriendo de los dos locales con su recibo de cada mes; servicios | vie 11-dic |
| 4 | Panel del administrador: entró, salió y ganancia; gráfica por semana; en qué se fue la plata; por cobrar y avisos | lun 14-dic |
| 5 | Ayudante y Administrador con clave; copia de seguridad (sacar y volver a meter todo en un archivo) | mar 15-dic |
| — | Publicar, **solo con el «publica» de Joan**: `npm test`, `npm run sellar`, `git push`, y mirarlo en un iPhone | mié 16-dic |

Cada fase termina con las pruebas en verde, una hoja de pantallazos de la app DE VERDAD para Joan y un commit local.
Con las fases 1 y 2 (hechas el sáb 5-dic, cuatro días antes de lo previsto) ya se le puede mostrar a un taller: lo de
plata se muestra con las hojas del boceto. Las fechas de las fases 3 a 5 no se movieron: son el tope, no la meta.

## Estado: fase 1 hecha (sáb 5-dic-2026), sin publicar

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

## Estado: fase 2 hecha (sáb 5-dic-2026), sin publicar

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
  Demostración» de `tablero.html`): Empleados, Historial e Indicadores cuentan lo uno o lo otro. **La fase 3 tiene que
  respetarlo**: un gasto de demostración lleva `demo: true` y solo cuenta en la vista «Demostración»; `js/plata.js`
  recibe los carros y los gastos ya escogidos, no los escoge por su cuenta.
- **Una demostración vieja se pone al día**: la de otra semana, o la de la versión publicada (8 carros y 3
  empleados), se ofrece quitar y cargar de nuevo con las fechas de hoy, preguntando antes. Los gastos de demostración
  de la fase 3 tienen que entrar en ese mismo «quitar y cargar» (`quitarLaDemostracion`, `cargarDemo`).
- **Las gráficas por semana** quedaron a escala y con la cifra corta encima (`pesosCortos`, en `js/tablero.js`): el
  Panel de la fase 4 puede usar las mismas clases (`.serie`, `.columna`).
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

## Lo que frena, dicho de una vez

1. **Todo vive en UN teléfono.** No hay nube ni cuentas: si el ayudante anota en su celular, el administrador no lo ve
   en el suyo. Para la demostración no importa (se muestra en un aparato). Para que un taller la use con dos personas
   hay dos caminos: (a) una tableta o un teléfono del taller que usan los dos, con clave para el Panel: es lo que
   construye este plan; (b) cada uno en su teléfono con los datos en internet: es otro proyecto (cuentas, servidor
   con costo mensual, Ley 1581), unas tres semanas más. Recomendación: (a) ahora y (b) el día que un taller diga
   que paga.
2. **La clave del administrador es una cortesía, no seguridad**: los datos están en el teléfono y quien sepa buscar
   los ve. La pantalla lo tiene que decir así.
3. **Si se pierde el teléfono, se pierde todo**: por eso la copia de seguridad entra en la fase 5 y no después.
4. **Es control interno, no contabilidad ni factura electrónica** (DIAN). El Panel lo dice en la pantalla.
5. **El Taller sigue sin un cliente que pague** y la decisión de seguir o parar (era para el 4-dic) nunca se
   respondió. Este pedido son unas dos semanas de trabajo: vale la pena si hay un taller que lo va a ver. Falta que
   Joan diga cuándo es esa cita, para ordenar las fases por esa fecha.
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
  cargando la demostración en diciembre de 2026; `pruebas/demo-taller.test.js` lo vigila). Los insumos, el arriendo y
  los servicios de esta lista llegan con la fase 3.

## Cómo se construye (para la sesión que lo haga)

- **Archivos nuevos siempre que se pueda** (otras sesiones editan este repo): `js/gastos.js` (registro, sin DOM),
  `js/plata.js` (cuentas puras: entradas, salidas, ganancia, por semana, reparto), `js/letrero.js` (la barra y las
  pestañas, hoy repetidas en `garaje.html` y `tablero.html`), `gastos.html` y `panel.html` con su pantalla,
  `css/negocio.css`, y sus pruebas (`pruebas/gastos.test.js`, `pruebas/plata.test.js`). A los archivos que ya existen
  se les toca lo mínimo y de último, con `git status` antes.
- **Base**: `taller-pintura` pasa de la versión 2 a la 3 con los almacenes `gastos` (`{ id, tipo: insumo | arriendo |
  servicio | otro, que, detalle, valor, fecha, local, placa, recibo, pagado, demo, creado }`), `locales` y `recibos`
  (la foto, como las fotos de las piezas). Se crean en `onupgradeneeded` y se prueban como en `tablero.test.js`.
  **No se renombran** la base, las claves de `localStorage` ni el prefijo `taller-` de la caché: los teléfonos
  perderían lo guardado.
- **Qué es «entró» y qué es «salió»**: entró = el cobro de los carros entregados en el período (como hoy). Salió = lo
  que pagan las piezas terminadas en el período (`pagoDePieza`, como hoy) más los gastos con fecha en el período.
- **La demostración no se suma con lo real**: hoy `indicadores` e `historial` mezclan los carros demo con los de
  verdad. Con plata de por medio eso deja de ser aceptable.
- **El nombre** (hecho en la fase 1): cambió lo que se lee (`manifest.webmanifest`, los `<title>`,
  `apple-mobile-web-app-title`, `garaje.html`, `diagnostico.html`, `estado.js` «Enviado desde…»). El `name` de
  `package.json` (`taller-pintura`) se dejó: es el nombre de la carpeta y del repositorio, no se lee en la app.
- **Colores escritos en el código** (hecho en la fase 1), fuera de la hoja de estilos: `js/visor.js` (fondo de la
  escena), `js/piso-vitrina.js` (`fondo` y `piso`), `herramientas/generar-iconos.mjs`, el `theme-color` de cada
  página y el del manifest. `pruebas/letrero.test.js` falla si alguno se separa del CSS.
- La precarga tiene tope de 4 MiB (va en ~3,6): lo nuevo es letra, cabe. Las fotos de recibos no van en la precarga.
- Textos al usuario en español; nada que borre trabajo con un solo toque; los empleados se citan por su id.

## Los bocetos

En `pruebas/datos-externos/diseno-negocio/` (fuera de git): `hoja-1.png` a `hoja-4.png` son lo que vio Joan antes
de decir «arranca». Los pantallazos de la app de verdad de cada fase van aparte (fase 1:
`pruebas/datos-externos/fase1-letrero/`). `tema.css` sigue sirviendo de fuente para el CSS de las pantallas de las
fases 2 a 4 (gastos, locales, panel).

- `tema.css`: los colores y las piezas nuevas (letrero, gastos, locales, panel), encima de `css/estilos.css`.
- `trabajos.html`, `gastos.html` (`?anotar` muestra el formulario), `locales.html`, `panel.html`: pantallas
  dibujadas a mano. `marco.mjs`: el letrero y las pestañas.
- `capturar.mjs app | bocetos | hojas`: saca los pantallazos con un Edge sin ventana. Las pantallas «ya existe» son
  la app de verdad servida con `tema.css` encima (no se toca ningún archivo del repo); las «nuevo» son dibujos.

## Lo que este plan NO hace

- No publica nada: el «arranca» de Joan (5-dic) fue para construir; publicar es otro sí, su «publica».
- No pone la nube, cuentas ni usuarios. No factura ni lleva contabilidad. No cotiza a clientes.
- No usa el nombre ni el logo del taller de la foto.
