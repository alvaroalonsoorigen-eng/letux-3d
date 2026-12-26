/** Detalle cercano de la Plaza de España: acera norte de baldosa, cables, contadores, buzones, placas, tapas, farmacia y firme del palacio.
 *  Todo leído en Street View (enero de 2025) desde cinco cámaras cruzadas con la planta del Catastro; las alturas son estimadas.
 *  Medidas en metros desde el extremo izquierdo de cada fachada visto desde la calle. Lo que cambió en las fotos de abril de 2026 manda sobre esto. */
import { ShapeUtils, Vector2 } from 'three';
import { alturaTerreno, azar, dentro, registrarSuelo, type Datos } from '../datos';
import { COTA_FIRME, firmeEn } from './calles';
import { farolCorona } from './cantera';
import LETRAS from './letras.json';
import { MAT, matiz, type Malla, type V3 } from './malla';
import { bola } from './piezas';
import { bordillo, pavimento } from './plaza';
import { Plano, tubo, type P2 } from './taller';

type Suelo = (x: number, z: number) => number;
type Pegada = { x: number; z: number; nx: number; nz: number; ancho: number; y: number; alza: number; calle: string };
type Farol = { P: { x: number; z: number; ux: number; uz: number }; s: number };
const ARRIBA: V3 = [0, 1, 0], CREMA = '#c3ae89', HIERRO = '#1d1e20', BLANCO = '#e9e7e0', GRIS = '#b9b8b2';
/** Altura de la acera norte sobre el terreno: la calzada de la plaza está a 0,10. */
const ALZA = 0.2;

/** Fachadas del lado norte, de oeste a este. */
const F620: [P2, P2] = [[-25, -25.4], [-23.4, -30.1]], F619: [P2, P2] = [[-23.4, -30.1], [-22.2, -34.2]], F621: [P2, P2] = [[-21.6, -36], [-14.6, -34.1]], AYTO: [P2, P2] = [[-14.6, -34.1], [-7.5, -31.9]];
const F616: [P2, P2] = [[-7.5, -31.9], [-3.4, -30.8]], F615: [P2, P2] = [[-3.4, -30.8], [0, -29.8]], F614: [P2, P2] = [[0, -29.8], [3.8, -28.8]], F613: [P2, P2] = [[3.8, -28.8], [7.2, -27.9]];
/** Bordillo de la acera norte, de este a oeste (el tramo entre -6,5 y -20 se ve a trozos entre los coches). */
const BORDE_N: P2[] = [[7.35, -27.35], [5.5, -27.05], [1.2, -27.35], [-3.2, -27.55], [-6.5, -27.6], [-14, -27], [-20, -26.1], [-22.2, -25.8], [-23.9, -25.5], [-25.0, -25.42]];
export const ACERA_NORTE: P2[] = [...BORDE_N, F620[1], F619[1], [-21.7, -36], F621[1], AYTO[1], F616[1], F615[1], F614[1], [7.2, -27.9]];

const nuevo = (d: Datos, [a, b]: [P2, P2], alza: number, ref?: P2) => new Plano(a, b, alturaTerreno(d, ...(ref ?? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as P2)) + alza);

/** Caja menuda con el canto matado. */
const caja = (m: Malla, P: Plano, s0: number, s1: number, h0: number, h1: number, v: number, c: string, mat: number = MAT.plastico, v0 = 0) => m.con(mat, () => P.caja(m, s0, s1, h0, h1, v0, v, c, Math.min(0.008, (v - v0) / 3)));
/** Contador o registro: caja, tapa hundida y cerradura. */
function registro(m: Malla, P: Plano, s0: number, s1: number, h0: number, h1: number, v: number, c: string) {
  caja(m, P, s0, s1, h0, h1, v, c); const w = s1 - s0, h = h1 - h0, e = Math.min(0.03, w * 0.12);
  m.con(MAT.plastico, () => { for (const [a, b, i, j] of [[e, w - e, e, e + 0.006], [e, w - e, h - e - 0.006, h - e], [e, e + 0.006, e, h - e], [w - e - 0.006, w - e, e, h - e]]) P.rect(m, s0 + a, s0 + b, h0 + i, h0 + j, v + 0.002, '#77756f'); P.rect(m, s1 - e * 2.2, s1 - e * 1.4, h0 + h * 0.46, h0 + h * 0.54, v + 0.003, '#4d4c49'); });
}
/** Tapa de gas a ras del zócalo. */
const gas = (m: Malla, P: Plano, s0: number, s1: number, h0: number, h1: number, c = '#c9c2b4') => registro(m, P, s0, s1, h0, h1, 0.055, c);
/** Cables grapados: `n` hilos con su comba entre grapas. */
function cable(m: Malla, P: Plano, l: P2[], n = 1, r = 0.011, v = 0.035) {
  m.con(MAT.plastico, () => { for (let c = 0; c < n; c++) {
    const q: V3[] = []; for (let k = 0; k + 1 < l.length; k++) { const [a, b] = [l[k], l[k + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.max(1, Math.round(L / 0.35)), horiz = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]);
      for (let i = k ? 1 : 0; i <= t; i++) { const f = i / t, o = i && i < t ? (azar(P.a[0] * 3 + c * 7 + k * 17 + i) - 0.6) * 0.03 : 0; q.push(P.en(a[0] + (b[0] - a[0]) * f + (horiz ? 0 : o + c * r * 2.2), a[1] + (b[1] - a[1]) * f + (horiz ? o + c * r * 2.2 : 0), v + (c % 2) * r * 1.4)); } }
    tubo(m, q, r, '#1c1b1b', 5);
  } });
}
/** Desconchado de borde irregular, pegado a la pared. */
function desconchado(m: Malla, P: Plano, s: number, h: number, rs: number, rh: number, c: string, sem: number, v = 0.012) {
  // Contorno roto a mordiscos: ondas largas y dientes cortos, sin puntas.
  const n = Math.max(20, Math.round((rs + rh) * 26)), f = (k: number) => azar(sem * 7.7 + k * 3.1) * 6.28319, q = Array.from({ length: n }, (_, k): P2 => { const a = (k / n) * 6.28319, r = 0.86 + 0.1 * Math.sin(a * 3 + f(1)) + 0.07 * Math.sin(a * 5 + f(2)) + 0.05 * Math.sin(a * 11 + f(3)) + 0.05 * (azar(sem + k * 1.7) - 0.5), e = 0.72, u = Math.cos(a), w = Math.sin(a); return [s + Math.sign(u) * Math.abs(u) ** e * rs * r, h + Math.sign(w) * Math.abs(w) ** e * rh * r]; });
  m.con(MAT.enfoscado, () => { for (const [i, j, k] of ShapeUtils.triangulateShape(q.map((p) => new Vector2(...p)), [])) m.tri(P.en(...q[i], v), P.en(...q[j], v), P.en(...q[k], v), c, P.n); });
}

