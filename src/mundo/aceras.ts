// Remates de las aceras en alto de scripts/firmes.json: puntas matadas, espolones fuera y esquinas entre dos aceras cerradas.

type P2 = [number, number];
export type PiezaFirme = { mat: string; color: string; alto?: number; p: number[]; h: number[][] };
/** Pico de un palmo que asomaba a la calzada en el paso de peatones de la avenida de Aragón. */
const SOBRA: P2[] = [[212.6, 146.83], [212.71, 146.7]];
/** Esquina del frontón: las dos aceras de la misma casa dejaban un entrante en pico. */
const CIERRA: PiezaFirme[] = [{ mat: 'hormigon', color: '#cbc0ab', alto: 0.11, p: [213.6, -120.6, 214.3, -120.65, 214.95, -120.7, 215.5, -120.45, 215.95, -120, 216.2, -119.45, 216.3, -118.9], h: [] }];

/** Puntas de menos de 65 grados que daban al aire, a más de 60 cm de una casa: x, z y dirección hacia dentro. Se cortan a escuadra a medio metro. */
const PUNTAS = [[277.33, -172.67, 0.2, -0.98], [194.05, 268.41, 0.73, 0.68], [264.65, -189.98, -0.89, 0.45], [157.45, -9.62, -0.3, -0.95], [118.85, 23.5, 0.89, -0.45], [53.98, -16.73, 0.96, -0.28], [145.16, 6.4, 0.98, -0.17], [127.68, 18.65, -1.0, 0.05], [68.04, -33.23, 0.99, 0.14], [76.58, -25.35, -0.76, -0.65], [44.43, -55.02, 0.38, 0.92], [35.88, -65.83, -0.18, -0.98], [33.08, -69.2, 0.51, 0.86], [237.2, 299.0, 0.61, 0.79]];

export function remataAceras(firmes: PiezaFirme[]): PiezaFirme[] {
  const pares = (p: number[]) => { const o: P2[] = []; for (let k = 0; k < p.length; k += 2) o.push([p[k], p[k + 1]]); return o; };
  const lista = firmes.map((f) => (f.alto ? { ...f, p: pares(f.p).filter(([x, z]) => !SOBRA.some(([a, b]) => Math.hypot(a - x, b - z) < 0.06)).flat() } : f));
  for (const [px, pz, ux, uz] of PUNTAS) for (const f of lista) {
    if (!f.alto) continue;
    const r = pares(f.p), s = r.map((q) => (q[0] - px) * ux + (q[1] - pz) * uz - 0.5), fuera = r.map((q, k) => s[k] < 0 && Math.hypot(q[0] - px, q[1] - pz) < 1.1); if (!fuera.some(Boolean)) continue;
    const o: P2[] = []; r.forEach((q, k) => { const w = (k + 1) % r.length; if (!fuera[k]) o.push(q); if (fuera[k] !== fuera[w] && s[k] < 0 !== s[w] < 0) { const t = s[k] / (s[k] - s[w]); o.push([q[0] + (r[w][0] - q[0]) * t, q[1] + (r[w][1] - q[1]) * t]); } });
    f.p = o.length > 2 ? o.flat() : [];
  }
  return [...lista.filter((f) => f.p.length), ...CIERRA];
}
