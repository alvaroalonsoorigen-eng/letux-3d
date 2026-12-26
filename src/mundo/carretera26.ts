/** Avenida de la Virgen, calle Carretera y salida de Artal: aceras con bordillo y rigola, postes con su tendido y marcas viales.
 *  Qué hay: Street View de enero de 2025. Dónde: aérea del IGN (bordes del firme y sombras de los postes), con error de unos 25 cm. */
import type { PiezaFirme } from './aceras';
import { anotaCable } from './bordes';
import DIBUJO from './carretera26.json';
import { type Malla, MAT, type V3 } from './malla';
import { prisma } from './piezas';

type P2 = [number, number];
type Suelo = (x: number, z: number) => number;
type Seg = [number, number, number, number];
/** Van delante de las del Catastro: donde coinciden con el asfalto, manda la acera. */
export const ACERAS_CARRETERA = DIBUJO.aceras as unknown as PiezaFirme[];
const HORMIGON = '#a39d92', GRIS = '#9aa0a4', CABLE = '#1c1c1e', PINTURA = '#d5d2c8', ARRIBA: V3 = [0, 1, 0];

/** `puntas`: cabezas de los postes que ya pone viario.ts, para enlazar el tendido con ellos. */
export function mallaCarretera(suelo: Suelo, m: Malla, segs: Seg[], puntas: V3[]) {
  /** Poste de hormigón con brazo y luminaria hacia `a`. Devuelve la punta, para el tendido. */
  const poste = (x: number, z: number, a: P2, luz: boolean, h = 7.6): V3 => {
    const g = suelo(x, z), l = Math.hypot(a[0] - x, a[1] - z), u: P2 = [(a[0] - x) / l, (a[1] - z) / l], v: P2 = [-u[1], u[0]];
    m.con(MAT.hormigon, () => {
      const T: P2[] = [[-0.5, 0.15], [h * 0.5, 0.115], [h, 0.08]], f = (k: number, r: number, y: number): V3 => { const s = [-1, 1, 1, -1][k % 4] * r, t = [-1, -1, 1, 1][k % 4] * r; return [x + v[0] * s + u[0] * t, g + y, z + v[1] * s + u[1] * t]; };
      for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) { const [s, t] = [[0, -1], [1, 0], [0, 1], [-1, 0]][k]; m.quad(f(k, T[i][1], T[i][0]), f(k + 1, T[i][1], T[i][0]), f(k + 1, T[i + 1][1], T[i + 1][0]), f(k, T[i + 1][1], T[i + 1][0]), HORMIGON, [v[0] * s + u[0] * t, 0, v[1] * s + u[1] * t]); }
      m.quad(f(0, 0.08, h), f(1, 0.08, h), f(2, 0.08, h), f(3, 0.08, h), HORMIGON, ARRIBA);
    });
    const brazo = (t: number, largo: number, ancho: number, y0: number, y1: number, c: string) => prisma(m, x + u[0] * t, z + u[1] * t, ...u, largo, ancho, g + y0, g + y1, c), y = h - 1.1;
    if (luz) m.con(MAT.metal, () => { brazo(0.09, 0.09, 0.24, y - 0.05, y + 0.05, '#6d7478'); brazo(0.66, 1.1, 0.05, y - 0.02, y + 0.03, GRIS); brazo(1.4, 0.6, 0.24, y - 0.01, y + 0.07, '#4c5155'); brazo(1.4, 0.5, 0.18, y - 0.025, y - 0.012, '#f4efda'); });
    segs.push([x - 0.15, z, x + 0.15, z], [x, z - 0.15, x, z + 0.15]); return [x, g + h - 0.15, z];
  };
  const cable = (a: V3, b: V3, f: number) => {
    anotaCable(a, b, f); const g = 0.016, n = 14, L = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = (-(b[2] - a[2]) / L) * g, nz = ((b[0] - a[0]) / L) * g, p = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * f * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    m.con(MAT.plastico, () => { for (let k = 0; k < n; k++) { const q = p(k / n), r = p((k + 1) / n); for (const v of [-1, 1]) { m.quad([q[0], q[1] - g, q[2]], [r[0], r[1] - g, r[2]], [r[0], r[1] + g, r[2]], [q[0], q[1] + g, q[2]], CABLE, [v * nx, 0, v * nz]); m.quad([q[0] - nx, q[1], q[2] - nz], [q[0] + nx, q[1], q[2] + nz], [r[0] + nx, r[1], r[2] + nz], [r[0] - nx, r[1], r[2] - nz], CABLE, [0, v, 0]); } } });
  };
  /** Raya de pintura pegada al firme. */
  const raya = (a: P2, b: P2, w: number) => m.con(MAT.asfalto, () => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / 0.6)), v = (t: number, k: number): V3 => { const x = a[0] + ((b[0] - a[0]) * t) / n - ((b[1] - a[1]) / l) * k * w * 0.5, z = a[1] + ((b[1] - a[1]) * t) / n + ((b[0] - a[0]) / l) * k * w * 0.5; return [x, suelo(x, z) + 0.146, z]; }; for (let i = 0; i < n; i++) m.quad(v(i, -1), v(i + 1, -1), v(i + 1, 1), v(i, 1), PINTURA, ARRIBA); });
  for (const [a, b, c, e, w] of DIBUJO.rayas as number[][]) raya([a, b], [c, e], w);

  // Postes por su sombra; el segundo punto, hacia dónde mira la luminaria.
  for (const [x, z, a, b, luz] of DIBUJO.postes as number[][]) puntas.push(poste(x, z, [a, b], !!luz));
  // Postes de madera torcidos: pie y punta.
  for (const [x, z, a, b] of DIBUJO.madera as number[][]) {
    const g = suelo(x, z), h = 7.4, n = 8, aro = (k: number, j: number): V3 => { const t = k / 4, r = 0.13 - 0.05 * t, w = (j / n) * Math.PI * 2; return [x + (a - x) * t + Math.cos(w) * r, g + (k ? h * t : -0.5), z + (b - z) * t + Math.sin(w) * r]; };
    m.con(MAT.madera, () => { for (let k = 0; k < 4; k++) for (let j = 0; j < n; j++) { const w = ((j + 0.5) / n) * Math.PI * 2; m.quad(aro(k, j), aro(k, j + 1), aro(k + 1, j + 1), aro(k + 1, j), '#b3aca0', [Math.cos(w), 0, Math.sin(w)]); } for (let j = 1; j + 1 < n; j++) m.tri(aro(4, 0), aro(4, j), aro(4, j + 1), '#b3aca0', ARRIBA); });
    segs.push([x - 0.14, z, x + 0.14, z], [x, z - 0.14, x, z + 0.14]); puntas.push([a, g + h - 0.15, b]);
  }
  const punta = (x: number, z: number) => puntas.reduce((o, q) => (Math.hypot(q[0] - x, q[2] - z) < Math.hypot(o[0] - x, o[2] - z) ? q : o));
  for (const [a, b, c, e, f] of DIBUJO.cables as number[][]) cable(punta(a, b), punta(c, e), f);
}
