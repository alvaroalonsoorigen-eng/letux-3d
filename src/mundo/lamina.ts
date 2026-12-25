import { Color, SRGBColorSpace } from 'three';
import { alturaSuelo, alturaTerreno, type Datos } from '../datos';
import { Malla, MAT, type V3 } from './malla';

/** Una sola lámina de pavimento para todo el pueblo. Calles, piezas a mano y rellenos ya no se dibujan uno encima de otro:
 *  apuntan aquí su contorno (`plano`) y al final se pinta la suma, con el borde seguido, sin escalones ni láminas sueltas. Común a todos los pueblos. */
type P2 = [number, number];
type Pieza = { t: number[]; h: number; mat: number; color: string; intacta?: boolean };
/** Altura del firme sobre el terreno: la misma para todo lo duro, para que en las juntas no haya canto. */
const ALTO_FIRME = 0.172, ALTO_TIERRA = 0.09;
/** `veda`: donde la lámina no cierra huecos por su cuenta. `duro` y `tierra`: altura de cada firme. `hunde`: cuánto baja bajo una pieza intacta. `tapan`: aceras en alto, el firme se mete debajo. `giro`: dibujo del adoquín en un punto. `y`: cota del suelo. */
type Ajustes = { veda?: (x: number, z: number) => boolean; duro?: number; tierra?: number; hunde?: number; /** Donde al otro lado sigue un pavimento a la misma altura: remate corto y del mismo tono, no arcén de tierra. */ sigue?: (x: number, z: number) => boolean; /** Color del arcén de tierra en un punto. */ arcen?: (x: number, z: number) => string; tapan?: number[][]; giro?: (x: number, z: number) => number; y?: (x: number, z: number) => number };
const LISTAS = new Map<string, Pieza[]>();
/** Vacía lo apuntado por un generador, que puede levantarse más de una vez. */
export const limpia = (quien: string) => { LISTAS.set(quien, []); };
/** Apunta un triángulo de suelo. `intacta`: se sigue dibujando aparte tal cual y la lámina pasa por debajo. */
export function plano(quien: string, a: P2, b: P2, c: P2, h: number, mat: number, color: string, intacta = false) { (LISTAS.get(quien) ?? LISTAS.set(quien, []).get(quien)!).push({ t: [...a, ...b, ...c], h, mat, color, intacta }); }

/** ¿Cabe el punto en la rejilla fina del terreno? Fuera de ella siguen las cintas de siempre. */
export const enRejilla = (d: Datos, x: number, z: number, m = 15) => { const c = d.casco; return x > c.x0 + m && x < c.x0 + (c.nx - 1) * c.paso - m && z > c.z0 + m && z < c.z0 + (c.nz - 1) * c.paso - m; };

const Q = 0.25, LADO = 40, MARGEN = 5, N = (LADO + 2 * MARGEN) / Q + 1, NADA = 255, VETO = 254;
const PESO = (() => { const p = Array.from({ length: 13 }, (_, k) => Math.exp(-((k - 6) ** 2) / 8)), s = p.reduce((a, b) => a + b); return p.map((v) => v / s); })();
type Clase = { mat: number; rgb: number[]; area: number };
type Teja = { capas: Float32Array[]; col: Float32Array[]; bajo: Float32Array };

