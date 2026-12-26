// El monte de alrededor no viaja: se levanta al abrir la página con la misma función que lo cocinaba, a partir de las alturas que ya trae el archivo de inicio.
import { BufferAttribute, BufferGeometry, InterleavedBuffer, InterleavedBufferAttribute, Sphere, Vector3 } from 'three';
import type { Datos } from '../datos';
import type { Tierra } from './abre';
import type { Pieza } from './cocido';
import { mallaEntorno } from './terreno';

/** Lado de cada pieza: lo que queda a la espalda no se dibuja. */
const LADO = 1600;
export function monte(d: Datos): Pieza[] {
  const g = mallaEntorno(d).geometria(true), p = g.attributes.position.array as Float32Array, n = g.attributes.normal.array as Int8Array, c = g.attributes.color.array as Uint8Array, a = g.attributes.aspecto.array, G = new Map<string, number[]>();
  for (let t = 0; t < p.length / 9; t++) {
    const o = t * 9, k = Math.floor((p[o] + p[o + 3] + p[o + 6]) / 3 / LADO) + ',' + Math.floor((p[o + 2] + p[o + 5] + p[o + 8]) / 3 / LADO), l = G.get(k);
    if (l) l.push(t); else G.set(k, [t]);
  }
  return [...G].map(([k, l]) => {
    const [i, j] = k.split(',').map(Number), O = [(i + 0.5) * LADO, 0, (j + 0.5) * LADO], nv = l.length * 3, P = new Float32Array(nv * 4), N = new Int8Array(nv * 4), C = new Uint8Array(nv * 4), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    l.forEach((t, u) => { for (let q = 0; q < 3; q++) {
      const v = t * 3 + q, w = (u * 3 + q) * 4;
      for (let e = 0; e < 3; e++) { const x = p[v * 3 + e] - O[e]; P[w + e] = x; if (x < lo[e]) lo[e] = x; if (x > hi[e]) hi[e] = x; N[w + e] = n[v * 4 + e]; C[w + e] = c[v * 4 + e]; }
      P[w + 3] = Math.round(a[v * 4 + 2]); N[w + 3] = Math.round(a[v * 4 + 1]); C[w + 3] = 255;
    } });
    const s = new BufferGeometry(), pb = new InterleavedBuffer(P, 4), nb = new InterleavedBuffer(N, 4), r = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2, cb = new BufferAttribute(C, 4, true);
    s.setAttribute('position', new InterleavedBufferAttribute(pb, 3, 0)); s.setAttribute('tipo', new InterleavedBufferAttribute(pb, 1, 3));
    s.setAttribute('normal', new InterleavedBufferAttribute(nb, 3, 0, true)); s.setAttribute('giro', new InterleavedBufferAttribute(nb, 1, 3)); s.setAttribute('color', cb);
    // Como el resto de piezas: una vez en la tarjeta gráfica, la copia en memoria sobra.
    const suelta = function (this: { array: unknown }) { this.array = null; } as unknown as () => void; pb.onUpload(suelta); nb.onUpload(suelta); cb.onUpload(suelta);
    s.boundingSphere = new Sphere(new Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), r);
    return { capa: 'lejos', g: s, o: O, esc: 1, r, grande: nv, medio: nv, total: nv };
  });
}

/** Suelo lejano mientras baja el bueno: las mismas alturas, con el tono medio de cada bloque. `trozos` son sus cuadros de 160 m. */
export function tierraLejana(d: Datos, e: Tierra & { c: Uint8Array }, trozos: string[]): Pieza[] {
  const r = d.casco, S = 160, P = r.paso, y = (i: number, j: number) => r.v[Math.max(0, Math.min(r.nz - 1, j)) * r.nx + Math.max(0, Math.min(r.nx - 1, i))] / 10;
  const tono = (x: number, z: number, a: number) => {
    const u = Math.max(0, Math.min(e.nx - 1.001, (x - r.x0) / e.lado - 0.5)), v = Math.max(0, Math.min(e.nz - 1.001, (z - r.z0) / e.lado - 0.5)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, c = (p: number, q: number) => e.c[(q * e.nx + p) * 3 + a];
    return (c(i, j) * (1 - f) + c(i + 1, j) * f) * (1 - g) + (c(i, j + 1) * (1 - f) + c(i + 1, j + 1) * f) * g;
  };
  return trozos.flatMap((k) => {
    const [ti, tj] = k.split(',').map(Number), i0 = Math.max(0, Math.round((ti * S - r.x0) / P)), i1 = Math.min(r.nx - 1, Math.round(((ti + 1) * S - r.x0) / P)), j0 = Math.max(0, Math.round((tj * S - r.z0) / P)), j1 = Math.min(r.nz - 1, Math.round(((tj + 1) * S - r.z0) / P)), nx = i1 - i0 + 1, nz = j1 - j0 + 1;
    if (nx < 2 || nz < 2) return [];
    const O = [(ti + 0.5) * S, 0, (tj + 0.5) * S], v: number[] = [], n: number[] = [], c: number[] = [], x: number[] = []; let lo = 1e9, hi = -1e9;
    const pon = (i: number, j: number, baja: number) => {
      const px = r.x0 + i * P, pz = r.z0 + j * P, h = y(i, j) - baja, a = y(i - 1, j) - y(i + 1, j), b = y(i, j - 1) - y(i, j + 1), l = Math.hypot(a, 2 * P, b); lo = Math.min(lo, h); hi = Math.max(hi, h);
      v.push(px - O[0], h, pz - O[2], e.tipo); n.push((a / l) * 127, ((2 * P) / l) * 127, (b / l) * 127, e.giro); c.push(tono(px, pz, 0), tono(px, pz, 1), tono(px, pz, 2), 255); return v.length / 4 - 1;
    };
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) pon(i, j, 0);
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, q = a + nx, w = q + 1; x.push(a, q, b, b, q, w); }
    // En el borde del pueblo cae una falda hasta el terreno de alrededor, que ahí va más hundido.
    const falda = (l: [number, number][]) => { let ant = -1; for (const [i, j] of l) { const a = pon(i, j, 0); pon(i, j, 12); if (ant >= 0) x.push(ant, ant + 1, a, a, ant + 1, a + 1, ant, a, ant + 1, a, a + 1, ant + 1); ant = a; } }, fila = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, k) => a + k);
    if (!i0) falda(fila(j0, j1).map((j) => [0, j])); if (i1 === r.nx - 1) falda(fila(j0, j1).map((j) => [i1, j])); if (!j0) falda(fila(i0, i1).map((i) => [i, 0])); if (j1 === r.nz - 1) falda(fila(i0, i1).map((i) => [i, j1]));
    const g = new BufferGeometry(), pb = new InterleavedBuffer(new Float32Array(v), 4), nb = new InterleavedBuffer(new Int8Array(n), 4), R = Math.hypot(S, S, hi - lo) / 2 + 1;
    g.setAttribute('position', new InterleavedBufferAttribute(pb, 3, 0)); g.setAttribute('tipo', new InterleavedBufferAttribute(pb, 1, 3)); g.setAttribute('normal', new InterleavedBufferAttribute(nb, 3, 0, true)); g.setAttribute('giro', new InterleavedBufferAttribute(nb, 1, 3)); g.setAttribute('color', new BufferAttribute(new Uint8Array(c), 4, true)); g.setIndex(x);
    g.boundingSphere = new Sphere(new Vector3(0, (lo + hi) / 2, 0), R);
    return [{ capa: 'suelo', g, o: O, esc: 1, r: R, grande: x.length, medio: x.length, total: x.length }];
  });
}
