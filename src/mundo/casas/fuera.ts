/** Piezas exteriores que la ficha no recoge: escaleras de obra, terrazas, porches, una estructura sin cerrar y cubiertas de nave.
 *  Leídas en la foto de fachada del Catastro. u es la distancia a la esquina izquierda vista desde la calle; las medidas son estimadas. */
import { Color } from 'three';
import { placa, portonR, puertaR, type Hueco } from '../carpinteria';
import { type Malla, MAT, type V3 } from '../malla';
import type { Pared } from '../pared';
import type { Kit } from './detalle';
import { comido } from './fotos';
import { RAMPAS } from '../rampas';

type P2 = [number, number];
type Q3 = [number, number, number];
const NEGRO = '#1f1d1c', BLANCO = '#e8e6df';
/** Tramos con los que se choca; los recoge mallaEdificios al terminar. */
export const CHOQUES: [number, number, number, number][] = [];
export const choca = (P: Pared, r: P2[]) => { for (let i = 0; i + 1 < r.length; i++) { const a = P.en(P.L - r[i][0], 0, r[i][1]), b = P.en(P.L - r[i + 1][0], 0, r[i + 1][1]); CHOQUES.push([a[0], a[2], b[0], b[2]]); } };

/** Barra cuadrada entre dos puntos [u, distancia a la pared, cota]. */
function barra(m: Malla, P: Pared, a: Q3, b: Q3, r: number, c: string) {
  const A = P.en(P.L - a[0], a[2], a[1]), B = P.en(P.L - b[0], b[2], b[1]), d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, t = d.map((v) => v / l);
  const h = Math.hypot(t[0], t[2]), u: V3 = h < 0.3 ? [P.ux, 0, P.uz] : [-t[2] / h, 0, t[0] / h], w: V3 = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
  const e = (q: V3, i: number, j: number): V3 => [q[0] + (u[0] * i + w[0] * j) * r, q[1] + (u[1] * i + w[1] * j) * r, q[2] + (u[2] * i + w[2] * j) * r];
  for (const [i0, j0, i1, j1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) m.quad(e(A, i0, j0), e(A, i1, j1), e(B, i1, j1), e(B, i0, j0), c, [u[0] * (i0 + i1) + w[0] * (j0 + j1), u[1] * (i0 + i1) + w[1] * (j0 + j1), u[2] * (i0 + i1) + w[2] * (j0 + j1)]);
}
/** Barandilla de barrotes sobre una línea [u, distancia, cota]; `g` es el grueso del barrote. */
function baranda(m: Malla, P: Pared, r: Q3[], alto: number, c = NEGRO, paso = 0.12, g = 0.0075) {
  m.con(g > 0.02 ? MAT.piedra : MAT.metal, () => r.slice(1).forEach((q, k) => {
    const p = r[k], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / paso)), en = (t: number, y: number): Q3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t + y];
    barra(m, P, en(0, alto), en(1, alto), Math.max(0.02, g * 1.5), c); barra(m, P, en(0, 0.07), en(1, 0.07), Math.max(0.011, g * 1.3), c);
    for (let i = k ? 1 : 0; i <= n; i++) barra(m, P, en(i / n, 0), en(i / n, alto), i === 0 || i === n ? Math.max(0.012, g * 1.6) : g, c);
  }));
}
/** Paño con aparejo entre dos puntos [u, distancia], con la cota de arriba de cada extremo; `hacia` dice a qué lado mira. */
export function pano(m: Malla, P: Pared, a: P2, b: P2, y0: number, ya: number, yb: number, tipo: number, c: string | Color, hacia: P2) {
  const A = P.en(P.L - a[0], 0, a[1]), B = P.en(P.L - b[0], 0, b[1]), l = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1, antes = m.marco;
  m.marco = { ox: A[0], oz: A[2], ux: (B[0] - A[0]) / l, uz: (B[2] - A[2]) / l, tipo, L: l };
  m.quad([A[0], y0, A[2]], [B[0], y0, B[2]], [B[0], yb, B[2]], [A[0], ya, A[2]], c, [-P.ux * hacia[0] + P.nx * hacia[1], 0, -P.uz * hacia[0] + P.nz * hacia[1]]);
  m.marco = antes;
}
export const metida = (P: Pared, d: number): Pared => Object.assign(Object.create(Object.getPrototypeOf(P)) as Pared, P, { x: P.x + P.nx * d, z: P.z + P.nz * d });
/** Cota del terreno a [u, d], relativa a la de la fachada. */
const pie = (k: Kit, u: number, d: number) => { const [x, , z] = k.P.en(k.P.L - u, 0, d); return (k.c as unknown as { suelo: (x: number, z: number) => number }).suelo(x, z) - k.g; };

