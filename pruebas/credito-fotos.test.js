// Dónde puede enlazar la foto de un crédito (herramientas/credito-fotos.mjs). Desde el 14-nov-2026 vale también el archivo de
// la NHTSA, porque sus fotos casi nunca están en Wikimedia Commons; lo que se cuida aquí es que, al abrir esa puerta, la
// pantalla no termine diciendo «Wikimedia Commons» de una foto que no está allá, ni «CC BY» de una foto del gobierno de EE. UU.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODELOS, partesDelCredito, textoDelCredito } from '../js/modelos-catalogo.js';
import { fuenteDeLaFoto, problemasDelCredito } from '../herramientas/credito-fotos.mjs';

const FOTO_NHTSA = 'https://nrd-static.nhtsa.dot.gov/photos/vehdb/v10000/v14400/v14437P001.JPG';
const FOTO_COMMONS = 'https://commons.wikimedia.org/wiki/File:2014_Chevrolet_Spark_1LS_--_NHTSA_test_8465_-_front.jpg';

// Como lo escribiría la herramienta de carros en lote para un carro hecho solo con fotos bajadas de la NHTSA.
const deLaNhtsa = (cambios = {}) => ({
  autor: 'NHTSA (National Highway Traffic Safety Administration, EE. UU.)',
  licencia: 'Dominio público (obra del gobierno de EE. UU.)',
  enlaceLicencia: 'https://www.nhtsa.gov/about-nhtsa/terms-use',
  fuente: 'base de pruebas de vehículos de la NHTSA',
  cambios: 'pegadas sobre una forma 3D sacada de sus siluetas',
  marcaDe: 'Mazda es marca de Mazda Motor Corporation',
  fotos: [
    { nombre: 'v14437P001.JPG', enlace: FOTO_NHTSA },
    { nombre: 'v14437P002.JPG', enlace: 'https://nrd-static.nhtsa.dot.gov/photos/vehdb/v10000/v14400/v14437P002.JPG' },
  ],
  ...cambios,
});

test('los modelos que la app ya trae pasan la regla tal como están', () => {
  assert.ok(MODELOS.length >= 3);
  for (const m of MODELOS) assert.deepEqual(problemasDelCredito(m.credito), [], m.nombre);
});

test('una foto enlaza a su página de Commons o al archivo de la NHTSA, y a nada más', () => {
  assert.equal(fuenteDeLaFoto(FOTO_COMMONS), 'commons');
  assert.equal(fuenteDeLaFoto('https://commons.wikimedia.org/wiki/File:Chevrolet_Captiva_2020_(Colombia)_front_view_1.png'), 'commons');
  assert.equal(fuenteDeLaFoto(FOTO_NHTSA), 'nhtsa');
  assert.equal(fuenteDeLaFoto('https://nrd-static.nhtsa.dot.gov/photos/vehdb/v00000/v07500/v07529P002.jpg'), 'nhtsa');
  for (const enlace of [
    // Otro sitio, aunque la foto sea la misma: clasificados, redes y páginas de marca no dan permiso.
    'https://www.carroya.com/fotos/mazda-cx-30.jpg',
    'https://upload.wikimedia.org/wikipedia/commons/a/a1/Captiva.png',
    // Sin https, o el sitio de la NHTSA fuera de su carpeta de fotos de pruebas.
    'http://nrd-static.nhtsa.dot.gov/photos/vehdb/v10000/v14400/v14437P001.JPG',
    'https://nrd-static.nhtsa.dot.gov/otra/cosa.jpg',
    'https://nrd-static.nhtsa.dot.gov.malo.co/photos/vehdb/v10000/v14400/v14437P001.JPG',
    // Lo que no es una foto, o no se puede poner tal cual en un href.
    'https://nrd-static.nhtsa.dot.gov/photos/vehdb/v10000/v14400/informe.pdf',
    'https://nrd-static.nhtsa.dot.gov/photos/vehdb/v10000/v14400/No. 001 As Delivered.JPG',
    FOTO_NHTSA + '?x=1',
    'https://commons.wikimedia.org/wiki/Category:Chevrolet_Captiva',
    // Atajos que dejan el enlace en el mismo sitio y lo sacan de la foto.
    'https://nrd-static.nhtsa.dot.gov/photos/vehdb/../../otra/cosa.jpg',
    'https://nrd-static.nhtsa.dot.gov/photos/vehdb/..\\..\\otra.jpg',
    'https://nrd-static.nhtsa.dot.gov/photos/vehdb/%2e%2e/%2E%2E/otra.jpg',
    'https://commons.wikimedia.org/wiki/File:x/../../w/index.php',
    'https://commons.wikimedia.org/wiki/File:Captiva.png?action=edit',
    'https://commons.wikimedia.org/wiki/File:Captiva.png#otra',
    '',
    undefined,
  ]) {
    assert.equal(fuenteDeLaFoto(enlace), null, String(enlace));
  }
});

test('un carro hecho solo con fotos de la NHTSA pasa, y la pantalla lo dice sin nombrar a Commons', () => {
  const credito = deLaNhtsa();
  assert.deepEqual(problemasDelCredito(credito), []);
  const texto = textoDelCredito({ credito });
  assert.match(texto, /^Fotos: NHTSA \(National Highway Traffic Safety Administration, EE\. UU\.\), Dominio público \(obra del gobierno de EE\. UU\.\) \(base de pruebas de vehículos de la NHTSA\)\. Modificadas: /);
  assert.doesNotMatch(texto, /Commons/);
  // La licencia sale una sola vez: la de la NHTSA tampoco se repite en el texto que arma la herramienta del lote.
  assert.equal(texto.split(credito.licencia).length, 2);
});

