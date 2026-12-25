// Remates de las aceras en alto de scripts/firmes.json: puntas matadas, espolones fuera y esquinas entre dos aceras cerradas.

type P2 = [number, number];
export type PiezaFirme = { mat: string; color: string; alto?: number; p: number[]; h: number[][]; baja?: number[][]; };
/** Pico de un palmo que asomaba a la calzada en el paso de peatones de la avenida de Aragón. */
const SOBRA: P2[] = [[212.6, 146.83], [212.71, 146.7]];
/** Esquina del frontón: las dos aceras de la misma casa dejaban un entrante en pico. */
const CIERRA: PiezaFirme[] = [{ mat: 'baldosa', color: '#cbb794', alto: 0.11, p: [213.6, -120.6, 214.3, -120.65, 214.95, -120.7, 215.5, -120.45, 215.95, -120, 216.2, -119.45, 216.3, -118.9], h: [] }];

/** Puntas de menos de 65 grados que daban al aire, a más de 60 cm de una casa: x, z y dirección hacia dentro. Se cortan a escuadra a medio metro. */
const PUNTAS = [[277.33, -172.67, 0.2, -0.98], [194.05, 268.41, 0.73, 0.68], [264.65, -189.98, -0.89, 0.45], [157.45, -9.62, -0.3, -0.95], [118.85, 23.5, 0.89, -0.45], [53.98, -16.73, 0.96, -0.28], [145.16, 6.4, 0.98, -0.17], [127.68, 18.65, -1.0, 0.05], [68.04, -33.23, 0.99, 0.14], [76.58, -25.35, -0.76, -0.65], [44.43, -55.02, 0.38, 0.92], [35.88, -65.83, -0.18, -0.98], [33.08, -69.2, 0.51, 0.86], [237.2, 299.0, 0.61, 0.79]];

