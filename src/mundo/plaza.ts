// Isleta de la plaza de España: pavimento, setos, farolas, bancos y fuente, situados sobre Street View (enero de 2025).
import { alturaTerreno, azar, dentro, registrarSuelo, type Datos } from '../datos';
import { Color, ShapeUtils, Vector2 } from 'three';
import { Malla, MAT, matiz, type V3 } from './malla';
import { Pared } from './pared';
import { mata } from './maceteros';
import { bola, hojas, prisma, type Suelo } from './piezas';
import { tubo } from './taller';

type P2 = [number, number];
const ARRIBA: V3 = [0, 1, 0], FORJA = '#1d1c1b';
// Contorno, parterres y bandas medidos sobre la ortofoto del IGN (PNOA).
const ISLETA: P2[] = [[-13.15, -20.6], [-12.7, -21.15], [-8.5, -21.6], [-4.7, -21.65], [-3.75, -21], [-3.2, -20.1], [-3, -19.1], [-3.2, -14], [-3.65, -8.1], [-4.1, -5.9], [-4.75, -4.4], [-5.7, -3.4], [-6.7, -2.95], [-10.8, -2.95], [-12, -3.9], [-13.1, -5.9], [-13.85, -8.4], [-14.15, -10.4], [-14.05, -15.3], [-13.6, -18]];
const ALTO = 0.22, ROSA = '#997a6e', ARENA = '#c2ad8a', CEMENTO = '#8d8677';
function cilindro(m: Malla, x: number, z: number, y0: number, y1: number, r0: number, r1: number, c: string, n = 8) {
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, b = ((k + 1) / n) * Math.PI * 2, q = (r: number, t: number, y: number): V3 => [x + Math.cos(t) * r, y, z + Math.sin(t) * r];
    m.quad(q(r0, a, y0), q(r0, b, y0), q(r1, b, y1), q(r1, a, y1), c, [Math.cos((a + b) / 2), 0.01, Math.sin((a + b) / 2)]);
    if (r1 > 0.03) m.tri(q(r1, a, y1), q(r1, b, y1), [x, y1, z], c, ARRIBA);
  }
}

/** Varilla de tres caras entre dos puntos. */
function varilla(m: Malla, a: V3, b: V3, r: number, c: string) {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, h = Math.hypot(d[0], d[2]);
  const u: V3 = h > 1e-4 ? [-d[2] / h, 0, d[0] / h] : [1, 0, 0], v: V3 = [(d[1] * u[2] - d[2] * u[1]) / l, (d[2] * u[0] - d[0] * u[2]) / l, (d[0] * u[1] - d[1] * u[0]) / l];
  const w = (k: number): V3 => { const t = (k * Math.PI * 2) / 3 + 0.5; return [0, 1, 2].map((i) => (u[i] * Math.cos(t) + v[i] * Math.sin(t))) as V3; };
  const p = (o: V3, n: V3): V3 => [o[0] + n[0] * r, o[1] + n[1] * r, o[2] + n[2] * r];
  for (let k = 0; k < 3; k++) { const n = w(k), q = w(k + 1); m.quad(p(a, n), p(a, q), p(b, q), p(b, n), c, [n[0] + q[0], n[1] + q[1], n[2] + q[2]]); }
}

/** Torneado: perfil de pares altura y radio. */
function torno(m: Malla, x: number, z: number, y: number, perfil: [number, number][], c: string, n = 12, estria = 0) {
  for (let i = 0; i + 1 < perfil.length; i++) for (let k = 0; k < n; k++) {
    const [h0, r0] = perfil[i], [h1, r1] = perfil[i + 1], e = (q: number) => (estria && q % 2 ? 1 - estria : 1);
    const q = (r: number, j: number, h: number): V3 => { const t = (j / n) * Math.PI * 2; return [x + Math.cos(t) * r * e(j), y + h, z + Math.sin(t) * r * e(j)]; };
    const t = ((k + 0.5) / n) * Math.PI * 2, dh = h1 - h0, dr = r1 - r0, l = Math.hypot(dh, dr) || 1;
    m.quad(q(r0, k, h0), q(r0, k + 1, h0), q(r1, k + 1, h1), q(r1, k, h1), c, [(Math.cos(t) * dh) / l, -dr / l + 1e-3, (Math.sin(t) * dh) / l]);
  }
}

/** Farola fernandina: placa de anclaje, fuste fino con anillos y farol de cuatro vidrios. */
function farola(m: Malla, x: number, z: number, y: number) {
  m.con(MAT.metal, () => {
    prisma(m, x, z, 1, 0, 0.3, 0.3, y, y + 0.012, '#3a3836');
    for (const a of [-1, 1]) for (const b of [-1, 1]) cilindro(m, x + a * 0.115, z + b * 0.115, y + 0.01, y + 0.035, 0.014, 0.014, '#6d6257', 6);
    torno(m, x, z, y, [[0.01, 0.1], [0.05, 0.1], [0.08, 0.075], [0.5, 0.062], [0.53, 0.078], [0.57, 0.078], [0.6, 0.052], [1.55, 0.046], [1.58, 0.058], [1.62, 0.058], [1.65, 0.044], [3.35, 0.034], [3.38, 0.055], [3.42, 0.055], [3.45, 0.03], [3.56, 0.03], [3.6, 0.085], [3.63, 0.09]], FORJA, 14);
    const c = (r: number, h: number, k: number): V3 => { const a = Math.PI / 4 + (k * Math.PI) / 2; return [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r]; };
    for (let k = 0; k < 4; k++) {
      varilla(m, c(0.12, 3.63, k), c(0.255, 4.06, k), 0.011, FORJA); varilla(m, c(0.255, 4.06, k), c(0.255, 4.06, k + 1), 0.014, FORJA); varilla(m, c(0.12, 3.63, k), c(0.12, 3.63, k + 1), 0.012, FORJA);
      const f: V3 = [Math.cos((k + 1) * Math.PI / 2), 0.6, Math.sin((k + 1) * Math.PI / 2)];
      m.quad(c(0.29, 4.05, k), c(0.29, 4.05, k + 1), c(0.13, 4.2, k + 1), c(0.13, 4.2, k), FORJA, f); m.quad(c(0.13, 4.2, k), c(0.13, 4.2, k + 1), c(0.1, 4.28, k + 1), c(0.1, 4.28, k), FORJA, f); m.quad(c(0.1, 4.28, k), c(0.1, 4.28, k + 1), c(0.03, 4.34, k + 1), c(0.03, 4.34, k), FORJA, f);
      m.quad(c(0.29, 4.05, k), c(0.29, 4.05, k + 1), c(0.2, 4.05, k + 1), c(0.2, 4.05, k), FORJA, [0, -1, 0]);
    }
    torno(m, x, z, y, [[4.33, 0.03], [4.37, 0.035], [4.4, 0.012], [4.49, 0.002]], FORJA, 8);
  });
  m.con(MAT.vidrio, () => { for (let k = 0; k < 4; k++) { const c = (r: number, h: number, j: number): V3 => { const a = Math.PI / 4 + (j * Math.PI) / 2; return [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r]; }; m.quad(c(0.115, 3.64, k), c(0.115, 3.64, k + 1), c(0.248, 4.05, k + 1), c(0.248, 4.05, k), '#c9cfcb', [Math.cos((k + 1) * Math.PI / 2), -0.3, Math.sin((k + 1) * Math.PI / 2)]); } });
  m.con(MAT.plastico, () => torno(m, x, z, y, [[3.66, 0.03], [3.74, 0.045], [3.9, 0.05], [3.97, 0.02]], '#f2ead2', 8));
}

/** Superficie de cualquier forma pegada al terreno: se parte en triángulos y luego en cuadros para seguir la pendiente. */
export function pavimento(m: Malla, forma: P2[], y: Suelo, c: string, paso = 1) {
  const vs = forma.map(([x, z]) => new Vector2(x, z));
  for (const t of ShapeUtils.triangulateShape(vs, [])) {
    const T = t.map((i) => forma[i]), xs = T.map((p) => p[0]), zs = T.map((p) => p[1]);
    for (let x = Math.floor(Math.min(...xs) / paso) * paso; x < Math.max(...xs); x += paso) for (let z = Math.floor(Math.min(...zs) / paso) * paso; z < Math.max(...zs); z += paso) {
      const v = recorta([[x, z], [x + paso, z], [x + paso, z + paso], [x, z + paso]], T).map(([a, b]): V3 => [a, y(a, b), b]);
      for (let k = 1; k + 1 < v.length; k++) m.tri(v[0], v[k], v[k + 1], c, ARRIBA);
    }
  }
}

