/** Fachadas rehechas hueco a hueco con medidas tomadas de Street View (enero de 2025).
 *  Todo va en metros desde el extremo izquierdo visto desde la calle, y sobre la acera. */
import { DETALLES_ARTAL } from './artal';
import { DETALLES_BELCHITE } from '../belchite';
import { DETALLES_CARRETERA2 } from '../carretera2';
import { DETALLES_CARRETERA26C } from '../carretera26c';
import { Color } from 'three';
import { barra, caja_, lamas, placa, puertaR, reja, ventanaR, type Hueco } from '../carpinteria';
import { MAT, type Malla } from '../malla';
import type { Pared } from '../pared';
import { artal39, artal44, artal47, artal52, artal56, muroArtal52, estructura22, naveCurva, naveUnAgua } from './fuera';
import { amarilla, amarillaLado, artal44alta } from './fotos';
import { carniceria, cobertizoFrente, cobertizoOeste, fueros15, fueros4, fueros9, hastialLadrillo, muela34, muela8, nave24, parra, travesia, portonMorado } from './fueros';

type P2 = [number, number];
type Ctx = { mm: Malla; cortes: Hueco[]; ale: number; pared: Color; paredAlta: Color; yAlta: number; pisa?: (P: Pared, h: Hueco) => void };
const HIERRO = '#26262a', OXIDO = '#4a3228', CABLE = '#26262a', BARRO = '#a65f42';

export class Kit {
  g: number; mm: Malla;
  constructor(public m: Malla, public P: Pared, public c: Ctx, g: number, public off: number) { this.g = g; this.mm = c.mm; }
  s(x: number) { return this.P.L - (x - this.off); }
  hueco(l: number, r: number, y0: number, y1: number): Hueco {
    const h = { a: Math.max(0.03, this.s(r)), b: Math.min(this.P.L - 0.03, this.s(l)), y0: this.g + y0, y1: this.g + y1 };
    if (y0 < 0.45) this.c.pisa?.(this.P, h); // puertas y ventanucos de sótano: que no los tape la acera
    this.c.cortes.push(h); return h;
  }
  caja(l: number, r: number, y0: number, y1: number, d0: number, d1: number, c: string, mat: number = MAT.enfoscado, m = this.m) {
    m.con(mat, () => this.P.caja(m, this.s(r), this.s(l), this.g + y0, this.g + y1, d0, d1, c));
  }
  /** Paño con aparejo (2 mampostería, 4 ladrillo, 6 lajas) pegado al muro. */
  aparejo(l: number, r: number, y0: number, y1: number, tipo: number, c: string, d = 0.02) {
    const { mm, P } = this;
    mm.marco = { ox: P.x, oz: P.z, ux: P.ux, uz: P.uz, tipo, L: P.L, g: this.g };
    P.plano(mm, this.s(r), this.s(l), this.g + y0, this.g + y1, d, c);
    mm.marco = null;
  }
  trazo(q: P2[], d: number, w: number, c: string, mat: number = MAT.metal) {
    const { m, P, g } = this;
    m.con(mat, () => { for (let i = 0; i + 1 < q.length; i++) {
      const [x0, y0] = q[i], [x1, y1] = q[i + 1], l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (-(y1 - y0) / l) * w / 2, ny = ((x1 - x0) / l) * w / 2;
      const e = (x: number, y: number) => P.en(this.s(x), g + y, d);
      m.quad(e(x0 - nx, y0 - ny), e(x1 - nx, y1 - ny), e(x1 + nx, y1 + ny), e(x0 + nx, y0 + ny), c, [P.nx, 0, P.nz]);
    } });
  }
  mancha(q: P2[], d: number, c: string, mat: number = MAT.plastico) {
    const { m, P, g } = this, e = ([x, y]: P2) => P.en(this.s(x), g + y, d);
    m.con(mat, () => { for (let i = 1; i + 1 < q.length; i++) m.tri(e(q[0]), e(q[i]), e(q[i + 1]), c, [P.nx, 0, P.nz]); });
  }
  aro(x: number, y: number, r: number, d: number, w: number, c: string, n = 10) {
    this.trazo(Array.from({ length: n + 1 }, (_, i): P2 => [x + Math.cos((i * 2 * Math.PI) / n) * r, y + Math.sin((i * 2 * Math.PI) / n) * r]), d, w, c);
  }
  pared(y: number) { return this.g + y > this.c.yAlta ? this.c.paredAlta : this.c.pared; }
  ventana(l: number, r: number, y0: number, y1: number, o: { reja?: string; persiana?: string; baja?: number; carp?: string; jamba?: string; alfeizar?: string; prof?: number; metal?: boolean } = {}) {
    const h = this.hueco(l, r, y0, y1);
    ventanaR(this.mm, this.m, this.P, h, { persiana: o.persiana ? o.baja ?? 0.99 : 0, colorPersiana: o.persiana, alfeizar: o.alfeizar, carp: o.carp ?? '#5a4636', pared: o.jamba ? new Color(o.jamba) : this.pared(y0), prof: o.prof ?? 0.26, sem: l * 7 + y0, metal: o.metal });
    if (o.reja) reja(this.m, this.P, h.a, h.b, h.y0, h.y1, 0.05, o.reja);
    return h;
  }
  puerta(l: number, r: number, y1: number, tipo: number, c: string, cortina?: string, jamba?: string, y0 = 0.05) {
    const h = this.hueco(l, r, y0, y1);
    puertaR(this.mm, this.m, this.P, h, cortina ? 3 : tipo, new Color(c), jamba ? new Color(jamba) : this.pared(1), l * 5, cortina);
    return h;
  }
  /** Barandilla: `vuelo` 0 la deja a ras del hueco. */
  baranda(l: number, r: number, y: number, vuelo: number, o: { losa?: string; c?: string; alto?: number; paso?: number; ornada?: boolean; panza?: boolean } = {}) {
    const { m, P, g } = this, c = o.c ?? HIERRO, H = o.alto ?? 0.95, d = vuelo ? vuelo - 0.04 : 0.05, a = this.s(r), b = this.s(l), Y = g + y;
    if (o.losa) { this.caja(l - 0.04, r + 0.04, y - 0.1, y, 0, vuelo + 0.02, o.losa, MAT.piedra, this.mm); this.caja(l + 0.06, r - 0.06, y - 0.15, y - 0.1, 0, vuelo - 0.1, o.losa, MAT.piedra); }
    const lados = vuelo ? [a, b - 0.025] : [];
    m.con(MAT.metal, () => {
      for (const [yy, e] of [[0.07, 0.02], [H - 0.03, 0.035]] as const) {
        P.caja(m, a, b, Y + yy, Y + yy + e, d - 0.02, d + 0.02, c);
        for (const s of lados) P.caja(m, s, s + 0.025, Y + yy, Y + yy + e, 0, d, c);
      }
      const n = Math.max(3, Math.round((b - a) / (o.paso ?? 0.115))), p = (b - a - 0.02) / n;
      // La panza sale hacia la calle a un tercio de la altura y vuelve arriba.
      const perfil = [[0.03, 0], [0.12, 0.13], [0.26, 0.19], [0.42, 0.15], [0.62, 0.05], [H, 0]];
      const varilla = (e: (t: number, y: number) => [number, number, number], w: [number, number, number], q: number) => {
        for (let k = 0; k + 1 < perfil.length; k++) {
          const [y0, t0] = perfil[k], [y1, t1] = perfil[k + 1], A = e(t0, y0), B = e(t1, y1), W = w.map((v) => v * q) as [number, number, number];
          const mas = (u: number[], z: number): [number, number, number] => [u[0] + W[0] * z, u[1], u[2] + W[2] * z];
          m.quad(mas(A, -1), mas(A, 1), mas(B, 1), mas(B, -1), c, [P.nx, 0, P.nz]);
        }
      };
      for (let i = 0; i <= n; i++) {
        const s = a + 0.01 + i * p;
        if (o.panza) varilla((t, yy) => P.en(s, Y + yy, d + t), [P.ux, 0, P.uz], 0.01);
        else barra(m, P, s, Y, Y + H, d, i === 0 || i === n ? 0.012 : 0.0065, c);
      }
      for (const [s, sg] of lados.map((s, i) => [s + 0.012, i ? 1 : -1])) for (let q = 0.1; q < d - 0.05; q += 0.12) {
        if (o.panza) varilla((t, yy) => P.en(s + sg * t, Y + yy, q), [P.nx, 0, P.nz], 0.01); else barra(m, P, s, Y, Y + H, q, 0.0065, c);
      }
    });
    if (o.ornada) {
      const n = Math.max(3, Math.round((r - l) / 0.24)), k = (r - l) / n;
      for (let i = 0; i < n; i++) {
        const x = l + (i + 0.5) * k, D = d + 0.022;
        this.aro(x, y + H - 0.13, 0.065, D, 0.016, c, 8); this.aro(x, y + 0.17, 0.065, D, 0.016, c, 8);
        this.trazo([[x, y + 0.27], [x + 0.06, y + 0.4], [x, y + 0.53], [x - 0.06, y + 0.4], [x, y + 0.27]], D, 0.016, c);
        this.trazo([[x, y + 0.53], [x + 0.045, y + 0.64], [x, y + 0.74], [x - 0.045, y + 0.64], [x, y + 0.53]], D, 0.014, c);
      }
      m.con(MAT.metal, () => { for (const yy of [0.25, 0.76]) P.caja(m, a, b, Y + yy, Y + yy + 0.012, d - 0.014, d + 0.014, c); });
    }
  }
  cable(q: P2[], d = 0.035, w = 0.022) { this.trazo(q, d, w, CABLE, MAT.plastico); }
  mazo(l: number, r: number, y: number, n = 3) {
    for (let k = 0; k < n; k++) {
      const N = Math.max(3, Math.round((r - l) / 0.5));
      this.cable(Array.from({ length: N + 1 }, (_, i): P2 => [l + ((r - l) * i) / N, y + k * 0.032 - 0.02 * Math.abs(Math.sin(i * 1.7 + k * 2))]), 0.03 + (k % 2) * 0.02, 0.024);
    }
  }
  texto(t: string, x: number, y: number, h: number, d: number, c: string, w = h * 0.13) {
    const u = h * 0.62, paso = u + h * 0.24, x0 = x - (t.length * paso - h * 0.24) / 2;
    [...t].forEach((q, i) => (LETRAS[q] ?? []).forEach((l) => this.trazo(l.map(([a, b]): P2 => [x0 + i * paso + (a * u) / 2, y - h / 2 + (b * h) / 4]), d, w, c, MAT.plastico)));
  }
}
const LETRAS: Record<string, P2[][]> = {
  A: [[[0, 0], [1, 4], [2, 0]], [[0.4, 1.4], [1.6, 1.4]]], M: [[[0, 0], [0, 4], [1, 1.6], [2, 4], [2, 0]]],
  B: [[[0, 0], [0, 4], [1.5, 4], [1.9, 3.1], [1.4, 2.1], [0, 2.1]], [[1.4, 2.1], [2, 1.1], [1.5, 0], [0, 0]]], R: [[[0, 0], [0, 4], [1.6, 4], [2, 3], [1.6, 1.9], [0, 1.9]], [[1, 1.9], [2, 0]]],
  C: [[[2, 3.4], [1.5, 4], [0.5, 4], [0, 3.2], [0, 0.8], [0.5, 0], [1.5, 0], [2, 0.6]]], S: [[[2, 3.4], [1.5, 4], [0.4, 4], [0, 3], [0.5, 2.1], [1.6, 1.9], [2, 1], [1.6, 0], [0.4, 0], [0, 0.6]]],
  I: [[[1, 0], [1, 4]]], N: [[[0, 0], [0, 4], [2, 0], [2, 4]]], O: [[[0.5, 0], [0, 0.8], [0, 3.2], [0.5, 4], [1.5, 4], [2, 3.2], [2, 0.8], [1.5, 0], [0.5, 0]]],
  G: [[[2, 3.4], [1.5, 4], [0.5, 4], [0, 3.2], [0, 0.8], [0.5, 0], [1.5, 0], [2, 0.8], [2, 1.9], [1.1, 1.9]]], E: [[[2, 0], [0, 0], [0, 4], [2, 4]], [[0, 2.1], [1.5, 2.1]]], F: [[[0, 0], [0, 4], [2, 4]], [[0, 2.1], [1.5, 2.1]]], U: [[[0, 4], [0, 0.8], [0.5, 0], [1.5, 0], [2, 0.8], [2, 4]]], 'Í': [[[1, 0], [1, 3.5]], [[0.8, 4], [1.5, 4.8]]], L: [[[0, 4], [0, 0], [2, 0]]],
  1: [[[0.4, 3.2], [1, 4], [1, 0]]], 5: [[[2, 4], [0.2, 4], [0.1, 2.3], [1.4, 2.4], [2, 1.4], [1.4, 0], [0, 0.2]]], 7: [[[0, 4], [2, 4], [0.8, 0]]],
};

