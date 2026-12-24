// Follaje: ramilletes de hojas dibujados por código sobre planos cruzados, con normales de copa para que la luz los envuelva.
import { BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, MeshStandardMaterial, SRGBColorSpace, Vector3 } from 'three';

const LADO = 512, LISO = 40;
function semilla(s: number) { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Lámina con cuatro ramilletes (2 x 2): hoja ancha, hoja fina, ciprés y hierba. La esquina superior izquierda es lisa, para la corteza. */
function lamina(): CanvasTexture {
  const cv = document.createElement('canvas'); cv.width = cv.height = LADO * 2;
  const g = cv.getContext('2d')!, r = semilla(41);
  const hoja = (x: number, y: number, an: number, l: number, w: number, luz: number) => {
    g.save(); g.translate(x, y); g.rotate(an);
    const t = Math.round(255 * luz), gr = g.createLinearGradient(0, -w, 0, w);
    gr.addColorStop(0, `rgb(${t},${t},${Math.round(t * 0.9)})`); gr.addColorStop(1, `rgb(${Math.round(t * 0.7)},${Math.round(t * 0.74)},${Math.round(t * 0.62)})`);
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -w, l, 0); g.quadraticCurveTo(l * 0.45, w, 0, 0); g.fill();
    g.restore();
  };
  const ramo = (ox: number, oy: number, n: number, l: number, w: number, ry: number) => {
    const c = LADO / 2;
    g.strokeStyle = '#6d5f4c';
    for (let k = 0; k < 9; k++) { const a = r() * 6.28, q = c * (0.45 + r() * 0.35); g.lineWidth = 2 + r() * 2; g.beginPath(); g.moveTo(ox + c, oy + c); g.quadraticCurveTo(ox + c + Math.cos(a + 0.4) * q * 0.5, oy + c + Math.sin(a + 0.4) * q * 0.5 * ry, ox + c + Math.cos(a) * q, oy + c + Math.sin(a) * q * ry); g.stroke(); }
    for (let k = 0; k < n; k++) {
      const a = r() * 6.28, q = Math.sqrt(r()) * (c - l - 6) * (0.72 + 0.28 * Math.sin(a * 5 + ox)), x = ox + c + Math.cos(a) * q, y = oy + c + Math.sin(a) * q * ry;
      hoja(x, y, a + (r() - 0.5) * 2.2, l * (0.7 + r() * 0.5), w * (0.7 + r() * 0.5), 0.5 + 0.5 * (k / n) * (0.75 + r() * 0.25));
    }
  };
  ramo(0, 0, 330, 34, 15, 1); ramo(LADO, 0, 620, 30, 6, 1); ramo(0, LADO, 950, 22, 6, 1);
  for (let k = 0; k < 190; k++) { const x = LADO * (1.5 + (r() - 0.5) * 0.7), an = -Math.PI / 2 + (x / LADO - 1.5) * 1.5 + (r() - 0.5) * 0.5; hoja(x, LADO * 2 - 3, an, LADO * (0.35 + r() * 0.5), 5 + r() * 5, 0.5 + r() * 0.5); }
  g.fillStyle = '#fff'; g.fillRect(0, 0, LISO, LISO);
  const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}

