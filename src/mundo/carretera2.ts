/** Lados de la salida de Artal y de la A-1506: casas 52, 54, 55 y 58, naves, tapias con sus pilares, portones, palmera, farolas altas y panel del polideportivo.
 *  Qué hay: Street View de enero de 2025. Dónde: Catastro y aérea del IGN. Las medidas salen de la perspectiva: un palmo en fachadas, uno o dos metros en lo suelto. */
import { Color, ShapeUtils, Vector2 } from 'three';
import { alturaTerreno, azar, type Datos } from '../datos';
import type { Kit } from './casas/detalle';
import { hondo } from './casas/artal';
import { placa, portonR, puertaR } from './carpinteria';
import LETRAS from './letras.json';
import { Malla, MAT, type V3 } from './malla';
import { Pared } from './pared';
import { bola, poste, prisma } from './piezas';

type P2 = [number, number];
type Seg = [number, number, number, number];
type Lado = { v: Seg; off: number; f: (k: Kit) => void };
const OSCURO = '#26272a', MARRON = '#5b3a28', ALF = '#d8d2c4', BLANCO = '#efede7', LADR = '#b98a63';

const porton = (k: Kit, l: number, r: number, y1: number, c: string) => portonR(k.mm, k.m, k.P, k.hueco(l, r, 0.05, y1), new Color(c), true, k.pared(1), l * 3);
const pie = (k: Kit, u: number) => { const [x, , z] = k.P.en(k.s(u), 0, 0.4); return (k.c as unknown as { suelo: (x: number, z: number) => number }).suelo(x, z) - k.g; };
const alero = (k: Kit, c: string) => { const y = k.c.ale - k.g; k.caja(0, k.P.L, y - 0.16, y - 0.04, 0.01, 0.14, c, MAT.metal); };

