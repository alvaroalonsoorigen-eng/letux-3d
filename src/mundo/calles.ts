import { alturaSuelo, azar, dentro, type Calle, type Datos } from '../datos';
import { Malla, MAT, matiz, type V3 } from './malla';

function firme(c: Calle): { color: string; sobre: number; mat: number } {
  // Fueros de Aragón y Constitución están asfaltadas en las fotos de fachada.
  if (/Fueros de Arag|Constituci/.test(c.nombre ?? '') || c.firme === 'asphalt' || c.tipo === 'primary' || c.tipo === 'tertiary') return { color: /Carretera$|Virgen|Artal/.test(c.nombre ?? '') ? '#948b80' : '#6f6b66', sobre: c.tipo === 'primary' || c.tipo === 'tertiary' ? 0.19 : 0.16, mat: MAT.asfalto };
  if (c.nombre === 'Plaza de España') return { color: '#b9ae9b', sobre: 0.13, mat: MAT.hormigon };
  if (/Mínguez|Huerta/.test(c.nombre ?? '')) return { color: '#aa9e8e', sobre: 0.13, mat: MAT.hormigon };
  if (c.nombre === 'Calle La Muela') return { color: '#b3a792', sobre: 0.13, mat: MAT.hormigon };
  if (c.tipo === 'residential' || c.tipo === 'living_street' || c.tipo === 'pedestrian') return { color: '#cbc7be', sobre: 0.13, mat: MAT.hormigon };
  if (c.tipo === 'service') return { color: '#a39985', sobre: 0.11, mat: MAT.hormigon };
  return { color: '#bfa780', sobre: 0.09, mat: MAT.tierra };
}

const ENLOSADA = /Iglesia/;

export function mallaCalles(d: Datos): Malla {
  const m = new Malla();
  const carreteras = d.calles.filter((c) => c.tipo === 'primary' || c.tipo === 'tertiary');
  const cruces: [number, number][] = [];
  for (const c of carreteras) for (const k of [0, c.p.length - 3]) {
    const x = c.p[k], z = c.p[k + 2];
    if (carreteras.some((o) => o !== c && cercaDe(o, x, z, o.ancho / 2 + 3))) cruces.push([x, z]);
  }
  const plazas = d.zonas.filter((q) => q.tipo === 'plaza');
  for (const c of d.calles) {
    const losas = ENLOSADA.test(c.nombre ?? '');
    const ancho = losas ? [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1] : [-1, -0.5, 0, 0.5, 1];
    const pts: [number, number][] = [];
    for (let k = 0; k < c.p.length; k += 3) pts.push([c.p[k], c.p[k + 2]]);
    const muestras: [number, number][] = [];
    for (let k = 0; k + 1 < pts.length; k++) {
      const [ax, az] = pts[k], [bx, bz] = pts[k + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / (losas ? 1.2 : 2.5)));
      for (let s = 0; s < n; s++) muestras.push([ax + ((bx - ax) * s) / n, az + ((bz - az) * s) / n]);
    }
    muestras.push(pts[pts.length - 1]);
    if (muestras.length < 2) continue;
    const { color, sobre: base, mat } = firme(c);
    m.mat = losas ? MAT.adoquin : mat;
    const sobre = base + (losas ? 0.03 : 0);
    const semi = c.ancho / 2;
    const filas: V3[][] = muestras.map((p, k) => {
      const a = muestras[Math.max(0, k - 1)], b = muestras[Math.min(muestras.length - 1, k + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
      return ancho.map((f): V3 => {
        const x = p[0] + nx * semi * f, z = p[1] + nz * semi * f;
        return [x, alturaSuelo(d, x, z) + sobre, z];
      });
    });
    // Dentro de la plaza manda el pavimento de la plaza: la calle no la cruza como una alfombra.
    const enPlaza = (v: V3) => c.nombre !== undefined && /La Muela|Plaza de Esp/.test(c.nombre) && plazas.some((q) => dentro(v[0], v[2], q.p));
    for (let k = 0; k + 1 < filas.length; k++) {
      for (let f = 0; f + 1 < ancho.length; f++) {
        if ([filas[k][f], filas[k][f + 1], filas[k + 1][f + 1], filas[k + 1][f]].every(enPlaza)) continue;
        const col = losas ? (k % 9 === 4 ? matiz('#b27f6c', azar(k * 7 + f), 0.06) : matiz('#a29b92', azar(c.id * 131 + k * 17 + f * 3), 0.05))
          : matiz(color, azar(c.id * 131 + Math.floor(k / 2) * 5), 0.045);
        m.quad(filas[k][f], filas[k][f + 1], filas[k + 1][f + 1], filas[k + 1][f], col, [0, 1, 0]);
      }
    }
    // Juntas de retracción del hormigón y su línea central, como en las calles reales del pueblo.
    if (mat === MAT.hormigon && !losas && c.tipo !== 'service') m.con(MAT.liso, () => {
      const J = '#6d675d', e = 0.012, sube = (v: V3): V3 => [v[0], v[1] + 0.006, v[2]];
      for (let k = 1; k + 1 < filas.length; k++) {
        const A = filas[k], B = filas[k + 1]; if (enPlaza(A[2])) continue; const l = Math.hypot(B[2][0] - A[2][0], B[2][2] - A[2][2]) || 1;
        const w = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
        if (k % 2 === 0) for (let f = 0; f + 1 < ancho.length; f++) m.quad(sube(A[f]), sube(A[f + 1]), sube(w(A[f + 1], B[f + 1], (e * 2) / l)), sube(w(A[f], B[f], (e * 2) / l)), J, [0, 1, 0]);
        const tr = (2 * e) / c.ancho;
        m.quad(sube(w(A[2], A[1], tr)), sube(w(A[2], A[3], tr)), sube(w(B[2], B[3], tr)), sube(w(B[2], B[1], tr)), J, [0, 1, 0]);
      }
    });
    // Dentro del pueblo la carretera no lleva líneas pintadas (comprobado en Street View).
    if ((c.tipo === 'primary' || c.tipo === 'tertiary') && !c.nombre) {
      let acc = 0;
      for (let k = 0; k + 1 < muestras.length; k++) {
        const [ax, az] = muestras[k], [bx, bz] = muestras[k + 1], l = Math.hypot(bx - ax, bz - az);
        const libre = cruces.every(([x, z]) => Math.hypot(ax - x, az - z) > c.ancho + 4 && Math.hypot(bx - x, bz - z) > c.ancho + 4);
        acc += l;
        if (!libre || l < 0.05) continue;
        const nx = -(bz - az) / l, nz = (bx - ax) / l;
        const tira = (o: number, w: number) => {
          const p = (x: number, z: number, f: number): V3 => { const px = x + nx * (o + f * w), pz = z + nz * (o + f * w); return [px, alturaSuelo(d, px, pz) + sobre + 0.015, pz]; };
          m.quad(p(ax, az, -0.5), p(ax, az, 0.5), p(bx, bz, 0.5), p(bx, bz, -0.5), '#d5d2c8', [0, 1, 0]);
        };
        tira(semi - 0.35, 0.12); tira(-(semi - 0.35), 0.12);
        if (acc % 7.5 < 3.5) tira(0, 0.12);
      }
    }
  }
  return m;
}

function cercaDe(c: Calle, x: number, z: number, r: number) {
  for (let k = 0; k + 3 < c.p.length; k += 3) {
    const ax = c.p[k], az = c.p[k + 2], bx = c.p[k + 3], bz = c.p[k + 5];
    const l2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2));
    if (Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z) < r) return true;
  }
  return false;
}
