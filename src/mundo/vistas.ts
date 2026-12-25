/** Muros, cierres y franjas de adoquín que faltaban, leídos en Street View (enero de 2025) y situados con el Catastro y la aérea del IGN de 2024.
 *  Las medidas son estimadas sobre la vista: el láser del IGN (2,5 m) no llega a ver muros tan finos. Las tapias de los índices 15, 16, 67 y 302
 *  solo ponen aquí el choque (alto 0,05 en repaso30.json); su obra se dibuja en este archivo. */
import { azar } from '../datos';
import { Malla, MAT, type V3 } from './malla';
import { arbusto, bola, prisma } from './piezas';
import type { Segmento } from './edificios';
import { saltado } from './casas/artal';
import type { Kit } from './casas/detalle';

type P2 = [number, number];
type Suelo = (x: number, z: number) => number;
type Hueco = { a: number; b: number; alto: (s: number) => number; pinta: (q: Cara) => void };
/** Una cara del muro: punto a `s` metros del principio, cota `y` y `f` metros hacia fuera. */
type Cara = { en: (s: number, y: number, f: number) => V3; g: (s: number) => number; n: V3; u: P2; L: number };
type Obra = {
  /** Coronación: metros desde el principio y altura sobre el suelo de ese punto. Dos veces el mismo punto es un escalón. */
  alto: [number, number][]; color: string; marco: number; grueso?: number;
  /** De qué lado queda la calle: 1 a la derecha del sentido de avance, visto en planta con el norte arriba, y -1 al otro. */
  cara: 1 | -1; teja?: boolean; sardinel?: string; bajo?: [number, string, number]; pieza?: [number, number, string]; hueco?: Hueco; choca?: boolean; cota?: boolean;
};

