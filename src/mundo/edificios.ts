import { INTACTO, SITIOS } from './numeros';
import { Color, ShapeUtils, Vector2, SRGBColorSpace } from 'three';
import { fachadaAyuntamiento } from './casas/ayuntamiento';
import { azar, caja, dentro, registrarSuelo, type Calle, type Datos, type Edificio, type Fachada } from '../datos';
import { COTA_FIRME, firmeEn } from './calles';
import { enTerraza, registrarTerrazas } from './terrazas';
import { ACERAS_PUESTAS, FAROLAS_PARED } from './urbano';
import { Malla, MAT, matiz, type V3 } from './malla';
import { Pared } from './pared';
import { detallar } from './casas/detalle';
import { CHOQUES } from './casas/fuera';
import { RAMPAS } from './rampas';
import { esMonumento, mallaMonumentos } from './monumentos';
import { piezasArtal } from './casas/artal';
import { antena, pintarForja, elegirCochera, balconR, caja_, cables, contador, placa, portonR, puertaR, recercado, teja, ventanaR, type Hueco } from './carpinteria';

/** Casas hechas a mano: levantan ellas mismas su fachada principal. */
type Casa = { id: string; fachada: (m: Malla, P: Pared, o: { g: (s: number) => number; ale: number }) => void; alero: (m: Malla, P: Pared, o: { ale: number; vuelo: number; pendiente: number }) => void };
const mod = import.meta.glob('./casas/casa17.ts', { eager: true }) as Record<string, { fachadaCasa17: Casa['fachada']; aleroCasa17: Casa['alero'] }>;
const DECORADA: Record<string, typeof fachadaAyuntamiento | undefined> = { '4096617XL8649E': fachadaAyuntamiento };
const A_MEDIDA: Record<string, Omit<Casa, 'id'>> = {};
for (const c of Object.values(mod)) A_MEDIDA['4195826XL8649E'] = { fachada: c.fachadaCasa17, alero: c.aleroCasa17 };

/** Santiago Mínguez 7, 17 y 19: revisadas una a una con el dueño del encargo. El motor común no las toca. */
const INTACTA = /^(4195831|4195826|4195825)XL8649E/;

const PLANTA = 2.65, BAJA = 3.0;
const VUELO = 0.45, CANTO_ALERO = 0.18;
const TEJA = '#a8664c';

const hsl = { h: 0, s: 0, l: 0 };
function tejado(foto: string | null, t: number, nave: boolean, out: Color) {
  out.set(foto ?? TEJA);
  out.getHSL(hsl);
  if (nave && hsl.s < 0.1) return matiz(foto!, t, 0.05, out);
  // La foto aérea del IGN sale lavada: dice qué tejado es más claro o más rojo. Los tonos, pardos rosados y tostados, son los del IGN y la foto libre del Ayuntamiento. Nave leída en sombra: pardo medio del pueblo.
  out.getHSL(hsl, SRGBColorSpace);
  const frio = hsl.h > 70 / 360 && hsl.h < 330 / 360, en = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));
  if (nave && foto) return hsl.l < 0.42 ? out.setHSL(21 / 360, 0.16, 0.54 + t * 0.06, SRGBColorSpace) : frio ? matiz(foto, t, 0.05, out) : out.setHSL(hsl.h > 0.9 && hsl.s < 0.15 ? 12 / 360 : hsl.h, Math.min(0.4, hsl.s * 1.05), Math.max(0.46, hsl.l * (0.76 + t * 0.06)), SRGBColorSpace);
  const lejos = !foto || frio, rojo = lejos ? 0.2 : en(hsl.s, 0.15, 0.42), claro = lejos || hsl.l < 0.42 ? 0.5 : en(hsl.l, 0.48, 0.76);
  out.setHSL((21 - 10 * rojo + (t - 0.5) * 8) / 360, 0.15 + 0.24 * rojo * rojo + (t - 0.5) * 0.05, 0.44 + 0.14 * claro + (t - 0.5) * 0.05, SRGBColorSpace);
  return out;
}

export type Segmento = [number, number, number, number];
type P2 = [number, number];

export function alero(e: Edificio): number {
  const n = e.plantas ?? 1;
  if (e.fachada?.at) return e.fachada.at;
  if (e.at) return e.at;
  if (n <= 0) return 2.6;
  return BAJA + (n - 1) * PLANTA;
}

function area(r: P2[]) {
  let s = 0;
  for (let k = 0, l = r.length - 1; k < r.length; l = k++) s += r[l][0] * r[k][1] - r[k][0] * r[l][1];
  return s / 2;
}

function cumbrera(ext: P2[], frente?: [number, number]) {
  if (frente) {
    // En casas entre medianeras el caballete va paralelo a la calle y el agua cae a la fachada.
    const [ux, uz] = frente, vs = ext.map(([x, z]) => -x * uz + z * ux), v0 = Math.min(...vs), v1 = Math.max(...vs);
    return { tx: -uz, tz: ux, centro: (v0 + v1) / 2, semi: Math.max(0.5, (v1 - v0) / 2) };
  }
  let mejor = { area: Infinity, ux: 1, uz: 0, v0: 0, v1: 0, u0: 0, u1: 0 };
  for (let k = 0; k < ext.length; k++) {
    const [ax, az] = ext[k], [bx, bz] = ext[(k + 1) % ext.length];
    const l = Math.hypot(bx - ax, bz - az);
    if (l < 0.5) continue;
    const ux = (bx - ax) / l, uz = (bz - az) / l;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const [x, z] of ext) {
      const u = x * ux + z * uz, v = -x * uz + z * ux;
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
    }
    const a = (u1 - u0) * (v1 - v0);
    if (a < mejor.area) mejor = { area: a, ux, uz, u0, u1, v0, v1 };
  }
  let tx = -mejor.uz, tz = mejor.ux, t0 = mejor.v0, t1 = mejor.v1;
  if (mejor.u1 - mejor.u0 < mejor.v1 - mejor.v0) { tx = mejor.ux; tz = mejor.uz; t0 = mejor.u0; t1 = mejor.u1; }
  return { tx, tz, centro: (t0 + t1) / 2, semi: Math.max(0.5, (t1 - t0) / 2) };
}

/** Lados con vecinos: si un lado entero está pegado, en qué puntos se parte y si algo tapa el alero. */
function medianeras(eds: Edificio[]) {
  const celdas = new Map<string, { b: number; s: Segmento }[]>();
  const todos: { b: number; s: Segmento }[] = [];
  eds.forEach((e, b) => {
    const r = pares(e.p);
    r.forEach((p, k) => {
      const q = r[(k + 1) % r.length];
      const it = { b, s: [p[0], p[1], q[0], q[1]] as Segmento };
      todos.push(it);
      const i0 = Math.floor(Math.min(p[0], q[0]) / 4), i1 = Math.floor(Math.max(p[0], q[0]) / 4);
      const j0 = Math.floor(Math.min(p[1], q[1]) / 4), j1 = Math.floor(Math.max(p[1], q[1]) / 4);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const kk = i + ',' + j;
        (celdas.get(kk) ?? celdas.set(kk, []).get(kk)!).push(it);
      }
    });
  });
  const altos = eds.map((e) => (esMonumento(e.id) ? -1e9 : e.h1 + alero(e)));
  const pegado = (b: number, p: P2, q: P2, desde = -Infinity) => {
    const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l;
    for (const o of celdas.get(Math.floor(mx / 4) + ',' + Math.floor(mz / 4)) ?? []) {
      if (o.b === b || altos[o.b] < desde) continue;
      const [ax, az, bx, bz] = o.s;
      const ol = Math.hypot(bx - ax, bz - az) || 1, ox = (bx - ax) / ol, oz = (bz - az) / ol;
      if (Math.abs(ux * oz - uz * ox) > 0.18) continue;
      const t = Math.max(0, Math.min(1, ((mx - ax) * ox + (mz - az) * oz) / ol));
      if (Math.hypot(mx - ax - ox * ol * t, mz - az - oz * ol * t) < 0.45) return true;
    }
    return false;
  };
  /** Vecinos cuyas paredes pasan a menos de un metro del lado. */
  const cercanos = (b: number, p: P2, q: P2) => {
    const r = new Set<number>();
    for (let i = Math.floor((Math.min(p[0], q[0]) - 1) / 4); i <= Math.floor((Math.max(p[0], q[0]) + 1) / 4); i++)
      for (let j = Math.floor((Math.min(p[1], q[1]) - 1) / 4); j <= Math.floor((Math.max(p[1], q[1]) + 1) / 4); j++)
        for (const o of celdas.get(i + ',' + j) ?? []) if (o.b !== b) r.add(o.b);
    return r;
  };
  /** Parte el lado p-q donde empieza o acaba un vecino: cada tramo dice si lleva alero (`libre`) o si ahí hay otra casa. */
  const tramos = (b: number, p: P2, q: P2, vuelo: number, ale: number): { u: P2; w: P2; libre: boolean }[] => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, cs = [...cercanos(b, p, q)], ss = [0, l];
    if (l < 0.6) return [{ u: p, w: q, libre: !pegado(b, p, q) }];
    for (const c of cs) for (let k = 0, v = eds[c].p; k < v.length; k += 2) {
      const s = (v[k] - p[0]) * ux + (v[k + 1] - p[1]) * uz, t = (v[k] - p[0]) * uz - (v[k + 1] - p[1]) * ux;
      if (s > 0.3 && s < l - 0.3 && t > -0.45 && t < vuelo + 0.1 && ss.every((x) => Math.abs(x - s) > 0.3)) ss.push(s);
    }
    ss.sort((x, y) => x - y);
    const en = (s: number, t = 0): P2 => [p[0] + ux * s + uz * t, p[1] + uz * s - ux * t], r: { u: P2; w: P2; libre: boolean }[] = [];
    for (let i = 0; i + 1 < ss.length; i++) {
      const u = i ? en(ss[i]) : p, w = i + 2 < ss.length ? en(ss[i + 1]) : q, m = en((ss[i] + ss[i + 1]) / 2, Math.max(0.12, vuelo * 0.8));
      const libre = !pegado(b, u, w) && !cs.some((c) => altos[c] > ale - 0.4 && dentro(m[0], m[1], eds[c].p)), a = r[r.length - 1];
      if (a && a.libre === libre) a.w = w; else r.push({ u, w, libre });
    }
    return r;
  };
  return { pegado, tramos };
}

const SILLAR = '#bfa172', SILLAR_CLARO = '#cdb791', CRISTAL = '#2a2724';
const MADERA = '#5a3d2b', LOSA = '#cfc8ba', ENCALADO = '#f1ede6';
export const TROZO = 64;
export type Detalle = { x: number; z: number; malla: Malla };

const esNave = (e: Edificio) => e.uso === 'industrial' || e.uso === 'agricola';
const centro = (r: P2[]) => r.reduce((a, p) => [a[0] + p[0] / r.length, a[1] + p[1] / r.length], [0, 0]);

function fichas(eds: Edificio[]): Fachada[] {
  const cs = eds.map((e) => centro(pares(e.p)));
  const con = eds.map((e, i) => (e.fachada ? i : -1)).filter((i) => i >= 0);
  return eds.map((e, i) => {
    if (e.fachada) return e.fachada;
    let mejor = -1, md = Infinity;
    for (const j of con) {
      if (esNave(eds[j]) !== esNave(e)) continue;
      const d = Math.hypot(cs[j][0] - cs[i][0], cs[j][1] - cs[i][1]);
      if (d < md) { md = d; mejor = j; }
    }
    if (mejor < 0) return esNave(e) ? { m: 'b', c: '#e4e0d6', k: '#9aa0a6' } : { m: 'r', c: '#efe4cc', k: '#6e4a32' };
    const f: Fachada = { ...eds[mejor].fachada! };
    delete f.frente; delete f.h; delete f.b; delete f.arco; delete f.mi; delete f.bc; delete f.te; delete f.e;
    // Lo que se vio en una casa concreta no se copia a la de al lado.
    delete f.c2; delete f.m2; delete f.cu; delete f.sol; delete f.otras; delete f.no; delete f.cb; delete f.ac; delete f.at; delete f.pl;
    return f;
  });
}

const TIPO: Record<string, number> = { s: 1, m: 2, r: 3, l: 8, L: 4, b: 5, x: 3, y: 46 };

type Ctx = {
  /** Sube el umbral de una puerta a medida hasta el pavimento que tiene delante. */
  pisa?: (P: Pared, h: Hueco) => void;
  e: Edificio; f: Fachada; ale: number; vuelo: number; rnd: (k: string) => number;
  suelo: (x: number, z: number) => number; carp: Color; puerta: Color; piedra: boolean; alfeizar: string;
  hueco: { s0: number; s1: number; y: number; y0?: number } | null;
  /** Puerta en arco: no recorta el muro, así que se apunta aquí para que el número de portal vaya a su lado. */
  arco?: Hueco;
  mm: Malla; cortes: Hueco[]; cont: [number, number][]; pared: Color; paredAlta: Color; yAlta: number;
  /** Altura del tejado sobre un punto de la pared: tope de los huecos medidos en foto. */
  techo: (x: number, z: number) => number;
};

export type Sala = { p: number[]; y: number; puerta?: [number, number, number, number] };
export const SALAS: Sala[] = [];
export function abrirSala(d: Datos | undefined, segs: Segmento[], sala: [number, number][], y0: number,
  puerta: { u: [number, number]; w: [number, number]; g: number } | null, suelo: (x: number, z: number) => number) {
  const p = sala.flat();
  const nueva = !SALAS.some((q) => q.p.length === p.length && q.p.every((v, i) => Math.abs(v - p[i]) < 1e-6));
  if (nueva) SALAS.push({ p, y: y0, puerta: puerta ? [...puerta.u, ...puerta.w] : undefined });
  let ux = 0, uz = 0, nx = 0, nz = 0, W = 0;
  if (puerta) {
    W = Math.hypot(puerta.w[0] - puerta.u[0], puerta.w[1] - puerta.u[1]);
    ux = (puerta.w[0] - puerta.u[0]) / W; uz = (puerta.w[1] - puerta.u[1]) / W;
    const cx = sala.reduce((t, q) => t + q[0], 0) / sala.length, cz = sala.reduce((t, q) => t + q[1], 0) / sala.length;
    nx = -uz; nz = ux;
    if ((cx - puerta.u[0]) * nx + (cz - puerta.u[1]) * nz < 0) { nx = -nx; nz = -nz; }
  }
  for (let k = 0; k < sala.length; k++) {
    const a = sala[k], b = sala[(k + 1) % sala.length];
    if (puerta) {
      const da = (a[0] - puerta.u[0]) * nx + (a[1] - puerta.u[1]) * nz, db = (b[0] - puerta.u[0]) * nx + (b[1] - puerta.u[1]) * nz;
      if (Math.abs(da) < 0.7 && Math.abs(db) < 0.7) {
        const sa = (a[0] - puerta.u[0]) * ux + (a[1] - puerta.u[1]) * uz, sb = (b[0] - puerta.u[0]) * ux + (b[1] - puerta.u[1]) * uz;
        const at = (sv: number): [number, number] => [a[0] + ((b[0] - a[0]) * (sv - sa)) / (sb - sa || 1), a[1] + ((b[1] - a[1]) * (sv - sa)) / (sb - sa || 1)];
        const lo = Math.min(sa, sb), hi = Math.max(sa, sb);
        if (lo < -0.02) segs.push([...at(lo), ...at(Math.min(hi, 0))] as Segmento);
        if (hi > W + 0.02) segs.push([...at(Math.max(lo, W)), ...at(hi)] as Segmento);
        continue;
      }
    }
    const cp = cortePaso(a, b);
    if (cp) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (sv: number): [number, number] => [a[0] + ((b[0] - a[0]) * sv) / L, a[1] + ((b[1] - a[1]) * sv) / L];
      if (cp.s0 > 0.02) segs.push([a[0], a[1], ...at(cp.s0)] as Segmento);
      if (cp.s1 < L - 0.02) segs.push([...at(cp.s1), b[0], b[1]] as Segmento);
      continue;
    }
    segs.push([a[0], a[1], b[0], b[1]]);
  }
  if (!d || !nueva) return;
  if (puerta) {
    const T0 = -0.5, T1 = 0.4, gOut = suelo(puerta.u[0] + ux * W / 2 - nx * 0.5, puerta.u[1] + uz * W / 2 - nz * 0.5);
    const st = (x: number, z: number) => [(x - puerta.u[0]) * ux + (z - puerta.u[1]) * uz, (x - puerta.u[0]) * nx + (z - puerta.u[1]) * nz];
    const cs = [[0, T0], [W, T0], [W, T1], [0, T1]].map(([sv, t]) => [puerta.u[0] + ux * sv + nx * t, puerta.u[1] + uz * sv + nz * t]);
    const bb = caja(cs.flat());
    if (y0 > gOut + 0.03) registrarSuelo(d, {
      ...bb,
      dentro: (x, z) => { const [sv, t] = st(x, z); return sv >= -0.05 && sv <= W + 0.05 && t >= T0 && t <= T1; },
      y: (x, z) => { const [, t] = st(x, z); return gOut + (y0 - gOut) * Math.max(0, Math.min(1, (t - T0) / (0.15 - T0))); },
    });
  }
  const bb = caja(p);
  registrarSuelo(d, { ...bb, dentro: (x, z) => dentro(x, z, p), y: () => y0 });
}

