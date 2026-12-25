// El carro que se muestra por dentro: el de sus fotos, si la app tiene su línea (js/modelos-catalogo.js), o el de
// referencia de su carrocería.
//
// Se abre siempre con la foto liviana: aquí además van las piezas de adentro. Si el celular se cayó abriéndolo (la marca de
// marcarAbriendo sigue puesta), esta vez sale el de referencia: Safari recarga la página en la misma pantalla, y sin eso se
// caería otra vez.
import * as THREE from 'three';
import { disposicion } from '../carro.js';
import { formatearPlaca } from '../estado.js';
import { construirCarroNuevo } from '../generico/carro-nuevo.js';
import { OPCIONES_LIVIANAS, SIN_CUPO, bajarModelo, colorElegido, leerModeloGlb, marcarAbriendo, modeloQueLeToca, nivelDeCupo, olvidarModelo, quitarMarcaDeAbriendo, revisarIntentoAnterior } from '../modelos-catalogo.js';

const SIN_COLOR = 0xcfd4da;
const TOPE_DE_LA_FOTO = 20000;

const loQueSeVe = 'Se ve un carro de referencia.';
const AVISOS = {
  sinCupo: (m) => `Este celular no alcanzó a abrir el modelo de ${m.corto}. ${loQueSeVe}`,
  sinRed: (m) => `Sin internet para bajar el modelo de ${m.corto}. ${loQueSeVe}`,
  sinBajar: (m) => `No se pudo bajar el modelo de ${m.corto}. ${loQueSeVe}`,
  sinFoto: (m) => `No se pudo abrir la foto de ${m.corto}. ${loQueSeVe} Cierra otras apps y vuelve a entrar.`,
  sinArmar: (m) => `No se pudo armar el modelo de ${m.corto}. ${loQueSeVe}`,
};
const falla = (clase, error) => Object.assign(error, { clase });

function soltarMallas(grupo) {
  grupo.traverse((o) => {
    if (!o.geometry) return;
    o.geometry.dispose();
    for (const material of [].concat(o.material)) {
      if (material.map) material.map.dispose();
      material.dispose();
    }
  });
}

// Hacia dónde se busca lo más afuera: 60 direcciones repartidas por toda la esfera.
const HACIA = Array.from({ length: 60 }, (_, i) => {
  const y = 1 - (2 * i + 1) / 60;
  const giro = i * Math.PI * (3 - Math.sqrt(5));
  return [Math.cos(giro) * Math.sqrt(1 - y * y), y, Math.sin(giro) * Math.sqrt(1 - y * y)];
});
const VERTICES_QUE_BASTAN = 30000;

// Los puntos del carro que más se salen, en metros: con ellos se encuadra. Con las esquinas de su caja, donde no hay carro,
// quedaba lejos.
function puntasDelCarro(grupo) {
  grupo.updateMatrixWorld(true);
  const mallas = [];
  grupo.traverse((o) => o.isMesh && o.visible && !o.userData.decorativo && mallas.push(o));
  const total = mallas.reduce((n, m) => n + m.geometry.attributes.position.count, 0);
  const paso = Math.max(1, Math.floor(total / VERTICES_QUE_BASTAN));
  const mejor = HACIA.map(() => [-Infinity, null]);
  const v = new THREE.Vector3();
  for (const m of mallas) {
    const P = m.geometry.attributes.position;
    for (let i = 0; i < P.count; i += paso) {
      v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld);
      HACIA.forEach(([x, y, z], k) => {
        const lejos = v.x * x + v.y * y + v.z * z;
        if (lejos > mejor[k][0]) mejor[k] = [lejos, v.toArray()];
      });
    }
  }
  return mejor.map(([, punto]) => punto);
}

function deReferencia(carro, aviso = '') {
  const { grupo, disposicion: d } = construirCarroNuevo({ carroceria: carro.carroceria || 'sedan', colorBase: carro.color || SIN_COLOR, medidas: carro.medidas || undefined, placa: formatearPlaca(carro.placa || '') });
  return { grupo, disposicion: d, puntas: puntasDelCarro(grupo), foto: null, deVerdad: false, credito: '', aviso, dibujado() {}, soltar: () => soltarMallas(grupo) };
}

