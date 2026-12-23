/** Ayuntamiento de Letux (plaza de España, 1), a partir de la foto de fachada: ladrillo rojo, cinco huecos en arco y balcón corrido. */
import { azar } from '../../datos';
import { barra, caja_, type Hueco, puertaR, reja } from '../carpinteria';
import { MAT, type Malla, matiz, type V3 } from '../malla';
import type { Pared } from '../pared';

const PINO = '#a4682c', LADRILLO = '#9c5538', FORJA = '#1b1a19', N = 14;

/** Hueco en arco de medio punto: enjutas de ladrillo, jambas, rosca de ladrillo a sardinel y ventana de madera con visillo. */
function arco(m: Malla, d: Malla, P: Pared, s: number, w: number, y0: number, y1: number, pared: string, cortes: Hueco[], sem: number, puerta: boolean) {
  const r = w / 2, yc = y1 - r, prof = 0.2, n: V3 = [P.nx, 0, P.nz];
  cortes.push({ a: s - r, b: s + r, y0, y1 });
  const pt = (k: number, q = r): [number, number] => { const a = (Math.PI * k) / N; return [s + Math.cos(a) * q, yc + Math.sin(a) * q]; };
  m.marco = { ox: P.x, oz: P.z, ux: P.ux, uz: P.uz, tipo: 8, L: P.L };
  for (let k = 0; k < N; k++) { const [a, b] = [pt(k), pt(k + 1)]; m.quad(P.en(a[0], a[1], 0), P.en(b[0], b[1], 0), P.en(b[0], y1, 0), P.en(a[0], y1, 0), pared, n); }
  m.marco = null;
  m.con(MAT.enfoscado, () => {
    for (let k = 0; k < N; k++) { const [a, b] = [pt(k), pt(k + 1)]; m.quad(P.en(a[0], a[1], 0), P.en(b[0], b[1], 0), P.en(b[0], b[1], -prof), P.en(a[0], a[1], -prof), pared, [P.ux * (s - a[0]), yc - a[1], P.uz * (s - a[0])]); }
    for (const k of [-1, 1]) m.quad(P.en(s + k * r, y0, 0), P.en(s + k * r, yc, 0), P.en(s + k * r, yc, -prof), P.en(s + k * r, y0, -prof), pared, [-P.ux * k, 0, -P.uz * k]);
    m.quad(P.en(s - r, y0, 0), P.en(s + r, y0, 0), P.en(s + r, y0, -prof), P.en(s - r, y0, -prof), '#8d5a42', [0, 1, 0]);
  });
  d.con(MAT.enfoscado, () => { for (let k = 0; k < 26; k++) {
    const f = (q: number, e: number): V3 => { const a = (Math.PI * (k + 0.06 + e * 0.88)) / 26; return P.en(s + Math.cos(a) * q, yc + Math.sin(a) * q, 0.018); };
    d.quad(f(r + 0.01, 0), f(r + 0.01, 1), f(r + 0.23, 1), f(r + 0.23, 0), matiz(LADRILLO, azar(sem + k), 0.22), n);
  } });
  if (!puerta) d.con(MAT.enfoscado, () => P.caja(d, s - r - 0.05, s + r + 0.05, y0 - 0.07, y0, 0, 0.05, '#8a4a32'));
  d.con(MAT.vidrio, () => P.arco(d, s, w, y0, y1, -prof + 0.004, '#a9adac'));
  d.con(MAT.tela, () => { const q = 12; for (let i = 0; i < q; i++) { const a = s - r + 0.07 + (i * (w - 0.14)) / q; P.plano(d, a, a + ((w - 0.14) / q) * 0.62, y0 + 0.08, yc - 0.03, -prof + 0.008, matiz('#d9dbd8', azar(sem * 3 + i), 0.08)); } });
  d.con(MAT.madera, () => {
    const D0 = -prof + 0.01, D1 = -prof + 0.06;
    for (let k = 0; k < N; k++) { const [a, b, c, e] = [pt(k), pt(k + 1), pt(k + 1, r - 0.07), pt(k, r - 0.07)]; d.quad(P.en(...a, D1), P.en(...b, D1), P.en(...c, D1), P.en(...e, D1), PINO, n); }
    for (const [a, b] of [[s - r, s - r + 0.07], [s + r - 0.07, s + r], [s - 0.045, s + 0.045]]) P.caja(d, a, b, y0, a > s - 0.1 && a < s ? y1 - 0.05 : yc, D0, D1, PINO);
    for (const y of puerta ? [y0, y0 + 0.75, yc - 0.03] : [y0, yc - 0.03]) P.caja(d, s - r, s + r, y, y + 0.08, D0, D1, PINO);
    if (puerta) P.caja(d, s - r + 0.07, s + r - 0.07, y0 + 0.05, y0 + 0.7, D0, D1 - 0.02, PINO);
  });
}