/** Artal 54: ladrillo claro, puerta en arco rebajado con cancela y dos ventanas con alféizar. */
function artal54(k: Kit) {
  for (const [c, w] of [[1.99, 1.03], [8.17, 1.62]]) k.ventana(c - w / 2, c + w / 2, 1.15, 2.35, { carp: MARRON, persiana: '#cfc8b8', baja: 0.35, alfeizar: ALF, prof: 0.2 });
  const l = 4.35, r = 6.05, T = 2.2, F = 1.1, { Q, h } = hondo(k, [l, r, 0.12, T], F, { c: '#cdb58f', tipo: 4, techo: '#c9bfa9', suelo: '#8d857a', fondo: [[4.72, 5.68, 0.12, 2.1]] });
  puertaR(k.mm, k.m, Q, h([4.72, 5.68, 0.12, 2.1]), 1, new Color('#4a3328'), new Color('#cdb58f'), 5);
  // Arco rebajado: se rellenan las dos enjutas del hueco recto.
  const c = (l + r) / 2, w = (r - l) / 2, y = (u: number) => T - 0.24 * ((u - c) / w) ** 2, n = 5;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = c + (s * w * i) / n, b = c + (s * w * (i + 1)) / n; k.mancha([[a, y(a)], [b, y(b)], [b, T + 0.01], [a, T + 0.01]], 0.004, '#d3bb95', MAT.enfoscado); }
  k.baranda(l + 0.04, r - 0.04, 0.14, 0, { c: OSCURO, alto: 1.75, paso: 0.13 });
  { const q = pie(k, 8); k.aparejo(6.5, k.P.L, q - 0.4, q + 0.85, 2, '#9b9892', 0.03); }
  alero(k, '#55585a');
}
/** Artal 52: porche en arco a la izquierda, balcón encima y ventanas de persiana marrón. */
function artal52b(k: Kit) {
  const o = { carp: MARRON, persiana: MARRON, baja: 0.5, alfeizar: ALF, prof: 0.2 }, l = 1.7, r = 3.7, T = 2.45, F = 1.2, C = '#d9cba6';
  for (const [c, w] of [[4.96, 1.13], [6.69, 1.19]]) { k.ventana(c - w / 2, c + w / 2, 1.1, 2.2, o); k.ventana(c - w / 2, c + w / 2, 4.05, 5.2, o); }
  k.ventana(2.23, 3.23, 3.17, 5.2, { ...o, alfeizar: undefined }); k.baranda(1.53, 3.93, 3.15, 0.55, { losa: '#cfc6b4', c: OSCURO });
  const { Q, h } = hondo(k, [l, r, 0.12, T], F, { c: C, tipo: 3, techo: C, suelo: '#8d857a', fondo: [[2.2, 3.15, 0.12, 2.15]] });
  puertaR(k.mm, k.m, Q, h([2.2, 3.15, 0.12, 2.15]), 1, new Color(MARRON), new Color(C), 11);
  const c = (l + r) / 2, w = (r - l) / 2, y = (u: number) => T - 0.7 + 0.7 * Math.sqrt(Math.max(0, 1 - ((u - c) / w) ** 2)), n = 8;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const a = c + s * w * Math.sin((i / n) * 1.5708), b = c + s * w * Math.sin(((i + 1) / n) * 1.5708); k.mancha([[a, y(a)], [b, y(b)], [b, T + 0.01], [a, T + 0.01]], 0.004, '#e6d8b4', MAT.enfoscado); }
}
/** Artal 58: enfoscado beis, zócalo de mampostería, garaje abierto y balcón que vuelve la esquina. */
function artal58(k: Kit) {
  const L = k.P.L, o = { carp: MARRON, persiana: '#6b4a35', baja: 0.5, alfeizar: ALF, prof: 0.2 }, l = 2.1, r = 5.5;
  hondo(k, [l, r, 0.06, 2.5], 2.4, { c: '#8f8472', tipo: 3, techo: '#6d6558', suelo: '#8d877c' });
  k.ventana(6.5, 7.35, 1.3, 2.1, o); k.ventana(1.9, 2.95, 3.95, 5.1, o); k.ventana(4.7, 5.75, 3.95, 5.1, o); k.ventana(9.4, 10.5, 3.12, 5.15, { ...o, alfeizar: undefined });
  k.baranda(8.3, L + 0.5, 3.1, 0.9, { losa: '#c9bda6', c: OSCURO });
  for (const [a, b] of [[0, l], [r, L]]) for (let u = a; u < b - 0.05; u += 1.6) { const e = Math.min(b, u + 1.6), q = pie(k, (u + e) / 2); k.aparejo(u, e, q - 0.5, 0.6, 2, '#9a968e', 0.03); }
  alero(k, '#4c4a47');
}

/** Artal 55: porche de entrada con dos postes blancos. */
function artal55(k: Kit) {
  const L = k.P.L, l = 0.4, r = L - 0.4, F = 1.2, C = '#c9a68a', p: [number, number, number, number] = [2.24, 3.34, 0.12, 2.15], { Q, h } = hondo(k, [l, r, 0.1, 2.4], F, { c: C, tipo: 4, techo: '#b98d63', suelo: '#a4674a', fondo: [p] });
  puertaR(k.mm, k.m, Q, h(p), 1, new Color('#6b4028'), new Color(C), 3);
  for (const u of [l + 0.12, r - 0.28]) k.caja(u, u + 0.16, 0.05, 2.4, -0.22, -0.06, BLANCO, MAT.enfoscado, k.mm);
}