// Si el navegador no contesta, no se espera para siempre; y si contesta tarde, esa foto ya nadie la va a usar.
async function abrirFoto(blob) {
  if (typeof createImageBitmap !== 'function') throw new Error('Este navegador no abre la foto');
  const abriendo = createImageBitmap(blob, OPCIONES_LIVIANAS);
  let reloj;
  const vencido = new Promise((_, rechazar) => {
    reloj = setTimeout(() => rechazar(new Error('La foto no abrió a tiempo')), TOPE_DE_LA_FOTO);
  });
  try {
    return await Promise.race([abriendo, vencido]);
  } catch (e) {
    abriendo.then((tarde) => tarde.close(), () => {});
    throw e;
  } finally {
    clearTimeout(reloj);
  }
}

async function deSusFotos(carro, modelo, { alDecir, pedir }) {
  const [bytes, { escaneoDeCatalogo }, { ajustesDelEscaneo, modeloDesdeEscaneo }] = await Promise.all([
    bajarModelo(modelo, { ...(pedir ? { pedir } : {}), alIrALaRed: () => alDecir(`Bajando el modelo de ${modelo.corto} (${Math.round(modelo.megas)} MB)…`) }),
    import('../escaneo-catalogo.js'),
    import('../escaneo.js'),
  ]).catch((e) => {
    throw falla(e.sinRed ? 'sinRed' : 'sinBajar', e);
  });
  alDecir(`Abriendo el modelo de ${modelo.corto}…`);
  let escaneo;
  try {
    escaneo = escaneoDeCatalogo(leerModeloGlb(bytes), ajustesDelEscaneo);
  } catch (e) {
    await olvidarModelo(modelo); // por dentro no se entiende: que la próxima vez se baje de nuevo
    throw falla('sinArmar', e);
  }
  marcarAbriendo(modelo);
  let imagen;
  try {
    imagen = await abrirFoto(escaneo.textura);
  } catch (e) {
    quitarMarcaDeAbriendo();
    throw falla('sinFoto', e);
  }
  escaneo.fotoAbierta = imagen;
  escaneo.opcionesDeFoto = OPCIONES_LIVIANAS;
  let armado;
  try {
    armado = modeloDesdeEscaneo(escaneo, { colorBase: modelo.colorFoto, color: colorElegido(carro), placa: formatearPlaca(carro.placa || ''), barniz: modelo.barniz });
    await armado.texturaLista;
  } catch (e) {
    imagen.close();
    quitarMarcaDeAbriendo();
    throw falla('sinArmar', e);
  }
  const { ejeDel, ejeTras, piso } = escaneo.ajustes;
  const { autor, licencia, fuente } = modelo.credito;
  return {
    grupo: armado.grupo,
    // Con sus ejes y sin sus juntas: lo de adentro se reparte por las medidas, y no por dónde se le abren las puertas.
    disposicion: disposicion(escaneo.carroceria, escaneo.medidasDibujo, { ejeDel, ejeTras, piso }),
    puntas: puntasDelCarro(armado.grupo),
    foto: armado.textura || null,
    deVerdad: true,
    credito: `Fotos: ${autor}, ${licencia} (${fuente}), modificadas`,
    aviso: '',
    dibujado: quitarMarcaDeAbriendo,
    soltar() {
      armado.soltado = true;
      soltarMallas(armado.grupo);
      if (armado.alSoltar) armado.alSoltar();
      imagen.close();
    },
  };
}

// Ir bajando el de ese carro, si es de sus fotos: al abrirlo ya está.
export async function irTrayendo(carro, { pedir = null } = {}) {
  const modelo = modeloQueLeToca(carro);
  if (modelo && nivelDeCupo(modelo) < SIN_CUPO) await bajarModelo(modelo, pedir ? { pedir } : {});
}

// Da { grupo, disposicion, puntas, foto, deVerdad, credito, aviso, dibujado(), soltar() }. `dibujado` se llama con el primer cuadro
// en pantalla: ahí se sabe que cupo. `alDecir` recibe en qué va. `pedir`: el fetch de las pruebas.
export async function traerCarro(carro, { alDecir = () => {}, pedir = null } = {}) {
  const seCayoAbriendo = revisarIntentoAnterior();
  const modelo = modeloQueLeToca(carro);
  if (!modelo) return deReferencia(carro);
  if (seCayoAbriendo === modelo || nivelDeCupo(modelo) >= SIN_CUPO) return deReferencia(carro, AVISOS.sinCupo(modelo));
  try {
    return await deSusFotos(carro, modelo, { alDecir, pedir });
  } catch (e) {
    console.warn(e);
    return deReferencia(carro, AVISOS[e.clase || 'sinArmar'](modelo));
  }
}