/** Tramo de escalera paralelo a la pared, de u0 (abajo) a u1 (arriba); `losa` la deja hueca por debajo. */
function tramo(k: Kit, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, c: string, losa: boolean) {
  const n = Math.max(2, Math.round((y1 - y0) / 0.176)), h = (u1 - u0) / n;
  for (let i = 0; i < n; i++) {
    const a = u0 + h * i, b = a + h, y = y0 + ((y1 - y0) * (i + 1)) / n, bajo = losa ? Math.max(y0 - 0.6, y - 0.42) : y0 - 1.2;
    k.caja(Math.min(a, b), Math.max(a, b), bajo, y, d0, d1, i % 2 ? c : '#' + new Color(c).multiplyScalar(0.95).getHexString(), MAT.hormigon, k.mm);
  }
}
const ventanas = (k: Kit, v: [number, number, number, number][], o: Parameters<Kit['ventana']>[4]) => { for (const [c, w, y0, y1] of v) k.ventana(c - w / 2, c + w / 2, y0, y1, o); };
function porton(k: Kit, l: number, r: number, y1: number, c: string, metal = true) { portonR(k.mm, k.m, k.P, k.hueco(l, r, 0.05, y1), new Color(c), metal, k.pared(1), l * 3); }

/** Artal 47: escalera de obra pegada a la fachada, terraza corrida sobre el garaje y murete de laja negra con celosía. */
export function artal47(k: Kit) {
  const { m, P } = k, Y = 3.0, V = 1.05, a = 2.0, b = 7.8, fin = P.L, y0 = pie(k, a, 0.6) + 0.08;
  ventanas(k, [[2.61, 0.99, 1.15, 2.05]], { reja: BLANCO, carp: '#d8d8d4' });
  ventanas(k, [[1.82, 1.24, 3.75, 5.0], [5.63, 1.2, 3.75, 5.0], [11.72, 1.5, 3.75, 5.0]], { reja: '#4a3228', persiana: '#8a4a34', carp: '#6a3a2a', alfeizar: '#a08c80' });
  k.puerta(8.0, 9.0, Y + 2.1, 1, '#2b2623', undefined, undefined, Y + 0.02);
  porton(k, 10.75, 13.95, 2.45, '#83898b');
  tramo(k, a, b, y0, Y, 0, V, '#8f8a80', true);
  k.caja(b, fin, Y - 0.2, Y, 0, V, '#98948a', MAT.hormigon, k.mm);
  const g = k.g, q = V - 0.05; baranda(m, P, [[a + 0.05, q, g + y0 + 0.17], [b, q, g + Y], [fin - 0.05, q, g + Y], [fin - 0.05, 0.02, g + Y]], 0.92);
  choca(P, [[a, 0], [a, V], [b - 1.6, V], [b - 1.6, 0]]);
  // Murete de la calle: laja oscura, machones y celosía clara.
  const D = 2.3, w = 0.22, tr = [0.4, 3.6, 6.9, 10.1];
  for (let i = 0; i + 1 < tr.length; i++) {
    const [l, r] = [tr[i], tr[i + 1]], gl = pie(k, l, D) + 0.1, gr = pie(k, r, D) + 0.1, t = Math.max(gl, gr) + 0.62;
    for (const [d, s] of [[D + w / 2, 1], [D - w / 2, -1]]) pano(k.mm, P, [l, d], [r, d], g + Math.min(gl, gr) - 0.5, g + t, g + t, 6, '#4b5154', [0, s]);
    k.caja(l, r, t, t + 0.07, D - w / 2 - 0.02, D + w / 2 + 0.02, '#cdbd93', MAT.hormigon); k.caja(l, r, t + 0.27, t + 0.33, D - w / 2, D + w / 2, '#cdbd93', MAT.hormigon);
    const n = Math.round((r - l) / 0.2); for (let j = 0; j < n; j++) for (const s of [1, -1]) { const x = l + ((r - l) * (j + 0.5)) / n; barra(m, P, [x - 0.09, D, g + t + (s > 0 ? 0.07 : 0.27)], [x + 0.09, D, g + t + (s > 0 ? 0.27 : 0.07)], 0.02, '#cdbd93'); }
  }
  for (const u of tr) { const p = pie(k, u, D); k.caja(u - 0.17, u + 0.17, p - 0.5, p + 1.15, D - 0.17, D + 0.17, '#4b5154', MAT.piedra, k.mm); }
  choca(P, [[tr[0], D], [tr[3], D]]);
}

