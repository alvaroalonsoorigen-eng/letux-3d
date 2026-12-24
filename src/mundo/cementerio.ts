/** Cementerio Municipal de Letux: portada con verja y cruz (foto del Catastro) y, dentro, los paseos, bloques y filas que se ven en la foto aérea del IGN.
 *  Las sepulturas son genéricas y no llevan nombres. Alturas y frentes de los nichos, estimados. Las tapias van en scripts/tapias_mano.json; el volumen del Catastro (002504800, que era todo el recinto) se quita en monumentos.ts. */
import { azar } from '../datos';
import { MAT, matiz, type Malla, type V3 } from './malla';
import { Pared } from './pared';
import type { Segmento } from './edificios';

type P2 = [number, number];
/** Sepulturas en tierra: x, z y 1 si es clara. */
const TUMBAS: [number, number, number][] = [
  [390.5, 468.9, 0], [391.3, 471.3, 0], [392.1, 473.7, 0], [395.2, 483.4, 0], [392.7, 470.9, 0], [393.4, 473.3, 0], [396.6, 483.0, 0], [401.2, 497.6, 1],
  [402.0, 500.0, 1], [394.0, 470.4, 1], [394.8, 472.9, 1], [397.9, 482.6, 1], [403.4, 499.6, 1], [395.4, 470.0, 1], [396.2, 472.4, 1], [398.5, 479.7, 1],
  [399.3, 482.1, 0], [402.4, 491.8, 1], [396.0, 467.1, 1], [396.8, 469.5, 1], [399.1, 476.8, 1], [399.9, 479.3, 1], [400.7, 481.7, 0], [402.3, 486.5, 1],
  [403.0, 489.0, 1], [403.8, 491.4, 1], [404.6, 493.8, 1], [397.4, 466.7, 0], [398.2, 469.1, 1], [400.5, 476.4, 1], [402.1, 481.2, 1], [402.9, 483.7, 1],
  [403.6, 486.1, 1], [404.4, 488.5, 1], [406.7, 495.8, 1], [407.5, 498.2, 1], [398.8, 466.2, 0], [399.6, 468.7, 1], [404.2, 483.2, 1], [408.1, 495.4, 1],
  [408.9, 497.8, 1], [411.7, 496.9, 1], [405.3, 515.0, 0], [406.7, 514.6, 0], [409.8, 524.3, 1], [412.9, 534.0, 1], [413.7, 536.4, 1], [414.4, 538.8, 0],
  [408.0, 514.1, 0], [408.8, 516.6, 1], [411.2, 523.8, 1], [411.9, 526.3, 1], [412.7, 528.7, 1], [413.5, 531.1, 1], [414.3, 533.5, 1], [415.0, 536.0, 1],
  [415.8, 538.4, 1], [410.2, 516.1, 1], [411.0, 518.5, 1], [412.5, 523.4, 1], [413.3, 525.8, 1], [414.1, 528.2, 1], [414.9, 530.7, 1], [416.4, 535.5, 1],
  [410.8, 513.2, 1], [414.7, 525.4, 1], [415.5, 527.8, 1], [416.3, 530.2, 0], [417.0, 532.7, 1], [441.1, 522.3, 1], [441.9, 524.7, 1], [442.7, 527.1, 0],
  [441.7, 519.4, 1], [442.5, 521.8, 1], [443.3, 524.3, 1], [444.0, 526.7, 0], [445.4, 526.2, 1], [445.1, 515.6, 0],
];
/** Paseos claros: eje y ancho. */
const PASEOS: [P2[], number][] = [
  [[[401.4, 462.6], [405.6, 474], [411.6, 487], [422.6, 505.6], [431.4, 531.6]], 2.8], [[[405.2, 463.4], [410.6, 476]], 5], [[[414.6, 473.6], [419.6, 482], [427, 492.3], [433.6, 501.4]], 3],
  [[[411.3, 483.4], [419, 481]], 1.6], [[[422.8, 505.4], [435, 501.2]], 2.6], [[[433.4, 503.4], [439.4, 529.4]], 1.5], [[[411.3, 507], [420, 537]], 1.2], [[[407.4, 504.4], [414, 502.4]], 3], [[[420.4, 537.2], [443.6, 529.8]], 1.6],
];
const BLANCO = '#e9e4d8', TEJADO = '#a8756a', LAPIDA = ['#d9d6cf', '#c3bfb8', '#8b8a8c', '#6d6c70', '#b7ab9c'];

