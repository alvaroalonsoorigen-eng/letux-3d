/** Fachadas de la avenida de Artal rehechas con Street View (enero de 2025) y la foto de fachada del Catastro.
 *  u es la distancia a la esquina izquierda vista desde la calle, en metros. El orden y el color de los huecos están vistos; alturas y fondos son estimados. */
import { Color } from 'three';
import { portonR, puertaR, reja, ventanaR, type Hueco } from '../carpinteria';
import { type Malla, MAT, matiz, type V3 } from '../malla';
import { azar } from '../../datos';
import type { Kit } from './detalle';
import { choca, metida, pano } from './fuera';

const NEGRO = '#1f1e20', PIEDRA = '#a79468', TEJA = '#8a4f42';
type Medidas = [number, number, number, number]; // izquierda, derecha, abajo, arriba

/** Paño con aparejo que respeta los huecos ya abiertos. */
function cubre(k: Kit, l: number, r: number, y0: number, y1: number, tipo: number, c: string, d = 0.02) {
  const H = k.c.cortes.map((h) => ({ l: k.P.L - h.b, r: k.P.L - h.a, y0: h.y0 - k.g, y1: h.y1 - k.g })).filter((h) => h.r > l && h.l < r);
  const X = [l, r, ...H.flatMap((h) => [h.l, h.r])].filter((x) => x >= l && x <= r).sort((a, b) => a - b);
  for (let i = 0; i + 1 < X.length; i++) {
    const a = X[i], b = X[i + 1], m = (a + b) / 2; if (b - a < 0.005) continue;
    let y = y0; for (const h of H.filter((q) => m > q.l && m < q.r).sort((p, q) => p.y0 - q.y0)) { if (Math.min(h.y0, y1) > y + 0.005) k.aparejo(a, b, y, Math.min(h.y0, y1), tipo, c, d); y = Math.max(y, h.y1); }
    if (y1 > y + 0.005) k.aparejo(a, b, y, y1, tipo, c, d);
  }
}
/** Cerco alrededor de un hueco; con `pie`, llega al suelo y no pasa por debajo. */
function orla(k: Kit, [l, r, y0, y1]: Medidas, w: number, tipo: number, c: string, pie = false, d = 0.03) {
  const b = pie ? -0.4 : y0 - w; k.aparejo(l - w, l, b, y1 + w, tipo, c, d); k.aparejo(r, r + w, b, y1 + w, tipo, c, d); k.aparejo(l, r, y1, y1 + w, tipo, c, d); if (!pie) k.aparejo(l, r, b, y0, tipo, c, d);
}
/** Portal hundido: costados, techo y suelo. Devuelve la pared del fondo para poner en ella puerta o ventana. */
export function hondo(k: Kit, [l, r, y0, y1]: Medidas, F: number, o: { c: string; tipo: number; techo: string; suelo: string; fondo?: Medidas[] }) {
  const { P, mm } = k, g = k.g, e = (u: number, y: number, d: number): V3 => P.en(k.s(u), g + y, d), Q = metida(P, -F);
  k.c.cortes.push({ a: k.s(r), b: k.s(l), y0: g + y0, y1: g + y1 });
  pano(mm, P, [l, 0], [l, -F], g + y0, g + y1, g + y1, o.tipo, o.c, [1, 0]); pano(mm, P, [r, 0], [r, -F], g + y0, g + y1, g + y1, o.tipo, o.c, [-1, 0]);
  mm.con(MAT.madera, () => mm.quad(e(l, y1, 0), e(r, y1, 0), e(r, y1, -F), e(l, y1, -F), o.techo, [0, -1, 0])); mm.con(MAT.baldosa, () => mm.quad(e(l, y0, 0), e(r, y0, 0), e(r, y0, -F), e(l, y0, -F), o.suelo, [0, 1, 0]));
  // Fondo a tiras, dejando libres los huecos que lleva.
  const p = (x: number, z: number, i: number, s: number) => { if (z - x > 0.005 && s - i > 0.005) pano(mm, P, [x, -F], [z, -F], g + i, g + s, g + s, o.tipo, o.c, [0, 1]); };
  let u = l; for (const [a, b, h0, h1] of o.fondo ?? []) { p(u, a, y0, y1); p(a, b, y0, h0); p(a, b, h1, y1); u = b; } p(u, r, y0, y1);
  return { Q, h: ([a, b, h0, h1]: Medidas): Hueco => ({ a: k.s(b), b: k.s(a), y0: g + h0, y1: g + h1 }) };
}
/** Peldaños delante de un portal, con la contrahuella de azulejo. */
function peldanos(k: Kit, l: number, r: number, alto: number, n: number, fuera: number, c = TEJA) {
  const h = alto / n, w = fuera / n;
  for (let i = 0; i < n; i++) {
    const d = fuera - w * i; k.caja(l, r, i ? h * i : -0.5, h * (i + 1), -0.05, d, c, MAT.baldosa, k.mm);
    k.m.con(MAT.plastico, () => { const q = Math.round((r - l) / 0.16), v = (r - l) / q; for (let j = 0; j < q; j++) k.P.plano(k.m, k.s(l + v * (j + 1) - 0.006), k.s(l + v * j + 0.006), k.g + h * i + 0.02, k.g + h * (i + 1) - 0.03, d + 0.005, j % 2 ? '#cbbfa8' : '#7d8794'); });
  }
}
/** Pintura o revoco saltado: recorte irregular de un campo de ruido, más denso en el centro de cada zona [x, y, rx, ry, cantidad de 0 a 1] y a jirones en el borde.
 *  `tipo` pone debajo un aparejo (8, ladrillo). No pisa los huecos. */