const GLIFOS = LETRAS as unknown as Record<string, [number, number[][]]>, TRIS: Record<string, P2[][]> = {};
const area = (q: Vector2[]) => ShapeUtils.area(q);
function glifo(ch: string): P2[][] {
  if (TRIS[ch]) return TRIS[ch];
  const cs = (GLIFOS[ch]?.[1] ?? []).map((l) => Array.from({ length: l.length / 2 }, (_, k) => new Vector2(l[k * 2], l[k * 2 + 1]))), mayor = [...cs].sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0], sg = mayor ? Math.sign(area(mayor)) : 1, o: P2[][] = [];
  for (const c of cs.filter((q) => Math.sign(area(q)) === sg)) { const X = c.map((v) => v.x), Y = c.map((v) => v.y), h = cs.filter((q) => Math.sign(area(q)) !== sg && q.every((v) => v.x >= Math.min(...X) && v.x <= Math.max(...X) && v.y >= Math.min(...Y) && v.y <= Math.max(...Y))), v = [...c, ...h.flat()]; for (const f of ShapeUtils.triangulateShape(c, h)) o.push(f.map((i): P2 => [v[i].x, v[i].y])); }
  return (TRIS[ch] = o);
}
/** Texto centrado en `s`, con la base en `h`, de `alto` por `w`. */
function texto(m: Malla, P: Plano, t: string, s: number, h: number, alto: number, w: number, v: number, c: string, mat: number = MAT.plastico) {
  const e = w / [...t].reduce((q, ch) => q + (GLIFOS[ch]?.[0] ?? 0.4), 0); let x = s - w / 2;
  m.con(mat, () => { for (const ch of t) { for (const f of glifo(ch)) { const [a, b, k] = f.map(([i, j]) => P.en(x + i * e, h + j * alto, v)); m.tri(a, b, k, c, P.n); } x += (GLIFOS[ch]?.[0] ?? 0.4) * e; } });
}
/** Azulejo con su número. */
const numero = (m: Malla, P: Plano, s: number, h: number, t: string, v = 0.012) => { caja(m, P, s - 0.08, s + 0.08, h - 0.08, h + 0.08, v, BLANCO); texto(m, P, t, s, h - 0.05, 0.1, 0.065 * t.length, v + 0.004, '#26345a'); };
/** Cortina de tiras colgada delante de la puerta. */
function cortina(m: Malla, P: Plano, s0: number, s1: number, h0: number, h1: number, cs: string[]) {
  const n = Math.round((s1 - s0) / 0.045); m.con(MAT.tela, () => { for (let k = 0; k < n; k++) { const a = s0 + ((s1 - s0) * k) / n, b = s0 + ((s1 - s0) * (k + 1)) / n, u = -0.05 + (k % 2 ? 0.012 : 0), w = -0.05 + (k % 2 ? 0 : 0.012); m.quad(P.en(a, h0 + azar(k) * 0.03, u), P.en(b, h0 + azar(k) * 0.03, w), P.en(b, h1, w), P.en(a, h1, u), matiz(cs[k % cs.length], azar(k * 3.3), 0.06), P.n); } });
}
/** Reja clara en cajón, con nudos dorados en una barra sí y otra no. */
function rejaClara(m: Malla, P: Plano, s0: number, s1: number, h0: number, h1: number, v: number, n: number, nudos: boolean) {
  const c = '#dcdbd4', w = 0.018;
  m.con(MAT.metal, () => {
    for (const h of [h0, h1 - w]) { P.caja(m, s0, s1, h, h + w, v - w, v, c); for (const s of [s0, s1 - w]) P.caja(m, s, s + w, h, h + w, 0, v - w, c); }
    for (const s of [s0, s1 - w]) P.caja(m, s, s + w, h0, h1, v - w, v, c);
    for (let k = 1; k < n; k++) { const s = s0 + ((s1 - s0) * k) / n; tubo(m, [P.en(s, h0 + 0.01, v - 0.009), P.en(s, h1 - 0.01, v - 0.009)], 0.007, c, 5); if (nudos && k % 2 === 0) { const h = (h0 + h1) / 2; P.caja(m, s - 0.013, s + 0.013, h - 0.045, h + 0.045, v - 0.022, v + 0.004, '#b8923c', 0.006); } }
    if (!nudos) P.caja(m, s0, s1, (h0 + h1) / 2, (h0 + h1) / 2 + 0.014, v - w, v, c);
  });
}
/** Puerta de madera con cristal enrejado y visillo blanco recogido a la derecha. */
function puertaVisillo(m: Malla, P: Plano, a: number, b: number, h0: number, h1: number) {
  const C = '#7d5230', O = '#5e3b22', v = -0.17, t = h0 + (h1 - h0) * 0.41;
  m.con(MAT.madera, () => {
    P.caja(m, a, a + 0.1, h0, h1, -0.235, -0.1, O, 0.008); P.caja(m, b - 0.1, b, h0, h1, -0.235, -0.1, O, 0.008); P.caja(m, a + 0.1, b - 0.1, h1 - 0.09, h1, -0.235, -0.1, O, 0.008);
    P.caja(m, a + 0.1, b - 0.1, h0 + 0.01, t, -0.235, v, C, 0.006); P.caja(m, a + 0.1, b - 0.1, t, t + 0.07, -0.235, v + 0.025, O, 0.006);
    for (const s of [a + 0.1, b - 0.18]) P.caja(m, s, s + 0.08, t + 0.07, h1 - 0.09, -0.235, v, C, 0.006); P.caja(m, a + 0.18, b - 0.18, h1 - 0.17, h1 - 0.09, -0.235, v, C, 0.006);
    const c = (a + b) / 2; for (const [q, r] of [[a + 0.15, c - 0.03], [c + 0.03, b - 0.15]]) P.caja(m, q, r, h0 + 0.12, t - 0.07, v, v + 0.012, '#a87a48', 0.006);
  });
  const g0 = a + 0.18, g1 = b - 0.18, k0 = t + 0.07, k1 = h1 - 0.17;
  m.con(MAT.vidrio, () => P.rect(m, g0, g1, k0, k1, -0.19, '#5a6066'));
  m.con(MAT.metal, () => { for (let k = 1; k < 5; k++) { const s = g0 + ((g1 - g0) * k) / 5; tubo(m, [P.en(s, k0, -0.16), P.en(s, k1, -0.16)], 0.007, HIERRO, 5); } for (const f of [0.12, 0.5, 0.88]) { const h = k0 + (k1 - k0) * f; P.caja(m, g0, g1, h, h + 0.012, -0.168, -0.152, HIERRO); } });
  // Visillo: cuelga recto por la derecha, se recoge a media altura y vuelve a abrirse abajo.
  const perfil: [number, number][] = [[1, 0.52], [0.86, 0.46], [0.72, 0.36], [0.6, 0.22], [0.52, 0.12], [0.44, 0.14], [0.28, 0.2], [0.12, 0.24], [0.04, 0.24]], n = 12, H = h1 - h0;
  m.con(MAT.tela, () => { for (let i = 0; i + 1 < perfil.length; i++) for (let k = 0; k < n; k++) { const q = (j: number, f: number): V3 => { const [h, w] = perfil[j]; return P.en(b - 0.03 - w * (1 - f / n), h0 + H * h - 0.03, -0.065 + (f % 2 ? 0.014 : -0.006)); }; m.quad(q(i + 1, k), q(i + 1, k + 1), q(i, k + 1), q(i, k), k % 2 ? '#efeeea' : '#dcdad3', P.n); } });
}
/** Marco de piedras desiguales alrededor de un hueco. */
function marcoPiedra(m: Malla, P: Plano, fuera: [number, number, number, number], hueco: [number, number, number, number], abajo: boolean, sem: number) {
  const [A, B, C, D] = fuera, [a, b, c, d] = hueco, T = ['#a08a6c', '#8f7a60', '#b09a7c', '#97866f'];
  const pieza = (s0: number, s1: number, h0: number, h1: number, k: number) => { const r = (i: number) => (azar(sem * 13 + k * 5.7 + i) - 0.5) * 0.05; m.con(MAT.piedra, () => P.caja(m, s0 + 0.008, s1 - 0.008, h0 + 0.008, h1 - 0.008, 0, 0.045 + r(1) * 0.3, matiz(T[Math.floor(azar(sem + k * 3.1) * 4)], azar(sem + k), 0.1), 0.014)); };
  let k = 0;
  for (const [x0, x1, izq] of [[A, a, 1], [b, B, 0]]) { let h = abajo ? C : c; while (h < d - 0.05) { const t = Math.min(d, h + 0.2 + 0.2 * azar(sem + k * 9.1)), o = azar(sem * 3 + k * 2.3) * 0.12; pieza(izq ? x0 + o : x0, izq ? x1 : x1 - o, h, t, k++); h = t; } }
  for (const [h0, h1, si] of [[d, D, 1], [C, c, abajo ? 1 : 0]]) if (si) { let s = A + 0.05; while (s < B - 0.1) { const t = Math.min(B - 0.05, s + 0.24 + 0.3 * azar(sem + k * 4.7)); pieza(s, t, h0, h1, k++); s = t; } }
}
/** Tapa de registro en el suelo; `ang` sigue la fachada. */
function tapa(m: Malla, y: Suelo, x: number, z: number, w: number, l: number, ang: number, c = '#5c4b40') {
  const u = Math.cos(ang), v = Math.sin(ang), q = (a: number, b: number, h: number): V3 => { const X = x + u * a - v * b, Z = z + v * a + u * b; return [X, y(X, Z) + h, Z]; };
  m.con(MAT.metal, () => { for (const [e, h, t] of [[0, 0.007, '#8b8578'], [0.03, 0.011, c]] as [number, number, string][]) m.quad(q(-w / 2 + e, -l / 2 + e, h), q(w / 2 - e, -l / 2 + e, h), q(w / 2 - e, l / 2 - e, h), q(-w / 2 + e, l / 2 - e, h), t, ARRIBA); });
}
function redonda(m: Malla, y: Suelo, x: number, z: number, r: number) {
  m.con(MAT.metal, () => { for (const [R, h, c] of [[r, 0.007, '#77716a'], [r * 0.88, 0.011, '#4a443f']] as [number, number, string][]) for (let k = 0; k < 20; k++) { const p = (t: number): V3 => { const a = (t / 20) * 6.28319, X = x + Math.cos(a) * R, Z = z + Math.sin(a) * R; return [X, y(X, Z) + h, Z]; }; m.tri([x, y(x, z) + h, z], p(k), p(k + 1), c, ARRIBA); } });
}

