// Dónde va cada mata: se calcula al cocer (cocina.ts) y viaja ya hecho.
import FIRMES from '../../scripts/firmes.json';
import { azar, caja, dentro, suelosExtra, type Datos } from '../datos';
import { manchas, siembra } from './verde/cesped';

const FUERA = new Set(['cultivo', 'plaza', 'deporte', 'piscina', 'cementerio', 'aparcamiento', 'agua']);

export function puestos(d: Datos): number[][] {
  const r = d.casco, oc = d.colorCasco;
  if (!oc) return [];
  const C = 2;
  const ocupa = new Set<number>();
  const marca = (x: number, z: number) => ocupa.add(Math.floor(x / C) * 100003 + Math.floor(z / C));
  for (const c of d.calles) for (let k = 0; k + 3 < c.p.length; k += 3) {
    const ax = c.p[k], az = c.p[k + 2], bx = c.p[k + 3], bz = c.p[k + 5], L = Math.hypot(bx - ax, bz - az), w = c.ancho / 2 + 1;
    for (let s = 0; s <= L; s += 1) for (let o = -w; o <= w; o += 1) {
      const x = ax + ((bx - ax) * s) / (L || 1) - ((bz - az) / (L || 1)) * o, z = az + ((bz - az) * s) / (L || 1) + ((bx - ax) / (L || 1)) * o;
      marca(x, z);
    }
  }
  for (const e of d.edificios) {
    const b = caja(e.p);
    for (let x = b.x0 - 1; x <= b.x1 + 1; x += 1) for (let z = b.z0 - 1; z <= b.z1 + 1; z += 1) if (dentro(x, z, e.p) || x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) marca(x, z);
  }
  for (const t of [...(d.tapias ?? []), ...(d.setos ?? []).map((s) => s.p)]) for (let k = 0; k + 3 < t.length; k += 2) {
    const L = Math.hypot(t[k + 2] - t[k], t[k + 3] - t[k + 1]);
    for (let s = 0; s <= L; s += 1) marca(t[k] + ((t[k + 2] - t[k]) * s) / (L || 1), t[k + 1] + ((t[k + 3] - t[k + 1]) * s) / (L || 1));
  }
  // Nada de matas dentro del agua.
  const mojado = (x: number, z: number) => d.cauces.some((c) => {
    if (c.tipo !== 'river') return false;
    for (let k = 0; k + 5 < c.p.length; k += 3) {
      const ax = c.p[k], az = c.p[k + 2], ux = c.p[k + 3] - ax, uz = c.p[k + 5] - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1)));
      if (Math.hypot(x - ax - ux * t, z - az - uz * t) < (c.nombre === 'Aguasvivas' ? 3.3 : 2.4)) return true;
    }
    return false;
  });
  const zonas = d.zonas.filter((z) => FUERA.has(z.tipo)).concat((d.huertos ?? []).map((h) => ({ tipo: 'huerto', p: h.p }))).map((z) => ({ z, b: caja(z.p) }));
  const enZona = (x: number, z: number) => zonas.some(({ z: q, b }) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && dentro(x, z, q.p));
  const out: number[][] = [...(d.matas ?? [])];
  // Zonas verdes leídas en la aérea: césped, prado, ribera, matorral y setos, siempre fuera de firmes, casas, tapias y agua.
  const libre = suelto(d);
  for (const v of d.verdes ?? []) out.push(...siembra(v.p, v.t, (x, z) => libre(x, z) && !mojado(x, z), v.talla).flatMap((m) => {
    if (v.t === 'cesped' && m[2] === 0.5) return []; // segado: lo pinta el suelo, sin matas
    if (v.t !== 'ribera' || (v.talla ?? 0) < 6 || m[2] < 3) return [m];
    // Cañaveral: alto en el corazón de cada mancha y roto en los bordes, con zarza donde baja.
    const q = manchas(m[0], m[1], 6) * 0.75 + manchas(m[0] + 40, m[1], 2.2) * 0.4, h = 3 + (m[2] - 3) * (0.35 + 0.8 * q);
    // Junto al camino no se dejan cañas altas: la mata mide más de un metro y se metía en el firme.
    const roza = [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([a, b]) => !libre(m[0] + a, m[1] + b));
    return q < 0.3 || roza ? [[m[0], m[1], 1.3 + Math.min(q, 0.4)]] : [[m[0], m[1], h], ...(q > 0.62 ? [[m[0] + 0.7, m[1] - 0.5, 3 + (h - 3) * 0.8]] : [])];
  }));
  // Setos recortados: la hoja, tupida, siguiendo el trazo. Los de letras nacen del suelo; los de las tapias, del murete (cuarto valor: metros sobre el suelo).
  const hileras: [number[], number, number][] = (d.setos ?? []).filter((s) => s.alto <= 0.7).map((s) => [s.p, 0.25, 0]);
  (d.tapias ?? []).forEach((p, i) => { const t = d.tapiaTipos?.[i]; if (t?.seto) hileras.push(t.seto === 2 ? [p, 0.27, 0] : [p, 0.26, (t.murete ?? 1) + 0.32]); });
  for (const [p, v, dy] of hileras) for (let k = 0; k + 3 < p.length; k += 2) {
    const [ax, az, bx, bz] = p.slice(k, k + 4), L = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.round(L / 0.17));
    for (let i = 0; i <= n; i++) { const o = (azar(i * 7.3 + ax + bz) - 0.5) * 0.1; out.push([ax + ((bx - ax) * i) / n - ((bz - az) / L) * o, az + ((bz - az) * i) / n + ((bx - ax) / L) * o, v, dy]); }
  }
  const paso = 2.5;
  for (let z = r.z0 + 1; z < r.z0 + (r.nz - 2) * r.paso; z += paso) for (let x = r.x0 + 1; x < r.x0 + (r.nx - 2) * r.paso; x += paso) {
    const jx = x + (azar(x * 7.1 + z) - 0.5) * paso, jz = z + (azar(x + z * 3.3) - 0.5) * paso;
    const i = Math.round((jx - r.x0) / r.paso), j = Math.round((jz - r.z0) / r.paso), k = (j * r.nx + i) * 3;
    const R = oc[k], G = oc[k + 1], B = oc[k + 2];
    const verde = G - (R + B) / 2;
    const p = verde > 6 ? 0.55 : verde > 1 ? 0.28 : 0.08;
    if (azar(jx * 13.7 + jz * 5.1) > p) continue;
    if (ocupa.has(Math.floor(jx / C) * 100003 + Math.floor(jz / C)) || enZona(jx, jz) || mojado(jx, jz)) continue;
    out.push([jx, jz, verde > 6 ? 1 : 0]);
  }
  // Orillas de los ríos: carrizo pegado al agua y zarzas detrás, como el cordón verde que se ve en la foto aérea.
  for (const c of d.cauces) {
    if (c.tipo !== 'river') continue;
    const semi = c.nombre === 'Aguasvivas' ? 2.6 : 1.8;
    for (let k = 0; k + 5 < c.p.length; k += 3) {
      const ax = c.p[k], az = c.p[k + 2], ux = c.p[k + 3] - ax, uz = c.p[k + 5] - az, L = Math.hypot(ux, uz) || 1;
      // Dos filas por orilla: la del agua y, detrás, la maleza que cubre la ribera hasta unos 9 m, más rala.
      for (let s = 0; s < L; s += 1.6) for (const lado of [-1, 1, -2, 2]) {
        const lejos = Math.abs(lado) > 1, t = azar(ax + s * 3.7 + lado * 11 + az), v = azar(az + s * 7.3 - lado * 5), o = lejos ? (lado / 2) * (semi + 3.2 + t * 4.6) : lado * (semi * 1.15 + 0.5 + t * 2.6);
        const x = ax + (ux * s - uz * o) / L, z = az + (uz * s + ux * o) / L;
        if (v > (lejos ? 0.55 : 0.72) || x < r.x0 + 2 || z < r.z0 + 2 || x > r.x0 + (r.nx - 2) * r.paso || z > r.z0 + (r.nz - 2) * r.paso || ocupa.has(Math.floor(x / C) * 100003 + Math.floor(z / C)) || mojado(x, z)) continue;
        out.push([x, z, lejos ? (v < 0.32 ? 1.3 + v * 2 : 1) : t < 0.62 ? 3 + v * 0.8 : 1.3 + v]);
      }
    }
  }
  // Las cañas altas van en mata cerrada: la que queda suelta o a menos de 3,5 m de un camino baja a hierba de ribera.
  const alta = (v: number) => v > 1.75, pie = new Set(out.filter((m) => alta(m[2])).map((m) => Math.round(m[0] / 1.5) + ',' + Math.round(m[1] / 1.5)));
  for (const m of out) if (alta(m[2])) {
    let vecinas = -1; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (pie.has(Math.round(m[0] / 1.5) + a + ',' + (Math.round(m[1] / 1.5) + b))) vecinas++;
    let junto = vecinas < 4; for (let k = 0; k < 8 && !junto; k++) for (const o of [1.8, 3.5]) if (!libre(m[0] + Math.cos(k * 0.785) * o, m[1] + Math.sin(k * 0.785) * o)) junto = true;
    if (junto) m[2] = 1.3;
  }
  return out;
}


