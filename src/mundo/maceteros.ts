/** Macetas, macetones, jardineras y flores de ventana con volumen, comunes a los cuatro pueblos. Solo usa la Malla.
 *  Regla: nada de esto se pone si no se ve en la foto más reciente.
 *  `m` lleva el recipiente, la tierra y el bulto oscuro de la mata (se ven siempre); `d` lleva hojas y flores (solo de cerca). */
import { MAT, type Malla, type V3 } from './malla';

export type Flor = 'geranio' | 'petunia' | 'colgante' | 'arbusto' | 'cipres' | 'tuya' | 'largas' | 'seca' | 'ninguna';
export type Mata = { planta?: Flor; flor?: string | string[]; verde?: string[]; porte?: number; densidad?: number; cae?: number; sem?: number };
type P2 = [number, number];

const VERDES: Record<Flor, string[]> = {
  geranio: ['#4e7236', '#5f8640', '#3f602c', '#6f9549'], petunia: ['#557a3c', '#668c46', '#466a31', '#769a50'], colgante: ['#4a7038', '#5b8243', '#3c5d2d', '#6d9350'],
  arbusto: ['#3f5c2e', '#4f6f38', '#5f8142', '#345027'], cipres: ['#2f4a28', '#3d5c31', '#27401f', '#486a39'], tuya: ['#4b6b2f', '#5d7f38', '#3b5826', '#6f9146'], largas: ['#4c7340', '#5e8a4c', '#3b5f33', '#79a05c'], seca: ['#8d7a52', '#9c8960', '#7a6844', '#a99770'], ninguna: ['#000000'],
};
const FLORES: Partial<Record<Flor, string[]>> = { geranio: ['#c8202c', '#d9364a', '#b3141f'], petunia: ['#b43a8c', '#d56bb0', '#8e2a86'], colgante: ['#d64a5e', '#e88a98', '#c03048'] };

const az = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const tono = (c: string, k: number) => { const n = parseInt(c.slice(1), 16), f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k))); return '#' + ((f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, '0'); };
const mas = (p: V3, v: V3, k: number): V3 => [p[0] + v[0] * k, p[1] + v[1] * k, p[2] + v[2] * k];
const uni = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cruz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Hoja doblada por el nervio: punta fina o, con `ronda`, ancha como la del geranio. `v` hacia dónde crece, `n` su cara de arriba. */
function hoja(d: Malla, p: V3, v: V3, n: V3, l: number, w: number, c: string, ronda = false) {
  const s = uni(cruz(v, n)), c2 = tono(c, 0.86), t = mas(mas(p, v, l), n, -l * 0.22), a = mas(mas(mas(p, v, l * (ronda ? 0.3 : 0.4)), s, w), n, l * 0.14), b = mas(mas(mas(p, v, l * (ronda ? 0.3 : 0.4)), s, -w), n, l * 0.14);
  if (!ronda) { d.tri(p, a, t, c, n); d.tri(p, t, b, c2, n); return; }
  const e = mas(mas(mas(p, v, l * 0.82), s, w * 0.72), n, -l * 0.02), f = mas(mas(mas(p, v, l * 0.82), s, -w * 0.72), n, -l * 0.02);
  d.tri(p, a, e, c, n); d.tri(p, e, t, c, n); d.tri(p, t, f, c2, n); d.tri(p, f, b, c2, n);
}
/** Cabezuela de geranio: media bola de pétalos sueltos, más clara arriba. */
function cabezuela(d: Malla, p: V3, r: number, c: string, s: number) {
  for (let i = 0; i < 9; i++) {
    const g = i * 2.4 + az(s) * 6.28, h = i / 9, k = Math.sqrt(1 - h * h * 0.9), n: V3 = uni([Math.cos(g) * k, 0.15 + h, Math.sin(g) * k]), q = mas(p, n, r * 0.72), t = uni(cruz(n, [Math.sin(g * 3), 0.4, Math.cos(g * 3)])), b = cruz(n, t), w = r * 0.62, col = tono(c, 0.8 + 0.32 * h + 0.12 * (az(s + i) - 0.5));
    const e = [0, 1, 2, 3, 4].map((j) => { const a = j * 1.2566; return mas(mas(mas(q, t, Math.cos(a) * w), b, Math.sin(a) * w), n, -r * 0.16); });
    for (let j = 0; j < 5; j += 1) d.tri(mas(q, n, r * 0.1), e[j], e[(j + 1) % 5], col, n);
  }
}
/** Flor en trompeta (petunia): cinco pétalos abiertos y el centro hundido. */
function trompeta(d: Malla, p: V3, n: V3, r: number, c: string) {
  const t = uni(cruz(n, [0.3, 1, 0.2])), b = cruz(n, t), f = mas(p, n, -r * 0.45);
  for (let j = 0; j < 5; j++) { const a0 = j * 1.2566, a1 = a0 + 1.2566, m = a0 + 0.6283, P = (a: number, k: number) => mas(mas(p, t, Math.cos(a) * r * k), b, Math.sin(a) * r * k); d.tri(f, P(a0, 0.82), P(m, 1.08), c, n); d.tri(f, P(m, 1.08), P(a1, 0.82), tono(c, 0.88), n); }
}
const tallo = (d: Malla, a: V3, b: V3, g: number, c: string) => { for (const v of [[g, 0, 0], [0, 0, g]] as V3[]) d.quad(mas(a, v, -1), mas(a, v, 1), mas(b, v, 0.6), mas(b, v, -0.6), c, [v[2], 0.2, v[0]]); };

