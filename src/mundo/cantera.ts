/** Piezas de cantería que comparten la iglesia, el palacio y la ermita de Letux: cornisas corridas por todo un contorno, esquinas de sillares y faroles de corona. */
import { MAT, type Malla, type V3 } from './malla';
import { azar } from '../datos';
import { esfera, LABRADA, type P2, Plano, tono, torno, tubo } from './taller';

export const MAMPUESTO = 48;
const signo = (r: P2[]) => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return s > 0 ? 1 : -1; };
/** Contorno ensanchado `v` metros hacia fuera, a inglete. */
export const ancho = (r: P2[], v: number): P2[] => {
  const g = signo(r), nor = (k: number): P2 => { const a = r[(k + r.length) % r.length], b = r[(k + 1) % r.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(g * (b[1] - a[1])) / l, (-g * (b[0] - a[0])) / l]; };
  return r.map((p, k) => { const a = nor(k - 1), b = nor(k), f = v / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) * f, p[1] + (a[1] + b[1]) * f]; });
};
/** Un plano por cada lado del contorno, siempre mirando hacia fuera. */
export const lados = (r: P2[], y: number, cota = y) => r.map((a, k) => { const b = r[(k + 1) % r.length]; return signo(r) > 0 ? new Plano(b, a, y, cota) : new Plano(a, b, y, cota); });
/** Moldura que da la vuelta entera al contorno. Perfil = [vuelo, altura]; `salvo` deja lados sin hacer. */
export function corre(M: Malla, r: P2[], perfil: P2[], y: number, c: string, tipo: number, cota = y, salvo: number[] = []) {
  const e = perfil.map(([v]) => ancho(r, v)), g = signo(r);
  r.forEach((a, k) => {
    if (salvo.includes(k)) return;
    const j = (k + 1) % r.length, b = r[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-4) return;
    const u: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: P2 = [g * u[1], -g * u[0]];
    const f = () => { for (let i = 0; i + 1 < perfil.length; i++) { const p = perfil[i], q = perfil[i + 1], dv = q[0] - p[0], dh = q[1] - p[1], P = (w: number, t: number): V3 => [e[w][t][0], y + perfil[w][1], e[w][t][1]]; M.quad(P(i, k), P(i, j), P(i + 1, j), P(i + 1, k), c, [n[0] * dh, -dv, n[1] * dh]); } };
    if (tipo > 0) { M.marco = { ox: a[0], oz: a[1], ux: u[0], uz: u[1], tipo, L: cota }; f(); M.marco = null; } else M.con(tipo, f);
  });
}
/** Sillares de esquina que entran en la mampostería, alternando largo y corto. `d` = 1 si la esquina queda a la izquierda. */
export function esquina(M: Malla, P: Plano, s: number, d: number, h0: number, h1: number, cs: string[], largo = 0.78, corto = 0.46, par = 0) {
  P.con(M, LABRADA, () => { let h = h0, k = par; while (h < h1 - 0.1) { const r = azar(s * 7 + k * 3.3 + P.a[0]), t = Math.min(h1, h + 0.34 + 0.12 * r), w = (k % 2 ? corto : largo) * (0.9 + 0.2 * azar(k * 5.1 + s)); P.rect(M, d > 0 ? s : s - w, d > 0 ? s + w : s, h + 0.008, t - 0.008, 0.012, tono(cs[Math.floor(r * cs.length)], azar(k * 9.7 + s), 0.12)); h = t; k++; } });
}
/** Hueco de cabeza rebajada: `sag` es lo que sube el arco sobre los arranques. */
export const rebajado = (s0: number, s1: number, h0: number, h1: number, sag: number, n = 10): P2[] => { const w = (s1 - s0) / 2, r = (w * w + sag * sag) / (2 * sag), a = Math.asin(w / r), c = (s0 + s1) / 2; return [[s0, h0], [s1, h0], ...Array.from({ length: n + 1 }, (_, k): P2 => { const t = a - (2 * a * k) / n; return [c + Math.sin(t) * r, h1 - r + Math.cos(t) * r]; })]; };
/** Farol fernandino de fundición con su corona, colgado de una barra pegada a la pared (como los dos de la fachada de la iglesia). `h` es la base de la caja. */
export function farolCorona(m: Malla, d: Malla, P: Plano, s: number, h: number, barra = 0.85, vuelo = 0.3) {
  const N = '#1d1e20', c = P.en(s, h, vuelo), e = (a: number, y: number, r: number): V3 => [c[0] + Math.cos(a) * r, c[1] + y, c[2] + Math.sin(a) * r];
  m.con(MAT.metal, () => { P.caja(m, s - 0.035, s + 0.035, h - barra, h + 0.3, 0.01, 0.06, N); tubo(m, [P.en(s, h - 0.35, 0.06), P.en(s, h - 0.16, vuelo * 0.6), P.en(s, h - 0.02, vuelo)], 0.018, N, 5); torno(m, c, [[0.22, 0.52], [0.25, 0.55], [0.24, 0.6], [0.2, 0.68], [0.1, 0.75], [0.07, 0.8], [0.09, 0.85]], 12, N); });
  d.con(MAT.metal, () => { for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; tubo(d, [e(a, 0.02, 0.13), e(a, 0.53, 0.21)], 0.009, N, 4); } torno(d, c, [[0.12, -0.02], [0.15, 0], [0.15, 0.03], [0.12, 0.04]], 12, N); for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; d.tri(e(a - 0.25, 0.56, 0.25), e(a + 0.25, 0.56, 0.25), e(a, 0.66, 0.27), N, [Math.cos(a), 0, Math.sin(a)]); d.tri(e(a - 0.3, 0.84, 0.09), e(a + 0.3, 0.84, 0.09), e(a, 0.93, 0.115), N, [Math.cos(a), 0, Math.sin(a)]); } esfera(d, e(0, 0.88, 0), 0.03, N, 7); });
}
