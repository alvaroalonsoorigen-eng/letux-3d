import { Color, ShapeUtils, SRGBColorSpace, Vector2 } from 'three';
import FIRMES from '../../scripts/firmes.json';
import { ACERAS_CARRETERA } from './carretera26';
import { FIRMES_A1506, sinBorde } from './a1506';
import { altoEn, PINTURA, remataAceras, type PiezaFirme } from './aceras';
export type { PiezaFirme };
import RELLENOS from './rellenos.json';
import { alturaSuelo, alturaTerreno, azar, caja, dentro, pares, type Calle, type Datos } from '../datos';
import { LUGARES } from '../entrada';
import { faldon, faldonCerrado } from './bordes';
import { enPuente } from './puentes';
import { enRejilla, Lamina, limpia, plano } from './lamina';
import { sinTerrazas } from './terrazas';
import { Malla, MAT, matiz, type V3 } from './malla';

function firme(c: Calle): { color: string; sobre: number; mat: number } {
  // La A 1506 es de asfalto con línea blanca en los bordes (Street View, enero de 2025).
  if (c.tipo === 'secondary') return { color: '#85807a', sobre: 0.19, mat: MAT.asfalto };
  if (c.firme === 'tierra') return { color: '#b3a07e', sobre: 0.1, mat: MAT.tierra };
  // Fueros de Aragón es de hormigón claro con juntas (Street View, enero de 2025); al norte de La Muela pasa a asfalto.
  if (/Fueros de Arag/.test(c.nombre ?? '') && c.firme !== 'asphalt') return { color: '#bfb9ad', sobre: 0.13, mat: MAT.hormigon };
  if (/Constituci/.test(c.nombre ?? '') || c.firme === 'asphalt' || c.tipo === 'primary' || c.tipo === 'tertiary') return { color: /Carretera$|Virgen|Artal/.test(c.nombre ?? '') ? '#948b80' : '#6f6b66', sobre: c.tipo === 'primary' || c.tipo === 'tertiary' ? 0.19 : 0.16, mat: MAT.asfalto };
  if (c.nombre === 'Plaza de España') return { color: '#b9ae9b', sobre: 0.13, mat: MAT.hormigon };
  if (/Mínguez|Huerta/.test(c.nombre ?? '')) return { color: '#aa9e8e', sobre: 0.13, mat: MAT.hormigon };
  if (c.nombre === 'Calle La Muela') return { color: '#b3a792', sobre: 0.13, mat: MAT.hormigon };
  if (c.tipo === 'residential' || c.tipo === 'living_street' || c.tipo === 'pedestrian') return { color: '#cbc7be', sobre: 0.13, mat: MAT.hormigon };
  if (c.tipo === 'service') return { color: '#a39985', sobre: 0.11, mat: MAT.hormigon };
  return { color: '#bfa780', sobre: 0.09, mat: MAT.tierra };
}

/** Suelo de las calles del casco: piezas que encajan sin solaparse, de pared a pared según el Catastro (scripts/firmes_dibujo.py). */
const PIEZAS = remataAceras([...FIRMES_A1506, ...ACERAS_CARRETERA, ...(FIRMES.firmes as PiezaFirme[])]);
export const COTA_FIRME = 0.13;
type P2 = [number, number];
const C_FIRME = 16;
let INDICE: Map<string, PiezaFirme[]> | null = null;
/** Pieza de firme (o de acera, si lleva `alto`) que hay en un punto. */
export function firmeEn(x: number, z: number): PiezaFirme | null {
  if (!INDICE) {
    INDICE = new Map();
    for (const f of PIEZAS) { const b = caja(f.p); for (let i = Math.floor(b.x0 / C_FIRME); i <= Math.floor(b.x1 / C_FIRME); i++) for (let j = Math.floor(b.z0 / C_FIRME); j <= Math.floor(b.z1 / C_FIRME); j++) { const k = i + ',' + j; (INDICE.get(k) ?? INDICE.set(k, []).get(k)!).push(f); } }
  }
  return INDICE.get(Math.floor(x / C_FIRME) + ',' + Math.floor(z / C_FIRME))?.find((f) => dentro(x, z, f.p) && !f.h.some((h) => dentro(x, z, h))) ?? null;
}
/** Recorta un polígono por el semiplano a·x + b·z <= c. */
function corta(q: P2[], a: number, b: number, c: number): P2[] {
  const o: P2[] = [], f = (p: P2) => c - a * p[0] - b * p[1];
  q.forEach((p, k) => { const n = q[(k + 1) % q.length], fp = f(p), fn = f(n); if (fp >= 0) o.push(p); if (fp * fn < 0) { const t = fp / (fp - fn); o.push([p[0] + (n[0] - p[0]) * t, p[1] + (n[1] - p[1]) * t]); } });
  return o;
}
/** Junto a la acera del lado este de la plaza el firme pasa por debajo de su baldosa: con la cota de la acera asomaba en cuñas por encima. */
const cotaFirme = (d: Datos, x: number, z: number) => ((x > -5 && x < 7 && z > -24.3 && z < 5.7) || (x > -22.6 && x < -19 && z > -22 && z < -17.5) || (x > 217 && x < 248.5 && z > -128 && z < -98) ? Math.min(alturaSuelo(d, x, z), alturaTerreno(d, x, z)) : alturaSuelo(d, x, z));
/** Triángulo de un cabo que baja a ras: se parte hasta que siga la rampa. */
function parte(m: Malla, a: V3, b: V3, c: V3, y: (x: number, z: number) => number, color: string) {
  const l = [Math.hypot(a[0] - b[0], a[2] - b[2]), Math.hypot(b[0] - c[0], b[2] - c[2]), Math.hypot(c[0] - a[0], c[2] - a[2])], k = l.indexOf(Math.max(...l));
  if (l[k] < 0.55) { m.tri(a, b, c, color, [0, 1, 0]); return; }
  const [p, q, r] = k === 0 ? [a, b, c] : k === 1 ? [b, c, a] : [c, a, b], X = (p[0] + q[0]) / 2, Z = (p[2] + q[2]) / 2, M: V3 = [X, y(X, Z), Z];
  parte(m, p, M, r, y, color); parte(m, M, q, r, y, color);
}