export class Lamina {
  clases: Clase[] = [];
  private piezas: (Pieza & { k: number })[] = [];
  private idx = new Map<string, number[]>();
  private tejas = new Map<string, Teja | null>();
  private casas = new Map<string, number[][]>();
  private bajas = new Map<string, number[][]>();
  private muros = new Map<string, number[][]>();
  private veda: (x: number, z: number) => boolean;
  private y: (x: number, z: number) => number;
  constructor(private d: Datos, private a: Ajustes = {}) {
    this.veda = a.veda ?? (() => false); this.y = a.y ?? ((x, z) => alturaSuelo(d, x, z));
    const col = new Color(), todas = [...LISTAS.values()].flat(), tonos = new Map<string, Clase>();
    for (const p of todas) { const [a, b, c, e, f, g] = p.t, area = Math.abs((c - a) * (g - b) - (f - a) * (e - b)) / 2, q = p.mat + p.color; const v = tonos.get(q); if (v) v.area += area; else { col.set(p.color); const o = { r: 0, g: 0, b: 0 }; col.getRGB(o as never, SRGBColorSpace); tonos.set(q, { mat: p.mat, rgb: [o.r * 255, o.g * 255, o.b * 255], area }); } }
    // Tonos parecidos del mismo material son un solo firme y se funden; un color distinto (la plaza roja) conserva su junta.
    const de = new Map<string, number>(), GRUPO = [MAT.asfalto, MAT.hormigon, MAT.adoquin, MAT.tierra] as number[];
    const lista = [...tonos].filter(([, v]) => GRUPO.includes(v.mat)).sort((a, b) => GRUPO.indexOf(a[1].mat) - GRUPO.indexOf(b[1].mat) || b[1].area - a[1].area);
    for (const [q, v] of lista) { let k = this.clases.findIndex((c) => c.mat === v.mat && (v.mat === MAT.tierra || Math.hypot(...c.rgb.map((u, i) => u - v.rgb[i])) < 48 && Math.abs(c.rgb[0] - c.rgb[2] - v.rgb[0] + v.rgb[2]) < 22)); if (k < 0) k = this.clases.push({ ...v }) - 1; de.set(q, k); }
    this.piezas = todas.map((p) => ({ ...p, k: de.get(p.mat + p.color) ?? VETO }));
    const mete = <T>(m: Map<string, T[]>, X: number[], Z: number[], v: T) => { for (let i = Math.floor((Math.min(...X) - MARGEN) / LADO); i <= Math.floor((Math.max(...X) + MARGEN) / LADO); i++) for (let j = Math.floor((Math.min(...Z) - MARGEN) / LADO); j <= Math.floor((Math.max(...Z) + MARGEN) / LADO); j++) { const q = i + ',' + j; (m.get(q) ?? m.set(q, []).get(q)!).push(v); } };
    const xs = (p: number[]) => p.filter((_, k) => !(k % 2)), zs = (p: number[]) => p.filter((_, k) => k % 2);
    this.piezas.forEach((p, n) => mete(this.idx, xs(p.t), zs(p.t), n));
    for (const e of d.edificios) mete(this.casas, xs(e.p), zs(e.p), e.p);
    for (const p of a.tapan ?? []) mete(this.bajas, xs(p), zs(p), p);
    for (const t of d.tapias ?? []) for (let k = 0; k + 3 < t.length; k += 2) mete(this.muros, [t[k], t[k + 2]], [t[k + 1], t[k + 3]], [t[k], t[k + 1], t[k + 2], t[k + 3]]);
  }