/** Artal 52, costado: escalera de dos tramos con meseta y terraza delante de la puerta. */
export function artal52(k: Kit) {
  const { m, P, g } = k, fin = P.L, Y = 3.1, M = 1.62, W = 1.0, GRIS = '#6c7276', y0 = pie(k, 5.0, 1.5) + 0.08;
  ventanas(k, [[2.83, 1.03, 4.0, 5.25]], { persiana: GRIS, carp: GRIS, alfeizar: '#e4e1d8' });
  k.puerta(5.7, 6.7, Y + 2.1, 1, GRIS, undefined, undefined, Y + 0.02);
  const c = '#b7b2a6';
  tramo(k, 5.0, 2.0, y0, M, W, 2 * W, c, false);
  k.caja(0.75, 2.0, Math.min(pie(k, 0.8, 2), 0) - 0.6, M, 0, 2 * W, BLANCO, MAT.enfoscado, k.mm);
  tramo(k, 2.0, 5.2, M, Y, 0, W, c, false);
  // Terraza sobre el muro blanco; el tramo de la derecha vuela.
  k.caja(5.2, 7.4, Math.min(pie(k, 7.4, 1.3), 0) - 0.6, Y - 0.18, 0, 1.3, BLANCO, MAT.enfoscado, k.mm); k.caja(5.2, fin, Y - 0.18, Y, 0, 1.3, '#cfccc2', MAT.hormigon, k.mm);
  baranda(m, P, [[4.95, 2 * W - 0.05, g + y0 + 0.17], [2.0, 2 * W - 0.05, g + M], [0.8, 2 * W - 0.05, g + M], [0.8, 0.02, g + M]], 0.92);
  baranda(m, P, [[2.05, W, g + M + 0.17], [5.2, W, g + Y], [5.25, 1.25, g + Y], [fin - 0.05, 1.25, g + Y], [fin - 0.05, 0.02, g + Y]], 0.92);
  choca(P, [[0.75, 0], [0.75, 2 * W], [5.0, 2 * W], [5.0, W], [5.2, 1.3], [7.4, 1.3], [7.4, 0]]);
}

/** Artal 52, nave de ladrillo de diez vanos entre pilares de hormigón: un hueco alto por vano, el octavo cegado con ladrillo, y la puerta de chapa junto al último (Street View, enero de 2025; medidas estimadas). */
export function muroArtal52(k: Kit) {
  const V = k.P.L / 10, alto = k.c.ale - k.g;
  for (const [v, w] of [[1.5, 1.2], [2.47, 0.8], [3.45, 0.7], [4.42, 0.75], [5.48, 1.0], [6.54, 1.25], [7.5, 1.0], [9.55, 0.7]]) { const u = V * v, y = pie(k, u, 0.6); k.ventana(u - w / 2, u + w / 2, y + 2.4, Math.min(alto - 0.25, y + 3.0), { carp: '#3a2f28', prof: 0.16 }); }
  { const u = V * 8.5, y = pie(k, u, 0.6); k.caja(u - 0.52, u + 0.52, y + 2.4, y + 3.0, 0, 0.012, '#a8623f', MAT.enfoscado, k.mm); }
  { const u = V * 9.2, y = pie(k, u, 0.6); k.puerta(u - 0.42, u + 0.42, y + 1.95, 1, '#a9adad'); k.caja(u + 0.42, u + 0.75, y, y + 2.0, 0, 0.02, '#a79c88', MAT.enfoscado, k.mm); }
  for (let i = 0; i <= 10; i++) { const u = Math.max(0.14, Math.min(k.P.L - 0.14, V * i)); k.caja(u - 0.14, u + 0.14, -0.6, alto - 0.12, 0, 0.03, '#a9a498', MAT.hormigon, k.mm); }
}

