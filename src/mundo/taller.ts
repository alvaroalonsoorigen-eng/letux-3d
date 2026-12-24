/** Taller de cantería: piezas curvas y molduradas para la iglesia. Trabaja sobre un plano de fachada (s a lo largo, h en alto, v hacia fuera). */
import { Color, ShapeUtils, Vector2 } from 'three';
import { azar } from '../datos';
import { type Malla, matiz, type V3 } from './malla';

export type P2 = [number, number];
type C = Color | string;
/** Tipos de material propios de aparejo.ts; los negativos son los de MAT. */
export const SILLAR = 41, LADRILLO = 42, LABRADA = 43, TABLON = 44, APLANTILLADO = 45;

/** Tono propio para cada pieza (devuelve un color nuevo para poder guardarlo). */
export const tono = (c: string, r: number, f = 0.06) => matiz(c, r, f, new Color());

export class Plano {
  L: number; u: V3; n: V3;
  /** De izquierda a derecha visto desde fuera. `y` es la altura cero y `cota`, la de la calle al pie. */
  constructor(public a: P2, b: P2, public y: number, public cota = y) {
    this.L = Math.hypot(b[0] - a[0], b[1] - a[1]); this.u = [(b[0] - a[0]) / this.L, 0, (b[1] - a[1]) / this.L]; this.n = [-this.u[2], 0, this.u[0]];
  }
  en(s: number, h: number, v: number): V3 { return [this.a[0] + this.u[0] * s + this.n[0] * v, this.y + h, this.a[1] + this.u[2] * s + this.n[2] * v]; }
  /** Dirección en el mundo de un vector del plano. */
  dir(s: number, h: number, v: number): V3 { return [this.u[0] * s + this.n[0] * v, h, this.u[2] * s + this.n[2] * v]; }
  con(M: Malla, tipo: number, f: () => void) {
    if (tipo > 0) { M.marco = { ox: this.a[0], oz: this.a[1], ux: this.u[0], uz: this.u[2], tipo, L: this.cota }; f(); M.marco = null; }
    else M.con(tipo, f);
  }
  rect(M: Malla, s0: number, s1: number, h0: number, h1: number, v: number, c: C) { M.quad(this.en(s0, h0, v), this.en(s1, h0, v), this.en(s1, h1, v), this.en(s0, h1, v), c, this.n); }
  /** Caja con las aristas de delante matadas con un bisel `b`. */
  caja(M: Malla, s0: number, s1: number, h0: number, h1: number, v0: number, v1: number, c: C, b = 0) {
    const e = (s: number, h: number, v: number) => this.en(s, h, v), d = (s: number, h: number, v: number) => this.dir(s, h, v), w = v1 - b;
    this.rect(M, s0 + b, s1 - b, h0 + b, h1 - b, v1, c);
    M.quad(e(s0, h1, v0), e(s1, h1, v0), e(s1, h1, w), e(s0, h1, w), c, [0, 1, 0]); M.quad(e(s0, h0, v0), e(s1, h0, v0), e(s1, h0, w), e(s0, h0, w), c, [0, -1, 0]);
    M.quad(e(s0, h0, v0), e(s0, h0, w), e(s0, h1, w), e(s0, h1, v0), c, d(-1, 0, 0)); M.quad(e(s1, h0, v0), e(s1, h0, w), e(s1, h1, w), e(s1, h1, v0), c, d(1, 0, 0));
    if (b > 0) {
      M.quad(e(s0, h1, w), e(s1, h1, w), e(s1 - b, h1 - b, v1), e(s0 + b, h1 - b, v1), c, d(0, 1, 1)); M.quad(e(s0, h0, w), e(s1, h0, w), e(s1 - b, h0 + b, v1), e(s0 + b, h0 + b, v1), c, d(0, -1, 1));
      M.quad(e(s0, h0, w), e(s0, h1, w), e(s0 + b, h1 - b, v1), e(s0 + b, h0 + b, v1), c, d(-1, 0, 1)); M.quad(e(s1, h0, w), e(s1, h1, w), e(s1 - b, h1 - b, v1), e(s1 - b, h0 + b, v1), c, d(1, 0, 1));
    }
  }
  /** Paño plano de contorno cualquiera con huecos de verdad; `fondo` es la hondura de los derrames y puede cambiar por hueco. */
  pano(M: Malla, borde: P2[], huecos: P2[][], v: number, c: C, fondo: number | number[] = 0, cD: C = c, tipoD = 0) {
    const V = (r: P2[]) => r.map(([a, b]) => new Vector2(a, b)), area = (r: P2[]) => ShapeUtils.area(V(r));
    const B = area(borde) < 0 ? [...borde].reverse() : borde, H = huecos.map((q) => (area(q) > 0 ? [...q].reverse() : q)), todo = [...B, ...H.flat()];
    for (const [i, j, k] of ShapeUtils.triangulateShape(V(B), H.map(V))) M.tri(this.en(...todo[i], v), this.en(...todo[j], v), this.en(...todo[k], v), c, this.n);
    const derrames = () => huecos.forEach((q, i) => { const D = typeof fondo === 'number' ? fondo : fondo[i]; if (D) this.derrame(M, q, v, v - D, cD); });
    if (tipoD) { const g = M.marco; M.marco = null; this.con(M, tipoD, derrames); M.marco = g; } else derrames();
  }
  /** Cara interior de un hueco, de v0 a v1. */
  derrame(M: Malla, q: P2[], v0: number, v1: number, c: C) {
    let cs = 0, ch = 0; for (const p of q) { cs += p[0] / q.length; ch += p[1] / q.length; }
    q.forEach((a, k) => { const b = q[(k + 1) % q.length], ds = b[0] - a[0], dh = b[1] - a[1]; let ns = -dh, nh = ds; if (ns * (cs - a[0]) + nh * (ch - a[1]) < 0) { ns = -ns; nh = -nh; } M.quad(this.en(...a, v0), this.en(...b, v0), this.en(...b, v1), this.en(...a, v1), c, this.dir(ns, nh, 0)); });
  }
  fondo(M: Malla, q: P2[], v: number, c: C) { const V = q.map(([a, b]) => new Vector2(a, b)); for (const [i, j, k] of ShapeUtils.triangulateShape(V, [])) M.tri(this.en(...q[i], v), this.en(...q[j], v), this.en(...q[k], v), c, this.n); }
  /** Moldura que recorre un camino dibujado en la fachada. Perfil = [vuelo, separación del camino hacia su izquierda].
   *  `suave` reparte la luz en las curvas; `esq0` y `esq1` la dejan a inglete en la esquina del edificio. */
  moldura(M: Malla, camino: P2[], perfil: P2[], c: C | ((k: number) => C), o: { cerrado?: boolean; suave?: boolean; esq0?: number; esq1?: number; tapas?: boolean } = {}) {
    const n = camino.length, nor = (k: number): P2 => { const a = camino[k % n], b = camino[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    const tr = o.cerrado ? n : n - 1, ing = camino.map((_, k): P2 => { const a = nor(k > 0 ? k - 1 : o.cerrado ? n - 1 : 0), b = nor(k < tr ? k : o.cerrado ? 0 : tr - 1), d = Math.max(0.3, 1 + a[0] * b[0] + a[1] * b[1]); return [(a[0] + b[0]) / d, (a[1] + b[1]) / d]; });
    const pt = (k: number, [v, w]: P2): V3 => { const i = k % n, q = camino[i], g = ing[i], x = !o.cerrado && k === 0 ? -(o.esq0 ?? 0) * v : !o.cerrado && k === n - 1 ? (o.esq1 ?? 0) * v : 0; return this.en(q[0] + g[0] * w + x, q[1] + g[1] * w, v); };
    for (let k = 0; k < tr; k++) {
      const col = typeof c === 'function' ? c(k) : c, g = nor(k), a = o.suave ? ing[k % n] : g, b = o.suave ? ing[(k + 1) % n] : g;
      for (let i = 0; i + 1 < perfil.length; i++) {
        const p = perfil[i], q = perfil[i + 1], dv = q[0] - p[0], dw = q[1] - p[1]; if (Math.abs(dv) + Math.abs(dw) < 1e-5) continue;
        const na = this.dir(-a[0] * dv, -a[1] * dv, dw), nb = this.dir(-b[0] * dv, -b[1] * dv, dw), A = pt(k, p), B = pt(k + 1, p), D = pt(k + 1, q), E = pt(k, q);
        if (o.suave) { M.triS(A, B, D, na, nb, nb, col); M.triS(A, D, E, na, nb, na, col); } else M.quad(A, B, D, E, col, na);
      }
    }
    if (o.tapas && !o.cerrado) for (const k of [0, n - 1]) {
      const P: P2[] = [...perfil, [Math.min(0, perfil[0][0]), perfil[perfil.length - 1][1]], [Math.min(0, perfil[0][0]), perfil[0][1]]], V = P.map(([a, b]) => new Vector2(a, b)), g = nor(k ? tr - 1 : 0), e = k ? 1 : -1, col = typeof c === 'function' ? c(k ? tr - 1 : 0) : c;
      for (const [i, j, l] of ShapeUtils.triangulateShape(V, [])) M.tri(pt(k, P[i]), pt(k, P[j]), pt(k, P[l]), col, this.dir(g[1] * e, -g[0] * e, 0));
    }
  }
  /** Moldura horizontal que se quiebra en planta. Camino = [s, v] de izquierda a derecha; perfil = [vuelo, altura]. */
  imposta(M: Malla, camino: P2[], perfil: P2[], h: number, c: C, tapa = true) {
    const n = camino.length, nor = (k: number): P2 => { const a = camino[k], b = camino[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    const ing = camino.map((_, k): P2 => { const a = nor(Math.max(0, k - 1)), b = nor(Math.min(n - 2, k)), d = Math.max(0.3, 1 + a[0] * b[0] + a[1] * b[1]); return [(a[0] + b[0]) / d, (a[1] + b[1]) / d]; });
    const pt = (k: number, [d, z]: P2) => this.en(camino[k][0] + ing[k][0] * d, h + z, Math.max(-0.02, camino[k][1] + ing[k][1] * d));
    for (let k = 0; k + 1 < n; k++) { const g = nor(k); for (let i = 0; i + 1 < perfil.length; i++) { const p = perfil[i], q = perfil[i + 1]; M.quad(pt(k, p), pt(k + 1, p), pt(k + 1, q), pt(k, q), c, this.dir(g[0] * (q[1] - p[1]), -(q[0] - p[0]), g[1] * (q[1] - p[1]))); } }
    if (tapa) for (const [p, y] of [[perfil[perfil.length - 1], 1], [perfil[0], -1]] as [P2, number][]) {
      const r = [...camino.map((_, k): P2 => [camino[k][0] + ing[k][0] * p[0], Math.max(-0.02, camino[k][1] + ing[k][1] * p[0])])], V = r.map(([a, b]) => new Vector2(a, b));
      for (const [i, j, l] of ShapeUtils.triangulateShape(V, [])) M.tri(this.en(r[i][0], h + p[1], r[i][1]), this.en(r[j][0], h + p[1], r[j][1]), this.en(r[l][0], h + p[1], r[l][1]), c, [0, y, 0]);
    }
  }
}

/** Hueco con cabeza en arco: centro, ancho, base y clave. */
export function vano(s: number, w: number, h0: number, h1: number, n = 16): P2[] {
  const r = w / 2, y = h1 - r; return [[s - r, h0], [s + r, h0], ...Array.from({ length: n + 1 }, (_, k): P2 => { const a = (Math.PI * k) / n; return [s + Math.cos(a) * r, y + Math.sin(a) * r]; })];
}
export const cuadro = (s0: number, s1: number, h0: number, h1: number): P2[] => [[s0, h0], [s1, h0], [s1, h1], [s0, h1]];
/** Arco de a0 a a1 (radianes) alrededor de un punto. */
export const arco = (s: number, h: number, r: number, a0: number, a1: number, n: number): P2[] => Array.from({ length: n + 1 }, (_, k) => { const a = a0 + ((a1 - a0) * k) / n; return [s + Math.cos(a) * r, h + Math.sin(a) * r]; });

/** Pieza de torno: perfil [radio, altura] de abajo arriba alrededor de un eje vertical. */
export function torno(M: Malla, c: V3, perfil: P2[], n: number, col: C, giro = 0, liso = true) {
  for (let i = 0; i + 1 < perfil.length; i++) {
    const [r0, y0] = perfil[i], [r1, y1] = perfil[i + 1], dr = r1 - r0, dy = y1 - y0;
    for (let k = 0; k < n; k++) {
      const a = giro + (k / n) * 6.28319, b = giro + ((k + 1) / n) * 6.28319, P = (t: number, r: number, y: number): V3 => [c[0] + Math.cos(t) * r, c[1] + y, c[2] + Math.sin(t) * r], N = (t: number): V3 => [Math.cos(t) * dy, -dr, Math.sin(t) * dy];
      if (liso) { M.triS(P(a, r0, y0), P(b, r0, y0), P(b, r1, y1), N(a), N(b), N(b), col); M.triS(P(a, r0, y0), P(b, r1, y1), P(a, r1, y1), N(a), N(b), N(a), col); }
      else M.quad(P(a, r0, y0), P(b, r0, y0), P(b, r1, y1), P(a, r1, y1), col, N((a + b) / 2));
    }
  }
}
/** Bola con luz continua. */
export const esfera = (M: Malla, c: V3, r: number, col: C, n = 16) => torno(M, c, Array.from({ length: 9 }, (_, k): P2 => { const a = -Math.PI / 2 + (Math.PI * k) / 8; return [Math.max(0.0005, Math.cos(a) * r), Math.sin(a) * r]; }), n, col);

/** Barra de forja que sigue una línea; `r` puede afinar hacia la punta. */
export function tubo(M: Malla, l: V3[], r: number, col: C, n = 6, punta = r) {
  const N = l.length, tg = l.map((_, k): V3 => { const a = l[Math.max(0, k - 1)], b = l[Math.min(N - 1, k + 1)], q = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return [(b[0] - a[0]) / q, (b[1] - a[1]) / q, (b[2] - a[2]) / q]; });
  const cr = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], un = (a: V3): V3 => { const q = Math.hypot(...a) || 1; return [a[0] / q, a[1] / q, a[2] / q]; };
  let e = un(cr(tg[0], Math.abs(tg[0][1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const an = l.map((p, k) => { const t = tg[k], d = e[0] * t[0] + e[1] * t[1] + e[2] * t[2]; e = un([e[0] - t[0] * d, e[1] - t[1] * d, e[2] - t[2] * d]); const f = cr(t, e), R = r + ((punta - r) * k) / (N - 1); return Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.28319 + Math.PI / n, c = Math.cos(a), s = Math.sin(a), v: V3 = [e[0] * c + f[0] * s, e[1] * c + f[1] * s, e[2] * c + f[2] * s]; return { p: [p[0] + v[0] * R, p[1] + v[1] * R, p[2] + v[2] * R] as V3, v }; }); });
  for (let k = 0; k + 1 < N; k++) for (let i = 0; i < n; i++) { const A = an[k][i], B = an[k][(i + 1) % n], D = an[k + 1][(i + 1) % n], E = an[k + 1][i]; if (n < 5) { M.quad(A.p, B.p, D.p, E.p, col, [A.v[0] + B.v[0], A.v[1] + B.v[1], A.v[2] + B.v[2]]); continue; } M.triS(A.p, B.p, D.p, A.v, B.v, D.v, col); M.triS(A.p, D.p, E.p, A.v, D.v, E.v, col); }
}
/** Voluta de forja en el plano: arranca en el centro y se abre. */
export const voluta = (s: number, h: number, r0: number, r1: number, a0: number, vueltas: number, n = 14): P2[] => Array.from({ length: n + 1 }, (_, k) => { const f = k / n, a = a0 + vueltas * 6.28319 * f, r = r0 + (r1 - r0) * f; return [s + Math.cos(a) * r, h + Math.sin(a) * r]; });

/** Talla libre: convierte un volumen dado por su distancia en una malla suave (redes de superficie). */
export function talla(M: Malla, d: (x: number, y: number, z: number) => number, a: V3, b: V3, paso: number, a3: (p: V3) => V3, dir: (p: V3) => V3, col: (p: V3) => C) {
  const n = [0, 1, 2].map((k) => Math.ceil((b[k] - a[k]) / paso) + 1), en = (i: number, j: number, k: number) => (k * n[1] + j) * n[0] + i, D = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) D[en(i, j, k)] = d(a[0] + i * paso, a[1] + j * paso, a[2] + k * paso);
  const V = new Map<number, V3>();
  for (let k = 0; k + 1 < n[2]; k++) for (let j = 0; j + 1 < n[1]; j++) for (let i = 0; i + 1 < n[0]; i++) {
    let sx = 0, sy = 0, sz = 0, q = 0; const v = (e: number) => D[en(i + (e & 1), j + ((e >> 1) & 1), k + (e >> 2))];
    for (const [e, f] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) { const x = v(e), y = v(f); if (x < 0 === y < 0) continue; const t = x / (x - y); sx += (e & 1) + t * ((f & 1) - (e & 1)); sy += ((e >> 1) & 1) + t * (((f >> 1) & 1) - ((e >> 1) & 1)); sz += (e >> 2) + t * ((f >> 2) - (e >> 2)); q++; }
    if (q) V.set(en(i, j, k), [a[0] + (i + sx / q) * paso, a[1] + (j + sy / q) * paso, a[2] + (k + sz / q) * paso]);
  }
  const g = (p: V3): V3 => { const e = paso * 0.6; return [d(p[0] + e, p[1], p[2]) - d(p[0] - e, p[1], p[2]), d(p[0], p[1] + e, p[2]) - d(p[0], p[1] - e, p[2]), d(p[0], p[1], p[2] + e) - d(p[0], p[1], p[2] - e)]; };
  const cara = (q: (V3 | undefined)[]) => { if (q.some((p) => !p)) return; const [A, B, E, F] = q as V3[], N = [A, B, E, F].map((p) => dir(g(p))), P = [A, B, E, F].map(a3), c = col(A); M.triS(P[0], P[1], P[2], N[0], N[1], N[2], c); M.triS(P[0], P[2], P[3], N[0], N[2], N[3], c); };
  for (let k = 1; k + 1 < n[2]; k++) for (let j = 1; j + 1 < n[1]; j++) for (let i = 1; i + 1 < n[0]; i++) {
    const o = D[en(i, j, k)] < 0, G = (x: number, y: number, z: number) => V.get(en(x, y, z));
    if (o !== D[en(i + 1, j, k)] < 0) cara([G(i, j - 1, k - 1), G(i, j, k - 1), G(i, j, k), G(i, j - 1, k)]);
    if (o !== D[en(i, j + 1, k)] < 0) cara([G(i - 1, j, k - 1), G(i, j, k - 1), G(i, j, k), G(i - 1, j, k)]);
    if (o !== D[en(i, j, k + 1)] < 0) cara([G(i - 1, j - 1, k), G(i, j - 1, k), G(i, j, k), G(i - 1, j, k)]);
  }
}
export const al = azar;