/** Aceras de la avenida de Artal junto al frontón y la placita: baldosa crema, no adoquín rojizo (Street View, enero de 2025). */
const CREMA = { x0: 184, x1: 236, z0: -149, z1: -74.5 };
/** Contornos corregidos con las fotos de fachada del Catastro, por el primer punto de la pieza: la de la casa amarilla dobla la esquina y las del Camino del Cementerio siguen hasta el final de la tapia. */
/** Dos retales junto a la casa del zócalo gris: la aérea enseña el mismo hormigón de la calle, no adoquín. */
const SIN_ADOQUIN = ['-33.31,93.23', '-34.28,93.17'];
/** Calle La Muela: no tiene aceras; es hormigón de pared a pared con hilos de adoquín a ras (Street View, enero de 2025; los hilos, en vistas.ts). */
const MUELA = ['-12.91,-112.96', '-20.47,-87.94', '-23.05,-90.43', '-49.76,-21.99', '-37.85,-29.73', '-29.74,-55.68', '-28.04,-72.23', '-29.57,-64.78', '-37.07,-46.15', '-43.45,-29.74'];
const RETOCA: Record<string, number[]> = {
  '223.9,297.1': [223.9, 297.1, 231.9, 298.9, 232.4, 297.1, 224.1, 293.1, 221.2, 291.6, 218.9, 290.2, 216.6, 289.1, 211.5, 286.4, 206.2, 284.75, 204.3, 285, 203.4, 286.5, 200.9, 295.9, 201.85, 296.2, 204.75, 287.45, 208.4, 288.88, 209.9, 289.4, 210.83, 289.81, 215.04, 291.43, 214.97, 291.64, 217.1, 293.04, 219.1, 293.9, 220.75, 295.41, 222.61, 296.57],
  '138.71,109.95': [138.62, 111.05, 139.62, 111.24, 140.89, 104.42, 139.78, 104.11, 138.74, 109.8],
  // Camino del Cementerio (Street View, enero de 2025): las dos aceras siguen hacia el este, la del norte pegada a la tapia y la del sur por delante del solar y de las casas.
  '242.1,295.4': [242.1, 295.4, 249.7, 298.6, 262, 304, 265.2, 305.75, 280.2, 311.05, 281.3, 311.8, 282.6, 312, 288.1, 314.4, 288.5, 313.6, 282.8, 311.2, 281.56, 311.03, 280.55, 310.25, 265.5, 304.9, 244.5, 294.3, 242.6, 293.6],
  '249.4,304.7': [249.4, 304.7, 244.2, 302.2, 237.2, 299, 237.6, 301.3, 245.1, 304.3, 245.8, 304.68, 253.2, 307.75, 261.1, 311.9, 266.95, 315.15, 274.35, 318.55, 277.9, 319.85, 279.2, 319.9, 279.6, 318.1, 274.7, 316.3, 267.9, 313.1, 262, 310.4],
};
/** Acera de baldosa que pasa por delante del frontón y une la de la nave con la de la casa 44. */
const FRENTE: PiezaFirme[] = [
  // Cruce de la casa amarilla: la aérea de 2024 enseña el hormigón de la calle hasta z 293; más al sur, tierra rosada.
  { mat: 'hormigon', color: '#cbc7be', p: [199.8, 285.9, 199.05, 288.3, 197.35, 293.4, 201.75, 293.4, 203.5, 286.55, 202.4, 286.1, 201.1, 285.8], h: [] },
  // Ribera de la A-2307: explanada a la izquierda del puente y acera estrecha a la derecha (Street View, enero de 2025).
  { mat: 'tierra', color: '#c4b59b', p: [-16.2, -201.9, -20.4, -218.4, -23.6, -217.6, -22.6, -213.4, -21.2, -208.4, -19.6, -202.6], h: [] },
  { mat: 'hormigon', color: '#b9b3a6', alto: 0.12, p: [-10.3, -207.4, -9.5, -207.15, -12.85, -220.5, -13.65, -220.6], h: [] },
  { mat: 'baldosa', color: '#cbb794', alto: 0.09, p: [225.76, -125.96, 221.54, -120.25, 219.86, -115.92, 219.17, -113.54, 220.12, -112.95, 221.8, -118.6, 226.81, -125.42], h: [] },
  // Hormigón que se ve en la aérea de 2024 y faltaba: la explanada junto a la nave del norte, el alto del puente de la ribera y el arcén claro de la salida sur.
  { mat: 'hormigon', color: '#d3cdc1', p: [145.4, -251.8, 151.9, -249.3, 149.7, -243.4, 156.5, -244.1, 162.2, -241.2, 161.8, -240.9, 154.2, -241.8, 146.4, -235.9, 143.5, -240], h: [] },
  { mat: 'hormigon', color: '#cbc7be', p: [-82.6, 1.6, -85.2, 3, -86.7, 8.4, -87.1, 13, -83.9, 13.6, -83.2, 22, -79.9, 22.4, -81.2, 14, -82, 6], h: [] },
  { mat: 'hormigon', color: '#cbc7be', p: [87.4, 260.5, 86, 265, 86.6, 270, 87.4, 275, 88.2, 281, 90.4, 281, 90.2, 275, 90.1, 271, 88.9, 265.5], h: [] },
  { mat: 'hormigon', color: '#cbc7be', p: [98.4, 267.2, 99.4, 267, 99.3, 268.6, 97.6, 269.9, 96.1, 271.6, 95.6, 271.4], h: [] },
  // Camino del Cementerio: la calzada llega de bordillo a bordillo.
  { mat: 'hormigon', color: '#cbc7be', p: [261, 303.6, 265.2, 305.7, 280.2, 311, 282.6, 312, 288.1, 314.3, 290, 316, 288.5, 321, 283, 319.6, 279.6, 318.3, 274.7, 316.4, 267.9, 313.2, 261.5, 310.3], h: [] },
  // Entronque de la rotonda de la ermita: un solo asfalto de bordillo a bordillo y, en medio, la isleta de hormigón (aérea de 2024).
  { mat: 'asfalto', color: '#77726c', p: [193.4, 586, 193.2, 590.5, 192.2, 594.5, 189.9, 598.3, 186.8, 601, 183, 603.2, 183.3, 607.6, 188.6, 606.3, 194.2, 606.8, 199.8, 609.3, 207.4, 609.3, 206.9, 603.9, 203.1, 594.9, 199.6, 586.7], h: [[196.2, 597.6, 194.2, 601.3, 199, 603.2, 198.5, 599.8, 197.2, 597.5]] },
  { mat: 'hormigon', color: '#b8a792', p: [196.2, 597.6, 194.2, 601.3, 199, 603.2, 198.5, 599.8, 197.2, 597.5], h: [] }];