/** Bulto oscuro del centro de la mata: rellena entre las hojas y es lo que queda a lo lejos. */
function bulto(m: Malla, c: V3, ux: P2, a: number, h: number, f: number, col: string, pico = false) {
  const N = 7, R: [number, number][] = pico ? [[0.6, 0.02], [0.8, 0.28], [0.42, 0.68]] : [[0.5, 0], [0.9, 0.42], [0.62, 0.8]], q = (i: number, k: number): V3 => { const g = (i / N) * 6.283, [r, y] = R[k], x = Math.cos(g) * r * a, z = Math.sin(g) * r * f; return [c[0] + ux[0] * x - ux[1] * z, c[1] + y * h, c[2] + ux[1] * x + ux[0] * z]; }, t: V3 = [c[0], c[1] + h, c[2]];
  m.con(MAT.hoja, () => { for (let i = 0; i < N; i++) { for (let k = 0; k < 2; k++) { const p = q(i, k), n: V3 = [p[0] - c[0], 0.3, p[2] - c[2]]; m.quad(p, q(i + 1, k), q(i + 1, k + 1), q(i, k + 1), tono(col, 0.8 + 0.15 * k), n); } m.tri(q(i, 2), q(i + 1, 2), t, col, [0, 1, 0]); } });
}

/** Mata sobre una boca de `a` x `f` metros (medio largo y medio fondo), con el largo en la dirección `ux`. `y`: cota de la tierra. */
export function mata(m: Malla, d: Malla, [x, y, z]: V3, ux: P2, a: number, f: number, o: Mata = {}) {
  const planta = o.planta ?? 'arbusto'; if (planta === 'ninguna') return;
  const s = (o.sem ?? 1) * 37.7, H = o.porte ?? { geranio: 0.26, petunia: 0.2, colgante: 0.16, arbusto: 0.42, cipres: 1.2, tuya: 1.5, largas: 0.45, seca: 0.22 }[planta], V = o.verde ?? VERDES[planta], F = o.flor ? (typeof o.flor === 'string' ? [o.flor] : o.flor) : FLORES[planta] ?? [], ks = o.densidad ?? 1;
  const L = (u: number, h: number, v: number): V3 => [x + ux[0] * u - ux[1] * v, y + h, z + ux[1] * u + ux[0] * v], D = (u: number, h: number, v: number): V3 => uni([ux[0] * u - ux[1] * v, h, ux[1] * u + ux[0] * v]);
  const area = Math.max(0.02, a * f * 4), escama = planta === 'cipres' || planta === 'tuya', sale = escama ? 1.15 : 1.3;
  if (planta === 'largas') { // Hojas en cinta que se arquean (aspidistra, cinta, yuca joven).
    const n = Math.round(Math.min(60, 26 + area * 160) * ks);
    d.con(MAT.hoja, () => { for (let i = 0; i < n; i++) { const g = i * 2.399, r = az(s + i), u = Math.cos(g) * r * a * 0.6, v = Math.sin(g) * r * f * 0.6, k = D(Math.cos(g), 0, Math.sin(g)), l = H * (0.75 + 0.45 * az(s + i + 50)), w = 0.012 + 0.012 * az(s + i + 90), t = uni(cruz(k, [0, 1, 0])), c = V[i % V.length]; let p = L(u, 0, v), an = 1.25 - 0.35 * r;
      for (let j = 0; j < 4; j++) { const e: V3 = [k[0] * Math.cos(an), Math.sin(an), k[2] * Math.cos(an)], q = mas(p, e, l / 4), w0 = w * [0.6, 1, 0.85, 0.5][j], w1 = w * [1, 0.85, 0.5, 0.02][j]; d.quad(mas(p, t, -w0), mas(p, t, w0), mas(q, t, w1), mas(q, t, -w1), j % 2 ? tono(c, 1.08) : c, [-e[0] * e[1] + 0.01, 1, -e[2] * e[1]]); p = q; an -= 0.42 + 0.3 * r; } } });
    return;
  }
  if (planta !== 'seca') { const pico = planta === 'cipres'; bulto(m, [x, y - 0.01, z], ux, a * sale * (pico ? 0.84 : 0.66), H * (pico ? 0.86 : 0.66), f * sale * (pico ? 0.84 : 0.66), tono(V[2], 0.5), pico); }
  // Cuanto mayor la mata, hojas algo mayores: se cubre igual sin disparar los triángulos.
  const gr = Math.min(1.7, Math.max(1, Math.sqrt(area / 0.05))), sup = 3.4 * (a + f) * H + area, n = Math.round((planta === 'tuya' ? Math.min(1100, sup * 190) : planta === 'cipres' ? Math.min(640, 160 + sup * 260) : planta === 'arbusto' ? Math.min(420, sup / (0.0011 * gr * gr)) : Math.min(240, 40 + area * 900)) * (planta === 'seca' ? 0.45 : 1) * ks);
  const cop = (i: number) => { // Punto de la copa y su dirección hacia fuera.
    const g = i * 2.399 + az(s + i) * 0.7, h = (i + 0.5) / n, r = planta === 'tuya' ? Math.min(1, 0.72 + h * 1.6) * Math.sqrt(1 - (h * 0.97) ** 2.6) * (0.9 + 0.14 * az(s + i + 7)) : planta === 'cipres' ? Math.min(1, 0.6 + h * 4) * (1 - h * 0.93) : Math.sqrt(1 - (h * 0.96) ** 2.2) * (i % 3 ? 0.88 + 0.24 * az(s + i + 7) : 0.66 + 0.2 * az(s + i + 7)), u = Math.cos(g) * r, v = Math.sin(g) * r; return { p: L(u * a * sale, (escama ? 0 : 0.03) + h * H * (0.92 + 0.16 * az(s + i + 3)), v * f * sale), k: D(u, escama ? 0.9 : 0.25 + h, v), h };
  };
  d.con(MAT.hoja, () => {
    for (let i = 0; i < n; i++) {
      const { p, k, h } = cop(i), c = tono(V[i % V.length], (i % 3 ? 0.84 : 0.62) + 0.3 * h), gi = az(s + i + 21) * 6.283;
      if (escama) { hoja(d, mas(p, k, -0.05), uni([k[0] * 0.35, 1, k[2] * 0.35]), k, (0.12 + 0.06 * az(s + i + 5)) * Math.min(1.4, 0.8 + H * 0.3), 0.034, c); continue; }
      const cae = planta === 'colgante' || planta === 'petunia' ? -0.35 : 0.25, v = uni([k[0] + Math.cos(gi) * 0.5, cae + (az(s + i + 9) - 0.5) * 0.7, k[2] + Math.sin(gi) * 0.5]), up = uni([k[0] * 0.7, 1, k[2] * 0.7]), l = (planta === 'geranio' ? 0.052 : planta === 'arbusto' ? 0.058 * gr : 0.044) * (0.75 + 0.5 * az(s + i + 15));
      hoja(d, mas(p, v, -l * 0.5), v, up, l, l * (planta === 'geranio' ? 0.56 : planta === 'seca' ? 0.16 : 0.36), c, planta === 'geranio');
    }
    // Ramas que cuelgan por delante y por los lados.
    const cae = o.cae ?? (planta === 'colgante' ? 0.35 : planta === 'petunia' ? 0.14 : 0);
    if (cae) { const R = Math.max(4, Math.round((a / 0.05) * ks)); for (let i = 0; i < R; i++) { const u = (i / (R - 1) - 0.5) * 2 * a * 0.95, l = cae * (0.45 + 0.65 * az(s + i + 60)); let p = L(u, 0.03, f * 0.95);
      const q = L(u + (az(s + i + 61) - 0.5) * 0.06, 0.02, f + 0.045), e = mas(q, [0, -1, 0], l); tallo(d, p, q, 0.002, V[2]); tallo(d, q, e, 0.002, V[2]);
      for (let j = 0, J = Math.ceil(l / 0.028); j < J; j++) { p = mas(q, [0, -1, 0], (j / J) * l); const lado = j % 2 ? 1 : -1; hoja(d, p, D(lado * 0.8, -0.35, 0.45), D(0, 0.5, 1), 0.045, 0.015, V[(i + j) % V.length]); if (F.length && j % 5 === 2 && az(s + i * 9 + j) > 0.35) trompeta(d, L(u + lado * 0.02, 0.02 - (j / J) * l, f + 0.075), D(lado * 0.3, 0.2, 1), 0.022, F[(i + j) % F.length]); } } }
  });
  if (F.length) d.con(MAT.tela, () => {
    const nf = Math.round(Math.min(26, 4 + area * 70) * ks);
    for (let i = 0; i < nf; i++) {
      const { p, k } = cop(Math.floor(((i + 0.35) / nf) * n)), c = F[i % F.length];
      if (planta === 'geranio' || planta === 'arbusto') { const q = mas(mas(p, [0, 1, 0], 0.03 + 0.05 * az(s + i + 70)), k, 0.03); d.con(MAT.hoja, () => tallo(d, mas(p, k, -0.03), q, 0.0025, '#6f8a48')); cabezuela(d, q, 0.026 + 0.012 * az(s + i + 80), c, s + i); }
      else if (planta !== 'seca' && !escama) trompeta(d, mas(p, k, 0.022), uni([k[0], 0.35 + k[1] * 0.4, k[2]]), 0.024 + 0.008 * az(s + i + 80), c);
    }
  });
}