/** Cubre un contorno con triángulos cortados por los mismos planos que el terreno: apoya entero, sin hundirse ni flotar. */
function manto(m: Malla, d: Datos, f: PiezaFirme, sobre: number, giro: (x: number, z: number) => number) {
  const { x0, z0, paso } = d.casco, r = pares(f.p), hs = f.h.map(pares), todos = [...r, ...hs.flat()], V = (q: P2[]) => q.map((v) => new Vector2(...v));
  for (const t of ShapeUtils.triangulateShape(V(r), hs.map(V))) {
    const T = t.map((i) => todos[i]), b = caja(T.flat());
    for (let i = Math.floor((b.x0 - x0) / paso); x0 + i * paso < b.x1; i++) for (let j = Math.floor((b.z0 - z0) / paso); z0 + j * paso < b.z1; j++) {
      const X = x0 + i * paso, Z = z0 + j * paso, D = X + Z + paso, c = corta(corta(corta(corta(T, -1, 0, -X), 1, 0, X + paso), 0, -1, -Z), 0, 1, Z + paso);
      if (c.length > 2) for (const g of [1, -1]) {
        const v = corta(c, g, g, g * D).map(([x, z]): V3 => [x, cotaFirme(d, x, z) + (f.baja ? sobre - (f.alto ?? 0) + altoEn(f, x, z) : sobre), z]); if (v.length < 3) continue;
        m.giro = giro(v.reduce((a, q) => a + q[0], 0) / v.length, v.reduce((a, q) => a + q[2], 0) / v.length);
        const cabo = f.baja?.some(([x, z]) => v.some((q) => Math.hypot(q[0] - x, q[2] - z) < 4)), Y = (x: number, z: number) => cotaFirme(d, x, z) + sobre - (f.alto ?? 0) + altoEn(f, x, z);
        for (let k = 1; k + 1 < v.length; k++) if (cabo) parte(m, v[0], v[k], v[k + 1], Y, f.color); else m.tri(v[0], v[k], v[k + 1], f.color, [0, 1, 0]);
      }
    }
  }
}