/** Farola fernandina de brazo, igual a las que cuelgan en estas calles. */
function fernandina(k: Kit, x: number, y: number) {
  const { m, P } = k, s = k.s(x), Y = k.g + y, d = 0.62;
  m.con(MAT.metal, () => {
    P.caja(m, s - 0.035, s + 0.035, Y - 0.3, Y + 0.12, 0, 0.03, HIERRO);
    const q: P2[] = [[0.03, -0.2], [0.18, -0.12], [0.32, -0.02], [0.46, 0.03], [d, 0.05]];
    for (let i = 0; i + 1 < q.length; i++) for (const e of [-0.014, 0.014]) m.quad(P.en(s + e, Y + q[i][1] - 0.018, q[i][0]), P.en(s + e, Y + q[i + 1][1] - 0.018, q[i + 1][0]), P.en(s + e, Y + q[i + 1][1] + 0.018, q[i + 1][0]), P.en(s + e, Y + q[i][1] + 0.018, q[i][0]), HIERRO, [P.ux * e, 0, P.uz * e]);
    P.caja(m, s - 0.02, s + 0.02, Y + 0.03, Y + 0.14, d - 0.02, d + 0.02, HIERRO);
  });
  const tronco = (y0: number, y1: number, a: number, b: number, c: string, mat: number) => m.con(mat, () => { for (const [u, w] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const e = (r: number, yy: number, t: number) => P.en(s + (u ? u * r : t * r), Y + yy, d + (w ? w * r : t * r));
    m.quad(e(a, y0, -1), e(a, y0, 1), e(b, y1, 1), e(b, y1, -1), c, [P.ux * u + P.nx * w, 0.05, P.uz * u + P.nz * w]);
  } });
  tronco(0.14, 0.52, 0.09, 0.17, '#c9c4ae', MAT.vidrio); tronco(0.52, 0.55, 0.2, 0.2, HIERRO, MAT.metal); tronco(0.55, 0.68, 0.2, 0.07, HIERRO, MAT.metal); tronco(0.68, 0.78, 0.05, 0.02, HIERRO, MAT.metal);
  m.con(MAT.metal, () => { for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) for (const o of [0.012, -0.012]) m.quad(P.en(s + i * 0.092 + o, Y + 0.14, d + j * 0.092), P.en(s + i * 0.092 - o, Y + 0.14, d + j * 0.092), P.en(s + i * 0.174 - o, Y + 0.52, d + j * 0.174), P.en(s + i * 0.174 + o, Y + 0.52, d + j * 0.174), HIERRO, [P.nx * j, 0, P.nz * j]); });
}