/** Acera del lado este: tapas, alcorque del árbol fino y rejilla de la calzada, situados desde dos cámaras. */
function aceraEste(d: Datos, m: Malla) {
  const y: Suelo = (x, z) => alturaTerreno(d, x, z) + 0.23, cal: Suelo = (x, z) => alturaTerreno(d, x, z) + 0.1;
  tapa(m, y, 4.2, -9.4, 0.45, 0.4, 1.63); tapa(m, y, 4.2, -8.9, 0.45, 0.4, 1.63); redonda(m, y, 3.75, -9.55, 0.13); tapa(m, y, 3.45, -0.96, 0.4, 0.4, 1.63); tapa(m, y, 3.45, -0.5, 0.4, 0.4, 1.63); tapa(m, y, 3.4, 3.1, 0.5, 0.45, -0.09);
  const X = 3.2, Z = -4.35, q = (a: number, b: number, h: number): V3 => [X + a, y(X + a, Z + b) + h, Z + b];
  m.con(MAT.tierra, () => m.quad(q(-0.4, -0.4, 0.008), q(0.4, -0.4, 0.008), q(0.4, 0.4, 0.008), q(-0.4, 0.4, 0.008), '#7d6a52', ARRIBA));
  m.con(MAT.metal, () => { for (const [a0, a1, b0, b1] of [[-0.43, 0.43, -0.43, -0.4], [-0.43, 0.43, 0.4, 0.43], [-0.43, -0.4, -0.4, 0.4], [0.4, 0.43, -0.4, 0.4]]) m.quad(q(a0, b0, 0.012), q(a1, b0, 0.012), q(a1, b1, 0.012), q(a0, b1, 0.012), '#6f6860', ARRIBA); });
  tapa(m, cal, 0.65, -6.8, 0.5, 0.5, 0, '#8c867b'); m.con(MAT.liso, () => { for (let k = 0; k < 5; k++) { const x = 0.48 + k * 0.085, z = -6.8; m.quad([x - 0.018, cal(x, z) + 0.014, z - 0.18], [x + 0.018, cal(x, z) + 0.014, z - 0.18], [x + 0.018, cal(x, z) + 0.014, z + 0.18], [x - 0.018, cal(x, z) + 0.014, z + 0.18], '#1c1a18', ARRIBA); } });
}