let mat: MeshStandardMaterial | null = null;
export const viento = { value: 0 };
export function materialFollaje(): MeshStandardMaterial {
  if (mat) return mat;
  mat = new MeshStandardMaterial({ map: lamina(), vertexColors: true, roughness: 0.95, metalness: 0, alphaTest: 0.42, side: DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uViento = viento;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uViento;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float fase = instanceMatrix[3][0] * 0.7 + instanceMatrix[3][2];
        transformed.xz += 0.012 * position.y * vec2(sin(uViento * 1.3 + fase + position.y), cos(uViento * 1.1 + fase + position.x * 2.));
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec2 dx = dFdx(vMapUv) * ${LADO * 2}., dy = dFdy(vMapUv) * ${LADO * 2}.;
      diffuseColor.a *= 1. + max(0., 0.5 * log2(max(dot(dx, dx), dot(dy, dy)) + 1e-6)) * 0.28;`);
  };
  return mat;
}

class Planta {
  p: number[] = []; n: number[] = []; c: number[] = []; u: number[] = [];
  v(x: Vector3, n: Vector3, c: Color, s: number, t: number) { this.p.push(x.x, x.y, x.z); this.n.push(n.x, n.y, n.z); this.c.push(c.r, c.g, c.b); this.u.push(s, t); }
  /** Plano con un ramillete de la celda `celda` (0 a 3). */
  ramo(o: Vector3, tam: number, eje: Vector3, giro: number, centro: Vector3, c: Color, celda: number, alto = 1) {
    const a = new Vector3(0, 1, 0).cross(eje); if (a.lengthSq() < 1e-4) a.set(1, 0, 0); a.normalize();
    const b = eje.clone().cross(a).normalize(), i = a.clone().multiplyScalar(Math.cos(giro)).addScaledVector(b, Math.sin(giro)), j = eje.clone().cross(i).normalize();
    const x0 = (celda % 2) * 0.5, y0 = celda < 2 ? 0.5 : 0;
    const q = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([s, t]) => ({ w: o.clone().addScaledVector(i, s * tam).addScaledVector(j, t * tam * alto), s: x0 + 0.004 + ((s + 1) / 2) * 0.492, t: y0 + 0.004 + ((t + 1) / 2) * 0.492 }));
    for (const k of [0, 1, 2, 0, 2, 3]) { const n = q[k].w.clone().sub(centro); n.y += 0.25; n.normalize(); this.v(q[k].w, n, c, q[k].s, q[k].t); }
  }
  rama(a: Vector3, b: Vector3, ra: number, rb: number, c: Color, lados = 6) {
    const d = b.clone().sub(a).normalize(), i = new Vector3(d.y, -d.x, 0.01).cross(d).normalize(), j = d.clone().cross(i);
    const w = (an: number) => i.clone().multiplyScalar(Math.cos(an)).addScaledVector(j, Math.sin(an));
    for (let k = 0; k < lados; k++) {
      const n0 = w((k / lados) * 6.2832), n1 = w(((k + 1) / lados) * 6.2832);
      const q = [[a, n0, ra], [a, n1, ra], [b, n1, rb], [a, n0, ra], [b, n1, rb], [b, n0, rb]] as [Vector3, Vector3, number][];
      for (const [o, n, r] of q) this.v(o.clone().addScaledVector(n, r), n, c, 0.012, 0.988);
    }
  }
  geo() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new Float32BufferAttribute(this.u, 2));
    return g;
  }
}

export type Especie = { alto: number; copa: [number, number, number]; tronco: number; grueso: number; verde: string; corteza: string; celda: number; ramos: number; tam: number; ramas: number };
/** Copa de ramilletes repartidos por el elipsoide, más densos hacia fuera; por dentro y por abajo, más oscuros. */
export function arbol(e: Especie, cerca: boolean, sem: number): BufferGeometry {
  const P = new Planta(), r = semilla(sem), centro = new Vector3(0, e.alto, 0), verde = new Color(e.verde), cort = new Color(e.corteza);
  const base = new Vector3(0, -0.15, 0), cruz = new Vector3((r() - 0.5) * 0.12, e.tronco, (r() - 0.5) * 0.12);
  P.rama(base, cruz, e.grueso * 1.25, e.grueso * 0.8, cort, cerca ? 8 : 4);
  // La guía sigue por dentro de la copa y se afina: el tronco no acaba cortado en plano.
  if (cerca || !e.ramas) P.rama(cruz, new Vector3(cruz.x, e.ramas ? e.alto : e.alto + e.copa[1] * 0.6, cruz.z), e.grueso * 0.8, e.grueso * 0.12, cort, cerca ? 6 : 4);
  if (cerca) for (let k = 0; k < e.ramas; k++) {
    const a = (k / e.ramas) * 6.283 + r(), t = new Vector3(Math.cos(a) * e.copa[0] * 0.6, e.alto + (r() - 0.35) * e.copa[1] * 0.9, Math.sin(a) * e.copa[2] * 0.6);
    const m = cruz.clone().lerp(t, 0.5); m.y += 0.08;
    P.rama(cruz, m, e.grueso * 0.55, e.grueso * 0.34, cort, 5); P.rama(m, t, e.grueso * 0.34, e.grueso * 0.1, cort, 4);
  }
  const N = cerca ? e.ramos : Math.max(7, Math.round(e.ramos * 0.17)), tam = cerca ? e.tam : e.tam * 1.9;
  for (let k = 0; k < N; k++) {
    const y = 1 - (2 * (k + 0.5)) / N, a = k * 2.39996 + r() * 0.5, h = Math.sqrt(1 - y * y), q = (cerca ? 0.55 : 0.42) + r() * (cerca ? 0.42 : 0.2);
    const o = new Vector3(Math.cos(a) * h * e.copa[0] * q, y * e.copa[1] * q + e.alto, Math.sin(a) * h * e.copa[2] * q);
    const eje = new Vector3(r() - 0.5, (r() - 0.5) * 0.8, r() - 0.5).normalize();
    P.ramo(o, tam * (0.8 + r() * 0.45), eje, r() * 6.28, centro, verde.clone().multiplyScalar((0.5 + 0.5 * q) * (0.78 + 0.24 * y) * (0.88 + r() * 0.24)), e.celda);
  }
  return P.geo();
}
/** Plátano podado a la española: tronco grueso, muñones y brotes cortos. */
export function podado(cerca: boolean): BufferGeometry {
  const P = new Planta(), r = semilla(77), c = new Color('#8d8371'), v = new Color('#7d9a45'), cruz = new Vector3(0.04, 1.75, 0);
  P.rama(new Vector3(0, -0.15, 0), new Vector3(0, 0.35, 0), 0.24, 0.17, c, 9); P.rama(new Vector3(0, 0.35, 0), cruz, 0.17, 0.16, c, 9);
  for (let k = 0; k < 6; k++) {
    const a = k * 1.047 + r() * 0.5, m = new Vector3(Math.cos(a) * 0.55, 2.15 + r() * 0.2, Math.sin(a) * 0.55), t = new Vector3(Math.cos(a) * 1.15, 2.55 + r() * 0.35, Math.sin(a) * 1.15);
    P.rama(cruz, m, 0.13, 0.1, c, 7); P.rama(m, t, 0.1, 0.085, c, 7); P.rama(t, t.clone().add(new Vector3(Math.cos(a) * 0.1, 0.12, Math.sin(a) * 0.1)), 0.12, 0.07, c, 7);
    for (let j = 0; j < (cerca ? 9 : 3); j++) P.ramo(t.clone().add(new Vector3((r() - 0.5) * 0.7, 0.2 + r() * 0.45, (r() - 0.5) * 0.7)), 0.34, new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), r() * 6, new Vector3(0, 2.3, 0), v.clone().multiplyScalar(0.8 + r() * 0.35), 0);
  }
  return P.geo();
}
/** Mata baja: tres planos en pie. `celda` 3 es hierba alta y 1 es arbusto. */
export function mata(celda: number): BufferGeometry {
  const P = new Planta(), b = new Color('#fff');
  for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3, e = new Vector3(Math.cos(a), 0, Math.sin(a)); P.ramo(new Vector3(0, 0.75, 0), 1, e, 0, new Vector3(0, -1.5, 0), b, celda, 0.85); }
  return P.geo();
}
