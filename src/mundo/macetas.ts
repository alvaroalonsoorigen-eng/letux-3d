/** Macetas de las fachadas de Letux, vistas una a una en Street View (enero de 2025). La especie es la que parece en la foto; los tamaños, a ojo por la puerta o la ventana de al lado.
 *  Cada fachada va de izquierda a derecha según se mira desde la calle: `u` son metros desde su extremo izquierdo y `v` lo que se separa de la pared. */
import { jardinera, maceta, mata, trepadora, type Mata, type Vaso } from './maceteros';
import { MAT, type Malla, type V3 } from './malla';
import { BALCONES, HUECOS } from './edificios';
import type { BufferGeometry } from 'three';

type P2 = [number, number];
type Suelo = (x: number, z: number) => number;
const BARRO = '#94533a', TINTO = '#7a3b2e', NEGRO = '#26272a', AZUL = '#3f6f96', GRISAZUL = '#5c7486', PIEDRA = '#d2ccbe', ARENA = '#c2ac84';
const GERANIO: Mata = { planta: 'arbusto', porte: 0.22, densidad: 0.8, flor: [], verde: ['#6f7340', '#7f6340', '#8a6a48', '#5f6f3a'] };
const VERDE: Mata = { planta: 'arbusto', porte: 0.42, verde: ['#4c6a30', '#5d7d3a', '#6d8c45', '#3f5a28'] };
const SECA: Mata = { planta: 'arbusto', porte: 0.2, densidad: 0.8, flor: [], verde: ['#7d6840', '#8f7a4c', '#6c5a38', '#6b6a40'] };
const CINTA: Mata = { planta: 'largas', porte: 0.42, verde: ['#5b7a3c', '#7d8f4a', '#a39a55', '#496b33'] };

/** Cota del pavimento de verdad (acera, bordillo o calzada) debajo de un punto: `suelo` da el terreno y ahí las macetas quedarían enterradas. */
function pavimento(suelo: Suelo, geos: BufferGeometry[]): Suelo {
  const T: number[][] = [], Z = [[-22, -148, -4, -128], [48, -40, 92, -14], [12, 62, 26, 76], [188, 102, 202, 114]];
  for (const g of geos) { const p = g.attributes.position.array as ArrayLike<number>; for (let i = 0; i < p.length; i += 9) { const x = p[i], z = p[i + 2]; if (Z.some(([a, b, c, d]) => x > a - 6 && x < c + 6 && z > b - 6 && z < d + 6)) T.push([x, p[i + 1], z, p[i + 3], p[i + 4], p[i + 5], p[i + 6], p[i + 7], p[i + 8]]); } }
  return (x, z) => {
    const s = suelo(x, z); let y = s;
    for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of T) {
      const D = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(D) < 0.003) continue; // de canto o diminuto: no es suelo
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / D, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / D; if (u < 0 || v < 0 || u + v > 1) continue;
      const h = u * ay + v * by + (1 - u - v) * cy; if (h > y && h < s + 0.4) y = h;
    }
    return y;
  };
}

