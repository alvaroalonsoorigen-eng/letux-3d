import { alturaSuelo, azar, dentro, type Calle, type Datos } from '../datos';
import { faldon } from './bordes';
import { enPuente } from './puentes';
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

const ENLOSADA = /Iglesia/;

export function mallaCalles(d: Datos): Malla {
  const m = new Malla();
  const carreteras = d.calles.filter((c) => c.tipo === 'primary' || c.tipo === 'tertiary' || c.tipo === 'secondary');
  const cruces: [number, number][] = [];
  for (const c of carreteras) for (const k of [0, c.p.length - 3]) {
    const x = c.p[k], z = c.p[k + 2];
    if (carreteras.some((o) => o !== c && cercaDe(o, x, z, o.ancho / 2 + 3))) cruces.push([x, z]);
  }
  // Tramos en rejilla, para no rematar el borde que cae dentro de otra calle.
  const C = 12, tramos = new Map<string, [Calle, number][]>();
  for (const c of d.calles) for (let k = 0; k + 3 < c.p.length; k += 3) for (let i = Math.floor((Math.min(c.p[k], c.p[k + 3]) - 6) / C); i <= Math.floor((Math.max(c.p[k], c.p[k + 3]) + 6) / C); i++) for (let j = Math.floor((Math.min(c.p[k + 2], c.p[k + 5]) - 6) / C); j <= Math.floor((Math.max(c.p[k + 2], c.p[k + 5]) + 6) / C); j++) { const q = i + ',' + j; (tramos.get(q) ?? tramos.set(q, []).get(q)!).push([c, k]); }
  const enOtra = (yo: Calle, x: number, z: number) => (tramos.get(Math.floor(x / C) + ',' + Math.floor(z / C)) ?? []).some(([o, k]) => { if (o === yo) return false; const ax = o.p[k], az = o.p[k + 2], ex = o.p[k + 3] - ax, ez = o.p[k + 5] - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(ax + ex * t - x, az + ez * t - z) < o.ancho / 2 - 0.3; });
  let orden = 0;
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
    // Unos milímetros por calle: donde se cruzan dos firmes no parpadean ni hacen escalón.
    const sobre = base + (losas ? 0.03 : 0) + (orden++ % 5) * 0.0025;
    const semi = c.ancho / 2;
    const filas: V3[][] = muestras.map((p, k) => {
      const a = muestras[Math.max(0, k - 1)], b = muestras[Math.min(muestras.length - 1, k + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
      return ancho.map((f): V3 => {
        const x = p[0] + nx * semi * f, z = p[1] + nz * semi * f;
        // Bajo el asfalto de la carretera, la calle que desemboca se hunde: no asoma a trozos por encima.
        const bajo = !carreteras.includes(c) && carreteras.some((o) => cercaDe(o, x, z, o.ancho / 2 - 0.15)) ? 0.11 : 0;
        return [x, alturaSuelo(d, x, z) + sobre - bajo, z];
      });
    });
    // Dentro de la plaza manda el pavimento de la plaza: la calle no la cruza como una alfombra.
    const enPlaza = (v: V3) => c.nombre !== undefined && /La Muela|Plaza de Esp/.test(c.nombre) && plazas.some((q) => dentro(v[0], v[2], q.p));
    for (let k = 0; k + 1 < filas.length; k++) {
      for (let f = 0; f + 1 < ancho.length; f++) {
        if ([filas[k][f], filas[k][f + 1], filas[k + 1][f + 1], filas[k + 1][f]].every(enPlaza)) continue;
        if ([filas[k][f], filas[k][f + 1], filas[k + 1][f + 1], filas[k + 1][f]].some((v) => enPuente(v[0], v[2], 0.15))) continue;
        const col = losas ? (k % 9 === 4 ? matiz('#b27f6c', azar(k * 7 + f), 0.06) : matiz('#a29b92', azar(c.id * 131 + k * 17 + f * 3), 0.05))
          : matiz(color, azar(c.id * 131 + Math.floor(k / 2) * 5), 0.045);
        m.quad(filas[k][f], filas[k][f + 1], filas[k + 1][f + 1], filas[k + 1][f], col, [0, 1, 0]);
      }
    }
    // Donde un tramo empalma con otro en ángulo, un disco del mismo firme tapa la cuña que queda por fuera del quiebro.
    if (!losas) for (const k of [0, c.p.length - 3]) {
      const x = c.p[k], z = c.p[k + 2], hermana = d.calles.some((o) => o !== c && [0, o.p.length - 3].some((q) => Math.hypot(o.p[q] - x, o.p[q + 2] - z) < 0.3) && firme(o).mat === mat && firme(o).color === color);
      if (!hermana || plazas.some((q) => dentro(x, z, q.p))) continue;
      const r = semi - 0.03, y = (px: number, pz: number): V3 => [px, alturaSuelo(d, px, pz) + sobre - 0.004 - (!carreteras.includes(c) && carreteras.some((o) => cercaDe(o, px, pz, o.ancho / 2 - 0.15)) ? 0.11 : 0), pz], e = (q: number, f: number) => y(x + Math.cos((q * Math.PI) / 8) * r * f, z + Math.sin((q * Math.PI) / 8) * r * f), col = matiz(color, 0.5, 0.045);
      for (let q = 0; q < 16; q++) { m.tri(y(x, z), e(q, 0.5), e(q + 1, 0.5), col, [0, 1, 0]); m.quad(e(q, 0.5), e(q + 1, 0.5), e(q + 1, 1), e(q, 1), col, [0, 1, 0]); }
    }
    // Bordes y testeros: el firme se deshace en un arcén que baja al terreno, sin canto de lámina.
    { const u = ancho.length - 1, dir = (k: number, g: number): [number, number] => { const a = filas[k][0], b = filas[k][u], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [((b[0] - a[0]) / l) * g, ((b[2] - a[2]) / l) * g]; };
      const y = (x: number, z: number) => alturaSuelo(d, x, z), no = (x: number, z: number) => enPuente(x, z, 3) || enOtra(c, x, z) || plazas.some((q) => dentro(x, z, q.p)), tr = mat === MAT.tierra ? matizado(color) : '#80766a';
      faldon(m, filas.map((q) => q[0]), (k) => dir(k, -1), y, color, m.mat, c.id % 997, no, tr); faldon(m, filas.map((q) => q[u]), (k) => dir(k, 1), y, color, m.mat, (c.id % 997) + 1, no, tr);
      for (const [k, h] of [[0, 1], [filas.length - 1, filas.length - 2]]) { const a = filas[k][Math.floor(u / 2)], b = filas[h][Math.floor(u / 2)], l = Math.hypot(a[0] - b[0], a[2] - b[2]) || 1, e: [number, number] = [(a[0] - b[0]) / l, (a[2] - b[2]) / l]; faldon(m, filas[k], () => e, y, color, m.mat, c.id % 991, no, tr); } }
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
    if (c.tipo === 'secondary' || ((c.tipo === 'primary' || c.tipo === 'tertiary') && !c.nombre)) {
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
        if (c.tipo !== 'secondary' && acc % 7.5 < 3.5) tira(0, 0.12);
      }
    }
  }
  return m;
}

const matizado = (c: string) => '#' + matiz(c, 0, 0.14).getHexString();

function cercaDe(c: Calle, x: number, z: number, r: number) {
  for (let k = 0; k + 3 < c.p.length; k += 3) {
    const ax = c.p[k], az = c.p[k + 2], bx = c.p[k + 3], bz = c.p[k + 5];
    const l2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2));
    if (Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z) < r) return true;
  }
  return false;
}
