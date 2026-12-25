// Los videos de las reparaciones: uno por tipo de trabajo, hecho una sola vez con las mismas piezas del 3D (frenos.js,
// adentro.js). No son del carro del cliente y no los inventa una IA para cada caso. Todavía hay uno solo, y es una muestra.
//
// `revisado` es quién lo revisó: un mecánico, con nombre. Mientras esté vacío, la pantalla dice que nadie lo ha revisado
// y no se le manda a un cliente.
//
// Se piden al usarlos: no van en lo que la app guarda al instalarse. Lo que dura y lo que pesa se dice antes de bajarlo,
// y pruebas/mecanica-videos.test.js mira que sea verdad.
export const VIDEOS = [
  {
    id: 'pastillas-delanteras',
    titulo: 'Cambio de pastillas de freno delanteras',
    cuenta: 'Qué son, por qué suenan al frenar y cómo se cambian.',
    archivo: 'videos/pastillas-delanteras.mp4',
    portada: 'videos/pastillas-delanteras.jpg',
    segundos: 38,
    megas: 5.7,
    revisado: '',
    sirve: (t) => t.pieza === 'pastillas-freno' && /^(del|ambos)$/.test(t.eje || '') && /^(cambiar|)$/.test(t.accion || ''),
  },
];

// El video de un trabajo, o null si ese tipo todavía no tiene.
export const videoDe = (t) => VIDEOS.find((v) => v.sirve(t)) || null;
