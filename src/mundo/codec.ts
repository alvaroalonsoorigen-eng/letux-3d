// Formato compacto del pueblo. Todo cae en una rejilla común de medio centímetro o menos, así que dos piezas que se tocan guardan
// exactamente el mismo punto y no se abren rendijas. Lo que se puede deducir (normales, metros sobre el muro) no se guarda.
// Solo usa sumas, productos y raíces: da lo mismo al cocer que en cualquier navegador.
export type Listas = { p: Int16Array; n: Int8Array; c: Uint8Array; m: Int16Array | null; x: Uint16Array | Uint32Array };
/** Datos de una pieza para volver a montarla. `paso` en metros; `o` es el origen, en pasos. */
export type Traza = { v: number; t: number; o: [number, number, number]; paso: number; muro: 0 | 1; suave: 0 | 1; /** Cómo están apuntados los triángulos: ver cifra. */ j: 0 | 1 | 2 };
const NOMBRES = ['xa', 'xb', 'xc', 'ra', 'rb', 'pxa', 'pxb', 'pxc', 'pya', 'pyb', 'pyc', 'pza', 'pzb', 'pzc', 'nf', 'nx', 'ny', 'nz', 'cf', 'cg', 'cr', 'cb', 't', 'g', 'uf', 'ua', 'ub', 'uc', 'vf', 'va', 'vb', 'vc', 'wf', 'wa', 'wb', 'wc', 'ia', 'ib', 'ic', 'id', 'k'] as const;
type F = (typeof NOMBRES)[number];

export class Escribe {
  private f = Object.fromEntries(NOMBRES.map((k) => [k, [] as number[]])) as Record<F, number[]>;
  b(k: F, v: number) { this.f[k].push(v & 255); }
  /** Número con signo en tres planos. */
  z(k: string, v: number) { const q = (v << 1) ^ (v >> 31); this.b((k + 'a') as F, q); this.b((k + 'b') as F, q >>> 8); this.b((k + 'c') as F, q >>> 16); }
  cierra(): { largos: number[]; datos: Uint8Array } {
    const l = NOMBRES.map((k) => this.f[k].length), r = new Uint8Array(l.reduce((a, b) => a + b, 0)); let o = 0;
    for (const k of NOMBRES) { r.set(this.f[k], o); o += this.f[k].length; }
    return { largos: l, datos: r };
  }
}
export class Lee {
  readonly o: Record<F, number>; readonly d: Uint8Array;
  constructor(d: Uint8Array, largos: number[]) { this.d = d; let o = 0; this.o = {} as Record<F, number>; NOMBRES.forEach((k, i) => { this.o[k] = o; o += largos[i]; }); }
  b(k: F): number { return this.d[this.o[k]++]; }
  s(k: F): number { const q = this.d[this.o[k]++]; return (q >>> 1) ^ -(q & 1); }
  z(a: F, b: F, c: F): number { const o = this.o, d = this.d, q = d[o[a]++] | (d[o[b]++] << 8) | (d[o[c]++] << 16); return (q >>> 1) ^ -(q & 1); }
}
const s8 = (v: number) => ((v << 1) ^ (v >> 31)) & 255;

