/** Dos casas rehechas con su foto de fachada del Catastro y la aérea de 2024: la amarilla del Camino del Cementerio y el cuerpo alto de Artal 44.
 *  u es la distancia a la esquina izquierda vista desde la calle. Las medidas salen de la perspectiva de la foto: error de un palmo. */
import { Color } from 'three';
import { bajante, puertaR, ventanaR, type Hueco } from '../carpinteria';
import { azar } from '../../datos';
import { MAT, matiz, type V3 } from '../malla';
import type { Kit } from './detalle';
import { choca, metida, pano } from './fuera';

type P2 = [number, number];
const OCRE = '#c0925e', HUESO = '#dccfae', PERSIANA = '#43352c', CARP = '#3a2c24', NEGRO = '#242325';
/** Ventanas con su dintel y su vierteaguas de piedra clara, que asoman un dedo. */
const conDintel = (k: Kit, v: [number, number, number, number, number][]) => { for (const [c, w, y0, y1, baja] of v) { k.ventana(c - w / 2, c + w / 2, y0, y1, { persiana: PERSIANA, baja, carp: CARP, alfeizar: HUESO }); k.caja(c - w / 2 - 0.13, c + w / 2 + 0.13, y1, y1 + 0.05, 0, 0.035, HUESO, MAT.piedra); } };
/** Zócalo pintado, a nivel aunque la calle caiga, con su moldura arriba. `libre`: tramos sin pintar. */
function zocalo(k: Kit, y1: number, libre: [number, number, number, number][]) {
  let u = 0; for (const [a, b, h0, h1] of [...libre, [k.P.L, k.P.L, 0, 0]]) { k.aparejo(u, a, -1.2, y1, 3, OCRE, 0.02); k.caja(u, a, y1 - 0.05, y1, 0, 0.035, '#c9a274', MAT.enfoscado, k.mm); if (h1 > h0) { k.aparejo(a, b, -1.2, h0, 3, OCRE, 0.02); k.aparejo(a, b, h1, y1, 3, OCRE, 0.02); k.caja(a, b, y1 - 0.05, y1, 0, 0.035, '#c9a274', MAT.enfoscado, k.mm); } u = b; }
}
/** Hilada de ladrillo puesto de canto. */
const sardinel = (k: Kit, l: number, r: number, y0: number, y1: number) => k.mm.con(MAT.enfoscado, () => { k.P.plano(k.mm, k.s(r), k.s(l), k.g + y0, k.g + y1, 0.004, '#a87a3a'); const n = Math.round((r - l) / 0.085); for (let i = 0; i < n; i++) { const a = l + ((r - l) * i) / n; k.P.plano(k.mm, k.s(a + (r - l) / n - 0.012), k.s(a), k.g + y0 + 0.01, k.g + y1 - 0.01, 0.008, matiz('#cf9544', azar(i * 3.1 + y0), 0.1)); } });