export function mallaEdificios(eds: Edificio[], suelo: (x: number, z: number) => number, datos?: Datos) {
  prepararAlzada(datos);
  if (datos) registrarTerrazas(datos);
  const m = new Malla();
  const segmentos: Segmento[] = [];
  CHOQUES.length = RAMPAS.length = 0;
  // Donde no hay medida del láser y la foto enseña más de lo que cabe bajo el alero supuesto, el alero sube lo justo (1,3 m como mucho).
  for (const e of eds) {
    const f = e.fachada; if (!f?.frente || !f.h || e.at || f.at || esMonumento(e.id) || INTACTA.test(e.id) || DECORADA[e.id.split('_')[0]]) continue;
    const [ax, az, bx, bz] = f.frente, l = Math.hypot(bx - ax, bz - az) || 1, filas = f.h.split('/').map((q) => q.trim().split(/\s+/)).filter((q) => q.some((t) => t !== '_'));
    if (!filas.length) continue;
    let nx = (bz - az) / l * 0.6, nz = -(bx - ax) / l * 0.6; if (dentro((ax + bx) / 2 + nx, (az + bz) / 2 + nz, e.p)) { nx = -nx; nz = -nz; }
    const gs = [0.2, 0.5, 0.8].map((t) => suelo(ax + (bx - ax) * t + nx, az + (bz - az) * t + nz)), altas = filas.slice(1);
    const bajo = filas[0].some((t) => t[0] === 'G') ? (f.gh ?? 2.5) + 0.45 : filas[0].some((t) => 'PA'.includes(t[0])) ? 2.55 : 2.2;
    const falta = Math.max(...gs) + bajo + altas.reduce((s, q) => s + (q.every((t) => t[0] === 'v' || t === '_') ? 0.9 : 1.75), 0) - (e.h1 + alero(e));
    // Huecos medidos en foto («V@centro:ancho:vuelo:abajo:arriba»): cabe hasta el dintel más alto.
    const tope = Math.max(0, ...filas.flat().map((t) => +(t.split('@')[1]?.split(':')[4] ?? 0)));
    if (tope) { const m = suelo((ax + bx) / 2 + nx, (az + bz) / 2 + nz) + tope + 0.3 - (e.h1 + alero(e)); if (m > 0.05) e.at = alero(e) + Math.min(1.3, m); continue; }
    if (falta > 0.05) e.at = alero(e) + Math.min(1.3, falta);
  }
  const { pegado: esMedianera, tramos: tramosDe } = medianeras(eds);
  const fs = fichas(eds);
  const trozos = new Map<string, Detalle>();
  const detalle = (x: number, z: number) => {
    const i = Math.floor(x / TROZO), j = Math.floor(z / TROZO), k = i + ',' + j;
    if (!trozos.has(k)) trozos.set(k, { x: (i + 0.5) * TROZO, z: (j + 0.5) * TROZO, malla: new Malla() });
    return trozos.get(k)!.malla;
  };
  const cTeja = new Color(), cPano = new Color(), cFach = new Color(), cZoc = new Color(), cCanto = new Color(), cPied = new Color(), cAlta = new Color();
  const pasos = [...pasosDeSalas(eds, suelo), ...puertasEntre(suelo)];
  PASOS.length = 0;
  PASOS.push(...pasos);
  const paso = cortePaso;
  eds.forEach((e, idx) => {
    if (esMonumento(e.id)) return;
    const ext = pares(e.p);
    if (ext.length < 3) return;
    const huecos = (e.huecos ?? []).map(pares).filter((h) => h.length >= 3);
    if (area(ext) < 0) ext.reverse();
    for (const h of huecos) if (area(h) > 0) h.reverse();

    const f = fs[idx];
    pintarForja(f.fj); elegirCochera(f.po);
    const t = azar(e.id);
    const rnd = (k: string) => azar(e.id + k);
    const nave = esNave(e) && !f.tj, chapa = nave || !!f.zn;
    const ruina = (e.estado === 'ruina' && f.e !== '') || f.e === 'ruina', fija = INTACTA.test(e.id), ref = fija ? e.id : e.id.split('_')[0]; // e: '' en la ficha = la foto la muestra entera
    const [cx, cz] = centro(ext);
    const dm = detalle(cx, cz);
    const base = e.h0 - 1.5;
    const ale = e.h1 + alero(e);
    const al = f.al === 'no' ? '' : f.al ?? (f.m === 'b' || nave ? '' : rnd('al') < (f.m === 'r' ? 0.45 : 0.25) ? 'ladrillo' : rnd('al') > 0.65 ? 'madera' : '');
    const vuelo = f.vu ?? (nave ? 0.25 : al === 'madera' ? 0.62 : al === 'ladrillo' ? 0.32 : VUELO);
    // Canto del tejado: tablero y teja, unos 9 cm. Con 18 parecía una viga lisa.
    const CANTO = fija || nave || f.pl ? CANTO_ALERO : 0.09;
    let principal = -1;
    if (f.frente) {
      const [fx0, fz0, fx1, fz1] = f.frente;
      principal = ext.findIndex((p, a) => {
        const q = ext[(a + 1) % ext.length];
        return (Math.hypot(p[0] - fx0, p[1] - fz0) < 0.3 && Math.hypot(q[0] - fx1, q[1] - fz1) < 0.3)
          || (Math.hypot(p[0] - fx1, p[1] - fz1) < 0.3 && Math.hypot(q[0] - fx0, q[1] - fz0) < 0.3);
      });
    }
    if (principal < 0) {
      let lm = 0;
      ext.forEach((p, a) => {
        const q = ext[(a + 1) % ext.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (l > lm && !esMedianera(idx, p, q)) { lm = l; principal = a; }
      });
    }

    const libreP = principal >= 0 && !esMedianera(idx, ext[principal], ext[(principal + 1) % ext.length]);
    let dirP: [number, number] | undefined;
    if (!nave && libreP) { const p = ext[principal], q = ext[(principal + 1) % ext.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > 1.5) dirP = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }
    const k = cumbrera(ext, nave ? (f.ej ? e.eje : undefined) : f.gi ? undefined : e.eje ?? dirP);
    // Ficha `un`: una sola agua, con la cumbre en el borde de ese lado.
    if (f.un) { k.centro += f.un * k.semi; k.semi *= 2; }
    const pendienteTejado = f.bd?.az || f.pl ? 0 : f.pd ?? (nave ? 0.2 : 0.32);
    const sube = Math.min(k.semi * pendienteTejado, nave ? 2.5 : 3.2);
    const dist = (x: number, z: number) => x * k.tx + z * k.tz - k.centro;
    // Ficha `cu`: tejado a cuatro aguas, con un faldón en cada testero.
    const largos = ext.map(([x, z]) => -x * k.tz + z * k.tx), l0 = Math.min(...largos), l1 = Math.max(...largos), cu = !!f.cu, lm = (l0 + l1) / 2;
    const testero = (x: number, z: number) => { const l = -x * k.tz + z * k.tx; return Math.min(l - l0, l1 - l) / k.semi; };
    const alto = (x: number, z: number) => ale + sube * (cu ? Math.min(1 - Math.abs(dist(x, z)) / k.semi, testero(x, z)) : 1 - Math.abs(dist(x, z)) / k.semi);


    tejado(e.color, t, chapa, cTeja);
    // La textura de teja tira a naranja: el paño lo compensa; bocas y caballetes no la llevan.
    cPano.copy(cTeja); if (!chapa) cPano.setRGB(cTeja.r * 0.84, cTeja.g * 0.98, cTeja.b * 1.62);
    matiz(f.c, azar(ref + 'f'), 0.03, cFach); // todas las partes de una parcela, del mismo tono y con el zócalo a la misma altura
    if (ruina) cFach.lerp(new Color('#7a6a56'), 0.35);
    else if (f.e === 'mal') cFach.multiplyScalar(0.95);
    if (f.c2) matiz(f.c2, azar(ref + 'f2'), 0.03, cAlta); else cAlta.copy(cFach);
    matiz(f.qc ?? SILLAR, azar(ref), 0.06, cPied);
    const hz = f.z ? (f.zh ? f.zh : f.zc === 'piedra' ? 1.2 : 0.8 + azar(ref + 'z') * 0.35) : 0;
    if (f.z) { if (f.zc === 'piedra') cZoc.copy(cPied); else matiz(f.zc ?? '#b0553c', azar(ref), 0.04, cZoc); }
    const viejo = ruina || f.e === 'mal' || (fija && f.m === 'r' && f.pt === undefined && !f.h && !f.otras && (e.ano ?? 1990) < 1945 && rnd('vj') < 0.16); // el desconchado solo sale si la foto lo enseña
    const tipo = viejo && (TIPO[f.m] ?? 3) === 3 ? (ruina || fija ? 7 : 37) : TIPO[f.m] ?? 3, tipo2 = f.m2 ? (viejo && f.m2 === 'r' ? (ruina || fija ? 7 : 37) : TIPO[f.m2] ?? 3) : tipo;
    const yPiso = e.h1 + (f.ya ?? BAJA - 0.1);
    const tipoPiedra = f.pb === 2 ? 2 : 1;
    const esquinas = !ruina && (f.q === 1 || f.m === 'm' || (!e.fachada && f.m === 'r' && rnd('q') < 0.12));
    const esq = (r: P2[], a: number) => {
      const o = r[(a + r.length - 1) % r.length], p = r[a], q = r[(a + 1) % r.length];
      const u1 = Math.atan2(p[1] - o[1], p[0] - o[0]), u2 = Math.atan2(q[1] - p[1], q[0] - p[0]);
      if (!(Math.abs(Math.sin(u2 - u1)) > 0.42 || Math.cos(u2 - u1) < 0)) return false;
      // Si la pared sigue en la casa de al lado no es una esquina: sin columna de sillares en mitad de la fachada.
      if (f.q !== 1) for (const [t, s] of [[u1, 1], [u2, -1]]) { for (const d of [0, 0.35]) { const x = p[0] + Math.cos(t) * 0.45 * s - Math.sin(t) * d, z = p[1] + Math.sin(t) * 0.45 * s + Math.cos(t) * d; if (eds.some((v) => v !== e && Math.abs(v.p[0] - x) < 60 && Math.abs(v.p[1] - z) < 60 && dentro(x, z, v.p))) return false; } }
      return true;
    };

    const medida = f.frente && !e.id.endsWith('_part4') ? A_MEDIDA[e.id.split('_')[0]] : undefined;
    const decorada = DECORADA[e.id.split('_')[0]];
    const ctx: Ctx = {
      e, f, ale, vuelo, rnd, suelo, carp: new Color(f.k), puerta: new Color(f.k),
      piedra: f.m === 's' || f.m === 'm' || (f.m === 'x' && f.pb !== 2), alfeizar: '', hueco: null,
      mm: m, cortes: [], cont: [], pared: f.m === 'l' ? cFach : cFach, paredAlta: cAlta, yAlta: f.c2 || f.m2 ? yPiso : 1e9, techo: alto,
    };
    let abierta: { a: number; s0: number; s1: number; y: number; y0?: number } | null = null;
    ctx.alfeizar = ctx.piedra || f.rc === 'piedra' ? SILLAR_CLARO : '#e6e0d4';

    // Vuelo de cada lado: en el piñón la teja apenas asoma; el alero solo vuela donde cae el agua.
    const cae = (p: P2, q: P2) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return Math.abs(((q[0] - p[0]) * k.tx + (q[1] - p[1]) * k.tz) / l) < 0.45; };
    const bordes = ext.map((p, a) => { const q = ext[(a + 1) % ext.length], v = fija || nave || cu || cae(p, q) ? vuelo : f.vp ?? Math.min(vuelo, 0.18); return { v, t: fija ? [{ u: p, w: q, libre: !esMedianera(idx, p, q) }] : tramosDe(idx, p, q, v, ale) }; });

    for (const anillo of [ext, ...huecos]) {
      for (let a = 0; a < anillo.length; a++) {
        const p = anillo[a], q = anillo[(a + 1) % anillo.length];
        const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (L < 1e-3) { segmentos.push([p[0], p[1], q[0], q[1]]); continue; }
        const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L;
        // Una pared con huecos leídos solo es medianera si la tapa de punta a punta una casa casi tan alta: con el centro tapado, o con un anejo bajo delante, se quedaba ciega entera.
        const leida = !fija && anillo === ext && [{ frente: f.frente, h: f.h }, ...(f.otras ?? [])].some(({ frente: l, h }) => l && h && /[^_/ ]/.test(h) && Math.min(Math.hypot(l[0] - p[0], l[1] - p[1]) + Math.hypot(l[2] - q[0], l[3] - q[1]), Math.hypot(l[2] - p[0], l[3] - p[1]) + Math.hypot(l[0] - q[0], l[1] - q[1])) < 0.6);
        const en = (t: number): P2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        const medianera = anillo === ext && esMedianera(idx, p, q) && (!leida || (esMedianera(idx, p, en(0.3), ale - 1.5) && esMedianera(idx, en(0.7), q, ale - 1.5)));
        ctx.hueco = null; ctx.arco = undefined; ctx.cortes = []; ctx.cont = [];
        const lado = f.otras?.find((o) => o.c && ((Math.hypot(p[0] - o.frente[0], p[1] - o.frente[1]) < 0.3 && Math.hypot(q[0] - o.frente[2], q[1] - o.frente[3]) < 0.3) || (Math.hypot(q[0] - o.frente[0], q[1] - o.frente[1]) < 0.3 && Math.hypot(p[0] - o.frente[2], p[1] - o.frente[3]) < 0.3)));
        const hl = lado?.z ?? hz, cZ = lado?.zc ? new Color(lado.zc) : cZoc, zp = !lado?.zc && f.zc === 'piedra';
        const cF = lado ? new Color(lado.c) : cFach, cA = lado ? cF : cAlta; ctx.pared = cF; ctx.paredAlta = cA;
        const aMedida = anillo === ext && a === principal ? medida : undefined;
        const conFachada = anillo === ext && (!ruina || !!f.h) && !medianera;
        const P = new Pared(p[0], p[1], ux, uz, L);
        if (aMedida) aMedida.fachada(m, P, { g: (sv) => suelo(p[0] + ux * sv + uz * 0.6, p[1] + uz * sv - ux * 0.6), ale });
        else if (conFachada && a === principal && decorada) decorada(m, dm, P, suelo(p[0] + ux * L / 2 + uz * 0.6, p[1] + uz * L / 2 - ux * 0.6), ale, ctx.cortes, f.c);
        else if (conFachada) fachada(dm, P, ctx, a === principal);
        if (conFachada && !aMedida && !(decorada && a === principal) && L > 2.2 && !nave) {
          // Placas solares vistas en la foto aérea, apoyadas en el faldón.
    for (const [x0, z0, x1, z1] of f.sol ?? []) dm.con(MAT.placa, () => {
      const nx = Math.max(1, Math.round((x1 - x0) / 1.02)), nz = Math.max(1, Math.round((z1 - z0) / 1.7)), ax = (x1 - x0) / nx, az = (z1 - z0) / nz;
      for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
        const q = [[0.03, 0.03], [ax - 0.03, 0.03], [ax - 0.03, az - 0.03], [0.03, az - 0.03]].map(([a, b]): P2 => [x0 + i * ax + a, z0 + k * az + b]);
        if (!q.every(([x, z]) => dentro(x, z, e.p))) continue;
        const v = q.map(([x, z]): V3 => [x, alto(x, z) + 0.16, z]);
        dm.quad(v[0], v[1], v[2], v[3], '#1d2a44', [0, 1, 0]);
      }
    });
    const gm = suelo(p[0] + ux * L / 2 + uz * 0.6, p[1] + uz * L / 2 - ux * 0.6);
          // El mazo de cables solo va donde se ve en Street View (ficha `cb`).
          if (f.cb && a === principal) {
            const cb = f.cb, ye = (sv: number) => suelo(p[0] + ux * sv + uz * 0.6, p[1] + uz * sv - ux * 0.6) + cb, ya = ye(0), yb = ye(L);
            if (!ctx.cortes.some((h) => { const y = ya + ((yb - ya) * (h.a + h.b)) / 2 / L; return h.y0 < y + 0.1 && h.y1 > y - 0.1; })) cables(dm, P, ya, yb, rnd('cb') * 99);
          }
          for (const [s0, y] of ctx.cont) for (const sv of [s0, s0 + 0.5, s0 - 0.5, s0 + 0.9, s0 - 0.9]) {
            if (sv < 0.25 || sv > L - 0.25 || ctx.cortes.some((h) => h.a < sv + 0.22 && h.b > sv - 0.22 && h.y0 < y + 0.5 && h.y1 > y - 0.05)) continue;
            contador(dm, P, sv, y, rnd('ct')); break;
          }
          if (f.bd?.az) azotea(dm, P, ctx, a === principal);
          if (f.bd) bandas(dm, P, ctx, e.h1, a === principal);
          if (a === principal && f.ac) aire(dm, P, gm + (f.ac === 2 ? ale - gm - 1.95 : (f.cb ?? 3.05) + 0.45));
          { const st = SITIOS[e.id], l = st?.lado, no = fs[idx].no, junto = (u: P2, x: number, z: number) => Math.hypot(u[0] - x, u[1] - z) < 0.6;
            if (no && st !== null && anillo === ext && (l ? (junto(p, l[0], l[1]) && junto(q, l[2], l[3])) || (junto(p, l[2], l[3]) && junto(q, l[0], l[1])) : a === principal)) placa(dm, P, ctx.arco ? [...ctx.cortes, ctx.arco] : ctx.cortes, no, gm, f.cb ? gm + f.cb : undefined, st, INTACTO.test(e.id) ? 'v' : undefined); }
        }
        const hq = (ctx.hueco ?? (anillo === ext ? paso(p, q) : null)) as { s0: number; s1: number; y: number; y0?: number } | null;
        if (hq) {
          if (ctx.hueco) abierta = { a, ...hq };
          segmentos.push([p[0], p[1], p[0] + ux * hq.s0, p[1] + uz * hq.s0], [p[0] + ux * hq.s1, p[1] + uz * hq.s1, q[0], q[1]]);
        } else segmentos.push([p[0], p[1], q[0], q[1]]);
        const dp = dist(p[0], p[1]), dq = dist(q[0], q[1]);
        let trozos: P2[][] = [[p, q]];
        if (dp * dq < 0) {
          const s = dp / (dp - dq);
          const c: P2 = [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s];
          trozos.splice(0, 1, [p, c], [c, q]);
        }
        const enHueco = (u: P2, w: P2) => !!hq && ((u[0] + w[0]) / 2 - p[0]) * ux + ((u[1] + w[1]) / 2 - p[1]) * uz > hq.s0
          && ((u[0] + w[0]) / 2 - p[0]) * ux + ((u[1] + w[1]) / 2 - p[1]) * uz < hq.s1;
        if (hq) {
          const corte = (t: P2[][], sc: number) => t.flatMap(([u, w]) => {
            const su = (u[0] - p[0]) * ux + (u[1] - p[1]) * uz, sw = (w[0] - p[0]) * ux + (w[1] - p[1]) * uz;
            if ((sc - su) * (sc - sw) >= 0) return [[u, w]];
            const c: P2 = [p[0] + ux * sc, p[1] + uz * sc];
            return [[u, c], [c, w]];
          });
          trozos = corte(corte(trozos, hq.s0), hq.s1);
        }
        const fuera: V3 = [uz, 0, -ux];
        const qq = anillo === ext && esquinas && lado?.q !== 0 ? (esq(anillo, a) ? 10 : 0) + (esq(anillo, (a + 1) % anillo.length) ? 20 : 0) : 0;
        // Cota de la calle en cada extremo: la suciedad del pie sigue la cuesta y no deja una franja oscura suelta.
        const gPie = suelo(p[0] + ux * 0.2 + uz * 0.6, p[1] + uz * 0.2 - ux * 0.6) + 0.1, gPie1 = suelo(q[0] - ux * 0.2 + uz * 0.6, q[1] - uz * 0.2 - ux * 0.6) + 0.1;
        const banda = (u: P2, w: P2, yu0: number, yw0: number, yu1: number, yw1: number, c: Color, tp: number) => {
          if (yu1 <= yu0 + 1e-3 && yw1 <= yw0 + 1e-3) return;
          m.marco = tp ? { ox: p[0], oz: p[1], ux, uz, tipo: tp, L, g: medianera ? undefined : gPie, g1: gPie1 } : null;
          const su = (u[0] - p[0]) * ux + (u[1] - p[1]) * uz, sw = (w[0] - p[0]) * ux + (w[1] - p[1]) * uz;
          const cortes = ctx.cortes.filter((h) => h.b > su + 1e-3 && h.a < sw - 1e-3);
          const xs = [su, ...cortes.flatMap((h) => [h.a, h.b]).filter((v) => v > su + 1e-3 && v < sw - 1e-3).sort((x, y) => x - y), sw];
          for (let i = 0; i + 1 < xs.length; i++) {
            const sa = xs[i], sb = xs[i + 1];
            if (sb - sa < 1e-4) continue;
            const ta = (sa - su) / (sw - su || 1), tb = (sb - su) / (sw - su || 1), mix = (x: number, y: number, t: number) => x + (y - x) * t;
            const A = (y: number): V3 => [p[0] + ux * sa, y, p[1] + uz * sa], B = (y: number): V3 => [p[0] + ux * sb, y, p[1] + uz * sb];
            let ya = mix(yu0, yw0, ta), yb = mix(yu0, yw0, tb);
            const ta1 = mix(yu1, yw1, ta), tb1 = mix(yu1, yw1, tb), medio = (sa + sb) / 2;
            const tapa = (na: number, nb: number) => { if (na > ya + 1e-3 || nb > yb + 1e-3) m.quad(A(ya), B(yb), B(Math.max(yb, nb)), A(Math.max(ya, na)), c, fuera); };
            for (const h of cortes.filter((q) => medio > q.a && medio < q.b).sort((x, y) => x.y0 - y.y0)) {
              tapa(Math.min(h.y0, ta1), Math.min(h.y0, tb1));
              ya = Math.max(ya, Math.min(h.y1, ta1)); yb = Math.max(yb, Math.min(h.y1, tb1));
            }
            tapa(ta1, tb1);
          }
        };
        const gz = (x: number, z: number) => suelo(x + uz * 0.6, z - ux * 0.6);
        if (!aMedida) for (const [u, w] of trozos) {
          const au = alto(u[0], u[1]), aw = alto(w[0], w[1]);
          let lu = base, lw = base;
          if (hq && enHueco(u, w)) {
            if (hq.y0 !== undefined && hq.y0 > base + 0.05) banda(u, w, base, base, hq.y0, hq.y0, cF, tipo === 1 || tipo === 4 || tipo === 5 ? tipo : tipo);
            banda(u, w, hq.y, hq.y, au, aw, cF, tipo === 1 || tipo === 4 || tipo === 5 ? tipo : tipo);
            continue;
          }
          if (hl && !(fija && medianera)) { // también en la pared pegada solo en parte a otra: antes el zócalo se cortaba en la esquina
            const zu = Math.min(gz(u[0], u[1]) + hl, au - 0.3), zw = Math.min(gz(w[0], w[1]) + hl, aw - 0.3);
            banda(u, w, lu, lw, zu, zw, cZ, zp ? 6 : 3);
            lu = zu; lw = zw;
          }
          if (f.m === 'x' && !lado?.m) {
            const pu = Math.min(Math.max(yPiso, lu), au), pw = Math.min(Math.max(yPiso, lw), aw);
            if (f.pb === 2) {
              banda(u, w, lu, lw, pu, pw, cF, (f.pj ? 6 : 3) + qq);
              banda(u, w, pu, pw, au, aw, cPied, tipoPiedra);
            } else {
              banda(u, w, lu, lw, pu, pw, cPied, tipoPiedra);
              banda(u, w, pu, pw, au, aw, cF, 3 + qq);
            }
          } else if ((f.c2 || f.m2) && !lado?.m) {
            const pu = Math.min(Math.max(yPiso, lu), au), pw = Math.min(Math.max(yPiso, lw), aw);
            banda(u, w, lu, lw, pu, pw, cF, tipo);
            banda(u, w, pu, pw, au, aw, cA, tipo2);
          } else { const tl = lado?.m ? TIPO[lado.m] ?? tipo : tipo; banda(u, w, lu, lw, au, aw, cF, tl === 1 || tl === 4 || tl === 5 || tl >= 7 ? tl : tl + qq); }
        }
        m.marco = null;
        if (!conFachada) continue;
        if (aMedida) { aMedida.alero(dm, P, { ale, vuelo, pendiente: sube / k.semi }); continue; }
        // La cornisa va solo en el tramo sin casa delante: nunca se mete en la pared del vecino.
        if (anillo === ext && !ruina && al && !f.pl && (cu || Math.abs(ux * k.tx + uz * k.tz) < 0.4)) for (const { u, w, libre } of bordes[a].t) {
          const l = Math.hypot(w[0] - u[0], w[1] - u[1]);
          if (libre && l > (L > 1.5 ? 0.4 : 1.5) && Math.abs(alto((u[0] + w[0]) / 2, (u[1] + w[1]) / 2) - ale) < 0.3) {
            let s0 = (u[0] - p[0]) * ux + (u[1] - p[1]) * uz, s1 = s0 + l;
            // La cornisa de obra llega a la esquina: no se queda corta por un pico del vecino.
            if (!fija && al !== 'madera') { if (s0 < 0.6) s0 = 0; if (s1 > L - 0.6) s1 = L; }
            const u0 = p[0] + ux * s0, u1 = p[1] + uz * s0;
            cornisa(dm, new Pared(u0, u1, ux, uz, s1 - s0), ale, al, vuelo, sube / k.semi, rnd('c' + a), !fija, fija ? [] : ctx.cortes.map((h) => [h.a - s0, h.b - s0, h.y1]), fija ? undefined : { c: cAlta, a: alto(u0, u1) - ale, b: alto(p[0] + ux * s1, p[1] + uz * s1) - ale });
          }
        }
      }
    }

    if (abierta) interior(m, ext, abierta, e, suelo, undefined, datos, segmentos);

    if (f.pl && f.pr) ext.forEach((p, a) => { const q = ext[(a + 1) % ext.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > 0.6 && !esMedianera(idx, p, q)) celosia(dm, new Pared(p[0], p[1], (q[0] - p[0]) / l, (q[1] - p[1]) / l, l), ale + 0.02, f.pr!, f.pm); });
    if (!nave && !ruina && f.ch && (e.plantas ?? 0) >= 1) {
      const rx = -k.tz, rz = k.tx, sh = (rnd('chs') - 0.5) * 3;
      const px = cx - k.tx * dist(cx, cz) + rx * sh, pz = cz - k.tz * dist(cx, cz) + rz * sh;
      const s = dentro(px, pz, e.p) && enTejado(e.p, px, pz, k.tx, k.tz, 0.6, 0.45); if (s) chimenea(dm, s[0], s[1], alto(s[0], s[1]), rnd('chc') < 0.6 ? ENCALADO : SILLAR_CLARO);
    }

    const { ancho, dentroDe, clase, lado: ladoDe } = contornoTejado(bordes, fija);
    const contorno = ancho.map(([x, z]) => new Vector2(x, z));
    const agujeros = huecos.map((h) => h.map(([x, z]) => new Vector2(x, z)));
    const todos = [...contorno, ...agujeros.flat()];
    for (const [i0, i1, i2] of ShapeUtils.triangulateShape(contorno, agujeros)) {
      const tri = [todos[i0], todos[i1], todos[i2]];
      for (const lado of [1, -1]) {
        const medio = cortar(tri, (v) => lado * dist(v.x, v.y));
        const trozo = (poli: Vector2[]) => { for (let n = 1; n + 1 < poli.length; n++) {
          const [a, b, c] = [poli[0], poli[n], poli[n + 1]].map((v): V3 => [v.x, alto(v.x, v.y), v.y]);
          m.con(chapa ? MAT.metal : f.pl ? MAT.hormigon : MAT.teja, () => m.tri(a, b, c, f.pl ? '#a59c8c' : cPano, [0, 1, 0]));
        } };
        if (!cu) { trozo(medio); continue; }
        const largo = (v: Vector2) => -v.x * k.tz + v.y * k.tx, agua = (v: Vector2) => 1 - (lado * dist(v.x, v.y)) / k.semi;
        const f0 = (v: Vector2) => (largo(v) - l0) / k.semi - agua(v), f1 = (v: Vector2) => (l1 - largo(v)) / k.semi - agua(v);
        trozo(cortar(cortar(medio, (v) => -f0(v)), (v) => lm - largo(v))); trozo(cortar(cortar(medio, (v) => -f1(v)), (v) => largo(v) - lm)); trozo(cortar(cortar(medio, f0), f1));
      }
    }
    cCanto.copy(cTeja).multiplyScalar(0.72); if (f.pl) cCanto.set('#8f8778'); if (f.bj) cCanto.set(f.bj);
    for (let a = 0; a < ancho.length; a++) {
      const p = ancho[a], q = ancho[(a + 1) % ancho.length];
      const dp = dist(p[0], p[1]), dq = dist(q[0], q[1]);
      const trozos: P2[][] = [[p, q]];
      if (dp * dq < 0) {
        const s = dp / (dp - dq);
        const c: P2 = [p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s];
        trozos.splice(0, 1, [p, c], [c, q]);
      }
      const fuera: V3 = [q[1] - p[1], 0, -(q[0] - p[0])];
      // El bajo del alero también se parte en la cumbrera: si no, tapa el piñón con un triángulo pardo.
      const i0 = dentroDe[a], i1 = dentroDe[(a + 1) % ancho.length], e0 = dist(i0[0], i0[1]), e1 = dist(i1[0], i1[1]), si = e0 * e1 < 0 ? e0 / (e0 - e1) : Math.abs(e0) < Math.abs(e1) ? 0 : 1;
      const cima: P2 = [i0[0] + (i1[0] - i0[0]) * si, i0[1] + (i1[1] - i0[1]) * si];
      for (const [u, w] of trozos) {
        const hu = alto(u[0], u[1]), hw = alto(w[0], w[1]);
        if (!(medida && (ladoDe[a] === principal || clase[a] !== 1))) m.quad([u[0], hu - CANTO, u[1]], [w[0], hw - CANTO, w[1]], [w[0], hw, w[1]], [u[0], hu, u[1]], cCanto, fuera);
        // Bajo del alero.
        if (!nave && clase[a] !== 2 && !(medida && ladoDe[a] === principal)) m.quad([u[0], hu - CANTO, u[1]], [w[0], hw - CANTO, w[1]], ...(([x, z]) => [[x[0], alto(x[0], x[1]) - CANTO, x[1]], [z[0], alto(z[0], z[1]) - CANTO, z[1]]] as [V3, V3])([w === q ? i1 : cima, u === p ? i0 : cima] as [P2, P2]), f.bj ?? '#8a7a66', [0, -1, 0]);
      }
      if (chapa || f.pl) continue;
      const lon = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (lon < 0.6 || clase[a] !== 1 || (medida && ladoDe[a] === principal)) continue;
      const vx = (q[0] - p[0]) / lon, vz = (q[1] - p[1]) / lon, nx = vz, nz = -vx, cae = cu || Math.abs(vx * k.tx + vz * k.tz) < 0.45;
      const tj = new Color();
      dm.con(MAT.barro, () => {
        // Canal entre cobijas: cierra el hueco por el que se veía el cielo en picos.
        if (cae) { const o = 0.02, h0 = alto(p[0], p[1]), h1 = alto(q[0], q[1]); dm.quad([p[0] - nx * o, h0 - 0.01, p[1] - nz * o], [q[0] - nx * o, h1 - 0.01, q[1] - nz * o], [q[0] - nx * o, h1 + 0.062, q[1] - nz * o], [p[0] - nx * o, h0 + 0.062, p[1] - nz * o], tj.copy(cTeja).multiplyScalar(0.5), [nx, 0, nz]); }
        if (cae) for (let sv = 0.1; sv < lon; sv += 0.2) {
          const x = p[0] + vx * sv, z = p[1] + vz * sv, r = azar(e.id + a + sv), y = alto(x, z), dn = -(alto(x + nx, z + nz) - alto(x, z));
          teja(dm, [x + nx * (0.05 + r * 0.03), y - dn * 0.05 + 0.015, z + nz * (0.05 + r * 0.03)], [x - nx * 0.5, y + dn * 0.5 + 0.03, z - nz * 0.5], 0.085, tj.copy(cTeja).multiplyScalar(0.8 + r * 0.45));
        } else for (let sv = 0.2; sv < lon; sv += 0.38) {
          const x = p[0] + vx * sv, z = p[1] + vz * sv, r = azar(e.id + a + sv), sube_ = alto(x + vx * 0.1, z + vz * 0.1) > alto(x, z) ? 1 : -1;
          const u: P2 = [x - vx * 0.22 * sube_ - nx * 0.06, z - vz * 0.22 * sube_ - nz * 0.06], w: P2 = [x + vx * 0.22 * sube_ - nx * 0.06, z + vz * 0.22 * sube_ - nz * 0.06];
          const lomo = fija ? 0 : Math.min(0.09, Math.abs(alto(x - nx * 0.1, z - nz * 0.1) - alto(x, z))); // en los bordes sesgados el paño sube de través y se comía media teja
          teja(dm, [u[0], alto(u[0], u[1]) + 0.03 + lomo, u[1]], [w[0], alto(w[0], w[1]) + 0.02 + lomo, w[1]], 0.1, tj.copy(cTeja).multiplyScalar(0.8 + r * 0.45));
        }
      });
    }
    if (!chapa && !f.pl) {
      // Caballete: una fila de tejas a lo largo de la cumbre.
      const rx = -k.tz, rz = k.tx, px = cx - k.tx * dist(cx, cz), pz = cz - k.tz * dist(cx, cz), anc = ancho.flat(), tj = new Color();
      dm.con(MAT.barro, () => { for (let sv = -16; sv < 16; sv += 0.38) {
        const x0 = px + rx * sv, z0 = pz + rz * sv, x1 = x0 + rx * 0.44, z1 = z0 + rz * 0.44;
        if (!dentro(x0, z0, anc) || !dentro(x1, z1, anc) || (cu && Math.min(testero(x0, z0), testero(x1, z1)) < 0.97)) continue;
        teja(dm, [x0, ale + sube + 0.0, z0], [x1, ale + sube - 0.01, z1], 0.13, tj.copy(cTeja).multiplyScalar(0.85 + azar(e.id + sv) * 0.35), 5);
      } });
      if (!ruina && rnd('ant') < 0.4) { const s = enTejado(e.p, px, pz, k.tx, k.tz, 0.5, 0.05); if (s) { const y = alto(s[0], s[1]); antena(dm, s[0], y < ale + sube - 0.35 ? y : ale + sube, s[1], rnd('an')); } }
    }
  });
  cuelgaFarolas(m);
  // Lo grande de los monumentos va en la malla general, para verse desde lejos; lo menudo, en la de detalle.
  const menudo = new Malla();
  segmentos.push(...CHOQUES, ...mallaMonumentos(m, menudo, suelo, datos!));
  piezasArtal(menudo, suelo);
  return { malla: m, segmentos, detalles: [...trozos.values(), { malla: menudo }] };
}

