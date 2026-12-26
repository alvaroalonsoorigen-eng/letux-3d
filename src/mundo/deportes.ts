// Frontón y piscinas municipales. El frontón sigue Street View (enero de 2025); las piscinas, la foto aérea del IGN
// y lo que se ve desde la carretera: dentro del recinto no hay Street View.
import { Color } from 'three';
import { alturaTerreno, azar, dentro, registrarSuelo, type Datos } from '../datos';
import { Malla, MAT, matiz, type V3 } from './malla';
import { Pared } from './pared';
import { hojas, losa, poste, prisma, type Suelo } from './piezas';

type Segmento = [number, number, number, number];
type P2 = [number, number];
// Trazos de cada cifra: arriba, medio, abajo y los cuatro laterales.
const SEG = ['1011111', '0001010', '1111001', '1111010', '0101110', '1110110', '1110111', '1001010'].map((q) => [...q].map((v) => v === '1'));
const ARRIBA: V3 = [0, 1, 0];

/** Pared entre a y b cuya cara buena mira hacia h. */
function pared(a: P2, b: P2, h: P2) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), P = new Pared(a[0], a[1], (b[0] - a[0]) / L, (b[1] - a[1]) / L, L);
  return (h[0] - a[0]) * P.nx + (h[1] - a[1]) * P.nz > 0 ? P : new Pared(b[0], b[1], -P.ux, -P.uz, L);
}

/** Red de seguridad: postes, largueros y retícula de hilo. */
function red(m: Malla, P: Pared, y: (s: number) => number, h: number, d: number, paso = 0.35) {
  m.con(MAT.metal, () => {
    const n = Math.max(1, Math.round(P.L / 2.5)), G = '#9aa19c';
    for (let i = 0; i <= n; i++) { const s = (P.L * i) / n; P.caja(m, s - 0.03, s + 0.03, y(s), y(s) + h, d - 0.03, d + 0.03, G); }
    const linea = (s0: number, y0: number, s1: number, y1: number, g: number) => m.quad(P.en(s0, y0, d), P.en(s1, y1, d), P.en(s1, y1 + g, d), P.en(s0, y0 + g, d), G, [P.nx, 0, P.nz]);
    for (let q = 0; q <= Math.round(h / paso); q++) { const o = Math.min(h, q * paso); linea(0, y(0) + o, P.L, y(P.L) + o, q === 0 || o >= h - 0.01 ? 0.04 : 0.012); }
    for (let s = 0; s < P.L; s += paso) m.quad(P.en(s, y(s), d), P.en(s + 0.012, y(s), d), P.en(s + 0.012, y(s) + h, d), P.en(s, y(s) + h, d), G, [P.nx, 0, P.nz]);
  });
}

/** Alambrada de postes finos con malla de rombos: `y` da el pie en cada punto y `postes`, dónde va cada tubo. */
function alambrada(m: Malla, P: Pared, y: (s: number) => number, h: number, d: number, postes: number[], c = '#34423f', paso = 0.42) {
  m.con(MAT.metal, () => {
    const n: V3 = [P.nx, 0, P.nz];
    for (const s of postes) P.caja(m, s - 0.025, s + 0.025, y(s), y(s) + h, d - 0.025, d + 0.025, c);
    for (let k = 0; k + 1 < postes.length; k++) { const a = postes[k], b = postes[k + 1]; for (const e of [0.03, h - 0.03]) m.quad(P.en(a, y(a) + e, d), P.en(b, y(b) + e, d), P.en(b, y(b) + e + 0.014, d), P.en(a, y(a) + e + 0.014, d), c, n); }
    const s0 = Math.min(...postes), s1 = Math.max(...postes);
    for (let q = s0 - h; q < s1; q += paso) for (const g of [0, 1]) { const a = Math.max(s0, q), b = Math.min(s1, q + h), H = (s: number) => y(s) + (g ? h - (s - q) : s - q); if (b - a > 0.05) m.quad(P.en(a, H(a), d), P.en(b, H(b), d), P.en(b, H(b) + 0.012, d), P.en(a, H(a) + 0.012, d), '#7d8784', n); }
  });
}

/** Hiedra echada sobre una tapia de a a b: sube `alto` por encima de la coronación `y`, cae `cae` por la cara que mira hacia `f` y descansa por detrás. */
function hiedra(m: Malla, a: P2, b: P2, f: P2, y: number, alto: (t: number) => number, cae: (t: number) => number, n: number, tam = 0.15) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), e: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], N = Math.ceil(L / 0.5);
  m.con(MAT.hoja, () => {
    for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, fin = Math.min(1, 0.35 + Math.min(i, N - 1 - i) * 0.35), h = alto(t) * fin, x = a[0] + e[0] * L * t - f[0] * 0.3, z = a[1] + e[1] * L * t - f[1] * 0.3; if (i === 0 || i === N - 1) continue; prisma(m, x, z, e[0], e[1], L / N + 0.02, 0.9 * fin, y - 0.02, y + h * 0.62, '#26311b'); prisma(m, x, z, e[0], e[1], L / N + 0.02, 0.6, y + h * 0.6, y + h * 0.86, '#2b371e'); }
    hojas(m, n, 4397 + a[0], tam, ['#3d4d29', '#4a5a30', '#33421f', '#57633a', '#2c3a1d'], (t, w) => {
      const g = -0.3 * Math.PI + w * 1.35 * Math.PI, c = Math.cos(g), s = Math.sin(g), H = alto(t), r = 1 + 0.12 * Math.sin(t * L * 3.1 + w * 9), d = (s < 0 && c > 0 ? 0.13 + 0.42 * (1 + s / 0.81) : 0.56 * c - 0.02) * r, h = s > 0 ? Math.pow(s, 0.75) * H * r : (s / 0.81) * (c > 0 ? cae(t) : 0.3);
      return { p: [a[0] + e[0] * L * t + f[0] * d, y + h, a[1] + e[1] * L * t + f[1] * d], n: [f[0] * c, s * 0.7 + 0.1, f[1] * c] }; });
  });
}