function aceraNorte(d: Datos, m: Malla, anotadas: Pegada[]) {
  const y: Suelo = (x, z) => alturaTerreno(d, x, z) + ALZA, plana = ACERA_NORTE.flat();
  m.giro = 0.27; m.con(MAT.baldosa, () => pavimento(m, ACERA_NORTE, y, CREMA)); m.giro = 0;
  bordillo(m, BORDE_N, y, 0.16, -1, 0.13);
  const xs = ACERA_NORTE.map((p) => p[0]), zs = ACERA_NORTE.map((p) => p[1]);
  registrarSuelo(d, { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), dentro: (x, z) => dentro(x, z, plana), y });
  // Las puertas se apoyan en la acera: se anota al pie de cada fachada, como hace urbano.ts.
  for (const [a, b] of [F620, F619, F621, AYTO, F616, F615, F614, F613]) { const P = new Plano(a, b, 0), n = Math.max(1, Math.round(P.L / 1.2)); for (let k = 0; k < n; k++) { const s = ((k + 0.5) * P.L) / n, [x, , z] = P.en(s, 0, 0); let w = 0.2; while (w < 3) { const [i, , j] = P.en(s, 0, w + 0.05); if (!dentro(i, j, plana)) break; w += 0.05; } const [i, , j] = P.en(s, 0, w); anotadas.push({ x, z, nx: P.n[0], nz: P.n[2], ancho: w, y: y(i, j), alza: ALZA, calle: 'Plaza de España' }); } }
  // Alcorques de los dos troncos viejos: marco y tierra.
  for (const [x, z, g] of [[-20.76, -28.93, -0.21], [-14.4, -29.05, 0.27]]) { const u = Math.cos(g), v = Math.sin(g), q = (a: number, b: number, h: number): V3 => { const X = x + u * a - v * b, Z = z + v * a + u * b; return [X, y(X, Z) + h, Z]; };
    m.con(MAT.tierra, () => m.quad(q(-0.44, -0.44, 0.008), q(0.44, -0.44, 0.008), q(0.44, 0.44, 0.008), q(-0.44, 0.44, 0.008), '#7d6a52', ARRIBA));
    m.con(MAT.hormigon, () => { for (const [a0, a1, b0, b1] of [[-0.5, 0.5, -0.5, -0.43], [-0.5, 0.5, 0.43, 0.5], [-0.5, -0.43, -0.43, 0.43], [0.43, 0.5, -0.43, 0.43]]) m.quad(q(a0, b0, 0.014), q(a1, b0, 0.014), q(a1, b1, 0.014), q(a0, b1, 0.014), '#8d8576', ARRIBA); }); }
  tapa(m, y, -24.1, -26.75, 0.4, 0.6, 1.24); tapa(m, y, -23.35, -26.3, 0.4, 0.6, 1.24); redonda(m, y, -22.6, -26.45, 0.3);
  tapa(m, y, -22.1, -32.1, 0.4, 0.4, 1.28); tapa(m, y, -21.85, -32.9, 0.4, 0.4, 1.28); tapa(m, y, -18.2, -33.55, 0.5, 0.5, 0.27);
  tapa(m, y, -8, -31.75, 0.4, 0.4, 0.3); tapa(m, y, -7.3, -31.55, 0.4, 0.4, 0.3); tapa(m, y, 0.05, -29.2, 0.5, 0.4, 0.26); tapa(m, y, 1.95, -28.6, 0.4, 0.4, 0.26);
}

