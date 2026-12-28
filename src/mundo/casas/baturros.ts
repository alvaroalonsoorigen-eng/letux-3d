/** Fueros de Aragón 12, 14, 16 y 18: la casa de los baturros y sus vecinas, forja redonda, cortinas con pliegues, desconchones y grietas.
 *  Medidas de Street View (enero de 2025); los dos paneles de azulejo los pinta Baturros.tsx. x es la distancia a la izquierda vista desde la calle. */
import { Color } from 'three';
import { azar } from '../../datos';
import { caja_, placa, type Hueco } from '../carpinteria';
import { MAT, type V3 } from '../malla';
import { torno, tubo } from '../taller';
import type { Kit } from './detalle';

type P2 = [number, number];
const HIERRO = '#1f1f23', NOGAL = '#4f2f22', AZUL = '#2b45b4';
/** Paneles de azulejo: izquierda, derecha, pie y remate de cada uno. */
export const PANELES: [number, number, number, number][] = [[0.36, 1.48, 3.72, 5.71], [3.14, 4.23, 3.7, 5.64]];

const p = (k: Kit, x: number, y: number, d: number): V3 => k.P.en(k.s(x), k.g + y, d);
const hierro = (k: Kit, l: V3[], r: number, n = 5, c: string = HIERRO) => k.m.con(MAT.metal, () => tubo(k.m, l, r, c, n));
/** Curva suave que pasa por los puntos dados. */
const suave = (q: P2[], n = 3): P2[] => { const o: P2[] = []; for (let i = 0; i + 1 < q.length; i++) { const a = q[Math.max(0, i - 1)], b = q[i], c = q[i + 1], d = q[Math.min(q.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, f = (u: number, v: number, w: number, z: number) => 0.5 * (2 * v + (w - u) * t + (2 * u - 5 * v + 4 * w - z) * t * t + (3 * v - u - 3 * w + z) * t * t * t); o.push([f(a[0], b[0], c[0], d[0]), f(a[1], b[1], c[1], d[1])]); } } o.push(q[q.length - 1]); return o; };
/** Espiral de forja dibujada con barra. */
const rizo = (k: Kit, x: number, y: number, d: number, r: number, a0: number, giro: number, g = 0.005) => hierro(k, Array.from({ length: 9 }, (_, i): V3 => { const t = i / 8, a = a0 + giro * t * 5.2, q = r * (0.25 + 0.75 * t); return p(k, x + Math.cos(a) * q, y + Math.sin(a) * q, d); }), g, 4);

/** Barandilla o reja de panza: barrotes redondos que salen abajo y vuelven arriba, con costados y piñas en las esquinas. */
function panza(k: Kit, l: number, r: number, y: number, H: number, d: number, sale: number, paso: number, pina: boolean) {
  const perfil = suave([[0, 0], [0.05, sale * 0.62], [0.17, sale], [0.33, sale * 0.92], [0.52, sale * 0.5], [0.72, sale * 0.14], [0.88, 0], [1, sale * 0.12]], 2);
  const n = Math.round((r - l) / paso), R = 0.0085;
  for (let i = 0; i <= n; i++) { const x = l + ((r - l) * i) / n, e = i === 0 ? -1 : i === n ? 1 : 0; hierro(k, perfil.map(([h, o]) => p(k, x + e * o * 0.75, y + h * H, d + o)), e ? 0.011 : R); }
  const m = Math.max(1, Math.round((d - 0.04) / 0.13));
  for (const [x, e] of [[l, -1], [r, 1]]) for (let i = 0; i < m; i++) hierro(k, perfil.map(([h, o]) => p(k, x + e * o, y + h * H, 0.05 + ((d - 0.05) * i) / m)), R);
  for (const [h, g] of [[0.005, 0.011], [1, 0.016]]) { const o = h > 0.5 ? sale * 0.12 : 0; hierro(k, [p(k, l - o, y + h * H, 0), p(k, l - o, y + h * H, d + o - 0.02), p(k, l - o + 0.02, y + h * H, d + o), p(k, r + o - 0.02, y + h * H, d + o), p(k, r + o, y + h * H, d + o - 0.02), p(k, r + o, y + h * H, 0)], g, 6); }
  if (pina) for (const x of [l, r]) k.m.con(MAT.metal, () => torno(k.m, p(k, x, y + H + 0.01, d + 0.01), [[0.022, 0], [0.034, 0.02], [0.018, 0.045], [0.03, 0.065], [0.04, 0.1], [0.032, 0.14], [0.014, 0.175], [0.001, 0.185]], 10, '#4e4f3e'));
}
/** Persiana enrollable de tablilla o de esterilla, con sus cordones y el tubo de abajo. */
function persiana(k: Kit, h: Hueco, D: number, c: string, baja = 1, paso = 0.034) {
  const { m, P } = k, a = h.a + 0.025, b = h.b - 0.025, H = (h.y1 - h.y0 - 0.06) * baja, y0 = h.y1 - 0.04 - H, n = Math.round(H / paso), q = new Color(c);
  const clara = q.r > 0.5; m.con(clara ? MAT.plastico : MAT.madera, () => { for (let i = 0; i < n; i++) { const y = y0 + (H * i) / n, t = clara ? 0.95 + azar(i * 3.1) * 0.05 : 0.86 + azar(i * 3.1 + h.a) * 0.24, o = -D + 0.05 + Math.sin(i * 0.31) * 0.004; m.quad(P.en(a, y + 0.004, o + 0.012), P.en(b, y + 0.004, o + 0.012), P.en(b, y + H / n, o), P.en(a, y + H / n, o), q.clone().multiplyScalar(t), [P.nx, 0.25, P.nz]); } P.caja(m, a, b, y0 - 0.03, y0, -D + 0.04, -D + 0.075, q.clone().multiplyScalar(0.8)); });
  if (clara) { m.con(MAT.plastico, () => { for (let i = 1; i < n; i++) { const y = y0 + (H * i) / n; P.plano(m, a, b, y - 0.0035, y + 0.0035, -D + 0.066, '#a9a69d'); } }); return; }
  m.con(MAT.tela, () => { for (let i = 0; i < 5; i++) { const s = a + ((b - a) * (i + 0.5)) / 5; P.plano(m, s - 0.004, s + 0.004, y0, h.y1 - 0.04, -D + 0.068, '#8d7a62'); } });
}
/** Cortina de calle con pliegues; `flor` la llena de ramos. */
function cortina(k: Kit, l: number, r: number, y0: number, y1: number, d: number, c: string, flor?: string, recoge = 0) {
  const { m, P } = k, N = 34, q = new Color(c), H = 6, A = (i: number, j: number) => { const t = i / N, f = j / H, e = recoge * (1 - f) ** 1.6; return { x: l + (r - l) * t * (1 - e), y: y0 + (y1 - y0) * f, o: d + Math.sin(t * 33 + Math.sin(f * 2.2) * 0.7) * 0.024 * (1 - f * 0.45) + Math.sin(t * 13) * 0.012 }; };
  m.con(MAT.tela, () => {
    for (let i = 0; i < N; i++) for (let j = 0; j < H; j++) { const v = [A(i, j), A(i + 1, j), A(i + 1, j + 1), A(i, j + 1)].map((e) => p(k, e.x, e.y, e.o)), g = (A(i + 1, j).o - A(i, j).o) * 9; m.quad(v[0], v[1], v[2], v[3], q.clone().multiplyScalar(0.9 + g * 0.55), [P.nx - P.ux * g * 2, 0.05, P.nz - P.uz * g * 2]); }
    if (flor) for (let i = 0; i < 130; i++) { const t = 0.04 + azar(i * 7.3) * 0.92, f = 0.03 + azar(i * 3.7 + 2) * 0.94, w = 0.016 + azar(i * 1.9) * 0.026, a = A(t * N, f * H), z = azar(i * 5.1) * 6.28, F = new Color(flor).multiplyScalar(0.82 + azar(i) * 0.3), c0 = p(k, a.x, a.y, a.o + 0.034);
      const e = (b: number): V3 => { const R = w * (0.8 + 0.2 * Math.cos(5 * b)); return p(k, a.x + Math.cos(b + z) * R * 0.8, a.y + Math.sin(b + z) * R, a.o + 0.034); }; for (let b = 0; b < 15; b++) m.tri(c0, e((b * 6.283) / 15), e(((b + 1) * 6.283) / 15), F, [P.nx, 0, P.nz]); }
  });
}
/** Desconchón de borde irregular con el mortero a la vista y su canto. */
function roto(k: Kit, x: number, y: number, w: number, h: number, sem: number, dentro = '#b9ae9b') {
  const f = (e: number, d: number, c: string) => { const n = 13, q: P2[] = [[x, y]]; for (let i = 0; i <= n; i++) { const a = ((i % n) * 6.283) / n, r = 0.62 + azar(sem + (i % n) * 1.7) * 0.4; q.push([x + Math.cos(a) * (w / 2) * r * e, y + Math.sin(a) * (h / 2) * r * e]); } k.mancha(q, d, c, MAT.enfoscado); };
  f(1.09, 0.003, '#d8d4cb'); f(1, 0.005, dentro); f(0.55, 0.0065, '#a99c86');
}
const grieta = (k: Kit, x: number, y: number, dx: number, dy: number, sem: number, w = 0.0045) => { const N = 22, q: P2[] = []; let e = 0, g = 0; for (let i = 0; i <= N; i++) { const t = i / N; e = e * 0.8 + (azar(sem + i * 1.37) - 0.5) * 0.075; g = (azar(sem * 3 + i * 2.1) - 0.5) * 0.03; q.push([x + dx * t + (Math.abs(dy) > Math.abs(dx) ? e : g), y + dy * t + (Math.abs(dy) > Math.abs(dx) ? g : e)]); } k.trazo(q, 0.006, w, '#b9b5ac', MAT.enfoscado); if (azar(sem) > 0.3) k.trazo(q.slice(9, 16).map(([a, b], i): P2 => [a + i * 0.022, b - i * 0.008]), 0.006, w * 0.8, '#c0bcb4', MAT.enfoscado); };
/** Hueco con jambas de color, marco y fondo. */
function abre(k: Kit, l: number, r: number, y0: number, y1: number, D: number, jamba: string, fondo: string, mat: number = MAT.madera) { const h = k.hueco(l, r, y0, y1); caja_(k.mm, k.P, h, D, new Color(jamba), fondo, mat, jamba); return h; }
/** Reja de forja recta con barrotes redondos y dos pletinas. */
function rejaRecta(k: Kit, l: number, r: number, y0: number, y1: number, d: number, paso = 0.105) { const n = Math.round((r - l) / paso); for (let i = 0; i <= n; i++) { const x = l + ((r - l) * i) / n; hierro(k, [p(k, x, y0, d), p(k, x, y1, d)], 0.0085); } for (const y of [y0 + 0.05, (y0 + y1) / 2, y1 - 0.05]) hierro(k, [p(k, l, y, 0), p(k, l, y, d), p(k, r, y, d), p(k, r, y, 0)], 0.0105, 4); }
/** Puerta castellana de cuarterones, vista a medias tras la cortina. */
function cuarterones(k: Kit, l: number, r: number, y0: number, y1: number, d: number, c: string) {
  const f = 7, q = 2, w = (r - l) / q, h = (y1 - y0) / f; k.caja(l, r, y0, y1, d, d + 0.03, c, MAT.madera);
  for (let i = 0; i < q; i++) for (let j = 0; j < f; j++) { const a = l + i * w + 0.03, b = l + (i + 1) * w - 0.03, u = y0 + j * h + 0.025, v = y0 + (j + 1) * h - 0.025; k.caja(a, b, u, v, d + 0.03, d + 0.034, '#3d2719', MAT.madera); k.caja(a + 0.025, b - 0.025, u + 0.025, v - 0.025, d + 0.034, d + 0.05, c, MAT.madera); }
}
const caja = (k: Kit, x: number, y: number, w: number, h: number, c = '#d6d4cc') => { k.caja(x, x + w, y, y + h, 0, 0.09, c, MAT.plastico); k.caja(x - 0.008, x + w + 0.008, y + h - 0.02, y + h, 0, 0.1, c, MAT.plastico); k.cable([[x + w / 2, y], [x + w / 2 + 0.01, y - 0.14], [x + w / 2 - 0.02, y - 0.3]], 0.04, 0.02); };

/** Fueros de Aragón 16: blanca y azul, balcón de panza y los dos baturros. */
export function fueros16(k: Kit) {
  const { m, P } = k, W = 4.47;
  for (const [l, q, y] of [[0, 0.63, 0.97], [0.63, 1.85, 0.68], [1.85, 2.86, 0.97], [3.98, W, 0.97]]) { k.aparejo(l, q, 0, y, 4, '#b79a76', 0.022); k.caja(l, q, y, y + 0.012, 0, 0.024, '#c9b28e', MAT.enfoscado); }
  // Respiradero del zócalo, con su reja.
  k.caja(0.53, 0.85, 0.05, 0.27, 0.02, 0.026, '#171412', MAT.metal); for (let i = 0; i < 6; i++) hierro(k, [p(k, 0.56 + i * 0.052, 0.06, 0.034), p(k, 0.56 + i * 0.052, 0.26, 0.034)], 0.005, 4, '#3b2c24');
  // Ventana baja y su reja de panza.
  let h = abre(k, 0.63, 1.85, 0.7, 2.14, 0.32, AZUL, NOGAL); persiana(k, h, 0.32, '#6a3f2c'); panza(k, 0.6, 1.88, 0.66, 1.46, 0.07, 0.15, 0.125, false);
  // Puerta: cortina gris de ramos y placa azul.
  h = abre(k, 2.86, 3.98, 0.03, 2.14, 0.34, AZUL, '#3a271c'); h.paso = true; cortina(k, 2.9, 3.94, 0.07, 2.1, -0.16, '#6f7076', '#8e9097'); hierro(k, [p(k, 2.88, 2.09, -0.15), p(k, 3.96, 2.09, -0.15)], 0.009, 6, '#8a8c90');
  k.caja(2.86, 3.98, 0, 0.05, -0.34, 0.03, '#a9a194', MAT.piedra); placa(m, P, [h], 16, k.g, undefined, { a: 0.11, sale: 0.02 });
  // Contador empotrado y aplique de madera junto a la puerta.
  k.caja(0.13, 0.45, 1.33, 1.71, 0, 0.012, '#8d8271', MAT.metal); k.caja(0.15, 0.43, 1.35, 1.69, 0.012, 0.02, '#c1b49a', MAT.metal); k.caja(0.39, 0.41, 1.5, 1.54, 0.02, 0.026, '#5c5348', MAT.metal);
  k.caja(2.6, 2.74, 1.6, 1.86, 0, 0.03, '#4a2f20', MAT.madera); k.caja(2.62, 2.72, 1.62, 1.74, 0.03, 0.1, '#3d281c', MAT.madera); k.caja(2.61, 2.73, 1.74, 1.76, 0.02, 0.11, '#5b3b28', MAT.madera);
  // Balcón: losa azul con su canto, puerta con esterilla, jardinera y panza de forja.
  h = abre(k, 1.72, 2.92, 2.74, 4.68, 0.36, AZUL, NOGAL); persiana(k, h, 0.36, '#4d3226');
  k.caja(0.22, 4.4, 2.6, 2.74, 0, 0.54, '#3a4fae', MAT.enfoscado, k.mm); k.caja(0.3, 4.32, 2.54, 2.6, 0, 0.46, '#4259b6', MAT.enfoscado);
  panza(k, 0.36, 4.28, 2.75, 0.97, 0.48, 0.2, 0.112, true);
  m.con(MAT.barro, () => { P.caja(m, k.s(3.98), k.s(3.14), k.g + 2.76, k.g + 2.93, 0.12, 0.32, '#a4553c'); P.caja(m, k.s(4.0), k.s(3.12), k.g + 2.91, k.g + 2.95, 0.1, 0.34, '#b0614a'); }); k.caja(3.16, 3.96, 2.935, 2.953, 0.14, 0.3, '#5b4636', MAT.tierra);
  // Ventana alta.
  h = abre(k, 1.72, 2.98, 6.02, 7.06, 0.36, AZUL, '#241a15'); persiana(k, h, 0.36, '#5e3828', 0.55);
  // Cama de mortero de los paneles: la pintura va encima.
  for (const [l, r, a, b] of PANELES) { k.caja(l - 0.05, r + 0.05, a - 0.04, b + 0.06, 0, 0.01, '#e4e2dd', MAT.enfoscado); k.caja(l, r, a, b, 0.01, 0.014, '#b9c4cc', MAT.enfoscado); }
  // Farolillo de latón con vidrio ámbar, colgado de su gancho.
  { const x = 3.62, y = 6.42, d = 0.2; k.caja(x - 0.022, x + 0.022, y - 0.5, y + 0.02, 0, 0.018, HIERRO, MAT.metal);
    hierro(k, suave([[0.01, y - 0.1], [0.03, y + 0.1], [0.1, y + 0.24], [0.19, y + 0.22], [0.215, y + 0.12], [0.17, y + 0.07], [d, y + 0.01]]).map(([o, v]) => p(k, x, v, o)), 0.008, 6);
    m.con(MAT.metal, () => { torno(m, p(k, x, y - 0.13, d), [[0.115, 0], [0.12, 0.012], [0.06, 0.08], [0.02, 0.12], [0.012, 0.145]], 6, '#3a3028', 0.5, false); torno(m, p(k, x, y - 0.42, d), [[0.001, 0], [0.05, 0.012], [0.062, 0.03]], 6, '#3a3028', 0.5, false); });
    m.con(MAT.vidrio, () => torno(m, p(k, x, y - 0.39, d), [[0.058, 0], [0.1, 0.26]], 6, '#b9822f', 0.5, false));
    for (let i = 0; i < 6; i++) { const a = 0.5 + (i * 6.283) / 6, q = (r: number, v: number): V3 => { const c = p(k, x, v, d); return [c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r]; }; hierro(k, [q(0.061, y - 0.39), q(0.103, y - 0.13)], 0.005, 4, '#3a3028'); } }
  // Cal saltada y grietas que se ven en la foto.
  roto(k, 1.2, 7.35, 0.3, 0.14, 3, '#c9c3b7'); roto(k, 3.2, 5.95, 0.12, 0.07, 9, '#c4b7a4'); roto(k, 0.95, 5.93, 0.09, 0.22, 5, '#a9a08f'); grieta(k, 0.95, 7.2, 0.02, -1.35, 4); grieta(k, 0.12, 5.2, 0.06, -1.3, 11); grieta(k, 4.3, 6.9, -0.12, -1.1, 17);
  k.mazo(0, W, 2.42, 4);
}

/** Fueros de Aragón 12 y 14: una sola fachada blanca, muy desconchada, con el balcón de rizos en el centro. */
export function fueros14(k: Kit) {
  const { m, P } = k;
  if (k.off === 0) {
    // Portal hundido del 14: puerta de madera, cortina marrón y contador en el costado.
    const h = k.hueco(0.3, 2.0, 0.02, 2.14); caja_(k.mm, P, h, 0.85, new Color('#eeece6'), '#e2dfd6', MAT.enfoscado, '#a39c90'); h.paso = true;
    cuarterones(k, 0.78, 1.72, 0.05, 2.06, -0.84, '#7d4f2e'); cortina(k, 1.02, 1.7, 0.08, 2.05, -0.72, '#85684f'); k.caja(0.36, 0.62, 1.2, 1.55, -0.85, -0.83, '#5d5a52', MAT.metal); k.caja(1.8, 1.88, 1.3, 1.42, -0.85, -0.835, '#d9d9d6', MAT.plastico); placa(m, P, [h], 14, k.g);
    const v = abre(k, 2.5, 3.24, 0.56, 1.94, 0.26, '#e9e6de', '#4c3a30'); persiana(k, v, 0.26, '#a2937c', 0.99, 0.026); rejaRecta(k, 2.48, 3.26, 0.52, 1.98, 0.06);
    const b = abre(k, 1.74, 2.96, 3.0, 5.12, 0.26, '#eeece6', '#d9d6cc'); persiana(k, b, 0.26, '#e9e7e0', 0.97, 0.03);
    // Balcón: losa, barrotes redondos y paños de rizos alternos.
    const l = 1.05, r = 3.3, y = 3.0, d = 0.46, H = 1.0; k.caja(l - 0.06, r + 0.06, y - 0.11, y, 0, d + 0.06, '#d5d2c8', MAT.enfoscado, k.mm); k.caja(l, r, y - 0.17, y - 0.11, 0, d - 0.04, '#cbc7bc', MAT.enfoscado);
    const n = 20; for (let i = 0; i <= n; i++) { const x = l + ((r - l) * i) / n; hierro(k, [p(k, x, y + 0.04, d), p(k, x, y + H, d)], i % n ? 0.007 : 0.012); }
    for (const x of [l, r]) for (let i = 1; i < 4; i++) hierro(k, [p(k, x, y + 0.04, (d * i) / 4), p(k, x, y + H, (d * i) / 4)], 0.007);
    for (const [e, g] of [[0.05, 0.01], [0.13, 0.007], [H - 0.09, 0.007], [H, 0.015]]) hierro(k, [p(k, l, y + e, 0), p(k, l, y + e, d), p(k, r, y + e, d), p(k, r, y + e, 0)], g);
    for (let i = 2; i < n; i += 4) { const x = l + ((r - l) * (i + 0.5)) / n; for (const [c, s] of [[0.32, 1], [0.72, -1]]) for (const e of [-1, 1]) { rizo(k, x + e * 0.03, y + c + s * 0.09, d, 0.045, e > 0 ? 3.1 : 0, -e * s); rizo(k, x + e * 0.03, y + c - s * 0.05, d, 0.038, e > 0 ? 3.1 : 0, e * s); } hierro(k, [p(k, x, y + 0.13, d), p(k, x, y + H - 0.09, d)], 0.005, 4); }
    const a = abre(k, 0.28, 1.05, 6.65, 7.5, 0.3, '#eeece6', '#cfccc2'); persiana(k, a, 0.3, '#dedbd2', 0.62, 0.03);
    caja(k, 0.2, 3.08, 0.24, 0.22); k.mazo(0, P.L, 2.7, 4); farolGrande(k, 0.14, 4.25);
    roto(k, 2.86, 2.28, 0.62, 0.24, 21); roto(k, 0.62, 5.6, 0.5, 0.34, 31, '#cfcabf'); roto(k, 3.1, 6.2, 0.5, 0.26, 41, '#cbc6ba'); roto(k, 0.2, 5.1, 0.24, 0.5, 51, '#c9c4b8'); roto(k, 2.36, 0.6, 0.2, 0.6, 61);
    grieta(k, 0.4, 6.4, 0.5, -2, 71); grieta(k, 1.5, 6.35, 0.9, -0.3, 81); grieta(k, 3.1, 4.8, 0.24, -1.4, 91); grieta(k, 2.1, 6.9, -0.3, -1.6, 101);
  } else {
    // Puerta del 12: cuarterones de madera tras un visillo de encaje recogido.
    const h = abre(k, 3.5, 4.38, 0.05, 2.14, 0.3, '#e9e6de', '#5a3a26'); h.paso = true; cuarterones(k, 3.54, 4.34, 0.08, 2.1, -0.29, '#8a532c'); cortina(k, 3.52, 4.3, 0.1, 2.12, -0.12, '#b3b1ab', '#c9c7c0', 0.42); k.caja(3.5, 4.38, 0, 0.06, -0.3, 0.02, '#b7b0a2', MAT.baldosa); placa(m, P, [h], 12, k.g);
    const a = abre(k, 3.55, 4.33, 6.6, 7.45, 0.3, '#eeece6', '#cfccc2'); persiana(k, a, 0.3, '#dedbd2', 0.62, 0.03);
    caja(k, 3.94, 2.98, 0.2, 0.19); k.mazo(k.off, 4.6, 2.7, 4); roto(k, 3.95, 5.9, 0.6, 0.3, 111, '#cbc6ba'); grieta(k, 3.7, 6.4, 0.5, -2.3, 121);
  }
}

/** Farol fernandino de brazo con voluta de forja y vidrio en facetas. */
function farolGrande(k: Kit, x: number, y: number) {
  const { m } = k, d = 0.64; k.caja(x - 0.04, x + 0.04, y - 0.42, y + 0.16, 0, 0.025, HIERRO, MAT.metal);
  hierro(k, suave([[0.02, y + 0.02], [0.3, y + 0.05], [d, y + 0.05]]).map(([o, v]) => p(k, x, v, o)), 0.016, 6);
  hierro(k, suave([[0.02, y - 0.38], [0.14, y - 0.3], [0.26, y - 0.12], [0.44, y - 0.02], [0.56, y + 0.03]]).map(([o, v]) => p(k, x, v, o)), 0.013, 6);
  for (const [o, v, r, a, g] of [[0.12, y - 0.08, 0.085, 0, 1], [0.28, y - 0.03, 0.05, 3, -1]]) hierro(k, Array.from({ length: 13 }, (_, i): V3 => { const t = i / 12, b = a + g * t * 8, q = r * (0.2 + 0.8 * t); return p(k, x, v + Math.sin(b) * q, o + Math.cos(b) * q); }), 0.008, 5);
  m.con(MAT.metal, () => { const c = (v: number) => p(k, x, y + v, d); torno(m, c(0.05), [[0.03, 0], [0.045, 0.03], [0.03, 0.06], [0.1, 0.09], [0.1, 0.11]], 8, HIERRO); torno(m, c(0.54), [[0.2, 0], [0.215, 0.02], [0.16, 0.08], [0.09, 0.15], [0.05, 0.17], [0.055, 0.21], [0.02, 0.25], [0.028, 0.28], [0.001, 0.32]], 8, HIERRO, 0.785); });
  m.con(MAT.vidrio, () => torno(m, p(k, x, y + 0.16, d), [[0.12, 0], [0.24, 0.39]], 4, '#cdc9b8', 0.785 + Math.atan2(k.P.uz, k.P.ux), false));
  for (let i = 0; i < 4; i++) { const a = 0.785 + Math.atan2(k.P.uz, k.P.ux) + i * 1.5708, q = (r: number, v: number): V3 => { const c = p(k, x, y + v, d); return [c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r]; }; hierro(k, [q(0.122, 0.16), q(0.243, 0.55)], 0.009, 4); const b = a + 1.5708, u = (r: number, v: number): V3 => { const c = p(k, x, y + v, d); return [c[0] + Math.cos(b) * r, c[1], c[2] + Math.sin(b) * r]; }; for (const [r, v] of [[0.122, 0.16], [0.243, 0.55]]) hierro(k, [q(r, v), u(r, v)], 0.01, 4); }
}

/** Forja del 18: barrotes torneados con nudo, cenefa de rizos en el balcón y reja de volutas. */
export function forja18(k: Kit) {
  const l = 1.36, r = 2.94, y = 3.32, d = 0.4, H = 0.98, n = 10, bola = (x: number, o: number) => k.m.con(MAT.metal, () => torno(k.m, p(k, x, y + 0.56, o), [[0.008, 0], [0.02, 0.014], [0.012, 0.028], [0.022, 0.044], [0.012, 0.06], [0.018, 0.074], [0.008, 0.088]], 7, HIERRO));
  for (let i = 0; i <= n; i++) { const x = l + ((r - l) * i) / n; hierro(k, [p(k, x, y + 0.03, d), p(k, x, y + H, d)], i % n ? 0.009 : 0.013); bola(x, d); }
  for (const x of [l, r]) for (let i = 1; i < 3; i++) { hierro(k, [p(k, x, y + 0.03, (d * i) / 3), p(k, x, y + H, (d * i) / 3)], 0.009); bola(x, (d * i) / 3); }
  for (const [e, g] of [[0.04, 0.01], [0.27, 0.009], [H, 0.016]]) hierro(k, [p(k, l, y + e, 0), p(k, l, y + e, d), p(k, r, y + e, d), p(k, r, y + e, 0)], g);
  for (let i = 0; i < n; i++) { const x = l + ((r - l) * (i + 0.5)) / n; for (const e of [-1, 1]) { rizo(k, x + e * 0.036, y + 0.2, d, 0.036, e > 0 ? 3.1 : 0, e, 0.0045); rizo(k, x + e * 0.036, y + 0.11, d, 0.036, e > 0 ? 3.1 : 0, -e, 0.0045); } }
  const a = 0.5, b = 2.08, u = 0.8, v = 2.32, N = 11; for (let i = 0; i <= N; i++) { const x = a + ((b - a) * i) / N; hierro(k, [p(k, x, u, 0.1), p(k, x, v, 0.1)], 0.009); }
  for (const e of [u + 0.04, 1.3, 1.82, v - 0.04]) hierro(k, [p(k, a, e, 0), p(k, a, e, 0.1), p(k, b, e, 0.1), p(k, b, e, 0)], 0.0105, 4);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const x = a + 0.22 + i * 0.285, e = u + 0.27 + j * 0.51; rizo(k, x - 0.05, e + 0.04, 0.115, 0.05, 0, 1); rizo(k, x + 0.05, e - 0.04, 0.115, 0.05, 3.1, 1); }
}