export function mallaMacetas(terreno: Suelo, geos: BufferGeometry[], m: Malla) {
  const suelo = pavimento(terreno, geos);
  const cara = ([ax, az, bx, bz]: number[]) => {
    const L = Math.hypot(bx - ax, bz - az), t: P2 = [(bx - ax) / L, (bz - az) / L], n: P2 = [-t[1], t[0]];
    const en = (u: number, y: number, v: number): V3 => [ax + t[0] * u + n[0] * v, y, az + t[1] * u + n[1] * v], pie = (u: number, v: number): V3 => { const p = en(u, 0, v); return [p[0], suelo(p[0], p[2]), p[2]]; };
    /** Hueco de la ficha cuyo centro queda más cerca de `u`; si no lo hay, no se cuelga nada. */
    const hueco = (id: string, u: number, alto = 0) => HUECOS.filter((h) => h.id.startsWith(id) && h.y1 - h.y0 > alto && h.nx * n[0] + h.nz * n[1] > 0.9).map((h) => ({ h, u: (h.x - ax) * t[0] + (h.z - az) * t[1] })).filter((q) => Math.abs(q.u - u) < 0.4).sort((a, b) => a.h.y0 - b.h.y0)[0];
    return { en, pie, hueco, n, giro: Math.atan2(t[1], t[0]), olla: (u: number, v: number, o: Vaso, p: Mata) => maceta(m, m, pie(u, v), o, p), cubo: (u: number, v: number, w: number, h: number, c: string, mat: Vaso['mat'], p: Mata) => jardinera(m, m, pie(u, v), n, { w, f: w, h, c, mat, grueso: 0.035 }, p) };
  };
  // La Muela 69: cuatro tiestos de barro, tres antes de la puerta y uno después.
  { const f = cara([-11.3, -130.8, -10.4, -137.3]); f.olla(0.3, 0.22, { r: 0.15, h: 0.24, c: TINTO, plato: true }, { ...GERANIO, porte: 0.34, sem: 3 }); f.olla(2.5, 0.22, { r: 0.18, h: 0.28, c: BARRO, plato: true }, { ...GERANIO, sem: 5 }); f.olla(3.42, 0.2, { r: 0.14, h: 0.24, c: TINTO, plato: true }, { ...GERANIO, porte: 0.28, sem: 8 }); f.olla(5.0, 0.2, { r: 0.15, h: 0.24, c: BARRO, plato: true }, { ...GERANIO, porte: 0.3, sem: 11 }); }
  // La Muela 71: dos tiestos colgados en las esquinas altas de la reja y uno en el ventanuco.
  { const f = cara([-10.4, -137.3, -10.2, -141.3]), v = f.hueco('4097802', 1.74, 0.9);
    if (v) for (const [s, w] of [[-1, 0.27], [1, 0.36]]) { const u = v.u + s * (v.h.w / 2 + 0.02), y = v.h.y1 - 0.02, a = f.en(u, y, 0.15); jardinera(m, m, a, f.n, { w, f: 0.2, h: 0.17, c: '#985039', mat: 'plastico' }, { ...GERANIO, porte: 0.17, sem: 20 + s });
      m.con(MAT.metal, () => { for (const k of [-0.09, 0.09]) m.quad(f.en(u + k - 0.006, y - 0.006, 0), f.en(u + k + 0.006, y - 0.006, 0), f.en(u + k + 0.006, y - 0.006, 0.27), f.en(u + k - 0.006, y - 0.006, 0.27), NEGRO, [0, -1, 0]); }); }
    const g = cara([-10.2, -141.3, -10.4, -147]), q = g.hueco('4097802', 3.39); if (q) maceta(m, m, g.en(q.u - 0.06, q.h.y0 + 0.012, -0.075), { r: 0.062, h: 0.12, c: '#c25430', mat: 'plastico' }, { ...SECA, porte: 0.1, verde: ['#8a7a3c', '#9c8a46', '#6f7038'] }); }
  // Fueros de Aragón 28: dos cubos de piedra clara a los lados de la puerta; el de la derecha, casi pelado.
  { const f = cara([83.9, -28.9, 86.8, -25.2]); f.cubo(0.18, 0.24, 0.32, 0.31, PIEDRA, 'piedra', { ...VERDE, porte: 0.4, sem: 31, verde: ['#4d6136', '#5c7040', '#6b7d4c', '#3f5230'] }); f.cubo(1.95, 0.24, 0.32, 0.31, PIEDRA, 'piedra', { ...SECA, porte: 0.13, densidad: 0.35, sem: 33 }); }
  // Fueros de Aragón 34: tres cubos de piedra arenisca bajo la reja, el del centro seco.
  { const f = cara([76.6, -31.9, 79.8, -34.1]); f.cubo(1.0, 0.26, 0.33, 0.3, ARENA, 'piedra', { ...VERDE, porte: 0.44, densidad: 0.75, sem: 41 }); f.cubo(1.82, 0.26, 0.33, 0.3, ARENA, 'piedra', { ...SECA, porte: 0.46, densidad: 1.2, sem: 43, verde: ['#8a6a3c', '#9a7a48', '#7a5c34'] }); f.cubo(2.52, 0.26, 0.33, 0.3, ARENA, 'piedra', { ...VERDE, porte: 0.56, sem: 45, verde: ['#4a4f2c', '#5f4a30', '#6b5a38', '#3f4a28'] }); }
  // Carretería 7: maceta cuadrada de barro con áloe y cubo de piedra, a la izquierda de la cochera.
  { const f = cara([17.2, 68.4, 21.1, 69.4]); f.cubo(-0.2, 0.24, 0.32, 0.26, '#9f6048', 'barro', { planta: 'largas', porte: 0.36, densidad: 0.35, sem: 51, verde: ['#6f7f5c', '#7f8f6a', '#5f7050'] }); f.cubo(0.27, 0.27, 0.36, 0.32, '#b9a58e', 'piedra', { ...VERDE, porte: 0.3, sem: 53 }); }
  // Avenida de Aragón 34: cuatro macetas en el suelo del balcón.
  { const f = cara([209.7, 140.5, 207.9, 136.7]), c = f.en(1.4, 0, 0), b = BALCONES.find((q) => Math.hypot(q.x - c[0], q.z - c[2]) < 0.4); if (b) { const y = b.y - 0.012, t = (u: number, r: number, c: string, p: Mata) => maceta(m, m, f.en(1.4 + u, y, 0.36), { r, h: r * 1.5, c, mat: 'plastico' }, p);
    t(-0.45, 0.075, '#e4e0d4', { planta: 'ninguna' }); t(-0.14, 0.09, '#8d8a80', { planta: 'geranio', porte: 0.12, flor: ['#f0ede2', '#e6e2c8'], sem: 61 }); t(0.16, 0.08, '#8d8a80', { planta: 'geranio', porte: 0.12, flor: ['#c9a0b4', '#d9b8c4'], sem: 63 }); t(0.44, 0.09, '#5a4a40', { ...GERANIO, porte: 0.14, sem: 65, verde: ['#4a3a34', '#5a4438', '#4f5a34'] }); } }
  // Avenida de Aragón 39: tiestos a los lados de la puerta, pila de piedra bajo la ventana y dos jardineras en la reja.
  { const f = cara([194, 107.1, 197.2, 109.5]), v = f.hueco('4295607', 2.94, 0.9);
    f.olla(0.02, 0.28, { r: 0.2, h: 0.3, c: '#a0604a' }, { ...VERDE, porte: 0.58, densidad: 1.2, sem: 71 }); f.olla(1.5, 0.28, { r: 0.14, h: 0.25, c: '#a0604a' }, { ...VERDE, porte: 0.46, sem: 73 }); f.olla(1.8, 0.4, { r: 0.09, h: 0.2, c: NEGRO, mat: 'plastico' }, { ...VERDE, porte: 0.12, densidad: 0.4, sem: 74 });
    const p = f.pie(2.35, 0.2); m.con(MAT.piedra, () => { for (const s of [-0.28, 0.28]) { const e = (a: number, y: number, b: number) => f.en(2.35 + s + a, p[1] + y, 0.2 + b); for (const [a, b, c, d] of [[-0.07, 0.12, 0.07, 0.12], [0.07, 0.12, 0.07, -0.12], [-0.07, -0.12, -0.07, 0.12]]) m.quad(e(a, -0.03, b), e(c, -0.03, d), e(c, 0.14, d), e(a, 0.14, b), '#b3aa98', a === c ? [f.n[1] * Math.sign(a), 0, -f.n[0] * Math.sign(a)] : [f.n[0], 0, f.n[1]]); } });
    jardinera(m, m, [p[0], p[1] + 0.14, p[2]], f.n, { w: 0.8, f: 0.32, h: 0.3, c: '#c4bcab', mat: 'piedra', grueso: 0.05 }, { ...GERANIO, porte: 0.3, densidad: 1.1, sem: 76 });
    f.olla(2.3, 0.58, { r: 0.17, h: 0.26, c: BARRO, plato: true }, { ...SECA, porte: 0.36, densidad: 1.1, sem: 78, verde: ['#6f6444', '#82704c', '#5f6038'] }); f.olla(3.2, 0.36, { r: 0.2, h: 0.32, c: '#a86f58' }, { ...VERDE, porte: 0.62, densidad: 1.3, sem: 79 });
    if (v) for (const [k, p2] of [[-0.18, { ...SECA, porte: 0.34, densidad: 0.9, sem: 81 } as Mata], [0.4, { planta: 'ninguna' } as Mata]] as [number, Mata][]) jardinera(m, m, f.en(v.u + v.h.w * k, v.h.y0 + (v.h.y1 - v.h.y0) * 0.5, 0.17), f.n, { w: 0.4, f: 0.16, h: 0.14, c: '#985039', mat: 'plastico' }, p2); }
  // Cochera junto a General Franco 15: cuatro tiestos a la izquierda, y a la derecha la hiedra y once cubos y tiestos revueltos.
  { const f = cara([61.3, -20, 67.2, -22.3]), b = (r: number, c: string, h = r * 1.7): Vaso => ({ r, h, c, mat: 'plastico' });
    f.olla(-0.85, 0.24, b(0.13, '#4a4038'), { ...CINTA, sem: 91 }); f.olla(-0.47, 0.26, b(0.14, '#b7a48c', 0.27), { ...CINTA, porte: 0.34, sem: 92, verde: ['#55743a', '#668548', '#46632f'] }); f.olla(-0.08, 0.26, b(0.14, NEGRO), { ...SECA, porte: 0.12, sem: 93 }); f.olla(0.32, 0.27, b(0.17, NEGRO, 0.28), { planta: 'ninguna' });
    const y = f.pie(0.32, 0.27), T = 0.62; m.con(MAT.madera, () => { for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, c = a + Math.PI / 3, q = (g: number, h: number): V3 => [y[0] + Math.cos(g) * 0.03, y[1] + h, y[2] + Math.sin(g) * 0.03]; m.quad(q(a, 0.2), q(c, 0.2), q(c, T), q(a, T), '#7d6a50', [Math.cos(a + 0.52), 0, Math.sin(a + 0.52)]); } });
    mata(m, m, [y[0], y[1] + T - 0.03, y[2]], [1, 0], 0.12, 0.12, { planta: 'largas', porte: 0.46, densidad: 2, sem: 94, verde: ['#5f7a3c', '#70894a', '#8a8f55', '#4d6832'] });
    const HIEDRA = ['#2c4721', '#385628', '#44632f', '#23391a'], h = f.pie(2.95, 0.36); for (const [u, v, a, p] of [[2.8, 0.34, 0.36, 0.72], [3.25, 0.42, 0.3, 0.55]]) { const q = f.pie(u, v); mata(m, m, q, [-f.n[1], f.n[0]], a, 0.3, { planta: 'arbusto', porte: p, densidad: 1.5, sem: 95 + u, verde: HIEDRA }); }
    for (const [u, t] of [[2.62, 1.15], [3.12, 1.3]]) trepadora(m, m, (a, e, s) => f.en(a, h[1] + e, s), [f.n[0], 0, f.n[1]], [[u, 0.3], [u + 0.05, 0.8], [u - 0.03, t]], 0.13, { sem: u * 7, verde: HIEDRA });
    f.olla(3.6, 0.28, b(0.16, AZUL, 0.3), { planta: 'largas', porte: 0.42, densidad: 1.5, sem: 101, verde: ['#4a6b34', '#5b7d40', '#3d5a2c'] }); f.olla(3.62, 0.66, b(0.15, GRISAZUL, 0.28), { ...VERDE, porte: 0.2, sem: 102, verde: HIEDRA }); f.olla(4.0, 0.34, b(0.13, '#4f7a74'), { ...GERANIO, sem: 103 }); f.olla(4.02, 0.66, b(0.14, '#6a4c3a'), { ...CINTA, sem: 104 });
    f.olla(4.32, 0.24, b(0.13, '#5a4638'), { ...CINTA, sem: 105 }); f.olla(4.4, 0.56, b(0.14, NEGRO), { ...VERDE, porte: 0.34, densidad: 0.7, sem: 106 }); f.olla(4.66, 0.24, b(0.13, '#c05238'), { ...VERDE, porte: 0.16, densidad: 0.4, sem: 107 }); f.olla(4.8, 0.54, b(0.16, AZUL, 0.26), { ...CINTA, sem: 108 }); f.olla(4.98, 0.24, b(0.13, NEGRO), { ...CINTA, porte: 0.36, sem: 109 }); f.olla(5.2, 0.48, b(0.14, '#7a5a44'), { ...GERANIO, porte: 0.32, sem: 110 }); f.olla(5.5, 0.26, b(0.12, AZUL), { ...VERDE, porte: 0.3, densidad: 0.6, sem: 111 }); }
}