/** Contorno del tejado con el alero de cada tramo. clase: 0 pegado a otra casa, 1 libre, 2 escalón donde el alero se corta contra el vecino. */
function contornoTejado(bordes: { v: number; t: { u: P2; w: P2; libre: boolean }[] }[], fija = false) {
  const ts = bordes.flatMap(({ v, t }, a) => t.map(({ u, libre }) => ({ u, a, libre, d: libre ? v : 0.02 }))), n = ts.length;
  const r = ts.map((t) => t.u), ds = ts.map((t) => t.d), fuera = ensancharPor(r, ds);
  const ancho: P2[] = [], dentroDe: P2[] = [], clase: number[] = [], lado: number[] = [];
  ts.forEach((t, k) => {
    const j = (k + n - 1) % n, d0 = ds[j], n1 = normal(r[j], t.u), n2 = normal(t.u, r[(k + 1) % n]);
    if (!fija && n1[0] * n2[0] + n1[1] * n2[1] > 0.96 && Math.abs(d0 - t.d) > 0.05) {
      ancho.push([t.u[0] + n1[0] * d0, t.u[1] + n1[1] * d0]); dentroDe.push(t.u); clase.push(2); lado.push(t.a);
      ancho.push([t.u[0] + n2[0] * t.d, t.u[1] + n2[1] * t.d]);
    } else ancho.push(fuera[k]);
    dentroDe.push(t.u); clase.push(t.libre ? 1 : 0); lado.push(t.a);
  });
  return { ancho, dentroDe, clase, lado };
}

