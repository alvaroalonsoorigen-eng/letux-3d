// Portes de los árboles y formas de las matas. Cada pieza lleva su eje (aC) y lo que hace de lejos (aK.x): ver hojas.ts.
import { BufferGeometry, Color, Float32BufferAttribute, Uint16BufferAttribute, Uint32BufferAttribute, Vector3 } from 'three';
import { AGUJA, ANCHA, CARRIZO, CHOPERA, CORTEZA, ESCAMA, HIERBA, MENUDA, semilla } from './hojas';

const V = (x: number, y: number, z: number) => new Vector3(x, y, z), ARRIBA = V(0, 1, 0);
type Racimo = { c: Vector3; r: Vector3 };

class Obra {
  p: number[] = []; n: number[] = []; c: number[] = []; u: number[] = []; e: number[] = []; k: number[] = []; base: number[] = []; extra: number[] = [];
  private v(p: Vector3, n: Vector3, c: Color, s: number, t: number, e: Vector3, k: number, hoja: number) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.c.push(c.r, c.g, c.b); this.u.push(s, t); this.e.push(e.x, e.y, e.z); this.k.push(k, hoja); return this.p.length / 3 - 1; }
  /** Ramillete plano: `cara` es hacia donde mira, `sube` hacia donde crece y `luz` la normal de copa. */
  hoja(o: Vector3, cara: Vector3, sube: Vector3, w: number, h: number, celda: number, c: Color, luz: Vector3, k: number, pie = 0) {
    const i = sube.clone().cross(cara); if (i.lengthSq() < 1e-5) i.set(1, 0, 0); i.normalize(); const j = cara.clone().cross(i).normalize(), x0 = (celda % 4) / 4, y0 = celda < 4 ? 0.5 : 0, q: number[] = [];
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const d = i.clone().multiplyScalar(s * w).addScaledVector(j, t * h + pie * h), n = luz.clone().addScaledVector(d, 0.45 / Math.max(w, h)).normalize();
      q.push(this.v(o.clone().add(d), n, t < 0 ? c.clone().multiplyScalar(0.84) : c, x0 + (0.012 + ((s + 1) / 2) * 0.976) / 4, y0 + (0.006 + ((t + 1) / 2) * 0.988) / 2, o, k, 1));
    }
    (k < 0 ? this.extra : this.base).push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  /** Tronco o rama por una línea de puntos con su grosor. `lisa` elige la corteza clara. */
  rama(pts: Vector3[], ra: number[], lados: number, c: Color, lisa: boolean, k: number, y0 = 0) {
    let v = 0, prev: number[] | null = null; const x0 = (CORTEZA % 4) / 4 + (lisa ? 0.132 : 0.007), D = (k < 0 ? this.extra : this.base);
    for (let i = 0; i < pts.length; i++) {
      const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), a = V(1, 0, 0).addScaledVector(t, -t.x); if (a.lengthSq() < 0.05) a.set(0, 0, 1).addScaledVector(t, -t.z); a.normalize(); const b = t.clone().cross(a), fila: number[] = [];
      if (i) v += pts[i].distanceTo(pts[i - 1]) / 1.9;
      // La corteza va y vuelve por la misma celda: así no hay costura entre tramos.
      const m = v % 2, w = m > 1 ? 2 - m : m;
      for (let s = 0; s <= lados; s++) { const an = (s / lados) * 6.28319, n = a.clone().multiplyScalar(Math.cos(an)).addScaledVector(b, Math.sin(an)), f = Math.abs(((s / lados) * 2) % 2 - 1); fila.push(this.v(pts[i].clone().addScaledVector(n, ra[i]), n, c.clone().multiplyScalar(pts[i].y < y0 ? 0.72 : 1), x0 + f * 0.111, 0.01 + w * 0.48, pts[i], k, 0)); }
      if (prev) for (let s = 0; s < lados; s++) D.push(prev[s], prev[s + 1], fila[s + 1], prev[s], fila[s + 1], fila[s]);
      prev = fila;
    }
  }
  geo() {
    const g = new BufferGeometry(), N = this.p.length / 3, i = [...this.base, ...this.extra];
    for (const [n, a, t] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['uv', this.u, 2], ['aC', this.e, 3], ['aK', this.k, 2]] as [string, number[], number][]) g.setAttribute(n, new Float32BufferAttribute(a, t));
    g.setIndex(N > 65535 ? new Uint32BufferAttribute(i, 1) : new Uint16BufferAttribute(i, 1));
    // El modelo medio comparte los vértices y solo dibuja la base: el paso de uno a otro no se nota.
    const m = new BufferGeometry(); for (const a of Object.keys(g.attributes)) m.setAttribute(a, g.attributes[a]); m.setIndex(g.index); m.setDrawRange(0, this.base.length);
    return { cerca: g, media: m };
  }
}