export function fachadaAyuntamiento(m: Malla, d: Malla, P: Pared, g: number, ale: number, cortes: Hueco[], pared: string) {
  const L = P.L, S = (px: number) => L - ((px - 315) / 600) * L, esc = L / 600, y = g + 0.17, suelo1 = y + 3.42;
  const yB = suelo1 + 0.03, yA = Math.min(ale - 0.5, suelo1 + 2.25);
  [393, 505, 607, 727, 840].forEach((px, i) => arco(m, d, P, S(px), 80 * esc, i % 2 ? yB : yB + 1.0, yA, pared, cortes, 31 * i + 7, i % 2 === 1));
  // Bajos: dos ventanas con reja y dos puertas dobles de cuarterones, entre pilastras.
  for (const [a, b] of [[343, 432], [810, 902]]) {
    const h = { a: S(b), b: S(a), y0: y + 1.12, y1: y + 2.72 }; cortes.push(h);
    caja_(m, P, h, 0.18, pared, '#9da2a2', MAT.vidrio);
    d.con(MAT.madera, () => { const c = (h.a + h.b) / 2; for (const s of [h.a + 0.04, c, h.b - 0.04]) P.caja(d, s - 0.04, s + 0.04, h.y0, h.y1, -0.17, -0.12, PINO); for (const q of [h.y0, (h.y0 + h.y1) / 2, h.y1 - 0.08]) P.caja(d, h.a, h.b, q, q + 0.08, -0.17, -0.12, PINO); });
    reja(d, P, h.a - 0.04, h.b + 0.04, h.y0 - 0.03, h.y1 + 0.03, 0.07);
    d.con(MAT.enfoscado, () => P.caja(d, h.a - 0.05, h.b + 0.05, h.y0 - 0.08, h.y0, 0, 0.05, '#8a4a32'));
  }
  for (const [a, b] of [[473, 586], [655, 783]]) {
    const h = { a: S(b), b: S(a), y0: y + 0.05, y1: y + 2.5 }; cortes.push(h);
    puertaR(m, d, P, h, 0, PINO, pared, a);
    d.con(MAT.enfoscado, () => {
      for (let q = 0; q * 0.075 < 2.75; q++) for (const [x0, x1] of [[h.a - 0.2, h.a - 0.02], [h.b + 0.02, h.b + 0.2]]) P.caja(d, x0 + (q % 2) * 0.012, x1 - ((q + 1) % 2) * 0.012, y + q * 0.075, y + q * 0.075 + 0.063, 0, 0.05, matiz(LADRILLO, azar(q * 7 + a + x0), 0.2), false);
      P.caja(d, h.a - 0.22, h.b + 0.22, h.y1 + 0.02, h.y1 + 0.24, 0, 0.055, '#8f4e35');
    });
  }
  d.con(MAT.enfoscado, () => { for (const [a, b] of [[315, 448], [606, 635], [806, 915]]) P.caja(d, S(b), S(a), g - 0.1, y + 0.36, 0, 0.03, '#c7b48e'); });
  // Balcón corrido con baranda abombada.
  const v = 0.72, c0 = 0.02, c1 = L - 0.02;
  m.con(MAT.hormigon, () => { P.caja(m, c0, c1, suelo1 - 0.15, suelo1, 0, v, '#a99b7f'); P.caja(m, c0 + 0.05, c1 - 0.05, suelo1 - 0.24, suelo1 - 0.15, 0, v - 0.1, '#9c8f76'); });
  d.con(MAT.metal, () => {
    const curva: [number, number][] = [[0, 0.02], [0.12, 0.12], [0.3, 0.17], [0.5, 0.1], [0.68, 0.02], [0.95, 0]];
    const n = Math.round((c1 - c0) / 0.115);
    for (let i = 0; i <= n; i++) { const s = c0 + 0.03 + (i * (c1 - c0 - 0.06)) / n, r = 0.0065;
      for (let k = 0; k + 1 < curva.length; k++) { const [a, b] = [curva[k], curva[k + 1]], D = v - 0.08;
        d.quad(P.en(s - r, suelo1 + a[0], D + a[1]), P.en(s + r, suelo1 + a[0], D + a[1]), P.en(s + r, suelo1 + b[0], D + b[1]), P.en(s - r, suelo1 + b[0], D + b[1]), FORJA, n0(P));
        for (const o of [-r, r]) d.quad(P.en(s + o, suelo1 + a[0], D + a[1] - r), P.en(s + o, suelo1 + a[0], D + a[1] + r), P.en(s + o, suelo1 + b[0], D + b[1] + r), P.en(s + o, suelo1 + b[0], D + b[1] - r), FORJA, [P.ux * o, 0, P.uz * o]); } }
    for (const [yy, dd] of [[0.05, 0.04], [0.68, 0.02], [0.95, 0]]) { P.caja(d, c0, c1, suelo1 + yy, suelo1 + yy + 0.022, v - 0.095 + dd, v - 0.065 + dd, FORJA); for (const s of [c0, c1 - 0.02]) P.caja(d, s, s + 0.02, suelo1 + yy, suelo1 + yy + 0.022, 0, v - 0.07, FORJA); }
    for (const s of [c0 + 0.01, c1 - 0.01]) for (let q = 0.1; q < v - 0.1; q += 0.115) barra(d, P, s, suelo1, suelo1 + 0.96, q, 0.0065, FORJA);
  });
  // Faroles, aparato de aire y banderas en su mástil.
  for (const px of [430, 782]) { const s = S(px), f = yA - 0.35;
    d.con(MAT.metal, () => { P.caja(d, s - 0.03, s + 0.03, f - 0.3, f + 0.02, 0, 0.03, FORJA); P.caja(d, s - 0.015, s + 0.015, f - 0.12, f - 0.09, 0, 0.24, FORJA); P.caja(d, s - 0.11, s + 0.11, f + 0.36, f + 0.41, 0.11, 0.33, FORJA); P.caja(d, s - 0.05, s + 0.05, f + 0.41, f + 0.5, 0.17, 0.27, FORJA); });
    d.con(MAT.vidrio, () => P.caja(d, s - 0.085, s + 0.085, f - 0.08, f + 0.36, 0.135, 0.305, '#c9c8bc')); }
  d.con(MAT.plastico, () => { const a = S(412), b = S(342); P.caja(d, a, b, suelo1 + 0.05, suelo1 + 0.72, 0.18, 0.46, '#dedcd4'); P.plano(d, a + 0.06, a + 0.5, suelo1 + 0.12, suelo1 + 0.64, 0.465, '#6f7272'); });
  [[449, '#eceae4', '#eceae4'], [537, '#b3202c', '#e0b021'], [641, '#e0b021', '#b3202c'], [739, '#26397c', '#26397c']].forEach(([px, a, b], k) => {
    const s = S(px as number), t = ale + 0.12, D = v - 0.02;
    d.con(MAT.metal, () => barra(d, P, s, suelo1, t, D, 0.013, '#b9bbbb'));
    d.con(MAT.tela, () => { const F = 9, w = 0.036; for (let i = 0; i < F; i++) { // tela caída en pliegues junto al mástil
      const x0 = s - 0.02 - i * w, on = (i % 2 ? 0.045 : -0.02), o1 = (i % 2 ? -0.02 : 0.045), l = 1.5 - i * 0.05, franja = k === 2 ? (i % 4 < 2 ? 0 : 1) : k === 1 ? (i >= 3 && i < 6 ? 1 : 0) : 0;
      d.quad(P.en(x0, t - 0.08 - i * 0.045, D + on), P.en(x0 - w, t - 0.08 - (i + 1) * 0.045, D + o1), P.en(x0 - w, t - 0.1 - l, D + o1 * 1.5), P.en(x0, t - 0.1 - l, D + on * 1.5), (franja ? b : a) as string, n0(P));
      d.quad(P.en(x0, t - 0.08 - i * 0.045, D + on - 0.002), P.en(x0 - w, t - 0.08 - (i + 1) * 0.045, D + o1 - 0.002), P.en(x0 - w, t - 0.1 - l, D + o1 * 1.5 - 0.002), P.en(x0, t - 0.1 - l, D + on * 1.5 - 0.002), (franja ? b : a) as string, [-P.nx, 0, -P.nz]); } });
  });
}
const n0 = (P: Pared): V3 => [P.nx, 0, P.nz];