function fachada(m: Malla, P: Pared, c: Ctx, principal: boolean) {
  const { f } = c, L = P.L;
  if (L < 0.9) return;
  const g = (s: number) => c.suelo(...(P.en(s, 0, 0.6).filter((_, i) => i !== 1) as [number, number]));

  c.pisa = (Q, h) => { pisar(Q, h, g, c.ale - 0.12); };
  if (detallar(c.e.id, m, P, c, g)) { anota(m, P, c, g); return; }
  if (L < 1.4 && !/@/.test((principal && f.h) || (f.otras ?? []).map((o) => o.h).join(' '))) return; // en un chaflán corto solo caben huecos medidos
  if (f.pu === 'ciega') return;
  if (principal && f.h) { compuesta(m, P, c, f.h, g); anota(m, P, c, g); return; }
  for (const o of f.otras ?? []) {
    const [x0, z0, x1, z1] = o.frente, [ex, , ez] = P.en(L, 0, 0);
    const cerca = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz) < 0.3;
    if ((cerca(P.x, P.z, x0, z0) && cerca(ex, ez, x1, z1)) || (cerca(P.x, P.z, x1, z1) && cerca(ex, ez, x0, z0))) {
      compuesta(m, P, c, o.h, g); anota(m, P, c, g);
      return;
    }
  }

  // Sin foto ni Street View que lo confirme, el muro se queda liso: aquí no se inventan huecos.
}

/** Cuánto sube el pavimento real (firme y acera) sobre el terreno delante de una puerta. */
let alzada: (x: number, z: number) => number = () => 0.13;
function prepararAlzada(d?: Datos) {
  const tr = (d?.calles ?? []).flatMap((c) => { const o: { c: Calle; q: number[] }[] = []; for (let k = 0; k + 3 < c.p.length; k += 3) o.push({ c, q: [c.p[k], c.p[k + 2], c.p[k + 3], c.p[k + 5]] }); return o; });
  alzada = (x, z) => {
    // En el casco manda el suelo dibujado: la pieza de firme o de acera que hay justo ahí.
    if (enTerraza(d, x, z)) return 0.02;
    const pz = firmeEn(x, z); if (pz) return COTA_FIRME + (pz.alto ?? 0) + 0.015;
    let b: Calle | null = null, md = 2.5;
    for (const { c, q: [ax, az, bx, bz] } of tr) { if (Math.min(ax, bx) - 9 > x || Math.max(ax, bx) + 9 < x || Math.min(az, bz) - 9 > z || Math.max(az, bz) + 9 < z) continue; const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))), D = Math.hypot(ax + ex * t - x, az + ez * t - z) - c.ancho / 2; if (D < md) { md = D; b = c; } }
    // Con acera levantada manda su canto; si no la hay, el firme de la calle.
    for (const q of ACERAS_PUESTAS) { const dx = x - q.x, dz = z - q.z; const f = dx * q.nx + dz * q.nz; if (Math.abs(dx * q.nz - dz * q.nx) < 0.8 && f > -0.15 && f < q.ancho + 0.1) return q.alza; }
    return !b ? 0.09 : (b as Calle).tipo === 'primary' || (b as Calle).tipo === 'tertiary' ? 0.2 : /Constituci/.test((b as Calle).nombre ?? '') || (b as Calle).firme === 'asphalt' ? 0.17 : 0.145;
  };
}
/** El umbral arranca del punto más alto del pavimento que tiene delante: la calle no se come el pie de la puerta. */
function pisar(P: Pared, h: Hueco, g: (s: number) => number, tope: number): Hueco {
  let y = -Infinity; for (const f of [0, 0.5, 1]) { const s = h.a + (h.b - h.a) * f, [x, , z] = P.en(s, 0, 0.3); y = Math.max(y, g(s) + alzada(x, z) + 0.02); }
  const sube = y - h.y0; if (sube > 0 && sube < 0.6) { h.y0 = y; h.y1 = Math.max(h.y1, Math.min(tope, h.y1 + Math.min(sube, 0.12))); } return h;
}
/** Portón ancho en cuesta fuerte: baja hasta que la cuña de hormigón alcance el lado bajo (40 cm); en el alto, el firme tapa el pie de la hoja. */
function rebaja(P: Pared, h: Hueco, g: (s: number) => number) {
  const cae = h.y0 - Math.min(...[h.a, (h.a + h.b) / 2, h.b].map((s) => { const [x, , z] = P.en(s, 0, 0.6); return g(s) + alzada(x, z); }));
  if (cae > 0.55) h.y0 -= cae - 0.4;
}
/** En las calles en cuesta un lado del umbral queda en alto: la puerta lleva un peldaño y la cochera, una cuña de hormigón. */
const INTOCABLES: number[][] = [[13.7, 167.9, 45.1, 138.2], [45.1, 138.2, 58.5, 126.8], [58.5, 126.8, 81.2, 109.5], [81.2, 109.5, 120.2, 83.8], [120.2, 83.8, 149, 62.8], [-41.6, 98, -3, 101.4], [-3, 101.4, 6.1, 101.3], [6.1, 101.3, 20.1, 100.1], [20.1, 100.1, 26.2, 99], [26.2, 99, 31.5, 97.1], [31.5, 97.1, 40.9, 91.9], [40.9, 91.9, 47, 87.4], [47, 87.4, 120.6, 27.2]];
function entrada(m: Malla, P: Pared, h: Hueco, g: (s: number) => number, fija = false) {
  const w = h.b - h.a, coche = w > 1.7, D = coche ? 0.6 : 0.32;
  const piso = (s: number, dd: number) => { const [x, , z] = P.en(s, 0, dd); return g(s) + alzada(x, z); }, cae = Math.max(h.y0 - piso(h.a, D), h.y0 - piso(h.b, D), h.y0 - piso((h.a + h.b) / 2, D));
  // La cuña del portón se pone siempre: donde el firme llega a la pared queda debajo, y donde no llega salva el escalón de tierra.
  if (cae < (coche && !fija ? 0.01 : 0.12) || cae > 0.6) return;
  // Costado más tendido, menos en Mínguez y Huerta, que se quedan como están.
  const [hx, , hz] = P.en((h.a + h.b) / 2, 0, 0), queda = INTOCABLES.some(([x, z, u, w]) => { const l = (u - x) ** 2 + (w - z) ** 2 || 1, t = Math.max(0, Math.min(1, ((hx - x) * (u - x) + (hz - z) * (w - z)) / l)); return Math.hypot(x + (u - x) * t - hx, z + (w - z) * t - hz) < 14; }), ancha = queda ? 0.3 : 0.85;
  h.peldano = true;
  m.con(MAT.hormigon, () => {
    if (!coche) { P.caja(m, Math.max(0, h.a - 0.08), Math.min(P.L, h.b + 0.08), h.y0 - cae - 0.25, h.y0 - Math.min(0.17, cae / 2), -0.02, D, '#a59d90'); return; }
    const A = P.en(h.a, h.y0 - 0.005, 0.01), B = P.en(h.b, h.y0 - 0.005, 0.01), o = fija ? 0 : Math.max(0.3, Math.min(ancha, h.a - 0.05)), o2 = fija ? 0 : Math.max(0.3, Math.min(ancha, P.L - h.b - 0.05)), v = fija ? 0.2 : 0.02, a = P.en(h.a - o, g(h.a) - 0.02, D), b = P.en(h.b + o2, g(h.b) - 0.02, D), a0 = P.en(h.a - o, g(h.a) - v, 0.01), b0 = P.en(h.b + o2, g(h.b) - v, 0.01); // costados tendidos: no asoma una astilla en sombra
    m.quad(A, B, b, a, '#a59d90', [P.nx * 0.4, 1, P.nz * 0.4]); const lado = (k: number): V3 => (fija ? [P.ux * k, 0, P.uz * k] : [P.ux * k * 0.35, 1, P.uz * k * 0.35]), cl = fija || queda ? '#978f82' : '#a59d90'; m.tri(A, a, a0, cl, lado(-1)); m.tri(B, b, b0, cl, lado(1));
  });
}
/** Huecos dibujados, para que scripts/revisar.mjs compruebe umbrales y que nada los tape. */
export const HUECOS: { w: number; x: number; z: number; nx: number; nz: number; y0: number; y1: number; puerta: boolean; peldano: boolean; id: string }[] = [];
function anota(m: Malla, P: Pared, c: Ctx, g: (s: number) => number) {
  for (const q of c.cortes) if (q.paso && q.y0 - g((q.a + q.b) / 2) < 0.6) entrada(m, P, q, g, INTACTA.test(c.e.id));
  for (const q of c.cortes) { const s = (q.a + q.b) / 2, [x, , z] = P.en(s, 0, 0); HUECOS.push({ w: q.b - q.a, x, z, nx: P.nx, nz: P.nz, y0: q.y0, y1: q.y1, puerta: !!q.paso && q.y0 - g(s) < 0.6, peldano: !!q.peldano, id: c.e.id }); }
}

/** Pretil de azotea: machones, albardilla y celosía de piezas en aspa. */
function celosia(m: Malla, P: Pared, y: number, c: string, forma?: Fachada['pm']) {
  if (forma === 'macizo') { m.con(MAT.enfoscado, () => { P.caja(m, 0, P.L, y - 0.12, y + 0.95, -0.14, 0.012, c); P.caja(m, 0, P.L, y + 0.95, y + 1, -0.17, 0.04, c); }); return; }
  if (forma === 'balaustre') { m.con(MAT.piedra, () => {
    P.caja(m, 0, P.L, y - 0.05, y + 0.1, -0.2, 0.05, c); P.caja(m, 0, P.L, y + 0.78, y + 0.88, -0.19, 0.04, c); for (const s of [0.11, P.L - 0.11]) P.caja(m, s - 0.11, s + 0.11, y, y + 1.02, -0.19, 0.04, c);
    const n = Math.max(2, Math.round((P.L - 0.3) / 0.2)); for (let k = 0; k < n; k++) { const s = 0.15 + ((k + 0.5) * (P.L - 0.3)) / n; for (const [a, b, r] of [[0.1, 0.18, 0.05], [0.18, 0.44, 0.065], [0.44, 0.66, 0.035], [0.66, 0.78, 0.05]]) P.caja(m, s - r, s + r, y + a, y + b, -0.075 - r, -0.075 + r, c); }
  }); return; }
  const n = Math.max(1, Math.round(P.L / 2.6)), w = P.L / n, H = 0.62, A = -0.14, B = -0.02;
  m.con(MAT.hormigon, () => {
    P.caja(m, 0, P.L, y - 0.05, y + 0.08, A - 0.02, B + 0.02, c); P.caja(m, 0, P.L, y + H, y + H + 0.08, A - 0.03, B + 0.03, c);
    for (let k = 0; k <= n; k++) { const s = Math.min(P.L - 0.1, Math.max(0.1, k * w)); P.caja(m, s - 0.1, s + 0.1, y, y + H + 0.14, A - 0.03, B + 0.03, c); }
    const u = 0.18, nf = 3, t = 0.03;
    for (let k = 0; k * u < P.L - 0.02; k++) for (let j = 0; j < nf; j++) for (const g of [1, -1]) for (const [d, z] of [[B, 1], [A, -1]]) {
      const s0 = k * u, s1 = Math.min(P.L, s0 + u), y0 = y + 0.08 + j * u, y1 = y0 + u, a = g > 0 ? y0 : y1, b = g > 0 ? y1 : y0;
      m.quad(P.en(s0, a - t, d), P.en(s1, b - t, d), P.en(s1, b + t, d), P.en(s0, a + t, d), c, [P.nx * z, 0, P.nz * z]);
    }
  });
}

/** Balcones dibujados: la barandilla sobresale por los lados y las farolas no pueden tocarla. */
export const BALCONES: { x: number; z: number; nx: number; nz: number; y: number; w: number }[] = [];

