// Frontón y piscinas municipales. El frontón sigue Street View (enero de 2025); las piscinas, la foto aérea del IGN
// y lo que se ve desde la carretera: dentro del recinto no hay Street View.
import { Color } from 'three';
import { alturaTerreno, azar, dentro, registrarSuelo, type Datos } from '../datos';
import { Malla, MAT, matiz, type V3 } from './malla';
import { Pared } from './pared';
import { losa, poste, prisma, type Suelo } from './piezas';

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

function fronton(d: Datos, suelo: Suelo, m: Malla, segs: Segmento[]) {
  // u: de la calle al frontis; v: de la pared izquierda hacia fuera.
  const o: P2 = [227.1, -126.1], u: P2 = [0.8086, 0.5883], v: P2 = [-u[1], u[0]];
  const p = (s: number, t: number): P2 => [o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t];
  const FONDO = 18.4, ANCHO = 10.4;
  if (!d.zonas.some((z) => z.nombre === 'Cancha de Frontón')) return;
  const g = suelo(...p(9, 5)), centro = p(9, 5);
  const VERDE = '#3f6b3c', FRONTIS = '#2f6b35', ROJO = '#8e2f26', LINEA = '#e4e2d8';
  // Suelo de paños de hormigón, cada uno de su tono.
  const c = p(FONDO / 2, ANCHO / 2 + 0.6), TONOS = ['#a39482', '#9a8d7c', '#ada08e', '#978f84', '#a79a84'];
  m.con(MAT.hormigon, () => losa(m, suelo, c[0], c[1], u[0], u[1], FONDO, ANCHO + 1.2, 0.07, (i, j) => matiz(TONOS[Math.floor(azar(i * 7 + j * 3) * 5)], azar(i + j * 11), 0.05), 2.6));
  const raya = (s: number, t: number, largo: number, ancho: number) => { const q = p(s, t); losa(m, suelo, q[0], q[1], u[0], u[1], largo, ancho, 0.085, () => LINEA, 2); };
  raya(FONDO / 2, 8.6, FONDO, 0.08); raya(9.2, 4.4, 0.08, 8.4);

  // Pared izquierda: sube desde la calle hasta la altura del frontis.
  const A = pared(p(0, 0.02), p(FONDO, 0.02), centro), desde = Math.hypot(A.x - o[0], A.z - o[1]) > 3; // el origen puede quedar al revés
  const alto = (s: number) => { const k = desde ? A.L - s : s; return g + 5.2 + 3.1 * Math.max(0, Math.min(1, (k - 1.5) / (FONDO - 4))); };
  const N = 12;
  m.con(MAT.enfoscado, () => {
    for (let i = 0; i < N; i++) {
      const s0 = (A.L * i) / N, s1 = (A.L * (i + 1)) / N, col = matiz(VERDE, azar('fi' + i), 0.05);
      m.quad(A.en(s0, g - 0.8, 0.12), A.en(s1, g - 0.8, 0.12), A.en(s1, alto(s1), 0.12), A.en(s0, alto(s0), 0.12), col, [A.nx, 0, A.nz]);
      m.quad(A.en(s0, g - 0.8, -0.2), A.en(s1, g - 0.8, -0.2), A.en(s1, alto(s1), -0.2), A.en(s0, alto(s0), -0.2), '#a5937a', [-A.nx, 0, -A.nz]);
      m.quad(A.en(s0, alto(s0), -0.2), A.en(s1, alto(s1), -0.2), A.en(s1, alto(s1), 0.12), A.en(s0, alto(s0), 0.12), '#8d9083', ARRIBA);
    }
    for (const s of [0, A.L]) m.quad(A.en(s, g - 0.8, -0.2), A.en(s, g - 0.8, 0.12), A.en(s, alto(s), 0.12), A.en(s, alto(s), -0.2), VERDE, [A.ux * (s ? 1 : -1), 0, A.uz * (s ? 1 : -1)]);
  });
  for (let i = 1; i <= 7; i++) {
    const s = (A.L * i) / 8;
    A.plano(m, s - 0.035, s + 0.035, g + 0.1, alto(s) - 0.5, 0.127, LINEA);
    // Número de cuadro, contado desde el frontis.
    const q = SEG[desde ? i : 8 - i], x = s + 0.32, y = g + 1.8, f = (a: number, b: number, c: number, e: number) => A.plano(m, x - b, x - a, y + c, y + e, 0.127, LINEA);
    if (q[0]) f(-0.12, 0.12, 0.19, 0.24); if (q[1]) f(-0.12, 0.12, -0.025, 0.025); if (q[2]) f(-0.12, 0.12, -0.24, -0.19);
    if (q[3]) f(0.08, 0.12, 0, 0.24); if (q[4]) f(-0.12, -0.08, 0, 0.24); if (q[5]) f(0.08, 0.12, -0.24, 0); if (q[6]) f(-0.12, -0.08, -0.24, 0);
  }
  red(m, A, alto, 1.4, -0.04);

  // Frontis con chapa roja abajo.
  const F = pared(p(FONDO, 0), p(FONDO, ANCHO), centro), top = g + 8.3;
  m.con(MAT.enfoscado, () => {
    F.caja(m, 0, F.L, g + 0.7, top, -0.35, 0, FRONTIS);
    F.caja(m, 0, F.L, g - 1, g + 0.7, -0.35, 0.02, ROJO);
  });
  F.plano(m, 0, F.L, g + 0.7, g + 0.78, 0.024, LINEA);
  red(m, F, () => top, 1.4, -0.15);

  // Celosía de postes con malla a la derecha del frontis.
  const T = pared(p(FONDO, ANCHO), p(FONDO - 3.2, ANCHO), centro);
  red(m, T, () => g, 8.8, 0, 0.45);
  // Grada baja de dos escalones, verde, al lado abierto.
  for (const [k, h] of [[0, 0.4], [1, 0.8]] as P2[]) {
    const q = p(8.4, ANCHO + 1.6 + k * 0.7);
    m.con(MAT.hormigon, () => prisma(m, q[0], q[1], u[0], u[1], 12, 0.7, g - 0.6, g + h, k ? '#4a7548' : '#527d4f'));
  }
  const seg = (a: P2, b: P2) => segs.push([...a, ...b]);
  seg(p(0, 0.15), p(FONDO, 0.15)); seg(p(FONDO, 0), p(FONDO, ANCHO)); seg(p(FONDO + 0.35, 0), p(FONDO + 0.35, ANCHO)); seg(p(FONDO, ANCHO), p(FONDO - 3.2, ANCHO)); seg(p(2.4, ANCHO + 1.25), p(14.4, ANCHO + 1.25));
}

