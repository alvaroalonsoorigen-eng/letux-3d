/** Pared del mural del Corralaz (Román Linacero, primavera de 2026): forma con escalón, tejas, poyo de piedra y zócalo. La pintura la pone Mural.tsx.
 *  Medidas de la foto del mural y de la calle; unos 15 cm de margen. */
import { azar } from '../datos';
import { MAT, type Malla } from './malla';
import type { Segmento } from './edificios';
import { LADRILLO, obra, type P2, Plano, tono, torno, tubo } from './obra';
/** Mampostería con foto real de piedra. */
const MAMPUESTO = 2;

export const PARED: [P2, P2] = [[67.1, 13.7], [88.8, 10.9]], PIE: P2 = [78, 13.4], ESCALON = 10.6, ALTA = 6.3, BAJA = 5.95, VUELO = 0.13;
/** Contorno de lo pintado, en metros desde la esquina oeste y desde el suelo. */
export const contorno = (L: number): P2[] => [[0, 0], [L, 0], [L, BAJA], [ESCALON, BAJA], [ESCALON, ALTA], [0, ALTA]];

export function mural(m: Malla, d: Malla, suelo: (x: number, z: number) => number, segs: Segmento[]) {
  const P = new Plano(...PARED, suelo(...PIE)), O = obra(m, d), L = P.L, C = '#cfd3d4';
  m.con(MAT.enfoscado, () => { P.fondo(m, contorno(L), VUELO - 0.012, '#7fb0dc'); P.rect(m, 0, L, -1, 0.02, VUELO - 0.012, '#9d9484');
    for (const [s, h0, h1, z] of [[0, -1, ALTA, -1], [L, -1, BAJA, 1], [ESCALON, BAJA, ALTA, 1]]) m.quad(P.en(s, h0, 0 - (z > 0 && h0 > 0 ? 0.6 : 0)), P.en(s, h0, VUELO), P.en(s, h1, VUELO), P.en(s, h1, 0 - (z > 0 && h0 > 0 ? 0.6 : 0)), C, P.dir(z, 0, 0)); });
  // Tramo del oeste, un palmo más alto, y tejas viejas en todo el remate.
  m.con(MAT.teja, () => { m.quad(P.en(0, ALTA, VUELO + 0.05), P.en(ESCALON, ALTA, VUELO + 0.05), P.en(ESCALON, ALTA + 0.2, -0.7), P.en(0, ALTA + 0.2, -0.7), '#a08263', [0, 1, 0]); m.quad(P.en(ESCALON, BAJA, VUELO + 0.05), P.en(L, BAJA, VUELO + 0.05), P.en(L, BAJA + 0.15, -0.5), P.en(ESCALON, BAJA + 0.15, -0.5), '#a08263', [0, 1, 0]); });
  const T = ['#b9a58c', '#a8917a', '#c4b29a', '#99836d']; O.tejas(P, 0, ESCALON + 0.05, ALTA + 0.03, VUELO + 0.1, 0.27, T); O.tejas(P, ESCALON + 0.1, L, BAJA + 0.03, VUELO + 0.1, 0.27, T);
  // Poyo de mampostería con la coronación clara, gastada.
  const s0 = 1.16, s1 = 10.97, v = VUELO + 0.62, n = 26, h = (k: number) => 1.5 + 0.07 * (azar(k * 3.3) - 0.5) - (k > 16 ? 0.06 : 0), S = (k: number) => s0 + ((s1 - s0) * k) / n;
  P.con(m, MAMPUESTO, () => { P.pano(m, [[s0, -0.6], [s1, -0.6], ...Array.from({ length: n + 1 }, (_, k): P2 => [S(n - k), h(n - k)])], [], v, '#b99f7d'); for (const [s, k, z] of [[s0, 0, -1], [s1, n, 1]]) m.quad(P.en(s, -0.6, 0), P.en(s, -0.6, v), P.en(s, h(k), v), P.en(s, h(k), 0), '#b99f7d', P.dir(z, 0, 0)); });
  m.con(MAT.hormigon, () => { for (let k = 0; k < n; k++) { m.quad(P.en(S(k), h(k), v + 0.02), P.en(S(k + 1), h(k + 1), v + 0.02), P.en(S(k + 1), h(k + 1) + 0.03, VUELO), P.en(S(k), h(k) + 0.03, VUELO), tono('#cfc8ba', azar(k * 9.1), 0.1), [0, 1, 0]); const b = 0.07 + 0.09 * azar(k * 5.7); m.quad(P.en(S(k), h(k) - b, v + 0.012), P.en(S(k + 1), h(k + 1) - b * 0.9, v + 0.012), P.en(S(k + 1), h(k + 1), v + 0.02), P.en(S(k), h(k), v + 0.02), tono('#c9c1b2', azar(k * 4.3), 0.12), P.n); } });
  const a = P.en(s0, 0, v), b = P.en(s1, 0, v); segs.push([a[0], a[2], b[0], b[2]]); for (const s of [s0, s1]) { const e = P.en(s, 0, 0), f = P.en(s, 0, v); segs.push([e[0], e[2], f[0], f[2]]); }
  // Zócalo de rasilla con el canto de mortero.
  for (const [x, y] of [[0, s0], [s1, L]]) { P.con(m, LADRILLO, () => P.rect(m, x, y, -0.4, 0.27, VUELO + 0.07, '#b07a5c')); m.con(MAT.hormigon, () => { for (let q = x, k = 0; q < y - 0.01; q += 0.45, k++) { const e = Math.min(y, q + 0.45), t = 0.28 + 0.03 * azar(k * 7.7 + x); m.quad(P.en(q, 0.24, VUELO + 0.09), P.en(e, 0.24, VUELO + 0.09), P.en(e, t, VUELO), P.en(q, t, VUELO), tono('#c4bbab', azar(k * 2.9), 0.12), P.dir(0, 1, 0.4)); } }); }
  // Dos cabos de tubo negro y una piedra al pie del poyo.
  m.con(MAT.plastico, () => { tubo(m, [P.en(5.62, -0.05, v + 0.05), P.en(5.66, 0.3, v + 0.06)], 0.045, '#1d1e20', 7); tubo(m, [P.en(5.82, -0.05, v + 0.05), P.en(5.9, 0.38, v + 0.04)], 0.045, '#1d1e20', 7); });
  m.con(MAT.piedra, () => torno(m, P.en(10.4, 0, v + 0.3), [[0.16, 0], [0.18, 0.06], [0.1, 0.14], [0.001, 0.15]], 7, '#b7a07e', 0.4, false));
  d.con(MAT.metal, () => { const p = (s: number, y: number, q = -0.9) => P.en(s, y, q); tubo(d, [p(9.4, ALTA), p(9.4, ALTA + 1.9)], 0.018, '#85878a', 5); tubo(d, [p(8.8, ALTA + 1.75), p(10, ALTA + 1.8)], 0.01, '#85878a', 4); for (let k = 0; k < 7; k++) tubo(d, [p(8.85 + k * 0.18, ALTA + 1.77, -1.15), p(8.85 + k * 0.18, ALTA + 1.77, -0.65)], 0.006, '#9a9c9e', 4); });
}