/** Artal 39: porche de dos alturas con escalera a la izquierda, losa blanca, pilar de ladrillo y tejado tendido hasta el de la casa. */
export function artal39(k: Kit) {
  const { m, mm, P, g } = k, Y = 2.95, D = 2.6, B = '#efece4', L = P.L, w = 1.0;
  ventanas(k, [[2.27, 1.15, 0.9, 2.0]], { persiana: '#2f4a3c', carp: '#2f4a3c', alfeizar: '#a5623c' }); k.puerta(3.8, 4.7, 2.1, 1, '#d9d7d0', '#e9e6df');
  ventanas(k, [[2.2, 1.25, 3.8, 4.8]], { persiana: '#6b4227', carp: '#6b4227', alfeizar: '#a5623c' }); k.puerta(3.75, 4.6, 5.0, 1, '#4d382a', undefined, undefined, Y + 0.02);
  // Losa: corrida delante de las puertas y solo junto a la pared encima de la escalera.
  k.caja(w, L, Y - 0.2, Y, 0, D, B, MAT.enfoscado, mm); k.caja(0, w, Y - 0.2, Y, 0, 1.2, B, MAT.enfoscado, mm); k.caja(w, L, Y - 0.38, Y + 0.08, D - 0.14, D + 0.02, B, MAT.enfoscado, mm);
  // Escalera: dieciséis peldaños que arrancan junto a la verja.
  const n = 16, h = 0.235, d0 = 1.2 + n * h, y0 = Math.max(pie(k, 0.5, d0), pie(k, 0.5, d0 - 0.3)) + 0.02;
  for (let i = 0; i < n; i++) k.caja(0.03, w, pie(k, 0.5, d0) - 0.4, y0 + ((Y - y0) * (i + 1)) / n, d0 - h * (i + 1), d0 - h * i, i % 2 ? '#bdb7aa' : '#b3ad9f', MAT.hormigon, mm);
  k.caja(w, w + 0.14, -0.4, Y + 0.3, 1.2, D + 0.02, B, MAT.enfoscado, mm);
  m.con(MAT.madera, () => barra(m, P, [w + 0.05, d0 - 0.1, g + y0 + 0.75], [w + 0.05, D, g + Y + 0.32], 0.045, '#b0673a')); m.con(MAT.metal, () => { for (const t of [0.04, 0.5]) { const d = d0 - 0.1 + (D - d0 + 0.1) * t, y = y0 + 0.75 + (Y + 0.32 - y0 - 0.75) * t; barra(m, P, [w + 0.05, d, g + y0 + (Y - y0) * ((d0 - d) / (n * h))], [w + 0.05, d, g + y], 0.018, NEGRO); } });
  // Pilar de ladrillo y tejado: sale del faldón de la casa con menos pendiente.
  const yF = 4.95, yT = (d: number) => yF + (D + 0.3 - d) * 0.13, a: P2 = [w + 0.02, w + 0.37]; k.caja(a[0], a[1], Y, yT(D) - 0.1, D - 0.35, D, '#a9583c', MAT.enfoscado, mm);
  for (const [p, q, s] of [[[a[0], D + 0.003], [a[1], D + 0.003], [0, 1]], [[a[1] + 0.003, D], [a[1] + 0.003, D - 0.35], [1, 0]], [[a[0] - 0.003, D], [a[0] - 0.003, D - 0.35], [-1, 0]]] as [P2, P2, P2][]) pano(mm, P, p, q, g + Y, g + yT(D) - 0.1, g + yT(D) - 0.1, 4, '#a9583c', s);
  const e = (u: number, d: number, o: number) => P.en(L - u, g + yT(d) + o, d), F = D + 0.3, T = -1.9;
  mm.con(MAT.teja, () => mm.quad(e(0, F, 0.02), e(L, F, 0.02), e(L, T, 0.02), e(0, T, 0.02), '#b0705a', [0, 1, 0]));
  mm.con(MAT.enfoscado, () => { mm.quad(e(0, F, -0.12), e(L, F, -0.12), e(L, 0, -0.12), e(0, 0, -0.12), B, [0, -1, 0]); mm.quad(e(0, F, -0.12), e(L, F, -0.12), e(L, F, 0.02), e(0, F, 0.02), '#6d4038', [P.nx, 0, P.nz]); mm.quad(e(0, F, -0.12), e(0, F, 0.02), e(0, 0, 0.02), e(0, 0, -0.12), B, [P.ux, 0, P.uz]); });
  k.caja(0, L, yT(D) - 0.42, yT(D) - 0.11, D - 0.2, D, B, MAT.enfoscado, mm);
  choca(P, [[0, d0], [w + 0.14, d0], [w + 0.14, 1.2], [0, 1.2]]);
}

