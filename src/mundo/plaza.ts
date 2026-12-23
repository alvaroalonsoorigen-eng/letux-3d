// Isleta de la plaza de España: pavimento, setos, farolas, bancos y fuente, situados sobre Street View (enero de 2025).
import { alturaTerreno, azar, dentro, registrarSuelo, type Datos } from '../datos';
import { Malla, MAT, matiz, type V3 } from './malla';
import { bola, poste, prisma, type Suelo } from './piezas';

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
      for (let k = 0; k < 5; k++) bola(m, x + (azar(x + k) - 0.5) * r, g + r * (0.55 + azar(z + k) * 0.5), z + (azar(z * 3 + k) - 0.5) * r, r * 0.5, k % 2 ? '#4c5f38' : '#5b6d42');
    }
  });
}

export function mallaPlaza(d: Datos, suelo: Suelo, m: Malla, segs: [number, number, number, number][]) {
  if (d.origen.lat !== 41.2551) return;
  const plana = ISLETA.flat(), y: Suelo = (x, z) => alturaTerreno(d, x, z) + ALTO;
  // Baldosa rosa con dos bandas de color arena: la del lado de la iglesia y la que cruza en diagonal.
  const dist = (x: number, z: number, a: P2, b: P2) => Math.abs((b[0] - a[0]) * (a[1] - z) - (a[0] - x) * (b[1] - a[1])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
  const color = (x: number, z: number) => (dist(x, z, [-12.3, -20.6], [-10.2, -5.2]) < 1.5 || dist(x, z, [-4.3, -17.5], [-10.4, -5.4]) < 0.85 ? '#b8a27e' : '#8d6156');
  const P = 0.5;
  m.con(MAT.piedra, () => {
    for (let x = -13.5; x < -3; x += P) for (let z = -22; z < -4.5; z += P) {
      const c = matiz(color(x + P / 2, z + P / 2), azar(x * 7 + z * 3), 0.05);
      const poli = recorta([[x, z], [x + P, z], [x + P, z + P], [x, z + P]], ISLETA);
      for (let k = 1; k + 1 < poli.length; k++) m.tri([poli[0][0], y(...poli[0]), poli[0][1]], [poli[k][0], y(...poli[k]), poli[k][1]], [poli[k + 1][0], y(...poli[k + 1]), poli[k + 1][1]], c, ARRIBA);
    }
  });
  // El resto de la plaza es hormigón gastado, a la misma altura que la calzada.
  const zonas = d.zonas.filter((q) => q.tipo === 'plaza' && q.p.some((v, k) => k % 2 === 0 && Math.hypot(v + 10, q.p[k + 1] + 10) < 25));
  m.con(MAT.hormigon, () => {
    for (let x = -30; x < 10; x++) for (let z = -38; z < 42; z++) {
      const e: P2[] = [[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]];
      if (!e.some(([a, b]) => zonas.some((q) => dentro(a, b, q.p))) || e.every(([a, b]) => dentro(a, b, plana))) continue;
      const v = e.map(([a, b]): V3 => [a, alturaTerreno(d, a, b) + (e.some(([i, j]) => dentro(i, j, plana)) ? 0.05 : 0.1), b]);
      m.quad(v[0], v[1], v[2], v[3], matiz('#b9ae9b', azar(Math.floor(x / 4) * 7 + Math.floor(z / 4)), 0.035), ARRIBA);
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
