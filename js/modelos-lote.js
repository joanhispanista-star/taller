// Los modelos de catálogo hechos con la herramienta de carros en lote (fg-trabajo/lote, fuera del repo). ESTE ARCHIVO LO
// ESCRIBE LA HERRAMIENTA (integrar.mjs), entero cada vez: no se edita a mano. Lo que es cada campo lo dice MODELOS, en
// modelos-catalogo.js, que agrega estos al final de la suya.
//
// Lo que estos carros son, dicho claro: la forma sale de las siluetas de 2 a 12 fotos libres de uno o varios carros de esa línea,
// las fotos de uno de ellos se pegan encima, y las piezas las propone la app y las corrige una persona sobre las fotos. Los espejos no salen de las siluetas
// (ninguna foto los talla bien): son una caja de puntas redondas donde una persona los marcó en la foto de lado (sin marca,
// donde los tiene el carro de referencia). De lado y de
// tres cuartos se ven como el carro; de frente y desde arriba, menos que la Captiva v2 (capó, techo y baúl van pintados del
// color de la lata, con la luz que los rodea en las fotos).
export const MODELOS_DEL_LOTE = [
  {
    "marca": "Renault",
    "linea": "Logan II",
    "nombre": "Renault Logan II Intens 2020",
    "corto": "el Logan",
    "archivo": "modelos/renault-logan-ii-2020-v2.glb",
    "megas": 4.24,
    "piezas": 17,
    "miniatura": "vehiculos/renault-logan-ii-2020-v2.jpg",
    "sha256": "42580a7be55f00ce08337ba71cfe1b0678c9110ade110b9e18990bff692660fb",
    "aviso": "Los de antes de 2020 tienen otra trompa.",
    "colorFoto": 6578016,
    "credito": {
      "autor": "Autosdeprimera",
      "licencia": "CC BY 3.0",
      "enlaceLicencia": "https://creativecommons.org/licenses/by/3.0/",
      "fuente": "Wikimedia Commons",
      "cambios": "pegadas sobre una forma 3D sacada de sus siluetas, con la placa tapada",
      "marcaDe": "Renault es marca de Renault s.a.s.",
      "fotos": [
        {
          "nombre": "2020 Renault Logan Intens (Colombia) rear view.png",
          "enlace": "https://commons.wikimedia.org/wiki/File:2020_Renault_Logan_Intens_(Colombia)_rear_view.png"
        },
        {
          "nombre": "2020 Renault Logan Intens (Colombia) side view.png",
          "enlace": "https://commons.wikimedia.org/wiki/File:2020_Renault_Logan_Intens_(Colombia)_side_view.png"
        },
        {
          "nombre": "2020 Renault Logan Intens (Colombia) front view 01.png",
          "enlace": "https://commons.wikimedia.org/wiki/File:2020_Renault_Logan_Intens_(Colombia)_front_view_01.png"
        },
        {
          "nombre": "2020 Renault Logan Intens (Colombia) front view 02.png",
          "enlace": "https://commons.wikimedia.org/wiki/File:2020_Renault_Logan_Intens_(Colombia)_front_view_02.png"
        }
      ]
    }
  },
  {
    "marca": "Chevrolet",
    "linea": "Spark GT",
    "nombre": "Chevrolet Spark GT 1LS 2014",
    "corto": "la Spark",
    "archivo": "modelos/chevrolet-spark-gt-2014-v2.glb",
    "megas": 3.41,
    "piezas": 17,
    "miniatura": "vehiculos/chevrolet-spark-gt-2014-v2.jpg",
    "sha256": "091779d2672e2200cbb07587fa9e91e873f6459639f82ffe5740a6a55d93cec8",
    "aviso": "Hecho con fotos de una Spark de Estados Unidos (2014): la trompa de la colombiana puede cambiar en detalles.",
    "colorFoto": 9536606,
    "credito": {
      "autor": "NHTSA (National Highway Traffic Safety Administration, EE. UU.)",
      "licencia": "Dominio público (obra del gobierno de EE. UU.)",
      "enlaceLicencia": "https://www.nhtsa.gov/about-nhtsa/terms-use",
      "fuente": "Wikimedia Commons",
      "cambios": "pegadas sobre una forma 3D sacada de sus siluetas",
      "marcaDe": "Chevrolet es marca de General Motors",
      "fotos": [
        {
          "nombre": "2014 Chevrolet Spark 1LS -- NHTSA test 8465 - front.jpg",
          "enlace": "https://commons.wikimedia.org/wiki/File:2014_Chevrolet_Spark_1LS_--_NHTSA_test_8465_-_front.jpg"
        },
        {
          "nombre": "2014 Chevrolet Spark 1LS -- NHTSA test 8465 - rear.jpg",
          "enlace": "https://commons.wikimedia.org/wiki/File:2014_Chevrolet_Spark_1LS_--_NHTSA_test_8465_-_rear.jpg"
        }
      ]
    }
  }
];
