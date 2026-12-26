# Cabina

App para un taller de latonería y pintura, pensada para el celular: el dueño
marca en un carro 3D las piezas que hay que pintar, el asistente recibe la
orden, cada carro queda registrado por placa, y al final de la semana se sabe
qué pintor pintó qué pieza para pagarle (90.000 pesos por pieza).

**Desde el 5 de diciembre de 2026 la app se llama Cabina** (antes «Taller de Pintura», que era
provisional; lo decidió Joan) y se viste como la fachada de un taller: letrero negro, letras
blancas, línea cian y pared carbón. Arriba va **el nombre del taller**, que cada taller escribe en
su teléfono; debajo, «con Cabina». La pantalla «Garaje» se llama ahora **Trabajos**. Es la fase 1
de `PLAN-NEGOCIO.md` (el control del taller: demostración completa, gastos de insumos, arriendo de
dos locales con recibos, panel de ganancias y modos Ayudante y Administrador), que iba hasta el
16-dic-2026 (las fases 4 y 5 se corrieron: ver el plan). **La fase 2 quedó hecha el mismo 5-dic**: Trabajos en tres grupos
(Pendientes, En curso y Hechos) con quién pinta cada carro, y un taller de demostración completo
(34 carros de ocho semanas y 5 empleados) cuyos números nunca se suman con los del taller. **La fase 3 también quedó hecha el 5-dic**: la pestaña
**Gastos**, con las compras de insumos y la foto de su recibo, el arriendo de los dos locales con el recibo de cada mes, y los
servicios; desde ese día las pestañas son Trabajos · Gastos · Empleados · Historial · Indicadores (desde la fase 4, **Panel**). **Las tres fases se publicaron el
vie 25-dic-2026**, cuando Joan dijo «Sí, publica» (versión `4677150670bf`; cómo se comprobó, en `PLAN-NEGOCIO.md`, «Publicado»). **Por dentro nada se renombró**: la carpeta, el repositorio, la dirección `/taller/`,
`garaje.html`, la base `taller-pintura` y las claves `taller-…` siguen igual, porque cambiarlas le
borra los datos o la app instalada a quien ya la tiene. En este documento, «el Garaje» es la
pantalla que hoy se llama Trabajos.

**Desde el vie 25-dic-2026 Cabina también sirve para mecánica** (la parte 1, publicada ese mismo día cuando Joan contestó
«Publícala»; versión `63e75eaee074`). Después de la foto la app pregunta «¿Qué se le va a hacer?». Por «Mecánica» se dice hablando («cambiarle las
pastillas de adelante, 280 mil, para las cinco»); la app muestra lo que entendió para confirmarlo o corregirlo, enseña la
pieza encendida dentro del carro en rayos X, después sola, y el video de esa reparación. Es una página aparte
(`mecanica.html`, con lo suyo en `js/mecanica/`). **La lista de piezas, dónde queda cada una y el video los hizo Claude, y
ningún mecánico los ha revisado.** La orden, el WhatsApp al cliente y el aviso de «está listo» no existen todavía.

**La copia de seguridad del teléfono y el Panel de ganancias (la fase 4) quedaron hechos el vie 25-dic-2026 y se publicaron el
sáb 26-dic**, cuando Joan contestó «Publica todo» (versión `a62db9031919`; cómo se comprobó, en `PLAN-NEGOCIO.md`, «Publicado: el
Panel y la copia de seguridad»). Con la copia, desde Trabajos se saca a un archivo todo lo del taller y se vuelve a meter en ese
teléfono, en otro o en otra dirección web (abajo, «La copia de seguridad»). El Panel dice cuánto entró, cuánto salió y cuánto quedó,
semana por semana y en qué se fue; tomó el lugar de la pestaña Indicadores (abajo, «El Panel»). Falta cómo se acomoda en un
computador: hoy sale en una sola columna, de lado a lado.

Estado al **16 de octubre de 2026**: **instalable en el celular** como una
app (PWA, adelantada de la semana del 2-nov: el Garaje, el 3D y el tablero
abren sin internet; ver "Instalarla en el celular"); el visor; adelantada la semana del 19,
el registro (Garaje por placa, estado por pieza y fotos por pieza, todo
guardado en el teléfono); y adelantada la del 2 de noviembre, **el carro
desde una foto**: la app reconoce en el teléfono el tipo de carrocería y el
modelo más parecido, toma el color, y dibuja el 3D de esa carrocería a las
medidas de esa línea, en ese color. Cuatro carrocerías (sedán, hatchback,
SUV, camioneta de platón) y un catálogo de los carros que ruedan en Colombia.
Y adelantada la del 26 (sin la nube): **Empleados** con la nómina de la
semana (pintor por pieza, 90.000 por pieza terminada), **Historial** de carros
entregados con lo cobrado, e **Indicadores** para el dueño (hoy, el **Panel**), en
`tablero.html`; con una demostración (desde el 5-dic, un taller completo: 34 carros y 5 empleados) que se carga
y se quita en bloque. Y desde el 9 de noviembre, la pestaña **Vehículos**: los carros
que la app tiene en 3D de verdad (desde el 12-nov, la Captiva, el Logan II y la Spark GT; los dos últimos, hechos con la
herramienta de carros en lote y sin publicar todavía), con "Ver en 3D". Desde el 5-dic-2026 esa pantalla ya no es una
pestaña: se abre con el botón «Modelos en 3D» de Trabajos, y su lugar en la barra lo tomó **Gastos**.

## Lo que NO va a hacer esta app, y por qué

La idea original era tomarle fotos al carro (o escanearlo) con el celular y
que la app sacara el 3D con las piezas separadas. **Eso no se va a construir.**
Tres razones, y ninguna es de plata:

1. **La pintura de un carro es un espejo.** La fotogrametría (fotos → 3D)
   necesita superficies mates y con textura; una carrocería brillante le
   devuelve reflejos del cielo y del taller, y el modelo sale con huecos y
   abolladuras que no existen. Es el peor caso conocido de esa técnica.
2. **Aunque el 3D saliera bien, sale como una sola masa.** Separar
   automáticamente "esto es el capó, esto la puerta" en una malla escaneada
   es un problema de investigación sin solución confiable hoy. Y marcar la
   pieza es justamente lo que el taller necesita.
3. **Lo que existe no está en el teléfono de Joan.** Apple tiene escaneo de
   objetos en iPhone (Object Capture); Android no. Los servicios en la nube
   (Luma AI, Polycam) cobran por escaneo, tardan minutos y devuelven la masa
   del punto 2.

Por eso ningún software de talleres o de peritos de seguros (CCC ONE,
Audatex, Mitchell, las apps de las aseguradoras colombianas) escanea el
carro: **todos usan un carro genérico por tipo de carrocería con las piezas
ya separadas**, y las fotos reales del carro se adjuntan como evidencia a
cada pieza. Eso es lo que hace esta app. Las fotos del carro sí entran, pero
como evidencia por pieza (ver plan), no como fuente del 3D.

**La segunda vuelta, el mismo 15 de octubre.** Joan propuso otra ruta: con
una foto normal, reconocer qué carro es, "buscar cómo es" y generar el 3D de
ese modelo exacto. Se investigó a fondo (12 agentes, 860 búsquedas; la nota
con fuentes está en la carpeta de notas de la sesión). Resultado: no existe
un catálogo 3D por modelo del que se pueda tirar (los de pago son "solo uso
editorial", prohibido en una app comercial; los gratis no traen las piezas
separadas ni licencian la marca; Solera/Audatex construyó el suyo a mano por
millones), y la IA foto→3D (Tripo, Meshy, Hunyuan3D-Part) entrega un carro
parecido con las juntas de las puertas pintadas como textura y los reflejos
de la pintura leídos como abolladuras, según sus propios fabricantes. Ningún
producto del sector genera el 3D desde la foto. **Lo que sí se construyó**
es lo que ese camino prometía y se puede cumplir: la foto da el color (con
certeza), la carrocería y el modelo más parecido (como sugerencia que la
persona confirma), y el 3D sale de ESA carrocería a las medidas de ESA línea.
La ficha de arriba del visor lo dice: "carrocería de referencia", no "tu
carro".

