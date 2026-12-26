/** Pabellón de fiestas y Camino de Belchite, leídos en Street View (enero de 2025) y situados con el Catastro, la aérea del IGN de 2024 y el láser.
 *  Las medidas salen de la perspectiva de las vistas: error de un palmo en las fachadas y de uno a tres metros en postes. u va de izquierda a derecha, visto desde la calle. */
import { Color, ShapeUtils, Vector2 } from 'three';
import { alturaTerreno, azar, type Datos } from '../datos';
import { anotaCable } from './bordes';
import { caja_ } from './carpinteria';
import { Malla, MAT, matiz, type V3 } from './malla';
import { Pared } from './pared';
import { hojas, poste, prisma } from './piezas';
import type { Kit } from './casas/detalle';
import { saltado } from './casas/artal';

type P2 = [number, number];
type Suelo = (x: number, z: number) => number;
type Seg = [number, number, number, number];
const GRANATE = '#7d2b2b', CREMA = '#e6dfcd', CHAPA = '#6b7075', FORJA = '#1f1d1b', GRIS = '#8f9598', ARRIBA: V3 = [0, 1, 0];

/** Cara de un muro de `a` (izquierda) a `b` (derecha), vista desde fuera. */
function cara(a: P2, b: P2): Pared {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), P = new Pared(a[0], a[1], (b[0] - a[0]) / L, (b[1] - a[1]) / L, L);
  P.nx = -P.uz; P.nz = P.ux; return P;
}
/** Figura plana pegada a una cara; `y` cuenta desde `g`. */
function forma(m: Malla, P: Pared, g: number, q: P2[], d: number, c: string, mat: number = MAT.plastico) {
  const e = (i: number) => P.en(q[i][0], g + q[i][1], d);
  m.con(mat, () => { for (const [i, j, k] of ShapeUtils.triangulateShape(q.map((v) => new Vector2(...v)), [])) m.tri(e(i), e(j), e(k), c, [P.nx, 0, P.nz]); });
}
/** Contorno a lóbulos, como la pintura a rodillo de los murales. */
const lobulos = (x: number, y: number, rx: number, ry: number, sem: number, n = 22, f = 0.16): P2[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.2832, r = 1 - f + 2 * f * azar(sem + i * 3.7); return [x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]; });

// ---------------------------------------------------------------- fachadas
const terreno = (k: Kit, u: number, d = 0.4) => { const [x, , z] = k.P.en(k.s(u), 0, d); return (k.c as unknown as { suelo: Suelo }).suelo(x, z) - k.g; };
/** La misma cara de un Kit, con u de izquierda a derecha, para pintar figuras. */
const lienzo = (k: Kit): Pared => { const a = k.P.en(k.s(0), 0, 0), b = k.P.en(k.s(k.P.L), 0, 0); return cara([a[0], a[2]], [b[0], b[2]]); };
/** Canalón de chapa bajo el alero. */
const canalon = (k: Kit, l: number, r: number, c = '#a7adb0') => { const y = k.c.ale - k.g; k.caja(l, r, y - 0.17, y - 0.05, 0.02, 0.16, c, MAT.metal); };

/** Costado al patio: portón corredero de chapa con postigo, cerco y zócalo granates. El resto del costado queda detrás del frontón. */
function pabellonPatio(k: Kit) {
  const { m, mm, P } = k, q = terreno(k, 28), l = 25.32, r = 29.5, Y = q + 4.15, A = k.c.ale - k.g, h = k.hueco(l, r, q + 0.02, Y);
  caja_(mm, P, h, 0.16, new Color(CREMA), new Color(CHAPA), MAT.metal, new Color('#8b867c'));
  // Hojas nervadas, con la junta en medio y la guía arriba.
  const post: [number, number] = [28.05, 28.85];
  m.con(MAT.metal, () => {
    for (let u = l + 0.12; u < r - 0.05; u += 0.21) if (u < post[0] - 0.05 || u > post[1] + 0.05) P.caja(m, k.s(u + 0.045), k.s(u), k.g + q + 0.08, k.g + Y - 0.04, -0.156, -0.125, u % 0.42 < 0.21 ? '#777c81' : '#62676c', false);
      else P.caja(m, k.s(u + 0.045), k.s(u), k.g + q + 2.1, k.g + Y - 0.04, -0.156, -0.125, '#70757a', false);
    P.caja(m, k.s(27.42), k.s(27.36), k.g + q + 0.05, k.g + Y, -0.15, -0.1, '#4f5458'); P.caja(m, k.s(r), k.s(l), k.g + Y - 0.1, k.g + Y, -0.15, -0.02, '#4f5458');
    for (const [a, b] of [[post[0] - 0.05, post[0]], [post[1], post[1] + 0.05]]) P.caja(m, k.s(b), k.s(a), k.g + q + 0.05, k.g + q + 2.08, -0.15, -0.09, '#565b60');
    P.caja(m, k.s(post[1] + 0.05), k.s(post[0] - 0.05), k.g + q + 2.03, k.g + q + 2.08, -0.15, -0.09, '#565b60');
  });
  // Hoja del postigo, cerrada: chapa del mismo gris, con sus nervios, el refuerzo del centro y la manilla.
  m.con(MAT.metal, () => { const a = post[0], z = post[1], n = Math.round((z - a) / 0.105), w = (z - a) / n; P.caja(m, k.s(z), k.s(a), k.g + q + 0.06, k.g + q + 2.03, -0.155, -0.135, '#6b7075'); for (let i = 0; i < n; i += 2) P.caja(m, k.s(a + (i + 0.9) * w), k.s(a + (i + 0.1) * w), k.g + q + 0.09, k.g + q + 2.0, -0.135, -0.122, '#747a7f', false);
    P.caja(m, k.s(z - 0.02), k.s(a + 0.02), k.g + q + 1.0, k.g + q + 1.06, -0.135, -0.114, '#5b6065'); P.caja(m, k.s(z - 0.07), k.s(z - 0.11), k.g + q + 1.1, k.g + q + 1.24, -0.135, -0.075, '#26272a'); });
  k.caja(l - 0.18, l, q - 0.4, Y + 0.18, 0, 0.06, GRANATE, MAT.metal); k.caja(l, r, Y, Y + 0.18, 0, 0.06, GRANATE, MAT.metal); k.caja(r, r + 0.18, q - 0.4, A - 0.02, 0, 0.06, GRANATE, MAT.metal);
  const w = terreno(k, 30.8); k.caja(r + 0.18, P.L - 0.02, w - 0.5, w + 1.15, 0, 0.022, GRANATE, MAT.enfoscado, mm);
  k.caja(30.32, 30.78, w + 1.35, w + 1.84, 0, 0.03, '#8e3330', MAT.metal); k.caja(30.38, 30.72, w + 1.41, w + 1.78, 0.03, 0.036, '#3b1c1c', MAT.metal);
  canalon(k, 25, P.L); m.con(MAT.metal, () => P.caja(m, k.s(P.L - 0.06), k.s(P.L - 0.15), k.g + w + 0.05, k.c.ale - 0.1, 0.03, 0.11, '#5d6063'));
}

/** Pintura de grafiti: manchas y brochazos sin ninguna letra, porque en las fotos no se lee lo que pone. */
function letras(m: Malla, L: Pared, g: number, u0: number, u1: number, y0: number, y1: number, n: number, c: string, borde: string, sem: number) {
  const W = u1 - u0, H = y1 - y0, N = Math.round(n * 2.2), r = (i: number, k: number) => azar(sem + i * 11.3 + k * 2.9);
  // Brochazo curvo que engorda en el centro.
  const brocha = (x: number, y: number, a: number, l: number, w: number, cu: number): P2[] => { const A: P2[] = [], B: P2[] = []; for (let i = 0; i <= 7; i++) { const t = i / 7, s = (t - 0.5) * l, e = cu * (1 - (2 * t - 1) ** 2), k = w * (0.35 + 0.65 * Math.sin(Math.PI * (0.12 + t * 0.76))), X = x + Math.cos(a) * s - Math.sin(a) * e, Y = y + Math.sin(a) * s + Math.cos(a) * e; A.push([X - Math.sin(a) * k, Y + Math.cos(a) * k]); B.push([X + Math.sin(a) * k, Y - Math.cos(a) * k]); } return [...A, ...B.reverse()]; };
  const M = Array.from({ length: N }, (_, i) => ({ x: u0 + (W * (i + 0.5)) / N, y: y0 + H * (0.42 + 0.16 * r(i, 1)), rx: (W / N) * (0.72 + 0.3 * r(i, 2)), ry: H * (0.33 + 0.12 * r(i, 3)) }));
  M.forEach((q, i) => forma(m, L, g, lobulos(q.x, q.y - 0.02, q.rx + 0.07, q.ry + 0.08, sem + i * 5.3, 28, 0.11), 0.016 + (i % 2) * 0.004, borde));
  M.forEach((q, i) => forma(m, L, g, lobulos(q.x, q.y, q.rx, q.ry, sem + i * 7.9, 28, 0.13), 0.026 + (i % 2) * 0.004, matizHex(c, r(i, 5))));
  for (let i = 0; i < N * 3; i++) { const q = M[i % N]; forma(m, L, g, brocha(q.x + (r(i, 6) - 0.5) * q.rx, q.y + (r(i, 7) - 0.5) * q.ry * 1.3, 0.9 + r(i, 8) * 0.9, q.ry * (0.5 + 0.5 * r(i, 9)), 0.018 + 0.03 * r(i, 10), (r(i, 11) - 0.5) * 0.16), 0.035 + (i % 3) * 0.004, i % 3 === 0 ? borde : matizHex(c, i % 3 === 1 ? 0.95 : 0.05)); }
}
const matizHex = (c: string, t: number) => '#' + matiz(c, t, 0.07).getHexString();

