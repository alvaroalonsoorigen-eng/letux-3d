// Terrazas en alto delante de las casas de la avenida de la Virgen: muro a la calle, suelo, escalera y barandilla.
// Trazado de la foto aérea del IGN y fotos del Catastro (4393201, 4393209, 4393208, 4393206, 4393205). Alturas estimadas.
import { ShapeUtils, Vector2 } from 'three';
import { alturaTerreno, caja, dentro, registrarSuelo, suelosExtra, type Datos } from '../datos';
import { Malla, MAT, type V3 } from './malla';
import { Pared } from './pared';
import { poste, type Suelo } from './piezas';

type P2 = [number, number];
type Lado = 'balaustre' | 'hierro' | 'alta' | 'barra' | 'muro' | 'nada';
/** p: borde de fuera, de pared a pared; casa: puntos que cierran por la fachada; esc: tramo `l`, distancia `s` desde su primer punto y ancho `w`. */
type Terraza = { y: number; p: P2[]; casa?: P2[]; lados: Lado[]; tipo: number; color: string; losa: string; peto: number; pie?: boolean; esc?: { l: number; s: number; w: number; verja?: boolean } };
const TERRAZAS: Terraza[] = [
  { y: 2.92, p: [[223.5, 218], [222.9, 216.7], [221.5, 217], [218.4, 218.6], [217.7, 220.9], [215.9, 228.4], [219.1, 229.8]], lados: ['balaustre', 'balaustre', 'balaustre', 'balaustre', 'balaustre', 'alta'], tipo: 6, color: '#b3a88f', losa: '#b5a894', peto: 0, esc: { l: 1, s: 0.16, w: 1.1, verja: true } },
  { y: 2.75, p: [[215.9, 228.4], [214.1, 235.3], [217.05, 235.68]], casa: [[218.7, 229.7]], lados: ['muro', 'nada'], tipo: 2, color: '#b39d76', losa: '#a9a196', peto: 0.15, esc: { l: 0, s: 0.15, w: 1.05 } },
  { y: 2.88, p: [[217.05, 235.68], [214.1, 235.3], [212.9, 240.2], [216.1, 241.2]], casa: [[216.7, 238.7], [216.3, 238.4]], lados: ['muro', 'hierro', 'nada'], tipo: 6, color: '#a9aaa2', losa: '#a9a196', peto: 0.1 },
  { y: 2.88, p: [[216.1, 241.2], [212.9, 240.2], [211.7, 245.1], [215, 245.8]], lados: ['nada', 'muro', 'muro'], tipo: 6, color: '#a39c8c', losa: '#a9a196', peto: 0.45, esc: { l: 1, s: 0.3, w: 1.15, verja: true } },
  { y: 2.1, p: [[212.8, 255.2], [207.9, 252.5], [206.2, 262.3], [210.6, 264]], lados: ['hierro', 'barra', 'nada'], tipo: 3, color: '#a69f90', losa: '#a8a298', peto: 0.28, esc: { l: 1, s: 6.2, w: 1.1 } },
  { y: 2.1, p: [[210.6, 264], [206.2, 262.3], [204.2, 272.5], [207.4, 277.2]], lados: ['nada', 'hierro', 'hierro'], tipo: 3, color: '#dcd9d2', losa: '#a8a298', peto: 0.28, pie: true, esc: { l: 1, s: 2.6, w: 1 } },
  // Traseras de La Muela hacia la Ronda: terraza con balaustres de La Muela 35 y 37, y plataforma sobre el muro de piedra de La Muela 19 a 23 (panorámica de Wikimedia Commons, abril de 2026).
  { y: -2.4, p: [[-37.4, -87.3], [-43.3, -87.3], [-45.1, -83.3], [-46.8, -80], [-41.6, -78.3]], casa: [[-39.2, -82.4]], lados: ['muro', 'balaustre', 'balaustre', 'muro'], tipo: 3, color: '#a79d8a', losa: '#a9a196', peto: 0.15 },
  { y: 0.3, p: [[-53.1, -65.7], [-54.6, -66.5], [-59.3, -57], [-60.2, -54.6], [-58.8, -54]], casa: [[-57.8, -56.3], [-56.4, -59.6]], lados: ['muro', 'muro', 'muro', 'muro'], tipo: 2, color: '#9b917f', losa: '#a9a196', peto: 0 },
];
const NEGRO = '#26262a', BLANCO = '#ebe8e0', HUELLA = 0.28;

