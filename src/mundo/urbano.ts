import { COTA_FIRME, firmeEn } from './calles';
import { FAROLAS } from './mobiliario';
import { azar, caja, dentro, pares, type Calle, type Datos } from '../datos';
import { Malla, MAT, matiz, type V3 } from './malla';
import { Pared } from './pared';
import { mallaDeportes } from './deportes';
import { mallaPlaza } from './plaza';
import { mallaPlazaDetalle } from './plazadetalle';
import { mallaRibera } from './ribera';
import { mallaCarretera } from './carretera26';
import { mallaA1506 } from './a1506';
import { PUNTAS_LUZ } from './viario';
import { mallaViario, type Pegada } from './viario';
import { mallaBelchite } from './belchite';
import { mallaCarretera2 } from './carretera2';
import { mallaCarretera26c } from './carretera26c';
import { alero, type Segmento } from './edificios';
import { esMonumento } from './monumentos';

const CALLES_CASCO = new Set(['residential', 'living_street', 'pedestrian', 'service', 'tertiary', 'unclassified', 'primary']);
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

  // Las aceras y las franjas de ladrillo son piezas corridas de scripts/firmes.json (calles.ts). Aquí se anota lo que hay al pie de cada fachada,
  // para que las puertas se apoyen en su acera y scripts/revisar.mjs las compruebe.
  for (const w of muros) { const P = w.p, n = Math.max(1, Math.round(P.L / 1.2)); for (let k = 0; k < n; k++) {
    const s = ((k + 0.5) * P.L) / n, [ox, , oz] = P.en(s, 0, 0.22), f = firmeEn(ox, oz); if (!f?.alto) continue;
    let a = 0.22; while (a < 3) { const [x, , z] = P.en(s, 0, a + 0.05); if (!firmeEn(x, z)?.alto) break; a += 0.05; }
    const [x, , z] = P.en(s, 0, 0), [bx, , bz] = P.en(s, 0, a), alza = COTA_FIRME + Math.min(f.alto, 0.12); ACERAS_PUESTAS.push({ x, z, nx: P.nx, nz: P.nz, ancho: a, y: suelo(bx, bz) + alza, alza, calle: w.calle?.nombre ?? '' });
  } }

  // Rincón del Casino Agrícola: el ladrillo llega de pared a pared, no solo en la franja de la fachada.
  m.giro = 0.7;
  m.con(MAT.adoquin, () => {
    const A = [41.7, 95.5], B = [34.97, 101.08], C = [32.8, 98.2], D = [40.2, 93.9], N = 6;
    const e = (i: number, j: number): V3 => { const u = i / N, v = j / N, x = (A[0] * (1 - u) + B[0] * u) * (1 - v) + (D[0] * (1 - u) + C[0] * u) * v, z = (A[1] * (1 - u) + B[1] * u) * (1 - v) + (D[1] * (1 - u) + C[1] * u) * v; return [x, suelo(x, z) + 0.15, z]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) m.quad(e(i, j), e(i + 1, j), e(i + 1, j + 1), e(i, j + 1), matiz('#b39a8c', azar(i * 7 + j), 0.05), ARRIBA);
  });

  // Farol de forja sobre brazo de pared, como los de las calles de Letux.
  const pintaFarola = (m: Malla, P: Pared, s: number, g: number, alto = 3.9) => {
    const y = g + alto, D = 0.72;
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
  const farola = (P: Pared, s: number, g: number, alto = 3.9) => { const [fx, , fz] = P.en(s, 0, 0); if (fx > 66.5 && fx < 89.3 && fz > 10.4 && fz < 14.3) return; /* la pared del mural no lleva farola */ FAROLAS_PARED.push({ P, s, pinta: (q, sv) => pintaFarola(q, P, sv, g, alto), y: g + alto }); };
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
  mallaViario(d, suelo, m, segmentos, pegada, (P, s, g, alto) => { const [fx, , fz] = P.en(s, 0, 0); farola(P, s, g, alto); puestos.push([fx, fz]); });
  mallaRibera(suelo, m, segmentos);
  mallaCarretera(suelo, m, segmentos, PUNTAS_LUZ);
  mallaA1506(suelo, m, segmentos);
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
  mallaPlazaDetalle(d, m, ACERAS_PUESTAS, FAROLAS_PARED);
  mallaBelchite(d, m, segmentos);
  mallaCarretera2(d, m, segmentos);
  mallaCarretera26c(d, m, segmentos);

  return { malla: m, segmentos, cables };
}