export type Vaso = { r?: number; h?: number; c?: string; mat?: 'barro' | 'plastico' | 'ceramica' | 'piedra' | 'chapa'; plato?: boolean; panza?: boolean; giro?: number };
const DE = { barro: MAT.barro, plastico: MAT.plastico, ceramica: MAT.plastico, piedra: MAT.piedra, chapa: MAT.metal }, TIERRA = '#2f251c';
const COLOR = { barro: '#b2623e', plastico: '#a2563a', ceramica: '#e6e1d4', piedra: '#bcae90', chapa: '#8d9396' };

/** Maceta redonda apoyada en `p`: pie, pared inclinada, borde con grueso, boca hueca y tierra rehundida. */
export function maceta(m: Malla, d: Malla, p: V3, v: Vaso = {}, planta: Mata = {}) {
  const r = v.r ?? 0.13, h = v.h ?? r * 1.75, mat = v.mat ?? 'barro', c = v.c ?? COLOR[mat], N = r > 0.24 ? 16 : 12, e = Math.max(0.01, r * 0.09), b = Math.max(0.022, h * 0.16), y0 = v.plato ? 0.014 : 0;
  // Perfil [radio, altura, tono]: fuera de abajo arriba, canto, y por dentro hasta la tierra.
  const cuerpo: [number, number, number][] = v.panza ? [[r * 0.58, 0, 0.8], [r * 0.9, h * 0.3, 0.95], [r, h * 0.55, 1], [r * 0.86, h * 0.86, 1]] : [[r * 0.68, 0, 0.8], [r * 0.93 - e * 0.4, h - b, 1]];
  const R: [number, number, number][] = [...cuerpo, [r, h - b, 0.78], [r + e * 0.35, h - b * 0.5, 1.05], [r, h, 1.1], [r - e, h - 0.002, 0.9], [r - e * 1.2, h - b * 0.75, 0.6]];
  const q = (i: number, [a, y]: [number, number, number]): V3 => { const g = (i / N) * 6.283185 + (v.giro ?? 0); return [p[0] + Math.cos(g) * a, p[1] + y0 + y, p[2] + Math.sin(g) * a]; };
  const banda = (A: [number, number, number][], dentro: number) => { for (let k = 0; k + 1 < A.length; k++) for (let i = 0; i < N; i++) { const g = ((i + 0.5) / N) * 6.283185 + (v.giro ?? 0), s = k >= dentro ? -1 : 1, dy = A[k][0] - A[k + 1][0]; m.quad(q(i, A[k]), q(i + 1, A[k]), q(i + 1, A[k + 1]), q(i, A[k + 1]), tono(c, A[k + 1][2]), [Math.cos(g) * s, dy > 0 ? 1.5 : dy < 0 ? -0.6 : 0, Math.sin(g) * s]); } };
  m.con(DE[mat], () => { banda(R, R.length - 2); if (v.plato) { const pl: [number, number, number][] = [[r * 0.8, 0, 0.7], [r * 1.02, 0.03, 0.95], [r * 0.96, 0.03, 1.05], [r * 0.9, 0.012, 0.7]], a = y0; if (y0) banda(pl.map(([x, y, t]) => [x, y - a, t]), 2); } });
  const yt = h - b * 0.7, a = r - e; m.con(MAT.barro, () => { for (let i = 0; i < N; i++) m.tri([p[0], p[1] + y0 + yt + r * 0.06, p[2]], q(i, [a, yt, 1]), q(i + 1, [a, yt, 1]), tono(TIERRA, 0.9 + 0.2 * az(i)), [0, 1, 0]); });
  mata(m, d, [p[0], p[1] + y0 + yt + r * 0.04, p[2]], [Math.cos(v.giro ?? 0), Math.sin(v.giro ?? 0)], a * 0.92, a * 0.92, planta);
}