/** Pintura blanca de ese entronque: bordes de la isleta y cebreado, leídos en la aérea. x, z, x, z y ancho. */
export const PINTURA: number[][] = [[199, 587.2, 198.9, 588.3, 0.4], [198.4, 588.8, 198.3, 589.4, 0.35], [197.9, 590, 197.8, 590.7, 0.35], [197.4, 591.2, 197.1, 593.3, 0.42], [196.5, 594.2, 193.5, 600.3, 0.15],
  [193.4, 602, 199.1, 603.9, 0.15], [199.1, 603.9, 202.9, 605.8, 0.15], [202.9, 605.8, 204, 608.2, 0.42], [199.5, 588.5, 206.3, 606, 0.12], [196.5, 594.4, 197.7, 597.1, 0.45], [197.75, 597, 198.2, 595.5, 0.4],
  [198.9, 597, 198.2, 598.8, 0.42], [199.9, 598.8, 199, 600.9, 0.45], [200.6, 600.3, 199.35, 603.6, 0.45], [201.3, 602, 200.35, 604.4, 0.45], [202.1, 603.7, 201.45, 604.9, 0.42], [199.25, 592.9, 199.85, 594.3, 0.6], [199.85, 594.3, 200.6, 595.9, 0.25]];
/** Cabos que bajan a ras en lugar de acabar en escalón: x, z, dirección hacia dentro y largo de la rampa. */
const BAJADAS = [[214.9, 170.1, -0.13, -0.99, 1.2], [220, 170, 0, -1, 1.2], [242.35, 294.5, 0.92, 0.39, 1.2], [237.3, 299.6, 0.92, 0.39, 1.3], [201.35, 296.1, 0.29, -0.96, 1.2], [251.7, 6.1, -0.4, 0.92, 1], [249.63, 10.72, 0.5, -0.87, 1.2], [256.7, -1.6, 1, 0, 0.9], [44.43, -55.02, 0.38, 0.92, 1.1]];
/** Altura de la pieza en un punto: la suya, menos en los cabos que bajan. */
export const altoEn = (f: PiezaFirme, x: number, z: number) => (f.alto ?? 0) * Math.min(1, ...(f.baja ?? []).map(([a, b, u, v, l]) => (Math.hypot(x - a, z - b) > 4 ? 1 : Math.max(0.04, ((x - a) * u + (z - b) * v - 0.35) / l))));

export function remataAceras(firmes: PiezaFirme[]): PiezaFirme[] {
  const pares = (p: number[]) => { const o: P2[] = []; for (let k = 0; k < p.length; k += 2) o.push([p[k], p[k + 1]]); return o; };
  const lista = firmes.map((f) => (f.alto ? { ...f, p: pares(f.p).filter(([x, z]) => !SOBRA.some(([a, b]) => Math.hypot(a - x, b - z) < 0.06)).flat() } : f));
  for (const f of lista) {
    const q = RETOCA[f.p[0] + ',' + f.p[1]]; if (q) f.p = q;
    if (SIN_ADOQUIN.includes(f.p[0] + ',' + f.p[1])) { f.mat = 'hormigon'; f.color = '#b5aca1'; }
    if (MUELA.includes(f.p[0] + ',' + f.p[1])) { f.mat = 'hormigon'; f.color = '#b3a792'; }
    if (f.mat === 'adoquin' && f.alto && pares(f.p).every(([x, z]) => x > CREMA.x0 && x < CREMA.x1 && z > CREMA.z0 && z < CREMA.z1)) { f.mat = 'baldosa'; f.color = '#cbb794'; }
  }
  for (const [px, pz, ux, uz] of PUNTAS) for (const f of lista) {
    if (!f.alto) continue;
    const r = pares(f.p), s = r.map((q) => (q[0] - px) * ux + (q[1] - pz) * uz - 0.5), fuera = r.map((q, k) => s[k] < 0 && Math.hypot(q[0] - px, q[1] - pz) < 1.1); if (!fuera.some(Boolean)) continue;
    const o: P2[] = []; r.forEach((q, k) => { const w = (k + 1) % r.length; if (!fuera[k]) o.push(q); if (fuera[k] !== fuera[w] && s[k] < 0 !== s[w] < 0) { const t = s[k] / (s[k] - s[w]); o.push([q[0] + (r[w][0] - q[0]) * t, q[1] + (r[w][1] - q[1]) * t]); } });
    f.p = o.length > 2 ? o.flat() : [];
  }
  const o = [...lista.filter((f) => f.p.length), ...CIERRA, ...FRENTE];
  for (const f of o) if (f.alto) { const b = BAJADAS.filter(([x, z]) => pares(f.p).some(([a, c]) => Math.hypot(a - x, c - z) < 1.7)); if (b.length) f.baja = b; }
  return o;
}