/** Frontón según Street View (enero de 2025): pared izquierda con su quiebro, rayas cortas numeradas, frontis, celosía en diagonal, grada y medianera con hiedra.
 *  Medidas sacadas de una sola vista, con la planta de la foto aérea: alturas y separaciones con un error de un palmo largo. */
function fronton(d: Datos, m: Malla, segs: Segmento[]) {
  // Terreno sin suelos añadidos: la pista registra el suyo encima y no puede apoyarse en sí misma.
  const suelo: Suelo = (x, z) => alturaTerreno(d, x, z);
  // u: de la calle al frontis; v: de la pared izquierda hacia fuera.
  const o: P2 = [227.1, -126.1], u: P2 = [0.8086, 0.5883], v: P2 = [-u[1], u[0]];
  const p = (s: number, t: number): P2 => [o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t];
  const FONDO = 24.6, ANCHO = 11.2, SOBRE = 0.2; // fondo y ancho, comprobados en la aérea de 2024 y en dos vistas del camino
  if (!d.zonas.some((z) => z.nombre === 'Cancha de Frontón')) return;
  const g = suelo(...p(9, 5)), centro = p(9, 5);
  const VERDE = '#4c6a42', FRONTIS = '#41683d', ROJO = '#7f362d', LINEA = '#d9d8cf', NEGRO = '#25282a';
  /** Medianera de la casa 44: va algo sesgada respecto a la cancha. */
  const linde = (s: number) => 15.7 - 0.134 * (s - 2.1);
  // Suelo de paños de hormigón, cada uno de su tono y con sus manchas.
  const TONOS = ['#8d8377', '#a89c8b', '#7e766b', '#aea392', '#968b7d', '#857c70'], NI = 9, NJ = 5;
  const q3 = (s: number, t: number, h: number): V3 => { const [x, z] = p(s, t); return [x, suelo(x, z) + h, z]; };
  m.con(MAT.hormigon, () => {
    for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) {
      const s0 = (FONDO * i) / NI, s1 = (FONDO * (i + 1)) / NI, f = (s: number, k: number) => (k < 4 ? k * 2.75 : linde(s) - 0.1), c = matiz(TONOS[Math.floor(azar(i * 7 + j * 3.3) * 6)], azar(i + j * 11), 0.05), e = 0.012;
      m.quad(q3(s0 + e, f(s0, j) + e, SOBRE), q3(s1 - e, f(s1, j) + e, SOBRE), q3(s1 - e, f(s1, j + 1) - e, SOBRE), q3(s0 + e, f(s0, j + 1) - e, SOBRE), c, ARRIBA);
    }
    // Junta oscura entre paños y canto de la solera.
    for (let i = 0; i < NI; i++) { const s0 = (FONDO * i) / NI, s1 = (FONDO * (i + 1)) / NI; m.quad(q3(s0, 0, SOBRE - 0.012), q3(s1, 0, SOBRE - 0.012), q3(s1, linde(s1) - 0.1, SOBRE - 0.012), q3(s0, linde(s0) - 0.1, SOBRE - 0.012), '#5f584e', ARRIBA); }
    for (const [s, n] of [[0, -1], [FONDO, 1]]) m.quad(q3(s, 0, SOBRE), q3(s, linde(s) - 0.1, SOBRE), q3(s, linde(s) - 0.1, -0.2), q3(s, 0, -0.2), '#8f877a', [u[0] * n, 0, u[1] * n]);
  });
  const xs = p(0, 0).concat(p(FONDO, 0), p(FONDO, linde(FONDO)), p(0, linde(0)));
  registrarSuelo(d, { x0: Math.min(xs[0], xs[2], xs[4], xs[6]), x1: Math.max(xs[0], xs[2], xs[4], xs[6]), z0: Math.min(xs[1], xs[3], xs[5], xs[7]), z1: Math.max(xs[1], xs[3], xs[5], xs[7]), dentro: (x, z) => dentro(x, z, xs), y: (x, z) => suelo(x, z) + SOBRE });
  const raya = (s: number, t: number, largo: number, ancho: number) => { const q = p(s, t); losa(m, suelo, q[0], q[1], u[0], u[1], largo, ancho, SOBRE + 0.012, () => LINEA, 2); };
  const PASO = 3.1, falta = FONDO - PASO * 7;
  raya(FONDO / 2, 8.5, FONDO, 0.06); raya(FONDO / 2, 10.35, FONDO, 0.06); raya(falta, 4.25, 0.06, 8.5);

  // Pared izquierda, separada 22 cm para que no asome el alero de la nave de detrás. Baja cuatro metros a nivel y desde el quiebro sube recta hasta el frontis.
  const A = pared(p(0, 0.22), p(FONDO, 0.22), centro), desde = Math.hypot(A.x - o[0], A.z - o[1]) > 3; // el origen puede quedar al revés
  const k = (s: number) => (desde ? A.L - s : s), QUIEBRO = 5.5, techo = (q: number) => g + SOBRE + (q < QUIEBRO ? 5.6 : 5.75 + (3.6 * (q - QUIEBRO)) / (FONDO - QUIEBRO)), alto = (s: number) => techo(k(s));
  const cortes = [0, 2.7, QUIEBRO - 0.001, QUIEBRO, 8.6, 11.8, 15, 18.2, 21.4, FONDO].map((q) => (desde ? A.L - q : q)).sort((a, b) => a - b);
  m.con(MAT.enfoscado, () => {
    for (let i = 0; i + 1 < cortes.length; i++) {
      const s0 = cortes[i], s1 = cortes[i + 1], h0 = alto(s0), h1 = alto(s1), col = matiz(VERDE, azar('fi' + i), 0.04);
      if (s1 - s0 < 0.01) { m.quad(A.en(s0, Math.min(h0, h1), -0.2), A.en(s0, Math.min(h0, h1), 0.12), A.en(s0, Math.max(h0, h1), 0.12), A.en(s0, Math.max(h0, h1), -0.2), VERDE, [-u[0], 0, -u[1]]); continue; }
      m.quad(A.en(s0, g - 0.8, 0.12), A.en(s1, g - 0.8, 0.12), A.en(s1, h1, 0.12), A.en(s0, h0, 0.12), col, [A.nx, 0, A.nz]);
      m.quad(A.en(s0, g - 0.8, -0.2), A.en(s1, g - 0.8, -0.2), A.en(s1, h1, -0.2), A.en(s0, h0, -0.2), '#a5937a', [-A.nx, 0, -A.nz]);
      m.quad(A.en(s0, h0, -0.2), A.en(s1, h1, -0.2), A.en(s1, h1, 0.12), A.en(s0, h0, 0.12), '#7d8472', ARRIBA);
    }
    for (const s of [0, A.L]) m.quad(A.en(s, g - 0.8, -0.2), A.en(s, g - 0.8, 0.12), A.en(s, alto(s), 0.12), A.en(s, alto(s), -0.2), VERDE, [A.ux * (s ? 1 : -1), 0, A.uz * (s ? 1 : -1)]);
  });
  // Rayas de cuadro: llegan a metro y medio y acaban en un disco con su número, contado desde el frontis.
  m.con(MAT.enfoscado, () => { for (let i = 1; i <= 8; i++) {
    const s = desde ? PASO * i : A.L - PASO * i, y = g + SOBRE + 1.52, R = 0.125; if (s < 0.1 || s > A.L - 0.1) continue;
    A.plano(m, s - 0.03, s + 0.03, g + SOBRE, y - R + 0.02, 0.127, LINEA);
    for (let e = 0; e < 14; e++) { const a = (e / 14) * 6.2832, b = ((e + 1) / 14) * 6.2832; m.tri(A.en(s, y, 0.128), A.en(s + Math.cos(a) * R, y + Math.sin(a) * R, 0.128), A.en(s + Math.cos(b) * R, y + Math.sin(b) * R, 0.128), LINEA, [A.nx, 0, A.nz]); }
    const q = i < 8 ? SEG[i] : SEG[0].map(() => true), f = (a: number, b: number, c: number, e: number) => A.plano(m, s - b, s - a, y + c, y + e, 0.131, NEGRO);
    if (q[0]) f(-0.035, 0.035, 0.055, 0.07); if (q[1]) f(-0.035, 0.035, -0.008, 0.008); if (q[2]) f(-0.035, 0.035, -0.07, -0.055);
    if (q[3]) f(0.022, 0.037, 0, 0.07); if (q[4]) f(-0.037, -0.022, 0, 0.07); if (q[5]) f(0.022, 0.037, -0.07, 0); if (q[6]) f(-0.037, -0.022, -0.07, 0);
  } });
  const pie = (q: number) => (desde ? A.L - q : q);
  alambrada(m, A, alto, 1.5, -0.04, [0.05, 2.1, QUIEBRO - 0.01].map(pie)); alambrada(m, A, alto, 1.5, -0.04, [QUIEBRO + 0.04, 7.6, 9.7, 11.8, 13.9, 16.1, 18.3, 20.4, 22.5, FONDO - 0.05].map(pie));
  // Tornapuntas del arranque y del quiebro.
  m.con(MAT.metal, () => { for (const [q, e] of [[0.05, 0.9], [QUIEBRO, -0.8], [QUIEBRO, 0.8]]) { const a = pie(q), b = pie(q + e), n: V3 = [A.nx, 0, A.nz], ya = techo(q + e * 0.05) + 1.3, yb = techo(q + e); m.quad(A.en(a, ya, -0.02), A.en(b, yb, -0.02), A.en(b, yb + 0.06, -0.02), A.en(a, ya + 0.06, -0.02), '#34423f', n); } });

  // Frontis con chapa roja abajo y raya negra encima.
  const F = pared(p(FONDO, 0), p(FONDO, ANCHO), centro), top = techo(FONDO), cota = g + SOBRE;
  m.con(MAT.enfoscado, () => {
    F.caja(m, 0, F.L, cota + 0.72, top, -0.35, 0, FRONTIS);
    F.caja(m, 0, F.L, g - 1, cota + 0.72, -0.35, 0.02, ROJO);
  });
  F.plano(m, 0, F.L, cota + 0.7, cota + 0.76, 0.024, NEGRO);
  alambrada(m, F, () => top, 1.2, -0.15, Array.from({ length: 8 }, (_, i) => 0.04 + (i * (F.L - 0.08)) / 7));

  // Celosía: cuatro postes verdes con travesaños, tirantes arriba y malla, en diagonal desde el canto del frontis.
  const T = pared(p(FONDO, ANCHO), [236.25, -99.72], centro), CEL = '#33503f', H = 9;
  alambrada(m, T, () => g, H, -0.03, [0.03, T.L * 0.33, T.L * 0.66, T.L - 0.03], CEL, 0.6);
  m.con(MAT.metal, () => {
    for (const s of [0.03, T.L * 0.33, T.L * 0.66, T.L - 0.03]) T.caja(m, s - 0.045, s + 0.045, g, g + H, -0.045, 0.045, CEL);
    for (const h of [4.7, 6.4, 7.8, H - 0.05]) T.caja(m, 0, T.L, g + h, g + h + 0.06, -0.03, 0.03, CEL);
    for (let i = 0; i < 3; i++) { const a = T.L * 0.33 * i + 0.03, b = T.L * 0.33 * (i + 1); m.quad(T.en(a, g + 7.8, 0.035), T.en(b, g + H - 0.08, 0.035), T.en(b, g + H - 0.02, 0.035), T.en(a, g + 7.86, 0.035), CEL, [T.nx, 0, T.nz]); }
  });

  // Grada de dos escalones pegada a la medianera, y encima la franja roja del zócalo.
  const M0 = p(1, linde(1)), M1 = p(16.6, linde(16.6)), LM = Math.hypot(M1[0] - M0[0], M1[1] - M0[1]), mu: P2 = [(M1[0] - M0[0]) / LM, (M1[1] - M0[1]) / LM], mc: P2 = [(M0[0] + M1[0]) / 2, (M0[1] + M1[1]) / 2], me: P2 = [mu[1], -mu[0]];
  const n = (centro[0] - mc[0]) * me[0] + (centro[1] - mc[1]) * me[1] > 0 ? 1 : -1;
  m.con(MAT.hormigon, () => { for (const [a, b, h, c] of [[0, 1.7, 0.36, '#55704b'], [0, 0.95, 0.72, '#4d6845']] as [number, number, number, string][]) for (let i = 0; i < 6; i++) { const t = ((i + 0.5) / 6 - 0.5) * LM; prisma(m, mc[0] + mu[0] * t + me[0] * n * (a + b) / 2, mc[1] + mu[1] * t + me[1] * n * (a + b) / 2, mu[0], mu[1], LM / 6, b - a, g - 0.6, cota + h, matiz(c, azar('gr' + i + h), 0.08)); } });
  // Tapia blanca y baja entre la casa y la celosía: es la que lleva encima la hiedra.
  const B = pared(p(8.8, linde(8.8)), p(17.9, linde(17.9)), centro);
  m.con(MAT.enfoscado, () => { B.caja(m, 0, B.L, g - 0.6, cota + 2.3, -0.25, 0, '#e4dfd3'); const Z = pared(p(2.1, linde(2.1)), p(17.9, linde(17.9)), centro); Z.caja(m, 0, Z.L, cota + 0.6, cota + 1.0, -0.02, 0.022, '#8a4238'); });
  // La hiedra nace detrás de la tapia, se apoya en su coronación y cae un palmo por delante; junto a la celosía descuelga más (Street View).
  hiedra(m, p(8.7, linde(8.7)), p(18.15, linde(18.15)), [me[0] * n, me[1] * n], cota + 2.3, (t) => (1.75 - 0.35 * t + 0.16 * Math.sin(t * 19) + 0.1 * Math.sin(t * 43)) * Math.min(1, 0.45 + t * 9) * Math.sqrt(Math.min(1, (1.02 - t) * 9)), (t) => 0.16 + 0.12 * Math.abs(Math.sin(t * 31)) + 0.45 * Math.max(0, t - 0.86) * 7, 5200);
  // La misma mata asoma por el extremo de la tapia de la calle, blanca y con la mitad de abajo roja.
  { const a: P2 = [229.2, -94.8], b: P2 = [235.5, -98.4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), w: P2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], f: P2 = [-w[1], w[0]], N = 5;
    m.con(MAT.enfoscado, () => { for (let i = 0; i < N; i++) { const s = ((i + 0.5) / N) * L, x = a[0] + w[0] * s + f[0] * 0.14, z = a[1] + w[1] * s + f[1] * 0.14; prisma(m, x, z, w[0], w[1], L / N, 0.25, suelo(x, z) - 0.3, suelo(x, z) + 0.92, matiz('#8a3b33', azar('zr' + i), 0.04)); } });
    const c: P2 = [a[0] + w[0] * (L - 2.3), a[1] + w[1] * (L - 2.3)]; hiedra(m, c, [b[0] + w[0] * 0.25, b[1] + w[1] * 0.25], f, suelo(b[0], b[1]) + 1.75, (t) => (0.75 + 0.35 * t + 0.1 * Math.sin(t * 17)) * Math.min(1, 0.3 + t * 3), (t) => 0.14 + 0.5 * t * t, 3000, 0.115); }
  const seg = (a: P2, b: P2) => segs.push([...a, ...b]);
  seg(p(0, 0.35), p(FONDO, 0.35)); seg(p(FONDO, 0), p(FONDO, ANCHO)); seg(p(FONDO + 0.35, 0), p(FONDO + 0.35, ANCHO)); seg(p(FONDO, ANCHO), [236.25, -99.72]); seg(p(1, linde(1) - 1.7), p(16.6, linde(16.6) - 1.7)); seg(p(8.8, linde(8.8)), p(17.9, linde(17.9)));
}

