// Huertos labrados (surcos en relieve) y juntas macizas entre casas pegadas cuyos contornos del Catastro no llegan a tocarse.
import { ShapeUtils, Vector2 } from 'three';
import { azar, pares, type Datos } from '../datos';
import { Malla, MAT, matiz, type V3 } from './malla';
import type { Suelo } from './piezas';

type Seg = [number, number, number, number];

/** Surcos paralelos a `dir`, recortados al contorno: cada caballón es un lomo que muere en el suelo por las dos puntas. */
export function mallaHuertos(d: Datos, m: Malla, suelo: Suelo) {
  for (const h of d.huertos ?? []) {
    const r = pares(h.p), l = Math.hypot(...h.dir), u = [h.dir[0] / l, h.dir[1] / l], n = [-u[1], u[0]], U = (q: [number, number]) => q[0] * u[0] + q[1] * u[1], N = (q: [number, number]) => q[0] * n[0] + q[1] * n[1];
    const v = r.map(N), v0 = Math.min(...v), k = Math.max(1, Math.round((Math.max(...v) - v0) / h.paso)), paso = (Math.max(...v) - v0) / k, alto = h.alto ?? 0.17, tramo = Math.min(h.tramo ?? 1.8, 2), valle = h.tramo ? 0.07 : 0.035; // en los campos de la vega el terreno ondula entre surco y surco
    m.con(MAT.tierra, () => { for (let i = 0; i < k; i++) {
      const c = v0 + (i + 0.5) * paso, cortes: number[] = [];
      r.forEach((a, j) => { const b = r[(j + 1) % r.length], na = N(a), nb = N(b); if (na > c !== nb > c) cortes.push(U(a) + ((U(b) - U(a)) * (c - na)) / (nb - na)); });
      cortes.sort((a, b) => a - b);
      for (let q = 0; q + 1 < cortes.length; q += 2) {
        const a = cortes[q] + azar(h.id + i + 'a') * 0.35, b = cortes[q + 1] - azar(h.id + i + 'b') * 0.35, t = Math.max(2, Math.ceil((b - a) / tramo)); if (b - a < 1) continue;
        const e = (s: number, o: number, y: number): V3 => { const x = u[0] * s + n[0] * (c + o), z = u[1] * s + n[1] * (c + o); return [x, suelo(x, z) + y, z]; };
        const perfil = Array.from({ length: t + 1 }, (_, w) => { const s = a + ((b - a) * w) / t, punta = w === 0 || w === t, o = (azar(h.id + i + ',' + w) - 0.5) * paso * 0.16; return [e(s, -paso / 2, punta ? -0.03 : valle), e(s, o, punta ? 0.01 : alto * (0.85 + azar(h.id + w + ';' + i) * 0.3)), e(s, paso / 2, punta ? -0.03 : valle)]; });
        for (let w = 0; w < t; w++) { const A = perfil[w], B = perfil[w + 1], col = matiz(h.color, azar(h.id + i * 7 + w), 0.07); m.quad(A[0], B[0], B[1], A[1], col, [0, 1, 0]); m.quad(A[1], B[1], B[2], A[2], col, [0, 1, 0]); }
      }
    } });
  }
}

/** Cada junta sube desde el suelo hasta el alero más bajo de las casas que une; solo se levantan las caras que dan al aire. */
export function mallaJuntas(d: Datos, m: Malla, segs: Seg[], suelo: Suelo) {
  for (const j of d.juntas ?? []) {
    const r = pares(j.p), pie = Math.min(...r.map((q) => suelo(...q))) - 0.5, cx = r.reduce((a, q) => a + q[0], 0) / r.length, cz = r.reduce((a, q) => a + q[1], 0) / r.length;
    for (const k of j.caras) {
      const [ax, az] = r[k], [bx, bz] = r[(k + 1) % r.length], L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L, s = (cx - ax) * uz - (cz - az) * ux > 0 ? -1 : 1;
      m.marco = { ox: ax, oz: az, ux, uz, tipo: j.m, L };
      m.quad([ax, pie, az], [bx, pie, bz], [bx, j.y, bz], [ax, j.y, az], j.c, [uz * s, 0, -ux * s]);
      m.marco = null; segs.push([ax, az, bx, bz]);
    }
    m.con(MAT.hormigon, () => { for (const [a, b, c] of ShapeUtils.triangulateShape(r.map(([x, z]) => new Vector2(x, z)), [])) m.tri([r[a][0], j.y, r[a][1]], [r[b][0], j.y, r[b][1]], [r[c][0], j.y, r[c][1]], j.c, [0, 1, 0]); });
  }
}
