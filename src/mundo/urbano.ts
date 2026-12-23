import { FAROLAS } from './mobiliario';
import { Color } from 'three';
import { azar, caja, dentro, pares, type Calle, type Datos } from '../datos';
import { Malla, MAT, matiz, type V3 } from './malla';
import { Pared } from './pared';
import { mallaDeportes } from './deportes';
import { type Segmento } from './edificios';

const CALLES_CASCO = new Set(['residential', 'living_street', 'pedestrian', 'service', 'tertiary', 'unclassified', 'primary']);
const ENLOSADAS = /Iglesia|Plaza/;
const FORJA = '#1f1d1b';
const ARRIBA: V3 = [0, 1, 0];

type Muro = { p: Pared; calle: Calle | null; plaza: boolean };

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

type Acera = { ancho: number; alto: number; color: string; mat: number; firme: number };
/** Tipo de acera de cada calle, comprobado en Street View. Sin entrada: sin acera. */
export function aceraDe(c: Calle | null): Acera | null {
  const n = c?.nombre ?? '';
  const ras = (firme: number): Acera => ({ ancho: 0.72, alto: 0.012, color: '#a88d80', mat: MAT.adoquin, firme });
  if (/Mínguez|La Muela|Frontón|Carretería|Eras/.test(n)) return ras(0.13);
  if (/Fueros de Arag/.test(n)) return { ancho: 0.95, alto: 0.07, color: '#a88478', mat: MAT.adoquin, firme: 0.16 };
  if (/Constituci/.test(n)) return { ancho: 0.7, alto: 0.09, color: '#b08d80', mat: MAT.adoquin, firme: 0.16 };
  if (/Gregorio Artal|Calle Carretera/.test(n)) return { ancho: 1.9, alto: 0.12, color: '#bdb4a4', mat: MAT.hormigon, firme: 0.15 };
  if (/Avenida de la Virgen/.test(n)) return { ancho: 1.3, alto: 0.12, color: '#b7b0a4', mat: MAT.hormigon, firme: 0.19 };
  if (/Avenida de Aragón/.test(n)) return { ancho: 0.6, alto: 0.1, color: '#b3aca0', mat: MAT.hormigon, firme: 0.13 };
  return null;
}