function vaso(m: Malla, r: P2[], y: number, segs: Segmento[], calles: number, ancho = 0.5) {
  const c: P2 = [r.reduce((a, q) => a + q[0] / 4, 0), r.reduce((a, q) => a + q[1] / 4, 0)];
  const crece = (k: number): P2[] => r.map(([x, z]) => { const l = Math.hypot(x - c[0], z - c[1]); return [x + ((x - c[0]) / l) * k, z + ((z - c[1]) / l) * k]; });
  const f = crece(ancho), q3 = (q: P2, yy: number): V3 => [q[0], yy, q[1]];
  for (let k = 0; k < 4; k++) {
    const j = (k + 1) % 4;
    m.con(MAT.piedra, () => m.quad(q3(r[k], y + 0.05), q3(r[j], y + 0.05), q3(f[j], y + 0.05), q3(f[k], y + 0.05), '#efece2', ARRIBA));
    m.quad(q3(r[k], y + 0.05), q3(r[j], y + 0.05), q3(r[j], y - 0.2), q3(r[k], y - 0.2), '#7fc0d6', [c[0] - (r[k][0] + r[j][0]) / 2, 0, c[1] - (r[k][1] + r[j][1]) / 2]);
    m.quad(q3(f[k], y + 0.05), q3(f[j], y + 0.05), q3(f[j], y - 0.1), q3(f[k], y - 0.1), '#dcd8cc', [(f[k][0] + f[j][0]) / 2 - c[0], 0, (f[k][1] + f[j][1]) / 2 - c[1]]);
    segs.push([...r[k], ...r[j]]);
  }
  const en = (a: number, b: number, yy: number): V3 => {
    const x0 = r[0][0] + (r[3][0] - r[0][0]) * a, z0 = r[0][1] + (r[3][1] - r[0][1]) * a, x1 = r[1][0] + (r[2][0] - r[1][0]) * a, z1 = r[1][1] + (r[2][1] - r[1][1]) * a;
    return [x0 + (x1 - x0) * b, yy, z0 + (z1 - z0) * b];
  };
  m.con(MAT.agua, () => { for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) m.quad(en(i / 6, j / 4, y - 0.08), en((i + 1) / 6, j / 4, y - 0.08), en((i + 1) / 6, (j + 1) / 4, y - 0.08), en(i / 6, (j + 1) / 4, y - 0.08), '#58c4da', ARRIBA); });
  for (let k = 1; k <= calles; k++) { const b = k / (calles + 1); m.con(MAT.agua, () => m.quad(en(0.07, b - 0.014, y - 0.074), en(0.93, b - 0.014, y - 0.074), en(0.93, b + 0.014, y - 0.074), en(0.07, b + 0.014, y - 0.074), '#22688f', ARRIBA)); }
}

