// Pasos sobre el río: pasarela de madera del camino del Cementerio (vista en Street View, enero de 2025) y puente del camino del sur (existe en OpenStreetMap; su forma es estimada).
import { alturaTerreno, registrarSuelo, type Datos } from '../datos';
import { Malla, MAT, matiz, type V3 } from './malla';

type P2 = [number, number];
export type Puente = { a: P2; b: P2; ancho: number; alza: number; madera: boolean };
export const PUENTES: Puente[] = [
  { a: [-101.5, 16.2], b: [-87.3, 13], ancho: 1.7, alza: 0.38, madera: true },
  { a: [-74.2, 254.8], b: [-82.2, 270.7], ancho: 3.8, alza: 0.55, madera: false },
  { a: [-351, 418], b: [-360, 408], ancho: 3.6, alza: 0.5, madera: false },
];
const medida = (q: Puente) => { const L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), u: P2 = [(q.b[0] - q.a[0]) / L, (q.b[1] - q.a[1]) / L]; return { L, u }; };
/** Tablero recto entre las dos orillas, con una rampa corta en cada punta. */
function cotaDe(d: Datos, q: Puente) {
  const { L } = medida(q), y0 = alturaTerreno(d, ...q.a), y1 = alturaTerreno(d, ...q.b);
  return (s: number) => y0 + ((y1 - y0) * s) / L + q.alza * Math.max(0.12, Math.min(1, s / 2.2, (L - s) / 2.2));
}
export const enPuente = (x: number, z: number, sobra = 0) => PUENTES.some((q) => { const { L, u } = medida(q), dx = x - q.a[0], dz = z - q.a[1], s = dx * u[0] + dz * u[1]; return s > -sobra && s < L + sobra && Math.abs(-dx * u[1] + dz * u[0]) < q.ancho / 2 + sobra; });

export function registrarPuentes(d: Datos) {
  if (d.origen.lat !== 41.2551) return;
  for (const q of PUENTES) {
    const { L, u } = medida(q), y = cotaDe(d, q), r = q.ancho / 2 + 0.2, xs = [q.a[0], q.b[0]], zs = [q.a[1], q.b[1]], s = (x: number, z: number) => (x - q.a[0]) * u[0] + (z - q.a[1]) * u[1];
    registrarSuelo(d, { x0: Math.min(...xs) - r, x1: Math.max(...xs) + r, z0: Math.min(...zs) - r, z1: Math.max(...zs) + r, dentro: (x, z) => { const v = s(x, z); return v >= 0 && v <= L && Math.abs(-(x - q.a[0]) * u[1] + (z - q.a[1]) * u[0]) <= q.ancho / 2; }, y: (x, z) => y(s(x, z)) });
  }
}

export function mallaPuentes(d: Datos, m: Malla) {
  if (d.origen.lat !== 41.2551) return;
  for (const q of PUENTES) {
    const { L, u } = medida(q), y = cotaDe(d, q), n: P2 = [-u[1], u[0]], w = q.ancho / 2;
    const p = (s: number, t: number, h: number): V3 => [q.a[0] + u[0] * s + n[0] * t, y(Math.max(0, Math.min(L, s))) + h, q.a[1] + u[1] * s + n[1] * t];
    const losa = (s0: number, s1: number, t0: number, t1: number, h0: number, h1: number, c: string) => {
      m.quad(p(s0, t0, h1), p(s0, t1, h1), p(s1, t1, h1), p(s1, t0, h1), c, [0, 1, 0]);
      m.quad(p(s0, t0, h0), p(s1, t0, h0), p(s1, t0, h1), p(s0, t0, h1), c, [-n[0], 0, -n[1]]); m.quad(p(s0, t1, h0), p(s1, t1, h0), p(s1, t1, h1), p(s0, t1, h1), c, [n[0], 0, n[1]]);
      m.quad(p(s0, t0, h0), p(s0, t1, h0), p(s0, t1, h1), p(s0, t0, h1), c, [-u[0], 0, -u[1]]); m.quad(p(s1, t0, h0), p(s1, t1, h0), p(s1, t1, h1), p(s1, t0, h1), c, [u[0], 0, u[1]]);
    };
    if (q.madera) m.con(MAT.madera, () => {
      for (let s = 0, k = 0; s < L - 0.05; s += 0.15, k++) losa(s, Math.min(L, s + 0.138), -w, w, -0.05, 0.004, '#' + matiz('#8d7f6c', ((k * 37) % 19) / 19, 0.16).getHexString());
      for (const t of [-w + 0.12, w - 0.24]) losa(0, L, t, t + 0.12, -1.3, -0.05, '#6d6152');
    });
    else m.con(MAT.hormigon, () => { for (let k = 0; k < 8; k++) losa((L * k) / 8, (L * (k + 1)) / 8, -w, w, -1.6, 0.01, '#a39c8e'); for (const t of [-w, w - 0.25]) for (let k = 0; k < 8; k++) losa((L * k) / 8, (L * (k + 1)) / 8, t, t + 0.25, 0, 0.22, '#aaa396'); });
  }
}