/** Artal 44, cara a la plazuela: ventana, ventanuco y porche metido hacia dentro con dos puertas y un paño de sillar. */
export function artal44(k: Kit) {
  const { m, mm, P, g } = k, S = (u: number) => P.L - u, Y = 0.14, T = 2.6, a = 4.55, b = P.L - 0.12, F = 1.1, B = '#' + k.pared(1).getHexString();
  ventanas(k, [[1.5, 1.15, 1.05, 2.35]], { persiana: '#c9c7c0', baja: 0.99, carp: '#a9aeb0', alfeizar: '#a9a294' }); ventanas(k, [[3.6, 0.5, 1.8, 2.4]], { carp: '#8f9496', alfeizar: '#a9a294' });
  k.c.cortes.push({ a: S(b), b: S(a), y0: g + Y, y1: g + T });
  pano(mm, P, [a, 0], [a, -F], g + Y, g + T, g + T, 3, B, [1, 0]); pano(mm, P, [b, 0], [b, -F], g + Y, g + T, g + T, 3, B, [-1, 0]);
  const e = (u: number, y: number, d: number) => P.en(S(u), g + y, d);
  mm.con(MAT.enfoscado, () => mm.quad(e(a, T, 0), e(b, T, 0), e(b, T, -F), e(a, T, -F), B, [0, -1, 0])); mm.con(MAT.baldosa, () => mm.quad(e(a, Y, 0), e(b, Y, 0), e(b, Y, -F), e(a, Y, -F), '#a39c8f', [0, 1, 0]));
  const pu: P2[] = [[5.1, 5.95], [7.05, b - 0.03]];
  for (const [l, r] of pu) { puertaR(mm, m, metida(P, -F), { a: S(r), b: S(l), y0: g + Y + 0.02, y1: g + 2.3 }, 1, new Color('#3a2a22'), new Color(B), l * 5); pano(mm, P, [l, -F], [r, -F], g + 2.3, g + T, g + T, 3, B, [0, 1]); }
  pano(mm, P, [a, -F], [5.1, -F], g + Y, g + T, g + T, 3, B, [0, 1]); pano(mm, P, [5.95, -F], [7.05, -F], g + Y, g + T, g + T, 1, '#b89b66', [0, 1]);
  baranda(m, P, [[a + 0.02, -0.08, g + Y], [6.0, -0.08, g + Y]], 0.95, '#e4e4de');
  // Enlucido saltado al pie.
  comido(k, [[0.42, 0.5, 0.5, 0.2], [1.15, 0.46, 0.12, 0.1], [4.1, 0.52, 0.42, 0.2]]);
}