/** Cada farola va en el paño libre más cercano: nunca encima de una ventana ni de un balcón. */
function cuelgaFarolas(m: Malla) {
  for (const { P, s, y, pinta } of FAROLAS_PARED) {
    const hs = HUECOS.flatMap((h) => { const vx = h.x - P.x, vz = h.z - P.z; return Math.abs(vx * P.nx + vz * P.nz) < 0.5 && h.nx * P.nx + h.nz * P.nz > 0.9 && h.y0 < y + 1.2 && h.y1 > y - 0.55 ? [{ s: vx * P.ux + vz * P.uz, bal: 0, w: h.w / 2 + (!h.puerta && h.y1 - h.y0 > 1.75 ? 0.75 : 0.32) }] : []; });
    for (const b of BALCONES) { const vx = b.x - P.x, vz = b.z - P.z; if (Math.abs(vx * P.nx + vz * P.nz) < 0.5 && b.nx * P.nx + b.nz * P.nz > 0.9 && b.y < y + 1.2 && b.y + 1.05 > y - 0.55) hs.push({ s: vx * P.ux + vz * P.uz, w: b.w / 2 + 0.6, bal: 1 }); }
    const holgura = (v: number) => Math.min(9, ...hs.map((h) => Math.abs(h.s - v) - h.w));
    // Primero con 60 cm hasta la barandilla; si la pared no da para tanto, con los 30 de siempre.
    let mejor = s;
    const busca = () => { mejor = s; for (let k = 0; k <= 60 && holgura(mejor) < 0; k++) for (const v of [s + k * 0.1, s - k * 0.1]) if (v > 0.25 && v < P.L - 0.25 && holgura(v) > holgura(mejor)) mejor = v; };
    busca();
    if (holgura(mejor) < 0) { for (const h of hs) if (h.bal) h.w -= 0.3; busca(); }
    if (holgura(mejor) > -0.2) pinta(m, mejor); // sin sitio entre huecos no se cuelga
  }
}

/** Constitución 19: cornisa de canecillos con azulejo ajedrezado y peto de la azotea, bajo en la fachada y alto en el costado (foto del Catastro). */
function azotea(m: Malla, P: Pared, c: Ctx, principal: boolean) {
  const L = P.L, y = c.ale, H = principal ? 0.3 : 0.85, n = Math.max(1, Math.round(L / 0.34)), w = L / n, R = c.f.bd!.c;
  m.con(MAT.hormigon, () => {
    P.caja(m, -0.3, L + 0.3, y - 0.09, y + 0.02, -0.05, 0.34, '#8d8168'); P.caja(m, 0, L, y - 0.38, y - 0.32, 0, 0.05, '#8d8168');
    for (let k = 0; k <= n; k++) { const s = Math.min(L - 0.05, Math.max(0.05, k * w)); P.caja(m, s - 0.045, s + 0.045, y - 0.22, y - 0.09, 0, 0.3, '#7b705a'); P.caja(m, s - 0.045, s + 0.045, y - 0.32, y - 0.22, 0, 0.16, '#7b705a'); }
  });
  m.con(MAT.plastico, () => { for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const s = (k + 0.5) * w - 0.09 + i * 0.045, v = y - 0.3 + j * 0.045; P.plano(m, s, s + 0.045, v, v + 0.045, 0.012, (i + j) % 2 ? '#23262c' : '#e9e6dc'); } });
  m.con(MAT.enfoscado, () => { P.caja(m, 0, L, y, y + H, -0.2, 0, c.f.c); for (const s of principal ? [L - 0.34] : [0]) P.caja(m, s, s + 0.34, y, y + 1, -0.32, 0.012, R); });
}

/** Ficha `bd`: franjas de color en las esquinas y entre pisos, solo en las caras con huecos medidos; se cortan en cada hueco. */
function bandas(m: Malla, P: Pared, c: Ctx, h1: number, principal: boolean) {
  const b = c.f.bd!, L = P.L, [ex, , ez] = P.en(L, 0, 0), cerca = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz) < 0.3;
  if (!principal && !(c.f.otras ?? []).some(({ frente: q }) => (cerca(P.x, P.z, q[0], q[1]) && cerca(ex, ez, q[2], q[3])) || (cerca(P.x, P.z, q[2], q[3]) && cerca(ex, ez, q[0], q[1])))) return;
  const w = b.w ?? 0.3, alto = b.h ?? w, pie = (s: number) => c.suelo(...(P.en(s, 0, 0.6).filter((_, i) => i !== 1) as [number, number])) + (c.f.zh ?? 0);
  m.con(MAT.enfoscado, () => {
    for (const [a, z] of [[0, w], [L - w, L]]) {
      const g = pie((a + z) / 2);
      if (!b.bl) { P.caja(m, a, z, g, c.ale, 0, 0.022, b.c); continue; }
      // Bloques iguales con la junta del color de la pared; no pisan los huecos ni la franja entre pisos.
      for (let y = g + 0.03; y + b.bl < c.ale - 0.1; y += b.bl + 0.04) {
        if (b.y.some((q) => h1 + q < y + b.bl! && h1 + q + alto > y)) continue;
        let s0 = a, s1 = z; for (const h of c.cortes) if (h.y0 < y + b.bl && h.y1 > y) { if (a === 0) s1 = Math.min(s1, h.a - 0.03); else s0 = Math.max(s0, h.b + 0.03); }
        if (s1 - s0 > 0.1) P.caja(m, s0, s1, y, y + b.bl, 0, 0.022, b.c);
      }
    }
    for (const y of b.y) {
      const y0 = h1 + y, y1 = y0 + alto; let s = b.bl ? 0 : w;
      for (const h of [...c.cortes.filter((o) => o.y0 < y1 && o.y1 > y0).sort((u, v) => u.a - v.a), { a: b.bl ? L : L - w, b: L }]) { if (h.a > s + 0.02) P.caja(m, s, h.a, y0, y1, 0, 0.018, b.c); s = Math.max(s, h.b); }
    }
  });
}

/** Hueco colocado con las medidas tomadas de la foto. */
function exacta(m: Malla, P: Pared, c: Ctx, t: string, [cx, w, vuelo, a0, a1, alli]: number[], g: (s: number) => number) {
  const s = P.L - cx, gs = g(alli ? s : P.L / 2), h: Hueco = { a: Math.max(0.06, s - w / 2), b: Math.min(P.L - 0.06, s + w / 2), y0: gs + a0, y1: Math.min(gs + a1, c.ale - 0.12) };
  const f = c.f, rc = f.rc ? (f.rc === 'piedra' ? SILLAR_CLARO : f.rc) : '', pared = rc ? new Color(rc) : col(c, h.y0), sem = P.x * 3 + P.z * 5 + s * 7 + a0;
  if (t === 'G' || a0 < 0.45) pisar(P, h, g, c.ale - 0.12);
  if (t === 'G' && !INTACTA.test(c.e.id)) rebaja(P, h, g);
  c.cortes.push(h);
  if (t === 'G') { portonR(c.mm, m, P, h, f.kg ? new Color(f.kg) : c.carp, /^(metal|hojas|chapa)/.test(f.po ?? ''), pared, sem); return; }
  if (t === 'P') { if (rc) recercado(m, P, h, 0.13, rc, true); puertaR(c.mm, m, P, h, f.pt ?? 1, c.puerta, pared, sem, f.kc); return; }
  if (t === 'Z') {
    // Vano sin carpintería con dintel de madera.
    caja_(c.mm, P, h, 0.42, c.pared, new Color('#171411'), MAT.enfoscado);
    m.con(MAT.madera, () => P.caja(m, Math.max(0, h.a - 0.18), Math.min(P.L, h.b + 0.18), h.y1, h.y1 + 0.17, -0.02, 0.025, '#6a4d33'));
    return;
  }
  if (t === 'E') {
    // Portal metido hacia dentro, con sus tres peldaños y la puerta al fondo.
    const D = 1.05; caja_(c.mm, P, h, D, c.pared, c.pared, MAT.enfoscado);
    m.con(MAT.piedra, () => { for (let k = 0; k < 3; k++) { const y1 = h.y0 + 0.17 * (k + 1), d1 = -0.02 - 0.29 * k; P.caja(m, h.a, h.b, h.y0 - 0.3, y1 - 0.03, -D, d1 - 0.02, '#cfd3cf'); P.caja(m, h.a, h.b, y1 - 0.035, y1, -D, d1, '#8a4a34'); } });
    m.con(MAT.madera, () => { P.caja(m, h.a + 0.12, h.b - 0.12, h.y0 + 0.5, h.y1 - 0.08, -D, -D + 0.06, c.carp); P.caja(m, (h.a + h.b) / 2 - 0.012, (h.a + h.b) / 2 + 0.012, h.y0 + 0.55, h.y1 - 0.12, -D, -D + 0.075, '#241512'); });
    return;
  }
  if (t === 'X') {
    // Escaparate en arco con cancela de hierro (la farmacia).
    c.cortes.pop();
    m.con(MAT.enfoscado, () => P.arco(m, s, w + 0.3, gs, h.y1 + 0.15, 0.03, rc || '#efeae0'));
    m.con(MAT.vidrio, () => P.arco(m, s, w, gs + a0, h.y1, 0.045, '#30363a'));
    m.con(MAT.metal, () => { const R = w / 2, yr = h.y1 - R; for (let k = -6; k <= 6; k++) { const o = (k * w) / 12.4, y = yr + Math.sqrt(Math.max(0, R * R - o * o)); P.caja(m, s + o - (k % 3 ? 0.009 : 0.03), s + o + (k % 3 ? 0.009 : 0.03), gs + a0, y, 0.045, k % 3 ? 0.06 : 0.08, '#232120'); } for (const y of [gs + a0 + 0.03, gs + 0.75, gs + 1.25, yr]) P.caja(m, s - R, s + R, y - 0.02, y + 0.02, 0.045, 0.085, '#232120'); });
    return;
  }
  if (rc) recercado(m, P, h, 0.13, rc, t !== 'B');
  ventanaR(c.mm, m, P, h, { reja: t === 'R' || t === 'S', persiana: t === 'V' || t === 'S' || t === 'B' ? 0.99 : 0, colorPersiana: f.kp, alfeizar: t === 'B' || t === 'v' ? undefined : f.lo ?? c.alfeizar, carp: c.carp, pared: t === 'v' && f.z && f.zc && f.zc !== 'piedra' && h.y1 - gs < (f.zh ?? 0.8) ? f.zc : pared, prof: 0.2, sem, metal: f.pv === 1 }); // el derrame de un ventanuco metido en el zócalo es del color del zócalo
  if (t === 'B') balconR(m, c.mm, P, Math.max(0.1, s - vuelo / 2), Math.min(P.L - 0.1, s + vuelo / 2), h.y0, f.lo ?? LOSA);
}
function compuesta(m: Malla, P: Pared, c: Ctx, h: string, g: (s: number) => number) {
  const { e, f, ale } = c, L = P.L;
  const filas = h.split('/').map((fila) => fila.trim().split(/\s+/));
  // «P@8.1:1.1:2» = puerta con el centro a 8,1 m del extremo izquierdo, 1,1 m de ancho y, si es balcón, 2 m de vuelo.
  const fijo = (t: string) => { const v = t.split('@')[1]?.split(':').map(Number); return v && { s: L - v[0], w: v[1], b: v[2] }; };
  const margen = Math.min(0.6, L * 0.12);
  const yB = e.h1 + BAJA;
  const libre = ale - 0.25 - yB;
  const hp = filas.length > 1 ? Math.min(PLANTA, libre / (filas.length - 1)) : PLANTA;
  const caben = hp >= 1.5 ? filas.length : 1 + Math.max(0, Math.floor(libre / 1.5));
  const hq = filas.length > 1 && caben > 1 ? Math.min(PLANTA, libre / (caben - 1)) : PLANTA, fk = hq / PLANTA;
  const corrido = !!f.bc;
  // Fichas medidas en foto: «V@centro:ancho:vuelo:abajo:arriba», en metros desde la izquierda y sobre la acera.
  if (/@[^ /]*:[^ /]*:[^ /]*:/.test(h)) { for (const t of filas.flat()) if (t !== '_') exacta(m, P, c, t[0], t.split('@')[1].split(':').map(Number), g); return; }
  filas.forEach((fila, k) => {
    // Fachada estrecha: cada hueco ocupa según lo que mide. A partes iguales, la jamba de la puerta pisaba la ventana de al lado.
    const n = fila.length, igual = (L - 2 * margen) / n, PIDE: Record<string, number> = { P: 1.35, D: 1.35, G: 2.7, A: 2.5, O: 2.4, B: 1.3, V: 1.1, R: 1.15, v: 0.7, _: 0.5 };
    const pide = fila.map((t) => PIDE[t[0]] ?? 1.1), suma = pide.reduce((a, b) => a + b, 0), prop = igual < 1.35 && n > 1;
    const anchos = pide.map((v) => (prop ? (v * (L - 2 * margen)) / suma : igual)), previo = (i: number) => anchos.slice(0, i).reduce((a, b) => a + b, 0);
    const sx = (i: number) => L - margen - previo(i) - anchos[i] / 2;
    if (k >= caben) {
      const ultima = k === filas.length - 1 && fila.every((t) => t[0] === 'v' || t === '_');
      // La foto enseña esta planta y el alero medido la deja justa: los huecos van pegados al alero, por encima de los de abajo.
      if (ultima || (k === caben && !INTACTA.test(e.id))) fila.forEach((tt, i) => {
        const q = fijo(tt), t = tt[0], s = q?.s ?? sx(i); if (t === '_') return;
        if (t === 'v') { if (ale - 0.9 > g(s) + 2.6) ventana(m, P, s, ale - 1.0, ale - 0.45, q?.w ?? 0.55, c, { persiana: false, alfeizar: false }); return; }
        if (ale - 0.9 < g(s) + 2.6) return;
        const h = ventana(m, P, s, t === 'B' ? ale - 2.15 : ale - 1.5, ale - 0.3, q?.w ?? Math.min(0.85, Math.max(0.5, anchos[i] - 0.3)), c, { reja: t === 'R', persiana: true, alfeizar: t !== 'B', balcon: t === 'B' });
        if (h && t === 'B') balcon(m, P, h.a - 0.05, h.b + 0.05, h.y0, c.mm);
      });
      return;
    }
    const balcones: number[] = [];
    fila.forEach((tt, i) => {
      const q = fijo(tt), t = tt[0], s = q?.s ?? sx(i), hueco = q ? 9 : anchos[i], w = q?.w ?? Math.max(0.5, hueco - (prop ? 0.5 : 0.3));
      if (k === 0) {
        const gs = g(s);
        if (t === 'O') puertaAbierta(m, P, s, gs, Math.min(2.4, hueco - 0.3), Math.min(2.5, ale - gs - 0.5), c);
        else if (t === 'H') porche(m, P, s, gs, Math.min(1.6, hueco - 0.3), Math.min(2.4, ale - gs - 0.5), c);
        else if (t === 'D') puertaEntornada(m, P, s, gs, Math.min(1.05, hueco - 0.3), Math.min(2.2, ale - gs - 0.5), c);
        else if (t === 'P' && (q?.w ?? 0) > 2.5) porton(m, P, s, gs, q!.w, Math.min(f.gh ?? 2.7, ale - gs - 0.5), f.kg ? new Color(f.kg) : c.carp, /^(metal|hojas|chapa)/.test(f.po ?? ''), c);
        else if (t === 'P') puertaCasa(m, P, s, gs, c, false, false, q?.w ?? (prop && !INTACTA.test(e.id) ? Math.max(0.75, Math.min(0.95, anchos[i] - 0.2)) : undefined), !!q || (prop && !INTACTA.test(e.id)));
        else if (t === 'A') puertaCasa(m, P, s, gs, c, true, false, q?.w ?? Math.min(2.5, hueco - 0.2), !!q);
        else if (t === 'G') porton(m, P, s, gs, q?.w ?? Math.min(f.gw ?? (f.m === 'b' ? 3.6 : 2.6), w), Math.min(f.gh ?? (f.m === 'b' ? 3.6 : 2.7), ale - gs - 0.5), f.kg ? new Color(f.kg) : c.carp, /^(metal|hojas|chapa)/.test(f.po ?? '') || f.m === 'b', c);
        else if (t === 'V' || t === 'R' || t === 'B') ventana(m, P, s, gs + 1.0, gs + 2.2, q?.w ?? Math.min(0.85, w), c, { reja: t === 'R' || (!!f.rj && hueco < 2), persiana: true, alfeizar: true });
        else if (t === 'v') ventana(m, P, s, gs + 1.7, gs + 2.3, Math.min(0.55, w), c, { persiana: false, alfeizar: false });
        else if (t === 'M') mirador_(m, P, s, gs + 0.6, c, q?.w);
        return;
      }
      // Si arriba hay una fila de ventanucos que no cabe con el reparto normal, la fila de debajo baja para dejarle sitio.
      const ultima = filas[filas.length - 1], alta = caben === filas.length - 1 && k === caben - 1 && t !== 'B' && t !== 'M' && ultima.some((x) => x[0] === 'v') && ultima.every((x) => x[0] === 'v' || x === '_');
      const y0_ = yB + (k - 1) * hq, y = alta ? Math.min(y0_, ale - 1.2 - (t === 'v' ? 1.5 : 2.05) * fk) : y0_;
      if (t === 'o') { oculo(m, P, s, Math.min(y + 1.2 * fk, ale - 0.55), (q?.w ?? 0.45) / 2, c); return; }
      if (t === 'B' && hq >= 1.7) {
        ventana(m, P, s, y + 0.02, y + 2.1 * fk, q?.w ?? Math.min(0.95, w), c, { persiana: true, alfeizar: false, balcon: true });
        if (corrido && k === 1) balcones.push(s); else { const b = q?.b ? q.b / 2 - 0.28 : 0.5; balcon(m, P, s - b, s + b, y, c.mm); }
      } else if (t === 'M' && hq >= 2.3) mirador_(m, P, s, y, c, q?.w);
      else if (t === 'v') ventana(m, P, s, y + 0.9 * fk, y + 1.5 * fk, Math.min(0.6, w), c, { persiana: false, alfeizar: false });
      else if (t !== '_') ventana(m, P, s, y + 0.75 * fk, y + 2.05 * fk, q?.w ?? Math.min(0.85, w), c, { reja: t === 'R', persiana: true, alfeizar: true });
    });
    if (balcones.length === 1) balcon(m, P, balcones[0] - 0.5, balcones[0] + 0.5, yB, c.mm);
    else if (balcones.length > 1) balcon(m, P, Math.min(...balcones) - 0.5, Math.max(...balcones) + 0.5, yB, c.mm);
  });
}