export type Cajon = { w: number; f?: number; h?: number; c?: string; mat?: Vaso['mat']; grueso?: number; tierra?: string };
/** Jardinera rectangular: `p` es el centro de su base y `n` hacia dónde mira (la calle). Paredes algo inclinadas si es de plástico, borde con grueso y tierra a la vista. */
export function jardinera(m: Malla, d: Malla, p: V3, n: P2, o: Cajon, planta: Mata = {}) {
  const l = Math.hypot(n[0], n[1]) || 1, N: P2 = [n[0] / l, n[1] / l], U: P2 = [N[1], -N[0]], mat = o.mat ?? 'plastico', f = (o.f ?? 0.17) / 2, h = o.h ?? 0.15, w = o.w / 2, c = o.c ?? COLOR[mat], fina = mat === 'plastico' || mat === 'chapa' || mat === 'ceramica' || mat === 'barro', e = o.grueso ?? (fina ? 0.012 : 0.07), k = fina ? 0.86 : 1, b = fina ? 0.022 : 0.06, s = fina ? 0.008 : 0.02;
  const q = (u: number, y: number, v: number): V3 => [p[0] + U[0] * u + N[0] * v, p[1] + y, p[2] + U[1] * u + N[1] * v], D = (u: number, y: number, v: number): V3 => [U[0] * u + N[0] * v, y, U[1] * u + N[1] * v];
  const aro = (w0: number, f0: number, y0: number, w1: number, f1: number, y1: number, t: number, y: number, dentro = 1) => { for (const [i, j, g, z] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) m.quad(q(i * w0, y0, j * f0), q(g * w0, y0, z * f0), q(g * w1, y1, z * f1), q(i * w1, y1, j * f1), tono(c, t * (j === z && j > 0 ? 1 : 0.92)), D(((i + g) / 2) * dentro, y, ((j + z) / 2) * dentro)); };
  m.con(DE[mat], () => {
    aro(w * (fina ? 0.95 : 1), f * k, 0, w - s, f - s, h - b, 1, 0); aro(w - s, f - s, h - b, w, f, h - b, 0.7, -1); aro(w, f, h - b, w, f, h, 1.05, 0); aro(w, f, h, w - e, f - e, h, 1.12, 2); aro(w - e, f - e, h, w - e, f - e, h - Math.max(0.03, b), 0.6, 0, -1);
    if (fina && o.w > 0.4) for (let i = 1, K = Math.round(o.w / 0.12); i < K; i++) { const u = -w + (o.w * i) / K; m.quad(q(u - 0.005, 0.012, f * k + 0.003), q(u + 0.005, 0.012, f * k + 0.003), q(u + 0.005, h - b, f - s + 0.004), q(u - 0.005, h - b, f - s + 0.004), tono(c, 0.8), D(0, 0, 1)); } // costillas
  });
  const yt = h - Math.max(0.025, b * 0.8); m.con(MAT.barro, () => m.quad(q(-w + e, yt, f - e), q(w - e, yt, f - e), q(w - e, yt, -f + e), q(-w + e, yt, -f + e), o.tierra ?? TIERRA, [0, 1, 0]));
  // Una mata por cada 22 cm escasos: de lejos es un seto seguido y de cerca se distinguen.
  const an = o.w - 2 * e, paso = planta.planta === 'cipres' || planta.planta === 'tuya' ? 0.8 : planta.planta === 'arbusto' ? 0.5 : 0.22, K = Math.max(1, Math.round(an / paso)), a = an / K / 2; for (let i = 0; i < K; i++) mata(m, d, q(-an / 2 + a + (an * i) / K, yt, 0), [-U[0], -U[1]], a * 0.95, f - e, { ...planta, sem: (planta.sem ?? 1) + i * 5.3, porte: planta.porte ? planta.porte * (0.88 + 0.24 * az((planta.sem ?? 1) + i)) : undefined });
}