function sombrilla(m: Malla, x: number, z: number, y: number, seg: Segmento[], color = '#f0eee6') {
  m.con(MAT.metal, () => poste(m, x, z, y, y + 2.35, 0.05, '#e6e6e0'));
  m.con(MAT.tela, () => { for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, b = a + Math.PI / 4, q = (t: number): V3 => [x + Math.cos(t) * 1.25, y + 2.0, z + Math.sin(t) * 1.25]; m.tri(q(a), q(b), [x, y + 2.45, z], color, ARRIBA); } });
  m.con(MAT.plastico, () => { prisma(m, x, z, 1, 0, 0.9, 0.9, y + 0.68, y + 0.72, '#eeeeea'); poste(m, x, z, y, y + 0.7, 0.09, '#dcdcd6'); });
  seg.push([x - 0.4, z, x + 0.4, z], [x, z - 0.4, x, z + 0.4]);
}

function piscinas(d: Datos, suelo: Suelo, m: Malla, segs: Segmento[]) {
  if (!d.zonas.some((z) => z.tipo === 'piscina')) return;
  // El primer par de cada vaso es el lado corto: las calles van a lo largo.
  const vasos: { r: P2[]; t: P2[]; n: number }[] = [
    { r: [[261, -381.2], [262.2, -371.4], [282, -373.9], [280.8, -383.6]], t: [[256.6, -383.8], [283.8, -387.2], [285.6, -371.6], [258.8, -368]], n: 5 },
    { r: [[286.4, -394.7], [287.3, -386.6], [295.6, -387.6], [294.6, -395.6]], t: [[284.5, -397], [296.7, -398.5], [298.5, -386.2], [286.2, -384.7]], n: 0 },
  ];
  for (const { r, t, n } of vasos) {
    const y = Math.max(...[...t, ...r].map(([x, z]) => suelo(x, z)), suelo((t[0][0] + t[2][0]) / 2, (t[0][1] + t[2][1]) / 2)) + 0.14;
    const en = (a: number, b: number): P2 => { const x0 = t[0][0] + (t[1][0] - t[0][0]) * a, z0 = t[0][1] + (t[1][1] - t[0][1]) * a, x1 = t[3][0] + (t[2][0] - t[3][0]) * a, z1 = t[3][1] + (t[2][1] - t[3][1]) * a; return [x0 + (x1 - x0) * b, z0 + (z1 - z0) * b]; };
    const rp = r.flat(), nA = Math.round(Math.hypot(t[1][0] - t[0][0], t[1][1] - t[0][1]) / 0.8), nB = Math.round(Math.hypot(t[3][0] - t[0][0], t[3][1] - t[0][1]) / 0.8);
    m.giro = 0.13;
    m.con(MAT.losa, () => {
      for (let i = 0; i < nA; i++) for (let j = 0; j < nB; j++) {
        const q = [en(i / nA, j / nB), en((i + 1) / nA, j / nB), en((i + 1) / nA, (j + 1) / nB), en(i / nA, (j + 1) / nB)];
        if (q.every(([x, z]) => dentro(x, z, rp))) continue;
        // Bajo el borde del vaso la baldosa queda por debajo del agua.
        const h = q.some(([x, z]) => dentro(x, z, rp)) ? y - 0.12 : y, v3 = q.map(([x, z]): V3 => [x, h, z]);
        m.quad(v3[0], v3[1], v3[2], v3[3], '#cba68d', ARRIBA);
      }
      for (let k = 0; k < 4; k++) { const a = t[k], b = t[(k + 1) % 4]; m.quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], suelo(...b) - 0.4, b[1]], [a[0], suelo(...a) - 0.4, a[1]], '#b9ab98', [(a[0] + b[0] - t[0][0] - t[2][0]) / 2, 0, (a[1] + b[1] - t[0][1] - t[2][1]) / 2]); }
    });
    m.giro = 0;
    vaso(m, r, y, segs, n, n ? 0.45 : 1);
    const tp = t.flat();
    registrarSuelo(d, { x0: Math.min(...t.map((q) => q[0])), x1: Math.max(...t.map((q) => q[0])), z0: Math.min(...t.map((q) => q[1])), z1: Math.max(...t.map((q) => q[1])), dentro: (x, z) => dentro(x, z, tp), y: () => y });
    // Escalerilla de acero en el lado corto (posición orientativa: desde el aire no se distingue).
    m.con(MAT.metal, () => {
      const [a, b] = [r[0], r[1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      const cx = (r[0][0] + r[2][0]) / 2 - mx, cz = (r[0][1] + r[2][1]) / 2 - mz, l = Math.hypot(cx, cz), ix = cx / l, iz = cz / l;
      for (const o of [-0.25, 0.25]) {
        const x = mx + ux * o, z = mz + uz * o;
        poste(m, x - ix * 0.35, z - iz * 0.35, y, y + 0.85, 0.045, '#d3d8da'); poste(m, x + ix * 0.12, z + iz * 0.12, y - 0.2, y + 0.85, 0.045, '#d3d8da');
        prisma(m, x - ix * 0.12, z - iz * 0.12, ix, iz, 0.52, 0.045, y + 0.83, y + 0.875, '#d3d8da');
      }
    });
  }
  // Plataformas de ducha con su lavapiés, tal como se ven en la foto aérea del IGN.
  for (const [x, z] of [[271, -386.4], [273.4, -368.9], [283.8, -390.3]] as P2[]) {
    const g = suelo(x, z) + 0.12;
    m.con(MAT.hormigon, () => prisma(m, x, z, 0.99, -0.13, 2.4, 2.2, g - 0.5, g, '#d6cfc0'));
    m.con(MAT.piedra, () => prisma(m, x, z, 0.99, -0.13, 1.5, 1.4, g, g + 0.02, '#8fc3d2'));
    m.con(MAT.metal, () => { poste(m, x, z, g, g + 2.2, 0.06, '#cfd4d6'); for (const o of [-0.16, 0.16]) prisma(m, x + o, z, 1, 0, 0.3, 0.05, g + 2.14, g + 2.19, '#cfd4d6'); });
    segs.push([x - 0.1, z, x + 0.1, z], [x, z - 0.1, x, z + 0.1]);
  }
  for (const [x, z, c] of [[270.8, -393.9, '#f0eee6'], [284.5, -402.4, '#f0eee6'], [291.9, -402.1, '#c8653d'], [252.3, -369.6, '#f0eee6'], [261.4, -366.2, '#c8653d'], [264.6, -366.7, '#f0eee6'], [299.4, -371, '#f0eee6'], [302.3, -370.8, '#f0eee6']] as [number, number, string][]) sombrilla(m, x, z, suelo(x, z), segs, c);
  recinto(suelo, m, segs);
}