/** Bar de las piscinas: ventanas altas y apaisadas y puerta blanca. */
function bar(k: Kit) {
  for (const [a, b] of [[0.1, 1.4], [2.5, 4.1], [7.3, 8.9]]) { k.ventana(a, b, 2.3, 2.85, { carp: BLANCO, metal: true, alfeizar: ALF, prof: 0.14 }); k.caja((a + b) / 2 - 0.025, (a + b) / 2 + 0.025, 2.3, 2.85, -0.11, -0.04, BLANCO, MAT.metal); }
  k.puerta(4.7, 6.0, 2.15, 1, BLANCO);
}
/** Porche acristalado de las piscinas. */
function cristaleras(k: Kit) {
  for (const [a, b] of [[2.7, 8.1], [8.6, 12.7]]) { k.ventana(a, b, 0.12, 2.5, { carp: OSCURO, metal: true, prof: 0.14 }); const n = Math.round((b - a) / 1.35); for (let i = 1; i < n; i++) { const u = a + ((b - a) * i) / n; k.caja(u - 0.03, u + 0.03, 0.12, 2.5, -0.12, -0.03, OSCURO, MAT.metal); } }
}

/** Pilastras de la nave de paneles crema. */
function pilastras(k: Kit) { const L = k.P.L, n = Math.max(1, Math.round(L / 5)), A = k.c.ale - k.g; for (let i = 0; i <= n; i++) { const u = Math.max(0.2, Math.min(L - 0.2, (L * i) / n)); k.caja(u - 0.2, u + 0.2, pie(k, u) - 0.4, A - 0.05, 0, 0.07, '#6f6656', MAT.hormigon, k.mm); } }
function naveCremaFrente(k: Kit) { porton(k, 7.61, 14.07, 5.0, '#22583c'); const L = k.P.L, A = k.c.ale - k.g; for (const u of [0.2, 5.0, 7.36, 14.32, L - 0.2]) k.caja(u - 0.2, u + 0.2, pie(k, u) - 0.4, A - 0.05, 0, 0.07, '#6f6656', MAT.hormigon, k.mm); }

/** Nave parda del cruce: cuatro ventanucos altos en el costado que mira al camino. */
function naveParda(k: Kit) {
  const A = k.c.ale - k.g; for (const u of [18.7, 24.5, 31.8, 37.3]) { const y = Math.min(A - 0.85, pie(k, u) + 2.0); k.ventana(u - 0.4, u + 0.4, y, y + 0.55, { carp: OSCURO, prof: 0.2 }); }
  k.caja(0, k.P.L, A - 0.2, A - 0.04, 0, 0.05, '#8a4c3a', MAT.barro);
}

// ---------------------------------------------------------------- centro hípico
const GLIFOS = LETRAS as unknown as Record<string, [number, number[][]]>;
/** Rótulo centrado en `u`, con letras de altura `h`. */
function rotulo(k: Kit, t: string, u: number, y: number, h: number, c: string) {
  const an = (ch: string) => (GLIFOS[ch]?.[0] ?? 0.4) * h, area = (q: Vector2[]) => ShapeUtils.area(q); let x = u - [...t].reduce((q, ch) => q + an(ch), 0) / 2;
  k.m.con(MAT.plastico, () => { for (const ch of t) {
    const cs = (GLIFOS[ch]?.[1] ?? []).map((l) => Array.from({ length: l.length / 2 }, (_, i) => new Vector2(l[i * 2], l[i * 2 + 1]))), mayor = [...cs].sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0];
    if (mayor) { const sg = Math.sign(area(mayor)), H = cs.filter((q) => Math.sign(area(q)) !== sg); for (const f of cs.filter((q) => Math.sign(area(q)) === sg)) { const hu = H.filter((q) => q.every((v) => v.x >= Math.min(...f.map((e) => e.x)) && v.x <= Math.max(...f.map((e) => e.x)) && v.y >= Math.min(...f.map((e) => e.y)) && v.y <= Math.max(...f.map((e) => e.y)))), v = [...f, ...hu.flat()];
      for (const tr of ShapeUtils.triangulateShape(f, hu)) { const [a, b, d] = tr.map((i): V3 => k.P.en(k.s(x + v[i].x * h), k.g + y + v[i].y * h, 0.03)); k.m.tri(a, b, d, c, [k.P.nx, 0, k.P.nz]); } } }
    x += an(ch);
  } });
}
const VERDE = '#4d7a57';
function hipicaCostado(k: Kit) { const A = k.c.ale - k.g, L = k.P.L; k.caja(0, L, A - 1.5, A - 0.04, 0, 0.04, VERDE, MAT.metal); k.m.con(MAT.metal, () => { for (let u = 0.3; u < L; u += 0.6) k.P.caja(k.m, k.s(u + 0.06), k.s(u), k.g + A - 1.48, k.g + A - 0.06, 0.04, 0.06, '#426b4b', false); }); }
function hipicaHastial(k: Kit) { const c = k.P.L / 2, A = k.c.ale - k.g; rotulo(k, 'CENTRO', c, A - 0.75, 0.6, '#3c5f45'); rotulo(k, 'HÍPICO', c, A - 1.65, 0.6, '#3c5f45'); rotulo(k, 'LETUX', c, A - 2.55, 0.6, '#3c5f45'); }