type Tramo = { P: Pared; h: [number, number] | null; lado: Lado };
/** Tramos con la normal hacia la calle; `h` es el hueco de la escalera medido sobre la pared. */
function tramos(t: Terraza): Tramo[] {
  const planta = [...t.p, ...(t.casa ?? [])].flat();
  return t.p.slice(1).map((b, k) => {
    const a = t.p[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    const gira = dentro((a[0] + b[0]) / 2 + uz * 0.1, (a[1] + b[1]) / 2 - ux * 0.1, planta);
    const P = gira ? new Pared(b[0], b[1], -ux, -uz, L) : new Pared(a[0], a[1], ux, uz, L), e = t.esc?.l === k ? t.esc : null;
    return { P, lado: t.lados[k], h: e ? (gira ? [L - e.s - e.w, L - e.s] : [e.s, e.s + e.w]) : null };
  });
}
const xz = (P: Pared, s: number, d: number): P2 => { const [x, , z] = P.en(s, 0, d); return [x, z]; };
function escalera(t: Terraza, q: Tramo, suelo: Suelo) {
  const g = suelo(...xz(q.P, (q.h![0] + q.h![1]) / 2, 0.3)) + 0.13, n = Math.max(2, Math.round((t.y - g) / 0.175));
  return { g, n, D: (n - 1) * HUELLA };
}
/** Suelo de la terraza, con la entrada de la escalera recortada. */
function planta(t: Terraza, suelo: Suelo): P2[] {
  const r: P2[] = [];
  tramos(t).forEach((q, k) => {
    r.push(t.p[k]); if (!q.h) return;
    const { D } = escalera(t, q, suelo), m: P2[] = [xz(q.P, q.h[0], 0), xz(q.P, q.h[0], -D), xz(q.P, q.h[1], -D), xz(q.P, q.h[1], 0)];
    if (Math.hypot(m[0][0] - t.p[k][0], m[0][1] - t.p[k][1]) > Math.hypot(m[3][0] - t.p[k][0], m[3][1] - t.p[k][1])) m.reverse();
    r.push(...m);
  });
  return [...r, t.p[t.p.length - 1], ...(t.casa ?? [])];
}
type Extra = Parameters<typeof registrarSuelo>[1];
const PUESTAS = new WeakMap<Datos, Extra[]>();

/** Hay que llamarla después de la calle y antes de las casas: así las puertas se apoyan en la terraza. */
export function registrarTerrazas(d: Datos) {
  const suelo: Suelo = (x, z) => alturaTerreno(d, x, z);
  if (PUESTAS.has(d)) return;
  const suelos: Extra[] = [];
  for (const t of TERRAZAS) {
    const q = tramos(t).find((v) => v.h), p = planta(t, suelo).flat();
    if (q) {
      const { g, D } = escalera(t, q, suelo), [a, b] = q.h!, bb = caja([xz(q.P, a, 0), xz(q.P, b, 0), xz(q.P, a, -D), xz(q.P, b, -D)].flat());
      const f = (x: number, z: number) => [(x - q.P.x) * q.P.ux + (z - q.P.z) * q.P.uz, -(x - q.P.x) * q.P.nx - (z - q.P.z) * q.P.nz];
      suelos.push({ ...bb, dentro: (x, z) => { const [s, e] = f(x, z); return s >= a && s <= b && e >= 0 && e <= D; }, y: (x, z) => g + (t.y - g) * Math.min(1, f(x, z)[1] / D) });
    }
    suelos.push({ ...caja(p), dentro: (x, z) => dentro(x, z, p), y: () => t.y });
  }
  PUESTAS.set(d, suelos);
  suelos.forEach((s) => registrarSuelo(d, s));
}
/** Verdadero si el punto cae en una terraza o en su escalera: ahí no hay firme de calle. */
export const enTerraza = (d: Datos | undefined, x: number, z: number) => !!d && !!PUESTAS.get(d)?.some((s) => x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && s.dentro(x, z));
/** Ejecuta `f` como si no hubiera terrazas: el firme de la calle pasa por debajo sin trepar. */
export function sinTerrazas<T>(d: Datos, f: () => T): T {
  const l = suelosExtra(d), t = new Set(PUESTAS.get(d) ?? []), todos = [...l]; if (!t.size) return f();
  l.splice(0, l.length, ...todos.filter((s) => !t.has(s)));
  try { return f(); } finally { const nuevos = l.filter((s) => !todos.includes(s)); l.splice(0, l.length, ...todos, ...nuevos); }
}

/** Pieza torneada: perfil de [altura, radio]. */
function torno(m: Malla, x: number, z: number, y: number, perfil: P2[], c: string, n = 6) {
  for (let k = 0; k + 1 < perfil.length; k++) for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n, b = ((i + 1) * 2 * Math.PI) / n, [h0, r0] = perfil[k], [h1, r1] = perfil[k + 1], e = (w: number, r: number, h: number): V3 => [x + Math.cos(w) * r, y + h, z + Math.sin(w) * r];
    m.quad(e(a, r0, h0), e(b, r0, h0), e(b, r1, h1), e(a, r1, h1), c, [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)]);
  }
}
const BALAUSTRE: P2[] = [[0.1, 0.055], [0.16, 0.055], [0.18, 0.035], [0.27, 0.06], [0.36, 0.05], [0.5, 0.028], [0.56, 0.045], [0.62, 0.05]];
function pilar(m: Malla, x: number, z: number, ux: number, uz: number, y: number) {
  const P = new Pared(x, z, ux, uz, 1);
  m.con(MAT.hormigon, () => { P.caja(m, -0.12, 0.12, y - 0.02, y + 0.84, -0.12, 0.12, BLANCO); P.caja(m, -0.16, 0.16, y + 0.84, y + 0.9, -0.16, 0.16, BLANCO); torno(m, x, z, y + 0.9, [[0, 0.05], [0.04, 0.05], [0.07, 0.09], [0.13, 0.11], [0.19, 0.09], [0.24, 0.005]], BLANCO, 8); });
}
function reja(m: Malla, P: Pared, a: number, b: number, y: number, H: number, paso: number, d: number, puntas = false) {
  m.con(MAT.metal, () => {
    for (const h of puntas ? [0.12, H * 0.55, H - 0.18] : [0.06, H - 0.03]) P.caja(m, a, b, y + h, y + h + 0.03, d - 0.015, d + 0.015, NEGRO);
    const n = Math.max(1, Math.round((b - a) / paso));
    for (let i = 0; i <= n; i++) { const s = a + ((b - a) * i) / n, g = i % 8 && i !== n ? 0.008 : 0.018; P.caja(m, s - g, s + g, y, y + H + (puntas && !(i % 2) ? 0.08 : 0), d - g, d + g, NEGRO); }
  });
}
function farol(m: Malla, x: number, z: number, y: number) {
  m.con(MAT.metal, () => { poste(m, x, z, y, y + 2.1, 0.06, NEGRO); poste(m, x, z, y + 2.46, y + 2.52, 0.3, NEGRO); poste(m, x, z, y + 2.52, y + 2.62, 0.12, NEGRO); poste(m, x, z, y + 2.08, y + 2.13, 0.2, NEGRO); });
  m.con(MAT.plastico, () => poste(m, x, z, y + 2.13, y + 2.46, 0.22, '#e6e2d2'));
}