export function mallaCementerio(suelo: (x: number, z: number) => number, m: Malla, segs: Segmento[]) {
  const pared = (a: P2, b: P2) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return new Pared(a[0], a[1], (b[0] - a[0]) / L, (b[1] - a[1]) / L, L); };
  const tapa = (P: Pared, s0: number, s1: number, d0: number, d1: number) => { const q = ([[s0, d0], [s1, d0], [s1, d1], [s0, d1]] as P2[]).map(([s, d]) => P.en(s, 0, d)); q.forEach((a, i) => { const b = q[(i + 1) % 4]; segs.push([a[0], a[2], b[0], b[2]]); }); };
  const cotas = (P: Pared, s0: number, s1: number, d0: number, d1: number) => { const v: number[] = []; for (let i = 0; i <= 6; i++) for (const d of [d0, (d0 + d1) / 2, d1]) { const q = P.en(s0 + ((s1 - s0) * i) / 6, 0, d); v.push(suelo(q[0], q[2])); } return [Math.min(...v), Math.max(...v)]; };

  m.con(MAT.hormigon, () => PASEOS.forEach(([eje, w], n) => {
    for (let k = 0; k + 1 < eje.length; k++) {
      const P = pared(eje[k], eje[k + 1]), ns = Math.ceil(P.L / 1.5), nt = Math.ceil(w / 1.5), y = 0.04 + n * 0.004, q = (i: number, j: number): V3 => { const a = P.en((P.L * i) / ns, 0, -w / 2 + (w * j) / nt); return [a[0], suelo(a[0], a[2]) + y + k * 0.002, a[2]]; };
      for (let i = 0; i < ns; i++) for (let j = 0; j < nt; j++) m.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), '#cfc8ba', [0, 1, 0]);
    }
  }));

  /** Bloque de nichos entre s0 y s1: d0 es la trasera y d1 el frente. Se escalona cada pocos metros con el terreno. */
  const nichos = (P: Pared, s0: number, s1: number, d0: number, d1: number, h: number, doble = false, paso = 6.4) => {
    const n = Math.max(1, Math.round((s1 - s0) / paso));
    for (let k = 0; k < n; k++) {
      const a = s0 + ((s1 - s0) * k) / n, b = s0 + ((s1 - s0) * (k + 1)) / n, [lo, g] = cotas(P, a, b, d0, d1), y = g + h, nc = Math.max(1, Math.floor((b - a - 0.2) / 0.82)), nf = Math.floor((h - 0.3) / 0.68), mg = (b - a - nc * 0.82) / 2;
      m.con(MAT.enfoscado, () => P.caja(m, a, b, lo - 0.3, y, d0, d1, matiz(BLANCO, azar(a + d0), 0.04).getStyle(), false));
      const alto = doble ? 0 : 0.3, e = (s: number, d: number, v: number): V3 => P.en(s, v, d);
      m.con(MAT.teja, () => { m.quad(e(a, d0 - 0.05, y + 0.06 + alto), e(b, d0 - 0.05, y + 0.06 + alto), e(b, d1 + 0.18, y + 0.06), e(a, d1 + 0.18, y + 0.06), TEJADO, [0, 1, 0]); });
      m.con(MAT.enfoscado, () => { P.caja(m, a, b, y - 0.06, y + 0.055, d1, d1 + 0.18, '#d8d0c2'); for (const s of [a, b]) m.quad(e(s, d0, y), e(s, d1, y), e(s, d1, y + 0.06), e(s, d0, y + 0.06 + alto), BLANCO, [s === a ? -P.ux : P.ux, 0, s === a ? -P.uz : P.uz]); });
      m.con(MAT.piedra, () => { for (let i = 0; i < nc; i++) for (let j = 0; j < nf; j++) for (const lado of doble ? [1, -1] : [1]) {
        const s = a + mg + i * 0.82, v = g + 0.2 + j * 0.68, d = lado > 0 ? d1 + 0.012 : d0 - 0.012, r = azar(s * 13 + j * 7 + lado);
        m.quad(e(s + 0.05, d, v), e(s + 0.77, d, v), e(s + 0.77, d, v + 0.58), e(s + 0.05, d, v + 0.58), LAPIDA[Math.floor(r * 5)], [P.nx * lado, 0, P.nz * lado]);
      } });
      tapa(P, a, b, d0, d1);
    }
  };
  const este = pared([455.9, 523.8], [408.6, 459.6]), sur = pared([414.4, 548.2], [463.2, 529.1]), L = este.L;
  for (const [a, b] of [[4.6, 14.5], [26.2, 33.6], [36.5, 52.3], [68.2, 78.6]]) nichos(este, L - b, L - a, 0.2, 3.1, 2.75);
  for (const [a, b] of [[2, 26], [26.1, 33], [33.1, 41.5]]) nichos(sur, a, b, 0.2, 3.3, 2.75);
  // Los dos bloques del centro.
  nichos(pared([416, 486.9], [425.5, 502.8]), 0, 18.5, -3, 3, 2.75, true);
  const Q = pared([408.3, 479], [411.3, 483.6]), [lo, g] = cotas(Q, 0, 5.4, 0, -5.4);
  m.con(MAT.enfoscado, () => Q.caja(m, 0, 5.4, lo - 0.3, g + 3, -5.4, 0, BLANCO, false)); m.con(MAT.teja, () => Q.caja(m, -0.12, 5.52, g + 3, g + 3.12, -5.52, 0.12, '#b98078')); tapa(Q, 0, 5.4, -5.4, 0);

  m.con(MAT.piedra, () => TUMBAS.forEach(([x, z, claro]) => {
    const r = azar(x * 7 + z), P = new Pared(x - 0.3 * 0.95, z - 0.95 * 0.95, 0.305, 0.952, 1.9), [a, b] = cotas(P, 0, 1.9, -0.4, 0.4), c = matiz(claro ? '#d8d4cb' : ['#77757a', '#8d8986', '#66646a'][Math.floor(r * 3)], r, 0.06).getStyle();
    P.caja(m, 0, 1.9, a - 0.15, b + 0.22 + r * 0.12, -0.4, 0.4, c, false);
    if (r < 0.45) { P.caja(m, 0.03, 0.13, b + 0.2, b + 1.05, -0.05, 0.05, c, false); P.caja(m, 0.03, 0.13, b + 0.72, b + 0.82, -0.25, 0.25, c); } else P.caja(m, 0, 0.13, b + 0.2, b + 0.75 + r * 0.25, -0.36, 0.36, c, false);
    tapa(P, 0.1, 1.8, -0.3, 0.3); // algo menos que la losa: entre fila y fila se pasa a pie
  }));

  // Portada: dintel con teja sobre la verja negra de dos hojas, remate curvo a la derecha y cruz de forja. Se deja abierta la hoja derecha para poder entrar.
  const F = pared([388.1, 466.2], [408.6, 459.6]), [fb, fg] = cotas(F, 11, 15.4, -0.2, 0.2), G0 = 11.74, G1 = 14.74, N = '#24262a', H = fg + 2.72;
  m.con(MAT.enfoscado, () => {
    F.caja(m, 11.04, G0, fb - 0.5, H, -0.17, 0.17, '#f0ede5'); F.caja(m, G1, 15.34, fb - 0.5, H, -0.17, 0.17, '#f0ede5'); F.caja(m, G0, G1, fg + 2.36, H, -0.17, 0.17, '#f0ede5');
    const n = 9, y = (t: number) => H - 0.72 * (1 - Math.cos(t * Math.PI)) / 2;
    for (let k = 0; k < n; k++) {
      const s1 = 11.04 - (1.4 * k) / n, s0 = 11.04 - (1.4 * (k + 1)) / n, y1 = y(k / n), y0 = y((k + 1) / n);
      for (const d of [0.17, -0.17]) m.quad(F.en(s0, fb - 0.5, d), F.en(s1, fb - 0.5, d), F.en(s1, y1, d), F.en(s0, y0, d), '#f0ede5', [F.nx * Math.sign(d), 0, F.nz * Math.sign(d)]);
      m.quad(F.en(s0, y0, -0.2), F.en(s1, y1, -0.2), F.en(s1, y1, 0.2), F.en(s0, y0, 0.2), '#ded8cb', [0, 1, 0]);
    }
  });
  m.con(MAT.teja, () => { for (const t of [1, -1]) m.quad(F.en(10.98, H + 0.22, 0), F.en(15.4, H + 0.22, 0), F.en(15.4, H - 0.02, 0.36 * t), F.en(10.98, H - 0.02, 0.36 * t), '#c08a6e', [F.nx * t * 0.5, 0.8, F.nz * t * 0.5]); });
  m.con(MAT.enfoscado, () => { for (const s of [10.98, 15.4]) m.tri(F.en(s, H - 0.02, 0.36), F.en(s, H + 0.22, 0), F.en(s, H - 0.02, -0.36), '#e6dfd2', [s < 12 ? -F.ux : F.ux, 0, s < 12 ? -F.uz : F.uz]); });
  const hoja = (P: Pared) => m.con(MAT.metal, () => { P.caja(m, 0, 1.48, fg + 0.06, fg + 1.2, -0.02, 0.02, N); for (const y of [1.2, 2.06]) P.caja(m, 0, 1.48, fg + y, fg + y + 0.05, -0.025, 0.025, N); for (let k = 0; k <= 10; k++) { const s = 0.02 + k * 0.142; P.caja(m, s - 0.011, s + 0.011, fg + 1.2, fg + 2.06, -0.011, 0.011, N); } });
  const p0 = F.en(G0, 0, 0), p1 = F.en(G1, 0, 0);
  hoja(new Pared(p1[0] - F.ux * 1.49, p1[2] - F.uz * 1.49, F.ux, F.uz, 1.5));
  hoja(new Pared(p0[0], p0[2], -F.nx, -F.nz, 1.5)); // abierta hacia dentro
  segs.push([p1[0] - F.ux * 1.49, p1[2] - F.uz * 1.49, p1[0], p1[2]], [p0[0], p0[2], p0[0] - F.nx * 1.48, p0[2] - F.nz * 1.48]);
  tapa(F, 9.64, G0, -0.17, 0.17); tapa(F, G1, 15.34, -0.17, 0.17);
  m.con(MAT.metal, () => { F.caja(m, 13.22, 13.26, H, H + 1.5, -0.02, 0.02, N); F.caja(m, 13, 13.48, H + 1.14, H + 1.18, -0.02, 0.02, N); for (const [s, y] of [[13, 1.1], [13.44, 1.1], [13.2, 1.48]]) F.caja(m, s, s + 0.08, H + y, H + y + 0.12, -0.02, 0.02, N); });
  // Pileta negra sobre peana blanca, a la izquierda de la puerta.
  const f = F.en(16.9, 0, 0.45), y = suelo(f[0], f[2]);
  m.con(MAT.hormigon, () => F.caja(m, 16.65, 17.15, y - 0.1, y + 0.36, 0.17, 0.7, '#e9e6de')); m.con(MAT.metal, () => { F.caja(m, 16.65, 17.15, y + 0.36, y + 0.48, 0.17, 0.7, '#33363a'); F.caja(m, 16.75, 17.05, y + 0.48, y + 1.22, 0.3, 0.6, '#33363a'); }); tapa(F, 16.65, 17.15, 0.17, 0.7);

  // Caseta de la entrada: dos puertas claras y faldón de teja que cae hacia la calle.
  const [cb, cg] = cotas(F, 18.4, F.L, -2.4, 0.17), A = cg + 2.6, C = cg + 3.35, W = '#f0ede5', S0 = 18.4, S1 = F.L, e = (s: number, y: number, dd: number) => F.en(s, y, dd);
  m.con(MAT.enfoscado, () => {
    m.quad(e(S0, cb - 0.4, 0.17), e(S1, cb - 0.4, 0.17), e(S1, A, 0.17), e(S0, A, 0.17), W, [F.nx, 0, F.nz]); m.quad(e(S0, cb - 0.4, -2.4), e(S1, cb - 0.4, -2.4), e(S1, C, -2.4), e(S0, C, -2.4), W, [-F.nx, 0, -F.nz]);
    for (const [s, g] of [[S0, -1], [S1, 1]]) m.quad(e(s, cb - 0.4, -2.4), e(s, cb - 0.4, 0.17), e(s, A, 0.17), e(s, C, -2.4), W, [F.ux * g, 0, F.uz * g]);
    F.caja(m, S0 - 0.1, S1 + 0.1, A - 0.04, A + 0.02, 0.17, 0.42, W);
  });
  m.con(MAT.teja, () => m.quad(e(S0 - 0.12, C + 0.09, -2.5), e(S1 + 0.12, C + 0.09, -2.5), e(S1 + 0.12, A + 0.03, 0.46), e(S0 - 0.12, A + 0.03, 0.46), '#b0604c', [0, 1, 0]));
  for (const s of [S0 + 0.28, S0 + 1.56]) {
    m.con(MAT.metal, () => { F.caja(m, s - 0.05, s + 1.1, cg, cg + 2.3, 0.17, 0.19, '#f4f2ec'); F.caja(m, s, s + 1.05, cg + 0.04, cg + 2.25, 0.17, 0.2, '#dcdccd'); F.caja(m, s + 0.1, s + 0.24, cg + 1.06, cg + 1.1, 0.2, 0.25, N); F.caja(m, s + 0.09, s + 0.14, cg + 0.96, cg + 1.18, 0.2, 0.215, N); });
  }
  tapa(F, S0, S1, -2.4, 0.17);
  // Cuerpo del rincón sureste, de cubierta clara y plana en la foto aérea. Altura estimada y sin huecos: ninguna foto los enseña.
  const R = pared([455.9, 523.8], [459.2, 521.3]), [rb, rg] = cotas(R, 0, 4.1, -6.6, 0);
  m.con(MAT.enfoscado, () => R.caja(m, 0, 4.1, rb - 0.4, rg + 2.8, -6.6, 0, '#ddd6c8', false)); m.con(MAT.hormigon, () => R.caja(m, -0.1, 4.2, rg + 2.8, rg + 2.92, -6.7, 0.1, '#c9cfd0')); tapa(R, 0, 4.1, -6.6, 0);
}