type Copa = { racimos: Racimo[]; centro: Vector3; celda: number; verde: string; ramos: number; tam: number; crece?: number; bajo?: number };
/** Hojas repartidas por la piel de cada racimo. Lo que queda dentro de otro racimo no se dibuja; el fondo y lo de abajo van en sombra. */
function follaje(O: Obra, c: Copa, r: () => number) {
  const verde = new Color(c.verde), S = c.racimos.reduce((s, q) => s + q.r.x * q.r.y, 0); let k = 0;
  const y0 = Math.min(...c.racimos.map((q) => q.c.y - q.r.y)), y1 = Math.max(...c.racimos.map((q) => q.c.y + q.r.y));
  for (const q of c.racimos) {
    const n = Math.max(6, Math.round((c.ramos * q.r.x * q.r.y) / S)), g = r() * 6.28, claro = 0.9 + r() * 0.2;
    for (let i = 0; i < n; i++) {
      const y = 1 - (1.72 * (i + 0.5)) / n, a = g + i * 2.39996 + r() * 0.6, h = Math.sqrt(Math.max(0, 1 - y * y)), d = V(Math.cos(a) * h, y, Math.sin(a) * h), f = 0.66 + 0.36 * Math.sqrt(r()), o = q.c.clone().add(d.clone().multiply(q.r).multiplyScalar(f));
      if (c.racimos.some((w) => w !== q && o.clone().sub(w.c).divide(w.r).lengthSq() < 0.46)) continue;
      const fuera = o.clone().sub(c.centro).normalize(), luz = d.clone().multiplyScalar(0.65).addScaledVector(fuera, 0.5).add(V(0, 0.18, 0)).normalize();
      const cara = d.clone().add(V((r() - 0.5) * 1.5, (r() - 0.5) * 1.1, (r() - 0.5) * 1.5)).normalize(), sube = d.clone().multiplyScalar(0.7).add(V((r() - 0.5) * 0.9, 0.55 + (r() - 0.5) * 0.7, (r() - 0.5) * 0.9));
      const alto = (o.y - y0) / (y1 - y0), som = (0.6 + 0.4 * Math.min(1, (y + 0.95) / 1.3)) * (0.74 + 0.26 * alto) * (0.7 + 0.3 * ((f - 0.66) / 0.36)), t = c.tam * (0.8 + r() * 0.45);
      const col = verde.clone().multiplyScalar(som * claro * (0.9 + r() * 0.2)); col.r *= 0.94 + r() * 0.14;
      O.hoja(o, cara, sube, t, t, c.celda, col, luz, k++ % 3 ? -1 : (c.crece ?? 1.62));
    }
  }
}
/** Racimos repartidos por un elipsoide, de tamaño desigual: la copa sale con entrantes y salientes. */
function copa(n: number, centro: Vector3, R: Vector3, rho: number, r: () => number, abajo = -0.55): Racimo[] {
  const out: Racimo[] = [{ c: centro.clone(), r: R.clone().multiplyScalar(0.6) }];
  for (let k = 0; k < n; k++) { const y = 1 - ((1 - abajo) * (k + 0.5)) / n, a = k * 2.39996 + r() * 0.8, h = Math.sqrt(1 - y * y), q = rho * (0.78 + r() * 0.45), f = 1 - q * 0.93; out.push({ c: V(Math.cos(a) * h * R.x * f, y * R.y * f, Math.sin(a) * h * R.z * f).add(centro), r: V(R.x * q, R.y * q * 1.02, R.z * q) }); }
  return out;
}
const curva = (a: Vector3, b: Vector3, n: number, cae: number, r: () => number) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = a.clone().lerp(b, t); p.y += Math.sin(t * Math.PI) * cae; if (i && i < n) p.add(V((r() - 0.5) * 0.16, 0, (r() - 0.5) * 0.16)); return p; });
const baja = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * (i / n));
/** Tronco con pie ensanchado y raíz honda: en una ladera ningún lado queda en el aire. */
function tronco(O: Obra, alto: number, g: number, fin: number, c: Color, lisa: boolean, r: () => number, tuerce = 0.1, lados = 8): Vector3[] {
  const h = [-0.9, 0, 0.16, 0.5, ...[0.4, 0.7, 1].map((t) => 0.5 + (alto - 0.5) * t)], pts = h.map((y, i) => V(i > 3 ? (r() - 0.5) * tuerce * 2 : 0, y, i > 3 ? (r() - 0.5) * tuerce * 2 : 0));
  O.rama(pts, [g * 1.95, g * 1.6, g * 1.22, g, ...[0.4, 0.7, 1].map((t) => g + (fin - g) * t)], lados, c, lisa, 1, 0.1); return pts;
}
/** Ramas del tronco a cada racimo, y ramillas que se abren dentro. */
function ramaje(O: Obra, desde: (q: Racimo) => Vector3, R: Racimo[], g: number, c: Color, lisa: boolean, r: () => number, cae = 0.2, principales = 99) {
  R.forEach((q, i) => {
    const a = desde(q), m = curva(a, q.c, 3, cae, r); O.rama(m, baja(g * (0.75 + r() * 0.35), g * 0.24, 3), 5, c, lisa, i < principales ? 1 : -1);
    for (let k = 0; k < 2; k++) { const an = r() * 6.28, b = q.c.clone().add(V(Math.cos(an) * q.r.x * 0.7, q.r.y * (r() * 0.9 - 0.15), Math.sin(an) * q.r.z * 0.7)); O.rama([m[2], m[2].clone().lerp(b, 0.55).add(V(0, 0.07, 0)), b], [g * 0.3, g * 0.2, g * 0.07], 4, c, lisa, -1); }
  });
}