/** Casino Agrícola, costado del rincón: puerta, balcón, azulejo, tablón y azotea. */
function casinoRincon(k: Kit) {
  k.puerta(0.36, 1.16, 2.1, 1, '#5a4030', '#6a5140');
  k.caja(0.56, 0.8, 2.14, 2.28, 0, 0.015, '#e9e4d6', MAT.baldosa); k.texto('51', 0.68, 2.21, 0.09, 0.018, '#2c2a3a');
  k.caja(1.52, 1.79, 1.42, 1.82, 0, 0.03, '#6d6a66', MAT.madera); k.caja(1.55, 1.76, 1.45, 1.79, 0.03, 0.034, '#efece4', MAT.plastico);
  k.caja(2.17, 2.61, 1.79, 2.17, 0, 0.02, '#3a3638', MAT.baldosa); k.caja(2.185, 2.595, 1.805, 2.155, 0.02, 0.024, '#efeadd', MAT.baldosa);
  k.texto('CASINO', 2.39, 2.06, 0.08, 0.028, '#33313a', 0.012); k.texto('AGRÍCOLA', 2.39, 1.91, 0.066, 0.028, '#33313a', 0.01);
  // Esquina de lajas de piedra, más alta que el zócalo y de borde irregular.
  for (const [l, y0, y1] of [[2.62, 1.0, 1.35], [2.78, 1.35, 1.8], [2.7, 1.8, 2.1], [2.88, 2.1, 2.4], [3.08, 2.4, 2.62]]) k.aparejo(l, 3.6, y0, y1, 6, '#8a8c88');
  // Papelera negra sobre su poste.
  k.caja(2.78, 2.83, 0, 0.55, 0.34, 0.39, '#6f7173', MAT.metal); k.caja(2.62, 2.98, 0.5, 1.0, 0.22, 0.5, '#232326', MAT.plastico); k.caja(2.6, 3.0, 0.92, 1.03, 0.2, 0.52, '#1a1a1d', MAT.plastico);
  // Balcón con su puerta de aluminio de dos hojas.
  k.ventana(0.28, 1.24, 2.78, 4.77, { carp: '#e4e4e0', metal: true, prof: 0.12 });
  k.baranda(0.05, 2.76, 2.74, 0.62, { losa: '#a9a294', alto: 0.96, paso: 0.125 });
  k.caja(0.57, 0.7, 5.84, 5.96, 0, 0.012, '#5b5148', MAT.perforada);
  k.ventana(0.38, 1.28, 6.24, 7.5, { carp: '#d9d9d4', metal: true, alfeizar: BARRO, prof: 0.2 });
  // Pretil de la azotea: pilares de obra y cuatro barras.
  for (const [l, r, y] of [[0.08, 0.24, 8.72], [0.98, 1.16, 8.8], [2.04, 2.22, 8.88]]) k.caja(l, r, 7.95, y, -0.2, 0, '#cbbb9f', MAT.enfoscado, k.mm);
  k.caja(3.2, 3.61, 7.9, 9.15, -0.4, 0.004, '#cfc0a4', MAT.enfoscado, k.mm);
  // Albardilla lisa: la casa remata en azotea, sin teja a la vista.
  k.caja(0, 3.61, 7.9, 8.24, -0.25, 0.2, '#cfc0a4', MAT.enfoscado, k.mm);
  for (const y of [8.32, 8.45, 8.58, 8.7]) k.caja(0.1, 3.2, y, y + 0.025, -0.12, -0.095, '#7f8386', MAT.metal);
  k.mazo(0, 3.6, 2.42, 3);
}

/** Casino Agrícola, frente a Santiago Mínguez: aquí no hay cochera ni balcón. */
function casinoCalle(k: Kit) {
  for (const [r, y0, y1] of [[0.6, 1.05, 1.4], [0.42, 1.4, 1.85], [0.52, 1.85, 2.15], [0.3, 2.15, 2.62]]) k.aparejo(0, r, y0, y1, 6, '#8a8c88');
  k.ventana(2.95, 3.65, 1.42, 2.3, { reja: '#54565a', carp: '#4c4440', alfeizar: BARRO, prof: 0.3 });
  k.ventana(2.95, 3.58, 3.6, 4.22, { carp: '#d9d9d4', metal: true, alfeizar: BARRO, prof: 0.24 });
  k.ventana(3.1, 3.7, 6.3, 6.95, { carp: '#d9d9d4', metal: true, alfeizar: BARRO, prof: 0.2 });
  k.caja(3.42, 3.57, 2.36, 2.5, 0, 0.015, '#a4785c', MAT.perforada); k.caja(3.82, 3.98, 1.95, 2.12, 0, 0.015, '#e4e2da', MAT.perforada);
  k.caja(2.92, 3.08, 2.82, 2.98, 0, 0.07, '#e2e1da', MAT.plastico); k.caja(0.3, 0.46, 3.42, 3.62, 0, 0.09, '#cfccc2', MAT.plastico);
  k.mazo(0, 4.2, 2.6, 3); k.cable([[0.05, 2.74], [1.4, 2.76], [2.9, 2.79], [3.8, 2.77], [4.15, 2.7]], 0.03, 0.014);
  k.cable([[0.12, 2.64], [0.16, 3.4], [0.2, 4.1], [0.16, 4.75], [0.05, 5.0]], 0.04, 0.03); k.cable([[2.28, 2.76], [2.33, 3.2], [2.35, 3.95]], 0.02, 0.012);
  fernandina(k, 2.35, 4.15);
  // Bajante blanca en el límite con el 53.
  k.caja(4.06, 4.15, 0.1, 7.9, 0.02, 0.11, '#eceae4', MAT.plastico);
  k.caja(0, 4.2, 7.86, 8.26, -0.25, 0.22, '#ddd2bc', MAT.enfoscado, k.mm); k.caja(0, 4.2, 7.74, 7.86, 0, 0.12, '#ddd2bc', MAT.enfoscado); k.caja(3.75, 4.15, 8.2, 8.85, -0.3, 0, '#cbbb9f', MAT.enfoscado, k.mm);
  // Rótulos en banderola, perpendiculares al muro y pegados a la esquina.
  const { m, P } = k, s = k.s(0.12), Y = k.g;
  const disco = (r: number, y: number, d: number, c: string, e: number) => m.con(MAT.plastico, () => { for (const z of [1, -1]) for (let i = 0; i < 28; i++) {
    const a = (i * Math.PI) / 14, b = ((i + 1) * Math.PI) / 14, q = (t: number, w: number) => P.en(s + z * e, Y + y + Math.sin(t) * w, d + Math.cos(t) * w);
    m.tri(q(a, 0), q(a, r), q(b, r), c, [P.ux * z, 0, P.uz * z]);
  } });
  disco(0.37, 4.5, 0.52, '#8a8d90', 0.05); disco(0.335, 4.5, 0.52, '#e7dcc0', 0.054); disco(0.29, 4.5, 0.52, '#b5682f', 0.058);
  m.con(MAT.metal, () => { P.caja(m, s - 0.015, s + 0.015, Y + 4.93, Y + 4.97, 0, 0.95, HIERRO); P.caja(m, s - 0.012, s + 0.012, Y + 4.86, Y + 4.94, 0.5, 0.53, HIERRO); P.caja(m, s - 0.012, s + 0.012, Y + 4.05, Y + 4.08, 0, 0.3, HIERRO); });
  m.con(MAT.plastico, () => { P.caja(m, s - 0.05, s + 0.05, Y + 3.2, Y + 3.62, 0.12, 0.78, '#b3202a'); P.caja(m, s - 0.062, s + 0.062, Y + 4.4, Y + 4.6, 0.2, 0.84, '#2d4a7c'); });
  const letras = (t: string, y: number, d: number, h: number, e: number) => { for (const z of [1, -1]) {
    const u = h * 0.62, paso = u + h * 0.24, x0 = -(t.length * paso - h * 0.24) / 2;
    m.con(MAT.plastico, () => [...t].forEach((q, i) => (LETRAS[q] ?? []).forEach((l) => { for (let j = 0; j + 1 < l.length; j++) {
      const f = ([a, b]: P2): P2 => [x0 + i * paso + (a * u) / 2, -h / 2 + (b * h) / 4], A = f(l[j]), B = f(l[j + 1]), L = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = (-(B[1] - A[1]) / L) * h * 0.08, ny = ((B[0] - A[0]) / L) * h * 0.08;
      // Cada cara se lee al derecho desde su lado.
      const v = (x: number, yy: number) => P.en(s + z * e, Y + y + yy, d + x * z);
      m.quad(v(A[0] - nx, A[1] - ny), v(B[0] - nx, B[1] - ny), v(B[0] + nx, B[1] + ny), v(A[0] + nx, A[1] + ny), '#f6f2e8', [P.ux * z, 0, P.uz * z]);
    } })));
  } };
  letras('AMBAR', 3.41, 0.45, 0.16, 0.053); letras('AMBAR', 4.5, 0.52, 0.13, 0.065);
}