/** Bordillo de hormigón prefabricado: piezas de un metro con su junta y el canto matado hacia `fuera` (+1 a la derecha de la marcha). */
export function bordillo(m: Malla, L: P2[], y: Suelo, cae: number, fuera: number, ancho = 0.13) {
  const D: number[] = [0]; for (let k = 1; k < L.length; k++) D.push(D[k - 1] + Math.hypot(L[k][0] - L[k - 1][0], L[k][1] - L[k - 1][1]));
  const total = D[D.length - 1], n = Math.max(1, Math.round(total)), lado = (k: number): P2 => { const a = L[Math.max(0, k - 1)], b = L[Math.min(L.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(-(b[1] - a[1]) / l) * fuera, ((b[0] - a[0]) / l) * fuera]; };
  const cortes = [...new Set([...Array.from({ length: n + 1 }, (_, i) => (i * total) / n), ...D])].sort((a, b) => a - b);
  const en = (s: number) => { let k = 0; while (k + 2 < D.length && D[k + 1] < s - 1e-9) k++; const t = (s - D[k]) / (D[k + 1] - D[k]), a = lado(k), b = lado(k + 1); return { p: [L[k][0] + (L[k + 1][0] - L[k][0]) * t, L[k][1] + (L[k + 1][1] - L[k][1]) * t] as P2, f: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] as P2 }; };
  m.con(MAT.hormigon, () => {
    for (let i = 0; i + 1 < cortes.length; i++) {
      let s0 = cortes[i], s1 = cortes[i + 1]; if (s1 - s0 < 0.02) continue;
      const pieza = Math.floor(((s0 + s1) / 2 / total) * n), jun = (s: number) => Math.abs((s * n) / total - Math.round((s * n) / total)) < 1e-6;
      if (jun(s0)) s0 += 0.005; if (jun(s1)) s1 -= 0.005;
      const A = en(s0), B = en(s1), h = (azar('bd' + pieza + total) - 0.5) * 0.008, c = matiz('#8f897c', azar('bo' + pieza + total), 0.1), f: V3 = [A.f[0], 0, A.f[1]];
      const q = (e: typeof A, o: number, dy: number): V3 => { const x = e.p[0] + e.f[0] * o, z = e.p[1] + e.f[1] * o; return [x, y(e.p[0], e.p[1]) + dy + h, z]; };
      m.quad(q(A, 0, 0.006), q(B, 0, 0.006), q(B, ancho - 0.025, 0.008), q(A, ancho - 0.025, 0.008), c, ARRIBA);
      m.quad(q(A, ancho - 0.025, 0.008), q(B, ancho - 0.025, 0.008), q(B, ancho - 0.007, 0), q(A, ancho - 0.007, 0), c, [f[0] * 0.4, 1, f[2] * 0.4]);
      m.quad(q(A, ancho - 0.007, 0), q(B, ancho - 0.007, 0), q(B, ancho, -0.02), q(A, ancho, -0.02), c, [f[0], 0.5, f[2]]);
      m.quad(q(A, ancho, -0.02), q(B, ancho, -0.02), q(B, ancho + 0.01, -cae), q(A, ancho + 0.01, -cae), c, f);
    }
    // Tapa de los extremos: sin ella el bordillo abierto se veía hueco desde la punta.
    if (Math.hypot(L[0][0] - L[L.length - 1][0], L[0][1] - L[L.length - 1][1]) > 0.3) for (const [s, g] of [[0.005, -1], [total - 0.005, 1]]) {
      const A = en(s), B = en(s - g * 0.05), n: V3 = [(A.p[0] - B.p[0]) / 0.05, 0, (A.p[1] - B.p[1]) / 0.05], q = (o: number, dy: number): V3 => [A.p[0] + A.f[0] * o, y(A.p[0], A.p[1]) + dy, A.p[1] + A.f[1] * o];
      m.quad(q(-0.02, 0.004), q(ancho - 0.007, 0.002), q(ancho + 0.01, -cae), q(-0.02, -cae), '#8f897c', n);
    }
    // Fondo de las juntas
    for (let i = 0; i + 1 < cortes.length; i++) { const A = en(cortes[i]), B = en(cortes[i + 1]), q = (e: typeof A, o: number, dy: number): V3 => [e.p[0] + e.f[0] * o, y(e.p[0], e.p[1]) + dy, e.p[1] + e.f[1] * o]; m.quad(q(A, 0, -0.02), q(B, 0, -0.02), q(B, ancho - 0.02, -0.02), q(A, ancho - 0.02, -0.02), '#4d473d', ARRIBA); m.quad(q(A, ancho - 0.02, -0.02), q(B, ancho - 0.02, -0.02), q(B, ancho - 0.01, -cae), q(A, ancho - 0.01, -cae), '#4d473d', [A.f[0], 0, A.f[1]]); }
  });
}

