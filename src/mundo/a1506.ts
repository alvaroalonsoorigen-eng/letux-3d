/** A-1506 a su paso por Letux y cruce con la avenida de Artal: barreras de seguridad, señales, farolas del paseo, isleta y pintura del cruce.
 *  Qué hay: Street View de enero de 2025. Dónde: aérea del IGN; las señales, por la perspectiva de la vista, con error de uno o dos metros. */
import type { PiezaFirme } from './aceras';
import DIBUJO from './a1506.json';
import { type Malla, MAT, type V3 } from './malla';
import { poste, prisma } from './piezas';

type P2 = [number, number];
type Suelo = (x: number, z: number) => number;
type Seg = [number, number, number, number];
export const FIRMES_A1506 = DIBUJO.firmes as unknown as PiezaFirme[];
/** Bordes que no lleva la carretera: donde se abre un acceso la línea es discontinua, y en el cruce va dibujada aparte. */
export const sinBorde = (x: number, z: number) => (x > 350 && x < 424 && z > -374 && z < -352) || (x > 26.5 && x < 53.5 && z > -272.2 && z < -264);
const CHAPA = '#cdd1d2', DORSO = '#a5a9ab', ROJO = '#c2262d', BLANCO = '#f2f1ec', NEGRO = '#22252a', AZUL = '#2358a5', PINTURA = '#dcd9cf', HORMIGON = '#aaa497', ARRIBA: V3 = [0, 1, 0];