/** Santiago Mínguez 49: blanco agrietado, zócalo de arenisca, persianas azules. */
function minguez49(k: Kit) {
  const azul = '#7f9bb4';
  k.puerta(2.1, 3.05, 2.25, 1, '#6a4a34', '#8a5f3c');
  k.caja(3.3, 3.72, 1.42, 2.04, 0, 0.03, '#b9bdb8', MAT.metal); for (const y of [1.78, 1.55]) k.mancha([[3.45, y], [3.57, y], [3.51, y + 0.11]], 0.034, '#d8a62a');
  k.ventana(4.42, 5.05, 1.18, 2.38, { reja: HIERRO, persiana: '#5f7f9c', carp: '#7a5030', alfeizar: BARRO, prof: 0.2 });
  k.ventana(6.4, 7.1, 1.05, 2.13, { reja: HIERRO, carp: '#7a5030', alfeizar: BARRO, prof: 0.2 });
  k.ventana(2.25, 3.38, 3.3, 4.14, { persiana: azul, alfeizar: BARRO }); k.ventana(6.3, 7.25, 3.32, 4.13, { persiana: azul, alfeizar: BARRO });
  k.ventana(2.5, 3.17, 5.3, 5.85, { carp: '#8a7a68', alfeizar: BARRO }); k.ventana(6.35, 7.05, 5.34, 5.9, { carp: '#8a7a68', alfeizar: BARRO });
  k.caja(4.73, 4.99, 3.13, 3.42, 0, 0.12, '#d9d7ce', MAT.plastico); k.cable([[4.86, 3.13], [4.84, 2.85], [4.86, 2.62]]);
  k.mazo(0, 8.95, 2.52, 4);
  placa(k.m, k.P, [k.c.cortes[0]], 49, k.g, k.g + 2.56);
}

/** Fueros de Aragón 10: cuatro ejes de huecos repartidos en dos volúmenes del Catastro. */
function fueros10(k: Kit) {
  const enV = (l: number, r: number) => { const c = (l + r) / 2 - k.off; return c > 0 && c < k.P.L; };
  const L0 = Math.max(k.off, 0), L1 = Math.min(k.off + k.P.L, 12.23);
  const eje = [[1.45, 2.65], [3.72, 5.02], [6.18, 7.38], [9.7, 10.85]];
  // Bajos: reja, puerta de aspas metida en su hueco, y dos rejas más.
  if (enV(1.45, 2.65)) {
    k.ventana(1.45, 2.65, 0.56, 2.28, { reja: HIERRO, carp: '#5a4030', alfeizar: '#9a8d78', prof: 0.3 });
    const h = k.hueco(3.74, 5.02, 0.02, 2.14), { m, P } = k, D = 0.5, mad = '#6e3f2b';
    caja_(k.mm, P, h, D, k.pared(1), '#4a3326', MAT.madera, '#9b9488');
    const a = k.s(4.72), b = k.s(3.76), y0 = h.y0 + 0.03, y1 = h.y1 - 0.05;
    m.con(MAT.madera, () => {
      P.caja(m, a, b, y0, y1, -D, -D + 0.04, mad);
      for (const [p, q, u, w] of [[a, a + 0.09, y0, y1], [b - 0.09, b, y0, y1], [a, b, y0, y0 + 0.12], [a, b, y0 + 1.0, y0 + 1.1], [a, b, y1 - 0.1, y1]]) P.caja(m, p, q, u, w, -D + 0.04, -D + 0.065, '#5c3222');
      P.caja(m, h.a, a - 0.01, y0, y1, -D, -D + 0.03, '#57382a');
    });
    for (const [u, w] of [[0.17, 1.03], [1.13, 2.0]]) { k.trazo([[3.86, u], [4.62, w]], -D + 0.055, 0.07, '#5c3222', MAT.madera); k.trazo([[3.86, w], [4.62, u]], -D + 0.058, 0.07, '#5c3222', MAT.madera); }
    k.caja(3.8, 3.84, 1.0, 1.12, -D + 0.06, -D + 0.1, '#8c7a4a', MAT.metal);
    k.caja(3.12, 3.46, 1.4, 1.82, 0, 0.03, '#a39a8a', MAT.plastico);
    placa(m, P, [h], 10, k.g);
  }
  if (enV(6.2, 7.36)) k.ventana(6.2, 7.36, 0.52, 2.28, { reja: HIERRO, persiana: '#6b4a38', baja: 0.72, carp: '#4a3428', alfeizar: '#9a8d78', prof: 0.3 });
  if (enV(9.7, 10.85)) {
    const h = k.ventana(9.7, 10.85, 0.92, 2.4, { reja: OXIDO, carp: '#7a4526', alfeizar: '#9a8d78', prof: 0.34 }), { m, P } = k;
    m.con(MAT.madera, () => { const n = 4, w = (h.b - h.a - 0.12) / n; for (let i = 1; i < n; i++) P.caja(m, h.a + 0.06 + i * w - 0.015, h.a + 0.06 + i * w + 0.015, h.y0 + 0.06, h.y1 - 0.06, -0.33, -0.27, '#7a4526'); for (const f of [0.28, 0.52, 0.76]) P.caja(m, h.a + 0.06, h.b - 0.06, h.y0 + (h.y1 - h.y0) * f, h.y0 + (h.y1 - h.y0) * f + 0.03, -0.33, -0.27, '#7a4526'); });
  }
  // Respiraderos con reja a ras de acera.
  for (const x of [2.04, 6.83]) if (enV(x, x)) { k.hueco(x - 0.19, x + 0.19, 0.06, 0.38); const h = k.c.cortes[k.c.cortes.length - 1]; caja_(k.mm, k.P, h, 0.3, k.pared(0.2), '#1d1b1a', MAT.liso); reja(k.m, k.P, h.a, h.b, h.y0, h.y1, -0.03, OXIDO); }
  // Planta noble: el primero y el cuarto vuelan, los del centro van a ras del hueco.
  eje.forEach(([l, r], i) => {
    if (!enV(l, r)) return;
    const h = k.ventana(l, r, 3.1, 5.25, { carp: i < 2 ? '#b9b2a4' : '#4a3428', prof: 0.34, persiana: i === 0 ? '#e2ded2' : undefined, baja: 0.55 });
    if (i > 1) lamas(k.m, k.P, h.a + 0.06, h.b - 0.06, h.y0 + 0.75, h.y1 - 0.12, -0.16, '#5b3f2e');
    if (i === 0 || i === 3) k.baranda(l - 0.28, r + 0.28, 3.1, 0.42, { losa: '#8f8672', c: OXIDO, alto: 0.98, paso: 0.16, ornada: true });
    else k.baranda(l - 0.02, r + 0.02, 3.1, 0, { c: OXIDO, alto: 0.98, paso: 0.16, ornada: true });
  });
  for (const [l, r] of [[1.6, 2.5], [3.94, 4.9], [6.34, 7.3], [9.85, 10.75]]) if (enV(l, r)) k.ventana(l, r, 6.78, 7.45, { carp: '#4a3428', prof: 0.32 });
  // Imposta corrida a la altura del forjado y cables debajo.
  k.caja(L0, L1, 2.93, 2.99, 0, 0.05, '#a8957a', MAT.enfoscado); k.caja(L0, L1, 2.99, 3.05, 0, 0.09, '#b5a080', MAT.enfoscado);
  k.mazo(L0, L1, 2.79, 3);
  if (enV(0.12, 0.12)) k.caja(0.02, 0.24, 3.18, 3.46, 0, 0.1, '#c9c6bc', MAT.plastico);
  // Moldura clara bajo el alero.
  const y = k.c.ale - k.g; k.caja(L0, L1, y - 0.3, y - 0.16, 0, 0.14, '#d8cdb6', MAT.enfoscado); k.caja(L0, L1, y - 0.16, y - 0.05, 0, 0.26, '#d8cdb6', MAT.enfoscado);
}

