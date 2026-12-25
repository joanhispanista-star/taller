// Los rayos X: la lata se vuelve de vidrio azul y solo se le ven los bordes. Se suma encima de lo que ya está dibujado (las
// piezas de adentro), en dos pasadas: con `marca` queda en la profundidad cuál es la lata más cercana, y con `vidrio` se
// pinta solo esa; si no, se verían también las del otro lado.
//
// Con `foto` (la de un carro de verdad) además se le ven sus líneas: faros, parrilla, puertas.
import * as THREE from 'three';

const VERTICE = `varying vec3 vN; varying vec3 vV;
#ifdef CON_FOTO
varying vec3 vW; varying vec2 vU;
#endif
void main(){
  vec4 mundo = modelMatrix * vec4(position, 1.0);
  vec4 enCamara = viewMatrix * mundo;
  vN = normalMatrix * normal;
  vV = -enCamara.xyz;
  #ifdef CON_FOTO
  vW = mundo.xyz; vU = uv;
  #endif
  gl_Position = projectionMatrix * enCamara;
}`;

const FRAGMENTO = `precision highp float;
uniform vec3 uColor; uniform float uBase; uniform float uBorde; uniform float uPotencia; uniform float uFuerza;
varying vec3 vN; varying vec3 vV;
#ifdef CON_FOTO
varying vec3 vW; varying vec2 vU;
uniform sampler2D uFoto; uniform vec4 uRuedas;
float luz(vec2 u){ return dot(textureLod(uFoto, u, 0.6).rgb, vec3(0.33, 0.55, 0.12)); }
#endif
void main(){
  float lineas = 0.0;
  #ifdef CON_FOTO
  // Las llantas de la foto se quitan: van las de vidrio, que dejan ver el freno. uRuedas: eje de adelante, eje de atrás,
  // radio, y desde qué tan afuera.
  float cerca = min(length(vec2(vW.y - uRuedas.z, vW.z - uRuedas.x)), length(vec2(vW.y - uRuedas.z, vW.z - uRuedas.y)));
  if (abs(vW.x) > uRuedas.w && cerca < uRuedas.z + 0.012) discard;
  vec2 p = 1.6 / vec2(textureSize(uFoto, 0));
  vec2 cambio = vec2(luz(vU + vec2(p.x, 0.0)) - luz(vU - vec2(p.x, 0.0)), luz(vU + vec2(0.0, p.y)) - luz(vU - vec2(0.0, p.y)));
  lineas = 0.5 * smoothstep(0.02, 0.3, length(cambio));
  #endif
  float canto = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPotencia);
  gl_FragColor = vec4(uColor * (uBase + uBorde * canto + lineas) * uFuerza, 1.0);
}`;

// `color`, en lineal: lo que se suma. `base`: cuánto se ve de frente; `borde`, de canto; `potencia`: qué tan fino es el borde.
export function crearRayosX({ color, base, borde, potencia, foto = null, ruedas = null }) {
  const uniforms = {
    uColor: { value: new THREE.Color().setHex(color, THREE.LinearSRGBColorSpace) },
    uBase: { value: base },
    uBorde: { value: borde },
    uPotencia: { value: potencia },
    uFuerza: { value: 1 },
    ...(foto ? { uFoto: { value: foto }, uRuedas: { value: new THREE.Vector4(...ruedas) } } : {}),
  };
  const comun = { uniforms, defines: foto ? { CON_FOTO: 1 } : {}, vertexShader: VERTICE, fragmentShader: FRAGMENTO, side: THREE.DoubleSide, toneMapped: false };
  return {
    marca: new THREE.ShaderMaterial({ ...comun, colorWrite: false }),
    vidrio: new THREE.ShaderMaterial({ ...comun, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }),
    ponerFuerza: (n) => (uniforms.uFuerza.value = n),
    soltar() {
      this.marca.dispose();
      this.vidrio.dispose();
    },
  };
}