/** Parterre con marco de hormigón, corteza triturada y vallita de arcos de hierro entrelazados. */
function arriate(m: Malla, y: Suelo, e: [P2, P2, P2, P2]) {
  const c: P2 = [(e[0][0] + e[2][0]) / 2, (e[0][1] + e[2][1]) / 2], g = (p: P2) => y(...p);
  const mete = (d: number): P2[] => e.map((p, k) => { const a = e[(k + 3) % 4], b = e[(k + 1) % 4], u = (q: P2): P2 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }, i = u(a), j = u(b); return [p[0] + (i[0] + j[0]) * d, p[1] + (i[1] + j[1]) * d]; });
  const dentroM = mete(0.07), hierro = mete(0.035);
  m.con(MAT.hormigon, () => { for (let k = 0; k < 4; k++) {
    const a = e[k], b = e[(k + 1) % 4], i = dentroM[k], j = dentroM[(k + 1) % 4], f: V3 = [(a[0] + b[0]) / 2 - c[0], 0, (a[1] + b[1]) / 2 - c[1]], w = (p: P2, h: number): V3 => [p[0], g(p) + h, p[1]];
    m.quad(w(a, 0.05), w(b, 0.05), w(j, 0.05), w(i, 0.05), '#a39c8d', ARRIBA); m.quad(w(a, -0.05), w(b, -0.05), w(b, 0.05), w(a, 0.05), '#968f81', f); m.quad(w(i, -0.05), w(j, -0.05), w(j, 0.05), w(i, 0.05), '#968f81', [-f[0], 0, -f[2]]);
  } });
  m.con(MAT.corteza, () => pavimento(m, dentroM, (x, z) => y(x, z) + 0.012 + 0.025 * azar(Math.round(x * 4) * 3.1 + Math.round(z * 4) * 7.7), '#4d4139', 0.25));
  const L = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]), W = Math.hypot(e[2][0] - e[1][0], e[2][1] - e[1][1]);
  m.con(MAT.madera, () => { for (let k = 0; k < L * W * 420; k++) {
    const r = (q: number) => azar(k * 5.13 + q * 11.7 + e[0][0]), s = r(1), t = r(2), P = (a: P2, b: P2, f: number): P2 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], [x, z] = P(P(dentroM[0], dentroM[1], s), P(dentroM[3], dentroM[2], s), t);
    const an = r(3) * 6.28, l = 0.009 + r(4) * r(4) * 0.026, w = 0.004 + r(5) * 0.007, h = g([x, z]) + 0.032 + r(6) * 0.018, ux = Math.cos(an), uz = Math.sin(an), a = (r(7) - 0.5) * 0.03, b = (r(8) - 0.5) * 0.016;
    m.quad([x - ux * l + uz * w, h - a - b, z - uz * l - ux * w], [x + ux * l + uz * w, h + a - b, z + uz * l - ux * w], [x + ux * l - uz * w, h + a + b, z + uz * l + ux * w], [x - ux * l - uz * w, h - a + b, z - uz * l + ux * w], matiz(['#54443a', '#65544a', '#3b3029', '#76655a'][Math.floor(r(9) * 4)], r(10), 0.2), ARRIBA);
  } });
  m.con(MAT.metal, () => { for (let k = 0; k < 4; k++) {
    const a = hierro[k], b = hierro[(k + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(3, Math.round(l / 0.165)), p = (s: number, h: number): V3 => { const x = a[0] + ((b[0] - a[0]) * s) / l, z = a[1] + ((b[1] - a[1]) * s) / l; return [x, y(x, z) + 0.05 + h, z]; }, w = l / n;
    for (let i = -1; i < n; i++) { const s0 = Math.max(0, i * w), s1 = Math.min(l, (i + 2) * w); for (let q = 0; q < 7; q++) { const f = (t: number) => p((s0 + s1) / 2 - (Math.cos((Math.PI * t) / 7) * (s1 - s0)) / 2, Math.pow(Math.sin((Math.PI * t) / 7), 0.8) * (i < 0 || i === n - 1 ? 0.17 : 0.215)); varilla(m, f(q), f(q + 1), 0.0065, '#2a2422'); } }
    varilla(m, p(0, 0.015), p(l, 0.015), 0.007, '#2a2422'); varilla(m, p(0, 0), p(0, 0.25), 0.011, '#2a2422');
  } });
}

/** Papelera de chapa perforada entre dos postes. */
export function papelera(m: Malla, x: number, z: number, g: number, ux: number, uz: number, C = '#4b5661') {
  m.con(MAT.metal, () => { for (const s of [-1, 1]) { const px = x + ux * 0.245 * s, pz = z + uz * 0.245 * s; cilindro(m, px, pz, g, g + 0.012, 0.055, 0.055, C, 8); cilindro(m, px, pz, g + 0.01, g + 0.95, 0.021, 0.021, C, 8); varilla(m, [px, g + 0.62, pz], [x + ux * 0.18 * s, g + 0.62, z + uz * 0.18 * s], 0.012, C); }
    torno(m, x, z, g, [[0.9, 0.2], [0.93, 0.2], [0.93, 0.182], [0.9, 0.182]], C, 20); torno(m, x, z, g, [[0.4, 0.165], [0.43, 0.178]], C, 20); });
  m.con(MAT.perforada, () => { torno(m, x, z, g, [[0.42, 0.175], [0.91, 0.192]], C, 20); torno(m, x, z, g, [[0.91, 0.182], [0.45, 0.165], [0.45, 0.001]], '#23282d', 20); });
}

/** Árbol de tronco fino de la acera, desmochado: así estaba en las fotos del 5 de abril de 2026. El dibujo de las ramas sale de la foto; su fondo es estimado. */
export function desmochado(m: Malla, x: number, g: number, z: number, ux: number, uz: number) {
  const px = (l: [number, number, number][]): V3[] => l.map(([a, b, f]) => { const s = (a - 245) / 214, h = 2.2 + (490 - b) / 214; return [x + ux * s - uz * f, g + h, z + uz * s + ux * f]; });
  const RAMAS: [[number, number, number][], number, number][] = [
    [[[240, 500, 0], [215, 455, 0.03], [175, 420, 0.08], [140, 392, 0.12], [104, 358, 0.16], [76, 338, 0.18], [82, 288, 0.2]], 0.07, 0.05],
    [[[146, 398, 0.1], [140, 365, 0.05], [152, 335, 0.02], [149, 300, -0.02], [156, 262, -0.04]], 0.06, 0.045],
    [[[243, 480, 0], [232, 430, -0.08], [205, 396, -0.18], [166, 352, -0.28]], 0.06, 0.042],
    [[[258, 470, 0], [266, 420, -0.1], [268, 378, -0.14]], 0.05, 0.034],
    [[[262, 480, 0], [290, 418, 0.1], [328, 398, 0.2], [352, 366, 0.26], [348, 335, 0.28], [362, 306, 0.3]], 0.062, 0.03],
    [[[255, 500, 0], [290, 456, 0.04], [340, 424, 0.02], [385, 380, -0.02], [410, 362, -0.04], [446, 370, -0.05]], 0.07, 0.045]];
  m.con(MAT.liso, () => { // las texturas de corteza y hormigón le hacen vetas de tabla: el dibujo lo ponen el relieve y el color de cada punto
    corteza(m, [[x, g - 0.05, z], [x + ux * 0.01, g + 0.12, z], [x + ux * 0.02, g + 0.6, z], [x + ux * 0.03, g + 1.1, z + uz * 0.03], [x, g + 1.9, z], [x - ux * 0.01, g + 2.2, z], [x, g + 2.36, z]], 0.118, 0.122, 0.035, 1, 16, 0.05);
    RAMAS.forEach(([l, a, b], k) => corteza(m, [[x, g + 2.02 + 0.02 * k, z], ...px(l)], a * 1.35, b * 1.6, 0.21, 7 + k * 3, 13, 0.034));
    // Brotes cortados del año, como palitos verdosos.
    for (const [q, w, e] of [[[104, 420, 0.13], [80, 398, 0.2], 0.013], [[205, 455, 0.05], [238, 428, 0.13], 0.012], [[300, 450, 0.08], [268, 432, 0.18], 0.011], [[385, 408, 0], [440, 398, 0.1], 0.011], [[355, 320, 0.29], [384, 284, 0.33], 0.02], [[152, 330, 0.02], [126, 316, 0.1], 0.014]] as [[number, number, number], [number, number, number], number][]) tubo(m, px([q, w]), e, '#8d8a72', 6, e * 0.8);
  });
}
/** Madera con corteza: sigue una línea suavizada, con grosor irregular, bultos de poda y punta redonda. */
function corteza(m: Malla, l: V3[], r0: number, r1: number, bulto: number, sem: number, lados: number, paso: number) {
  const C: V3[] = [], cr = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], un = (a: V3): V3 => { const q = Math.hypot(...a) || 1; return [a[0] / q, a[1] / q, a[2] / q]; };
  for (let k = 0; k + 1 < l.length; k++) { const [a, b, c, d] = [l[Math.max(0, k - 1)], l[k], l[k + 1], l[Math.min(l.length - 1, k + 2)]], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) / paso)); for (let i = 0; i < n; i++) { const t = i / n; C.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)) as V3); } }
  C.push(l[l.length - 1]);
  const N = C.length, tg = C.map((_, k) => un([0, 1, 2].map((q) => C[Math.min(N - 1, k + 1)][q] - C[Math.max(0, k - 1)][q]) as V3)), fin = C[N - 1], tf = tg[N - 1];
  for (const d of [0.5, 0.85, 1]) { C.push([0, 1, 2].map((q) => fin[q] + tf[q] * r1 * d * 0.7) as V3); tg.push(tf); }
  const cap = [0.88, 0.55, 0.02], M = C.length, V: V3[][] = [], S: number[][] = []; let e = un(cr(tg[0], Math.abs(tg[0][1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  for (let k = 0; k < M; k++) {
    const t = tg[k], d = e[0] * t[0] + e[1] * t[1] + e[2] * t[2]; e = un([e[0] - t[0] * d, e[1] - t[1] * d, e[2] - t[2] * d]); const f = cr(t, e), w = Math.min(1, k / (N - 1)), base = (r0 + (r1 - r0) * w) * (k < N ? 1 : cap[k - N]);
    V.push([]); S.push([]);
    for (let i = 0; i < lados; i++) { const a = (i / lados) * 6.28319 + Math.PI / lados, s = k * paso * 13, b = 0.45 * Math.sin(s + sem + 1.7 * Math.sin(a + sem)) + 0.35 * Math.sin(s * 2.3 + 2 * a + sem * 2) + 0.3 * (azar(sem * 97 + k * 13 + i) - 0.5), R = base * (1 + bulto * b), c = Math.cos(a) * R, q = Math.sin(a) * R; V[k].push([C[k][0] + e[0] * c + f[0] * q, C[k][1] + e[1] * c + f[1] * q, C[k][2] + e[2] * c + f[2] * q]); S[k].push(b); }
  }
  const nor = (k: number, i: number): V3 => { const a = V[Math.max(0, k - 1)][i], b = V[Math.min(M - 1, k + 1)][i], c = V[k][(i + 1) % lados], d = V[k][(i + lados - 1) % lados], n = k === M - 1 ? tg[k] : un(cr([c[0] - d[0], c[1] - d[1], c[2] - d[2]], [b[0] - a[0], b[1] - a[1], b[2] - a[2]])), o = (V[k][i][0] - C[k][0]) * n[0] + (V[k][i][1] - C[k][1]) * n[1] + (V[k][i][2] - C[k][2]) * n[2]; return o < 0 ? [-n[0], -n[1], -n[2]] : n; };
  const G = V.map((f, k) => f.map((_, i) => nor(k, i))), K = S.map((f, k) => f.map((b, i) => new Color(k > N ? '#a89a80' : '#857e74').multiplyScalar(Math.max(0.5, 0.95 + b * bulto * 1.9 + 0.3 * (azar(sem * 31 + k * 17 + i * 3) - 0.5)))));
  for (let k = 0; k + 1 < M; k++) for (let i = 0; i < lados; i++) { const j = (i + 1) % lados; m.triS(V[k][i], V[k][j], V[k + 1][j], G[k][i], G[k][j], G[k + 1][j], K[k][i], [K[k][i], K[k][j], K[k + 1][j]]); m.triS(V[k][i], V[k + 1][j], V[k + 1][i], G[k][i], G[k + 1][j], G[k + 1][i], K[k][i], [K[k][i], K[k + 1][j], K[k + 1][i]]); }
}
/** Tapa de arqueta: marco y chapa estriada, o losa de cemento. */
function arqueta(m: Malla, x: number, z: number, g: number, lado: number, giro: number, chapa: boolean, fondo = lado) {
  const u = Math.cos(giro), v = Math.sin(giro);
  m.con(MAT.hormigon, () => prisma(m, x, z, u, v, lado + 0.09, fondo + 0.09, g - 0.04, g + 0.004, '#a59c8b'));
  m.con(chapa ? MAT.metal : MAT.hormigon, () => prisma(m, x, z, u, v, lado, fondo, g - 0.04, g + 0.009, chapa ? '#5b3a2d' : '#bdb8aa'));
  if (chapa) m.con(MAT.metal, () => { for (let i = -6; i <= 6; i++) prisma(m, x + (u * i * lado) / 14, z + (v * i * lado) / 14, u, v, 0.009, fondo * 0.92, g, g + 0.013, '#6b4636'); });
}

/** Fuente de fundición: basa de piedra, dos pilas, fuste estriado, caño y remate. */
function fuente(m: Malla, x: number, z: number, g: number) {
  const H = '#20262a';
  m.con(MAT.piedra, () => torno(m, x, z, g, [[-0.02, 0.36], [0.05, 0.37], [0.17, 0.34], [0.19, 0.3], [0.19, 0.01]], '#a48f6c', 9, 0.07));
  m.con(MAT.metal, () => {
    for (const s of [-1, 1]) { torno(m, x + s * 0.21, z + s * 0.05, g, [[0.19, 0.1], [0.23, 0.17], [0.31, 0.205], [0.33, 0.215], [0.345, 0.205], [0.335, 0.19], [0.27, 0.17], [0.25, 0.01]], H, 18); }
    torno(m, x, z, g, [[0.19, 0.19], [0.36, 0.175], [0.4, 0.15], [0.42, 0.155], [0.45, 0.13]], H, 18);
    torno(m, x, z, g, [[0.45, 0.115], [0.98, 0.102]], H, 28, 0.09);
    torno(m, x, z, g, [[0.98, 0.115], [1.0, 0.13], [1.03, 0.13], [1.04, 0.112], [1.1, 0.112], [1.12, 0.17], [1.15, 0.175], [1.17, 0.155], [1.23, 0.135], [1.29, 0.085], [1.31, 0.05], [1.33, 0.06], [1.35, 0.035], [1.39, 0.03], [1.41, 0.055], [1.44, 0.05], [1.47, 0.018], [1.53, 0.002]], H, 18);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283; bola(m, x + Math.cos(a) * 0.168, g + 1.115, z + Math.sin(a) * 0.168, 0.02, H); }
    for (const s of [-1, 1]) { varilla(m, [x + s * 0.1, g + 0.83, z], [x + s * 0.2, g + 0.83, z], 0.016, '#7c776b'); varilla(m, [x + s * 0.195, g + 0.84, z], [x + s * 0.2, g + 0.77, z], 0.013, '#7c776b'); cilindro(m, x + s * 0.13, z, g + 0.84, g + 0.875, 0.018, 0.012, '#8c8679', 8); }
  });
  // Cerco de cemento que han dejado las obras y el agua.
  m.con(MAT.hormigon, () => { for (let k = 0; k < 14; k++) { const f = (j: number): V3 => { const a = ((j % 14) / 14) * 6.283, r = 0.62 + 0.24 * azar('ce' + (j % 14)); return [x + 0.12 + Math.cos(a) * r * 1.15, g + 0.006, z + 0.1 + Math.sin(a) * r]; }; m.tri([x, g + 0.006, z], f(k), f(k + 1), '#a08f7e', ARRIBA); } });
}

/** Acera de la iglesia con sus dos peldaños curvos y la que sigue ante la casa amarilla. Coordenadas: s a lo largo de la fachada, v hacia la plaza. */
const FI = (s: number, v: number): P2 => [-26.7 + 0.214 * s + 0.977 * v, 4.2 - 0.977 * s + 0.214 * v];
const LINEA0: P2[] = [[0.25, 5.05], [2, 4.9], [5, 4.45], [8, 3.9], [12, 3.1], [16, 2.35], [20, 1.85], [25.4, 1.45]];
const LINEA1: P2[] = [[0.55, 0], [0.7, 1.2], [1.05, 2.1], [1.6, 2.75], [2.4, 3.12], [3.4, 3.2], [5, 3.08], [8, 2.72], [12, 2.1], [15.6, 1.65]];
const LINEA2: P2[] = [[1.4, 0], [1.5, 0.95], [1.8, 1.65], [2.3, 2.2], [3, 2.52], [3.9, 2.62], [5.2, 2.5], [8, 2.16], [12, 1.6], [15.6, 1.25]];
export const ACERA_IGLESIA: P2[] = [[-0.1, 0] as P2, ...LINEA0, [25.4, 0] as P2].map(([s, v]) => FI(s, v));
/** Macetón de la iglesia (Street View de enero de 2025): cuenco de piedra parda con borde, sobre tres bolas, y mata baja que rebosa. */
function cuenco(m: Malla, x: number, g: number, z: number, sem: number) {
  const C = '#7d6e5b';
  m.con(MAT.piedra, () => {
    for (let i = 0; i < 3; i++) { const a = 0.5 + i * 2.0944; bola(m, x + Math.cos(a) * 0.17, g + 0.05, z + Math.sin(a) * 0.17, 0.052, C); }
    torno(m, x, z, g, [[0.075, 0.01], [0.075, 0.13], [0.1, 0.19], [0.15, 0.235], [0.22, 0.272], [0.3, 0.295], [0.325, 0.3], [0.33, 0.325], [0.355, 0.328], [0.365, 0.318], [0.365, 0.29], [0.33, 0.28]], C, 20);
  });
  m.con(MAT.tierra, () => torno(m, x, z, g, [[0.338, 0.285], [0.35, 0.01]], '#4a3b2c', 20));
  mata(m, m, [x, g + 0.335, z], [1, 0], 0.29, 0.29, { planta: 'arbusto', porte: 0.15, densidad: 1.3, flor: [], verde: ['#5b5f31', '#6f6d38', '#7a6a3f', '#4b542b'], sem });
}
function aceraIglesia(d: Datos, m: Malla) {
  const de = (x: number) => Math.min(1, Math.max(0, x)), sDe = (x: number, z: number) => (x + 26.7) * 0.214 - (z - 4.2) * 0.977;
  const P1 = [...LINEA1, [15.6, 0] as P2].map(([s, v]) => FI(s, v)), P2_ = [...LINEA2, [15.6, 0] as P2].map(([s, v]) => FI(s, v));
  const h = (n: number): Suelo => (x, z) => alturaTerreno(d, x, z) + 0.225 + n * (0.005 + 0.115 * de((15.4 - sDe(x, z)) / 5));
  m.giro = 0.215;
  m.con(MAT.baldosa, () => { pavimento(m, ACERA_IGLESIA, h(0), ARENA); pavimento(m, P1, h(1), ARENA); pavimento(m, P2_, h(2), ARENA); });
  m.giro = 0;
  bordillo(m, LINEA0.map(([s, v]) => FI(s, v)), h(0), 0.2, 1, 0.14);
  bordillo(m, LINEA1.map(([s, v]) => FI(s, v)), h(1), 0.13, 1, 0.12); bordillo(m, LINEA2.map(([s, v]) => FI(s, v)), h(2), 0.13, 1, 0.12);
  const a0 = ACERA_IGLESIA.flat(), a1 = P1.flat(), a2 = P2_.flat(), y: Suelo = (x, z) => h(dentro(x, z, a2) ? 2 : dentro(x, z, a1) ? 1 : 0)(x, z), xs = ACERA_IGLESIA.map((p) => p[0]), zs = ACERA_IGLESIA.map((p) => p[1]);
  registrarSuelo(d, { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), dentro: (x, z) => dentro(x, z, a0), y });
  // Dos macetones de piedra y la papelera, a los lados de la puerta.
  for (const s of [5.1, 11.5]) { const [x, z] = FI(s, 0.45), g = y(x, z); cuenco(m, x, g, z, s); }
  { const [x, z] = FI(10.5, 0.35); papelera(m, x, z, y(x, z), 0.214, -0.977); }
}

/** Acera de baldosa del lado este y de la farmacia, con su bordillo, tapas y banco de tablas (medida en Street View). */
const BORDE: P2[] = [[6.7, -24.2], [5.4, -23.75], [4.2, -22.7], [3.5, -21], [3.1, -18], [2.7, -12.5], [2.3, -7.5], [2.1, -4.5], [1.95, -2.4], [1.6, 0.4], [1.1, 1.7], [0.3, 2.5], [-0.8, 2.95], [-2.9, 3.55], [-4.1, 4.2], [-4.75, 5.4]];
const ACERA: P2[] = [...BORDE, [1.6, 4.8], [1.6, 5.3], [5.2, 5.3], [4.95, 1.4], [5.15, -1.9], [5.75, -11.3], [6.2, -17], [6.7, -22.7], [6.85, -24.1]];
function acera(d: Datos, m: Malla, segs: [number, number, number, number][]) {
  const A = 0.23, y = (x: number, z: number) => alturaTerreno(d, x, z) + A, plana = ACERA.flat();
  m.giro = -0.09;
  m.con(MAT.losa, () => {
    pavimento(m, ACERA, y, '#c3ae8d');
  });
  m.con(MAT.hormigon, () => {
    for (let k = 0; k + 1 < BORDE.length; k++) {
      const a = BORDE[k], b = BORDE[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.9)), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
      for (let i = 0; i < n; i++) {
        const q = (t: number, o: number, h: number): V3 => { const x = a[0] + (b[0] - a[0]) * t + nx * o, z = a[1] + (b[1] - a[1]) * t + nz * o; return [x, y(x, z) + h, z]; };
        const t0 = i / n + 0.006, t1 = (i + 1) / n - 0.006, c = matiz('#8b867c', azar('bo' + k + i), 0.09), fuera: V3 = [nx, 0, nz];
        m.quad(q(t0, -0.16, 0.012), q(t1, -0.16, 0.012), q(t1, 0.05, 0.012), q(t0, 0.05, 0.012), c, ARRIBA);
        m.quad(q(t0, 0.05, 0.012), q(t1, 0.05, 0.012), q(t1, 0.08, -0.02), q(t0, 0.08, -0.02), c, ARRIBA);
        m.quad(q(t0, 0.08, -0.02), q(t1, 0.08, -0.02), q(t1, 0.09, -0.3), q(t0, 0.09, -0.3), c, fuera);
      }
    }
  });
  const tapa = (x: number, z: number, w: number, l: number, c: string) => m.con(MAT.metal, () => prisma(m, x, z, 1, 0.09, l, w, y(x, z) - 0.05, y(x, z) + 0.008, c));
  tapa(-1.1, 3.75, 0.42, 0.5, '#5a4238'); tapa(-1.1, 4.3, 0.42, 0.5, '#5a4238'); tapa(-3, 4.35, 0.4, 0.4, '#8d8c88');
  m.con(MAT.metal, () => { for (const [x, z] of [[0, 0], [-0.1, 0.95]] as P2[]) { const g = alturaTerreno(d, x, z); cilindro(m, x, z, g, g + 0.125, 0.36, 0.36, '#6d6860', 20); cilindro(m, x, z, g, g + 0.13, 0.3, 0.3, '#3f3b37', 20); } });
  { // Banco de tablas con respaldo, junto a la farmacia.
    const x = 2.35, z = 4.3, g = y(x, z), en = (o: number, t: number): P2 => [x + o, z - 0.09 * o + t];
    m.con(MAT.madera, () => { for (const t of [-0.2, -0.05, 0.1]) prisma(m, ...en(0, t), 1, -0.09, 1.7, 0.12, g + 0.41, g + 0.45, '#8d7f6d'); for (const h of [0.58, 0.76]) prisma(m, ...en(0, 0.22 + (h - 0.58) * 0.4), 1, -0.09, 1.7, 0.035, g + h, g + h + 0.13, '#8d7f6d'); });
    m.con(MAT.metal, () => { for (const o of [-0.65, 0.65]) { prisma(m, ...en(o, 0), 1, -0.09, 0.05, 0.5, g + 0.36, g + 0.41, FORJA); prisma(m, ...en(o, -0.18), 1, -0.09, 0.05, 0.05, g, g + 0.38, FORJA); prisma(m, ...en(o, 0.24), 1, -0.09, 0.05, 0.05, g, g + 0.9, FORJA); } });
    segs.push([x - 0.85, z, x + 0.85, z - 0.09]);
  }
  registrarSuelo(d, { x0: -4.75, x1: 6.9, z0: -24.25, z1: 5.4, dentro: (x, z) => dentro(x, z, plana), y });
}