export const DETALLES_CARRETERA2: Record<string, Lado[]> = {
  '4498202XL8649G_part1': [{ v: [343.6, -272.5, 334.4, -267.1], off: 0, f: artal54 }],
  '4498205XL8649G_part2': [{ v: [336.6, -263.2, 330, -259.2], off: 0, f: artal52b }],
  '4498204XL8649G_part6': [{ v: [360.6, -295, 350.4, -289], off: 0, f: artal58 }, { v: [350.4, -289, 355.8, -280.5], off: 0, f: (k) => k.baranda(0.02, 0.9, 3.1, 0.5, { losa: '#c9bda6', c: OSCURO }) }],
  '4397310XL8649G_part3': [{ v: [322.8, -277.8, 325.9, -281.6], off: 0, f: artal55 }],
  '4400101XL8649G_part2': [{ v: [309.8, -373.2, 319.9, -374.3], off: 0, f: bar }],
  '4400101XL8649G_part8': [{ v: [295.9, -371.7, 309.8, -373.2], off: 0, f: cristaleras }],
  '50140A00800061_part1': [{ v: [223.3, -278.5, 239.4, -290.4], off: 0, f: naveCremaFrente }, ...([[221.7, -314.6, 205.5, -302.7], [205.5, -302.7, 223.3, -278.5], [239.4, -290.4, 221.7, -314.6]] as Seg[]).map((v) => ({ v, off: 0, f: pilastras }))],
  '002500100XL86F_part1': [{ v: [129.8, -282.1, 112.4, -243.3], off: 0, f: naveParda }],
  '4400101XL8649G_part4': [{ v: [454.4, -422.8, 475.6, -430.2], off: 0, f: hipicaHastial }, { v: [441.1, -460.8, 454.4, -422.8], off: 0, f: hipicaCostado }, { v: [475.6, -430.2, 462.3, -468.2], off: 0, f: hipicaCostado }],
};

