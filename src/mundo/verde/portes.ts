// Portes de los árboles y formas de las matas. Cada pieza lleva su eje (aC) y lo que hace de lejos (aK.x): ver hojas.ts.
import { BufferGeometry, Color, Float32BufferAttribute, Uint16BufferAttribute, Uint32BufferAttribute, Vector3 } from 'three';
import { TACTIL } from '../../entrada';
import { AGUJA, ANCHA, CARRIZO, CHOPERA, CORTEZA, ESCAMA, HIERBA, MENUDA, semilla } from './hojas';

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
type Racimo = { c: Vector3; r: Vector3 };

/** En móvil, menos piezas donde no se ven: una ramilla por racimo en vez de dos y una hoja menos en cada masa de zarza. */
const RAMILLAS = TACTIL ? 1 : 2, HOJAS_ZARZA = TACTIL ? 4 : 5;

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
  /** Rama de conífera: sale hacia `l`, se curva y cuelga, y va plegada a dos aguas. De canto sigue teniendo cuerpo, no se queda en una raya. */
  pluma(o: Vector3, l: Vector3, largo: number, w: number, baja: number, cae: number, celda: number, c: Color, luz: Vector3, k: number, tramos: number) {
    const i = V(-l.z, 0, l.x), x0 = (celda % 4) / 4, y0 = celda < 4 ? 0.5 : 0, D = k < 0 ? this.extra : this.base, q: number[] = [];
    for (let a = 0; a <= tramos; a++) for (let s = -1; s < 2; s++) {
      const u = a / tramos, d = l.clone().multiplyScalar(largo * (u - 0.3 * u * u)).addScaledVector(i, s * w), n = luz.clone().addScaledVector(i, s * 0.45).normalize(); d.y -= largo * (baja * u + cae * u * u) + Math.abs(s) * w * 0.62;
      q.push(this.v(o.clone().add(d), n, c.clone().multiplyScalar(0.78 + 0.28 * u), x0 + (0.012 + ((s + 1) / 2) * 0.976) / 4, y0 + (0.006 + u * 0.988) / 2, o, k, 1));
    }
    for (let a = 0; a < tramos; a++) for (let s = 0; s < 2; s++) { const m = a * 3 + s; D.push(q[m], q[m + 1], q[m + 4], q[m], q[m + 4], q[m + 3]); }
  }
  /** Hoja larga de caña: cinta de una pieza que sale hacia `l`, sube, se arquea y acaba en punta. `gira` la ladea para que de perfil también se vea. */
  cinta(o: Vector3, l: Vector3, largo: number, w: number, sube: number, cae: number, gira: number, c: Color, k: number) {
    const i = V(-l.z, gira, l.x).normalize(), D = k < 0 ? this.extra : this.base, q: number[] = [], x0 = (CORTEZA % 4) / 4 + 0.18, en = (u: number) => o.clone().addScaledVector(l, largo * u * (1 - 0.18 * u)).add(V(0, largo * (sube * u - cae * u * u), 0));
    [[0, 0.45], [0.3, 1], [0.65, 0.8], [1, 0]].forEach(([u, a]) => { const p = en(u), n = l.clone().multiplyScalar(0.45 * u).addScaledVector(i, 0.2 * gira).setY(0.9).normalize(), t = c.clone().multiplyScalar(0.72 + 0.34 * u); for (const s of a ? [-1, 1] : [0]) q.push(this.v(p.clone().addScaledVector(i, s * a * w), n, t, x0 + 0.004 * s, 0.2 + 0.1 * u, o, k, 1)); });
    D.push(q[0], q[1], q[3], q[0], q[3], q[2], q[2], q[3], q[5], q[2], q[5], q[4], q[4], q[5], q[6]);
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
      // Un ramillete de cada tres va de través: en el contorno de la copa se ve de cara y no de canto.
      const cara = (i % 3 === 1 ? d.clone().cross(V(r() - 0.5, r() - 0.5, r() - 0.5)).normalize() : d.clone()).add(V((r() - 0.5) * 1.1, (r() - 0.5) * 0.9, (r() - 0.5) * 1.1)).normalize(), sube = d.clone().multiplyScalar(0.7).add(V((r() - 0.5) * 0.9, 0.55 + (r() - 0.5) * 0.7, (r() - 0.5) * 0.9));
      const alto = (o.y - y0) / (y1 - y0), som = (0.6 + 0.4 * Math.min(1, (y + 0.95) / 1.3)) * (0.74 + 0.26 * alto) * (0.7 + 0.3 * ((f - 0.66) / 0.36)), t = c.tam * (0.8 + r() * 0.45);
      const col = verde.clone().multiplyScalar(som * claro * (0.82 + r() * 0.36)); col.r *= 0.94 + r() * 0.14;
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
  O.rama(pts, [g * 1.95, g * 1.6, g * 1.22, g, ...[0.4, 0.7, 1].map((t) => g + (fin - g) * t)], lados, c, lisa, 1, 0.1);
  if (fin > 0.08) { const p = pts.at(-1)!; O.rama([p, p.clone().add(V(0, fin * 0.7, 0)), p.clone().add(V(0, fin * 1.1, 0))], [fin, fin * 0.75, 0.01], lados, c, lisa, 1); }
  return pts;
}
/** Ramas del tronco a cada racimo, y ramillas que se abren dentro. */
function ramaje(O: Obra, desde: (q: Racimo) => Vector3, R: Racimo[], g: number, c: Color, lisa: boolean, r: () => number, cae = 0.2, principales = 99) {
  R.forEach((q, i) => {
    const a = desde(q), m = curva(a, q.c, 3, cae, r); O.rama(m, baja(g * (0.75 + r() * 0.35), g * 0.24, 3), 5, c, lisa, i < principales ? 1 : -1);
    for (let k = 0; k < RAMILLAS; k++) { const an = r() * 6.28, b = q.c.clone().add(V(Math.cos(an) * q.r.x * 0.7, q.r.y * (r() * 0.9 - 0.15), Math.sin(an) * q.r.z * 0.7)); O.rama([m[2], m[2].clone().lerp(b, 0.55).add(V(0, 0.07, 0)), b], [g * 0.3, g * 0.2, g * 0.07], 4, c, lisa, -1); }
  });
}