export type Porte = 'chopo' | 'platano' | 'podado' | 'cipres' | 'pino' | 'encina' | 'frutal' | 'generico' | 'olivo' | 'abeto' | 'arbusto';
export const PORTES: Porte[] = ['chopo', 'platano', 'podado', 'cipres', 'pino', 'encina', 'frutal', 'generico', 'olivo', 'abeto', 'arbusto'];
/** Radio de copa y altura del modelo, en metros. El árbol real trae los suyos y se estira hasta ellos. */
export const TALLA: Record<Porte, [number, number]> = { chopo: [2.3, 15], platano: [4.6, 10], podado: [1.75, 3.6], cipres: [1, 9], pino: [3.1, 7.8], encina: [3.1, 6], frutal: [1.8, 3.6], generico: [3.1, 7.5], olivo: [1.7, 3.2], abeto: [2.4, 9], arbusto: [1, 1.2] };

const HACER: Record<Porte, (O: Obra, r: () => number) => void> = {
  chopo(O, r) {
    const c = new Color('#b9b3a4'), eje = tronco(O, 13.2, 0.25, 0.05, c, true, r, 0.16), R: Racimo[] = [];
    // Porte de ribera: eje hasta la punta y ramas que suben pegadas, con la copa más ancha a media altura.
    for (let k = 0; k < 17; k++) { const t = k / 16, y = 3.6 + t * 10.4, w = 2.3 * Math.pow(Math.sin(Math.PI * (0.17 + t * 0.77)), 0.75), a = k * 2.39996 + r() * 0.5, q = w * (0.46 + r() * 0.14); R.push({ c: V(Math.cos(a) * (w - q), y, Math.sin(a) * (w - q)), r: V(q, q * 1.65, q) }); }
    ramaje(O, (q) => { const y = Math.max(2, q.c.y - 2.3), i = eje.findIndex((p) => p.y >= y); return i < 1 ? eje[eje.length - 1].clone() : eje[i - 1].clone().lerp(eje[i], (y - eje[i - 1].y) / (eje[i].y - eje[i - 1].y)); }, R, 0.09, c, true, r, -0.25, 3);
    follaje(O, { racimos: R, centro: V(0, 8.5, 0), celda: CHOPERA, verde: '#82935f', ramos: 400, tam: 0.62 }, r);
  },
  platano(O, r) {
    const c = new Color('#c2bba6'), cruz = tronco(O, 2.9, 0.36, 0.27, c, true, r, 0.08, 9).at(-1)!, R = copa(15, V(0, 5.9, 0), V(4.5, 4.1, 4.5), 0.4, r, -0.78);
    ramaje(O, () => cruz.clone(), R.slice(1), 0.17, c, true, r, 0.5, 5); follaje(O, { racimos: R, centro: V(0, 5.6, 0), celda: ANCHA, verde: '#748d58', ramos: 520, tam: 0.8 }, r);
  },
  podado(O, r) {
    // Poda de plaza: tronco corto, brazos con muñones y una copa baja y ancha de brotes del año.
    const c = new Color('#bdb5a0'), cruz = tronco(O, 1.85, 0.17, 0.16, c, true, r, 0.04, 8).at(-1)!, R: Racimo[] = [{ c: V(0, 2.95, 0), r: V(0.9, 0.68, 0.9) }];
    for (let k = 0; k < 7; k++) { const a = k * 0.8976 + r() * 0.3, p = V(Math.cos(a) * 1.05, 2.6 + r() * 0.18, Math.sin(a) * 1.05); O.rama([cruz, V(p.x * 0.55, 2.28, p.z * 0.55), p], [0.12, 0.09, 0.075], 6, c, true, k % 2 ? -1 : 1); O.rama([p, p.clone().add(V(p.x * 0.07, 0.1, p.z * 0.07)), p.clone().add(V(p.x * 0.1, 0.2, p.z * 0.1))], [0.08, 0.12, 0.05], 6, c, true, -1); R.push({ c: p.add(V(0, 0.3, 0)), r: V(0.74, 0.78, 0.74) }); }
    follaje(O, { racimos: R, centro: V(0, 2.4, 0), celda: ANCHA, verde: '#768f50', ramos: 340, tam: 0.33 }, r);
  },
  cipres(O, r) {
    tronco(O, 5, 0.13, 0.05, new Color('#8b7a68'), false, r, 0.02, 6); const c = new Color('#738565');
    for (let k = 0; k < 270; k++) {
      const t = Math.pow((k + 0.5) / 270, 0.92), a = k * 2.39996 + r() * 0.4, w = 0.96 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)), 0.62) * (t > 0.6 ? 1 - (t - 0.6) * 0.75 : 1) * (0.9 + 0.13 * Math.sin(a * 3 + t * 11)), f = 0.7 + 0.3 * r(), l = V(Math.cos(a), 0, Math.sin(a)), s = 0.46 * (1 - t * 0.35) * (0.85 + r() * 0.3);
      O.hoja(l.clone().multiplyScalar(w * f * 0.86).setY(0.42 + t * 8.0), l.clone().add(V((r() - 0.5) * 0.9, (r() - 0.5) * 0.3, (r() - 0.5) * 0.9)).normalize(), V(l.x * 0.12, 1, l.z * 0.12), s * 0.72, s * 1.25, ESCAMA, c.clone().multiplyScalar((0.55 + 0.45 * ((f - 0.7) / 0.3)) * (0.82 + 0.2 * t) * (0.88 + r() * 0.24)), l.clone().add(V(0, 0.25, 0)).normalize(), k % 3 ? -1 : 1.6);
    }
  },
  pino(O, r) {
    const c = new Color('#b3a698'), eje = tronco(O, 4.6, 0.2, 0.14, c, false, r, 0.3), cruz = eje.at(-1)!, R: Racimo[] = [{ c: V(0, 5.9, 0), r: V(1.9, 1.5, 1.9) }];
    for (let k = 0; k < 15; k++) { const a = k * 2.39996 + r() * 0.5, y = 0.92 - (1.45 * k) / 14, f = Math.sqrt(1 - y * y), q = 0.9 + r() * 0.35; R.push({ c: V(Math.cos(a) * (3.05 - q) * f, 5.5 + y * 1.55, Math.sin(a) * (3.05 - q) * f), r: V(q, q * 0.78, q) }); }
    ramaje(O, (q) => eje[5].clone().lerp(cruz, Math.min(1, Math.max(0, (q.c.y - 4) / 2))), R, 0.1, c, false, r, 0.12, 4);
    follaje(O, { racimos: R, centro: V(0, 4.9, 0), celda: AGUJA, verde: '#7f9166', ramos: 480, tam: 0.6 }, r);
  },
  encina(O, r) {
    const c = new Color('#b9b3aa'), cruz = tronco(O, 1.7, 0.27, 0.22, c, false, r, 0.1).at(-1)!, R = copa(16, V(0, 3.4, 0), V(3.05, 2.6, 3.05), 0.38, r, -0.8);
    ramaje(O, () => cruz.clone(), R.slice(1), 0.13, c, false, r, 0.25, 5); follaje(O, { racimos: R, centro: V(0, 3, 0), celda: MENUDA, verde: '#717f5c', ramos: 520, tam: 0.54 }, r);
  },
  frutal(O, r) {
    const c = new Color('#aea69b'), cruz = tronco(O, 0.95, 0.1, 0.09, c, false, r, 0.05, 7).at(-1)!, R: Racimo[] = [{ c: V(0.1, 2.5, 0), r: V(0.75, 0.7, 0.75) }];
    // Copa abierta en vaso, como la deja la poda.
    for (let k = 0; k < 7; k++) { const a = k * 0.8976 + r() * 0.4, q = 0.55 + r() * 0.2; R.push({ c: V(Math.cos(a) * (1.75 - q), 1.95 + r() * 0.95, Math.sin(a) * (1.75 - q)), r: V(q, q * 1.1, q) }); }
    for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.5 + r() * 0.5; R.push({ c: V(Math.cos(a) * 1.05, 1.35 + r() * 0.2, Math.sin(a) * 1.05), r: V(0.6, 0.5, 0.6) }); }
    ramaje(O, () => cruz.clone(), R, 0.06, c, false, r, 0.08, 5); follaje(O, { racimos: R, centro: V(0, 1.8, 0), celda: CHOPERA, verde: '#82935f', ramos: 320, tam: 0.36 }, r);
  },
  generico(O, r) {
    const c = new Color('#aaa297'), eje = tronco(O, 2.9, 0.2, 0.15, c, false, r, 0.07), cruz = eje.at(-1)!, R = copa(15, V(0, 4.45, 0), V(3.0, 3.05, 3.0), 0.4, r, -0.86);
    ramaje(O, (q) => eje[5].clone().lerp(cruz, q.c.y > 4 ? 1 : 0.1), R.slice(1), 0.105, c, false, r, 0.25, 4); follaje(O, { racimos: R, centro: V(0, 4, 0), celda: ANCHA, verde: '#74875b', ramos: 480, tam: 0.6 }, r);
  },
  olivo(O, r) {
    const c = new Color('#c4beb4'), R = copa(9, V(0, 2.1, 0), V(1.7, 1.1, 1.7), 0.42, r, -0.6);
    const a = tronco(O, 0.95, 0.2, 0.14, c, false, r, 0.12).at(-1)!; O.rama([V(0.16, -0.5, 0.05), V(0.2, 0.3, 0.08), V(0.36, 1.05, 0.12)], [0.2, 0.13, 0.09], 6, c, false, 1, 0.1);
    ramaje(O, (q) => (q.c.x > 0.4 ? V(0.36, 1.05, 0.12) : a.clone()), R.slice(1), 0.075, c, false, r, 0.1, 4); follaje(O, { racimos: R, centro: V(0, 1.7, 0), celda: MENUDA, verde: '#97a08a', ramos: 290, tam: 0.35 }, r);
  },
  abeto(O, r) {
    tronco(O, 8.2, 0.17, 0.03, new Color('#87705f'), false, r, 0.03, 7); const c = new Color('#75896c');
    // Pisos de ramas caídas: cada piso, una falda con huecos.
    let k = 0; for (let p = 0; p < 11; p++) { const t = p / 11, y = 1.0 + t * 7.4, R = 2.35 * Math.pow(1 - t, 0.82), n = Math.round(6 + 22 * (1 - t)); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + p * 1.3 + r() * 0.3, f = i % 3 ? 0.78 + r() * 0.22 : 0.42 + r() * 0.2, l = V(Math.cos(a), 0, Math.sin(a)), s = (0.34 + 0.3 * (1 - t)) * (0.85 + r() * 0.3); O.hoja(l.clone().multiplyScalar(R * f * 0.82).setY(y - R * f * 0.2 + r() * 0.2), V(l.x * 0.5, 0.85, l.z * 0.5).add(V((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5)).normalize(), l.clone().setY(-0.22), s * 0.85, s * 1.15, ESCAMA, c.clone().multiplyScalar((0.48 + 0.52 * f) * (0.85 + r() * 0.25)), l.clone().add(V(0, 0.55, 0)).normalize(), k++ % 3 ? -1 : 1.6); if (i % 2) O.hoja(l.clone().multiplyScalar(R * f * 0.8).setY(y - R * f * 0.24), l.clone().add(V((r() - 0.5) * 0.7, 0.2, (r() - 0.5) * 0.7)).normalize(), V(l.x * 0.5, -0.7, l.z * 0.5), s * 0.8, s, ESCAMA, c.clone().multiplyScalar(0.62 + r() * 0.2), l.clone().add(V(0, 0.2, 0)).normalize(), k % 3 ? -1 : 1.6); } }
    O.hoja(V(0, 8.55, 0), V(1, 0, 0.3), ARRIBA, 0.24, 0.5, ESCAMA, c, ARRIBA, 1.2); O.hoja(V(0, 8.5, 0), V(-0.3, 0, 1), ARRIBA, 0.24, 0.5, ESCAMA, c, ARRIBA, 1.2);
  },
  arbusto(O, r) {
    const R: Racimo[] = [{ c: V(0, 0.55, 0), r: V(0.7, 0.55, 0.7) }]; for (let k = 0; k < 5; k++) { const a = k * 1.2566 + r() * 0.6; R.push({ c: V(Math.cos(a) * 0.5, 0.36 + r() * 0.3, Math.sin(a) * 0.5), r: V(0.46, 0.42, 0.46) }); }
    follaje(O, { racimos: R, centro: V(0, 0.1, 0), celda: MENUDA, verde: '#8d9a66', ramos: 105, tam: 0.3 }, r);
  },
};
/** Modelo de un porte. `sem` cambia ramas y copa: la segunda variante evita que se repita el mismo dibujo. */
export function modelo(p: Porte, sem = 0) { const O = new Obra(), r = semilla(101 + PORTES.indexOf(p) * 17 + sem * 7919); HACER[p](O, r); return O.geo(); }