const EN_LAMINA = ['asfalto', 'hormigon', 'adoquin', 'tierra'];
/** Color del firme de Mínguez y de la calle Huerta, dadas por buenas por el usuario: sus piezas se dibujan como siempre y la lámina pasa por debajo. */
const INTACTO = new Set(['#aa9e8e']);
/** Pegada (30 cm) a alguna de esas piezas. */
const pegada = (p: number[], a: PiezaFirme[]) => { for (let k = 0; k < p.length; k += 2) for (const { p: q } of a) for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) { const x = p[k], z = p[k + 1], ex = q[j] - q[i], ez = q[j + 1] - q[i + 1], t = Math.max(0, Math.min(1, ((x - q[i]) * ex + (z - q[i + 1]) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(q[i] + ex * t - x, q[i + 1] + ez * t - z) < 0.3) return true; } return false; };
function mallaFirmes(d: Datos, m: Malla) {
  const casas = d.edificios.map((e) => ({ p: e.p, b: caja(e.p) })), enCasa = (x: number, z: number) => casas.some(({ p, b }) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && dentro(x, z, p));
  const y = (x: number, z: number) => cotaFirme(d, x, z), antes = m.giro;
  const plazas = d.zonas.filter((q) => q.tipo === 'plaza'), enPlaza = (x: number, z: number) => plazas.some((q) => dentro(x, z, q.p));
  // El dibujo del adoquín sigue el tramo de calle más próximo.
  const ejes = d.calles.flatMap((c) => c.p.length < 6 ? [] : Array.from({ length: c.p.length / 3 - 1 }, (_, k) => [c.p[k * 3], c.p[k * 3 + 2], c.p[k * 3 + 3], c.p[k * 3 + 5]]));
  const giro = (x: number, z: number) => { let o = 0, D = 1e9; for (const [a, b, c, e] of ejes) { if (Math.min(a, c) - 12 > x || Math.max(a, c) + 12 < x || Math.min(b, e) - 12 > z || Math.max(b, e) + 12 < z) continue; const ex = c - a, ez = e - b, t = Math.max(0, Math.min(1, ((x - a) * ex + (z - b) * ez) / (ex * ex + ez * ez || 1))), q = Math.hypot(a + ex * t - x, b + ez * t - z); if (q < D) { D = q; o = Math.atan2(ez, ex); } } return o; };
  const apunta = (r: P2[], hs: P2[][], h: number, mat: number, color: string, intacta = false) => { const V = (q: P2[]) => q.map((v) => new Vector2(...v)), todos = [...r, ...hs.flat()]; for (const t of ShapeUtils.triangulateShape(V(r), hs.map(V))) plano('calles', todos[t[0]], todos[t[1]], todos[t[2]], h, mat, color, intacta); };
  for (const q of plazas) apunta(pares(q.p), [], 0.04, MAT.hierba, '#000000');
  const quietas = PIEZAS.filter((f) => !f.alto && INTACTO.has(f.color)); quietas.push(...PIEZAS.filter((f) => !f.alto && f.mat === 'adoquin' && pegada(f.p, quietas)));
  for (const f of PIEZAS) {
    const mat = MAT[f.mat as keyof typeof MAT], sobre = COTA_FIRME + (f.alto ?? 0);
    // El firme de la calzada va en la lámina común (lamina.ts); las aceras en alto siguen siendo piezas macizas.
    if (!f.alto && EN_LAMINA.includes(f.mat)) { apunta(pares(f.p), f.h.map(pares), 0.13, mat, f.color, quietas.includes(f)); if (!quietas.includes(f)) continue; }
    m.con(mat, () => manto(m, d, f, sobre, f.mat === 'adoquin' || f.mat === 'baldosa' ? giro : () => 0)); m.giro = 0;
    // Canto: el de la acera baja hasta la calzada; el del firme se deshace en tierra. Contra una pared u otra pieza igual de alta no hace falta.
    const seco = (x: number, z: number) => { const o = firmeEn(x, z); return (!!o && (o.alto ?? 0) + 0.02 >= (f.alto ?? 0)) || enCasa(x, z) || (!f.alto && enPlaza(x, z)); };
    for (const r of [f.p, ...f.h]) {
      if (!f.alto) { faldonCerrado(m, pares(r), y, sobre, f.color, mat, false, seco, r !== f.p); continue; }
      m.con(MAT.hormigon, () => { const q = pares(r); q.forEach((a, k) => { const b = q[(k + 1) % q.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.02) return;
        let nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (firmeEn(mx + nx * 0.03, mz + nz * 0.03) === f) { nx = -nx; nz = -nz; }
        if (seco(mx + nx * 0.05, mz + nz * 0.05)) return;
        const n = Math.max(1, Math.ceil(L / (f.baja ? 0.4 : 1.5))), v = (t: number, h: number): V3 => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; return [x, y(x, z) + (h > 0 && f.baja ? COTA_FIRME + altoEn(f, x, z) : h), z]; };
        for (let i = 0; i < n; i++) m.quad(v(i / n, sobre), v((i + 1) / n, sobre), v((i + 1) / n, -0.1), v(i / n, -0.1), '#a49d90', [nx, 0, nz]);
      }); });
    }
  }
  // Rellenos entre el firme y el pie de la pared (scripts/pie_firmes.py). `l`: bordes que dan al aire y llevan su caída al terreno.
  for (const q of RELLENOS as { m: string; c: string; s: number; p: number[]; l: number[][] }[]) {
    if (q.s < 0.15 && EN_LAMINA.includes(q.m) && !pegada(q.p, quietas)) { apunta(pares(q.p), [], 0.125, MAT[q.m as keyof typeof MAT], q.c); continue; }
    const mat = MAT[q.m as keyof typeof MAT], r = pares(q.p), sg = r.reduce((s, a, k) => { const b = r[(k + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) > 0 ? 1 : -1;
    m.con(mat, () => manto(m, d, { mat: q.m, color: q.c, p: q.p, h: [] }, q.s, q.m === 'adoquin' ? giro : () => 0)); m.giro = 0;
    for (const l of q.l) { const f = pares(l); if (f.length > 1) faldon(m, f.map(([x, z]): V3 => [x, y(x, z) + q.s, z]), (k) => { const a = f[Math.max(0, k - 1)], b = f[Math.min(f.length - 1, k + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [((b[1] - a[1]) / L) * sg, (-(b[0] - a[0]) / L) * sg]; }, y, q.c, mat, Math.round(f[0][0] * 3)); }
  }
  m.giro = antes;
  // Juntas del hormigón: una a lo largo del eje y otra a escuadra cada 5 m, como en las calles reales del pueblo.
  for (const c of d.calles) if (['residential', 'living_street', 'pedestrian'].includes(c.tipo)) m.con(MAT.liso, () => {
    let t = 0; const e = 0.012, J = '#6d675d', vale = (x: number, z: number) => { const f = firmeEn(x, z); if (d.calles.some((o) => o !== c && o.id < c.id && ['residential', 'living_street', 'pedestrian'].includes(o.tipo) && cercaDe(o, x, z, 2.2))) return false; return f?.mat === 'hormigon' && !f.alto && !enCasa(x, z); };
    for (let k = 0; k + 3 < c.p.length; k += 3) {
      const ax = c.p[k], az = c.p[k + 2], L = Math.hypot(c.p[k + 3] - ax, c.p[k + 5] - az), ux = (c.p[k + 3] - ax) / L, uz = (c.p[k + 5] - az) / L, S = c.ancho / 2 + 2.5; if (L < 0.1) continue;
      const en = (s: number, v: number): V3 => { const X = ax + ux * s - uz * v, Z = az + uz * s + ux * v; return [X, y(X, Z) + COTA_FIRME + 0.006, Z]; };
      // En los codos la losa se corta por la bisectriz: el eje no dobla en el aire. Mínguez y Huerta se quedan como están.
      const esCodo = (q: number) => { if (q < 3 || q + 3 >= c.p.length || /Mínguez|Huerta/.test(c.nombre ?? '')) return false; const a = [c.p[q] - c.p[q - 3], c.p[q + 2] - c.p[q - 1]], b = [c.p[q + 3] - c.p[q], c.p[q + 5] - c.p[q + 2]]; return (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(a[0], a[1]) * Math.hypot(b[0], b[1]) || 1) < 0.94; }, codo = esCodo(k), sig = esCodo(k + 3);
      const px = k ? ax - c.p[k - 3] : ux, pz = k ? az - c.p[k - 1] : uz, pl = Math.hypot(px, pz) || 1, bx = ux + px / pl, bz = uz + pz / pl, bl = Math.hypot(bx, bz) || 1;
      if (codo) { const q = (o: number, f: number): V3 => { const X = ax - (bz / bl) * o + (bx / bl) * f, Z = az + (bx / bl) * o + (bz / bl) * f; return [X, y(X, Z) + COTA_FIRME + 0.006, Z]; }; for (let o = -S; o < S; o += 0.5) { const a = q(o, 0), b = q(o + 0.5, 0); if (vale(a[0], a[2]) && vale(b[0], b[2])) m.quad(q(o, -e), q(o + 0.5, -e), q(o + 0.5, e), q(o, e), J, [0, 1, 0]); } }
      const n = Math.ceil(L), w = L / n; for (let i = 0; i < n; i++) if (vale(ax + ux * i * w, az + uz * i * w) && vale(ax + ux * (i + 1) * w, az + uz * (i + 1) * w)) m.quad(en(i * w, -e), en((i + 1) * w, -e), en((i + 1) * w, e), en(i * w, e), J, [0, 1, 0]);
      for (let s = 5 - (t % 5); s < L; s += 5) if (!(codo && s < 2.2) && !(sig && L - s < 2.2)) for (let o = -S; o < S; o += 0.5) { const a = en(s, o), b = en(s, o + 0.5); if (vale(a[0], a[2]) && vale(b[0], b[2])) m.quad(en(s - e, o), en(s - e, o + 0.5), en(s + e, o + 0.5), en(s + e, o), J, [0, 1, 0]); }
      t += L;
    }
  });
  return giro;
}

/** Color del terreno en un punto, igual que lo pinta terreno.ts con la foto aérea: los caminos de tierra se funden con él. */
const base = new Color('#b59a72'), foto = new Color(), hsl = { h: 0, s: 0, l: 0 };
function tonoSuelo(d: Datos, x: number, z: number, camino: string, f: number): string {
  const r = d.casco, u = (x - r.x0) / r.paso, w = (z - r.z0) / r.paso, i = Math.floor(u), j = Math.floor(w), c = d.colorCasco;
  if (!c || i < 0 || j < 0 || i >= r.nx - 1 || j >= r.nz - 1) return camino;
  const v = [0, 1, 2].map((q) => { const e = (a: number, b: number) => c[(b * r.nx + a) * 3 + q], fx = u - i, fz = w - j; return ((e(i, j) * (1 - fx) + e(i + 1, j) * fx) * (1 - fz) + (e(i, j + 1) * (1 - fx) + e(i + 1, j + 1) * fx) * fz) / 255; });
  foto.setRGB(v[0], v[1], v[2], SRGBColorSpace); foto.getHSL(hsl); foto.setHSL(hsl.h, Math.min(1, hsl.s * 1.35), hsl.l * 0.97);
  return '#' + base.set('#b59a72').lerp(foto, 0.8).lerp(foto.set(camino), f).getHexString();
}

/** Lejos del casco y de los sitios con botón: ahí el terreno tiene un punto cada 25 m y las cintas no necesitan una fila cada 2,5 m. */
const alejado = ([x, z]: P2) => Math.hypot(x, z) > 450 && LUGARES.every((l) => Math.hypot(l.x - x, l.z - z) > 150);
const ENLOSADA = /Iglesia/;

export const mallaCalles = (d: Datos) => sinTerrazas(d, () => trazaCalles(d));
function trazaCalles(d: Datos): Malla {
  const m = new Malla(); limpia('calles'); limpia('ejes');
  const carreteras = d.calles.filter((c) => c.tipo === 'primary' || c.tipo === 'tertiary' || c.tipo === 'secondary');
  const cruces: [number, number][] = [];
  for (const c of carreteras) for (const k of [0, c.p.length - 3]) {
    const x = c.p[k], z = c.p[k + 2];
    if (carreteras.some((o) => o !== c && cercaDe(o, x, z, o.ancho / 2 + 3))) cruces.push([x, z]);
  }
  // Tramos en rejilla, para no rematar el borde que cae dentro de otra calle.
  const C = 12, tramos = new Map<string, [Calle, number][]>();
  for (const c of d.calles) for (let k = 0; k + 3 < c.p.length; k += 3) for (let i = Math.floor((Math.min(c.p[k], c.p[k + 3]) - 6) / C); i <= Math.floor((Math.max(c.p[k], c.p[k + 3]) + 6) / C); i++) for (let j = Math.floor((Math.min(c.p[k + 2], c.p[k + 5]) - 6) / C); j <= Math.floor((Math.max(c.p[k + 2], c.p[k + 5]) + 6) / C); j++) { const q = i + ',' + j; (tramos.get(q) ?? tramos.set(q, []).get(q)!).push([c, k]); }
  const enOtra = (yo: Calle, x: number, z: number, vale?: (o: Calle) => boolean) => (tramos.get(Math.floor(x / C) + ',' + Math.floor(z / C)) ?? []).some(([o, k]) => { if (o === yo || (vale && !vale(o))) return false; const ax = o.p[k], az = o.p[k + 2], ex = o.p[k + 3] - ax, ez = o.p[k + 5] - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(ax + ex * t - x, az + ez * t - z) < o.ancho / 2 - 0.3; });
  let orden = 0;
  const plazas = d.zonas.filter((q) => q.tipo === 'plaza');
  const giro = mallaFirmes(d, m), rayas: ((l: Lamina) => void)[] = [], dentroL = (v: V3) => enRejilla(d, v[0], v[2]);
  const rango = (q: number) => (q === MAT.asfalto ? 2 : q === MAT.tierra ? 0 : 1), RANGO = new Map(d.calles.map((c) => [c, rango(firme(c).mat)]));
  for (const c of d.calles) {
    const losas = ENLOSADA.test(c.nombre ?? '');
    const ancho = losas ? [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1] : [-1, -0.5, 0, 0.5, 1];
    const pts: [number, number][] = [];
    for (let k = 0; k < c.p.length; k += 3) pts.push([c.p[k], c.p[k + 2]]);
    const todas: [number, number][] = [];
    for (let k = 0; k + 1 < pts.length; k++) {
      const [ax, az] = pts[k], [bx, bz] = pts[k + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / (losas ? 1.2 : 2.5)));
      for (let s = 0; s < n; s++) todas.push([ax + ((bx - ax) * s) / n, az + ((bz - az) * s) / n]);
    }
    todas.push(pts[pts.length - 1]);
    // Lo que ya cubren las piezas del casco no se repite: de cada calle queda lo que sale fuera, metido un paso bajo el borde.
    const enMayor = (x: number, z: number) => plazas.some((q) => q.p.some((v, k) => k % 2 === 0 && Math.hypot(v + 10, q.p[k + 1] + 10) < 25) && dentro(x, z, q.p));
    const tapado = todas.map(([x, z]) => [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].some(([a, b]) => !!firmeEn(x + a, z + b) || enMayor(x + a, z + b))), tandas: [number, number][][] = [];
    for (let k = 0; k + 1 < todas.length; k++) { if (tapado[k] && tapado[k + 1]) continue; const u = tandas[tandas.length - 1]; if (u && u[u.length - 1] === todas[k]) u.push(todas[k + 1]); else tandas.push([todas[k], todas[k + 1]]); }
    const punta = orden++;
    for (const muestras of tandas) {
    const { color, sobre: base, mat } = firme(c);
    m.mat = losas ? MAT.adoquin : mat;
    // Unos milímetros por calle: donde se cruzan dos firmes no parpadean ni hacen escalón.
    // El asfalto y el hormigón van a la cota de las piezas del casco: en la junta no hay escalón.
    const sobre = (mat === MAT.tierra || losas ? base : COTA_FIRME - 0.012) + (losas ? 0.03 : 0) + (punta % 5) * 0.0025;
    const semi = c.ancho / 2;
    const enteras: V3[][] = muestras.map((p, k) => {
      const a = muestras[Math.max(0, k - 1)], b = muestras[Math.min(muestras.length - 1, k + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
      return ancho.map((f): V3 => {
        const x = p[0] + nx * semi * f, z = p[1] + nz * semi * f;
        // Donde se cruzan dos firmes manda el mejor (asfalto, hormigón, tierra): el otro pasa por debajo y no asoma en picos.
        return [x, alturaSuelo(d, x, z) + sobre - (firmeEn(x, z) ? (mat !== MAT.tierra && !losas ? 0.025 : Math.abs(z - 300) < 3 ? sobre - COTA_FIRME + 0.012 : sobre - 0.04) : enOtra(c, x, z, (o) => RANGO.get(o)! > RANGO.get(c)!) ? 0.14 : enOtra(c, x, z, (o) => RANGO.get(o) === RANGO.get(c) && o.id < c.id) ? 0.05 : 0), z];
      });
    });
    const normales = muestras.map((_, k): P2 => { const a = muestras[Math.max(0, k - 1)], b = muestras[Math.min(muestras.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    // En lo alejado se quitan las filas que sobran: se unen mientras la recta no se aparte más de 1,5 cm del suelo (arcenes incluidos) y no haya otro firme ni un puente cerca.
    const queda = [0]; {
      const anchas = enteras.map((q, k): V3[] => [-1, 1].flatMap((g) => [0.5, 1].map((e): V3 => { const x = muestras[k][0] + normales[k][0] * g * (semi + e), z = muestras[k][1] + normales[k][1] * g * (semi + e); return [x, alturaSuelo(d, x, z) + sobre, z]; })).concat(q));
      const suelta = muestras.map((p, k) => alejado(p) && !enPuente(p[0], p[1], 6) && anchas[k].every(([x, , z]) => !enOtra(c, x, z) && !firmeEn(x, z)));
      const recta = (a: number, b: number) => { const L = Math.hypot(muestras[b][0] - muestras[a][0], muestras[b][1] - muestras[a][1]) || 1; for (let k = a + 1; k < b; k++) { const t = Math.hypot(muestras[k][0] - muestras[a][0], muestras[k][1] - muestras[a][1]) / L; if (anchas[k].some((v, i) => { const u = anchas[a][i], w = anchas[b][i]; return Math.abs(u[1] + (w[1] - u[1]) * t - v[1]) > 0.015 || Math.hypot(u[0] + (w[0] - u[0]) * t - v[0], u[2] + (w[2] - u[2]) * t - v[2]) > 0.05; })) return false; } return true; };
      for (let a = 0; a + 1 < muestras.length;) { let b = a + 1; while (b + 1 < muestras.length && b - a < 12 && suelta[a] && suelta[b] && suelta[b + 1] && recta(a, b + 1)) b++; queda.push(b); a = b; }
    }
    const filas = queda.map((k) => enteras[k]), normalDe = queda.map((k) => normales[k]), pasos = queda.slice(1).map((k, i) => k - queda[i]), lisa = filas.map((q, k) => mat !== MAT.tierra && !losas && alejado(muestras[queda[k]]) && !enPuente(q[2][0], q[2][2], 6) && q.every((v, f) => Math.abs(q[0][1] + (q[q.length - 1][1] - q[0][1]) * (ancho[f] + 1) / 2 - v[1]) < 0.006));
    muestras.splice(0, muestras.length, ...queda.map((k) => muestras[k]));
    // Dentro de la plaza manda el pavimento de la plaza: la calle no la cruza como una alfombra.
    const enPlaza = (v: V3) => c.nombre !== undefined && /La Muela|Plaza de Esp/.test(c.nombre) && plazas.some((q) => dentro(v[0], v[2], q.p));
    for (let k = 0; k + 1 < filas.length; k++) {
      if (lisa[k] && lisa[k + 1]) { const u = ancho.length - 1; m.quad(filas[k][0], filas[k][u], filas[k + 1][u], filas[k + 1][0], matiz(color, mat === MAT.asfalto && !c.nombre ? 0.5 : azar(c.id * 131 + Math.floor(k / 2) * 5), 0.045), [0, 1, 0]); continue; }
      for (let f = 0; f + 1 < ancho.length; f++) {
        if ([filas[k][f], filas[k][f + 1], filas[k + 1][f + 1], filas[k + 1][f]].every(enPlaza)) continue;
        if ([filas[k][f], filas[k][f + 1], filas[k + 1][f + 1], filas[k + 1][f]].some((v) => enPuente(v[0], v[2], 0.15))) continue;
        const col = losas ? (k % 9 === 4 ? matiz('#b27f6c', azar(k * 7 + f), 0.06) : matiz('#a29b92', azar(c.id * 131 + k * 17 + f * 3), 0.05))
          : mat === MAT.tierra ? tonoSuelo(d, (filas[k][f][0] + filas[k + 1][f + 1][0]) / 2, (filas[k][f][2] + filas[k + 1][f + 1][2]) / 2, color, f === 0 || f + 2 === ancho.length ? 0.3 : 0.5)
          : matiz(color, mat === MAT.asfalto && !c.nombre ? 0.5 : azar(c.id * 131 + Math.floor(k / 2) * 5), 0.045);
        // Dentro de la rejilla fina va en la lámina común; fuera, en su cinta.
        if (!losas && dentroL(filas[k][2]) && dentroL(filas[k + 1][2])) { const e = (v: V3): P2 => [v[0], v[2]], a = e(filas[k][f]), b = e(filas[k][f + 1]), g = e(filas[k + 1][f + 1]), h = e(filas[k + 1][f]), t = '#' + (typeof col === 'string' ? col.slice(1) : col.getHexString()), p = 0.04 * RANGO.get(c)! + 0.02 + (punta % 5) * 0.001; plano('ejes', a, b, g, p, mat, t); plano('ejes', a, g, h, p, mat, t); continue; }
        m.quad(filas[k][f], filas[k][f + 1], filas[k + 1][f + 1], filas[k + 1][f], col, [0, 1, 0]);
      }
    }
    // Donde un tramo empalma con otro en ángulo, un disco del mismo firme tapa la cuña que queda por fuera del quiebro.
    if (!losas) for (const k of [0, c.p.length - 3]) {
      const x = c.p[k], z = c.p[k + 2], hermana = d.calles.some((o) => o !== c && [0, o.p.length - 3].some((q) => Math.hypot(o.p[q] - x, o.p[q + 2] - z) < 0.3) && firme(o).mat === mat && firme(o).color === color);
      if (!hermana || enRejilla(d, x, z) || firmeEn(x, z) || plazas.some((q) => dentro(x, z, q.p))) continue;
      const r = semi - 0.03, y = (px: number, pz: number): V3 => [px, alturaSuelo(d, px, pz) + sobre - 0.004 - (!carreteras.includes(c) && carreteras.some((o) => cercaDe(o, px, pz, o.ancho / 2 - 0.15)) ? 0.11 : 0), pz], e = (q: number, f: number) => y(x + Math.cos((q * Math.PI) / 8) * r * f, z + Math.sin((q * Math.PI) / 8) * r * f), col = matiz(color, 0.5, 0.045);
      for (let q = 0; q < 16; q++) { m.tri(y(x, z), e(q, 0.5), e(q + 1, 0.5), col, [0, 1, 0]); m.quad(e(q, 0.5), e(q + 1, 0.5), e(q + 1, 1), e(q, 1), col, [0, 1, 0]); }
    }
    // Bordes y testeros: el firme se deshace en un arcén que baja al terreno, sin canto de lámina.
    { const u = ancho.length - 1, dir = (k: number, g: number): [number, number] => { const a = filas[k][0], b = filas[k][u], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [((b[0] - a[0]) / l) * g, ((b[2] - a[2]) / l) * g]; };
      const y = (x: number, z: number) => alturaSuelo(d, x, z), no = (x: number, z: number) => (!losas && enRejilla(d, x, z)) || !!firmeEn(x, z) || enPuente(x, z, 3) || enOtra(c, x, z) || plazas.some((q) => dentro(x, z, q.p)), tr = (px: number, pz: number) => tonoSuelo(d, px, pz, mat === MAT.tierra ? color : '#80766a', mat === MAT.tierra ? 0.12 : 0.35);
      faldon(m, filas.map((q) => q[0]), (k) => dir(k, -1), y, color, m.mat, c.id % 997, no, tr); faldon(m, filas.map((q) => q[u]), (k) => dir(k, 1), y, color, m.mat, (c.id % 997) + 1, no, tr);
      for (const [k, h] of [[0, 1], [filas.length - 1, filas.length - 2]]) { const a = filas[k][Math.floor(u / 2)], b = filas[h][Math.floor(u / 2)], l = Math.hypot(a[0] - b[0], a[2] - b[2]) || 1, e: [number, number] = [(a[0] - b[0]) / l, (a[2] - b[2]) / l]; faldon(m, filas[k], () => e, y, color, m.mat, c.id % 991, no, tr); } }
    // Juntas de retracción del hormigón y su línea central, como en las calles reales del pueblo.
    if (mat === MAT.hormigon && !losas && c.tipo !== 'service') m.con(MAT.liso, () => {
      const J = '#6d675d', e = 0.012, sube = (v: V3): V3 => [v[0], v[1] + 0.006, v[2]];
      for (let k = 1; k + 1 < filas.length; k++) {
        const A = filas[k], B = filas[k + 1]; if (enPlaza(A[2])) continue; const l = Math.hypot(B[2][0] - A[2][0], B[2][2] - A[2][2]) || 1;
        if (dentroL(A[2]) && dentroL(B[2])) { const E = (v: V3): P2 => [v[0], v[2]]; rayas.push((L) => { const dura = (v: V3) => { const q = L.clase(v[0], v[2]); return q >= 0 && L.clases[q].mat === MAT.hormigon; }; const Y = A[ancho.length - 1], en = (t: number): V3 => [A[0][0] + (Y[0] - A[0][0]) * t, 0, A[0][2] + (Y[2] - A[0][2]) * t]; if (k % 2 === 0 && [0.05, 0.3, 0.5, 0.7, 0.95].every((t) => dura(en(t)))) L.tira(m, E(en(0.012)), E(en(0.988)), 0.024, J, 0.005); if (dura(A[2]) && dura(B[2])) L.tira(m, E(A[2]), E(B[2]), 0.024, J, 0.005); }); continue; }
        const w = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
        if (k % 2 === 0) for (let f = 0; f + 1 < ancho.length; f++) m.quad(sube(A[f]), sube(A[f + 1]), sube(w(A[f + 1], B[f + 1], (e * 2) / l)), sube(w(A[f], B[f], (e * 2) / l)), J, [0, 1, 0]);
        const tr = (2 * e) / c.ancho;
        m.quad(sube(w(A[2], A[1], tr)), sube(w(A[2], A[3], tr)), sube(w(B[2], B[3], tr)), sube(w(B[2], B[1], tr)), J, [0, 1, 0]);
      }
    });
    // Dentro del pueblo la carretera no lleva líneas pintadas (comprobado en Street View).
    if (c.tipo === 'secondary' || ((c.tipo === 'primary' || c.tipo === 'tertiary') && !c.nombre)) {
      let acc = 0;
      // Normal compartida en cada vértice: las rayas doblan sin quiebros en las curvas.
      const normal = (k: number): P2 => normalDe[k];
      for (let k = 0; k + 1 < muestras.length; k++) {
        const [ax, az] = muestras[k], [bx, bz] = muestras[k + 1], l = Math.hypot(bx - ax, bz - az);
        const enCruce = (x: number, z: number) => carreteras.some((o) => o !== c && cercaDe(o, x, z, o.ancho / 2 + 0.6) && !continua(c, o, x, z));
        const libre = !enCruce(ax, az) && !enCruce(bx, bz) && cruces.every(([x, z]) => Math.hypot(ax - x, az - z) > c.ancho + 4 && Math.hypot(bx - x, bz - z) > c.ancho + 4);
        acc += l;
        if (!libre || l < 0.05) continue;
        const na = normal(k), nb = normal(k + 1);
        const tira = (o: number, w: number) => {
          if (enRejilla(d, ax, az) && enRejilla(d, bx, bz)) { rayas.push((L) => L.tira(m, [ax + na[0] * o, az + na[1] * o], [bx + nb[0] * o, bz + nb[1] * o], w, '#d5d2c8', 0.012, m.mat, na, nb)); return; }
          const p = (x: number, z: number, f: number, n: P2): V3 => { const px = x + n[0] * (o + f * w), pz = z + n[1] * (o + f * w); return [px, alturaSuelo(d, px, pz) + sobre + 0.015, pz]; };
          m.quad(p(ax, az, -0.5, na), p(ax, az, 0.5, na), p(bx, bz, 0.5, nb), p(bx, bz, -0.5, nb), '#d5d2c8', [0, 1, 0]);
        };
        for (const o of [semi - 0.35, 0.35 - semi]) if (!sinBorde(ax + na[0] * o, az + na[1] * o)) tira(o, 0.12);
        if (c.tipo === 'secondary') continue;
        if (pasos[k] === 1) { if (acc % 7.5 < 3.5) tira(0, 0.12); continue; }
        // Tramo unido: el trazo discontinuo se reparte igual que si siguieran las filas de antes.
        for (let j = 0; j < pasos[k]; j++) { const t0 = j / pasos[k], t1 = (j + 1) / pasos[k]; if ((acc - l + l * t1) % 7.5 >= 3.5) continue; const q = (t: number, f: number): V3 => { const px = ax + (bx - ax) * t + (na[0] + (nb[0] - na[0]) * t) * f * 0.12, pz = az + (bz - az) * t + (na[1] + (nb[1] - na[1]) * t) * f * 0.12; return [px, alturaSuelo(d, px, pz) + sobre + 0.015, pz]; }; m.quad(q(t0, -0.5), q(t0, 0.5), q(t1, 0.5), q(t1, -0.5), '#d5d2c8', [0, 1, 0]); }
      }
    }
    }
  }
  // La cinta de una carretera que sigue fuera de la rejilla está a la misma cota: sin arcén de tierra entre las dos.
  const enCinta = (x: number, z: number) => !enRejilla(d, x, z) && carreteras.some((o) => cercaDe(o, x, z, o.ancho / 2 - 0.1));
  const L = new Lamina(d, { duro: COTA_FIRME, tierra: 0.1, hunde: 0.03, giro, arcen: (x, z) => tonoSuelo(d, x, z, '#80766a', 0.3), sigue: (x, z) => enCinta(x, z) || plazas.some((q) => q.p.some((v, k) => k % 2 === 0 && Math.hypot(v + 10, q.p[k + 1] + 10) < 25) && dentro(x, z, q.p)), y: (x, z) => cotaFirme(d, x, z), tapan: PIEZAS.filter((f) => f.alto).map((f) => f.p) });
  L.pinta(m); for (const f of rayas) f(L);
  // Alcorques: la lámina de la calzada pasa por debajo, así que la tierra se pone encima.
  m.con(MAT.tierra, () => { for (const f of PIEZAS) if (f.alto) for (const h of f.h) if (h.length === 8) { const e = [0, 2, 4, 6].map((k): V3 => [h[k], cotaFirme(d, h[k], h[k + 1]) + COTA_FIRME + 0.02, h[k + 1]]); m.quad(e[0], e[1], e[2], e[3], '#7d6a52', [0, 1, 0]); } });
  for (const [a, b, e, f, w] of PINTURA) L.tira(m, [a, b], [e, f], w, '#d5d2c8', 0.012, MAT.asfalto);
  return m;
}


/** ¿Es `o` la prolongación de `c` por el extremo cercano a (x, z)? Entonces no hay cruce y las rayas siguen. */
function continua(c: Calle, o: Calle, x: number, z: number) {
  for (const k of [0, c.p.length - 3]) for (const q of [0, o.p.length - 3]) {
    if (Math.hypot(c.p[k] - o.p[q], c.p[k + 2] - o.p[q + 2]) > 0.5 || Math.hypot(c.p[k] - x, c.p[k + 2] - z) > 12) continue;
    const i = k ? k - 3 : 3, j = q ? q - 3 : 3, ax = c.p[k] - c.p[i], az = c.p[k + 2] - c.p[i + 2], bx = o.p[j] - o.p[q], bz = o.p[j + 2] - o.p[q + 2];
    if ((ax * bx + az * bz) / (Math.hypot(ax, az) * Math.hypot(bx, bz) || 1) > 0.9) return true;
  }
  return false;
}

function cercaDe(c: Calle, x: number, z: number, r: number) {
  for (let k = 0; k + 3 < c.p.length; k += 3) {
    const ax = c.p[k], az = c.p[k + 2], bx = c.p[k + 3], bz = c.p[k + 5];
    const l2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2));
    if (Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z) < r) return true;
  }
  return false;
}