/** Fueros de Aragón 12 y 14: una sola fachada blanca con un balcón centrado. */
function fueros14(k: Kit) {
  if (k.off === 0) {
    const h = k.hueco(0.3, 2.0, 0.02, 2.14); caja_(k.mm, k.P, h, 0.85, new Color('#eeece6'), '#e2dfd6', MAT.enfoscado, '#a39c90');
    const { m, P } = k, a = k.s(1.75), b = k.s(0.85);
    m.con(MAT.tela, () => { const n = 14; for (let i = 0; i < n; i++) P.caja(m, a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, h.y0 + 0.05, h.y1 - 0.12, -0.8 + (i % 2) * 0.02, -0.77 + (i % 2) * 0.02, i % 3 ? '#7a5c44' : '#6c503b'); });
    placa(m, P, [h], 14, k.g);
    k.ventana(2.5, 3.24, 0.56, 1.94, { reja: HIERRO, carp: '#6a5648', prof: 0.24 });
    k.ventana(1.74, 2.96, 3.0, 5.12, { persiana: '#eeece6', baja: 0.97, carp: '#e4e2da', prof: 0.24 });
    k.baranda(1.05, 3.3, 3.0, 0.5, { losa: '#dcd9d0', alto: 1.0 });
    k.ventana(0.28, 1.05, 6.65, 7.5, { persiana: '#e6e3da', baja: 0.6, carp: '#d9d6cc', prof: 0.28 });
    k.caja(0.2, 0.42, 3.08, 3.29, 0, 0.09, '#d3d1c8', MAT.plastico); k.mazo(0, k.P.L, 2.72, 3); fernandina(k, 0.14, 4.25);
  } else {
    const h = k.puerta(3.5, 4.38, 2.14, 1, '#8a8078', '#a3a19c'); placa(k.m, k.P, [h], 12, k.g);
    k.ventana(3.55, 4.33, 6.6, 7.45, { persiana: '#e6e3da', baja: 0.6, carp: '#d9d6cc', prof: 0.28 });
    k.caja(3.94, 4.14, 2.98, 3.17, 0, 0.09, '#d3d1c8', MAT.plastico); k.mazo(k.off, 4.6, 2.72, 3);
  }
}

/** Mural de azulejo con figura: jotero o jotera. */
function mural(k: Kit, l: number, r: number, y0: number, y1: number, ella: boolean) {
  k.caja(l, r, y0, y1, 0, 0.012, '#6b6a68', MAT.baldosa); k.caja(l + 0.025, r - 0.025, y0 + 0.025, y1 - 0.025, 0.012, 0.016, '#d5dde0', MAT.baldosa);
  k.caja(l + 0.025, r - 0.025, y0 + 0.025, y0 + (y1 - y0) * 0.24, 0.016, 0.018, '#cdb596', MAT.baldosa);
  const w = r - l, h = y1 - y0, f = (q: P2[], c: string, d = 0.022) => k.mancha(q.map(([x, y]): P2 => [l + x * w, y0 + y * h]), d, c);
  const piel = '#c98f6c', cabeza = (cx: number, cy: number) => { f(Array.from({ length: 10 }, (_, i): P2 => [cx + Math.cos(i * 0.628) * 0.085, cy + Math.sin(i * 0.628) * 0.05]), piel); f([[cx - 0.09, cy + 0.01], [cx + 0.09, cy + 0.01], [cx + 0.07, cy + 0.06], [cx - 0.07, cy + 0.06]], ella ? '#3a2a22' : '#b9c4cc', 0.024); };
  if (ella) {
    f([[0.36, 0.52], [0.66, 0.52], [0.86, 0.17], [0.2, 0.17]], '#b23a3c'); f([[0.36, 0.52], [0.66, 0.52], [0.64, 0.76], [0.4, 0.76]], '#e8e2d4'); f([[0.62, 0.74], [0.74, 0.6], [0.66, 0.52], [0.58, 0.56]], '#ddd5c4', 0.023);
    f([[0.1, 0.5], [0.36, 0.55], [0.38, 0.68], [0.12, 0.66]], '#8a5e36', 0.025); f([[0.34, 0.17], [0.42, 0.17], [0.42, 0.1], [0.32, 0.1]], '#e8e2d4'); f([[0.6, 0.17], [0.68, 0.17], [0.7, 0.1], [0.6, 0.1]], '#e8e2d4'); cabeza(0.52, 0.83);
  } else {
    f([[0.32, 0.55], [0.68, 0.55], [0.7, 0.8], [0.3, 0.8]], '#e9e6dc'); f([[0.34, 0.55], [0.46, 0.55], [0.44, 0.79], [0.34, 0.79]], '#25232a', 0.024); f([[0.54, 0.55], [0.66, 0.55], [0.66, 0.79], [0.56, 0.79]], '#25232a', 0.024);
    f([[0.3, 0.78], [0.22, 0.6], [0.34, 0.52], [0.36, 0.6]], '#e9e6dc', 0.023); f([[0.7, 0.78], [0.8, 0.62], [0.74, 0.54], [0.66, 0.62]], '#e9e6dc', 0.023); f([[0.32, 0.49], [0.68, 0.49], [0.68, 0.55], [0.32, 0.55]], '#c9ced2');
    f([[0.31, 0.3], [0.48, 0.3], [0.5, 0.5], [0.32, 0.5]], '#25232a'); f([[0.53, 0.3], [0.71, 0.3], [0.68, 0.5], [0.5, 0.5]], '#25232a'); f([[0.34, 0.11], [0.43, 0.11], [0.46, 0.3], [0.33, 0.3]], '#c4d0da'); f([[0.57, 0.11], [0.66, 0.11], [0.69, 0.3], [0.55, 0.3]], '#c4d0da');
    f([[0.26, 0.08], [0.43, 0.08], [0.43, 0.12], [0.33, 0.13]], '#2a2628'); f([[0.57, 0.08], [0.74, 0.08], [0.67, 0.13], [0.57, 0.12]], '#2a2628'); f([[0.78, 0.6], [0.81, 0.6], [0.88, 0.2], [0.85, 0.2]], '#7a5433', 0.026); f([[0.8, 0.13], [0.95, 0.15], [0.93, 0.22], [0.82, 0.22]], '#5c5a58', 0.026); cabeza(0.5, 0.87);
  }
}