/** Masas de un arbusto de 1 m de radio: [ángulo, distancia al pie, radio, altura]. Desiguales a propósito: girado, cada uno enseña otro perfil y en hilera se funden. */
const MASAS: [number, number, number, number][] = [[0.3, 0.26, 0.5, 0.96], [1.7, 0.5, 0.42, 0.66], [2.9, 0.4, 0.44, 0.84], [4.1, 0.6, 0.4, 0.42], [5.3, 0.56, 0.36, 0.55]];

export type Porte = 'chopo' | 'platano' | 'podado' | 'cipres' | 'pino' | 'encina' | 'frutal' | 'generico' | 'olivo' | 'abeto' | 'arbusto' | 'cedro';
export const PORTES: Porte[] = ['chopo', 'platano', 'podado', 'cipres', 'pino', 'encina', 'frutal', 'generico', 'olivo', 'abeto', 'arbusto', 'cedro'];
/** Radio de copa y altura del modelo, en metros. El árbol real trae los suyos y se estira hasta ellos. */
export const TALLA: Record<Porte, [number, number]> = { chopo: [2.3, 15], platano: [4.6, 10], podado: [1.8, 4.1], cipres: [1, 9], pino: [3.1, 7.8], encina: [3.1, 6], frutal: [1.8, 3.6], generico: [3.1, 7.8], olivo: [1.7, 3.2], abeto: [2.4, 9], arbusto: [1, 1.2], cedro: [2.7, 9.4] };

