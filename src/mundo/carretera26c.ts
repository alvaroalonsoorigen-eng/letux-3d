/** Lados del tramo urbano de la carretera (calle Carretera y avenida de la Virgen), leídos en Street View de enero de 2025 y situados con el Catastro.
 *  Medidas sacadas de la perspectiva de las vistas: error de un palmo en fachadas y de un metro en tapias y plantas. u va de izquierda a derecha, visto desde la calle. */
import { Color } from 'three';
import { alturaTerreno, azar, type Datos } from '../datos';
import { caja_ } from './carpinteria';
import { jardinera, maceta } from './maceteros';
import { Malla, MAT, type V3 } from './malla';
import { prisma } from './piezas';
import type { Kit } from './casas/detalle';

type P2 = [number, number];
type Seg = [number, number, number, number];
const GRIS_REVOCO = '#95928a', OXIDO = '#a04f3e';
const alero = (k: Kit) => k.c.ale - k.g;

/** Virgen 15: ladrillo pardo, dos balcones con persiana blanca, ventana ancha y portón de madera metido en un porche. */
function virgen15(k: Kit) {
  const B = '#e9e6de', H = '#2a2b2d';
  k.ventana(0.85, 2.65, 1.0, 2.1, { reja: '#d9d6cd', persiana: B, baja: 0.99, carp: B, prof: 0.18, alfeizar: '#a9745a' });
  for (const [l, r] of [[1.2, 2.25], [4.85, 5.9]]) { k.ventana(l, r, 3.1, 4.75, { persiana: B, baja: 0.8, carp: B, prof: 0.18 }); k.baranda(l - 0.1, r + 0.1, 3.1, 0.32, { losa: '#a9745a', c: H, alto: 0.9 }); }
  const l = 4.1, r = 6.7, Y = 2.35, F = 0.9, h = k.hueco(l, r, 0.02, Y); caja_(k.mm, k.P, h, F, k.pared(1), new Color('#6e4a34'), MAT.madera, new Color('#9b8a78'));
  k.m.con(MAT.madera, () => { const n = 16, w = (r - l) / n; for (let i = 0; i < n; i++) k.P.caja(k.m, k.s(l + (i + 0.94) * w), k.s(l + (i + 0.06) * w), h.y0 + 0.05, h.y1 - 0.06, -F + 0.005, -F + 0.03, i % 3 ? '#7a5239' : '#684530'); for (const y of [0.55, 1.75]) k.P.caja(k.m, k.s(r - 0.04), k.s(l + 0.04), h.y0 + y, h.y0 + y + 0.1, -F + 0.03, -F + 0.05, '#5b3b29'); });
  k.caja(l - 0.1, r + 0.1, Y, Y + 0.14, 0, 0.05, '#5b3b29', MAT.madera);
}
/** Cara de atrás de Carretera 9 a 13, por encima de la tapia: revoco verde claro, puerta y cuatro ventanas pardas bajo el alero. */
function casaVerde(k: Kit) {
  const A = alero(k), M = '#4d3a30';
  k.puerta(11.81, 12.65, A - 0.32, 0, M, undefined, undefined, A - 2.35);
  for (const [l, r] of [[8.73, 9.25], [14.09, 14.96], [15.73, 16.66]]) { k.ventana(l, r, A - 1.12, A - 0.35, { carp: M, persiana: M, baja: 0.5, prof: 0.14 }); }
  k.caja(0, k.P.L, A - 0.2, A - 0.08, 0.02, 0.1, '#4b4540', MAT.metal);
}
/** Terraza de la esquina: mampostería vieja abajo, revoco gris arriba y barandilla rojiza. */
function terraza(k: Kit) {
  const A = alero(k), L = k.P.L, n = Math.max(1, Math.round(L / 0.24));
  k.caja(0, L, 1.62, A - 0.02, 0, 0.03, GRIS_REVOCO, MAT.enfoscado, k.mm);
  // Borde de abajo del revoco, comido a trozos.
  for (let i = 0; i < n; i++) { const a = (L * i) / n, b = (L * (i + 1)) / n, t = 0.5 + 0.3 * Math.sin(a * 2.3 + L) + 0.2 * azar('rv' + i + L); k.caja(a, b, 1.62 - 0.42 * t, 1.62, 0, 0.022, '#8d897f', MAT.enfoscado, k.mm); }
  k.baranda(0.03, L - 0.03, A + 0.04, 0, { c: OXIDO, alto: 0.82, paso: 0.13 });
}
/** Cuerpo de ladrillo con la viga gris a la vista y la caseta crema delante. */
function cuerpoLadrillo(k: Kit) {
  const L = k.P.L; k.caja(0, L, 3.32, 3.56, 0, 0.02, '#a29d93', MAT.hormigon); k.caja(4.45, L, -0.3, 2.05, 0, 0.05, '#d9cba6', MAT.enfoscado, k.mm); k.caja(4.4, L, 2.05, 2.12, 0, 0.09, '#b9ae97', MAT.hormigon);
}
type Lado = { v: Seg; off: number; f: (k: Kit) => void };
export const DETALLES_CARRETERA26C: Record<string, Lado[]> = {
  '4393208XL8649C_part1': [{ v: [216.7, 238.7, 215, 245.8], off: 0, f: virgen15 }],
  '4396304XL8649E_part1': [{ v: [248.2, -7, 259.1, -22.8], off: 0, f: casaVerde }],
  '4295611XL8649E_part1': [{ v: [215.1, 106, 215.6, 103.5], off: 0, f: terraza }],
  '4295611XL8649E_part2': [{ v: [216.5, 100.2, 218.2, 93.3], off: 0, f: terraza }],
  '4295607XL8649E_part2': [{ v: [213.5, 93.4, 218.7, 87.5], off: 0, f: cuerpoLadrillo }],
};

