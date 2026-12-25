// Estampas: cada porte se retrata una vez al cargar (dos vistas) en una lámina propia, y de lejos el árbol es un solo plano que mira a la cámara.
import { type BufferGeometry, Color, DoubleSide, GLSL3, InstancedBufferAttribute, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshLambertMaterial, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector4, type WebGLRenderer, WebGLRenderTarget } from 'three';
import { TACTIL } from '../../entrada';
import { comun, conLuz, texturaHojas, TRAMA, trozoLuz } from './hojas';
import { PORTES, TALLA } from './portes';

const COL = 8, FIL = 4, LADO = TACTIL ? 128 : 256, AIRE = 1.12;
/** Retrata los modelos que use el pueblo. La celda es porte x 2 + variante. */
export function retrata(gl: WebGLRenderer, geos: { celda: number; geo: BufferGeometry }[]): WebGLRenderTarget {
  const rt = new WebGLRenderTarget(COL * LADO, FIL * LADO, { count: 2, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, samples: 4 }); for (const t of rt.textures) t.anisotropy = 2;
  const mat = new ShaderMaterial({ glslVersion: GLSL3, side: DoubleSide, uniforms: { t: { value: texturaHojas() } },
    vertexShader: 'in vec3 color; out vec2 vU; out vec3 vC; out vec3 vN; void main() { vU = uv; vC = color; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    // Guardado en raíz cuadrada: con 8 bits, los tonos oscuros salen sin escalones.
    fragmentShader: 'uniform sampler2D t; in vec2 vU; in vec3 vC; in vec3 vN; layout(location = 0) out vec4 color; layout(location = 1) out vec4 relieve; void main() { vec4 q = texture(t, vU); if (q.a < 0.4) discard; color = vec4(sqrt(q.rgb * vC), 1.); relieve = vec4(normalize(vN) * 0.5 + 0.5, 1.); }' });
  const antes = gl.getRenderTarget(), fondo = gl.getClearColor(new Color()), alfa = gl.getClearAlpha(), auto = gl.autoClear, sombras = gl.shadowMap.autoUpdate, pide = gl.shadowMap.needsUpdate, e = new Scene(), v = new Vector4(); gl.getViewport(v);
  gl.autoClear = false; gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = false; rt.scissorTest = true;
  for (const { celda, geo } of geos) {
    const [r, h] = TALLA[PORTES[celda >> 1]], R = r * AIRE, cam = new OrthographicCamera(-R, R, h * AIRE, 0, 0.1, 60), m = new Mesh(geo, mat); m.frustumCulled = false; cam.position.set(0, 0, 30);
    // El fondo queda a cero: al dibujar se divide por la cobertura y el borde no saca halo.
    const q = [(celda % COL) * LADO, Math.floor(celda / COL) * LADO] as const;
    rt.viewport.set(q[0], q[1], LADO, LADO); rt.scissor.set(q[0], q[1], LADO, LADO); e.add(m); gl.setRenderTarget(rt); gl.setClearColor(0x000000, 0); gl.clear(); gl.render(e, cam); e.remove(m);
  }
  gl.setRenderTarget(antes); gl.setViewport(v); gl.setClearColor(fondo, alfa); gl.autoClear = auto; gl.shadowMap.autoUpdate = sombras; gl.shadowMap.needsUpdate = pide; mat.dispose();
  return rt;
}

export function plano(n: number) { const g = new PlaneGeometry(1, 1); g.translate(0, 0.5, 0); g.setAttribute('aCel', new InstancedBufferAttribute(new Float32Array(n), 1)); return g; }
/** Material de las estampas: la matriz de cada una lleva sitio y talla; el giro lo pone la cámara. */
export function materialEstampa(rt: WebGLRenderTarget) {
  const m = new MeshLambertMaterial({ map: rt.texture, alphaTest: 0.4, side: DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, comun, { uRelieve: { value: rt.textures[1] }, uPx: { value: new Vector2(COL * LADO, FIL * LADO) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float aCel; uniform vec3 uCam; uniform vec2 uRB, uFin; varying vec2 vP; varying float vEntra; varying float vSale; varying vec3 vSube;`)
      .replace('#include <uv_vertex>', `vP = vec2(uv.x * 2. - 1., uv.y); vMapUv = (vec2(mod(aCel, ${COL}.), floor(aCel / ${COL}.)) + vec2(0.01 + uv.x * 0.98, 0.003 + uv.y * 0.98)) / vec2(${COL}., ${FIL}.);`)
      .replace('#include <begin_vertex>', `
        vec3 sI = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), aCam = uCam - instanceMatrix[3].xyz;
        float dC = length(aCam); aCam /= dC; vEntra = smoothstep(uRB.x, uRB.y, dC); vSale = smoothstep(uFin.x, uFin.y, dC);
        vec3 lado = normalize(vec3(aCam.z, 0., -aCam.x) + vec3(1e-5, 0., 0.)), sube = normalize(mix(vec3(0., 1., 0.), cross(aCam, lado), 0.75));
        vec3 transformed = (lado * position.x * sI.x + sube * position.y * sI.y) / sI; vSube = normalize((viewMatrix * vec4(sube, 0.)).xyz);`);
    s.fragmentShader = conLuz(s.fragmentShader, trozoLuz()).replace('#include <common>', '#include <common>\nvarying vec2 vP; varying float vEntra; varying float vSale; varying vec3 vSube; uniform vec2 uPx; uniform sampler2D uRelieve; const float vHoja = 1.;\n' + TRAMA)
      .replace('#include <map_fragment>', `
        float tr = trama(gl_FragCoord.xy); if (tr < 1. - vEntra || tr < vSale) discard;
        vec4 q = texture2D(map, vMapUv); q.rgb /= max(q.a, 0.02); vec2 dx = dFdx(vMapUv) * uPx, dy = dFdy(vMapUv) * uPx;
        diffuseColor.rgb *= q.rgb * q.rgb * 0.82; // de lejos no hay sombra propia: se descuenta aquí
        diffuseColor.a = q.a * (1. + max(0., 0.5 * log2(max(dot(dx, dx), dot(dy, dy)) + 1e-6)) * 0.22);`)
      .replace('#include <normal_fragment_begin>', `
        vec4 qE = texture2D(uRelieve, vMapUv); vec3 nE = qE.xyz / max(qE.a, 0.02) * 2. - 1., frente = normalize(vec3(0., 0., 1.) - vSube * vSube.z); vec3 normal = normalize(vec3(nE.x, 0., 0.) + vSube * nE.y + frente * max(nE.z, 0.15)); vec3 nonPerturbedNormal = normal;`);
  };
  m.customProgramCacheKey = () => 'estampa'; return m;
}
export const AIRE_ESTAMPA = AIRE;
