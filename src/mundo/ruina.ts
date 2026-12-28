/** Parte trasera del palacio de Lazán, en ruina, y lo que rodea al torreón: cuartos abiertos, vigas, escombros, ladera y muros de contención.
 *  Planta: foto aérea del IGN. Alturas y huecos: calculados cruzando fotos de la calle de enero de 2025 (unos 40 cm de margen). Alturas absolutas. */
import { alturaTerreno, azar, dentro, registrarSuelo, type Datos } from '../datos';
import { MAT, type Malla, type V3 } from './malla';
import type { Segmento } from './edificios';
import { cuadro, LABRADA, LADRILLO, obra, type P2, Plano, tono, tubo } from './obra';
/** Mampostería con foto real de piedra. */
const MAMPUESTO = 2;

const REVOCO = 7, YESO = '#cbbba0', ROSADO = '#c0a088', LAD = '#a5775a', MIN = '#ad9270', TIERRA = '#957b5b', VIGA = ['#5b4b3d', '#6c5a49', '#4b3f35', '#7a6855'], ACERO = '#3a2a27', BLOQUE = '#a3a29e', NEGRO = '#1f1a17', PIEDRAS = ['#b9a27f', '#a78f6c', '#c7b492', '#9a8567', '#b08a68'];
const r1 = (k: number, s = 0) => azar(k * 7.31 + s * 13.7), entre = (a: number, b: number, t: number) => a + (b - a) * t;
const ruido = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g), h = (a: number, b: number) => azar(a * 157.3 + b * 311.7); return entre(entre(h(i, j), h(i + 1, j), u), entre(h(i, j + 1), h(i + 1, j + 1), u), w); };
const linea = (l: P2[], s: number) => { for (let k = 0; k + 1 < l.length; k++) if (s <= l[k + 1][0]) return entre(l[k][1], l[k + 1][1], (s - l[k][0]) / (l[k + 1][0] - l[k][0] || 1)); return l[l.length - 1][1]; };

/** Pie de la contención de la calle, de la esquina sur hacia el norte, y cota de su coronación en cada punto. */
const PIE: P2[] = [[-63.8, 55.9], [-66, 51.9], [-67.8, 47.6], [-69, 41.5], [-70, 35.2], [-70.8, 27.5]], CORONA = [-0.95, -0.95, -1, -1.1, -1.35, -1.75];
const SUR: P2[] = [[-63.8, 55.9], [-54.1, 52.3], [-40.7, 46.8], [-28.5, 44.4]], CIMA = [-0.95, -0.85, -0.55, -0.35], PASO = 0.55;
const LADERA = [-71.2, -2, -58, -1.2, -53.7, 2.8, -56, 16.2, -57.4, 28, -57.5, 29.2, -50.1, 29.4, -50.1, 46, -40, 45.4, -28.8, 43.9, -28.6, 44.3, -40.8, 46.6, -54.2, 52.05, -63.5, 55.5, -65.6, 51.7, -67.4, 47.4, -68.6, 41.4, -69.6, 35.1, -70.4, 27.4, -71.6, 22, -71.9, 12, -71.6, 4];