/** Artal 56: porche metido hacia dentro, con escalinata y balaustres blancos. La rampa del garaje del sótano está excavada de verdad (rampas.ts). */
export function artal56(k: Kit) {
  const { m, mm, P, g } = k, S = (u: number) => P.L - u, Y = 0.95, T = 3.25, a = 0.35, b = 3.3, F = 1.5, TERRA = '#a4562f', col = k.pared(1), c = '#' + col.getHexString();
  ventanas(k, [[2.1, 1.42, 4.2, 5.4], [5.62, 1.55, 4.35, 5.6]], { persiana: '#b9b7b0', baja: 0.45, carp: '#4a3328', alfeizar: '#5a3a2a' });
  ventanas(k, [[5.67, 1.72, 1.7, 2.95]], { persiana: '#b9b0a0', baja: 0.5, carp: '#4a3328', alfeizar: '#5a3a2a' });
  k.c.cortes.push({ a: S(b), b: S(a), y0: g + Y, y1: g + T });
  pano(mm, P, [a, 0], [a, -F], g + Y, g + T, g + T, 3, BLANCO, [1, 0]); pano(mm, P, [b, 0], [b, -F], g + Y, g + T, g + T, 3, BLANCO, [-1, 0]);
  const e = (u: number, y: number, d: number) => P.en(S(u), g + y, d);
  mm.con(MAT.enfoscado, () => mm.quad(e(a, T, 0), e(b, T, 0), e(b, T, -F), e(a, T, -F), BLANCO, [0, -1, 0]));
  mm.con(MAT.baldosa, () => mm.quad(e(a, Y, 0), e(b, Y, 0), e(b, Y, -F), e(a, Y, -F), TERRA, [0, 1, 0]));
  const pu: P2 = [2.05, 3.1], hp: Hueco = { a: S(pu[1]), b: S(pu[0]), y0: g + Y + 0.02, y1: g + Y + 2.05 };
  pano(mm, P, [a, -F], [pu[0], -F], g + Y, g + T, g + T, 3, BLANCO, [0, 1]); pano(mm, P, [pu[1], -F], [b, -F], g + Y, g + T, g + T, 3, BLANCO, [0, 1]); pano(mm, P, [pu[0], -F], [pu[1], -F], hp.y1, g + T, g + T, 3, BLANCO, [0, 1]);
  puertaR(mm, m, metida(P, -F), hp, 1, new Color('#4a3328'), new Color(BLANCO), 7);
  placa(m, metida(P, -F), [], 56, g, undefined, { en: 'pared', a: pu[0] - 0.3, b: Y + 1.95, est: 'b' }); // en el fondo del porche, a la izquierda de la puerta
  // Escalinata de baldosa entre dos zancas blancas.
  const n = 5, h = 0.29, l = 0.75, r = 2.0; for (let i = 0; i < n; i++) k.caja(l, r, -0.6, (Y * (n - i)) / (n + 1), 0, h * (i + 1), i % 2 ? TERRA : '#9c5029', MAT.baldosa, mm);
  for (const u of [l, r]) { baranda(m, P, [[u, 0.02, g + Y], [u, h * n, g + 0.16]], 0.78, BLANCO, 0.2, 0.04); for (const [d, y] of [[h * n + 0.08, 0]]) k.caja(u - 0.11, u + 0.11, -0.5, y + 1.02, d - 0.11, d + 0.11, BLANCO, MAT.piedra, mm); }
  baranda(m, P, [[r + 0.1, -0.06, g + Y], [b, -0.06, g + Y]], 0.82, BLANCO, 0.2, 0.04); baranda(m, P, [[a, -0.06, g + Y], [l, -0.06, g + Y]], 0.82, BLANCO, 0.2, 0.04);
  choca(P, [[l, 0], [l, h * n]]); choca(P, [[r, 0], [r, h * n]]);
  // Garaje del semisótano: rampa de hormigón entre dos muros con barandilla crema, rejilla de desagüe arriba y portón de chapa bajo su dintel, al fondo.
  const g0 = 4.62, g1 = 7.1, fin = 4.6;
  { const CREMA = '#d8b56a', HORM = '#a59c8b', w = 0.08, llano = 0.45, FONDO = -1.35, FIRME = 0.19, pi = pie(k, g0, fin), pd = pie(k, g1, fin), y = (u: number, d: number) => { const alto = pi + ((pd - pi) * (u - g0)) / (g1 - g0) + FIRME, t = Math.max(0, Math.min(1, (d - llano) / (fin - llano))); return FONDO + (alto - FONDO) * t; };
    const p = (u: number, d: number): V3 => P.en(S(u), g + y(u, d), d);
    mm.con(MAT.hormigon, () => { const N = 8, D = [-0.1, llano, ...Array.from({ length: N }, (_, i) => llano + ((fin - llano) * (i + 1)) / N)]; for (let i = 0; i + 1 < D.length; i++) mm.quad(p(g0, D[i]), p(g1, D[i]), p(g1, D[i + 1]), p(g0, D[i + 1]), '#b0a898', [0, 1, 0]); });
    k.caja(g0 + w, g1 - w, FONDO - 0.05, 0.62, 0, 0.03, '#6b4a3a', MAT.metal, mm); k.caja(g0 - w, g1 + w, 0.62, 0.76, 0, 0.07, '#8a5a48', MAT.madera, mm);
    const canto = Math.max(pi, pd) + FIRME; k.caja(g0 + w, g1 - w, canto - 0.12, canto + 0.012, fin - 0.1, fin + 0.03, '#3a3836', MAT.metal, mm);
    for (const u of [g0, g1]) { const alto = Math.max(u === g0 ? pi : pd, 0) + FIRME + 0.12; k.caja(u - w, u + w, FONDO - 0.3, alto, 0.02, fin, HORM, MAT.hormigon, mm); baranda(m, P, [[u, 0.06, g + alto], [u, fin - 0.04, g + alto]], 0.85, CREMA, 0.14, 0.014); choca(P, [[u - w, 0], [u - w, fin], [u + w, fin], [u + w, 0]]); }
    const o = P.en(S(g0), 0, 0), q = P.en(S(g1), 0, 0), L = g1 - g0; RAMPAS.push({ x: o[0], z: o[2], ux: (q[0] - o[0]) / L, uz: (q[2] - o[2]) / L, nx: P.nx, nz: P.nz, ancho: L, fondo: fin, y: (u, d) => g + y(g0 + u, d) - FIRME }); }
  // Zócalo y cadenas de esquina de baldosa.
  for (const [u0, u1] of [[r + 0.12, g0 - 0.08], [g1 + 0.08, P.L]]) k.caja(u0, u1, -0.2, 0.45, 0, 0.025, TERRA, MAT.baldosa, mm);
  for (const [u, s] of [[0, 1], [P.L, -1]]) for (let i = 0; i * 0.42 + 0.45 < k.c.ale - g - 0.35; i++) { const w = i % 2 ? 0.2 : 0.36; k.caja(Math.min(u, u + s * w), Math.max(u, u + s * w), 0.45 + i * 0.42, 0.45 + (i + 1) * 0.42 - 0.01, 0, 0.02, i % 3 ? TERRA : '#93492a', MAT.baldosa, mm); }
  void c;
}

