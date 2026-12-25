// Cobertizos abiertos: cubierta de una agua sobre pilares, con los lados cerrados que se ven en las fotos. También rollizos sueltos entre medianeras.
import { ShapeUtils, Vector2 } from 'three';
import type { Datos } from '../datos';
import { Malla, MAT, matiz, type V3 } from './malla';
import { poste, prisma, type Suelo } from './piezas';
import { mallaHuertos, mallaJuntas } from './huertos';
import { mallaTerrazas } from './terrazas';

/** p: planta; h: altura libre en el lado bajo y en el alto; sube: hacia dónde sube la cubierta; muros: lados cerrados (0 = del primer punto al segundo). */
export type Cobertizo = { id: string; p: number[]; h: [number, number]; sube: [number, number]; color: string; muros?: number[]; pared?: string; aparejo?: number; pilar?: string };
type Seg = [number, number, number, number];

export function mallaCobertizos(d: Datos, suelo: Suelo) {
  const m = new Malla(), segmentos: Seg[] = [];
  for (const q of d.cobertizos ?? []) {
    let r = q.p.reduce<[number, number][]>((a, v, i) => (i % 2 ? (a[a.length - 1][1] = v, a) : [...a, [v, 0]]), []);
    const n = r.length, l = Math.hypot(...q.sube) || 1, u = [q.sube[0] / l, q.sube[1] / l], s = r.map(([x, z]) => x * u[0] + z * u[1]), s0 = Math.min(...s), s1 = Math.max(...s);
    const pie = Math.max(...r.map(([x, z]) => suelo(x, z))), alto = (x: number, z: number) => pie + q.h[0] + ((q.h[1] - q.h[0]) * (x * u[0] + z * u[1] - s0)) / (s1 - s0 || 1);
    const cx = r.reduce((a, v) => a + v[0], 0) / n, cz = r.reduce((a, v) => a + v[1], 0) / n;
    // La chapa vuela 15 cm sobre el borde.
    const v = r.map(([x, z]) => { const k = 1 + 0.15 / (Math.hypot(x - cx, z - cz) || 1); return [cx + (x - cx) * k, cz + (z - cz) * k] as [number, number]; });
    const P = (i: number, h: number): V3 => [v[i][0], alto(v[i][0], v[i][1]) + h, v[i][1]], tono = '#' + matiz(q.color, 0.5, 0.04).getHexString();
    m.con(MAT.metal, () => {
      for (const [a, b, c] of ShapeUtils.triangulateShape(v.map(([x, z]) => new Vector2(x, z)), [])) { m.tri(P(a, 0.06), P(b, 0.06), P(c, 0.06), tono, [0, 1, 0]); m.tri(P(a, 0), P(b, 0), P(c, 0), tono, [0, -1, 0]); }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.quad(P(i, 0), P(j, 0), P(j, 0.06), P(i, 0.06), tono, [(v[i][0] + v[j][0]) / 2 - cx, 0, (v[i][1] + v[j][1]) / 2 - cz]); }
    });
    for (let i = 0; i < n; i++) {
      const [ax, az] = r[i], [bx, bz] = r[(i + 1) % n], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      if (L < 0.3) continue;
      if (q.muros?.includes(i)) {
        const c = q.pared ?? '#a3a19b', nn: V3 = [uz, 0, -ux], g = 0.1, k = Math.max(1, Math.round(L / 3));
        for (const w of [g, -g]) for (let t = 0; t < k; t++) {
          const e = (f: number): [number, number] => [ax + (bx - ax) * f + nn[0] * w, az + (bz - az) * f + nn[2] * w], [x0, z0] = e(t / k), [x1, z1] = e((t + 1) / k);
          m.marco = { ox: ax, oz: az, ux, uz, tipo: q.aparejo ?? 5, L, g: pie };
          m.quad([x0, suelo(x0, z0) - 0.4, z0], [x1, suelo(x1, z1) - 0.4, z1], [x1, alto(x1, z1), z1], [x0, alto(x0, z0), z0], c, [nn[0] * w, 0, nn[2] * w]); m.marco = null;
        }
        for (const [x, z] of [[ax, az], [bx, bz]]) m.con(MAT.hormigon, () => prisma(m, x, z, ux, uz, 0.24, 0.24, suelo(x, z) - 0.4, alto(x, z) + 0.01, '#a8a49b'));
        segmentos.push([ax + nn[0] * g, az + nn[2] * g, bx + nn[0] * g, bz + nn[2] * g], [ax - nn[0] * g, az - nn[2] * g, bx - nn[0] * g, bz - nn[2] * g]);
      } else {
        // Lado abierto: viga y pilares cada 4 m como mucho.
        const k = Math.max(1, Math.ceil(L / 4.2));
        for (let t = 0; t <= k; t++) { const x = ax + ((bx - ax) * t) / k, z = az + ((bz - az) * t) / k, w = 0.1; m.con(MAT.hormigon, () => poste(m, x, z, suelo(x, z) - 0.3, alto(x, z) + 0.01, 0.2, q.pilar ?? '#a8a49b')); segmentos.push([x - w, z - w, x + w, z - w], [x + w, z - w, x + w, z + w], [x + w, z + w, x - w, z + w], [x - w, z + w, x - w, z - w]); }
        const A = alto(ax, az), B = alto(bx, bz), g = 0.05, N = [uz * g, -ux * g];
        m.con(MAT.metal, () => { for (const w of [1, -1]) m.quad([ax + N[0] * w, A - 0.16, az + N[1] * w], [bx + N[0] * w, B - 0.16, bz + N[1] * w], [bx + N[0] * w, B, bz + N[1] * w], [ax + N[0] * w, A, az + N[1] * w], '#6f6b64', [N[0] * w, 0, N[1] * w]); m.quad([ax + N[0], A - 0.16, az + N[1]], [bx + N[0], B - 0.16, bz + N[1]], [bx - N[0], B - 0.16, bz - N[1]], [ax - N[0], A - 0.16, az - N[1]], '#6f6b64', [0, -1, 0]); });
      }
    }
  }
  for (const [ax, az, bx, bz, h] of d.rollizos ?? []) {
    const L = Math.hypot(bx - ax, bz - az), y = suelo((ax + bx) / 2, (az + bz) / 2) + h;
    m.con(MAT.madera, () => prisma(m, (ax + bx) / 2, (az + bz) / 2, (bx - ax) / L, (bz - az) / L, L, 0.16, y, y + 0.16, '#6d5a45'));
  }
  mallaTerrazas(d, m, segmentos); mallaHuertos(d, m, suelo); mallaJuntas(d, m, segmentos, suelo);
  return { malla: m, segmentos };
}