export function ruina(m: Malla, d: Malla, D: Datos, segs: Segmento[]) {
  const O = obra(m, d), T = (x: number, z: number) => alturaTerreno(D, x, z);
  const choque = (a: P2, b: P2) => segs.push([a[0], a[1], b[0], b[1]]);
  const cara = (P: Plano, tipo: number, f: () => void) => { if (tipo > 40) P.con(m, tipo, f); else { m.marco = { ox: P.a[0], oz: P.a[1], ux: P.u[0], uz: P.u[2], tipo, L: P.L, g: P.cota }; f(); m.marco = null; } };
  /** Piedra suelta de ocho esquinas movidas: ninguna sale igual. */
  const piedra = (M: Malla, c: V3, r: number, sem: number, chata = 0.62) => { const g = r1(sem, 1) * 6.28, C = Math.cos(g), S = Math.sin(g), col = tono(PIEDRAS[Math.floor(r1(sem, 2) * 5)], r1(sem, 3), 0.16);
    const v = Array.from({ length: 8 }, (_, k): V3 => { const j = (q: number) => 0.62 + 0.5 * r1(sem + k * 3.1, q), x = (k & 1 ? 1 : -1) * r * j(4) * 0.8, y = (k & 2 ? 1 : -1) * r * chata * j(5) * 0.8, z = (k & 4 ? 1 : -1) * r * j(6) * 0.62; return [c[0] + x * C - z * S, c[1] + y, c[2] + x * S + z * C]; });
    M.con(MAT.piedra, () => { for (const [a, b, e, f] of [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]) { const n: V3 = [0, 1, 2].map((i) => (v[a][i] + v[b][i] + v[e][i] + v[f][i]) / 4 - c[i]) as V3; M.quad(v[a], v[b], v[e], v[f], col, n); } }); };
  const viga = (a: V3, b: V3, r = 0.09, k = 0, M = m) => M.con(MAT.madera, () => tubo(M, [a, b], r, tono(VIGA[k % 4], r1(k, 9), 0.15), 4, r * 0.92));

  type Muro = { c: string; t: number; ci?: string; ti?: number; g?: number; q?: [number, number, number, number][]; roto?: number; pie?: number; choca?: boolean; sem?: number };
  /** Muro sin cubierta de grueso real. `cima` son puntos [s, cota]; el remate se rompe a bocados sobre esa línea. Huecos: [s0, s1, cota de abajo, cota de arriba]. */
  const muro = (a: P2, b: P2, cima: P2[], o: Muro) => {
    const P = new Plano(a, b, 0, (o.pie ?? Math.min(T(...a), T(...b)))), Q = new Plano(b, a, 0, P.cota), L = P.L, g = (o.g ?? 0.5) / 2, sem = o.sem ?? a[0] + b[1], ro = o.roto ?? 0.7, abajo = P.cota - 1.2, S: number[] = [0];
    for (let k = 0; S[S.length - 1] < L - 0.3; k++) S.push(Math.min(L, S[S.length - 1] + 0.16 + 0.34 * r1(k, sem)));
    if (S[S.length - 1] < L) S.push(L);
    const H = S.slice(0, -1).map((s, k) => { const mordida = ruido(s * 0.55 + sem, 3.7) ** 2, h = linea(cima, (s + S[k + 1]) / 2) - ro * (1.25 * mordida + 0.38 * r1(k, sem + 2)); let y = h; for (const [s0, s1, , h1] of o.q ?? []) if (S[k + 1] > s0 - 0.12 && s < s1 + 0.12) y = Math.max(y, h1 + 0.16); return y; });
    const borde: P2[] = [[0, abajo], [L, abajo]]; for (let k = H.length - 1; k >= 0; k--) { const cae = (r1(k, sem + 5) - 0.5) * 0.12; borde.push([S[k + 1], H[k] - cae], [S[k], H[k] + cae]); }
    const hu = (o.q ?? []).map(([s0, s1, h0, h1], i): P2[] => [[s0, h0], [s1, h0 + 0.04], [s1 - 0.03, h1 - 0.05 * r1(i, sem)], [entre(s0, s1, 0.5), h1], [s0 + 0.02, h1 - 0.04]]), inv = (l: P2[]) => l.map(([s, h]): P2 => [L - s, h]);
    cara(P, o.t, () => P.pano(m, borde, hu, g, o.c, g * 2)); cara(Q, o.ti ?? o.t, () => Q.pano(m, inv(borde), hu.map(inv), g, o.ci ?? o.c));
    P.con(m, LABRADA, () => { H.forEach((h, k) => { const cae = (r1(k, sem + 5) - 0.5) * 0.12, c = tono(MIN, r1(k, sem + 6), 0.2); m.quad(P.en(S[k], h + cae, g), P.en(S[k + 1], h - cae, g), P.en(S[k + 1], h - cae, -g), P.en(S[k], h + cae, -g), c, [0, 1, 0]);
      if (k + 1 < H.length) { const h2 = H[k + 1] + (r1(k + 1, sem + 5) - 0.5) * 0.12, h1 = h - cae; m.quad(P.en(S[k + 1], h1, g), P.en(S[k + 1], h2, g), P.en(S[k + 1], h2, -g), P.en(S[k + 1], h1, -g), c, P.dir(h2 > h1 ? -1 : 1, 0, 0)); } });
      });
    for (const [s, h, z] of [[0, H[0], -1], [L, H[H.length - 1], 1]]) { const e = P.en(s, 0, g * -z), f = P.en(s, 0, g * z), t0 = new Plano([e[0], e[2]], [f[0], f[2]], 0, P.cota), v = P.dir(z, 0, 0), t = t0.n[0] * v[0] + t0.n[2] * v[2] > 0 ? t0 : new Plano([f[0], f[2]], [e[0], e[2]], 0, P.cota); cara(t, o.t, () => t.rect(m, 0, t.L, abajo, h, 0, o.c)); }
    // Piedras sueltas en la coronación.
    H.forEach((h, k) => { if (r1(k, sem + 8) < 0.42) piedra(d, P.en((S[k] + S[k + 1]) / 2, h + 0.05, (r1(k, sem + 9) - 0.5) * g), 0.09 + 0.1 * r1(k, sem + 10), k + sem * 3); });
    if (o.choca !== false) for (const v of [g, -g]) { const e = P.en(0, 0, v), f = P.en(L, 0, v); choque([e[0], e[2]], [f[0], f[2]]); }
    return P;
  };
  /** Resto de revoco agarrado al muro: mancha de contorno roto, un poco por delante. */
  const costra = (P: Plano, s: number, h: number, w: number, a: number, v: number, c: string, sem: number, t = REVOCO) => { const n = 16, l = Array.from({ length: n }, (_, k): P2 => { const z = (k / n) * 6.2832, C = Math.cos(z), S = Math.sin(z), q = 1 / Math.max(Math.abs(C), Math.abs(S)), j = 0.78 + 0.26 * r1(k, sem); return [s + (C * q * w * j) / 2, h + (S * q * a * j) / 2]; }); cara(P, t, () => P.fondo(m, l, v + 0.022, c)); };
  const mechinales = (P: Plano, l: P2[], v: number) => d.con(MAT.liso, () => l.forEach(([s, h], k) => { const w = 0.05 + 0.03 * r1(k, s); P.rect(d, s - w, s + w, h - w, h + w * 1.2, v + 0.006, NEGRO); }));

  // ---------- ladera ----------
  const dl = (x: number, z: number, l: P2[]) => { let q = 1e9, k0 = 0, t0 = 0; for (let k = 0; k + 1 < l.length; k++) { const [ax, az] = l[k], ux = l[k + 1][0] - ax, uz = l[k + 1][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))), e = Math.hypot(x - ax - ux * t, z - az - uz * t); if (e < q) { q = e; k0 = k; t0 = t; } } return { q, k: k0, t: t0 }; };
  const orilla: P2[] = Array.from({ length: LADERA.length / 2 + 1 }, (_, k): P2 => [LADERA[(k * 2) % LADERA.length], LADERA[(k * 2 + 1) % LADERA.length]]);
  // Borde libre del norte: ahí no hay muro que sujete la tierra y tiene que morir a ras del camino.
  const LIBRE: P2[] = [[-70.4, 27.4], [-71.6, 22], [-71.9, 12], [-71.6, 4], [-71.2, -2], [-58, -1.2]];
  const sobre = (x: number, z: number) => { const t = T(x, z), e = dl(x, z, orilla).q, a = dl(x, z, PIE), b = dl(x, z, SUR), f = Math.min(1, e / 1.6);
    let y = t + 0.03 + f * (0.16 + 0.5 * ruido(x * 0.55, z * 0.55) + 0.2 * ruido(x * 1.9 + 9, z * 1.9) - (x < -66 && z < 27 ? 0.12 : 0));
    // Montones de escombro al pie de los muros y dentro de los cuartos caídos.
    for (const [cx, cz, r, h] of [[-54, 33, 3.4, 1.15], [-53.2, 39.5, 3.2, 1.35], [-55.6, 43, 2.4, 0.9], [-58.6, 23, 2.6, 0.7], [-58.4, 31, 2.8, 0.75], [-57.4, 14.5, 2.2, 0.5]]) { const q = Math.hypot(x - cx, z - cz) / r; if (q < 1) y += h * (1 - q * q) ** 2 * (0.75 + 0.5 * ruido(x * 1.3, z * 1.3)); }
    for (const [w, l] of [[a, CORONA], [b, CIMA]] as const) { const v = Math.max(0, w.q - (l === CORONA ? PASO * 2.4 : 0.4)), s0 = Math.min(1, dl(x, z, LIBRE).q / 3.4), k = Math.max(0, 1 - v / 4.5) * s0 * s0 * (3 - 2 * s0), top = entre(l[w.k], l[w.k + 1], w.t) - 0.1; if (k > 0 && top > y) y = entre(y, top, k * k * (3 - 2 * k)); }
    return Math.max(y, t + 0.02); };
  { const p = 0.6, x0 = -72, z0 = -2.4, nx = 73, nz = 98, V = new Float32Array((nx + 1) * (nz + 1)); for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) V[j * (nx + 1) + i] = sobre(x0 + i * p, z0 + j * p);
    const e = (i: number, j: number): V3 => [x0 + i * p, V[j * (nx + 1) + i], z0 + j * p];
    const col = (x: number, z: number) => tono(TIERRA, 0.55 * ruido(x * 0.8, z * 0.8) + 0.45 * ruido(x * 2.7, z * 2.7), 0.5), nor = (i: number, j: number): V3 => { const h = (a: number, b: number) => V[Math.max(0, Math.min(nz, b)) * (nx + 1) + Math.max(0, Math.min(nx, a))]; return [h(i - 1, j) - h(i + 1, j), 2 * p, h(i, j - 1) - h(i, j + 1)]; };
    m.con(MAT.tierra, () => { for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + 0.5) * p, z = z0 + (j + 0.5) * p; if (!dentro(x, z, LADERA)) continue; const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], c = q.map(([a, b]) => col(x0 + a * p, z0 + b * p)), n = q.map(([a, b]) => nor(a, b)), v = q.map(([a, b]) => e(a, b)); m.triSC(v[0], v[1], v[2], [n[0], n[1], n[2]], [c[0], c[1], c[2]]); m.triSC(v[0], v[2], v[3], [n[0], n[2], n[3]], [c[0], c[2], c[3]]);
      // Faldón de tierra en todo el contorno: la capa nunca enseña el hueco de debajo.
      for (const [g, h, a, b] of [[1, 0, 1, 2], [-1, 0, 3, 0], [0, 1, 2, 3], [0, -1, 0, 1]]) if (!dentro(x + g * p, z + h * p, LADERA) && (z < 27.6 ? x < -60 || z < 3 : false)) { const A = v[a], B = v[b], pie = (q: V3) => Math.min(q[1], T(q[0], q[2])) - 0.4; m.quad([A[0], pie(A), A[2]], [B[0], pie(B), B[2]], B, A, TIERRA, [g, 0, h]); } } });
    const xs = orilla.map((q) => q[0]), zs = orilla.map((q) => q[1]); registrarSuelo(D, { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), dentro: (x, z) => dentro(x, z, LADERA), y: sobre });
    { const B: P2[] = [[-70.75, 27.2], [-71.85, 22], [-72.15, 12], [-71.85, 4], [-71.5, -2.2]]; m.con(MAT.hormigon, () => { for (let k = 0; k + 1 < B.length; k++) { const [a, b] = [B[k], B[k + 1]], q = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(q / 1), nx = (b[1] - a[1]) / q, nz = -(b[0] - a[0]) / q, c = nx < 0 ? 1 : -1; for (let i = 0; i < n; i++) { const e = (f: number, v: number): P2 => [entre(a[0], b[0], f) + nx * c * v, entre(a[1], b[1], f) + nz * c * v], A = (i + 0.008) / n, Z = (i + 0.992) / n, y = (f: number, h: number) => T(...e(f, 0)) + h, t = tono('#b3ab9d', r1(i + k * 31, 61), 0.14), g = 0.16;
      const p = (f: number, v: number, h: number): V3 => { const w = e(f, v); return [w[0], y(f, h), w[1]]; }; m.quad(p(A, 0.08, -0.3), p(Z, 0.08, -0.3), p(Z, 0.07, g), p(A, 0.07, g), t, [nx * c, 0, nz * c]); m.quad(p(A, 0.07, g), p(Z, 0.07, g), p(Z, -0.45, g + 0.02), p(A, -0.45, g + 0.02), t, [0, 1, 0]); } } }); }
    // Piedra caída: mucha menuda y alguna grande, más junta al pie de los muros.
    for (let k = 0; k < 5200; k++) { const x = entre(-71.6, -50, r1(k, 21)), z = entre(-2, 55, r1(k, 22)); if (!dentro(x, z, LADERA) || dl(x, z, orilla).q < 0.35) continue; const cerca = z < 29 ? Math.max(0, 1 - (dl(x, z, [[-53.5, 3], [-56, 16.3], [-57.4, 28.5]]).q) / 5) : x > -58 ? 1 : 0.25; if (r1(k, 23) > 0.3 + 0.5 * cerca) continue; const r = 0.05 + 0.2 * r1(k, 24) ** 3 + (k % 61 === 0 ? 0.2 : 0); piedra(r > 0.2 ? m : d, [x, sobre(x, z) + r * 0.22, z], r, k); }
  }

  // ---------- fachada del oeste ----------
  const A: P2 = [-53.2, 3], u: P2 = [-0.1847, 0.9828], w = (s: number, hacia = 0): P2 => [A[0] + u[0] * s + u[1] * hacia, A[1] + u[1] * s - u[0] * hacia];
  { const F = new Plano(w(0), w(11.9), 0, 0.4), G = F.n[0] < 0 ? 1 : -1, P = G > 0 ? F : new Plano(w(11.9), w(0), 0, 0.4), X = (s: number) => (G > 0 ? s : 11.9 - s), caj = (a: number, b: number, h0: number, h1: number) => cuadro(Math.min(X(a), X(b)), Math.max(X(a), X(b)), h0, h1), alto = 10.55;
    const altas: [number, number, number, number][] = [[3.42, 4.32, 7.65, 8.95], [5.4, 6, 7.75, 8.3], [8.44, 9.46, 7.35, 9.15]], bajas: [number, number, number, number][] = [[4.16, 5.05, 3.8, 4.5], [7.63, 8.44, 3.8, 4.5]], hu = [...altas, ...bajas].map(([a, b, e, f]) => caj(a, b, e, f));
    P.con(m, LADRILLO, () => P.pano(m, cuadro(0, P.L, -2, alto), hu, 0, LAD, 0.42)); m.con(MAT.liso, () => hu.forEach((q) => P.fondo(m, q, -0.41, NEGRO)));
    // Revoco claro del piso alto, roto por abajo, y restos sueltos.
    { const n = 30, bajo = Array.from({ length: n + 1 }, (_, k): P2 => [(P.L * k) / n, 6.55 + 0.75 * (ruido(k * 0.5, 4) - 0.5) + 0.25 * (r1(k, 31) - 0.5)]); cara(P, REVOCO, () => P.pano(m, [...bajo, [P.L, alto], [0, alto]], hu.slice(0, 3), 0.024, '#bcab99')); }
    ([[2.2, 4.4, 2.6, 3.2, '#b7a48f'], [1.8, 2.2, 2.4, 1.6, '#c1b09c'], [7.2, 2.7, 1.8, 1.3, '#b9a693'], [4.7, 3, 1.4, 1, '#c4b49f']] as const).forEach(([s, h, a, b, c], k) => costra(P, X(s), h, a, b, 0, c, 40 + k));
    ([[6.2, 4.3, 0.55, 4], [9.2, 4.2, 0.5, 3.8]] as const).forEach(([s, h, a, b], k) => costra(P, X(s), h, a, b, 0.004, '#8f8a83', 50 + k, 3));
    m.con(MAT.enfoscado, () => { P.rect(m, Math.min(X(11.1), X(11.75)), Math.max(X(11.1), X(11.75)), 1.6, 3.95, 0.03, '#b3aa98'); });
    // Esquinas rehechas con bloque de hormigón.
    m.con(MAT.hormigon, () => { for (const [a, b, h0, h1] of [[0, 0.85, 0.2, alto], [10.75, 11.9, 6.7, alto - 0.05]]) for (let h = h0, k = 0; h < h1 - 0.05; h += 0.2, k++) for (let s = a - (k % 2) * 0.2; s < b - 0.02; s += 0.4) { const s0 = Math.max(a, s) + 0.006, s1 = Math.min(b, s + 0.4) - 0.006; if (s1 - s0 > 0.05) P.caja(m, Math.min(X(s0), X(s1)), Math.max(X(s0), X(s1)), h + 0.006, Math.min(h1, h + 0.194), 0, 0.045, tono(BLOQUE, r1(k * 5 + s * 3, 33), 0.16)); } });
    d.con(MAT.madera, () => altas.forEach(([a, b, e, f], k) => { if (k === 1) return; const s0 = Math.min(X(a), X(b)), s1 = Math.max(X(a), X(b)); P.caja(d, s0, s1, f - 0.09, f, -0.3, -0.05, '#5d5044'); P.caja(d, s0, s0 + 0.07, e, f, -0.3, -0.2, '#5d5044'); P.caja(d, s1 - 0.07, s1, e, f, -0.3, -0.2, '#5d5044'); }));
    mechinales(P, Array.from({ length: 11 }, (_, k): P2 => [0.8 + k + 0.3 * r1(k, 3), 5.35 + 0.1 * r1(k, 4)]), 0.004); choque(w(0), w(11.9));
    // Tejado viejo a un agua que sube hacia el patio, y muro de bloque que lo cierra al sur.
    const fon = (s: number, q: number): V3 => { const p = w(s, q); return [p[0], alto + 0.12 + q * 0.235, p[1]]; }, n = 24; m.con(MAT.teja, () => { for (let k = 0; k < n; k++) { const a = -0.15 + (12.05 * k) / n, b = -0.15 + (12.05 * (k + 1)) / n; m.quad(fon(a, -0.32), fon(b, -0.32), fon(b, 7.2), fon(a, 7.2), tono('#a78b70', r1(k, 35), 0.12), [0, 1, 0]); } }); m.con(MAT.madera, () => m.quad(fon(-0.15, -0.3), fon(11.9, -0.3), fon(11.9, 0), fon(-0.15, 0), '#6d5a48', [0, -1, 0]));
    O.tejas(P, 0, P.L, alto + 0.12, 0.36, 0.235, ['#9a7d62', '#8b715a', '#aa8c70', '#7d6854']);
    for (const s of [0.05, 11.75]) { const a = w(s, 0), b = w(s, 7.2), J = new Plano(a, b, 0, 0.5), K = J.n[2] * (s > 5 ? 1 : -1) > 0 ? J : new Plano(b, a, 0, 0.5), y = (q: number) => alto + 0.1 + q * 0.235, dcha = K === J; cara(K, s > 5 ? 3 : 2, () => K.pano(m, [[0, -1], [K.L, -1], [K.L, dcha ? y(7.2) : y(0)], [0, dcha ? y(0) : y(7.2)]], [], 0.02, s > 5 ? '#a9a59c' : MIN)); choque(a, b); }
    // Apeo de acero: tres pórticos inclinados con dos carreras.
    m.con(MAT.metal, () => { const E = (s: number, h: number, v: number) => P.en(X(s), h, v), sue = (s: number, v: number) => { const p = E(s, 0, v); return sobre(p[0], p[2]) - 0.15; }; for (const s of [4.5, 7.65, 10.85]) { P.caja(m, X(s) - 0.1, X(s) + 0.1, 9.15, 9.95, 0.03, 0.12, ACERO); P.caja(m, X(s) - 0.1, X(s) + 0.1, 6.1, 6.7, 0.03, 0.12, ACERO); tubo(m, [E(s, 9.6, 0.15), E(s, sue(s, 3.5), 3.5)], 0.115, ACERO, 4); tubo(m, [E(s, 6.4, 0.15), E(s, sue(s, 2.7), 2.7)], 0.1, ACERO, 4); for (const f of [0.38, 0.74]) { const a = E(s, entre(9.6, sue(s, 3.5), f), entre(0.15, 3.5, f)), b = E(s, entre(9.6, sue(s, 3.5), f) + 0.5, 0.12 + (f > 0.5 ? 1 : 0)); tubo(m, [a, b], 0.06, ACERO, 4); } }
      for (const [h, v] of [[6.55, 1.35], [3.7, 2.35]]) tubo(m, [E(4, h, v), E(11.35, h, v)], 0.12, ACERO, 4); });
  }
  // Tramo sin tejado: ladrillo hasta la mitad y mampostería después.
  const o1 = muro(w(24.6), w(11.9), [[0, 6.2], [1.2, 6.4], [3.4, 6.5], [4.4, 6.35], [5.6, 5.5], [7, 5.75], [8.4, 5.95], [9.6, 6.5], [11.6, 6.95], [12.7, 7.4]], { c: LAD, t: LADRILLO, ci: ROSADO, ti: REVOCO, g: 0.6, pie: 0.7, roto: 0.55, sem: 4, q: [[10.05, 10.8, 4.5, 5.3], [9.1, 9.55, 4.5, 5.05], [8.25, 9.1, 2.6, 4.1], [6.75, 7.65, 3, 3.95], [2.1, 2.9, 3.35, 4.2]] });
  { const P = o1.n[0] < 0 ? o1 : null; if (P) { const b = Array.from({ length: 19 }, (_, k): P2 => [6.2 + 0.5 * (ruido(k * 0.6, 8) - 0.5), -0.6 + k * 0.36]); cara(P, MAMPUESTO, () => { P.pano(m, [[0.05, -0.6], ...b.filter((q) => q[1] < 5), [5.6, 5], [0.05, 5.3]], [cuadro(2.1, 2.9, 3.35, 4.2)], 0.33, MIN); }); costra(P, 5, 3.6, 2, 2, 0.33, '#c6baa6', 61); costra(P, 0.9, 4, 1.3, 2.2, 0.33, '#c2ae90', 62); costra(P, 11.6, 4.3, 1.4, 2.4, 0.3, '#b49e86', 63); costra(P, 9.6, 3.3, 0.7, 1.6, 0.3, '#bba890', 64);
      mechinales(P, [...Array.from({ length: 13 }, (_, k): P2 => [6.9 + k * 0.44, 4.28 + 0.05 * r1(k, 6)]), [1.4, 5.1], [3.3, 5.2], [4.4, 2.6]], 0.305); m.con(MAT.madera, () => { for (const [a, b, h] of [[9.95, 10.9, 5.3], [8.15, 9.2, 4.1], [2, 3, 4.2]]) P.caja(m, a, b, h, h + 0.13, 0.1, 0.35, '#5d4b3b'); }); } }

  // ---------- cuartos abiertos sobre la ladera ----------
  const atras = 4.3, H1 = 6.25, H2 = 9.15;
  muro(w(18.9, atras), w(11.9, atras), [[0, 12.3], [2, 12.6], [5, 12.4], [7, 12.2]], { c: '#cdb795', t: REVOCO, g: 0.4, pie: 1, roto: 0.4, sem: 9, q: [[2.6, 3.5, H1, 8.3]] });
  // Tabique partido que asoma, con el yeso claro a la vista.
  muro(w(18.9, 0.5), w(18.9, atras), [[0, 6.6], [0.5, 8.2], [1, 10.2], [1.7, 11.2], [2.4, 11.9], [3.8, 12.6]], { c: '#d6cab2', t: REVOCO, g: 0.24, pie: 1, roto: 0.75, sem: 12 });
  muro(w(24.4, atras + 0.2), w(24.4, 9.6), [[0, 12], [1.5, 11.8], [3.4, 11.1], [5.2, 10.4]], { c: ROSADO, t: REVOCO, g: 0.45, pie: 1, roto: 0.6, sem: 15, q: [[2, 2.9, H1, 8.2]] });
  muro(w(24.4, 0.5), w(24.4, atras), [[0, 6.3], [1.6, 5.4], [3.8, 7.6]], { c: MIN, t: MAMPUESTO, g: 0.5, pie: 0.8, roto: 0.8, sem: 17 });
  muro(w(19, 9.2), w(24.3, 9.2), [[0, 11.6], [5.4, 10.8]], { c: '#c9ae8d', t: REVOCO, g: 0.4, pie: 1, sem: 19 });
  // Pilar de ladrillo de la esquina y forjados de rollizos con el yeso descolgado.
  { const p = w(23.9, atras + 0.2), P = new Plano([p[0] - 0.3, p[1] + 0.3], [p[0] + 0.3, p[1] + 0.3], 0, 1); P.con(m, LADRILLO, () => { P.caja(m, 0, 0.6, 0.5, 12, -0.6, 0, '#b27f64'); });
    const pt = (s: number, q: number, h: number): V3 => { const e = w(s, q); return [e[0], h, e[1]]; };
    for (const [h, q0, q1] of [[H1, atras, 9.2], [H2, atras, 9.2], [11.95, atras - 0.1, 8]]) { viga(pt(18.8, q0 + 0.1, h), pt(24.3, q0 + 0.1, h + 0.06), 0.13, Math.round(h)); for (let q = q0 + 0.6, k = 0; q < q1; q += 0.52, k++) { const roto = h > 11 && r1(k, 71) < 0.3; viga(pt(18.9, q, h + 0.1), pt(roto ? 21.4 : 24.3, q + 0.05, h + (roto ? -0.5 : 0.12)), 0.075, k + 3); }
      if (h < 11) m.con(MAT.enfoscado, () => { for (let k = 0; k < 9; k++) { if (r1(k, h) < 0.25) continue; const q = q0 + 0.4 + k * 0.5; m.quad(pt(18.9, q, h + 0.19), pt(24.2 - 1.4 * r1(k, 72), q, h + 0.19), pt(24.2 - 1.4 * r1(k + 1, 72), q + 0.5, h + 0.19), pt(18.9, q + 0.5, h + 0.19), '#b7a488', [0, 1, 0]); m.quad(pt(18.9, q, h + 0.17), pt(22.8, q, h + 0.17), pt(22.8, q + 0.5, h + 0.17), pt(18.9, q + 0.5, h + 0.17), '#a18c72', [0, -1, 0]); } }); }
    // Restos del suelo del cuarto del norte: carrera vieja y maderos que cuelgan.
    viga(pt(12, atras - 0.35, H2 + 0.2), pt(18.8, atras - 0.35, H2 + 0.1), 0.11, 2); viga(pt(12, atras - 0.4, 12.1), pt(18.2, atras - 0.6, 12.35), 0.14, 0); for (const [s, a, b, k] of [[14, 8.6, 12.1, 1], [15.1, 9, 12.15, 2], [15.9, 9.2, 12.2, 3], [17, 6.4, 9.3, 0]]) viga(pt(s, atras - 0.65, b), pt(s + 0.35, atras - 0.9, a), 0.07, k);
    viga(pt(19.6, 2.8, 11.3), pt(17, 0.6, 13.9), 0.12, 1); viga(pt(20.4, 1.2, 6.2), pt(22.2, 4.6, 9.3), 0.09, 2); viga(pt(21.6, 0.9, 6.3), pt(23.2, 4.4, 8.2), 0.08, 3); viga(pt(20.8, 5.2, 12.3), pt(23.4, 3.6, 12.9), 0.09, 0); viga(pt(22, 6.4, 12.2), pt(24.4, 5.4, 12.8), 0.08, 1);
    d.con(MAT.metal, () => { const a = pt(16.7, atras - 0.2, 12.2), b: V3 = [a[0] - 0.4, 14.2, a[2] + 0.1]; tubo(d, [a, b], 0.02, '#77736c', 5); for (let k = 0; k < 6; k++) { const f = 0.6 + k * 0.07, q = [0, 1, 2].map((i) => entre(a[i], b[i], f)) as V3; tubo(d, [[q[0] - 0.3, q[1], q[2] - 0.5], [q[0] + 0.3, q[1] + 0.08, q[2] + 0.5]], 0.008, '#8b877f', 4); } });
    // Cascote amontonado sobre los forjados.
    for (let k = 0; k < 70; k++) { const s = entre(19.2, 24, r1(k, 81)), q = entre(atras + 0.5, 8.8, r1(k, 82)), h = k % 2 ? H1 : H2; piedra(d, pt(s, q, h + 0.26), 0.06 + 0.14 * r1(k, 83), k + 900); }
  }

  // ---------- resto de la planta ----------
  muro([-53.3, 2.8], [-35, 4.9], [[0, 11.2], [6, 12], [8, 10.4], [13, 9.6], [18.5, 10]], { c: MIN, t: MAMPUESTO, g: 0.55, roto: 0.8, sem: 23, q: [[9.5, 10.3, 5.4, 6.8], [13.6, 14.4, 5.4, 6.8]] });
  muro([-46.1, 4], [-47.6, 28.6], [[0, 12], [11.8, 12.1], [12.6, 9.4], [18, 8.6], [24.7, 7.8]], { c: MIN, t: MAMPUESTO, ci: ROSADO, ti: REVOCO, roto: 0.9, sem: 25, q: [[5, 5.9, 4.2, 5.8], [15, 15.9, 4, 5.6], [20.5, 21.4, 3.2, 4.8]] });
  muro([-46.8, 16.4], [-34.4, 16.1], [[0, 8.6], [5, 7.4], [12.4, 8.3]], { c: '#bd9a70', t: MAMPUESTO, ci: YESO, ti: REVOCO, sem: 27, q: [[4, 4.9, 4, 5.6]] });
  muro([-47.3, 22.3], [-34, 22.4], [[0, 8], [6, 6.6], [13.3, 7.6]], { c: '#b99a76', t: REVOCO, sem: 29, q: [[8, 9, 1.4, 3.4]] });
  muro([-57.4, 28.9], [-37, 29.5], [[0, 5.2], [4, 5.9], [7.4, 8.4], [10, 7.4], [15, 5.2], [20.4, 4.4]], { c: MIN, t: MAMPUESTO, sem: 31, q: [[2.6, 3.4, 2.6, 3.8], [12, 12.9, 1.7, 3.6]] });
  // Muro alto del patio, con tres ventanas que dejan ver el cielo.
  const este = muro([-49.6, 46.4], [-49.7, 29.6], [[0, 11.6], [1.6, 12], [3.4, 11.2], [5.4, 9.7], [8, 9.4], [12, 9.1], [15.4, 9.2], [16.8, 8.9]], { c: '#bf977b', t: REVOCO, ci: '#ae7f60', ti: LADRILLO, g: 0.5, pie: 1, roto: 0.5, sem: 34, q: [[6.6, 7.8, 5.45, 8.75], [10.6, 11.7, 5.45, 8.5], [13.9, 14.7, 5.6, 8.2], [5.9, 6.7, 2.2, 3.4], [9.6, 10.6, 1.6, 3.6]] });
  { const S = este.n[0] < 0 ? 1 : -1; costra(este, 4, 6.5, 2.2, 3, 0.25 * S, YESO, 91); costra(este, 9.2, 4.4, 2.4, 1.6, 0.25 * S, '#cdbb9d', 92); costra(este, 12.8, 4, 1.6, 2.4, 0.25 * S, YESO, 93); mechinales(este, Array.from({ length: 15 }, (_, k): P2 => [1.4 + k, 5.05 + 0.06 * r1(k, 7)]), 0.25);
    const q = (z: number, x: number, h: number): V3 => [x, h, z]; viga(q(38.9, -49.9, 5.35), q(36.2, -54.6, 3), 0.11, 1); viga(q(35.4, -49.9, 5.2), q(32.6, -55.2, 2.3), 0.12, 2); viga(q(40.6, -49.9, 7.1), q(43.6, -53.4, 8.3), 0.1, 3); viga(q(42.6, -50.2, 6.2), q(41.9, -54.4, 2), 0.11, 0); viga(q(32.4, -50, 6.8), q(37.4, -50.05, 6), 0.1, 2); viga(q(44, -50.4, 4.8), q(41, -56.6, 1.7), 0.1, 1);
    m.con(MAT.metal, () => { for (const z of [43.4, 41.2]) tubo(m, [[-50.25, 1, z], [-50.25, 10.9, z]], 0.09, '#6b6a68', 4); for (const h of [3.4, 6.9, 9.8]) tubo(m, [[-50.3, h, 40.8], [-50.3, h, 44.6]], 0.07, '#6b6a68', 4); }); }
  // Muros bajos cruzados y maderos caídos entre los escombros.
  muro([-57.3, 33.4], [-52.8, 33], [[0, 2], [2, 3.3], [4.5, 2.4]], { c: MIN, t: MAMPUESTO, sem: 41, roto: 0.8 }); muro([-57.6, 37], [-53.4, 36.6], [[0, 1.6], [2.4, 3.6], [4.2, 2.8]], { c: '#b8977a', t: REVOCO, sem: 43, roto: 0.8 }); muro([-57, 40.9], [-53, 40.4], [[0, 2.6], [1.5, 4.4], [4, 3]], { c: MIN, t: MAMPUESTO, sem: 45, roto: 0.9 }); muro([-57.4, 29.2], [-58.1, 35.6], [[0, 3.6], [2, 2.4], [6.4, 1.5]], { c: MIN, t: MAMPUESTO, sem: 47, roto: 0.7 });
  for (let k = 0; k < 14; k++) { const x = entre(-57, -51.5, r1(k, 95)), z = entre(30.5, 44, r1(k, 96)), a = r1(k, 97) * 3.1, l = 1 + 1.4 * r1(k, 98), p: V3 = [x - Math.cos(a) * l, 0, z - Math.sin(a) * l], q: V3 = [x + Math.cos(a) * l, 0, z + Math.sin(a) * l]; p[1] = sobre(p[0], p[2]) + 0.12; q[1] = sobre(q[0], q[2]) + 0.1 + 0.7 * r1(k, 99); viga(p, q, 0.07 + 0.05 * r1(k, 94), k); }
  // Chapas que tapan dos cuartos del lado de la plaza.
  for (const [x0, x1, z0, z1, h0, h1, c, n] of [[-38.3, -34.5, 17, 22.2, 6.3, 5.9, '#a9bcc6', 16], [-39.2, -36.6, 22.8, 26.6, 4.8, 4.4, '#a8513f', 11]] as const) m.con(MAT.metal, () => { for (let k = 0; k < n; k++) { const a = entre(x0, x1, k / n), b = entre(x0, x1, (k + 1) / n), z = k % 2 ? 0.04 : 0; m.quad([a, h0 + z, z0], [b, h0 + 0.04 - z, z0], [b, h1 + 0.04 - z, z1], [a, h1 + z, z1], c, [0, 1, 0]); } });

  // ---------- muros pegados a la torre ----------
  const t0: P2 = [-57.1, 48], t1: P2 = [-53.6, 47.25], t2: P2 = [-49.7, 46.4];
  const g1 = muro(t0, t1, [[0, 13.7], [2.4, 13.5], [3.6, 13]], { c: '#ab7f5c', t: LADRILLO, g: 0.7, pie: -0.4, roto: 0.3, sem: 51 }), g2 = muro(t1, t2, [[0, 8.5], [4, 8.2]], { c: '#b0845f', t: LADRILLO, g: 0.6, pie: -0.4, roto: 0.28, sem: 53 });
  for (const [G, s, h, a, b] of [[g1, 2.6, 6.7, 0.7, 0.75], [g1, 2.75, 3.9, 0.6, 0.8]] as const) { const v = G.n[2] > 0 ? 1 : -1; const K = v > 0 ? G : new Plano(t1, t0, 0, -0.4); m.con(MAT.enfoscado, () => K.caja(m, (v > 0 ? s : K.L - s) - a / 2, (v > 0 ? s : K.L - s) + a / 2, h - b / 2, h + b / 2, 0.33, 0.375, '#d3c9b8')); }
  if (g2.n[2] > 0) { costra(g2, 2, 1, 3.6, 2.2, 0.3, '#a98a69', 101, MAMPUESTO); costra(g1, 1.7, 0.9, 3.2, 2.4, 0.35, '#a98a69', 102, MAMPUESTO); }
  muro([-53.2, 45.2], [-50, 44.5], [[0, 9.6], [1.2, 10.3], [2.2, 11.2], [3.2, 11.6]], { c: '#8f8a80', t: 3, g: 0.35, pie: 1, roto: 0.35, sem: 55, choca: false });

  // ---------- contención ----------
  const metido = (l: P2[], v: number): P2[] => l.map((p, k) => { const a = l[Math.max(0, k - 1)], b = l[Math.min(l.length - 1, k + 1)], q = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P2 = [-(b[1] - a[1]) / q, (b[0] - a[0]) / q]; return [p[0] + n[0] * v, p[1] + n[1] * v]; });
  const alzado = (a: P2, b: P2, h0: [number, number], h1: [number, number], c: string, sem: number) => { const P0 = new Plano(a, b, 0, Math.min(...h0)), mal = P0.n[0] > 0 && a[1] > b[1], P = mal || (a[1] <= 56 && b[0] > a[0] && P0.n[2] < 0) ? new Plano(b, a, 0, P0.cota) : P0, inv = P !== P0, [e0, e1] = inv ? [h0[1], h0[0]] : h0, [f0, f1] = inv ? [h1[1], h1[0]] : h1; P.con(m, MAMPUESTO, () => P.pano(m, [[0, e0], [P.L, e1], [P.L, f1], [0, f0]], [], 0, c)); m.con(MAT.hormigon, () => { m.quad(P.en(0, f0 - 0.1, 0.05), P.en(P.L, f1 - 0.1, 0.05), P.en(P.L, f1 + 0.02, 0.05), P.en(0, f0 + 0.02, 0.05), '#d6cdbc', P.n); m.quad(P.en(0, f0 + 0.02, 0.05), P.en(P.L, f1 + 0.02, 0.05), P.en(P.L, f1 + 0.02, -0.3), P.en(0, f0 + 0.02, -0.3), '#d6cdbc', [0, 1, 0]); m.quad(P.en(0, f0 - 0.1, 0.05), P.en(P.L, f1 - 0.1, 0.05), P.en(P.L, f1 - 0.1, 0), P.en(0, f0 - 0.1, 0), '#8d8474', [0, -1, 0]); }); 
    d.con(MAT.liso, () => { for (let s = 1.1 + r1(sem, 1); s < P.L - 0.5; s += 2.6) { const h = entre(entre(e0, e1, s / P.L), entre(f0, f1, s / P.L), 0.72); P.rect(d, s - 0.09, s + 0.09, h - 0.05, h + 0.06, 0.006, NEGRO); } }); return P; };
  { const G = [0, 1, 2].map((k) => { const p = metido(PIE, PASO * k), q = metido(PIE, PASO * k + 0.1); return dl(p[2][0], p[2][1], [[-57, 47], [-57, 48]]).q > dl(PIE[2][0], PIE[2][1], [[-57, 47], [-57, 48]]).q && k ? { p: metido(PIE, -PASO * k), q: metido(PIE, -PASO * k - 0.1) } : { p, q }; });
    for (let k = 0; k + 1 < PIE.length; k++) { const pie = (i: number) => T(...PIE[i]) - 0.35, niv = (i: number, f: number) => entre(T(...PIE[i]), CORONA[i], f);
      for (const e of [0, 1, 2]) { const a = G[e].p[k], b = G[e].p[k + 1], f1 = [0.3, 0.68, 1][e], f0 = e ? [0, 0.3, 0.68][e] : 0, sub = (i: number) => (e ? niv(i, f0) - 0.1 : pie(i)); alzado(a, b, [sub(k), sub(k + 1)], [niv(k, f1), niv(k + 1, f1)], '#b49a74', k * 3 + e);
        const c = e < 2 ? G[e + 1].p[k] : metido(PIE, 0)[k], c2 = e < 2 ? G[e + 1].p[k + 1] : c, h0 = niv(k, f1), h1 = niv(k + 1, f1); if (e < 2) m.con(MAT.hormigon, () => m.quad([a[0], h0, a[1]], [b[0], h1, b[1]], [c2[0], h1, c2[1]], [c[0], h0, c[1]], '#c8bfae', [0, 1, 0]));
        else { const n = 0.42, dx = (G[2].p[k][0] - G[1].p[k][0]) / PASO, dz = (G[2].p[k][1] - G[1].p[k][1]) / PASO; m.con(MAT.hormigon, () => m.quad([a[0], h0, a[1]], [b[0], h1, b[1]], [b[0] + dx * n, h1, b[1] + dz * n], [a[0] + dx * n, h0, a[1] + dz * n], '#c8bfae', [0, 1, 0])); } }
      choque(PIE[k], PIE[k + 1]); choque(G[2].p[k], G[2].p[k + 1]); }
    // Testero del norte, donde la contención se acaba y empieza la tierra.
    const N = PIE.length - 1; for (const e of [0, 1, 2]) { const a = G[e].p[N], b = e < 2 ? G[e + 1].p[N] : ([a[0] + 0.5, a[1]] as P2), h = entre(T(...PIE[N]), CORONA[N], [0.3, 0.68, 1][e]); const P = new Plano(b, a, 0, T(...PIE[N])); P.con(m, MAMPUESTO, () => { m.quad(P.en(0, -5, 0), P.en(P.L, -5, 0), P.en(P.L, h, 0), P.en(0, h, 0), '#b49a74', [0, 0, -1]); }); }
    for (let k = 0; k + 1 < SUR.length; k++) { const h = (i: number): number => CIMA[i], n = Math.max(3, Math.round(Math.hypot(SUR[k + 1][0] - SUR[k][0], SUR[k + 1][1] - SUR[k][1]) / 1.2)); for (let j = 0; j < n; j++) { const q = (f: number): P2 => [entre(SUR[k][0], SUR[k + 1][0], f), entre(SUR[k][1], SUR[k + 1][1], f)], y = (i: number) => entre(h(k), h(k + 1), i / n) + (i % n ? 0.16 * (r1(i + k * 9, 111) - 0.5) : 0), a = q(j / n), b = q((j + 1) / n); alzado(a, b, [T(...a) - 0.6, T(...b) - 0.6], [y(j), y(j + 1)], '#b89b70', 200 + k * 9 + j); P2tapa(a, b, y(j), y(j + 1)); } choque(SUR[k], SUR[k + 1]); }
  }
  function P2tapa(a: P2, b: P2, h0: number, h1: number) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P2 = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], g = 0.45; P2con(() => m.quad([a[0], h0, a[1]], [b[0], h1, b[1]], [b[0] + n[0] * g, h1, b[1] + n[1] * g], [a[0] + n[0] * g, h0, a[1] + n[1] * g], '#a88f6b', [0, 1, 0])); }
  function P2con(f: () => void) { m.con(MAT.piedra, f); }
  // Muros viejos de piedra en seco que asoman en la ladera, y el resto de tapia de ladrillo del norte.
  const seco = (a: P2, b: P2, l: P2[], sem: number) => muro(a, b, l.map(([s, h]): P2 => [s, h]), { c: '#b39a74', t: MAMPUESTO, g: 0.6, sem, roto: 0.55 });
  { const y = (x: number, z: number) => T(x, z); seco([-70.3, 0.6], [-70, 10.6], [[0, y(-70.3, 0.6) + 1.7], [4, y(-70, 4) + 2.2], [8, y(-70, 8) + 2.3], [10, y(-70, 10) + 1.9]], 121); seco([-67.4, 17.6], [-61.8, 15], [[0, y(-67.4, 17.6) + 0.9], [3, y(-64.6, 16.4) + 1.5], [6.2, y(-61.8, 15) + 1.3]], 123);
    for (let k = 0; k < 46; k++) { const f = r1(k, 125), x = entre(-68.6, -61.5, f) + 0.9 * (r1(k, 126) - 0.5), z = entre(18.4, 15, f) + 1.8 * (r1(k, 127) - 0.3), r = 0.1 + 0.17 * r1(k, 128); piedra(m, [x, sobre(x, z) + r * 0.3, z], r, k + 2000); }
    const b0: P2 = [-70.6, -2.4], b1: P2 = [-71.4, -10.5]; muro(b0, b1, [[0, y(...b0) + 1.35], [8.2, y(...b1) + 1.2]], { c: '#b39a74', t: MAMPUESTO, g: 0.5, sem: 131, roto: 0.1 }); muro(b0, b1, [[0, y(...b0) + 2.7], [0.7, y(...b0) + 2.75], [0.8, y(...b0) + 2.3], [8.2, y(...b1) + 2.4]], { c: '#a5553c', t: LADRILLO, g: 0.3, sem: 133, roto: 0.22, choca: false }); }
}
