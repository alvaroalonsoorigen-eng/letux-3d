import { FAROLAS } from './mobiliario';
import { azar, caja, dentro, pares, type Calle, type Datos } from '../datos';
import { Malla, MAT, matiz, type V3 } from './malla';
import { Pared } from './pared';
import { mallaDeportes } from './deportes';
import { mallaPlaza } from './plaza';
import { mallaViario, type Pegada } from './viario';
import { alero, type Segmento } from './edificios';
import { esMonumento } from './monumentos';

const CALLES_CASCO = new Set(['residential', 'living_street', 'pedestrian', 'service', 'tertiary', 'unclassified', 'primary']);
const ENLOSADAS = /Iglesia|Plaza/;
const FORJA = '#1f1d1b';
const ARRIBA: V3 = [0, 1, 0];

type Muro = { p: Pared; calle: Calle | null; plaza: boolean; tope: number };

class Rejilla<T> {
  m = new Map<string, T[]>();
  constructor(public c = 8) {}
  meter(x0: number, z0: number, x1: number, z1: number, v: T) {
    for (let i = Math.floor(Math.min(x0, x1) / this.c); i <= Math.floor(Math.max(x0, x1) / this.c); i++)
      for (let j = Math.floor(Math.min(z0, z1) / this.c); j <= Math.floor(Math.max(z0, z1) / this.c); j++) {
        const k = i + ',' + j;
        (this.m.get(k) ?? this.m.set(k, []).get(k)!).push(v);
      }
  }
  cerca(x: number, z: number, r: number): Set<T> {
    const out = new Set<T>();
    for (let i = Math.floor((x - r) / this.c); i <= Math.floor((x + r) / this.c); i++)
      for (let j = Math.floor((z - r) / this.c); j <= Math.floor((z + r) / this.c); j++)
        for (const v of this.m.get(i + ',' + j) ?? []) out.add(v);
    return out;
  }
}

function distSeg(x: number, z: number, ax: number, az: number, bx: number, bz: number) {
  const ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1;
  const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / l2));
  return Math.hypot(x - ax - ex * t, z - az - ez * t);
}

/** Tramos de acera con bordillo ya colocados; los lee scripts/revisar.mjs. */
export const ACERAS_PUESTAS: { x: number; z: number; nx: number; nz: number; ancho: number; y: number; alza: number; calle: string }[] = [];
type Acera = { ancho: number; alto: number; color: string; mat: number; firme: number };
/** Tipo de acera de cada calle, comprobado en Street View. Sin entrada: sin acera. */
export function aceraDe(c: Calle | null, z = -999): Acera | null {
  const n = c?.nombre ?? '';
  if (c?.firme === 'tierra') return null;
  // El arranque de Gregorio Artal es estrecho: franja de ladrillo de menos de un metro a cada lado.
  if (/Gregorio Artal/.test(n) && z > -62) return { ancho: 0.85, alto: 0.09, color: '#a88478', mat: MAT.adoquin, firme: 0.15 };
  // Avenida de Aragón, tramo del casco: ladrillo rojizo con bordillo bajo.
  if (/Avenida de Aragón/.test(n) && z < 128) return { ancho: 0.95, alto: 0.08, color: '#a88478', mat: MAT.adoquin, firme: 0.13 };
  const ras = (firme: number): Acera => ({ ancho: 0.95, alto: 0.012, color: '#b39a8c', mat: MAT.adoquin, firme });
  if (/Mínguez|La Muela|Frontón|Carretería|Eras/.test(n)) return ras(0.13);
  // Calle Huerta: franja de hormigón liso a ras, más clara que las losas del centro, sin ladrillo ni bordillo.
  if (/Huerta/.test(n)) return { ancho: 0.95, alto: 0.012, color: '#b3a692', mat: MAT.hormigon, firme: 0.13 };
  if (/Fueros de Arag/.test(n)) return { ancho: 0.95, alto: 0.07, color: '#a88478', mat: MAT.adoquin, firme: 0.13 };
  if (/Constituci/.test(n)) return { ancho: 0.7, alto: 0.09, color: '#b08d80', mat: MAT.adoquin, firme: 0.16 };
  if (/Gregorio Artal|Calle Carretera/.test(n)) return { ancho: 1.9, alto: 0.12, color: '#bdb4a4', mat: MAT.hormigon, firme: 0.15 };
  if (/Avenida de la Virgen/.test(n)) return { ancho: 1.3, alto: 0.12, color: '#b7b0a4', mat: MAT.hormigon, firme: 0.19 };
  if (/Avenida de Aragón/.test(n)) return { ancho: 0.6, alto: 0.1, color: '#b3aca0', mat: MAT.hormigon, firme: 0.13 };
  return null;
}

