// Siembra de zonas verdes con borde irregular. Se usa al cocer (cocina.ts): devuelve matas con el formato [x, z, valor] de `puestos`.
type P2 = [number, number];
const ruido = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
/** Ondas suaves de 0 a 1: calvas y corros de unos metros. */
export const manchas = (x: number, z: number, m = 3.5) => { const i = Math.floor(x / m), j = Math.floor(z / m), f = (t: number) => t * t * (3 - 2 * t), u = f(x / m - i), w = f(z / m - j), l = (a: number, b: number, t: number) => a + (b - a) * t; return l(l(ruido(i, j), ruido(i + 1, j), u), l(ruido(i, j + 1), ruido(i + 1, j + 1), u), w); };

export type Verde = 'cesped' | 'prado' | 'seto' | 'ribera' | 'jardin' | 'matorral';
/** separación entre matas, metros que muerde el borde y reparto de valores [valor, peso]. */
const RECETA: Record<Verde, { sep: number; borde: number; v: [number, number][] }> = {
  cesped: { sep: 0.8, borde: 0.7, v: [[0.5, 1]] },
  prado: { sep: 1.05, borde: 1.4, v: [[0.5, 0.62], [0.9, 0.3], [1, 0.08]] },
  jardin: { sep: 0.9, borde: 0.6, v: [[0.5, 0.86], [0.9, 0.14]] },
  seto: { sep: 0.7, borde: 0.15, v: [[1.5, 1]] },
  ribera: { sep: 1.5, borde: 1.6, v: [[3.3, 0.3], [2, 0.3], [0.9, 0.4]] },
  matorral: { sep: 1.7, borde: 1.8, v: [[1.6, 0.4], [0.9, 0.35], [0, 0.25]] },
};
/** Rellena un contorno [x, z, x, z...]. El borde se deshilacha hacia dentro y nunca sale de la zona; `libre` quita lo que caiga en calzada, casa o tapia. `talla` fija el tamaño del seto. */
export function siembra(p: number[], tipo: Verde, libre: (x: number, z: number) => boolean = () => true, talla?: number): number[][] {
  const { sep, borde, v } = RECETA[tipo], q: P2[] = []; for (let k = 0; k + 1 < p.length; k += 2) q.push([p[k], p[k + 1]]);
  const xs = q.map((a) => a[0]), zs = q.map((a) => a[1]), out: number[][] = [];
  const dentro = (x: number, z: number) => { let s = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > z !== q[j][1] > z && x < ((q[j][0] - q[i][0]) * (z - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) s = !s; return s; };
  const orilla = (x: number, z: number) => { let m = 1e9; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const ux = q[i][0] - q[j][0], uz = q[i][1] - q[j][1], t = Math.max(0, Math.min(1, ((x - q[j][0]) * ux + (z - q[j][1]) * uz) / (ux * ux + uz * uz || 1))); m = Math.min(m, Math.hypot(x - q[j][0] - ux * t, z - q[j][1] - uz * t)); } return m; };
  for (let z = Math.min(...zs); z <= Math.max(...zs); z += sep) for (let x = Math.min(...xs); x <= Math.max(...xs); x += sep) {
    const px = x + (ruido(x, z) - 0.5) * sep * 0.95, pz = z + (ruido(z, x) - 0.5) * sep * 0.95; if (!dentro(px, pz) || !libre(px, pz)) continue;
    const m = manchas(px, pz), e = orilla(px, pz); if (tipo !== 'seto' && (e < borde * (0.15 + 0.85 * manchas(px * 3, pz * 3)) || ruido(px * 3, pz) > 0.45 + m * 0.8)) continue;
    let w = ruido(pz * 5, px), i = 0; while (i < v.length - 1 && w > v[i][1]) w -= v[i++][1];
    out.push([Math.round(px * 32) / 32, Math.round(pz * 32) / 32, v[i][0] > 1 ? Math.max(1.05, (talla ?? v[i][0]) * (0.85 + 0.3 * ruido(px, pz * 7))) : v[i][0]]);
  }
  return out;
}