/** Fueros de Aragón 16: blanco y azulete, balcón de panza y murales de azulejo. */
function fueros16(k: Kit) {
  const azul = '#2c4bb0';
  for (const [l, q, y] of [[0, 0.63, 0.97], [0.63, 1.85, 0.68], [1.85, 2.86, 0.97], [3.98, 4.47, 0.97]]) k.aparejo(l, q, 0, y, 4, '#b79a76', 0.018);
  k.ventana(0.63, 1.85, 0.7, 2.14, { persiana: '#5e3828', carp: '#5e3828', jamba: azul, prof: 0.3, alfeizar: '#b79a76' });
  k.baranda(0.59, 1.89, 0.62, 0.14, { alto: 1.52, paso: 0.13, panza: true });
  const h = k.puerta(2.86, 3.98, 2.14, 1, '#5e3828', '#77777a', azul); placa(k.m, k.P, [h], 16, k.g, undefined, { a: 0.11, sale: 0.02 });
  k.caja(0.14, 0.44, 1.34, 1.7, 0, 0.02, '#b8a98c', MAT.metal); k.caja(0.55, 0.83, 0.05, 0.25, 0.018, 0.024, '#2a2624', MAT.perforada);
  k.ventana(1.72, 2.92, 2.74, 4.68, { persiana: '#5e3828', carp: '#5e3828', jamba: azul, prof: 0.34 });
  k.baranda(0.3, 4.38, 2.74, 0.5, { losa: '#3f55ac', alto: 0.95, paso: 0.13, panza: true });
  k.ventana(1.72, 2.98, 6.02, 7.06, { persiana: '#5e3828', carp: '#5e3828', jamba: azul, prof: 0.34 });
  mural(k, 0.34, 1.5, 3.72, 5.7, false); mural(k, 3.16, 4.2, 3.72, 5.66, true);
  k.caja(3.6, 3.62, 6.3, 6.62, 0, 0.2, HIERRO, MAT.metal); k.caja(3.53, 3.69, 6.0, 6.28, 0.12, 0.28, '#7a5a34', MAT.vidrio); k.caja(3.51, 3.71, 6.28, 6.33, 0.1, 0.3, HIERRO, MAT.metal);
  k.caja(2.62, 2.74, 1.62, 1.84, 0, 0.1, '#4a3a2c', MAT.metal);
  k.mazo(0, 4.47, 2.46, 3);
}

/** Fueros de Aragón 18: bajos de lajas con puerta en arco y planta alta crema. */
function fueros18(k: Kit) {
  const azul = '#7f97d2', { m, mm, P } = k;
  const v = k.ventana(0.53, 2.05, 0.84, 2.28, { persiana: '#a89a74', carp: '#d9d6cc', prof: 0.24 });
  reja(m, P, v.a - 0.06, v.b + 0.06, v.y0 - 0.04, v.y1 + 0.04, 0.09, HIERRO);
  for (let i = 0; i < 5; i++) for (const y of [1.02, 1.42, 1.84, 2.12]) { const x = 0.68 + i * 0.31; k.trazo([[x - 0.1, y + 0.05], [x - 0.05, y + 0.09], [x, y + 0.03], [x + 0.05, y - 0.04], [x + 0.1, y]], 0.112, 0.014, HIERRO); }
  // Arco: el hueco es recto y las enjutas se tapan con la misma piedra.
  const h = k.hueco(2.9, 3.85, 0.03, 2.22), r = 0.475, cx = k.s(3.375), yr = h.y1 - r;
  caja_(mm, P, h, 0.3, new Color('#b89a68'), '#4a3a30', MAT.madera, '#8d867a');
  mm.marco = { ox: P.x, oz: P.z, ux: P.ux, uz: P.uz, tipo: 2, L: P.L, g: k.g };
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 12, b = ((i + 1) * Math.PI) / 12, p = (t: number) => [cx + Math.cos(t) * r, yr + Math.sin(t) * r]; const [x0, y0] = p(a), [x1, y1] = p(b); mm.quad(P.en(x1, y1, 0), P.en(x0, y0, 0), P.en(x0, h.y1, 0), P.en(x1, h.y1, 0), '#c0a06a', [P.nx, 0, P.nz]); }
  mm.marco = null;
  m.con(MAT.tela, () => { const n = 15; for (let i = 0; i < n; i++) { const a = h.a + 0.03 + ((h.b - h.a - 0.06) * i) / n, w = (h.b - h.a - 0.06) / n, o = Math.max(Math.abs(a - cx), Math.abs(a + w - cx)); P.caja(m, a, a + w, h.y0 + 0.06, yr + Math.sqrt(Math.max(0, r * r - o * o)), -0.12 + (i % 2) * 0.025, -0.1 + (i % 2) * 0.025, i % 3 ? '#8a6a52' : '#7a5c46'); } });
  k.ventana(1.57, 2.7, 3.32, 5.5, { persiana: '#dcd8cc', carp: '#d9d6cc', jamba: azul, prof: 0.3 });
  k.baranda(1.36, 2.94, 3.32, 0.42, { losa: '#8798cc', alto: 0.98, paso: 0.13 });
  for (let i = 0; i < 6; i++) k.aro(1.5 + i * 0.26, 3.5, 0.055, 0.405, 0.012, HIERRO, 8);
  k.ventana(1.57, 2.7, 7.15, 8.05, { persiana: '#dcd8cc', carp: '#d9d6cc', jamba: azul, prof: 0.3 });
  k.mazo(0, 4.24, 3.02, 3);
}

/** Fueros de Aragón 6: gris arriba y blanco abajo. */
function fueros6(k: Kit) {
  if (k.off === 0) {
    const h = k.hueco(0.14, 1.02, 0.12, 2.26), { m, P } = k; caja_(k.mm, P, h, 0.34, new Color('#8f8b84'), '#e9e9e4', MAT.plastico, '#a8a498');
    const cx = (h.a + h.b) / 2, yr = h.y1 - 0.42;
    m.con(MAT.plastico, () => { for (const [a, b, u, w] of [[-0.3, -0.04, 0.2, 0.9], [0.04, 0.3, 0.2, 0.9], [-0.3, -0.04, 1.0, 1.55], [0.04, 0.3, 1.0, 1.55]]) P.caja(m, cx + a, cx + b, h.y0 + u, h.y0 + w, -0.34, -0.325, '#dcdcd6'); });
    m.con(MAT.vidrio, () => { for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 8, b = ((i + 1) * Math.PI) / 8; m.tri(P.en(cx, yr, -0.325), P.en(cx + Math.cos(a) * 0.28, yr + Math.sin(a) * 0.28, -0.325), P.en(cx + Math.cos(b) * 0.28, yr + Math.sin(b) * 0.28, -0.325), '#33393d', [P.nx, 0, P.nz]); } });
    k.ventana(1.38, 2.3, 3.24, 5.05, { persiana: '#e9e7e0', carp: '#e9e7e0', prof: 0.24 });
    k.baranda(1.2, 3.25, 3.24, 0.55, { losa: '#9c968a', c: '#3c3a38', alto: 1.0, paso: 0.17 });
    k.ventana(1.26, 2.38, 6.5, 7.15, { persiana: '#e9e7e0', carp: '#e9e7e0', prof: 0.2, alfeizar: '#c9c4b8' });
    k.caja(2.27, 2.48, 2.59, 2.95, 0, 0.12, '#d3d1c8', MAT.plastico);
    k.ventana(2.33, 2.57, 1.68, 2.04, { carp: '#8a8a84', prof: 0.16 }); k.mazo(0, k.P.L, 2.94, 3);
  } else {
    const h = k.ventana(2.84, 3.7, 0.78, 2.05, { persiana: '#ecebe6', carp: '#ecebe6', prof: 0.4, alfeizar: '#aaa69c' }); placa(k.m, k.P, [{ ...h, y0: k.g }], 6, k.g); k.mazo(k.off, 3.88, 2.94, 3);
  }
}