/** Cardenal 22: estructura de hormigón sin cerrar encima del garaje, con la cubierta que sigue la de la casa de al lado (foto del Catastro, foto aérea y láser: 9 m). */
export function estructura22(k: Kit) {
  const { mm, P, g } = k, H = '#b3b0a8', H2 = '#a19e96', T = '#b8a07e';
  porton(k, 0.65, 4.0, 2.75, '#e9e9e4');
  const loc = (x: number, z: number): P2 => { const o = P.en(P.L, 0, 0), dx = x - o[0], dz = z - o[2]; return [-(dx * P.ux + dz * P.uz), dx * P.nx + dz * P.nz]; };
  const so = loc(195.9, 244.4), no = loc(196.8, 239.6), se: P2 = [0, 0], ne: P2 = [P.L, 0], base = k.c.ale - g, p1 = base + 2.75, al = 8.3, pd = 0.32;
  const mez = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ms = mez(se, so, 0.5), mn = mez(ne, no, 0.5), cu = al + (-(ms[1] + mn[1]) / 2) * pd;
  const e = (q: P2, y: number) => P.en(P.L - q[0], g + y, q[1]);
  const losa = (r: P2[], y: number[], canto: number, c: string) => mm.con(MAT.hormigon, () => { const o = r.reduce<P2>((t, q) => [t[0] + q[0] / 4, t[1] + q[1] / 4], [0, 0]); mm.quad(e(r[0], y[0]), e(r[1], y[1]), e(r[2], y[2]), e(r[3], y[3]), c, [0, 1, 0]); mm.quad(e(r[0], y[0] - canto), e(r[1], y[1] - canto), e(r[2], y[2] - canto), e(r[3], y[3] - canto), c, [0, -1, 0]); r.forEach((a, i) => { const j = (i + 1) % 4, b = r[j], u = (a[0] + b[0]) / 2 - o[0], d = (a[1] + b[1]) / 2 - o[1]; mm.quad(e(a, y[i] - canto), e(b, y[j] - canto), e(b, y[j]), e(a, y[i]), c, [-P.ux * u + P.nx * d, 0, -P.uz * u + P.nz * d]); }); });
  losa([se, ne, no, so], [base + 0.12, base + 0.12, base + 0.12, base + 0.12], 0.3, H2);
  losa([se, ne, no, so], [p1, p1, p1, p1], 0.28, H);
  // Cubierta a dos aguas: tablero claro por debajo y teja por encima.
  const v = 0.35, f = (q: P2, dd: number): P2 => [q[0], q[1] + dd];
  losa([f(se, v), f(ne, v), mn, ms], [al - v * pd, al - v * pd, cu, cu], 0.2, H); losa([ms, mn, f(no, -v), f(so, -v)], [cu, cu, al - v * pd, al - v * pd], 0.2, H);
  mm.con(MAT.teja, () => { mm.quad(e(f(se, v), al - v * pd + 0.03), e(f(ne, v), al - v * pd + 0.03), e(mn, cu + 0.03), e(ms, cu + 0.03), T, [0, 1, 0]); mm.quad(e(ms, cu + 0.03), e(mn, cu + 0.03), e(f(no, -v), al - v * pd + 0.03), e(f(so, -v), al - v * pd + 0.03), T, [0, 1, 0]); });
  // Pilares de esquina y del centro, arrimados por dentro.
  const w = 0.32, pilar = (q: P2, y1: number) => { const c = mez(mez(se, no, 0.5), q, 0.95), u = Math.max(w / 2, Math.min(P.L - w / 2, c[0])); mm.con(MAT.hormigon, () => P.caja(mm, P.L - u - w / 2, P.L - u + w / 2, g + base, g + y1, c[1] - w / 2, c[1] + w / 2, H)); };
  for (const q of [se, ne, no, so]) pilar(q, al - 0.05); for (const q of [ms, mn]) pilar(q, cu - 0.15);
}