export function saltado(k: Kit, zonas: [number, number, number, number, number][], c: string, tipo = 0, E = 0.045) {
  const { mm, m, P, g } = k, memo = new Map<number, number>(), S = zonas[0][0] * 97;
  const H = k.c.cortes.map((h) => [P.L - h.b - 0.04, P.L - h.a + 0.04, h.y0 - g - 0.08, h.y1 - g + 0.04]);
  const al = (x: number, y: number) => { const n = x * 4099 + y; let v = memo.get(n); if (v === undefined) memo.set(n, (v = azar(n + S))); return v; };
  const ru = (x: number, y: number) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, i = u * u * (3 - 2 * u), j = v * v * (3 - 2 * v); return (al(a, b) * (1 - i) + al(a + 1, b) * i) * (1 - j) + (al(a, b + 1) * (1 - i) + al(a + 1, b + 1) * i) * j; };
  // Positivo donde falta la pintura. Las manchas salen algo más altas que anchas, como en la foto.
  const F = (x: number, y: number) => { let q = -1; for (const [a, b, rx, ry, n] of zonas) q = Math.max(q, n * (1 - Math.hypot((x - a) / rx, (y - b) / ry))); if (q <= 0 || H.some(([l, r, d, t]) => x > l && x < r && y > d && y < t)) return -0.2; return 0.5 * ru(x * 4.5, y * 3.4) + 0.32 * ru(x * 11 + 40, y * 8 + 9) + 0.18 * ru(x * 25 + 80, y * 20 + 30) - 0.7 + 0.42 * q; };
  const pinta = (q: [number, number][]) => { const e = q.map(([a, b]): V3 => P.en(k.s(a), g + b, 0.005)), M = tipo ? mm : m; for (let i = 1; i + 1 < e.length; i++) M.tri(e[0], e[i], e[i + 1], c, [P.nx, 0, P.nz]); };
  const x0 = Math.max(0.03, Math.min(...zonas.map((z) => z[0] - z[2]))), x1 = Math.min(P.L - 0.03, Math.max(...zonas.map((z) => z[0] + z[2]))), y0 = Math.min(...zonas.map((z) => z[1] - z[3])), y1 = Math.max(...zonas.map((z) => z[1] + z[3]));
  const nx = Math.floor((x1 - x0) / E), ny = Math.ceil((y1 - y0) / E), V = Array.from({ length: ny + 1 }, (_, b) => Array.from({ length: nx + 1 }, (_, a) => F(x0 + a * E, y0 + b * E)));
  const todo = () => { for (let b = 0; b < ny; b++) for (let a = 0, ini = -1; a <= nx; a++) {
    const v = a < nx ? [V[b][a], V[b][a + 1], V[b + 1][a + 1], V[b + 1][a]] : [-1, -1, -1, -1], llena = v.every((q) => q > 0), X = x0 + a * E, Y = y0 + b * E;
    if (llena) { if (ini < 0) ini = X; continue; }
    if (ini >= 0) { pinta([[ini, Y], [X, Y], [X, Y + E], [ini, Y + E]]); ini = -1; }
    if (v.every((q) => q <= 0)) continue;
    const C: [number, number][] = [[X, Y], [X + E, Y], [X + E, Y + E], [X, Y + E]], q: [number, number][] = [];
    for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; if (v[i] > 0) q.push(C[i]); if (v[i] > 0 !== v[n] > 0) { const t = v[i] / (v[i] - v[n]); q.push([C[i][0] + (C[n][0] - C[i][0]) * t, C[i][1] + (C[n][1] - C[i][1]) * t]); } }
    pinta(q);
  } };
  if (tipo) { mm.marco = { ox: P.x, oz: P.z, ux: P.ux, uz: P.uz, tipo, L: P.L, g }; todo(); mm.marco = null; } else m.con(MAT.enfoscado, todo);
}
const cortina = (k: Kit, l: number, r: number, y0: number, y1: number, d: number, a: string, b: string) => k.m.con(MAT.tela, () => { const n = Math.round((r - l) / 0.07), w = (r - l) / n; for (let i = 0; i < n; i++) k.P.caja(k.m, k.s(l + w * (i + 1)), k.s(l + w * i), k.g + y0, k.g + y1, d + (i % 2) * 0.02, d + 0.02 + (i % 2) * 0.02, i % 2 ? a : b); });
const persianas = (k: Kit, v: [number, number, number, number, number][], c: string, carp: string, o: Parameters<Kit['ventana']>[4] = {}) => { for (const [l, r, y0, y1, baja] of v) k.ventana(l, r, y0, y1, { persiana: c, baja, carp, ...o }); };