function casasNorte(d: Datos, m: Malla) {
  const a = ALZA;
  { const P = nuevo(d, F620, a); // ladrillo, número 23
    cable(m, P, [[0.02, 2.75], [2, 2.72], [P.L, 2.65]], 3); registro(m, P, 0.28, 0.54, 3.05, 3.4, 0.13, GRIS); registro(m, P, 0.7, 0.88, 3.05, 3.3, 0.1, GRIS); registro(m, P, 4.57, 4.82, 2.8, 3.1, 0.1, GRIS);
    caja(m, P, 4.03, 4.15, 1.6, 1.9, 0.09, HIERRO); registro(m, P, 4.63, 4.91, 1.6, 1.85, 0.04, '#a9a49a'); gas(m, P, 2.07, 2.45, 0.4, 0.7);
    m.con(MAT.hormigon, () => { for (const [s0, s1, h] of [[0.86, 2.26, 2.27], [3.16, 4.14, 2.27], [1.9, 3.07, 4.93]]) P.caja(m, s0, s1, h, h + 0.09, 0, 0.09, '#dfd5bd', 0.012); }); }
  { const P = nuevo(d, F619, a); // casa vieja encalada
    cable(m, P, [[0, 2.65], [P.L, 2.6]], 3); gas(m, P, 2.87, 3.24, 0.5, 0.7);
    m.con(MAT.metal, () => { for (const s of [1.55, 3.58]) tubo(m, [P.en(s, 5.4, 0.01), P.en(s, 5.65, 0.42)], 0.012, '#3f7a58', 5); for (const v of [0.16, 0.28, 0.4]) tubo(m, [P.en(1.55, 5.42 + v * 0.56, v), P.en(3.58, 5.42 + v * 0.56, v)], 0.004, '#c9c9c4', 4); });
    for (const [s, h, x, z, k] of [[0.35, 2.05, 0.3, 0.42, 1], [2.5, 1.6, 0.55, 0.3, 2], [3.3, 3.4, 0.45, 0.5, 3], [1.7, 4.6, 0.4, 0.3, 4], [0.4, 1.15, 0.3, 0.16, 5]]) desconchado(m, P, s, h, x, z, k % 2 ? '#d3c7ae' : '#cbbd9f', k); }
  { const P = nuevo(d, F621, a); // cochera
    gas(m, P, 2.34, 2.74, 0.55, 0.85, '#cfbcb2'); m.con(MAT.metal, () => { tubo(m, [P.en(7.18, 0.05, 0.06), P.en(7.18, 3.35, 0.06)], 0.045, '#cfc6b8', 8); }); caja(m, P, 5.33, 6.09, 1.88, 1.92, 0.03, '#c9ccc9', MAT.metal, -0.1); }
  { const P = nuevo(d, AYTO, a); // papelera junto a la segunda reja y placa sobre la puerta derecha
    caja(m, P, 4.78, 5.06, 3.1, 3.2, 0.03, '#d8d5cc');
    m.con(MAT.metal, () => { for (const s of [6.24, 6.66]) P.caja(m, s - 0.018, s + 0.018, 0, 0.92, 0.18, 0.215, '#6f7376'); P.caja(m, 6.27, 6.63, 0.36, 0.84, 0.07, 0.33, '#7d8184', 0.02); P.caja(m, 6.25, 6.65, 0.84, 0.87, 0.05, 0.35, '#63676a', 0.008); P.rect(m, 6.3, 6.6, 0.76, 0.8, 0.332, '#3b3e40'); }); }
  { const P = nuevo(d, F616, a); cable(m, P, [[0, 2.6], [P.L, 2.56]], 3); registro(m, P, 0.68, 0.99, 1.55, 1.9, 0.05, '#c2beb4'); }
  { const P = nuevo(d, F615, a); cable(m, P, [[0, 2.56], [P.L, 2.52]], 3); numero(m, P, 0.8, 2.42, '3', 0.045); rejaClara(m, P, 1.96, 3.34, 0.95, 2.45, 0.16, 11, true); caja(m, P, 2.0, 3.3, 0.9, 0.95, 0.12, '#a5583f', MAT.barro); }
  { const P = nuevo(d, F614, a); // número 4
    cable(m, P, [[0, 2.55], [P.L, 2.55]], 2); numero(m, P, 2.95, 2.32, '4'); rejaClara(m, P, 0.36, 1.64, 0.76, 2.09, 0.1, 9, false); caja(m, P, 0.34, 1.66, 0.71, 0.76, 0.07, BLANCO, MAT.piedra); gas(m, P, 1.62, 2.02, 0.5, 0.85, '#e2e0da');
    registro(m, P, 1.75, 2.1, 1.2, 1.7, 0.1, '#eceae4'); m.con(MAT.plastico, () => P.rect(m, 1.82, 2.03, 1.56, 1.59, 0.104, '#2a2a2a'));
    registro(m, P, 3.5, 3.78, 1.35, 1.9, 0.09, '#eceae4'); m.con(MAT.plastico, () => m.tri(P.en(3.58, 1.62, 0.095), P.en(3.7, 1.62, 0.095), P.en(3.64, 1.73, 0.095), '#e0b32a', P.n));
    registro(m, P, 0.05, 0.33, 3.1, 3.35, 0.08, '#6d2420'); registro(m, P, 3.45, 3.78, 2.62, 3.1, 0.08, '#6d2420'); m.con(MAT.metal, () => tubo(m, [P.en(0.03, 0.1, 0.05), P.en(0.03, 7.1, 0.05)], 0.04, '#3a2f2c', 8)); }
  { const P = nuevo(d, F613, a); // amarilla con marcos de piedra
    m.con(MAT.enfoscado, () => P.caja(m, 0.02, 3.48, 2.5, 2.8, 0, 0.03, '#e6d6b0', 0.008));
    marcoPiedra(m, P, [0.62, 2.85, 3.3, 5.1], [0.95, 2.42, 3.45, 4.9], false, 1); marcoPiedra(m, P, [0.39, 2.21, 0.85, 2.4], [0.63, 1.9, 1.0, 2.15], true, 2); marcoPiedra(m, P, [2.3, 3.48, 0.05, 2.42], [2.52, 3.38, 0.05, 2.15], false, 3);
    cortina(m, P, 2.54, 3.36, 0.1, 2.12, ['#ddd5c2', '#cfc5ae']); caja(m, P, 3.0, 3.46, 3.0, 3.35, 0.02, '#e8e6df'); m.con(MAT.plastico, () => { for (const [x0, x1, h0, h1] of [[3.02, 3.44, 3.02, 3.032], [3.02, 3.44, 3.318, 3.33]]) P.rect(m, x0, x1, h0, h1, 0.022, '#35508a'); });
    caja(m, P, 2.86, 3.02, 2.2, 2.36, 0.075, BLANCO); } // azulejo del número, sin leer
}

