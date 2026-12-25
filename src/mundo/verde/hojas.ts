// Lámina de hojas y cortezas dibujada por código, y los materiales de toda la vegetación. Nada se descarga.
import { CanvasTexture, Color, DoubleSide, MeshDepthMaterial, MeshLambertMaterial, ShaderChunk, SRGBColorSpace, Vector2, Vector3, type WebGLProgramParametersWithUniforms } from 'three';
import { TACTIL } from '../../entrada';

export function semilla(s: number) { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Celdas de la lámina (4 x 2). La de corteza va partida: a la izquierda, agrietada; a la derecha, lisa con manchas. */
export const ANCHA = 0, CHOPERA = 1, MENUDA = 2, AGUJA = 3, ESCAMA = 4, HIERBA = 5, CORTEZA = 6, CARRIZO = 7;
const L = TACTIL ? 256 : 512;

function lamina(): CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = L * 4; cv.height = L * 2;
  const g = cv.getContext('2d')!, r = semilla(41), u = L / 512;
  const celda = (k: number, f: () => void) => { g.save(); g.beginPath(); g.rect((k % 4) * L, k < 4 ? 0 : L, L, L); g.clip(); g.translate((k % 4) * L, k < 4 ? 0 : L); g.scale(u, u); f(); g.restore(); };
  const gris = (t: number, c = 0.86) => { const v = Math.round(255 * Math.min(1, t)); return `rgb(${v},${v},${Math.round(v * c)})`; };
  /** Hoja con nervio: media lámina más clara que la otra. */
  const hoja = (x: number, y: number, an: number, l: number, w: number, luz: number) => {
    g.save(); g.translate(x, y); g.rotate(an);
    for (const s of [1, -1]) { g.fillStyle = gris(luz * (s > 0 ? 1 : 0.88)); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.25, s * w * 1.15, l * 0.7, s * w * 0.75, l, 0); g.lineTo(0, 0); g.fill(); }
    g.restore();
  };
  const palo = (a: number[], b: number[], w: number) => { g.strokeStyle = '#9a8c74'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
  /** Ramillete: tallo desde abajo, brotes a los lados y hojas a lo largo de cada brote. Las de atrás, primero y más oscuras. */
  const ramo = (brotes: number, porBrote: number, l: number, w: number, abre: number, cuelga = 0) => {
    const T: [number[], number[]][] = [];
    for (let k = 0; k < brotes; k++) {
      const f = (k + 0.6) / brotes, y = 470 - f * 330, s = k % 2 ? 1 : -1, an = -Math.PI / 2 + s * abre * (1.15 - f * 0.75) * (0.75 + r() * 0.5), q = (105 + 125 * Math.sin(Math.min(1, f * 1.15 + 0.12) * Math.PI)) * (0.8 + r() * 0.35);
      T.push([[256 + Math.sin(f * 5) * 10, y], [256 + Math.cos(an) * q, y + Math.sin(an) * q + cuelga * q]]);
    }
    T.push([[256, 170], [256 + (r() - 0.5) * 60, 46]]);
    palo([256, 440], [258, 170], 4.5); for (const [a, b] of T) palo(a, b, 2.6);
    for (let v = 0; v < 3; v++) for (const [a, b] of T) for (let k = 0; k < porBrote / 3; k++) {
      const f = 0.12 + 0.9 * r(), x = a[0] + (b[0] - a[0]) * f + (r() - 0.5) * 26, y = a[1] + (b[1] - a[1]) * f + (r() - 0.5) * 26, an = Math.atan2(b[1] - a[1], b[0] - a[0]) + (r() < 0.5 ? 1 : -1) * (0.35 + r() * 0.9), q = l * (0.65 + r() * 0.5);
      if (x < q + 6 || x > 506 - q || y < q + 6 || y > 506) continue;
      hoja(x, y, an, q, w * (0.75 + r() * 0.5), (0.66 + 0.15 * v) * (0.86 + r() * 0.2));
    }
  };
  celda(ANCHA, () => ramo(15, 45, 32, 14.5, 1.15));
  celda(CHOPERA, () => ramo(15, 42, 24, 13, 0.95));
  celda(MENUDA, () => ramo(17, 42, 25, 9, 1.1));
  celda(AGUJA, () => {
    // Pino: brotes alargados con las agujas pegadas al eje, como un cepillo que mira hacia arriba.
    palo([256, 480], [256, 150], 5);
    for (let k = 0; k < 13; k++) {
      const f = k / 12, s = k % 2 ? 1 : -1, x0 = 256, y0 = 455 - f * 270, an = -Math.PI / 2 + s * (0.95 - f * 0.75) * (0.8 + r() * 0.35), l = (175 - f * 35) * (0.85 + r() * 0.25), x1 = x0 + Math.cos(an) * l, y1 = y0 + Math.sin(an) * l; palo([x0, y0], [x1, y1], 3.5);
      for (let n = 0; n < 62; n++) { const t = 0.25 + 0.75 * (n / 61), a = an + (n % 2 ? 1 : -1) * (0.2 + r() * 0.5), q = 50 * (0.7 + r() * 0.5), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; g.strokeStyle = gris(0.5 + 0.5 * t * (0.75 + r() * 0.3)); g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(Math.max(6, Math.min(506, x + Math.cos(a) * q)), Math.max(6, y + Math.sin(a) * q)); g.stroke(); }
    }
  });
  celda(ESCAMA, () => {
    // Ciprés, cedro y abeto: plumas apretadas que suben desde el tallo.
    for (let v = 0; v < 2; v++) for (let k = 0; k < 46; k++) {
      const f = k / 46, s = k % 2 ? 1 : -1, y0 = 500 - f * 400, q = (60 + 165 * Math.sin((0.16 + f * 0.8) * Math.PI)) * (0.75 + r() * 0.35), an = -Math.PI / 2 + s * (0.95 - f * 0.55) * (0.7 + r() * 0.5);
      for (let j = 0; j < 15; j++) { const p = j / 15, x = 256 + Math.cos(an) * q * p, y = y0 + Math.sin(an) * q * p - p * p * 24; hoja(x, y, an + (j % 2 ? 0.6 : -0.6) * (0.7 + r() * 0.5), 27 - p * 11, 6, (v ? 0.8 : 0.5) + r() * 0.2); }
    }
  });
  const briznas = (n: number, ancho: number, al: [number, number], w: number, abre: number) => {
    for (let k = 0; k < n; k++) {
      const q = r() - 0.5, x = 256 + q * ancho, an = q * abre + (r() - 0.5) * 0.35, l = (al[0] + r() * (al[1] - al[0])) * (1 - Math.abs(q) * 0.35), dx = Math.sin(an) * l, cae = Math.abs(dx) * 0.35, t = 0.5 + 0.5 * (k / n) * (0.75 + r() * 0.35), b = w * (0.7 + r() * 0.6);
      const gr = g.createLinearGradient(0, 508, 0, 508 - l); gr.addColorStop(0, gris(t * 0.42, 0.72)); gr.addColorStop(0.45, gris(t * 0.82)); gr.addColorStop(1, gris(t));
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - b, 509); g.quadraticCurveTo(x + dx * 0.25 - b * 0.6, 508 - l * 0.6, x + dx, 508 - l + cae); g.quadraticCurveTo(x + dx * 0.25 + b * 0.8, 508 - l * 0.55, x + b, 509); g.fill();
    }
  };
  // Las briznas brotan de un pie estrecho y se abren: la lámina no tiene base recta que corte el suelo.
  celda(HIERBA, () => briznas(130, 90, [130, 430], 4.4, 0.9));
  celda(CARRIZO, () => {
    briznas(46, 250, [300, 490], 6.5, 0.75);
    for (let k = 0; k < 9; k++) { const x = 256 + (r() - 0.5) * 260, y = 28 + r() * 80; palo([256 + (x - 256) * 0.6, 505], [x, y], 3.2); for (let j = 0; j < 26; j++) hoja(x + (r() - 0.5) * 6, y + j * 2.6, -Math.PI / 2 + (r() - 0.5) * 1.3, 19, 4, 0.85 + r() * 0.15); }
  });
  celda(CORTEZA, () => {
    g.fillStyle = '#b0aaa2'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#d3cfc6'; g.fillRect(256, 0, 256, 512);
    g.save(); g.beginPath(); g.rect(0, 0, 256, 512); g.clip();
    // Placas alargadas separadas por grietas oscuras que se cruzan.
    for (let k = 0; k < 520; k++) { const x = r() * 256, y = r() * 512, l = 24 + r() * 60, w = 5 + r() * 9; g.fillStyle = `rgba(${r() < 0.5 ? '206,200,190' : '146,139,130'},${0.12 + r() * 0.2})`; for (const oy of [0, -512]) { g.beginPath(); g.ellipse(x, y + oy + 20, w, l, (r() - 0.5) * 0.16, 0, 7); g.fill(); } }
    for (let k = 0; k < 92; k++) { let x = r() * 256, y = r() * 512; g.strokeStyle = `rgba(84,76,68,${0.2 + r() * 0.3})`; g.lineWidth = 1.2 + r() * 3; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (r() - 0.5) * 17; y += 13 + r() * 17; g.lineTo(x, y); } g.stroke(); }
    g.restore();
    g.save(); g.beginPath(); g.rect(256, 0, 256, 512); g.clip();
    for (let k = 0; k < 80; k++) { const x = 256 + r() * 256, y = r() * 512; g.fillStyle = ['rgba(150,146,126,.5)', 'rgba(244,240,226,.55)', 'rgba(122,118,100,.35)'][k % 3]; g.beginPath(); for (let j = 0; j < 9; j++) { const a = (j / 9) * 6.28, q = (12 + r() * 14) * (k % 3 ? 1 : 1.4); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 1.7); } g.fill(); }
    for (let k = 0; k < 70; k++) { const x = 256 + r() * 256, y = r() * 512; g.fillStyle = `rgba(52,46,40,${0.25 + r() * 0.4})`; g.beginPath(); g.ellipse(x, y, 5 + r() * 12, 1.4 + r() * 2.2, 0, 0, 7); g.fill(); }
    g.restore();
  });
  const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.anisotropy = TACTIL ? 2 : 4; return t;
}
let hojas: CanvasTexture | null = null;
export const texturaHojas = () => (hojas ??= lamina());

