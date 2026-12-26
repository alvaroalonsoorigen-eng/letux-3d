/** Señales, postes, tendidos, bancos y placas de calle vistos uno a uno en Street View (enero de 2025).
 *  Las vistas solo dicen qué hay. Postes y paso de cebra se sitúan por su sombra en la foto aérea del IGN (0,25 m); lo de pared se pega a la fachada del Catastro. */
import { ShapeUtils, Vector2 } from 'three';
import { azar, dentro, type Datos } from '../datos';
import { anotaCable } from './bordes';
import { firmeEn } from './calles';
import { Malla, MAT, matiz, type V3 } from './malla';
import { placa } from './carpinteria';
import LETRAS from './letras.json';
import { Pared } from './pared';
import { losa, poste, prisma } from './piezas';
import type { Segmento } from './edificios';
import { mallaVistas } from './vistas';

type P2 = [number, number];
type Suelo = (x: number, z: number) => number;
export type Pegada = (x: number, z: number, alto: number) => { P: Pared; s: number; g: number; tope: number } | null;
/** Cabezas de los postes de luz: carretera26.ts enlaza con ellas su tendido. */
export const PUNTAS_LUZ: V3[] = [];
const GRIS = '#9aa0a4', NEGRO = '#22252a', ROJO = '#c2262d', BLANCO = '#f2f1ec', HORMIGON = '#a39d92', ARRIBA: V3 = [0, 1, 0];

/** Letras de verdad para las señales: contornos de Inter Bold (licencia libre OFL), con la mayúscula de altura 1. */
const GLIFOS = LETRAS as unknown as Record<string, [number, number[][]]>, TRIS: Record<string, P2[][]> = {};
const area2 = (q: Vector2[]) => q.reduce((s, a, k) => { const b = q[(k + 1) % q.length]; return s + a.x * b.y - b.x * a.y; }, 0);
function glifo(ch: string): P2[][] {
  if (TRIS[ch]) return TRIS[ch];
  const cs = (GLIFOS[ch]?.[1] ?? []).map((l) => Array.from({ length: l.length / 2 }, (_, k) => new Vector2(l[k * 2], l[k * 2 + 1]))), mayor = [...cs].sort((a, b) => Math.abs(area2(b)) - Math.abs(area2(a)))[0], sg = mayor ? Math.sign(area2(mayor)) : 1;
  const fuera = cs.filter((c) => Math.sign(area2(c)) === sg), huecos = cs.filter((c) => Math.sign(area2(c)) !== sg), o: P2[][] = [];
  const caben = (c: Vector2[], h: Vector2[]) => { const X = c.map((v) => v.x), Y = c.map((v) => v.y); return h.every((v) => v.x >= Math.min(...X) && v.x <= Math.max(...X) && v.y >= Math.min(...Y) && v.y <= Math.max(...Y)); };
  for (const c of fuera) { const h = huecos.filter((q) => caben(c, q)), v = [...c, ...h.flat()]; for (const f of ShapeUtils.triangulateShape(c, h)) o.push(f.map((k): P2 => [v[k].x, v[k].y])); }
  return (TRIS[ch] = o);
}