/** Artal 8: portal abierto con techo de madera, escalera y dos cancelas bajas de forja; cerco y zócalo grises. */
function artal8(k: Kit) {
  const GRIS = '#85868a', t: Medidas = [5.2, 7.35, 0.12, 2.75], F = 1.7;
  k.ventana(2.15, 4.1, 1.35, 2.35, { reja: NEGRO, carp: '#2f3033', prof: 0.2, metal: true });
  persianas(k, [[1.95, 3.3, 3.75, 4.95, 0.97], [5.3, 6.5, 3.75, 5.1, 0.97]], '#4a4c50', '#2f3033', { metal: true, alfeizar: '#a9a69e' });
  hondo(k, t, F, { c: '#cfcbc2', tipo: 3, techo: '#a8713c', suelo: '#c2a45e' });
  orla(k, t, 0.28, 3, GRIS, true); k.caja(t[0], t[1], 2.75, 2.95, -0.02, 0.05, '#a8713c', MAT.madera);
  for (let i = 0; i < 4; i++) k.caja(6.3, t[1], 0.12, 0.12 + 0.18 * (i + 1), -F, -0.45 - 0.28 * i, '#c2a45e', MAT.baldosa, k.mm);
  k.caja(5.55, 6.15, 1.5, 1.95, -F, -F + 0.03, NEGRO, MAT.metal); k.caja(5.6, 6.1, 1.55, 1.9, -F + 0.03, -F + 0.035, '#6f7a5c', MAT.plastico);
  for (const [l, r] of [[t[0] + 0.03, 6.24], [6.3, t[1] - 0.03]]) { k.baranda(l, r, 0.16, 0, { c: NEGRO, alto: 1.2 }); k.caja(l, r, 0.18, 0.5, 0.03, 0.06, NEGRO, MAT.metal); for (let i = 0; i < 4; i++) k.aro(l + ((r - l) * (i + 0.5)) / 4, 0.72, 0.09, 0.075, 0.016, NEGRO, 8); }
  choca(k.P, [[t[0], 0.05], [t[1], 0.05]]);
  for (const u of [1.1, 3.4]) k.caja(u, u + 0.3, 0.25, 0.5, 0, 0.022, '#26272a', MAT.perforada);
}
/** Artal, esquina de la carnicería: enlucido beis con despiece arriba y laja tostada abajo, con el portón oscuro. */
function laja(k: Kit) {
  if (k.off === 0) portonR(k.mm, k.m, k.P, k.hueco(0.5, 3.2, 0.05, 2.35), new Color('#3a2a28'), true, new Color(PIEDRA), 3);
  const P0 = k.off; cubre(k, 0, k.P.L, -0.6, 3.0, 2, PIEDRA, 0.07); k.caja(P0, P0 + k.P.L, 2.98, 3.04, 0, 0.1, '#8d7c58', MAT.piedra);
}
function beis(k: Kit) {
  const v: Medidas = [2.75, 4.05, 0.95, 2.3], w: Medidas = [1.4, 2.4, 3.0, 4.0];
  persianas(k, [[...v, 0.5], [...w, 0.9], [4.7, 5.35, 3.15, 3.95, 0.9]], '#8b8176', '#3a3632', { alfeizar: '#cbbfa9' }); orla(k, v, 0.13, 3, '#d3c8b4'); orla(k, w, 0.13, 3, '#d3c8b4');
  for (const y of [1.55, 2.75]) k.caja(0, 2.6, y, y + 0.02, 0, 0.004, '#a99d88', MAT.enfoscado);
  k.caja(0.3, 0.85, 0.75, 1.3, 0, 0.03, '#7f8488', MAT.metal);
}
/** Casa blanca que sigue: zócalo de piedra y dos ventanas de contraventana oscura. */
function blanca(k: Kit) {
  const c = '#2b2a2c'; for (const [l, r, y0, y1] of [[1.2, 1.95, 1.25, 2.25], [2.55, 3.3, 3.0, 4.0]] as Medidas[]) { k.ventana(l, r, y0, y1, { carp: c }); for (const [a, b] of [[l, (l + r) / 2 - 0.01], [(l + r) / 2 + 0.01, r]]) k.caja(a, b, y0, y1, -0.02, 0.03, c, MAT.madera); }
}
/** Artal 22: blanco muy desconchado, puerta con cortina de rayas metida en su jamba. */
function artal22(k: Kit) {
  const p: Medidas = [0.22, 1.3, 0.08, 2.2]; hondo(k, p, 0.5, { c: '#dcd9d0', tipo: 3, techo: '#dcd9d0', suelo: '#a39c90' }); cortina(k, p[0] + 0.04, p[1] - 0.04, 0.12, 2.14, -0.4, '#5f6d78', '#c4bda9'); choca(k.P, [[p[0], -0.35], [p[1], -0.35]]);
  k.ventana(3.13, 4.33, 0.95, 2.3, { reja: NEGRO, carp: '#d5d5d0', alfeizar: '#a99f8c' }); persianas(k, [[0.5, 1.5, 3.4, 4.5, 0.97]], '#a8a8a3', '#d5d5d0', { alfeizar: '#b8ae9a' }); k.ventana(1.78, 2.36, 5.7, 6.35, { carp: '#8d8f8c' });
  saltado(k, [[0.85, 2.95, 1.15, 0.5, 1], [0.32, 4.0, 0.35, 1.0, 0.75], [1.0, 5.0, 1.1, 0.6, 0.6], [1.95, 3.7, 0.6, 0.9, 0.42], [2.6, 5.4, 2.7, 1.6, 0.34], [3.6, 3.2, 1.7, 1.0, 0.34], [3.5, 2.5, 0.9, 0.3, 0.5]], '#cdc5b5');
  k.mazo(0, k.P.L, 2.72, 3); k.cable([[0.12, 2.7], [0.2, 2.45], [0.14, 2.1]]);
}
/** Artal 26: ocre claro con puerta, balcón y ventana cercados de piedra irregular. */
function artal26(k: Kit) {
  const c = '#9c7a45', J = '#d8b877', p: Medidas = [1.42, 2.26, 0.2, 2.35], { h } = hondo(k, p, 0.4, { c: J, tipo: 3, techo: J, suelo: '#7d5a48' }); puertaR(k.mm, k.m, metida(k.P, -0.15), h(p), 1, new Color('#4a3228'), new Color(J), 3);
  orla(k, p, 0.24, 6, c, true); k.caja(p[0] - 0.1, p[1] + 0.1, -0.4, 0.2, 0, 0.16, '#7d5a48', MAT.baldosa, k.mm); choca(k.P, [[p[0], -0.1], [p[1], -0.1]]);
  const b: Medidas = [1.75, 2.65, 3.1, 5.05], v: Medidas = [1.8, 2.8, 5.75, 6.6]; persianas(k, [[...b, 0.98]], '#6a4c3c', '#4a3228'); persianas(k, [[...v, 0.95]], '#6a4c3c', '#4a3228', { alfeizar: c });
  orla(k, b, 0.24, 6, c); orla(k, v, 0.22, 6, c); k.baranda(1.52, 2.88, 3.1, 0.38, { losa: '#a99f8c', c: NEGRO, ornada: true });
  k.mazo(0, k.P.L, 2.8, 3); k.caja(0.35, 0.6, 2.9, 3.15, 0, 0.1, '#d9d7ce', MAT.plastico);
}
/** Artal 11, lado de la avenida: portal hondo con jambas de ladrillo, balcón encima y la pared crema. */
function artal11(k: Kit) {
  const LAD = '#9d5f42', f: Medidas = [0.6, 1.45, 0.12, 2.2], p: Medidas = [0.45, 1.6, 0.1, 2.85], { Q, h } = hondo(k, p, 1.2, { c: LAD, tipo: 8, techo: '#d9d0b8', suelo: '#8f8a80', fondo: [f] });
  puertaR(k.mm, k.m, Q, h(f), 2, new Color('#4d5358'), new Color(LAD), 5); choca(k.P, [[p[0], 0], [p[0], -1], [p[1], -1], [p[1], 0]]);
  k.aparejo(p[0] - 0.25, p[0], -0.4, 2.85, 8, LAD, 0.03); k.aparejo(p[1], p[1] + 0.25, -0.4, 2.85, 8, LAD, 0.03); k.caja(p[0] - 0.3, p[1] + 0.3, 2.85, 3.05, 0, 0.08, '#8b8d90', MAT.hormigon);
  for (const [l, r] of [[4.5, 5.15], [9.95, 10.55]]) k.ventana(l, r, 1.1, 2.15, { reja: NEGRO, carp: '#6b7780', alfeizar: '#a99f8c' });
  persianas(k, [[1.0, 1.98, 3.6, 5.6, 0.97]], '#6b5648', '#5a4a40'); k.baranda(0.45, 2.55, 3.6, 0.5, { losa: '#a99f8c', c: NEGRO });
  persianas(k, [[5.82, 6.94, 3.9, 4.95, 0.7], [7.36, 8.7, 3.9, 4.95, 0.7]], '#4d4a48', '#5a4a40', { alfeizar: '#a99f8c' }); k.mazo(0, k.P.L, 3.3, 2);
}
/** Artal 5: revoco basto tostado; la puerta, hundida entre jambas blancas. */
function artal5(k: Kit) {
  const J = '#dcd7ca', p: Medidas = [1.3, 2.35, 0.08, 2.15]; k.ventana(0.5, 1.3, 3.05, 3.75, { carp: '#6a5648', prof: 0.35 });
  const { Q, h } = hondo(k, p, 0.42, { c: J, tipo: 3, techo: J, suelo: '#8f8a80' }); puertaR(k.mm, k.m, metida(Q, 0.26), h(p), 1, new Color('#4a2e2c'), new Color(J), 4); choca(k.P, [[p[0], -0.2], [p[1], -0.2]]);
  orla(k, p, 0.24, 3, '#cbb88f', true, 0.012); cubre(k, 2.62, k.P.L, -0.4, 0.85, 3, '#9a8a72', 0.014); k.caja(2.85, 3.2, 1.25, 1.65, 0, 0.025, '#a79a7c', MAT.metal);
  k.cable([[0, 2.5], [1.6, 2.52], [2.9, 2.55], [2.92, 2.0]]); k.cable([[2.9, 2.55], [k.P.L, 2.62]]);
}
/** Artal 19: amarillo suave, con ventana y puerta al fondo de un portal ancho y tres peldaños. */
function artal19(k: Kit) {
  const am = '#d8bd62', v: Medidas = [0.75, 1.75, 1.35, 2.35], p: Medidas = [2.15, 3.15, 0.47, 2.5], { Q, h } = hondo(k, [0.4, 3.4, 0.45, 2.65], 0.9, { c: am, tipo: 3, techo: '#e4d8ac', suelo: TEJA, fondo: [v, p] }), q = h(v);
  ventanaR(k.mm, k.m, Q, q, { carp: '#d9d9d6', pared: new Color(am), alfeizar: '#c9b98a', sem: 2 }); reja(k.m, Q, q.a, q.b, q.y0, q.y1, 0.06, NEGRO); puertaR(k.mm, k.m, Q, h(p), 3, new Color('#5a4030'), new Color(am), 6, '#d5d0c4');
  peldanos(k, 0.4, 3.4, 0.45, 3, 0.55); choca(k.P, [[0.4, 0], [0.4, -0.8], [3.4, -0.8], [3.4, 0]]);
  k.ventana(4.9, 5.8, 1.15, 2.35, { reja: NEGRO, carp: '#d9d9d6', alfeizar: '#c9b98a' }); persianas(k, [[1.35, 2.5, 3.95, 5.15, 0.98], [4.6, 5.65, 3.95, 5.15, 0.98]], '#c9ced0', '#d9d9d6', { alfeizar: '#c9b98a' }); k.mazo(0, k.P.L, 3.35, 2);
}
/** Artal 21: ladrillo claro hasta el suelo y portal hundido con peldaños de azulejo. */
function artal21(k: Kit) {
  const c = '#d9be90', M = '#4a332a', p: Medidas = [4.1, 5.05, 0.47, 2.5], { Q, h } = hondo(k, [3.9, 5.2, 0.45, 2.65], 1.0, { c, tipo: 8, techo: '#d9cfb4', suelo: TEJA, fondo: [p] });
  puertaR(k.mm, k.m, Q, h(p), 0, new Color(M), new Color(c), 6); peldanos(k, 3.9, 5.2, 0.45, 3, 0.5); choca(k.P, [[3.9, 0], [3.9, -0.8], [5.2, -0.8], [5.2, 0]]);
  for (const [l, r] of [[1.4, 2.8], [5.95, 7.05]]) k.ventana(l, r, 1.15, 2.4, { reja: NEGRO, persiana: M, baja: 0.97, carp: M });
  persianas(k, [[1.4, 2.65, 3.95, 5.05, 0.98], [5.75, 6.9, 3.95, 5.05, 0.98]], M, M);
  // Dinteles de ladrillo puesto de canto.
  for (const [l, r, y] of [[3.8, 5.3, 2.65], [1.3, 2.9, 2.4], [5.85, 7.15, 2.4], [1.3, 2.75, 5.05], [5.65, 7.0, 5.05]]) k.mm.con(MAT.enfoscado, () => { const n = Math.round((r - l) / 0.085), w = (r - l) / n; k.P.plano(k.mm, k.s(r), k.s(l), k.g + y, k.g + y + 0.23, 0.004, '#a98f62'); for (let i = 0; i < n; i++) k.P.plano(k.mm, k.s(l + w * (i + 1) - 0.006), k.s(l + w * i + 0.006), k.g + y + 0.01, k.g + y + 0.22, 0.008, matiz('#dcc292', azar(i * 3.1 + y), 0.1)); });
  k.mazo(0, k.P.L, 3.3, 2);
}
/** Artal 34, nave baja: azul vivo, portón gris acristalado arriba, ventana corrida y celosía clara. */
function naveAzul(k: Kit) {
  const { m, P } = k, h = k.hueco(0.18, 2.6, 0.05, 2.6), D = 0.16, C = '#a9afb0', O = '#8d9496', CL = '#dfe2dc'; h.paso = true; k.mm.con(MAT.metal, () => P.plano(k.mm, h.a, h.b, h.y0, h.y1, -D, C));
  m.con(MAT.metal, () => { for (let i = 0; i <= 4; i++) { const s = h.a + ((h.b - h.a) * i) / 4; P.caja(m, Math.max(h.a, s - 0.03), Math.min(h.b, s + 0.03), h.y0, h.y1, -D, -D + 0.05, O); } for (const y of [0.9, 1.78, 2.5]) P.caja(m, h.a, h.b, k.g + y, k.g + y + 0.07, -D, -D + 0.05, O); });
  m.con(MAT.vidrio, () => P.plano(m, h.a + 0.05, h.b - 0.05, k.g + 1.88, k.g + 2.48, -D + 0.02, '#3b4348'));
  const cuadros = (l: number, r: number, y0: number, y1: number, nx: number, ny: number) => { k.ventana(l, r, y0, y1, { carp: CL, prof: 0.12, metal: true }); for (let i = 1; i < nx; i++) { const u = l + ((r - l) * i) / nx; k.caja(u - 0.02, u + 0.02, y0, y1, -0.06, -0.02, CL, MAT.metal); } for (let j = 1; j < ny; j++) { const y = y0 + ((y1 - y0) * j) / ny; k.caja(l, r, y - 0.02, y + 0.02, -0.06, -0.02, CL, MAT.metal); } };
  cuadros(2.95, 4.85, 1.25, 1.95, 6, 2); cuadros(6.95, 8.05, 1.2, 2.3, 4, 5);
}
/** Artal 29: portal con cancela baja y cercos azules. */
function artal29(k: Kit) {
  const az = '#6f93b8', S = '#d9a288', p: Medidas = [1.95, 3.1, 0.3, 2.65], f: Medidas = [2.1, 2.95, 0.32, 2.35], { Q, h } = hondo(k, p, 1.0, { c: S, tipo: 3, techo: '#d9cfc0', suelo: '#8a6a58', fondo: [f] });
  puertaR(k.mm, k.m, Q, h(f), 0, new Color('#4a3228'), new Color(S), 3); orla(k, p, 0.16, 3, az, true); k.caja(p[0], p[1], -0.4, 0.3, 0, 0.2, '#8f8a80', MAT.hormigon, k.mm); k.baranda(p[0] + 0.02, p[1] - 0.02, 0.32, 0, { c: NEGRO, alto: 1.1 }); choca(k.P, [[p[0], 0], [p[1], 0]]);
  const v: Medidas = [4.3, 5.85, 1.1, 2.35]; k.ventana(...v, { reja: NEGRO, carp: '#e6e4de' }); orla(k, v, 0.16, 3, az);
}
/** Artal 31: revoco basto pardo; puerta de madera de dos hojas en un cerco ancho de mármol rosa partido. */
function artal31(k: Kit) {
  const p: Medidas = [4.95, 5.9, 0.1, 2.15], ROSA = '#c39a92', PER = '#c9b0ac', CAR = '#cfc4c0', { Q, h } = hondo(k, p, 0.45, { c: ROSA, tipo: 6, techo: ROSA, suelo: '#8f8a80' }); puertaR(k.mm, k.m, metida(Q, 0.26), h(p), 1, new Color('#75513a'), new Color(ROSA), 7); choca(k.P, [[p[0], -0.2], [p[1], -0.2]]);
  k.ventana(2.05, 3.3, 0.75, 2.45, { reja: '#8f8f8b', persiana: PER, baja: 0.95, carp: CAR, alfeizar: '#a09a8e' }); persianas(k, [[1.95, 3.05, 3.2, 5.1, 0.97]], PER, CAR); k.baranda(1.5, 3.5, 3.2, 0.42, { losa: '#8f959a', c: '#6d7276' });
  persianas(k, [[4.7, 5.95, 3.95, 5.0, 0.8]], '#c9a99c', CAR, { alfeizar: '#a09a8e' }); cubre(k, 4.4, k.P.L, -0.4, 2.75, 6, ROSA, 0.03);
  k.caja(4.15, 4.42, 3.2, 3.5, 0, 0.11, '#d9d7ce', MAT.plastico); k.caja(3.8, 4.15, 1.45, 1.75, 0, 0.02, '#a39a80', MAT.metal); k.cable([[4.28, 3.2], [4.25, 2.9], [4.2, 2.4]]); k.mazo(0, k.P.L, 3.02, 2);
}
/** Artal 31 bis: imitación de piedra gris abajo, naranja apagado arriba; puerta verde entre jambas de ladrillo. */
function artal31bis(k: Kit) {
  const p: Medidas = [0.4, 1.2, 0.1, 2.15], LAD = '#8a4636'; k.puerta(p[0], p[1], p[3], 1, '#2f5a40', '#33664b', LAD, p[2]);
  k.ventana(3.65, 4.85, 1.0, 2.15, { reja: NEGRO, carp: '#6d6a66', alfeizar: '#8f8d88' }); cubre(k, 0, k.P.L, -0.5, 2.85, 6, '#a7abaa', 0.03); orla(k, p, 0.22, 8, LAD, true, 0.05);
  persianas(k, [[0.2, 1.35, 3.85, 4.9, 0.85]], '#d6d2c8', '#e2e0da', { alfeizar: '#b98a58' }); persianas(k, [[3.4, 4.4, 3.1, 5.0, 0.95]], '#d6d2c8', '#e2e0da'); k.baranda(3.2, 4.6, 3.1, 0.38, { losa: '#8f959a', c: '#55585c' });
  k.caja(1.7, 1.95, 1.45, 1.8, 0, 0.05, '#b9b29a', MAT.metal); k.mazo(0, k.P.L, 2.98, 2);
}
/** Artal 33: piedra a la vista abajo, enlucido tostado muy comido arriba y cercos de piedra. */
function artal33(k: Kit) {
  const c = '#b3a58c', a: Medidas = [3.1, 4.4, 3.4, 4.35], b: Medidas = [2.05, 2.8, 6.0, 6.8];
  k.ventana(2.05, 3.15, 0.95, 2.1, { reja: NEGRO, carp: '#5a4030', prof: 0.3 }); k.puerta(5.1, 5.82, 2.1, 1, '#5f4030'); cubre(k, 0, k.P.L, -0.5, 2.6, 2, '#b89d70', 0.03); k.caja(0, k.P.L, 2.6, 2.78, 0, 0.05, c, MAT.piedra);
  persianas(k, [[...a, 0.8]], '#9a6b40', '#7a5030'); orla(k, a, 0.26, 6, c); k.ventana(...b, { carp: '#7a5a40' }); orla(k, b, 0.24, 6, c);
  saltado(k, [[0.6, 3.1, 0.7, 0.45, 0.8], [5.4, 3.1, 0.95, 0.4, 0.8], [5.6, 5.2, 0.7, 0.6, 0.6]], '#b5a88c'); k.caja(4.55, 4.85, 1.35, 1.75, 0, 0.03, '#8f9a92', MAT.metal); k.mazo(0, k.P.L, 4.95, 2);
}
/** Artal 37, cocheras: portón de madera vieja a la izquierda y chapa ondulada marrón a la derecha; pilares con el pie gris. */
function artal37cocheras(k: Kit) {
  portonR(k.mm, k.m, k.P, k.hueco(0.38, 3.05, 0.05, 2.6), new Color('#4a2c22'), false, new Color('#e4e1d8'), 5);
  const h = k.hueco(3.85, 6.0, 0.05, 2.35), { m, P } = k, n = Math.round((h.b - h.a) / 0.11), w = (h.b - h.a) / n; h.paso = true; k.mm.con(MAT.metal, () => P.plano(k.mm, h.a, h.b, h.y0, h.y1, -0.1, '#8a5638'));
  m.con(MAT.metal, () => { for (let i = 0; i < n; i++) P.caja(m, h.a + w * i + 0.01, h.a + w * (i + 0.55), h.y0, h.y1, -0.1, -0.07, '#9a6242'); });
  cubre(k, 0, k.P.L, -0.4, 0.8, 3, '#85868a', 0.018); k.caja(0, k.P.L, 2.98, 3.06, 0, 0.06, '#cfcabc', MAT.hormigon);
}
/** Artal 37: tres ejes de balcón y, al norte, un cuarto con balcón y ventana grande de reja con volutas. */
function artal37(k: Kit) {
  const PER = '#dedbd2', CAR = '#d9d7ce', B = '#e6e3da', teja = '#a5634a', al = 3.55, rizo = (u: number, y: number, D: number) => { for (const s of [-1, 1]) for (const o of [0.1, -0.1]) k.aro(u + s * 0.09, y + o, 0.075, D, 0.016, NEGRO, 9); };
  for (const [l, r] of [[1.2, 2.42], [5.57, 6.9]]) k.ventana(l, r, 1.1, 2.3, { reja: NEGRO, persiana: PER, baja: 0.6, carp: CAR, alfeizar: teja });
  const p: Medidas = [3.45, 4.45, 0.2, 2.35], f: Medidas = [3.52, 4.38, 0.22, 2.25], { Q, h } = hondo(k, p, 0.7, { c: B, tipo: 3, techo: B, suelo: '#9a5a44', fondo: [f] }); puertaR(k.mm, k.m, Q, h(f), 0, new Color('#5a3a2c'), new Color(B), 8); peldanos(k, 3.4, 4.5, 0.2, 1, 0.3, '#9a5a44'); choca(k.P, [[p[0], -0.5], [p[1], -0.5]]); k.caja(3.2, 4.7, 2.6, 2.72, 0, 0.35, B, MAT.enfoscado, k.mm);
  for (const [c, w] of [[1.6, 0.8], [3.69, 1.0], [5.92, 1.0]]) { persianas(k, [[c - w / 2, c + w / 2, al, 5.35, 0.97]], PER, CAR); k.baranda(c - w / 2 - 0.12, c + w / 2 + 0.12, al, 0.2, { losa: teja, c: NEGRO }); }
  persianas(k, [[9.35, 10.4, al, 5.35, 0.97]], PER, CAR); k.baranda(9.2, 10.55, al, 0.22, { losa: teja, c: NEGRO }); for (const y of [al + 0.3, al + 0.62]) rizo(9.87, y, 0.21);
  k.ventana(9.15, 10.6, 0.95, 2.4, { persiana: PER, baja: 0.75, carp: CAR, alfeizar: teja }); k.baranda(9.12, 10.63, 0.92, 0.08, { c: NEGRO, alto: 1.52, paso: 0.18 }); for (const u of [9.5, 10.25]) for (const y of [1.35, 2.0]) rizo(u, y, 0.07);
  k.mazo(7.2, k.P.L, 3.1, 2);
}
/** Nave del frontón, hastial: revoco basto, ventana blanca, caja de contadores y foco. */
function naveArtal(k: Kit) {
  k.ventana(2.6, 3.3, 3.2, 4.2, { carp: '#e4e3de', metal: true, prof: 0.14 }); k.caja(7.6, 8.35, 1.15, 2.05, 0, 0.16, '#a3a9ac', MAT.metal); k.caja(7.97, 7.985, 1.17, 2.03, 0.16, 0.166, '#7f8588', MAT.metal);
  k.caja(9.0, 9.32, 3.3, 3.85, 0, 0.13, '#d6d3ca', MAT.plastico); k.cable([[9.16, 3.85], [9.2, 4.6], [8.4, 4.75], [5.6, 4.35], [2.4, 4.45]], 0.04, 0.035); k.caja(11.2, 12.0, 4.15, 4.32, 0.02, 0.17, '#dcdad2', MAT.plastico);
  saltado(k, [[13.5, 0.35, 0.45, 0.6, 1]], '#a5583f', 8, 0.035); saltado(k, [[8.05, 2.3, 0.35, 0.25, 0.9]], '#a5583f', 8, 0.03); saltado(k, [[12.9, 0.3, 1.1, 0.7, 0.62], [6.6, 1.9, 0.35, 0.6, 0.7]], '#786c59');
}
/** Casa de piedra 48, cuerpo de en medio: puerta parda con cerco grueso de cemento gris. */
function piedra48(k: Kit) {
  const p: Medidas = [7.07, 8.1, 0.12, 2.25], c = '#c9cdd0', al = '#a39c8c'; k.puerta(p[0], p[1], p[3], 0, '#5a3a2c'); orla(k, p, 0.34, 3, '#8f8e8a', true, 0.05);
  k.ventana(3.78, 4.92, 1.0, 2.2, { carp: c, metal: true, alfeizar: al, prof: 0.3 }); k.ventana(3.3, 4.6, 4.3, 5.4, { carp: c, metal: true, alfeizar: al, prof: 0.3 }); k.ventana(7.1, 8.05, 3.55, 5.3, { carp: '#7a5038', alfeizar: al, prof: 0.34 });
}
/** Solar de Artal 50: cuerpo bajo pegado al hastial, rematado en celosía de ladrillo. */
function celosia50(k: Kit) {
  const l = k.off + (k.off ? 0 : 0.35), r = k.off + k.P.L, D = 0.9, Y = 1.85; k.caja(l, r, -0.6, Y, 0, D, '#b8a684', MAT.enfoscado, k.mm); k.caja(l, r, Y, Y + 0.07, 0, D + 0.03, '#b5714e', MAT.barro);
  const n = Math.max(1, Math.round((r - l) / 0.26)), w = (r - l) / n, e = (u: number, y: number, d: number) => k.P.en(k.s(u), k.g + y, d);
  k.m.con(MAT.barro, () => { for (let i = 0; i < n; i++) for (const [a, b] of [[0, 1], [1, 0]]) { const u0 = l + w * i, q = (t: number, o: number, d: number) => e(u0 + w * (a + (b - a) * t) + o, Y + 0.07 + 0.3 * t, d); for (const d of [D, D - 0.12]) k.m.quad(q(0, -0.025, d), q(0, 0.025, d), q(1, 0.025, d), q(1, -0.025, d), '#bd7850', [k.P.nx, 0, k.P.nz]); } });
  k.caja(l, r, Y + 0.37, Y + 0.45, 0, D + 0.03, '#a89878', MAT.hormigon); choca(k.P, [[l - k.off, D], [r - k.off, D]]);
}