function vaso(m: Malla, r: P2[], y: number, segs: Segmento[], calles: number) {
  const c: P2 = [r.reduce((a, q) => a + q[0] / 4, 0), r.reduce((a, q) => a + q[1] / 4, 0)];
  const crece = (k: number): P2[] => r.map(([x, z]) => { const l = Math.hypot(x - c[0], z - c[1]); return [x + ((x - c[0]) / l) * k, z + ((z - c[1]) / l) * k]; });
  const f = crece(0.5), q3 = (q: P2, yy: number): V3 => [q[0], yy, q[1]];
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
  m.con(MAT.vidrio, () => { for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) m.quad(en(i / 6, j / 4, y - 0.08), en((i + 1) / 6, j / 4, y - 0.08), en((i + 1) / 6, (j + 1) / 4, y - 0.08), en(i / 6, (j + 1) / 4, y - 0.08), matiz('#5cb8d8', azar(i * 5 + j), 0.04), ARRIBA); });
  for (let k = 1; k <= calles; k++) { const b = k / (calles + 1); m.quad(en(0.06, b - 0.012, y - 0.074), en(0.94, b - 0.012, y - 0.074), en(0.94, b + 0.012, y - 0.074), en(0.06, b + 0.012, y - 0.074), '#3f8fb0', ARRIBA); }
}