/** Flores de ventana: jardinera apoyada en el alféizar (o en la reja), del ancho del hueco. `p`: centro del alféizar, a la cota de apoyo; `n`: hacia la calle. `fondo`: sitio libre entre el cristal y la reja. */
export function floresVentana(m: Malla, d: Malla, p: V3, n: P2, ancho: number, fondo = 0.16, planta: Mata = {}, o: Partial<Cajon> & { macetas?: number } = {}) {
  const l = Math.hypot(n[0], n[1]) || 1, U: P2 = [n[1] / l, -n[0] / l], f = Math.min(fondo, 0.2), mt = { planta: 'geranio' as Flor, porte: 0.2, ...planta };
  if (!o.macetas) { const W = Math.min(ancho - 0.08, 1), K = ancho > 1.15 ? 2 : 1, w = K > 1 ? (ancho - 0.14) / 2 : W; for (let i = 0; i < K; i++) { const s = K > 1 ? (i - 0.5) * (w + 0.05) : 0; jardinera(m, d, [p[0] + U[0] * s, p[1], p[2] + U[1] * s], n, { w, f, h: 0.14, ...o }, { ...mt, sem: (mt.sem ?? 1) + i * 31 }); } return; }
  for (let i = 0; i < o.macetas; i++) { const s = (i - (o.macetas - 1) / 2) * (ancho / o.macetas), r = Math.min(f / 2 - 0.004, 0.09); maceta(m, d, [p[0] + U[0] * s, p[1], p[2] + U[1] * s], { r, h: r * 1.8, c: o.c, mat: o.mat ?? 'barro', plato: r < f / 2 - 0.01 }, { ...mt, sem: (mt.sem ?? 1) + i * 13 }); }
}