/** Restos de la casa derribada de la esquina, pegados a la medianera del número 2: cuarto azul, enlucido ocre y el muro roto. */
function ruinaEsquina(d: Datos, m: Malla, segs: [number, number, number, number][]) {
  const A: P2 = [14.78, -14.2], B: P2 = [15.86, -21.2], L = Math.hypot(B[0] - A[0], B[1] - A[1]), P = new Pared(A[0], A[1], (B[0] - A[0]) / L, (B[1] - A[1]) / L, L), g = alturaTerreno(d, 15, -18);
  const s = (izq: number) => L - izq;
  m.con(MAT.enfoscado, () => {
    P.caja(m, 0.02, s(4.2), g - 0.3, g + 7.7, 0.02, 0.06, '#c4a874'); P.caja(m, s(6.4), s(5.1), g + 2.6, g + 4.5, 0.06, 0.075, '#b58c6c');
    P.caja(m, s(4.2), L, g - 0.3, g + 2.1, 0.02, 0.05, '#b8a88e'); P.caja(m, s(4.2), L, g + 2.1, g + 5.1, 0.02, 0.09, '#86afcb'); P.caja(m, s(4.2), s(1.2), g + 5.1, g + 7.6, 0.02, 0.06, '#b9ae9c');
    P.caja(m, s(4.35), s(4.05), g - 0.3, g + 7.4, 0.02, 0.35, '#a89d8a');
  });
  m.con(MAT.madera, () => { P.caja(m, s(1.05), s(0.4), g + 3.2, g + 4.2, 0.09, 0.12, '#7a5a3c'); P.caja(m, s(2.35), s(1.55), g + 2.12, g + 4.25, 0.09, 0.13, '#5f8fb4'); P.plano(m, s(2.05), s(1.85), g + 3.6, g + 3.9, 0.135, '#1c2126'); });
  P.plano(m, s(0.95), s(0.5), g + 3.3, g + 4.1, 0.125, '#cbbd9f'); P.plano(m, s(3.6), s(2.6), g + 5.6, g + 6.7, 0.065, '#1d1a17');
  // Muro de la calle desmochado, en escalera hacia la esquina, y escombro al pie.
  const N0: P2 = [11.4, -22.35], N1: P2 = [15.8, -21.1] , l = Math.hypot(N1[0] - N0[0], N1[1] - N0[1]), ux = (N1[0] - N0[0]) / l, uz = (N1[1] - N0[1]) / l;
  // Muro de tierra con el remate roto, la ventana sin fondo y los dos ventanucos con reja (Street View, enero de 2025; medidas estimadas).
  const col = 44, vanos: [number, number, number, number, boolean][] = [[0.51, 0.66, 3.95, 4.7, false], [0.43, 0.51, 2.1, 2.7, true], [0.85, 0.93, 1.9, 2.45, true]];
  for (let k = 0; k < col; k++) {
    const t = (k + 0.5) / col, h = Math.min(6.4, 3.2 + 3.4 * t ** 1.25 + (azar('rn' + Math.floor(k / 3)) - 0.5) * 0.3 + (azar('ro' + k) - 0.5) * 0.12), x = N0[0] + (N1[0] - N0[0]) * t, z = N0[1] + (N1[1] - N0[1]) * t, v = vanos.find((q) => t > q[0] && t < q[1]);
    const pano = (y0: number, y1: number, c: string, f = 0.42) => { if (y1 > y0) prisma(m, x, z, ux, uz, l / col + 0.01, f, g + y0, g + y1, c); }, tono = '#' + matiz('#b98f68', azar('rc' + Math.floor(k / 5)), 0.05).getHexString();
    m.con(MAT.enfoscado, () => { pano(-0.4, 1.45, '#8f897c', 0.46); if (v) { pano(1.3, v[2], tono); pano(v[3], h, tono); } else pano(1.3, h, tono); });
    if (v?.[4]) { pano(v[2], v[3], '#1c1815', 0.12); m.con(MAT.metal, () => prisma(m, x - uz * -0.2, z + ux * -0.2, ux, uz, 0.02, 0.02, g + v[2], g + v[3], '#2a2624')); }
  }
  segs.push([N0[0], N0[1], N1[0], N1[1]]);
  m.con(MAT.piedra, () => {
    for (let k = 0; k < 60; k++) { const a = azar('ea' + k), b = azar('eb' + k), r = 0.12 + azar('er' + k) * 0.3, x = 10 + a * 4.6, z = -20.6 + b * 3.2, an = azar('eg' + k) * 6; prisma(m, x, z, Math.cos(an), Math.sin(an), r * 1.5, r, alturaTerreno(d, x, z) - 0.1, alturaTerreno(d, x, z) + r * 0.8, matiz('#a5937a', azar('ec' + k), 0.14)); }
  });
}