/** Normal de un triángulo en pasos de rejilla, con el tamaño que se le pida; [0, 0, 0] si no tiene superficie. */
function normal(q: Int32Array, a: number, b: number, c: number, r: Float64Array) {
  a *= 3; b *= 3; c *= 3;
  const ux = q[b] - q[a], uy = q[b + 1] - q[a + 1], uz = q[b + 2] - q[a + 2], vx = q[c] - q[a], vy = q[c + 1] - q[a + 1], vz = q[c + 2] - q[a + 2];
  const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.sqrt(x * x + y * y + z * z);
  if (l > 0) { r[0] = x / l; r[1] = y / l; r[2] = z / l; } else r[0] = r[1] = r[2] = 0;
}
/** Normal prevista de cada vértice: la de la primera cara que lo usa o, en el terreno, la media de las caras que se juntan en el punto. */
function previstas(q: Int32Array, x: ArrayLike<number>, sitio: Int32Array, suave: number): Float64Array {
  const nv = q.length / 3, N = new Float64Array(nv * 3), r = new Float64Array(3);
  if (!suave) { let hay = 0; for (let t = 0; t < x.length; t += 3) { let hecho = false; for (let k = 0; k < 3; k++) if (x[t + k] === hay) { if (!hecho) { normal(q, x[t], x[t + 1], x[t + 2], r); hecho = true; } N[hay * 3] = r[0]; N[hay * 3 + 1] = r[1]; N[hay * 3 + 2] = r[2]; hay++; } } return N; }
  const S = new Float64Array(nv * 3);
  for (let t = 0; t < x.length; t += 3) { normal(q, x[t], x[t + 1], x[t + 2], r); for (let k = 0; k < 3; k++) { const s = sitio[x[t + k]] * 3; S[s] += r[0]; S[s + 1] += r[1]; S[s + 2] += r[2]; } }
  for (let i = 0; i < nv; i++) { const s = sitio[i] * 3, l = Math.sqrt(S[s] * S[s] + S[s + 1] * S[s + 1] + S[s + 2] * S[s + 2]) || 1; N[i * 3] = S[s] / l; N[i * 3 + 1] = S[s + 1] / l; N[i * 3 + 2] = S[s + 2] / l; }
  return N;
}

/** Bits que ocuparía una lista bien comprimida, byte a byte. */
function largo(v: ArrayLike<number>, planos: number) {
  let r = 0; for (let k = 0; k < planos; k++) { const c = new Float64Array(256); for (let i = 0; i < v.length; i++) c[(v[i] >>> (8 * k)) & 255]++; for (const n of c) if (n) r += n * Math.log2(v.length / n); }
  return r;
}
/** Vértices de cada punto del terreno, del último al primero. */
class Puntos {
  readonly ult: Int32Array; readonly sig: Int32Array; private igual: (a: number, b: number) => boolean; private repite: boolean;
  constructor(nv: number, igual: (a: number, b: number) => boolean, repite: boolean) { this.ult = new Int32Array(nv).fill(-1); this.sig = new Int32Array(nv); this.igual = igual; this.repite = repite; }
  pon(p: number, v: number) { this.sig[v] = this.ult[p]; this.ult[p] = v; }
  /** El vértice de ese punto con el color de la esquina anterior del triángulo; si no lo hay, el último del punto o, con -1, uno nuevo. */
  toca(p: number, de: number): number { let w = de < 0 ? -1 : this.ult[p]; while (w >= 0 && !this.igual(w, de)) w = this.sig[w]; return w < 0 && this.repite ? this.ult[p] : w; }
}