/** Casa amarilla, frente: balcón corrido metido en la casa con dos columnas y, debajo, portal con escalera de azulejo y puerta en arco. */
export function amarilla(k: Kit) {
  const { m, mm, P } = k, S = (u: number) => P.L - u; k.g = k.c.ale - 6.2; const g = k.g, LAD = k.pared(1), TECHO = '#e2dccd', e = (u: number, y: number, d: number): V3 => P.en(S(u), g + y, d);
  conDintel(k, [[2.05, 1.5, 1.8, 2.95, 0.99], [8.87, 1.55, 1.8, 2.95, 0.75], [2.05, 1.5, 4.45, 5.55, 0.8], [8.87, 1.55, 4.45, 5.6, 0.62]]);
  /** Vano hondo: costados y fondo de ladrillo, techo claro y suelo. */
  const vano = (a: number, b: number, y0: number, y1: number, F: number, suelo: string) => {
    k.c.cortes.push({ a: S(b), b: S(a), y0: g + y0, y1: g + y1 });
    pano(mm, P, [a, 0], [a, -F], g + y0, g + y1, g + y1, 8, LAD, [1, 0]); pano(mm, P, [b, 0], [b, -F], g + y0, g + y1, g + y1, 8, LAD, [-1, 0]);
    mm.con(MAT.enfoscado, () => mm.quad(e(a, y1, 0), e(b, y1, 0), e(b, y1, -F), e(a, y1, -F), TECHO, [0, -1, 0])); mm.con(MAT.baldosa, () => mm.quad(e(a, y0, 0), e(b, y0, 0), e(b, y0, -F), e(a, y0, -F), suelo, [0, 1, 0]));
  };
  // Balcón: 3,9 m de ancho y 1,2 de fondo, con una puerta a cada lado y ventana en medio.
  { const a = 3.5, b = 7.4, Y = 3.75, T = 5.9, F = 1.2, Q = metida(P, -F), fondo = (l: number, r: number, y0: number, y1: number) => pano(mm, P, [l, -F], [r, -F], g + y0, g + y1, g + y1, 8, LAD, [0, 1]), hq = (l: number, r: number, y0: number, y1: number): Hueco => ({ a: S(r), b: S(l), y0: g + y0, y1: g + y1 });
    vano(a, b, Y, T, F, '#8f5a44');
    const p1: P2 = [3.58, 4.38], v: P2 = [4.85, 6.1], p2: P2 = [6.55, 7.35], H = Y + 2.02, v0 = 4.5, v1 = 5.6;
    for (const [l, r] of [p1, p2]) { puertaR(mm, m, Q, hq(l, r, Y + 0.02, H), 1, new Color('#30241d'), LAD, l * 5); fondo(l, r, H, T); }
    ventanaR(mm, m, Q, hq(v[0], v[1], v0, v1), { persiana: 0.7, colorPersiana: PERSIANA, alfeizar: HUESO, carp: CARP, pared: LAD, prof: 0.2, sem: 3 }); fondo(v[0], v[1], Y, v0); fondo(v[0], v[1], v1, T);
    fondo(a, p1[0], Y, T); fondo(p1[1], v[0], Y, T); fondo(v[1], p2[0], Y, T); fondo(p2[1], b, Y, T);
    m.con(MAT.piedra, () => { for (const [l, r, y] of [[p1[0], p1[1] + 0.12, H], [v[0] - 0.15, v[1] + 0.15, v1], [p2[0] - 0.12, p2[1], H]]) P.caja(m, S(r), S(l), g + y, g + y + 0.05, -F, -F + 0.035, HUESO); });
    // Farolillos de pared.
    m.con(MAT.metal, () => { for (const u of [4.62, 6.33]) { P.caja(m, S(u + 0.07), S(u - 0.07), g + 5.28, g + 5.5, -F + 0.05, -F + 0.19, NEGRO); P.caja(m, S(u + 0.1), S(u - 0.1), g + 5.5, g + 5.54, -F, -F + 0.22, NEGRO); } });
    // Columnas lisas pintadas de rojizo.
    const R = 0.14, n = 16; m.con(MAT.enfoscado, () => { for (const u of [4.5, 6.4]) for (let i = 0; i < n; i++) { const t = (i / n) * 6.28319, w = ((i + 1) / n) * 6.28319, z = (t + w) / 2, q = (x: number, y: number): V3 => e(u + Math.cos(x) * R, y, -0.2 + Math.sin(x) * R); m.quad(q(t, Y), q(w, Y), q(w, T), q(t, T), '#a4574d', [-P.ux * Math.cos(z) + P.nx * Math.sin(z), 0, -P.uz * Math.cos(z) + P.nz * Math.sin(z)]); } });
    k.baranda(a + 0.02, b - 0.02, Y, 0, { c: NEGRO, alto: 0.92, panza: true });
    sardinel(k, a, b, T, T + 0.22); sardinel(k, 4.55, b, Y - 0.35, Y - 0.12); }
  // Portal: cinco peldaños de azulejo y puerta de cristal en arco al fondo.
  { const a = 4.55, b = 6.5, Y = 0.88, T = 3.4, F = 1.05, c = 5.75, Q = metida(P, -F), s = S(c), W = 0.6; vano(a, b, Y, T, F, '#9a5a44'); pano(mm, P, [a, -F], [b, -F], g + Y, g + T, g + T, 8, LAD, [0, 1]);
    mm.con(MAT.enfoscado, () => Q.arco(mm, s, W * 2 + 0.3, g + Y, g + 3.22, 0.01, '#b98238')); mm.con(MAT.madera, () => Q.arco(mm, s, W * 2, g + Y, g + 3.07, 0.018, '#5f5138')); m.con(MAT.vidrio, () => Q.arco(m, s, W * 2 - 0.14, g + Y + 0.62, g + 3.0, 0.026, '#4d5148'));
    m.con(MAT.madera, () => { for (const o of [-0.22, 0.05, 0.3]) Q.caja(m, s + o - 0.018, s + o + 0.018, g + Y + 0.05, g + Y + 1.6, 0.026, 0.05, '#7b6a48'); for (const y of [0.6, 1.05, 1.58]) Q.caja(m, s - W + 0.05, s + W - 0.05, g + Y + y, g + Y + y + 0.05, 0.026, 0.055, '#6c5c3f'); });
    m.con(MAT.metal, () => Q.caja(m, s - 0.42, s - 0.39, g + Y + 0.8, g + Y + 1.2, 0.05, 0.1, NEGRO));
    // Buzón y placa del número, en el costado izquierdo del portal.
    m.con(MAT.metal, () => P.caja(m, S(a + 0.13), S(a), g + 2.0, g + 2.35, -0.6, -0.26, '#1f2022')); m.con(MAT.plastico, () => P.caja(m, S(a + 0.012), S(a), g + 2.47, g + 2.62, -0.5, -0.34, '#d5d3c9'));
    const n = 5, h = Y / n; for (let i = 0; i < n; i++) { const y = h * i, v = 0.02 + 0.3 * (n - 1 - i);
      k.caja(a, b, i ? y : -0.8, y + h, i === n - 1 ? -0.05 : 0, v, '#9a5a44', MAT.baldosa, mm);
      m.con(MAT.plastico, () => { const q = 13, w = (b - a) / q; for (let j = 0; j < q; j++) { const u = a + w * (j + 0.5), y0 = g + y; P.plano(m, S(u + w / 2 - 0.004), S(u - w / 2 + 0.004), y0 + 0.012, y0 + h - 0.03, v + 0.004, j % 2 ? '#cfc6b4' : '#bd9680'); P.plano(m, S(u + 0.03), S(u - 0.03), y0 + 0.05, y0 + h - 0.065, v + 0.007, j % 2 ? '#8a5a50' : '#e0d9c8'); } }); }
    choca(P, [[a, 0], [a, 1.2], [b, 1.2], [b, 0]]); zocalo(k, Y, [[a, b, 0, 0]]); }
  k.caja(6.95, 7.27, 1.78, 2.18, 0, 0.018, '#c39a4a', MAT.plastico);
  bajante(m, P, S(10.25), g - 0.35, k.c.ale - 0.2, new Color('#8a5b34')); k.caja(10.4, 10.62, 4.5, 4.82, 0, 0.12, '#cfc7b5', MAT.plastico);
  k.cable([[10.5, 6.05], [10.76, 5.5], [10.74, 4.55], [10.62, 4.45]]); k.cable([[1.2, 5.75], [2.95, 5.68], [3.05, 5.5], [3.08, 3.42], [3.25, 3.33], [4.5, 3.44]]);
}
/** Casa amarilla, costado del oeste: dos ventanas por planta y los dos ventanucos del sótano. */
export function amarillaLado(k: Kit) {
  k.g = k.c.ale - 6.2; conDintel(k, [[2.6, 1.2, 1.8, 2.95, 0.99], [6.5, 1.25, 1.8, 2.95, 0.99], [2.6, 1.2, 4.45, 5.55, 0.99], [6.5, 1.35, 4.45, 5.55, 0.85]]);
  const v: [number, number, number, number][] = []; for (const u of [2.6, 6.5]) { const h = k.ventana(u - 0.24, u + 0.24, -0.1, 0.62, { carp: '#4a4238', prof: 0.16 }); v.push([u - 0.24, u + 0.24, h.y0 - k.g, h.y1 - k.g]); }
  zocalo(k, 0.88, v);
}
/** Artal 44, cuerpo alto que da a la plazuela: dos ventanas anchas, el enlucido comido abajo y el tendido que entra por la esquina. */
export function artal44alta(k: Kit) {
  for (const [y0, y1, baja] of [[0.98, 2.5, 0.8], [4.25, 5.75, 0.9]]) k.ventana(1.6, 3.71, y0, y1, { persiana: '#bfc0bb', baja, carp: '#a9aeb0', alfeizar: '#a9a294' });
  comido(k, [[0.5, 0.5, 0.55, 0.2], [2.15, 0.36, 0.16, 0.1], [2.9, 0.38, 0.5, 0.1], [3.6, 0.42, 0.28, 0.14], [4.95, 0.42, 0.4, 0.2]]);
  k.caja(4.5, 4.8, 2.92, 3.3, 0, 0.12, '#dedbd1', MAT.plastico);
  for (const o of [0, 0.035]) k.cable([[5.3, 5.52 - o], [5.12, 5.6 - o], [4.98, 5.4], [4.96 + o, 3.0], [4.9, 2.8 - o], [4.62, 2.78 - o], [3.2, 2.73 - o], [1.6, 2.78 - o], [0.03, 2.72 - o]], 0.03, 0.018);
}
/** Enlucido saltado al pie de la pared: contorno irregular, del pardo del revoco viejo. */
export function comido(k: Kit, v: [number, number, number, number][]) {
  v.forEach(([x, y, rx, ry], n) => { const q = (f: number, d: number, c: string) => k.mancha(Array.from({ length: 30 }, (_, i): P2 => { const t = (i * Math.PI * 2) / 30, r = f * (0.72 + 0.2 * Math.sin(t * 3 + n * 2.1) + 0.14 * Math.sin(t * 7 + n) + 0.2 * (azar(i + n * 41) - 0.5)); return [Math.max(0.02, Math.min(k.P.L - 0.02, x + Math.cos(t) * rx * r)), y + Math.sin(t) * ry * r]; }), d, c, MAT.enfoscado); q(1.12, 0.005, '#c9bea8'); q(0.95, 0.008, '#a18f74'); });
}
