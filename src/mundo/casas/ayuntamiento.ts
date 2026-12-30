/** Ayuntamiento de Letux (plaza de España, 1): ladrillo visto, cinco huecos en arco y balcón corrido.
 *  Medidas de la foto de fachada del Catastro; colores, forja, tubos y remates de las fotos del 5 de abril de 2026 (Juan Emilio Prades Bel, Wikimedia Commons) y de Street View (enero de 2025).
 *  Las banderas, los carteles y el frente del buzón llevan imagen y van en Ayuntamiento.tsx. */
import { azar } from '../../datos';
import { barra, caja_, type Hueco } from '../carpinteria';
import { MAT, type Malla, matiz, type V3 } from '../malla';
import type { Pared } from '../pared';
import { esfera, Plano, torno, tubo } from '../taller';

const PINO = '#a4682c', LADRILLO = '#dc8a62', LLAGA = '#8d7a5f', ACERO = '#b9bbbb', TUBO = '#d9d6cd', SOGA = 46, SARDINEL = 47, FORJA = '#1b1a19', N = 14;

/** Hueco en arco de medio punto: enjutas de ladrillo, jambas, rosca de ladrillo a sardinel y ventana de madera con visillo. */
function arco(m: Malla, d: Malla, P: Pared, s: number, w: number, y0: number, y1: number, pared: string, cortes: Hueco[], sem: number, puerta: boolean) {
  const r = w / 2, yc = y1 - r, prof = 0.2, n: V3 = [P.nx, 0, P.nz];
  cortes.push({ a: s - r, b: s + r, y0, y1 });
  const pt = (k: number, q = r): [number, number] => { const a = (Math.PI * k) / N; return [s + Math.cos(a) * q, yc + Math.sin(a) * q]; };
  m.marco = { ox: P.x, oz: P.z, ux: P.ux, uz: P.uz, tipo: SOGA, L: P.L };
  for (let k = 0; k < N; k++) { const [a, b] = [pt(k), pt(k + 1)]; m.quad(P.en(a[0], a[1], 0), P.en(b[0], b[1], 0), P.en(b[0], y1, 0), P.en(a[0], y1, 0), pared, n); }
  m.marco = null;
  m.con(MAT.enfoscado, () => {
    for (let k = 0; k < N; k++) { const [a, b] = [pt(k), pt(k + 1)]; m.quad(P.en(a[0], a[1], 0), P.en(b[0], b[1], 0), P.en(b[0], b[1], -prof), P.en(a[0], a[1], -prof), pared, [P.ux * (s - a[0]), yc - a[1], P.uz * (s - a[0])]); }
    for (const k of [-1, 1]) m.quad(P.en(s + k * r, y0, 0), P.en(s + k * r, yc, 0), P.en(s + k * r, yc, -prof), P.en(s + k * r, y0, -prof), pared, [-P.ux * k, 0, -P.uz * k]);
    m.quad(P.en(s - r, y0, 0), P.en(s + r, y0, 0), P.en(s + r, y0, -prof), P.en(s - r, y0, -prof), '#a4603f', [0, 1, 0]);
  });
  m.con(MAT.enfoscado, () => { for (let k = 0; k < N; k++) { const [a, b, c, e] = [pt(k, r + 0.005), pt(k + 1, r + 0.005), pt(k + 1, r + 0.24), pt(k, r + 0.24)]; m.quad(P.en(...a, 0.012), P.en(...b, 0.012), P.en(...c, 0.012), P.en(...e, 0.012), LLAGA, n); } });
  d.con(MAT.enfoscado, () => { for (let k = 0; k < 26; k++) {
    const f = (q: number, e: number): V3 => { const a = (Math.PI * (k + 0.06 + e * 0.88)) / 26; return P.en(s + Math.cos(a) * q, yc + Math.sin(a) * q, 0.018); };
    d.quad(f(r + 0.01, 0), f(r + 0.01, 1), f(r + 0.23, 1), f(r + 0.23, 0), matiz(LADRILLO, azar(sem + k), 0.22), n);
  } });
  if (!puerta) d.con(MAT.enfoscado, () => P.caja(d, s - r - 0.05, s + r + 0.05, y0 - 0.07, y0, 0, 0.05, '#a85c3a'));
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

/** Pareja de volutas de forja entre dos barrotes, en forma de corazón; `cae` la pone boca abajo. */
function corazon(d: Malla, P: Pared, s: number, y: number, w: number, h: number, dd: number, cae = false) {
  const F: [number, number][] = [[0, -0.5], [0.34, -0.12], [0.44, 0.28], [0.25, 0.5], [0.09, 0.34], [0.22, 0.2]], e = 0.0038, g = cae ? -1 : 1;
  for (const k of [-1, 1]) for (let i = 0; i + 1 < F.length; i++) {
    const [a, b] = [F[i], F[i + 1]], q = (p: [number, number], o: number): V3 => P.en(s + k * p[0] * w + o * -t[1] * e, y + g * p[1] * h + o * t[0] * e, dd), v = [k * (b[0] - a[0]) * w, g * (b[1] - a[1]) * h], l = Math.hypot(v[0], v[1]), t = [v[0] / l, v[1] / l];
    d.quad(q(a, -1), q(b, -1), q(b, 1), q(a, 1), FORJA, n0(P));
  }
}
/** Reja de las ventanas bajas: barrotes con nudo en medio y dos filas de volutas (foto de abril de 2026). */
function rejaVolutas(d: Malla, P: Pared, a: number, b: number, y0: number, y1: number, D: number) {
  d.con(MAT.metal, () => {
    const n = Math.round((b - a) / 0.135), p = (b - a) / n;
    for (let i = 0; i <= n; i++) { const s = a + i * p; barra(d, P, s, y0, y1, D, 0.0075, FORJA); if (i && i < n) P.caja(d, s - 0.014, s + 0.014, (y0 + y1) / 2 - 0.045, (y0 + y1) / 2 + 0.045, D - 0.014, D + 0.014, FORJA); }
    for (let i = 0; i < n; i++) { corazon(d, P, a + (i + 0.5) * p, y1 - 0.27, p, 0.26, D + 0.004); corazon(d, P, a + (i + 0.5) * p, y0 + 0.24, p, 0.26, D + 0.004, true); }
    for (const y of [y0, y1 - 0.014]) { P.caja(d, a - 0.01, b + 0.01, y, y + 0.014, D - 0.014, D + 0.014, FORJA); for (const s of [a - 0.01, b - 0.005]) P.caja(d, s, s + 0.015, y, y + 0.014, 0, D, FORJA); }
  });
}
/** Puerta de dos hojas de tres cuarterones, metida en su mocheta de ladrillo. */
function portada(m: Malla, d: Malla, P: Pared, h: Hueco, pared: string) {
  const { a, b, y0, y1 } = h, D = 0.38, c = (a + b) / 2, F = -D + 0.05, OSC = '#7c4420', TAB = '#9c5a28', alto = y1 - y0; h.paso = true;
  for (const [s, k] of [[a, 1], [b, -1]]) { m.marco = { ox: P.x, oz: P.z, ux: P.nx, uz: P.nz, tipo: SOGA, L: P.L }; m.quad(P.en(s, y0 - 0.1, 0), P.en(s, y0 - 0.1, -D), P.en(s, y1, -D), P.en(s, y1, 0), pared, [P.ux * k, 0, P.uz * k]); }
  m.marco = { ox: P.x, oz: P.z, ux: P.ux, uz: P.uz, tipo: SARDINEL, L: P.L }; m.quad(P.en(a, y1, 0), P.en(b, y1, 0), P.en(b, y1, -D), P.en(a, y1, -D), pared, [0, -1, 0]); m.marco = null;
  m.con(MAT.granito, () => P.caja(m, a, b, y0 - 0.12, y0, -D, 0.03, '#a39b8c'));
  m.con(MAT.madera, () => P.plano(m, a, b, y0, y1, -D, OSC));
  d.con(MAT.madera, () => {
    for (const [q, r] of [[a, a + 0.07], [b - 0.07, b]]) P.caja(d, q, r, y0, y1, -D, F + 0.02, TAB); P.caja(d, a, b, y1 - 0.07, y1, -D, F + 0.02, TAB);
    for (const [q, r] of [[a + 0.075, c - 0.004], [c + 0.004, b - 0.075]]) {
      P.caja(d, q, r, y0 + 0.015, y1 - 0.075, -D, F - 0.018, TAB);
      for (const [x0, x1] of [[q, q + 0.09], [r - 0.09, r]]) P.caja(d, x0, x1, y0 + 0.015, y1 - 0.075, F - 0.018, F, PINO);
      for (const [v0, v1] of [[0.007, 0.2], [0.42, 0.48], [0.71, 0.76], [0.93, 0.968]]) P.caja(d, q + 0.09, r - 0.09, y0 + alto * v0, y0 + alto * v1, F - 0.018, F - 0.001, PINO);
      for (const [v0, v1] of [[0.2, 0.42], [0.48, 0.71], [0.76, 0.93]]) P.caja(d, q + 0.125, r - 0.125, y0 + alto * v0 + 0.035, y0 + alto * v1 - 0.035, F - 0.018, F - 0.004, matiz(PINO, azar(v0 * 9 + q), 0.12));
    }
  });
  d.con(MAT.metal, () => { P.caja(d, c - 0.045, c - 0.012, y0 + 0.93, y0 + 1.2, F, F + 0.012, FORJA); P.caja(d, c - 0.06, c + 0.003, y0 + 1.03, y0 + 1.09, F, F + 0.01, FORJA); P.caja(d, c - 0.035, c - 0.022, y0 + 1.07, y0 + 1.085, F + 0.012, F + 0.05, FORJA); P.caja(d, c - 0.035, c + 0.07, y0 + 1.07, y0 + 1.085, F + 0.05, F + 0.062, FORJA); });
}

/** Farol del balcón, como en la foto del 5 de abril de 2026: sin cristales, cuatro varillas, aro abajo, tapa de cúpula con cresta y corona, y brazo de cuello de cisne sobre placa de fundición. `h` es el aro de abajo. */
function farolBalcon(d: Malla, P: Plano, s: number, h: number) {
  const N = '#25272a', V = 0.36, c = P.en(s, h, V), gira = Math.atan2(P.n[2], P.n[0]), e = (a: number, y: number, r: number): V3 => [c[0] + Math.cos(a + gira) * r, c[1] + y, c[2] + Math.sin(a + gira) * r];
  d.con(MAT.metal, () => {
    P.caja(d, s - 0.04, s + 0.04, h - 0.88, h + 0.02, 0.005, 0.045, N); for (const y of [h + 0.02, h - 0.88]) esfera(d, P.en(s, y, 0.025), 0.045, N, 6);
    // Escudete ovalado de la placa y brazo.
    const o: V3[] = []; for (let k = 0; k <= 14; k++) { const a = (k * Math.PI) / 7; o.push(P.en(s, h - 0.32 + Math.sin(a) * 0.17, 0.13 + Math.cos(a) * 0.075)); } tubo(d, o, 0.022, N, 5);
    tubo(d, [P.en(s, h - 0.5, 0.06), P.en(s, h - 0.44, 0.2), P.en(s, h - 0.39, 0.29), P.en(s, h - 0.33, V - 0.01), P.en(s, h - 0.2, V)], 0.03, N, 7); torno(d, c, [[0.03, -0.24], [0.06, -0.2], [0.065, -0.17], [0.035, -0.14], [0.03, -0.1]], 10, N);
    for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; tubo(d, [e(a, 0.005, 0.165), e(a, 0.5, 0.25)], 0.011, N, 4); tubo(d, [e(a, -0.12, 0.03), e(a, -0.04, 0.08), e(a, -0.055, 0.14), e(a, 0.005, 0.17)], 0.012, N, 4); }
    torno(d, c, [[0.155, -0.015], [0.175, -0.015], [0.175, 0.02], [0.155, 0.02], [0.155, -0.015]], 16, N);
    torno(d, c, [[0.235, 0.47], [0.27, 0.47], [0.28, 0.55], [0.3, 0.58], [0.29, 0.61], [0.25, 0.68], [0.17, 0.745], [0.075, 0.78], [0.055, 0.82], [0.085, 0.85], [0.08, 0.87], [0, 0.87]], 18, '#2f3439'); torno(d, c, [[0.235, 0.47], [0.24, 0.56], [0, 0.57]], 18, '#17181a');
    const punta = (n: number, y: number, r: number, al: number, ab: number) => { for (let k = 0; k < n; k++) { const a = (k * 2 * Math.PI) / n, w = Math.PI / n; d.tri(e(a - w, y, r), e(a + w, y, r), e(a, y + al, r + ab), N, [Math.cos(a + gira), 0.2, Math.sin(a + gira)]); } }; punta(16, 0.6, 0.292, 0.075, 0.025); punta(10, 0.86, 0.082, 0.085, 0.025);
  });
  d.con(MAT.plastico, () => d.quad(e(-0.8, 0.5, 0.17), e(0.8, 0.5, 0.17), e(2.3, 0.5, 0.17), e(-2.3, 0.5, 0.17), '#c9b8a4', [0, -1, 0]));
}