/** Fueros de Aragón 7, frente corto. */
function fueros7(k: Kit) {
  const h = k.puerta(0.78, 1.72, 2.2, 1, '#5a3c30', '#6b4d3c'); k.caja(0.7, 1.8, 2.2, 2.32, 0, 0.03, '#5b4030', MAT.madera); placa(k.m, k.P, [{ ...h, y1: h.y1 + 0.1 }], 7, k.g);
  k.ventana(1.68, 2.5, 3.15, 4.2, { persiana: '#80858a', carp: '#80858a', prof: 0.14, alfeizar: '#a99f8c' }); k.caja(1.6, 2.58, 4.2, 4.3, 0, 0.03, '#5b4030', MAT.madera);
  // Tubo de la foto del Catastro: entra por la derecha, baja y muere en el dintel de la puerta.
  k.cable([[3.5, 2.66], [2.63, 2.7], [2.6, 2.24], [1.8, 2.22]], 0.03, 0.02);
}

/** Fueros de Aragón 7, costado de la plazoleta: tres huecos bajos con reja y dos altos de lamas. */
function fueros7lado(k: Kit) {
  k.ventana(0.45, 1.25, 0.92, 1.72, { reja: HIERRO, carp: '#4c3a30', prof: 0.2 }); k.ventana(2.95, 3.8, 1.02, 1.82, { reja: HIERRO, carp: '#4c3a30', prof: 0.2 });
  k.ventana(9.6, 10.65, 0.78, 1.62, { reja: OXIDO, carp: '#5e3828', prof: 0.24 });
  k.ventana(1.55, 2.32, 3.02, 3.8, { persiana: '#7d8790', carp: '#7d8790', prof: 0.1 }); k.ventana(5.2, 5.98, 2.99, 3.8, { persiana: '#7d8790', carp: '#7d8790', prof: 0.1 });
  k.caja(13.5, 13.98, 3.38, 3.78, 0, 0.02, '#e4e1d8', MAT.baldosa);
}

/** Frontón 24, costado: escalera de piedra con barandilla negra que sube a la puerta del piso alto (foto del Catastro; medidas estimadas). */
function fronton24(k: Kit) {
  const { m, P } = k, l = 0.08, r = 1.06, n = 14, alto = 2.85, paso = 0.215, rell = 0.75, b = k.s(l), PIEDRA = '#8b8a85';
  k.puerta(l + 0.1, r - 0.06, alto + 1.95, 1, '#2b2623', undefined, '#efece4', alto + 0.02);
  m.con(MAT.teja, () => { const e = (x: number, y: number, d: number) => P.en(k.s(x), k.g + y, d); m.quad(e(-0.1, alto + 2.2, 0.62), e(1.3, alto + 2.2, 0.62), e(1.3, alto + 2.45, 0.02), e(-0.1, alto + 2.45, 0.02), '#a5673f', [P.nx * 0.4, 1, P.nz * 0.4]); });
  k.caja(-0.1, 1.3, alto + 2.12, alto + 2.2, 0, 0.62, '#d9d5cb');
  const y = (i: number) => alto * (1 - i / n), d = (i: number) => rell + (i - 1) * paso;
  for (let i = 0; i < n; i++) {
    const d0 = i ? d(i) : 0, d1 = d(i + 1);
    k.caja(l + 0.04, r, -0.7, y(i) - 0.045, d0, d1, PIEDRA, MAT.piedra); k.caja(l, r, y(i) - 0.045, y(i), d0, d1 + 0.02, '#aba598', MAT.hormigon);
    k.caja(l - 0.012, l + 0.05, y(i) - 0.2, y(i) - 0.045, d0, d1, '#e9e6de');
  }
  // Cara de la calle, de losas irregulares como el zócalo de la casa.
  { const o = P.en(b + 0.004, 0, 0), e = (q: number, v: number) => P.en(b + 0.004, k.g + v, q);
    k.mm.marco = { ox: o[0], oz: o[2], ux: P.nx, uz: P.nz, tipo: 6, L: 4, g: k.g };
    for (let i = 0; i < n; i++) { const d0 = i ? d(i) : 0, d1 = d(i + 1); k.mm.quad(e(d0, -0.6), e(d1, -0.6), e(d1, y(i) - 0.2), e(d0, y(i) - 0.2), '#8f8f8b', [P.ux, 0, P.uz]); }
    k.mm.marco = null; }
  // Pasamanos doble y pies, por el lado de la calle.
  m.con(MAT.metal, () => {
    const fin = d(n), pie = (q: number) => (q < rell ? alto : Math.max(0, alto * (1 - ((q - rell) / paso + 1) / n)));
    const s1 = b - 0.05, s0 = s1 - 0.035;
    for (const h of [0.5, 0.92]) for (const [q0, q1] of [[0.05, rell], [rell, fin]]) {
      const p0 = k.g + (q0 < rell ? alto : pie(rell)) + h, p1 = k.g + (q1 <= rell ? alto : pie(fin)) + h, e = (sv: number, yv: number, q: number) => P.en(sv, yv, q);
      for (const [sv, u] of [[s0, -1], [s1, 1]]) m.quad(e(sv, p0, q0), e(sv, p1, q1), e(sv, p1 + 0.035, q1), e(sv, p0 + 0.035, q0), HIERRO, [P.ux * u, 0, P.uz * u]);
      m.quad(e(s0, p0 + 0.035, q0), e(s1, p0 + 0.035, q0), e(s1, p1 + 0.035, q1), e(s0, p1 + 0.035, q1), HIERRO, [0, 1, 0]);
    }
    for (const q of [0.08, rell, rell + 0.95, rell + 1.9, fin - 0.05]) P.caja(m, s0, s1, k.g + pie(q) - 0.05, k.g + pie(q) + 0.94, q - 0.018, q + 0.018, HIERRO);
  });
}

/** Frontón 2, hoy solar: medianera de yeso viejo con la puerta cegada con bloque y un ventanuco (Street View, enero de 2025; medidas estimadas). */
function solarFronton(k: Kit) {
  k.aparejo(1.75, 2.65, -0.1, 2.0, 5, '#a3a19b', 0.012); k.caja(1.65, 2.75, 2.0, 2.14, 0, 0.03, '#8b7a62', MAT.madera);
  k.ventana(3.65, 4.1, 2.35, 2.85, { carp: '#5a4636', prof: 0.24 });
}