/** Dice si un punto queda en tierra de verdad: ni firme, ni acera, ni casa, ni pegado a una tapia o a un seto recortado. */
function suelto(d: Datos) {
  const C = 8, G = new Map<number, ((x: number, z: number) => boolean)[]>(), k = (i: number, j: number) => i * 100003 + j;
  const mete = (x0: number, z0: number, x1: number, z1: number, f: (x: number, z: number) => boolean) => { for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) for (let j = Math.floor(z0 / C); j <= Math.floor(z1 / C); j++) { const l = G.get(k(i, j)); if (l) l.push(f); else G.set(k(i, j), [f]); } };
  const poli = (p: number[], h: number[][] = [], m = 0.25) => { const b = caja(p); mete(b.x0 - m, b.z0 - m, b.x1 + m, b.z1 + m, (x, z) => [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].some(([a, c]) => dentro(x + a, z + c, p) && !h.some((q) => dentro(x + a, z + c, q)))); };
  const raya = (p: number[], w: number, n = 2) => { for (let q = 0; q + n + 1 < p.length; q += n) { const ax = p[q], az = p[q + n - 1], ux = p[q + n] - ax, uz = p[q + 2 * n - 1] - az; mete(Math.min(ax, ax + ux) - w, Math.min(az, az + uz) - w, Math.max(ax, ax + ux) + w, Math.max(az, az + uz) + w, (x, z) => { const t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))); return Math.hypot(x - ax - ux * t, z - az - uz * t) < w; }); } };
  for (const f of FIRMES.firmes as { p: number[]; h: number[][] }[]) poli(f.p, f.h);
  for (const e of [...d.edificios, ...(d.cobertizos ?? [])]) poli(e.p);
  for (const z of d.zonas) if (z.tipo === 'piscina') poli(z.p, [], 3.2); // el vaso y su andén
  for (const h of d.huertos ?? []) poli(h.p);
  for (const s of suelosExtra(d)) mete(s.x0, s.z0, s.x1, s.z1, s.dentro);
  for (const t of d.tapias ?? []) raya(t, 0.35);
  for (const s of d.setos ?? []) raya(s.p, s.ancho / 2 + 0.1);
  for (const c of d.calles) raya(c.p, c.ancho / 2 + 0.3, 3);
  return (x: number, z: number) => !(G.get(k(Math.floor(x / C), Math.floor(z / C))) ?? []).some((f) => f(x, z));
}