/** Porche de Virgen 13: cuerpo redondo de piedra con dos arcos, pegado a la fachada. */
function porche(m: Malla, y: number, seg: number[][]) {
  const c: P2 = [222.45, 220.81], u: P2 = [-0.349, 0.937], o: P2 = [-0.937, -0.349], N = 56, G = 0.32, tono = '#b3a88f';
  const en = (t: number, r: number): P2 => { const a = Math.PI * t, s = -Math.cos(a) * (2.1 - r), e = Math.sin(a) * (1.75 - r); return [c[0] + u[0] * s + o[0] * e, c[1] + u[1] * s + o[1] * e]; };
  // Arco: de 0,10 a 0,46 y de 0,54 a 0,90 del desarrollo. Entre medias, el pilar grueso.
  const libre = (t: number) => { for (const [a, b] of [[0.1, 0.46], [0.54, 0.9]]) if (t > a - 1e-6 && t < b + 1e-6) { const w = ((t - a) / (b - a)) * 2 - 1; return 1.2 + 0.95 * Math.sqrt(Math.max(0, 1 - w * w)); } return 0; };
  const techo = (t: number) => 2.68 + 0.16 * Math.sin(Math.PI * t), cs = [0, 0.1, 0.46, 0.54, 0.9, 1], ts = [...new Set([...Array.from({ length: N + 1 }, (_, i) => i / N), ...cs])].sort((a, b) => a - b);
  let largo = 0;
  for (let i = 0; i + 1 < ts.length; i++) {
    const t0 = ts[i], t1 = ts[i + 1], tm = (t0 + t1) / 2, abre = libre(tm) > 0, h0 = abre ? libre(t0) || 1.2 : 0, h1 = abre ? libre(t1) || 1.2 : 0, A = en(t0, 0), B = en(t1, 0), C = en(t0, G), D = en(t1, G), l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1e-6;
    const ux = (B[0] - A[0]) / l, uz = (B[1] - A[1]) / l, f = en(tm, -1), k = en(tm, 0), n: V3 = [f[0] - k[0], 0, f[1] - k[1]], v = (p: P2, h: number): V3 => [p[0], y + h, p[1]];
    m.marco = { ox: A[0] - ux * largo, oz: A[1] - uz * largo, ux, uz, tipo: 6, L: 40, g: y - 9 };
    m.quad(v(A, h0), v(B, h1), v(B, techo(t1)), v(A, techo(t0)), tono, n);
    m.quad(v(C, h0), v(D, h1), v(D, techo(t1)), v(C, techo(t0)), tono, [-n[0], 0, -n[2]]);
    m.marco = null; largo += l;
    m.con(MAT.piedra, () => {
      m.quad(v(A, techo(t0)), v(B, techo(t1)), v(D, techo(t1)), v(C, techo(t0)), '#a89d86', [0, 1, 0]);
      if (abre) m.quad(v(A, h0), v(B, h1), v(D, h1), v(C, h0), '#a89d86', [0, -1, 0]);
      const ab = cs.slice(1, 5); for (const [t, P, Q, s] of [[t0, A, C, 1], [t1, B, D, -1]] as [number, P2, P2, number][]) if (!abre && ab.some((w) => Math.abs(w - t) < 1e-6)) m.quad(v(P, 0), v(Q, 0), v(Q, 1.2), v(P, 1.2), '#a89d86', [-ux * s, 0, -uz * s]);
    });
    // Cubierta plana, algo por debajo del borde.
    m.con(MAT.hormigon, () => { for (const [h, q] of [[2.5, 1], [2.4, -1]]) m.tri(v(C, h), v(D, h), v(c, h), '#a39a88', [0, q, 0]); });
    if (!abre) seg.push([...A, ...B], [...C, ...D]);
  }
}