  private teja(I: number, J: number): Teja | null {
    const clave = I + ',' + J, ya = this.tejas.get(clave); if (ya !== undefined) return ya;
    const ps = this.idx.get(clave); if (!ps) { this.tejas.set(clave, null); return null; }
    const x0 = I * LADO - MARGEN, z0 = J * LADO - MARGEN, L = new Uint8Array(N * N).fill(NADA), H = new Float32Array(N * N).fill(-1), C = new Float32Array(N * N * 3), B = new Uint8Array(N * N);
    const col = new Color(), o = { r: 0, g: 0, b: 0 };
    const llena = (p: number[], f: (n: number) => void) => { const X = p.filter((_, k) => !(k % 2)), Z = p.filter((_, k) => k % 2); // polígono por filas
      for (let j = Math.max(0, Math.ceil((Math.min(...Z) - z0) / Q)); j < N && z0 + j * Q <= Math.max(...Z); j++) { const z = z0 + j * Q, c: number[] = []; for (let a = 0, b = X.length - 1; a < X.length; b = a++) if (Z[a] > z !== Z[b] > z) c.push(((X[b] - X[a]) * (z - Z[a])) / (Z[b] - Z[a]) + X[a]); c.sort((u, v) => u - v);
        for (let k = 0; k + 1 < c.length; k += 2) for (let i = Math.max(0, Math.ceil((c[k] - x0) / Q)); i < N && x0 + i * Q <= c[k + 1]; i++) f(j * N + i); } };
    for (const n of ps) { const p = this.piezas[n]; col.set(p.color); col.getRGB(o as never, SRGBColorSpace); llena(p.t, (q) => { if (p.h < H[q]) return; H[q] = p.h; L[q] = p.k; C[q * 3] = o.r * 255; C[q * 3 + 1] = o.g * 255; C[q * 3 + 2] = o.b * 255; if (p.intacta) B[q] = 1; }); }
    // Dentro de casas y tapias el firme sigue un poco: así el borde llega a la pared y no se separa de ella en las esquinas.
    const solido = new Uint8Array(N * N); for (const e of this.casas.get(clave) ?? []) llena(e, (q) => { solido[q] = 1; }); for (const e of this.bajas.get(clave) ?? []) llena(e, (q) => { if (L[q] === NADA) solido[q] = 1; });
    for (const [a, b, c, e] of this.muros.get(clave) ?? []) { const l = Math.hypot(c - a, e - b) || 1, w = 0.17, nx = (-(e - b) / l) * w, nz = ((c - a) / l) * w; llena([a + nx, b + nz, c + nx, e + nz, c - nx, e - nz, a - nx, b - nz], (q) => { solido[q] = 2; }); }
    const firme = (q: number) => L[q] < VETO, copia = (q: number, de: number) => { L[q] = L[de]; for (let k = 0; k < 3; k++) C[q * 3 + k] = C[de * 3 + k]; };
    const crece = (vale: (q: number) => boolean, veces: number) => { for (let v = 0; v < veces; v++) { const nuevo: number[] = []; for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const q = j * N + i; if (firme(q) || !vale(q)) continue; for (const e of [1, -1, N, -N]) if (firme(q + e)) { nuevo.push(q, q + e); break; } } if (!nuevo.length) break; for (let k = 0; k < nuevo.length; k += 2) copia(nuevo[k], nuevo[k + 1]); } };
    const alPie = () => { let fila: [number, number][] = [], visto = new Uint8Array(N * N); for (let q = 0; q < N * N; q++) if (solido[q]) L[q] = NADA;
      for (let q = N; q < N * N - N; q++) if (!solido[q]) for (const e of [1, -1, N, -N]) if (solido[q + e]) fila.push([q + e, q]);
      for (let v = 0; v < 5; v++) { const sig: [number, number][] = []; for (const [q, de] of fila) { if (visto[q] || !solido[q]) continue; visto[q] = 1; if (firme(de)) copia(q, de); for (const e of [1, -1, N, -N]) if (q + e >= 0 && q + e < N * N && solido[q + e] && !visto[q + e]) sig.push([q + e, de]); } fila = sig; } };
    alPie();
    const libre = (q: number) => L[q] === NADA && !solido[q];
    // Rendijas y lenguas de menos de un metro entre dos firmes, o entre firme y pared: se cierran. Los agujeros de menos de 1,5 m² también, salvo los alcorques.
    { const D = new Uint8Array(N * N), R = 2, pon = new Uint8Array(N * N); for (let q = 0; q < N * N; q++) D[q] = firme(q) ? 1 : 0;
      const pasa = (s: Uint8Array, dil: boolean) => { let a = s; for (const e of [1, N]) { const b = new Uint8Array(N * N); for (let j = R; j < N - R; j++) for (let i = R; i < N - R; i++) { const q = j * N + i; let v = dil ? 0 : 1; for (let k = -R; k <= R; k++) v = dil ? v | a[q + k * e] : v & a[q + k * e]; b[q] = v; } a = b; } return a; };
      const cerrado = pasa(pasa(D, true), false); for (let q = 0; q < N * N; q++) if (cerrado[q] && !D[q] && libre(q) && !this.veda(x0 + (q % N) * Q, z0 + Math.floor(q / N) * Q)) pon[q] = 1;
      crece((q) => pon[q] === 1, 8); }
    { const visto = new Uint8Array(N * N), arb = (this.d.arboles ?? []).filter((a) => a[0] > x0 && a[0] < x0 + N * Q && a[1] > z0 && a[1] < z0 + N * Q);
      for (let q = 0; q < N * N; q++) { if (visto[q] || !libre(q)) continue; const pila = [q], isla: number[] = []; visto[q] = 1; let borde = false; while (pila.length) { const u = pila.pop()!; isla.push(u); const i = u % N, j = (u - i) / N; if (!i || !j || i === N - 1 || j === N - 1) { borde = true; continue; } for (const e of [1, -1, N, -N]) if (!visto[u + e] && libre(u + e)) { visto[u + e] = 1; pila.push(u + e); } }
        if (borde || isla.length * Q * Q > 1.5) continue; const X = x0 + (q % N) * Q, Z = z0 + Math.floor(q / N) * Q; if (this.veda(X, Z) || arb.some((a) => Math.hypot(a[0] - X, a[1] - Z) < 1.5)) continue; const s = new Set(isla); crece((u) => s.has(u), 10); } }
    // Un trozo suelto de menos de 3 m² que no toca ningún otro firme no es pavimento: era un resto al pie de la pared.
    { const visto = new Uint8Array(N * N); for (let q = 0; q < N * N; q++) { if (visto[q] || !firme(q) || solido[q]) continue; const pila = [q], isla: number[] = []; let borde = false; visto[q] = 1; while (pila.length) { const u = pila.pop()!; isla.push(u); const i = u % N, j = (u - i) / N; if (!i || !j || i === N - 1 || j === N - 1) { borde = true; continue; } for (const e of [1, -1, N, -N]) if (!visto[u + e] && firme(u + e) && !solido[u + e]) { visto[u + e] = 1; pila.push(u + e); } }
      if (!borde && isla.length * Q * Q < 3) for (const u of isla) L[u] = NADA; } alPie(); }
    const n = this.clases.length, tmp = new Float32Array(N * N);
    const borra = (v: Float32Array) => { for (const e of [1, N]) { tmp.fill(0); for (let j = 6; j < N - 6; j++) for (let i = 6; i < N - 6; i++) { const q = j * N + i; let s = 0; for (let k = -6; k <= 6; k++) s += PESO[k + 6] * v[q + k * e]; tmp[q] = s; } v.set(tmp); } return v; };
    const capas: Float32Array[] = [], colores: Float32Array[] = [];
    for (let k = 0; k < n; k++) { const m = new Float32Array(N * N); let hay = false; for (let q = 0; q < N * N; q++) if (L[q] === k) { m[q] = 1; hay = true; } const mm = hay ? borra(m.slice()) : m; capas.push(mm);
      if (hay) { const c = [0, 1, 2].map((e) => { const v = new Float32Array(N * N); for (let q = 0; q < N * N; q++) if (m[q]) v[q] = C[q * 3 + e]; return borra(v); }), r = new Float32Array(N * N * 3); for (let q = 0; q < N * N; q++) for (let e = 0; e < 3; e++) r[q * 3 + e] = mm[q] > 1e-4 ? c[e][q] / mm[q] : this.clases[k].rgb[e]; colores.push(r); } else colores.push(new Float32Array(0)); }
    // Pegado a una pared el promedio no puede comerse el firme.
    { const cerca = new Uint8Array(N * N); for (let q = 0; q < N * N; q++) if (solido[q]) for (const e of [0, 1, -1, N, -N]) if (q + e >= 0 && q + e < N * N) cerca[q + e] = 1; for (let q = 0; q < N * N; q++) if (cerca[q] && firme(q) && !solido[q]) { let s = 0; for (let k = 0; k < n; k++) s += capas[k][q]; if (s < 0.7) capas[L[q]][q] += 0.7 - s; } }
    // Las capas se guardan acumuladas: cada una incluye a las anteriores, y así entre dos firmes nunca queda rendija.
    for (let k = 1; k < n; k++) for (let q = 0; q < N * N; q++) capas[k][q] += capas[k - 1][q];
    const t: Teja = { capas, col: colores, bajo: borra(Float32Array.from(B)) }; this.tejas.set(clave, t); return t;
  }
  private en(x: number, z: number): [Teja, number, number, number] | null { const I = Math.floor(x / LADO), J = Math.floor(z / LADO), t = this.teja(I, J); if (!t) return null; const u = (x - I * LADO + MARGEN) / Q, w = (z - J * LADO + MARGEN) / Q, i = Math.floor(u), j = Math.floor(w); return [t, j * N + i, u - i, w - j]; }
  private mezcla(v: Float32Array, q: number, u: number, w: number, paso = 1, e = 0) { const g = (k: number) => v[k * paso + e]; return (g(q) * (1 - u) + g(q + 1) * u) * (1 - w) + (g(q + N) * (1 - u) + g(q + N + 1) * u) * w; }
  /** Distancia aproximada al borde de cada firme acumulado, negativa dentro. */
  S(x: number, z: number): number[] { const e = this.en(x, z); if (!e) return this.clases.map(() => 0.62); return e[0].capas.map((c) => (0.5 - this.mezcla(c, e[1], e[2], e[3])) / 0.8); }
  /** Clase de firme en un punto, o -1. */
  clase(x: number, z: number) { return this.S(x, z).findIndex((v) => v < 0); }
  color(x: number, z: number, k: number): number[] { const e = this.en(x, z); return e && e[0].col[k].length ? [0, 1, 2].map((c) => this.mezcla(e[0].col[k], e[1], e[2], e[3], 3, c)) : this.clases[k].rgb; }
  alto(x: number, z: number, k = this.clase(x, z)): number { const h = k >= 0 && this.clases[k].mat === MAT.tierra ? this.a.tierra ?? ALTO_TIERRA : this.a.duro ?? ALTO_FIRME, e = this.en(x, z); return e ? h - Math.min(1, 2 * this.mezcla(e[0].bajo, e[1], e[2], e[3])) * (this.a.hunde ?? 0.08) : h; }

  /** Pinta la lámina, partida por los mismos triángulos que el terreno. */
  pinta(m: Malla) {
    const d = this.d, PASO = d.casco.paso, ox = d.casco.x0, oz = d.casco.z0, n = this.clases.length, y = this.y, yt = (x: number, z: number) => alturaTerreno(d, x, z);
    const memo = new Map<string, number[]>(), s = (p: P2) => { const k = p[0].toFixed(3) + ',' + p[1].toFixed(3); let v = memo.get(k); if (!v) memo.set(k, v = this.S(p[0], p[1])); return v; };
    const alza = (p: P2, k: number): V3 => [p[0], y(p[0], p[1]) + this.alto(p[0], p[1], k), p[1]];
    // Luz continua: con la normal de cada triángulo, los quiebros del terreno parecían paños de pavimento superpuestos.
    const luz = (p: P2): V3 => { const e = 2.5; return [(yt(p[0] - e, p[1]) - yt(p[0] + e, p[1])) / (2 * e), 1, (yt(p[0], p[1] - e) - yt(p[0], p[1] + e)) / (2 * e)]; };
    const tono = (p: P2, k: number) => { const c = this.color(p[0], p[1], k); return new Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, SRGBColorSpace); };
    const tri = (a: P2, b: P2, c: P2, k: number) => { if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) < 1e-4) return; const g0 = m.giro; if (this.clases[k].mat === MAT.adoquin && this.a.giro) m.giro = this.a.giro((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3); m.con(this.clases[k].mat, () => m.triSC(alza(a, k), alza(b, k), alza(c, k), [luz(a), luz(b), luz(c)], [tono(a, k), tono(b, k), tono(c, k)])); m.giro = g0; };
    const normal = (p: P2, g: number): P2 => { const e = 0.4, gx = this.S(p[0] + e, p[1])[g] - this.S(p[0] - e, p[1])[g], gz = this.S(p[0], p[1] + e)[g] - this.S(p[0], p[1] - e)[g], l = Math.hypot(gx, gz) || 1; return [gx / l, gz / l]; };
    const arcen = (a: P2, b: P2, g: number) => { if (enCasa(...a) && enCasa(...b)) return; const ns = [a, b].map((p) => normal(p, g)), malo = [a, b].map((p, k) => enCasa(p[0] + ns[k][0] * 0.35, p[1] + ns[k][1] * 0.35)); if (malo[0] !== malo[1]) ns[malo[0] ? 0 : 1] = ns[malo[0] ? 1 : 0]; const junto = !!this.a.sigue && [a, b].every((p, k) => this.a.sigue!(p[0] + ns[k][0] * 0.2, p[1] + ns[k][1] * 0.2)), q = [a, b].map((p, k) => { const nn = ns[k], cae = Math.min(0.8, Math.max(0, (y(p[0] - nn[0] * 0.6, p[1] - nn[1] * 0.6) - y(p[0] + nn[0] * 1.2, p[1] + nn[1] * 1.2)) / 1.8)), w = junto ? 0.07 : 0.42 + cae * 0.6, x = p[0] + nn[0] * w, z = p[1] + nn[1] * w; return { p: alza(p, g), pie: [x, Math.min(y(x, z) - 0.03, y(...p) + 0.05), z] as V3 }; });
      if (Math.abs(q[0].p[1] - q[0].pie[1]) > 1.2) return; m.con(junto ? this.clases[g].mat : MAT.tierra, () => m.quad(q[0].p, q[1].p, q[1].pie, q[0].pie, junto ? '#' + tono(a, g).getHexString() : this.a.arcen?.(q[0].pie[0], q[0].pie[2]) ?? '#80766a', [0, 1, 0])); };
    const enCasa = (x: number, z: number) => { for (const e of this.casas.get(Math.floor(x / LADO) + ',' + Math.floor(z / LADO)) ?? []) { let s = false; for (let i = 0, j = e.length - 2; i < e.length; j = i, i += 2) if (e[i + 1] > z !== e[j + 1] > z && x < ((e[j] - e[i]) * (z - e[i + 1])) / (e[j + 1] - e[i + 1]) + e[i]) s = !s; if (s) return true; } return false; };
    type Pt = { p: P2; s: number[] };
    /** Punto del borde entre a y b, buscado en el campo de verdad: el canto recto sale recto. */
    const cruce = (a: P2, b: P2, g: number): P2 => { if (a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])) { const t = a; a = b; b = t; } let lo = 0, hi = 1; const f = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], sg = this.S(...a)[g] < 0; for (let k = 0; k < 9; k++) { const t = (lo + hi) / 2; if (this.S(...f(t))[g] < 0 === sg) lo = t; else hi = t; } return f((lo + hi) / 2); };
    const recorta = (l: Pt[], g: number, signo: number) => { const o: Pt[] = []; l.forEach((a, k) => { const b = l[(k + 1) % l.length], u = a.s[g] * signo, v = b.s[g] * signo; if (u <= 0) o.push(a); if ((u < 0 && v > 0) || (u > 0 && v < 0)) { const p = cruce(a.p, b.p, g), q = this.S(...p), e = q[g]; for (let h = 0; h < n; h++) if (Math.abs(q[h] - e) < 1e-5) q[h] = 0; o.push({ p, s: q }); } }); return o; };
    const parte = (a: P2, b: P2, c: P2, L: number) => {
      // Todos los nodos del triángulo, para no dejarse una isla ni una lengua dentro.
      const x0 = Math.min(a[0], b[0]), z0 = Math.min(a[1], c[1]), nod: P2[] = [], dentro = (x: number, z: number) => { const u = (x - a[0]) / (b[0] - a[0]), v = (z - a[1]) / (c[1] - a[1]); return u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6; };
      const st = L > 2 ? 0.5 : Q; for (let i = 0; i * st <= L + 1e-6; i++) for (let j = 0; j * st <= L + 1e-6; j++) if (dentro(x0 + i * st, z0 + j * st)) nod.push([x0 + i * st, z0 + j * st]);
      const v = nod.map(s), cl = (q: number[]) => { const k = q.findIndex((w) => w < 0); return k < 0 ? n : k; }, k0 = cl(v[0]), igual = v.every((q) => cl(q) === k0);
      if (igual && k0 === n) return;
      const ab: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ac: P2 = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], ce: P2 = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], cuatro = () => { parte(a, ab, ac, L / 2); parte(ab, b, ce, L / 2); parte(ac, ce, c, L / 2); parte(ce, ac, ab, L / 2); };
      const llano = [[a, b, ab], [a, c, ac], [b, c, ce]].every(([u, w, h]) => Math.abs((y(...u) + this.alto(...u, 0) + y(...w) + this.alto(...w, 0)) / 2 - y(...h) - this.alto(...h, 0)) < 0.012);
      if (!llano && L > 0.7) { cuatro(); return; }
      if (igual) { if (L > 2.6) { const t = [a, b, c].map((p) => this.color(...p, k0)), t2 = [ab, ac, ce].map((p) => this.color(...p, k0)), des = Math.max(...[[0, 1, 0], [0, 2, 1], [1, 2, 2]].map(([i, j, h]) => Math.abs((t[i][0] + t[j][0]) / 2 - t2[h][0]))); if (des > 5) { cuatro(); return; } } tri(a, b, c, k0); return; }
      const V: Pt[] = [a, b, c].map((p) => ({ p, s: s(p) }));
      if (L > 0.7) for (let g = 0; g < n; g++) {
        const neg = v.some((q) => q[g] < 0), pos = v.some((q) => q[g] >= 0); if (!neg || !pos) continue;
        const cr: P2[] = []; V.forEach((q, k) => { const w = V[(k + 1) % 3]; if (q.s[g] < 0 !== w.s[g] < 0) cr.push(cruce(q.p, w.p, g)); });
        if (cr.length !== 2) { cuatro(); return; }
        const ex = cr[1][0] - cr[0][0], ez = cr[1][1] - cr[0][1], l = Math.hypot(ex, ez); if (l < 0.05) { cuatro(); return; }
        const lado = (p: P2) => ((p[0] - cr[0][0]) * ez - (p[1] - cr[0][1]) * ex) / l, ref = V.find((q) => q.s[g] < 0)!, sg = Math.sign(lado(ref.p)) || 1;
        if (nod.some((p, i) => { const h = lado(p) * sg; return Math.abs(h) > 0.06 && h > 0 !== v[i][g] < 0; }) || Math.abs(this.S((cr[0][0] + cr[1][0]) / 2, (cr[0][1] + cr[1][1]) / 2)[g]) > 0.05) { cuatro(); return; }
      }
      let resto = V;
      for (let g = 0; g < n && resto.length > 2; g++) {
        const l = recorta(resto, g, 1); for (let k = 1; k + 1 < l.length; k++) tri(l[0].p, l[k].p, l[k + 1].p, g);
        if (this.clases[g].mat !== MAT.tierra && l.length > 2) l.forEach((e, k) => { const f = l[(k + 1) % l.length]; if (e.s[g] !== 0 || f.s[g] !== 0 || Math.hypot(e.p[0] - f.p[0], e.p[1] - f.p[1]) < 0.02) return; if (this.clases.some((c, h) => h > g && c.mat !== MAT.tierra && e.s[h] < -0.03 && f.s[h] < -0.03)) return; arcen(e.p, f.p, g); });
        resto = recorta(resto, g, -1);
      }
    };
    const celdas = new Set<string>(); for (const { t, k } of this.piezas) if (k !== VETO) { const X = [t[0], t[2], t[4]], Z = [t[1], t[3], t[5]]; for (let i = Math.floor((Math.min(...X) - 0.6 - ox) / PASO); i <= Math.floor((Math.max(...X) + 0.6 - ox) / PASO); i++) for (let j = Math.floor((Math.min(...Z) - 0.6 - oz) / PASO); j <= Math.floor((Math.max(...Z) + 0.6 - oz) / PASO); j++) celdas.add(i + ',' + j); }
    for (const q of celdas) { const [i, j] = q.split(',').map(Number), x0 = ox + i * PASO, z0 = oz + j * PASO, x1 = x0 + PASO, z1 = z0 + PASO; parte([x0, z0], [x1, z0], [x0, z1], PASO); parte([x1, z1], [x0, z1], [x1, z0], PASO); }
  }

  /** Raya pegada a la lámina: se parte por los triángulos del terreno. `na` y `nb`: normales compartidas con los tramos vecinos. */
  tira(m: Malla, a: P2, b: P2, w: number, color: string, alto: number, mat: number = MAT.liso, na?: P2, nb?: P2) {
    const d = this.d, PASO = d.casco.paso, ox = d.casco.x0, oz = d.casco.z0, ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez); if (L < 0.02) return;
    const T = [0, 1], u0: P2 = [-ez / L, ex / L], A = na ?? u0, Z = nb ?? u0;
    for (const [v0, dv] of [[a[0] - ox, ex], [a[1] - oz, ez], [a[0] + a[1] - ox - oz, ex + ez]]) if (Math.abs(dv) > 1e-6) for (let q = Math.ceil(Math.min(v0, v0 + dv) / PASO); q * PASO < Math.max(v0, v0 + dv); q++) { const t = (q * PASO - v0) / dv; if (t > 1e-4 && t < 1 - 1e-4) T.push(t); }
    T.sort((u, v) => u - v);
    const p = (t: number, f: number): V3 => { const x = a[0] + ex * t + (A[0] + (Z[0] - A[0]) * t) * w * 0.5 * f, z = a[1] + ez * t + (A[1] + (Z[1] - A[1]) * t) * w * 0.5 * f; return [x, this.y(x, z) + this.alto(x, z) + alto, z]; };
    m.con(mat, () => { for (let k = 0; k + 1 < T.length; k++) if (T[k + 1] - T[k] > 1e-4) m.quad(p(T[k], -1), p(T[k], 1), p(T[k + 1], 1), p(T[k + 1], -1), color, [0, 1, 0]); });
  }
}