export type Cruda = { q: Int32Array; tipo: Int8Array | number[]; n: number[]; giro: number[]; c: number[]; m: number[] | null; x: number[]; paso: number; suave: boolean };
export function cifra(e: Escribe, s: Cruda): Traza {
  const { q, x } = s, nv = q.length / 3, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < q.length; i++) { const k = i % 3; if (q[i] < lo[k]) lo[k] = q[i]; if (q[i] > hi[k]) hi[k] = q[i]; }
  const o = [0, 1, 2].map((k) => Math.round((lo[k] + hi[k]) / 2)) as [number, number, number];
  if ([0, 1, 2].some((k) => hi[k] - o[k] > 32700)) throw new Error('Pieza demasiado grande para su rejilla');
  let hay = 0, j: 0 | 1 | 2 = 0;
  const sitio = new Int32Array(nv), pto = new Int32Array(nv), ra = new Int32Array(nv), visto = new Map<string, number>(), lista: number[] = [], ant = [...o];
  for (let i = 0; i < nv; i++) {
    const k = `${q[i * 3]},${q[i * 3 + 1]},${q[i * 3 + 2]}`, h = visto.get(k);
    if (h !== undefined && lista.length - h < 65535) { ra[i] = lista.length - h; sitio[i] = lista[h]; pto[i] = h; }
    else { pto[i] = lista.length; e.z('px', q[i * 3] - ant[0]); e.z('py', q[i * 3 + 1] - ant[1]); e.z('pz', q[i * 3 + 2] - ant[2]); for (let c = 0; c < 3; c++) ant[c] = q[i * 3 + c]; visto.set(k, lista.length); lista.push(i); sitio[i] = i; }
  }
  // Tres maneras de apuntar los triángulos. 0: el vértice. En el terreno, donde varios vértices de distinto color comparten sitio, el punto y, solo si no es el que toca, cuál de ellos es;
  // si ninguno tiene el color de la esquina anterior se espera uno nuevo (1) o el último de ese punto (2). Se queda la más corta.
  const xs: number[] = []; for (const v of x) xs.push(v === hay ? (hay++, 0) : hay - v);
  const iguales = (a: number, b: number) => s.c[a * 3] === s.c[b * 3] && s.c[a * 3 + 1] === s.c[b * 3 + 1] && s.c[a * 3 + 2] === s.c[b * 3 + 2], bits = [largo(xs, 3) + largo(ra, 2), 1e18, 1e18], P: number[][] = [], K: number[][] = [];
  if (s.suave) for (const m of [1, 2]) {
    const q = new Puntos(nv, iguales, m === 2), ps: number[] = P[m] = [], ks: number[] = K[m] = []; let np = 0, h = 0;
    for (let i = 0; i < x.length; i++) {
      const v = x[i], p = pto[v], d = p === np ? 0 : np - p; ps.push(d);
      if (d) { const es = v === h ? -1 : v; let k = 0; if (q.toca(p, i % 3 ? x[i - 1] : -1) !== es) { k = 1; for (let w = q.ult[p]; w !== es && w >= 0; w = q.sig[w]) k++; } ks.push(k); } else np++;
      if (v === h) q.pon(p, h++);
    }
    if (ks.every((k) => k < 256)) bits[m] = largo(ps, 3) + largo(ks, 1);
  }
  if (bits[1] < bits[0]) j = 1; if (bits[2] < bits[j]) j = 2;
  for (const d of j ? P[j] : xs) { e.b('xa', d); e.b('xb', d >>> 8); e.b('xc', d >>> 16); }
  if (j) for (const k of K[j]) e.b('k', k); else for (const d of ra) { e.b('ra', d); e.b('rb', d >>> 8); }
  const N = previstas(q, x, sitio, s.suave ? 1 : 0), cn = [0, 0, 0], cc = [0, 0, 0]; let gi = 0, b0 = 0, b1 = 0, w = 0;
  for (let i = 0; i < nv; i++) {
    const n = [s.n[i * 3], s.n[i * 3 + 1], s.n[i * 3 + 2]], pr = [0, 1, 2].map((k) => Math.round(N[i * 3 + k] * 127));
    if (n.every((v, k) => Math.abs(v - pr[k]) <= 3)) e.b('nf', 0);
    else if (n.every((v, k) => Math.abs(v - cn[k]) <= 1)) e.b('nf', 1);
    else { e.b('nf', 2); e.b('nx', s8(((n[0] - cn[0]) << 24) >> 24)); e.b('ny', s8(((n[1] - cn[1]) << 24) >> 24)); e.b('nz', s8(((n[2] - cn[2]) << 24) >> 24)); for (let k = 0; k < 3; k++) cn[k] = n[k]; }
    const c = [s.c[i * 3], s.c[i * 3 + 1], s.c[i * 3 + 2]];
    if (c.every((v, k) => v === cc[k])) e.b('cf', 0);
    else { e.b('cf', 1); const g = c[1] - cc[1]; e.b('cg', s8((g << 24) >> 24)); e.b('cr', s8(((c[0] - cc[0] - g) << 24) >> 24)); e.b('cb', s8(((c[2] - cc[2] - g) << 24) >> 24)); for (let k = 0; k < 3; k++) cc[k] = c[k]; }
    const t = s.tipo[i]; e.b('t', t); e.b('g', s8(((s.giro[i] - gi) << 24) >> 24)); gi = s.giro[i];
    if (t > 0) {
      const m = s.m!, tu = metros(q, N, i, s.paso), o1 = Math.round(m[i * 3] - tu), o2 = Math.round(m[i * 3] + tu);
      if (Math.abs(o1 - b0) <= 2) e.b('uf', 0); else if (Math.abs(o2 - b1) <= 2) e.b('uf', 1);
      else if (Math.abs(o1 - b0) <= Math.abs(o2 - b1)) { e.b('uf', 2); e.z('u', o1 - b0); b0 = o1; b1 = Math.round(Math.round(o1 + tu) + tu); } else { e.b('uf', 3); e.z('u', o2 - b1); b1 = o2; b0 = Math.round(Math.round(o2 - tu) - tu); }
      const dv = m[i * 3 + 1] - Math.round(q[i * 3 + 1] * s.paso * 400); if (Math.abs(dv) <= 2) e.b('vf', 0); else { e.b('vf', 1); e.z('v', dv); }
      if (Math.abs(m[i * 3 + 2] - w) <= 1) e.b('wf', 0); else { e.b('wf', 1); e.z('w', m[i * 3 + 2] - w); w = m[i * 3 + 2]; }
    }
  }
  return { v: nv, t: x.length, o, paso: s.paso, muro: s.m ? 1 : 0, suave: s.suave ? 1 : 0, j };
}
/** Metros (por 400) a lo largo del muro desde el origen del pueblo, según hacia dónde mira la cara. */
function metros(q: Int32Array, N: Float64Array, i: number, paso: number) {
  const a = N[i * 3], b = N[i * 3 + 2], l = Math.sqrt(a * a + b * b); return l > 1e-6 ? ((q[i * 3 + 2] * a - q[i * 3] * b) / l) * paso * 400 : 0;
}