export type Forma = 'cesped' | 'hierba' | 'zarza' | 'carrizo';
export const FORMAS: Forma[] = ['cesped', 'hierba', 'zarza', 'carrizo'];
/** Matas de 1 m de talla. Las láminas nacen del suelo, así que su eje es el pie y al alejarse se recogen hacia él. */
export function mata(f: Forma): ReturnType<Obra['geo']> {
  const O = new Obra(), r = semilla(31 + FORMAS.indexOf(f) * 13), b = new Color('#fff');
  if (f === 'zarza') {
    for (let k = 0; k < 24; k++) {
      const h = (k + 0.4) / 24, a = k * 2.39996 + r() * 0.6, q = Math.sqrt(1 - h * h) * 0.74, l = V(Math.cos(a), 0, Math.sin(a)), t = 0.4 * (0.8 + r() * 0.4), o = l.clone().multiplyScalar(q * (0.85 + r() * 0.3)).setY(0.12 + h * 0.72);
      O.hoja(o, l.clone().multiplyScalar(0.8).add(V((r() - 0.5) * 0.9, 0.2 + h * 0.6, (r() - 0.5) * 0.9)).normalize(), l.clone().multiplyScalar(0.7).add(V((r() - 0.5) * 0.8, 0.8, (r() - 0.5) * 0.8)), t, t, k % 4 ? MENUDA : CHOPERA, b.clone().multiplyScalar((0.6 + 0.5 * h) * (0.86 + r() * 0.26)), l.clone().add(V(0, 0.4 + h, 0)).normalize(), k % 4 ? -1 : 1.9);
    }
    return O.geo();
  }
  const [n, w, h, abre, ce] = f === 'cesped' ? [7, 0.62, 0.3, 0.55, HIERBA] : f === 'hierba' ? [8, 0.44, 0.55, 0.34, HIERBA] : [6, 0.4, 0.98, 0.3, CARRIZO];
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996 + r() * 0.5, d = k ? abre * Math.sqrt(k / n) : 0, o = V(Math.cos(a) * d, 0, Math.sin(a) * d), g = r() * 3.1416, s = 0.8 + r() * 0.4, cae = f === 'carrizo' ? 0.1 : 0.28;
    O.hoja(o, V(Math.cos(g), 0, Math.sin(g)), V(Math.cos(a) * cae, 1, Math.sin(a) * cae), w * s, h * s, ce, b.clone().multiplyScalar(0.88 + r() * 0.24), V(Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3).normalize(), k % 3 ? -1 : 1.35, 1);
  }
  return O.geo();
}
