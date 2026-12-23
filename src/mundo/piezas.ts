import { Color } from 'three';
import { azar, caja, dentro, type Edificio } from '../datos';
import { Malla, matiz, type V3 } from './malla';

export type Suelo = (x: number, z: number) => number;
const ARRIBA: V3 = [0, 1, 0];

export function prisma(m: Malla, cx: number, cz: number, ux: number, uz: number, largo: number, ancho: number, y0: number, y1: number, c: Color | string) {
  const vx = -uz, vz = ux, a = largo / 2, b = ancho / 2;
  const p = (s: number, t: number, y: number): V3 => [cx + ux * s + vx * t, y, cz + uz * s + vz * t];
  const esq: [number, number][] = [[-a, -b], [a, -b], [a, b], [-a, b]];
  for (let k = 0; k < 4; k++) {
    const [s0, t0] = esq[k], [s1, t1] = esq[(k + 1) % 4];
    const mx = (s0 + s1) / 2, mt = (t0 + t1) / 2;
    m.quad(p(s0, t0, y0), p(s1, t1, y0), p(s1, t1, y1), p(s0, t0, y1), c, [ux * mx + vx * mt, 0, uz * mx + vz * mt]);
  }
  m.quad(p(-a, -b, y1), p(a, -b, y1), p(a, b, y1), p(-a, b, y1), c, ARRIBA);
  m.quad(p(-a, -b, y0), p(a, -b, y0), p(a, b, y0), p(-a, b, y0), c, [0, -1, 0]);
}

export const poste = (m: Malla, x: number, z: number, y0: number, y1: number, g: number, c: Color | string) => prisma(m, x, z, 1, 0, g, g, y0, y1, c);

export function losa(m: Malla, suelo: Suelo, cx: number, cz: number, ux: number, uz: number, largo: number, ancho: number, sobre: number, color: (i: number, j: number) => Color | string, paso = 4, yFijo?: number) {
  const vx = -uz, vz = ux, ni = Math.max(1, Math.ceil(largo / paso)), nj = Math.max(1, Math.ceil(ancho / paso));
  const p = (i: number, j: number): V3 => {
    const s = -largo / 2 + (largo * i) / ni, t = -ancho / 2 + (ancho * j) / nj;
    const x = cx + ux * s + vx * t, z = cz + uz * s + vz * t;
    return [x, (yFijo ?? suelo(x, z)) + sobre, z];
  };
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) m.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), color(i, j), ARRIBA);
}

/** Hojas sueltas cruzadas sobre un volumen: dan silueta de planta donde antes se veía una bola. */
export function hojas(m: Malla, n: number, sem: number, tam: number, tonos: string[], en: (a: number, b: number) => { p: V3; n: V3 }) {
  for (let i = 0; i < n; i++) {
    const r = (k: number) => azar(sem + i * 7.13 + k * 3.7), { p, n: nn } = en(r(1), r(2)), g = r(3) * 6.283, t = tam * (0.6 + r(4) * 0.8);
    // Base tangente a la superficie, algo levantada.
    const h = Math.hypot(nn[0], nn[2]) || 1, u: V3 = [-nn[2] / h, 0, nn[0] / h], v: V3 = [nn[1] * u[2] - nn[2] * u[1], nn[2] * u[0] - nn[0] * u[2], nn[0] * u[1] - nn[1] * u[0]];
    const c = Math.cos(g), s = Math.sin(g), l = 0.35 + r(5) * 0.5;
    const A = [0, 1, 2].map((k) => (u[k] * c + v[k] * s) * t + nn[k] * t * l) as V3, B = [0, 1, 2].map((k) => (v[k] * c - u[k] * s) * t * 0.36) as V3;
    const q = (a: number, b: number): V3 => [p[0] + A[0] * a + B[0] * b, p[1] + A[1] * a + B[1] * b, p[2] + A[2] * a + B[2] * b];
    m.quad(q(0, 0), q(0.5, 1), q(1, 0), q(0.5, -1), matiz(tonos[Math.floor(r(6) * tonos.length)], r(7), 0.14), nn);
  }
}

/** Arbusto redondo: corazón oscuro y una capa de hojas. */
export function arbusto(m: Malla, x: number, y: number, z: number, r: number, tonos: string[], densidad = 1) {
  bola(m, x, y, z, r * 0.86, tonos[0]);
  hojas(m, Math.round(260 * r * r * 4 * densidad), x * 13.1 + z * 7.7 + y, 0.11, tonos, (a, b) => {
    const t = a * 6.283, s = b * 1.8 - 0.8, k = Math.sqrt(Math.max(0, 1 - s * s)), n: V3 = [Math.cos(t) * k, s, Math.sin(t) * k];
    return { p: [x + n[0] * r * 0.84, y + n[1] * r * 0.84, z + n[2] * r * 0.84], n };
  });
}

export function bola(m: Malla, x: number, y: number, z: number, r: number, c: string) {
  const n = 6, k = 4;
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, b0 = -Math.PI / 2 + (j / k) * Math.PI, b1 = -Math.PI / 2 + ((j + 1) / k) * Math.PI;
    const p = (a: number, b: number): V3 => [x + Math.cos(a) * Math.cos(b) * r, y + Math.sin(b) * r, z + Math.sin(a) * Math.cos(b) * r];
    const col = matiz(c, azar(i * 5 + j + x), 0.08);
    const nrm: V3 = [Math.cos((a0 + a1) / 2) * Math.cos((b0 + b1) / 2), Math.sin((b0 + b1) / 2), Math.sin((a0 + a1) / 2) * Math.cos((b0 + b1) / 2)];
    m.quad(p(a0, b0), p(a1, b0), p(a1, b1), p(a0, b1), col, nrm);
  }
}

export function enEdificio(eds: Edificio[], x: number, z: number) {
  return eds.some((e) => { const b = caja(e.p); return x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && dentro(x, z, e.p); });
}