/** Hastial al camino: crema, con el mural, la ventana alta y la acometida. El farol lo cuelga viario.ts. */
function pabellonCamino(k: Kit) {
  const { m } = k, L = lienzo(k), q = terreno(k, 5.4), G = k.g;
  k.ventana(4.55, 6.3, q + 3.1, q + 4.4, { carp: '#8f8570', metal: true, alfeizar: '#d8d0bd', prof: 0.16 });
  k.caja(5.39, 5.46, q + 3.1, q + 4.4, -0.12, -0.05, '#8f8570', MAT.metal);
  const b = (u: number) => terreno(k, u);
  // Celeste de fondo, a brochazos.
  for (const [u, y, rx, ry, s] of [[0.75, 1.0, 0.72, 0.95, 1], [1.7, 1.15, 0.95, 1.0, 2], [3.2, 1.3, 1.2, 1.12, 3], [4.9, 1.35, 1.35, 1.12, 4], [6.6, 1.35, 1.35, 1.12, 5], [8.1, 1.25, 0.85, 1.0, 6]]) forma(m, L, G + b(u), lobulos(u, y, rx, ry, s * 31.7), 0.005 + (s % 2) * 0.005, s < 3 ? '#b9cdd6' : '#a9bcc8');
  // Figura rosada, con pelo azul.
  { const g = G + b(0.5); forma(m, L, g, lobulos(0.62, 0.85, 0.42, 0.62, 77, 18, 0.1), 0.018, '#dcb9ab'); forma(m, L, g, lobulos(0.6, 1.62, 0.3, 0.32, 78, 16, 0.08), 0.023, '#e3c6b8'); forma(m, L, g, lobulos(0.5, 1.9, 0.3, 0.17, 79, 14, 0.2), 0.03, '#4d5f8c'); forma(m, L, g, [[0.4, 1.58], [0.8, 1.56], [0.78, 1.52], [0.42, 1.53]], 0.03, '#8b5f5a'); }
  letras(m, L, G + b(1.7), 1.12, 2.4, 0.25, 2.2, 3, '#66532f', '#3b3324', 5); letras(m, L, G + b(5.5), 2.5, 8.55, 0.35, 2.3, 7, '#c09455', '#8b8f9b', 9);
  // Figura verde de melena larga, con los mechones cayendo a la derecha.
  { const g = G + b(10.6), V = '#66783f', O = '#34422a', C = '#7f8e57';
    const crin: P2[] = [[9.25, 1.55], [9.4, 2.05], [9.75, 1.98], [9.95, 2.45], [10.35, 2.28], [10.7, 2.55], [11.0, 2.24], [11.45, 2.2], [11.75, 1.85], [11.98, 1.4], [12.08, 0.75], [11.85, 0.95], [11.82, 0.4], [11.55, 0.72], [11.4, 0.22], [11.12, 0.6], [10.9, 0.2], [10.2, 0.16], [9.95, 0.7], [9.7, 1.05]], c: P2 = [10.65, 1.3], z = (k: number): P2[] => crin.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]);
    forma(m, L, g, crin, 0.006, O); forma(m, L, g, z(0.93), 0.012, V);
    for (const [x0, y0, x1, y1] of [[10.7, 2.1, 11.7, 1.0], [10.9, 1.9, 11.65, 0.75], [10.9, 1.55, 11.42, 0.55], [10.75, 1.2, 11.1, 0.7], [10.4, 2.15, 11.2, 2.0], [9.6, 1.75, 10.2, 2.05]]) forma(m, L, g, [[x0, y0], [x1 + 0.02, y1], [x0 + (x1 - x0) * 0.5 + 0.09, y0 + (y1 - y0) * 0.5 + 0.09]], 0.018, O);
    for (const [x0, y0, x1, y1] of [[10.95, 2.12, 11.82, 1.2], [11.05, 1.7, 11.6, 0.95], [10.5, 2.3, 10.9, 2.15]]) forma(m, L, g, [[x0, y0], [x1, y1], [x0 + (x1 - x0) * 0.5 + 0.13, y0 + (y1 - y0) * 0.5 + 0.12]], 0.018, C);
    forma(m, L, g, lobulos(10.2, 1.38, 0.42, 0.5, 55, 18, 0.07), 0.024, '#5f6f5a'); forma(m, L, g, lobulos(10.18, 1.62, 0.3, 0.16, 56, 14, 0.12), 0.03, '#b9c0a4'); forma(m, L, g, lobulos(10.27, 1.36, 0.2, 0.26, 57, 14, 0.1), 0.036, '#3c4540'); forma(m, L, g, lobulos(10.3, 0.85, 0.3, 0.12, 58, 12, 0.1), 0.03, C); }
  // Palomilla con el tubo de la acometida, caja y cable grapado hasta el alero.
  m.con(MAT.metal, () => k.P.caja(m, k.s(0.2), k.s(0.12), G + b(0.2), G + b(0.2) + 4.0, 0.03, 0.1, GRIS)); k.caja(0.1, 0.42, b(0.2) + 4.0, b(0.2) + 4.22, 0.02, 0.16, '#d3d1ca', MAT.plastico);
  k.cable([[0.4, b(1) + 4.05], [0.95, b(1) + 3.95], [1.0, b(1) + 4.9], [1.02, k.c.ale - k.g]]); k.cable([[1.35, b(1) + 4.75], [1.36, k.c.ale - k.g + 0.2]], 0.035, 0.03);
  // Remate de chapa del hastial, a las dos aguas.
  const A = k.c.ale - k.g; saltado(k, [[3.1, A - 0.75, 1.3, 0.35, 0.35], [9.8, A - 0.5, 1.4, 0.3, 0.3]], '#cfc6b1'); k.caja(0, k.P.L, b(7) - 0.4, b(7) + 0.16, 0, 0.006, '#b9ae98', MAT.enfoscado);
}
/** Hastial a la avenida de Artal: revoco pardo granulado, corredera blanca, respiradero, contador y cable en escalón. */
function pabellonArtal(k: Kit) {
  k.ventana(3.25, 4.5, 3.07, 4.0, { carp: '#ecebe6', metal: true, prof: 0.12 }); k.caja(3.84, 3.91, 3.1, 3.97, -0.1, -0.03, '#ecebe6', MAT.metal);
  k.hueco(4.66, 4.86, 1.9, 2.38); k.caja(4.66, 4.86, 1.9, 2.38, -0.2, -0.15, '#17171a', MAT.liso, k.mm); k.caja(4.6, 4.92, 2.38, 2.48, 0, 0.012, '#cfc8b8', MAT.enfoscado); k.caja(4.6, 4.92, 1.8, 1.9, 0, 0.02, '#cfc8b8', MAT.enfoscado);
  k.caja(7.6, 8.35, 1.15, 2.05, 0, 0.16, '#a3a9ac', MAT.metal); k.caja(7.97, 7.985, 1.17, 2.03, 0.16, 0.166, '#7f8588', MAT.metal); k.caja(7.75, 8.15, 3.25, 3.78, 0, 0.13, '#e2e0d9', MAT.plastico); k.caja(7.98, 8.02, 2.05, 3.25, 0.01, 0.045, '#bdb8ac', MAT.plastico);
  k.cable([[0.05, 4.25], [2.55, 4.22], [2.75, 4.95], [7.2, 4.95], [7.45, 3.5], [7.76, 3.38]], 0.04, 0.045); k.cable([[3.7, 4.97], [3.6, k.c.ale - k.g]], 0.04, 0.03); k.caja(5.63, 5.67, 0, 1.62, 0.01, 0.04, '#4d4a45', MAT.metal);
  saltado(k, [[13.3, 0.35, 0.4, 0.6, 1]], '#a5583f', 8, 0.035); saltado(k, [[8.05, 2.25, 0.35, 0.2, 0.9]], '#a5583f', 8, 0.03); saltado(k, [[12.6, 0.3, 1.0, 0.7, 0.62], [6.6, 1.9, 0.35, 0.6, 0.7]], '#786c59');
}
/** Costado al patio de las escuelas: blanco, con una ventana de dos hojas. */
function pabellonEscuelas(k: Kit) {
  const q = terreno(k, 3.4); k.ventana(2.8, 4.1, q + 2.1, q + 3.2, { carp: '#77777a', metal: true, prof: 0.14, alfeizar: '#d5d3cc' }); k.caja(3.42, 3.48, q + 2.1, q + 3.2, -0.1, -0.03, '#77777a', MAT.metal); canalon(k, 0, k.P.L);
}