/** Seto recortado, verjas, pista, farolas y placas del recinto: foto aérea del IGN y Street View desde la A-1506. */
function recinto(suelo: Suelo, m: Malla, segs: Segmento[]) {
  const tramo = (a: P2, b: P2, paso: number, f: (x: number, z: number, ux: number, uz: number, l: number, i: number) => void) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / paso)), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    for (let i = 0; i < n; i++) f(a[0] + ux * L * (i + 0.5) / n, a[1] + uz * L * (i + 0.5) / n, ux, uz, L / n, i);
    segs.push([...a, ...b]);
  };
  // Seto de ciprés recortado, de unos 2,2 m, con la puerta blanca y la lona verde que se ven desde la carretera.
  const SETO: P2[] = [[241.5, -373.5], [245, -369], [248.7, -365.6], [254.4, -362], [268, -361.8], [282.3, -363.3], [296, -364.7]];
  const cubo = (x: number, z: number, ux: number, uz: number, l: number, i: number) => {
    const g = suelo(x, z);
    if (Math.abs(x - 275.4) < 0.5) {
      m.con(MAT.metal, () => { for (let k = 0; k < 8; k++) prisma(m, x - 0.45 + k * 0.128, z, ux, uz, 0.03, 0.03, g + 0.5, g + 1.9, '#e9e9e4'); for (const h of [0.5, 1.87]) prisma(m, x, z, ux, uz, 0.95, 0.04, g + h, g + h + 0.05, '#e9e9e4'); for (const s of [-0.46, 0.46]) prisma(m, x + ux * s, z + uz * s, ux, uz, 0.05, 0.05, g - 0.1, g + 1.92, '#e9e9e4'); });
      m.con(MAT.hoja, () => prisma(m, x, z - 0.3, ux, uz, l + 0.02, 0.4, g, g + 2.1, '#3f4427')); return;
    }
    if (x > 280.4 && x < 282.8) { m.con(MAT.tela, () => prisma(m, x, z, ux, uz, l + 0.02, 0.05, g + 0.05, g + 2.05, '#2f5a45')); return; }
    m.con(MAT.hoja, () => {
      const nx = -uz, nz = ux, W = 0.5, NV = 7;
      // Cara ondulada y con ramillas sueltas: un seto recortado, no una caja.
      const v = (u: number, h: number, lado: number): V3 => { const k = (azar(Math.round((x + ux * u) * 8) * 3.1 + Math.round(h * 9) * 7.7 + lado + Math.round((z + uz * u) * 8)) - 0.5) * 0.13; return [x + ux * u + nx * lado * (W + k), g + h, z + uz * u + nz * lado * (W + k)]; };
      const TON = ['#3f4a28', '#525c33', '#485530', '#636338', '#39431f'];
      for (const lado of [-1, 1]) for (let q = 0; q < 2; q++) for (let k = 0; k < NV; k++) {
        const u0 = -l / 2 + (q * l) / 2, u1 = u0 + l / 2, h0 = (k / NV) * 2.2 - 0.1, h1 = ((k + 1) / NV) * 2.2 - 0.1;
        m.quad(v(u0, h0, lado), v(u1, h0, lado), v(u1, h1, lado), v(u0, h1, lado), '#363f22', [nx * lado, 0.15, nz * lado]);
      }
      for (const lado of [-1, 1]) hojas(m, Math.round(l * 230), i * 91.7 + lado * 5 + x, 0.13, TON, (a, b) => { const c = (a - 0.5) * l; return { p: [x + ux * c + nx * lado * W, g + b * 2.12, z + uz * c + nz * lado * W], n: [nx * lado, 0, nz * lado] }; });
      hojas(m, Math.round(l * 90), i * 57.3 + x, 0.12, TON, (a, b) => { const c = (a - 0.5) * l, e = (b - 0.5) * 0.98; return { p: [x + ux * c + nx * e, g + 2.1, z + uz * c + nz * e], n: [0, 1, 0] }; });
      prisma(m, x, z, ux, uz, l + 0.02, 0.98, g + 2.0, g + 2.12, '#48522d');
    });
  };
  for (let k = 0; k + 1 < SETO.length; k++) tramo(SETO[k], SETO[k + 1], 0.8, cubo);
  // Verja blanca entre el seto y el bar.
  tramo([296.2, -364.9], [295.6, -371.5], 0.14, (x, z, ux, uz, l, i) => { const g = suelo(x, z); m.con(MAT.metal, () => { prisma(m, x, z, ux, uz, i % 14 === 0 ? 0.07 : 0.025, i % 14 === 0 ? 0.07 : 0.025, g, g + 2, '#eceae4'); for (const h of [0.15, 1.85]) prisma(m, x, z, ux, uz, l + 0.01, 0.035, g + h, g + h + 0.04, '#eceae4'); }); });
  // Balaustrada color crema delante del hotel, con el paso abierto a la derecha.
  for (const [a, b] of [[[320.4, -372.6], [338.2, -374.9]], [[342.3, -375.4], [366.5, -378.6]]] as [P2, P2][]) tramo(a, b, 0.28, (x, z, ux, uz, l, i) => {
    const g = suelo(x, z), C = '#d9ccb0';
    m.con(MAT.enfoscado, () => { prisma(m, x, z, ux, uz, l + 0.01, 0.26, g - 0.3, g + 0.35, C); prisma(m, x, z, ux, uz, l + 0.01, 0.24, g + 0.84, g + 0.95, C); if (i % 9 === 0) prisma(m, x, z, ux, uz, 0.3, 0.3, g + 0.35, g + 1.0, C); else { poste(m, x, z, g + 0.35, g + 0.84, 0.1, C); poste(m, x, z, g + 0.45, g + 0.65, 0.15, C); } });
  });
  // Pista roja con sus líneas, porterías y cerramiento de malla.
  const P: P2[] = [[339.1, -420.6], [360.1, -422.8], [366.9, -382.8], [345.9, -379.3]];
  const en = (a: number, b: number): P2 => { const x0 = P[0][0] + (P[1][0] - P[0][0]) * a, z0 = P[0][1] + (P[1][1] - P[0][1]) * a, x1 = P[3][0] + (P[2][0] - P[3][0]) * a, z1 = P[3][1] + (P[2][1] - P[3][1]) * a; return [x0 + (x1 - x0) * b, z0 + (z1 - z0) * b]; };
  const v = (a: number, b: number, h: number): V3 => { const [x, z] = en(a, b); return [x, suelo(x, z) + h, z]; };
  m.con(MAT.hormigon, () => { for (let i = 0; i < 10; i++) for (let j = 0; j < 20; j++) m.quad(v(i / 10, j / 20, 0.14), v((i + 1) / 10, j / 20, 0.14), v((i + 1) / 10, (j + 1) / 20, 0.14), v(i / 10, (j + 1) / 20, 0.14), '#b8605f', ARRIBA); });
  const raya = (a0: number, b0: number, a1: number, b1: number) => { const n = 14, w = 0.05, ea = Math.abs(a1 - a0) > 0.001; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, A = (t: number, o: number) => v(a0 + (a1 - a0) * t + (ea ? 0 : (o * w) / 21), b0 + (b1 - b0) * t + (ea ? (o * w) / 40 : 0), 0.15); m.quad(A(t0, -1), A(t1, -1), A(t1, 1), A(t0, 1), '#e8dcd8', ARRIBA); } };
  const caja = (a0: number, b0: number, a1: number, b1: number) => { raya(a0, b0, a1, b0); raya(a0, b1, a1, b1); raya(a0, b0, a0, b1); raya(a1, b0, a1, b1); };
  caja(0.14, 0.14, 0.83, 0.8); caja(0.24, 0.2, 0.76, 0.76); raya(0.31, 0.2, 0.31, 0.76); raya(0.69, 0.2, 0.69, 0.76); raya(0.31, 0.34, 0.69, 0.34); raya(0.31, 0.62, 0.69, 0.62); raya(0.5, 0.34, 0.5, 0.62); raya(0.24, 0.48, 0.76, 0.48);
  m.con(MAT.metal, () => {
    for (const b of [0.025, 0.965]) { const [x0, z0] = en(0.43, b), [x1, z1] = en(0.57, b), g = suelo(x0, z0) + 0.14, l = Math.hypot(x1 - x0, z1 - z0); poste(m, x0, z0, g, g + 2, 0.08, '#e6e4de'); poste(m, x1, z1, g, g + 2, 0.08, '#e6e4de'); prisma(m, (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / l, (z1 - z0) / l, l + 0.08, 0.08, g + 1.95, g + 2.03, '#e6e4de'); }
  });
  for (const [a, b] of [[[0, 0], [1, 0]], [[1, 0], [1, 1]], [[1, 1], [0.35, 1]]] as [P2, P2][]) { const w = pared(en(...a), en(...b), en(0.5, 0.5)); red(m, w, (q) => { const [x, , z] = w.en(q, 0, 0); return suelo(x, z) + 0.1; }, 2.6, 0, 0.5); segs.push([...en(...a), ...en(...b)]); }
  // Farolas de brazo de la vía de servicio.
  for (const [x, z] of [[258, -360.2], [272, -360.2], [284.8, -361.6], [301.2, -363.6], [310.4, -365]] as P2[]) {
    const g = suelo(x, z);
    m.con(MAT.metal, () => { poste(m, x, z, g, g + 5.2, 0.11, '#8c9296'); prisma(m, x, z + 0.4, 0, 1, 0.9, 0.06, g + 5.15, g + 5.21, '#8c9296'); prisma(m, x, z + 0.95, 0, 1, 0.5, 0.2, g + 5.12, g + 5.2, '#4a4e52'); });
    segs.push([x - 0.1, z, x + 0.1, z], [x, z - 0.1, x, z + 0.1]);
  }
  // Dos bancos de madera junto a la pared del bar.
  for (const [x, z] of [[314.2, -373.1], [318.4, -373.6]] as P2[]) { const g = suelo(x, z); m.con(MAT.madera, () => { prisma(m, x, z, 0.99, -0.1, 1.7, 0.4, g + 0.42, g + 0.47, '#5f4231'); prisma(m, x, z - 0.2, 0.99, -0.1, 1.7, 0.05, g + 0.6, g + 0.85, '#5f4231'); }); m.con(MAT.metal, () => { for (const o of [-0.6, 0.6]) { prisma(m, x + o, z, 0.99, -0.1, 0.05, 0.4, g, g + 0.42, '#2c2b2a'); prisma(m, x + o, z - 0.24, 0.99, -0.1, 0.05, 0.03, g + 0.38, g + 0.82, '#2c2b2a'); } }); }
}