function casasLado(d: Datos, m: Malla, faroles: Farol[]) {
  { const P = nuevo(d, [[-23.3, -11.3], [-21.2, -21.2]], 0.225); // casa amarilla junto a la iglesia
    for (const s of [1.9, 7.95]) m.con(MAT.enfoscado, () => { P.caja(m, s - 0.78, s + 0.78, 5.28, 5.4, 0, 0.06, '#efe7cf', 0.01); P.caja(m, s - 0.86, s + 0.86, 5.4, 5.47, 0, 0.13, '#efe7cf', 0.015); P.caja(m, s - 0.92, s + 0.92, 5.47, 5.56, 0, 0.19, '#f3ecd8', 0.02); });
    caja(m, P, 9.13, 9.56, 2.75, 3, 0.02, BLANCO); texto(m, P, 'PLAZA', 9.345, 2.89, 0.065, 0.2, 0.024, '#26345a'); texto(m, P, 'DE ESPAÑA', 9.345, 2.79, 0.065, 0.34, 0.024, '#26345a');
    cable(m, P, [[0.02, 2.72], [5, 2.66], [9.98, 2.66], [10.06, 4.25]], 2, 0.016); registro(m, P, 2.85, 3.13, 1.45, 1.8, 0.05, GRIS); m.con(MAT.metal, () => tubo(m, [P.en(9.72, 0.05, 0.07), P.en(9.72, 7.3, 0.07)], 0.042, '#9a9a94', 8));
    desconchado(m, P, 8.12, 2.0, 0.16, 0.42, '#c4b28f', 11); desconchado(m, P, 9.12, 1.75, 0.18, 0.4, '#bfab86', 12); desconchado(m, P, 8.6, 1.35, 0.4, 0.17, '#c4b28f', 13); desconchado(m, P, 5.2, 0.55, 0.7, 0.2, '#cdbf9f', 14);
    // Piso alto: la pintura amarilla ha saltado a corros y deja ver el revoco gris (foto de abril de 2026).
    for (const [i, [s, h, x, z]] of [[3.35, 5.1, 0.42, 0.55], [3.1, 3.7, 0.38, 0.6], [5.7, 3.25, 0.75, 0.16], [5.9, 4.5, 0.55, 0.4], [6.6, 5.6, 0.35, 0.5], [3.9, 6.5, 0.5, 0.22], [5.6, 6.7, 0.6, 0.2], [0.75, 5.4, 0.28, 0.6], [0.7, 3.6, 0.22, 0.45], [9.1, 5.6, 0.25, 0.5], [6.8, 3.8, 0.25, 0.45], [4.6, 4.7, 0.4, 0.25], [9.2, 3.8, 0.2, 0.4]].entries()) desconchado(m, P, s, h, x, z, i % 3 ? '#958f7c' : '#a8a088', 60 + i, 0.012 + 0.0003 * i); }
  { const P = nuevo(d, [[-21.2, -21.2], [-27.7, -23]], 0.2); // su costado
    desconchado(m, P, 2.5, 1.6, 0.75, 0.3, '#c6b8a0', 21); desconchado(m, P, 3.45, 1.85, 0.4, 0.42, '#c6b8a0', 23); desconchado(m, P, 2.35, 1.55, 0.35, 0.16, '#b3a48c', 22, 0.015); desconchado(m, P, 4.6, 1.4, 0.15, 0.26, '#aaa08f', 24); /* tamaño, por la foto del Catastro */
    caja(m, P, 5.5, 6.05, 2.95, 3.3, 0.02, BLANCO); cable(m, P, [[0.02, 4.25], [3, 4.25], [6.7, 4.4]], 2, 0.018);
    // Sube por la esquina y cruza la calle La Muela hasta la junta de la casa de ladrillo con la blanca. Extremos y comba medidos desde una cámara en dos vistas.
    for (const s of [0.05, 0.15]) cable(m, P, [[s, 4.25], [s, 5.28]], 1, 0.011);
    const Q = nuevo(d, F620, ALZA), A = P.en(0.12, 5.3, 0.05), B = Q.en(Q.L - 0.03, 4.95, 0.06), arco = (o: number, comba: number) => Array.from({ length: 17 }, (_, k): V3 => { const t = k / 16; return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + o - 4 * comba * t * (1 - t), A[2] + (B[2] - A[2]) * t]; });
    m.con(MAT.plastico, () => { tubo(m, arco(0, 0.34), 0.017, '#1c1b1b', 5); tubo(m, arco(0.035, 0.33), 0.006, '#2a2929', 4); });
    m.con(MAT.metal, () => { tubo(m, [P.en(0.12, 5.3, 0), A], 0.014, HIERRO, 5); tubo(m, [Q.en(Q.L - 0.03, 4.95, 0), B], 0.014, HIERRO, 5); });
    cable(m, Q, [[Q.L - 0.04, 4.93], [Q.L - 0.04, 2.75]], 1, 0.011); }
  { const P = nuevo(d, [[5.7, -11.3], [5.1, -1.9]], 0.23); // ladrillo claro, número 12
    farolCorona(m, m, P, 0.1, 4.35, 0.85, 0.42); caja(m, P, 8.96, 9.28, 1.55, 1.75, 0.015, '#d9d6cc'); }
  { const P = nuevo(d, [[5.1, -1.9], [4.9, 1.4]], 0.23); registro(m, P, 3.02, 3.28, 2.62, 3.02, 0.12, GRIS); }
  { const P = nuevo(d, [[4.9, 1.4], [5.1, 5.2]], 0.23); // casa gris del rincón
    m.con(MAT.hormigon, () => P.caja(m, 0.02, 3.78, 3.08, 3.28, 0, 0.42, '#a5a198', 0.012)); m.con(MAT.barro, () => P.caja(m, 0.02, 3.78, 3.28, 3.32, 0, 0.45, '#96503e', 0.01));
    registro(m, P, 0.26, 0.55, 1.35, 1.7, 0.05, GRIS); registro(m, P, 0.25, 0.52, 2.4, 2.8, 0.12, GRIS); caja(m, P, 1.0, 1.19, 2.22, 2.4, 0.015, BLANCO); puertaVisillo(m, P, 0.725, 1.675, 0.04, 2.2); }
  // ---- farmacia: chaflán y calle, con la misma cota que la cámara desde la que se midió ----
  const ref: P2 = [-4.6, 5.2], C = nuevo(d, [[1.6, 4.8], [-4.6, 5.4]], 0.23, ref), L = nuevo(d, [[-5, 6.1], [-5.7, 16.1]], 0.2, ref);
  texto(m, C, 'FARMACIA', 2.06, 1.3, 0.13, 0.7, 0.045, HIERRO, MAT.metal); m.con(MAT.metal, () => { for (const s of [1.78, 2.34]) C.caja(m, s - 0.006, s + 0.006, 1.34, 1.36, 0, 0.044, HIERRO); });
  caja(m, C, 2.3, 2.62, 1.02, 1.2, 0.03, '#b08d4c', MAT.metal); texto(m, C, '10D', 5.56, 1.32, 0.12, 0.2, 0.012, '#38332e');
  m.con(MAT.metal, () => { tubo(m, [C.en(5.72, 0.02, 0.05), C.en(5.72, 3, 0.05)], 0.028, '#a9a69d', 8); }); cable(m, C, [[0.05, 3.32], [0.56, 3.35], [3.2, 3.55], [4.95, 3.64], [6.2, 3.98]], 2, 0.013); cable(m, C, [[5.72, 3], [5.72, 3.88]], 1, 0.009);
  cable(m, L, [[0.02, 3.98], [0.5, 3.4], [1.2, 3.12], [3.6, 3.02]], 2, 0.013); registro(m, L, 0.75, 1.04, 2.2, 2.6, 0.13, GRIS); gas(m, L, 0.64, 1.01, 0.45, 0.78);
  m.con(MAT.metal, () => { // palomilla con aisladores y foco al final de la fachada
    for (const h of [5.0, 5.3]) L.caja(m, 9.72, 9.76, h, h + 0.04, 0, 0.75, '#6b5f55'); L.caja(m, 9.72, 9.76, 4.8, 5.5, 0.35, 0.39, '#6b5f55'); });
  m.con(MAT.plastico, () => { for (const h of [5.04, 5.34]) for (const v of [0.5, 0.68]) L.caja(m, 9.71, 9.77, h, h + 0.09, v - 0.03, v + 0.03, '#d9d8d2', 0.012); });
  m.con(MAT.metal, () => L.caja(m, 9.55, 9.7, 5.1, 5.24, 0.3, 0.42, HIERRO, 0.02));
  // Esquina: cruz luminosa sobre el canto y farol de forja encima.
  const E = new Plano([-4.7, 5.55], [-5.0, 5.85], C.y), k = 0.7071, gy = C.y, ox = -4.95, oz = 5.62;
  { const q = (u: number, h: number, w: number): V3 => [ox - k * u + k * w, gy + 3.42 + h, oz - k * u - k * w]; // u sale de la esquina, w cruza el grueso
    const bloque = (u0: number, u1: number, h0: number, h1: number, w: number, c: string) => { for (const s of [1, -1]) m.quad(q(u0, h0, w * s), q(u1, h0, w * s), q(u1, h1, w * s), q(u0, h1, w * s), c, [k * s, 0, -k * s]); m.quad(q(u1, h0, -w), q(u1, h0, w), q(u1, h1, w), q(u1, h1, -w), c, [-k, 0, -k]); m.quad(q(u0, h0, -w), q(u0, h0, w), q(u0, h1, w), q(u0, h1, -w), c, [k, 0, k]); for (const [h, s] of [[h1, 1], [h0, -1]]) m.quad(q(u0, h, -w), q(u1, h, -w), q(u1, h, w), q(u0, h, w), c, [0, s, 0]); };
    m.con(MAT.plastico, () => { bloque(0.34, 0.54, 0, 0.62, 0.09, '#e6e8e4'); bloque(0.13, 0.75, 0.21, 0.41, 0.09, '#e6e8e4'); bloque(0.365, 0.515, 0.025, 0.595, 0.094, '#2aa748'); bloque(0.155, 0.725, 0.235, 0.385, 0.094, '#2aa748'); });
    m.con(MAT.metal, () => { for (const h of [0.27, 0.35]) tubo(m, [q(-0.36, h, 0), q(0.14, h, 0)], 0.014, HIERRO, 5); }); }
  farolCorona(m, m, E, E.L / 2, 4.45, 0.4, 0.55);
  // El farol que se colgaba solo en mitad de esta fachada no está en las fotos.
  for (let i = faroles.length - 1; i >= 0; i--) { const { P, s } = faroles[i], x = P.x + P.ux * s, z = P.z + P.uz * s; if (Math.abs(x + 5.35) < 0.9 && z > 5.9 && z < 16.2) faroles.splice(i, 1); }
}