/** Farolas de pared ya situadas. Las cuelga edificios.ts, que sabe dónde quedan las ventanas y los balcones. */
export const FAROLAS_PARED: { P: Pared; s: number; y: number; pinta: (m: Malla, s: number) => void }[] = [];

export function mallaUrbano(d: Datos, suelo: (x: number, z: number) => number) {
  const m = new Malla(), segmentos: Segmento[] = [], cables: number[] = []; ACERAS_PUESTAS.length = 0;

  const casas = new Rejilla<{ p: number[]; b: ReturnType<typeof caja> }>();
  for (const e of d.edificios) { const b = caja(e.p); casas.meter(b.x0, b.z0, b.x1, b.z1, { p: e.p, b }); }
  const enCasa = (x: number, z: number) => [...casas.cerca(x, z, 0)].some((q) => x >= q.b.x0 && x <= q.b.x1 && z >= q.b.z0 && z <= q.b.z1 && dentro(x, z, q.p));
  const tramos = new Rejilla<{ c: Calle; a: [number, number]; b: [number, number] }>();
  const delCasco = d.calles.filter((c) => CALLES_CASCO.has(c.tipo));
  for (const c of delCasco) for (let k = 0; k + 3 < c.p.length; k += 3) {
    const a: [number, number] = [c.p[k], c.p[k + 2]], b: [number, number] = [c.p[k + 3], c.p[k + 5]];
    tramos.meter(a[0], a[1], b[0], b[1], { c, a, b });
  }
  const calleEn = (x: number, z: number): Calle | null => {
    let mejor: Calle | null = null, md = Infinity;
    for (const t of tramos.cerca(x, z, 10)) {
      const dd = distSeg(x, z, t.a[0], t.a[1], t.b[0], t.b[1]) - t.c.ancho / 2;
      if (dd < 2.5 && dd < md) { md = dd; mejor = t.c; }
    }
    return mejor;
  };
  const plazas = d.zonas.filter((z) => z.tipo === 'plaza');
  const enPlaza = (x: number, z: number) => plazas.some((q) => dentro(x, z, q.p));

  const vallas = new Rejilla<[number, number, number, number]>();
  for (const t of d.tapias ?? []) for (let k = 0; k + 3 < t.length; k += 2) vallas.meter(t[k], t[k + 1], t[k + 2], t[k + 3], [t[k], t[k + 1], t[k + 2], t[k + 3]]);
  /** Metros libres delante de una fachada, hasta la casa o la tapia de enfrente. */
  const frente = (P: Pared, s: number) => { for (let t = 0.6; t < 14; t += 0.2) { const [x, , z] = P.en(s, 0, t); if (enCasa(x, z) || [...vallas.cerca(x, z, 0.4)].some((q) => distSeg(x, z, ...q) < 0.3)) return t; } return 14; };
  /** ¿Mira esta fachada a su calle? Las traseras y medianeras no llevan acera. */
  const mira = (P: Pared, s: number, c: Calle | null) => { if (!c) return false; const [x, , z] = P.en(s, 0, 0); let D = Infinity, dx = 0, dz = 0; for (let i = 0; i + 3 < c.p.length; i += 3) { const ex = c.p[i + 3] - c.p[i], ez = c.p[i + 5] - c.p[i + 2], t = Math.max(0, Math.min(1, ((x - c.p[i]) * ex + (z - c.p[i + 2]) * ez) / (ex * ex + ez * ez || 1))), qx = c.p[i] + ex * t - x, qz = c.p[i + 2] + ez * t - z, l = Math.hypot(qx, qz); if (l < D) { D = l; dx = qx; dz = qz; } } return D < 0.6 || (dx * P.nx + dz * P.nz) / D > 0.45; };

  const muros: Muro[] = [];
  const porMuro = new Rejilla<Muro>();
  for (const e of d.edificios) {
    const r = pares(e.p);
    for (let i = 0; i < r.length; i++) {
      const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 1) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L;
      let p = new Pared(ax, az, ux, uz, L);
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (dentro(mx + p.nx * 0.3, mz + p.nz * 0.3, e.p)) p = new Pared(bx, bz, -ux, -uz, L);
      const [ox, , oz] = p.en(L / 2, 0, 0.6);
      if (enCasa(ox, oz)) continue;
      const [cx, , cz] = p.en(L / 2, 0, 1.5);
      const calle = calleEn(cx, cz), plaza = enPlaza(cx, cz);
      if (!calle && !plaza) continue;
      const w = { p, calle, plaza, tope: esMonumento(e.id) ? -99 : e.h1 + alero(e) };
      muros.push(w);
      porMuro.meter(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), w);
    }
  }
  const fachadaHacia = (x: number, z: number, r: number, alto = 0) => {
    let mejor: { w: Muro; s: number; dist: number } | null = null;
    for (const w of porMuro.cerca(x, z, r)) {
      const P = w.p, vx = x - P.x, vz = z - P.z;
      const s = vx * P.ux + vz * P.uz, dd = vx * P.nx + vz * P.nz;
      if (s < 0.6 || s > P.L - 0.6 || dd <= 0.3 || dd > r) continue;
      // Una farola necesita pared detrás en toda su altura: en corrales y cocheras bajas no se cuelga.
      if (alto) { const [fx, , fz] = P.en(s, 0, 0); if (w.tope < suelo(fx, fz) + alto) continue; }
      if (!mejor || dd < mejor.dist) mejor = { w, s, dist: dd };
    }
    return mejor;
  };

  // Aceras: solo donde existen en la calle real (Street View, enero de 2025). En las calles estrechas no hay bordillo,
  // sino una franja de ladrillo a ras del hormigón; en muchas otras el firme llega liso hasta la pared.
  const puntas = new Map<string, { q: [number, number]; t: V3; c: Calle | null; y: number; color: string; mat: number; n: [number, number] }[]>();
  for (const w of muros) {
    if (w.plaza && (!w.calle || ENLOSADAS.test(w.calle.nombre ?? ''))) continue;
    const ac = aceraDe(w.calle, w.p.z);
    if (!ac) continue;
    // Sin parches de ladrillo sueltos en paños de menos de 1,6 m.
    if (ac.alto < 0.03 && w.p.L < 1.6) continue;
    const P = w.p, n = Math.max(1, Math.round(P.L / 2.4)), { alto, color } = ac;
    // La acera nunca se come la calzada: se mide hasta la casa de enfrente y se deja paso para los coches.
    let ancho = ac.ancho;
    if (alto > 0.03) {
      let g = 14; for (const f of [0.1, 0.3, 0.5, 0.7, 0.9]) g = Math.min(g, frente(P, P.L * f));
      // Con menos de 3,7 m entre paredes no cabe acera levantada y paso para un coche: el firme llega a la pared.
      if (g < 3.7 || !mira(P, P.L / 2, w.calle)) continue;
      // Las dos aceras juntas dejan siempre 3 m libres y nunca pasan de la mitad del hueco entre fachadas.
      ancho = Math.min(ancho, (g - 3.1) / 2 - 0.13, g / 4 - 0.1);
      if (ancho < 0.3) continue;
    }
    m.mat = ac.mat; m.giro = Math.atan2(P.uz, P.ux);
    // Junto a la carretera la acera llega hasta el asfalto: sin franja de tierra suelta entre bordillo y calzada.
    const anchoEn = (s: number) => {
      const c = w.calle; if (!c || ac.mat !== MAT.hormigon || alto < 0.03) return ancho;
      const [x, , z] = P.en(s, 0, 0); let q = Infinity; for (let i = 0; i + 3 < c.p.length; i += 3) q = Math.min(q, distSeg(x, z, c.p[i], c.p[i + 2], c.p[i + 3], c.p[i + 5]));
      q -= c.ancho / 2 + 0.1; return q > ancho && q < 3 ? q : ancho;
    };
    for (let k = 0; k < n; k++) {
      const s0 = (k * P.L) / n, s1 = ((k + 1) * P.L) / n, a0 = anchoEn(s0), a1 = anchoEn(s1);
      const y = (s: number, dd: number) => { const [x, , z] = P.en(s, 0, dd); return suelo(x, z) + ac.firme + alto; };
      const a = P.en(s0, y(s0, 0), 0), b = P.en(s1, y(s1, 0), 0), c = P.en(s1, y(s1, a1), a1), e = P.en(s0, y(s0, a0), a0);
      m.quad(a, b, c, e, matiz(color, azar(P.x * 7 + P.z + k), 0.05), ARRIBA);
      if (alto > 0.03) m.con(MAT.hormigon, () => {
        const q0 = P.en(s0, y(s0, a0) + 0.005, a0), q1 = P.en(s1, y(s1, a1) + 0.005, a1), r0 = P.en(s0, y(s0, a0) + 0.005, a0 + 0.13), r1 = P.en(s1, y(s1, a1) + 0.005, a1 + 0.13);
        m.quad(q0, q1, r1, r0, '#b9b3a7', ARRIBA);
        m.quad(r0, r1, [r1[0], r1[1] - alto - ac.firme - 0.12, r1[2]], [r0[0], r0[1] - alto - ac.firme - 0.12, r0[2]], '#a49d90', [P.nx, 0, P.nz]);
      });
    }
    if (alto > 0.03) for (let k = 0; k < n; k++) { const s = ((k + 0.5) * P.L) / n, w0 = anchoEn(s), [x, , z] = P.en(s, 0, 0), [bx, , bz] = P.en(s, 0, w0); ACERAS_PUESTAS.push({ x, z, nx: P.nx, nz: P.nz, ancho: w0, y: suelo(bx, bz) + ac.firme + alto, alza: ac.firme + alto, calle: w.calle?.nombre ?? '' }); }
    if (alto > 0.03) for (const s of [0, P.L]) { const [x, , z] = P.en(s, 0, 0), [tx, , tz] = P.en(s, 0, anchoEn(s) + 0.13), k = Math.round(x * 4) + ',' + Math.round(z * 4);
      (puntas.get(k) ?? puntas.set(k, []).get(k)!).push({ q: [x, z], t: [tx, suelo(tx, tz) + ac.firme + alto, tz], c: w.calle, y: suelo(x, z) + ac.firme + alto, color, mat: ac.mat, n: [P.nx, P.nz] }); }
    // Testeros: la acera es un cuerpo macizo también en los extremos.
    if (alto > 0.03) m.con(MAT.hormigon, () => { for (const [s, g] of [[0, -1], [P.L, 1]]) { const q = (dd: number, h: number): V3 => { const [x, , z] = P.en(s, 0, dd); return [x, suelo(x, z) + (h ? ac.firme + alto : -0.1), z]; }; m.quad(q(0, 0), q(anchoEn(s) + 0.13, 0), q(anchoEn(s) + 0.13, 1), q(0, 1), '#a49d90', [P.ux * g, 0, P.uz * g]); } });
    m.mat = MAT.liso;
  }

  // En las esquinas y quiebros de fachada, las dos aceras se unen: sin cuña vacía entre ellas.
  for (const [A, B] of [...puntas.values()].filter((q) => q.length === 2)) {
    if (A.c !== B.c || A.n[0] * B.n[0] + A.n[1] * B.n[1] < 0.1) continue;
    const nx = A.n[0] + B.n[0], nz = A.n[1] + B.n[1], l = Math.hypot(nx, nz), bajo = (v: V3): V3 => [v[0], suelo(v[0], v[2]) - 0.1, v[2]];
    m.con(A.mat, () => m.tri([A.q[0], A.y, A.q[1]], A.t, B.t, A.color, ARRIBA));
    m.con(MAT.hormigon, () => m.quad(bajo(A.t), bajo(B.t), B.t, A.t, '#a49d90', [nx / l, 0, nz / l]));
  }

  // Rincón del Casino Agrícola: el ladrillo llega de pared a pared, no solo en la franja de la fachada.
  m.giro = 0.7;
  m.con(MAT.adoquin, () => {
    const A = [41.7, 95.5], B = [34.97, 101.08], C = [32.8, 98.2], D = [40.2, 93.9], N = 6;
    const e = (i: number, j: number): V3 => { const u = i / N, v = j / N, x = (A[0] * (1 - u) + B[0] * u) * (1 - v) + (D[0] * (1 - u) + C[0] * u) * v, z = (A[1] * (1 - u) + B[1] * u) * (1 - v) + (D[1] * (1 - u) + C[1] * u) * v; return [x, suelo(x, z) + 0.15, z]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) m.quad(e(i, j), e(i + 1, j), e(i + 1, j + 1), e(i, j + 1), matiz('#b39a8c', azar(i * 7 + j), 0.05), ARRIBA);
  });

  // Farol de forja sobre brazo de pared, como los de las calles de Letux.
  const pintaFarola = (m: Malla, P: Pared, s: number, g: number) => {
    const y = g + 3.9, D = 0.72;
    m.con(MAT.metal, () => {
      P.caja(m, s - 0.05, s + 0.05, y - 0.42, y + 0.1, 0, 0.02, FORJA);
      P.caja(m, s - 0.014, s + 0.014, y - 0.014, y + 0.014, 0, D, FORJA);
      const N = 12; let ant: [number, number] | null = null;
      for (let k = 0; k <= N; k++) { const a = (k / N) * Math.PI * 0.5, q: [number, number] = [0.02 + Math.sin(a) * (D - 0.16), y - 0.38 + (1 - Math.cos(a)) * 0.34];
        if (ant) for (const o of [-0.01, 0.01]) m.quad(P.en(s + o, ant[1], ant[0]), P.en(s + o, q[1], q[0]), P.en(s + o, q[1] + 0.02, q[0]), P.en(s + o, ant[1] + 0.02, ant[0]), FORJA, [P.ux * o, 0, P.uz * o]);
        ant = q; }
    });
    const tr = (y0: number, r0: number, y1: number, r1: number, c: string, mat: number) => m.con(mat, () => { for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3, b = ((k + 1) * Math.PI) / 3, q = (r: number, an: number, yy: number) => P.en(s + Math.cos(an) * r, yy, D + Math.sin(an) * r), am = (a + b) / 2;
      m.quad(q(r0, a, y0), q(r0, b, y0), q(r1, b, y1), q(r1, a, y1), c, [P.ux * Math.cos(am) + P.nx * Math.sin(am), y1 > y0 ? 0.01 : -0.5, P.uz * Math.cos(am) + P.nz * Math.sin(am)]);
    } });
    tr(y + 0.01, 0.03, y + 0.05, 0.1, FORJA, MAT.metal); tr(y + 0.06, 0.095, y + 0.36, 0.155, '#d8d6c8', MAT.vidrio);
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3, w = 0.008, c = Math.cos(a), n = Math.sin(a), f = (r: number, yy: number, o: number) => P.en(s + c * r - n * o, yy, D + n * r + c * o); m.con(MAT.metal, () => m.quad(f(0.1, y + 0.05, -w), f(0.1, y + 0.05, w), f(0.162, y + 0.36, w), f(0.162, y + 0.36, -w), FORJA, [P.ux * c + P.nx * n, 0, P.uz * c + P.nz * n])); }
    tr(y + 0.35, 0.18, y + 0.39, 0.18, FORJA, MAT.metal); tr(y + 0.39, 0.18, y + 0.52, 0.05, FORJA, MAT.metal); tr(y + 0.52, 0.05, y + 0.6, 0.012, FORJA, MAT.metal);
  };
  FAROLAS_PARED.length = 0;
  const farola = (P: Pared, s: number, g: number) => { FAROLAS_PARED.push({ P, s, pinta: (q, sv) => pintaFarola(q, P, sv, g), y: g + 3.9 }); };
  const puestos: [number, number][] = (d.mobiliario ?? []).filter((p) => FAROLAS.has(p.t)).map((p) => [p.x, p.z]);
  puestos.push([103.6, -0.8], [30.6, 99.1]); // las dos fernandinas de casas/detalle.ts
  const libreDe = (x: number, z: number, r: number) => puestos.every(([px, pz]) => Math.hypot(px - x, pz - z) > r);
  // Pared más próxima a un punto visto en la foto, con altura suficiente para lo que se cuelga.
  const pegada: Pegada = (x, z, alto) => {
    let o: ReturnType<Pegada> = null, md = 7;
    for (const w of porMuro.cerca(x, z, 8)) {
      const P = w.p, s = Math.max(0.6, Math.min(P.L - 0.6, (x - P.x) * P.ux + (z - P.z) * P.uz)); if (P.L < 1.3) continue;
      const [fx, , fz] = P.en(s, 0, 0), dd = Math.hypot(fx - x, fz - z), g = suelo(fx, fz);
      if (dd < md && w.tope >= g + alto) { md = dd; o = { P, s, g, tope: w.tope }; }
    }
    return o;
  };
  mallaViario(d, suelo, m, segmentos, pegada, (P, s, g) => { const [fx, , fz] = P.en(s, 0, 0); farola(P, s, g); puestos.push([fx, fz]); });
  for (const c of delCasco) {
    const pts = pares(c.p.filter((_, k) => k % 3 !== 1));
    let acc = azar(c.id) * 20, lado = azar(c.id + 1) < 0.5 ? 1 : -1;
    for (let k = 0; k + 1 < pts.length; k++) {
      const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.1) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux;
      for (let s = 0; s < L; s += 2) {
        const x = ax + ux * s, z = az + uz * s;
        acc += 2;
        const lejos = c.ancho / 2 + 4;
        if (acc >= 22) {
          const f = fachadaHacia(x + nx * lado * 0.5, z + nz * lado * 0.5, lejos, 4.2) ?? fachadaHacia(x - nx * lado * 0.5, z - nz * lado * 0.5, lejos, 4.2);
          if (f) {
            const [fx, , fz] = f.w.p.en(f.s, 0, 0);
            if (libreDe(fx, fz, 12)) { farola(f.w.p, f.s, suelo(fx, fz)); puestos.push([fx, fz]); acc = 0; lado = -lado; }
          }
        }
      }
    }
  }

  mallaDeportes(d, suelo, m, segmentos);
  mallaPlaza(d, suelo, m, segmentos);

  return { malla: m, segmentos, cables };
}