/** Piezas sueltas de la avenida: arco de la verja de la casa 48, señal de la esquina y palmera de Artal 51. */
export function piezasArtal(m: Malla, suelo: (x: number, z: number) => number) {
  const HI = '#6f7270', caja = (x: number, z: number, y0: number, y1: number, r: number, c: string) => { for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) m.quad([x + (i - j) * r, y0, z + (j + i) * r], [x + (i + j) * r, y0, z + (j - i) * r], [x + (i + j) * r, y1, z + (j - i) * r], [x + (i - j) * r, y1, z + (j + i) * r], c, [i, 0, j]); };
  // Arco de hierro con letras: el rótulo no se lee en la foto, así que las letras van como barras sueltas.
  { const A = [239.4, -142.75], B = [237.5, -140.18], g = Math.max(suelo(A[0], A[1]), suelo(B[0], B[1])) + 0.1, L = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], R = L / 2, Y = 1.75, H = 1.15;
    const p = (t: number, r: number): V3 => [A[0] + u[0] * (R - Math.cos(t) * r), g + Y + Math.sin(t) * (H + r - R), A[1] + u[1] * (R - Math.cos(t) * r)], n: V3 = [-u[1], 0, u[0]], PASO = Math.PI / 18;
    m.con(MAT.metal, () => {
      for (const q of [A, B]) caja(q[0], q[1], g - 0.3, g + Y, 0.035, HI);
      for (const r of [R, R - 0.3]) for (let i = 0; i < 18; i++) m.quad(p(i * PASO, r - 0.02), p((i + 1) * PASO, r - 0.02), p((i + 1) * PASO, r + 0.02), p(i * PASO, r + 0.02), HI, n);
      for (let i = 2; i < 17; i++) { const t = i * PASO, d = 0.03; m.quad(p(t - d, R - 0.24), p(t + d, R - 0.24), p(t + d, R - 0.06), p(t - d, R - 0.06), HI, n); }
    }); }
  // Señal vista por detrás, en su poste negro.
  { const x = 253.9, z = -163, g = suelo(x, z), a = [-0.18, 0.24]; m.con(MAT.metal, () => { caja(x, z, g - 0.2, g + 5.2, 0.05, '#232326'); for (const s of [0.06, -0.06]) m.quad([x - a[0] + s, g + 2, z - a[1]], [x + a[0] + s, g + 2, z + a[1]], [x + a[0] + s, g + 2.75, z + a[1]], [x - a[0] + s, g + 2.75, z - a[1]], '#9b9ea0', [Math.sign(s) * 0.8, 0, Math.sign(s) * 0.6]); }); }
  // Palmera de hoja en abanico: tronco corto con faldón seco y copa redonda.
  { const x = 295.7, z = -238.9, g = suelo(x, z), T = 1.9; m.con(MAT.corteza, () => caja(x, z, g - 0.2, g + T, 0.17, '#6b5540'));
    m.con(MAT.hierba, () => { for (let i = 0; i < 46; i++) {
      const a = i * 2.39996, e = -0.75 + (i / 46) * 2.1, r = 0.95 + 0.25 * azar(i), c = [Math.cos(a), Math.sin(a)], seca = i < 9, ce = Math.cos(e), se = Math.sin(e), col = matiz(seca ? '#8a744c' : '#4f6638', azar(i * 3), 0.16);
      const q = (d: number, h: number, w: number): V3 => [x + c[0] * d - c[1] * w, g + T + h, z + c[1] * d + c[0] * w];
      m.quad(q(0.08, 0, -0.03), q(0.08, 0, 0.03), q(ce * r, se * r, 0.03), q(ce * r, se * r, -0.03), seca ? '#8a744c' : '#66743f', [0, 1, 0]);
      for (let j = -4; j <= 4; j++) { const t = j * 0.3, d = r + 0.62 * Math.cos(t), w = 0.62 * Math.sin(t), h = se * d - 0.005 * j * j; m.tri(q(ce * r, se * r, 0), q(ce * d, h, w - 0.045), q(ce * d, h, w + 0.045), col, [c[0] * 0.4, 0.8, c[1] * 0.4]); }
    } }); }
}