export function fachadaAyuntamiento(m: Malla, d: Malla, P: Pared, g: number, ale: number, cortes: Hueco[], pared: string) {
  const L = P.L, S = (px: number) => L - ((px - 315) / 600) * L, esc = L / 600, y = g + 0.03, suelo1 = g + 3.45, X = (u: number) => L - u; // X: metros desde la esquina izquierda vista desde la plaza
  const yB = suelo1 + 0.03, yA = Math.min(ale - 0.5, suelo1 + 2.25);
  const sardinel = (a: number, b: number, y0: number, y1: number, v: number) => { m.marco = { ox: P.x, oz: P.z, ux: P.ux, uz: P.uz, tipo: SARDINEL, L: P.L }; P.plano(m, a, b, y0, y1, v, pared); m.marco = null; };
  [393, 505, 607, 727, 840].forEach((px, i) => arco(m, d, P, S(px), 80 * esc, i % 2 ? yB : yB + 1.0, yA, pared, cortes, 31 * i + 7, i % 2 === 1));
  // Bajos: dos ventanas con reja de volutas y dos puertas dobles de cuarterones, entre pilastras.
  for (const [a, b] of [[350, 428], [812, 896]]) {
    const h = { a: S(b), b: S(a), y0: y + 1.14, y1: y + 2.6 }; cortes.push(h);
    caja_(m, P, h, 0.18, pared, '#9da2a2', MAT.vidrio);
    d.con(MAT.tela, () => { const q = 12, w = h.b - h.a - 0.14; for (let i = 0; i < q; i++) { const s = h.a + 0.07 + (i * w) / q; P.plano(d, s, s + (w / q) * 0.7, h.y0 + 0.08, h.y1 - 0.08, -0.174, matiz('#dfe0dc', azar(i * 3 + a), 0.08)); } });
    d.con(MAT.madera, () => { const c = (h.a + h.b) / 2; for (const s of [h.a + 0.04, c, h.b - 0.04]) P.caja(d, s - 0.04, s + 0.04, h.y0, h.y1, -0.17, -0.12, PINO); for (const q of [h.y0, (h.y0 + h.y1) / 2, h.y1 - 0.08]) P.caja(d, h.a, h.b, q, q + 0.08, -0.17, -0.12, PINO); });
    rejaVolutas(d, P, h.a - 0.1, h.b + 0.1, h.y0 - 0.12, h.y1 + 0.08, 0.09);
    sardinel(h.a - 0.12, h.b + 0.12, h.y1, h.y1 + 0.25, 0.004); d.con(MAT.enfoscado, () => P.caja(d, h.a - 0.12, h.b + 0.12, h.y0 - 0.2, h.y0 - 0.14, 0, 0.05, '#a85c3a'));
  }
  for (const [a, b] of [[473, 586], [655, 783]]) {
    const h = { a: S(b), b: S(a), y0: y + 0.04, y1: y + 2.44 }; cortes.push(h); portada(m, d, P, h, pared);
    // Mochetas de ladrillo, una hilada sí y otra no, y dintel a sardinel.
    d.con(MAT.enfoscado, () => { for (const [x0, x1] of [[h.a - 0.2, h.a - 0.004], [h.b + 0.004, h.b + 0.2]]) { P.caja(d, x0 + 0.006, x1 - 0.004, y - 0.05, h.y1 + 0.02, 0, 0.038, LLAGA, false); for (let q = 0; q * 0.0625 < 2.4; q++) P.caja(d, x0 + (q % 2) * 0.01, x1, y + q * 0.0625, y + q * 0.0625 + 0.052, 0.03, 0.05, matiz(LADRILLO, azar(q * 7 + a + x0), 0.24), false); } });
    m.con(MAT.enfoscado, () => P.caja(m, h.a - 0.2, h.b + 0.2, h.y1 + 0.004, h.y1 + 0.25, 0, 0.045, '#8f5034')); sardinel(h.a - 0.2, h.b + 0.2, h.y1 + 0.004, h.y1 + 0.25, 0.049);
  }
  // Puerta derecha: boca del buzón en la hoja y vitrina de avisos en la mocheta de la derecha.
  { const a = S(783), b = S(655), c = (a + b) / 2, k = a + 0.02; d.con(MAT.metal, () => { P.caja(d, (a + c) / 2 - 0.12, (a + c) / 2 + 0.16, y + 0.86, y + 0.95, -0.34, -0.318, '#8d9093'); P.caja(d, (a + c) / 2 - 0.09, (a + c) / 2 + 0.13, y + 0.88, y + 0.93, -0.32, -0.314, '#6f7275'); });
    d.con(MAT.madera, () => P.caja(d, a, k + 0.04, y + 1.5, y + 2.0, -0.3, 0.02, '#b9752f')); d.con(MAT.plastico, () => d.quad(P.en(k + 0.043, y + 1.55, -0.27), P.en(k + 0.043, y + 1.55, -0.01), P.en(k + 0.043, y + 1.95, -0.01), P.en(k + 0.043, y + 1.95, -0.27), '#cfc9b4', [P.ux, 0, P.uz])); }
  d.con(MAT.enfoscado, () => { for (const [a, b] of [[315, 455], [603, 638], [801, 915]]) P.caja(d, S(b), S(a), g - 0.1, y + 0.42, 0, 0.03, '#c0a67c'); });
  // Balcón corrido con baranda abombada: canto negro de verdín y techo más claro.
  const v = 0.72, c0 = 0.02, c1 = L - 0.02;
  m.con(MAT.hormigon, () => { P.caja(m, c0, c1, suelo1 - 0.1, suelo1, 0, v, '#6f6a58'); P.caja(m, c0 + 0.05, c1 - 0.05, suelo1 - 0.2, suelo1 - 0.1, 0, v - 0.06, '#a8987a'); });
  d.con(MAT.metal, () => {
    const curva: [number, number][] = [[0, 0.02], [0.12, 0.12], [0.3, 0.17], [0.5, 0.1], [0.68, 0.02], [0.95, 0]];
    const n = Math.round((c1 - c0) / 0.13), p = (c1 - c0 - 0.06) / n, D = v - 0.08;
    for (let i = 0; i <= n; i++) { const s = c0 + 0.03 + i * p, r = 0.0065;
      for (let k = 0; k + 1 < curva.length; k++) { const [a, b] = [curva[k], curva[k + 1]];
        d.quad(P.en(s - r, suelo1 + a[0], D + a[1]), P.en(s + r, suelo1 + a[0], D + a[1]), P.en(s + r, suelo1 + b[0], D + b[1]), P.en(s - r, suelo1 + b[0], D + b[1]), FORJA, n0(P));
        for (const o of [-r, r]) d.quad(P.en(s + o, suelo1 + a[0], D + a[1] - r), P.en(s + o, suelo1 + a[0], D + a[1] + r), P.en(s + o, suelo1 + b[0], D + b[1] + r), P.en(s + o, suelo1 + b[0], D + b[1] - r), FORJA, [P.ux * o, 0, P.uz * o]); }
      P.caja(d, s - 0.013, s + 0.013, suelo1 + 0.46, suelo1 + 0.54, D + 0.087, D + 0.113, FORJA);
      if (i < n) { corazon(d, P, s + p / 2, suelo1 + 0.82, p, 0.22, D + 0.012); corazon(d, P, s + p / 2, suelo1 + 0.28, p, 0.22, D + 0.166, true); } }
    for (const [yy, dd] of [[0.05, 0.04], [0.95, 0]]) { P.caja(d, c0, c1, suelo1 + yy, suelo1 + yy + 0.022, v - 0.095 + dd, v - 0.065 + dd, FORJA); for (const s of [c0, c1 - 0.02]) P.caja(d, s, s + 0.02, suelo1 + yy, suelo1 + yy + 0.022, 0, v - 0.07, FORJA); }
    for (const s of [c0 + 0.01, c1 - 0.01]) for (let q = 0.1; q < v - 0.09; q += 0.13) for (let k = 0; k + 1 < curva.length; k++) { // los costados también abomban, hacia fuera
      const [a, b] = [curva[k], curva[k + 1]], f = s < L / 2 ? -1 : 1, e = (t: [number, number], o: number, w: number): V3 => P.en(s + f * t[1] * 0.8 + w, suelo1 + t[0], q + o), r = 0.0065;
      for (const [w, z] of [[-r, -1], [r, 1]]) d.quad(e(a, -r, w), e(a, r, w), e(b, r, w), e(b, -r, w), FORJA, [P.ux * z, 0, P.uz * z]); d.quad(e(a, r, -r), e(a, r, r), e(b, r, r), e(b, r, -r), FORJA, n0(P)); }
  });
  // Faroles y aparato de aire.
  { const F = P.en(L, 0, 0), I = P.en(0, 0, 0), Q = new Plano([F[0], F[2]], [I[0], I[2]], 0); for (const px of [441, 782]) farolBalcon(d, Q, L - S(px), yA - 0.34); }
  d.con(MAT.plastico, () => { const a = S(412), b = S(342); P.caja(d, a, b, suelo1 + 0.05, suelo1 + 0.72, 0.18, 0.46, '#dedcd4'); P.plano(d, a + 0.06, a + 0.5, suelo1 + 0.12, suelo1 + 0.64, 0.465, '#cfcec6'); P.arco(d, a + 0.3, 0.46, suelo1 + 0.15, suelo1 + 0.61, 0.47, '#4e5152'); for (const q of [0.05, 0.1, 0.15, 0.2]) for (let k = 0; k < 20; k++) { const e = (n: number, r: number): V3 => P.en(a + 0.3 + Math.cos((n * Math.PI) / 10) * r, suelo1 + 0.38 + Math.sin((n * Math.PI) / 10) * r, 0.476); d.quad(e(k, q), e(k + 1, q), e(k + 1, q + 0.012), e(k, q + 0.012), '#a9aaa6', n0(P)); } });
  // Placas solares sobre el faldón de la plaza: seis columnas por cuatro filas (foto de 2026 y foto aérea).
  // El faldón cae según el eje de la casa y la fachada va algo girada: la cota sale de la distancia a la esquina baja, no de la fachada.
  { const eje: [number, number] = [-0.9923, -0.124], esq = P.en(0, 0, 0), fin = P.en(L, 0, 0), hondo = (x: number, z: number) => (x - esq[0]) * -eje[1] + (z - esq[2]) * eje[0], baja = Math.min(0, hondo(fin[0], fin[2])), x0 = L - 6.12, w = 0.985, hh = 1.12, q = (s: number, t: number, e = 0): V3 => { const p = P.en(s, 0, -t); return [p[0], ale + 0.32 * (hondo(p[0], p[2]) - baja) + 0.17 + e, p[2]]; }; for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) { const a = x0 + i * w, t = 0.42 + k * hh; m.con(MAT.metal, () => m.quad(q(a, t), q(a + w - 0.015, t), q(a + w - 0.015, t + hh - 0.015), q(a, t + hh - 0.015), '#c6cace', [0, 1, 0])); m.con(MAT.placa, () => m.quad(q(a + 0.03, t + 0.03, 0.006), q(a + w - 0.045, t + 0.03, 0.006), q(a + w - 0.045, t + hh - 0.045, 0.006), q(a + 0.03, t + hh - 0.045, 0.006), '#2c4270', [0, 1, 0])); }
    m.con(MAT.metal, () => m.quad(q(x0, 0.42), q(x0 + 6 * w, 0.42), q(x0 + 6 * w, 0.42, -0.12), q(x0, 0.42, -0.12), '#8d9196', n0(P))); 
    // Alero de hormigón bajo la teja, con el canto recto.
    { const f = 0.36, e = (s: number, t: number, h: number): V3 => { const p = q(s, -t); return [p[0], p[1] - 0.17 - h, p[2]]; }, H = '#a39478';
      m.con(MAT.hormigon, () => { m.quad(e(0, f, 0.3), e(L, f, 0.3), e(L, f, 0.08), e(0, f, 0.08), H, n0(P)); m.quad(e(0, 0, 0.42), e(L, 0, 0.42), e(L, f, 0.3), e(0, f, 0.3), '#94866c', [0, -1, 0]); for (const [s, k] of [[0, -1], [L, 1]]) m.quad(e(s, 0, 0.42), e(s, f, 0.3), e(s, f, 0.08), e(s, 0, 0.08), H, [P.ux * k, 0, P.uz * k]); }); }
    // Dos chimeneas en la cumbrera y la torre de la antena con sus vientos; altura y fondo estimados con la foto del 5 de abril de 2026.
    const base = (u: number, t: number): V3 => { const p = q(X(u), t); return [p[0], p[1] - 0.17, p[2]]; };
    for (const [u, t, r, h] of [[4.65, 7, 0.24, 0.62], [6.25, 7, 0.24, 0.3]]) { const [cx, cy, cz] = base(u, t), C = (w: number, y0: number, y1: number, c: string, mat: number) => m.con(mat, () => { const Q = Object.assign(Object.create(Object.getPrototypeOf(P)) as Pared, P, { x: cx - P.ux * w - P.nx * w, z: cz - P.uz * w - P.nz * w }); Q.caja(m, 0, w * 2, cy + y0, cy + y1, 0, w * 2, c); m.quad(Q.en(0, cy + y0, 0), Q.en(w * 2, cy + y0, 0), Q.en(w * 2, cy + y1, 0), Q.en(0, cy + y1, 0), c, [-P.nx, 0, -P.nz]); });
      C(r, -0.35, h, '#a9623f', MAT.enfoscado); for (let k = 0; k < 3; k++) C(r + 0.05, h + 0.06 + k * 0.12, h + 0.11 + k * 0.12, '#b5ab98', MAT.hormigon); C(r - 0.07, h, h + 0.34, '#4a443d', MAT.hormigon); }
    { const [cx, cy, cz] = base(3.85, 7), H = 4.9, R = 0.13, C = '#b4b6b6', pie = (k: number, h: number): V3 => { const a = k * 2.0944 + 0.4, r = h > H - 0.5 ? R * Math.max(0.12, (H - h) / 0.5) : R; return [cx + Math.cos(a) * r, cy + h, cz + Math.sin(a) * r]; };
      d.con(MAT.metal, () => { for (let k = 0; k < 3; k++) { tubo(d, [pie(k, -0.2), pie(k, H - 0.5), pie(k, H)], 0.011, C, 4); const n = 11; for (let i = 0; i < n; i++) { const h = (i * (H - 0.5)) / n, w = ((i + 1) * (H - 0.5)) / n; tubo(d, [pie(k + (i % 2), h), pie(k + 1 - (i % 2), w)], 0.005, C, 3); } }
        for (const [h, l, dx] of [[2.55, 0.75, 1], [1.45, 0.45, -1]] as const) { const e = (a: number, b: number, o = 0): V3 => [cx + P.ux * a * dx + P.nx * b, cy + h + o, cz + P.uz * a * dx + P.nz * b]; tubo(d, [e(-l * 0.4, 0), e(l, 0)], 0.01, '#77797a', 4); for (let i = 0; i < 7; i++) { const s = -l * 0.35 + (i * l * 1.3) / 6, w = 0.24 - i * 0.018; tubo(d, [e(s, -w), e(s, w)], 0.005, '#8d8f90', 3); } } });
      d.con(MAT.metal, () => { for (const [u, t] of [[0.5, 1.2], [7, 1.2], [0.5, 12.6], [7, 12.6]]) { const p = base(u, Math.min(t, 14 - t)), b: V3 = [P.en(X(u), 0, -t)[0], p[1], P.en(X(u), 0, -t)[2]]; tubo(d, [[cx, cy + 3.9, cz], b], 0.003, '#8a8b8a', 3); } }); }
  }
  // Mástiles de acero sujetos por dentro a la baranda, con perilla.
  d.con(MAT.metal, () => { for (const px of [449, 537, 641, 739]) { const s = S(px), t = ale + 0.14, D = v - 0.115; tubo(d, [P.en(s, suelo1, D), P.en(s, t, D)], 0.016, ACERO, 8); esfera(d, P.en(s, t + 0.02, D), 0.026, '#c9cbcb', 6); P.caja(d, s - 0.05, s + 0.05, suelo1, suelo1 + 0.012, D - 0.05, D + 0.05, '#8f9191'); for (const h of [0.16, 0.9]) P.caja(d, s - 0.026, s + 0.026, suelo1 + h, suelo1 + h + 0.04, D - 0.024, D + 0.045, '#8f9191'); } });
  // Tubos y cables: el blanco que sale del farol izquierdo, los grises de la esquina y los negros bajo el balcón.
  const linea = (l: [number, number][], r: number, c: string, D = r + 0.012, n = 6) => tubo(d, l.map(([u, h]) => P.en(X(u), h, D)), r, c, n);
  d.con(MAT.plastico, () => {
    const u0 = (430 - 315) * esc + 0.21, yt = yA + 0.29, u1 = (557 - 315) * esc;
    linea([[u0, suelo1 + 0.05], [u0, yt - 0.12]], 0.02, TUBO); linea([[u0 + 0.06, yt], [u1 - 0.14, yt], [u1 - 0.03, yt - 0.05], [u1, yt - 0.17], [u1, yt - 0.42]], 0.024, TUBO, 0.05); linea([[u1, yt - 0.42], [u1 - 0.12, yt - 0.72], [u1 - 0.12, yt - 1.0], [u1 - 0.02, yt - 1.04]], 0.014, '#8f8f8b', 0.045);
    for (const o of [0.06, 0.1]) linea([[o, g + 0.45], [o, ale - 0.5]], 0.013, '#8d8b86');
    linea([[0.02, suelo1 - 0.27], [2.4, suelo1 - 0.29], [4.9, suelo1 - 0.265], [L - 0.1, suelo1 - 0.29]], 0.012, '#24211f'); linea([[0.3, suelo1 - 0.31], [3.2, suelo1 - 0.325], [L - 0.1, suelo1 - 0.31]], 0.009, '#2d2926');
    linea([[2.0, suelo1 - 0.28], [2.0, suelo1 - 0.62]], 0.007, '#24211f'); linea([[5.62, suelo1 - 0.28], [5.62, suelo1 - 0.72], [5.5, suelo1 - 0.78]], 0.007, '#24211f');
    // Caja de la línea, su haz hacia la casa de al lado y la caja pequeña de arriba.
    P.caja(d, X(L - 0.01), X(L - 0.27), suelo1 - 0.62, suelo1 - 0.28, 0.01, 0.14, '#bdbbb4'); for (const o of [0.06, 0.13, 0.2]) linea([[L - o, suelo1 - 0.62], [L - o, suelo1 - 0.78], [L - o * 0.6, g + 2.68], [L - 0.005, g + 2.62]], 0.009, '#22201e');
    P.caja(d, 0.02, 0.16, yB + 1.2, yB + 1.32, 0, 0.06, '#d8d5cb'); linea([[L - 0.09, yB + 1.32], [L - 0.03, ale - 0.62]], 0.006, '#d0ccc0'); linea([[L - 0.09, yB + 1.2], [L - 0.05, suelo1 + 0.1]], 0.006, '#4a4642');
  });
  // Tubo de protección de los cables, de la acera a 2,6 m, con sus abrazaderas.
  d.con(MAT.metal, () => { linea([[L - 0.1, g - 0.05], [L - 0.1, g + 2.6]], 0.048, '#85807b', 0.055, 10); for (const h of [0.42, 2.42]) P.caja(d, 0.04, 0.16, g + h, g + h + 0.03, 0, 0.11, '#a9a6a0'); });
  // Buzón de Correos: el frente y su rótulo son de la imagen.
  d.con(MAT.plastico, () => { const s = S(620); P.caja(d, s - 0.205, s + 0.205, y + 1.0, y + 1.5, 0, 0.2, '#e6bd0f'); P.caja(d, s - 0.22, s + 0.22, y + 1.5, y + 1.525, 0, 0.225, '#e9c216'); P.caja(d, S(710) - 0.15, S(710) + 0.15, y + 2.93, y + 3.08, 0, 0.045, '#3b3f42'); });
  // Tiesto con mata seca tras la baranda.
  d.con(MAT.barro, () => P.caja(d, X(4.35), X(3.95), suelo1, suelo1 + 0.14, 0.3, 0.46, '#5f5146')); d.con(MAT.madera, () => { for (let k = 0; k < 16; k++) { const a = azar(k * 3.3 + 1), b = azar(k * 5.1 + 2), c = azar(k * 7.7 + 3); tubo(d, [P.en(X(4 + a * 0.3), suelo1 + 0.13, 0.38), P.en(X(3.92 + b * 0.46), suelo1 + 0.24 + c * 0.1, 0.3 + a * 0.16)], 0.004, '#6b5844', 3); } });
}
const n0 = (P: Pared): V3 => [P.nx, 0, P.nz];
