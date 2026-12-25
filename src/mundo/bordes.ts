/** Bordes naturales de los suelos y registro de cables. Común a todos los pueblos. */
import { azar } from '../datos';
import RELLENOS from './rellenos.json';
import { MAT, matiz, type Malla, type V3 } from './malla';

type Suelo = (x: number, z: number) => number;
type P2 = [number, number];

/** Cables tendidos entre dos apoyos: `scripts/revisar.mjs` comprueba que cada extremo llega a una pared o a un poste. */
export const CABLES: { a: V3; b: V3; flecha: number }[] = [];
export const anotaCable = (a: V3, b: V3, flecha: number) => { CABLES.push({ a, b, flecha }); };

/** Rellenos al pie de las fachadas (scripts/pie_firmes.py): ahí el borde del firme no baja al terreno. */
const LLENO = (RELLENOS as { p: number[] }[]).map(({ p }) => { const x = p.filter((_, k) => !(k % 2)), z = p.filter((_, k) => k % 2); return { x, z, c: [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)] }; });
export const enRelleno = (X: number, Z: number) => LLENO.some(({ x, z, c }) => { if (X < c[0] || X > c[1] || Z < c[2] || Z > c[3]) return false; let s = false; for (let i = 0, j = x.length - 1; i < x.length; j = i++) if (z[i] > Z !== z[j] > Z && X < ((x[j] - x[i]) * (Z - z[i])) / (z[j] - z[i]) + x[i]) s = !s; return s; });

/** Remate de un firme: canto gastado y arcén de tierra que baja hasta meterse en el terreno.
 *  `arriba` es el borde del firme ya colocado; `fuera(k)`, hacia dónde cae; `salta(x, z)`, dónde no hace falta. */
export function faldon(m: Malla, arriba: V3[], fuera: (k: number) => P2, suelo: Suelo, color: string, mat: number, sem = 0, salta?: (x: number, z: number) => boolean, tierra: string | ((x: number, z: number) => string) = '#80766a') {
  const f = arriba.map((p, k) => {
    const [nx, nz] = fuera(k), r = azar(sem * 13 + k * 7), a = 0.05 + 0.07 * r, w = 0.5 + 0.4 * azar(sem * 5 + k * 3) + Math.min(0.8, Math.max(0, p[1] - suelo(p[0], p[2]) - 0.14) * 2.5), x = p[0] + nx * w, z = p[2] + nz * w, s = suelo(x, z);
    return { p, me: [p[0] + nx * a, p[1] - 0.025, p[2] + nz * a] as V3, pie: [x, Math.min(p[1] - 0.03, s - 0.03), z] as V3, no: p[1] - s > 0.9 || !!salta?.(x, z), lleno: enRelleno(p[0] + nx * 0.16, p[2] + nz * 0.16) };
  });
  for (let k = 0; k + 1 < f.length; k++) {
    const a = f[k], b = f[k + 1]; if (a.no && b.no) continue;
    m.con(mat, () => m.quad(a.p, b.p, b.me, a.me, matiz(color, azar(sem + k), 0.1), [0, 1, 0]));
    if (a.lleno && b.lleno) continue; // el hueco hasta la pared ya lleva su relleno
    m.con(MAT.tierra, () => m.quad(a.me, b.me, b.pie, a.pie, typeof tierra === 'string' ? matiz(tierra, azar(sem * 3 + k), 0.12) : tierra(a.pie[0], a.pie[2]), [0, 1, 0]));
  }
}

/** El mismo remate para un suelo de contorno cerrado, colocado `sobre` metros por encima del terreno. */
export function faldonCerrado(m: Malla, r: P2[], suelo: Suelo, sobre: number, color: string, mat: number, recto = false, salta?: (x: number, z: number) => boolean, hueco = false) {
  let area = 0; r.forEach((a, k) => { const b = r[(k + 1) % r.length]; area += a[0] * b[1] - b[0] * a[1]; });
  const s = area > 0 !== hueco ? 1 : -1, l: V3[] = [], n: P2[] = [];
  r.forEach((a, k) => { const b = r[(k + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) return; const c = Math.max(1, Math.round(L / 1.2)), w = r[(k + r.length - 1) % r.length], M = Math.hypot(a[0] - w[0], a[1] - w[1]) || 1; for (let i = 0; i < c; i++) { const x = a[0] + ((b[0] - a[0]) * i) / c, z = a[1] + ((b[1] - a[1]) * i) / c; l.push([x, suelo(x, z) + sobre, z]); 
    // En la esquina, la normal es la media de los dos lados: el arcén gira seguido, sin abrirse ni montarse.
    let nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; if (!i && !recto) { const u = nx + (a[1] - w[1]) / M, v = nz - (a[0] - w[0]) / M, q = Math.hypot(u, v); if (q > 0.35) { nx = u / q; nz = v / q; } } n.push([nx * s, nz * s]); } });
  l.push(l[0]); n.push(n[0]);
  if (!recto) { faldon(m, l, (k) => n[k], suelo, color, mat, Math.round(r[0][0] * 3), salta); return; }
  // Canto de obra: baja en vertical hasta enterrarse, para que la acera sea un cuerpo macizo.
  m.con(MAT.hormigon, () => { for (let k = 0; k + 1 < l.length; k++) { const a = l[k], b = l[k + 1]; m.quad(a, b, [b[0], b[1] - sobre - 0.2, b[2]], [a[0], a[1] - sobre - 0.2, a[2]], matiz(color, 0.2, 0.2), [n[k][0], 0, n[k][1]]); } });
}