function sombrilla(m: Malla, x: number, z: number, y: number, seg: Segmento[]) {
  m.con(MAT.metal, () => poste(m, x, z, y, y + 2.35, 0.05, '#e6e6e0'));
  m.con(MAT.tela, () => { for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, b = a + Math.PI / 4, q = (t: number): V3 => [x + Math.cos(t) * 1.25, y + 2.0, z + Math.sin(t) * 1.25]; m.tri(q(a), q(b), [x, y + 2.45, z], '#f0eee6', ARRIBA); } });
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
    m.con(MAT.piedra, () => {
      for (let i = 0; i < nA; i++) for (let j = 0; j < nB; j++) {
        const q = [en(i / nA, j / nB), en((i + 1) / nA, j / nB), en((i + 1) / nA, (j + 1) / nB), en(i / nA, (j + 1) / nB)];
        if (q.every(([x, z]) => dentro(x, z, rp))) continue;
        // Bajo el borde del vaso la baldosa queda por debajo del agua.
        const h = q.some(([x, z]) => dentro(x, z, rp)) ? y - 0.12 : y, v3 = q.map(([x, z]): V3 => [x, h, z]);
        m.quad(v3[0], v3[1], v3[2], v3[3], matiz((i + j) % 2 ? '#c99b7c' : '#d3ae8f', azar(i * 31 + j), 0.05), ARRIBA);
      }
      for (let k = 0; k < 4; k++) { const a = t[k], b = t[(k + 1) % 4]; m.quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], suelo(...b) - 0.4, b[1]], [a[0], suelo(...a) - 0.4, a[1]], '#b9ab98', [(a[0] + b[0] - t[0][0] - t[2][0]) / 2, 0, (a[1] + b[1] - t[0][1] - t[2][1]) / 2]); }
    });
    vaso(m, r, y, segs, n);
    const tp = t.flat();
    registrarSuelo(d, { x0: Math.min(...t.map((q) => q[0])), x1: Math.max(...t.map((q) => q[0])), z0: Math.min(...t.map((q) => q[1])), z1: Math.max(...t.map((q) => q[1])), dentro: (x, z) => dentro(x, z, tp), y: () => y });
    // Escalerilla de acero en el lado corto y ducha con su lavapiés en la esquina.
    m.con(MAT.metal, () => {
      const [a, b] = [r[0], r[1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      const cx = (r[0][0] + r[2][0]) / 2 - mx, cz = (r[0][1] + r[2][1]) / 2 - mz, l = Math.hypot(cx, cz), ix = cx / l, iz = cz / l;
      for (const o of [-0.25, 0.25]) {
        const x = mx + ux * o, z = mz + uz * o;
        poste(m, x - ix * 0.35, z - iz * 0.35, y, y + 0.85, 0.045, '#d3d8da'); poste(m, x + ix * 0.12, z + iz * 0.12, y - 0.2, y + 0.85, 0.045, '#d3d8da');
        prisma(m, x - ix * 0.12, z - iz * 0.12, ix, iz, 0.52, 0.045, y + 0.83, y + 0.875, '#d3d8da');
      }
    });
    const [dx, dz] = en(0.04, 0.08);
    m.con(MAT.piedra, () => prisma(m, dx, dz, 1, 0, 1.1, 1.1, y, y + 0.03, '#e2ddd0'));
    m.con(MAT.metal, () => { poste(m, dx, dz, y, y + 2.2, 0.06, '#cfd4d6'); prisma(m, dx + 0.15, dz, 1, 0, 0.36, 0.05, y + 2.16, y + 2.2, '#cfd4d6'); });
    segs.push([dx - 0.1, dz, dx + 0.1, dz], [dx, dz - 0.1, dx, dz + 0.1]);
  }
  for (const [x, z] of [[266, -391], [272, -392.5], [278, -393.5], [290, -379], [289, -375.5]] as P2[]) sombrilla(m, x, z, suelo(x, z), segs);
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
  fronton(d, suelo, m, segs);
  piscinas(d, (x, z) => alturaTerreno(d, x, z), m, segs);
  trasera17(d, suelo, m);
}