/** Lo que falta en la trasera de la casa 17, en la calle Huerta: dintel de tronco, cubos en el ventanuco y canalón. */
function trasera17(d: Datos, suelo: Suelo, m: Malla) {
  const e = d.edificios.find((q) => q.id === '4195826XL8649E_part4');
  if (!e?.fachada?.frente) return;
  const [ax, az, bx, bz] = e.fachada.frente, L = Math.hypot(bx - ax, bz - az);
  let P = new Pared(ax, az, (bx - ax) / L, (bz - az) / L, L);
  if (dentro((ax + bx) / 2 + P.nx * 0.3, (az + bz) / 2 + P.nz * 0.3, e.p)) P = new Pared(bx, bz, -P.ux, -P.uz, L);
  const [mx, , mz] = P.en(L / 2, 0, 0.6), g = suelo(mx, mz), ale = g + 4.7, c = new Color('#5a4632');
  m.con(MAT.madera, () => { for (let i = 0; i < 10; i++) { const s0 = L / 2 - 1.35 + 0.27 * i, s1 = s0 + 0.272, b = azar('tr' + i) * 0.035; P.caja(m, s0, s1, g + 1.84 - b * 0.5 + Math.sin(i * 0.5) * 0.02, g + 2.0 + Math.sin(i * 0.45) * 0.05, -0.02, 0.1 + b, matiz('#5a4632', azar('tc' + i), 0.12, c)); } });
  m.con(MAT.plastico, () => {
    P.caja(m, 0.03, 0.12, g + 0.15, ale - 0.1, 0.01, 0.1, '#26282a');
    P.caja(m, 0, L, ale - 0.12, ale - 0.01, 0.36, 0.48, '#26282a');
    P.caja(m, 0.03, 0.12, ale - 0.2, ale - 0.1, 0.05, 0.42, '#26282a');
  });
}

export function mallaDeportes(d: Datos, suelo: Suelo, m: Malla, segs: Segmento[]) {
  fronton(d, m, segs);
  piscinas(d, (x, z) => alturaTerreno(d, x, z), m, segs);
  trasera17(d, suelo, m);
}
