// Ermita de la Virgen de los Dolores. Planta del Catastro (nave y tres ábsides en trébol); alturas estimadas con las fotos libres de Wikimedia
// Commons sobre el ancho real de la fachada (10,2 m) y contrastadas con el láser del IGN (nave, 10 a 11 m; linterna, 18 m con la cruz).
import { MAT, type Malla, type V3 } from './malla';
import type { Segmento } from './edificios';
import { kit } from './kit';
import { al, APLANTILLADO, arco, cuadro, LABRADA, LADRILLO, obra, type P2, Plano, tono, torno, tubo, vano } from './obra';
import { teja } from './carpinteria';
import { ancho, corre, esquina, lados, MAMPUESTO } from './cantera';

const PIEDRA = '#b9a183', SILLAR = ['#b8a384', '#ad9878', '#c0ac8e'], LAD = '#b48f69', LAD2 = '#bf9c76', CORN = '#b99d76', ARENISCA = '#94805f', CLARA = '#c0ab84', TEJA = '#978993', TEJAS = ['#a88a68', '#b39675', '#97795a', '#a07c5a'], PUERTA = ['#4a2a20', '#54301f', '#43261d'];

export function ermita(m: Malla, d: Malla, suelo: (x: number, z: number) => number, segs: Segmento[]) {
  const K = kit(m, d, segs), O = obra(m, d), c: P2 = [143.4, 534], y = suelo(162.6, 534.6) + 0.06, pie = y - 0.1;
  const muroCorrido = (r: P2[], h0: number, h1: number, col: string, salvo: number[] = []) => { let u = 0; r.forEach((a, k) => { const P = lados(r, y)[k], b = r[(k + 1) % r.length]; if (!salvo.includes(k)) { m.marco = { ox: P.a[0] - P.u[0] * u, oz: P.a[1] - P.u[2] * u, ux: P.u[0], uz: P.u[2], tipo: MAMPUESTO, L: pie }; P.rect(m, 0, P.L, h0, h1, 0, col); m.marco = null; } u -= P.L; segs.push([a[0], a[1], b[0], b[1]]); }); };
  const alero = (r: P2[], h: number, v: number, salvo: number[] = []) => lados(r, y).forEach((Q, k) => { if (!salvo.includes(k)) O.tejas(Q, 0, Q.L, h, v + 0.07, 0.27, TEJAS); });
  const COR: P2[] = [[0, 0], [0.04, 0.02], [0.04, 0.3], [0.1, 0.33], [0.2, 0.5], [0.2, 0.62], [0.26, 0.65], [0.4, 0.85], [0.4, 0.95]];

  // ---------- ábsides en trébol y nave ----------
  const trebol: P2[] = [[148.3, 538.9], [147.7, 540.7], [146.4, 541.7], [144.8, 542.5], [143.5, 542.6], [141.9, 542.2], [140.3, 541.1], [139.1, 539.6], [138.9, 538.1],
    [137.4, 537.7], [135.6, 536.2], [134.9, 534.5], [134.9, 532.7], [136, 530.6], [137.6, 529.5], [139.9, 528.8], [140.9, 527], [143.1, 525.3], [145.2, 525.3], [147.3, 526.2], [148.3, 527.2], [149, 529.2]];
  const W = 8.6, nT = trebol.length;
  muroCorrido(trebol, -3, W, PIEDRA, [nT - 1]); corre(m, trebol, COR, y + W, CORN, APLANTILLADO, y, [nT - 1]); K.aPunta(trebol, y + W + 0.98, [c[0], y + 12.6, c[1]], TEJA, 0.42); alero(trebol, W + 0.95, 0.42, [nT - 1]);
  const oculo = (k: number) => { const Q = lados(trebol, y)[k], e = Q.L / 2; Q.con(m, MAT.vidrio, () => Q.fondo(m, arco(e, 7.1, 0.3, 0, Math.PI * 1.9, 19), 0.012, '#2b2a2a')); O.rosca(Q, e, 7.1, 0.3, 0.2, 0.05, 16, [LAD, LAD2], { a1: Math.PI * 2 }); O.reja(Q, e - 0.2, e + 0.2, 6.92, 7.28, 0.03, 0.2, [], '#3a322c', 0.008); };
  oculo(4); oculo(17);
  const nave: [P2, P2, P2, P2] = [[147, 538.85], [160.2, 539.47], [160.9, 529.87], [147.6, 529.15]], LN = lados(nave, y, pie);
  corre(m, nave, COR, y + W, CORN, APLANTILLADO, y, [1, 3]); K.dosAguas(nave, y + W + 0.98, [145, 533.95], [160.55, 534.67], y + 11.15, TEJA, 0.42); for (const k of [0, 2]) O.tejas(LN[k], 0, LN[k].L, W + 0.95, 0.49, 0.27, TEJAS);
  for (const k of [0, 2]) { const Q = LN[k], X = (s: number) => (k === 0 === Q.a[0] < 150 ? s : Q.L - s), hv = [3, 6.9, 10.8].map(X); segs.push([nave[k][0], nave[k][1], nave[(k + 1) % 4][0], nave[(k + 1) % 4][1]]);
    O.paño(Q, MAMPUESTO, cuadro(0, Q.L, -3, W), hv.map((s) => cuadro(s - 0.3, s + 0.3, 6.55, 7.55)), PIEDRA, 0.25);
    for (const s of hv) { Q.con(m, LADRILLO, () => { for (const [a, b, e, f] of [[s - 0.52, s - 0.3, 6.45, 7.75], [s + 0.3, s + 0.52, 6.45, 7.75], [s - 0.3, s + 0.3, 7.55, 7.75], [s - 0.3, s + 0.3, 6.45, 6.55]]) Q.caja(m, a, b, e, f, 0, 0.025, LAD2); }); Q.con(m, MAT.vidrio, () => Q.rect(m, s - 0.3, s + 0.3, 6.55, 7.55, -0.24, '#3b4a5a')); Q.con(m, MAT.madera, () => { Q.caja(m, s - 0.3, s - 0.25, 6.55, 7.55, -0.24, -0.2, '#5d4030'); Q.caja(m, s + 0.25, s + 0.3, 6.55, 7.55, -0.24, -0.2, '#5d4030'); }); }
    for (const s of [4.95, 8.85].map(X)) { // contrafuerte de ladrillo con su tejadillo
      Q.con(m, LADRILLO, () => { Q.caja(m, s - 0.33, s + 0.33, -3, 7.75, 0, 0.62, LAD2); for (const g of [-0.33, 0.33]) m.tri(Q.en(s + g, 7.75, 0), Q.en(s + g, 7.75, 0.62), Q.en(s + g, 8.25, 0), LAD2, Q.dir(g, 0, 0)); }); m.con(MAT.teja, () => m.quad(Q.en(s - 0.38, 7.7, 0.72), Q.en(s + 0.38, 7.7, 0.72), Q.en(s + 0.38, 8.33, 0), Q.en(s - 0.38, 8.33, 0), TEJA, [0, 1, 0])); d.con(MAT.barro, () => { for (const g of [-0.25, 0, 0.25]) teja(d, Q.en(s + g, 7.73, 0.75), Q.en(s + g, 8.36, 0.02), 0.11, tono(TEJAS[1], al(s + g), 0.2), 5); });
    } }

  // ---------- cimborrio y linterna ----------
  { const oct = (a: number): P2[] => Array.from({ length: 8 }, (_, k): P2 => { const t = 0.06 + Math.PI / 8 + (k * Math.PI) / 4, r = a / Math.cos(Math.PI / 8); return [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r]; }), ci = oct(4), li = oct(0.85);
    lados(ci, y, y).forEach((Q) => Q.con(m, LADRILLO, () => Q.rect(m, 0, Q.L, 9.6, 11.75, 0, LAD2))); corre(m, ci, [[0, 0], [0.08, 0.04], [0.08, 0.14], [0.18, 0.18], [0.18, 0.28]], y + 11.7, LAD, LADRILLO); K.aPunta(ci, y + 12.02, [c[0], y + 13.75, c[1]], TEJA, 0.3); alero(ci, 11.99, 0.28);
    // Limas del cimborrio con teja vidriada verde y azul.
    const e8 = ancho(ci, 0.3); d.con(MAT.barro, () => e8.forEach((p, k) => { const n = 9; for (let i = 0; i < n; i++) { const q = (f: number): V3 => [p[0] + (c[0] - p[0]) * f, y + 12.06 + 1.73 * f, p[1] + (c[1] - p[1]) * f]; teja(d, q((i / n) * 0.8 - 0.01), q(((i + 1) / n) * 0.8 + 0.02), 0.1, tono(['#4d6b52', '#8b8058', '#46596b', '#5f7a52'][(i + k) % 4], al(i * 3 + k), 0.2), 5); } }));
    lados(li, y, y).forEach((Q) => { const e = Q.L / 2; O.paño(Q, LADRILLO, cuadro(0, Q.L, 12.9, 15.9), [cuadro(e - 0.17, e + 0.17, 13.7, 15.1)], LAD2, 0.08); Q.con(m, MAT.enfoscado, () => Q.rect(m, e - 0.17, e + 0.17, 13.7, 15.1, -0.07, '#c9c6bd')); Q.con(m, LADRILLO, () => { for (const s of [-0.03, Q.L - 0.11]) Q.caja(m, s, s + 0.14, 13.45, 15.5, 0, 0.06, LAD); }); });
    corre(m, li, [[0.02, 0], [0.12, 0.05], [0.12, 0.15], [0.02, 0.22]], y + 13.3, LAD, LADRILLO); corre(m, li, [[0, 0], [0.1, 0.05], [0.1, 0.13], [0.04, 0.16], [0.04, 0.3], [0.14, 0.36], [0.22, 0.5], [0.3, 0.55], [0.3, 0.65]], y + 15.45, LAD, LADRILLO); K.aPunta(li, y + 16.15, [c[0], y + 16.75, c[1]], TEJA, 0.34); alero(li, 16.12, 0.3);
    O.cruz([c[0], y + 16.7, c[1]], [0, 0, 1], 0.95, 0.5, true, 0.02);
  }

  // ---------- hastial de la portada ----------
  const frente: P2[] = [[160.2, 539.75], [161.3, 539.8], [162, 529.65], [160.9, 529.6]], H = 10, F = lados(frente, y, pie), P = F[1], e = P.L / 2;
  frente.forEach((a, k) => { const b = frente[(k + 1) % 4]; segs.push([a[0], a[1], b[0], b[1]]); });
  const puerta = vano(e, 2.54, 0, 3.92, 26), nicho = vano(e, 0.64, 5.87, 7, 16);
  O.paño(P, MAMPUESTO, cuadro(0, P.L, -3, H), [puerta, nicho], PIEDRA, [0, 0.4]); for (const k of [0, 2, 3]) F[k].con(m, MAMPUESTO, () => F[k].rect(m, 0, F[k].L, -3, H, 0, PIEDRA));
  for (const [Q, s, g, p] of [[P, 0, 1, 0], [P, P.L, -1, 1], [F[2], 0, 1, 0], [F[0], F[0].L, -1, 1]] as [Plano, number, number, number][]) esquina(m, Q, s, g, 0, H, SILLAR, Q === P ? 0.95 : 0.5, 0.55, p);
  // Piedras más blancas de la reparación, en la parte alta del paño.
  P.con(m, LABRADA, () => { for (let i = 0; i < 46; i++) { const a = al(i * 3.7), b = al(i * 5.9 + 2), s = e - 2.6 + 5.6 * a, h = 7.7 + 1.9 * b - 0.25 * Math.abs(s - e), w = 0.13 + 0.16 * al(i * 7.3), g = 0.07 + 0.05 * al(i * 11.1); P.fondo(m, Array.from({ length: 8 }, (_, k): P2 => { const t = (k * Math.PI) / 4, r = 0.78 + 0.35 * al(i * 13 + k * 3.1); return [s + Math.cos(t) * w * r, h + Math.sin(t) * g * r]; }), 0.012, tono('#d3c8b4', al(i * 2.3), 0.1)); } });
  { // Cornisa: ladrillo a sardinel, dos nacelas y corona; los extremos son piezas lisas de piedra.
    const V: P2[] = [[0, 0], [0.05, 0.02], [0.05, 0.45], [0.09, 0.47], [0.13, 0.6], [0.22, 0.72], [0.24, 0.76], [0.24, 0.98], [0.28, 1], [0.34, 1.14], [0.44, 1.22], [0.48, 1.26], [0.48, 1.42]]; corre(m, frente, V, y + H, CORN, APLANTILLADO, y);
    for (const [s0, s1, i0, i1] of [[0, 0.95, 1, 0], [P.L - 0.95, P.L, 0, 1]]) P.con(m, LABRADA, () => P.moldura(m, [[s0, H], [s1, H]], V.map(([v, h]): P2 => [v + 0.006, h]), '#c3b291', { esq0: i0, esq1: i1 }));
    const r = ancho(frente, 0.5), al0 = y + H + 1.45, cu: [P2, P2] = [[(frente[0][0] + frente[1][0]) / 2, 539.2], [(frente[2][0] + frente[3][0]) / 2, 530.2]]; m.con(MAT.teja, () => { const v = (p: P2, h: number): V3 => [p[0], h, p[1]], a = al0 + 0.3; m.quad(v(r[1], al0), v(r[2], al0), v(cu[1], a), v(cu[0], a), TEJA, [0, 1, 0]); m.quad(v(r[3], al0), v(r[0], al0), v(cu[0], a), v(cu[1], a), TEJA, [0, 1, 0]); m.tri(v(r[0], al0), v(r[1], al0), v(cu[0], a), TEJA, [0, 1, 0]); m.tri(v(r[2], al0), v(r[3], al0), v(cu[1], a), TEJA, [0, 1, 0]); });
    F.forEach((Q) => O.tejas(Q, -0.5, Q.L + 0.5, H + 1.42, 0.57, 0.27, TEJAS, 0.1)); }
  // Espadaña pequeña de ladrillo sobre el tejado, a la derecha: machón alto y medio más bajo delante.
  { const q = (s: number, v: number): P2 => { const p = P.en(s, 0, v); return [p[0], p[2]]; }; for (const [s0, s1, h1] of [[9.1, 9.65, 13], [8.8, 9.1, 12.45]]) { const r = [q(s0, -0.2), q(s1, -0.2), q(s1, -0.95), q(s0, -0.95)]; lados(r, y).forEach((Q) => Q.con(m, LADRILLO, () => Q.rect(m, 0, Q.L, H + 1.3, h1, 0, LAD))); corre(m, r, [[0, 0], [0.05, 0.02], [0.05, 0.1], [0, 0.12]], y + h1 - 0.12, LAD2, LADRILLO); K.inclinado(r, r.map(() => y + h1), TEJA); } }

  // ---------- portada ----------
  P.con(m, LABRADA, () => {
    // Arco de dovelas claras con su moldura, sobre jambas e impostas.
    for (const g of [-1, 1]) { const a = Math.min(e + g * 1.27, e + g * 2.03), b = a + 0.76; let h = -0.2; for (let i = 0; h < 2.45; i++) { const t = Math.min(2.5, h + 0.42 + 0.12 * al(i + g)); P.caja(m, a, b, h + 0.006, t - 0.006, 0, 0.1, tono(CLARA, al(i * 3.1 + g), 0.12), 0.008); h = t; } P.derrame(m, cuadro(e - 1.27, e + 1.27, 0, 2.62), 0.1, -0.35, CLARA); P.caja(m, a - 0.03, b + 0.03, 2.48, 2.56, 0, 0.15, CLARA, 0.01); P.caja(m, a - 0.06, b + 0.06, 2.56, 2.66, 0, 0.2, CLARA, 0.015); }
  });
  O.rosca(P, e, 2.65, 1.27, 0.62, 0.1, 13, [CLARA, '#c8b48e', '#b8a27a'], { tipo: LABRADA, base: -0.35, junta: 0.012 }); P.con(m, LABRADA, () => P.moldura(m, arco(e, 2.65, 1.89, Math.PI, 0, 30), [[0.1, 0], [0.15, 0.01], [0.18, 0.06], [0.18, 0.12], [0, 0.14]], CLARA, { suave: true }));
  P.con(m, LABRADA, () => {
    const A = ARENISCA; // pilastras dobles cajeadas, basas y entablamento quebrado de arenisca verdosa
    for (const g of [-1, 1]) for (const [a, b, v] of [[1.98, 2.37, 0.3], [2.37, 2.74, 0.16]]) { const s0 = Math.min(e + g * a, e + g * b), s1 = Math.max(e + g * a, e + g * b); P.caja(m, s0 - 0.04, s1 + 0.04, -0.3, 0.8, 0, v + 0.1, A, 0.015); P.caja(m, s0 - 0.08, s1 + 0.08, 0.8, 0.92, 0, v + 0.15, A, 0.02); P.caja(m, s0, s1, 0.92, 5.02, 0, v - 0.03, A); for (const [x, z] of [[s0, s0 + 0.08], [s1 - 0.08, s1]]) P.caja(m, x, z, 0.92, 5.02, v - 0.03, v, A, 0.006); P.caja(m, s0, s1, 0.92, 1.05, v - 0.03, v + 0.03, A, 0.01); }
    const q = (c1: number, v1: number, v2: number, f: number): P2[] => [[e - 2.74 - c1, 0], [e - 2.74 - c1, v1], [e - 2.4, v1], [e - 2.4, v2], [e - 1.96, v2], [e - 1.96, f], [e + 1.96, f], [e + 1.96, v2], [e + 2.4, v2], [e + 2.4, v1], [e + 2.74 + c1, v1], [e + 2.74 + c1, 0]];
    P.imposta(m, q(0, 0.16, 0.3, 0.12), [[0, 0], [0.04, 0.02], [0.06, 0.07], [0.06, 0.14], [0, 0.16], [0, 0.44], [0.05, 0.47], [0.09, 0.56], [0.15, 0.6], [0.2, 0.68], [0.2, 0.75]], 4.98, A);
  });
  P.con(m, LABRADA, () => { const A = ARENISCA; P.fondo(m, nicho, -0.38, '#9c8c68'); P.moldura(m, [[e - 0.32, 5.87], ...arco(e, 6.68, 0.32, Math.PI, 0, 18), [e + 0.32, 5.87]], [[0, 0], [0.06, 0.01], [0.06, 0.11], [0.03, 0.14], [0, 0.14]], A, { suave: true, tapas: true }); P.caja(m, e - 0.55, e + 0.55, 5.74, 5.87, 0, 0.2, A, 0.02); });
  // Puerta de tablas oscuras, dos hojas, con seis herrajes.
  for (const g of [-1, 1]) { const a = Math.min(e, e + g * 1.27), b = a + 1.27; O.hojaTablas(P, a + 0.01, b - 0.01, 0.03, (s) => 2.65 + Math.sqrt(Math.max(0, 1.27 ** 2 - (s - e) ** 2)), -0.3, 7, PUERTA); P.con(m, MAT.metal, () => { for (const h of [0.95, 1.72, 2.5]) { P.caja(m, a + 0.08, b - 0.1, h - 0.035, h + 0.035, -0.3, -0.28, '#1b1817'); } P.caja(d, e + 0.05, e + 0.13, 1.28, 1.52, -0.3, -0.27, '#1b1817'); }); }
  P.con(m, MAT.madera, () => P.caja(m, e - 0.03, e + 0.03, 0.03, 3.9, -0.3, -0.265, '#3a2119')); P.con(m, LABRADA, () => P.caja(m, e - 1.35, e + 1.35, -0.3, 0.03, -0.4, 0.3, '#b7ab96', 0.01));
  // Panel morado con el nombre de la ermita, banco de piedra y macetón.
  P.con(m, MAT.plastico, () => { P.caja(m, 8.45, 9.1, 1.66, 2.3, 0.02, 0.05, '#c9c4cc'); P.rect(m, 8.48, 9.07, 1.69, 2.27, 0.053, '#6d3a63'); P.rect(d, 8.55, 8.95, 2.12, 2.15, 0.056, '#d8c9d6'); P.rect(d, 8.55, 9, 2.04, 2.07, 0.056, '#d8c9d6'); P.rect(d, 8.84, 9.02, 1.74, 1.88, 0.056, '#9fc0ae'); });
  P.con(m, LABRADA, () => { P.caja(m, 8.25, 9.95, 0.4, 0.5, 0, 0.55, '#a89c88', 0.015); P.caja(m, 8.4, 9.8, -0.3, 0.4, 0, 0.42, '#8f836f'); }); { const o = P.en(7.95, 0, 0.55); m.con(MAT.piedra, () => torno(m, o, [[0.17, -0.05], [0.17, 0.05], [0.1, 0.09], [0.09, 0.18], [0.2, 0.26], [0.26, 0.42], [0.28, 0.5], [0.24, 0.5], [0.22, 0.42], [0.01, 0.4]], 18, '#857d6e')); }
  // Paso de losas de la puerta a la calle.
  m.con(MAT.losa, () => { const n = 24, L = 9.6; for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const v0 = 0.02 + (L * i) / n, v1 = 0.02 + (L * (i + 1)) / n, s0 = e - 1.4 + 0.7 * k, q = (s: number, v: number): V3 => { const p = P.en(s, 0, v); return [p[0], suelo(p[0], p[2]) + 0.035, p[2]]; }; m.quad(q(s0, v0), q(s0 + 0.7, v0), q(s0 + 0.7, v1), q(s0, v1), tono('#b9ad99', al(i * 3 + k), 0.08), [0, 1, 0]); } });

  // ---------- verja de la calle: línea de la foto aérea, pilares de bloque y puerta de dos hojas de la foto del Catastro ----------
  { const BL = '#bfa06f', N = '#1c1d1f', g = (x: number, z: number) => suelo(x, z);
    const pilar = (x: number, z: number, u: P2, h: number, w = 0.42) => { const n: P2 = [-u[1], u[0]], c4 = ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as P2[]).map(([a, b]): P2 => [x + (u[0] * a + n[0] * b) * w / 2, z + (u[1] * a + n[1] * b) * w / 2]), y0 = g(x, z); lados(c4, y0, y0).forEach((Q) => { Q.con(m, 8, () => Q.rect(m, 0, Q.L, -0.4, h, 0, BL)); for (let k = 1; k * 0.2 < h; k++) Q.con(d, MAT.liso, () => Q.rect(d, 0, Q.L, k * 0.2 - 0.006, k * 0.2 + 0.006, 0.003, '#8c7a5c')); }); corre(m, c4, [[0, 0], [0.05, 0.01], [0.05, 0.07], [-0.12, 0.13]], y0 + h, '#a98f68', MAT.piedra); K.inclinado(ancho(c4, -0.12), c4.map(() => y0 + h + 0.13), '#cbbb9f'); return y0 + h + 0.13; };
    const tramo = (a: P2, b: P2) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 4.2)), u: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; segs.push([a[0], a[1], b[0], b[1]]);
      for (let i = 0; i < n; i++) { const p: P2 = [a[0] + (u[0] * L * i) / n, a[1] + (u[1] * L * i) / n], q: P2 = [a[0] + (u[0] * L * (i + 1)) / n, a[1] + (u[1] * L * (i + 1)) / n], ya = Math.min(g(...p), g(...q)), Q = new Plano(p, q, ya, ya), R = new Plano(q, p, ya, ya), top = 0.6 + Math.abs(g(...p) - g(...q)); for (const X of [Q, R]) { X.con(m, LABRADA, () => { X.caja(m, 0, X.L, -0.4, top, -0.1, 0.1, BL); }); X.con(d, MAT.liso, () => { for (let h = 0.2; h < top; h += 0.2) X.rect(d, 0, X.L, h - 0.006, h + 0.006, 0.103, '#8c7a5c'); for (let s = 0.2; s < X.L; s += 0.4) X.rect(d, s - 0.005, s + 0.005, 0, top, 0.103, '#8c7a5c'); }); }
        O.reja(Q, 0.24, Q.L - 0.24, top + 0.08, top + 1.25, 0, 0.13, [], N, 0.008); if (i) pilar(...p, u, 2.05); } pilar(...b, u, 2.05); };
    const A: P2[] = [[161.3, 519.6], [168, 520.6], [169.2, 524.6], [170.6, 529], [171.75, 532.65]], B: P2[] = [[172.15, 535.35], [172.5, 540], [172.3, 545], [171, 549], [168.4, 552.6], [164.4, 555.4]];
    pilar(...A[0], [1, 0], 2.05); for (let k = 0; k + 1 < A.length; k++) tramo(A[k], A[k + 1]); for (let k = 0; k + 1 < B.length; k++) tramo(B[k], B[k + 1]);
    // Puerta: pilares altos con farol, y dos hojas de barrotes con la cabeza en arco, abiertas hacia dentro.
    for (const p of [A[4], B[0]]) { const t = pilar(...p, [0.15, 0.99], 2.65, 0.5); m.con(MAT.metal, () => torno(m, [p[0], t, p[1]], [[0.08, 0], [0.03, 0.05], [0.03, 0.2], [0.09, 0.24]], 8, N)); O.farol([p[0], t + 0.25, p[1]], [1, 0, 0], [0, 0, 1], 0.95); }
    for (const [p, s] of [[A[4], 1], [B[0], -1]] as [P2, number][]) { const Q = new Plano([p[0] - 0.12, p[1] + 0.27 * s], [p[0] - 1.3, p[1] + 0.27 * s], g(...p), 0); m.con(MAT.metal, () => { const top = (q: number) => 1.95 + 0.4 * Math.sin((q / 1.18) * 1.5708); for (let q = 0.02; q < 1.2; q += 0.13) tubo(m, [Q.en(q, 0.06, 0), Q.en(q, top(q), 0)], 0.01, N, 4); tubo(m, Array.from({ length: 9 }, (_, i) => Q.en((i * 1.18) / 8, top((i * 1.18) / 8), 0)), 0.018, N, 4); for (const h of [0.1, 0.95]) tubo(m, [Q.en(0, h, 0), Q.en(1.18, h, 0)], 0.016, N, 4); tubo(m, [Q.en(1.18, 0.05, 0), Q.en(1.18, 2.5, 0)], 0.022, N, 5); }); }
  }
}