**La tercera vuelta, el 22 de octubre: el escaneo SÍ se construyó.** Joan lo
volvió a pedir ("que la imagen sea un 3D de tamaño y forma real, y que si no
está escaneado se pueda escanear con el celular"), y es su decisión. Una
investigación nueva (9 agentes, leyendo el código de Chrome) cambió dos de
las tres razones de arriba:

1. *La pintura es un espejo:* sigue siendo cierto, pero de otra forma. La
   profundidad ya no sale de fotos sino del movimiento del celular (ARCore,
   por WebXR, en Chrome de Android). Chrome solo entrega la profundidad
   "suavizada", que rellena todo: los vidrios, el cromo y la pintura negra no
   salen como huecos ni abolladuras sino como profundidad inventada. El error
   típico es de 6 a 10 cm (ISPRS 2022). Alcanza para el **tamaño y la
   silueta**, no para la forma de un panel ni para una abolladura.
2. *Un escaneo es una sola masa:* sigue siendo cierto, y se resolvió sin
   pelear con eso. Las piezas no se adivinan en la malla: el carro genérico
   se ajusta a las medidas del escaneo y cada punto toma la pieza genérica
   más cercana. La puerta queda donde está la puerta; las juntas son las del
   genérico, no las del carro real.
3. *"Android no tiene escaneo":* era falso. Chrome para Android da
   profundidad por cuadro desde la versión 90 a más del 88 % de los
   celulares activos (no a todos: Galaxy A14 5G, A24, A25 5G y A34 5G no la
   tienen). Lo que no existía era el escáner: se programó en la app (fusión
   TSDF, malla, piso, orientación, piezas). En iPhone no hay WebXR: ahí se
   sube un escaneo hecho con RealityScan (gratis, de Epic, permite uso
   comercial).

**El freno, dicho claro:** para un carro que está en el catálogo, el escaneo
aporta poco más que una silueta con unos 10 cm de error sobre medidas que ya
se conocen. Sirve de verdad para los carros que NO están en el catálogo y
como registro de cómo entró el carro al taller. Y **nada de esto se ha
probado en un celular de verdad**: la fusión, la malla, las piezas y el
pegamento con WebXR están probados en Node con escaneos de mentira (ruido,
reflejos, un WebXR que imita el de Chrome), y la importación en el navegador
del PC; la cámara del celular, la deriva al dar la vuelta y la pintura real
falta probarlas.

**El 23 de octubre, viendo cómo saldría un escaneo de verdad.** Para que
Joan viera el escaneo del celular antes de elegir cómo presentarlo, se
simuló uno: la profundidad de un sedán (el genérico a las medidas del Kia
K3) dibujada a 160 × 120 como la da ARCore, con su ruido (ondulación de
cuadro a cuadro, error que crece con la distancia, el suavizado que mezcla
los bordes), fundida con el mismo código de la app. Mide 4,57 × 1,76 ×
1,51 m contra 4,54 × 1,76 × 1,48 de la ficha. Salieron dos defectos que las
pruebas con cajas no veían, y se arreglaron:

- **El techo y el capó salían a manchas** como "nada": el forro bajo el
  techo y el bloque del motor bajo el capó, a 1-2 cm de la lata, se robaban
  los puntos al repartir las piezas. Ahora `carro.js` los marca
  `userData.relleno` y `muestrasDelGenerico` no los muestrea.
- **El capó y el techo salían picados de huecos**: se ven casi de canto, y
  con el ruido la TSDF no alcanza a saber qué hay debajo de la lata. Bajar el
  peso mínimo no los cierra (no faltan datos: falta el lado de adentro). Se
  cierran los huecos chicos de la malla (`cerrarHuecos`: lazos de borde de
  hasta 60 aristas y 1,2 m de perímetro, con un abanico, antes de suavizar);
  la panza del carro, que nunca se ve, queda abierta. La distancia de cada
  vóxel ahora se mide desde su centro y no por pasos del rayo.
- **Y una lección para el escáner:** con la vuelta alta a 1,4 m del carro el
  techo sale lleno de huecos igual; a un metro y con el brazo arriba (2,1 m)
  sale entero. Las instrucciones de la pantalla tienen que pedirlo.

**El 27 de octubre, las piezas sobre el escaneo.** Con un Hyundai Kona real
(reconstruido en el PC de una vuelta con celular: CO3D de Meta, solo para
mostrar) se vio que las piezas caían corridas: el genérico SUV empieza la
lata a 42 cm y el vidrio a 86 cm, y el Kona real a 20 cm y a 1 m, así que
media puerta quedaba como "nada" y el estribo era una franja enorme. Ahora:

- **El genérico se acomoda a lo medido** (`ajustesDelEscaneo`, y
  `disposicion(carroceria, medidas, ajustes)` en `carro.js`): los ejes
  (donde los costados tocan el piso), el piso de la lata (lo más bajo entre
  las llantas) y la cintura (donde la cabina se angosta 8 cm, con el
  percentil 70 del ancho para que los espejos no cuenten). Se guardan con el
  escaneo (`ajustes`) para rehacer igual las piezas de adentro.
- **Con color, lo oscuro no es pieza pintada** (`pinturaDelEscaneo`):
  plástico negro, llantas, vidrio polarizado. Lo claro sin color sí cuenta
  (es el reflejo del cielo en la misma pintura). Con plateado, blanco o
  negro el color no separa nada y no se usa.
- **Bordes limpios** (`suavizarEtiquetas`, mayoría de vecinos, tres vueltas)
  y **juntas** (`juntasDelEscaneo`): una línea entre pieza y pieza, como la
  luz entre dos latas. El toque del dedo las atraviesa (un rayo de Three.js
  "toca" una línea a un metro por defecto, y tapaban las piezas).

**El 9 de noviembre, la pestaña Vehículos.** Joan abrió en su iPhone `probar-carro.html?placa=JPX248` y no vio la camioneta "por ningún
lado": "quiero tener varios vehículos en la app ya escaneados con una pestaña de vehículos, y algunos en el Garaje como demo de prueba,
que sean reales, no carritos de juguete". Dos causas posibles, y desde aquí no se puede ver cuál fue: en ese almacén del teléfono JPX248
no existía o no tenía la línea (Safari y la app instalada en la pantalla de inicio guardan aparte, y el enlace crea un JPX248 vacío, que
sale con la carrocería de referencia), o el enlace entró a los 40 s a la versión vieja, que no conoce la Captiva. Lo que entró, sin publicar:

- **La pestaña Vehículos** (`tablero.html?p=vehiculos`), segunda en la barra: Garaje, Vehículos, Empleados, Historial, Indicadores. (Desde el
  5-dic-2026 ya no es pestaña: la misma pantalla se titula «Modelos en 3D» y se abre con el botón de ese nombre en Trabajos; donde este
  documento dice «la pestaña Vehículos», es esa pantalla.) Vive
  en el tablero y no en una página nueva: ya está en la precarga, ya abre el registro (para crear el carro de "Ver en 3D") y ya tiene el
  bloque de la demostración. Sale de la tabla `MODELOS`, una tarjeta por entrada: la miniatura, "En 3D de verdad", el nombre, para qué
  años (`anosDelModelo`), cuántas piezas (`piezas`) y cuánto baja la primera vez (`megas`), "Ver en 3D", "Usar en un carro" (ver la
  revisión de abajo; el `aviso` de la línea va en el texto), y el crédito de las fotos: la miniatura sale de ellas, que son CC BY.
  Al final, que las otras 1.136 líneas del catálogo se ven con la carrocería de referencia y que para un carro exacto se escanea. No dice
  "escaneado" en ningún lado: el modelo está hecho con fotos de otro carro de la línea, y la pestaña lo dice. Dice "tiene" y no "ya trae":
  se baja al abrirlo. "Los que siguen" sale solo de `MODELOS_EN_OBRA` (`js/modelos-catalogo.js`), que hoy está vacía, y con la tabla vacía
  no se muestra: no se anuncian carros que nadie está haciendo.
- **"Ver en 3D" abre DEM006**, la Captiva de la demostración (`js/demo.js`): línea "Chevrolet Captiva (nueva)" con los datos del
  catálogo, sin color elegido (o sea el café de las fotos, y así lo nombra el Garaje), capó en proceso, puerta delantera derecha pendiente
  con latonería y guardafango delantero derecho pendiente. Si no está en este teléfono, crea solo ese carro (`asegurarCarroDeMuestra`): ni
  el resto de la demostración ni sus empleados, y nada real. Así se ve el modelo sin depender de cómo esté guardado JPX248. Si ya está, no
  lo pisa; si es de demostración pero le cambiaron la línea o le pidieron la carrocería de referencia, se la devuelve, con sus piezas; un
  carro real con esa placa no se toca. Sin registro va de borrador (`taller-pintura:visor`), que es de donde lee el visor, y abre igual.
  El carro de cada modelo se busca por la línea (`carroDeMuestra`), no con una placa en la tabla: así no se pueden desencontrar, y una
  prueba exige que cada modelo tenga el suyo. **DEM006 no trae ninguna pieza terminada ni ningún pintor, a propósito**: creado solo, sin
  los empleados de la demostración, una terminada saldría en Empleados como "terminada sin pintor asignado", plata que nadie va a cobrar
  (lo del pintor, en la revisión de abajo).
- **La demostración a medias.** Con DEM006 solo, el Garaje y el tablero lo dicen (desde el 5-dic-2026: "Hay 1 carro de demostración (el
  marcado «demo»). Puedes cargar los otros: 33 carros y 5 empleados (de esos, 14 en 3D de verdad: la Spark, el Logan y la Captiva, y 19
  con la carrocería de referencia). Lo real no se toca, ni al cargar ni al quitar.") y ofrecen
  "Cargar el resto" y "Quitar la demostración" (`ofertaDeLaDemo`, igual en las dos
  pantallas). Entera son 34 carros y 5 empleados (hasta el 4-dic, 8 y 3). Quitarla (`quitarLaDemostracion`) se lleva también los escaneos de esas placas y el
  borrador del visor si era de un carro de demostración: antes, abrir el visor sin placa volvía a crear el último que se abrió, ya quitado.
- **La portada en el Garaje.** Un carro sin foto propia al que le toca un modelo (DEM006, y JPX248 si tiene la línea) muestra la miniatura
  del modelo y no el cuadro de color (`miniaturaDelCarro`). La foto de verdad sigue mandando, y también la que la app sacó del escaneo de
  ESE carro. Con otro color elegido, un punto de ese color va encima: la miniatura es café y el 3D sale en el color del carro. Con la
  carrocería de referencia pedida para ese carro, o con "Chevrolet Captiva" a secas (puede ser la de 2007 a 2018), no hay miniatura. En
  el Historial y en Indicadores sigue el cuadro de color.
- **La miniatura** (`vehiculos/chevrolet-captiva-2020-v2.jpg`, 700 x 380, 23 KB) la sacó la app misma, con Edge sin ventana: DEM006 sin
  piezas marcadas, sin color elegido, vista Inicio, solo el lienzo, a escala 2 y reducida a la mitad con `sharp`
  (`pruebas/datos-externos/diseno-escaneo/probar-vehiculos.mjs miniatura`, fuera de git). La placa que se ve es DEM006, la de muestra.
  Va en `vehiculos/`, que sí entra a la precarga (`sellar-version.mjs`), y no en `modelos/`, que se queda fuera por los 4,5 MB del GLB.
  Lleva el nombre del GLB: un modelo nuevo pide una miniatura nueva. Y el sello trata los `.jpg` como bytes: pasados por texto, dos JPEG
  distintos podían dar la misma huella, y los teléfonos no se enterarían de la miniatura nueva.
- **El enlace de prueba ya no entra a la versión vieja.** `probar-carro.html` entraba a los 40 s con lo que hubiera. Ahora, si la versión
  nueva no ha terminado de bajar a los 12 s, lo dice ("Todavía está bajando la versión nueva (lleva 12 s). La señal está lenta: sigo
  esperando, y entro solo cuando termine"), sigue esperando y ofrece "Entrar igual", que dice que puede abrir una versión anterior sin el
  carro nuevo ni la Captiva. Si la instalación se cae a mitad (`redundant`) ya no lo toma por "está al día": lo dice y ofrece "Intentar otra
  vez". Con la versión al día entra de una.
- **Cinco pestañas en 320 px.** De 360 px de ancho para abajo van a 12 px; a 13 px suman unos 325 px de letra.
- **Medido** con Edge sin ventana a 390 x 844 (`probar-vehiculos.mjs`, etapas `limpio`, `demo`, `sinred`, `enlace`, `angosto`, `recorte`;
  pantallazos en `pruebas/datos-externos/diseno-escaneo/pantallazos/vehiculos-app-*.png`). Un perfil limpio abre la pestaña tocándola en
  el Garaje, toca "Ver en 3D" y ve la Captiva en 2,0 y 4,2 s (dos corridas, con la bajada de 4,46 MB desde este mismo PC); el registro
  queda con DEM006 y nada más; las 17 piezas tienen un punto donde el dedo cae en ellas en alguna de las cinco vistas, y con un clic de
  verdad se marca el techo. Con un carro real (REA123, con su capó marcado): DEM006 solo, quitarlo con el segundo botón, DEM006 otra vez,
  "Cargar el resto" (6 carros y 3 empleados), Indicadores con 4 en el taller (DEM003, DEM004, DEM006 y el real), Historial con los 3
  entregados, ningún DEM006 "sin pintor", y "Quitar la demostración" deja solo REA123 tal cual; el visor sin placa ya no la vuelve a crear.
  Sin señal (el servidor cortando todo) la pestaña abre con su imagen, de la precarga. El enlace: al día entra en 1 a 2,5 s; con un
  archivo de la precarga que tarda 50 s, a los 46 s sigue esperando y entra solo a los 52 s, con la versión nueva; con uno que da 404, lo
  dice y no entra. Las cinco pestañas caben en 320, 360 y 390 px.
- **Lo que falta.** **Nada de esto ha corrido en un iPhone**, y desde este PC no se puede. **Sigue habiendo un solo modelo**: los otros
  cinco carros de la demostración se ven con la carrocería de referencia, que es lo que Joan llama de juguete, y desde la revisión de abajo
  la app lo dice en el bloque de la demostración y en cada fila del Garaje; cada modelo más es trabajo de la tubería
  (`fg-trabajo/captiva/foto2`) con fotos libres de esa línea. No se sabe cuál de las dos causas le pasó a Joan; el enlace que hay que
  mandarle ahora es `tablero.html?p=vehiculos`, y el viejo de JPX248 también sirve: si JPX248 no se vería, cae en Vehículos y lo explica.
  Y antes de publicar, `npm run sellar` (en una copia sellada fuera del repo, la precarga quedó en 3,61 MiB de un tope de 4 MiB, con
  `instalable.test.js` en 12 de 12).

**El 9 de noviembre, la revisión de la pestaña Vehículos.** Dos revisores la corrieron en Edge sin ventana, servida como en producción.
Lo que encontraron, reproducido antes de tocar nada (`probar-vehiculos.mjs repro`, `reproreal viejo`, y `reproducir.mjs` en Node), y
cómo quedó:

- **El enlace de JPX248 seguía mostrando el carro de cajas** en un teléfono donde JPX248 no existía: entraba al visor con la placa, el
  visor la creaba vacía, y desde ahí siempre salía vacía. Ahora `probar-carro.html`, ya con la versión nueva, le pregunta al registro
  (`js/enlace-prueba.js`, `porQueNoSeVeria`): si la placa no está, está vacía o dice "Chevrolet Captiva" sin el año, entra a
  `tablero.html?p=vehiculos&placa=JPX248`, que dice por qué en una línea ("En este celular no hay ningún carro JPX248, y por eso el
  enlace mostraba el carro de siempre (Safari y la app de la pantalla de inicio guardan los carros aparte)") y deja abierta la lista
  para crear JPX248 con la Captiva o ponérsela. Un carro con sus datos y sin modelo (un Logan) entra al visor como antes: eso es lo que
  el enlace sirve para probar. Si el registro no contesta en 4 s, entra al de siempre. «Entrar igual» nunca le pregunta a la versión que
  haya: puede ser una vieja sin la pestaña. Y no crea ningún carro.
- **Con DEM006 solo en un taller real, su capó se le pagaba a una pintora real.** DEM006 traía pintores de la demostración que ahí no
  existían; el menú del capó solo ofrecía a los reales, y un toque en Terminada más asignárselo a Marta sumaba 90.000 a su nómina, sin
  marca (medido en Edge: "$ 90.000 · Marta Díaz · DEM006 Capó"). Ahora DEM006 no trae pintores; `nominaSemanal` no le paga a nadie real
  una pieza de un carro de demostración, ni la lista "sin pintor" (solo cuenta para un empleado de demostración); y en un carro de
  demostración el menú solo ofrece a los de la demostración, o "Pintor: carga los de la demostración", que lleva a Empleados.
- **Con un carro del taller de placa DEM006, "Ver en 3D" abría ese carro** (un Fiat, con la carrocería de referencia) mientras la tarjeta
  prometía uno de demostración. Ahora no navega y lo dice arriba: "Ya hay un carro del taller con la placa DEM006, que es la de la
  muestra de la Captiva: no se abre, para no tocar ese carro. Para verla en uno tuyo, toca «Usar en un carro»".
- **De los 6 carros de la demostración, 5 abren de cajas, y nada lo decía.** El bloque de la demostración ahora lo dice (`comoSeVen`:
  "1 en 3D de verdad (la Captiva) y 5 con la carrocería de referencia"), y cada fila del Garaje dice cómo sale al abrirla: "3D de
  verdad", "Con su propio escaneo" o "Carrocería de referencia" (el escaneo vive en otra base, `escaneos.js`, y llega aparte; si esa base
  no contesta en 3 s, un carro sin modelo no dice nada). El pedido de Joan, varios carros reales, sigue en 1 de 6: eso no lo arregla un
  texto.
- **La receta de la tarjeta fallaba justo en el caso de Joan.** Decía "toca «Datos del carro» y elige la línea"; en un carro creado como
  "Chevrolet Captiva" ese botón lleva el nombre del carro, y escribir "Captiva (nueva)" como sugiere el campo dejaba "Chevrolet Captiva
  Captiva (nueva)", de cajas. Ahora la tarjeta tiene el segundo botón de la maqueta A, **"Usar en un carro"**: lista los carros del taller
  de este teléfono (los de demostración no), cada uno con lo que va a pasar ("ya la tiene: abrir", o que tiene su propio escaneo y se
  sigue viendo el escaneo; si ya tiene la línea y además su escaneo, dice "tiene la línea, pero se ve su escaneo: abrir", porque al
  abrirlo sale el escaneo), pregunta antes de cambiar datos de un carro real, le pone la línea (`datosParaUsarModelo`, como "usar ese
  modelo" del visor) y lo abre. Y en Datos del carro, la línea sola con la marca escrita de más ya es la del catálogo
  (`lineaConLaMarcaDeMas`, en `js/ficha-carro.js`), solo cuando la marca trae algo más que la marca: así al guardar no pisa la carrocería
  elegida después.
- **El Garaje con JPX248 no ofrecía la demostración**, contra lo que Joan decidió el 15-oct ("ya tiene su Captiva y aun así quiere ver
  los carros demo al lado"); `db72438` la había escondido por una revisión, y la entrega anterior de este mismo día cambió esta línea del
  LEEME en vez de devolver la regla. Vuelve a ofrecerse siempre, con el texto de cuántos salen en 3D de verdad.
- **"Para un carro exacto: ábrelo y toca Escanear"** prometía un camino que un iPhone no tiene (el escáner de la app pide un Android con
  ARCore). Ahora dice eso, y que subir un archivo de RealityScan todavía no se ha probado con uno sacado de un celular.
- **Los bajos de una línea:** "Cargar el resto" ya no le devuelve a DEM006 sus piezas de fábrica (`cargarDemo` salta todo lo que ya
  está); con el registro caído, Vehículos dice que "Ver en 3D" abre la muestra como borrador, en vez de "aquí no hay nada que mostrar"; los
  botones de la demostración y el desplegable de las fotos miden 44 px; "lleva 12 s" ya no se parte; "Falta el resto" pasó a "Puedes
  cargar los otros"; la miniatura tiene sus créditos al lado (`vehiculos/CREDITOS.txt`, fuera de la precarga); la nota de DEM006 cabe en
  una línea. **No se tocó** que la tarjeta sea larga (el crédito entero sigue a la vista: acortarlo no es de una línea) ni el orden de
  los botones de la demostración con carros reales ("Cargar" sigue de primero, porque Joan quiere verla).
- **Medido** en Edge sin ventana a 390 x 844, cada etapa con `timeout 170` y "todo bien": `limpio`, `demo`, `sinred`, `enlace`,
  `angosto`, `repro`, `reproreal` y `usar` (JPX248 creado como "Chevrolet Captiva" por el Garaje; "Usar en un carro" lo lista, se toca,
  y sale con la Captiva y su capó marcado; la receta vieja en Datos del carro también da la Captiva). Pantallazos nuevos 15 a 19.

**El 5 de noviembre por la noche, los modelos de catálogo: la Captiva.** Joan abrió en su iPhone su
JPX248, Chevrolet Captiva (nueva), y vio el carro de cajas: "sigue apareciendo así como de juguete, y yo
quiero que tengamos los modelos de muchos de los carros de Colombia en una versión 3D, empieza con la
Captiva LT 2020 color café". Ahora una línea del catálogo puede traer su modelo, y sale solo al abrir un
carro de esa línea, sin subir ni escanear nada. Por ahora es una sola: Chevrolet Captiva (nueva). (Desde el 12-nov son tres: ver
«El 12 de noviembre, carros en lote».)

- **Qué es un modelo de catálogo.** Un GLB con `extras.taller` (`origen: 'catalogo'`) en el nodo y `_PIEZA` por
  vértice no es un escaneo: la app no le mide nada ni le adivina las piezas (`js/escaneo-catalogo.js`). Trae las
  piezas leídas a mano de las juntas de las fotos, sus medidas de ficha y, en la misma imagen, debajo del mosaico,
  una capa con cuánta pintura se ve en cada píxel: cambiar el color de la ficha es sumar capa × (color − color de
  la foto), y los reflejos, el cromo y los stops no se enteran. Se hace sobre el mismo modelo, sin volver a armarlo ni a
  abrir el JPEG (`repintar`), y arriba de 0,7 en lineal los reflejos se comprimen para que el blanco no se queme. Al lado de la
  capa va la máscara del brillo calculado (más abajo, "La segunda versión"). Sin
  color elegido se queda el de la foto, y lo dicen la ficha de datos ("café, el del modelo", sin guardarlo como
  elegido), el Garaje y el Historial (`colorQueSeVe`). La placa se dibuja con el número del carro, con tope de ancho:
  Arial Narrow está en un PC y no en un iPhone. La tubería que los hace vive fuera del repo (`fg-trabajo/captiva/foto2`; la de la primera versión, `foto`).
- **Uno por línea, no por placa** (`js/modelos-catalogo.js`). El archivo va en `modelos/`, fuera de la precarga: 4 MB
  por línea no se le bajan a todos los teléfonos. Se baja la primera vez que se abre un carro de esa línea y queda
  en una caché propia, `modelos-de-carros`; el nombre no empieza por `taller-` porque esas las borra `sw.js` en cada
  versión. Varias Captivas gastan una sola vez. No entra a la base de los escaneos, y no se "quita" de ningún registro.
  Antes de guardar mira que la respuesta sea buena y que sea ese archivo, por su huella (`sha256` en la tabla; en http,
  sin `crypto.subtle`, que empiece por `glTF` y mida lo que dice medir): una página de error guardada sería un carro roto
  para siempre, y uno dañado por dentro mide lo mismo. Lo guardado también se compara: si no es, se bota y se baja de
  nuevo. Si el archivo cambia de nombre, lo viejo se borra. La bajada va sin Referer, porque la dirección de la página
  lleva la placa; se corta tras 30 s sin recibir nada (por silencio y no por total: 4 MB en 3G tardan unos 25 s); y volver
  a una Captiva mientras baja no gasta otra.
- **El orden.** Vista previa > escaneo guardado de esta placa > modelo de la línea > genérico. Un escaneo propio
  siempre le gana, y al quitarlo vuelve el modelo. Lo viejo no se pone encima si mientras tanto cambió el carro, la
  línea o llegó una vista previa (`turnoDeLinea`). Una base que se demora tampoco lo frena: a los 2,5 s se trae el
  modelo igual, y si aparece un escaneo, le gana.
- **El carro de cajas no sale si el modelo ya está en el teléfono.** Salía un segundo o más cada vez que se abría una
  Captiva: justo la queja de Joan. Primero iba el genérico por decisión de diseño, y la revisión del 6-nov mostró que era
  eso lo que se veía. Ahora el lienzo espera tapado (`taparLienzo`, en `visor.js`), con "Abriendo…" si se demora, y se destapa
  cuando llega el modelo, si hay que ir a la red o a los 3 s, pase lo que pase. La primera vez, que hay que bajarlo, sí se
  ve el genérico, con su letrero ("Bajando el modelo de la Captiva (4 MB)…"): 4 MB pueden tardar, y sirve para marcar. Un
  carro de otra línea no espera a nadie. Si la cámara ya se movió cuando llega el modelo, se queda donde iba.
- **Sin un solo lienzo de por medio** (`leerModeloGlb`). La ruta normal de un archivo subido (`leerArchivoDeEscaneo`)
  abre la imagen en lienzos para sacarle el color y volverla a comprimir, y en un iPhone la suma de los lienzos
  tiene tope: es lo que tumbó el crear carro de Joan el 5-nov. Aquí no hace falta nada de eso: el lector saca los
  números del binario y la imagen sigue siendo el JPEG del archivo. Una prueba compara, número por número, contra lo
  que da GLTFLoader con `mallaDeObjeto3D`. Sin color por vértice, la cintura de `ajustes` sale de la forma (1,35 m
  contra 1,16 m por el color, medido): solo la usa el genérico que no se ve, y por dentro va el carro nuevo sin ajustes.
- **Sin señal y sin caché** se queda el genérico, y se dice una sola vez: "Esta línea tiene modelo 3D; se baja la
  primera vez con internet". El diálogo lo sigue diciendo, y se vuelve a intentar al volver la señal, al volver a la app
  (Safari corta la bajada al irse a WhatsApp) y al abrir el carro otra vez, no en cada refrescar. Con otra línea el aviso se
  va, y el del registro caído no se pisa: los dos pueden llegar juntos, porque sin memoria se cae la base y tampoco abre la foto.
  Cada aviso de lo que falla trae lo que dijo el navegador (`Dato para revisar`).
- **Si no cabe en este celular.** La foto abierta son 48 MiB, más 64 en la GPU. Si `createImageBitmap` no puede, o la reserva da
  `OUT_OF_MEMORY`, o el contexto de WebGL se cae dos veces en 30 s con el modelo a la vista, o no vuelve, baja un escalón:
  primero la misma foto a 2048 x 1536, y lo dice; después el genérico, con un botón en el diálogo para intentarlo otra
  vez. Con la liviana a la vista, el diálogo también ofrece "Verlo con todo el detalle": un mal momento de memoria no deja el
  modelo así para siempre, y si sigue sin caber baja el escalón solo. iOS suele matar la pestaña sin error: por eso se deja una marca en `localStorage` antes de abrir la foto y se quita con
  el primer cuadro; si al arrancar sigue puesta, ese intento murió ahí y también baja un escalón. Se recuerda por celular
  (`taller-cupo-de-modelos`). Todo esto se probó simulando la falla en Edge: si un iPhone llega ahí, no se ha visto. Y si el
  contexto se cae justo antes de un cuadro, `dibujar` no dibuja y el piso deja todo como estaba: el lienzo ya no se queda vacío.
- **El diálogo de Escanear** dice qué es ("hecho con fotos de otro carro de la misma línea, no de este carro"), lo que
  el modelo no puede decir solo (`aviso` en la tabla: "las de otros años pueden tener otra trompa"), que no hace falta escanear salvo que se
  quiera ESTE carro exacto, de quién son las fotos, que no es un modelo oficial, y siempre la lista de lo que la app tiene,
  con la línea que hay que elegir, para que el dueño no escanee lo que ya está. "Ver las piezas por dentro" abre el carro nuevo
  (`js/generico`), con sus bisagras; espera sus módulos, para que no salga el de cajas en medio, y tanto el diálogo como la
  ficha dicen que eso es otra carrocería, no la forma de este modelo. **"Usar la carrocería de referencia"** deja
  ese carro con el genérico, por si no se parece: se recuerda en el carro (`sinModeloDeCatalogo`) y el diálogo ofrece
  volver. Tocar el renglón de arriba ("modelo de catálogo") lleva a este diálogo: quien ve que el carro no se parece no va a buscar
  debajo de "Escanear" cómo dejar de usar un modelo. No es "Quitar": eso sigue siendo para lo guardado en esa placa, también un
  GLB de catálogo subido a mano, que tampoco parece un escaneo: el botón sigue en "Escanear", dice si es de otra línea, y no
  se queda de portada en el Garaje.
- **Lo que la gente escribe.** "Chevrolet Captiva", en el campo Marca del Garaje, no casa con la línea, y no se le pone el
  modelo sin preguntar: también lo escribe quien tiene la de 2007 a 2018, que es otro carro. Un aviso lo dice, y el diálogo
  pregunta ("Es de 2019 en adelante: usar ese modelo"): al decir que sí, el carro queda con la línea del catálogo y lo escrito de
  más ("LT 2020") en la versión. El campo ahora sugiere el catálogo, y lo elegido de ahí se guarda como línea, con su carrocería.
  Un carro viejo con todo en la marca también saca el modelo, y sus piezas se llaman como las del modelo (no "Baúl").
- **Para agregar otro modelo:** desde el 12-nov, con la herramienta de carros en lote (`fg-trabajo/lote`; su `LEEME.md` dice cómo):
  ella hace el GLB, `js/modelos-lote.js` y los créditos; a mano quedan el carro de muestra en `js/demo.js` y la miniatura. Lo de
  abajo es lo que eso hace por dentro. Hacer el GLB con la tubería (un nodo, una malla, una primitiva, con `_PIEZA` y
  `extras.taller`); ponerlo en `modelos/`, con otro nombre si es una versión nueva; y una entrada en `MODELOS`
  (`js/modelos-catalogo.js`): `marca` y `linea` tal como las guarda el catálogo, `nombre` (marca, línea, versión y
  modelo del `extras`, separados por espacios), `corto` ("la Captiva", para el letrero), `archivo`, `megas`,
  `sha256`, `aviso` (si hay algo que decir de la línea), `colorFoto` (el de la lata en pantalla: el de por dentro y el del
  cuadrito, cuando la ficha no tiene color), `credito`, con `marcaDe`, y desde el 9-nov `piezas` (las que se pueden tocar) y
  `miniatura`. La miniatura la saca la app misma: un carro de demostración de esa línea en `carrosDemo` (`js/demo.js`, con la
  línea tal cual del catálogo, sin color elegido y sin piezas terminadas, como DEM006), y
  `node pruebas/datos-externos/diseno-escaneo/probar-vehiculos.mjs miniatura <n>` (n, su lugar en `MODELOS`), que la deja en
  `vehiculos/` con el nombre del GLB; mírala antes de publicar. Nada más: la pestaña Vehículos, la pantalla, la lista y las
  pruebas salen de la tabla. Si estaba en `MODELOS_EN_OBRA`, se quita de ahí. Y sus fotos, en "Créditos", al final de este archivo, y en `modelos/CREDITOS.txt`, que viaja al
  lado del archivo. `npm test` revisa que el archivo pese lo que dice y sea el de la huella, traiga las 17 piezas de afuera, en
  metros, que la línea exista en el catálogo y que el crédito esté completo; y (`vehiculos.test.js`) que `piezas` sea lo que trae el archivo, que la miniatura
  sea un JPEG de 700 x 380 de menos de 80 KB dentro de la precarga, y que el modelo tenga su carro de demostración. En la Captiva revisa además su máscara del brillo y que el dedo no marque Techo debajo de la ventana.
- **Medido, y lo que falta.** Con Edge sin ventana y la GPU integrada del PC (Iris Xe), en 390 x 844 (`pruebas/datos-externos/diseno-escaneo/probar-captiva.mjs`,
  fuera de git): de la caché, el modelo se ve de 0,9 a 1,2 s después de abrir la página; con la CPU frenada 6x, de 2,4 a 5,1 s según la corrida (la primera versión, de 3,5 a 4,6: con este ruido no se puede decir si cambió); en los dos, sin un solo
  cuadro del carro de cajas. **Nada de esto ha corrido en un iPhone**, y desde este PC no se puede: los
  tiempos son los de Edge. Lo primero que hay que hacer allá es el paso 4 de `diagnostico.html`: baja el modelo, abre la foto,
  la reserva en la GPU, lo dibuja y lo gira en un lienzo del tamaño del visor y con su lente y su distancia, alrededor, de frente y desde arriba, y dice cuánto tarda cada cosa, cuántos cuadros por segundo da y cuántos píxeles de carro dibujó (antes, en 200 px de alto y a 11 m, dibujaba de 5 a 14 veces menos carro que la pantalla, y el brillo se paga por píxel de carro); si la pestaña muere
  a mitad, al volver dice en qué paso iba. Con `index.html?carro=nuevo&placa=...` el medidor también mide la Captiva, y lo dice
  ("Modelo de catálogo, en prueba"). Son 248 mil triángulos por cuadro con el reflejo. Toda la línea, 2019-hoy, sale con la trompa de la
  de 2020, y por eso el diálogo avisa y no dice que sea igual. Sin dar un año: notas de México y Centroamérica dicen que cambió en 2024,
  para Colombia no se encontró fuente, y Autocosmos Colombia habló de otro retoque para 2021.

**El 5 de noviembre por la noche, el carro nuevo, en prueba.** Joan dijo que el carro sin
escanear "sigue de juguete". `js/generico/` es su reemplazo: 66 a 73 mil triángulos contra
5.600, las mismas 29 piezas y 6 bisagras, y una pintura que ya da el color pedido en cualquier
vista (capó rojo en Frente: pedido 184,35,42, antes 247,203,200, ahora 184,35,42). Todavía no
es el de todos, porque lo único que no se puede medir desde el PC es si gira fluido en un
celular: se enciende con `index.html?carro=nuevo` (el visor; también con `&placa=`), solo en el teléfono que abre el enlace, y
un medidor en pantalla dice los cuadros por segundo y deja comparar con el de hoy
(`js/generico/en-prueba.js`). `?carro=salir` lo apaga. Quien no abra el enlace no baja de la
red ni arma nada de esto, aunque los archivos van en la precarga para que el enlace abra sin
señal. Con escaneo se sigue usando el de hoy: la junta trasera del nuevo no sigue lo medido.
El enlace que se le pasa a alguien es `probar-carro.html?placa=...`, fuera de la precarga: trae
la versión nueva sin pasar por el botón del Garaje y entra, porque un visor viejo no conoce
`?carro=nuevo` y lo borra de la URL sin avisar. Desde el 9-nov no entra a la versión vieja si la
nueva tarda: lo dice, espera, y ofrece "Entrar igual" (ver "la pestaña Vehículos"). Se borra el día que el nuevo sea el de todos.

**El 6 de noviembre, la segunda versión de la Captiva.** La queja de Joan era que parecía de juguete. De lado y de cola la primera ya parecía un carro; lo que
se veía mal estaba en la vista con que abre: el capó y el parabrisas. `modelos/chevrolet-captiva-2020-v2.glb`, con la misma interfaz, sale de `fg-trabajo/captiva/foto2`.

- **Las piezas, lo más serio: cada una vale 90.000 pesos en la nómina.** La franja bajo el vidrio de atrás, lo de encima de los stops, el hombro de los costados y lo alto de la
  puerta trasera estaban etiquetados como Techo. Ahora son de la compuerta, del costado y de la puerta. Tocar ahí con el dedo (`segunda/toques.mjs`, fuera de git): 19 de 26 puntos caían
  donde debían en la primera, 26 de 26 en esta. El costado tenía 10 cm de Techo debajo de la ventana y la puerta de atrás 3; ahora, nada. Vidrio y parabrisas siguen sin ser pieza. El brazo del espejo es del espejo. Lo revisa una prueba de `modelos-catalogo.test.js`, con la función del toque sobre el archivo de verdad, y la etapa `piezas` de `probar-captiva.mjs`, con clics: con la primera versión, las dos caen.
- **El capó y los vidrios son láminas aparte, no la lona del casco** (`m04b_capo.py`). El capó es una función con sus dos líneas de carácter, medidas en las fotos de frente, y su
  silueta queda a menos de 1 cm de la foto de lado. Su orilla sale de lo medido: la junta con el guardafango en 3D con dos fotos, la esquina corta y redonda que baja a la cola de la farola, y lo de
  encima de la farola, y cae de 1 a 3 px de lo que se lee en cinco fotos (`medir_capo.py`, fuera de git). El borde de adelante va recto sobre el cromo. Por eso sus orillas son orillas.
  La foto de frente ya no se proyecta entera sobre el capó: lo ve de canto, y se derrite. Va pintado, y por eso toma el color igual que las puertas; encima lleva, a baja fuerza y con tope, los reflejos que esa foto trae en la lata (la raya clara a lo ancho, las bandas junto al pliegue) y un grano con el espectro de la lata de una puerta (`m06a_bloque.py`).
  Sin eso, capó y techo eran un plano liso al lado de unas puertas con reflejos de foto: lo que más delataba que iban pintados. **Junto a la junta lleva casi la misma pintura del guardafango que tiene al lado**,
  medida lado por lado en el mosaico: en las cuatro fotos donde se ven los dos, el capó y el guardafango dan casi la misma capa. Con una pintura pareja parecía repintado. Y el guardafango, junto a la junta, va con el mismo trato de luz que la cara de afuera del capó: el velo de los bordes depende de cómo mira cada lámina, y de tres cuartos dejaba el capó 10 puntos de L por debajo (medido en 11 vistas del giro y 7 líneas de foto, `segunda/v3/giro.py`). La junta es una banda
  más oscura que la lata y no negra, llega a la base del pilar, y la de la foto se borró para que no salga doble. Sale de una distancia exacta, no de una máscara de 0 y 1: cada escalón de la máscara salía en la sombra, y era el peine de rayitas sobre la parrilla. La rayita que cierra la esquina de atrás está donde se ve en las fotos, y ahí termina la pieza Capó; lo de atrás es el pilar, Techo también en el cuerpo, para que no quede un rombo suelto.
- **La farola, más delgada.** La lona entre el lente y la lámina subía en rampa, y el lente se repartía en 13 cm a lo largo: desde arriba salía gordo y quemado. Ahora sube empinada, como en la primera versión, y lo casi plano de arriba lleva el filo oscuro de la lámina que se ve en la foto de frente (`sombra_sobre_la_farola`). Se afina hacia las dos puntas.
- **El parabrisas se lee como vidrio.** Oscuro, con el interior de la foto de frente (la de asientos vacíos; la que tiene a un hombre al volante no entra), banda negra y borde limpio. Lo que se ve por el vidrio de atrás (un seto) va con el tono de alrededor y orillas muy anchas: con un tono de por sí se leía como una caja. El
  domo oscuro de la vista de arriba era pintura de vidrio 35 cm más allá de donde termina el vidrio, y la etiqueta decía otra cosa: ahora los tres (forma, pintura y etiqueta) usan la misma orilla.
- **Un brillo que se mueve, sin que parezca plástico** (`materialDeFoto`, `#ifdef CATALOGO_BRILLO`). El reflejo de la foto está pegado, y eso delata una foto sobre una forma. Este lo calcula el sombreador: Fresnel con tope
  (de canto, sin tope, el capó negro salía gris en la vista Frente), y una sala de exhibición analítica sin una sola silueta: poca luz y orillas muy anchas. Con lámparas de orilla marcada, en la curva de la punta salía un gancho de plástico.
  Va teñido con la pintura, solo donde hay capa: blanco azulado sobre café o rojo, lava el color. La máscara va en la misma imagen (`pintura.brillo`, cuadro de u 0,5-1 y v 0,6667-1): en rojo cuánto
  brilla cada píxel; en verde una sombra por la forma, después de comprimir las altas luces, que es lo que dibuja el pliegue en un blanco; y en azul el filo de luz del pliegue.
  Sin memoria nueva ni otra textura. En el pase del reflejo del piso no se calcula: ahí no se notaba. Sin máscara se ve como antes, y los escaneos no entran: una comparación píxel a píxel, en Edge, lo confirma
  (`segunda/igual-que-antes.mjs`, fuera de git). Las lámparas se reparten con `fwidth`: sobre un pliegue el reflejo pasa por ellas en menos de un píxel, y salía una raya punteada.
- **Al marcar el capó sale su línea.** Es una lámina suelta, que no comparte vértices con nadie: el campo del velo no bajaba dentro de ella, y el capó marcado se fundía con los guardafangos marcados. En un carro de
  catálogo, una orilla abierta cuenta como vecina de un vértice en 0 (`campoDePieza`, `cerrarOrillas`). En un escaneo no: dibujaría una línea alrededor de cada hueco.
- **Si el 3D se cae y no vuelve, la pantalla lo dice y lo sigue diciendo.** Duraba 0,3 s: lo pisaba "se ve con menos detalle", con el lienzo en blanco. Ahora el escalón de abajo se recuerda, pero se arma y se dice cuando vuelva (`alVolverElContexto`).
- **Y de paso:** el brazo de los espejos, la junta en S del capó, la pintura corrida bajo el vidrio de atrás (también es una lámina, y sigue leyendo la foto de siempre), las barras
  del techo con su sombra y la costura de la parrilla. Los vidrios de los lados se probaron más grises y borrados, con más brillo: quedaban empañados, peor que en la primera versión, y se devolvieron a como estaban, con apenas brillo.
- **Las puertas, un poco más hondas.** De la pintura media de una puerta para abajo, la sombra de la lata se hunde (`HONDO`, `m05_color.py`): el color de la ficha se multiplica por encima de la pintura de la foto, y lo oscuro quedaba 4 a 5 puntos de L por encima de la foto, y se veía de color pastel. El color de la mediana sigue siendo el pedido.
- **El anillo del dedo, en un carro de catálogo.** Con el centro del toque en una lata, el anillo de las piezas delgadas (`toque.js`) baja de 12 a 4 px: le quitaba a la puerta delantera hasta un 34 % de lo que se ve, hacia el estribo y el espejo. En el vidrio o en el aire sigue en 12. En un escaneo, en el genérico y en "por dentro", que es el genérico, no cambia nada: **eso, y el valor de 4 px, los tiene que decidir Joan con su dedo**.
- **El archivo de la primera versión se queda una publicación más.** Esta versión de la app ya no pide `modelos/chevrolet-captiva-2020.glb`, pero un teléfono con la anterior lo sigue pidiendo hasta que acepte la actualización, y sin él vería la carrocería de referencia (razonado, no corrido). **Se puede borrar en la publicación siguiente**, con su renglón de `modelos/CREDITOS.txt` (se borró el 18-nov). El teléfono que ya bajó el nuevo bota el viejo de su caché solo. El cupo de memoria (`taller-cupo-de-modelos`) va por nombre de archivo: un teléfono al que la primera versión no le cupo lo vuelve a intentar con esta, y baja el escalón si tampoco le cabe.
- **Lo que queda flojo.** Medido en Edge con la GPU Iris Xe de este PC; las medidas y las hojas están en `fg-trabajo/captiva/segunda/`.
  - **Nada de esto ha corrido en un iPhone**, y desde este PC no se puede. La cuenta del brillo se hace a cada cuadro, por píxel de carro (en el reflejo del piso, solo las lecturas de la imagen), y cuesta de +19 a +32 % en el pase principal. A tamaño de teléfono las dos versiones dan 90 cuadros, el tope; en un lienzo enorme (3600 x 4000) la primera dio de 1 a 9 cuadros más en 3 de 3 pares. Cuánto da allá no se sabe. Si el paso 4 de `diagnostico.html` baja de unos 24 cuadros en Frente, habría que hacer un escalón que quite `CATALOGO_BRILLO`: no existe todavía.
  - **Tres decisiones de Joan.** El anillo de 4 px, sin probar con un dedo de verdad: se gana la puerta y se pierde perdón, porque un dedo que cae 10 px encima del estribo ahora marca la puerta; quitarlo es una línea en `visor.js`. El pie del pilar: hoy es Techo (son dos condiciones en `m06b_piezas.py`), y quien toca el rincón del capó ve Techo en la orden; puede ser Guardafango. La pintura del capó: con `PINTURA_DEL_CAPO` en 0,44 el plateado queda más cerca de su guardafango (L 88,6 contra 94,7) pero más lejos del color pedido (de 13 a 20 niveles): los dos defectos tiran para lados contrarios.
  - **Capó y techo siguen siendo pintados.** El detalle del capó (paso alto de L, en Inicio, café) da 1,42, y no los 2,5 a 3 que se buscaban; en lata limpia iguala a la puerta (1,03 contra 1,12 y 1,26), y subirlo más daba estuco u ola. Sus reflejos son de una foto y van pegados, como en las puertas. El techo solo lleva grano.
  - **El color pedido.** El capó no llega a 7 niveles salvo en blanco: de 18 a 24 en Inicio y de 21 a 30 en Frente (la primera versión, de 29 a 59). Sigue más claro que la puerta en casi todos los colores.
  - **El tono junto a la junta.** En 75 combinaciones de vista y color, la diferencia media bajó de 4,6 a 2,3, pero en 12 sigue peor que la primera versión: la línea de la foto de lado en los 5 colores (en rojo da lo mismo que la foto de verdad, 6,3 contra 6,5; en plateado y negro no hay con qué comparar), la de otra foto de frente en rojo y plateado, y las de tres cuartos en negro y blanco.
  - **A ojo, sin un número.** La cuchilla de la farola, de frente: parecida a la primera versión y no a la de la foto, con el lado de arriba un poco ondulado a 3x. El pliegue en negro casi no se lee (salto de 5 contra 3 de la primera); en blanco y rojo sigue marcado (27 y 24). Las puertas siguen menos hondas que la foto. De cerca, lo de adentro por el parabrisas va borroso y sin paralaje.
  - **Heredado, visto y sin tocar.** La joroba oscura y el trozo gris estirado detrás del espejo, el pilar A en negro con su línea punteada, las barras del techo que desde arriba parecen cinta, la raya fina a lo ancho del techo junto a la antena, la costura clara sobre el stop, el escalón de la banda en las esquinas de arriba del parabrisas, la luneta ondulada y el tercer vidrio con su parche. Fuera de capó, techo y vidrios, la forma sigue siendo el casco.

**El 20 de noviembre, la Captiva con barniz (publicada el 23-nov).** Joan la quería «más brillante, que se vea más nueva y limpia». Vio tres
opciones sacadas de la app misma, sin color elegido (hoy, barniz y barniz fuerte), y eligió la B: barniz. La fuerte lavaba de pálido el guardafango de adelante.

- **Dónde está.** Solo en el sombreador (`materialDeFoto`, `#ifdef CATALOGO_BARNIZ`), y lo pide la tabla (`barniz: true` en `MODELOS`, que el visor
  busca con `modeloDelCatalogo`). El GLB publicado no cambia, y ningún teléfono lo vuelve a bajar. Solo la Captiva: el Logan, la Spark y los escaneos
  dibujan con las mismas cuentas de antes, y sus miniaturas, sacadas otra vez de la app, salen idénticas byte a byte.
- **Qué hace.** En la pintura quita la mitad de lo que se pegó con la foto (cielo, árboles, polvo), aviva el color un 22 % y le da un 10 % más de luz.
  Toda la pintura brilla por lo menos a media máscara. La sala refleja más (panel de 0,25 a 0,7, lámparas de 1 a 2,6 con tope de 0,10 a 0,35, franja
  de 0,03 a 0,10), con el Fresnel de canto hasta 0,6 en vez de 0,3 y el filo del pliegue de 0,18 a 0,45. (El panel y las lámparas bajaron el 23-nov a 0,35 y
  0,8, cuando entraron los tubos de luz: ver la sección que sigue.)
- **El negro.** Con todo el barniz, el capó negro de Frente salía gris: 69 contra 27 del color pedido (hoy, 47). Por eso la luz pareja (panel, franja
  y Fresnel) baja con lo oscuro del color de la ficha (`cuantoBarniz`, en lineal): en negro queda como hoy y el barniz va en las lámparas y el filo,
  que se leen como brillo; a medias en azul oscuro (0,23) y vinotinto (0,56); entero en los demás y sin color elegido.
- **Lo medido** (`fg-trabajo/captiva/segunda/lab.mjs` y `leer_puntos.py`; Inicio, Frente y Derecho, 11 colores). El capó se aleja del color pedido,
  porque refleja más: de 25 a 40 niveles en Inicio y Frente, contra 13 a 18 hoy. En blanco se acerca (1 contra 4) y en negro queda igual (23 y 22).
  El rojo y el azul salen más vivos que el pedido: la puerta roja da 194,0,11 contra 184,35,42. Sin color, el café de la foto: el capó pasa de
  116,75,49 a 134,84,51 en Inicio.
- **Lo que no se sabe.** No ha corrido en un iPhone. No lee la imagen ni una vez más: suma unas cuentas por píxel de pintura.

**El 23 de noviembre, las luces de la sala y «Probar color» (sin publicar).** Joan pidió el 20 «como los reflejos de luces que impacten contra la camioneta y
refleje para que se pueda realmente apreciar el brillo» y «la opción de cambiar el color de la camioneta solo como una funcionalidad interactiva». Vio tomas de
la app con tres luces y dos bocetos del color, y eligió el 23: «Sí, B y 2» (los tubos de luz, y el botón con su panel). Las dos, solo en la Captiva.

- **Las luces** (`luces`, en el sombreador, dentro de `CATALOGO_BARNIZ`). Dos pares de tubos largos en el techo de la sala, a los lados del carro, y la orilla
  iluminada de la pared al ras del horizonte. Son angostas y de borde definido: lo que se lee como brillo es una luz con forma que corre por la lata al girar, no
  una lata más clara. Por eso la luz difusa bajó (el panel de 0,7 a 0,35 y las lámparas anchas de 2,6 a 0,8): las dos juntas lavaban el color. Van blancas, con
  tope (0,55), y no en el reflejo del piso. No leen la imagen ni una vez más.
- **Lo que cambió después de la toma que vio Joan**, porque al mirar la vuelta entera salía mal. Uno: los tubos van en los vidrios y en la lata lisa (capó y techo),
  y cuál es lisa lo dice la máscara del archivo. En baúl, bómperes, costados y espejos la malla es quebrada, y el tubo salía como un contorno con esquinas,
  alrededor de los stops y encima de la placa (unos 10.300 píxeles en Atrás). Dos: la orilla de la pared se apaga de canto hacia los lados. Mirado desde el
  costado, medio capó salía como una lámina blanca, la misma en todos los colores (34 % de sus píxeles con los tres canales sobre 150; con esto 0,2 %, como lo
  publicado). Contra la toma que eligió cambia en más de 8 niveles el 0,5 % del carro en Inicio, el 0,3 % de frente, el 2,1 % por detrás y el 4,2 % de lado.
- **Lo medido** (el capó entero, con el mapa de piezas de `fg-trabajo/captiva/segunda/lab.mjs`). El tono se queda: sin color elegido, la mediana va de 94 a 92 de
  frente y sigue en 88 en Inicio; en negro, de 58 a 60 y de 52 a 53. Lo que sube es la luz: el 1 % más claro del capó, de frente, pasa de 131 a 210 (en negro, de
  122 a 191), y el contraste (desvío) de 12 a 26. En los 13 colores, en Inicio, la mediana de la puerta y la del capó quedan a 1 nivel de lo publicado, y el tono
  de los que tienen color, a 6 grados o menos del pedido. Los cuadros no cambian en este PC (Iris Xe, sin ventana, 3 pares): 90 y 90 a tamaño de teléfono, que es
  el tope, y 23,6 y 23,9 de promedio en un lienzo de 3600 x 4000.
- **«Probar color»** (`js/probar-color.js`). Un botón en el lienzo y un panel debajo, en el flujo (encima taparía el carro), con los 13 colores de la ficha, «Su color» y
  «Listo». Es solo para mirar: no va a la ficha, ni al registro, ni a la orden, y al recargar no queda. En un taller de pintura un carro rojo en pantalla que en la ficha
  es café es como se termina pintando del color que no era. Por eso, mientras dura la prueba, el lienzo dice «Probando: Rojo» con el regreso al lado; otro carro, otro
  modelo, verlo por dentro o guardar la ficha la acaban; y con el panel abierto un toque no marca piezas (la hoja no está: sería plata en la nómina sin verla). Lo ya
  marcado sigue marcado. El modelo se arma siempre del color del carro: la prueba solo repinta.
- **Solo en la Captiva, y por qué** (`probarColor`, en `MODELOS`). En el Logan y la Spark el color que se pide no es el que se ve, y **eso ya está publicado**: pasa al
  elegir color en la ficha. Con rojo (184,35,42), un cuadro de 9 x 9 píxeles en la puerta delantera da 228,66,71 en la Captiva, 110,82,82 en el Logan y 131,109,78 en la Spark.
  Con «negro» el Logan queda café y la Spark beige. Dos causas, comprobadas. La capa de pintura: la herramienta de carros en lote la guarda en lineal (`textura.py`, `capa * 255`),
  y la app lee la imagen en sRGB, que es como la guarda la tubería de la Captiva (`a_gamma`): un 0,3 llega como 0,07, y casi no pinta. Devolviéndole la curva en el sombreador al
  servirlo, sin tocar el repo, salen rojos, azules y blancos de verdad, y el negro a medias (el Logan oscuro con visos, la Spark verdosa): hay que mirar los 13. Y la máscara: lo que no es
  de ninguna pieza (guardabarros, contorno de las farolas y pilares de la Spark;
  cuatro pedazos mirados con un rayo, los cuatro sin pieza) no lleva capa y se queda del color de la foto. Arreglarlo es volver a sacar los dos GLB, con otro nombre y otra miniatura;
  hasta entonces no se les ofrece el botón.
- **Arreglado el 4-dic, sin ofrecerles el botón.** Las dos causas eran de la herramienta (`fg-trabajo/lote`, commit b956b67): la capa va ahora en sRGB, la máscara se dibuja
  triángulo por triángulo (con `fillPoly` quedaban huecos), y en un carro de color también se pinta lo que no tiene pieza pero sí el color de la pintura y toca la lata (los pilares y el
  contorno de las farolas de la Spark). Los `-v3` publicados ese día (259fe67) ya lo traen. Medido por el camino de la ficha con `fg-trabajo/lote/herramienta/medir-color.mjs`, dE
  contra el pedido con rojo / negro / blanco: Logan 10,3 / 7,3 / 5,4 y Spark 6,3 / 7,1 / 5,0, contra 28,2 / 9,8 / 16,1 de la Captiva (antes, 50 / 32 / 26 y 53 / 50 / 23). Sin
  color cambian solo los reflejos del capó. Lo que sigue: en el Logan, la mitad de la defensa bajo la parrilla y el contorno de las farolas, del color de la foto (gris en un carro gris,
  no se nota). Ofrecerles «Probar color» es que `integrar.mjs` escriba `probarColor` en sus filas (`modelos-lote.js` no se edita a mano), sellar y publicar: lo decide Joan.
- **De paso.** En 320 px de ancho, con un nombre de carro largo en la barra, la columna del visor crecía hasta 336 px y el lienzo, la hoja y Escanear se salían por la
  derecha (ya publicado así). Una línea en `estilos.css`.
- **Cómo se probó.** Con clics de verdad, en Edge sin ventana (`probar-color.mjs`, fuera de git): el flujo entero en la Captiva (34 comprobaciones), siete tamaños de pantalla
  (320 x 568 a 1280 x 720, también acostado y con un aviso encima), el Logan y la Spark sin botón; contra la versión de antes, falla. Se dañaron 24 cosas, de a una, en una
  copia (los tubos en toda la lata, sin tope, un toque que marca con el panel abierto, la prueba que se guarda...): una prueba se quejó en las 24. Las miniaturas del Logan y
  la Spark, sacadas otra vez de la app, salen idénticas byte a byte; la de la Captiva es nueva.
- **Lo que no se sabe.** No ha corrido en un iPhone, y desde este PC no se puede. En el guardafango queda un rectángulo apenas más claro, de la orilla de la pared. Detrás de la
  placa de adelante asoma una caja del color de la lata: viene en el modelo, de las fotos, y ya estaba.

**El 12 de noviembre, carros en lote: el Logan II y la Spark GT (sin publicar).** Joan pidió no esperar un día por cada carro,
como con la Captiva. Primero un plan con la medición que decidió todo: si a la Captiva le quito las piezas puestas a mano y
dejo que la app las ponga sola (`piezasDelEscaneo`, lo mismo que con un escaneo), acierta el 61 % de la lata y 12 de 26
toques. Por eso la herramienta propone y una persona corrige las juntas sobre las fotos: cada pieza son 90.000 pesos. Joan
eligió el camino A (herramienta chica, para los 5 carros del plan; lo masivo, si el viernes 4-dic alguien pagó).

- **Dónde vive:** `C:\Users\joanh\fg-trabajo\lote\` (fuera del repo: fotos y Python no van a Pages), con su git local y su
  `LEEME.md`. `bash lote.sh <id>`: ficha (medidas del catálogo de la app y la vista de cada foto, del título), máscaras
  (ISNet), cámaras SIN puntos marcados (siluetas contra el carro de referencia de esa carrocería), forma (casco visual con la
  caja del catálogo y el piso medido en las llantas), piezas (propuesta de la app + polígonos leídos a ojo en `marcas.json`),
  textura y GLB con el mismo formato que la Captiva, y la revisión dentro de la app de verdad sin tocar el repo
  (`ver-en-app.mjs`). Unos 6 minutos de PC y unos 45 de un agente en las juntas, por carro.
- **Lo que entra a la app:** `modelos/renault-logan-ii-2020.glb` (4,45 MB) y `modelos/chevrolet-spark-gt-2014.glb` (3,66 MB);
  `js/modelos-lote.js`, que **escribe la herramienta** (`integrar.mjs`) y `MODELOS` agrega al final (la Captiva sigue primera);
  sus miniaturas en `vehiculos/`, sacadas de la app misma; y los créditos en los dos `CREDITOS.txt` y aquí abajo.
- **Calidad, dicha sin adornos.** De tres cuartos, de lado y de cola se ven como el carro de las fotos. De frente y desde
  arriba no: el techo y la cara de arriba del capó y del baúl, que las fotos solo ven de canto, van pintados del color de la
  lata (como el capó de la Captiva v2, pero sin sus pliegues), y en las esquinas del capó del Logan quedan reflejos de farola
  estirados. La Spark tiene solo dos fotos limpias (las otras seis de la NHTSA traen cinta y solo dieron la silueta): de
  frente, la trompa es simétrica con una costura al centro, y junto al pilar derecho hay manchas oscuras. Ninguna de las dos
  tiene un espejo de verdad: el de la Spark es una pieza pintada sobre la lata (las fotos no lo tallan) y el del Logan, un
  bloque chico. Es la calidad de la primera Captiva, un poco por debajo, que es lo que el plan prometió.
- **Lo medido:** con el dedo de la app, el centro de cada una de las 17 piezas marca su pieza en 16 de 17 en los dos (en el
  Logan, el del bómper cae en la parrilla; en la Spark, el del techo cae fuera de él). La prueba de los 26 toques difíciles
  es de la Captiva y no se pasó a estos dos. Nada ha corrido en un iPhone.
- **Lo que cambió en la app para que entraran.** Cada modelo necesita su carro de muestra, el que crea solo "Ver en 3D": DEM007
  (Logan) y DEM008 (Spark), como DEM006, sin nada terminado ni pintores. DEM002 ya era un Logan II, pero con trabajo terminado
  por pintores de la demostración: creado solo, dejaba plata "sin pintor" en la nómina (lo que arregló la revisión del 9-nov).
  Por eso `carroDeMuestra` toma el de la línea **sin nada terminado**. La demostración pasa de 6 a 8 carros, y su texto dice
  "4 en 3D de verdad (el Logan, la Captiva y la Spark) y 4 con la carrocería de referencia"; el de "Cargar el resto" ya no
  sale con un paréntesis dentro de otro ("de esos, 3 en 3D de verdad: el Logan y la Spark, y 4..."). Las pruebas que usaban el
  Logan II como ejemplo de "una línea sin modelo" ahora usan el Symbol II.
- **Pendiente para publicar:** que Joan lo vea y diga; `npm run sellar` otra vez si algo cambia; y el GLB viejo de la Captiva
  (`chevrolet-captiva-2020.glb`) se puede borrar desde el 16-nov. **Se borró el 18-nov.**

**El 5 de noviembre, el iPhone de Joan.** Joan tomó la foto en su iPhone y "Abrir en 3D"
dijo "No se pudo crear el carro: revisa que el teléfono tenga espacio libre", con espacio
de sobra. Ese texto era nuestro: salía para cualquier error en inglés, y tapó la causa
real. Desde el PC no hay cómo correr Safari, así que se arreglaron las fallas conocidas de
Safari en ese camino, por capas:

- **Los lienzos: la causa más probable.** Safari en iPhone tiene un tope para la suma de
  todos los lienzos de la página (de 224 a 448 MB, según el modelo), y llegado el tope
  `getContext('2d')` da null aunque el teléfono tenga memoria de sobra. El `crop` de la
  librería clona la foto entera en un lienzo por cada recorte: medido, un barrido de 79
  recortes pide 476 MB con una foto de 1600 x 900, y serían 608 MB con una de 1600 x 1200.
  Ahora el recorte es sobre los píxeles (`recortarPixeles`): los mismos píxeles, 0 de
  diferencia en los 79, y ningún lienzo. `fotos.js` suelta sus lienzos y revisa el null.
- **La base que se cae.** iOS mata el proceso de la base con la página abierta (basta la
  cámara o poca memoria), y la conexión queda muerta sin avisar: "UnknownError: Connection
  to Indexed Database server lost". `conexion-bd.js` la reabre y repite la operación una vez,
  con un tope de tiempo para lo que nunca responde. Lo usan el registro y los escaneos.
- **Las imágenes van como bytes, no como Blob.** Safari ha tenido varias fallas con los Blob
  dentro de IndexedDB, al guardar y al leer. Lo ya guardado como Blob se sigue leyendo.
- **La foto no frena el carro.** El carro se crea primero. Si no se puede reducir la foto, se
  guarda como vino; si tampoco, el carro abre igual y el visor dice que la foto no quedó.
- **Si el registro no responde ni reconectando,** hay iPhones que solo se arreglan
  reiniciándolos: el 3D abre igual, como borrador (`dejarBorrador`), y lo marcado pasa al
  registro cuando vuelva a responder (el borrador más nuevo que el registro manda).
- **Los mensajes.** El espacio solo se nombra con `QuotaExceededError`. Lo demás dice qué hacer
  y trae lo que dijo el navegador (`detalleDelError`), en inglés y a propósito: sin eso no
  hay cómo arreglar un teléfono desde lejos. También queda en "Qué vio la app en la foto".

Probado simulando cada falla en la app, con Edge sin ventana
(`pruebas/datos-externos/iphone/fallas.mjs`, fuera de git). **Falta correrlo en un iPhone.**

**Si algo falla en un celular: `diagnostico.html`** (el paso 4 es el del modelo de catálogo). Desde el PC no se puede correr Safari, así que esa
página prueba cada paso en el celular de verdad, con el código que ese celular tiene instalado, y dice
qué falló con las palabras del navegador: la versión instalada contra la publicada, la base, los
lienzos, cada módulo, el camino de "Abrir en 3D" (también con una foto de la cámara), el 3D, y hasta
dónde aguanta la memoria de imagen. No va en la precarga, así que sale siempre de la red y sirve
también cuando el celular se quedó en una versión vieja; por eso trae además un botón para traer la
versión nueva a la fuerza. Solo lee, y lo que escribe lo borra.

**El 3 de noviembre, carros reales que se ven reales.** Joan pidió ver un carro
de verdad, no "un carro de juguete", y que cada pieza se lea clara. Lo que entró
a la app (sirve para cualquier archivo con textura, como el GLB de RealityScan):

- **La foto va pegada encima.** Un archivo con una sola textura conserva sus
  coordenadas (`uvs`, con v = 0 arriba) y la imagen, un JPEG de hasta 4096 px
  (`textura`), y las dos se guardan con el escaneo. Se ven el logo, los rines y
  la placa, que el color por vértice (cada 2 cm) volvía una mancha. Las normales
  se sacan soldando por posición (`normalesSoldadas`): una malla con textura
  repite los vértices en cada costura de foto, y se veía un quiebre de luz.
- **Las piezas caen sobre las juntas reales.** `puertasDeLaFoto` pinta cada costado
  como una imagen, a 5 mm, y busca las rayas verticales oscuras que atraviesan la
  lata: más oscuras que lo que tienen a cada lado (el borde de un reflejo es un
  escalón, no una raya), en niveles de gris, y con pareja en el otro costado a menos
  de 15 cm, salvo que ese costado esté a contraluz y no pueda opinar. Primero la del
  medio (el pilar, la más marcada), y las otras dos a partir de ella, y nunca dentro
  de la rueda. El genérico las ponía hasta 40 cm al lado. Cada costado guarda su
  lectura (`juntasLado`): sobre una malla de siluetas la foto se corre, y en el Kona
  la misma junta cae 10 cm más allá de un lado que del otro. Se guardan en `ajustes`
  y sobreviven a un cambio de carrocería. En la app, el Kona lee der -0,729 / 0,326 e
  izq -0,714 / 0,426 (sin la trasera) y el Moskvitch -0,938 / 0,052 (sin la trasera, que
  se lee o no según 2 cm de cintura: la raya mide 5 mm y las tajadas también). Los
  umbrales salen de solo dos carros: hay que volver a medirlos con el primer escaneo de
  RealityScan (`puertasDeLaFoto` recibe una `traza` para eso).
- **Bordes rectos y sin pecas.** `etiquetarPiezas` mide a lo largo de la lata
  (con las normales), no en el espacio: si no, una junta recta del genérico salía
  ondulada. `quitarIslas` les da a los pedacitos sueltos y a los huecos chicos la
  etiqueta de alrededor, y la limpieza de bordes trabaja con los vértices
  soldados, para cruzar las costuras de foto.
- **Una malla sin piso alrededor** ya no pierde los últimos 8 cm de las llantas,
  y con color, la cintura sale de donde se acaba la pintura en cada costado (con
  pintura sin color no se inventa), y se queda la menor de las dos: el error común es
  un vidrio que refleja algo del tono de la pintura (Kona: 1,00 y 1,16 m, con la de
  verdad en 1,02). La pintura se juzga por costado: un lado a contraluz era todo
  "plástico oscuro", con las puertas a huecos.
- **La pantalla de trabajo ya se ve como la vitrina.** La foto va sin luces (ya trae
  las suyas; con las del visor salía pálida), más un brillo muy suave que sí se mueve
  al girar. Con foto no se dibujan las juntas: encima de la lata se leían como rayones.
  Una pieza marcada lleva un velo (`escaneo-velo.js`): una línea clara y limpia, que es
  una curva sobre un valor suavizado y no la orilla de los triángulos, y un relleno del
  color del estado con la luz de la foto, para que el naranja sea naranja en cualquier
  carro y se siga viendo el golpe. A 0,70 de relleno, el naranja sobre un carro azul
  todavía salía café: va a 0,85. Una pieza chica para sus triángulos se sube hasta su
  propio pico en el velo: se pinta, aunque en una malla rala se salga algo de la pieza.
  El piso (`piso-vitrina.js`) es de sala de exhibición: reflejo, sombra de la huella real
  y sin horizonte. En un escaneo, un dedo gira (no hay puertas que arrastrar). Al tocar,
  el nombre de la pieza sale junto al dedo, sin cortarse contra el borde.
- **La vista previa ya no tapa el carro.** El panel y las vistas van debajo del lienzo
  (`#previa-escaneo` y `.vistas` salieron de `#escena`): el lienzo se encoge y el encuadre
  se recalcula solo. Mientras se revisa un escaneo nuevo, de la hoja solo queda el aviso.
  Con el celular acostado (alto de 520 px o menos) el carro va a la izquierda y lo demás
  en una columna, respetando la muesca. La distancia de cámara sale exacta de las 8
  esquinas de la caja de `disposicion` (`encuadre.js`), con un lente más cerrado: antes,
  Frente y Atrás cortaban los dos lados del carro. Un escaneo fuera de rango se encuadra
  por lo que mide (`medidasDeEncuadre`). Un toque con temblor no gira, ni se come el toque
  siguiente: mientras pueda ser un toque (menos de 10 px y 400 ms) OrbitControls no ve el
  movimiento. Cambiar de tamaño ya no deja un cuadro vacío. Probado con Edge sin ventana
  en 360x640, 360x740, 390x844, 412x915 y 844x390, no en un celular de verdad.
- **Lo que no se vio no se guarda, tampoco si falta memoria.** Si armar el modelo revienta,
  el visor deja lo que había y la vista previa no cambia (`ponerPreviaNueva`; `mostrar`
  devuelve su estado): el panel no ofrece Guardar de un carro que no está en pantalla.
  Mientras se guarda, los botones no están. Si la foto de un escaneo guardado no abre, se
  dice, y lo ya marcado pasa a velo sobre el color por vértice.
- **El Garaje muestra el carro.** Al guardar un escaneo, si no hay foto de portada, se
  saca un cuadro del propio carro (`automatica`: no va en la lista de fotos, y cede el
  puesto a una foto de verdad). Se dibuja aparte, a 4:3 y sin velos. Al quitar el escaneo
  se borra, y al guardar otro con una foto de verdad puesta también: al borrar esa foto
  queda el cuadro de color hasta el próximo escaneo guardado.
- **Subir el archivo.** Entiende el ZIP de RealityScan en iPhone y el OBJ elegido junto con
  su imagen y su `.mtl`, y nunca toma la textura normal: manda lo que diga el MTL, y si no
  hay cómo saber cuál es la foto, no pega ninguna y lo dice. El OBJ se lee sobre los bytes
  (`escaneo-obj.js`): un vértice por cada par (v, vt), los mismos del GLB y casi su mismo
  pico de memoria (+328 MB contra +748 MB de OBJLoader, con 546 mil triángulos). OBJLoader
  queda de respaldo para lo que el lector no sabe (color por vértice, solo puntos), y eso se
  suelda con valores exactos. Del ZIP solo se infla lo que se usa, y el tope de 60 MB se
  mira antes de inflar. Un OBJ de varias imágenes se ve con el color por vértice y lo dice,
  como el GLB. Si el MTL le da imagen a una parte y a otra no, o si hay varios materiales y
  nada dice si una imagen alcanza, tampoco la pega y lo dice. En un ZIP con dos modelos,
  cada archivo es del modelo al que está más cerca, aunque se llamen igual. Del GLB solo se
  decodifica la foto: la normal de 8K costaba 300 MB más. Probado con un ZIP armado a mano:
  falta uno de verdad, sacado de un iPhone. Un archivo de más de 500.000 triángulos (el tope
  cuenta lo que queda del carro) ya no pierde la foto: al simplificar, la posición sale de
  la celda y la coordenada, de la celda y la isla de la foto. Las juntas y la cintura se
  leen antes de simplificar: pasar del tope no las mueve. Por encima de 2 millones,
  `procesarImportado` reduce antes y ahí sí dependen de la rejilla. Si de todos modos no hay
  foto, la vista previa lo dice y no finge que así se ve un escaneo.
- **Un carro parqueado en pendiente.** Todo lo que busca el piso supone un piso a "y"
  constante: a 2° el piso se unía al carro y un Kona de 4,20 m medía 5,20, sin aviso.
  `escaneo-nivel.js` busca un plano casi horizontal en el tercio de abajo (RANSAC con
  semilla) y gira la escena antes de medir, de 0,3° a 10°. Sin piso en el archivo no se
  gira nada. Y si el largo medido difiere más de 25 cm del catálogo, la vista previa lo
  dice: que la persona mire si quedó parte del piso o del entorno.
- **Las piezas no se pierden.** Las pecas se miden en m² (`quitarIslas`: 0,024 y 0,24), no
  en vértices a la densidad promedio, y el pedazo mayor de cada pieza se queda desde
  0,004 m²: una lata rala ya no pierde el guardafango, y aparecen espejos chicos (el del
  Moskvitch, 0,007 m², cae sobre el espejo de la foto). El costado trasero ya no abraza la
  rueda por delante de la puerta ni, en los carros de voladizo corto, por detrás del eje:
  374 de los 1.075 carros del catálogo con medidas tenían ese perfil cruzado. En una
  pick-up, la luz cabina-platón es la raya de más atrás, y la junta se corrige 12 cm al
  entrar o salir de pick-up. Con los dos costados oscuros, una junta con pareja sí se lee.
  Un retazo de piso por fuera de la huella también se bota. Una pieza marcada en un escaneo
  con color y sin foto lleva velo.
- **Lo que se sentía lento.** Un toque lanzaba 18 rayos contra todos los triángulos:
  ahora, sin bisagras, ninguno al bajar el dedo, y el anillo solo pregunta a las piezas
  delgadas. Guardar y ponerle la placa ya no rehacen el modelo (ni devuelven la cámara).
  Al abrir, una sola soldadura, las juntas solo miran los triángulos mezclados, y
  "Abriendo el escaneo…" mientras tanto.

La tubería del PC que hizo los dos carros de muestra también cambió, y **sigue
siendo del PC, no del celular**: la forma sale de las siluetas del video (un casco
visual: `casco.py`, que no depende del brillo de la pintura) y encima van las
fotos (`textura.py`). Lo que aprendió, por si se vuelve a tocar:

- Las siluetas no ven debajo del carro: el casco baja en cuña hasta el piso, y el
  piso solo se puede leer en la franja de las llantas. La panza se talla aparte y
  las llantas llevan su arco; la panza plana no se guarda, porque `estimarPiso`
  la toma por el piso y corta el carro ahí.
- Desde la altura del pecho el techo no se ve: lo que hay es reflejo, distinto en
  cada foto. Va del color de la pintura de cada costado (**es un relleno, no una
  lectura**; si el techo es de otro color se pasa a mano) y su borde se funde con la
  foto. Por eso la cámara de la vitrina no sube a mirarlo.
- Lo que mira hacia abajo queda casi negro, y lo delgado que cuelga bajo la lata se
  abre: en el reflejo del piso se veía como papel rasgado. Un video aclarado saca a
  la luz sus cuadritos de compresión: se difumina solo el color.
- Corregir la exposición automática de la cámara salió peor: esa exposición es la
  que hace ver bien los dos costados. Solo se aclara el costado a contraluz, poco
  a poco según el ángulo de la cámara; foto por foto salían franjas.
- Las capturas dejaban navegadores vivos sin ventana (el proceso que se lanza ya
  salió: `kill()` no los toca). Llegaron a ser 190 procesos, 5 GB de RAM del PC de
  Joan y 6 GB de perfiles en temporales. `diseno-escaneo/edge.mjs` los mata por el
  nombre del perfil, y deja un navegador a la vez con un candado.
  `diseno-escaneo/probar-app.mjs` prueba la app de verdad: subir un GLB, vista previa,
  guardar, recargar, marcar piezas.

**Lo que falta medir:** todo esto (y las dos revisiones adversarias del 3 y el 4 de
noviembre que lo corrigieron) se probó con videos de otros, en un PC, no con un
escaneo de RealityScan hecho en el taller ni en un celular de verdad. Importar ese GLB
usa este mismo código, pero las juntas y la cintura solo se han leído en estos dos
carros. Y el alto no daba con la ficha (Kona 1,46 de 1,55; Moskvitch 1,17 de 1,40).

**El 20 de noviembre se supo por qué, y cómo medir mejor** (lo de la tubería sigue fuera
de git, en `pruebas/datos-externos/fotogrametria/`):

- Las cámaras del video del Kona iban a 1,39–1,55 m de alto y su techo está a 1,55:
  ninguna lo vio desde arriba. Y la escala salía del largo de la ficha medido sobre el
  casco, que se estira en las puntas: al ajustarlo, el carro entero se encoge. En su malla,
  el largo y la distancia entre ejes concuerdan con la ficha al 0,7 %; el alto queda 3 %
  corto. El Moskvitch, negro y brillante, además salió en pedazos: ahí fallan las máscaras.
- Un banco con carros de forma conocida (los tres del catálogo; un video de mentira, solo
  siluetas, tallado como en `casco.py`): con una sola vuelta al pecho de 100 cuadros, el
  largo de la Captiva sale 10,6 cm de más. Con 200 cuadros, o con tres vueltas (agachado,
  al pecho y con el celular arriba de la cabeza), 2,6 cm. De cerca (3,6 m del centro), el
  doble de error. En el Logan el largo se pasa 4,1 cm de cualquier manera, y en la Spark
  sale exacto: depende de la forma de las puntas. La distancia entre ejes queda a 2 cm o
  menos en los tres (un vóxel; 0,8 % en el peor caso).
- Por eso la escala ya no tiene que salir del largo: `medir_casco.py` mide los ejes de la
  malla y da el factor para `escalar.py`, y `escala_marcador.py` saca los metros de una
  hoja A4 con dos marcadores de 12 cm puesta en el piso (0,16 % de error en una prueba con
  fotos dibujadas con perspectiva, desenfoque y ruido; por el largo, 2,2 %). La hoja sirve
  también sin ficha y da el piso.
- Todo eso es con siluetas perfectas. Lo que falta saber es cuánto se equivoca la máscara
  en un video de verdad: eso solo lo dice un video grabado en el taller o en la oficina.

Las maquetas (holograma, plano técnico, vitrina para el cliente, la base de
carros) y su simulador están en `pruebas/datos-externos/diseno-escaneo/`
(fuera de git); la tubería de fotogrametría del PC, en
`pruebas/datos-externos/fotogrametria/`.
Pintado "realista", el escaneo del celular parece un carro de plastilina con
grumos: sin color (Chrome no deja usar la cámara para eso) y a 3 cm por
vóxel, luce en los estilos que lo leen como dato (holograma, plano), no en
el de vitrina.

## Lo que sí hace hoy

- **El Panel: cuánto entró, cuánto salió y cuánto quedó** (25-dic-2026, fase 4 de `PLAN-NEGOCIO.md`; publicado el 26-dic). Es la
  quinta pestaña (`tablero.html?p=panel`), donde estaba Indicadores; el enlace viejo (`?p=indicadores`) la abre. Arriba se escoge
  «Esta semana», el mes en curso o el mes pasado, cada uno con su nombre; abre en el mes en curso. Debajo, lo que entró, lo que salió y
  lo que quedó: en verde, «Ganancia de noviembre: lo que te quedó» y «De cada $ 100 que entraron te quedaron $ 25»; en naranja, «salió
  más de lo que entró» y cuánto falta para quedar a ras. Si el período no ha terminado dice «hasta hoy», y cuánto falta por pagar
  en él, que todavía no está restado.
- **Qué cuenta el Panel y qué no.** **Entró**: el cobro de los carros que se entregaron en el período. **Salió**: los $ 90.000 de cada
  pieza que quedó terminada en él, tenga o no tenga pintor puesto, más los gastos que se **pagaron** en él (insumos, arriendo, servicios
  y otros); un recibo sin pagar no ha salido de la caja, y se avisa aparte. **No cuenta** lo que en mecánica se le dijo al cliente (no es
  plata cobrada) ni lo que le toca al mecánico, que la app no sabe: si en el período se entregaron carros con mecánica, lo dice. Dice
  también, siempre a la vista, que es control interno y no contabilidad ni factura electrónica. El Panel no guarda nada: todo sale de lo
  que ya está en el teléfono, así que la base sigue en la versión 3 y la copia de seguridad no cambió.
- **El Panel, semana por semana.** Las últimas ocho, con dos barras cada una: lo que entró (cian) y lo que salió (gris). Tocar una dice
  abajo cuánto entró, cuánto salió y cuánto quedó o faltó, y si faltó solo por el arriendo, lo dice («porque se pagó el arriendo de
  Local 1»). «Ver las semanas en números» abre la misma cuenta en una tabla. El eje se acomoda al taller (en millones o en miles), las
  barras miden lo que valen, una semana en cero no dibuja nada, y lo que hubo se alcanza a ver aunque sea poquito.
- **El Panel, el resto.** **En qué se fue la plata**: pago a pintores y latoneros, insumos, arriendo y servicios, cada uno con su
  tajada, y en cero dice «nada anotado». **Trabajos**: los hechos en el período, los que están en curso y los pendientes. **Para estar
  pendiente**, y cada renglón lleva a donde se arregla: lo que falta por cobrar de los carros que siguen en el taller, los carros a los
  que les falta la entrega y el cobro, los entregados sin su cobro anotado, los pagos vencidos o por vencer, los gastos sin recibo y las
  piezas terminadas sin pintor.
- **La plata de un carro entra al Panel cuando se le anota el cobro y se marca entregado**, y las dos cosas se hacen en un solo sitio: el
  botón de arriba a la derecha de la página del 3D. La pantalla de la mecánica todavía no tiene dónde, así que un taller que solo hace
  mecánica veía «Entró $ 0» y «no hay nada pendiente». Desde el 25-dic-2026 el Panel avisa los carros **terminados** y los de **solo
  mecánica** que siguen sin entregar y sin cobro, dice el camino, y si es uno solo lo abre. Que un carro de mecánica ya esté listo la app
  no lo sabe: por eso el aviso dice «cuando lo entregues». Poder cobrar y entregar desde la mecánica está pendiente; cuando se pueda, se
  cambia este texto (`paraEstarPendiente`, en `js/plata.js`).
- **El Panel: cómo se probó** (25-dic-2026). (1) `pruebas/plata.test.js` (20 pruebas): las cuentas; con la demostración cargada el
  5-dic-2026, noviembre da las del plan ($ 21.300.000 − $ 15.870.000 = $ 5.430.000). (2) `pruebas/panel-pantalla.test.js` (17 pruebas):
  la pantalla entera sobre `tablero.html` de verdad, con lo del taller y lo de la demostración sin sumarse nunca. (3) La app de verdad en
  Edge sin ventana (`pruebas/datos-externos/panel/`, fuera de git): `recorrido.mjs` (98 comprobaciones) carga la demostración, toca todo y
  mide de 320 a 1.920 px, con un taller vacío, uno de un solo carro y uno de más de cien millones al mes; `angosto.mjs`, los celulares
  angostos; `solo-mecanica.mjs`, el camino del aviso hasta la entrega de un carro que solo lleva mecánica; y `salto.mjs`, el teléfono que
  tenía la versión de antes: se actualiza, conserva todo y abre el Panel sin internet. (4) Todas las fechas de 101 días seguidos a seis
  horas distintas, por los comienzos de mes, los lunes y los domingos. **No se ha mirado en un iPhone ni en un Android de verdad.**
- **La copia de seguridad** (25-dic-2026, de la fase 5 de `PLAN-NEGOCIO.md`; publicada el 26-dic). Sin ella, si se pierde el
  teléfono se pierde todo. Abajo en Trabajos está siempre la fila **«Copia de seguridad»**, que dice de cuándo es la última. Arriba
  sale además una franja de raya naranja cuando ya toca: a los 2 días de tener algo anotado si nunca se ha guardado una, y desde ahí
  cada 7 días, solo si algo cambió. Dice qué se perdería («Si se pierde este teléfono, se pierde lo de 1 carro y 1 gasto»). Las dos
  abren `copia.html`.
- **Guardarla son dos toques.** «Hacer la copia» arma un archivo, `Cabina 25-dic-2026.zip`, y lo vuelve a abrir para revisar que
  quedó bien; «Guardarla» lo saca de la app. En el iPhone se abre el menú de compartir («Guardar en Archivos», iCloud Drive); en
  Android y en el computador, con Chrome o Edge al día, la ventana de guardar (Drive, una memoria USB); en los demás baja a
  Descargas, y la pantalla avisa en naranja que falta sacarla de ese aparato. La app no puede ver dónde quedó el archivo, así que no
  lo afirma: pide mirar una vez.
- **Qué entra en la copia:** los carros con sus piezas, su mecánica, sus fotos y su escaneo 3D; los empleados; los gastos con la foto
  de su recibo; los locales; el nombre del taller, y el carro sin placa que esté a medias. **Qué no:** la demostración (la pantalla lo
  dice), y lo que la app vuelve a bajar sola (los modelos 3D de catálogo y el reconocedor de fotos). No pasa por ningún servidor: lo
  arma el teléfono. Es un ZIP corriente, que en un computador se abre con dos toques; adentro van las fotos, una carpeta por placa.
  Trae las placas y la plata del taller, sin clave: la pantalla dice que no se mande a un grupo.
- **Recuperarla es juntar, nunca borrar.** «Buscar el archivo» lo revisa entero (cada foto contra su suma de control) y, antes de
  escribir nada, dice de cuándo es, cuántos carros, fotos, gastos, recibos, locales y empleados trae, y qué va a pasar: lo que falta
  entra, un carro que está en los dos lados se queda con la versión que se tocó de última, y lo demás que ya está en el teléfono no
  se toca. Un carro que se borró a propósito vuelve si la copia lo trae. Meter dos veces la misma no repite nada («Ya está todo
  aquí»). Un archivo dañado, cortado, de otra cosa o de una versión más nueva de la app se rechaza y dice por qué. Es todo o nada: si
  falla a la mitad, el teléfono queda como estaba.
- **La copia: cómo se probó** (25-dic-2026). (1) 74 pruebas en Node, sobre la base y el ZIP de verdad: ida y vuelta con cada
  foto byte por byte, archivos dañados, fallas a la mitad, y la pantalla entera sobre la página de verdad. (2) La app de verdad en
  Edge sin ventana, con toques de verdad y un archivo descargado de verdad: hacerla, vaciar el teléfono, volverla a meter y comparar
  cada foto por su huella SHA-256, como iPhone, como Android y en un computador, de 320 a 1.920 px de ancho; **de una dirección web a
  otra**; y sin internet. (3) Con 300 fotos y 3 escaneos (104 MB), en este PC: 2,2 segundos hacerla, 1,8 revisarla y 4,8 volverla a
  meter. **No se ha probado en un iPhone ni en un Android de verdad**: ahí el menú de compartir y la ventana de guardar estaban de
  mentira, y no se sabe hasta qué tamaño aguanta un iPhone. A unas 50 fotos por semana son unos 11 MB por semana. Y **una duda sin
  resolver**: una vez, con el PC al tope, «Hacer la copia» no terminó en 60 segundos en el Edge de prueba; se repitió 63 veces (con
  el navegador nuevo, con el PC al tope y con el procesador frenado) y no volvió a pasar. Si alguien lo ve en un celular, es esto.
- **Mecánica: decir hablando qué se le va a hacer al carro** (25-dic-2026, parte 1). La ficha de «Nuevo carro
  con foto» tiene ahora dos pasos: qué carro es («Seguir») y **«¿Qué se le va a hacer?»**, con «Mecánica» y «Latonería y
  pintura». El carro se crea al escoger, no antes. Latonería y pintura abre el 3D de siempre. Mecánica abre
  `mecanica.html`: una caja grande y un micrófono. **En Android y en el computador el micrófono es de la página; en el
  iPhone, el del teclado** (ver «Trampas conocidas»), y la pantalla dice cuál es. Dice también que la voz pasa por Google o
  Apple, que pide internet, y que ahí no se dicten el nombre ni el celular del cliente.
- **«Esto entendí»: la app no adivina.** De lo dictado saca el trabajo (qué se le hace a qué pieza, de adelante o de atrás,
  de qué lado), el valor, la mano de obra, los repuestos, el abono, para cuándo y la garantía, cada cosa en su tarjeta con
  un lápiz para corregirla. Entiende el habla del taller («croche», «bandas», «exhosto», «dos ochenta», «para las cinco»)
  con reglas y una lista de piezas, sin inteligencia artificial y sin mandar nada a ninguna parte. Lo que queda en duda lo
  pregunta («Dijiste «dos ochenta»: ¿son $ 280.000?»), lo que no conoce lo dice y lo deja buscar o anotar con sus palabras,
  y **no se guarda mientras falte una respuesta**. Lo ya guardado se corrige y queda de una vez.
- **La pieza, sin desarmar el carro.** Guardado el trabajo, el carro sale en 3D, se vuelve de vidrio azul y la pieza queda
  encendida en su sitio, con su nombre. Tocarla (o «Ver la pieza sola») la trae cerca para girarla; en las que se entienden
  mejor acompañadas hay además «Con el disco», «Con la campana»… Sirve con los tres carros que la app tiene de verdad y, en
  los demás, con la carrocería de referencia. Las piezas las dibuja el código y son **de referencia**: la pantalla lo dice
  siempre. De las que no hay 3D dice «Todavía no tengo en 3D: …».
- **El video de la reparación.** Uno por tipo de trabajo, hecho una sola vez con las mismas piezas; por ahora existe el de
  **cambiar las pastillas de adelante** (38 segundos, con voz, 5,7 MB). El botón dice cuánto dura y cuánto pesa antes de
  bajarlo. Mientras nadie lo revise dice «Es una muestra. Falta que un mecánico la revise. Mientras tanto, no se la muestres
  a un cliente».
- **En Trabajos se ve lo de mecánica** en la fila del carro: el trabajo, cuánto vale y «para hoy, 5:00 p. m.». El 3D de
  latonería tiene abajo la puerta a la mecánica del mismo carro («¿También lleva mecánica? Dilo hablando»), y al revés. El
  valor de mecánica no entra en el Panel ni en la nómina: los $ 90.000 son de la pieza pintada, y cuánto gana un
  mecánico no se ha decidido.
- **Sin internet:** basta abrir la mecánica una vez con señal. Después entiende lo dictado (escrito, o con el micrófono del
  teclado si el teléfono lo hace sin señal), muestra el carro por dentro y la pieza sola; el carro de verdad sale si su
  modelo ya se había bajado. El video siempre pide internet, y lo dice.
- **La mecánica: cómo se probó** (25-dic-2026). (1) 230 pruebas en Node: lo que entiende, lo que pregunta, el registro, la
  página entera sobre un navegador de mentira y cada pieza 3D en su sitio. (2) La app de verdad en Edge sin ventana, con
  toques de verdad: el recorrido desde la foto hasta volver a Trabajos, como iPhone, como Android y en un computador;
  tamaños de 320 a 1440 px de ancho; sin internet, con el service worker de verdad; y dos teléfonos con versiones de
  antes, la de esa mañana y la del 4-dic (base en la versión 2), que reciben esta de un salto y conservan carros, piezas, fotos,
  empleados, lo cobrado y los gastos. **No se ha probado en ningún celular de verdad, ni con un
  reconocedor de voz de verdad, ni con un mecánico.** Lo que entiende se midió con voces de computador.
- **Gastos: lo que se compra cada día, con la foto del recibo** (5-dic-2026, fase 3 de `PLAN-NEGOCIO.md`; `gastos.html`).
  La mitad «Insumos» es de quien compra. **«＋ Anotar gasto»** abre una hoja que pregunta qué se compró (Pintura, Barniz,
  Thinner, Lija, Masilla, Cinta, Pulimento u «Otro», que pide el nombre), un detalle opcional («base gris, 1 galón»),
  cuánto costó (se escribe «290000» y se lee «290.000»: con los puntos se ve si sobra un cero), cuándo, para cuál local,
  para cuál carro si fue para uno solo (la lista ofrece los carros que están en el taller) y **la foto del recibo**,
  tomada con la cámara o escogida de la galería. Se puede guardar sin foto y ponerla después: hasta entonces la fila
  dice «falta el recibo», en naranja. Las compras salen **por semana** (de lunes a domingo, como la nómina) con su
  total: abiertas esta semana y la pasada; las demás, cerradas con su cifra a la vista. Mientras la pantalla siga
  abierta, la app respeta las que la persona abrió o cerró, y al guardar una compra abre su semana. Arriba, filtros
  por local y **«Sin recibo»** (con cuántas son), que solo salen cuando hay qué filtrar. Tocar una
  compra la abre para corregirla, ver la foto en grande o borrarla (pregunta antes, y dice que la foto se va con ella).
  Una compra no puede tener fecha de mañana.
- **El arriendo de cada local, con el recibo de cada mes** (5-dic-2026). La otra mitad, «Arriendo y servicios», es lo
  fijo. Cada local es una tarjeta con su nombre y para qué es («Local 2 · Pintura y cabina»), lo que paga, qué día, y
  cómo va **este mes**: «Diciembre: pagado · El jue 3-dic · recibo guardado» (con «Ver recibo»), «Diciembre: falta
  pagarlo · Vence el jue 10-dic · faltan 5 días» o «está vencido». El botón **«Marcar pagado y guardar el recibo»** abre
  la hoja con lo que el local paga y la fecha de hoy ya puestos: solo falta la foto del recibo o el pantallazo de la
  transferencia. Debajo van los tres meses anteriores, cada uno «pagado» o «sin pago»; tocarlos abre ese pago o deja
  anotarlo. Un mes de antes de que el local estuviera en la app no sale como deuda (no se sabe si se pagó), y un local
  creado después de su día de pago dice «falta anotarlo», no «está vencido». Los locales se agregan y se corrigen ahí
  mismo («＋ Agregar local»: nombre, para qué es, arriendo al mes y día de pago; un local propio deja el arriendo vacío
  y no debe nada). Quitar un local que ya tiene gastos anotados no lo borra: se deja de usar, y sus gastos lo siguen
  nombrando.
- **Servicios: luz, agua, internet, gas u otro** (5-dic-2026). Van mes por mes. Un servicio se puede anotar **antes de
  pagarlo** (llegó el recibo): queda con el día en que vence, «Vence el mar 15-dic · faltan 10 días», y va de primero
  en su mes. Al marcar «Ya se pagó» la fecha pasa a ser la de hoy, y lo pagado no puede ser de mañana. El botón
  «Arriendo y servicios» lleva en un círculo naranja **cuántas cosas esperan pago** (arriendos del mes sin pagar y
  servicios sin pagar), para que se vea estando en Insumos.
- **Lo del taller y lo de la demostración tampoco se suman en Gastos** (5-dic-2026). La demostración trae dos locales
  y los gastos de ocho semanas (cargada el 5-dic-2026: 79 gastos entre compras, arriendos y servicios, 77 de ellos con
  un recibo **dibujado** que dice «RECIBO DE DEMOSTRACIÓN · Inventado: no es un documento de verdad»). Cargada en la
  semana del 30-nov-2026 da las cifras del plan: en noviembre, $ 3.460.000 en insumos, $ 3.200.000 de arriendo y
  $ 660.000 en servicios; en la semana en curso, 7 compras por $ 961.000, una sin recibo; el Local 1 pagado el 3-dic y
  el Local 2 por vencer el 10. Se carga, se quita y se pone al día junto con los carros y los empleados, y las
  preguntas de «quitar» y de «poner al día» lo dicen. Gastos usa el mismo interruptor «Del taller · Demostración» del
  tablero, con la misma memoria. **Un gasto es de donde se anota**: mirando la demostración es de práctica (se va con
  ella), y la hoja lo dice antes de guardar y trae la casilla «Anotarlo en lo del taller, de verdad»; al marcarla dejan
  de ofrecerse los locales y los carros inventados, y al guardar la pantalla pasa a «Del taller» y avisa por qué. El
  pago del arriendo de un local es de donde sea el local. A una demostración cargada antes de la fase 3 se le ofrece
  «Cargar los gastos de demostración», sin tocar lo que ya tenía.
- **Las pestañas son Trabajos · Gastos · Empleados · Historial · Panel** (5-dic-2026; Panel, desde el 25-dic). «Vehículos» dejó de ser
  pestaña porque seis no caben en un celular de 320 px: es el botón **«Modelos en 3D»** de Trabajos, al lado de «Nuevo
  carro con foto», y abre la misma pantalla de antes (`tablero.html?p=vehiculos`), que ahora se titula así. «Panel»
  llegó con la fase 4, en el lugar de Indicadores.
- **Gastos dice lo que es y lo que no**: «Es el control interno del taller: no es contabilidad ni factura electrónica
  (DIAN). Los gastos y las fotos de los recibos se guardan solo en este teléfono.» Va en la página, siempre a la vista,
  no en una hoja que haya que abrir. Gastos no calcula ganancias ni descuenta nada: eso es el Panel.
- **Gastos: cómo se probó** (5-dic-2026). Tres capas. (1) `pruebas/gastos.test.js` (23 pruebas): el modelo, la base de
  verdad sobre `fake-indexeddb` (incluida **la subida de la versión 2 a la 3 sin perder carros, fotos ni empleados**),
  las cuentas por semana y por mes y la demostración con las cifras del plan, en cualquier día del mes. (2)
  `pruebas/gastos-pantalla.test.js` (12 pruebas): la pantalla entera, con el módulo de verdad corriendo sobre
  `gastos.html` leída del disco (`pruebas/dom-de-mentira.js`, un navegador de mentira que no deja «tocar» lo que una
  persona no podría tocar) y el reloj parado en el 5-dic-2026. (3) La app de verdad en Edge sin ventana, con clics de
  verdad y una foto escogida de verdad (`pruebas/datos-externos/fase3-gastos/capturar.mjs app | medir | hojas`, fuera
  de git): de 320 a 412 px ningún texto se corta ni se monta, las cinco pestañas caben en un renglón, y la foto del
  recibo se reduce, se guarda y se vuelve a ver. **No se ha mirado en un iPhone ni en un Android de verdad.**
- **Trabajos en tres grupos** (5-dic-2026, fase 2 de `PLAN-NEGOCIO.md`). La lista ya no trae todos los carros juntos:
  tres botones, **Pendientes · En curso · Hechos**, cada uno con su número, y debajo solo los carros de ese grupo
  (`js/trabajos.js`, puro). Pendiente es el carro al que nadie le ha empezado nada; en curso, el que tiene alguna pieza
  en proceso o terminada y sigue en el taller; hecho, el entregado. Pendientes y En curso van del que más lleva
  esperando al más nuevo; Hechos, del último entregado hacia atrás, y solo los de esta semana y las cuatro anteriores:
  de los más viejos dice cuántos son y enlaza a Historial. Al abrir la pantalla sale el grupo del carro que se tocó de
  último (si se acaba de entregar uno, Hechos); al volver del 3D sin haber cambiado nada, el grupo que se estaba mirando
  (`sessionStorage`, clave `taller-pintura:grupo`, con una huella de la lista para saber si algo cambió). Un grupo vacío
  lo dice («Ningún carro espera turno.»). Un carro con todo terminado que sigue en el taller dice «todo terminado,
  falta entregarlo».
- **Quién pinta cada carro, en la lista** (5-dic-2026). Debajo de las cuentas de piezas: «Latonería: Andrés (2) · Pinta:
  Carlos (2)», con las piezas de cada uno; en un carro entregado, «Pintó» o «Pintaron». Van los nombres de pila, y el
  nombre entero solo si en ese carro hay dos que se llaman igual. **En naranja, «2 piezas sin pintor»**: piezas que
  nadie tiene asignadas; solo sale si el carro sigue en el taller y hay a quién asignarlas (algún empleado activo). La
  fecha de la fila es **cuándo entró** el carro («entró el lun 30 nov», «entró ayer») y no su último toque, que no decía
  cuál lleva más tiempo esperando; en uno entregado, cuándo se entregó.
- **La fila cabe en un celular de 320** (5-dic-2026). La foto a la izquierda y, a su derecha, la placa, la fecha y la
  marca; las cuentas, quién pinta, la plata y «3D de verdad» van por debajo, a todo el ancho. Antes la fecha iba al lado
  de la placa: en un celular angosto se salía de la tarjeta y cada cuenta caía en un renglón aparte. Es la misma fila en
  Trabajos y en Historial. Medido de 320 a 412 px, en los tres grupos.
- **Un taller de demostración completo** (5-dic-2026). «Cargar demostración» mete **34 carros de las últimas ocho
  semanas y 5 empleados** (`js/demo-taller.js`): 26 entregados, 5 en curso y 3 pendientes, con el pintor o el latonero
  de cada pieza, de siete marcas y las cuatro carrocerías; 15 salen en 3D de verdad (Captiva, Logan II y Spark GT) y 19
  con la carrocería de referencia. Los empleados: Carlos Pérez y Yeison Rojas (pintores), Andrés Mora y Wilmer Díaz
  (latoneros) y Luisa Gómez (asistente). Las fechas son relativas al día en que se carga, y las cuentas no dependen de
  qué día de la semana sea: las ocho semanas del Panel traen carros entregados y plata (4,6 · 5,9 · 4,1 · 5,2 ·
  4,4 · 6,3 · 5,4 millones y los 2,9 de la semana en curso), y cargada entre el 3 y el 6-dic-2026, noviembre da
  14 carros y $ 21.300.000, las cifras de los bocetos del plan (otro día da otras: las fechas se corren con ella). Los 5 en
  curso traen escrito lo que se va a cobrar (desde el 25-dic, para el «Por cobrar» del Panel). A propósito trae tres
  carros con piezas sin pintor, para que se vea el aviso. Todo es inventado, va marcado «demo» y se quita en bloque.
- **La demostración no se suma con lo del taller** (5-dic-2026). Empleados, Historial, Gastos y el Panel muestran los números
  de lo real o los de la demostración, nunca juntos (`numerosDeQuien`, en `js/demo.js`). Con solo la demostración, una
  nota de raya partida lo dice: «Estos números son de la demostración: carros, empleados y gastos inventados.» Con las dos
  cosas, un interruptor **Del taller · Demostración** arriba de las tres pestañas: arranca en «Del taller» y la elección
  dura la visita (`sessionStorage`, clave `taller-pintura:vista`). Cargar la demostración desde el tablero lo pasa a
  «Demostración»; quitarla, o agregar un empleado de verdad, a «Del taller». Trabajos sí lista los dos juntos, cada
  carro de demostración con su insignia «demo»: ahí no hay sumas.
- **Poner la demostración al día** (5-dic-2026). Una demostración cargada otra semana (sus fechas ya no son de esta), o
  la de una versión anterior de la app (8 carros y 3 empleados), se ofrece poner al día: se quita y se carga de nuevo
  con las fechas de hoy, después de preguntar, porque lo que se haya marcado en esos carros se pierde. Lo real no se
  toca. El carro de muestra que crea «Ver en 3D» (DEM006, DEM007 o DEM008), si nadie lo tocó, recibe sus piezas y sus
  pintores al cargar el resto, también el que venía de la versión publicada; el que alguien tocó se deja como está.
- **El letrero con el nombre del taller** (5-dic-2026). La barra de arriba de Trabajos y del
  tablero es un letrero: el nombre del taller en blanco, grueso e inclinado, la línea cian, y
  debajo «Latonería y pintura · con Cabina» (si el nombre ya dice «latonería» o «pintura», solo
  «Con Cabina»: un letrero no repite). Tocarlo abre una ficha para escribir el nombre, hasta 40
  letras; vacío, vuelve a decir «Cabina» con «Toca para poner el nombre del taller». **El nombre
  se guarda solo en ese teléfono** (`localStorage`, clave `taller-pintura:taller`): no está en el
  código, no se publica y no va en el texto de WhatsApp, que termina en «Enviado desde Cabina».
  Un nombre largo se achica en cuatro tallas (22, 19, 16 y 14 px) hasta caber, midiendo el texto;
  si ni con la más chica cabe, termina en puntos (pasa con más de unas 35 letras en un celular de
  320 a 360 px; «Latonería y Pintura El Diamante», 31 letras, cabe entero en uno de 320). Si el
  navegador no deja guardar (una ventana privada), la ficha lo dice y el letrero no cambia. El
  visor no lleva letrero: su barra es para la placa y los datos del carro, y vuelve con
  «‹ Trabajos».
- **Los colores de la fachada** (5-dic-2026). El acento es cian (`--acento`); el naranja, el
  amarillo y el verde quedaron solo para el estado de la pieza (antes el botón principal era del
  mismo naranja de «pendiente»). El fondo del 3D y el piso son el carbón de la pared, sin el tinte
  azul de antes. El icono: el mismo carro, blanco sobre negro, con la gota y la línea en cian.
- Dibuja un sedán genérico con **17 piezas pintables**, cada una con su
  nombre del gremio: capó, techo, baúl, bómper delantero y trasero,
  guardafangos delanteros, puertas delanteras y traseras, costados traseros,
  estribos y espejos (izquierdo = lado del conductor).
- Se gira con un dedo y se acerca con dos. Cinco botones (Frente, Izquierdo,
  Derecho, Atrás, Arriba) llevan la cámara al sitio sin tener que girar.
- Un toque sobre una pieza la marca: se tiñe de naranja, con un brillo leve,
  y aparece en la lista de abajo. Otro toque (o la × de la lista) la desmarca,
  **solo si sigue pendiente y sin pintor**. Si ya está en proceso, terminada o
  tiene pintor, el toque abre su menú junto al dedo (con el nombre de la pieza
  arriba), y «Desmarcar…», al final del menú, o la × preguntan antes diciendo
  la plata: «¿Desmarcar Capó? Está terminada: salen $ 90.000 de la nómina de
  Carlos, semana del 9 nov al 15 nov. No se puede deshacer.» Sin terminar dice
  que no sale plata, pero que se pierden su estado y su pintor. Hasta el
  9-nov-2026 un toque de más la borraba sin preguntar, y si estaba terminada
  sus 90.000 se iban de la nómina (decisión de Joan del 9-nov: menú, no
  pregunta directa, para poder cambiarle también el estado desde el carro).
- **Nuevo carro con foto** (en el Garaje): una foto del carro y la app, en
  el teléfono y sin servidor, saca el color de la pintura (siempre acierta,
  salvo luz muy rara), y propone el tipo de carrocería y seis carros
  parecidos del catálogo (CLIP, un modelo de OpenAI que corre en el
  navegador, comparando contra las 89 familias de carros más comunes:
  acierta la carrocería 6 o 7 de 9 veces y el modelo 3 o 4 de 9 de primera,
  4 o 5 de 9 entre las tres primeras, medido con nueve fotos reales en el PC
  y en el navegador; desde el frente un sedán y un hatchback son iguales). La
  persona confirma con un toque, escribe la placa y abre el 3D. La primera
  vez descarga 89 MB (el reconocedor); después funciona sin internet.
- **La marca por el logo** (15-oct, tarde): la foto se muestra entera y la
  persona **toca el emblema**; la app recorta alrededor del toque a tres
  tamaños y CLIP compara los recortes con los 70 logos del catálogo
  (frases que describen la forma: "gold bowtie", "silver diamond"). Medido
  con diez fotos reales: la marca correcta sale de primera en 8 de 10, y en
  7 de 10 con ventaja suficiente para ponerla sola (en la otra, un Tucson al
  12 %, la app pregunta); Nissan y Kia al 70-90 %, Chevrolet, Renault y
  Mazda al 20-30 % pero con ventaja clara; falla un Logan con el rombo en
  sombra y un Onix de lado. Si gana con claridad, la marca queda puesta
  ("Marca por el logo: Chevrolet") y abajo solo salen
  **las líneas de esa marca** (las familias de Chevrolet ordenadas por lo
  que se parecen a la foto, con empujón a la carrocería que votó la foto);
  si no, la app lo dice y ofrece las tres marcas más probables para tocar
  una, o tocar el logo más de cerca. "Otra marca" quita el filtro. Sin
  toque, barrer la foto a ciegas acertaba 4 de 10: por eso se pide el toque
  (un segundo de la persona, no treinta del teléfono).
  **La marca va primero y la foto entera no la afirma** (16-oct): Joan vio
  en el celular "parece Hyundai" con el corbatín a la vista y la app quedó
  como equivocada; la marca por la foto entera se equivoca seguido y ya no
  se muestra ni se proponen líneas hasta saber la marca. Antes del toque, la
  ficha ofrece las diez marcas que más ruedan en Colombia para tocar una, y
  el botón **"Foto del logo de cerca"** abre la cámara para fotografiar el
  emblema: la foto entera y dos recortes del centro van al reconocedor; es
  el camino más seguro porque el logo llena la imagen y no depende de dónde
  cayó el dedo. Medido con `herramientas/medir-logo-variantes.mjs`: el toque
  aguanta un dedo corrido un 3 % del ancho y la foto reducida a 1000 px
  (8 de 10 igual, ningún "seguro" equivocado); buscar alrededor del toque o
  quedarse con el recorte más seguro no mejora y lo segundo produce
  "seguros" equivocados, así que el algoritmo se quedó como estaba. La foto
  en la ficha pasó de 220 a 300 px de alto para que el dedo caiga mejor.
- **La placa se lee de la foto, y el logo se busca solo encima de ella**
  (16-oct, noche; Joan pidió más certeza con UNA foto y que no le pidieran
  la placa que se ve). La placa colombiana es amarilla: `js/placa-foto.js`
  la encuentra por color sin ninguna IA (máscara de amarillo, cierre
  morfológico para que las letras no la partan, y una regla que la separa
  de rayas y números pintados en el piso: las letras son huecos encerrados
  por amarillo; un "243" pintado en el parqueadero de Joan engañaba todo
  lo demás), saca sus cuatro esquinas y la **endereza** con una homografía
  a 660 × 320. Con eso: (1) el **emblema va encima de la placa**, así que
  el reconocedor recorta esa zona (hasta 15 puntos, unas 10 pasadas de
  CLIP: 1 s en el PC, unos 5 en el teléfono) y pone la marca sin que nadie
  toque nada, con el anillo donde lo encontró; en la foto de la Captiva da
  Chevrolet al 40 % y segura. Sin placa a la vista, o si encima de la placa
  el logo no se ve claro, la app barre la foto entera (ver el punto
  siguiente). (2) La placa enderezada se lee con
  **fast-plate-ocr** (`js/vendor/placa/cct_xs_v2_global.onnx`, MIT, 3,3
  MB, de Ankandrew; corre con el mismo ONNX Runtime del reconocedor): con
  60 placas colombianas de ejemplo lee bien 56 (las que falla cambian una
  letra: 6 por 8, M por W), en 8 ms cada una en el PC. La de la Captiva,
  de tres cuartos a 30°, la lee JRK248 (la X en ángulo le parece K; a
  Tesseract también). Por eso el campo se llena con lo leído y una nota
  dice "Placa leída de la foto: revísala"; lo que la persona escriba manda.
  Tesseract.js se probó y se descartó (23 MB en la carpeta y peor). Los
  **prototipos de imagen** para CLIP (el vector promedio de fotos reales
  del emblema, del dataset CC BY de General Blockchain, 34 marcas) también
  se midieron y NO ayudan: subían la probabilidad media pero bajaban los
  aciertos de 8 a 5-6 de 10 (los óvalos cromados atraen recortes ajenos);
  quedan apagados con la herramienta y el resultado anotados.
  **Medido con 36 fotos libres de carros en Colombia** (Wikimedia Commons,
  `herramientas/medir-cadena.mjs`; frentes y traseras de Fiat, Renault,
  Kia, Volkswagen, Toyota, Honda, Audi, BYD, Chery, Citroën, Chevrolet):
  la placa se encuentra en 24, todas de verdad (las otras 12 no tienen
  placa a la vista o la tienen tapada; las hojas al sol que al principio
  pasaban por placa las sacan dos reglas: nada en el 12 % de arriba de la
  foto, nada con más de la mitad oscura); de esas 24, la marca sale sola
  de primera en 16, con 13 "seguras" acertadas y 1 "segura" equivocada (un
  Kwid por detrás como Kia); la placa sale con formato en 22 (KXS776 del
  Fiat Pulse y FBP129 de un Audi, correctas a ojo). Lo que más subió los aciertos
  (de 12 a 16) fue describir los logos NUEVOS de Renault (2021, dos
  chevrones) y Kia (2021, letras sin óvalo): con solo el logo viejo, un
  Kwid salía Chevrolet y un K3 Volkswagen. Buscar en más filas o refinar
  las tres mejores posiciones no mejoró. Los frentes de Kia siguen fallando
  (el logo nuevo, plano y negro sobre negro, CLIP no lo ve): ahí la persona
  toca el logo o elige Kia entre las diez marcas.
- **La marca sola aunque no haya placa** (17-oct; Joan: "tomé la foto pero
  sigue sin reconocer el vehículo"). Sin placa amarilla a la vista (foto de
  lado, placa tapada, carro sin placa) o con el logo encima de la placa
  dudoso, la app **barre la foto**: 70 recortes en rejilla (del 16 % del
  lado mayor, cada 9 %, en la franja del 30 al 80 % del alto) y mira de
  cerca, a las tres escalas del toque, los 3 que más parecen un logo: 76
  pasadas de CLIP (la escala del medio repite el recorte de la rejilla y no
  se paga dos veces). El 15-oct barrer a ciegas acertaba 4 de 10 y se
  descartó; lo que lo hizo servir son las **frases de fondo** (parrilla,
  faro, placa, chapa, llanta, vidrio, pared, letras del modelo, borroso:
  `FRASES_FONDO` en `js/logo.js`) que compiten con los 70 logos: sin
  ellas, el recorte que "más parecía un logo" era a menudo una llanta que
  se llevaba un 20 % de "BMW". Y la marca del barrido solo queda
  **segura** si sale primera en al menos 2 de los 3 puntos mirados de
  cerca: un emblema de verdad se ve desde recortes vecinos, una textura que
  engaña sale en uno solo (el Onix de lado salía Daihatsu al 36 %). La
  persona ve el anillo donde la app encontró el logo, el avance ("Buscando
  el logo en la foto (12 de 79)…") y puede tocar el logo o elegir marca en
  cualquier momento: eso corta el barrido y lo suyo manda. **Medido con
  46 fotos** (las 10 de antes y 36 de Commons; `herramientas/medir-cadena.mjs`
  repite paso por paso lo que hace el teléfono):

  | Una sola foto, sin tocar nada | Marca bien | Segura y bien | Segura y mal |
  |---|---|---|---|
  | Hasta el 16-oct (solo encima de la placa) | 17 | 14 | 1 |
  | Desde el 17-oct (placa + barrido) | 29 | 23 | 1 |

  La segura equivocada es el Renault Kwid por detrás (sale Kia: su logo
  nuevo de 2021 se parece). Fallan todavía los BYD, los Kia de frente y
  las fotos sin emblema a la vista. Antes de la revisión daba 30, 23 y 2:
  el prior de presencia inflaba el "fondo" de los recortes de marcas poco
  comunes, y al corregirlo el Kwid de frente dejó de salir "Chevrolet
  seguro" (y se perdió un Prado al 7 % que nunca fue seguro). Con las
  fotos reducidas a 1280 px, como llegan reenviadas por WhatsApp
  (`--reducir=1280`), la cadena casi no pierde: 28, 23 y 2. Pero una foto
  suelta sí puede: el Fiat Pulse de frente da Fiat seguro a 1920 px y nada
  claro a 1280 (el logo encima de la placa queda muy chico); mejor la foto
  tomada desde la app, que llega entera. Cuánto
  cuesta: en el PC el barrido tarda 11-12 s con 4 hilos; en un teléfono se
  estima entre 30 s y un minuto (**sin medir todavía en el celular de
  Joan**). Se midieron también rejillas más baratas (franja del 35 al 75 %,
  paso del 10 %, recortes del 20 % cada 12 %): todas pierden entre 4 y 10
  aciertos.
- **El motor con varios hilos** (17-oct): el service worker sirve las
  páginas y los scripts de los workers con las cabeceras de aislamiento de
  origen (COOP/COEP) que GitHub Pages no manda, y con eso ONNX Runtime usa
  hasta 4 hilos en vez de uno. Probado en el panel con
  `http://127.0.0.1:8310/como-github/garaje.html`, que el servidor local
  sirve como GitHub Pages (bajo una carpeta y sin cabeceras): la primera
  visita sin aislamiento, la segunda aislada solo por el service worker,
  los 3 workers del motor arriba y el barrido de la Frontier dando Nissan
  al 63 %. En el PC
  la búsqueda del logo encima de la placa de la Captiva bajó de 5,8 s a
  1,3 s. La primera visita va sin aislamiento (un hilo: el service worker
  aún no sirve la página); en iPhone siempre un hilo (Safari ha fallado con
  la memoria compartida de ONNX); y si el motor con hilos falla en un
  teléfono (después de bajar el modelo entero: antes es la red), la app lo
  anota una semana y en ese tiempo usa uno solo.
- **La placa con tres pasadas** (17-oct): si el amarillo normal no
  encuentra nada, se prueba el amarillo "en sombra" (más oscuro y menos
  saturado, para bajo techo o contraluz, exigiendo letras oscuras y altura
  de bómper) y luego todo a 960 px buscando solo placas chicas (carro
  lejos). En las 46 fotos estas pasadas no encontraron ninguna placa nueva:
  al principio solo encontraban llantas, carretera y hojas pegadas al borde
  de la foto, y se cerraron hasta no dar ni un falso (una mancha pegada al
  borde izquierdo o derecho ya no es placa). Quedan porque las fotos de
  Commons son de día y al aire libre; las del taller, bajo techo, son las
  que pueden necesitarlas. **Sin medir con fotos del taller.**
- **"Qué vio la app en la foto"** (17-oct): un desplegable al final de la
  ficha con cada paso y su segundo: la foto y el teléfono, la versión de
  la app que de verdad está corriendo (se la pregunta al service worker),
  los hilos del motor, dónde vio la placa y con qué pasada, qué logo vio
  encima de la placa y barriendo (las tres marcas con su porcentaje y si
  quedó segura), la placa leída cruda y corregida, y cualquier error. El
  botón **Copiar el detalle** lo deja listo para pegarlo en el chat: cuando
  la app no reconozca un carro, eso dice qué paso falló.
- **El carro escaneado: tamaño y silueta reales** (22-oct). En el visor, el
  botón **Escanear** (arriba a la derecha) ofrece:
  - **Escanear con este celular** (Android con Chrome y ARCore): se ve la
    cámara con las instrucciones, cuántos de los 12 lados del carro van
    vistos y los botones Terminar y Cancelar. Hay que caminar alrededor a uno
    o dos metros, una vuelta a la altura del pecho y otra con el celular
    levantado para que vea el techo, moviéndolo siempre (quieto no mide).
    Cada cuadro trae unos 160 × 120 puntos de profundidad y la pose de la
    cámara; se funde en una TSDF de 3 cm (solo cuando la cámara se movió 10
    cm o giró 5°) y al terminar sale la malla con surface nets, suavizada.
  - **Subir un escaneo** (GLB, glTF, ZIP, OBJ o PLY) de otra app: el GLB en Android,
    el ZIP en iPhone. La app adivina qué eje es arriba (el piso es el plano más lleno),
    pasa centímetros o milímetros a metros, conserva la foto (o el color por vértice) y
    simplifica las mallas de más de 500.000 triángulos sin perderla. Un OBJ solo, sin su
    imagen, sale sin foto, y la vista previa lo dice.
  - Con cualquiera de los dos, la app encuentra el piso, se queda con el
    carro (el bloque más grande encima), lo orienta (eje largo por el
    rectángulo de menor área de su huella; frente por dónde queda la
    cabina), lo mide (mediana de los puntos más externos de cada cara: el
    ruido no la corre) y le pone las piezas del genérico ajustado a esas
    medidas. **Nada se guarda sin verlo:** sale una vista previa con las
    medidas medidas al lado de las del catálogo y los botones Guardar,
    Frente al revés (si la cabina engañó), Está acostado (solo en lo
    importado: recorre los seis "arriba" hasta que quede parado) y
    Descartar. Ponerle la placa al carro no tira la vista previa (es justo
    lo que se pide para guardarla); cambiar a OTRO carro sí, con aviso.
  - Guardado, el 3D del carro ES el escaneo (la ficha dice "escaneado:
    4,36 × 1,80 × 1,69 m"), y se marcan y tiñen las piezas igual que antes.
    "Ver las piezas por dentro" vuelve al genérico, a las medidas del
    escaneo, para abrir puertas y marcar lo de adentro. "Quitar el escaneo"
    lo borra (las piezas marcadas no se tocan). Borrar el carro en el Garaje
    borra su escaneo.
  - **Medido en Node** (escaneos de mentira hechos del carro genérico): sin
    ruido, largo, ancho y alto a 3-4 cm; con 4 cm de ruido y uno de cada
    cinco puntos "reflejado" 20-50 cm detrás de la chapa, a menos de 10 cm y
    con el frente bien; la fusión de una vuelta simulada con un WebXR que
    imita el de Chrome, a 6 cm. En el navegador del PC, importar un escaneo
    de 2 MB tarda 2,5 s (en el celular, unos 10 s, sin medir).
  - **La revisión** (3 revisores y un escéptico por hallazgo, 29 agentes)
    confirmó 21 defectos distintos y todos se arreglaron. Los graves: la
    camioneta salía SIEMPRE al revés (la regla del frente estaba invertida
    para ella, y la camioneta de la app es doble cabina, con el techo detrás
    del centro como un sedán); un escaneo recortado sin piso salía acostado
    o boca abajo (el costado y el techo también son planos llenos; ahora un
    piso tiene que rodear al objeto); y la vista previa se perdía al
    ponerle la placa al carro. Además: carreras entre importaciones y
    cambios de carro (un turno por operación), un escaneo cortado por una
    llamada se arma con lo que alcanzó a ver, la escala ya no la mueven
    unos puntos sueltos, la profundidad que tarda no se confunde con un
    celular que no la tiene, corregir la carrocería en la ficha reacomoda
    las piezas del escaneo, y quitar la demostración borra sus escaneos.
  - **Lo que la pantalla NO promete** (y dice): las medidas son aproximadas
    (unos 10 cm), la malla del escáner sale en el color del carro y no en
    foto (no se pide la cámara a color: en Chrome 147-148 tumbaba la
    pestaña), los vidrios y la pintura negra salen rellenos a ojo, las
    piezas se ubican de forma aproximada y el escaneo vive solo en ese
    celular. RealityScan sube las fotos (con la placa) a la nube de Epic:
    la pantalla pide permiso al cliente.
- **Cuatro carrocerías a la medida**: sedán, hatchback, SUV y camioneta de
  platón, dibujadas por código con las mismas 17 piezas (en el hatchback la
  pieza trasera se llama compuerta; en la camioneta, compuerta y costados
  del platón) y estiradas a las medidas reales de la línea (largo, ancho,
  alto, distancia entre ejes) que trae el catálogo. El carro sale además del
  color de la foto. Arriba del 3D, la ficha dice qué carro es y que la
  carrocería es de referencia. Lo que lo hace ver de carro y no de caja:
  capó y techo abombados, las puntas afinadas vistas desde arriba, rines de
  cinco rayos, moldura en la cintura, manijas cromadas, pasarruedas y
  faldón negro en SUV y camioneta, barras de techo en la SUV, alerón en
  hatchback y SUV, faros con tira LED y farol principal, parrilla grande
  con barra cromada, toma de aire baja y protector cromado, barra de luz
  entre los stops (hatchback y SUV) y el canal oscuro del "techo flotante".
  Nada de eso se toca: el dedo lo atraviesa y marca la pieza de debajo.
- **Catálogo de carros de Colombia** (`js/catalogo-carros.js`): marcas y
  líneas que se venden o que todavía ruedan (el parque tiene 13 años de
  edad promedio), con carrocería, medidas, años y qué tan comunes son:
  1.136 líneas de 72 marcas (34 sin medidas confirmadas), investigadas y
  revisadas por agentes con la fuente de cada medida; se regenera con una
  herramienta, no se edita a mano.
- **Garaje** (`garaje.html`): la lista de todos los carros, con la foto o
  el color, placa, marca, línea y versión, carrocería, cuándo se tocó por
  última vez y cuántas piezas hay pendientes, en proceso, terminadas y con
  latonería. Escribir una placa abre ese carro si ya estaba y lo crea si
  no. Tocar una fila abre el visor con ese carro; la × lo borra con
  confirmación, fotos incluidas.
- **Datos del carro** (botón en la barra del visor, o tocando la ficha
  sobre el 3D): marca, línea (del catálogo o la que sea), **versión** en
  texto libre ("5 puestos, 2023": el catálogo no distingue versiones),
  carrocería y color. Al guardar, el 3D se reconstruye.
- **Latonería y pintura**: cada pieza marcada es "solo pintura" o
  "latonería y pintura" (enderezar antes de pintar). Se cambia en el menú
  del chip, debajo de los tres estados; el chip lo marca, la orden de
  WhatsApp lo dice entre paréntesis y la nómina lo pagará aparte.
- **La placa pintada en el 3D**: las dos placas del carro llevan el número
  del registro ("JRX 248"), dibujado en un canvas amarillo claro con luz
  propia (en la sombra del bomper se veía apagada), a 33 × 15 cm como la
  placa real y al doble de resolución.
- **Puertas, capó y compuerta que se abren con el dedo**: arrastrar una de
  esas piezas con UN dedo la abre siguiendo el dedo y arrastrarla de vuelta
  la cierra; al soltar queda abierta o cerrada, lo que esté más cerca. Un
  toque sin arrastre la marca, como siempre. El carro se gira con DOS
  dedos, y con dos dedos pellizcando se acerca o se aleja (en el computador
  el mouse sigue girando).
  Cada ventana viaja con su puerta (el vidrio ya no es un bloque: es un
  panel por ventana), el espejo con la puerta delantera, y el vidrio
  trasero, la placa y el alerón con la compuerta. El baúl del sedán abre
  por su borde delantero y la compuerta del platón cae hacia atrás.
- **Piezas de interior** (29 en total ahora): con algo abierto aparecen el
  **vano del motor** (la bandeja y las paredes bajo el capó, con el motor en
  negro), el **marco de puertas** de cada lado (los pilares por dentro), la
  **base de puertas** de cada lado (la losa del umbral por donde se entra,
  entre el estribo y el marco: con las puertas abiertas es lo primero que se
  ve y en una pintura general se pinta; antes ahí se veía el piso), el
  **vano del baúl** (el piso del baúl, de la compuerta o del platón) y la
  **cara interior** de cada pieza que se abre: capó por dentro, baúl o
  compuerta por dentro y cada puerta por dentro, que son piezas aparte de la
  exterior (se cotizan y se pintan aparte). Las de interior se pintan del
  mismo color pero más claro y mate, y hay una luz de relleno baja, para que
  no se pierdan en la sombra.
- **Pintor por pieza**: en el menú del chip, debajo del estado y del
  trabajo, están los empleados activos; el elegido sale en el chip con su
  primer nombre. Sin empleados, el menú lo dice y lleva a la pestaña donde
  se agregan.
- **Entrega y cobro** (en "Datos del carro"): lo que se le cobró al cliente
  y el botón "Marcar entregado" (o "Reabrir"). Un carro entregado lo dice
  en la ficha sobre el 3D y en el Garaje ("entregado 13 oct · cobrado
  $ 1.250.000"), y pasa al Historial.
- **Empleados** (`tablero.html?p=empleados`): la nómina de la semana (lunes
  a domingo, con flechas para ver semanas anteriores): por empleado, qué
  piezas terminó esa semana, en qué carro y cuándo, y cuánto se le paga:
  **90.000 por pieza** que quedó terminada con él asignado, la misma tarifa
  para pintura y latonería, por fuera y por dentro (decisión de Joan del
  15-oct); las de latonería lo dicen al lado del nombre. Las terminadas sin
  pintor asignado van en una lista aparte con el enlace al carro. Agregar,
  retirar, reincorporar y borrar empleados (pintor, latonero, asistente).
- **Historial** (`?p=historial`): los carros entregados, del más reciente al
  más viejo, con fecha, piezas (terminadas, sin hacer, con latonería), lo
  cobrado, lo que pagan sus piezas a los pintores y lo que queda (sin
  descontar materiales, y lo dice).
- **Panel** (`?p=panel`): la plata del taller, para el dueño (arriba, «El
  Panel»). Hasta el 25-dic-2026 se llamaba Indicadores y no restaba los
  gastos; con el cambio se fueron el rango «Todo», la gráfica de piezas
  terminadas y la lista de los carros en el taller, que está en Trabajos.
- **Demostración**: en el Garaje y en el tablero, "Cargar demostración" mete, desde el 5-dic-2026, un taller
  completo: 34 carros de las últimas ocho semanas (26 entregados, 5 en curso y 3 pendientes) y 5 empleados, con
  el pintor de cada pieza (arriba, «Un taller de demostración completo»). Hasta el 4-dic eran 8 carros y 3
  empleados, con fechas de las últimas dos semanas. Todo va marcado «demo» y "Quitar la demostración" se lleva
  solo eso. "Ver en 3D", en la pestaña Vehículos, carga solo el carro de muestra de ese modelo (DEM006, DEM007 o
  DEM008); entonces se ofrece "Cargar el resto" o quitarla.
- Cada pieza marcada tiene **estado**: pendiente (naranja), en proceso
  (amarillo) o terminada (verde). La chapa en 3D y el chip de la lista van
  del mismo color. Se cambia tocando el nombre en el chip: sale un menú con
  los tres.
- **Fotos por pieza**: el icono de cámara del chip abre la cámara del
  celular; la foto se guarda en el teléfono reducida a 1280 px (unos 200 KB
  en vez de 4 MB) con una miniatura para la tira de abajo. Tocar la
  miniatura la muestra grande, con fecha, y deja borrarla.
- Todo queda guardado en el teléfono (IndexedDB, por placa): si se cierra la
  página no se pierde nada, y al volver se abre el mismo carro.
- **Enviar al asistente** manda la orden escrita (carro, cantidad y lista
  numerada de **las piezas que faltan**, pendientes o en proceso) por
  WhatsApp. Las ya terminadas van aparte, con guion y sin número, bajo «Ya
  terminadas, no se pintan»; si no falta ninguna, dice «Nada por pintar».
  Hasta el 9-nov-2026 pedía pintarlas todas, también las terminadas, y una
  orden se sigue al pie de la letra (decisión de Joan del 9-nov: nombrarlas
  aparte y no callarlas, para que el asistente vea que no se olvidaron).
  No hay cuenta ni servidor todavía; el
  canal que ya tiene el asistente es WhatsApp, así que ese es el canal.
  Detalle honesto: la hoja de compartir del teléfono solo existe por
  **https** (cuando la app esté publicada); abierta por http en la red
  Wi-Fi del taller, el botón abre WhatsApp directo (wa.me) con el mismo
  texto.
- Cambiar a **otra** placa es otro carro: si está en el Garaje se abre con
  su historia y sus fotos; si no, se crea vacío. Ponerle placa a un carro
  recién marcado conserva las marcas (y si esa placa ya existía, se le
  suman como pendientes). Un carro **sin placa** se puede marcar, pero no
  entra al Garaje ni puede tener fotos, y la pantalla lo dice.
- El estribo y el espejo miden 14 px en la pantalla de un celular; un dedo
  cubre 40. Por eso el toque lanza un anillo de rayos del tamaño de la yema
  y, si alguno cae en una pieza delgada, esa gana (`js/toque.js`).

## Cómo abrirlo

```bash
npm run dev
```

y entrar a <http://127.0.0.1:8310/garaje.html> (el Garaje) o a
<http://127.0.0.1:8310/> (el visor). Desde la sesión de Claude, la entrada
`taller-pintura` de `.claude/launch.json` (en PLAZA) arranca lo mismo.

### Desde cualquier celular (publicado)

Joan pidió el 15-oct que abriera desde cualquier celular, sin estar en la
red del PC. Como la app es estática (HTML y JavaScript, sin servidor
propio), vive en **GitHub Pages**, como sus otros proyectos:

```
https://joanhispanista-star.github.io/taller/garaje.html
```

Publicar es `git push` (repo `joanhispanista-star/taller`, que Joan creó
con ese nombre el 15-oct; rama `master`, carpeta raíz; `.nojekyll` evita
que GitHub procese los archivos). **Probado en el teléfono de Joan el
15-oct por la noche**: abrió el enlace, le tomó la foto a su Captiva, tocó
el logo y salió Chevrolet con las líneas de Chevrolet. Es la primera
confirmación en un celular real; queda sin probar ahí el pellizco y el giro
con dos dedos del 3D, y cuánto tarda la primera descarga de 89 MB.
GitHub Pages solo es gratis con repo público: el código se ve, y no hay
nada que esconder (sin claves, sin números de teléfono; el enlace de
WhatsApp no lleva número). Dos cosas que hay que saber:

- **Cada teléfono tiene su propio Garaje.** Los carros viven en el navegador
  de cada aparato (IndexedDB); lo que se marque en un celular no aparece en
  otro hasta la nube de la semana del 26. Y el Garaje de `github.io` es
  distinto del de `192.168.x.x`: origen distinto, datos distintos.
- Por **https** la hoja de compartir del teléfono sí funciona (WhatsApp y lo
  demás), y lo instalable (PWA) existe desde el 16-oct (siguiente
  apartado). El reconocedor sigue bajando
  89 MB de Hugging Face la primera vez; GitHub Pages no manda las cabeceras
  COOP/COEP, así que corre en un solo hilo (igual que en el PC: ya era así).

### Instalarla en el celular (app instalable, desde el 16-oct)

La dirección pública es una **app instalable** (PWA: `manifest.webmanifest`
más el service worker `sw.js`): el celular la pone con su icono junto a las
demás apps, abre a pantalla completa sin la barra del navegador, y **el
Garaje, el 3D y el tablero abren sin internet**. Lo único que sigue
pidiendo señal es el reconocedor la primera vez (los 89 MB del modelo
vienen de Hugging Face, y los 27 MB del motor se guardan en el teléfono la
primera vez que se usa); después, tampoco.

- **Android (Chrome):** abrir
  <https://joanhispanista-star.github.io/taller/garaje.html>, menú ⋮ →
  **Instalar aplicación** (o "Añadir a pantalla de inicio"; Chrome a veces
  lo ofrece solo como una barra abajo, es lo mismo). La app instalada
  comparte los carros con Chrome: es el mismo origen y la misma IndexedDB.
- **iPhone (Safari):** abrir la misma dirección, botón **Compartir** (el
  cuadrado con la flecha) → **Añadir a pantalla de inicio** → Añadir. Es la
  única forma en iPhone (Chrome de iPhone no instala). Ojo: la app de la
  pantalla de inicio guarda sus datos **aparte** de Safari; un carro
  registrado en Safari no aparece en la app instalada ni al revés.
- La app instalada abre en el Garaje (`start_url`).

Cuando se publica una versión nueva, la app la baja sola la próxima vez que
se abre con internet y el Garaje muestra la franja naranja **"Hay una
versión nueva, toca para actualizar"**: tocarla recarga con la nueva. Hasta
que se toque sigue la anterior, así nunca cambia debajo de alguien a mitad
de un carro. Cómo se publica una versión (hay un paso más que `git push`)
está en "Trampas conocidas". Probado el 16-oct en el panel del navegador:
registro, precarga de los 36 archivos, las tres pantallas abiertas con el
servidor apagado y el aviso de versión nueva de punta a punta; **falta
verlo instalado en el teléfono de Joan**.

### En la red del PC (desarrollo)

Para verlo en el celular (misma red Wi-Fi):

```bash
npm run celular
```

El servidor imprime la dirección `http://192.168.x.x:8310/` para abrirla en
el teléfono ("Desde el celular: ..."). **Esa IP cambia** al cambiar de red:
el 15-oct el PC de Joan tenía `192.168.101.16` por Wi-Fi y esa misma tarde
`192.168.197.36` por cable, y el enlace viejo dejó de abrir. Antes de pasar
el enlace, mirarla en la salida del servidor (o en `ipconfig`). El teléfono
tiene que estar en la Wi-Fi del mismo router al que va el PC; y como los
carros viven por origen, con una IP nueva el Garaje del teléfono arranca
vacío (los de la IP vieja siguen ahí, en esa dirección).
Windows puede pedir permiso al firewall la primera vez. Desde la sesión de
Claude, la entrada `taller-pintura-celular` de `.claude/launch.json` arranca
el servidor abierto a la red. El reconocedor de fotos sí necesita internet
en el teléfono la primera vez (89 MB desde Hugging Face); lo demás no.

Pruebas, el 23-nov, con las luces y «Probar color» (sin publicar, sellado local b8502392ca3c): 514; 513 pasan y 1 se salta, la de siempre. Las 11 nuevas: 9 en `probar-color.test.js`, 1 en `escaneo-catalogo.test.js` (las luces) y 1 en `modelos-catalogo.test.js` (que el botón sea solo de la Captiva).

Pruebas, el 12-nov, con el Logan II y la Spark GT del lote (sin publicar, sellado local 00743d316af3): las mismas 494, ajustadas a 8 carros de demostración y con el Symbol II como ejemplo de línea sin modelo; 493 pasan y 1 se salta, la de siempre. Las de cada modelo (peso y huella del archivo, las 17 piezas de afuera en metros, la línea en el catálogo, el crédito completo, la miniatura y su carro de muestra) corren ahora sobre los tres.

Pruebas: 494 = las 462 del 9-nov (corridas con la segunda versión de la Captiva y los arreglos de desmarcar y del catálogo) + 20 de la pestaña Vehículos (13 en `vehiculos.test.js`, 1 en `garaje-portada.test.js`, 6 en `probar-carro.test.js`; `tablero.test.js` sigue con las suyas, al día con DEM006) + 12 de su revisión (7 más en `vehiculos.test.js`, 4 en `probar-carro.test.js`, 1 en `tablero.test.js`; `garaje-portada.test.js` mira además cómo sale cada fila). Corrida entera el 9-nov, ya sellada (versión 36520bec3993, 68 archivos) para publicar: 493 pasan y 1 se salta, la misma que venía saltada. En Node, sin navegador; el registro se prueba contra
`fake-indexeddb`, una IndexedDB de mentira que se instala con `npm install`):

```bash
npm test
```

## Cómo está hecho

| Archivo | Qué hace |
|---|---|
| `index.html` | El visor: barra con el enlace al Garaje, placa y marca; el lienzo 3D con la ficha del carro; botones de vista; «Probar color» y su panel; la hoja con los chips, la tira de fotos y los dos botones; el menú de estado, la cámara (`input type=file capture`) y el diálogo de la foto grande. Desde el 25-dic-2026, también la puerta a la mecánica del carro (`#mecanica`). |
| `garaje.html` | El Garaje (en pantalla, «Trabajos»): las pestañas de la app (Trabajos · Gastos · Empleados · Historial · Panel), el botón «Modelos en 3D» (desde el 5-dic-2026, el camino a lo que era la pestaña Vehículos), el botón "Nuevo carro con foto" y su ficha (foto, color, sugerencias, marca y línea, carrocería, placa), el formulario por placa, la lista de carros y el bloque de la demostración. Desde el 25-dic-2026 la ficha tiene un segundo paso, «¿Qué se le va a hacer?», que lleva a la mecánica o al 3D de siempre. |
| `mecanica.html` | La mecánica de un carro (`?placa=...`), en cinco pantallas de una sola página: decirlo, «Esto entendí», el carro por dentro, la pieza sola y el video; y cuatro hojas para corregir la pieza, el valor, la entrega y la garantía. Fuera de la precarga (ver `sw.js`). |
| `copia.html` | La copia de seguridad (25-dic-2026), en cuatro pasos de una sola página: guardar o recuperar, «Tu copia está lista», «Esto trae el archivo» y «Listo, ya está aquí». Se llega desde Trabajos. En la precarga: abre sin internet. |
| `js/copia-pantalla.js` | Pinta `copia.html` y atiende los toques. No afirma lo que la app no puede ver (dónde quedó el archivo, si ya subió). |
| `js/copia.js` | El motor de la copia, sin pantalla: armar el archivo (`hacerCopia`), abrirlo y revisarlo entero (`abrirCopia`), qué pasaría aquí (`compararCopia`) y hacerlo, todo o nada (`meterCopia`). `FORMATO` sube solo si una app de antes no pudiera leer el archivo nuevo. |
| `js/copia-zip.js` | Escribe y lee el ZIP, foto por foto: nunca todas a la vez en la memoria. |
| `js/copia-guardar.js` | Por dónde sale el archivo en cada aparato: compartir (iPhone), escoger dónde (Chrome y Edge) o descargar. |
| `js/copia-aviso.js` | De cuándo es la última copia y si ya toca otra. Va aparte porque Trabajos lo carga siempre. |
| `css/copia.css` | Los estilos de `copia.html`, y en Trabajos los de la franja y la fila. |
| `pruebas/copia*.test.js` | Las 74 pruebas de la copia. `telefono-de-mentira.js` es un teléfono con de todo, para llenarlo, vaciarlo y compararlo. |
| `js/mecanica/pantalla.js` | Pinta `mecanica.html` y atiende los toques. El «atrás» del teléfono y el de la pantalla son el mismo camino (`history.state.pila`); lo que no se ha guardado se recuerda en la pestaña, porque el iPhone recarga la página cuando le falta memoria. Deja `window.__mecanica` para las pruebas. |
| `js/mecanica/entender.js` y sus partes | De lo dictado a trabajos, valor, entrega y garantía, con lo que quedó en duda: `entender(texto, { ahora })`. Las palabras y los números, en `palabras.js`; las piezas y cómo se llaman en un taller, en `catalogo-mecanico.js`; la plata y la garantía, en `plata.js`; para cuándo, en `entrega.js`. Sin DOM, sin red y sin inteligencia artificial. |
| `js/mecanica/revision.js` | «Esto entendí», por dentro: las preguntas, las respuestas y las correcciones, sin DOM. `paraGuardar` no deja guardar con algo por contestar. |
| `js/mecanica/dictado.js` | El micrófono de la página, donde sirve (`comoSeDicta`): abrir, oír, los relojes por si el navegador no contesta, y qué decir cuando falla. |
| `js/mecanica/donde-queda.js` | Dónde queda cada pieza y para qué sirve, dicho para el dueño del carro, y qué se enciende en el 3D. Lo que no está aquí no se puede ver. |
| `js/mecanica/carro-por-dentro.js` | El 3D de la mecánica: pintado, por dentro, la pieza sola y acompañada. El carro lo trae `el-carro.js`; el vidrio, `rayosx.js`; de dónde se mira, `camara.js`; las piezas las junta `piezas-3d.js` con lo de cada rueda (`frenos.js`) y lo del resto del carro (`adentro.js`), todo por código y en metros. |
| `js/mecanica/videos.js` y `videos/` | Qué video le toca a cada trabajo, cuánto dura, cuánto pesa y **quién lo revisó** (`revisado`, vacío hasta que un mecánico lo apruebe). En `videos/`, el MP4 (H.264 con voz, el índice al principio), su portada y `CREDITOS.txt`. |
| `js/mecanica/mecanica.css` | Los estilos de `mecanica.html`, encima de `estilos.css`: en el celular, una columna; desde 900 px de ancho, el carro a la izquierda y lo demás al lado. |
| `pruebas/mecanica-*.test.js`, `garaje-oficio.test.js` | Las 230 pruebas de la mecánica. `voz-de-mentira.js` es el reconocedor de mentira: se porta como el de Android, como el de un computador o como el que no contesta. |
| `tablero.html` | Tres pestañas y una pantalla: Empleados (la nómina de la semana y la lista de empleados), Historial (entregados y cobrado), Panel (lo que entró, salió y quedó; desde el 25-dic-2026, donde estaba Indicadores) y «Modelos en 3D» (los modelos que la app tiene en 3D, con "Ver en 3D"; hasta el 5-dic-2026 era la pestaña Vehículos, hoy se abre desde Trabajos y ninguna pestaña queda marcada). `?p=` dice cuál se abre. |
| `js/marca.js` | El nombre de la app (`NOMBRE_APP`, «Cabina») y el del taller: limpiarlo, guardarlo y leerlo de `localStorage` (`CLAVE_TALLER`), con qué letra arranca según su largo (`tallaDelNombre`) y qué dice el letrero (`textosDelLetrero`). Puro, sin DOM. Los caracteres raros van por su número (`String.fromCharCode`), no con secuencias de escape (ver «Trampas conocidas»). |
| `js/letrero.js` | Pinta el letrero en `#letrero` (Trabajos y tablero), baja la letra hasta que el nombre quepa y arma, al primer toque, la ficha donde se escribe. Tiene su propia etiqueta `<script>`, antes de la de la pantalla, para pintarse sin esperar al registro. Lo que escribe la persona entra siempre como texto, nunca como HTML. |
| `pruebas/letrero.test.js` | Vigila que «Cabina» esté en todos sus sitios, que ninguna pantalla muestre ya «Garaje» ni «Taller de Pintura», que el negro del letrero y el carbón del fondo sean los mismos en el CSS, las páginas, el manifest, el 3D y el icono, y prueba el letrero sobre una página de mentira (guardar, quitar, navegador que no guarda, nombre con etiquetas). |
| `probar-carro.html` | El enlace para probar el carro nuevo en un teléfono (`?placa=...`). Fuera de la precarga: trae la versión nueva y entra; si tarda, lo dice, espera y ofrece "Entrar igual"; si se cae, no entra a la vieja. Si en ese teléfono la placa no se vería (no está, vacía, o "Chevrolet Captiva" sin año), entra a la pantalla «Modelos en 3D» (antes, la pestaña Vehículos), que lo explica (`js/enlace-prueba.js`). |
| `js/enlace-prueba.js` | A dónde entra el enlace de prueba: `porQueNoSeVeria(carro)` y `destinoDelEnlace(placa)`, que lee el registro sin crear nada. Sin DOM. |
| `vehiculos/` | Las miniaturas de los modelos de catálogo (JPEG de 700 x 380, unos 23 KB), con el nombre del GLB: la tarjeta de «Modelos en 3D» (antes, la pestaña Vehículos) y la portada en el Garaje. Dentro de la precarga (solo los `.jpg`). `CREDITOS.txt`, al lado: de qué fotos salen. |
| `manifest.webmanifest` | Lo que el celular lee para instalar la app: nombre, `start_url` y `scope` relativos (la app vive en `/taller/`, no en la raíz del dominio), `display: standalone`, colores e iconos (192 y 512, normales y maskable). |
| `sw.js` | El service worker: al instalar precarga lo propio (91 archivos y 3,95 MiB el 25-dic-2026, a 49 KB del tope de 4 MiB que vigila `pruebas/instalable.test.js` (ver «Trampas conocidas»): páginas, CSS, módulos, Three.js, etiquetas, el bundle de Transformers.js, las miniaturas de `vehiculos/`, manifest e iconos) y desde ahí lo sirve de la caché; el motor ONNX (`ort-*`, 39 MB) se guarda al primer uso en su propia caché; Hugging Face no se toca. **La mecánica va en un paquete aparte** (25-dic-2026: `mecanica.html`, `js/mecanica/` y las portadas de los videos; 20 archivos, unos 395 KB): no se baja al instalar, se guarda entera la primera vez que se abre, y sin señal solo se abre si está completa; si no, dice que necesita internet la primera vez. Los `.mp4` no los toca. Las páginas y los scripts de los workers salen con COOP/COEP (los hilos del motor); el `.wasm` sale tal cual para no perder su código compilado. Contesta su versión cuando la ficha se la pregunta. La versión del nombre de la caché la escribe `npm run sellar`. En el PC va primero a la red. |
| `js/instalable.js` | Registra el service worker con ruta relativa (solo https o localhost) y enciende en el Garaje el botón "Hay una versión nueva, toca para actualizar" cuando hay una esperando; tocarlo la activa y recarga. Lo cargan las seis páginas de la app (el visor, Trabajos, el tablero, Gastos, la copia de seguridad y la mecánica). |
| `iconos/` | Los iconos de la app (dibujo propio: carro naranja de perfil con la línea de la puerta y una gota de pintura): 192 y 512 normales y maskable, 180 para iPhone, y el `icono.svg` original. Se regeneran con `npm run iconos`. |
| `herramientas/generar-iconos.mjs` | Dibuja el SVG y lo convierte a PNG con `sharp`, que ya está en `node_modules` porque lo trae Transformers.js (no es una dependencia nueva). |
| `herramientas/sellar-version.mjs` | `npm run sellar`: escribe en `sw.js` la lista de archivos a precargar y una huella SHA-256 de su contenido (otra del motor y otra de la mecánica). Sin eso el navegador no ve que hay versión nueva. Exporta lo que usa la prueba. |
| `js/tablero.js` | Los números: la semana del taller (lunes a domingo), `pagoDePieza`, `nominaSemanal`, `historial`, `pesos`, `pesosCortos` (la cifra que cabe al lado de la gráfica: «4,6 M») y `textoParaQuitar` (la pregunta antes de desmarcar, con la plata, el pintor y la semana). Funciones puras, sin DOM, probadas en Node. Un carro de demostración solo le cuenta a un empleado de demostración. |
| `js/plata.js` | Las cuentas del Panel, puras y sin DOM (25-dic-2026): los tres períodos (`periodos`), lo que entró, salió y quedó en un rango (`cuentasDe`), dicho con palabras (`loQueQuedo`), las ocho semanas (`semanasDe`, `ejeDe`, `mejorSemana`, `loQueSeLee`), en qué se fue (`enQueSeFue`), los trabajos y lo que está pendiente (`paraEstarPendiente`). Recibe los números ya escogidos: no mira si son del taller o de la demostración. |
| `js/panel-pantalla.js` | Pinta el Panel dentro de `tablero.html` y atiende los toques (`crearPanel`). No lee la base: `tablero-pantalla.js` le pasa los números. |
| `js/tablero-pantalla.js` | La pantalla del tablero: pinta Empleados, Historial y la pantalla «Modelos en 3D» (esta sale de `MODELOS`; las otras, de lo que calcula `tablero.js`) y le pasa los números al Panel (`panel-pantalla.js`), "Ver en 3D" (no abre un carro real de placa DEM006), "Usar en un carro", el aviso del enlace de prueba, agrega y retira empleados, carga, quita o pone al día la demostración, y escoge de quién son los números (el interruptor «Del taller · Demostración» y su nota: lo real y la demostración nunca se suman). |
| `js/demo.js` | La demostración, por fuera: `cargarDemo` (solo lo que falta: no pisa nada que ya esté; al carro de muestra que nadie tocó le pone sus piezas y pintores), `estadoDemo` y lo que se ofrece (`ofertaDeLaDemo`, siempre, también a medias, de otra semana o de una versión anterior, con `comoSeVen`: cuántos en 3D de verdad), `quitarLaDemostracion` (con escaneos y borrador), `actualizarLaDemostracion` (quitar y cargar de nuevo con las fechas de hoy), `numerosDeQuien` (los carros y empleados que cuentan: los del taller o los de la demostración, nunca juntos) y el carro de muestra de cada modelo (`carroDeMuestra`, sin pintores; `asegurarCarroDeMuestra`). Los carros y los empleados salen de `demo-taller.js`. Desde el 5-dic-2026 (fase 3) cargar, quitar y poner al día incluyen los locales, los gastos y los recibos dibujados de `demo-gastos.js`; a una demostración cargada antes se le ofrece «Cargar los gastos de demostración»; `numerosDeQuien` recibe además `{ gastos, locales }` y los devuelve partidos igual; y las preguntas `PREGUNTA_AL_QUITAR` y `PREGUNTA_AL_PONER_AL_DIA` viven aquí, para que Trabajos, el tablero y Gastos pregunten lo mismo. |
| `js/demo-taller.js` | El taller de demostración, por dentro (5-dic-2026): las tablas de los 34 carros (26 entregados en ocho semanas, 5 en curso, 3 pendientes), con el pintor o el latonero y la fecha de cada pieza, y los 5 empleados; `carrosDelTaller(ahora)` pone las fechas relativas a hoy. Todo con `demo: true`, placas DEM y nombres inventados. `pruebas/demo-taller.test.js` vigila las cuentas en seis fechas distintas (cualquier día de la semana), las cifras de noviembre del plan y que cada semana tenga quien cobre. |
| `js/trabajos.js` | Trabajos en tres grupos (5-dic-2026), puro: `grupoDelCarro`, `partirTrabajos` (pendientes, en curso y hechos, con su orden y el corte de cinco semanas), `grupoInicial` (cuál se abre), `quienTrabaja` (el renglón «Latonería: … · Pinta: …» y las piezas sin pintor), `fechaDeEntrada` y los textos de un grupo vacío y de los entregados viejos. Y lo de mecánica (25-dic-2026): `loDeMecanica` (el trabajo, el valor y para cuándo), `enlaceDelCarro` (a dónde lleva la fila) y `entradaAMecanica` (la puerta desde el 3D). `pruebas/trabajos.test.js`. |
| `gastos.html` | La pestaña Gastos (5-dic-2026): el letrero y las pestañas, el interruptor «Del taller · Demostración», las dos mitades («Insumos» y «Arriendo y servicios»; `?p=fijos` abre la segunda), la nota de que es control interno y no contabilidad, el bloque de la demostración, y tres hojas: la del gasto (una sola para la compra, el servicio y el pago del arriendo; también es donde se mira un gasto ya anotado), la del local y la foto del recibo a pantalla entera. El campo de la foto no lleva `capture` (ver «Trampas conocidas»). |
| `js/gastos.js` | El modelo y la base de los gastos, sin DOM: `crearGasto` (insumo, arriendo, servicio u otro; solo un servicio puede estar sin pagar), `faltaEnElGasto` (lo que falta, con palabras del taller), `crearLocal`, las listas `INSUMOS` y `SERVICIOS`, `mesDe`, y las operaciones que `garaje.js` suma al almacén (`listarGastos`, `guardarGasto`, que guarda el gasto y la foto de su recibo en UNA transacción, `borrarGasto`, `verRecibo`, `listarLocales`, `guardarLocal`, `borrarLocal`, `quitarGastosDemo`). Crea los almacenes `gastos`, `locales` y `recibos` de **la versión 3 de la base** (`crearAlmacenesDeGastos`), sin tocar carros, fotos ni empleados. La foto del recibo va aparte del gasto, como las fotos de las piezas, y como bytes (`conexion-bd.js`). |
| `js/gastos-cuentas.js` | Las cuentas y los textos de Gastos, puros: fechas («vie 4-dic», «Diciembre de 2026»), plata escrita (`pesosEscritos`, `miles`), cómo se nombra un gasto y sus letras, las compras por semana (`semanasDeCompras`) y sus filtros, el estado del arriendo de un local este mes (`estadoDelArriendo`: pagado, falta pagarlo, vencido, falta anotarlo o propio) y sus meses anteriores, los servicios por mes, lo que espera pago (`porPagar`) y **`salidasPorGastos(gastos, { inicio, fin })`**, lo que salió por gastos pagados en un período, partido en insumos, arriendo, servicios y otros: es lo que va a sumar el Panel de la fase 4. |
| `js/gastos-pantalla.js` | La pantalla Gastos: lee el registro, escoge de quién son los gastos (`numerosDeQuien`), pinta las semanas, los locales y los servicios, y atiende las hojas (anotar, corregir, pagar el arriendo, la foto del recibo con `reducirFoto`, borrar). Un gasto o un local es de la vista donde se anota: mirando la demostración es de práctica, y la hoja lo dice y deja pasarlo a lo del taller. Sin Three.js. Deja `window.__gastos` para las pruebas. |
| `js/demo-gastos.js` | Los gastos del taller de demostración (5-dic-2026): los dos locales, las compras de insumos de ocho semanas (por semanas hacia atrás desde hoy, como los carros), el arriendo y los servicios (por mes de calendario), y `reciboDibujado`, el recibo de cada uno: un dibujo SVG que dice «RECIBO DE DEMOSTRACIÓN», nunca la foto ni el nombre de un negocio de verdad. Todo con `demo: true`. Lo cargan y lo quitan `cargarDemo`, `quitarLaDemostracion` y `actualizarLaDemostracion` (`demo.js`). |
| `css/negocio.css` | Los estilos de lo del negocio (Gastos y el Panel), aparte de `estilos.css`, que ya pasa de 1.500 renglones: los botones de anotar, los grupos que se abren y se cierran, la fila de un gasto, la tarjeta de un local, las hojas y la foto del recibo. Solo con los colores de `:root`. |
| `pruebas/gastos.test.js` | 23 pruebas: el modelo, la base (guardar con recibo, reemplazarlo, borrarlo; **subir de la versión 2 a la 3 sin perder nada**), las cuentas, y la demostración con las cifras del plan, sin sumarse nunca con lo real. |
| `pruebas/gastos-pantalla.test.js` | 12 pruebas de la pantalla Gastos entera, con el módulo de verdad sobre `gastos.html` y el reloj parado en el 5-dic-2026: anotar con foto, corregir, borrar, la demostración con sus cifras, pagar el arriendo y un servicio, lo de práctica y lo de verdad, los locales, la vista compartida con el tablero y el navegador sin registro. |
| `pruebas/plata.test.js` y `pruebas/panel-pantalla.test.js` | 20 y 17 pruebas del Panel: las cuentas, y la pantalla entera sobre `tablero.html` con el reloj parado en el 5-dic-2026 (arriba, «El Panel: cómo se probó»). |
| `pruebas/visor-espera.test.js` | 3 pruebas: mientras el 3D trae el carro que se pidió, no se puede tocar nada del anterior, y siempre se suelta. |
| `pruebas/dom-de-mentira.js` | El navegador de mentira de las pruebas de pantalla (no es una prueba): arma los nodos **leyendo el `.html` de verdad**, así un id mal escrito da `null` como en el navegador; `tocar()` no deja tocar lo que no se ve, lo apagado ni lo que queda debajo de una hoja abierta; los `<dialog>` avisan «close» después, como el navegador. No mira estilos: eso es de Edge sin ventana. Lo usa también la prueba del Panel. Desde el 25-dic-2026 entiende además el «atrás» (`history`) y un `<video>` que suena, se pausa o no baja. |
| `css/estilos.css` | Colores como variables `--*` (incluidos los tres de estado), tema oscuro (luz de taller). Empieza con `[hidden] { display: none !important }` por una trampa conocida. |
| `js/piezas.js` | El catálogo de piezas. Sin Three.js: lo usan el registro y la nómina. |
| `js/carrocerias.js` | Los cuatro tipos de carrocería: medidas típicas, qué nombre toma cada pieza en cada uno (compuerta, costado del platón), y cómo se limpian las medidas del catálogo para dibujar (`RANGO_PARA_DIBUJAR`: fuera de él, la medida típica). Sin Three.js. |
| `js/catalogo-carros.js` | GENERADO. Los carros que ruedan en Colombia: marca, línea, carrocería, medidas en mm, años, presencia y fuente. Se regenera con `herramientas/generar-catalogo.mjs`. |
| `js/catalogo.js` | Buscar en el catálogo ("onix", "sedan onix", sin tildes), la entrada exacta de un carro y lo que el registro guarda de ella. |
| `js/estado.js` | El texto de la orden para el asistente (con el nombre de pieza de la carrocería; numeradas solo las que faltan y las terminadas aparte) y la placa normalizada. Su modelo de selección fue el del visor del 15 de octubre; hoy lo reemplaza `garaje.js`, pero sigue probado. |
| `js/garaje.js` | El registro: el modelo del carro (placa, marca, línea, carrocería, color, medidas, cobro, fecha de entrega, piezas con estado, trabajo, pintor y fecha) y del empleado como funciones puras, la tarifa (`TARIFA_PIEZA`), la regla de desmarcar (`seQuitaConUnToque`, `quitarPieza`), y el almacén en IndexedDB **versión 3** (carros, fotos y empleados; desde el 5-dic-2026, también gastos, locales y recibos, cuyas operaciones vienen de `js/gastos.js`; `quitarDemo` se lleva también los gastos de demostración, con sus recibos, y sus locales). Lo de mecánica vive dentro del carro (`mecanica`, 25-dic-2026; **la base sigue en la versión 3**) y solo lo escribe `guardarMecanica` (ver «Trampas conocidas»). Sin DOM; probado en Node con `fake-indexeddb`. |
| `js/fotos.js` | Reducir una foto a 1280 px y sacarle la miniatura con canvas. La cuenta de medidas es pura y se prueba en Node. |
| `js/color-foto.js` | El color de la pintura a partir de la foto (k-medias sobre el centro, descartando vidrios y llantas) y su nombre de taller (plateado, vinotinto...). La parte pura se prueba en Node. |
| `js/reconocer.js` | El reconocedor en el navegador: CLIP (visión) sobre la foto, comparado con los vectores de texto de `js/etiquetas-clip.json`. `reconocerCarro` (carrocerías, líneas y marcas por la foto entera, más el vector de la foto), `reconocerMarcaPorLogo` (recortes alrededor del toque contra los logos), `reconocerMarcaCercaDePlaca` (la zona encima de la placa), `reconocerMarcaBarriendo` (la rejilla sin placa; se puede abortar), `reconocerMarcaEnFotoDeCerca` y `lineasDeMarca` (las familias de una marca ordenadas por parecido). Cede el turno al navegador antes de cada pasada (`cederTurno`) y decide cuántos hilos usa el motor (`hilosDelMotor`). |
| `js/logo.js` | La parte pura de la marca por el logo: nombres de marca como los conoce CLIP, frases con la forma de cada logo y las de fondo (`FRASES_FONDO`), recorte alrededor del toque, clasificación de los recortes (con el fondo compitiendo, opcional), cuándo un logo es "seguro", la rejilla y los criterios del barrido (`REJILLA_BARRIDO`, `rejillaDeBarrido`, `decidirBarrido` con la regla de 2 de 3), cuál logo queda entre el de la placa y el del barrido (`logoQueQueda`), y del toque en pantalla al punto de la foto. Sin modelo ni DOM; probado en Node; las herramientas de medir usan las mismas constantes. |
| `js/etiquetas-clip.json` | GENERADO por `herramientas/calcular-etiquetas.mjs`: un vector por carrocería, por logo de marca (70) y por familia del catálogo (784, con su presencia; el carro entero se compara solo con las "muy común"). Desde el 17-oct trae también los 9 grupos de frases de fondo (`fondo`). Int8 en base64, unos 650 KB. Hay que regenerarlo cuando cambie el catálogo o `logo.js`. |
| `herramientas/medir-logo.mjs` | Mide en el PC la marca por el logo con las fotos de `pruebas/fotos-reconocer/` (coordenadas del logo a ojo): por escala, promedio, con y sin prior, y con `--auto` el barrido sin toque. Es lo que dio los números del LEEME. |
| `herramientas/medir-logo-variantes.mjs` | Lo mismo en condiciones de teléfono: foto reducida (1600 y 1000 px), dedo corrido un 3 %, cuatro escalas, el recorte más seguro y la búsqueda alrededor del toque. Dijo que el algoritmo actual ya aguanta y que las variantes no mejoran. |
| `js/placa-foto.js` | Encontrar la placa amarilla en los píxeles (máscara, cierre, componentes, huecos encerrados), sus esquinas, enderezarla (homografía), dejarla en blanco y negro (Otsu), convertir el texto del OCR en placa colombiana (corrigiendo O/0, I/1, B/8 por posición; carros ABC123 y motos ABC12D) y la zona donde buscar el logo encima. Todo puro, probado en Node. |
| `js/placa-ocr.js` | El lector de placas en el navegador: ubica con tres pasadas (amarillo normal y en sombra a 640 px, y solo placas chicas a 960), endereza desde la foto a 2000 px y lee con el modelo ONNX (128 × 64 en color, diez huecos; segunda instancia de ONNX Runtime, siempre un hilo). Devuelve la placa como propuesta. |
| `js/vendor/placa/` | `cct_xs_v2_global.onnx` (fast-plate-ocr, MIT, 3,3 MB; se guarda al primer uso como el motor) y `ort.wasm.min.mjs` (el cargador de ONNX Runtime Web, 50 KB, de la misma versión que el motor ya vendorizado). |
| `herramientas/medir-placa.mjs` | Mide si la placa amarilla se encuentra en las fotos de prueba (solo la Captiva es colombiana; las demás sirven como "no debe encontrar nada") y guarda los recortes de la placa y de la zona del logo. |
| `herramientas/medir-placa-onnx.mjs` | Mide el lector de placas en el PC con la Captiva enderezada y con las 60 placas colombianas de ejemplo de fast-plate-ocr (`pruebas/datos-externos/`, fuera del repo). |
| `herramientas/calcular-prototipos.mjs` | Calcula prototipos de imagen de los logos (CLIP sobre el dataset CC BY de General Blockchain) con su sesgo; escribe `herramientas/prototipos-logos.json` (25 KB). Apagados en las etiquetas: medidos, no ayudan. |
| `herramientas/medir-prototipos.mjs` | La medición que lo dijo: aciertos, "seguros" y probabilidad de la marca correcta con las frases solas y con prototipos a varios pesos. |
| `herramientas/bajar-fotos-commons.mjs` | Baja fotos libres de carros en Colombia de Wikimedia Commons para medir (con autor y licencia en un CSV, a `pruebas/datos-externos/commons-colombia/`, fuera de git). Commons responde 429 si se le pide rápido; con una petición por segundo y espera al 429 bajó 44 fotos el 16-oct. |
| `herramientas/credito-fotos.mjs` | La regla de los créditos de los modelos: a qué sitios puede enlazar una foto (su página de Wikimedia Commons o el archivo de la NHTSA) y qué tiene que decir el crédito para que la pantalla no afirme algo falso. La corren las pruebas, y la puede llamar la herramienta de carros en lote antes de meter un carro. |
| `herramientas/medir-cadena.mjs` | La medición que vale: repite en el PC lo que hace el teléfono con una sola foto (las tres pasadas de la placa, el logo encima, el barrido, cuál queda, la placa leída) sobre las 46 fotos, con las mismas constantes de `js/logo.js`. `--sin-barrido` da la cadena de antes del 17-oct. |
| `herramientas/medir-barrido.mjs`, `medir-barrido-fino.mjs`, `medir-barrido-acuerdo.mjs` | Cómo se eligió el barrido: cuatro rejillas por dos criterios (probabilidad del mejor logo o "menos fondo"), con y sin fondo al decidir; luego franjas, pasos y refinados para el costo; y las reglas para frenar los "seguros" equivocados (de ahí los 2 de 3). Escriben su detalle en `pruebas/datos-externos/`. |
| `herramientas/medir-placa-pasadas.mjs` | Qué encuentran las pasadas extra de la placa en las fotos reales, con una hoja de contactos de cada hallazgo para mirarlo. Dijo que encontraban llantas y carretera, y así se cerraron. |
| `js/hoja.js` | La hoja de abajo del visor: chips con estado, trabajo (latonería), pintor y cámara; menú de estado, trabajo, pintor y «Desmarcar…» (que, como la ×, pregunta con la plata), que también se abre desde el carro (`abrirMenuDe`); tira de fotos y foto grande, con los nombres de la carrocería. En un carro de demostración, el menú solo ofrece a los pintores de la demostración. DOM puro, sin Three.js. |
| `js/ficha-carro.js` | La ficha "Datos del carro" del visor: marca, línea con el catálogo (también la línea sola con la marca escrita de más: `lineaConLaMarcaDeMas`), versión, carrocería, color, cobro al cliente y entrega. DOM puro. |
| `js/garaje-pantalla.js` | La pantalla Garaje: lista con portada y color (con "entregado" y lo cobrado, la insignia «demo» y cómo sale al abrirlo: 3D de verdad, su escaneo o la carrocería de referencia), abrir o crear por placa, borrar, la ficha del carro nuevo con foto (color, reconocedor, catálogo, confirmación) y la demostración. |
| `js/carro.js` | El carro, pieza por pieza, construido con perfiles extruidos, en cuatro carrocerías y a las medidas de la línea (`disposicion` convierte medidas en bordes y alturas). Cada pieza es un objeto aparte con su propio material; las articuladas (puertas, capó, pieza trasera) cuelgan de un pivote en su bisagra (`articular`) y las de interior comparten material con sus paredes (`acompanar`). Lo de adentro solo le contesta al dedo con su bisagra abierta (`seVeCon`). Sin DOM: también se construye en Node para probarlo. |
| `js/toque.js` | Qué pieza hay bajo el dedo: rayo central más un anillo de ocho para que estribos y espejos se dejen tocar. Sin DOM, probado con la cámara y el carro reales. |
| `js/visor.js` | Escena, luces, cámara, giro con el dedo, el toque que marca, y el pegamento con el registro: qué carro está abierto (por la URL o el último), el 3D con su carrocería, color y medidas (se reconstruye al cambiar de carro), teñir por estado, guardar. Si el carro tiene escaneo, el modelo es el escaneado (`modeloDesdeEscaneo`) o el genérico a sus medidas ("ver piezas"). |
| `js/escaneo.js` | La tubería pura del escaneo, probada en Node: TSDF dispersa por bloques, de la profundidad a puntos (`puntosDeCuadro`), surface nets (de la TSDF o de la densidad de una nube), piso, aislar el carro, orientarlo y medirlo, suavizado de Taubin, simplificación por agrupamiento de vértices, muestreo de superficie, las piezas por la muestra más cercana del genérico, y el modelo para el visor (una malla por pieza, con el mismo contrato que `construirCarro`). |
| `js/escaneo-ar.js` | El escáner del celular: WebXR `immersive-ar` con `depth-sensing` opcional (`cpu-optimized`, `luminance-alpha`/`unsigned-short`, `matchDepthView`), un lienzo WebGL propio (no `renderer.xr` de three r169, que revienta), el espacio `local`, el filtro de movimiento y los 12 lados de la vuelta. Probado con un WebXR de mentira; **sin probar en un celular**. |
| `js/escaneo-importar.js` | Importar un escaneo de otra app: lee GLB/glTF/PLY con los cargadores de three y el ZIP y el OBJ con `escaneo-obj.js`, junta las mallas, saca el color de la textura, adivina arriba, corrige la escala y lo pasa por la tubería. |
| `js/conexion-bd.js` | Lo que necesita IndexedDB para aguantar en un iPhone: reabrir y repetir cuando la conexión se cae, un tope de tiempo, y las imágenes como bytes. |
| `js/escaneo-obj.js` | El lector de OBJ sobre los bytes: un vértice por cada (v, vt, material), con arreglos tipados, y `null` si hay algo que no sabe leer (entonces lee OBJLoader). |
| `js/escaneo-nivel.js` | Nivelar la escena antes de medir: el plano del piso (RANSAC con semilla) y el giro que lo deja a "y" constante, para un carro parqueado en pendiente. |
| `js/escaneo-velo.js` | Lo que se ve de una pieza marcada sobre un escaneo: la línea (una curva sobre un valor suavizado, no la orilla de los triángulos) y el relleno con la luz de la foto. |
| `js/piso-vitrina.js` | El piso de sala de exhibición: reflejo en una textura a media resolución, sombra de la huella real del carro y fundido al fondo, sin horizonte. |
| `js/encuadre.js` | La distancia de cámara para que el carro quepa, exacta, con las 8 esquinas de su caja, y qué medidas usar para encuadrar un escaneo fuera de rango. |
| `js/escaneo-catalogo.js` | Lo que es un carro de catálogo: del archivo al escaneo sin medir nada, la pintura por capa, la placa dibujada y cómo se dice en la pantalla. |
| `js/modelos-lote.js` | Los modelos hechos con la herramienta de carros en lote (`MODELOS_DEL_LOTE`): lo escribe `fg-trabajo/lote/herramienta/integrar.mjs`, entero cada vez; no se edita a mano. `MODELOS` los agrega al final. |
| `js/modelos-catalogo.js` | Las líneas que la app ya trae en 3D (`MODELOS`), de dónde se bajan (`bajarModelo`, con su caché propia), cómo se leen sin lienzos (`leerModeloGlb`), qué le toca a un carro y qué se le pregunta (`modeloQueLeToca`, `modeloParecido`), el color que se le ve (`colorQueSeVe`) y lo que se recuerda de este celular (`nivelDeCupo`). Con dos marcas por modelo: `barniz` (el acabado) y `probarColor` (que salga el botón). Sin Three.js ni DOM. |
| `js/probar-color.js` | «Probar color»: ver el carro en otro color, solo para mirar. El botón, el panel con los 13 colores y el letrero «Probando: Rojo»; de qué se está viendo depende cuándo se acaba. DOM puro: no importa el carro, la ficha ni el registro, así que no tiene cómo guardar nada. Probado en Node. |
| `modelos/` | Los GLB de catálogo, uno por línea, y `CREDITOS.txt`, que viaja con ellos. Fuera de la precarga: se bajan la primera vez que se abre un carro de esa línea. |
| `js/escaneos.js` | Los escaneos guardados, en una base de IndexedDB APARTE (`taller-escaneos`): pesan megas y así el Garaje abre sin leerlos, y no hubo que subir la versión de la base de los carros. |
| `js/escaneo-pantalla.js` | La pantalla del escaneo: el botón, el diálogo, lo que se ve encima de la cámara (dom-overlay), la vista previa con Guardar / Frente al revés / Descartar, ver piezas y quitar. |
| `js/vendor/loaders/`, `js/vendor/utils/` | GLTFLoader, OBJLoader, PLYLoader y BufferGeometryUtils de three 0.169, copiados tal cual (MIT); están en la precarga para que importar funcione sin internet. |
| `herramientas/fabricar-escaneo-de-prueba.mjs` | Fabrica dos escaneos de mentira de una SUV (una nube PLY en milímetros con z arriba y una malla PLY con color) en `pruebas/datos-externos/escaneos-de-prueba/`, para probar el importador en el navegador sin celular. |
| `js/vendor/` | Three.js 0.169 (tres archivos) y, en `transformers/`, Transformers.js 4.3.1 con el motor ONNX Runtime (dos .wasm, 41 MB). Copiados de npm, no se editan. Así la app no depende de internet para dibujar ni de que cambie la versión. |
| `herramientas/servidor.js` | Servidor estático sin dependencias; los módulos de JavaScript no cargan desde `file://`. Sirve `.wasm` con su tipo para que el motor compile en streaming, y todo con COOP/COEP para que el motor use varios hilos también en el PC. Bajo `/como-github/` sirve lo mismo como GitHub Pages (en una carpeta y sin cabeceras), para probar el service worker antes de publicar. |
| `herramientas/generar-catalogo.mjs` | Del JSON de la investigación al catálogo: una entrada por marca y línea, medidas limpias, fuente conservada. |
| `herramientas/calcular-etiquetas.mjs` | Calcula en el PC los vectores de texto de CLIP (modelo de texto, 60 MB que el teléfono así no necesita) y escribe `js/etiquetas-clip.json`. |
| `pruebas/` | `estado.test.js` (la orden, las 29 piezas), `carro.test.js` (piezas, medidas de sedán, simetría, accesorios que asoman, interior que no atraviesa el vidrio, la base de puertas, la placa), `carrocerias.test.js` (las cuatro carrocerías: piezas, tamaño, simetría, compuertas, platón), `toque.test.js` (el dedo sobre el estribo y el espejo), `garaje.test.js` (modelo y almacén: estados, fotos, borrado, el formato viejo del borrador, los datos de la foto), `tablero.test.js` (semanas, pesos, pago por pieza, pintor y entrega, nómina, historial, indicadores, la demostración, los empleados en el almacén y la subida de versión de la base sin perder carros), `fotos.test.js` (medidas), `color-foto.test.js` (el color con vidrios y sombras), `catalogo.test.js` (el catálogo y su buscador) e `instalable.test.js` (el manifest y sus iconos, los enlaces de las tres páginas, el sello de `sw.js` contra la carpeta real, y el service worker corriendo en un `vm` con navegador de mentira: qué toca, qué no, que Hugging Face nunca, y las cabeceras de aislamiento). También `logo.test.js` (recorte, agrupación, clasificación con y sin fondo, la rejilla del barrido, la regla de 2 de 3 y cuál logo queda), `placa-foto.test.js` (la placa amarilla con sus tres pasadas, el borde, las esquinas, enderezarla, leerla), `escaneo.test.js` (la tubería con escaneos de mentira: fusión, piso, estorbo, orientación sin reflejo, medidas con ruido y reflejos, piezas, el contrato del visor, cerrar huecos, los bloques de relleno, el genérico acomodado a lo medido, la máscara de pintura, el suavizado de etiquetas y las juntas), `escaneo-importar.test.js` (PLY en milímetros con z arriba, malla con color, escala, simplificar, el almacén de escaneos) `escaneo-ar.test.js` (el escáner con un WebXR de mentira), `escaneo-catalogo.test.js` y `modelos-catalogo.test.js` (los carros de catálogo: el archivo de verdad, el lector contra la ruta normal, bajarlo una vez, y la pantalla con un DOM de mentira: el orden, las carreras, el lienzo tapado, los avisos, sin señal, sin foto, sin cupo, lo que la gente escribe). Y, desde el 9-nov, `toque-por-dentro.test.js` (con todo cerrado nada de adentro se marca), `catalogo-en-pantalla.test.js` (cada línea cabe entera en los campos y se dibuja a sus medidas) y `garaje-lineas.test.js` (la pantalla del Garaje de verdad en un DOM de mentira, con el reconocedor cambiado por uno que falla). Desde la pestaña Vehículos, `vehiculos.test.js` (la tabla y su miniatura, DEM006, "Ver en 3D" con y sin registro, la demostración a medias y quitarla con su borrador, "Cargar el resto" sin pisar, cuántos salen en 3D de verdad, la línea sola en Datos del carro; la pantalla del tablero de verdad en un DOM de mentira, con un DEM006 real, "Usar en un carro" y el aviso del enlace), `garaje-portada.test.js` (foto de verdad, miniatura del modelo o color, y cómo sale cada fila) y `probar-carro.test.js` (el script del enlace con un service worker y un reloj de mentira, y a dónde entra según el registro). Y `probar-color.test.js` (el panel de verdad en un DOM de mentira: los 13 colores, «Listo», «Su color», cuándo se acaba la prueba, Escape, y que nada llegue al carro). `fotos-reconocer/` (fuera de git) tiene fotos de Wikimedia para probar el reconocedor a mano. |

Decisiones que conviene conocer:

- El carro mira hacia **-Z**, para que "izquierdo" sea -X, el lado del
  conductor en Colombia.
- Entre pieza y pieza hay una junta de unos 2 cm, exagerada a propósito: en
  la pantalla de un celular es lo que deja ver dónde termina una y empieza
  otra.
- La escena se dibuja solo cuando algo cambia, no 60 veces por segundo: en
  el celular eso es batería.
- Los saltos de línea del texto de WhatsApp se construyen con
  `String.fromCharCode(10)` y no con `\n`: en el equipo de Joan las
  herramientas de escritura se comen las barras invertidas (ya rompió
  archivos en otros proyectos).
- El registro va en **IndexedDB y no en localStorage**: una foto reducida
  pesa unos 200 KB y localStorage tope en unos 5 MB en total. El modelo del
  carro es un objeto plano (JSON puro, sin Sets): es el mismo que la semana
  del 26 viaja a la nube.
- El estado de cada pieza lleva `desde`, la fecha del último cambio: la
  nómina de la semana del 26 necesita saber cuándo se terminó cada pieza.
- Los tres colores de estado viven solo en `css/estilos.css`; `visor.js`
  los lee de las variables al arrancar para teñir la chapa en 3D.
- Una placa que vuelve al taller **conserva su historia**: las piezas
  terminadas siguen terminadas y las fotos siguen ahí. Si cada visita debe
  empezar de cero, es decisión de Joan (ver abajo) y un cambio pequeño en
  `abrirCarro` de `visor.js`.
- Quitarle la placa a un carro no lo borra del Garaje: es empezar otro
  carro sin placa. Borrar es solo desde el Garaje, con confirmación, y se
  lleva las fotos.
- El borrador en `localStorage` sigue existiendo como espejo del carro
  abierto: es lo que reabre el mismo carro al recargar, lo que guarda el
  carro sin placa, y lo que mantiene el visor funcionando si IndexedDB no
  abre (entonces la pantalla avisa que solo hay borrador).
- Las carrocerías son **paramétricas, no modelos descargados**: cada borde
  del sedán original se expresó como distancia a un eje, a la punta o a la
  cola (`disposicion` en `carro.js`), así que un Logan de 4,35 m y un Hilux
  de 5,33 m salen del mismo código estirados donde se estira un carro de
  verdad. Los ids de las 17 piezas no cambian entre carrocerías (el registro
  y la nómina siguen hablando de `baul` y `costado`); cambia el nombre que
  ve la persona.
- El reconocedor corre **en el teléfono, sin servidor ni cuenta**: CLIP
  (ViT-B/32 cuantizado, 89 MB) con Transformers.js. Se eligió frente a una
  IA en la nube porque no exige clave de API ni pago por foto, y porque el
  dato de la foto es una sugerencia, no la verdad. Los vectores de texto se
  calculan en el PC (`calcular-etiquetas.mjs`) para que el teléfono no
  tenga que bajar también el modelo de texto. Las candidatas son FAMILIAS
  (Logan, no Logan I y Logan II: con las generaciones sueltas se repartían
  el voto) y solo las 89 "muy comunes": con 400 la línea acertaba 3 de 9.
  Medido con nueve fotos reales: carrocería 6 o 7 de 9 (30 % lo que ve CLIP
  directo, 70 % lo que votan las líneas parecidas), línea 3 o 4 de 9 de
  primera y 4 o 5 de 9 en las tres primeras (el PC y el navegador difieren
  en una foto: el modelo cuantizado no es idéntico). Un reconocedor mejor es
  cuestión de nube y de plata (decisión 8).
- La foto del carro entero se guarda como una foto más, con la pieza
  especial `carro`: así vive en el mismo almacén, se reduce igual y se va
  con el carro al borrarlo.
- **Una sola tarifa, en un solo sitio.** `pagoDePieza` (`tablero.js`) paga
  `TARIFA_PIEZA` a toda pieza terminada, sea de pintura o de latonería,
  exterior o de interior: Joan lo decidió así el 15-oct. Hasta ese momento
  la latonería y el interior salían "por definir" sin valor, porque la
  plata no se inventa. Si algún día la tarifa depende de la pieza (decisión
  3), es un cambio en esa función y nada más. "Queda" (cobro menos
  pintores) no descuenta materiales, y lo dice.
- **La semana es de lunes a domingo**, en hora local, y una pieza cuenta en
  la semana en que pasó a terminada (`desde`), no en la que se marcó. Si se
  reabre y se vuelve a terminar, cuenta en la nueva fecha.
- Los empleados tienen **id estable** (`emp-` + fecha, o `demo-*`): las
  piezas guardan el id, no el nombre, así corregir un nombre no descuadra
  la nómina. Borrar un empleado deja sus piezas "sin pintor asignado", y
  la pestaña Empleados las lista para que alguien las reasigne.
- La base de datos subió a la **versión 2** (almacén `empleados`). Los
  teléfonos con la versión 1 suben solos sin perder carros ni fotos; las
  piezas viejas sin `pintor` salen con `pintor: ''`.
- Lo de demostración lleva `demo: true` en el carro y en el empleado, y las
  placas son DEM001 a DEM006; `cargarDemo` no pisa un carro real con esa
  placa y `quitarDemo` solo borra lo marcado.

## Plan, con fechas

**Desde el 5-dic-2026 el plan vigente es `PLAN-NEGOCIO.md`** (el control del taller, en seis
fases; la fase 1, nombre y diseño, la fase 2, la demostración completa y Trabajos en
tres grupos, y la fase 3, Gastos con el arriendo y los recibos, quedaron hechas el 5-dic y se publicaron el vie 25-dic-2026; la fase 4,
el Panel, y la copia de seguridad, que es de la fase 5, quedaron hechas el vie 25-dic y se publicaron el sáb 26-dic; faltan los modos
Ayudante y Administrador, mar 29-dic). **La mecánica va aparte, por partes**: la 1 (de la foto al video) quedó
hecha el vie 25-dic; la 2 (la orden, el WhatsApp y la página del cliente) y la 3 (la cuenta atrás y «Está listo») no arrancan hasta que un
mecánico de verdad pruebe la 1. La tabla de abajo
es la del plan original de octubre, ya cumplido salvo la nube.

Las fechas asumen que las decisiones de la sección siguiente están tomadas
el lunes 19.

| Cuándo | Qué | Qué puede hacer el taller al terminar |
|---|---|---|
| **Jueves 15-oct** (hecho) | Visor: sedán por piezas, girar, tocar, enviar por WhatsApp. | Mandar una orden de pintura desde el celular. |
| **Lunes 19 a viernes 23-oct** (hecho el jueves 15) | Registro por placa y marca; pantalla **Garaje** con todos los carros; fotos por pieza (cámara del celular, guardadas en el teléfono); estados por pieza: pendiente, en proceso, terminada. | Ver cualquier carro, abrir su 3D y saber qué se trabajó y qué está en curso. |
| **Lunes 26 a viernes 30-oct** (empleados, nómina, historial e indicadores hechos el jueves 15; queda la nube) | Empleados: asignar pintor a cada pieza y marcarla terminada; resumen semanal por pintor con piezas × 90.000. La nube (Supabase, con RLS) para que el dueño y el asistente vean lo mismo desde dos teléfonos. | Pagar la semana con la lista en la mano; el asistente ve la orden en la app, no solo en WhatsApp. |
| **Lunes 2 a viernes 6-nov** (carrocerías y foto hechas el jueves 15; lo instalable, el viernes 16) | Otras carrocerías (hatchback, SUV, camioneta/pick-up: cambia el baúl por la compuerta y el largo); instalable en el celular (PWA primero; APK por enlace como Tu Garantía si hace falta). | Usarla con los carros que de verdad llegan al taller, como una app más. |

El escaneo del carro real, que estaba aquí como "no se va a prometer", se
construyó el 22-oct con los límites de arriba. Lo que NO está en el plan y
no se va a prometer: la forma exacta de un panel o una abolladura desde el
escaneo
(arriba está el porqué), presupuestos al cliente, facturación.

## Lo que solo Joan decide (antes del lunes 19)

1. **¿Es para tu taller o para venderla a talleres?** Hoy da igual; en la
   semana del 26 decide si la nube se arma para un taller o para muchos.
2. **¿Quién marca la pieza terminada?** ¿Cada pintor desde su celular (hace
   falta cuenta por empleado), o el asistente por todos (una sola cuenta)?
3. **¿90.000 es por cualquier pieza?** ¿Un espejo paga igual que un techo?
   Si no, hace falta una tarifa por pieza en el catálogo. Hoy la nómina
   paga 90.000 parejo por cada pieza terminada, latonería e interior
   incluidos (`TARIFA_PIEZA` en `garaje.js`).
4. **¿Qué carrocerías llegan más?** Sedán ya está. Si el 70 % son camionetas,
   la camioneta va antes que el hatchback.
5. **¿El cliente del taller ve algo?** (Una tarjeta "su carro va así" por
   WhatsApp.) Es barato y trae clientes, pero no está en las cuatro semanas.
6. **El nombre.** Decidido por Joan el 5-dic-2026: **Cabina** (las otras propuestas eran
   «Barniz» y «Taller al Día»). Antes de ponerlo en un aviso, un dominio o una factura falta
   consultar el registro de marcas de la SIC: el 5-dic solo se buscó en internet que no hubiera
   otro programa para talleres con ese nombre, y no apareció.
7. **¿Un carro que vuelve al taller empieza de cero?** Hoy conserva la
   historia (piezas terminadas y fotos de la visita anterior). Si lo que el
   taller quiere es "cada visita es una orden nueva", hace falta una orden
   por visita, no solo un carro por placa, y eso cambia la nómina.
8. **¿Basta con que la foto sugiera, o hace falta que acierte casi
   siempre?** Hoy acierta la carrocería 6 o 7 de 9 y el modelo 3 o 4 de 9
   (4 o 5 de 9 entre las tres sugerencias), en el teléfono y gratis. Subir
   a 8 o 9 de 10 exige una IA en la nube (Claude o
   Gemini con la lista de candidatos), que cuesta centavos por foto pero
   necesita una cuenta de API pagada con tarjeta y un servidor que guarde la
   clave: es la semana del 26 (la nube) y una decisión de plata.
9. **¿Cómo se pagan las piezas de interior y la latonería?** DECIDIDO el
   15-oct: pagan los mismos 90.000 que cualquier pieza, al pintor que la
   tiene asignada. Queda una pregunta chica: si la latonería la hace el
   latonero y la pintura el pintor, la pieza tiene UN pintor asignado hoy;
   si hay que pagarle a los dos, hace falta un segundo campo.
10. **¿Qué va en "cobro al cliente"?** Hoy es un solo número por carro, el
    total que pagó. Si el taller cobra por adelantado y el resto al
    entregar, o cobra materiales aparte, hace falta más de un campo, y
    cambian el «queda» del Historial y lo que entró del Panel.

## Trampas conocidas

- **En el iPhone, una descarga desde la app instalada encierra a la persona** (WebKit 290847, sin arreglar al 25-dic-2026): un
  `<a download>` muestra el archivo en una pantalla sin salida. Lo que salga de la app en un iPhone va por
  `navigator.share({ files })` (`js/copia-guardar.js`), que exige un toque de ese instante: un toque arma el archivo y otro lo
  comparte. Y va el archivo solo: con un título o un texto al lado, «Guardar en Archivos» guarda dos cosas.
- **En Android, `navigator.canShare` dice que sí a un `.zip` y `share` falla después.** Chrome no comparte `.zip` ni `.json`. Sirve
  `showSaveFilePicker` (Chrome 132 o más nuevo), que deja escoger Google Drive; donde no exista, una descarga.
- **Lo nuevo que la app guarde tiene que entrar a la copia** (`js/copia.js`), o se pierde con el teléfono sin que nadie lo note. Un
  almacén nuevo en la base hace fallar una prueba; un campo nuevo del carro viaja solo si `crearCarro` lo conoce; una clave nueva de
  `localStorage` no la vigila nadie: hay que acordarse. Si se sube `VERSION_BD`, una app de antes rechaza la copia nueva y pide actualizar.
- **La base puede contestar que sí y arrepentirse al final** (pasa sin espacio): una foto está guardada cuando la transacción termina
  (`oncomplete`), no cuando la petición contesta (`onsuccess`).
- **En el iPhone no se enciende el micrófono de la página** (25-dic-2026). Desde iOS 27 `webkitSpeechRecognition` se prende y no
  entrega una sola palabra (WebKit 321436, abierto al 25-dic-2026). `comoSeDicta` (`js/mecanica/dictado.js`) manda al micrófono del
  teclado. Antes de «arreglarlo» para que salga el botón, probarlo en un iPhone.
- **Lo de mecánica de un carro solo lo escribe `guardarMecanica`** (`js/garaje.js`). `guardar` conserva la que haya en la base aunque
  le pasen otra: el 3D de latonería y la ficha pueden tener abierta una copia del carro de antes de dictarla, y al guardar una
  pieza la borrarían. Un campo nuevo que se escriba desde otra página necesita lo mismo.
- **La mecánica no va en la precarga y también se sella** (25-dic-2026). Lo de `js/mecanica/`, `mecanica.html` y `videos/*.jpg` va en su propio paquete, con su huella
  (`VERSION_MECANICA` en `sw.js`): **cambiar uno de esos archivos también pide `npm run sellar`**. Una prueba sigue los `import` desde
  la página y falla si algo que pide no queda guardado.
- **El service worker no toca los `.mp4`**: Safari los pide por pedazos (`Range`) y no reproduce una respuesta entera sacada de la
  caché. Cada versión de un video queda además para siempre en el historial del repositorio, que es público: corregir el de
  las pastillas suma otros 5,7 MB. Las correcciones del mecánico se juntan y se sube una sola vez.
- **Un video nuevo entra con `revisado: ''`** en `js/mecanica/videos.js`, y así la pantalla dice que es una muestra. Se llena con el
  nombre del mecánico que lo aprobó, nunca antes; el mismo día se corrige `videos/CREDITOS.txt` (una prueba compara los dos).
- **Abrir el carro por dentro prepara un solo sombreador para todas las piezas**, con variables que cambian. Con uno por material, el
  primer cuadro se quedaba pegado mientras el celular los armaba. Si se agrega un material, que use el mismo; y cambiar el tamaño
  del lienzo mientras se preparan los obliga a esperar.
- **Para probar el service worker como en la calle** no sirve `127.0.0.1` (ahí va primero a la red). El banco de la mecánica
  (`pruebas/datos-externos/mecanico-app/`, fuera de git) le da a Edge otra dirección con `--host-resolver-rules` y la marca como segura
  con `--unsafely-treat-insecure-origin-as-secure`. Ahí están `sin-internet.mjs`, `actualizar.mjs` y `salto-viejo.mjs` (un teléfono con
  una versión de antes que recibe la nueva) y `recorrido.mjs` (de la foto al video, como iPhone, Android o computador).
- **La base pasó a la versión 3 y no tiene vuelta atrás** (5-dic-2026, fase 3). `VERSION_BD = 3` en `js/garaje.js` suma los
  almacenes `gastos`, `locales` y `recibos`. Un teléfono que ya abrió la versión 3 no puede volver a abrir la base con una versión
  de la app que pida la 2: IndexedDB contesta `VersionError` y la app no ve nada (los datos siguen ahí, pero esa versión no los
  lee). Por eso, una vez publicada la fase 3 (lo está desde el vie 25-dic-2026), **no se publica encima una versión anterior**; un arreglo va siempre hacia adelante.
  `pruebas/gastos.test.js` arma una base de la versión 2 a mano y comprueba que la subida conserva carros, fotos y empleados.
- **La precarga está a 49 KB de su tope** (25-dic-2026). Pesa 4.145.307 bytes (91 archivos) y `pruebas/instalable.test.js` falla al
  pasar de 4 MiB (4.194.304). Llegó a estar a 31 KB: las cuatro miniaturas viejas de `vehiculos/` que nadie usaba se quitaron el
  25-dic (105 KB), la copia de seguridad gastó 63 y el Panel, 24. Una pantalla del tamaño de Gastos (102 KB) ya no cabe: antes de
  construirla hay que decidir qué sale, o dejarla por fuera como la mecánica. Subir el tope sin mirar es la salida mala: todo lo de
  la precarga se baja de una vez al instalar.
- **El campo de la foto del recibo no lleva `capture`** (`gastos.html`), a propósito: con `capture` el celular solo deja tomar la
  foto, y el recibo del arriendo suele ser un pantallazo de la transferencia que ya está en la galería. El de las fotos de las
  piezas sí lo lleva, porque esas siempre se toman en el momento.
- **Un recibo en PDF no entra**: la hoja contesta «Eso no es una foto. Si el recibo está en PDF, tómale un pantallazo y escoge el
  pantallazo». La app guarda imágenes, reducidas a 1.280 px como las fotos de las piezas; si el celular no tiene memoria de imagen
  para reducirla, la guarda como vino (puede pesar varios megas) en vez de perderla.
- **Los gastos y los recibos viven solo en el teléfono.** Borrar los datos del navegador, desinstalar la app en iPhone o perder el
  teléfono se los lleva, y lo único que los trae de vuelta es una copia de seguridad guardada en OTRA parte (iCloud, Drive): una que
  se quedó en Descargas se pierde con el teléfono. La nota de la pantalla lo dice («se guardan solo en este teléfono»).
- **Abrir una hoja con `showModal()` pone el cursor en el primer campo**, y en el celular eso saca el teclado. En el pago del
  arriendo el primer campo es el valor, que ya viene escrito: el teclado tapaba media hoja cuando lo que faltaba era la foto. Por
  eso el título de la hoja lleva `tabindex="-1"` y recibe el foco al abrir (`abrirForma`, en `js/gastos-pantalla.js`). Una hoja
  nueva cuyo primer campo sí hay que escribir (el nombre de un local) se deja con el cursor en el campo.
- **El aviso «close» de un `<dialog>` llega después de `close()`**, no adentro: lo que la pantalla limpia al cerrar (la hoja en
  curso, la dirección de la foto) pasa una vuelta más tarde. `pruebas/dom-de-mentira.js` lo imita, para que una prueba no pase en
  verde por un orden que el navegador no da.
- **`js/demo.js` y `pruebas/tablero.test.js` están en CRLF; casi todo lo demás, en LF.** Y `grep -c $'\r'` de Git Bash contesta 0
  aunque el archivo sea CRLF: los finales de renglón se miran leyendo los bytes (con Python o con Node), no con `grep`. Un parche
  que busca un texto de varios renglones tiene que comparar sin los `\r` y escribir con los que el archivo ya tenía.
- **La demostración de Gastos tiene dos relojes** (`js/demo-gastos.js`): las compras van por semanas hacia atrás desde hoy, como
  los carros, y el arriendo y los servicios van por mes de calendario. Las cifras del plan (noviembre, la semana del 30-nov) solo
  salen exactas cargándola en esa semana; `pruebas/gastos.test.js` vigila además que cualquier día del mes dé algo coherente (nada
  pagado en el futuro, un solo pago de arriendo por local y mes).
- **El nombre y los colores viven en más de un sitio** (5-dic-2026). «Cabina» está en `js/marca.js`, en el `<title>` y el
  `apple-mobile-web-app-title` de las cuatro páginas (desde el 5-dic, también `gastos.html`) y en el manifest. El negro del letrero (`--letrero`) y el carbón del fondo
  (`--fondo`) están además escritos a mano donde el CSS no llega: el `theme-color` de las páginas, el manifest, `js/visor.js`,
  `js/piso-vitrina.js` y `herramientas/generar-iconos.mjs` (después de cambiarlos ahí, `npm run iconos`).
  `pruebas/letrero.test.js` falla si alguno se separa. Lo que NO se renombra nunca: el `id` del manifest (`taller-pintura`), la
  base, las claves `taller-…` y el prefijo de las cachés. Son lo que le dice al teléfono que es la misma app con los mismos datos.
- **Un teléfono que ya la tiene instalada conserva bajo el icono el nombre y el dibujo viejos** («Taller», naranja) hasta que se
  desinstale y se vuelva a instalar: Android a veces los refresca solo, días después; iPhone, nunca. Por dentro sí cambia todo con
  la actualización de siempre.
- **Las secuencias de escape de Unicode (barra invertida, u y cuatro cifras) tampoco sobreviven a las herramientas de
  escritura** de este equipo: el 5-dic, tres expresiones regulares de `js/marca.js` llegaron al disco con el carácter mismo en vez
  de su secuencia, y uno era un separador de línea, que dentro de una expresión regular es un error de sintaxis. Los caracteres
  raros se nombran por su número (`String.fromCharCode(0x2028)`), como ya se hacía con el salto de línea en `js/estado.js`.
- **Un texto que no parte renglón ensancha la página entera** si la columna de la rejilla del `body` es automática: un nombre de
  taller de 40 letras llevaba el letrero, las pestañas y la página a 371 px en un celular de 320. Por eso `.pagina-garaje` lleva
  `grid-template-columns: minmax(0, 1fr)`, igual que `.pagina-visor`; con eso el nombre se corta con puntos y nada se mueve.
- **Para saber si un texto cabe, se mide el texto** (un rango, `getBoundingClientRect`) contra el ancho de su caja, no
  `scrollWidth` contra `clientWidth`: un texto que cabe justo da a veces un píxel de más por el redondeo, y la letra del letrero
  bajaba hasta la más chica sin necesidad (`cabe()` en `js/letrero.js`).
- **Las miniaturas de `vehiculos/` se rehicieron el 5-dic con el carbón nuevo** (fase 2): las tres de la tabla
  (`chevrolet-captiva-2020-v2.jpg`, `renault-logan-ii-2020-v3.jpg`, `chevrolet-spark-gt-2014-v3.jpg`), sacadas otra vez de la app
  con `pruebas/datos-externos/diseno-escaneo/probar-vehiculos.mjs miniatura <n>` (fuera de git). Conservan el nombre, que es el del
  GLB: el sello de `sw.js` va por los bytes, así que los teléfonos las reciben con la versión nueva. Las otras cuatro `.jpg` de la
  carpeta (las de los GLB anteriores del Logan y la Spark), que ya nadie usaba, se quitaron el 25-dic-2026 con su parte de
  `vehiculos/CREDITOS.txt`. El sello mete a la precarga todo `vehiculos/*.jpg`: una que ya no se use hay que borrarla.
- **Una clase nueva se busca antes en `css/estilos.css`** (5-dic-2026, dos veces el mismo día). El interruptor «Del taller ·
  Demostración» salió con la clase `vistas`, que ya era la de los botones de vista del 3D (Frente, Izquierdo…): heredó su relleno y
  quedó corrido. Y la barra de las gráficas de Indicadores (ya no están) se llamaba `.barra`, como la de arriba de la app: heredaba su relleno y
  su raya, y una semana en cero medía 19 px. La hoja es una sola para las tres páginas; un nombre corto casi siempre ya está tomado.
  Y van tres (25-dic): una sección con `id="lista"` heredó lo de la lista de piezas del visor, y sus pasos salieron como fichas, con
  los números encima del texto. Las pruebas de pantalla no miran estilos y pasaban en verde. Por eso `pruebas/copia-pantalla.test.js`
  trae `leCaen`, que cruza los nombres de una página con la hoja: una página nueva se prueba igual.
- **Un alto en % dentro de una columna flexible no es el % de lo que queda libre.** Cada barra de las gráficas medía un % del alto
  ENTERO de su columna, donde también van la cifra y la fecha: la más alta no cabía, el navegador la encogía (`flex-shrink`), y todas
  las semanas buenas terminaban del mismo alto. Hoy el hueco de arriba y la barra se reparten el sitio libre con `flex-grow` (la
  parte de la barra y lo que le falta para 1). Con la demostración vieja no se veía: solo dos semanas tenían datos.
- **Una rejilla de tres columnas no cabe en un celular de 320.** La fila de la lista tenía foto, placa y fecha en un mismo
  renglón: 88 + 75 + 55 px de contenido que no se puede partir, más los espacios, en unos 226 px. Lo que no cabe en una rejilla no se
  achica: se sale. Hoy son dos columnas y la fecha va debajo de la placa. Se mide con
  `pruebas/datos-externos/fase2-trabajos/capturar.mjs medir` (320, 360, 390 y 412 px), que compara cada texto con su tarjeta.
- **Las pruebas de pantalla comparten los nodos de mentira, y con ellos los oyentes.** Cada prueba importa el módulo de la pantalla
  con un `?sufijo` para tener una copia nueva, pero si el DOM de mentira es el mismo, los botones conservan los oyentes de todas las
  copias anteriores: un clic lo atienden todas, y la primera puede vaciar el campo que la última iba a leer. `tableroCon`, en
  `pruebas/vehiculos.test.js`, empieza con `nodos.clear()`.
- **Cambiar un GLB de `modelos/` es cambiar también su `sha256` en la tabla.** La caché `modelos-de-carros` no vuelve a
  preguntar por lo que ya tiene; lo que hace llegar el nuevo es que el de la caché ya no da la huella. Sin cambiarla, los teléfonos que lo
  bajen lo rechazan ("Lo que llegó no es el modelo") y `npm test` falla. En http, sin `crypto.subtle`, no se compara nada: ahí
  sigue haciendo falta otro nombre de archivo. Para no pensarlo, una versión nueva lleva otro nombre y su `archivo` en la tabla; lo viejo se borra solo de la caché del teléfono. El archivo viejo de `modelos/` se queda una publicación más: un teléfono con la versión anterior de la app lo sigue pidiendo hasta que acepte la actualización.
- **Publicar una versión nueva son tres pasos, no uno.** El service worker
  guarda la app en el teléfono y la sirve de ahí sin mirar la red; el
  navegador solo se entera de que hay versión nueva cuando cambia `sw.js`.
  Por eso, antes de cada `git push`: `npm test` en verde, **`npm run
  sellar`** (reescribe en `sw.js` la lista de archivos y la huella de su
  contenido) y commit. Si se olvida el sello, los teléfonos se quedan con la
  versión vieja para siempre y nadie se entera; la prueba
  `instalable.test.js` falla para que no se olvide. La versión llega al
  teléfono la próxima vez que abre la app con internet (GitHub Pages tarda
  hasta 10 minutos en servir lo nuevo) y se aplica cuando la persona toca la
  franja naranja del Garaje.
- **Si encima de lo aprobado hay commits de otra sesión, se sube el commit por su nombre** (25-dic-2026, al publicar las fases 1 a 3
  de Cabina con un commit del mecánico encima y el árbol de trabajo a medio editar). `git push origin <commit>:refs/heads/master`
  sube hasta ese commit y deja lo demás en el PC. Las pruebas y el sello se corren antes en una copia limpia de ESE commit
  (`git -c core.autocrlf=false archive <commit> | tar -x -C <carpeta>`, con `node_modules` enlazado; el enlace se quita con
  `cmd /c rmdir` antes de borrar la copia), no en el árbol de trabajo. Y si entre probar y publicar pasaron días, se vuelve a mirar
  con la fecha del día: la demostración se arma con fechas relativas a hoy (el 5-dic había un arriendo por pagar; el 25, ninguno).
  Las herramientas quedaron en `pruebas/datos-externos/publicar-25-dic/` (fuera de git): `fechas.mjs` (la demostración cargada en
  diez fechas, cruzando el año), `vivo.mjs` (cada archivo de la dirección pública contra el del commit, byte por byte) y
  `vivo-fotos.mjs` (la dirección pública en un Edge sin ventana: que guarde entera la precarga, cargue la demostración y abra sin internet).
- **Antes de subir se deja esperando un teléfono que ya tiene la versión de la calle** (26-dic-2026): `publicar-26-dic/en-vivo-actualizar.mjs`
  (en `pruebas/datos-externos/`, fuera de git) entra a la dirección pública, guarda un taller y espera; cuando sale la nueva mira que avise,
  que espere el toque, que no pierda nada y que la copia de seguridad vaya y vuelva. Con `VIEJA=<carpeta>` y `RAIZ=<carpeta>` se ensaya
  en el PC sin tocar la calle. Los recorridos del Panel, de la copia y de la mecánica corren contra la dirección pública con
  `BASE=<dirección>/`.
- **El 3D en Edge sin ventana se puede quedar pegado por la tarjeta de video de este PC** (25-dic-2026): con `--use-angle=d3d11` no termina
  de armar el segundo sombreador y parece un error de la app. El banco lo dibuja por programa (`--use-angle=swiftshader`); para medir
  velocidad con la tarjeta de verdad, `TARJETA=1`.
- En el PC (`127.0.0.1`) el service worker va **primero a la red** y usa su
  caché solo si el servidor está apagado; en la dirección pública es al
  revés (caché primero). Si fuera caché primero también en el PC, editar un
  archivo no se vería al recargar. El panel de Claude conserva el service
  worker entre sesiones: si una pantalla sale vieja con el servidor apagado,
  es la caché, no el código. En `http://192.168.x.x` no hay service worker
  (http plano no es contexto seguro) y la app abre igual, sin instalar.
- El motor ONNX (`ort-*.wasm/.mjs`, 39 MB) **no se precarga**: el Garaje y
  el 3D no lo necesitan. Se guarda en su propia caché (`taller-motor-*`) la
  primera vez que alguien toca "Nuevo carro con foto" con internet, y una
  versión nueva de la app no lo vuelve a bajar. El modelo de 89 MB lo guarda
  Transformers.js en la suya (`transformers-cache`) y el service worker no se
  mete con Hugging Face ni con esa caché: lo que no es de la app pasa de largo.
- `display: standalone` quita la barra del navegador, y en iPhone también el
  botón de atrás: toda pantalla tiene que tener su camino de vuelta en la
  propia página (hoy lo tienen: "‹ Garaje" y las pestañas). Y en iPhone la
  app de la pantalla de inicio tiene su propio almacén, aparte de Safari.
- Las rutas de lo instalable son **relativas** (`manifest.webmanifest`,
  `iconos/...`, `new URL('../sw.js', import.meta.url)`): en GitHub Pages la
  app vive bajo `/taller/`, y un `/sw.js` o `/manifest.webmanifest`
  apuntaría a la raíz del dominio, donde no hay nada. La prueba revisa que
  ninguna página tenga `href="/` ni `src="/`.
- Con el panel del navegador de Claude **oculto**, la página deja de dibujar
  (el navegador pausa los cuadros) y las capturas fallan; no es un defecto
  de la app. Las pruebas por JavaScript sí corren.
- `node --test pruebas/` no funciona en Node 22 (toma la carpeta como
  archivo). Es `node --test` a secas, que busca `*.test.js` solo.
- El servidor no se recarga solo: si se edita `herramientas/servidor.js`
  hay que pararlo y volverlo a arrancar. La primera versión moría con una
  URL mal formada (`/%`) y la prueba la hizo contra el proceso viejo.
- Al volver de WhatsApp, Android puede haber tirado el contexto WebGL. El
  visor lo recupera (regenera el entorno y pide un cuadro); si alguna vez
  el carro vuelve negro, es ahí donde hay que mirar.
- La inercia del giro se frena tocando la pantalla; ese toque no marca
  nada. Es a propósito (si no, marcaba la pieza que pasaba bajo el dedo).
- Los carros viven en el **origen** del navegador: `http://127.0.0.1:8310`
  y `http://192.168.x.x:8310` son dos Garajes distintos, y el celular tiene
  el suyo. Hasta la nube (semana del 26) no se comparten.
- Al abrir por primera vez esta versión, el borrador viejo (si tenía placa)
  pasa al Garaje como carro: si aparece un carro que nadie registró, es ese.
- `?placa=` en la URL manda sobre el borrador; al cambiar la placa en la
  barra, la URL se reescribe para que recargar traiga el mismo carro.
- **Al abrir un carro, el 3D pinta primero el borrador (el último que se vio) y después el que se pidió.** Medido el 25-dic-2026: tarda
  de medio segundo a uno y medio. Hasta ese día en ese rato se podía tocar todo: quien abría los datos ahí y guardaba le ponía al carro
  nuevo la marca, el cobro y la entrega del anterior, y esa plata quedaba contada dos veces. Ahora la barra (menos «‹ Trabajos»), el
  lienzo, las vistas y la hoja van con `inert` hasta que `arrancar()` tenga el carro que se pidió. A los 3 segundos la página dice que
  el celular se está demorando, y si el registro no contesta se suelta a los 10, con el carro pedido como borrador y su aviso de siempre.
  **Un botón nuevo en `index.html` tiene que quedar dentro de una de esas partes**: lo vigila `pruebas/visor-espera.test.js`, y con el
  dedo se probó en Edge sin ventana (`pruebas/datos-externos/panel/visor-suelta.mjs`, fuera de git) con el registro bien, lento, dañado
  y colgado.
- En el computador, `capture="environment"` abre el selector de archivos,
  no una cámara: para probar sirve igual.
- Con el panel de Claude oculto, Chrome también frena los temporizadores y
  los eventos encolados (el `close` del diálogo de la foto llegó después de
  200 ms): una prueba que mire demasiado pronto ve la foto grande abierta.
- `fake-indexeddb` clona los Blobs con el `structuredClone` de Node; con
  Node 22 funciona. Con un Node más viejo las pruebas de fotos podrían
  fallar por eso y no por el código.
- `node --test` a secas también corre las pruebas que traen los paquetes de
  `node_modules` (Transformers.js arrastra una con 450 pruebas ajenas): por
  eso `npm test` es `node --test pruebas/*.test.js`.
- De Transformers.js hay que copiar `transformers.min.js`, no
  `transformers.web.min.js`: el "web" es para empaquetadores e importa
  `onnxruntime-web` por nombre, y el navegador no sabe resolverlo. El bundle
  completo busca `ort-wasm-simd-threaded.asyncify.*` en la carpeta que diga
  `env.backends.onnx.wasm.wasmPaths`, y esos archivos tienen que ser de la
  versión exacta de ONNX Runtime que pide Transformers.js (está en su
  `package.json`); con otra versión el motor no carga.
- `imagen.decode()` de un `<img>` se queda esperando para siempre si la
  pestaña está tapada (el panel de Claude oculto, por ejemplo): por eso las
  fotos se decodifican con `createImageBitmap`, que no depende de que la
  página dibuje.
- Desde el frente, un sedán y un hatchback son el mismo carro para
  cualquier IA: el baúl está atrás. Si la foto se toma de tres cuartos
  (frente y lado), la carrocería acierta más.
- Las URL temporales de las miniaturas (`URL.createObjectURL`) no se
  liberan al repintar la tira sino cuando la foto sale de la lista: si se
  liberaban antes, las imágenes que aún no habían cargado fallaban con
  `ERR_FILE_NOT_FOUND` en la consola.
- El toque salta los adornos (`userData.decorativo`) pero no el vidrio ni
  las llantas: tocar una manija marca la puerta; tocar el vidrio no marca la
  puerta del otro lado.
- Los manejadores del gesto de abrir van en **fase de captura** sobre el
  lienzo: así corren antes que los de OrbitControls (que escuchan el mismo
  lienzo) y pueden apagar los controles antes de que el giro arranque con
  ese dedo. Si fueran normales, OrbitControls ya habría empezado a girar.
- Al medir una pieza que cuelga de una bisagra hay que actualizar primero
  la bisagra (`updateWorldMatrix(true, true)`): `Box3.setFromObject` solo
  actualiza la malla con la matriz vieja del padre, y la puerta "abierta"
  salía donde estaba cerrada.
- Con el panel de Claude tapado, `requestAnimationFrame` no corre: las
  animaciones (la cámara yendo a una vista, una puerta abriéndose) se
  quedan quietas hasta que algo pinta. Las coordenadas de una pieza en
  pantalla, calculadas en ese estado, son de donde la cámara venía, no de
  donde iba; un arrastre de prueba cayó en otra parte por eso.
- La dirección del PC para el celular sale de `ipconfig` como "Dirección
  IPv4" del adaptador Wi-Fi (los nombres salen en español y con la ñ rota).
- Una malla puede llevar una **lista** de materiales (la placa con número:
  uno por cara). Al cambiar de carro, el visor libera geometrías y
  materiales, y `material.dispose()` sobre la lista reventaba el visor
  entero al abrir otro carro con el borrador de uno que tenía placa. Se
  liberan uno por uno, textura incluida.
- `Three.Color` guarda los colores en lineal: el verde de `#ffd83d` lee
  0,69, no 0,85. Una prueba que compare canales contra el hex se equivoca;
  comparar `getHexString()`.
- La demostración se ofrece siempre que no esté cargada, no solo con el
  Garaje vacío: Joan ya tiene su Captiva y aun así quiere ver los carros
  demo al lado (decisión del 15-oct, y el 9-nov volvió a pedir "vehículos en
  garaje como demo de prueba"). Del 5 al 9-nov estuvo escondida debajo de
  carros reales por una revisión (`db72438`), sin que él lo decidiera. Dice
  cuántos de sus carros salen en 3D de verdad.
- La placa de la Captiva de Joan, en su foto de tres cuartos, sale **más
  alta que ancha** (0,56): una placa vista en ángulo no tiene proporción
  de placa. Por eso el filtro de proporción va de 0,45 a 3,8 y la forma la
  decide otra cosa: los huecos encerrados (las letras).
- A 360 px de ancho las letras de una placa chica no se resuelven y los
  huecos no existen; a 640 sí, y sigue tardando 70 ms.
- **Desmarcar no es lo contrario de marcar: una pieza marcada puede valer
  plata.** Terminada y con pintor son 90.000 pesos en la nómina de su semana.
  La regla vive en `garaje.js` y no en la pantalla: `alternarPieza` se niega a
  borrar lo que no sea pendiente y sin pintor (`seQuitaConUnToque`), así que un
  botón nuevo que la llame no puede volver a borrar plata de un toque. Para
  quitar de verdad está `quitarPieza`, y solo después del `confirm` con
  `textoParaQuitar`. `diseno-escaneo/probar-desmarcar.mjs` lo prueba con toques
  en Edge sin ventana (y la orden de WhatsApp); con `RAIZ_APP` apuntando a una
  copia de antes del arreglo (`git archive`), cae.
- **Tesseract no lee texto inclinado**: con la placa a 30° devolvía basura
  o nada. Enderezada por sus esquinas (homografía) lee. El lector ONNX
  tampoco: siempre se endereza antes.
- Ni Tesseract ni fast-plate-ocr distinguen la X de la K en esa placa en
  ángulo (los dos leen JRK248). Con la foto de frente no pasa (56 de 60 en
  placas colombianas de ejemplo). El campo queda como propuesta.
- `RawImage.toBlob()` de Transformers.js no existe en Node: para pasar una
  imagen a otro programa en el PC hay que guardarla con `save()`.
- Wikimedia Commons devuelve **429** si se le pide rápido (las búsquedas de
  los agentes de investigación más un barrido de categorías lo dispararon):
  una petición por segundo, User-Agent que diga quién es, y esperar si dice
  que no. El 16-oct no alcanzó: queda para otro día.
- Los **prototipos de imagen** de un dataset ajeno no se parecen a las
  fotos del taller: el dataset trae emblemas cromados de cerca y el
  prototipo de Mercedes/Hyundai/Honda se lleva recortes de otras marcas.
  Más certeza no es lo mismo que más aciertos: con prototipos la
  probabilidad media subía y los aciertos bajaban. Medir siempre las dos.
- **`scheduler.yield()` no sirve para ceder el turno durante el barrido**:
  en Chrome su continuación pasa por delante de los temporizadores y, medido
  en el panel, ningún `setTimeout` de la página corrió en los 11 s del
  barrido. Sin ceder nada era peor: la página no pintaba el avance ni
  atendía el toque que debía cortarlo. `cederTurno` usa `setTimeout(0)`.
  Para comprobarlo: un `setInterval` desde la consola que lea la pista
  sobre la foto; si no ve el avance, el teléfono tampoco lo pintará.
- **Las cabeceras de aislamiento van en la página Y en los scripts de los
  workers**: los hilos de ONNX son workers que cargan su propio `.mjs`, y
  en una página aislada un worker sin COEP no arranca. Pero NO en todo: el
  service worker no debe rehacer la respuesta del `.wasm` (27 MB), porque
  Chrome guarda junto a la caché el código ya compilado y con una
  respuesta nueva lo recompilaría en cada carga. Y nada de otro origen en
  las páginas (fuentes, imágenes, scripts de CDN): COEP lo bloquearía.
  Hugging Face pasa porque va por `fetch` con CORS.
- **No culpar a los hilos de lo que es la red**: el primer intento anotaba
  "un hilo" ante cualquier fallo, también sin internet o con Hugging Face
  diciendo 429. Ahora solo cuenta un fallo después de que el modelo bajó
  entero, que no sea de red, y el recuerdo vence a la semana.
- Las pasadas extra de la placa (sombra, 960 px) **encontraban de todo**
  antes de cerrarlas: una llanta, carretera, hojas. Una mancha pegada al
  borde izquierdo o derecho de la foto nunca fue placa en las 46 fotos.
- **three.js 0.169 revienta con una sesión WebXR que traiga
  `depth-sensing`** si se la pasa a `renderer.xr` (llama la profundidad de la
  GPU sin mirar el modo; se arregló en la r173). El escáner no usa
  `renderer.xr`: lienzo WebGL propio que solo limpia la pantalla, y la
  profundidad se lee en la CPU.
- En Chrome para Android, **`local-floor` es una altura fija de 1,2 m**, no
  el piso: el escáner usa `local` y saca el piso de los datos.
- Las muestras oficiales de WebXR (`webxr-samples/proposals/phone-ar-depth`)
  usan nombres viejos (`getDepth`, `normTextureFromNormView`) que ya no
  existen: no copiarlas.
- Una **clave de tres índices empaquetada en un número** tiene que caber en 53
  bits: con 21 bits por eje (63) dos celdas distintas compartían clave y un
  estorbo a un metro quedaba "pegado" al carro. Van 17 por eje.
- **Medir con percentiles extremos es medir el ruido**: con 4 cm de ruido el
  ancho salía 11 cm de más. Las caras se miden con la mediana de sus puntos
  más externos.
- El color por vértice se guarda en sRGB (0-255, como viene) y Three.js lo
  quiere en lineal: sin convertir, el vino tinto salía rosado.
- Rehacer una malla desde sus vértices (densidad + surface nets) la vuelve
  una cáscara de doble capa, gris y más gorda: las mallas grandes se
  simplifican agrupando vértices.
- **Una prueba que mira la punta más baja no ve un carro al revés** si las
  dos puntas son bajas (camioneta): la orientación se prueba mirando dónde
  quedan el capó y el espejo izquierdo de verdad, en las cuatro carrocerías.
- `node --test` cuenta aparte las pruebas **canceladas** (una promesa que
  nunca se resuelve): el resumen puede decir "fail 0" con un "not ok"
  arriba. Mirar siempre `# cancelled`.
- **Scaniverse gratis es "no comercial"** (sus términos del 20-feb-2026) y
  Polycam pide permiso escrito para integrarlo con otra app: la pantalla
  solo nombra RealityScan. En Android, RealityScan guarda el GLB en
  `Android/data/`, que el selector de archivos de Android 11+ no muestra: no
  está probado que se pueda subir desde ahí.
- Son dos instancias de ONNX Runtime en la página (la de Transformers.js y
  la del lector de placas, misma versión, mismo `.wasm`): el navegador baja
  el wasm una vez pero lo instancia dos veces en memoria. Si en un teléfono
  flojo faltara memoria, el lector de placas es el que se puede apagar.
- GitHub **bloqueó el primer push** ("Push cannot contain secrets"): dentro
  de `transformers.min.js` hay una cadena que su detector toma por una
  clave de Mistral. Es el paquete de npm byte a byte (se comparó con
  `node_modules`), un falso positivo. Se marcó como tal en la página que
  GitHub da en el mensaje del push (hay que estar conectado con la cuenta
  de Joan), y el push pasó. Si alguna vez se actualiza Transformers.js,
  puede volver a pasar.
- GitHub Pages sirve `.mjs` como `text/javascript` y `.wasm` como
  `application/wasm` (comprobado el 15-oct): el motor del reconocedor
  carga igual que con `herramientas/servidor.js`.
- A CLIP la palabra "Chevrolet" le suena a carro entero, no a emblema: con
  frases de solo el nombre, el corbatín salía al 8 % y el rombo de Renault
  igual. Describir la FORMA del logo en las frases ("the gold Chevrolet
  bowtie emblem") lo subió a 29 % con ventaja clara, y la medición pasó de
  7 a 8 de 10. Si una marca nueva falla, lo primero es describir su logo
  en `DESCRIPCION_LOGO` (`js/logo.js`) y regenerar las etiquetas.
- **Lo hecho a mano manda** en la ficha de la foto. Cada dato lleva de dónde
  salió (`lineaPor`, `carroceriaPor`, `marcaPor`: 'mano', 'app', 'logo'):
  la app solo elige sola donde la persona no eligió, solo reemplaza lo que
  ella misma propuso, y el logo no pisa una línea escrita de otra marca (lo
  dice: "El logo parecía Chevrolet; si es, tócala arriba"). Una revisión
  con tres lentes (15-oct) encontró trece formas de pisar lo de la persona
  —"Abrir en 3D" releyendo el campo y perdiendo la carrocería tocada,
  escribir "captiva" con la marca ya puesta y guardar marca "captiva" sin
  línea, el logo borrando un "Renault Logan" escrito mientras miraba—; todas
  salían de no distinguir lo de la app de lo de la persona. `entradaEscrita`
  (`catalogo.js`) entiende "captiva" cuando la marca ya se sabe.
- El toque sobre la foto se convierte a un punto de la foto REAL
  (`puntoEnFoto`): la foto se muestra entera con `object-fit: contain`, con
  franjas vacías a los lados; un toque en la franja no es foto y se ignora.
  Con `object-fit: cover` (como estaba) el toque habría caído en otro sitio.

### Cuatro defectos de la revisión del 5 y 6 de noviembre (arreglados el 9)

Cada uno tiene una prueba en Node que fallaba con el código de antes, y los cuatro se comprobaron antes y después en
Edge sin ventana, con la app de verdad (`pruebas/datos-externos/diseno-escaneo/probar-revision-9nov.mjs`, fuera de git).

- **La línea larga se cortaba en Datos del carro.** El campo Línea del visor cortaba a 40 letras y 53 líneas del
  catálogo miden más (la más larga, 65): escrita o elegida, quedaba "Mitsubishi Montero clásico Wagon 5 puert", no
  casaba con el catálogo y el carro no tomaba ni su marca, ni su carrocería, ni sus medidas. Ahora corta a 70, como la
  marca del Garaje. Si el catálogo crece con un nombre más largo, `catalogo-en-pantalla.test.js` lo dice.
- **Dos carros angostos salían 40 cm más anchos.** La Super Carry y el Daihatsu Move miden 1.395 mm y el tope era 1,40:
  caían al ancho típico. El tope bajó a 1,39.
- **Cinco vans siguen con la SUV típica, a propósito: lo decide Joan.** Las tres Sprinter, la Master y la Ducato miden
  de 2,5 a 2,73 m de alto y hasta 6,97 de largo, fuera de los topes, así que salen como una SUV de 4,34 m. Se probó
  dejarlas pasar: la SUV estirada a su tamaño sale con el capó en rampa y los espejos y una tapa flotando como aletas,
  peor que la típica. Lo que les falta es una carrocería de van, y eso es trabajo nuevo. Mientras tanto, la ficha del
  visor dice "6,96 m · carrocería de referencia" con un dibujo de 4,34. El Twizy (un cuatriciclo de 2,34 m) también va
  con las típicas: un sedán tan corto tendría puertas de 16 cm.
- **Toques que marcaban lo de adentro con todo cerrado.** Un rayo casi paralelo a la lata entraba por la junta y marcaba
  el vano del motor, el del baúl, un marco o una cara de adentro: en Edge, cada 4 px en las seis vistas, del 0,37 al
  0,48 % de los toques sobre el carro, y una pieza de más son 90.000 pesos. Ahora lo de adentro solo le contesta al dedo
  con su bisagra abierta más de 0,03 rad, como ya hacía el carro nuevo (`soloAbierta`): 0 en las tres carrocerías. Solo
  cambia a quién le contesta el rayo, no la forma: subir `kona.glb` da los mismos números que antes, pieza por pieza. El
  piso del platón y la compuerta del platón por dentro siguen marcándose con todo cerrado: se ven desde arriba.
- **Visto de paso, sin tocar: el marco de puertas del sedán y de la SUV casi no se deja marcar ni con las puertas
  abiertas.** Lo tapa por fuera el bloque oscuro del relleno (`userData.relleno`, a ±0,84 m en el sedán; el marco va a
  ±0,80). Es de antes y es forma del carro, que también es la plantilla de los escaneos.
- **La lista de líneas del Garaje quedaba de una sola marca.** Es una lista para dos campos: la marca del formulario por
  placa y la línea de "Nuevo carro con foto". Al elegir la marca en la ficha se queda con esa marca, y si la persona
  cancelaba (o tocaba Escape o atrás) el formulario por placa seguía ofreciendo, por ejemplo, solo las 72 de Chevrolet.
  Ahora vuelve entera al cerrar la ficha, por donde se cierre.

## Créditos

**De dónde puede salir la foto de un modelo** (`herramientas/credito-fotos.mjs`, con `pruebas/credito-fotos.test.js`). Cada foto
de un crédito enlaza a su página de Wikimedia Commons o, desde el 14-nov-2026, al archivo de la base de pruebas de la NHTSA
(`https://nrd-static.nhtsa.dot.gov/photos/vehdb/...`), porque esas fotos casi nunca están en Commons. A ningún otro sitio.

- Una foto del archivo de la NHTSA solo vale si el crédito nombra a la NHTSA como autora y enlaza a sus términos: su permiso
  es ser obra del gobierno de EE. UU., y nadie más lo puede dar.
- La fuente que la pantalla muestra entre paréntesis tiene que nombrar el sitio al que de verdad llevan los enlaces. Sin esa
  regla, un carro con fotos de la NHTSA podía salir diciendo «(Wikimedia Commons)» sin que nada fallara.
- El nombre de la licencia sale una sola vez en el crédito: repetido, se lee dos veces y solo una lleva el enlace. Hasta el
  18-nov era peor: las dos pantallas (el diálogo de Escanear y la pestaña Vehículos) partían el texto por ese nombre y se
  quedaban con dos pedazos, y el «No es un modelo oficial…» desaparecía. Ahora lo parten donde se arma, con
  `partesDelCredito` (`js/modelos-catalogo.js`), y no se pierde nada aunque una licencia repetida se cuele.
- El enlace es el de la foto: no vale uno con `..`, con `?` o con `#`, que se queda en el mismo sitio y lleva a otra página.
- La regla va en `herramientas/` y no en `js/`: la app no la usa al andar, y así no cambia la precarga ni el sello.
- Sigue abierta, para el abogado, la duda de que las fotos de la NHTSA las toma un contratista.

**El modelo de la Chevrolet Captiva LT 2020** (`modelos/chevrolet-captiva-2020-v2.glb`; la primera versión, `modelos/chevrolet-captiva-2020.glb`, se borró el 18-nov, como estaba previsto desde el 16: la pedía solo un teléfono que no hubiera tocado «Actualizar» desde el 6-nov, y ese ve la carrocería de referencia hasta que actualice) está hecho con siete fotos de
**Autosdeprimera**, de Wikimedia Commons, con licencia
[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Se modificaron: recoloreadas y pegadas sobre una forma 3D; capó y techo pintados aparte, y un brillo calculado encima.
En la app salen en el color que diga la ficha. El crédito también se ve en el diálogo de Escanear, y va al lado del
archivo en `modelos/CREDITOS.txt`, porque el GLB se puede bajar suelto. No es un modelo oficial: Chevrolet es marca de General Motors, y ni la marca ni el autor de las fotos tienen relación con esta app.

- [Chevrolet Captiva 2020 (Colombia) front view 1.png](https://commons.wikimedia.org/wiki/File:Chevrolet_Captiva_2020_(Colombia)_front_view_1.png)
- [Chevrolet Captiva 2020 (Colombia) front view 2.png](https://commons.wikimedia.org/wiki/File:Chevrolet_Captiva_2020_(Colombia)_front_view_2.png)
- [Chevrolet Captiva 2020 (Colombia) front view 3.png](https://commons.wikimedia.org/wiki/File:Chevrolet_Captiva_2020_(Colombia)_front_view_3.png)
- [Chevrolet Captiva 2020 (Colombia) front view 4.png](https://commons.wikimedia.org/wiki/File:Chevrolet_Captiva_2020_(Colombia)_front_view_4.png)
- [Chevrolet Captiva 2020 (Colombia) front view 5.png](https://commons.wikimedia.org/wiki/File:Chevrolet_Captiva_2020_(Colombia)_front_view_5.png)
- [Chevrolet Captiva 2020 (Colombia) side view.png](https://commons.wikimedia.org/wiki/File:Chevrolet_Captiva_2020_(Colombia)_side_view.png)
- [Chevrolet Captiva 2020 (Colombia) rear view.png](https://commons.wikimedia.org/wiki/File:Chevrolet_Captiva_2020_(Colombia)_rear_view.png)

**Los modelos del Renault Logan II Intens 2020 y de la Chevrolet Spark GT 1LS 2014** (`modelos/renault-logan-ii-2020.glb` y
`modelos/chevrolet-spark-gt-2014.glb`, hechos con la herramienta de carros en lote el 12-nov). El Logan, con cuatro fotos de
**Autosdeprimera**, de Wikimedia Commons, con licencia [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). La Spark, con
dos fotos de la **NHTSA** (National Highway Traffic Safety Administration, EE. UU.), de Wikimedia Commons, en dominio público
([términos de la NHTSA](https://www.nhtsa.gov/about-nhtsa/terms-use)); otras seis fotos de la misma prueba solo dieron la
silueta. Se modificaron: pegadas sobre una forma 3D sacada de sus siluetas; en el Logan, con la placa tapada. La lista de las
fotos, con sus enlaces, va en `modelos/CREDITOS.txt`. No son modelos oficiales: Renault es marca de Renault s.a.s., Chevrolet es
marca de General Motors, y ni las marcas ni los autores de las fotos tienen relación con esta app.

**El video de las pastillas** (`videos/pastillas-delanteras.mp4`, 25-dic-2026) muestra la Captiva de arriba: las mismas fotos de
**Autosdeprimera**, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), modificadas. El video lo dice en su última imagen, y
`videos/CREDITOS.txt` va al lado porque se puede bajar suelto. Las piezas de adentro y el movimiento los dibuja el código de esta app. La
voz es sintética: la hizo [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (licencia Apache 2.0); no es la de una persona.