/** Ventana redonda con su cerco. */
function oculo(m: Malla, P: Pared, s: number, y: number, r: number, c: Ctx) {
  const n = 20, e = (t: number, q: number, d: number) => P.en(s + Math.cos(t) * q, y + Math.sin(t) * q, d), cerco = col(c, y).multiplyScalar(0.86);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, b = ((k + 1) / n) * Math.PI * 2, nn: V3 = [P.nx, 0, P.nz];
    m.con(MAT.vidrio, () => m.tri(e(0, 0, 0.012), e(a, r, 0.012), e(b, r, 0.012), '#20262b', nn));
    m.con(MAT.enfoscado, () => { m.quad(e(a, r, 0.035), e(b, r, 0.035), e(b, r + 0.06, 0.035), e(a, r + 0.06, 0.035), cerco, nn); m.quad(e(a, r, 0.01), e(b, r, 0.01), e(b, r, 0.035), e(a, r, 0.035), cerco, [-P.ux * Math.cos(a), -Math.sin(a), -P.uz * Math.cos(a)]); });
  }
}

/** Santiago Mínguez 7, 17 y 19: hechas a medida, conservan sus persianas. */
const MINGUEZ = /^(4195831|4195826|4195825)/;
// En un balcón no se sortea la persiana: bajada si la ficha da su color (se ve en la foto) y, si no, puerta de cristal.
type Opciones = { reja?: boolean; persiana?: boolean; alfeizar?: boolean; medida?: boolean; balcon?: boolean };

const col = (c: Ctx, y: number) => (y > c.yAlta - 0.3 ? c.paredAlta : c.pared).clone();
const PERS = ['#e4e1d8', '#d8d2c2', '#8a6a4c', '#b9b7b0', '#5c4433'];

function ventana(m: Malla, P: Pared, s: number, y0: number, y1: number, w: number, c: Ctx, o: Opciones): Hueco | undefined {
  const [xa, , za] = P.en(s - w / 2, 0, 0), [xb, , zb] = P.en(s + w / 2, 0, 0), tope = o.medida ? Math.max(c.ale - 0.25, Math.min(c.techo(xa, za), c.techo(xb, zb)) - 0.15) : c.ale - 0.25;
  if (y1 > tope) { const d = y1 - tope; y0 -= d; y1 -= d; }
  if (w > P.L - 0.3) return;
  s = Math.max(w / 2 + 0.15, Math.min(P.L - w / 2 - 0.15, s)); // junto a la esquina se arrima: antes desaparecía
  if (y1 - y0 < 0.42) y0 = y1 - 0.42;
  // Si choca con el hueco de debajo (puerta en cuesta, planta baja alta), se apoya encima en vez de perderse.
  for (const q of c.cortes) if (q.a < s + w / 2 + 0.02 && q.b > s - w / 2 - 0.02 && q.y0 < y0 && q.y1 > y0 - 0.14 && y1 - q.y1 > 0.55) y0 = q.y1 + 0.14;
  const h: Hueco = { a: s - w / 2, b: s + w / 2, y0, y1 };
  if (c.cortes.some((q) => q.a < h.b + 0.02 && q.b > h.a - 0.02 && q.y0 < h.y1 + 0.02 && q.y1 > h.y0 - 0.02)) return;
  c.cortes.push(h);
  const t = c.rnd('vn' + s.toFixed(1) + y0.toFixed(1)), pers = c.f.kp ?? PERS[Math.floor(c.rnd('pc') * PERS.length)];
  const rc = c.f.rc ? (c.f.rc === 'piedra' ? SILLAR_CLARO : c.f.rc) : '';
  if (rc) recercado(m, P, h, 0.14, rc, !o.alfeizar && y1 - y0 > 1.8);
  else if (c.piedra) m.con(MAT.piedra, () => P.caja(m, h.a - 0.16, h.b + 0.16, y1, y1 + 0.2, 0, 0.02, SILLAR_CLARO));
  ventanaR(c.mm, m, P, h, {
    reja: o.reja, persiana: o.persiana && !c.f.sp ? o.balcon && !MINGUEZ.test(c.e.id) ? (c.f.kp ? 0.98 : 0) : (c.f.e === 'mal' && t < 0.3 ? 0 : t < 0.35 ? 0.98 : t < 0.8 ? 0.25 + t * 0.5 : 0.14) : 0, colorPersiana: pers,
    alfeizar: o.alfeizar ? c.alfeizar : undefined, carp: c.carp, pared: rc ? new Color(rc) : col(c, y0), prof: c.piedra ? 0.26 : 0.19, sem: P.x * 3 + P.z * 5 + s * 7 + y0,
    metal: c.f.pv === 1 || c.rnd('mt') < 0.35,
  });
  return h;
}

function puertaCasa(m: Malla, P: Pared, s: number, g: number, c: Ctx, arco: boolean, escalinata: boolean, ancho = 2.5, exacto = false) {
  if (escalinata) { gradas(m, P, s, g); g += 0.51; }
  const oscuro = c.puerta.clone().multiplyScalar(0.7);
  if (arco && INTACTA.test(c.e.id)) {
    const k = Math.max(0.68, Math.min(1, ancho / 2.5));
    P.arco(m, s, 2.5 * k, g, g + 3.45 * (0.3 + 0.7 * k), 0.03, SILLAR_CLARO, 8);
    P.arco(m, s, 1.7 * k, g, g + 3.0 * (0.3 + 0.7 * k), 0.05, c.puerta, 8);
    P.plano(m, s - 0.015, s + 0.015, g + 0.05, g + 2.9 * (0.3 + 0.7 * k), 0.06, oscuro);
    return;
  }
  if (arco) {
    const k = Math.max(0.68, Math.min(1, ancho / 2.5));
    const R = 0.85 * k, T = 1.25 * k, yr = g + 3.0 * (0.3 + 0.7 * k) - R, D = 9;
    const sn = s + T + 0.55 < P.L ? s + T + 0.3 : s - T - 0.3; c.arco = { a: sn - 0.1, b: sn + 0.1, y0: g, y1: g + 1.75 };
    // Dovelas y jambas de sillar, cada pieza con su tono y su junta, y hoja de tablas de madera con clavos.
    m.con(MAT.piedra, () => {
      for (let i = 0; i < D; i++) { const a = (Math.PI * i) / D + 0.008, b = (Math.PI * (i + 1)) / D - 0.008, t = matiz(SILLAR_CLARO, azar(i * 7 + P.x), 0.08).getStyle(); for (let j = 0; j < 3; j++) { const u = a + ((b - a) * j) / 3, w = a + ((b - a) * (j + 1)) / 3, v = (r: number, q: number, d: number) => P.en(s + Math.cos(q) * r, yr + Math.sin(q) * r, d); m.quad(v(R, u, 0.05), v(T, u, 0.05), v(T, w, 0.05), v(R, w, 0.05), t, [P.nx, 0, P.nz]); m.quad(v(T, u, 0), v(T, u, 0.05), v(T, w, 0.05), v(T, w, 0), t, [P.ux * Math.cos(u), Math.sin(u), P.uz * Math.cos(u)]); m.quad(v(R, u, 0.01), v(R, u, 0.05), v(R, w, 0.05), v(R, w, 0.01), t, [-P.ux * Math.cos(u), -Math.sin(u), -P.uz * Math.cos(u)]); } }
      const n = Math.max(2, Math.round((yr - g) / 0.48)); for (const l of [-1, 1]) for (let i = 0; i < n; i++) { const [a, b] = l < 0 ? [s - T, s - R] : [s + R, s + T]; P.caja(m, a, b, g - 0.3 * +(i === 0) + ((yr - g) * i) / n + 0.006, g + ((yr - g) * (i + 1)) / n - 0.006, 0, 0.05, matiz(SILLAR_CLARO, azar(i * 5 + l + P.x), 0.08).getStyle(), true); }
    });
    // Mortero detrás de las juntas de las dovelas y las jambas: antes se veía la pared.
    m.con(MAT.piedra, () => {
      const v = (r: number, q: number) => P.en(s + Math.cos(q) * r, yr + Math.sin(q) * r, 0.036), Z = 27;
      for (let i = 0; i < Z; i++) { const u = (Math.PI * i) / Z, w = (Math.PI * (i + 1)) / Z; m.quad(v(R, u), v(T, u), v(T, w), v(R, w), '#9d8f73', [P.nx, 0, P.nz]); }
      for (const [x0, x1] of [[s - T, s - R], [s + R, s + T]]) P.plano(m, x0, x1, g - 0.2, yr, 0.036, '#9d8f73');
    });
    // Fondo oscuro: entre tabla y tabla se veía la pared clara.
    P.arco(m, s, 2 * R, g + 0.03, yr + R, 0.012, oscuro);
    m.con(MAT.madera, () => {
      const n = 10; for (let i = 0; i < n; i++) { const a = -R + (2 * R * i) / n + 0.005, b = -R + (2 * R * (i + 1)) / n - 0.005, al_ = (x: number) => yr + Math.sqrt(Math.max(0, R * R - x * x)), t = matiz('#' + c.puerta.getHexString(), azar(i * 3 + P.z), 0.09).getStyle(), M = (a + b) / 2; m.quad(P.en(s + a, g + 0.03, 0.02), P.en(s + M, g + 0.03, 0.02), P.en(s + M, al_(M), 0.02), P.en(s + a, al_(a), 0.02), t, [P.nx, 0, P.nz]); m.quad(P.en(s + M, g + 0.03, 0.02), P.en(s + b, g + 0.03, 0.02), P.en(s + b, al_(b), 0.02), P.en(s + M, al_(M), 0.02), t, [P.nx, 0, P.nz]); }
    });
    P.plano(m, s - 0.012, s + 0.012, g + 0.05, yr + R - 0.02, 0.026, oscuro);
    return;
  }
  const k = c.rnd('ti' + s.toFixed(1)), w = exacto ? ancho : Math.min(ancho, k > 0.75 ? 1.3 : 1.0), h: Hueco = { a: s - w / 2, b: s + w / 2, y0: g + 0.12, y1: Math.min(g + 2.35, c.ale - 0.3) };
  if (w > P.L - 0.2) return;
  { const d = Math.max(0, 0.1 - h.a) - Math.max(0, h.b - P.L + 0.1); h.a += d; h.b += d; s += d; }
  if (!escalinata) pisar(P, h, (v) => c.suelo(...(P.en(v, 0, 0.6).filter((_, i) => i !== 1) as [number, number])), c.ale - 0.12);
  c.cortes.push(h);
  const rc = c.f.rc ? (c.f.rc === 'piedra' ? SILLAR_CLARO : c.f.rc) : c.piedra ? SILLAR_CLARO : '';
  if (rc) recercado(m, P, h, 0.17, rc, true);
  const tp = c.f.pt ?? (c.f.e === 'mal' ? 1 : k < 0.45 ? 0 : k < 0.62 ? 1 : k < 0.85 ? 2 : 3);
  puertaR(c.mm, m, P, h, tp, c.puerta, rc ? new Color(rc) : c.pared.clone(), P.x + s * 3, c.f.kc);
  const xc = s + (c.rnd('ld') < 0.5 ? -1 : 1) * (w / 2 + 0.42);
  c.cont.push([xc, g + 1.35]);
}

function gradas(m: Malla, P: Pared, s: number, g: number) {
  for (let i = 0; i < 3; i++) {
    const R = 2.6 - i * 0.6, y = g + 0.17 * (i + 1), n = 10;
    for (let k = 0; k < n; k++) {
      const a = (Math.PI * k) / n, b = (Math.PI * (k + 1)) / n;
      const pa = P.en(s + Math.cos(a) * R, y, Math.sin(a) * R), pb = P.en(s + Math.cos(b) * R, y, Math.sin(b) * R);
      m.tri(P.en(s, y, 0), pa, pb, SILLAR_CLARO, [0, 1, 0]);
      m.quad([pa[0], y - 0.6, pa[2]], [pb[0], y - 0.6, pb[2]], pb, pa, LOSA, [Math.cos((a + b) / 2) * P.ux + Math.sin((a + b) / 2) * P.nx, 0, Math.cos((a + b) / 2) * P.uz + Math.sin((a + b) / 2) * P.nz]);
    }
  }
  for (const d of [-1, 1]) P.caja(m, s + d * 3.1 - 0.3, s + d * 3.1 + 0.3, g - 0.2, g + 1.1, 0.6, 1.2, SILLAR);
}

function porton(m: Malla, P: Pared, s: number, g: number, w: number, h: number, c: Color, metal: boolean, x?: Ctx) {
  if (h < 1.5 || !x || P.L < 1.8) return;
  w = Math.min(w, P.L - 0.24); s = Math.max(w / 2 + 0.12, Math.min(P.L - w / 2 - 0.12, s));
  const q: Hueco = { a: s - w / 2, b: s + w / 2, y0: g + 0.06, y1: g + h };
  pisar(P, q, (v) => x.suelo(...(P.en(v, 0, 0.6).filter((_, i) => i !== 1) as [number, number])), x.ale - 0.12);
  if (!INTACTA.test(x.e.id)) rebaja(P, q, (v) => x.suelo(...(P.en(v, 0, 0.6).filter((_, i) => i !== 1) as [number, number])));
  x.cortes.push(q);
  portonR(x.mm, m, P, q, metal ? c : c.clone().lerp(new Color('#6b4a30'), 0.25), metal, x.pared.clone(), P.x + s);
}

function puertaEntornada(m: Malla, P: Pared, s: number, g: number, w: number, h: number, c: Ctx) {
  if (s - w / 2 < 0.3 || s + w / 2 > P.L - 0.3 || h < 1.9) return;
  const s0 = s - w / 2, s1 = s + w / 2, G = 0.35, hoja = c.carp.clone().lerp(new Color('#5b3f2a'), 0.5);
  c.hueco = { s0, s1, y: g + h };
  for (const [a, b] of [[s0 - 0.22, s0], [s1, s1 + 0.22]]) P.caja(m, a, b, g - 0.05, g + h, -G, 0.05, SILLAR_CLARO);
  P.caja(m, s0 - 0.3, s1 + 0.3, g + h, g + h + 0.22, -G, 0.08, '#5e4330');
  P.caja(m, s0 - 0.1, s1 + 0.1, g - 0.05, g + 0.04, -G, 0.12, SILLAR_CLARO);
  P.caja(m, s1 - 0.05, s1, g + 0.04, g + h - 0.03, -G - w + 0.05, -G, hoja);
  for (const [y0, y1] of [[0.25, 0.95], [1.15, h - 0.25]]) P.caja(m, s1 - 0.07, s1 - 0.05, g + y0, g + y1, -G - w + 0.2, -G - 0.15, '#3e2a1c');
}