const luzAlta = (l: Vector3) => l.clone().add(V(0, 0.7, 0)).normalize();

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
    // Poda de plaza: tronco corto, brazos con muñones y una copa ancha y alta de brotes. En hilera, los flancos se tocan y hacen banda.
    const c = new Color('#bdb5a0'), cruz = tronco(O, 1.85, 0.17, 0.16, c, true, r, 0.04, 8).at(-1)!, R: Racimo[] = [{ c: V(0.1, 3.2, 0), r: V(1.0, 0.92, 1.0) }];
    O.rama([cruz.clone().setY(1.7), cruz, cruz.clone().add(V(0, 0.13, 0)), cruz.clone().add(V(0, 0.2, 0))], [0.165, 0.185, 0.13, 0.01], 8, c, true, 1); // nudo que cierra el corte
    for (let k = 0; k < 7; k++) { const a = k * 0.8976 + r() * 0.3, p = V(Math.cos(a) * 1.05, 2.6 + r() * 0.18, Math.sin(a) * 1.05); O.rama([V(cruz.x, 1.72, cruz.z), V(p.x * 0.2, 1.98, p.z * 0.2), V(p.x * 0.58, 2.3, p.z * 0.58), p], [0.1, 0.115, 0.088, 0.075], 6, c, true, k % 2 ? -1 : 1); O.rama([p, p.clone().add(V(p.x * 0.07, 0.1, p.z * 0.07)), p.clone().add(V(p.x * 0.1, 0.2, p.z * 0.1))], [0.08, 0.12, 0.05], 6, c, true, -1); const q = 0.72 + r() * 0.16; R.push({ c: V(p.x * 1.02, 2.78 + r() * 0.42, p.z * 1.02), r: V(q, 0.86 + r() * 0.2, q) }); }
    follaje(O, { racimos: R, centro: V(0, 2.5, 0), celda: ANCHA, verde: '#768f50', ramos: 430, tam: 0.33 }, r);
  },
  cipres(O, r) {
    tronco(O, 5, 0.13, 0.05, new Color('#8b7a68'), false, r, 0.02, 6); const c = new Color('#738565'), ancho = (t: number) => 0.96 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)), 0.62) * (t > 0.6 ? 1 - (t - 0.6) * 0.75 : 1);
    // Corazón oscuro: tapa la vista de lado a lado, y las ramillas pueden ser pequeñas.
    const N = [0, 0.05, 0.25, 0.5, 0.75, 0.93]; O.rama(N.map((t) => V(0, 0.5 + t * 8.1, 0)), N.map((t, i) => (i ? ancho(t) * 0.7 : 0.05)), 8, new Color('#55664a'), false, 1);
    const n = TACTIL ? 380 : 560;
    for (let k = 0; k < n; k++) {
      const t = Math.pow((k + 0.5) / n, 0.92), a = k * 2.39996 + r() * 0.9, w = ancho(t) * (0.9 + 0.1 * Math.sin(a * 3 + t * 11) + 0.07 * (r() - 0.5)), f = 0.72 + 0.28 * r(), l = V(Math.cos(a), 0, Math.sin(a)), s = (TACTIL ? 0.45 : 0.38) * (1 - t * 0.3) * (0.7 + r() * 0.6), lado = (r() - 0.5) * 0.7;
      O.hoja(l.clone().multiplyScalar(w * f * 0.9).setY(0.72 + t * 7.8 + (r() - 0.5) * 0.2), l.clone().add(V((r() - 0.5) * 1.1, (r() - 0.5) * 0.4, (r() - 0.5) * 1.1)).normalize(), V(l.x * 0.22 - l.z * lado, 1, l.z * 0.22 + l.x * lado), s * 0.8, s * 1.15, ESCAMA, c.clone().multiplyScalar((0.68 + 0.32 * ((f - 0.72) / 0.28)) * (0.8 + 0.22 * t) * (0.8 + r() * 0.4)), l.clone().add(V(0, 0.25, 0)).normalize(), k % 3 ? -1 : 1.6);
    }
  },
  pino(O, r) {
    const c = new Color('#a39687'), eje = tronco(O, 4.9, 0.19, 0.1, c, false, r, 0.2), cruz = eje.at(-1)!, R: Racimo[] = [{ c: V(0, 6.6, 0), r: V(1.1, 1.0, 1.1) }];
    // Copa redonda de penachos sueltos que apuntan hacia fuera y hacia arriba.
    for (let k = 0; k < 17; k++) { const a = k * 2.39996 + r() * 0.5, y = 0.86 - (1.6 * k) / 16, f = Math.sqrt(1 - y * y), q = 0.78 + r() * 0.34; R.push({ c: V(Math.cos(a) * (3.05 - q) * f, 5.15 + y * 2.0, Math.sin(a) * (3.05 - q) * f), r: V(q, q * 0.8, q) }); }
    ramaje(O, (q) => eje[4].clone().lerp(cruz, Math.min(1, Math.max(0, (q.c.y - 3) / 2.6))), R, 0.085, c, false, r, 0.12, 4);
    follaje(O, { racimos: R, centro: V(0, 4.6, 0), celda: AGUJA, verde: '#8b9c6e', ramos: 520, tam: 0.47 }, r);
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
    // Copa alta y abierta: racimos sueltos en la punta de cada rama, sin masa central, para que entre el cielo.
    const c = new Color('#aaa297'), eje = tronco(O, 5.6, 0.19, 0.06, c, false, r, 0.14), R: Racimo[] = [{ c: V(0.15, 7.0, -0.1), r: V(0.85, 0.78, 0.85) }];
    for (let k = 0; k < 17; k++) { const t = (k + 0.5) / 17, y = 2.75 + t * 3.75, w = 3.05 * Math.pow(Math.sin(Math.PI * (0.2 + t * 0.66)), 0.8), a = k * 2.39996 + r() * 0.7, q = 0.7 + r() * 0.42, f = k % 4 === 3 ? 0.35 : 0.82 + r() * 0.18; R.push({ c: V(Math.cos(a) * (w - q) * f, y + (r() - 0.5) * 0.5, Math.sin(a) * (w - q) * f), r: V(q, q * 0.74, q) }); }
    ramaje(O, (q) => { const y = Math.min(5.5, Math.max(1.9, q.c.y - 1.3)), i = eje.findIndex((p) => p.y >= y); return eje[i - 1].clone().lerp(eje[i], (y - eje[i - 1].y) / (eje[i].y - eje[i - 1].y)); }, R, 0.085, c, false, r, 0.18, 5);
    follaje(O, { racimos: R, centro: V(0, 4, 0), celda: MENUDA, verde: '#7b8d63', ramos: 520, tam: 0.41 }, r);
  },
  olivo(O, r) {
    const c = new Color('#c4beb4'), R = copa(9, V(0, 2.1, 0), V(1.7, 1.1, 1.7), 0.42, r, -0.6);
    const a = tronco(O, 0.95, 0.2, 0.14, c, false, r, 0.12).at(-1)!; O.rama([V(0.16, -0.5, 0.05), V(0.2, 0.3, 0.08), V(0.36, 1.05, 0.12)], [0.2, 0.13, 0.09], 6, c, false, 1, 0.1);
    ramaje(O, (q) => (q.c.x > 0.4 ? V(0.36, 1.05, 0.12) : a.clone()), R.slice(1), 0.075, c, false, r, 0.1, 4); follaje(O, { racimos: R, centro: V(0, 1.7, 0), celda: MENUDA, verde: '#97a08a', ramos: 290, tam: 0.35 }, r);
  },
  abeto(O, r) {
    tronco(O, 8.2, 0.17, 0.03, new Color('#77624f'), false, r, 0.03, 7); const c = new Color('#6b8160'), P = 13;
    const piso = (p: number) => { const t = p / P; return { t, y: 0.75 + 7.7 * Math.pow(t, 0.94), R: 2.3 * Math.pow(1 - t, 0.86) * (0.9 + r() * 0.2) }; }, L = Array.from({ length: P }, (_, p) => piso(p));
    // Corazón oscuro en faldas: cierra la copa y marca los pisos aunque la hoja sea pequeña.
    const y: number[] = [], q: number[] = []; for (const e of L) { y.push(e.y - e.R * 0.2, e.y + 0.34); q.push(e.R * 0.52, e.R * 0.38); } y.push(8.75); q.push(0.02);
    O.rama(y.map((v) => V(0, v, 0)), q, 11, new Color('#485a40'), false, 1);
    let k = 0; for (const { t, y: h, R } of L) {
      const n = Math.round(6 + 15 * (1 - t)), g = r() * 6.28;
      for (let i = 0; i < n; i++) {
        // Cada rama sale a su largo y cae: una pluma que hace de tejado, otra en la punta y otra colgando debajo.
        const a = g + (i / n) * 6.283 + (r() - 0.5) * 0.5, f = 0.76 + 0.32 * r(), l = V(Math.cos(a), 0, Math.sin(a)), w = V(-l.z, 0, l.x), s = (0.24 + 0.2 * (1 - t)) * (0.85 + r() * 0.35), cae = 0.3 + r() * 0.22, en = (u: number) => l.clone().multiplyScalar(R * f * u).setY(h - R * f * u * u * cae + (i % 2) * 0.1), luz = l.clone().multiplyScalar(0.8).add(V(0, 0.5, 0)).normalize(), v = 0.8 + r() * 0.3;
        const gira = (r() - 0.5) * 0.8, pon = (u: number, baja: number, caída: number, z: number, som: number, x: number, tr: number) => { const e = l.clone().addScaledVector(w, (r() - 0.5) * 0.7).normalize(); O.pluma(en(u).addScaledVector(l, -s * z), e, s * 2 * z, s * 0.72 * z, baja, caída, ESCAMA, c.clone().multiplyScalar(som * v), luz, x, tr); };
        pon(0.58, 0.25, 0.25, 1.05, 0.68, k % 3 ? -1 : 1.7, 3); pon(0.86, 0.22, 0.62, 0.85 + r() * 0.2, 1, k % 3 === 1 ? 1.7 : -1, 4);
        O.hoja(en(0.66).add(V(0, -s * 0.4, 0)), l.clone().addScaledVector(w, gira * 0.8).setY(0.15).normalize(), V(l.x * 0.7, -1, l.z * 0.7), s * 0.7, s * 0.75, ESCAMA, c.clone().multiplyScalar(0.6 * v), l.clone().setY(0.1).normalize(), k++ % 3 === 2 ? 1.6 : -1);
      }
    }
    for (let i = 0; i < 14; i++) { const a = i * 2.4, l = V(Math.cos(a), 0, Math.sin(a)), z = 1 - i / 17; O.pluma(V(0, 7.85 + i * 0.062, 0), l, 0.36 * z, 0.13 * z, 0.1, 0.5, ESCAMA, c.clone().multiplyScalar(0.85 + r() * 0.25), luzAlta(l), i % 3 ? -1 : 1.5, 2); } // la punta, vestida
    for (let i = 0; i < 4; i++) { const a = i * 1.7, l = V(Math.cos(a), 0, Math.sin(a)); O.hoja(V(0, 8.5 + i * 0.09, 0), l, V(l.z * 0.25, 1, -l.x * 0.25), 0.1, 0.26, ESCAMA, c, luzAlta(l), i % 2 ? -1 : 1.2); }
  },
  cedro(O, r) {
    // Cedro del Atlas azulado: guía fina a la vista y ramas largas y desiguales que suben, se abren y dejan aire entre piso y piso.
    tronco(O, 9.1, 0.15, 0.025, new Color('#9a8c7e'), false, r, 0.05, 7); const c = new Color('#93a4a4'), leña = new Color('#85786d'), N = TACTIL ? 50 : 66; let k = 0;
    for (let i = 0; i < N; i++) {
      const t = i / N, a = i * 2.39996 + (r() - 0.5) * 0.9, y0 = 0.45 + 8.1 * Math.pow(t, 0.95), L = Math.max(0.28, 2.95 * Math.pow(1 - t, 0.98) * (0.66 + r() * 0.5)), l = V(Math.cos(a), 0, Math.sin(a)), w = V(-l.z, 0, l.x), sube = 0.14 + 0.5 * Math.min(1, t * 3) + r() * 0.26, dobla = (r() - 0.5) * 0.6;
      const en = (u: number) => V(0, y0, 0).addScaledVector(l, L * u).addScaledVector(w, L * dobla * u * u).add(V(0, L * (sube * u - 0.4 * u * u), 0)), v = 0.82 + r() * 0.3;
      if (t < 0.75) O.rama([en(0), en(0.5), en(0.92)], [0.04 * (1 - t * 0.6), 0.026 * (1 - t * 0.5), 0.008], 3, leña, false, i % 2 ? -1 : 1);
      const n = Math.max(2, Math.round(L / (TACTIL ? 0.27 : 0.2)));
      for (let j = 0; j < n; j++) {
        // Matas cortas a los dos lados de la rama, cada una con su giro: dos que se abren y otra que cuelga.
        const u = 0.12 + (0.86 * (j + 0.4)) / n, o = en(u), d = en(Math.min(1.05, u + 0.12)).sub(o).normalize(), s = (0.31 - 0.11 * u) * (0.8 + r() * 0.5), som = (0.6 + 0.4 * u) * v * (0.84 + r() * 0.28), luz = l.clone().multiplyScalar(0.7).add(V(0, 0.5, 0)).normalize();
        for (const z of j % 2 ? [1, -0.4] : [-1, 0.4]) O.hoja(o.clone().addScaledVector(w, z * s * 0.4), V(l.x * 0.5, 0.9, l.z * 0.5).addScaledVector(w, (r() - 0.5) * 1.6).normalize(), d.clone().addScaledVector(w, z * 0.8).add(V(0, (r() - 0.5) * 0.5, 0)), s * (TACTIL ? 0.52 : 0.42), s * 1.1, ESCAMA, c.clone().multiplyScalar(som), luz, k++ % 3 ? -1 : 1.8);
        O.hoja(o.clone().add(V(0, -s * 0.4, 0)), w.clone().addScaledVector(l, (r() - 0.5) * 2).setY(0.15).normalize(), d.clone().multiplyScalar(0.6).setY(-0.8), s * 0.4, s * 0.95, ESCAMA, c.clone().multiplyScalar(som * 0.72), l.clone().add(V(0, 0.15, 0)).normalize(), k++ % 3 === 1 ? 1.7 : -1);
      }
    }
    for (let i = 0; i < 5; i++) { const a = i * 2.4, l = V(Math.cos(a), 0, Math.sin(a)); O.hoja(V(0, 8.6 + i * 0.16, 0), l, V(l.z * 0.7, 1, -l.x * 0.7), 0.05, 0.17, ESCAMA, c, luzAlta(l), i % 2 ? -1 : 1.2); }
  },
  arbusto(O, r) {
    // Varias masas que nacen del suelo, cada una con su altura, y varas que rematan la copa sin salirse: el arbusto se estira hasta su alto real y una vara suelta se volvía un pincho.
    const c = new Color('#8f8068'), R: Racimo[] = MASAS.map(([a, d, q, h]) => { a += r() * 0.7; h *= 1.1 * (0.85 + r() * 0.25); return { c: V(Math.cos(a) * d, h * 0.45, Math.sin(a) * d), r: V(q, h * 0.55, q) }; });
    follaje(O, { racimos: R, centro: V(0, 0.1, 0), celda: MENUDA, verde: '#8d9a66', ramos: 118, tam: 0.25 }, r);
    for (const q of R) { const o = V(q.c.x * 0.4, -0.1, q.c.z * 0.4), p = q.c.clone().add(V((r() - 0.5) * 0.4, q.r.y * (0.7 + r() * 0.2), (r() - 0.5) * 0.4)); O.rama([o, o.clone().lerp(p, 0.6).add(V(0, 0.05, 0)), p], [0.022, 0.015, 0.006], 3, c, false, -1); O.hoja(p, V(r() - 0.5, 0.1, r() - 0.5).normalize(), V(q.c.x * 0.5, 1, q.c.z * 0.5), 0.13, 0.11, MENUDA, new Color('#97a56e'), V(q.c.x, 1, q.c.z).normalize(), -1); }
  },
};
/** Modelo de un porte. `sem` cambia ramas y copa: la segunda variante evita que se repita el mismo dibujo. */
export function modelo(p: Porte, sem = 0) { const O = new Obra(), r = semilla(101 + PORTES.indexOf(p) * 17 + sem * 7919); HACER[p](O, r); return O.geo(); }

