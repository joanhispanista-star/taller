// Un teléfono con su taller, para las pruebas de la copia de seguridad: las dos bases de verdad sobre fake-indexeddb y un
// localStorage de mentira. No es una prueba (el nombre no termina en .test.js).
import assert from 'node:assert/strict';
import { IDBFactory } from 'fake-indexeddb';
import { CLAVE_GUARDADO } from '../js/estado.js';
import { abrirAlmacen, crearCarro } from '../js/garaje.js';
import { abrirEscaneos } from '../js/escaneos.js';
import { guardarTaller, leerTaller } from '../js/marca.js';
import { operacionesDeCopia } from '../js/copia.js';

export const dia = (d, hora = 10) => new Date(2026, 11, d, hora, 5, 7, 345).toISOString();
export const HOY = new Date(2026, 11, 25, 15, 40, 0);
export const bytesDe = (semilla, cuantos = 900) => Uint8Array.from({ length: cuantos }, (_, i) => (i * semilla + semilla) % 256);
export const foto = (semilla, cuantos, tipo = 'image/jpeg') => new Blob([bytesDe(semilla, cuantos)], { type: tipo });

export function cajon() {
  const m = new Map();
  return { mapa: m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

// Un teléfono: sus dos bases y su localStorage.
export async function telefono() {
  const fabrica = new IDBFactory();
  const almacen = await abrirAlmacen({ indexedDB: fabrica, mas: operacionesDeCopia });
  const escaneos = await abrirEscaneos({ indexedDB: fabrica });
  return { almacen, escaneos, local: cajon(), fabrica };
}

// Las imágenes que de verdad hay en la base, también las que ninguna pantalla muestra.
export async function imagenesEnLaBase({ fabrica }) {
  const listo = (p) => new Promise((ok, no) => { p.onsuccess = () => ok(p.result); p.onerror = () => no(p.error); });
  const bd = await listo(fabrica.open('taller-pintura'));
  const cuantas = async (nombre) => listo(bd.transaction(nombre).objectStore(nombre).count());
  const cuenta = { fotos: await cuantas('fotos'), recibos: await cuantas('recibos') };
  bd.close();
  return cuenta;
}

export const ESCANEO = {
  carroceria: 'hatchback', medidas: { largo: 3730 }, medidasDibujo: { largo: 3.7 }, volteado: false, escalaAjustada: null, fueraDeRango: false, ejeArriba: 'y', ajustes: { piso: 0.1 },
  posiciones: Float32Array.from([0, 0.25, -1.5, 1, 2, 3, 4, 5, 6]), indices: Uint32Array.from([0, 1, 2]), colores: Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9]),
  uvs: Float32Array.from([0, 0, 0.5, 1, 1, 0]), textura: foto(11, 700), etiquetas: Uint8Array.from([3, 3, 3]), nombres: ['capo', 'techo'], catalogo: { id: 'x' },
};
export const MECANICA = { dicho: 'cambiar las pastillas de adelante, 280 mil, para las cinco', trabajos: [{ nombre: 'Cambiar las pastillas de freno delanteras', accion: 'cambiar', pieza: 'pastillas', eje: 'del', incluye: [] }], valor: 280000, entrega: dia(26, 17), entregaConHora: true, anotado: dia(25) };

// Un taller con de todo un poco.
export async function llenar({ almacen, escaneos, local }) {
  await almacen.guardarEmpleado({ id: 'emp-1', nombre: 'Wilmer Rojas', rol: 'pintor', creado: dia(1) });
  await almacen.guardarEmpleado({ id: 'emp-2', nombre: 'Yeison Cano', rol: 'latonero', activo: false, creado: dia(1) });
  await almacen.guardar(crearCarro({ placa: 'KXP482', marca: 'Chevrolet', linea: 'Onix', color: '#b3262b', creado: dia(10), cobro: 450000, entregado: dia(20), piezas: { capo: { estado: 'terminada', desde: dia(18), trabajo: 'latoneria', pintor: 'emp-1' } } }), dia(20));
  await almacen.guardar(crearCarro({ placa: 'HTR915', marca: 'Mazda', linea: '3', creado: dia(22) }), dia(22));
  await almacen.guardarMecanica('HTR915', MECANICA, dia(23));
  await almacen.guardarFoto({ placa: 'KXP482', pieza: 'carro', foto: foto(3), miniatura: foto(5, 200), ancho: 1280, alto: 960 }, dia(10, 11));
  await almacen.guardarFoto({ placa: 'KXP482', pieza: 'capo', foto: foto(7, 1200, 'image/png'), miniatura: null, ancho: 640, alto: 480 }, dia(11));
  await almacen.guardarFoto({ placa: 'HTR915', pieza: 'carro', foto: foto(9), miniatura: foto(13, 210), ancho: 1280, alto: 960, automatica: true }, dia(22, 12));
  await almacen.guardarLocal({ id: 'loc-1', nombre: 'Local 1', uso: 'Latonería', arriendo: 1400000, diaDePago: 5, creado: dia(1) });
  await almacen.guardarGasto({ id: 'gas-1', tipo: 'insumo', que: 'pintura', valor: 185000, fecha: dia(12), placa: 'KXP482', local: 'loc-1', creado: dia(12) }, { foto: foto(17), miniatura: foto(19, 150), ancho: 600, alto: 800 }, dia(12));
  await almacen.guardarGasto({ id: 'gas-2', tipo: 'arriendo', valor: 1400000, fecha: dia(5), local: 'loc-1', creado: dia(5) });
  await escaneos.guardar('KXP482', ESCANEO, { origen: 'archivo', archivo: 'onix.glb', creado: dia(15) });
  guardarTaller(local, 'Taller de Muestra');
}

// Todo lo que se ve en un teléfono, con las fotos en bytes y sin los números que cada base les pone.
export async function retrato({ almacen, escaneos, local }) {
  const enBytes = async (blob) => (blob ? { tipo: blob.type, bytes: [...new Uint8Array(await blob.arrayBuffer())] } : null);
  const carros = await almacen.listar();
  const fotos = {};
  for (const c of carros) {
    fotos[c.placa] = [];
    for (const { id, ...f } of await almacen.listarFotos(c.placa)) fotos[c.placa].push({ ...f, foto: await enBytes(f.foto), miniatura: await enBytes(f.miniatura) });
  }
  const gastos = [];
  for (const { recibo, ...g } of await almacen.listarGastos()) {
    const papel = await almacen.verRecibo(recibo);
    if (papel) assert.equal(papel.gasto, g.id);
    gastos.push({ ...g, papel: papel && { ancho: papel.ancho, alto: papel.alto, creado: papel.creado, foto: await enBytes(papel.foto), miniatura: await enBytes(papel.miniatura) } });
  }
  const mallas = {};
  for (const placa of await escaneos.placas()) {
    const e = await escaneos.obtener(placa);
    mallas[placa] = { ...e, textura: await enBytes(e.textura) };
  }
  return { carros, fotos, gastos, mallas, empleados: await almacen.listarEmpleados(), locales: await almacen.listarLocales(), taller: leerTaller(local), borrador: local.getItem(CLAVE_GUARDADO) };
}