export function descifra(e: Lee, f: Traza): Listas {
  const nv = f.v, x = nv < 65536 ? new Uint16Array(f.t) : new Uint32Array(f.t), q = new Int32Array(nv * 3), p = new Int16Array(nv * 4), n = new Int8Array(nv * 4), c = new Uint8Array(nv * 4), m = f.muro ? new Int16Array(nv * 4) : null;
  const sitio = new Int32Array(nv), lista = new Int32Array(nv), pto = f.j ? new Int32Array(nv) : null; let hay = 0;
  if (pto) {
    const P = new Puntos(nv, (a, b) => c[a * 4] === c[b * 4] && c[a * 4 + 1] === c[b * 4 + 1] && c[a * 4 + 2] === c[b * 4 + 2], f.j === 2); let np = 0, r = 0, g = 0, b = 0;
    for (let i = 0; i < f.t; i++) {
      const d = e.b('xa') | (e.b('xb') << 8) | (e.b('xc') << 16), p = d ? np - d : np++; let v = -1;
      if (d) { let k = e.b('k'); if (!k) v = P.toca(p, i % 3 ? x[i - 1] : -1); else for (v = P.ult[p]; --k; ) v = P.sig[v]; }
      if (v < 0) {
        v = hay++; pto[v] = p; P.pon(p, v);
        if (e.b('cf')) { const h = e.s('cg'); g = (g + h) & 255; r = (r + h + e.s('cr')) & 255; b = (b + h + e.s('cb')) & 255; }
        c[v * 4] = r; c[v * 4 + 1] = g; c[v * 4 + 2] = b; c[v * 4 + 3] = 255;
      }
      x[i] = v;
    }
  } else { const d = e.d, o = e.o; let a = o.xa, b = o.xb, g = o.xc; for (let i = 0; i < f.t; i++) { const v = d[a++] | (d[b++] << 8) | (d[g++] << 16); x[i] = v ? hay - v : hay++; } o.xa = a; o.xb = b; o.xc = g; }
  let nl = 0, ax = f.o[0], ay = f.o[1], az = f.o[2];
  for (let i = 0; i < nv; i++) {
    const r = pto ? nl - pto[i] : e.b('ra') | (e.b('rb') << 8), i3 = i * 3;
    if (r) { const h = lista[nl - r], h3 = h * 3; sitio[i] = h; q[i3] = q[h3]; q[i3 + 1] = q[h3 + 1]; q[i3 + 2] = q[h3 + 2]; }
    else { ax += e.z('pxa', 'pxb', 'pxc'); ay += e.z('pya', 'pyb', 'pyc'); az += e.z('pza', 'pzb', 'pzc'); q[i3] = ax; q[i3 + 1] = ay; q[i3 + 2] = az; lista[nl++] = i; sitio[i] = i; }
  }
  const N = previstas(q, x, sitio, f.suave); let n0 = 0, n1 = 0, n2 = 0, cr = 0, cg = 0, cb = 0, gi = 0, b0 = 0, b1 = 0, w = 0;
  for (let i = 0; i < nv; i++) {
    const i3 = i * 3, i4 = i * 4, nf = e.b('nf');
    p[i4] = q[i3] - f.o[0]; p[i4 + 1] = q[i3 + 1] - f.o[1]; p[i4 + 2] = q[i3 + 2] - f.o[2];
    if (nf === 0) { n[i4] = Math.round(N[i3] * 127); n[i4 + 1] = Math.round(N[i3 + 1] * 127); n[i4 + 2] = Math.round(N[i3 + 2] * 127); }
    else { if (nf === 2) { n0 += e.s('nx'); n1 += e.s('ny'); n2 += e.s('nz'); n0 = (n0 << 24) >> 24; n1 = (n1 << 24) >> 24; n2 = (n2 << 24) >> 24; } n[i4] = n0; n[i4 + 1] = n1; n[i4 + 2] = n2; }
    if (pto) { /* el color ya está puesto */ } else { if (e.b('cf')) { const g = e.s('cg'); cg = (cg + g) & 255; cr = (cr + g + e.s('cr')) & 255; cb = (cb + g + e.s('cb')) & 255; }
    c[i4] = cr; c[i4 + 1] = cg; c[i4 + 2] = cb; c[i4 + 3] = 255; }
    const t = (e.b('t') << 24) >> 24; p[i4 + 3] = t;
    gi = ((gi + e.s('g')) << 24) >> 24; n[i4 + 3] = gi;
    if (t > 0 && m) {
      const tu = metros(q, N, i, f.paso), uf = e.b('uf');
      if (uf > 1) { const d = e.z('ua', 'ub', 'uc'); if (uf === 2) { const o1 = b0 + d, u = Math.round(o1 + tu); b0 = o1; b1 = Math.round(u + tu); m[i4] = u; } else { const o2 = b1 + d, u = Math.round(o2 - tu); b1 = o2; b0 = Math.round(u - tu); m[i4] = u; } }
      else m[i4] = uf ? Math.round(b1 - tu) : Math.round(b0 + tu);
      m[i4 + 1] = Math.round(q[i3 + 1] * f.paso * 400) + (e.b('vf') ? e.z('va', 'vb', 'vc') : 0);
      if (e.b('wf')) w += e.z('wa', 'wb', 'wc'); m[i4 + 2] = w;
    }
  }
  return { p, n, c, m, x };
}