/** Reloj del viento, posición de la cámara y distancias: `rA` recoge el detalle fino y `rB` cruza el árbol de láminas con su estampa. */
export const comun = { uViento: { value: 0 }, uCam: { value: new Vector3() }, uRA: { value: new Vector2(1, 2) }, uRB: { value: new Vector2(3, 4) }, uFin: { value: new Vector2(5, 6) }, uMA: { value: new Vector2(1, 2) }, uMF: { value: new Vector2(3, 4) } };

/** Trama fija de pantalla: dos piezas que se cruzan reparten los puntos sin repetirse ni dejar huecos. */
export const TRAMA = 'float trama(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }';
/** La luz envuelve la hoja y, a contraluz, la atraviesa; la corteza se ilumina normal. */
export const LUZ = `
  void RE_Direct_Hoja( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
    float nl = dot(geometryNormal, directLight.direction);
    vec3 difusa = BRDF_Lambert(material.diffuseColor) * directLight.color;
    float a = pow(saturate(dot(-directLight.direction, geometryViewDir)), 3.);
    reflectedLight.directDiffuse += difusa * mix(saturate(nl), saturate((nl + 0.25) / 1.25), vHoja);
    reflectedLight.directDiffuse += difusa * vec3(1.02, 1.12, 0.62) * vHoja * (0.16 * saturate(0.4 - nl) + 0.5 * a);
  }
  #undef RE_Direct
  #define RE_Direct RE_Direct_Hoja
  #define sombraHoja(a, b, c, d, e, f) mix(0.3 * vHoja, 1., getShadow(a, b, c, d, e, f))`;