/** Frontón 4, medianera que da al solar: restos de yeso, manchas azules y dos franjas de azulejo azul (Street View; sitio y tamaño estimados). */
function medianeraFronton(k: Kit) {
  const az = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  // Mancha de borde comido: muchos puntos y radio irregular.
  const resto = (x: number, y: number, rx: number, ry: number, sem: number, d: number, c: string) => k.mancha(Array.from({ length: 46 }, (_, i): P2 => {
    const t = (i * Math.PI * 2) / 46, r = 0.8 + 0.13 * Math.sin(t * 3 + sem) + 0.1 * Math.sin(t * 7 + sem * 2.3) + 0.12 * (az(i + sem * 50) - 0.5);
    return [x + Math.cos(t) * rx * r, y + Math.sin(t) * ry * r];
  }), d, c, MAT.enfoscado);
  resto(2.4, 2.0, 1.9, 1.1, 1, 0.005, '#e3d6b4'); resto(6.4, 3.7, 2.1, 1.2, 2, 0.005, '#e0d2b0'); resto(8.6, 1.5, 1.1, 0.8, 5, 0.005, '#dccca6');
  resto(2.0, 2.5, 0.8, 0.45, 3, 0.008, '#b9c6bd'); resto(6.9, 4.1, 0.75, 0.4, 4, 0.008, '#b3c4c0'); resto(5.6, 3.2, 0.5, 0.3, 6, 0.008, '#bccac3');
  // Azulejos de 15 cm, con alguna pieza caída.
  k.m.con(MAT.plastico, () => { for (const [x, y, n] of [[1.4, 1.35, 13], [5.4, 3.05, 14]]) for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
    const q = az(i * 7 + j * 31 + n); if (q < 0.12) continue;
    k.P.plano(k.m, k.s(x + i * 0.15 + 0.146), k.s(x + i * 0.15 + 0.004), k.g + y + j * 0.15 + 0.004, k.g + y + j * 0.15 + 0.146, 0.012, ['#6f97b4', '#7ba1ba', '#658dab'][Math.floor(q * 3)]);
  } });
}

type Lado = { v: number[]; off: number; f: (k: Kit) => void };
/** `v`: arista en planta, de izquierda a derecha vista desde la calle. */
export const DETALLES: Record<string, Lado[]> = {
  ...DETALLES_ARTAL,
  ...DETALLES_BELCHITE, ...DETALLES_CARRETERA2,
  ...DETALLES_CARRETERA26C,
  '4397202XL8649E_part3': [...DETALLES_ARTAL['4397202XL8649E_part3'], ...DETALLES_BELCHITE['4397202XL8649E_part3']],
  '4096811XL8649E_part3': [{ v: [-26.7, 58.1, -28.3, 56.1], off: 0, f: fronton24 }],
  '4096702XL8649E_part1': [{ v: [29.8, -10.2, 34.9, -9], off: 0, f: solarFronton }],
  '4096705XL8649E_part2': [{ v: [36.9, 0.2, 26, -2.1], off: 0, f: medianeraFronton }],
  '4195810XL8649E_part3': [{ v: [34.97, 101.08, 32.8, 98.2], off: 0, f: casinoRincon }, { v: [32.8, 98.2, 28.9, 99.8], off: 0, f: casinoCalle }],
  '4195811XL8649E_part3': [{ v: [41.7, 95.5, 34.97, 101.08], off: 0, f: minguez49 }],
  '4196614XL8649E_part5': [{ v: [106.1, 2.9, 109, 7.1], off: 0, f: fueros10 }],
  '4196614XL8649E_part6': [{ v: [109, 7.1, 113, 13], off: 5.1, f: fueros10 }],
  '4196612XL8649E_part2': [{ v: [103.5, -0.9, 105.4, 1.88], off: 0, f: fueros14 }],
  '4196613XL8649E_part1': [{ v: [105.4, 1.88, 106.1, 2.9], off: 3.37, f: fueros14 }],
  '4196611XL8649E_part1': [{ v: [101, -4.6, 103.5, -0.9], off: 0, f: fueros16 }],
  '4196610XL8649E_part3': [{ v: [98.6, -8.1, 101, -4.6], off: 0, f: fueros18 }],
  '4196615XL8649E_part1': [{ v: [113, 13, 114.48, 15.16], off: 0, f: fueros6 }],
  '4196616XL8649E_part2': [{ v: [114.48, 15.16, 115.2, 16.2], off: 2.62, f: fueros6 }],
  '4195405XL8649E_part3': [{ v: [94.2, -0.7, 92.4, -3.7], off: 0, f: fueros7 }, { v: [80, 1.3, 94.2, -0.7], off: 0, f: fueros7lado }],
  '002500700XL86F_part4': [{ v: [275.3, -211.7, 282.3, -224.2], off: 0, f: artal47 }],
  '4498201XL8649G_part2': [{ v: [283.7, -193.9, 294.1, -190.9], off: 0, f: artal52 }],
  '4498201XL8649G_part1': [{ v: [322.6, -254.8, 294.3, -215.8], off: 0, f: muroArtal52 }],
  '4397303XL8649G_part3': [{ v: [241.6, -168.4, 244.9, -172.6], off: 0, f: artal39 }],
  '4397204XL8649E_part1': [{ v: [212.5, -99.5, 219.5, -95.5], off: 0, f: artal44 }],
  '4397204XL8649E_part5': [{ v: [219.2, -94.8, 224, -92.1], off: 0, f: artal44alta }],
  '001000700XL86G_part2': [{ v: [215.1, 291.4, 204.9, 287.5], off: 0, f: amarilla }, { v: [204.9, 287.5, 202.1, 296.3], off: 0, f: amarillaLado }],
  '4498203XL8649G_part3': [{ v: [349, -278.8, 342.2, -275], off: 0, f: artal56 }],
  '4196618XL8649E_part4': [{ v: [115.2, 16.2, 117.3, 19.5], off: 0, f: fueros4 }],
  '4196617XL8649E_part3': [{ v: [117.3, 19.5, 119.8, 23.2], off: 0, f: carniceria }],
  '4195404XL8649E_part2': [{ v: [92.4, -3.7, 90.5, -6.7], off: 0, f: fueros9 }],
  '4096602XL8649E_part1': [{ v: [72.3, -29.8, 68.9, -32.7], off: 0, f: fueros15 }],
  '4097709XL8649E_part2': [{ v: [-13, -113.1, -13.8, -109.4], off: 0, f: muela34 }],
  '4097720XL8649E_part1': [{ v: [-27.9, -63.3, -29.3, -59.1], off: 0, f: muela8 }],
  '4294821XL8649C_part2': [{ v: [126.3, 237, 129.8, 239.9], off: 0, f: portonMorado }],
  '4197103XL8649E_part1': [{ v: [56, -142.9, 54.7, -150.8], off: 0, f: cobertizoFrente }, { v: [39.9, -148.9, 41.2, -142.2], off: 0, f: cobertizoOeste }],
  '4197105XL8649E_part1': [{ v: [42.3, -137.8, 43.7, -133.4], off: 0, f: travesia }],
  '4294824XL8649C_part1': [{ v: [103.4, 220.6, 121.3, 230.3], off: 0, f: nave24 }],
  '4294817XL8649C_part1': [{ v: [152.2, 253.3, 161.3, 258.2], off: 0, f: hastialLadrillo }],
  '4294818XL8649C_part1': [{ v: [161.1, 217.6, 160.8, 225.6], off: 0, f: parra }],
  '4294815XL8649C_part4': [{ v: [204.2, 244.9, 205.2, 240.4], off: 0, f: estructura22 }],
  '50140A00800037_part1': [{ v: [498.2, -396.8, 509.6, -406.6], off: 0, f: naveCurva }],
  '50140A00800103_part1': [{ v: [453.3, -177.1, 464.4, -184], off: 0, f: naveUnAgua }],
};

/** Monta la fachada si está hecha a mano. Devuelve falso si no lo está. */
export function detallar(id: string, m: Malla, P: Pared, c: Ctx, g: (s: number) => number): boolean {
  const lados = DETALLES[id]; if (!lados) return false;
  const [ex, , ez] = P.en(P.L, 0, 0);
  // La izquierda vista desde la calle es el final de la arista.
  const q = lados.find(({ v }) => Math.hypot(ex - v[0], ez - v[1]) < 0.3 && Math.hypot(P.x - v[2], P.z - v[3]) < 0.3);
  if (!q) return false;
  q.f(new Kit(m, P, c, g(P.L / 2), q.off));
  return true;
}