export function mallaViario(d: Datos, suelo: Suelo, m: Malla, segs: Segmento[], pegada: Pegada, colgar: (P: Pared, s: number, g: number, alto?: number) => void) {
  const hacia = (x: number, z: number, h: P2) => { const l = Math.hypot(h[0] - x, h[1] - z), nx = (h[0] - x) / l, nz = (h[1] - z) / l, p = new Pared(x, z, nz, -nx, 1); p.nx = nx; p.nz = nz; return p; };
  const reves = (P: Pared) => { const q = new Pared(P.x, P.z, P.ux, P.uz, 1); q.nx = -P.nx; q.nz = -P.nz; return q; };
  /** `g` invierte el avance cuando la pared crece hacia la izquierda del que mira. */
  const texto = (P: Pared, t: string, s: number, y: number, h: number, dd: number, c: string, g: 1 | -1 = 1) => {
    const an = (ch: string) => (GLIFOS[ch]?.[0] ?? 0.4) * h; let x0 = -[...t].reduce((q, ch) => q + an(ch), 0) / 2;
    m.con(MAT.plastico, () => { for (const ch of t) { for (const f of glifo(ch)) { const [a, b, q] = f.map(([u, v]) => P.en(s + (x0 + u * h) * g, y + v * h, dd)); m.tri(a, b, q, c, [P.nx, 0, P.nz]); } x0 += an(ch); } });
  };
  const disco = (P: Pared, y: number, r: number, dd: number, c: string, n = 24) => { for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, b = ((k + 1) / n) * Math.PI * 2; m.tri(P.en(0, y, dd), P.en(Math.cos(a) * r, y + Math.sin(a) * r, dd), P.en(Math.cos(b) * r, y + Math.sin(b) * r, dd), c, [P.nx, 0, P.nz]); } };
  const poli = (P: Pared, q: P2[], dd: number, c: string) => { for (const [i, j, k] of ShapeUtils.triangulateShape(q.map((v) => new Vector2(...v)), [])) m.tri(P.en(q[i][0], q[i][1], dd), P.en(q[j][0], q[j][1], dd), P.en(q[k][0], q[k][1], dd), c, [P.nx, 0, P.nz]); };
  const palo = (x: number, z: number, h: number, g = 0.06, c = GRIS) => { m.con(MAT.metal, () => poste(m, x, z, suelo(x, z) - 0.3, suelo(x, z) + h, g, c)); segs.push([x - 0.08, z, x + 0.08, z], [x, z - 0.08, x, z + 0.08]); };

  // ---- señales ----
  /** Paso de peatones: cuadrada azul con el triángulo y la figura. */
  const peatones = (x: number, z: number, cam: P2) => { const P = hacia(x, z, cam); { const [a, , b] = P.en(0, 0, -0.06); palo(a, b, 2.7); } const  y = suelo(x, z) + 2.4; m.con(MAT.plastico, () => {
    P.caja(m, -0.3, 0.3, y - 0.3, y + 0.3, 0.04, 0.06, '#1f56a8'); poli(P, [[-0.21, y - 0.19], [0.21, y - 0.19], [0, y + 0.2]], 0.064, BLANCO); disco(P, y + 0.075, 0.03, 0.067, NEGRO, 10);
    poli(P, [[-0.03, y + 0.04], [0.03, y + 0.04], [0.025, y - 0.05], [-0.025, y - 0.05]], 0.067, NEGRO); poli(P, [[-0.025, y - 0.05], [0, y - 0.05], [-0.05, y - 0.15], [-0.08, y - 0.15]], 0.067, NEGRO); poli(P, [[0, y - 0.05], [0.025, y - 0.05], [0.08, y - 0.15], [0.05, y - 0.15]], 0.067, NEGRO);
    for (let k = 0; k < 4; k++) P.plano(m, -0.15 + k * 0.08, -0.11 + k * 0.08, y - 0.185, y - 0.165, 0.067, NEGRO); }); };
  const triangulo = (P: Pared, y: number, a: number, dd: number, c: string) => poli(P, [[-a, y - a * 0.58], [a, y - a * 0.58], [0, y + a * 1.15]], dd, c);
  /** Resalto y, debajo, límite de 40. */
  const resalto40 = (x: number, z: number, cam: P2) => { const P = hacia(x, z, cam); { const [a, , b] = P.en(0, 0, -0.06); palo(a, b, 3.2, 0.07); } const  g = suelo(x, z); m.con(MAT.plastico, () => {
    triangulo(P, g + 2.78, 0.45, 0.05, ROJO); triangulo(P, g + 2.78, 0.33, 0.054, BLANCO); poli(P, [[-0.17, g + 2.66], [0.17, g + 2.66], [0.17, g + 2.7], [0.1, g + 2.7], [0.07, g + 2.78], [-0.07, g + 2.78], [-0.1, g + 2.7], [-0.17, g + 2.7]], 0.058, NEGRO);
    disco(P, g + 2.1, 0.3, 0.05, ROJO); disco(P, g + 2.1, 0.235, 0.054, BLANCO); });
    m.con(MAT.metal, () => { const Q = reves(P); triangulo(Q, g + 2.78, 0.45, -0.045, '#a5a9ab'); disco(Q, g + 2.1, 0.3, -0.045, '#a5a9ab'); }); texto(P, '40', 0, g + 1.99, 0.22, 0.058, NEGRO); };
  /** Panel de curva con dos galones azul marino sobre blanco. */
  const galones = (x: number, z: number, cam: P2) => { const P = hacia(x, z, cam); { const [a, , b] = P.en(0, 0, -0.06); palo(a, b, 2.6, 0.07); } const  g = suelo(x, z) + 0.75; m.con(MAT.plastico, () => { P.caja(m, -0.4, 0.4, g, g + 0.42, 0.04, 0.06, BLANCO); for (const s of [-0.3, 0.04]) poli(P, [[s, g + 0.04], [s + 0.1, g + 0.04], [s + 0.24, g + 0.21], [s + 0.1, g + 0.38], [s, g + 0.38], [s + 0.14, g + 0.21]], 0.064, '#1d2f6b'); }); 
    // En el mismo poste, arriba, una triangular que desde aquí se ve de espaldas; vista desde el otro lado es la de resalto.
    m.con(MAT.metal, () => triangulo(P, g + 1.45, 0.42, -0.02, '#a5a9ab')); m.con(MAT.plastico, () => { const Q = reves(P); triangulo(Q, g + 1.45, 0.42, 0.1, ROJO); triangulo(Q, g + 1.45, 0.31, 0.104, BLANCO); poli(Q, [[-0.16, g + 1.34], [0.16, g + 1.34], [0.16, g + 1.38], [0.1, g + 1.38], [0.07, g + 1.45], [-0.07, g + 1.45], [-0.1, g + 1.38], [-0.16, g + 1.38]], 0.108, NEGRO); }); };
  /** Flecha blanca de dirección hacia el pueblo. */
  const flecha = (x: number, z: number, cam: P2, l: string[], dcha = false, k = 1) => { const P = hacia(x, z, cam), b = suelo(x, z) + (l.length > 1 ? 1.4 : 1.2), alto = l.length > 1 ? 0.5 : 0.34, f = (e: number): P2[] => { const q: P2[] = [[-0.55 * k + e, b + e], [0.32 * k - e * 0.4, b + e], [0.6 * k - e, b + alto / 2], [0.32 * k - e * 0.4, b + alto - e], [-0.55 * k + e, b + alto - e]]; return dcha ? q : q.map(([s, y]): P2 => [-s, y]).reverse(); };
    for (const s of l.length > 1 ? [0] : [-0.4, 0.4]) { const [a, , c] = P.en(s, 0, -0.06); palo(a, c, l.length > 1 ? 1.88 : 1.5, 0.08); } m.con(MAT.plastico, () => { poli(P, f(0), 0.045, NEGRO); poli(P, f(0.025), 0.05, BLANCO); }); m.con(MAT.metal, () => { poli(reves(P), f(0), -0.044, '#a5a9ab'); }); l.forEach((t, i) => texto(P, t, dcha ? -0.06 : 0.06, b + (l.length > 1 ? 0.28 - i * 0.19 : 0.1), 0.13, 0.054, NEGRO)); };
  /** Cartel de entrada al pueblo. */
  const poblado = (x: number, z: number, cam: P2, t: string) => { const P = hacia(x, z, cam), y = suelo(x, z) + 1.75; for (const s of [-0.4, 0.4]) { const [a, , b] = P.en(s, 0, 0); palo(a, b, 2.2, 0.06); }
    m.con(MAT.plastico, () => { P.caja(m, -0.62, 0.62, y, y + 0.4, 0.04, 0.06, NEGRO); P.plano(m, -0.6, 0.6, y + 0.02, y + 0.38, 0.063, BLANCO); }); texto(P, t, 0, y + 0.1, 0.2, 0.066, NEGRO); };

  // ---- calzada ----
  const calles = d.calles.filter((c) => /Virgen|Calle Carretera|Artal|Avenida de Arag|A 1506|Camino de Belchite/.test(c.nombre ?? ''));
  const eje = (x: number, z: number, lista = calles) => { let o = { p: [x, z] as P2, u: [1, 0] as P2, a: 6, q: Infinity }; for (const c of lista) for (let k = 0; k + 3 < c.p.length; k += 3) { const ax = c.p[k], az = c.p[k + 2], ex = c.p[k + 3] - ax, ez = c.p[k + 5] - az, l = Math.hypot(ex, ez) || 1, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (l * l))), px = ax + ex * t, pz = az + ez * t, q = Math.hypot(px - x, pz - z); if (q < o.q) o = { p: [px, pz], u: [ex / l, ez / l], a: c.ancho, q }; } return o; };
  const enCasa = (x: number, z: number) => d.edificios.some((q) => dentro(x, z, q.p));
  /** Aparta el punto de las casas, hacia el eje de la calle, hasta que queda en la acera y con sitio alrededor. */
  const libre = (p: P2, a: P2, sep = 0.5): P2 => { const l = Math.hypot(a[0] - p[0], a[1] - p[1]) || 1; let q = p; for (let t = 0; t < l; t += 0.1) { q = [p[0] + ((a[0] - p[0]) * t) / l, p[1] + ((a[1] - p[1]) * t) / l]; let ok = !enCasa(...q); for (let k = 0; ok && k < 8; k++) ok = !enCasa(q[0] + Math.cos((k * Math.PI) / 4) * sep, q[1] + Math.sin((k * Math.PI) / 4) * sep); if (ok) return q; } return q; };
  /** Punto en la acera: del lado de (x, z), pero siempre fuera de la calzada. */
  const alBorde = (x: number, z: number, sep = 0.35): P2 => { const e = eje(x, z), n: P2 = [-e.u[1], e.u[0]], s = (x - e.p[0]) * n[0] + (z - e.p[1]) * n[1] < 0 ? -1 : 1, w = Math.max(e.q, e.a / 2 + sep); return libre([e.p[0] + n[0] * w * s, e.p[1] + n[1] * w * s], e.p); };
  const banda = (a: P2, b: P2, w: number, sobre: number, c: string, mat: number) => m.con(mat, () => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.max(1, Math.ceil(l / 0.6)), v = (t: number, k: number): V3 => { const x = a[0] + u[0] * t - u[1] * k * w * 0.5, z = a[1] + u[1] * t + u[0] * k * w * 0.5; return [x, suelo(x, z) + sobre, z]; }; for (let i = 0; i < n; i++) for (const k of [-1, 0]) m.quad(v((l * i) / n, k), v((l * (i + 1)) / n, k), v((l * (i + 1)) / n, k + 1), v((l * i) / n, k + 1), c, ARRIBA); });
  const cebra = (x: number, z: number, lar: number) => { const e = eje(x, z), n: P2 = [-e.u[1], e.u[0]]; for (let s = -e.a / 2 + 0.3; s + 0.5 < e.a / 2; s += 1) { const c: P2 = [e.p[0] + n[0] * (s + 0.25), e.p[1] + n[1] * (s + 0.25)]; banda([c[0] - (e.u[0] * lar) / 2, c[1] - (e.u[1] * lar) / 2], [c[0] + (e.u[0] * lar) / 2, c[1] + (e.u[1] * lar) / 2], 0.5, 0.145, '#dcd9cf', MAT.enfoscado); } };
  /** Banda reductora de caucho, por módulos atornillados. */
  const reductor = (x: number, z: number, amarilla: boolean, lista = calles) => { const e = eje(x, z, lista), n: P2 = [-e.u[1], e.u[0]];
    // Entre bordillos: llega hasta la acera o el borde del firme, nunca encima.
    const muro = (g: number) => { let t = 0; while (t < 7) { const x = e.p[0] + n[0] * t * g, z = e.p[1] + n[1] * t * g, f = firmeEn(x, z); if (enCasa(x, z) || !f || f.alto) break; t += 0.05; } return t - 0.2; };
    const w0 = muro(-1), w1 = muro(1), ancho = Math.min(6.5, w0 + w1), K = Math.floor(ancho / 0.25); e.p = [e.p[0] + (n[0] * (w1 - w0)) / 2, e.p[1] + (n[1] * (w1 - w0)) / 2]; m.con(MAT.plastico, () => { for (let k = 0; k < K; k++) { const s0 = -ancho / 2 + k * 0.25, c = matiz(amarilla && k % 2 ? '#c89a2c' : '#26262a', azar(k), 0.08); const v = (s: number, t: number, h: number): V3 => { const X = e.p[0] + n[0] * s + e.u[0] * t, Z = e.p[1] + n[1] * s + e.u[1] * t; return [X, suelo(X, Z) + 0.135 + h, Z]; }; const T: P2[] = [[-0.3, 0], [-0.12, 0.05], [0.12, 0.05], [0.3, 0]]; for (let i = 0; i < 3; i++) m.quad(v(s0 + 0.005, T[i][0], T[i][1]), v(s0 + 0.245, T[i][0], T[i][1]), v(s0 + 0.245, T[i + 1][0], T[i + 1][1]), v(s0 + 0.005, T[i + 1][0], T[i + 1][1]), c, ARRIBA); } }); };

  // ---- postes y cables ----
  const cable = (a: V3, b: V3, f: number, g = 0.016) => { anotaCable(a, b, f); m.con(MAT.plastico, () => { const n = 14, p = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * f * t * (1 - t), a[2] + (b[2] - a[2]) * t], l = Math.hypot(b[0] - a[0], b[2] - a[2]), nx = (-(b[2] - a[2]) / l) * g, nz = ((b[0] - a[0]) / l) * g; for (let k = 0; k < n; k++) { const q = p(k / n), r = p((k + 1) / n); for (const v of [-1, 1]) { m.quad([q[0], q[1] - g, q[2]], [r[0], r[1] - g, r[2]], [r[0], r[1] + g, r[2]], [q[0], q[1] + g, q[2]], '#1c1c1e', [v * nx, 0, v * nz]); m.quad([q[0] - nx, q[1], q[2] - nz], [q[0] + nx, q[1], q[2] + nz], [r[0] + nx, r[1], r[2] + nz], [r[0] - nx, r[1], r[2] - nz], '#1c1c1e', [0, v, 0]); } } }); };
  /** Poste, más fino arriba, con brazo y luminaria hacia la calle. Devuelve la punta para el tendido. */
  const posteLuz = (x0: number, z0: number, h = 7.6, madera = false, luz = true): V3 => { const [x, z] = alBorde(x0, z0, 0.45), e = eje(x, z), P = hacia(x, z, e.p), g = suelo(x, z), c = madera ? '#6d5643' : HORMIGON;
    m.con(madera ? MAT.madera : MAT.hormigon, () => { const T: [number, number][] = [[-0.5, 0.15], [h * 0.5, 0.115], [h, 0.08]]; for (let i = 0; i < 2; i++) for (let k = 0; k < 4; k++) { const f = (q: number, r: number, y: number) => P.en([-1, 1, 1, -1][q % 4] * r, g + y, [-1, -1, 1, 1][q % 4] * r), n = [[0, -1], [1, 0], [0, 1], [-1, 0]][k]; m.quad(f(k, T[i][1], T[i][0]), f(k + 1, T[i][1], T[i][0]), f(k + 1, T[i + 1][1], T[i + 1][0]), f(k, T[i + 1][1], T[i + 1][0]), c, [P.ux * n[0] + P.nx * n[1], 0, P.uz * n[0] + P.nz * n[1]]); } });
    if (luz) m.con(MAT.metal, () => { const y = g + h - 1.1; P.caja(m, -0.12, 0.12, y - 0.05, y + 0.05, 0.05, 0.13, '#6d7478'); P.caja(m, -0.025, 0.025, y - 0.02, y + 0.03, 0.1, 1.2, GRIS); P.caja(m, -0.12, 0.12, y - 0.01, y + 0.07, 1.1, 1.7, '#4c5155'); P.caja(m, -0.09, 0.09, y - 0.02, y - 0.01, 1.15, 1.65, '#f4efda'); });
    segs.push([x - 0.15, z, x + 0.15, z], [x, z - 0.15, x, z + 0.15]); PUNTAS_LUZ.push([x, g + h - 0.15, z]); return [x, g + h - 0.15, z]; };
  /** Cruce de calle, de alero a alero. */
  const cruce = (a: P2, b: P2, alto: number, f = 0.25, dos = false) => { const A = pegada(...a, alto + 0.2), B = pegada(...b, alto + 0.2); if (!A || !B) return; const h = (q: NonNullable<ReturnType<Pegada>>, k: number) => q.P.en(q.s, q.g + alto - k, 0.05), n = dos ? 2 : 1; for (let k = 0; k < n; k++) cable(h(A, k * 0.18), h(B, k * 0.18), f + k * 0.06); for (const q of [A, B]) m.con(MAT.metal, () => q.P.caja(m, q.s - 0.04, q.s + 0.04, q.g + alto - (n - 1) * 0.18 - 0.06, q.g + alto + 0.06, 0, 0.06, '#4a4c50')); };

  // ---- mobiliario ----
  const banco = (x: number, z: number, cam: P2) => { const P = hacia(x, z, cam), g = suelo(x, z) + 0.15, C = '#c9c4b8'; m.con(MAT.madera, () => { for (const q of [0.06, 0.2, 0.34]) P.caja(m, -0.9, 0.9, g + 0.42, g + 0.46, q - 0.055, q + 0.055, C); for (const h of [0.58, 0.74]) P.caja(m, -0.9, 0.9, g + h, g + h + 0.11, -0.07, -0.035, C); }); m.con(MAT.metal, () => { for (const s of [-0.65, 0.65]) { P.caja(m, s - 0.03, s + 0.03, g - 0.1, g + 0.42, 0.3, 0.36, NEGRO); P.caja(m, s - 0.03, s + 0.03, g - 0.1, g + 0.85, -0.1, -0.05, NEGRO); P.caja(m, s - 0.03, s + 0.03, g + 0.38, g + 0.42, -0.1, 0.36, NEGRO); } }); const [a, , b] = P.en(-0.9, 0, 0.1), [c, , e] = P.en(0.9, 0, 0.1); segs.push([a, b, c, e]); };
  /** Azulejo con el nombre de la calle. */
  /** Rótulo de calle pegado a la fachada: `y` es el centro sobre el suelo. Mosaico blanco con cenefa azul y escudo dorado, chapa azul, plancha municipal de metal satinado con su escudo, o azulejo corrido. */
  const rotulo = (x: number, z: number, y0: number, tipo: 'mosaico' | 'chapa' | 'plancha' | 'azulejo', l: string[], sale = 0) => { const q = pegada(x, z, y0 + 0.3); if (!q) return; const { P } = q, y = q.g + y0, [w, h] = { mosaico: [0.27, 0.2], chapa: [0.34, 0.14], plancha: [0.25, 0.155], azulejo: [0.42, 0.075] }[tipo], s = Math.max(w + 0.03, Math.min(P.L - w - 0.03, q.s)), g: 1 | -1 = P.ux * P.nz - P.uz * P.nx > 0 ? 1 : -1, d = sale + 0.018, t = (k: string, u: number, v: number, hh: number, c: string) => { const an = [...k].reduce((n, ch) => n + (GLIFOS[ch]?.[0] ?? 0.4), 0), mx = 2 * (w - Math.abs(u) - 0.035); texto(P, k, s + u * g, y + v, Math.min(hh, mx / an), d + 0.005, c, g); };
    const r = (u0: number, u1: number, v0: number, v1: number, dd: number, c: string) => P.plano(m, s + Math.min(u0 * g, u1 * g), s + Math.max(u0 * g, u1 * g), y + v0, y + v1, dd, c);
    m.con(tipo === 'plancha' ? MAT.metal : MAT.baldosa, () => {
      const [canto, fondo] = { mosaico: ['#5b6f96', '#e6e3da'], chapa: ['#d5d8d8', '#54749f'], plancha: ['#8f8b80', '#b9b5a8'], azulejo: ['#3f5a8a', '#e3ebee'] }[tipo]; P.caja(m, s - w, s + w, y - h, y + h, 0, d, canto); const b = tipo === 'mosaico' ? 0.004 : 0.01; r(-w + b, w - b, -h + b, h - b, d + 0.002, fondo);
      if (tipo === 'mosaico') { for (let k = 0; k < 13; k++) for (const v of [-h + 0.018, h - 0.018]) r(-w + 0.012 + k * 0.0405, -w + 0.032 + k * 0.0405, v - 0.009, v + 0.009, d + 0.0035, '#4a6394'); for (let k = 1; k < 9; k++) for (const u of [-w + 0.018, w - 0.018]) r(u - 0.009, u + 0.009, -h + 0.012 + k * 0.0405, -h + 0.032 + k * 0.0405, d + 0.0035, '#4a6394'); }
      if (tipo === 'azulejo') for (let k = 0; k < 20; k++) for (const v of [-h + 0.014, h - 0.014]) r(-w + 0.014 + k * 0.0413, -w + 0.034 + k * 0.0413, v - 0.004, v + 0.004, d + 0.0035, '#7d93b5');
      if (tipo === 'plancha') { r(-w + 0.02, w - 0.02, h - 0.024, h - 0.02, d + 0.0035, '#6d6a61'); r(-w + 0.02, w - 0.02, -h + 0.02, -h + 0.024, d + 0.0035, '#6d6a61'); r(-w + 0.02, -w + 0.024, -h + 0.02, h - 0.02, d + 0.0035, '#6d6a61'); r(w - 0.024, w - 0.02, -h + 0.02, h - 0.02, d + 0.0035, '#6d6a61'); }
      // Escudo: corona y campo.
      if (tipo === 'mosaico') { r(-w + 0.055, -w + 0.125, 0.045, 0.11, d + 0.004, '#a98a3e'); r(-w + 0.05, -w + 0.13, 0.115, 0.132, d + 0.004, '#8c6f2e'); for (const u of [0.055, 0.084, 0.113]) r(-w + u, -w + u + 0.012, 0.132, 0.15, d + 0.004, '#8c6f2e'); }
      if (tipo === 'plancha') { r(-w + 0.04, -w + 0.072, h - 0.085, h - 0.05, d + 0.004, '#4d4a43'); r(-w + 0.044, -w + 0.068, h - 0.046, h - 0.038, d + 0.004, '#4d4a43'); }
      if (tipo === 'chapa') { r(-0.2, 0.2, -0.085, -0.075, d + 0.004, '#e9ebea'); r(0.2, 0.225, -0.095, -0.065, d + 0.004, '#e9ebea'); }
    });
    if (tipo === 'mosaico') { t(l[0], 0.05, 0.06, 0.075, '#2b3b58'); if (l[1]) t(l[1], 0, -0.045, 0.06, '#2b3b58'); if (l[2]) t(l[2], 0, -0.13, 0.05, '#2b3b58'); }
    else if (tipo === 'chapa') t(l[0], 0, -0.03, 0.1, '#e9ebea'); else if (tipo === 'azulejo') t(l[0], 0, -0.032, 0.085, '#2b3b58');
    else l.forEach((k, i) => t(k, 0.02, ((l.length - 1) / 2 - i) * 0.075 - 0.022, 0.05, '#3a3832')); };
  /** Disco de limitación de peso, atornillado a la fachada: borde rojo, fondo blanco y «5 t». */
  const cincoT = (x: number, z: number, y0: number, r = 0.27) => { const q = pegada(x, z, y0 + 0.3); if (!q) return; const { P } = q, g: 1 | -1 = P.ux * P.nz - P.uz * P.nx > 0 ? 1 : -1, [cx, , cz] = P.en(q.s, 0, 0), Q = new Pared(cx, cz, P.ux, P.uz, 1); Q.nx = P.nx; Q.nz = P.nz; const y = q.g + y0;
    m.con(MAT.metal, () => { P.caja(m, q.s - 0.03, q.s + 0.03, y - 0.12, y + 0.12, 0, 0.04, '#8d9194'); disco(Q, y, r, 0.045, '#a03a35'); }); m.con(MAT.plastico, () => disco(Q, y, r * 0.76, 0.049, BLANCO)); texto(Q, '5', -0.04 * g, y - 0.1, 0.2, 0.054, NEGRO, g); texto(Q, 't', 0.09 * g, y + 0.01, 0.1, 0.054, NEGRO, g); };

  // ==== Lo visto ====
  // Faroles de pared.
  for (const [x, z] of [[259.7, -111.4], [232, -88.2], [232.9, -145], [190.9, -76.8], [200.4, -68.4], [201.1, -91.7], [150.6, -0.5], [155.6, -12.9], [123.8, 29.2], [178.3, 94], [213, 122.2], [203, 113.8], [206.4, 131.3], [211.3, 155.8], [227.5, 60.1], [212.6, -113.5], [-9.4, -121.5], [-23.4, -78.4], [-6.7, -150], [142.4, 139.8], [154.4, 260.4], [-26.1, 19.9], [-24.4, 31.5], [-16, -101.6], [119.7, 238.6], [16.2, -128]] as P2[]) { const q = pegada(x, z, 4.6); if (q) colgar(q.P, q.s, q.g); }
  // Diseminados 24: en la esquina derecha y más alta que las demás (foto del Catastro).
  { const q = pegada(238.2, 301.5, 5.6); if (q) colgar(q.P, q.s, q.g, 4.8); }
  // Cruce de la avenida de Aragón con la carretera: paso de peatones, bancos y señales.
  cebra(214.5, 147, 4); { const n = alBorde(210, 143.6), s = alBorde(220, 148.4); peatones(n[0], n[1], [n[0] + 0.6, n[1] - 9]); peatones(s[0], s[1], [s[0] - 0.6, s[1] + 9]); }
  { const p = alBorde(220.3, 168.1); resalto40(p[0], p[1], [p[0] - 1.6, p[1] + 9]); } { const p = libre([207.3, 113.4], [207, 125]); galones(p[0], p[1], [207, 125]); }
  banco(222.9, 122.9, [221, 127]); banco(219.1, 141.9, [215, 142]);
  // Plaza del palacio: panel del conjunto señorial, con postes blancos y cabeza en arco (foto de abril de 2026). Del texto pequeño, que no se lee, van solo los renglones.
  { const P = hacia(-26.2, 12.3, [-20, 11.4]), g = suelo(-26.2, 12.3), B = '#e8e8e4', MOR = '#4b4169';
    m.con(MAT.metal, () => { for (const o of [-0.45, 0.45]) P.caja(m, o - 0.045, o + 0.045, g - 0.3, g + 2.02, -0.045, 0.045, B); P.caja(m, -0.42, 0.42, g + 0.72, g + 2.02, -0.02, 0.02, '#d9dcdc');
      for (let k = 0; k < 10; k++) { const a = -0.49 + 0.098 * k, b = a + 0.098, h = (q: number) => g + 2.02 + 0.1 * (1 - (q / 0.49) ** 2); m.quad(P.en(a, g + 2.02, 0.045), P.en(b, g + 2.02, 0.045), P.en(b, h(b), 0.045), P.en(a, h(a), 0.045), B, [P.nx, 0, P.nz]); m.quad(P.en(a, g + 2.02, -0.045), P.en(b, g + 2.02, -0.045), P.en(b, h(b), -0.045), P.en(a, h(a), -0.045), B, [-P.nx, 0, -P.nz]); m.quad(P.en(a, h(a), -0.045), P.en(b, h(b), -0.045), P.en(b, h(b), 0.045), P.en(a, h(a), 0.045), B, [0, 1, 0]); } });
    m.con(MAT.plastico, () => { P.plano(m, -0.4, 0.4, g + 0.84, g + 2.0, 0.024, MOR); P.plano(m, -0.4, 0.4, g + 0.74, g + 0.84, 0.024, '#dfe2e4'); P.plano(m, -0.29, 0.29, g + 1.56, g + 1.83, 0.027, '#5fa3b8');
      // Silueta del pueblo: caserío, torre de la iglesia y torreón.
      for (const [a, b, h] of [[-0.29, 0.29, 0.05], [-0.16, -0.12, 0.2], [-0.12, 0.02, 0.12], [0.02, 0.12, 0.09], [0.14, 0.18, 0.15]]) P.plano(m, a, b, g + 1.56, g + 1.56 + h, 0.03, '#2d5f77');
      for (let k = 0; k < 13; k++) P.plano(m, -0.33, 0.33 - (k % 4 === 3 ? 0.25 : 0.02 * (k % 3)), g + 1.49 - k * 0.026, g + 1.5 - k * 0.026, 0.027, '#b9b2cc');
      for (const [a, b, c] of [[-0.34, -0.13, '#8a9a78'], [-0.105, 0.105, '#5d7f8a'], [0.13, 0.34, '#4d86bf']] as [number, number, string][]) { P.plano(m, a, b, g + 0.9, g + 1.12, 0.027, c); P.plano(m, a + 0.05, b - 0.06, g + 0.9, g + 1.04, 0.03, '#c9bba2'); } });
    texto(P, 'CONJUNTO SEÑORIAL', 0, g + 1.89, 0.044, 0.03, '#f0ece2', P.ux * P.nz - P.uz * P.nx > 0 ? 1 : -1);
    segs.push([-26.2 - 0.06, 12.3 - 0.46, -26.2 + 0.06, 12.3 + 0.46]); }
  reductor(123.4, 31.2, true); reductor(232.5, -141.8, false); reductor(43.9, -59.8, true, d.calles.filter((c) => /Fueros de Arag/.test(c.nombre ?? '')));
  // Esquina de Mínguez, Fueros, Artal y Aragón (Street View de enero de 2025).
  rotulo(115.3, 27.38, 3.3, 'mosaico', ['CALLE', 'SANTIAGO MINGUEZ', '(ANTES CALLE MAYOR)']); rotulo(115.71, 26.12, 3.3, 'mosaico', ['CALLE', 'FUEROS DE ARAGON']);
  rotulo(120.09, 22.99, 3.7, 'mosaico', ['AVENIDA', 'GREGORIO ARTAL MOLINOS', '(ANTES CALLE DEL RABAL)']); rotulo(120.13, 22.96, 4.35, 'chapa', ['TELÉFONOS']); rotulo(120.18, 31.62, 3.45, 'mosaico', ['AVENIDA', 'DE ARAGON']);
  // Planchas municipales y azulejo: fotos del Catastro. La de Artal 1, de cara a Nieves, existe pero no se lee: va sin texto.
  rotulo(156.7, -11.55, 3.55, 'plancha', []); rotulo(2.83, 41.54, 3.6, 'plancha', ['Calle', 'Tradiciones']); rotulo(43.16, -12.4, 3.9, 'plancha', ['Calle', 'Frontón']);
  rotulo(203.6, 129.2, 3.9, 'plancha', ['Avenida', 'de', 'Aragón']); rotulo(219.65, 141.4, 3.2, 'plancha', ['Avenida', 'de la', 'Virgen']); rotulo(-37.1, -45.3, 2.78, 'azulejo', ['El Barranco']); { const q = pegada(-37.1, -45.3, 2.6); if (q) placa(m, q.P, [], 21, q.g, undefined, { en: 'pared', a: q.P.L - q.s, b: 2.42, est: 'b' }); }
  cincoT(150.15, 2.75, 3.5); cincoT(-37.6, 95.38, 2.65);
  // Fueros norte: contenedores al final del muro de piedra (sitio aproximado).
  m.con(MAT.plastico, () => { for (const [x, z, c, t] of [[4.7, -175.6, '#c9a227', '#a98618'], [5.3, -173.6, '#2f6a3c', '#27572f'], [5.9, -171.6, '#2a5d9a', '#244f84']] as [number, number, string, string][]) { const P = hacia(x, z, [x - 9.6, z + 2.6]), g = suelo(x, z);
    P.caja(m, -0.66, 0.66, g + 0.12, g + 1.2, -0.5, 0.5, c); P.caja(m, -0.7, 0.7, g + 1.2, g + 1.32, -0.54, 0.54, t); for (const q of [-0.5, 0.5]) P.caja(m, q - 0.07, q + 0.07, g, g + 0.14, 0.2, 0.36, NEGRO); const [a, , b] = P.en(-0.66, 0, 0), [e, , f] = P.en(0.66, 0, 0); segs.push([a, b, e, f]); } });
  // Entradas del pueblo.
  { const p = [392.05, -370.7]; flecha(p[0], p[1], [399.9, -363.7], ['LETUX', 'SAMPER']); flecha(402.05, -370.95, [401.95, -363.7], ['6  AZUARA'], false, 1.2); flecha(403.45, -370.92, [403.35, -363.7], ['BELCHITE  9'], true, 1.2); } { const p = alBorde(370.6, -335.8, 0.8), e = eje(...p); poblado(p[0], p[1], [p[0] + e.u[0] * 9, p[1] + e.u[1] * 9], 'LETUX'); }
  // Postes de hormigón con luz y su tendido.
  const virgen = [[177.9, 356.4], [171.6, 388], [166.3, 416.3], [147.9, 454.5]].map(([x, z]) => posteLuz(x, z)); for (let k = 0; k + 1 < virgen.length; k++) cable(virgen[k], virgen[k + 1], 0.55);
  posteLuz(180.2, 351.4, 7, true, false); posteLuz(106.1, 223.9, 7, true, false);
  posteLuz(380.1, -323.1); cable(posteLuz(292.7, -217.3), posteLuz(268, -194.7), 0.6);
  const carr = [posteLuz(282.3, -67.8), posteLuz(290.6, -102.4), posteLuz(297, -133.1)]; cable(carr[0], carr[1], 0.6); cable(carr[1], carr[2], 0.45);
  // Camino del Cementerio, acera sur delante del solar: dos postes de madera juntos, el árbol en su alcorque y el cable hacia las casas (Street View, enero de 2025; sitio estimado a un metro).
  { const C = '#6b5a4a', en = (x: number, z: number, h: number, dx: number): V3 => { const g = suelo(x, z); m.con(MAT.madera, () => { for (let i = 0; i < 4; i++) { const r = 0.13 - i * 0.012, q = 0.13 - (i + 1) * 0.012, a = (h * i) / 4, b = (h * (i + 1)) / 4; for (let k = 0; k < 8; k++) { const u = (k * Math.PI) / 4, v = u + Math.PI / 4, f = (t: number, R: number, y: number): V3 => [x + dx * (y / h) + Math.cos(t) * R, g + y - (y ? 0 : 0.4), z + Math.sin(t) * R]; m.quad(f(u, r, a), f(v, r, a), f(v, q, b), f(u, q, b), C, [Math.cos(u + 0.39), 0, Math.sin(u + 0.39)]); } } }); segs.push([x - 0.14, z, x + 0.14, z], [x, z - 0.14, x, z + 0.14]); return [x + dx, g + h - 0.2, z]; };
    en(264.1, 312.6, 7.6, 0.35); const p = en(264.6, 312.95, 7.8, 0.45); const q = pegada(273.5, 316.5, 5.2); if (q) cable(p, q.P.en(q.s, q.g + 5, 0.05), 0.2);
    const x = 265.9, z = 313.15, g = suelo(x, z) + 0.13 + 0.12, u: P2 = [0.92, 0.39]; m.con(MAT.tierra, () => losa(m, () => g, x, z, ...u, 0.9, 0.9, 0.012, () => '#5b4a3a', 1)); m.con(MAT.hormigon, () => { for (const [a, b, l, f] of [[0, 0.48, 1.04, 0.08], [0, -0.48, 1.04, 0.08], [0.48, 0, 0.08, 0.88], [-0.48, 0, 0.08, 0.88]]) prisma(m, x + u[0] * a - u[1] * b, z + u[1] * a + u[0] * b, ...u, l, f, g - 0.05, g + 0.03, '#8b8478'); }); }
  // Cables que cruzan de casa a casa.
  cruce([222, 118], [199, 110], 5.6, 0.35, true); cruce([222, 119], [204, 138], 5.6, 0.35); cruce([167.5, 92.3], [171.7, 85.7], 5.2, 0.15); cruce([231.4, -133], [225.7, -137.5], 5.4, 0.18); cruce([209, 224], [215.6, 227], 5.2, 0.15);
  mallaVistas(suelo, m, segs);
}