/** Murete del palacio: enfoscado de tierra con la coronación ennegrecida y tres pilastras; por la calle, mampostería y bolos al pie. El escalón cae en la pilastra norte. */
function murete(d: Datos, m: Malla) {
  const G = 0.2, TIERRA = '#a88a64', NEGRO = '#655c4d', y: Suelo = (x, z) => alturaTerreno(d, x, z);
  // Misma coronación que tapias.ts: puntos cada 2,5 m como mucho y dos pasadas de suavizado.
  const cumbre = (l: P2[], alto: number) => { const o: P2[] = [l[0]]; for (let k = 0; k + 1 < l.length; k++) { const [a, b] = [l[k], l[k + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.5)); for (let i = 1; i <= n; i++) o.push([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]); }
    let c = o.map((p) => y(...p) + alto); for (let v = 0; v < 2; v++) c = c.map((h, k) => (k && k + 1 < c.length ? (c[k - 1] + 2 * h + c[k + 1]) / 4 : h)); return o.map((p, k): [P2, number] => [p, c[k]]); };
  const norte = cumbre([[-13.4, 9.3], [-13.1, 12.4]], 1), sur = cumbre([[-13.1, 12.4], [-12.2, 16.2], [-11.78, 18.75]], 1.2);
  for (const [t, enf] of [[norte, 0.56], [sur, 0.68]] as [[P2, number][], number][]) for (let k = 0; k + 1 < t.length; k++) {
    const [[a, ha], [b, hb]] = [t[k], t[k + 1]], P = new Plano(b, a, 0), top = (s: number) => hb + ((ha - hb) * s) / P.L, N = Math.max(2, Math.round(P.L / 0.22)), corte = (i: number, j: number) => (azar(j * 5.3 + (P.a[0] + (P.u[0] * P.L * i) / N) * 7.1) - 0.5);
    m.con(MAT.hormigon, () => m.quad(P.en(0, hb + 0.004, G), P.en(P.L, ha + 0.004, G), P.en(P.L, ha + 0.004, -G), P.en(0, hb + 0.004, -G), NEGRO, ARRIBA));
    for (let i = 0; i < N; i++) { const s0 = (P.L * i) / N, s1 = (P.L * (i + 1)) / N, g = (s: number) => { const e = P.en(s, 0, G); return y(e[0], e[2]) - 0.25; };
      for (const lado of [1, -1]) m.con(MAT.enfoscado, () => { const v = lado * (G + 0.006), w: V3 = [P.n[0] * lado, 0, P.n[2] * lado], u = (i_: number) => 0.1 + 0.09 * corte(i_, lado + 3); m.quad(P.en(s0, top(s0) - u(i), v), P.en(s1, top(s1) - u(i + 1), v), P.en(s1, top(s1) + 0.004, v), P.en(s0, top(s0) + 0.004, v), NEGRO, w); });
      const l0 = top(s0) - enf + 0.09 * corte(i, 1), l1 = top(s1) - enf + 0.09 * corte(i + 1, 1), V = G + 0.035;
      P.con(m, 2, () => m.quad(P.en(s0, g(s0), V), P.en(s1, g(s1), V), P.en(s1, l1, V), P.en(s0, l0, V), '#82735b', P.n));
      m.con(MAT.piedra, () => m.quad(P.en(s0, l0, V), P.en(s1, l1, V), P.en(s1, l1 + 0.03, G), P.en(s0, l0 + 0.03, G), '#7d6e57', [P.n[0], 1, P.n[2]])); }
    // Bolos sueltos en la tierra, solo cerca del extremo sur.
    if (t === sur && k === t.length - 2) m.con(MAT.piedra, () => { for (let i = 0; i < 16; i++) { const s = 0.3 + 1.4 * azar(i * 3.7), e = P.en(s, top(s) - enf + 0.05 + 0.13 * azar(i * 9.1), G - 0.018); bola(m, e[0], e[1], e[2], 0.026 + 0.016 * azar(i * 1.9), ['#7f7460', '#8d816b', '#746955'][i % 3]); } });
  }
  const pilastra = (t: [P2, number][], k: number, s: number, enf: number) => { const [[a, ha], [b, hb]] = [t[k], t[k + 1]], P = new Plano(b, a, 0), h = hb + ((ha - hb) * s) / P.L; m.con(MAT.enfoscado, () => { P.caja(m, s - 0.17, s + 0.17, h - enf - 0.03, h + 0.006, 0, G + 0.07, TIERRA, 0.02); P.rect(m, s - 0.15, s + 0.15, h - 0.12, h - 0.012, G + 0.073, NEGRO); }); m.con(MAT.hormigon, () => m.quad(P.en(s - 0.17, h + 0.01, G + 0.05), P.en(s + 0.17, h + 0.01, G + 0.05), P.en(s + 0.17, h + 0.01, 0), P.en(s - 0.17, h + 0.01, 0), NEGRO, ARRIBA)); };
  const L = (t: [P2, number][], k: number) => Math.hypot(t[k][0][0] - t[k + 1][0][0], t[k][0][1] - t[k + 1][0][1]);
  pilastra(sur, 0, L(sur, 0) - 0.17, 0.68); pilastra(sur, sur.length - 3, 0.3, 0.68); pilastra(sur, sur.length - 2, 0.2, 0.68);
}