export function mallaUrbano(d: Datos, suelo: (x: number, z: number) => number) {
  const m = new Malla(), segmentos: Segmento[] = [], cables: number[] = [];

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

  const muros: Muro[] = [];
  const porMuro = new Rejilla<Muro>();
  for (const e of d.edificios) {
    const r = pares(e.p);
    for (let i = 0; i < r.length; i++) {
      const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 1.5) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L;
      let p = new Pared(ax, az, ux, uz, L);
      const mx = (ax + bx) / 2, mz = (az + bz) / 2;
      if (dentro(mx + p.nx * 0.3, mz + p.nz * 0.3, e.p)) p = new Pared(bx, bz, -ux, -uz, L);
      const [ox, , oz] = p.en(L / 2, 0, 0.6);
      if (enCasa(ox, oz)) continue;
      const [cx, , cz] = p.en(L / 2, 0, 1.5);
      const calle = calleEn(cx, cz), plaza = enPlaza(cx, cz);
      if (!calle && !plaza) continue;
      const w = { p, calle, plaza };
      muros.push(w);
      porMuro.meter(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), w);
    }
  }
  const fachadaHacia = (x: number, z: number, r: number) => {
    let mejor: { w: Muro; s: number; dist: number } | null = null;
    for (const w of porMuro.cerca(x, z, r)) {
      const P = w.p, vx = x - P.x, vz = z - P.z;
      const s = vx * P.ux + vz * P.uz, dd = vx * P.nx + vz * P.nz;
      if (s < 0.6 || s > P.L - 0.6 || dd <= 0.3 || dd > r) continue;
      if (!mejor || dd < mejor.dist) mejor = { w, s, dist: dd };
    }
    return mejor;
  };

  // Aceras: solo donde existen en la calle real (Street View, enero de 2025). En las calles estrechas no hay bordillo,
  // sino una franja de ladrillo a ras del hormigón; en muchas otras el firme llega liso hasta la pared.
  for (const w of muros) {
    if (w.plaza && (!w.calle || ENLOSADAS.test(w.calle.nombre ?? ''))) continue;
    const ac = aceraDe(w.calle);
    if (!ac) continue;
    const P = w.p, n = Math.max(1, Math.round(P.L / 2.4)), { ancho, alto, color } = ac;
    m.mat = ac.mat;
    for (let k = 0; k < n; k++) {
      const s0 = (k * P.L) / n, s1 = ((k + 1) * P.L) / n;
      const y = (s: number, dd: number) => { const [x, , z] = P.en(s, 0, dd); return suelo(x, z) + ac.firme + alto; };
      const a = P.en(s0, y(s0, 0), 0), b = P.en(s1, y(s1, 0), 0), c = P.en(s1, y(s1, ancho), ancho), e = P.en(s0, y(s0, ancho), ancho);
      m.quad(a, b, c, e, matiz(color, azar(P.x * 7 + P.z + k), 0.05), ARRIBA);
      if (alto > 0.03) m.con(MAT.hormigon, () => {
        const q0 = P.en(s0, y(s0, ancho) + 0.005, ancho), q1 = P.en(s1, y(s1, ancho) + 0.005, ancho), r0 = P.en(s0, y(s0, ancho) + 0.005, ancho + 0.13), r1 = P.en(s1, y(s1, ancho) + 0.005, ancho + 0.13);
        m.quad(q0, q1, r1, r0, '#b9b3a7', ARRIBA);
        m.quad(r0, r1, [r1[0], r1[1] - alto - 0.06, r1[2]], [r0[0], r0[1] - alto - 0.06, r0[2]], '#a49d90', [P.nx, 0, P.nz]);
      });
    }
    m.mat = MAT.liso;
  }

  // Farol de forja sobre brazo de pared, como los de las calles de Letux.
  const farola = (P: Pared, s: number, g: number) => {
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
  const puestos: [number, number][] = (d.mobiliario ?? []).filter((p) => FAROLAS.has(p.t)).map((p) => [p.x, p.z]);
  const libreDe = (x: number, z: number, r: number) => puestos.every(([px, pz]) => Math.hypot(px - x, pz - z) > r);
  for (const c of delCasco) {
    const pts = pares(c.p.filter((_, k) => k % 3 !== 1));
    let acc = azar(c.id) * 20, lado = azar(c.id + 1) < 0.5 ? 1 : -1, nCable = azar(c.id + 2) * 30;
    for (let k = 0; k + 1 < pts.length; k++) {
      const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.1) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux;
      for (let s = 0; s < L; s += 2) {
        const x = ax + ux * s, z = az + uz * s;
        acc += 2; nCable -= 2;
        const lejos = c.ancho / 2 + 4;
        if (acc >= 22) {
          const f = fachadaHacia(x + nx * lado * 0.5, z + nz * lado * 0.5, lejos) ?? fachadaHacia(x - nx * lado * 0.5, z - nz * lado * 0.5, lejos);
          if (f) {
            const [fx, , fz] = f.w.p.en(f.s, 0, 0);
            if (libreDe(fx, fz, 12)) { farola(f.w.p, f.s, suelo(fx, fz)); puestos.push([fx, fz]); acc = 0; lado = -lado; }
          }
        }
        if (nCable <= 0) {
          const i = fachadaHacia(x + nx, z + nz, lejos + 2), o = fachadaHacia(x - nx, z - nz, lejos + 2);
          if (i && o) {
            const [x0, , z0] = i.w.p.en(i.s, 0, 0.05), [x1, , z1] = o.w.p.en(o.s, 0, 0.05);
            const y0 = suelo(x0, z0) + 5.4 + azar(x) * 0.6, y1 = suelo(x1, z1) + 5.3 + azar(z) * 0.6;
            const N = 8, comba = 0.25 + Math.hypot(x1 - x0, z1 - z0) * 0.02;
            for (let t = 0; t < N; t++) {
              const p = (u: number): V3 => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - comba * 4 * u * (1 - u), z0 + (z1 - z0) * u];
              cables.push(...p(t / N), ...p((t + 1) / N));
            }
            nCable = 24 + azar(x + z * 5) * 16;
          }
        }
      }
    }
  }

  const recinto = d.zonas.find((z) => z.nombre === 'Piscina Municipal');
  if (recinto) seto(m, pares(recinto.p), suelo, enCasa, segmentos, d.calles);
  mallaDeportes(d, suelo, m, segmentos);

  return { malla: m, segmentos, cables };
}

function seto(m: Malla, r: [number, number][], suelo: (x: number, z: number) => number, enCasa: (x: number, z: number) => boolean, segs: Segmento[], _calles: Calle[]) {
  const alto = 2.3, g = 0.35;
  for (let i = 0; i < r.length; i++) {
    const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length], L = Math.hypot(bx - ax, bz - az);
    if (L < 0.5) continue;
    const P = new Pared(ax, az, (bx - ax) / L, (bz - az) / L, L);
    const n = Math.ceil(L / 1.5);
    for (let k = 0; k < n; k++) {
      const s0 = (k * L) / n, s1 = ((k + 1) * L) / n, [mx, , mz] = P.en((s0 + s1) / 2, 0, 0);
      if (enCasa(mx, mz)) continue;
      const y = suelo(mx, mz), h = alto + (azar(mx * 3 + mz) - 0.5) * 0.3;
      const verde = matiz('#47612f', azar(mx + mz * 7), 0.05, new Color());
      m.con(MAT.hoja, () => P.caja(m, s0, s1, y - 0.2, y + h, -g, g, verde));
      const [x0, , z0] = P.en(s0, 0, 0), [x1, , z1] = P.en(s1, 0, 0);
      segs.push([x0, z0, x1, z1]);
    }
  }
}