/** Fachada de las escuelas al patio: nueve ventanas arriba, sin persiana; abajo, con las persianas pardas a medio bajar, y la puerta en el centro. */
function escuelasPatio(k: Kit) {
  const M = '#5b4a3b', q = terreno(k, 13); [2, 4.8, 7.6, 10.2, 13.1, 15.9, 18.6, 21.4, 24.2].forEach((c, i) => { const w = i > 2 && i < 6 ? 0.45 : 0.68;
    k.ventana(c - w, c + w, q + 3.95, q + 5.35, { carp: M, alfeizar: '#d2cfc6', prof: 0.16 }); if (w > 0.5) k.caja(c - 0.03, c + 0.03, q + 3.95, q + 5.35, -0.12, -0.05, M, MAT.madera);
    if (i !== 4) k.ventana(c - w, c + w, q + 0.95, q + 2.2, { carp: M, persiana: '#8b6b48', baja: w > 0.5 ? 0.99 : 0.4, reja: '#6b625a', alfeizar: '#d2cfc6', prof: 0.16 }); });
  k.puerta(12.35, 13.85, q + 2.35, 1, '#6d4a34', undefined, undefined, q + 0.12); canalon(k, 0, k.P.L, '#b9beC0');
}

/** Casa de la esquina de la nave de piedra: dos plantas, esquinas y cercos de ladrillo, balcón corrido y óculo (foto de fachada del Catastro). */
function casaBalcon(k: Kit) {
  const R = '#a65a40', H = '#2a2b2d', A = k.c.ale - k.g, L = k.P.L, Y = 2.78, D = '#7fb0b4';
  k.ventana(1.35, 2.05, 1.15, 2.1, { reja: H, persiana: '#5f7a58', baja: 0.99, carp: '#5f7a58', prof: 0.2 }); const q = terreno(k, 3.4) + 0.24; k.puerta(2.95, 3.85, 2.12, 0, '#5c4636', undefined, undefined, q); k.ventana(5.3, 6.15, 1.1, 2.1, { reja: H, persiana: '#5f7a58', baja: 0.99, carp: '#5f7a58', prof: 0.2 });
  k.ventana(1.4, 2.35, Y + 0.02, 4.85, { persiana: D, baja: 0.99, carp: D, prof: 0.2 }); k.ventana(5.35, 6.35, Y + 0.02, 4.85, { persiana: D, baja: 0.55, carp: D, prof: 0.2 });
  k.aparejo(0, 0.42, Y, A - 0.32, 8, R, 0.03); k.aparejo(L - 0.42, L, Y, A - 0.32, 8, R, 0.03);
  for (const [l, r, y0, y1, w] of [[1.4, 2.35, Y, 4.85, 0.26], [5.35, 6.35, Y, 4.85, 0.26], [1.35, 2.05, 1.15, 2.1, 0.13], [5.3, 6.15, 1.1, 2.1, 0.13], [2.95, 3.85, 0, 2.12, 0.15]]) { k.aparejo(l - w, l, y0, y1 + w, 8, R, 0.03); k.aparejo(r, r + w, y0, y1 + w, 8, R, 0.03); k.aparejo(l, r, y1, y1 + w, 8, R, 0.03); }
  k.baranda(0.35, L - 0.35, Y, 0.55, { losa: '#8f8a80', c: H });
  const c = 3.88, y = 4.25; k.mancha(Array.from({ length: 16 }, (_, i): P2 => [c + Math.cos(i * 0.3927) * 0.29, y + Math.sin(i * 0.3927) * 0.29]), 0.012, R, MAT.barro); k.mancha(Array.from({ length: 16 }, (_, i): P2 => [c + Math.cos(i * 0.3927) * 0.2, y + Math.sin(i * 0.3927) * 0.2]), 0.018, '#1d1c1c', MAT.liso);
  k.mazo(0.05, L - 0.05, 2.55, 2);
}
/** Nave de ladrillo 4498206: puerta de chapa roja, zócalo de cemento, tubo de PVC al pie, foco y contador. */
function naveRoja(k: Kit) {
  const q = (u: number) => terreno(k, u), L = k.P.L, C = '#b7ab93'; k.puerta(0.35, 1.85, q(1) + 2.15, 1, '#7a2b2b', undefined, C, q(1) + 0.08);
  k.caja(0, 0.35, q(0.2) - 0.4, q(0.2) + 2.15, 0, 0.018, C, MAT.enfoscado, k.mm); for (let u = 1.85; u < L - 0.05; u += 1.7) { const r = Math.min(L, u + 1.7), y = q((u + r) / 2); k.caja(u, r, y - 0.5, y + 1.15 - 0.03 * u, 0, 0.018, C, MAT.enfoscado, k.mm); }
  k.caja(2.1, 2.5, q(2.3) + 1.25, q(2.3) + 1.75, 0, 0.05, C, MAT.enfoscado); k.caja(2.16, 2.44, q(2.3) + 1.31, q(2.3) + 1.6, 0.05, 0.055, '#9d9687', MAT.plastico);
  k.m.con(MAT.plastico, () => { const a = k.P.en(k.s(2.6), 0, 0.2), b = k.P.en(k.s(L - 0.2), 0, 0.2), n = 6; for (let i = 0; i < n; i++) { const f = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t], [x0, z0] = f(i / n), [x1, z1] = f((i + 1) / n); tubo(k.m, [x0, k.g + q(2.6 + ((L - 2.8) * i) / n) + 0.14, z0], [x1, k.g + q(2.6 + ((L - 2.8) * (i + 1)) / n) + 0.14, z1], 0.055, '#dcdad4'); } });
  const y = Math.min(q(5) + 3.25, k.c.ale - k.g - 0.75); k.caja(7.1, 7.45, y + 0.05, y + 0.4, 0.12, 0.34, '#6f7579', MAT.metal); k.caja(7.24, 7.3, y + 0.1, y + 0.2, 0, 0.12, '#6f7579', MAT.metal); k.cable([[2.3, q(2.3) + 1.75], [2.32, y - 0.1], [7.6, y - 0.25], [7.6, y + 0.4]]); k.cable([[7.6, y - 0.25], [7.58, q(7.6) + 1.2]]);
}

type Lado = { v: Seg; off: number; f: (k: Kit) => void };
export const DETALLES_BELCHITE: Record<string, Lado[]> = {
  '4397202XL8649E_part1': [
    { v: [235.3, -137.2, 227.1, -126.1], off: 0, f: pabellonArtal }, { v: [227.1, -126.1, 252.8, -107.4], off: 0, f: pabellonPatio },
    { v: [252.8, -107.4, 265.2, -114.5], off: 0, f: pabellonCamino }, { v: [265.2, -114.9, 259.5, -119.6], off: 0, f: pabellonEscuelas },
  ],
  '4397202XL8649E_part3': [{ v: [246.2, -129.1, 262.1, -150], off: 0, f: escuelasPatio }],
  '4396301XL8649E_part9': [{ v: [236.1, -92.5, 230.9, -87.1], off: 0, f: casaBalcon }],
  '4498206XL8649G_part1': [{ v: [371.7, -171.6, 381.9, -174.6], off: 0, f: naveRoja }],
};