test('las fotos de la NHTSA tomadas de Commons siguen valiendo, solas o junto con las del archivo', () => {
  // La Spark: autora la NHTSA, y las fotos enlazan a su página de Commons.
  assert.deepEqual(problemasDelCredito(deLaNhtsa({ fuente: 'Wikimedia Commons', fotos: [{ nombre: 'front.jpg', enlace: FOTO_COMMONS }] })), []);
  const mezcla = deLaNhtsa({ fuente: 'Wikimedia Commons y la base de pruebas de vehículos de la NHTSA', fotos: [{ nombre: 'front.jpg', enlace: FOTO_COMMONS }, { nombre: 'v14437P001.JPG', enlace: FOTO_NHTSA }] });
  assert.deepEqual(problemasDelCredito(mezcla), []);
});

test('lo que haría mentir a la pantalla no pasa, y dice por qué', () => {
  const unProblema = (credito, patron) => {
    const problemas = problemasDelCredito(credito);
    assert.equal(problemas.length, 1, problemas.join(' | '));
    assert.match(problemas[0], patron);
  };
  // La pantalla diría «(Wikimedia Commons)» de fotos que no están allá: el defecto que esta regla existe para atajar.
  assert.ok(problemasDelCredito(deLaNhtsa({ fuente: 'Wikimedia Commons' })).some((p) => /hay fotos de la NHTSA y la fuente dice «Wikimedia Commons»/.test(p)));
  unProblema(deLaNhtsa({ fuente: 'Wikimedia Commons y la NHTSA' }), /ninguna foto enlaza allá/);
  // Fotos de Commons con una fuente que no lo dice.
  unProblema(deLaNhtsa({ fotos: [{ nombre: 'front.jpg', enlace: FOTO_COMMONS }] }), /hay fotos de Wikimedia Commons y la fuente dice/);
  // Una licencia CC, o un autor que no es la NHTSA, sobre fotos del archivo de la NHTSA: nadie más puede dar ese permiso.
  unProblema(deLaNhtsa({ autor: 'Autosdeprimera' }), /solo valen con la NHTSA como autora/);
  unProblema(deLaNhtsa({ enlaceLicencia: 'https://creativecommons.org/licenses/by/3.0/' }), /enlaza a sus términos/);
  // Una foto de cualquier otro lado tumba el carro entero, y el mensaje dice cuál.
  unProblema(deLaNhtsa({ fotos: [{ nombre: 'v14437P001.JPG', enlace: FOTO_NHTSA }, { nombre: 'aviso.jpg', enlace: 'https://www.carroya.com/fotos/aviso.jpg' }] }), /«aviso\.jpg» no enlaza .*carroya/);
  unProblema(deLaNhtsa({ fotos: [{ nombre: '', enlace: FOTO_NHTSA }] }), /sin nombre/);
  // La licencia nombrada dos veces: se leería dos veces y solo una lleva el enlace (hasta el 18-nov, además, las pantallas
  // botaban el «No es un modelo oficial…»; ver la última prueba de este archivo).
  const repetida = deLaNhtsa({ cambios: 'pegadas sobre una forma 3D; siguen en Dominio público (obra del gobierno de EE. UU.)' });
  unProblema(repetida, /sale también en «cambios»/);
  assert.equal(textoDelCredito({ credito: repetida }).split(repetida.licencia).length, 3, 'el nombre sale dos veces en el texto');
  // Y lo que le falta a un crédito a medias.
  unProblema(deLaNhtsa({ cambios: '' }), /qué se les hizo/);
  unProblema(deLaNhtsa({ marcaDe: undefined }), /de quién es la marca/);
  assert.ok(problemasDelCredito(deLaNhtsa({ fotos: [] })).includes('no trae ninguna foto'));
  assert.ok(problemasDelCredito(deLaNhtsa({ enlaceLicencia: 'http://www.nhtsa.gov/about-nhtsa/terms-use' })).includes('el enlace de la licencia no es https'));
  assert.deepEqual(problemasDelCredito(null), ['no hay crédito']);
});

test('las pantallas enlazan la licencia sin perder nada del crédito, aunque el nombre salga dos veces', () => {
  // Las dos pantallas pegan «antes», el enlace con el nombre de la licencia y «después». Juntos tienen que dar el texto entero.
  const entero = (credito) => {
    const p = partesDelCredito({ credito });
    assert.equal(p.antes + p.licencia + p.despues, textoDelCredito({ credito }));
    assert.equal(p.licencia, credito.licencia);
    return p;
  };
  for (const m of MODELOS) entero(m.credito);
  // El caso que antes se cortaba: la regla no lo deja entrar, pero si se colara, el final sigue ahí y el enlace va donde
  // se nombra la licencia la primera vez, después del autor.
  const repetida = deLaNhtsa({ cambios: 'pegadas sobre una forma 3D; siguen en Dominio público (obra del gobierno de EE. UU.)' });
  const p = entero(repetida);
  assert.equal(p.antes, 'Fotos: ' + repetida.autor + ', ');
  assert.match(p.despues, /siguen en Dominio público .*No es un modelo oficial: Mazda es marca de Mazda Motor Corporation, y ni la marca ni el autor de las fotos tienen relación con esta app\.$/);
});