export type Forma = 'cesped' | 'hierba' | 'zarza' | 'carrizo' | 'cana';
export const FORMAS: Forma[] = ['cesped', 'hierba', 'zarza', 'carrizo', 'cana'];
/** Matas de 1 m de talla. Las láminas nacen del suelo, así que su eje es el pie y al alejarse se recogen hacia él. */
export function mata(f: Forma): ReturnType<Obra['geo']> {
  const O = new Obra(), r = semilla(31 + FORMAS.indexOf(f) * 13), b = new Color('#fff');
  if (f === 'zarza') {
    const pon = (o: Vector3, l: Vector3, w: number, h: number, ce: number, som: number, k: number, pie = 0) => O.hoja(o, l.clone().add(V((r() - 0.5) * 0.9, 0.2 + r() * 0.5, (r() - 0.5) * 0.9)).normalize(), l.clone().multiplyScalar(0.6).add(V((r() - 0.5) * 0.8, 0.9, (r() - 0.5) * 0.8)), w, h, ce, b.clone().multiplyScalar(som * (0.86 + r() * 0.26)), l.clone().add(V(0, 0.4 + o.y, 0)).normalize(), k, pie);
    for (const [a0, d, q, h] of MASAS) {
      const c = V(Math.cos(a0) * d, 0, Math.sin(a0) * d);
      for (let k = 0; k < HOJAS_ZARZA; k++) { const u = (k + 0.3) / HOJAS_ZARZA, a = a0 + k * 2.39996, l = V(Math.cos(a), 0, Math.sin(a)), t = 0.31 * (0.8 + r() * 0.4); pon(c.clone().addScaledVector(l, q * Math.sqrt(1 - u * u) * 0.8).setY(0.1 + u * h * 0.78), l, t, t, k % 4 ? MENUDA : CHOPERA, 0.58 + 0.5 * u * h + 0.08 * h, k % 3 ? -1 : 1.75); }
      const l = V(Math.cos(a0) * 0.4, 0, Math.sin(a0) * 0.4); pon(c.clone().setY(h * 0.82), l, 0.1, 0.17 + r() * 0.12, CHOPERA, 1.05, -1, 1); // vara suelta
    }
    // Falda pegada al suelo, de ancho desigual: sin ella se ve el borde redondo.
    for (let k = 0; k < 6; k++) { const a = k * 1.047 + r() * 0.6, l = V(Math.cos(a), 0, Math.sin(a)); pon(l.clone().multiplyScalar(0.62 + r() * 0.34).setY(-0.03), l, 0.26 + r() * 0.12, 0.13 + r() * 0.1, MENUDA, 0.66, k % 2 ? -1 : 1.4, 1); }
    return O.geo();
  }
  if (f === 'cana') {
    // Caña de ribera (solo Letux): vergas finas y apretadas que se vencen hacia el mismo lado, con hojas largas a un lado y a otro que se arquean y cuelgan, y penacho en las altas.
    const vara = new Color('#cfcf92').multiplyScalar(1.5), seca = new Color('#e2d2a0'), N = TACTIL ? 15 : 26, va = V(0.8, 0, 0.6);
    for (let k = 0; k < N; k++) {
      const a = k * 2.39996 + r() * 0.9, d = 0.66 * Math.pow((k + 0.4) / N, 0.6), y = (0.55 + 0.45 * r()) * (1.04 - 0.3 * d), l = (0.12 + 0.42 * r() * r() + 0.2 * d) * y, D = V(Math.cos(a) * d * 0.8, 0, Math.sin(a) * d * 0.8).add(va).normalize(), pas = r() < 0.16, g0 = r() * 6.28;
      const en = (t: number) => V(Math.cos(a) * d, y * t * (1 - 0.05 * t * t), Math.sin(a) * d).addScaledVector(D, l * t * t * (0.6 + 0.4 * t)), tono = pas ? seca : b;
      O.rama([en(-0.04), en(0.45), en(0.8), en(1)], [0.0062, 0.0058, 0.004, 0.001], 3, (pas ? seca : vara).clone().multiplyScalar(0.74 + r() * 0.25), true, 1);
      const H = pas ? 4 : TACTIL ? 8 : 10;
      for (let i = 0; i < H; i++) {
        // Alternas, en dos filas: las de abajo más secas y caídas, las de arriba tiesas y claras.
        const t = 0.16 + (0.82 * (i + r() * 0.7)) / H, g = g0 + i * 3.1416 + (r() - 0.5) * 1.1, L = V(Math.cos(g), 0, Math.sin(g)).addScaledVector(va, 0.25).normalize(), c = tono.clone().lerp(seca, Math.max(0, 0.5 - t) * 1.1).multiplyScalar((0.8 + 0.45 * t) * (0.84 + r() * 0.32));
        O.cinta(en(t), L, (0.3 + 0.17 * r()) * (1.1 - 0.35 * t), (TACTIL ? 0.021 : 0.0165) + r() * 0.007, 0.62 + 0.4 * t, 0.7 + 0.45 * r() - 0.3 * t, (r() - 0.5) * 1.5, c, i % 3 === 1 ? 1.5 : i % 3 ? -1 : 1.3);
      }
      if (y > 0.76 && k % 2) for (let i = 0; i < 6; i++) O.cinta(en(0.86 + i * 0.025), D.clone().addScaledVector(V(-D.z, 0, D.x), (i % 2 ? 0.22 : -0.22) * r()).normalize(), 0.13 + 0.05 * r(), 0.0065, 1.25 - 0.1 * i, 0.95, 0.6, new Color('#dccaa4').multiplyScalar(1 + r() * 0.25), i % 3 ? -1 : 1.6); // penacho
    }
    // Brotes bajos: cierran el pie de la mata, cada uno a su altura.
    for (let k = 0; k < 26; k++) { const a = k * 2.39996 + r(), d = 0.12 + 0.6 * Math.sqrt(r()), L = V(Math.cos(a + r() - 0.5), 0, Math.sin(a + r() - 0.5)); O.cinta(V(Math.cos(a) * d, -0.02, Math.sin(a) * d), L, 0.2 + 0.16 * r(), 0.017 + r() * 0.008, 0.9 + 0.7 * r(), 0.55 + 0.5 * r(), (r() - 0.5) * 1.5, b.clone().lerp(seca, r() < 0.3 ? 0.7 : 0.1).multiplyScalar(0.72 + r() * 0.3), k % 2 ? 1.3 : -1); }
    return O.geo();
  }
  // Láminas estrechas que nacen de un pie común y se abren en abanico: de cerca no se ve ningún corte recto en el suelo.
  const [n, w, h, abre, ce, cae] = f === 'cesped' ? [14, 0.42, 0.3, 0.6, HIERBA, 0.5] : f === 'hierba' ? [14, 0.4, 0.54, 0.26, HIERBA, 0.75] : [9, 0.3, 0.98, 0.3, CARRIZO, 0.16];
  for (let k = 0; k < n; k++) {
    const a = k * 2.39996 + r() * 0.7, u = Math.sqrt((k + 0.2) / n), d = abre * u, l = V(Math.cos(a), 0, Math.sin(a)), g = a + (k % 2 ? 0 : 1.5708) + (r() - 0.5) * 1.2, s = (0.72 + r() * 0.5) * (1.12 - 0.36 * u);
    O.hoja(l.clone().multiplyScalar(d).setY(-0.05), V(Math.cos(g), 0.1, Math.sin(g)), l.clone().multiplyScalar(cae * u * (0.6 + r() * 0.8)).setY(1), w * (0.8 + r() * 0.4), h * s, ce, b.clone().multiplyScalar(0.82 + r() * 0.3), l.clone().multiplyScalar(0.35).setY(1).normalize(), k % 3 ? -1 : 1.5, 1);
  }
  return O.geo();
}