type Lado = { v: number[]; off: number; f: (k: Kit) => void };
/** Se añade a DETALLES de detalle.ts. */
export const DETALLES_ARTAL: Record<string, Lado[]> = {
  '4295305XL8649E_part1': [{ v: [144.4, 8.2, 138.6, 13.2], off: 0, f: artal8 }],
  '4196617XL8649E_part1': [{ v: [132.1, 14.4, 134.9, 12], off: 0, f: laja }],
  '4196617XL8649E_part5': [{ v: [129.9, 16.1, 132.1, 14.4], off: 1, f: laja }],
  '4196617XL8649E_part2': [{ v: [134.9, 12, 139.2, 7.8], off: 0, f: beis }],
  '4196618XL8649E_part3': [{ v: [139.2, 7.8, 143.1, 3.9], off: 0, f: blanca }],
  '4296703XL8649E_part2': [{ v: [165.1, -24.4, 162, -20.2], off: 0, f: artal22 }],
  '4296705XL8649E_part1': [{ v: [170.4, -31.3, 167.5, -27.5], off: 0, f: artal26 }],
  '4297113XL8649E_part1': [{ v: [169.8, -39.8, 176.5, -48.5], off: 0, f: artal11 }],
  '4297116XL8649E_part6': [{ v: [158.7, -24.1, 161.5, -28], off: 0, f: artal5 }],
  '4297109XL8649E_part3': [{ v: [186.6, -77.4, 190.2, -83.3], off: 0, f: artal19 }],
  '4297108XL8649E_part2': [{ v: [190.2, -83.3, 194.4, -89.8], off: 0, f: artal21 }],
  '4396302XL8649E_part1': [{ v: [209.2, -71.6, 202.4, -65.2], off: 0, f: naveAzul }],
  '4297104XL8649E_part3': [{ v: [209.9, -114.5, 213.6, -120.5], off: 0, f: artal29 }],
  '4297602XL8649G_part3': [{ v: [217.9, -127.7, 221.7, -132.5], off: 0, f: artal31 }],
  '4297605XL8649G_part1': [{ v: [221.7, -132.5, 225.4, -137.2], off: 0, f: artal31bis }],
  '4297604XL8649G_part4': [{ v: [225.4, -137.2, 229.3, -142.5], off: 0, f: artal33 }],
  '4397304XL8649G_part2': [{ v: [235.5, -151.2, 239.2, -156.3], off: 0, f: artal37cocheras }],
  '4397304XL8649G_part5': [{ v: [239.2, -156.3, 246, -165.3], off: 0, f: artal37 }],
  '4397202XL8649E_part1': [{ v: [235.3, -137.2, 227.1, -126.1], off: 0, f: naveArtal }],
  '4397202XL8649E_part3': [{ v: [248.6, -148.9, 243.2, -141.8], off: 0, f: piedra48 }],
  '4397201XL8649E_part1': [{ v: [254.5, -164.4, 258.3, -160.3], off: 0, f: celosia50 }, { v: [258, -159.7, 261.8, -154.5], off: 1, f: celosia50 }],
};
