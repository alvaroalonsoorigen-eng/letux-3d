// Isleta de la plaza de España: pavimento, setos, farolas, bancos y fuente, situados sobre Street View (enero de 2025).
import { alturaTerreno, azar, dentro, registrarSuelo, type Datos } from '../datos';
import { Malla, MAT, matiz, type V3 } from './malla';
import { bola, arbusto, poste, prisma, type Suelo } from './piezas';

type P2 = [number, number];
const ARRIBA: V3 = [0, 1, 0], FORJA = '#1d1c1b';
const ISLETA: P2[] = [[-13, -20.5], [-4.5, -21.8], [-3.4, -18.5], [-5.5, -9.5], [-6.8, -5], [-11, -5.2]];
const ALTO = 0.13;

function cilindro(m: Malla, x: number, z: number, y0: number, y1: number, r0: number, r1: number, c: string, n = 8) {
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, b = ((k + 1) / n) * Math.PI * 2, q = (r: number, t: number, y: number): V3 => [x + Math.cos(t) * r, y, z + Math.sin(t) * r];
    m.quad(q(r0, a, y0), q(r0, b, y0), q(r1, b, y1), q(r1, a, y1), c, [Math.cos((a + b) / 2), 0.01, Math.sin((a + b) / 2)]);
    if (r1 > 0.03) m.tri(q(r1, a, y1), q(r1, b, y1), [x, y1, z], c, ARRIBA);
  }
}

function farola(m: Malla, x: number, z: number, y: number) {
  m.con(MAT.metal, () => {
    cilindro(m, x, z, y, y + 0.5, 0.11, 0.08, FORJA); cilindro(m, x, z, y + 0.5, y + 3.7, 0.055, 0.045, FORJA);
    cilindro(m, x, z, y + 3.7, y + 3.78, 0.13, 0.13, FORJA); cilindro(m, x, z, y + 4.28, y + 4.48, 0.27, 0.06, FORJA); cilindro(m, x, z, y + 4.48, y + 4.62, 0.05, 0.01, FORJA);
  });
  m.con(MAT.vidrio, () => cilindro(m, x, z, y + 3.78, y + 4.28, 0.12, 0.22, '#dcdccf', 6));
}

/** Arriate con tierra, bordillo bajo de arcos de hierro y matas. */
function arriate(m: Malla, y: Suelo, a: P2, b: P2, ancho: number, matas: number, alto: number) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2, g = y(cx, cz);
  m.con(MAT.enfoscado, () => prisma(m, cx, cz, ux, uz, L, ancho, g - 0.1, g + 0.03, '#5d4c3b'));
  const p = (s: number, t: number): P2 => [a[0] + ux * s - uz * t, a[1] + uz * s + ux * t];
  m.con(MAT.metal, () => {
    for (const t of [-ancho / 2, ancho / 2]) for (let s = 0; s + 0.42 <= L + 0.01; s += 0.3) for (let k = 0; k < 6; k++) {
      const w = (i: number) => { const f = (Math.PI * i) / 6, [x, z] = p(s + 0.21 - Math.cos(f) * 0.21, t); return [x, g + Math.sin(f) * 0.24, z] as V3; };
      const A = w(k), B = w(k + 1);
      m.quad(A, B, [B[0], B[1] + 0.018, B[2]], [A[0], A[1] + 0.018, A[2]], FORJA, [-uz, 0, ux]);
    }
  });
  m.con(MAT.hoja, () => {
    for (let i = 0; i < matas; i++) {
      const [x, z] = p(((i + 0.5) / matas) * L, (azar('ar' + i + a[0]) - 0.5) * ancho * 0.35), r = alto * (0.75 + azar('rr' + i + a[1]) * 0.4);
      for (let k = 0; k < 5; k++) arbusto(m, x + (azar(x + k) - 0.5) * r, g + r * (0.55 + azar(z + k) * 0.5), z + (azar(z * 3 + k) - 0.5) * r, r * 0.5, ['#3f5130', '#5b6d42', '#4c5f38', '#6c7f4c'], 0.8);
    }
  });
}