/** Listas de números de los datos (contornos, árboles, choques): diferencias dentro de cada columna. */
export function numeros(e: Escribe, v: ArrayLike<number>, col: number) { const a = new Array(col).fill(0); for (let i = 0; i < v.length; i++) { const k = i % col, d = v[i] - a[k], q = d < 0 ? -2 * d - 1 : 2 * d; a[k] = v[i]; e.b('ia', q); e.b('ib', q / 256); e.b('ic', q / 65536); e.b('id', q / 16777216); } }
export function deNumeros(e: Lee, n: number, col: number): Float64Array { const v = new Float64Array(n), a = new Array(col).fill(0); for (let i = 0; i < n; i++) { const q = e.b('ia') + e.b('ib') * 256 + e.b('ic') * 65536 + e.b('id') * 16777216; v[i] = a[i % col] += q % 2 ? -(q + 1) / 2 : q / 2; } return v; }

/** Rejilla de alturas: cada valor se guarda como lo que se aparta de sus tres vecinos ya leídos. */
const vecinos = (v: ArrayLike<number>, i: number, j: number, nx: number) => (i ? v[j * nx + i - 1] : 0) + (j ? v[(j - 1) * nx + i] : 0) - (i && j ? v[(j - 1) * nx + i - 1] : 0);
export function rejilla(e: Escribe, v: Int16Array, nx: number) { for (let k = 0; k < v.length; k++) { const d = v[k] - vecinos(v, k % nx, Math.floor(k / nx), nx), q = (d << 1) ^ (d >> 31); e.b('ia', q); e.b('ib', q >>> 8); e.b('ic', q >>> 16); } }
export function deRejilla(e: Lee, n: number, nx: number): Int16Array { const v = new Int16Array(n); for (let k = 0; k < n; k++) v[k] = vecinos(v, k % nx, Math.floor(k / nx), nx) + e.z('ia', 'ib', 'ic'); return v; }