/** Buzón de la iglesia, papeles del palacio, acera de árido lavado y cintas de adoquín de la explanada y de la calle. */
function palacioYCalle(d: Datos, m: Malla) {
  { const P = nuevo(d, [[-26.7, 4.2], [-23.3, -11.3]], 0.225, [-23, -10.5]); caja(m, P, 14.58, 15.04, 1.15, 1.45, 0.14, '#3a3a38', MAT.metal); m.con(MAT.metal, () => P.rect(m, 14.64, 14.98, 1.36, 1.385, 0.143, '#0f0f0f')); }
  { const S: P2 = [-24, 37.2], N: P2 = [-29.1, 3.95], P = new Plano(S, N, alturaTerreno(d, -25.3, 12)), D = (s: number) => P.L - s; caja(m, P, D(5.8), D(5.5), 2, 2.3, 0.02, '#dcd9d0'); caja(m, P, D(20.45), D(19.85), 1.45, 1.75, 0.02, '#cfcabd'); }
  const y: Suelo = (x, z) => { const f = firmeEn(x, z); return alturaTerreno(d, x, z) + (f ? COTA_FIRME + (f.alto ?? 0) + 0.014 : 0.114); };
  // Entre el bordillo y la fachada, árido lavado casi enrasado (sin escalón: así apoyan los peldaños de las dos puertas).
  const cinta = (a: P2, b: P2, w: number, c: string, mat: number, paso = 0.5) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / paso)), nx = (-(b[1] - a[1]) / L) * w / 2, nz = ((b[0] - a[0]) / L) * w / 2; m.giro = Math.atan2(b[1] - a[1], b[0] - a[0]);
    m.con(mat, () => { for (let k = 0; k < n; k++) { const q = (t: number, s: number): V3 => { const x = a[0] + (b[0] - a[0]) * t + nx * s, z = a[1] + (b[1] - a[1]) * t + nz * s; return [x, y(x, z), z]; }; m.quad(q(k / n, 1), q((k + 1) / n, 1), q((k + 1) / n, -1), q(k / n, -1), matiz(c, azar(a[0] + k * 3.7), 0.05), ARRIBA); } }); m.giro = 0; };
  const linea = (l: P2[], w: number, c: string, mat: number) => { for (let k = 0; k + 1 < l.length; k++) cinta(l[k], l[k + 1], w, c, mat); };
  linea([[-21.55, 5.4], [-21.8, 7.5], [-22.3, 11.4], [-23.1, 16.8], [-23.95, 22.2]], 0.14, '#8f897c', MAT.hormigon);
  linea([[-16.5, 6.9], [-16.7, 11.6], [-17.15, 24]], 0.3, '#a07f70', MAT.adoquin); linea([[-19.8, 6.9], [-20.5, 10.9], [-22, 21.4]], 0.3, '#a07f70', MAT.adoquin);
  linea([[-16.4, 6.75], [-21.55, 7.05]], 0.3, '#a07f70', MAT.adoquin); linea([[-13.6, 13.5], [-22.5, 13.8]], 0.3, '#a07f70', MAT.adoquin);
  linea([[-10.6, 4.3], [-9.5, 10.2], [-8.6, 15], [-8.4, 23.8]], 0.3, '#a07f70', MAT.adoquin); linea([[-6.1, 5.7], [-12.9, 6.25]], 0.3, '#a07f70', MAT.adoquin);
}

export function mallaPlazaDetalle(d: Datos, m: Malla, anotadas: Pegada[], faroles: Farol[]) {
  if (d.origen.lat !== 41.2551) return;
  aceraNorte(d, m, anotadas); aceraEste(d, m); casasNorte(d, m); casasLado(d, m, faroles); palacioYCalle(d, m); murete(d, m);
}