// ---------------------------------------------------------------- calle
export function mallaCarretera2(d: Datos, m: Malla, segs: Seg[]) {
  if (d.origen.lat !== 41.2551) return;
  const suelo = (x: number, z: number) => alturaTerreno(d, x, z);
  const tope = (x: number, z: number, r = 0.1) => segs.push([x - r, z, x + r, z], [x, z - r, x, z + r]);
  /** Pilares a paso fijo sobre una línea quebrada; `salta` deja libres los portones. */
  const pilares = (p: number[], paso: number, g: number, alto: number, c: string, tapa: string, mat: number, salta?: Seg) => {
    for (let i = 0; i + 3 < p.length; i += 2) { const [a, b, e, f] = p.slice(i, i + 4), L = Math.hypot(e - a, f - b), n = Math.max(1, Math.round(L / paso)), u = (e - a) / L, v = (f - b) / L;
      for (let k = i ? 1 : 0; k <= n; k++) { const x = a + ((e - a) * k) / n, z = b + ((f - b) * k) / n, y = suelo(x, z); if (salta && x > salta[0] && x < salta[2] && z > salta[1] && z < salta[3]) continue; m.con(mat, () => { prisma(m, x, z, u, v, g, g, y - 0.4, y + alto, c); prisma(m, x, z, u, v, g + 0.08, g + 0.08, y + alto, y + alto + 0.07, tapa); }); } }
  };
  // Artal 53: pilares anchos de la misma piedra entre los paños de reja.
  pilares([304.6, -251, 318.6, -270.6], 4, 0.55, 1.85, '#b89a72', '#cdb48c', MAT.piedra);
  // Parcela del cruce: pilares algo más altos que la tapia.
  pilares([45, -223, 42, -245, 44, -253, 50, -257, 97, -267.5, 107, -236, 104, -208], 4.2, 0.34, 2.55, '#eceae4', '#d9d6cd', MAT.enfoscado, [90.7, -269, 94.4, -265]);

  // Artal 55: dos portones de chapa entre pilares de ladrillo; el pequeño, con tejadillo de teja.
  const puerta = (a: P2, b: P2, alto: number, techo: boolean) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / L, v = (b[1] - a[1]) / L, g = Math.max(suelo(...a), suelo(...b)), cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
    for (const [x, z] of [a, b]) { m.marco = { ox: x, oz: z, ux: u, uz: v, tipo: 4, L: 0.42 }; prisma(m, x, z, u, v, 0.42, 0.42, suelo(x, z) - 0.4, g + alto, LADR); m.marco = null; if (!techo) m.con(MAT.piedra, () => prisma(m, x, z, u, v, 0.5, 0.5, g + alto, g + alto + 0.08, '#cbb79a')); tope(x, z, 0.21); }
    if (!techo) return;
    m.con(MAT.madera, () => prisma(m, cx, cz, u, v, L + 0.42, 0.16, g + alto, g + alto + 0.37, '#6b4a32'));
    const e = (s: number, w: number, y: number): V3 => [cx + u * s - v * w, g + alto + y, cz + v * s + u * w], H = L / 2 + 0.4;
    m.con(MAT.teja, () => { for (const s of [1, -1]) m.quad(e(-H, 0.55 * s, 0.14), e(H, 0.55 * s, 0.14), e(H, 0, 0.44), e(-H, 0, 0.44), '#b9714c', [-v * s * 0.45, 0.9, u * s * 0.45]); });
    m.con(MAT.madera, () => { for (const s of [1, -1]) { m.quad(e(-H, 0.55 * s, 0.13), e(H, 0.55 * s, 0.13), e(H, 0, 0.42), e(-H, 0, 0.42), '#7a5a40', [v * s * 0.3, -0.95, -u * s * 0.3]); m.tri(e(H * s, 0.55, 0.14), e(H * s, -0.55, 0.14), e(H * s, 0, 0.44), '#8a6a4c', [u * s, 0, v * s]); } });
  };
  puerta([318.7, -270.8], [320.9, -273.7], 2.2, true); puerta([323.9, -277.8], [326.5, -281.2], 2.15, false);
  // El azulejo del 61, en lo alto del pilar derecho del portón.
  { const P = new Pared(326.5 + 0.794 * 0.212 + 0.607 * 0.21, -281.2 + 0.607 * 0.212 - 0.794 * 0.21, -0.607, 0.794, 0.42); placa(m, P, [], 61, Math.max(suelo(323.9, -277.8), suelo(326.5, -281.2)), undefined, { en: 'pared', a: 0.21, b: 1.92, est: 'b' }); }
  // Paneles ciegos de chapa sobre el murete.
  m.con(MAT.metal, () => { for (const [a, b, e, f] of [[321.25, -274.2, 323.6, -277.4], [326.8, -281.6, 334.2, -291.6]]) { const L = Math.hypot(e - a, f - b), n = Math.round(L / 2), u = (e - a) / L, v = (f - b) / L; for (let k = 0; k < n; k++) { const x = a + ((e - a) * (k + 0.5)) / n, z = b + ((f - b) * (k + 0.5)) / n, y = suelo(x, z) + 1.12; prisma(m, x, z, u, v, L / n - 0.1, 0.03, y + 0.05, y + 0.8, '#8d9296'); } for (let k = 0; k <= n; k++) { const x = a + ((e - a) * k) / n, z = b + ((f - b) * k) / n, y = suelo(x, z); prisma(m, x, z, u, v, 0.06, 0.06, y + 0.9, y + 1.98, '#7c8186'); } } });

  // Finca de la nave gris: pilares del portón.
  for (const [x, z] of [[374.95, -311.02], [377.95, -312.88]] as P2[]) { const y = suelo(x, z); m.con(MAT.hormigon, () => prisma(m, x, z, 0.85, -0.527, 0.4, 0.4, y - 0.4, y + 2.45, '#9f9c95')); tope(x, z, 0.2); }

  m.con(MAT.metal, () => { for (const t of [0.02, 0.5, 0.98]) { const x = 375.1 + 2.7 * t, z = -311.14 - 1.66 * t, y = suelo(x, z); prisma(m, x, z, 0.852, -0.524, 0.05, 0.13, y + 0.05, y + 2.18, '#4d6379'); } });

  // Dos postes oxidados con las piedras amontonadas al pie.
  for (const [x, z] of [[366.3, -324.8], [367.3, -326.5]] as P2[]) { const y = suelo(x, z); m.con(MAT.metal, () => poste(m, x, z, y - 0.3, y + 2.2, 0.09, '#7a4a30')); tope(x, z);
    m.con(MAT.piedra, () => { for (let k = 0; k < 9; k++) { const r = (i: number) => azar(x * 3.1 + k * 7.7 + i * 2.3), a = r(1) * 6.283, q = 0.15 + r(2) * 0.6, t = 0.12 + r(3) * 0.13, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; bola(m, X, suelo(X, Z) + t * 0.45 + (q < 0.35 ? 0.12 : 0), Z, t, '#a39a88'); } }); }

  // Palmera del jardín del 55: estípite anillado y corona de palmas arqueadas.
  { const x = 325.9, z = -295.3, g = suelo(x, z), T = 6.4;
    m.con(MAT.corteza, () => { for (let i = 0; i < 16; i++) { const y0 = g - 0.6 + ((T + 0.6) * i) / 16, w = 0.44 - 0.1 * (i / 16) + (i % 2 ? 0.035 : 0), a = i * 0.4; prisma(m, x, z, Math.cos(a), Math.sin(a), w, w, y0, y0 + (T + 0.6) / 16, i % 2 ? '#8a7355' : '#7a6448'); } });
    m.con(MAT.hoja, () => { for (let k = 0; k < 30; k++) { const r = (i: number) => azar(k * 5.3 + i * 1.9), a = k * 2.399, el = 1.25 - (k / 30) * 1.75, L = 2.2 + r(1) * 0.5, c = k > 24 ? '#8c8450' : ['#4f6b37', '#5b7a3e', '#48622f'][k % 3], dx = Math.cos(a), dz = Math.sin(a), N = 5;
      const p = (t: number): V3 => [x + dx * Math.cos(el) * L * t, g + T + Math.sin(el) * L * t - 1.35 * t * t, z + dz * Math.cos(el) * L * t], an = (t: number) => 0.06 + 0.34 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.08));
      for (let i = 0; i < N; i++) { const A = p(i / N), B = p((i + 1) / N), wa = an(i / N), wb = i === N - 1 ? 0.02 : an((i + 1) / N); for (const s of [1, -1]) m.quad(A, B, [B[0] - dz * wb * s, B[1] - wb * 0.55, B[2] + dx * wb * s], [A[0] - dz * wa * s, A[1] - wa * 0.55, A[2] + dx * wa * s], c, [-dz * s * 0.4, 0.9, dx * s * 0.4]); } } });
    tope(x, z, 0.2); }

  // Farolas altas del aparcamiento del polideportivo (la última, de dos brazos), delante del seto.
  for (const [x, z, dos] of [[382.5, -383, 0], [397.8, -389.6, 0], [415.6, -395.9, 0], [432.4, -402, 1]]) { const y = suelo(x, z), u = 0.32, v = 0.947; m.con(MAT.metal, () => { poste(m, x, z, y - 0.3, y + 4.2, 0.15, '#9aa0a3'); poste(m, x, z, y + 4.2, y + 8.4, 0.1, '#9aa0a3'); for (const s of dos ? [1, -1] : [1]) { prisma(m, x + u * 0.45 * s, z + v * 0.45 * s, u, v, 0.9, 0.06, y + 8.32, y + 8.38, '#9aa0a3'); prisma(m, x + u * 1.1 * s, z + v * 1.1 * s, u, v, 0.6, 0.24, y + 8.29, y + 8.4, '#4a4e52'); } }); tope(x, z); }
  // Barandilla verde baja delante del seto.
  m.con(MAT.metal, () => { for (const [a, b, e, f] of [[372.2, -381.9, 382, -384.6], [387, -386.2, 421.4, -397.9], [421.4, -397.9, 448, -407.4]]) { const L = Math.hypot(e - a, f - b), n = Math.round(L / 2), u = (e - a) / L, v = (f - b) / L; for (let k = 0; k <= n; k++) { const x = a + ((e - a) * k) / n, z = b + ((f - b) * k) / n, y = suelo(x, z); poste(m, x, z, y - 0.2, y + 0.75, 0.05, '#3f6e4c'); if (k < n) { const X = a + ((e - a) * (k + 1)) / n, Z = b + ((f - b) * (k + 1)) / n, y2 = suelo(X, Z); for (const h of [0.4, 0.72]) for (const s of [1, -1]) m.quad([x, y + h - 0.02, z], [X, y2 + h - 0.02, Z], [X, y2 + h + 0.02, Z], [x, y + h + 0.02, z], '#3f6e4c', [-v * s, 0, u * s]); } } segs.push([a, b, e, f]); } });

  // Panel del polideportivo: dos pilares de ladrillo y paño blanco de remate curvo. El rótulo no se lee y se deja liso.
  { const x = 369.5, z = -383, u = 0.7071, v = -0.7071, g = suelo(x, z), W = 1.15, en = (s: number, y: number, w: number): V3 => [x + u * s - v * w, g + y, z + v * s + u * w];
    for (const s of [-W - 0.2, W + 0.2]) { const [X, , Z] = en(s, 0, 0); m.marco = { ox: X, oz: Z, ux: u, uz: v, tipo: 4, L: 0.4 }; prisma(m, X, Z, u, v, 0.4, 0.4, g - 0.4, g + 2.1, '#a5523c'); m.marco = null; }
    m.con(MAT.enfoscado, () => { const n = 10, y = (s: number) => 2.15 + 0.35 * (1 - (s / W) ** 2); for (let i = 0; i < n; i++) { const a = -W + (2 * W * i) / n, b = a + (2 * W) / n; for (const w of [0.09, -0.09]) m.quad(en(a, 0.55, w), en(b, 0.55, w), en(b, y(b), w), en(a, y(a), w), BLANCO, [-v * Math.sign(w), 0, u * Math.sign(w)]); m.quad(en(a, y(a), 0.09), en(b, y(b), 0.09), en(b, y(b), -0.09), en(a, y(a), -0.09), BLANCO, [0, 1, 0]); m.quad(en(a, 0.55, 0.09), en(b, 0.55, 0.09), en(b, 0.55, -0.09), en(a, 0.55, -0.09), '#c9c6be', [0, -1, 0]); } });
    segs.push([x - u * 1.55, z - v * 1.55, x + u * 1.55, z + v * 1.55]); }
}