/** Trepadora pegada a una pared: tallo leñoso y hojas en punta a lo largo de una línea. `en(u, y, sale)` da el punto del mundo y `n` es la cara de la pared. */
export function trepadora(m: Malla, d: Malla, en: (u: number, y: number, sale: number) => V3, n: V3, linea: P2[], ancho: number, o: Mata = {}) {
  const V = o.verde ?? VERDES.colgante, s = (o.sem ?? 1) * 17.3, F = o.flor ? (typeof o.flor === 'string' ? [o.flor] : o.flor) : [], dir = (g: number): V3 => { const a = en(0, 0, 0), b = en(Math.cos(g), Math.sin(g), 0); return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; };
  m.con(MAT.madera, () => { for (let k = 0; k + 1 < linea.length; k++) { const a = linea[k], b = linea[k + 1], g = 0.014 * (1 - k / linea.length) + 0.004; m.quad(en(a[0] - g, a[1], 0.02), en(a[0] + g, a[1], 0.02), en(b[0] + g, b[1], 0.02), en(b[0] - g, b[1], 0.02), '#5d4a36', n); } });
  let i = 0; const T = linea.length - 1;
  for (let k = 0; k < T; k++) { const [a, ya] = linea[k], [b, yb] = linea[k + 1], l = Math.hypot(b - a, yb - ya), N = Math.ceil(l * ancho * 900 * (o.densidad ?? 1)); for (let j = 0; j < N; j++, i++) {
    const t = (j + az(s + i)) / N, q = (az(s + i + 300) + az(s + i + 700) - 1) * ancho * (1 - 0.45 * ((k + t) / T)), u = a + (b - a) * t + q * ((yb - ya) / l), y = ya + (yb - ya) * t - q * ((b - a) / l), sale = 0.03 + 0.11 * (1 - Math.abs(q) / ancho) * az(s + i + 900), v = dir(-Math.PI / 2 + (az(s + i + 40) - 0.5) * 2.4), z = 0.05 + 0.03 * az(s + i + 60);
    d.con(MAT.hoja, () => hoja(d, en(u, y, sale), uni(mas(v, n, 0.35)), uni([n[0], n[1] + 0.5, n[2]]), z, z * 0.42, tono(V[i % V.length], 0.72 + 0.5 * (sale / 0.14))));
    if (F.length && az(s + i + 11) > 0.93) d.con(MAT.tela, () => trompeta(d, en(u, y, sale + 0.03), n, 0.026, F[i % F.length])); } }
}