export function mallaVistas(suelo: Suelo, m: Malla, segs: Segmento[]) {
  const quad4 = (q: Cara, s0: number, s1: number, y0: number, y1: number, y2: number, y3: number, f: number, c: string, n = q.n) => m.quad(q.en(s0, y0, f), q.en(s1, y1, f), q.en(s1, y2, f), q.en(s0, y3, f), c, n);

  const muro = (A: P2, B: P2, o: Obra) => {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), u: P2 = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n: P2 = [-u[1] * o.cara, u[0] * o.cara], G = o.grueso ?? 0.3, en = (s: number, y: number, f: number): V3 => [A[0] + u[0] * s + n[0] * f, y, A[1] + u[1] * s + n[1] * f], g = (s: number) => suelo(A[0] + u[0] * s, A[1] + u[1] * s);
    const N: V3 = [n[0], 0, n[1]], M: V3 = [-n[0], 0, -n[1]], T: Cara = { en, g, n: N, u, L }, h = o.hueco, pf = o.alto.map(([s, a]): P2 => [Math.min(s, L), o.cota ? a : g(Math.min(s, L)) + a]);
    const marca = (tipo: number, s: number, uu: P2 = u) => { m.marco = { ox: A[0], oz: A[1], ux: uu[0], uz: uu[1], tipo, L, g: g(s) }; };
    const tramos: [number, number, number, number][] = [];
    for (let k = 0; k + 1 < pf.length; k++) {
      const [s0, y0] = pf[k], [s1, y1] = pf[k + 1]; if (s1 - s0 < 1e-3) continue;
      const cortes = [s0, s1]; for (let s = s0 + 1.6; s < s1 - 0.4; s += 1.6) cortes.push(s);
      if (h) for (let i = 0; i <= 10; i++) { const s = h.a + ((h.b - h.a) * i) / 10; if (s > s0 && s < s1) cortes.push(s); }
      cortes.sort((a, b) => a - b); const y = (s: number) => y0 + ((y1 - y0) * (s - s0)) / (s1 - s0);
      for (let i = 0; i + 1 < cortes.length; i++) if (cortes[i + 1] - cortes[i] > 1e-3) tramos.push([cortes[i], cortes[i + 1], y(cortes[i]), y(cortes[i + 1])]);
    }
    for (const [s0, s1, y0, y1] of tramos) {
      const g0 = g(s0), g1 = g(s1), dentro = h && s0 > h.a - 1e-3 && s1 < h.b + 1e-3; marca(o.marco, s0);
      quad4(T, s0, s1, g0 - 0.6, g1 - 0.6, y1, y0, -G, o.color, M);
      if (dentro) {
        const a0 = h!.alto(s0), a1 = h!.alto(s1); quad4(T, s0, s1, a0, a1, y1, y0, 0, o.color);
        m.marco = null; m.quad(en(s0, a0, 0), en(s1, a1, 0), en(s1, a1, -0.2), en(s0, a0, -0.2), o.color, [0, -1, 0]);
      } else if (o.bajo) {
        const b = o.bajo[0]; quad4(T, s0, s1, g0 + b, g1 + b, y1, y0, 0, o.color); marca(o.bajo[2], s0);
        quad4(T, s0, s1, g0 - 0.6, g1 - 0.6, g1 + b, g0 + b, 0.02, o.bajo[1]); m.marco = null; m.quad(en(s0, g0 + b, 0), en(s1, g1 + b, 0), en(s1, g1 + b, 0.02), en(s0, g0 + b, 0.02), o.bajo[1], [0, 1, 0]);
      } else quad4(T, s0, s1, g0 - 0.6, g1 - 0.6, y1, y0, 0, o.color);
      m.marco = null;
      const arriba: V3 = [0, 1, 0];
      if (o.teja) m.con(MAT.teja, () => { const v = G / 2 + 0.1, e = -G / 2; for (const k of [1, -1]) m.quad(en(s0, y0 - 0.05, e + k * v), en(s1, y1 - 0.05, e + k * v), en(s1, y1 + 0.17, e), en(s0, y0 + 0.17, e), '#8b7883', [n[0] * k, 1, n[1] * k]); });
      else if (o.sardinel) { const c = o.sardinel, w = 0.025, t = 0.115; m.quad(en(s0, y0 + t, w), en(s1, y1 + t, w), en(s1, y1 + t, -G - w), en(s0, y0 + t, -G - w), c, arriba); for (const [f, q] of [[w, N], [-G - w, M]] as [number, V3][]) quad4(T, s0, s1, y0 - 0.01, y1 - 0.01, y1 + t, y0 + t, f, c, q);
        // Llaga de cada ladrillo puesto de canto.
        const Y = (s: number) => y0 + ((y1 - y0) * (s - s0)) / (s1 - s0) + t; for (let s = Math.ceil(s0 / 0.075) * 0.075; s < s1; s += 0.075) { m.quad(en(s - 0.005, Y(s) + 0.003, w), en(s + 0.005, Y(s) + 0.003, w), en(s + 0.005, Y(s) + 0.003, -G - w), en(s - 0.005, Y(s) + 0.003, -G - w), '#8d7d70', arriba); quad4(T, s - 0.005, s + 0.005, Y(s) - t, Y(s) - t, Y(s), Y(s), w + 0.003, '#8d7d70'); }
        for (const [s, y, d] of [[s0, y0, -1], [s1, y1, 1]]) m.quad(en(s, y - 0.01, w), en(s, y - 0.01, -G - w), en(s, y + t, -G - w), en(s, y + t, w), c, [u[0] * d, 0, u[1] * d]); }
      else m.quad(en(s0, y0, 0), en(s1, y1, 0), en(s1, y1, -G), en(s0, y0, -G), o.color, arriba);
    }
    // Testeros y cantos de los escalones.
    const canto = (s: number, a: number, b: number, d: number) => { marca(o.marco, s, n); m.quad(en(s, a, 0), en(s, a, -G), en(s, b, -G), en(s, b, 0), o.color, [u[0] * d, 0, u[1] * d]); m.marco = null; };
    const fin = pf[pf.length - 1]; canto(0, g(0) - 0.6, pf[0][1], -1); canto(L, g(L) - 0.6, fin[1], 1);
    for (let k = 0; k + 1 < pf.length; k++) if (pf[k + 1][0] - pf[k][0] < 1e-3 && Math.abs(pf[k][1] - pf[k + 1][1]) > 0.01) canto(pf[k][0], Math.min(pf[k][1], pf[k + 1][1]), Math.max(pf[k][1], pf[k + 1][1]), pf[k][1] > pf[k + 1][1] ? 1 : -1);
    if (o.teja) for (const [s, y, d] of [[0, pf[0][1], -1], [L, fin[1], 1]]) m.con(MAT.barro, () => m.tri(en(s, y - 0.05, 0.1), en(s, y - 0.05, -G - 0.1), en(s, y + 0.17, -G / 2), '#a5705a', [u[0] * d, 0, u[1] * d]));
    // Llagas y tendeles de las piezas grandes (ladrillo hueco y bloque), en la cara de la calle.
    if (o.pieza) {
      const [ph, pl, c] = o.pieza, base = Math.min(g(0), g(L)) - 0.1, techo = Math.max(...pf.map((p) => p[1])), f = 0.004, w = 0.0055, libre = (s: number) => !h || s < h.a - 0.02 || s > h.b + 0.02;
      for (let i = 0, y = base; y < techo; i++, y += ph) {
        for (const [s0, s1, y0, y1] of tramos) if (Math.min(y0, y1) > y + 0.02 && Math.max(g(s0), g(s1)) < y && libre((s0 + s1) / 2)) quad4(T, s0, s1, y - w, y - w, y + w, y + w, f, c);
        for (let s = i % 2 ? pl / 2 : pl; s < L; s += pl) { const t = tramos.find((q) => s >= q[0] && s <= q[1]); if (t && Math.min(t[2], t[3]) > y + ph - 0.03 && g(s) < y + ph / 2 && libre(s)) quad4(T, s - w, s + w, y + w, y + w, y + ph - w, y + ph - w, f, c); }
      }
    }
    if (h) { for (const [s, d] of [[h.a, 1], [h.b, -1]]) m.quad(en(s, g(s) - 0.3, 0), en(s, g(s) - 0.3, -0.2), en(s, h.alto(s), -0.2), en(s, h.alto(s), 0), o.color, [u[0] * d, 0, u[1] * d]); h.pinta(T); }
    if (o.choca !== false) for (const f of [0, -G]) { const a = en(0, 0, f), b = en(L, 0, f); segs.push([a[0], a[2], b[0], b[2]]); }
    return T;
  };
  /** Caja sobre la cara del muro: de s0 a s1, de y0 a y1 y de f0 a f1 hacia la calle. */
  const caja = (q: Cara, s0: number, s1: number, y0: number, y1: number, f0: number, f1: number, c: string) => { const p = q.en((s0 + s1) / 2, 0, (f0 + f1) / 2); prisma(m, p[0], p[2], ...q.u, s1 - s0, f1 - f0, y0, y1, c); };
  /** Hoja metida 18 cm en el hueco, con sus lamas o nervios. */
  const hoja = (a: number, b: number, alto: (s: number) => number, c: string, nervio: string, paso: number, mat: number, hojas = 1) => (q: Cara) => {
    const f = -0.18, N = 10, ds = (b - a) / N;
    m.con(mat, () => {
      for (let i = 0; i < N; i++) { const s = a + i * ds; quad4(q, s, s + ds, q.g(s) - 0.2, q.g(s + ds) - 0.2, alto(s + ds), alto(s), f, c); }
      for (let s = a + paso; s < b - 0.02; s += paso) quad4(q, s - 0.011, s + 0.011, q.g(s), q.g(s), alto(s) - 0.02, alto(s) - 0.02, f + 0.012, nervio);
      for (let k = 1; k < hojas; k++) { const s = a + ((b - a) * k) / hojas; caja(q, s - 0.035, s + 0.035, q.g(s) + 0.02, alto(s) - 0.02, f, f + 0.03, nervio); }
    });
    m.con(MAT.metal, () => { const s = hojas > 1 ? (a + b) / 2 + 0.12 : b - 0.14; caja(q, s - 0.02, s + 0.02, q.g(s) + 1, q.g(s) + 1.16, f, f + 0.04, '#77746e'); });
    m.con(MAT.hormigon, () => { const y = Math.max(q.g(a), q.g(b)); caja(q, a, b, y - 0.35, y + 0.03, -0.2, 0.03, '#9a9284'); });
  };
  /** Revoco caído con la misma función que las fachadas de Artal. `zonas`: [s, y sobre el suelo, radio s, radio y, cantidad]; `bajo`, altura del zócalo, que sobresale 2 cm. */
  const caido = (q: Cara, zonas: [number, number, number, number, number][], c: string, o: { bajo?: number; hueco?: [number, number]; E?: number } = {}) => {
    const g = q.g(0), a = q.en(0, 0, 0), P = { L: q.L, x: a[0], z: a[2], ux: q.u[0], uz: q.u[1], nx: q.n[0], nz: q.n[2], en: (s: number, y: number, d: number) => q.en(s, y, d + (o.bajo && y < q.g(s) + o.bajo ? 0.021 : 0.001)) };
    const cortes = o.hueco ? [{ a: q.L - o.hueco[1], b: q.L - o.hueco[0], y0: g - 1, y1: g + 2.2 }] : [];
    saltado({ m, mm: m, P, g, s: (u: number) => u, c: { cortes } } as unknown as Kit, zonas.map(([s, y, ...z]) => [s, y + q.g(s) - g, ...z]), c, 3, o.E);
  };
  const plano = (T0: number) => () => T0;

  // --- 1. Fueros de Aragón, patio junto al nº 1: muro de 3,3 m, con puerta de lamas, y vuelta por la plaza del Frontón.
  {
    const A: P2 = [110.5, 18.35], B: P2 = [105.35, 12.3], C: P2 = [94.75, 16.25], obra = { color: '#b5a283', marco: 3, teja: true, bajo: [0.9, '#8d7a5e', 3] as [number, string, number] }, L = Math.hypot(5.15, 6.05), y = suelo(...B), ab = L - 3.1, ct = L - 1.5;
    const f = muro(A, B, { ...obra, cara: 1, alto: [[0, 3.25], [L, 3.25]], hueco: { a: ab, b: ct, alto: plano(y + 2.05), pinta: hoja(ab, ct, plano(y + 2.05), '#41454a', '#2c2f33', 0.09, MAT.metal) } });
    const q = muro(B, C, { ...obra, cara: 1, bajo: [0.7, '#a08e73', 3], alto: [[0, 3.25], [12, 3.25]] });
    caido(f, [[0.9, 2.85, 1.2, 0.35, 0.8], [2.4, 2.75, 0.6, 0.4, 0.7], [3.9, 2.9, 1.2, 0.35, 0.8], [1.6, 1.5, 0.9, 0.5, 0.6], [2.9, 1.7, 0.9, 0.7, 0.75], [4.1, 1.9, 0.9, 0.5, 0.6], [6.9, 2.7, 0.7, 0.4, 0.6]], '#bbab90', { hueco: [ab, ct] });
    caido(f, [[2.3, 1.3, 0.7, 0.38, 0.7], [3.6, 1.32, 0.9, 0.4, 0.7]], '#9f8a6a', { bajo: 0.9, hueco: [ab, ct] });
    caido(q, [[2.6, 1.25, 1.0, 0.5, 0.6], [5.6, 2.1, 0.8, 0.8, 0.6], [7.9, 1.2, 0.8, 0.5, 0.6], [9.6, 1.7, 0.9, 0.7, 0.65], [3.3, 2.5, 1.2, 0.5, 0.6]], '#bbab91', { bajo: 0.7 });
    caido(q, [[1.3, 1.15, 0.9, 0.42, 0.7], [3.7, 1.2, 0.8, 0.45, 0.65], [4.9, 1.2, 0.8, 0.46, 0.7]], '#9f8a6a', { bajo: 0.7 });
    // Fuente de fundición en su arco, con la pila en el suelo.
    { const s = 4.35, g = q.g(s) + 0.13, H = '#2a2b2c'; m.con(MAT.metal, () => { caja(q, s - 0.15, s + 0.15, g + 0.1, g + 0.72, 0.02, 0.09, H); for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 6, b = ((k + 1) * Math.PI) / 6; m.tri(q.en(s, g + 0.72, 0.09), q.en(s + Math.cos(a) * 0.15, g + 0.72 + Math.sin(a) * 0.15, 0.09), q.en(s + Math.cos(b) * 0.15, g + 0.72 + Math.sin(b) * 0.15, 0.09), H, q.n); } caja(q, s - 0.02, s + 0.02, g + 0.52, g + 0.56, 0.09, 0.2, '#8a7a4a'); });
      m.con(MAT.hormigon, () => { caja(q, s - 0.24, s + 0.24, g - 0.1, g + 0.16, 0.02, 0.42, '#6f6a62'); caja(q, s - 0.18, s + 0.18, g + 0.16, g + 0.17, 0.08, 0.36, '#3c3d3c'); }); }
    // Dos bancos de tablas y patas de fundición, arrimados al muro.
    for (const s of [2.4, 8.7]) { const g = q.g(s) + 0.13, M = '#5a3a2c'; m.con(MAT.madera, () => { for (const f of [0.32, 0.46, 0.6]) caja(q, s - 0.9, s + 0.9, g + 0.41, g + 0.45, f - 0.055, f + 0.055, M); for (const h of [0.6, 0.76]) caja(q, s - 0.9, s + 0.9, g + h, g + h + 0.1, 0.17, 0.205, M); }); m.con(MAT.metal, () => { for (const d of [-0.68, 0.68]) { caja(q, s + d - 0.025, s + d + 0.025, g - 0.05, g + 0.41, 0.54, 0.6, '#1f2022'); caja(q, s + d - 0.025, s + d + 0.025, g - 0.05, g + 0.86, 0.2, 0.25, '#1f2022'); caja(q, s + d - 0.025, s + d + 0.025, g + 0.36, g + 0.41, 0.22, 0.6, '#1f2022'); } }); const a = q.en(s - 0.9, 0, 0.62), b = q.en(s + 0.9, 0, 0.62); segs.push([a[0], a[2], b[0], b[2]]); }
    // Contenedor de vidrio.
    { const [x, , z] = q.en(6.9, 0, 0.9), g = suelo(x, z) + 0.13, R: P2[] = [[0.74, 0.05], [0.76, 0.35], [0.74, 0.8], [0.64, 1.2], [0.42, 1.48], [0.14, 1.58], [0, 1.59]], V = '#2f8f45', N = 14; m.con(MAT.plastico, () => { for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < N; k++) { const a = (k * 2 * Math.PI) / N, b = ((k + 1) * 2 * Math.PI) / N, p = (t: number, [r, y]: P2): V3 => [x + Math.cos(t) * r, g + y, z + Math.sin(t) * r], n: V3 = [Math.cos((a + b) / 2), i / 3, Math.sin((a + b) / 2)]; if (R[i + 1][0] === 0) m.tri(p(a, R[i]), p(b, R[i]), p(a, R[i + 1]), V, n); else m.quad(p(a, R[i]), p(b, R[i]), p(b, R[i + 1]), p(a, R[i + 1]), V, n); } });
      m.con(MAT.metal, () => prisma(m, x, z, ...q.u, 0.16, 0.03, g + 1.57, g + 1.74, '#5d6166')); m.con(MAT.plastico, () => { const e = [x + q.n[0] * 0.66, z + q.n[2] * 0.66]; prisma(m, e[0], e[1], ...q.u, 0.22, 0.06, g + 1.02, g + 1.2, '#1c1f1d'); });
      const r = 0.72; for (const [a, b, c, d] of [[-r, -r, r, -r], [r, -r, r, r], [r, r, -r, r], [-r, r, -r, -r]]) segs.push([x + a, z + b, x + c, z + d]); }
  }

  // --- 2. Fueros frente al 17: muro de la rampa de Goya, de china gris y ladrillo a sardinel, y murete de piedra en seco junto a la acera.
  {
    const P: [number, number, number][] = [[56, -60.16, -1.4], [56.8, -55.5, -1.42], [58.6, -50.7, -1.5], [63.5, -45.1, -2.2]];
    // El último tramo baja con la rampa y se remata con su grueso y una jamba de ladrillo hasta el suelo.
    for (let k = 0; k < 3; k++) { const [ax, az, ya] = P[k], [bx, bz, yb] = P[k + 1], q = muro([ax, az], [bx, bz], { alto: [[0, ya], [99, yb]], cota: true, color: '#6a6762', marco: 3, grueso: 0.3, cara: 1, sardinel: '#a5634b', choca: false }); if (k === 2) { caja(q, q.L - 0.01, q.L + 0.11, q.g(q.L) - 0.4, yb + 0.115, -0.325, 0.025, '#a5634b'); [...Array(9)].forEach((_, i) => { const y = yb + 0.04 - i * 0.075; caja(q, q.L - 0.013, q.L + 0.113, y - 0.005, y + 0.005, -0.328, 0.028, '#8d7d70'); }); } }
    const A: P2 = [52.9, -55.2], B: P2 = [62.6, -45.6], L = Math.hypot(9.7, 9.6), p: [number, number][] = []; for (let s = 0; s < L + 0.4; s += 0.42) { const t = Math.min(L, s); p.push([t, 0.66 + 0.17 * azar('seco' + s) - 0.4 * Math.max(0, (t - L + 2.5) / 2.5)]); }
    muro(A, B, { alto: p, color: '#b7a88c', marco: 2, grueso: 0.4, cara: 1 });
    for (const [x, z, r] of [[54.4, -57.2, 0.55], [55.3, -55.7, 0.45], [56.2, -53.6, 0.5], [57.1, -51.8, 0.4], [54.1, -55.3, 0.35], [58.6, -49.9, 0.3]]) arbusto(m, x, suelo(x, z) - 0.05, z, r, ['#6f7d45', '#87905a', '#5f6e3c'], 0.8);
  }

  // --- 4. La Muela: dos hilos de adoquín a ras a 0,9 m del centro entre fachadas y otro que cruza cada 3,3 m; todo lo demás, hormigón.
  {
    const E: P2[] = [[-8.62, -175], [-8.88, -168], [-8.85, -160], [-8.72, -149], [-8.4, -139], [-9.13, -128.3], [-12.9, -117], [-15.5, -109.4], [-18.15, -101.85], [-20.4, -94.2], [-22.4, -86.8], [-26.8, -71.4], [-29.35, -63.8], [-32, -56.2], [-36.6, -40.9]], C = '#a08a80', w = 0.11, Y = 0.15;
    const cinta = (a: P2, b: P2, giro: number) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.05) return; const u: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.max(1, Math.ceil(l / 0.8)), v = (t: number, k: number): V3 => { const x = a[0] + u[0] * t - u[1] * k * w, z = a[1] + u[1] * t + u[0] * k * w; return [x, suelo(x, z) + Y, z]; }; m.giro = giro; for (let i = 0; i < n; i++) m.quad(v((l * i) / n, -1), v((l * (i + 1)) / n, -1), v((l * (i + 1)) / n, 1), v((l * i) / n, 1), C, [0, 1, 0]); m.giro = 0; };
    m.con(MAT.adoquin, () => {
      const us = E.slice(1).map((b, k): P2 => { const l = Math.hypot(b[0] - E[k][0], b[1] - E[k][1]); return [(b[0] - E[k][0]) / l, (b[1] - E[k][1]) / l]; });
      const lado = (k: number, d: number): P2 => { const a = us[Math.max(0, k - 1)], b = us[Math.min(us.length - 1, k)], x = -a[1] - b[1], z = a[0] + b[0], l = Math.hypot(x, z), c = (x * -b[1] + z * b[0]) / l; return [E[k][0] + (x / l / c) * d, E[k][1] + (z / l / c) * d]; };
      let falta = 0.6;
      for (let k = 0; k < us.length; k++) {
        const u = us[k], l = Math.hypot(E[k + 1][0] - E[k][0], E[k + 1][1] - E[k][1]), giro = Math.atan2(u[0], -u[1]);
        for (const d of [-0.9, 0.9]) cinta(lado(k, d), lado(k + 1, d), giro);
        for (; falta < l; falta += 3.3) { const x = E[k][0] + u[0] * falta, z = E[k][1] + u[1] * falta; for (const [a, b] of [[-1.7, -1.01], [-0.79, 0.79], [1.01, 1.7]]) cinta([x - u[1] * a, z + u[0] * a], [x - u[1] * b, z + u[0] * b], giro + Math.PI / 2); }
        falta -= l;
      }
    });
    // Sumidero junto al hilo del oeste, frente al ladrillo.
    const x = -9.75, z = -159.6; const p = (a: number, b: number, h: number): V3 => [x + a, suelo(x + a, z + b) + h, z + b], R = (a: number, b: number, w: number, l: number, h: number, c: string) => m.quad(p(a - w, b - l, h), p(a + w, b - l, h), p(a + w, b + l, h), p(a - w, b + l, h), c, [0, 1, 0]); m.con(MAT.metal, () => { R(0, 0, 0.25, 0.15, 0.15, '#4d4a47'); for (let i = -4; i < 5; i++) R(i * 0.05, 0, 0.01, 0.12, 0.154, '#1d1c1b'); });
  }

  // --- 5. La Muela, corral en ruina del 4097702: tapial que da al norte, tabique blanco con pavés a la calle y cierre de bloque con puerta a Fueros.
  {
    const A: P2 = [-7.3, -154.5], B: P2 = [-0.1, -156.8], C: P2 = [2.8, -158.7], D: P2 = [4.9, -154.15], L = Math.hypot(7.2, 2.3), p: [number, number][] = [], G = '#9a9992', J = '#7b7a74';
    for (let s = 0; s < L - 0.01; s += 0.3) { const t = s / L, y = -2.35 - 1.35 * t - (t > 0.82 ? 0.22 : 0) - (t > 0.93 ? 0.1 : 0) + 0.12 * (azar('ruina' + s) - 0.5); p.push([s, y]); } p.push([L, -4.05]);
    muro(A, B, { alto: p, cota: true, color: '#a8834f', marco: 37, grueso: 0.5, cara: -1 });
    // Los dos cabos del muro, donde el tapial ha perdido la piel, son de piedra menuda.
    for (const [a, b] of [[0, 0.55], [L - 0.75, L]]) { const P = (t: number): P2 => [A[0] + (7.2 * t) / L, A[1] - (2.3 * t) / L], y = -2.35 - 1.35 * (a / L) - (a > 1 ? 0.3 : 0), Q = a > 1 ? P(b + 0.03) : P(b), O = a > 1 ? P(a) : P(-0.04), h: [number, number][] = [0, 1, 2, 3, 4].map((k) => [k / 4 * (b - a + 0.05), y + 0.05 + 0.1 * (azar('cabo' + a + k) - 0.5)]); const n: P2 = [-0.304 * 0.04, -0.953 * 0.04]; muro([O[0] + n[0], O[1] + n[1]], [Q[0] + n[0], Q[1] + n[1]], { alto: h, cota: true, color: '#a98d6c', marco: 2, grueso: 0.58, cara: -1, choca: false }); }
    const q = muro([-7.3, -154.05], [-7.3, -151.42], { alto: [[0, 2.45], [9, 2.35]], color: '#f1efea', marco: 3, grueso: 0.28, cara: 1, teja: true, bajo: [0.8, '#565b66', 3] });
    { const s = 1.05, y = q.g(s) + 1.12; caja(q, s - 0.62, s + 0.62, y - 0.05, y + 0.71, -0.02, 0.012, '#dcd9d0'); m.con(MAT.vidrio, () => { for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) caja(q, s - 0.57 + i * 0.23, s - 0.57 + i * 0.23 + 0.21, y + j * 0.22, y + j * 0.22 + 0.2, 0, 0.02, '#5d6a70'); }); }
    muro(B, C, { alto: [[0, -4.75], [9, -4.75]], cota: true, color: G, marco: 3, grueso: 0.2, cara: -1, pieza: [0.2, 0.4, J] });
    const y = suelo(3.1, -158) + 2;
    muro(C, D, { alto: [[0, -4.75], [9, -4.75]], cota: true, color: G, marco: 3, grueso: 0.2, cara: -1, pieza: [0.2, 0.4, J], hueco: { a: 0.55, b: 1.4, alto: plano(Math.min(y, -4.85)), pinta: hoja(0.55, 1.4, plano(Math.min(y, -4.85)), '#6d7478', '#50565a', 0.14, MAT.metal) } });
    // Escombro del muro caído: piedra suelta y tres pedazos de fábrica de ladrillo.
    for (let i = 0; i < 95; i++) { const x = -6.4 + 2.3 * azar('ex' + i) ** 1.8, z = -163.4 + 7.3 * azar('escombro' + i), r = 0.05 + 0.13 * azar('er' + i) ** 2.2; m.con(MAT.piedra, () => bola(m, x, suelo(x, z) + r * 0.35, z, r, ['#b5a68c', '#9d8f78', '#c4b8a2', '#a07a66', '#8f8371'][i % 5])); }
    for (const [x, z, a, l] of [[-4.6, -161.6, 0.5, 0.75], [-4.1, -160.6, 1.3, 0.6], [-5.2, -162.6, 2.2, 0.55]]) { const g = suelo(x, z), c = Math.cos(a), s = Math.sin(a); m.marco = { ox: x, oz: z, ux: c, uz: s, tipo: 8, L: l, g: g - 1 }; prisma(m, x, z, c, s, l * 0.75, 0.24, g - 0.12, g + 0.24, '#a85f42'); m.marco = null; }
    for (const [x, z, r] of [[-4.9, -158.7, 0.28], [-3.4, -159.6, 0.24], [-5.9, -160.2, 0.22], [-2.2, -161.3, 0.3], [-3.2, -157.3, 0.3]]) arbusto(m, x, suelo(x, z) - 0.06, z, r, ['#6d7f42', '#8a9558', '#7c8b4c'], 0.7);
    // Dos vallas amarillas de obra y una gris, enganchadas.
    const V: P2[] = [[-6.72, -161.9], [-6.7, -159.5], [-6.68, -157.1], [-6.75, -155.2]];
    for (let k = 0; k < 3; k++) { const [a, b] = [V[k], V[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], c = k < 2 ? '#d0a032' : '#5a5650', g0 = suelo(...a) + 0.08, g1 = suelo(...b) + 0.08, r = 0.019, en = (s: number, y: number, f: number): V3 => [a[0] + u[0] * s - u[1] * f, g0 + ((g1 - g0) * s) / l + y, a[1] + u[1] * s + u[0] * f];
      const tubo = (s0: number, s1: number, y: number) => { for (const [f0, d0, f1, d1, n] of [[r, -r, r, r, [-u[1], 0, u[0]]], [-r, -r, -r, r, [u[1], 0, -u[0]]], [-r, r, r, r, [0, 1, 0]], [-r, -r, r, -r, [0, -1, 0]]] as [number, number, number, number, V3][]) m.quad(en(s0, y + d0, f0), en(s1, y + d0, f0), en(s1, y + d1, f1), en(s0, y + d1, f1), c, n); };
      m.con(MAT.metal, () => { tubo(0.04, l - 0.04, 1.06); tubo(0.04, l - 0.04, 0.2); for (const s of [0.05, l - 0.05]) { const p = en(s, 0, 0); prisma(m, p[0], p[2], ...u, 0.038, 0.038, p[1] - 0.12, p[1] + 1.08, c); prisma(m, p[0], p[2], ...u, 0.04, 0.5, p[1] - 0.1, p[1] - 0.05, c); } for (let s = 0.2; s < l - 0.1; s += 0.16) { const p = en(s, 0, 0); prisma(m, p[0], p[2], ...u, 0.014, 0.014, p[1] + 0.2, p[1] + 1.05, c); } }); }
  }

  // --- 6. La Muela, cierre de ladrillo hueco con pilares de hormigón, escalonado, que dobla hacia el oeste.
  {
    const A: P2 = [-10.6, -151.4], B: P2 = [-11.02, -159.1], C: P2 = [-12.3, -161.1], D: P2 = [-15.8, -162.3], F: P2 = [-23.2, -165.3], K = { color: '#c27450', marco: 3, grueso: 0.14, pieza: [0.2, 0.42, '#a08c7e'] as [number, number, string] };
    const sube = (L: number, y0: number, y1: number, n: number): [number, number][] => Array.from({ length: n }, (_, k): [number, number][] => { const y = y0 + ((y1 - y0) * k) / Math.max(1, n - 1); return [[(L * k) / n, y], [(L * (k + 1)) / n, y]]; }).flat();
    const l = (a: P2, b: P2) => Math.hypot(b[0] - a[0], b[1] - a[1]), y = (p: P2, h: number) => suelo(...p) + h;
    muro(A, B, { ...K, cara: 1, cota: true, choca: false, bajo: [0.32, '#a29c91', 3], alto: sube(l(A, B), y(A, 3.35), y(B, 3.25), 8) });
    muro(B, C, { ...K, cara: 1, cota: true, alto: sube(l(B, C), y(B, 3.2), y(C, 3), 3) });
    muro(C, D, { ...K, cara: 1, cota: true, alto: sube(l(C, D), y(C, 2.95), y(D, 2.3), 5) });
    muro(D, F, { ...K, cara: 1, cota: true, alto: sube(l(D, F), y(D, 2.05), y(F, 1.9), 3) });
    for (const [x, z, h] of [[-11.05, -159.15, 3.42], [-10.83, -155.6, 3.2], [-15.8, -162.3, 2.4], [-19.5, -163.8, 2.05]]) { const g = suelo(x, z); m.con(MAT.hormigon, () => prisma(m, x - 0.05, z, 1, 0, 0.3, 0.3, g - 0.5, g + h, '#a19b90')); }
  }

  // --- 7. Señorío de Lazán: cerca del solar, de ladrillo visto y sin teja: 2,4 m junto a la casa y 1,8 en el tramo largo.
  for (const [a, b] of [[[116.2, 236.2], [108.8, 232.4]], [[108.8, 232.4], [107.7, 232.15]]] as [P2, P2][]) muro(a, b, { alto: [[0, 2.4], [99, 2.4]], color: '#c98254', marco: 8, grueso: 0.25, cara: 1, choca: false });
  muro([107.7, 232.15], [82.95, 218.85], { alto: [[0, 1.8], [99, 1.8]], color: '#c98254', marco: 8, grueso: 0.25, cara: 1 });

  // --- 8. Ramal de Lazán: cierre de bloque gris con portón de chapa entre pilares.
  {
    const A: P2 = [154.6, 226.6], B: P2 = [148.2, 248.2], a = 6.1, b = 10.1, L = Math.hypot(6.4, 21.6), x = (s: number): P2 => [A[0] + ((B[0] - A[0]) * s) / L, A[1] + ((B[1] - A[1]) * s) / L], t = suelo(...x((a + b) / 2)) + 2.2;
    const q = muro(A, B, { alto: [[0, 2.3], [99, 2.3]], color: '#9d9c96', marco: 3, grueso: 0.2, cara: -1, pieza: [0.2, 0.4, '#7d7c76'], hueco: { a, b, alto: plano(t), pinta: hoja(a, b, plano(t), '#8796a3', '#6b7985', 0.2, MAT.metal, 2) } });
    m.con(MAT.hormigon, () => { for (const s of [a - 0.17, b + 0.17]) caja(q, s - 0.17, s + 0.17, q.g(s) - 0.4, q.g(s) + 2.5, -0.24, 0.04, '#a7a59e'); });
    for (let s = 0.8; s < L; s += 0.9 + azar('hierba' + s) * 1.4) if (s < a - 0.5 || s > b + 0.5) { const p = q.en(s, 0, 0.16); arbusto(m, p[0], suelo(p[0], p[2]) - 0.05, p[2], 0.12 + 0.1 * azar('h' + s), ['#7d8a4e', '#97a066'], 0.5); }
  }

  // --- 30. Fueros, enfrente del 48: muro largo ocre con el tope a escalones de teja y portón en arco de dos hojas.
  {
    const A: P2 = [35.25, -66.95], B: P2 = [43.2, -55.6], L = Math.hypot(7.95, 11.35), a = 2.7, b = 6.2, y = suelo(37.8, -63.3), arco = (s: number) => y + 1.65 + 0.95 * Math.sqrt(Math.max(0, 1 - ((s - (a + b) / 2) / ((b - a) / 2)) ** 2)), g = (s: number) => suelo(A[0] + (7.95 * s) / L, A[1] + (11.35 * s) / L);
    const pasos = [0, 4.2, 7.6, 10.8, L], alto = pasos.slice(1).flatMap((s, k): [number, number][] => { const t = g((pasos[k] + s) / 2) + 4.7; return [[pasos[k], t], [s, t]]; });
    const q = muro(A, B, { alto, cota: true, color: '#c9a071', marco: 3, grueso: 0.45, cara: -1, teja: true, hueco: { a, b, alto: arco, pinta: hoja(a, b, arco, '#5d4a3a', '#42342a', 0.14, MAT.madera, 2) } });
    caido(q, [[1.2, 0.5, 1.4, 0.6, 0.75], [7.4, 0.45, 1.3, 0.55, 0.75], [9.6, 0.4, 1.5, 0.55, 0.75], [12.3, 0.35, 1.3, 0.55, 0.75]], '#b2916a', { hueco: [a, b] });
    caido(q, [[8.6, 3.9, 1.3, 0.6, 0.6], [10.8, 2.3, 1.2, 0.8, 0.6], [1.4, 2.4, 0.8, 0.8, 0.6]], '#c49b6e', { hueco: [a, b] });
    for (let k = 0; k < 9; k++) { const s0 = (L * k) / 9, s1 = (L * (k + 1)) / 9; quad4(q, s0, s1, g(s0) + 3.12, g(s1) + 3.12, g(s1) + 3.16, g(s0) + 3.16, 0.012, '#7a6148'); }
  }
}
