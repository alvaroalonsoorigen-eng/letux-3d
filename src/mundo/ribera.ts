/** Paseo de la ribera, a la entrada por la A-2307: bancos, panel y valla de rollizos, y la del arranque de La Muela. Al final, dos piezas sueltas de fachada.
 *  Street View (enero de 2025); sitio con error de 1 a 2 m y alturas a ojo. */
import { type Malla, MAT, type V3 } from './malla';
import { poste, prisma } from './piezas';

type P2 = [number, number];
type Suelo = (x: number, z: number) => number;
const TRONCO = '#8a6a48', GRIS = '#8d9396', NEGRO = '#2b2c2e';

export function mallaRibera(suelo: Suelo, m: Malla, segs: [number, number, number, number][]) {
  const cilindro = (a: V3, b: V3, r: number, c: string) => {
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / l, nz = (b[0] - a[0]) / l, n = 6, q = (p: V3, t: number): V3 => [p[0] + nx * Math.cos(t) * r, p[1] + Math.sin(t) * r, p[2] + nz * Math.cos(t) * r];
    for (let i = 0; i < n; i++) { const s = (i * 2 * Math.PI) / n, t = ((i + 1) * 2 * Math.PI) / n, w = (s + t) / 2; m.quad(q(a, s), q(b, s), q(b, t), q(a, t), c, [nx * Math.cos(w), Math.sin(w), nz * Math.cos(w)]); }
  };
  /** Valla de rollizos: postes cada dos metros y dos travesaños. */
  const valla = (l: P2[]) => { for (let k = 0; k + 1 < l.length; k++) {
    const a = l[k], b = l[k + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)), p = (i: number): P2 => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n];
    m.con(MAT.madera, () => {
      for (let i = k ? 1 : 0; i <= n; i++) { const [x, z] = p(i), g = suelo(x, z); poste(m, x, z, g - 0.4, g + 1.0, 0.13, TRONCO); }
      for (let i = 0; i < n; i++) for (const h of [0.45, 0.88]) { const [x, z] = p(i), [X, Z] = p(i + 1); cilindro([x, suelo(x, z) + h, z], [X, suelo(X, Z) + h, Z], 0.05, '#967452'); }
    }); segs.push([a[0], a[1], b[0], b[1]]);
  } };
  valla([[-19.7, -203.2], [-21.3, -208.6], [-22.7, -213.6], [-23.5, -217.4]]); valla([[-13.4, -168.6], [-15.3, -172.4], [-17.2, -176]]);

  // Bancos de tablas mirando a la carretera.
  const U: P2 = [-0.243, -0.97], N: P2 = [0.97, -0.243], en = (x: number, z: number, s: number, d: number): P2 => [x + U[0] * s + N[0] * d, z + U[1] * s + N[1] * d];
  for (const [x, z] of [[-18.2, -206.6], [-19.4, -209.8], [-21.1, -214.1]] as P2[]) {
    const g = suelo(x, z) + 0.02, tabla = (s: number, d: number, largo: number, ancho: number, h0: number, h1: number, c: string) => { const [a, b] = en(x, z, s, d); prisma(m, a, b, U[0], U[1], largo, ancho, g + h0, g + h1, c); };
    m.con(MAT.madera, () => { for (const d of [0.05, 0.2, 0.35]) tabla(0, d, 1.8, 0.12, 0.42, 0.46, '#7a5a3c'); for (const h of [0.58, 0.75]) tabla(0, -0.08, 1.8, 0.04, h, h + 0.11, '#7a5a3c'); });
    m.con(MAT.metal, () => { for (const s of [-0.65, 0.65]) { tabla(s, 0.31, 0.06, 0.06, -0.1, 0.42, NEGRO); tabla(s, -0.04, 0.06, 0.05, -0.1, 0.86, NEGRO); } });
    const a = en(x, z, -0.9, 0.15), b = en(x, z, 0.9, 0.15); segs.push([a[0], a[1], b[0], b[1]]);
  }
  // Panel sobre dos postes: lo que pone no se lee y va en blanco.
  { const x = -21.5, z = -217.8, g = suelo(x, z); m.con(MAT.madera, () => { for (const s of [-0.5, 0.5]) { const [a, b] = en(x, z, s, 0); poste(m, a, b, g - 0.3, g + 1.85, 0.09, TRONCO); } });
    m.con(MAT.plastico, () => { for (const k of [1, -1]) { const q = (s: number, h: number): V3 => { const [a, b] = en(x, z, s, 0.06 * k); return [a, g + h, b]; }; m.quad(q(-0.55, 0.95), q(0.55, 0.95), q(0.55, 1.75), q(-0.55, 1.75), k > 0 ? '#dfe0da' : GRIS, [N[0] * k, 0, N[1] * k]); } });
    const a = en(x, z, -0.55, 0), b = en(x, z, 0.55, 0); segs.push([a[0], a[1], b[0], b[1]]); }

  // Aire acondicionado del hastial de Diseminados 24 y altavoz de la esquina de Fueros 1.
  { const x = 243.18, z = 309.8, g = suelo(x, z); m.con(MAT.plastico, () => prisma(m, x + 0.17, z + 0.06, -0.329, 0.944, 0.85, 0.3, g + 5.0, g + 5.55, '#e2e2dc')); m.con(MAT.metal, () => prisma(m, x + 0.32, z + 0.11, -0.329, 0.944, 0.42, 0.02, g + 5.07, g + 5.48, '#6f7577')); }
  { const x = 110.92, z = 18.6, g = suelo(x, z); m.con(MAT.metal, () => { prisma(m, x, z, 0.55, 0.83, 0.05, 0.36, g + 4.98, g + 5.03, GRIS); prisma(m, x + 0.12, z - 0.12, 0.7, -0.7, 0.24, 0.3, g + 4.9, g + 5.18, '#a9acab'); prisma(m, x + 0.24, z - 0.24, 0.7, -0.7, 0.08, 0.42, g + 4.84, g + 5.24, '#b9bcba'); }); }
}