export function mallaA1506(suelo: Suelo, m: Malla, segs: Seg[]) {
  const banda = (q: P2[], c: string) => { // cuadrilátero de pintura, partido para seguir el suelo
    const n = Math.max(1, Math.ceil(Math.max(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), Math.hypot(q[2][0] - q[3][0], q[2][1] - q[3][1])) / 0.8)), v = (a: P2, b: P2, t: number): V3 => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return [x, suelo(x, z) + 0.147, z]; };
    m.con(MAT.asfalto, () => { for (let i = 0; i < n; i++) m.quad(v(q[0], q[1], i / n), v(q[0], q[1], (i + 1) / n), v(q[3], q[2], (i + 1) / n), v(q[3], q[2], i / n), c, ARRIBA); });
  };
  const raya = (a: P2, b: P2, w: number) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * w * 0.5, nz = ((b[0] - a[0]) / l) * w * 0.5; banda([[a[0] - nx, a[1] - nz], [b[0] - nx, b[1] - nz], [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz]], PINTURA); };
  for (const [a, b, c, e, w] of DIBUJO.rayas as number[][]) raya([a, b], [c, e], w);
  for (const q of DIBUJO.manchas as number[][]) banda([[q[0], q[1]], [q[2], q[3]], [q[4], q[5]], [q[6], q[7]]], PINTURA);

  // Barrera de doble onda sobre postes; el trazo va con la calzada a la izquierda de su avance.
  const ONDA: P2[] = [[0, 0.44], [0.075, 0.5], [0.075, 0.55], [0.02, 0.6], [0.075, 0.65], [0.075, 0.7], [0, 0.76]];
  for (const t of DIBUJO.barreras as number[][]) {
    const p: P2[] = []; for (let k = 0; k < t.length; k += 2) p.push([t[k], t[k + 1]]);
    const n = p.map((_, k): P2 => { const a = p[Math.max(0, k - 1)], b = p[Math.min(p.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    const e = (k: number, [f, y]: P2): V3 => { const baja = k === 0 || k === p.length - 1 ? 0.36 : 0; return [p[k][0] + n[k][0] * f, suelo(...p[k]) + 0.16 + y - baja, p[k][1] + n[k][1] * f]; };
    m.con(MAT.metal, () => {
      for (let k = 0; k + 1 < p.length; k++) { for (let i = 0; i + 1 < ONDA.length; i++) { const dy = ONDA[i + 1][1] - ONDA[i][1], df = ONDA[i + 1][0] - ONDA[i][0], l = Math.hypot(dy, df), no: V3 = [(n[k][0] * dy) / l, -df / l, (n[k][1] * dy) / l]; const q = [e(k, ONDA[i]), e(k + 1, ONDA[i]), e(k + 1, ONDA[i + 1]), e(k, ONDA[i + 1])]; m.quad(q[0], q[1], q[2], q[3], CHAPA, no); m.quad(q[1], q[0], q[3], q[2], DORSO, [-no[0], -no[1], -no[2]]); }
        segs.push([...p[k], ...p[k + 1]]); }
      for (let k = 0; k < p.length; k++) { const y = suelo(...p[k]), x = p[k][0] - n[k][0] * 0.09, z = p[k][1] - n[k][1] * 0.09; prisma(m, x, z, ...n[k], 0.17, 0.08, y - 0.4, y + (k === 0 || k === p.length - 1 ? 0.5 : 0.86), '#b9bdbe'); }
    });
  }
  // Dados de hormigón donde la barrera se interrumpe.
  m.con(MAT.hormigon, () => { for (const [x, z, u, v] of DIBUJO.dados as number[][]) { const g = suelo(x, z); prisma(m, x, z, u, v, 1.1, 0.75, g - 0.4, g + 1.05, HORMIGON); prisma(m, x, z, u, v, 1.24, 0.89, g + 1.05, g + 1.15, '#b7b1a4'); segs.push([x - u * 0.55, z - v * 0.55, x + u * 0.55, z + v * 0.55]); } });

  // Señales: placa plana con su dorso gris. `h` es el centro de la placa sobre el suelo.
  type Placa = (cara: (q: P2[], c: string, d: number) => void) => void;
  const senal = (x: number, z: number, a: P2, h: number, dorso: P2[], pinta: Placa, pies: number[] = [0]) => {
    const l = Math.hypot(a[0] - x, a[1] - z), n: P2 = [(a[0] - x) / l, (a[1] - z) / l], u: P2 = [n[1], -n[0]], g = suelo(x, z), en = ([s, y]: P2, d: number): V3 => [x + u[0] * s + n[0] * d, g + h + y, z + u[1] * s + n[1] * d];
    const cara = (q: P2[], c: string, d: number, no: V3 = [n[0], 0, n[1]]) => { for (let k = 1; k + 1 < q.length; k++) m.tri(en(q[0], d), en(q[k], d), en(q[k + 1], d), c, no); };
    m.con(MAT.metal, () => { for (const s of pies) { const [X, , Z] = en([s, 0], -0.04); poste(m, X, Z, g - 0.3, g + h + Math.max(...dorso.map((q) => q[1])) - 0.03, 0.06, '#9aa0a4'); segs.push([X - 0.08, Z, X + 0.08, Z], [X, Z - 0.08, X, Z + 0.08]); } cara([...dorso].reverse(), DORSO, 0.005, [-n[0], 0, -n[1]]); });
    m.con(MAT.plastico, () => pinta((q, c, d) => cara(q, c, 0.02 + d * 0.005)));
  };
  const rect = (a: number, b: number, y0 = -b, y1 = b): P2[] => [[-a, y0], [a, y0], [a, y1], [-a, y1]], tri = (a: number, s = 1): P2[] => { const q: P2[] = [[-a, -a * 0.58 * s], [a, -a * 0.58 * s], [0, a * 1.15 * s]]; return s < 0 ? q.reverse() : q; }, poli = (r: number, n: number, f = 0): P2[] => Array.from({ length: n }, (_, k) => [Math.cos(f + (k / n) * 6.2832) * r, Math.sin(f + (k / n) * 6.2832) * r]);
  const TIPOS: Record<string, [number, P2[], Placa, number[]?]> = {
    stop: [2.1, poli(0.42, 8, 0.3927), (c) => { c(poli(0.42, 8, 0.3927), BLANCO, 0); c(poli(0.39, 8, 0.3927), ROJO, 1); c(rect(0.27, 0.07), BLANCO, 2); }],
    ceda: [2.1, tri(0.45, -1), (c) => { c(tri(0.45, -1), ROJO, 0); c(tri(0.3, -1), BLANCO, 1); }],
    prioridad: [2.0, tri(0.45), (c) => { c(tri(0.45), ROJO, 0); c(tri(0.32), BLANCO, 1); c([[-0.035, -0.15], [0.035, -0.15], [0.035, 0.08], [-0.035, 0.08]], NEGRO, 2); c([[-0.08, 0.08], [0.08, 0.08], [0, 0.22]], NEGRO, 2); c([[-0.15, -0.06], [0.15, -0.06], [0.15, -0.02], [-0.15, -0.02]], NEGRO, 2); }],
    peligro: [2.0, tri(0.45), (c) => { c(tri(0.45), ROJO, 0); c(tri(0.32), BLANCO, 1); }],
    doble: [2.0, tri(0.45), (c) => { c(tri(0.45), ROJO, 0); c(tri(0.32), BLANCO, 1); c(poli(0.3, 20).map(([x, y]): P2 => [x, y - 0.62]), ROJO, 0); c(poli(0.3, 20).map(([x, y]): P2 => [x, y - 0.62]).reverse(), DORSO, -2); c(poli(0.24, 20).map(([x, y]): P2 => [x, y - 0.62]), BLANCO, 1); }],
    azul: [1.45, rect(0.6, 0.2), (c) => { c(rect(0.6, 0.2), BLANCO, 0); c(rect(0.57, 0.17), AZUL, 1); }, [-0.3, 0.3]],
    redonda: [1.9, poli(0.3, 20), (c) => { c(poli(0.3, 20), BLANCO, 0); c(poli(0.28, 20), AZUL, 1); }],
    panel2: [1.5, rect(0.6, 0.35), (c) => { c(rect(0.6, 0.35, 0.02, 0.35), BLANCO, 0); c(rect(0.6, 0.35, -0.35, -0.02), BLANCO, 0); }, [-0.4, 0.4]],
    panel: [1.4, rect(0.45, 0.15), (c) => c(rect(0.45, 0.15), BLANCO, 0)],
    cartel: [2.3, rect(0.95, 0.75), (c) => c(rect(0.95, 0.75), BLANCO, 0), [-0.6, 0.6]],
    amarilla: [1.17, rect(0.45, 0.375), (c) => { c(rect(0.45, 0.375), NEGRO, 0); c(rect(0.43, 0.355), '#e8c21c', 1); c(poli(0.13, 14).map(([x, y]): P2 => [x - 0.2, y - 0.03]), NEGRO, 2); c(tri(0.15).map(([x, y]): P2 => [x + 0.2, y - 0.05]), NEGRO, 2); }, [-0.2, 0.2]],
  };
  for (const { t, x, z, a } of DIBUJO.senales as { t: string; x: number; z: number; a: number[] }[]) { const [h, d, p, k] = TIPOS[t]; senal(x, z, a as P2, h, d, p, k); }

  // Farolas de brazo del paseo del sur.
  for (const [x, z, u, v] of DIBUJO.farolas as number[][]) { const g = suelo(x, z); m.con(MAT.metal, () => { poste(m, x, z, g - 0.3, g + 7.4, 0.12, '#8c9296'); prisma(m, x + u * 0.5, z + v * 0.5, u, v, 1.1, 0.06, g + 7.32, g + 7.38, '#8c9296'); prisma(m, x + u * 1.2, z + v * 1.2, u, v, 0.6, 0.24, g + 7.29, g + 7.4, '#4a4e52'); }); segs.push([x - 0.1, z, x + 0.1, z], [x, z - 0.1, x, z + 0.1]); }
}