export const conLuz = (f: string, chunk: string) => f.replace('#include <lights_lambert_pars_fragment>', '#include <lights_lambert_pars_fragment>' + LUZ).replace('#include <lights_fragment_begin>', chunk);

/** Vértices de árboles y matas. `aC` es el eje de cada pieza (la hoja y el grosor no se deforman al estirar el árbol) y `aK.x`, lo que hace de lejos: menor que 0, se recoge; si no, crece hasta ese tamaño. */
const VERT = (mata: boolean) => `
  mat3 mI = mat3(instanceMatrix); vec3 sI = vec3(length(mI[0]), length(mI[1]), length(mI[2])), pie = instanceMatrix[3].xyz;
  float dC = distance(uCam, pie), tC = smoothstep(${mata ? 'uMA' : 'uRA'}.x, ${mata ? 'uMA' : 'uRA'}.y, dC);
  float eC = aK.x < 0. ? 1. - tC : mix(1., aK.x, tC);
  ${mata ? 'eC *= 1. - smoothstep(uMF.x, uMF.y, dC);' : ''}
  float sM = pow(sI.x * sI.x * sI.y, 0.33333);
  vec3 transformed = ${mata ? 'mix(aC * vec3(1., 1. - smoothstep(uMF.x, uMF.y, dC), 1.), position, eC)' : 'aC + (position - aC) * eC * sM / sI'};
  float fV = pie.x * 0.7 + pie.z, aV = transformed.y * sI.y;
  transformed.xz += (${mata ? '0.03 * aV' : '0.0011 * aV * min(aV, 14.)'} * vec2(sin(uViento * 1.1 + fV), cos(uViento * 0.9 + fV * 1.3))
    + aK.y * ${mata ? '0.012' : '0.03'} * vec2(sin(uViento * 2.7 + aC.y * 3. + aC.x * 5. + fV), cos(uViento * 2.3 + aC.z * 4. + fV))) / sI.xz;`;