function porche(m: Malla, P: Pared, s: number, g: number, w: number, h: number, c: Ctx) {
  if (s - w / 2 < 0.2 || s + w / 2 > P.L - 0.2 || h < 1.9) return;
  const s0 = s - w / 2, s1 = s + w / 2;
  c.hueco = { s0, s1, y: g + h };
  P.caja(m, s1, Math.min(P.L, s1 + 0.5), g - 0.2, g + h + 0.05, -0.02, 0.06, SILLAR_CLARO);
  P.caja(m, s0 - 0.1, s1 + 0.1, g + h, g + h + 0.22, -0.35, 0.05, '#6b4a32');
  P.caja(m, s0 + 0.05, s1 - 0.05, g - 0.2, g + 0.45, -1.45, -1.1, SILLAR_CLARO);
}

function puertaAbierta(m: Malla, P: Pared, s: number, g: number, w: number, h: number, c: Ctx) {
  if (s - w / 2 < 0.4 || s + w / 2 > P.L - 0.4 || h < 1.9) return;
  const s0 = s - w / 2, s1 = s + w / 2, G = 0.35, col = c.carp.clone().lerp(new Color('#5b3f2a'), 0.3);
  c.hueco = { s0, s1, y: g + h };
  P.caja(m, s0 - 0.18, s0, g, g + h + 0.2, -G, 0.06, SILLAR_CLARO);
  P.caja(m, s1, s1 + 0.18, g, g + h + 0.2, -G, 0.06, SILLAR_CLARO);
  P.caja(m, s0 - 0.18, s1 + 0.18, g + h, g + h + 0.25, -G, 0.06, SILLAR_CLARO);
  P.caja(m, s0, s1, g + h - 0.02, g + h, -G, 0, SILLAR_CLARO, true);
  P.caja(m, s0, s0 + 0.06, g, g + h - 0.05, -G - w / 2, -G, col);
  P.caja(m, s1 - 0.06, s1, g, g + h - 0.05, -G - w / 2, -G, col);
}

const SALA_ESTRECHA: Record<string, { margen: number; fondo?: number }> = {};

const SUELO_INTERIOR: Record<string, string> = {};
const PARED_INTERIOR: Record<string, string> = {};
const TECHO_ALTO = new Set<string>();
const TECHO_INTERIOR: Record<string, string> = {};
const ZOCALO_INTERIOR: Record<string, [string, number]> = {};
const SIN_VIGAS = new Set<string>();

const PUERTAS_ENTRE: { a: P2; b: P2; alto: number }[] = [];
function puertasEntre(suelo: (x: number, z: number) => number) {
  return PUERTAS_ENTRE.map(({ a, b, alto }) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L * 0.8, nz = (b[0] - a[0]) / L * 0.8;
    const p: P2[] = [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]];
    return { p, y1: Math.max(...p.map(([x, z]) => suelo(x, z))) + 0.1 + alto, alto };
  });
}
const PASOS: { p: P2[]; y1: number; alto?: number }[] = [];
function cortePaso(p: P2, q: P2) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
  for (const r of PASOS) {
    const t = recorteSegmento(p, q, r.p);
    if (t && (t[1] - t[0]) * L > 0.3) return { s0: t[0] * L, s1: t[1] * L, y: r.y1, alto: r.alto };
  }
  return null;
}

function recorteSegmento(p: P2, q: P2, r: P2[]): [number, number] | null {
  const cx = r.reduce((t, v) => t + v[0], 0) / r.length, cz = r.reduce((t, v) => t + v[1], 0) / r.length;
  let t0 = 0, t1 = 1;
  for (let k = 0; k < r.length; k++) {
    const a = r[k], b = r[(k + 1) % r.length];
    let nx = -(b[1] - a[1]), nz = b[0] - a[0];
    if ((cx - a[0]) * nx + (cz - a[1]) * nz < 0) { nx = -nx; nz = -nz; }
    const f0 = (p[0] - a[0]) * nx + (p[1] - a[1]) * nz, f1 = (q[0] - a[0]) * nx + (q[1] - a[1]) * nz;
    if (f0 < 0 && f1 < 0) return null;
    if (f0 < 0) t0 = Math.max(t0, f0 / (f0 - f1));
    else if (f1 < 0) t1 = Math.min(t1, f0 / (f0 - f1));
  }
  return t1 - t0 > 1e-3 ? [t0, t1] : null;
}