// ---------------------------------------------------------------- calle
/** Tubo cuadrado entre dos puntos cualesquiera. */
function tubo(m: Malla, a: V3, b: V3, r: number, c: string) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, t = d.map((v) => v / l), h = Math.hypot(t[0], t[2]), u: V3 = h < 0.05 ? [1, 0, 0] : [-t[2] / h, 0, t[0] / h];
  const w: V3 = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]], e = (q: V3, i: number, j: number): V3 => [q[0] + (u[0] * i + w[0] * j) * r, q[1] + (u[1] * i + w[1] * j) * r, q[2] + (u[2] * i + w[2] * j) * r];
  for (const [i, j, k, n] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) m.quad(e(a, i, j), e(a, k, n), e(b, k, n), e(b, i, j), c, [u[0] * (i + k) + w[0] * (j + n), u[1] * (i + k) + w[1] * (j + n), u[2] * (i + k) + w[2] * (j + n)]);
}

/** Farol de forja sobre brazo de pared, como los demás del pueblo; `y` es la cota del brazo. */
function farol(m: Malla, P: Pared, s: number, y: number, d0: number) {
  const D = 0.72 + d0;
  m.con(MAT.metal, () => { P.caja(m, s - 0.05, s + 0.05, y - 0.42, y + 0.1, d0, d0 + 0.02, FORJA); tubo(m, P.en(s, y, d0), P.en(s, y, D), 0.014, FORJA); for (let k = 0; k < 8; k++) { const f = (i: number): V3 => { const a = (i / 8) * Math.PI * 0.5; return P.en(s, y - 0.38 + (1 - Math.cos(a)) * 0.34, d0 + 0.02 + Math.sin(a) * 0.54); }; tubo(m, f(k), f(k + 1), 0.011, FORJA); } });
  const tr = (y0: number, r0: number, y1: number, r1: number, c: string, mat: number) => m.con(mat, () => { for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3, b = ((k + 1) * Math.PI) / 3, q = (r: number, an: number, yy: number) => P.en(s + Math.cos(an) * r, yy, D + Math.sin(an) * r), am = (a + b) / 2; m.quad(q(r0, a, y0), q(r0, b, y0), q(r1, b, y1), q(r1, a, y1), c, [P.ux * Math.cos(am) + P.nx * Math.sin(am), 0.01, P.uz * Math.cos(am) + P.nz * Math.sin(am)]); } });
  tr(y + 0.01, 0.03, y + 0.05, 0.1, FORJA, MAT.metal); tr(y + 0.06, 0.095, y + 0.36, 0.155, '#d8d6c8', MAT.vidrio); tr(y + 0.35, 0.18, y + 0.39, 0.18, FORJA, MAT.metal); tr(y + 0.39, 0.18, y + 0.52, 0.05, FORJA, MAT.metal); tr(y + 0.52, 0.05, y + 0.6, 0.012, FORJA, MAT.metal);
}

