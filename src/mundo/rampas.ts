/** Rampas de garaje que bajan de la calle a un semisótano: abren el terreno y el firme solo dentro de su rectángulo y dejan el suelo pisable abajo.
 *  La obra (muros, pavimento, portón) la levanta casas/fuera.ts, que apunta aquí cada rampa; cocina.ts recorta y registra. */
import { BufferAttribute, BufferGeometry } from 'three';
import { registrarSuelo, type Datos } from '../datos';

/** Esquina en la fachada, dirección a lo largo de ella (u, hasta `ancho`) y hacia la calle (n, hasta `fondo`). `y` es la cota pisable. */
export type Rampa = { x: number; z: number; ux: number; uz: number; nx: number; nz: number; ancho: number; fondo: number; y: (u: number, d: number) => number };
export const RAMPAS: Rampa[] = [];
/** Lo que se quita por dentro de la pared, para que no asome un filo de tierra bajo el portón. */
const METE = 0.1;
const local = (r: Rampa, x: number, z: number): [number, number] => [(x - r.x) * r.ux + (z - r.z) * r.uz, (x - r.x) * r.nx + (z - r.z) * r.nz];

/** Quita de una malla lo que cae dentro de las rampas; los triángulos del borde se parten justo en él. */
export function recorta(g: BufferGeometry): BufferGeometry {
  if (!RAMPAS.length) return g;
  const nombres = ['position', 'normal', 'color', 'aspecto'], at = nombres.map((n) => g.attributes[n] as BufferAttribute), tam = at.map((a) => a.itemSize);
  type V = number[];
  const n = at[0].count, sale: V[] = [], entre = (a: V, b: V, t: number): V => a.map((v, i) => v + (b[i] - v) * t);
  const lee = (i: number): V => at.flatMap((a) => Array.from({ length: a.itemSize }, (_, k) => (a.array as unknown as number[])[i * a.itemSize + k]));
  let toca = false;
  const pasa = (tri: V[], q: number) => {
    if (q === RAMPAS.length) { for (let k = 1; k + 1 < tri.length; k++) sale.push(tri[0], tri[k], tri[k + 1]); return; }
    const r = RAMPAS[q], lados = [(v: V) => local(r, v[0], v[2])[0], (v: V) => r.ancho - local(r, v[0], v[2])[0], (v: V) => local(r, v[0], v[2])[1] + METE, (v: V) => r.fondo - local(r, v[0], v[2])[1]];
    if (lados.some((f) => tri.every((v) => f(v) <= 1e-6))) return pasa(tri, q + 1);
    toca = true;
    let resto = tri;
    for (const f of lados) {
      const fuera: V[] = [], den: V[] = [];
      resto.forEach((a, i) => { const b = resto[(i + 1) % resto.length], fa = f(a), fb = f(b); (fa >= 0 ? den : fuera).push(a); if ((fa > 0 && fb < 0) || (fa < 0 && fb > 0)) { const c = entre(a, b, fa / (fa - fb)); den.push(c); fuera.push(c); } });
      if (fuera.length > 2) pasa(fuera, q + 1);
      if (den.length < 3) return;
      resto = den;
    }
  };
  const cerca = (i: number) => RAMPAS.some((r) => { const p = at[0].array, xs = [p[i * 3], p[i * 3 + 3], p[i * 3 + 6]], zs = [p[i * 3 + 2], p[i * 3 + 5], p[i * 3 + 8]], R = r.ancho + r.fondo; return Math.min(...xs) < r.x + R && Math.max(...xs) > r.x - R && Math.min(...zs) < r.z + R && Math.max(...zs) > r.z - R; });
  const quedan: number[] = [];
  for (let i = 0; i < n; i += 3) { if (!cerca(i)) { quedan.push(i); continue; } const antes = sale.length; toca = false; pasa([lee(i), lee(i + 1), lee(i + 2)], 0); if (!toca) { sale.length = antes; quedan.push(i); } }
  const total = quedan.length * 3 + sale.length, nueva = new BufferGeometry();
  let o = 0;
  nombres.forEach((nombre, k) => {
    const a = at[k], s = tam[k], A = a.array as Float32Array, v = new (A.constructor as Float32ArrayConstructor)(total * s);
    quedan.forEach((i, j) => v.set(A.subarray(i * s, (i + 3) * s), j * 3 * s));
    sale.forEach((q, j) => { for (let c = 0; c < s; c++) v[(quedan.length * 3 + j) * s + c] = A instanceof Float32Array ? q[o + c] : Math.round(q[o + c]); });
    nueva.setAttribute(nombre, new BufferAttribute(v, s, a.normalized)); o += s;
  });
  return nueva;
}

export const enRampa = (x: number, z: number) => RAMPAS.some((r) => { const [u, d] = local(r, x, z); return u >= 0 && u <= r.ancho && d >= -METE && d <= r.fondo; });

/** La rampa va la primera: manda sobre el firme que la rodea. Se registra al final, para que nada de lo ya levantado se apoye en el hoyo. */
export function registrarRampas(d: Datos) {
  for (const r of RAMPAS) {
    const e = [[0, -METE], [r.ancho, -METE], [r.ancho, r.fondo], [0, r.fondo]].map(([u, q]) => [r.x + r.ux * u + r.nx * q, r.z + r.uz * u + r.nz * q]), xs = e.map((p) => p[0]), zs = e.map((p) => p[1]);
    registrarSuelo(d, { x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs), dentro: (x, z) => { const [u, q] = local(r, x, z); return u >= 0 && u <= r.ancho && q >= -METE && q <= r.fondo; }, y: (x, z) => r.y(...local(r, x, z)) }, true);
  }
}