export function mallaCarretera26c(d: Datos, m: Malla, segs: Seg[]) {
  if (d.origen.lat !== 41.2551) return;
  const suelo = (x: number, z: number) => alturaTerreno(d, x, z);
  const tope = (x: number, z: number, r: number) => segs.push([x - r, z, x + r, z], [x, z - r, x, z + r]);
  // Tapia larga de enfrente de las naves: machones cada cuatro metros, a los dos lados.
  { const a: P2 = [271.3, -46.9], b: P2 = [286, -117.3], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / L, v = (b[1] - a[1]) / L, n = Math.round(L / 4);
    m.con(MAT.enfoscado, () => { for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n, y = suelo(x, z); prisma(m, x, z, u, v, 0.36, 0.66, y - 0.4, y + 1.9, '#958a77'); } }); }
  // Terraza de la esquina: tramo entre las dos piezas del Catastro, con su barandilla.
  { const a: P2 = [215.6, 103.5], b: P2 = [216.5, 100.2], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / L, v = (b[1] - a[1]) / L, cx = (a[0] + b[0]) / 2 + v * 0.13, cz = (a[1] + b[1]) / 2 - u * 0.13, g = suelo(cx, cz);
    m.marco = { ox: a[0], oz: a[1], ux: u, uz: v, tipo: 2, L }; prisma(m, cx, cz, u, v, L, 0.25, g - 0.4, g + 1.6, '#a89878'); m.marco = null;
    m.con(MAT.enfoscado, () => prisma(m, cx, cz, u, v, L, 0.29, g + 1.6, g + 2.9, GRIS_REVOCO));
    m.con(MAT.metal, () => { const n = Math.round(L / 0.13); for (let i = 0; i <= n; i++) { const s = i / n; prisma(m, cx + (s - 0.5) * L * u, cz + (s - 0.5) * L * v, u, v, 0.014, 0.014, g + 2.9, g + 3.74, OXIDO); } for (const h of [2.98, 3.71]) prisma(m, cx, cz, u, v, L, 0.035, g + h, g + h + 0.035, OXIDO); });
    segs.push([...a, ...b]);
    // Las dos plantas que se ven tras la barandilla.
    const y = suelo(217.6, 97.2) + 2.93, mata = { planta: 'largas' as const, verde: ['#8a8f45', '#9aa055', '#74803a', '#b0a860'], porte: 0.42 };
    jardinera(m, m, [217.0, y, 96.6], [0.97, 0.24], { w: 0.75, f: 0.24, h: 0.22, c: '#8f4a38', mat: 'barro' }, { ...mata, sem: 3 }); maceta(m, m, [217.65, y, 94.1], { r: 0.17, h: 0.28, mat: 'barro' }, { ...mata, porte: 0.36, sem: 8 }); }
  // Machón de la esquina del muro de Virgen 15.
  { const y = suelo(211.75, 244.95); m.con(MAT.piedra, () => { prisma(m, 211.8, 245.0, -0.24, 0.97, 0.42, 0.42, y - 0.4, 3.36, '#a39c8c'); prisma(m, 211.8, 245.0, -0.24, 0.97, 0.5, 0.5, 3.36, 3.43, '#b3aa98'); }); }
  // Palmera del jardín de Virgen 21, detrás de la tapia: estípite anillado y corona de palmas arqueadas.
  { const x = 206.6, z = 302.6, g = suelo(x, z), T = 5.3;
    m.con(MAT.corteza, () => { for (let i = 0; i < 13; i++) { const w = 0.5 - 0.1 * (i / 13) + (i % 2 ? 0.035 : 0), a = i * 0.4; prisma(m, x, z, Math.cos(a), Math.sin(a), w, w, g - 0.5 + ((T + 0.5) * i) / 13, g - 0.5 + ((T + 0.5) * (i + 1)) / 13, i % 2 ? '#8a7355' : '#7a6448'); } });
    m.con(MAT.hoja, () => { for (let k = 0; k < 46; k++) { const r = (i: number) => azar(k * 5.9 + i * 2.3), a = k * 2.399, el = 1.25 - (k / 46) * 1.7, L = 2.7 + r(1) * 0.6, c = k > 41 ? '#8c8450' : ['#4b6540', '#577348', '#445c3a'][k % 3], dx = Math.cos(a), dz = Math.sin(a), N = 5;
      const p = (t: number): V3 => [x + dx * Math.cos(el) * L * t, g + T + Math.sin(el) * L * t - 1.7 * t * t, z + dz * Math.cos(el) * L * t], an = (t: number) => 0.04 + 0.22 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08));
      for (let i = 0; i < N; i++) { const A = p(i / N), B = p((i + 1) / N), wa = an(i / N), wb = i === N - 1 ? 0.02 : an((i + 1) / N); for (const s of [1, -1]) m.quad(A, B, [B[0] - dz * wb * s, B[1] - wb * 0.55, B[2] + dx * wb * s], [A[0] - dz * wa * s, A[1] - wa * 0.55, A[2] + dx * wa * s], c, [-dz * s * 0.4, 0.9, dx * s * 0.4]); } } });
    tope(x, z, 0.25); }
  // Contenedores de envases y de papel delante de la tapia.
  for (const [x, z, c, t] of [[198.25, 302.0, '#d8bd8a', '#c7a970'], [197.7, 303.25, '#2743b8', '#203797']] as [number, number, string, string][]) { const u = -0.444, v = 0.896, y = suelo(x, z) + 0.02;
    m.con(MAT.plastico, () => { prisma(m, x, z, u, v, 1.08, 0.86, y + 0.14, y + 1.22, c); prisma(m, x, z, u, v, 1.18, 0.96, y + 1.22, y + 1.36, t); prisma(m, x + v * 0.44, z - u * 0.44, u, v, 0.6, 0.03, y + 1.0, y + 1.1, '#24262a'); for (const s of [-0.38, 0.38]) for (const w of [-0.28, 0.28]) prisma(m, x + u * s - v * w, z + v * s + u * w, u, v, 0.16, 0.07, y, y + 0.16, '#1a1b1c'); });
    tope(x, z, 0.5); }
}