export function mallaBelchite(d: Datos, m: Malla, segs: Seg[]) {
  if (d.origen.lat !== 41.2551) return;
  // Terreno sin suelos añadidos: aceras y pista se apoyan todas en el mismo sitio.
  const suelo: Suelo = (x, z) => alturaTerreno(d, x, z);
  /** Suelo de un contorno cualquiera, a trozos de un metro para que siga el terreno. */
  const piso = (q: P2[], sobre: number, c: string, mat: number, giro = 0, paso = 1) => {
    const corta = (r: P2[], a: number, b: number, k: number) => { const o: P2[] = [], f = (p: P2) => k - a * p[0] - b * p[1]; r.forEach((p, i) => { const n = r[(i + 1) % r.length], fp = f(p), fn = f(n); if (fp >= 0) o.push(p); if (fp * fn < 0) { const t = fp / (fp - fn); o.push([p[0] + (n[0] - p[0]) * t, p[1] + (n[1] - p[1]) * t]); } }); return o; };
    m.giro = giro;
    m.con(mat, () => { for (const t of ShapeUtils.triangulateShape(q.map((v) => new Vector2(...v)), [])) {
      const T = t.map((i) => q[i]), X = T.map((p) => p[0]), Z = T.map((p) => p[1]);
      for (let x = Math.floor(Math.min(...X) / paso) * paso; x < Math.max(...X); x += paso) for (let z = Math.floor(Math.min(...Z) / paso) * paso; z < Math.max(...Z); z += paso) {
        const v = corta(corta(corta(corta(T, -1, 0, -x), 1, 0, x + paso), 0, -1, -z), 0, 1, z + paso).map(([a, b]): V3 => [a, suelo(a, b) + sobre, b]);
        for (let k = 1; k + 1 < v.length; k++) m.tri(v[0], v[k], v[k + 1], c, ARRIBA);
      }
    } });
    m.giro = 0;
  };
  /** Muro recto que sigue la cuesta. `h` da la altura en cada extremo; `n0` y `n1`, si se cierran las puntas. */
  const muro = (a: P2, b: P2, h: [number, number], o: { g?: number; c: string; marco?: number; mat?: number; cap?: [number, number, string, number]; bajo?: number; choca?: boolean; paso?: number }) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], G = (o.g ?? 0.25) / 2, n = Math.max(1, Math.ceil(L / (o.paso ?? 2)));
    const p = (s: number, k: number): P2 => [a[0] + u[0] * s - u[1] * k, a[1] + u[1] * s + u[0] * k], y = (s: number, e: number) => { const q = p(s, 0); return suelo(...q) + e; }, al = (s: number) => h[0] + ((h[1] - h[0]) * s) / L, v = (s: number, k: number, e: number): V3 => { const q = p(s, k); return [q[0], y(s, e), q[1]]; };
    if (o.marco) m.marco = { ox: a[0], oz: a[1], ux: u[0], uz: u[1], tipo: o.marco, L, g: suelo(...a) };
    m.con(o.mat ?? MAT.enfoscado, () => {
      for (let i = 0; i < n; i++) { const s0 = (L * i) / n, s1 = (L * (i + 1)) / n; for (const k of [G, -G]) m.quad(v(s0, k, -(o.bajo ?? 0.5)), v(s1, k, -(o.bajo ?? 0.5)), v(s1, k, al(s1)), v(s0, k, al(s0)), o.c, [-u[1] * k, 0, u[0] * k]); }
      m.marco = null;
      for (const [s, q] of [[0, -1], [L, 1]]) m.quad(v(s, -G, -0.5), v(s, G, -0.5), v(s, G, al(s)), v(s, -G, al(s)), o.c, [u[0] * q, 0, u[1] * q]);
      if (!o.cap) for (let i = 0; i < n; i++) { const s0 = (L * i) / n, s1 = (L * (i + 1)) / n; m.quad(v(s0, -G, al(s0)), v(s1, -G, al(s1)), v(s1, G, al(s1)), v(s0, G, al(s0)), o.c, ARRIBA); }
    });
    if (o.cap) { const [w, e, c, mat] = o.cap, K = G + w; m.con(mat, () => { for (let i = 0; i < n; i++) { const s0 = (L * i) / n - (i ? 0 : w), s1 = (L * (i + 1)) / n + (i === n - 1 ? w : 0), y0 = al(Math.max(0, s0)), y1 = al(Math.min(L, s1));
      for (const k of [K, -K]) { m.quad(v(s0, k, y0 - 0.01), v(s1, k, y1 - 0.01), v(s1, k, y1 + e), v(s0, k, y0 + e), c, [-u[1] * k, 0, u[0] * k]); }
      m.quad(v(s0, -K, y0 + e), v(s1, -K, y1 + e), v(s1, K, y1 + e), v(s0, K, y0 + e), c, ARRIBA); m.quad(v(s0, -K, y0 - 0.01), v(s1, -K, y1 - 0.01), v(s1, K, y1 - 0.01), v(s0, K, y0 - 0.01), c, [0, -1, 0]);
      if (!i) m.quad(v(s0, -K, y0), v(s0, K, y0), v(s0, K, y0 + e), v(s0, -K, y0 + e), c, [-u[0], 0, -u[1]]); if (i === n - 1) m.quad(v(s1, -K, y1), v(s1, K, y1), v(s1, K, y1 + e), v(s1, -K, y1 + e), c, [u[0], 0, u[1]]); } }); }
    if (o.choca !== false) for (const k of [G, -G]) { const q = p(0, k), r = p(L, k); segs.push([...q, ...r]); }
    return { L, u, p };
  };
  const bordillo = (q: P2[], alto = 0.24) => { for (let i = 0; i + 1 < q.length; i++) muro(q[i], q[i + 1], [alto, alto], { g: 0.14, c: '#b5b0a5', mat: MAT.hormigon, choca: false, paso: 1.2, bajo: 0.05 }); };
  const acera = (q: P2[], borde: P2[], c: string, mat: number, giro = 0) => { piso(q, 0.225, c, mat, giro); bordillo(borde); };
  const cable = (a: V3, b: V3, f: number, g = 0.017, hilos = 2) => { anotaCable(a, b, f); m.con(MAT.plastico, () => { for (let h = 0; h < hilos; h++) for (let k = 0, n = 14; k < n; k++) { const q = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * (f + h * 0.04) * t * (1 - t) - h * 0.03, a[2] + (b[2] - a[2]) * t]; tubo(m, q(k / n), q((k + 1) / n), g, '#1c1c1e'); } }); };
  const posteMadera = (x: number, z: number, h: number): V3 => { const g = suelo(x, z); m.con(MAT.madera, () => { for (let i = 0; i < 3; i++) poste(m, x, z, g - 0.4 + ((h + 0.4) * i) / 3, g - 0.4 + ((h + 0.4) * (i + 1)) / 3 + 0.001, 0.25 - 0.035 * i, i % 2 ? '#75604b' : '#6d5643'); }); m.con(MAT.metal, () => prisma(m, x, z, 1, 0, 0.32, 0.05, g + h - 0.42, g + h - 0.36, '#55595c')); segs.push([x - 0.13, z, x + 0.13, z], [x, z - 0.13, x, z + 0.13]); return [x, g + h - 0.3, z]; };
  /** Contenedor de cuatro ruedas, con tapa, nervios y asas. */
  const contenedor = (x: number, z: number, ux: number, uz: number) => {
    const g = suelo(x, z) + 0.225, V = '#2f6b46', f = (s: number, t: number): P2 => [x + ux * s - uz * t, z + uz * s + ux * t], v = (s: number, y: number, t: number): V3 => { const q = f(s, t); return [q[0], g + y, q[1]]; };
    m.con(MAT.plastico, () => {
      for (const [a, b, c, e] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) m.quad(v(a * 0.55, 0.24, b * 0.4), v(c * 0.55, 0.24, e * 0.4), v(c * 0.66, 1.18, e * 0.52), v(a * 0.66, 1.18, b * 0.52), V, [(a + c) * ux - (b + e) * uz, 0, (a + c) * uz + (b + e) * ux]);
      m.quad(v(-0.55, 0.24, -0.4), v(0.55, 0.24, -0.4), v(0.55, 0.24, 0.4), v(-0.55, 0.24, 0.4), V, [0, -1, 0]);
      prisma(m, x, z, ux, uz, 1.42, 1.12, g + 1.18, g + 1.24, '#29603e'); { const q = f(0, -0.04); prisma(m, ...q, ux, uz, 1.3, 0.98, g + 1.24, g + 1.32, '#2d6844'); }
      for (const s of [-0.42, -0.14, 0.14, 0.42]) for (const t of [-1, 1]) { const q = f(s, t * 0.475); prisma(m, ...q, ux, uz, 0.05, 0.05, g + 0.4, g + 1.12, '#29603e'); }
      for (const s of [-0.7, 0.7]) { const q = f(s, 0); prisma(m, ...q, ux, uz, 0.05, 0.5, g + 1.0, g + 1.05, '#1f2421'); }
      for (const s of [-0.45, 0.45]) for (const t of [-0.3, 0.3]) { const q = f(s, t); prisma(m, ...q, ux, uz, 0.19, 0.06, g, g + 0.19, '#1a1b1c'); prisma(m, ...q, ux, uz, 0.06, 0.09, g + 0.12, g + 0.26, '#6d7174'); }
    });
    const c = ([[-0.7, -0.55], [0.7, -0.55], [0.7, 0.55], [-0.7, 0.55]] as P2[]).map(([s, t]) => f(s, t)); for (let i = 0; i < 4; i++) segs.push([...c[i], ...c[(i + 1) % 4]]);
  };
  const hierba = (a: P2, b: P2, ancho: number, n: number, sem: number, alto = 0.075) => m.con(MAT.hoja, () => hojas(m, n, sem, alto, ['#6b6f45', '#7d7d50', '#59603a', '#8d8660'], (t, w) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = (w - 0.5) * ancho, x = a[0] + (b[0] - a[0]) * t - ((b[1] - a[1]) / l) * k, z = a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / l) * k; return { p: [x, suelo(x, z) + 0.12 + azar(sem + t * 977) * 0.05, z], n: [azar(t * 91 + sem) - 0.5, 1.1, azar(t * 57 + sem) - 0.5] }; }));

  // ==== Frontón: trasera del frontis con su mural, esquina de la cancha y acera de baldosa ====
  {
    const o: P2 = [227.1, -126.1], u: P2 = [0.8086, 0.5883], p = (s: number, t: number): P2 => [o[0] + u[0] * s - u[1] * t, o[1] + u[1] * s + u[0] * t], C = cara(p(24.95, 11.2), p(24.95, 0.12)), g = suelo(...p(25.6, 6)), T = suelo(...p(9, 5)) + 0.2 + 9.35 - g - 0.02;
    // u crece desde el camino hacia el pabellón.
    m.con(MAT.enfoscado, () => { C.caja(m, 0.45, C.L, g - 0.6, g + T, 0, 0.02, '#e3ddcf'); C.caja(m, 0.45, C.L, g - 0.6, g + 0.75, 0.02, 0.05, GRANATE); C.caja(m, 0.45, C.L, g + 1.9, g + 1.97, 0.02, 0.026, '#a04a42'); C.caja(m, C.L - 0.28, C.L, g + 0.75, g + 1.25, 0.02, 0.05, GRANATE); });
    m.con(MAT.hormigon, () => { C.caja(m, -0.02, 0.45, g - 0.6, g + T, 0, 0.09, '#b9ac90'); C.caja(m, -0.36, -0.02, g - 0.6, g + T, -0.35, 0.03, '#c9bfa8'); });
    m.con(MAT.piedra, () => C.caja(m, -0.4, 0.5, g + 2.9, g + 3.7, -0.38, 0.13, '#bfa676'));
    // Mural del árbol: tronco pardo y copa verde con chorretones.
    const gp = g;
    forma(m, C, gp, [[1.9, 3.3], [3.2, 3.35], [3.05, 4.6], [3.5, 6.4], [1.7, 6.4], [2.05, 4.7]], 0.026, '#7a4a38');
    for (let i = 0; i < 9; i++) forma(m, C, gp, [[2.15 + (i % 3) * 0.3, 3.55 + i * 0.3], [2.4 + (i % 3) * 0.3, 3.56 + i * 0.3], [2.38 + (i % 3) * 0.3, 3.66 + i * 0.3], [2.16 + (i % 3) * 0.3, 3.65 + i * 0.3]], 0.032, i % 2 ? '#a4694f' : '#5b362a');
    const V = ['#515e26', '#667031', '#3d4c23', '#76803c', '#2f4d4b']; let k = 0;
    forma(m, C, gp, [[0.6, 6.0], [1.4, 5.7], [2.4, 6.1], [3.6, 5.5], [5, 5.1], [6.4, 4.9], [7.8, 5.0], [9.2, 4.9], [10.4, 5.2], [10.75, 6.2], [10.7, 8.2], [9.6, 8.75], [8, 8.6], [6.4, 8.85], [4.6, 8.7], [3, 8.75], [1.4, 8.4], [0.7, 7.4]], 0.036, '#47542a');
    for (const [x, y, rx, ry] of [[1.5, 7.2, 0.8, 0.9], [2.9, 7.6, 1.0, 0.9], [4.3, 7.2, 1.1, 1.1], [5.8, 7.5, 1.1, 1.0], [7.3, 7.1, 1.1, 1.1], [8.8, 7.4, 1.0, 1.1], [9.9, 6.8, 0.7, 1.2], [3.7, 6.2, 0.9, 0.6], [5.4, 6.0, 0.9, 0.7], [7.0, 5.9, 0.9, 0.7], [8.6, 5.9, 0.9, 0.7]]) { forma(m, C, gp, lobulos(x, y, rx, ry, x * 17.3, 24, 0.13), 0.041 + (k % 3) * 0.004, V[k % 4]); k++; }
    // Pinceladas colgantes: largas abajo, más cortas dentro de la copa.
    for (let i = 0; i < 120; i++) { const x = 0.9 + azar('ch' + i) * 9.7, bajo = i % 2, l = (bajo ? 0.7 : 0.45) + azar('cl' + i) * (bajo ? 1.2 : 0.8), w = 0.05 + azar('cw' + i) * 0.09, y = bajo ? 5.3 + azar('cy' + i) * 0.7 + Math.max(0, 3.4 - x) * 0.35 : 6 + azar('cy' + i) * 2.3; forma(m, C, gp, [[x - w, y], [x, y - l * 0.9], [x + w * 0.6, y - l], [x + w, y], [x + w * 0.5, y + 0.5], [x - w * 0.4, y + 0.5]], 0.054 + (i % 4) * 0.004, x > 8.6 && i % 3 ? '#2a4e4d' : V[(i * 3) % 4]); }
    farol(m, C, 2.5, g + 4.6, 0.02); m.con(MAT.metal, () => C.caja(m, 1.35, 1.75, g + 1.0, g + 1.55, 0.02, 0.17, '#8b9094'));
    // Cuña de cancha que llega hasta la malla de la calle.
    const y0 = 0.2, q: P2[] = [p(17.95, 13.62), p(24.58, 12.74), p(24.58, 11.25), [236.25, -99.75]]; piso(q, y0 - 0.006, '#a39887', MAT.hormigon);
    const a: P2 = [240.62, -102.45], b: P2 = [236.3, -99.6], c: P2 = [235.75, -98.5], a1: P2 = [241.3, -101.45], b1: P2 = [237.15, -98.75], c1: P2 = [236.35, -97.95]; acera([a, b, c, c1, b1, a1], [a, a1, b1, c1], '#dcd8cc', MAT.baldosa, 0.98);
  }

  // ==== Explanada del portón y canal del centro de la calzada ====
  piso([[247.35, -111.3], [252.45, -107.62], [252.7, -107.15], [241.45, -101.35], [240.75, -102.55]], 0.15, '#a98a7c', MAT.adoquin, 0.94);
  {
    const E: P2[] = [[236.6, -96.8], [243, -100.3], [252, -105.1], [262, -110.9], [272, -116.4]];
    for (let i = 0; i + 1 < E.length; i++) { const [a, b] = [E[i], E[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], f = (q: P2, k: number): P2 => [q[0] + n[0] * k, q[1] + n[1] * k];
      piso([f(a, -0.28), f(b, -0.28), f(b, 0.28), f(a, 0.28)], 0.142, '#a8a194', MAT.hormigon); for (const k of [-0.3, 0.3]) piso([f(a, k - 0.022), f(b, k - 0.022), f(b, k + 0.022), f(a, k + 0.022)], 0.148, '#6f685d', MAT.hormigon);
      for (let s = 0.4; s < l; s += 0.62) { const c: P2 = [a[0] + ((b[0] - a[0]) * s) / l, a[1] + ((b[1] - a[1]) * s) / l], w: P2 = [((b[0] - a[0]) / l) * 0.012, ((b[1] - a[1]) / l) * 0.012], g = (k: number, e: number): V3 => { const q = f(c, k); return [q[0] + w[0] * e, suelo(...q) + 0.149, q[1] + w[1] * e]; }; m.con(MAT.hormigon, () => m.quad(g(-0.27, -1), g(0.27, -1), g(0.27, 1), g(-0.27, 1), '#7b7468', ARRIBA)); } }
    // Tapa de registro redonda, con su recibido de cemento.
    const [x, z] = [275.6, -118.6], disco = (r: number, y: number, c: string, mat: number) => m.con(mat, () => { for (let i = 0; i < 20; i++) { const f = (k: number): V3 => { const t = (k * 6.2832) / 20, X = x + Math.cos(t) * r, Z = z + Math.sin(t) * r; return [X, suelo(X, Z) + y, Z]; }; m.tri([x, suelo(x, z) + y, z], f(i), f(i + 1), c, ARRIBA); } }); disco(0.52, 0.142, '#b3aca0', MAT.hormigon); disco(0.33, 0.149, '#54524f', MAT.metal);
  }
  // Acera de hormigón al pie del hastial y de las tapias de las escuelas.
  // Rebaje: el extremo de la acera baja hasta la calzada en vez de acabar en esquina.
  const rebaje = (a: P2, c: P2, l: number) => { const L = Math.hypot(c[0] - a[0], c[1] - a[1]), b: P2 = [c[0] + ((c[0] - a[0]) / L) * 0.145, c[1] + ((c[1] - a[1]) / L) * 0.145], n: P2 = [((c[1] - a[1]) / L) * l, (-(c[0] - a[0]) / L) * l], v = (q: P2, k: number, e: number): V3 => { const x = q[0] + n[0] * k, z = q[1] + n[1] * k; return [x, suelo(x, z) + e, z]; }, C = '#b7b2a7';
    m.con(MAT.hormigon, () => { m.quad(v(a, 0, 0.225), v(b, 0, 0.243), v(b, 1, 0.153), v(a, 1, 0.153), C, ARRIBA); for (const [q, r] of [[a, b], [b, a]]) m.quad(v(q, 0, 0.1), v(q, 0, q === b ? 0.243 : 0.225), v(q, 1, 0.153), v(q, 1, 0.1), C, [q[0] - r[0], 0, q[1] - r[1]]); }); };
  acera([[252.95, -107.3], [265.2, -114.35], [271.85, -119.1], [272.36, -118.15], [265.65, -113.35], [253.4, -106.45]], [[253.4, -106.45], [265.65, -113.35], [272.36, -118.15]], '#b7b2a7', MAT.hormigon);
  rebaje([252.95, -107.3], [253.4, -106.45], -0.8); rebaje([271.85, -119.1], [272.36, -118.15], 0.8);
  acera([[275.3, -121.2], [279.9, -123.75], [280.35, -122.85], [275.8, -120.25]], [[275.8, -120.25], [280.35, -122.85]], '#b7b2a7', MAT.hormigon); rebaje([275.3, -121.2], [275.8, -120.25], -0.8); rebaje([279.9, -123.75], [280.35, -122.85], 0.8);

  // ==== Cierre del patio de las escuelas ====
  const BL = '#e6e4dc', CAP: [number, number, string, number] = [0.03, 0.06, '#d9d6cc', MAT.enfoscado];
  muro([265.35, -115.25], [271.75, -119.25], [1.75, 1.8], { c: BL, marco: 3, g: 0.22, cap: CAP }); muro([271.75, -119.25], [272.1, -119.45], [1.98, 1.98], { c: BL, g: 0.36, cap: CAP });
  muro([275.2, -121.25], [275.55, -121.45], [2.0, 2.0], { c: '#e2dac6', g: 0.36, cap: CAP }); muro([275.55, -121.45], [282.55, -125.5], [1.95, 1.95], { c: '#e2dac6', marco: 3, g: 0.22 });
  // El cierre de la pista es de malla con postes blancos: va en las tapias de pueblo.json.
  { // Letras azules en el murete, junto al pabellón.
    const P = cara([265.44, -115.16], [271.8, -119.14]), g = suelo(267.3, -116.3); letras(m, P, g, 0.5, 1.9, 0.55, 1.45, 3, '#5a6fae', '#c9cfe2', 31); forma(m, P, g, [[2.2, 0.8], [2.9, 0.85], [2.86, 0.98], [2.25, 0.93]], 0.02, '#5a6fae'); }
  { // Verja de dos hojas, con su zuncho de hormigón al pie.
    const a: P2 = [272.12, -119.46], b: P2 = [275.18, -121.24], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], f = (s: number): P2 => [a[0] + u[0] * s, a[1] + u[1] * s], H = '#4b4640';
    muro(a, b, [0.17, 0.17], { c: '#b5b0a5', mat: MAT.hormigon, g: 0.25, choca: false }); segs.push([...a, ...b]);
    m.con(MAT.metal, () => { const n = Math.round(L / 0.125); for (let i = 0; i <= n; i++) { const s = (L * i) / n, [x, z] = f(s), g = suelo(x, z), gordo = i === 0 || i === n || Math.abs(i - n / 2) < 0.6; prisma(m, x, z, ...u, gordo ? 0.05 : 0.02, gordo ? 0.05 : 0.02, g + 0.2, g + 1.55, H); }
      for (const h of [0.28, 1.42]) { const [x0, z0] = f(0), [x1, z1] = f(L); tubo(m, [x0, suelo(x0, z0) + h, z0], [x1, suelo(x1, z1) + h, z1], 0.02, H); } });
  }
  // Fachada de las escuelas: aire de patio, pista roja, rayas y canastas.
  {
    const R = '#a8625a', p: P2[] = [[262.55, -150.4], [254.1, -139.2], [253.8, -136.2], [257.5, -135.2], [262.6, -129], [263.0, -124.4], [268.1, -120.1], [271.95, -119.75], [275.25, -121.65], [282.2, -125.75], [282.1, -127.3], [263.25, -152.9]];
    piso(p, 0.1, R, MAT.hormigon, 0, 1.25); piso([[265.0, -115.35], [271.7, -119.55], [268.1, -120.1], [263.0, -124.4], [260.6, -121.4], [259.65, -119.7]], 0.08, '#8f897e', MAT.hormigon, 0, 1.25);
    const A: P2 = [257.2, -139.3], B: P2 = [273.8, -125.2], L = Math.hypot(B[0] - A[0], B[1] - A[1]), e: P2 = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], raya = (q: P2[]) => { for (let i = 0; i + 1 < q.length; i++) { const [a, b] = [q[i], q[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P2 = [(-(b[1] - a[1]) / l) * 0.028, ((b[0] - a[0]) / l) * 0.028]; piso([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], 0.108, '#e2d3cd', MAT.enfoscado, 0, 1.25); } };
    for (const [c, k, r] of [[A, 1, 6.6], [B, -1, 5.3]] as [P2, number, number][]) { const t0 = Math.atan2(e[1] * k, e[0] * k), F = (t: number, q: number): P2 => [c[0] + Math.cos(t0 + t) * q, c[1] + Math.sin(t0 + t) * q], G = (s: number, w: number): P2 => [c[0] + e[0] * k * s - e[1] * w, c[1] + e[1] * k * s + e[0] * w];
      const arco = Array.from({ length: 21 }, (_, i) => F((i / 20 - 0.5) * (k > 0 ? 2.5 : 3.0), r)); raya(arco); raya([G(-0.6, -1.8), G(3.9, -1.8), G(3.9, 1.8), G(-0.6, 1.8)]); raya(Array.from({ length: 13 }, (_, i): P2 => { const t = (i / 12 - 0.5) * Math.PI, q = G(3.9 + Math.cos(t) * 1.8, Math.sin(t) * 1.8); return q; }));
      // Canasta: poste verde inclinado, tablero claro y aro.
      const [x, z] = G(-1.3, 0), g = suelo(x, z) + 0.1, v = (s: number, y: number, w: number): V3 => { const q = G(-1.3 + s, w); return [q[0], g + y, q[1]]; }, VE = '#3f7a4e';
      m.con(MAT.metal, () => { tubo(m, v(0, -0.2, 0), v(0, 2.7, 0), 0.075, VE); tubo(m, v(0, 2.65, 0), v(1.05, 3.05, 0), 0.05, VE); tubo(m, v(0, 1.9, 0), v(0.95, 2.95, 0), 0.03, VE); tubo(m, v(1.1, 2.75, 0), v(1.1, 3.8, 0), 0.03, VE); for (let i = 0; i < 12; i++) { const f = (j: number) => v(1.45 + Math.cos((j * 6.2832) / 12) * 0.225, 3.05, Math.sin((j * 6.2832) / 12) * 0.225); tubo(m, f(i), f(i + 1), 0.011, '#c8562f'); } tubo(m, v(1.15, 3.05, 0), v(1.24, 3.05, 0), 0.02, '#c8562f'); });
      m.con(MAT.plastico, () => { const q = v(1.16, 0, 0), a = Math.hypot(e[0], e[1]); prisma(m, q[0], q[2], -e[1] / a, e[0] / a, 1.8, 0.04, g + 2.9, g + 3.95, '#d9dcd9'); });
      segs.push([x - 0.1, z, x + 0.1, z], [x, z - 0.1, x, z + 0.1]); }
    // Juego infantil: torre roja con tejadillo azul, tobogán y vallita alrededor.
    { const [x, z] = [265.1, -120.9], g = suelo(x, z) + 0.08, ux = 0.77, uz = 0.64, f = (s: number, t: number, y: number): V3 => [x + ux * s - uz * t, g + y, z + uz * s + ux * t], RJ = '#c2402f', AZ = '#2f63a8';
      m.con(MAT.madera, () => { for (const s of [-0.5, 0.5]) for (const t of [-0.5, 0.5]) tubo(m, f(s, t, -0.2), f(s, t, 2.3), 0.05, RJ); });
      m.con(MAT.plastico, () => { const c = f(0, 0, 0); prisma(m, c[0], c[2], ux, uz, 1.05, 1.05, g + 1.0, g + 1.08, '#8a7a5a'); for (const t of [-0.52, 0.52]) { const q = f(0, t, 0); prisma(m, q[0], q[2], ux, uz, 0.95, 0.04, g + 1.15, g + 1.75, AZ); }
        for (const [a, b] of [[[-0.7, -0.7], [0.7, -0.7]], [[0.7, -0.7], [0.7, 0.7]], [[0.7, 0.7], [-0.7, 0.7]], [[-0.7, 0.7], [-0.7, -0.7]]]) m.tri(f(a[0], a[1], 2.3), f(b[0], b[1], 2.3), f(0, 0, 2.95), AZ, [0, 1, 0]);
        for (const t of [-0.24, 0.24]) tubo(m, f(0.5, t, 1.2), f(2.2, t, 0.35), 0.03, RJ); m.quad(f(0.5, -0.22, 1.08), f(0.5, 0.22, 1.08), f(2.2, 0.22, 0.24), f(2.2, -0.22, 0.24), '#d9b23a', ARRIBA); for (const t of [-0.26, 0.26]) tubo(m, f(-0.84, t, -0.05), f(-0.5, t, 1.15), 0.025, '#d9b23a'); for (let i = 0; i < 4; i++) tubo(m, f(-0.52 - 0.08 * (3 - i), -0.24, 0.25 + i * 0.25), f(-0.52 - 0.08 * (3 - i), 0.24, 0.25 + i * 0.25), 0.02, '#d9b23a'); });
      const V: P2[] = [[260.9, -121.6], [263.1, -124.2], [267.7, -120.25], [265.3, -117.7]]; m.con(MAT.madera, () => { for (let i = 0; i < 4; i++) { const a = V[i], b = V[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 1.5); if (i === 2) continue; for (let k = 0; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, z = a[1] + ((b[1] - a[1]) * k) / n; poste(m, x, z, suelo(x, z), suelo(x, z) + 0.85, 0.08, '#7b6a58'); } for (const h of [0.45, 0.78]) tubo(m, [a[0], suelo(...a) + h, a[1]], [b[0], suelo(...b) + h, b[1]], 0.035, '#7b6a58'); segs.push([...a, ...b]); } });
      segs.push([x - 0.6, z - 0.6, x + 0.6, z + 0.6], [x - 0.6, z + 0.6, x + 0.6, z - 0.6]); }
  }

  // ==== Tapia larga del lado sur ====
  {
    const V: P2[] = [[236.3, -92.9], [244.7, -98.3], [254, -103.45], [279.6, -117.85], [282.4, -119.45]], B = '#a3967f';
    // Primer tramo: fábrica vieja de ladrillo y yeso, con albardilla de teja.
    muro(V[0], V[1], [3.0, 3.05], { c: '#b0997c', marco: 3, g: 0.34, cap: [0.1, 0.1, '#a5684c', MAT.barro] });
    { const P = cara([244.7 - 0.093, -98.3 - 0.143], [236.3 - 0.093, -92.9 - 0.143]), g = suelo(240.5, -95.6), K = { m, mm: m, P, g, s: (u: number) => u, c: { cortes: [] } } as unknown as Kit; saltado(K, [[2.2, 1.7, 1.7, 0.9, 0.5], [5.6, 1.7, 1.9, 1.0, 0.45], [8.2, 1.9, 1.5, 0.8, 0.5], [4.0, 2.3, 1.6, 0.5, 0.5]], '#a8806a', 8, 0.05); saltado(K, [[3.8, 1.2, 2.0, 0.7, 0.6], [7.4, 1.0, 2.0, 0.6, 0.6]], '#8f8069', 2, 0.05);
      m.con(MAT.barro, () => { for (let s = 0.1; s < P.L; s += 0.23) { const e = P.en(s, 0, -0.17), t = suelo(e[0], e[2]) + 3.05 - (0.05 * s) / P.L, a = P.en(s, t + 0.13, 0.1), b = P.en(s, t + 0.17, -0.42); tubo(m, a, b, 0.055, matizHex('#a86a4d', azar('tj' + s))); } }); }
    // El resto, de bloque revocado con machones cada cuatro metros.
    for (const [a, b, h] of [[V[1], V[2], 2.95], [V[2], V[3], 2.95], [V[3], V[4], 3.35]] as [P2, P2, number][]) {
      const q = muro(a, b, [h, h], { c: B, marco: 3, g: 0.22, cap: [0.015, 0.04, '#a69a83', MAT.hormigon] }), n = Math.max(1, Math.round(q.L / 4.1));
      // Hiladas de bloque menudo que se adivinan bajo el revoco.
      m.con(MAT.enfoscado, () => { const F = 0.116, t = (s: number, e: number): V3 => { const c = q.p(s, -F); return [c[0], suelo(...c) + e, c[1]]; }, hacia: V3 = [q.u[1], 0, -q.u[0]], T = Math.ceil(q.L / 2); for (let e = 1.1, j = 0; e < h - 0.1; e += 0.2, j++) { for (let i = 0; i < T; i++) { const s0 = (q.L * i) / T, s1 = (q.L * (i + 1)) / T; m.quad(t(s0, e), t(s1, e), t(s1, e + 0.011), t(s0, e + 0.011), '#968a74', hacia); } if (e + 0.2 < h - 0.1) for (let s = 0.3 + (j % 2) * 0.2; s < q.L - 0.2; s += 0.4) m.quad(t(s, e), t(s + 0.01, e), t(s + 0.01, e + 0.2), t(s, e + 0.2), '#988c76', hacia); } });
      for (let i = 0; i <= n; i++) { const c = q.p(Math.min(q.L - 0.17, Math.max(0.17, (q.L * i) / n)), 0), g = suelo(...c); m.con(MAT.enfoscado, () => prisma(m, ...c, ...q.u, 0.34, 0.34, g - 0.4, g + h + 0.1, i % 3 === 1 ? '#c4baa6' : i % 3 ? '#ab9480' : '#b5a993')); }
    }
    // Zócalo de cemento: corrido, con el canto de arriba roto y comido hacia el muro.
    const pie = [V[0], V[1], V[2], V[3], V[4]]; for (let i = 0; i + 1 < pie.length; i++) { const a = pie[i], b = pie[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: P2 = [u[1], -u[0]], N = Math.ceil(l / 0.28);
      const alto = (k: number) => 0.9 + 0.13 * Math.sin((i * 9 + k) * 0.31) * Math.sin((i * 9 + k) * 0.083 + 1) + (azar('zc' + i + '.' + k) - 0.5) * 0.07, v = (k: number, f: number, e: number): V3 => { const s = (l * k) / N, x = a[0] + u[0] * s + n[0] * f, z = a[1] + u[1] * s + n[1] * f; return [x, suelo(x, z) + e, z]; };
      m.con(MAT.hormigon, () => { for (let k = 0; k < N; k++) { const h0 = alto(k), h1 = alto(k + 1), c = matizHex('#93886f', 0.5 + 0.3 * Math.sin(k * 0.4 + i)); m.quad(v(k, 0.31, -0.4), v(k + 1, 0.31, -0.4), v(k + 1, 0.31, h1 - 0.05), v(k, 0.31, h0 - 0.05), c, [n[0], 0, n[1]]); m.quad(v(k, 0.31, h0 - 0.05), v(k + 1, 0.31, h1 - 0.05), v(k + 1, 0.1, h1 + 0.05), v(k, 0.1, h0 + 0.05), '#b9ae97', [n[0] * 0.5, 1, n[1] * 0.5]); }
        for (const k of [0, N]) m.quad(v(k, 0.1, -0.4), v(k, 0.31, -0.4), v(k, 0.31, alto(k) - 0.05), v(k, 0.1, alto(k) + 0.05), '#93886f', [u[0] * (k ? 1 : -1), 0, u[1] * (k ? 1 : -1)]); });
      // Cascote y mortero suelto, menudo, embebido en el canto.
      if (i < 3) m.con(MAT.piedra, () => { for (let c = 0; c < l * 22; c++) { const r = (e: number) => azar('ct' + i + '.' + c + '.' + e), t = 0.1 + r(1) * (l - 0.2), h = alto((t / l) * N), f = 0.15 + r(2) * 0.13, w = 0.018 + r(3) * 0.034, X = a[0] + u[0] * t + n[0] * f, Z = a[1] + u[1] * t + n[1] * f, y = suelo(X, Z) + h + 0.05 - (f - 0.1) * 0.48; prisma(m, X, Z, Math.cos(r(4) * 3), Math.sin(r(4) * 3), w * 1.5, w, y - 0.05, y + 0.012 + r(5) * 0.03, matizHex(c % 4 ? '#8f8570' : '#a39985', r(6))); } });
      // Verdín al pie: una mancha baja y desigual, sin hojas sueltas.
      m.con(MAT.tierra, () => { const w = (k: number) => 0.36 + 0.07 * Math.abs(Math.sin(k * 0.23 + i)) + azar('vd' + i + '.' + k) * 0.05; for (let k = 0; k < N; k++) m.quad(v(k, 0.3, 0.152), v(k + 1, 0.3, 0.152), v(k + 1, w(k + 1), 0.147), v(k, w(k), 0.147), '#a39f84', ARRIBA); }); }
    const p1 = posteMadera(256.2, -105.5, 7.4), p2 = posteMadera(276.3, -116.8, 7.4), cruce: V3 = [297, suelo(297, -133.1) + 7.45, -133.1], casa: V3 = [236.3, suelo(236.3, -92.8) + 4.7, -92.62];
    cable(casa, p1, 0.55); cable(p1, p2, 0.35); cable(p2, cruce, 0.4); cable(p1, [252.95, suelo(252.8, -107.4) + 4.05, -107.35], 0.12, 0.012, 1);
  }

  // ==== Poniente: acera y contenedor delante de la nave de piedra, y chapa azul del costado de la casa ====
  acera([[219.35, -75.4], [224.1, -80.35], [220.6, -82.1], [215.95, -79.5], [215.55, -77.75], [215.95, -77.75]], [[224.1, -80.35], [220.6, -82.1], [215.95, -79.5], [215.55, -77.75]], '#d6d1c5', MAT.baldosa, 0.76);
  acera([[226.2, -82.45], [235.95, -92.55], [235.1, -93.35], [225.3, -83.2]], [[226.2, -82.45], [225.3, -83.2], [235.1, -93.35], [235.95, -92.55]], '#c9c4b8', MAT.baldosa, 0.76);
  contenedor(228.35, -85.75, 0.6924, -0.7215);
  { const P = cara([219.25, -75.13], [215.86, -77.67]), g = Math.max(suelo(217, -77.2), suelo(219, -75.9)), Z = '#4b9fc2'; const f = P.nx * 1 + P.nz * -1 > 0 ? 1 : -1; if (f < 0) { P.nx = -P.nx; P.nz = -P.nz; }
    m.con(MAT.metal, () => { P.caja(m, 0.05, P.L - 0.05, g + 0.24, g + 2.62, 0.01, 0.06, Z); for (let s = 0.15; s < P.L - 0.1; s += 0.2) P.caja(m, s, s + 0.03, g + 0.3, g + 2.56, 0.06, 0.075, '#3f8fb2', false); for (const s of [0.05, P.L / 2 - 0.03, P.L - 0.11]) P.caja(m, s, s + 0.06, g + 0.24, g + 2.66, 0.06, 0.09, '#3a83a6'); P.caja(m, 0.05, P.L - 0.05, g + 2.6, g + 2.68, 0.0, 0.09, '#3a83a6'); }); }

  // ==== Levante: acera de cemento junto a la tapia de ladrillo, postes y su tendido ====
  {
    const T: P2[] = [[302.6, -133.35], [313.2, -140.1], [323.6, -147.1], [334.4, -154.95], [349.2, -163.3], [359.9, -167.9]], f = (i: number, k: number): P2 => { const a = T[Math.max(0, i - 1)], b = T[Math.min(T.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [T[i][0] - ((b[1] - a[1]) / l) * k, T[i][1] + ((b[0] - a[0]) / l) * k]; };
    const al = T.map((_, i) => f(i, 0.12)), fu = T.map((_, i) => f(i, 1.3)); acera([...al, ...fu.slice().reverse()], fu, '#aca69a', MAT.hormigon);
    // Machones y mechinales de la tapia.
    for (let i = 0; i + 1 < T.length; i++) { const a = f(i, 0), b = f(i + 1, 0), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 4); for (let k = 0; k < n; k++) { const x = a[0] + ((b[0] - a[0]) * (k + 0.5)) / n, z = a[1] + ((b[1] - a[1]) * (k + 0.5)) / n; hierba([x - 0.6, z + 0.15], [x + 0.6, z + 0.9], 0.1, 18, 700 + i * 13 + k, 0.06); } }
    posteMadera(399.6, -169.35, 7.4); const q1 = posteMadera(335.6, -154.55, 7.6), c: V3 = [297, suelo(297, -133.1) + 7.45, -133.1]; cable(c, q1, 0.6);
  }
}