/** Acera de baldosa del lado este y de la farmacia, con su bordillo, tapas y banco de tablas (medida en Street View). */
const BORDE: P2[] = [[4.5, -11.6], [4.4, -9], [4.45, -2.4], [3.9, 1.4], [3.2, 2.3], [-0.8, 3.1], [-2.9, 3.55], [-4.1, 4.2], [-4.75, 5.4]];
const ACERA: P2[] = [...BORDE, [1.6, 4.8], [1.6, 5.3], [5.2, 5.3], [4.95, 1.4], [5.15, -1.9], [5.75, -11.3], [5.75, -11.6]];
function acera(d: Datos, m: Malla, segs: [number, number, number, number][]) {
  const A = 0.23, y = (x: number, z: number) => alturaTerreno(d, x, z) + A, plana = ACERA.flat();
  m.giro = -0.09;
  m.con(MAT.losa, () => {
    const P = 0.125;
    for (let x = -5; x < 6; x += P) for (let z = -11.75; z < 5.6; z += P) {
      const e: P2[] = [[x, z], [x + P, z], [x + P, z + P], [x, z + P]];
      if (!dentro(x + P / 2, z + P / 2, plana)) continue;
      const v = e.map(([a, b]): V3 => [a, y(a, b), b]);
      m.quad(v[0], v[1], v[2], v[3], '#b7a08a', ARRIBA);
    }
  });
  m.con(MAT.hormigon, () => {
    for (let k = 0; k + 1 < BORDE.length; k++) {
      const a = BORDE[k], b = BORDE[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.9)), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
      for (let i = 0; i < n; i++) {
        const q = (t: number, o: number, h: number): V3 => { const x = a[0] + (b[0] - a[0]) * t + nx * o, z = a[1] + (b[1] - a[1]) * t + nz * o; return [x, y(x, z) + h, z]; };
        const t0 = i / n + 0.006, t1 = (i + 1) / n - 0.006, c = matiz('#8b867c', azar('bo' + k + i), 0.09), fuera: V3 = [nx, 0, nz];
        m.quad(q(t0, -0.16, 0.012), q(t1, -0.16, 0.012), q(t1, 0.05, 0.012), q(t0, 0.05, 0.012), c, ARRIBA);
        m.quad(q(t0, 0.05, 0.012), q(t1, 0.05, 0.012), q(t1, 0.08, -0.02), q(t0, 0.08, -0.02), c, ARRIBA);
        m.quad(q(t0, 0.08, -0.02), q(t1, 0.08, -0.02), q(t1, 0.09, -0.3), q(t0, 0.09, -0.3), c, fuera);
      }
    }
  });
  const tapa = (x: number, z: number, w: number, l: number, c: string) => m.con(MAT.metal, () => prisma(m, x, z, 1, 0.09, l, w, y(x, z) - 0.05, y(x, z) + 0.008, c));
  tapa(-1.1, 3.75, 0.42, 0.5, '#5a4238'); tapa(-1.1, 4.3, 0.42, 0.5, '#5a4238'); tapa(-3, 4.35, 0.4, 0.4, '#8d8c88');
  m.con(MAT.metal, () => { for (const [x, z] of [[2.6, -0.2], [2.4, 0.9]] as P2[]) { const g = alturaTerreno(d, x, z); cilindro(m, x, z, g, g + 0.125, 0.36, 0.36, '#6d6860', 20); cilindro(m, x, z, g, g + 0.13, 0.3, 0.3, '#3f3b37', 20); } });
  { // Banco de tablas con respaldo, junto a la farmacia.
    const x = 2.35, z = 4.3, g = y(x, z), en = (o: number, t: number): P2 => [x + o, z - 0.09 * o + t];
    m.con(MAT.madera, () => { for (const t of [-0.2, -0.05, 0.1]) prisma(m, ...en(0, t), 1, -0.09, 1.7, 0.12, g + 0.41, g + 0.45, '#8d7f6d'); for (const h of [0.58, 0.76]) prisma(m, ...en(0, 0.22 + (h - 0.58) * 0.4), 1, -0.09, 1.7, 0.035, g + h, g + h + 0.13, '#8d7f6d'); });
    m.con(MAT.metal, () => { for (const o of [-0.65, 0.65]) { prisma(m, ...en(o, 0), 1, -0.09, 0.05, 0.5, g + 0.36, g + 0.41, FORJA); prisma(m, ...en(o, -0.18), 1, -0.09, 0.05, 0.05, g, g + 0.38, FORJA); prisma(m, ...en(o, 0.24), 1, -0.09, 0.05, 0.05, g, g + 0.9, FORJA); } });
    segs.push([x - 0.85, z, x + 0.85, z - 0.09]);
  }
  registrarSuelo(d, { x0: -4.75, x1: 5.75, z0: -11.6, z1: 5.4, dentro: (x, z) => dentro(x, z, plana), y });
}