/** Placita de Artal 44, junto al frontón: baldosa crema con franjas rojas, seto curvo, fuente, monolito, farola y jardinera.
 *  Contorno sacado de la foto aérea y piezas situadas cruzando dos vistas de Street View (enero de 2025). */
const PLACITA: P2[] = [[212.3, -99.4], [223.9, -92.4], [221.2, -90], [216.8, -86], [214.6, -83.9], [212.8, -82.9], [210.4, -82.8], [208.2, -83.7], [206.5, -85.3], [205.9, -87.1], [206.2, -88.9], [208, -92.6], [211.3, -98.9]];
function placita(d: Datos, m: Malla, segs: [number, number, number, number][]) {
  const y: Suelo = (x, z) => alturaTerreno(d, x, z) + ALTO, U: P2 = [0.868, 0.496], N: P2 = [-0.496, 0.868];
  const en = (u: number, v: number): P2 => [212.5 + U[0] * u + N[0] * v, -99.5 + U[1] * u + N[1] * v], punto = (x: number, z: number, r = 0.12) => segs.push([x - r, z, x + r, z], [x, z - r, x, z + r]);
  m.giro = 0.519;
  m.con(MAT.baldosa, () => {
    pavimento(m, PLACITA, y, '#cdb48c');
    const franja = (u0: number, u1: number, v: number) => {
      for (let u = u0; u < u1; u += 1) {
        const f = Math.min(u + 1, u1), q = recorta([en(u, v), en(f, v), en(f, v + 0.4), en(u, v + 0.4)], PLACITA).map(([a, b]): V3 => [a, y(a, b) + 0.006, b]);
        for (let k = 1; k + 1 < q.length; k++) m.tri(q[0], q[k], q[k + 1], matiz('#a0675a', azar(Math.round(u * 3) + v * 17), 0.07), ARRIBA);
      }
    };
    // Enteras cerca de la casa; hacia la fuente se parten en piezas cada vez más sueltas.
    for (let k = 0; k < 7; k++) franja(0.6 + 0.1 * k, 8.4 - 0.15 * k, 2.6 + k * 0.8);
    for (let k = 7; k < 14; k++) for (let j = 0; j < 4; j++) { const u = 2.4 + j * 1.75 + (k % 2) * 0.5; if (u < 8.2 - (k - 7) * 0.5) franja(u, u + (k < 10 ? 1.2 : 0.8), 2.6 + k * 0.8); }
    // Paso de adoquín rosado entre la jardinera y la casa.
    const r = [en(-0.3, 0.1), en(10.6, 0.1), en(10.6, 1.4), en(-0.3, 1.4)];
    const q = recorta(r, PLACITA); pavimento(m, q, (a, b) => y(a, b) + 0.005, '#a98878');
  });
  bordillo(m, [...PLACITA.slice(1), PLACITA[0]], y, 0.2, -1, 0.15);
  // Jardinera baja de ladrillo, por tramos para seguir la pendiente.
  { const n = 10, u0 = -0.3, L = 7.5 / n;
    for (let k = 0; k < n; k++) { const [x, z] = en(u0 + (k + 0.5) * L, 1.6), g = y(x, z); m.con(MAT.barro, () => prisma(m, x, z, ...U, L, 0.36, g - 0.1, g + 0.36, '#b9a894')); m.con(MAT.barro, () => prisma(m, x, z, ...U, L, 0.4, g + 0.36, g + 0.41, '#b05c42')); }
    // Ladrillo visto en la cara de la plazuela y en el testero (foto del Catastro).
    m.con(MAT.enfoscado, () => { for (let k = 0; k < 30; k++) for (let j = 0; j < 5; j++) { const a = u0 + (k + (j % 2) * 0.5) * 0.25, b = Math.min(a + 0.238, u0 + 7.5), v = 1.783, q = (u: number, h: number): V3 => { const [x, z] = en(u, v), [cx, cz] = en(Math.min(u0 + 7.4, u), 1.6); return [x, y(cx, cz) + h, z]; }; m.quad(q(a, 0.01 + j * 0.07), q(b, 0.01 + j * 0.07), q(b, 0.068 + j * 0.07), q(a, 0.068 + j * 0.07), matiz('#a9553a', azar('ld' + k + '.' + j), 0.12), [N[0], 0, N[1]]); } });
    const a = en(u0, 1.6), b = en(u0 + 7.5, 1.6); segs.push([a[0], a[1], b[0], b[1]]); }
  // Seto curvo, bajo y pardo.
  { const L: P2[] = [[207.4, -86.9], [207.3, -88.4], [207.9, -90.1], [209.2, -91.7]], T = (t: number): { p: P2; u: P2 } => { const k = Math.min(L.length - 2, Math.floor(t * (L.length - 1))), f = t * (L.length - 1) - k, a = L[k], b = L[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { p: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }; };
    m.con(MAT.tierra, () => { for (let k = 0; k < 9; k++) { const { p: c, u } = T((k + 0.5) / 9); prisma(m, c[0], c[1], u[0], u[1], 0.62, 0.42, y(...c) - 0.05, y(...c) + 0.26, '#4a3b2c'); } });
    m.con(MAT.hoja, () => hojas(m, 2600, 4397, 0.05, ['#5d4a35', '#6a5638', '#50502e', '#735a40', '#474a2c'], (a, b) => { const { p: c, u } = T(Math.min(0.999, a)), t = (b - 0.5) * Math.PI, w = Math.sin(t) * 0.36, h = Math.cos(t); return { p: [c[0] - u[1] * w, y(...c) + 0.04 + 0.4 * h * (0.85 + 0.15 * Math.sin(a * 40)), c[1] + u[0] * w], n: [-u[1] * Math.sin(t), h + 0.1, u[0] * Math.sin(t)] }; }));
    L.slice(1).forEach((b, k) => segs.push([L[k][0], L[k][1], b[0], b[1]])); }
  // Fuente de fundición gris con su pileta.
  { const x = 211.4, z = -85.6, g = y(x, z), H = '#66727a';
    m.con(MAT.metal, () => { torno(m, x, z, g, [[0, 0.2], [0.05, 0.2], [0.08, 0.15], [0.16, 0.14], [0.2, 0.115], [0.82, 0.105], [0.85, 0.135], [0.9, 0.135], [0.93, 0.115], [1, 0.12], [1.06, 0.15], [1.1, 0.13], [1.17, 0.08], [1.21, 0.035], [1.26, 0.04], [1.3, 0.004]], H, 18);
      torno(m, x + 0.08, z + 0.3, g, [[0, 0.2], [0.09, 0.22], [0.1, 0.2], [0.05, 0.17], [0.045, 0.001]], H, 16); varilla(m, [x + 0.02, g + 0.72, z + 0.09], [x + 0.045, g + 0.72, z + 0.2], 0.016, '#8f9598'); });
    punto(x, z, 0.2); }
  // Monolito: una piedra parda sin labrar, más alta que ancha, con su placa oscura arriba, hacia la calle.
  { const x = 213.3, z = -90, g = y(x, z), A: [number, number, number][] = [[-0.05, 0.45, 0.25], [0.3, 0.47, 0.26], [0.65, 0.45, 0.24], [1, 0.45, 0.23], [1.3, 0.41, 0.2], [1.47, 0.27, 0.12]], n = 12;
    const q = (i: number, k: number): V3 => { const [h, a, b] = A[i], t = (k / n) * 6.283, e = 0.84 + 0.3 * azar('mo' + (k % n) + i), c = Math.cos(t), s = Math.sin(t), f = 1 / Math.pow(Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4, 1 / 3.4), u = c * a * e * f, v = s * b * (0.94 + 0.12 * azar('mv' + (k % n) + i)) * f; return [x + U[0] * u + N[0] * v, g + h + (i ? 0.06 * (azar('mh' + (k % n) + i) - 0.5) + (i > 3 ? -0.1 * c : 0) : 0), z + U[1] * u + N[1] * v]; };
    m.con(MAT.piedra, () => { for (let k = 0; k < n; k++) { const t = ((k + 0.5) / n) * 6.283, f: V3 = [U[0] * Math.cos(t) + N[0] * Math.sin(t), 0.1, U[1] * Math.cos(t) + N[1] * Math.sin(t)]; for (let i = 0; i + 1 < A.length; i++) m.quad(q(i, k), q(i, k + 1), q(i + 1, k + 1), q(i + 1, k), matiz(['#bfae8e', '#b5a283', '#c7b898'][Math.floor(azar('mk' + k + i) * 3)], azar('mc' + k + i), 0.08), f); m.tri(q(5, k), q(5, k + 1), [x, g + 1.5, z], '#bdac8d', ARRIBA); } });
    m.con(MAT.metal, () => prisma(m, x + N[0] * 0.27, z + N[1] * 0.27, ...U, 0.36, 0.05, g + 0.95, g + 1.2, '#2f2c2a')); punto(x, z, 0.4); }
  farola(m, 216.9, -90.2, y(216.9, -90.2)); punto(216.9, -90.2);
  // Banco de hierro mirando a la placita.
  { const x = 209.9, z = -93, g = y(x, z), a: P2 = [0.5, -0.866], b: P2 = [0.866, 0.5], P = (s: number, t: number, h: number): V3 => [x + a[0] * s + b[0] * t, g + h, z + a[1] * s + b[1] * t];
    m.con(MAT.metal, () => { for (const s of [-0.6, 0.6]) { varilla(m, P(s, 0.22, 0), P(s, 0.2, 0.43), 0.025, FORJA); varilla(m, P(s, -0.25, 0), P(s, -0.18, 0.43), 0.025, FORJA); varilla(m, P(s, -0.18, 0.4), P(s, -0.3, 0.84), 0.025, FORJA); varilla(m, P(s, 0.22, 0.42), P(s, -0.2, 0.42), 0.025, FORJA); } });
    m.con(MAT.madera, () => { for (const t of [-0.12, 0.02, 0.16]) { const [cx, , cz] = P(0, t, 0); prisma(m, cx, cz, ...a, 1.5, 0.11, g + 0.435, g + 0.465, '#4d3a2b'); } for (const h of [0.58, 0.74]) { const [cx, , cz] = P(0, -0.2 - (h - 0.4) * 0.27, 0); prisma(m, cx, cz, ...a, 1.5, 0.03, g + h - 0.05, g + h + 0.05, '#4d3a2b'); } });
    segs.push([x - a[0] * 0.75, z - a[1] * 0.75, x + a[0] * 0.75, z + a[1] * 0.75]); }
  arqueta(m, 213.2, -83.95, y(213.2, -83.95) + 0.004, 0.4, 0.9, true, 0.3); arqueta(m, 211.7, -83.6, y(211.7, -83.6) + 0.004, 0.32, 0.5, true, 0.26); arqueta(m, 208.9, -84.6, y(208.9, -84.6) + 0.004, 0.3, 0.5, true, 0.18);
}

export function mallaPlaza(d: Datos, _suelo: Suelo, m: Malla, segs: [number, number, number, number][]) {
  if (d.origen.lat !== 41.2551) return;
  const plana = ISLETA.flat(), y: Suelo = (x, z) => alturaTerreno(d, x, z) + ALTO;
  // Losa de árido lavado: fondo de color arena, y en rosa la cuña de la fuente, el lado sur y la franja de la acera oeste.
  const CUNA: P2[] = [[-8.25, -21.7], [-2.9, -21.7], [-2.9, -18.15], [-9.15, -12.35]], SUR: P2[] = [[-2.9, -15.3], [-9.5, -7.7], [-10.25, -4.3], [-10.3, -2.8], [-2.9, -2.8]], FRANJA: P2[] = [[-14.3, -17.3], [-12.75, -17.3], [-12.75, -8.6], [-14.3, -8.6]];
  const zona = (b: P2[] | null, c: string, sube: number, giro: number) => { m.giro = giro; m.con(MAT.baldosa, () => {
    for (let x = -15; x < -2; x++) for (let z = -22; z < -2; z++) {
      let poli = recorta([[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]], ISLETA);
      if (b && poli.length > 2) poli = recorta(poli, b);
      const v = poli.map(([px, pz]): V3 => [px, y(px, pz) + sube, pz]);
      for (let k = 1; k + 1 < v.length; k++) m.tri(v[0], v[k], v[k + 1], c, ARRIBA);
    }
  }); };
  zona(null, ARENA, 0, 0.7); zona(CUNA, ROSA, 0.004, 0.09); zona(SUR, ROSA, 0.004, 0.09); zona(FRANJA, ROSA, 0.004, 0.02);
  // Cinta de cemento entre colores.
  m.con(MAT.hormigon, () => { for (const [a, b] of [[CUNA[2], CUNA[3]], [CUNA[3], CUNA[0]], [SUR[0], SUR[1]], [SUR[1], SUR[2]], [SUR[2], SUR[3]], [FRANJA[1], FRANJA[2]]] as [P2, P2][]) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * 0.03, nz = ((b[0] - a[0]) / l) * 0.03;
    const v = recorta([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], ISLETA).map(([x, z]): V3 => [x, y(x, z) + 0.008, z]);
    for (let k = 1; k + 1 < v.length; k++) m.tri(v[0], v[k], v[k + 1], CEMENTO, ARRIBA);
  } });
  aceraIglesia(d, m);
  placita(d, m, segs);
  acera(d, m, segs);
  // El resto de la plaza es hormigón gastado, a la misma altura que la calzada.
  const zonas = d.zonas.filter((q) => q.tipo === 'plaza' && q.p.some((v, k) => k % 2 === 0 && Math.hypot(v + 10, q.p[k + 1] + 10) < 25));
  m.con(MAT.hormigon, () => {
    for (let x = -30; x < 10; x++) for (let z = -38; z < 42; z++) {
      const e: P2[] = [[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]];
      if (!e.some(([a, b]) => zonas.some((q) => dentro(a, b, q.p))) || e.every(([a, b]) => dentro(a, b, plana))) continue;
      const v = e.map(([a, b]): V3 => [a, alturaTerreno(d, a, b) + (dentro(a, b, plana) ? 0.05 : 0.1), b]);
      m.quad(v[0], v[1], v[2], v[3], matiz('#a99a83', azar(Math.floor((x + 3.3) / 4.9) * 7 + Math.floor((z - 0.2) / 4.9)), 0.05), ARRIBA);
    }
  });
  const IGL = ACERA_IGLESIA.flat();
  // Juntas de corte de las losas, medidas en Street View: cada 4,9 m, una pasa por x = -3,3 y otra por z = 0,2.
  m.con(MAT.liso, () => {
    const libre = (a: number, b: number) => zonas.some((q) => dentro(a, b, q.p)) && !dentro(a, b, plana) && !dentro(a, b, ACERA.flat()) && !dentro(a, b, IGL);
    for (let k = -6; k < 9; k++) for (let t = -38; t < 42; t += 0.5) for (const eje of [0, 1]) {
      const f = eje ? 0.2 + k * 4.9 : -3.3 + k * 4.9, e = 0.006, q = (u: number, o: number): P2 => (eje ? [u, f + o] : [f + o, u]);
      if (![0, 0.25, 0.5].every((u) => libre(...q(t + u, 0)))) continue;
      const v = ([a, b]: P2): V3 => [a, alturaTerreno(d, a, b) + 0.106, b];
      m.quad(v(q(t, -e)), v(q(t + 0.5, -e)), v(q(t + 0.5, e)), v(q(t, e)), '#5d564c', ARRIBA);
    }
  });
  bordillo(m, [...ISLETA, ISLETA[0]], y, 0.2, -1, 0.15);
  for (const [x, z] of [[-9.25, -13.9], [-10, -7.35]] as P2[]) { farola(m, x, z, y(x, z)); segs.push([x - 0.1, z, x + 0.1, z], [x, z - 0.1, x, z + 0.1]); }
  const parterres: [P2, P2, P2, P2][] = [
    [[-5.35, -12.05], [-5.55, -8.15], [-3.85, -8.1], [-3.5, -12]], [[-10.8, -4], [-6.6, -3.9], [-6.75, -3.1], [-10.75, -3.1]],
    [[-13.05, -20.25], [-13.55, -17.4], [-12.65, -17.25], [-12.2, -20.15]], [[-13.95, -15.35], [-14.05, -10.4], [-13.1, -10.35], [-12.95, -15.25]]];
  for (const e of parterres) { arriate(m, y, e); e.forEach((a, k) => { const b = e[(k + 1) % 4]; segs.push([a[0], a[1], b[0], b[1]]); }); }
  // Banco: tablero de granito con el canto matado sobre dos dados de arenisca.
  const banco = (x: number, z: number, ux: number, uz: number) => {
    const g = y(x, z);
    m.con(MAT.piedra, () => { for (const s of [-0.5, 0.5]) prisma(m, x + ux * s, z + uz * s, ux, uz, 0.34, 0.36, g, g + 0.33, '#b89669'); });
    m.con(MAT.granito, () => { prisma(m, x, z, ux, uz, 1.96, 0.46, g + 0.345, g + 0.45, '#a9a18e'); prisma(m, x, z, ux, uz, 1.94, 0.44, g + 0.33, g + 0.462, '#aea692'); });
    segs.push([x - ux * 0.98, z - uz * 0.98, x + ux * 0.98, z + uz * 0.98]);
  };
  banco(-12.45, -12.75, -0.02, 1); banco(-8.25, -4.45, 1, 0.02); banco(-5.95, -9.6, 0.03, -1);
  papelera(m, -12.45, -9.7, y(-12.45, -9.7), 1, 0.1); papelera(m, -3.95, -13.85, y(-3.95, -13.85), 0.55, 0.83);
  arqueta(m, -4.6, -13.2, y(-4.6, -13.2) + 0.004, 0.5, 0.09, true); arqueta(m, -6, -18.35, y(-6, -18.35) + 0.004, 0.42, 0.4, true, 0.3);
  arqueta(m, -8.95, -13.2, y(-8.95, -13.2) + 0.004, 0.38, 0.09, false); arqueta(m, -9.6, -7.6, y(-9.6, -7.6) + 0.004, 0.42, 0.09, false); arqueta(m, -8.0, -20.5, y(-8, -20.5) + 0.004, 0.5, 0.09, false, 0.32);
  { // Registro redondo de la calzada, con su parche de cemento.
    const [x, z] = FI(8.7, 5.9), g = alturaTerreno(d, x, z) + 0.122;
    m.con(MAT.hormigon, () => pavimento(m, ([[-0.62, -0.6], [0.62, -0.6], [0.62, 0.6], [-0.62, 0.6]] as P2[]).map(([a, b]): P2 => [x + a * 0.8 - b * 0.6, z + a * 0.6 + b * 0.8]), (a, b) => alturaTerreno(d, a, b) + 0.109, '#b3a995', 0.4));
    m.con(MAT.metal, () => { cilindro(m, x, z, g, g + 0.01, 0.36, 0.36, '#6a5a4b', 24); cilindro(m, x, z, g, g + 0.013, 0.31, 0.31, '#4a3a30', 24); for (let i = -5; i <= 5; i++) { const l = Math.sqrt(0.085 - (i * 0.05) ** 2) * 2; prisma(m, x + i * 0.05, z, 0, 1, l, 0.02, g, g + 0.019, '#5a483c'); } });
  }
  fuente(m, -6.75, -18.65, y(-6.75, -18.65)); segs.push([-7.05, -18.65, -6.45, -18.65], [-6.75, -18.95, -6.75, -18.35]);
  ruinaEsquina(d, m, segs);
  // Alcorques de los dos árboles de la acera.
  for (const [x, z] of [[5.35, -17.3], [4.95, -4.4]] as P2[]) { const g = alturaTerreno(d, x, z) + 0.235; m.con(MAT.hormigon, () => prisma(m, x, z, 1, 0.09, 0.86, 0.86, g - 0.05, g + 0.012, '#8d877b')); m.con(MAT.tierra, () => prisma(m, x, z, 1, 0.09, 0.7, 0.7, g - 0.05, g + 0.016, '#5e4c3a')); }
  m.giro = 0;
  registrarSuelo(d, { x0: -14.2, x1: -2.9, z0: -21.8, z1: -2.8, dentro: (x, z) => dentro(x, z, plana), y: (x, z) => y(x, z) });
}
/** Recorta un polígono con otro convexo (Sutherland-Hodgman). */
function recorta(p: P2[], c: P2[]): P2[] {
  let area = 0; c.forEach((a, i) => { const b = c[(i + 1) % c.length]; area += a[0] * b[1] - b[0] * a[1]; });
  const s = Math.sign(area);
  return c.reduce((q: P2[], a, i) => {
    const b = c[(i + 1) % c.length], lado = (v: P2) => s * ((b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0])), r: P2[] = [];
    q.forEach((u, k) => { const w = q[(k + 1) % q.length], du = lado(u), dw = lado(w); if (du >= 0) r.push(u); if (du * dw < 0) { const t = du / (du - dw); r.push([u[0] + (w[0] - u[0]) * t, u[1] + (w[1] - u[1]) * t]); } });
    return r;
  }, p);
}