/** Nave del camino de Belchite, 50140A00800037: cubierta curva de chapa entre dos hastiales enfoscados. */
export function naveCurva(k: Kit) {
  const { mm, P, g } = k, L = P.L, D = -12.4, Y = k.c.ale - g, R = 2.2, n = 18, C = '#bdb6aa', X = '#d9d6cc';
  k.puerta(4.75, 5.8, 2.2, 1, '#a9aeb0'); porton(k, 7.4, 9.9, 3.2, '#6c7882');
  const y = (t: number) => Y + R * (1 - (2 * t - 1) ** 2), e = (u: number, yy: number, d: number) => P.en(L - u, g + yy, d);
  for (let i = 0; i < n; i++) {
    const a = i / n, b = (i + 1) / n, u0 = L * a, u1 = L * b;
    for (const [d, s] of [[0.03, 1], [D - 0.03, -1]]) pano(mm, P, [u0, d], [u1, d], g + Y - 0.2, g + y(a), g + y(b), 3, C, [0, s]);
    mm.con(MAT.metal, () => { const p = (q: number, j: number, d: number) => e(q, y(j) + 0.06, d); mm.quad(p(u0, a, 0.2), p(u1, b, 0.2), p(u1, b, D - 0.2), p(u0, a, D - 0.2), X, [0, 1, 0]); for (const [d, s] of [[0.2, 1], [D - 0.2, -1]]) mm.quad(e(u0, y(a) - 0.05, d), e(u1, y(b) - 0.05, d), e(u1, y(b) + 0.06, d), e(u0, y(a) + 0.06, d), '#aaa69b', [P.nx * s, 0, P.nz * s]); mm.quad(e(u0, y(a) - 0.05, 0.2), e(u1, y(b) - 0.05, 0.2), e(u1, y(b) - 0.05, 0.03), e(u0, y(a) - 0.05, 0.03), '#aaa69b', [0, -1, 0]); });
  }
  k.caja(8.15, 9.25, Y + R - 0.5, Y + R - 0.27, 0.02, 0.04, '#23211f', MAT.metal);
}

/** Nave de bloque 50140A00800103: cubierta a un agua que sube hacia la derecha, con pilares y viga de hormigón vistos. */
export function naveUnAgua(k: Kit) {
  const { mm, P, g } = k, L = P.L, D = -28.95, Y = k.c.ale - g, S = 2.6, C = k.pared(1), H = '#a9a498', y = (u: number) => Y + (S * u) / L, e = (u: number, yy: number, d: number) => P.en(L - u, g + yy, d);
  porton(k, 3.45, 8.55, 4.5, '#5f6b74');
  for (const [d, s] of [[0.03, 1], [D - 0.03, -1]]) pano(mm, P, [0, d], [L, d], g + Y - 0.2, g + y(0), g + y(L), 5, C, [0, s]);
  pano(mm, P, [L + 0.03, 0.03], [L + 0.03, D - 0.03], g - 1.5, g + y(L), g + y(L), 5, C, [1, 0]);
  const v = 0.3, tapa = (o: number, c: string, s: number) => mm.quad(e(-v, y(-v) + o, v), e(L + v, y(L + v) + o, v), e(L + v, y(L + v) + o, D - v), e(-v, y(-v) + o, D - v), c, [0, s, 0]);
  mm.con(MAT.metal, () => { tapa(0.12, '#a9b0b2', 1); tapa(0.05, '#8d9092', -1); for (const [d, s] of [[v, 1], [D - v, -1]]) mm.quad(e(-v, y(-v) + 0.05, d), e(L + v, y(L + v) + 0.05, d), e(L + v, y(L + v) + 0.12, d), e(-v, y(-v) + 0.12, d), '#8d9092', [P.nx * s, 0, P.nz * s]); mm.quad(e(L + v, y(L + v) + 0.05, v), e(L + v, y(L + v) + 0.05, D - v), e(L + v, y(L + v) + 0.12, D - v), e(L + v, y(L + v) + 0.12, v), '#8d9092', [-P.ux, 0, -P.uz]); });
  for (const [a, b] of [[0, 0.3], [3.12, 3.45], [8.55, 8.88], [L - 0.3, L]]) k.caja(a, b, -0.4, y((a + b) / 2) - 0.02, 0, 0.06, H, MAT.hormigon, mm);
  k.caja(3.12, 8.88, 4.5, 4.75, 0, 0.055, H, MAT.hormigon, mm);
  for (let i = 0; i < 13; i++) k.caja(i * (L / 13) + 0.2, i * (L / 13) + 0.36, y(i * (L / 13) + 0.28) - 0.14, y(i * (L / 13) + 0.28) + 0.04, 0, 0.28, H, MAT.hormigon);
}