function pasosDeSalas(eds: Edificio[], suelo: (x: number, z: number) => number) {
  const r: { p: P2[]; y1: number }[] = [];
  for (const e of eds) {
    const sala = SALA_ESTRECHA[e.id], f = e.fachada;
    if (!sala?.fondo || !f?.frente || !f.h) continue;
    const ext = pares(e.p), [x0, z0, x1, z1] = f.frente;
    if (area(ext) < 0) ext.reverse();
    for (let a = 0; a < ext.length; a++) {
      const pa = ext[a], qa = ext[(a + 1) % ext.length];
      const cerca = (u: P2, x: number, z: number) => Math.hypot(u[0] - x, u[1] - z) < 0.3;
      if (!((cerca(pa, x0, z0) && cerca(qa, x1, z1)) || (cerca(pa, x1, z1) && cerca(qa, x0, z0)))) continue;
      const L = Math.hypot(qa[0] - pa[0], qa[1] - pa[1]), ux = (qa[0] - pa[0]) / L, uz = (qa[1] - pa[1]) / L;
      const fila = f.h.split('/')[0].trim().split(/\s+/), i = fila.indexOf('O');
      if (i < 0) break;
      const margen = Math.min(0.6, L * 0.12), hueco = (L - 2 * margen) / fila.length, sc = L - margen - (i + 0.5) * hueco, w = Math.min(2.4, hueco - 0.3);
      const A = sc - w / 2 - sala.margen, B = sc + w / 2 + sala.margen;
      const cx = ext.reduce((t, q) => t + q[0], 0) / ext.length, cz = ext.reduce((t, q) => t + q[1], 0) / ext.length;
      let nx = -uz, nz = ux;
      if ((cx - pa[0]) * nx + (cz - pa[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const P0 = (sv: number, t: number): P2 => [pa[0] + ux * sv + nx * t, pa[1] + uz * sv + nz * t];
      const ins = [P0(A, 0.35), P0(B, 0.35), P0(B, sala.fondo), P0(A, sala.fondo)];
      const gp = suelo(...P0(sc, 0)), y0 = Math.max(gp, ...ins.map(([x, z]) => suelo(x, z))) + 0.06;
      const enc = [P0(A + 0.05, 0.6), P0(B - 0.05, 0.6), P0(B - 0.05, sala.fondo - 0.05), P0(A + 0.05, sala.fondo - 0.05)];
      r.push({ p: enc, y1: Math.max(y0 + 2.8, e.h1 + BAJA - 0.1) });
      break;
    }
  }
  return r;
}

function recortar(poli: P2[], f: (p: P2) => number): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < poli.length; i++) {
    const a = poli[i], b = poli[(i + 1) % poli.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}

function interior(m: Malla, ext: P2[], ab: { a: number; s0: number; s1: number; y: number; y0?: number }, e: Edificio, suelo: (x: number, z: number) => number, alturas?: { y0: number; y1: number }, d?: Datos, segs: Segmento[] = []) {
  const G = 0.35;
  let ins = ensanchar(ext, -G);
  const pa = ext[ab.a], qa = ext[(ab.a + 1) % ext.length], La = Math.hypot(qa[0] - pa[0], qa[1] - pa[1]);
  const sala = SALA_ESTRECHA[e.id];
  if (sala !== undefined) {
    const ux = (qa[0] - pa[0]) / La, uz = (qa[1] - pa[1]) / La, sP = (q: P2) => (q[0] - pa[0]) * ux + (q[1] - pa[1]) * uz;
    const a = ab.s0 - sala.margen, b = ab.s1 + sala.margen;
    if (sala.fondo) {
      const cx = ext.reduce((t, q) => t + q[0], 0) / ext.length, cz = ext.reduce((t, q) => t + q[1], 0) / ext.length;
      let nx = -uz, nz = ux;
      if ((cx - pa[0]) * nx + (cz - pa[1]) * nz < 0) { nx = -nx; nz = -nz; }
      const P0 = (s: number, t: number): P2 => [pa[0] + ux * s + nx * t, pa[1] + uz * s + nz * t];
      ins = [P0(a, G), P0(b, G), P0(b, sala.fondo), P0(a, sala.fondo)];
    } else ins = recortar(recortar(ins, (q) => sP(q) - a), (q) => b - sP(q));
    return salaEstrecha(m, ins, ab, pa, ux, uz, a, b, suelo, e, d, segs);
  }
  const gp = suelo(pa[0] + (qa[0] - pa[0]) * ((ab.s0 + ab.s1) / 2 / La), pa[1] + (qa[1] - pa[1]) * ((ab.s0 + ab.s1) / 2 / La));
  const y0 = alturas ? alturas.y0 + 0.02 : Math.max(gp, ...ins.map(([x, z]) => suelo(x, z))) + 0.04;
  const y1 = alturas ? alturas.y1 : TECHO_ALTO.has(e.id) ? e.h1 + alero(e) - 0.3 : Math.max(y0 + 2.8, e.h1 + BAJA - 0.1);
  {
    const P = (sv: number): P2 => [pa[0] + ((qa[0] - pa[0]) * sv) / La, pa[1] + ((qa[1] - pa[1]) * sv) / La];
    abrirSala(d, segs, ins, y0, { u: P(ab.s0), w: P(ab.s1), g: gp }, suelo);
  }
  const PARED = PARED_INTERIOR[e.id] ?? '#e8e1d2', SUELO = SUELO_INTERIOR[e.id] ?? '#9c8a74', TECHO = TECHO_INTERIOR[e.id] ?? (PARED_INTERIOR[e.id] ? '#8a6040' : '#d9d1c1'), VIGA = '#6b4a32', ZI = ZOCALO_INTERIOR[e.id];
  for (let a = 0; a < ins.length; a++) {
    const p = ins[a], q = ins[(a + 1) % ins.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (L < 1e-3) continue;
    const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, dentro_: V3 = [-uz, 0, ux];
    const tramo = (sa: number, sb: number, ya: number) => {
      m.quad([p[0] + ux * sb, ya, p[1] + uz * sb], [p[0] + ux * sa, ya, p[1] + uz * sa],
        [p[0] + ux * sa, y1, p[1] + uz * sa], [p[0] + ux * sb, y1, p[1] + uz * sb], PARED, dentro_);
      if (ZI && ya < y0) {
        const ox = -uz * 0.015, oz = ux * 0.015;
        m.quad([p[0] + ux * sb + ox, y0, p[1] + uz * sb + oz], [p[0] + ux * sa + ox, y0, p[1] + uz * sa + oz],
          [p[0] + ux * sa + ox, y0 + ZI[1], p[1] + uz * sa + oz], [p[0] + ux * sb + ox, y0 + ZI[1], p[1] + uz * sb + oz], ZI[0], dentro_);
      }
    };
    if (a === ab.a) {
      const f = L / La;
      tramo(0, ab.s0 * f, y0 - 0.1); tramo(ab.s1 * f, L, y0 - 0.1); tramo(ab.s0 * f, ab.s1 * f, ab.y);
      const at = (sv: number): V3 => [p[0] + ux * sv, 0, p[1] + uz * sv];
      for (const [r0, r1] of [[0, ab.s0 * f], [ab.s1 * f, L]]) if (r1 > r0) {
        const [e0, e1] = [at(r0), at(r1)];
        m.quad([e0[0], y0 - 0.1, e0[2]], [e1[0], y0 - 0.1, e1[2]], [e1[0], y0 + 0.12, e1[2]], [e0[0], y0 + 0.12, e0[2]], '#8a7d6c', dentro_);
      }
      const [u0, w0] = [at(ab.s0 * f), at(ab.s1 * f)], gu = gp - 0.15;
      m.quad([w0[0], gu, w0[2]], [u0[0], gu, u0[2]], [u0[0], y0, u0[2]], [w0[0], y0, w0[2]], '#b9ab92', [uz, 0, -ux]);
      continue;
    }
    const cp = cortePaso(p, q);
    if (cp) {
      tramo(0, cp.s0, y0 - 0.1); tramo(cp.s1, L, y0 - 0.1); tramo(cp.s0, cp.s1, cp.alto ? y0 + cp.alto : cp.y);
      for (const [r0, r1] of [[0, cp.s0], [cp.s1, L]]) if (r1 > r0) {
        const e0 = [p[0] + ux * r0, p[1] + uz * r0], e1 = [p[0] + ux * r1, p[1] + uz * r1];
        m.quad([e0[0], y0 - 0.1, e0[1]], [e1[0], y0 - 0.1, e1[1]], [e1[0], y0 + 0.12, e1[1]], [e0[0], y0 + 0.12, e0[1]], '#8a7d6c', dentro_);
      }
      continue;
    }
    tramo(0, L, y0 - 0.1);
    m.quad([p[0], y0 - 0.1, p[1]], [q[0], y0 - 0.1, q[1]], [q[0], y0 + 0.12, q[1]], [p[0], y0 + 0.12, p[1]], '#8a7d6c', dentro_);
  }
  const v = ins.map(([x, z]) => new Vector2(x, z));
  for (const [i, j, k] of ShapeUtils.triangulateShape(v, [])) {
    const A = ins[i], B = ins[j], C = ins[k];
    m.tri([A[0], y0, A[1]], [C[0], y0, C[1]], [B[0], y0, B[1]], SUELO, [0, 1, 0]);
    m.tri([A[0], y1, A[1]], [B[0], y1, B[1]], [C[0], y1, C[1]], TECHO, [0, -1, 0]);
    m.tri([A[0], y0, A[1]], [B[0], y0, B[1]], [C[0], y0, C[1]], SUELO, [0, 1, 0]);
    m.tri([A[0], y1, A[1]], [C[0], y1, C[1]], [B[0], y1, B[1]], TECHO, [0, -1, 0]);
  }
  if (SIN_VIGAS.has(e.id)) return;
  const [p0, p1] = [ext[ab.a], ext[(ab.a + 1) % ext.length]], ux = (p1[0] - p0[0]) / La, uz = (p1[1] - p0[1]) / La;
  const xs = ins.map(([x, z]) => (x - p0[0]) * ux + (z - p0[1]) * uz), ts = ins.map(([x, z]) => -((x - p0[0]) * uz - (z - p0[1]) * ux));
  const smin = Math.min(...xs), smax = Math.max(...xs), tmax = Math.max(...ts);
  for (let sv = smin + 1.2; sv < smax - 0.6; sv += 1.6) {
    const cx = p0[0] + ux * sv - uz * (tmax / 2), cz = p0[1] + uz * sv + ux * (tmax / 2);
    const vx = -uz, vz = ux, l = tmax, b = 0.09;
    for (const [nx, nz, d0] of [[ux, uz, b], [-ux, -uz, -b]] as const) {
      const ax = cx + ux * d0 - vx * l / 2, az = cz + uz * d0 - vz * l / 2, bx = cx + ux * d0 + vx * l / 2, bz = cz + uz * d0 + vz * l / 2;
      m.quad([ax, y1 - 0.2, az], [bx, y1 - 0.2, bz], [bx, y1, bz], [ax, y1, az], VIGA, [nx, 0, nz]);
    }
    m.quad([cx - ux * b - vx * l / 2, y1 - 0.2, cz - uz * b - vz * l / 2], [cx + ux * b - vx * l / 2, y1 - 0.2, cz + uz * b - vz * l / 2],
      [cx + ux * b + vx * l / 2, y1 - 0.2, cz + uz * b + vz * l / 2], [cx - ux * b + vx * l / 2, y1 - 0.2, cz - uz * b + vz * l / 2], VIGA, [0, -1, 0]);
  }
}

function salaEstrecha(m: Malla, ins: P2[], ab: { s0: number; s1: number; y: number }, pa: P2, ux: number, uz: number, a: number, b: number,
  suelo: (x: number, z: number) => number, e: Edificio, d?: Datos, segs: Segmento[] = []) {
  if (ins.length < 3) return;
  const gp = suelo(pa[0] + ux * (ab.s0 + ab.s1) / 2, pa[1] + uz * (ab.s0 + ab.s1) / 2);
  const y0 = Math.max(gp, ...ins.map(([x, z]) => suelo(x, z))) + 0.06, y1 = Math.max(y0 + 2.8, e.h1 + BAJA - 0.1);
  abrirSala(d, segs, ins, y0, { u: [pa[0] + ux * ab.s0, pa[1] + uz * ab.s0], w: [pa[0] + ux * ab.s1, pa[1] + uz * ab.s1], g: gp }, suelo);
  const sP = (q: P2) => (q[0] - pa[0]) * ux + (q[1] - pa[1]) * uz;
  const enPuerta = (q: P2, r: P2) => Math.abs(-((q[0] - pa[0]) * uz - (q[1] - pa[1]) * ux)) < 0.6 && Math.abs(-((r[0] - pa[0]) * uz - (r[1] - pa[1]) * ux)) < 0.6;
  const cx = ins.reduce((t, q) => t + q[0], 0) / ins.length, cz = ins.reduce((t, q) => t + q[1], 0) / ins.length;
  for (let i = 0; i < ins.length; i++) {
    const p = ins[i], q = ins[(i + 1) % ins.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (L < 1e-3) continue;
    const nx = cx - (p[0] + q[0]) / 2, nz = cz - (p[1] + q[1]) / 2, dn: V3 = [nx, 0, nz];
    const pared = (u: P2, w: P2, ya: number) => m.quad([u[0], ya, u[1]], [w[0], ya, w[1]], [w[0], y1, w[1]], [u[0], y1, u[1]], '#e8e1d2', dn);
    if (enPuerta(p, q)) {
      const at = (s: number): P2 => { const f = (s - sP(p)) / (sP(q) - sP(p)); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; };
      const lo = Math.min(sP(p), sP(q)), hi = Math.max(sP(p), sP(q));
      if (ab.s0 > lo) pared(at(lo), at(ab.s0), y0 - 0.1);
      if (ab.s1 < hi) pared(at(ab.s1), at(hi), y0 - 0.1);
      pared(at(ab.s0), at(ab.s1), ab.y);
      const [u0, w0] = [at(ab.s0), at(ab.s1)], gu = Math.min(gp, suelo(u0[0], u0[1]), suelo(w0[0], w0[1])) - 0.1;
      m.quad([u0[0], gu, u0[1]], [w0[0], gu, w0[1]], [w0[0], y0, w0[1]], [u0[0], y0, u0[1]], '#b9ab92', [-dn[0], 0, -dn[2]]);
      for (const [r0, r1] of [[lo, ab.s0], [ab.s1, hi]]) if (r1 > r0) {
        const [e0, e1] = [at(r0), at(r1)];
        m.quad([e0[0], y0 - 0.1, e0[1]], [e1[0], y0 - 0.1, e1[1]], [e1[0], y0 + 0.12, e1[1]], [e0[0], y0 + 0.12, e0[1]], '#8a7d6c', dn);
      }
      continue;
    } else pared(p, q, y0 - 0.1);
    m.quad([p[0], y0 - 0.1, p[1]], [q[0], y0 - 0.1, q[1]], [q[0], y0 + 0.12, q[1]], [p[0], y0 + 0.12, p[1]], '#8a7d6c', dn);
  }
  void a; void b;
  const v = ins.map(([x, z]) => new Vector2(x, z));
  const horario = ShapeUtils.isClockWise(v);
  for (const [i, j, k] of ShapeUtils.triangulateShape(v, [])) {
    const [A, B, C] = horario ? [ins[i], ins[k], ins[j]] : [ins[i], ins[j], ins[k]];
    m.tri([A[0], y0, A[1]], [C[0], y0, C[1]], [B[0], y0, B[1]], '#a39b8e', [0, 1, 0]);
    m.tri([A[0], y1, A[1]], [B[0], y1, B[1]], [C[0], y1, C[1]], '#d9d1c1', [0, -1, 0]);
  }
}

function balcon(m: Malla, P: Pared, s0: number, s1: number, y: number, mm: Malla = m) {
  const [x, , z] = P.en((s0 + s1) / 2, 0, 0); BALCONES.push({ x, z, nx: P.nx, nz: P.nz, y, w: s1 - s0 + 0.56 });
  balconR(m, mm, P, s0, s1, y, LOSA);
}

function mirador_(m: Malla, P: Pared, s: number, y: number, c: Ctx, ancho?: number) {
  if (ancho) {
    // Con el ancho leído en la foto: cierre de aluminio blanco acristalado de arriba abajo, también por los costados.
    const a = Math.max(0.1, s - ancho / 2), b = Math.min(P.L - 0.1, s + ancho / 2), d = 0.62, y1 = Math.min(y + 2.25, c.ale - 0.12), B = '#eceae4', n = Math.max(2, Math.round((b - a) / 0.65)), f = 0.03;
    c.mm.con(MAT.enfoscado, () => P.caja(c.mm, a - 0.1, b + 0.1, y - 0.18, y, 0, d + 0.12, ENCALADO));
    m.con(MAT.vidrio, () => { P.plano(m, a, b, y, y1, d - 0.02, CRISTAL); for (const v of [a + 0.01, b - 0.01]) P.caja(m, v - 0.005, v + 0.005, y, y1, 0, d - 0.03, CRISTAL); });
    m.con(MAT.plastico, () => {
      for (let i = 0; i <= n; i++) { const v = a + ((b - a) * i) / n; P.caja(m, v - f, v + f, y, y1, d - 0.05, d + 0.01, B); }
      for (const h of [y, y + 0.85, y1 - 0.08]) { P.caja(m, a - f, b + f, h, h + 0.08, d - 0.05, d + 0.015, B, true); for (const v of [a, b]) P.caja(m, v - f, v + f, h, h + 0.08, 0, d - 0.05, B, true); }
      P.caja(m, a - 0.08, b + 0.08, y1, y1 + 0.1, 0, d + 0.1, B, true);
    });
    return;
  }
  const w = 1.8, d = 0.6, h = 2.25;
  if (s - w / 2 < 0.2 || s + w / 2 > P.L - 0.2) return;
  P.caja(m, s - w / 2 - 0.1, s + w / 2 + 0.1, y - 0.2, y, 0, d + 0.1, LOSA);
  P.caja(m, s - w / 2, s + w / 2, y, y + h, 0, d, c.f.mp ? SILLAR_CLARO : ENCALADO, false);
  for (let i = 0; i < 3; i++) {
    const a = s - w / 2 + 0.08 + (i * (w - 0.16)) / 3, b = a + (w - 0.16) / 3 - 0.06;
    if (c.f.mp) P.plano(m, a - 0.04, b + 0.04, y + 0.81, y + h - 0.08, d + 0.005, c.carp);
    P.plano(m, a, b, y + 0.85, y + h - 0.12, d + 0.01, CRISTAL);
  }
  P.caja(m, s - w / 2 - 0.08, s + w / 2 + 0.08, y + h, y + h + 0.14, 0, d + 0.1, c.carp);
}

function cornisa(m: Malla, P: Pared, ale: number, tipo: string, vuelo: number, pendiente: number, t: number, tapas = true, huecos: number[][] = [], muro?: { c: Color; a: number; b: number }) {
  const L = P.L;
  if (muro && tipo !== 'madera') { // de obra: del color de su pared y pegada al remate del muro, también cuando este sube
    const lisa = tipo !== 'ladrillo' || t < 0.45, c = tipo === 'azul' ? new Color('#4660bd') : lisa ? muro.c.clone().lerp(new Color('#ffffff'), 0.1) : new Color(['#b78a62', '#a9775a', '#c2a27c'][Math.floor(t * 97) % 3]);
    const E = (s: number, y: number, d: number) => P.en(s, ale + muro.a + ((muro.b - muro.a) * s) / L + y, d), n: V3 = [P.nx, 0, P.nz];
    const lis = (s0: number, s1: number, y0: number, y1: number, d: number) => {
      m.quad(E(s0, y0, d), E(s1, y0, d), E(s1, y1, d), E(s0, y1, d), c, n); m.quad(E(s0, y0, 0), E(s1, y0, 0), E(s1, y0, d), E(s0, y0, d), c, [0, -1, 0]);
      for (const [s, k] of [[s0, -1], [s1, 1]]) m.quad(E(s, y0, 0), E(s, y0, d), E(s, y1, d), E(s, y1, 0), c, [P.ux * k, 0, P.uz * k]);
    };
    m.con(MAT.enfoscado, () => {
      if (tipo !== 'ladrillo') { lis(0, L, tipo === 'azul' ? -0.2 : -0.32, 0.02, 0.26); return; }
      for (let i = 0; i < 3; i++) lis(0, L, -0.4 + i * 0.13, i === 2 ? 0.02 : -0.27 + i * 0.13, 0.06 * (i + 1));
      if (t > 0.5) for (let x = 0.12; x < L - 0.1; x += 0.24) lis(x - 0.06, x + 0.06, -0.53, -0.4, 0.09);
    });
    return;
  }
  m.mat = tipo === 'madera' ? MAT.madera : MAT.enfoscado;
  if (tipo === 'madera') {
    const y = ale - pendiente * vuelo - 0.03;
    P.caja(m, 0, L, y - 0.035, y, 0, vuelo - 0.02, MADERA, true);
    // Testero de madera en los dos extremos: cierra el hueco entre la tabla y el faldón.
    if (tapas) for (const [v, k] of [[0.01, -1], [L - 0.01, 1]]) m.tri(P.en(v, y, 0), P.en(v, y, vuelo - 0.02), P.en(v, ale - 0.04, 0), MADERA, [P.ux * k, 0, P.uz * k]);
    for (let x0 = 0.3; x0 < L - 0.1; x0 += 0.55) { // el canecillo que pisaría una ventana pegada al alero se corre a su costado
      const h = huecos.find((q) => q[2] > y - 0.19 && x0 > q[0] - 0.07 && x0 < q[1] + 0.07), x = !h ? x0 : x0 - h[0] < h[1] - x0 ? h[0] - 0.08 : h[1] + 0.08;
      if (!h || (x > 0.06 && x < L - 0.06)) P.caja(m, x - 0.055, x + 0.055, y - 0.2, y - 0.035, 0, vuelo - 0.08, MADERA, true);
    }
  } else if (tipo === 'ladrillo') {
    const col = t < 0.45 ? ENCALADO : ['#b78a62', '#a9775a', '#c2a27c'][Math.floor(t * 97) % 3];
    for (let i = 0; i < 3; i++) P.caja(m, 0, L, ale - 0.42 + i * 0.13, ale - 0.3 + i * 0.13, 0, 0.06 * (i + 1), col, true);
    if (t > 0.5) for (let x = 0.12; x < L - 0.1; x += 0.24) P.caja(m, x - 0.06, x + 0.06, ale - 0.55, ale - 0.42, 0, 0.09, col, true);
  } else {
    P.caja(m, 0, L, ale - 0.32, ale - 0.04, 0, 0.26, ENCALADO, true);
  }
  m.mat = MAT.liso;
}

/** Máquina exterior de aire acondicionado sobre dos escuadras. */
function aire(m: Malla, P: Pared, y: number) {
  const s = Math.min(P.L - 0.6, P.L * 0.72);
  m.con(MAT.metal, () => {
    P.caja(m, s - 0.42, s + 0.42, y, y + 0.58, 0.08, 0.38, '#e6e5df');
    for (const o of [-0.3, 0.3]) P.caja(m, s + o - 0.02, s + o + 0.02, y - 0.05, y, 0, 0.4, '#8d8f90');
    for (let k = 0; k < 7; k++) P.caja(m, s - 0.3, s + 0.18, y + 0.08 + k * 0.065, y + 0.1 + k * 0.065, 0.38, 0.39, '#4b4d4f');
  });
}

/** Sitio para una chimenea o antena junto a la cumbre con toda la base (semilado `r`) sobre la planta: el de siempre si vale, y si no el más próximo a lo largo de la cumbre. */
function enTejado(planta: Edificio['p'], x: number, z: number, tx: number, tz: number, sep: number, r: number): P2 | null {
  const cabe = (a: number, b: number, r: number) => [[r, r], [-r, r], [r, -r], [-r, -r]].every(([i, j]) => dentro(a + i, b + j, planta));
  for (const q of [r, r * 0.6, 0.05]) {
    let mejor: P2 | null = null, dm = 1e9;
    for (let s = -14; s <= 14; s += 0.25) for (let w = -5; w <= 5; w += 0.25) { const d = Math.hypot(s, w > 0 ? w : w - 0.1) + Math.abs(w) * 0.5; if (d >= dm) continue; const a = x + tx * (sep + w) - tz * s, b = z + tz * (sep + w) + tx * s; if (cabe(a, b, q)) { dm = d; mejor = [a, b]; } }
    if (mejor) return mejor;
  }
  return null;
}

function chimenea(m: Malla, x: number, z: number, y: number, col: string) {
  const anillo = (r0: number, r1: number, y0: number, y1: number, n: number, a0: number, c: string) => {
    for (let k = 0; k < n; k++) {
      const a = a0 + (2 * Math.PI * k) / n, b = a0 + (2 * Math.PI * (k + 1)) / n, am = (a + b) / 2;
      m.quad([x + Math.cos(a) * r0, y0, z + Math.sin(a) * r0], [x + Math.cos(b) * r0, y0, z + Math.sin(b) * r0],
        [x + Math.cos(b) * r1, y1, z + Math.sin(b) * r1], [x + Math.cos(a) * r1, y1, z + Math.sin(a) * r1], c, [Math.cos(am), 0, Math.sin(am)]);
    }
  };
  anillo(0.55, 0.55, y - 0.6, y + 0.45, 4, Math.PI / 4, col);
  anillo(0.55, 0.38, y + 0.45, y + 0.55, 4, Math.PI / 4, col);
  anillo(0.36, 0.2, y + 0.55, y + 1.6, 8, 0, col);
  anillo(0.3, 0.3, y + 1.6, y + 1.72, 6, 0, '#6e6a64');
  for (let k = 0; k < 6; k++) {
    const a = (2 * Math.PI * k) / 6, b = (2 * Math.PI * (k + 1)) / 6;
    m.tri([x, y + 1.85, z], [x + Math.cos(a) * 0.3, y + 1.72, z + Math.sin(a) * 0.3], [x + Math.cos(b) * 0.3, y + 1.72, z + Math.sin(b) * 0.3], '#6e6a64', [0, 1, 0]);
  }
}

function ensanchar(r: [number, number][], d: number): [number, number][] { return ensancharPor(r, r.map(() => d)); }
/** Separa cada lado `ds[k]` metros hacia fuera y vuelve a cortar las esquinas. */
function ensancharPor(r: [number, number][], ds: number[]): [number, number][] {
  const n = r.length;
  return r.map((p, k) => {
    const n1 = normal(r[(k + n - 1) % n], p), n2 = normal(p, r[(k + 1) % n]), d1 = ds[(k + n - 1) % n], d2 = ds[k];
    const det = n1[0] * n2[1] - n1[1] * n2[0];
    if (Math.abs(det) < 0.25) { const d = Math.max(d1, d2), x = n1[0] + n2[0], z = n1[1] + n2[1], l = Math.hypot(x, z) || 1; return [p[0] + (x / l) * d, p[1] + (z / l) * d]; }
    let x = (d1 * n2[1] - d2 * n1[1]) / det, z = (d2 * n1[0] - d1 * n2[0]) / det;
    const l = Math.hypot(x, z), tope = 2 * Math.max(Math.abs(d1), Math.abs(d2));
    if (l > tope && l > 0) { x *= tope / l; z *= tope / l; }
    return [p[0] + x, p[1] + z];
  });
}
function normal(a: [number, number], b: [number, number]): [number, number] {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
  return [dz / l, -dx / l];
}

function pares(p: number[]): P2[] {
  const r: [number, number][] = [];
  for (let k = 0; k < p.length; k += 2) r.push([p[k], p[k + 1]]);
  return r;
}

function cortar(poli: Vector2[], f: (v: Vector2) => number): Vector2[] {
  const r: Vector2[] = [];
  for (let k = 0; k < poli.length; k++) {
    const a = poli[k], b = poli[(k + 1) % poli.length];
    const fa = f(a), fb = f(b);
    if (fa >= 0) r.push(a);
    if ((fa >= 0) !== (fb >= 0)) r.push(a.clone().lerp(b, fa / (fa - fb)));
  }
  return r;
}