/** Datos con sus listas largas de números sacadas aparte: el texto que queda es pequeño y rápido de leer. */
type Hueco = { $: [largo: number, columnas: number, por: number, filas: number] };
const POR = [1, 10, 100, 1000];
export function guarda(e: Escribe, v: unknown): unknown {
  if (Array.isArray(v)) {
    const filas = v.length > 7 && Array.isArray(v[0]) && v[0].length > 0 && v.every((q) => Array.isArray(q) && q.length === (v[0] as unknown[]).length && q.every((z) => typeof z === 'number'));
    if (filas || (v.length > 7 && v.every((q) => typeof q === 'number'))) {
      const l = (filas ? v.flat() : v) as number[], por = POR.find((k) => l.every((z) => Math.abs(z * k - Math.round(z * k)) < 1e-6));
      if (por) {
        const cuesta = (c: number) => { let s = 0; for (let k = c; k < l.length; k++) s += Math.log2(1 + Math.abs(l[k] - l[k - c]) * por); return s; };
        const c = filas ? (v[0] as number[]).length : [1, 2, 3, 4].reduce((a, b) => (cuesta(b) < cuesta(a) ? b : a));
        numeros(e, l.map((z) => Math.round(z * por)), c); return { $: [l.length, c, por, filas ? 1 : 0] } satisfies Hueco;
      }
    }
    return v.map((q) => guarda(e, q));
  }
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, q]) => [k, guarda(e, q)]));
  return v;
}
export function recupera(e: Lee, v: unknown): unknown {
  if (Array.isArray(v)) return v.map((q) => recupera(e, q));
  if (v && typeof v === 'object') {
    const h = (v as Partial<Hueco>).$;
    if (h) { const l = Array.from(deNumeros(e, h[0], h[1]), (z) => z / h[2]); if (!h[3]) return l; const r: number[][] = []; for (let k = 0; k < l.length; k += h[1]) r.push(l.slice(k, k + h[1])); return r; }
    const r: Record<string, unknown> = {}; for (const k in v) r[k] = recupera(e, (v as Record<string, unknown>)[k]); return r;
  }
  return v;
}

/** Choques, en milímetros: cada uno se cuenta desde donde acaba el anterior y su final desde su comienzo; por columnas, que se aprietan mejor. */
export function choques(e: Escribe, v: number[]) {
  for (let c = 0; c < 4; c++) for (let k = c; k < v.length; k += 4) { const d = v[k] - (c > 1 ? v[k - 2] : k > 3 ? v[k - 2] : 0); if (Math.abs(d) > 8e6) throw new Error('Choque demasiado lejano'); e.z('i', d); }
}
export function deChoques(e: Lee, n: number): Float64Array {
  const v = new Float64Array(n); for (let c = 0; c < 4; c++) for (let k = c; k < n; k += 4) v[k] = e.z('ia', 'ib', 'ic');
  // El primero parte de cero; desde ahí, cada extremo se apoya en el que ya se conoce.
  for (let k = 0; k < n; k++) if (k > 1) v[k] += v[k - 2];
  return v;
}