export function mallaTerrazas(d: Datos, m: Malla, segmentos: [number, number, number, number][]) {
  if (!PUESTAS.has(d)) return;
  const suelo: Suelo = (x, z) => alturaTerreno(d, x, z);
  for (const t of TERRAZAS) {
    const r = planta(t, suelo);
    m.con(MAT.baldosa, () => { for (const [a, b, c] of ShapeUtils.triangulateShape(r.map(([x, z]) => new Vector2(x, z)), [])) m.tri(...[a, b, c].map((i): V3 => [r[i][0], t.y, r[i][1]]) as [V3, V3, V3], t.losa, [0, 1, 0]); });
    for (const q of tramos(t)) {
      if (q.lado === 'nada') continue;
      // Franja de hormigón al pie del muro: tapa el hueco entre el firme y la pared.
      if (t.pie) m.con(MAT.hormigon, () => { const k = Math.ceil(q.P.L), e = (s: number, w: number, b = 0): V3 => { const [x, z] = xz(q.P, s, w); return [x, suelo(x, z) + 0.17 - b, z]; }; for (let i = 0; i < k; i++) { const a = (q.P.L * i) / k, b = (q.P.L * (i + 1)) / k; m.quad(e(a, -0.05), e(b, -0.05), e(b, 0.7), e(a, 0.7), '#bdb8ac', [0, 1, 0]); m.quad(e(a, 0.7), e(b, 0.7), e(b, 0.7, 0.3), e(a, 0.7, 0.3), '#aaa598', [q.P.nx, 0, q.P.nz]); } });
      const { P, h } = q, alto = t.y + t.peto, L = P.L, partes: P2[] = h ? [[0, h[0]], [h[1], L]] : [[0, L]];
      for (const [a, b] of partes) {
        if (b - a < 0.03) continue;
        const n = Math.max(1, Math.round((b - a) / 1.5));
        for (let i = 0; i < n; i++) {
          const s0 = a + ((b - a) * i) / n, s1 = a + ((b - a) * (i + 1)) / n, y0 = suelo(...xz(P, s0, 0.15)) - 0.4, y1 = suelo(...xz(P, s1, 0.15)) - 0.4;
          m.marco = { ox: P.x, oz: P.z, ux: P.ux, uz: P.uz, tipo: t.tipo, L };
          m.quad(P.en(s0, y0, 0), P.en(s1, y1, 0), P.en(s1, alto, 0), P.en(s0, alto, 0), t.color, [P.nx, 0, P.nz]); m.marco = null;
        }
        if (t.peto) { m.marco = { ox: P.x, oz: P.z, ux: P.ux, uz: P.uz, tipo: t.tipo, L }; P.caja(m, a, b, t.y - 0.05, alto, -0.25, -0.001, t.color); m.marco = null; }
        segmentos.push([...xz(P, a, 0), ...xz(P, b, 0)]);
        if (q.lado === 'balaustre') {
          m.con(MAT.hormigon, () => {
            P.caja(m, a, b, t.y - 0.06, t.y + 0.1, -0.22, 0.03, BLANCO); P.caja(m, a, b, t.y + 0.62, t.y + 0.72, -0.21, 0.02, BLANCO);
            const k = Math.floor((b - a - 0.2) / 0.19); for (let i = 0; i < k; i++) { const [x, z] = xz(P, a + 0.1 + ((b - a - 0.2) * (i + 0.5)) / k, -0.1); torno(m, x, z, t.y, BALAUSTRE, BLANCO); }
          });
          const np = Math.max(1, Math.round((b - a) / 2.9)); for (let i = 0; i <= np; i++) { const [x, z] = xz(P, a + ((b - a) * i) / np, -0.1); pilar(m, x, z, P.ux, P.uz, t.y); }
        }
        if (q.lado === 'hierro') reja(m, P, a + 0.03, b - 0.03, alto, 0.55, 0.13, -0.12);
        if (q.lado === 'alta') reja(m, P, a + 0.15, b - 0.1, alto, 1.5, 0.13, -0.1, true);
        if (q.lado === 'barra') m.con(MAT.metal, () => { P.caja(m, a + 0.05, b - 0.05, alto + 0.1, alto + 0.14, -0.14, -0.1, NEGRO); for (let s = a + 0.1; s < b; s += 1.6) P.caja(m, s, s + 0.03, alto, alto + 0.1, -0.135, -0.105, NEGRO); });
      }
      if (h) {
        const { g, n, D } = escalera(t, q, suelo), pie = g - 0.6, paso = (t.y - g) / n;
        m.con(MAT.hormigon, () => { for (let i = 0; i < n - 1; i++) { P.caja(m, h[0], h[1], pie, g + paso * (i + 1), -D, -i * HUELLA, '#a99f8f', false); P.caja(m, h[0], h[1], g + paso * (i + 1), g + paso * (i + 1) + 0.025, -(i + 1) * HUELLA, -i * HUELLA + 0.03, '#b98e6e'); } P.plano(m, h[0], h[1], g + paso * (n - 1), t.y, -D, '#a99f8f'); });
        for (const [s, k] of [[h[0], 1], [h[1], -1]]) {
          m.con(MAT.enfoscado, () => m.quad(P.en(s, pie, 0), P.en(s, pie, -D), P.en(s, alto, -D), P.en(s, alto, 0), t.color, [P.ux * k, 0, P.uz * k]));
          segmentos.push([...xz(P, s, 0), ...xz(P, s, -D)]);
        }
        if (t.esc!.verja) { reja(m, P, h[0] + 0.02, h[1] - 0.02, g + 0.05, t.y - g + 1.05, 0.12, -0.05, true); segmentos.push([...xz(P, h[0], 0), ...xz(P, h[1], 0)]); }
      }
    }
  }
  const s0 = segmentos.length, nuevos: number[][] = []; porche(m, 2.92, nuevos); segmentos.splice(s0, 0, ...(nuevos as [number, number, number, number][]));
  for (const [x, z] of [[218.9, 219.3], [217.2, 224.4], [216.7, 227.8]]) farol(m, x, z, 2.92);
}