const CAB = 'attribute vec3 aC; attribute vec2 aK; uniform float uViento; uniform vec3 uCam; uniform vec2 uRA, uRB, uMA, uMF;';

/** El recorte se afina con la distancia: sin esto, la copa se queda calva de lejos. */
const ALFA = `#include <map_fragment>
  { diffuseColor.rgb /= pow(clamp(diffuseColor.a, 0.3, 1.), 0.55); // el fondo de la lámina es negro: sin dividir, ribetea cada hoja
    vec2 dx = dFdx(vMapUv) * vec2(${L * 4}., ${L * 2}.), dy = dFdy(vMapUv) * vec2(${L * 4}., ${L * 2}.);
    diffuseColor.a *= 1. + max(0., 0.5 * log2(max(dot(dx, dx), dot(dy, dy)) + 1e-6)) * 0.3; }`;

/** Una lámina de hoja ancha vista casi de canto parece un mechón estirado: se adelgaza hasta desaparecer. Coníferas, no: sus ramas sí se ven de canto. */
const CANTO = `
  if (vHoja > 0.5 && vMapUv.y > 0.5 && vMapUv.x < 0.75) { vec3 nG = cross(dFdx(vViewPosition), dFdy(vViewPosition)); diffuseColor.a *= smoothstep(0.1, 0.42, abs(dot(nG, vViewPosition)) / (length(nG) * length(vViewPosition) + 1e-9)); }`;

/** El tono de cada árbol tiñe la hoja, no la madera: la corteza solo recibe su parte de claro u oscuro. */
const TINTE = `
  #ifdef USE_INSTANCING_COLOR
    vColor.rgb = color.rgb * mix(vec3(clamp(dot(instanceColor.rgb, vec3(0.3, 0.55, 0.15)), 0.75, 1.15)), instanceColor.rgb, aK.y);
  #endif
  `;

function parchea(s: WebGLProgramParametersWithUniforms, mata: boolean, luz: string | null) {
  Object.assign(s.uniforms, comun);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + CAB + (luz ? 'varying float vHoja; varying float vSale;' : ''))
    .replace('#include <begin_vertex>', VERT(mata) + (luz ? `vHoja = aK.y; ${mata ? '' : TINTE}${mata ? '' : 'vColor.rgb *= 1. - 0.24 * aK.y * smoothstep(uRA.y * 0.6, uRA.y * 1.6, dC);'} vSale = ${mata ? '0.' : 'smoothstep(uRB.x, uRB.y, dC)'};` : ''));
  s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', ALFA + (luz && !mata ? CANTO : ''));
  if (!luz) return;
  s.fragmentShader = conLuz(s.fragmentShader, luz).replace('#include <common>', '#include <common>\nvarying float vHoja; varying float vSale;\n' + TRAMA)
    .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
    .replace('#include <map_fragment>', 'if (vSale > 0. && trama(gl_FragCoord.xy) >= 1. - vSale) discard;\n#include <map_fragment>');
}
export const trozoLuz = () => ShaderChunk.lights_fragment_begin.replace('getShadow( directionalShadowMap', 'sombraHoja( directionalShadowMap');

/** Límite propio de los setos: su corazón es obra fija y no puede quedarse sin hoja a media distancia. */
export const limiteSeto = { value: new Vector2(3, 4) };

function crea(mata: boolean, seto = false) {
  const base = { map: texturaHojas(), side: DoubleSide, alphaTest: 0.45 };
  const m = new MeshLambertMaterial({ ...base, vertexColors: true, color: new Color(1, 1, 1) });
  // Sin alphaToCoverage a propósito: en un bosque doblaba el coste de cada imagen en ordenador.
  m.onBeforeCompile = (s) => { parchea(s, mata, trozoLuz()); if (seto) s.uniforms.uMF = limiteSeto; }; m.customProgramCacheKey = () => 'verde' + mata;
  const p = new MeshDepthMaterial(base); p.onBeforeCompile = (s) => parchea(s, mata, null); p.customProgramCacheKey = () => 'verdeSombra' + mata;
  return { m, p };
}
let A: ReturnType<typeof crea> | null = null, M: ReturnType<typeof crea> | null = null, S: ReturnType<typeof crea> | null = null;
export const materialArbol = () => (A ??= crea(false));
export const materialMata = () => (M ??= crea(true));
export const materialSeto = () => (S ??= crea(true, true));