export function mallaPlaza(d: Datos, suelo: Suelo, m: Malla, segs: [number, number, number, number][]) {
  if (d.origen.lat !== 41.2551) return;
  const plana = ISLETA.flat(), y: Suelo = (x, z) => alturaTerreno(d, x, z) + ALTO;
  // Baldosa rosa con dos bandas de color arena: la del lado de la iglesia y la que cruza en diagonal.
  // Los bordes de las bandas son rectos: se recorta cada pieza en vez de elegir color por cuadros.
  const banda = (a: P2, b: P2, w: number): P2[] => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * w, nz = ((b[0] - a[0]) / l) * w; return [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]]; };
  const capas: [P2[] | null, string, number][] = [[null, '#a06a5d', 0], [banda([-12.4, -21.5], [-10.1, -4.4], 1.5), '#c3ad8a', 0.004], [banda([-4.0, -18.3], [-10.7, -4.8], 0.85), '#c3ad8a', 0.004]];
  m.giro = 0.14;
  m.con(MAT.baldosa, () => {
    for (let x = -14; x < -3; x++) for (let z = -22; z < -4; z++) for (const [b, c, sube] of capas) {
      let poli = recorta([[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]], ISLETA);
      if (b && poli.length > 2) poli = recorta(poli, b);
      const v = poli.map(([px, pz]): V3 => [px, y(px, pz) + sube, pz]);
      for (let k = 1; k + 1 < v.length; k++) m.tri(v[0], v[k], v[k + 1], c, ARRIBA);
    }
  });
  acera(d, m, segs);
  // El resto de la plaza es hormigón gastado, a la misma altura que la calzada.
  const zonas = d.zonas.filter((q) => q.tipo === 'plaza' && q.p.some((v, k) => k % 2 === 0 && Math.hypot(v + 10, q.p[k + 1] + 10) < 25));
  m.con(MAT.hormigon, () => {
    for (let x = -30; x < 10; x++) for (let z = -38; z < 42; z++) {
      const e: P2[] = [[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]];
      if (!e.some(([a, b]) => zonas.some((q) => dentro(a, b, q.p))) || e.every(([a, b]) => dentro(a, b, plana))) continue;
      const v = e.map(([a, b]): V3 => [a, alturaTerreno(d, a, b) + (e.some(([i, j]) => dentro(i, j, plana)) ? 0.05 : 0.1), b]);
      m.quad(v[0], v[1], v[2], v[3], matiz('#ab9f8c', azar(Math.floor((x + 3.3) / 4.9) * 7 + Math.floor((z - 0.2) / 4.9)), 0.05), ARRIBA);
    }
  });
  // Juntas de corte de las losas, medidas en Street View: cada 4,9 m, una pasa por x = -3,3 y otra por z = 0,2.
  m.con(MAT.liso, () => {
    const libre = (a: number, b: number) => zonas.some((q) => dentro(a, b, q.p)) && !dentro(a, b, plana) && !dentro(a, b, ACERA.flat());
    for (let k = -6; k < 9; k++) for (let t = -38; t < 42; t += 0.5) for (const eje of [0, 1]) {
      const f = eje ? 0.2 + k * 4.9 : -3.3 + k * 4.9, e = 0.006, q = (u: number, o: number): P2 => (eje ? [u, f + o] : [f + o, u]);
      if (![0, 0.25, 0.5].every((u) => libre(...q(t + u, 0)))) continue;
      const v = ([a, b]: P2): V3 => [a, alturaTerreno(d, a, b) + 0.106, b];
      m.quad(v(q(t, -e)), v(q(t + 0.5, -e)), v(q(t + 0.5, e)), v(q(t, e)), '#5d564c', ARRIBA);
    }
  });
  const cx = -8.5, cz = -13;
  m.con(MAT.hormigon, () => ISLETA.forEach((a, k) => {
    const b = ISLETA[(k + 1) % 6], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 1.5), f: V3 = [(a[0] + b[0]) / 2 - cx, 0, (a[1] + b[1]) / 2 - cz];
    const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, s = nx * f[0] + nz * f[2] > 0 ? 0.14 : -0.14;
    for (let i = 0; i < n; i++) {
      const q = (t: number, o: number): P2 => [a[0] + (b[0] - a[0]) * t + nx * s * o, a[1] + (b[1] - a[1]) * t + nz * s * o], A = q(i / n, 0), B = q((i + 1) / n, 0), C = q((i + 1) / n, 1), D = q(i / n, 1);
      m.quad([A[0], y(...A) + 0.005, A[1]], [B[0], y(...B) + 0.005, B[1]], [C[0], y(...C) + 0.005, C[1]], [D[0], y(...D) + 0.005, D[1]], '#a9a397', ARRIBA);
      m.quad([D[0], y(...D) - 0.4, D[1]], [C[0], y(...C) - 0.4, C[1]], [C[0], y(...C) + 0.005, C[1]], [D[0], y(...D) + 0.005, D[1]], '#979084', f);
    }
  }));
  for (const [x, z] of [[-7.3, -13], [-8, -7.6]] as P2[]) { farola(m, x, z, y(x, z)); segs.push([x - 0.1, z, x + 0.1, z], [x, z - 0.1, x, z + 0.1]); }
  arriate(m, y, [-12.1, -18.6], [-11.4, -11], 0.75, 3, 0.4);
  arriate(m, y, [-10.4, -5.9], [-7.2, -5.8], 0.9, 6, 0.62);
  arriate(m, y, [-5.6, -11.8], [-6.2, -9.4], 0.8, 3, 0.68);
  const banco = (x: number, z: number, ux: number, uz: number) => {
    const g = y(x, z);
    m.con(MAT.piedra, () => { prisma(m, x, z, ux, uz, 1.8, 0.5, g + 0.34, g + 0.46, '#cbb893'); for (const s of [-0.62, 0.62]) prisma(m, x + ux * s, z + uz * s, ux, uz, 0.3, 0.42, g, g + 0.34, '#bca982'); });
    segs.push([x - ux * 0.9, z - uz * 0.9, x + ux * 0.9, z + uz * 0.9]);
  };
  banco(-11.1, -9.7, 0.14, 0.99); banco(-8.7, -6.8, 1, 0.03); banco(-6.8, -10.6, 0.24, -0.97);
  for (const [x, z] of [[-10.9, -8.1], [-5.3, -13.6]] as P2[]) { const g = y(x, z); m.con(MAT.metal, () => { poste(m, x, z, g, g + 0.9, 0.05, FORJA); cilindro(m, x, z, g + 0.42, g + 0.92, 0.15, 0.19, '#2b2c2c'); }); }
  { // Fuente de fundición con su pila.
    const [x, z] = [-5.1, -18.2], g = y(x, z);
    m.con(MAT.piedra, () => cilindro(m, x, z, g, g + 0.16, 0.42, 0.4, '#9a8d76'));
    m.con(MAT.metal, () => { cilindro(m, x, z, g + 0.16, g + 0.26, 0.3, 0.38, FORJA); cilindro(m, x, z, g + 0.16, g + 0.3, 0.17, 0.14, FORJA); cilindro(m, x, z, g + 0.3, g + 0.98, 0.115, 0.1, FORJA); cilindro(m, x, z, g + 0.98, g + 1.04, 0.15, 0.15, FORJA); cilindro(m, x, z, g + 1.04, g + 1.2, 0.12, 0.05, FORJA); bola(m, x, g + 1.24, z, 0.05, FORJA); prisma(m, x, z - 0.14, 0, 1, 0.14, 0.04, g + 0.72, g + 0.76, FORJA); });
    segs.push([x - 0.3, z, x + 0.3, z], [x, z - 0.3, x, z + 0.3]);
  }
  { // Contenedor verde junto al murete de la terraza.
    const [x, z] = [-11.2, 9.2], g = suelo(x, z);
    m.con(MAT.plastico, () => { prisma(m, x, z, 0.24, 0.97, 1.3, 0.95, g + 0.15, g + 1.05, '#2c4a33'); prisma(m, x, z, 0.24, 0.97, 1.36, 1.0, g + 1.05, g + 1.16, '#345a3d'); for (const s of [-0.5, 0.5]) for (const t of [-0.35, 0.35]) poste(m, x + 0.24 * s - 0.97 * t, z + 0.97 * s + 0.24 * t, g, g + 0.16, 0.1, '#1c1c1c'); });
    segs.push([x - 0.4, z - 0.6, x + 0.4, z + 0.6], [x + 0.4, z - 0.6, x - 0.4, z + 0.6]);
  }
  { // Dos escalones de piedra en el extremo norte del murete.
    const [x, z] = [-13.2, 7.4], g = suelo(x, z);
    m.con(MAT.piedra, () => { prisma(m, x, z, 0.97, -0.24, 1.9, 0.45, g - 0.3, g + 0.17, '#a99b83'); prisma(m, x + 0.1, z + 0.42, 0.97, -0.24, 1.9, 0.45, g - 0.3, g + 0.34, '#a19379'); });
  }
  m.giro = 0;
  registrarSuelo(d, { x0: -13, x1: -3.4, z0: -21.8, z1: -5, dentro: (x, z) => dentro(x, z, plana), y: (x, z) => y(x, z) });
}
/** Recorta un polígono con otro convexo (Sutherland-Hodgman). */
function recorta(p: P2[], c: P2[]): P2[] {
  let area = 0; c.forEach((a, i) => { const b = c[(i + 1) % c.length]; area += a[0] * b[1] - b[0] * a[1]; });
  const s = Math.sign(area);
  return c.reduce((q: P2[], a, i) => {
    const b = c[(i + 1) % c.length], lado = (v: P2) => s * ((b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0])), r: P2[] = [];
    q.forEach((u, k) => { const w = q[(k + 1) % q.length], du = lado(u), dw = lado(w); if (du >= 0) r.push(u); if (du * dw < 0) { const t = du / (du - dw); r.push([u[0] + (w[0] - u[0]) * t, u[1] + (w[1] - u[1]) * t]); } });
    return r;
  }, p);
}
