import { ESTILO, type Estilo, type Sitio } from './numeros';
import { Color } from 'three';
import { azar } from '../datos';
import { Malla, MAT, matiz, type V3 } from './malla';
import type { Pared } from './pared';

/** Piezas con relieve de las fachadas. `mm` es la malla general (se ve siempre); `m`, la de detalles (solo de cerca). */
export type Hueco = { a: number; b: number; y0: number; y1: number; paso?: boolean; peldano?: boolean };
/** Color de rejas y balcones de la casa que se está levantando: negro salvo que Street View diga otra cosa. */
let FORJA = '#1d1b1a';
export const pintarForja = (c = '#1d1b1a') => { FORJA = c; };
const VIDRIO = '#20262b', BLANCO = '#e9e6de', CABLE = '#161616';
type C = Color | string;
const tono = (c: C, k: number) => (typeof c === 'string' ? new Color(c) : c.clone()).multiplyScalar(k);

export function barra(m: Malla, P: Pared, s: number, y0: number, y1: number, d: number, r: number, c: C) {
  P.lamina(m, s - r, y0, y1, d - r, d + r, c); P.lamina(m, s + r, y0, y1, d - r, d + r, c);
  P.plano(m, s - r, s + r, y0, y1, d + r, c);
}

/** Jambas, dintel, antepecho y fondo de un hueco. */
export function caja_(mm: Malla, P: Pared, h: Hueco, prof: number, pared: C, fondo: C, matFondo: number, umbral: C = pared) {
  const { a, b, y0, y1 } = h, e = (s: number, y: number, d: number) => P.en(s, y, d);
  mm.con(MAT.enfoscado, () => {
    mm.quad(e(a, y0, 0), e(a, y0, -prof), e(a, y1, -prof), e(a, y1, 0), pared, [P.ux, 0, P.uz]);
    mm.quad(e(b, y0, 0), e(b, y0, -prof), e(b, y1, -prof), e(b, y1, 0), pared, [-P.ux, 0, -P.uz]);
    mm.quad(e(a, y1, 0), e(b, y1, 0), e(b, y1, -prof), e(a, y1, -prof), pared, [0, -1, 0]);
    mm.quad(e(a, y0, 0), e(b, y0, 0), e(b, y0, -prof), e(a, y0, -prof), umbral, [0, 1, 0]);
  });
  mm.con(matFondo, () => P.plano(mm, a, b, y0, y1, -prof, fondo));
}

export function recercado(m: Malla, P: Pared, h: Hueco, w: number, c: C, conPie: boolean, sal = 0.022, mat: number = MAT.enfoscado) {
  m.con(mat, () => {
    P.caja(m, h.a - w, h.a, h.y0 - (conPie ? 0 : w), h.y1 + w, 0, sal, c);
    P.caja(m, h.b, h.b + w, h.y0 - (conPie ? 0 : w), h.y1 + w, 0, sal, c);
    P.caja(m, h.a, h.b, h.y1, h.y1 + w, 0, sal, c);
    if (!conPie) P.caja(m, h.a, h.b, h.y0 - w, h.y0, 0, sal, c);
  });
}

function marcoHoja(m: Malla, P: Pared, a: number, b: number, y0: number, y1: number, d: number, g: number, w: number, c: C, mat: number) {
  m.con(mat, () => {
    P.caja(m, a, a + w, y0, y1, d, d + g, c); P.caja(m, b - w, b, y0, y1, d, d + g, c);
    P.caja(m, a + w, b - w, y1 - w, y1, d, d + g, c); P.caja(m, a + w, b - w, y0, y0 + w, d, d + g, c);
  });
}

export function lamas(m: Malla, P: Pared, a: number, b: number, y0: number, y1: number, d: number, c: C, paso = 0.05) {
  m.con(paso > 0.07 ? MAT.cierre : MAT.persiana, () => P.plano(m, a, b, y0, y1, d + 0.01, c));
}

export type OpVentana = { reja?: boolean; persiana?: number; colorPersiana?: C; alfeizar?: C; carp: C; pared: C; prof?: number; contra?: boolean; sem: number; metal?: boolean };

export function ventanaR(mm: Malla, m: Malla, P: Pared, h: Hueco, o: OpVentana) {
  const { a, b, y0, y1 } = h, D = o.prof ?? 0.2, w = b - a, alto = y1 - y0, t = azar(o.sem);
  const visillo = t < 0.45;
  caja_(mm, P, h, D, o.pared, visillo ? '#6d6f6e' : VIDRIO, MAT.vidrio);
  const mat = o.metal ? MAT.metal : MAT.madera, d = -D + 0.012;
  marcoHoja(m, P, a, b, y0, y1, d, 0.055, 0.055, o.carp, mat);
  if (w > 0.62) m.con(mat, () => P.caja(m, (a + b) / 2 - 0.045, (a + b) / 2 + 0.045, y0 + 0.05, y1 - 0.05, d, 0.065 + d, o.carp));
  if (!o.metal && alto > 1.5) m.con(mat, () => P.caja(m, a + 0.05, b - 0.05, y0 + alto * 0.36, y0 + alto * 0.36 + 0.05, d, 0.05 + d, o.carp));
  if (visillo) m.con(MAT.tela, () => { for (const [q, r] of [[a + 0.06, a + w * 0.3], [b - w * 0.3, b - 0.06]]) P.plano(m, q, r, y0 + 0.06, y1 - 0.06, -D + 0.006, '#b9b6ad'); });
  if (o.persiana) {
    const cp = o.colorPersiana ?? BLANCO, baja = Math.max(0.12, (alto - 0.06) * o.persiana), dp = Math.min(-0.03, d + 0.075);
    lamas(m, P, a + 0.02, b - 0.02, y1 - baja, y1, dp, cp);
    m.con(MAT.plastico, () => P.caja(m, a + 0.02, b - 0.02, y1 - baja - 0.035, y1 - baja, dp, dp + 0.022, tono(cp, 0.85)));
  }
  if (o.contra) m.con(MAT.madera, () => {
    for (const [q, r] of [[a - w * 0.5, a - 0.02], [b + 0.02, b + w * 0.5]]) { P.caja(m, q, r, y0, y1, 0.02, 0.055, o.carp); for (const f of [0.12, 0.8]) P.caja(m, q + 0.02, r - 0.02, y0 + alto * f, y0 + alto * f + 0.07, 0.055, 0.07, tono(o.carp, 0.85)); }
  });
  if (o.alfeizar) m.con(MAT.piedra, () => P.caja(m, a - 0.07, b + 0.07, y0 - 0.05, y0 + 0.004, -D * 0.6, 0.07, o.alfeizar!));
  if (o.reja) reja(m, P, a, b, y0, y1, 0.09);
}

export function reja(m: Malla, P: Pared, a: number, b: number, y0: number, y1: number, d: number, c: C = FORJA) {
  m.con(MAT.metal, () => {
    const n = Math.max(3, Math.round((b - a) / 0.12)), p = (b - a) / n;
    for (let i = 0; i <= n; i++) barra(m, P, a + i * p, y0 - 0.05, y1 + 0.05, d, 0.0075, c);
    for (const y of [y0 + 0.02, (y0 + y1) / 2, y1 - 0.03]) {
      P.caja(m, a - 0.02, b + 0.02, y, y + 0.014, d - 0.016, d + 0.016, c);
      for (const s of [a - 0.02, b + 0.005]) P.caja(m, s, s + 0.015, y, y + 0.014, 0, d, c);
    }
  });
}

/** Tipos de puerta: 0 cuarterones de madera, 1 tablas viejas, 2 metálica con vidrio y barrotes, 3 cortina de calle. */
export function puertaR(mm: Malla, m: Malla, P: Pared, h: Hueco, tipo: number, c: C, pared: C, sem: number, cortina?: string) { h.paso = true;
  const D = 0.24, { a, b, y0, y1 } = h, w = b - a, H = y1 - y0, osc = tono(c, 0.72), d = -D;
  const mat = tipo === 2 ? MAT.metal : MAT.madera;
  caja_(mm, P, h, D, pared, c, mat, '#9b9488');
  marcoHoja(m, P, a, b, y0, y1, d + 0.004, 0.06, 0.06, tono(c, 0.85), mat);
  m.con(mat, () => {
    if (tipo === 0) {
      const dos = w > 1.15, hojas = dos ? [[a + 0.06, (a + b) / 2], [(a + b) / 2, b - 0.06]] : [[a + 0.06, b - 0.06]];
      for (const [q, r] of hojas) {
        P.caja(m, q + 0.006, r - 0.006, y0 + 0.02, y1 - 0.07, d + 0.004, d + 0.03, c);
        const cols = dos ? 1 : 2, cw = (r - q - 0.1) / cols;
        for (let i = 0; i < cols; i++) for (const [f0, f1] of [[0.06, 0.3], [0.36, 0.62], [0.68, 0.92]]) {
          const s0 = q + 0.05 + i * cw + 0.03, s1 = q + 0.05 + (i + 1) * cw - 0.03, v0 = y0 + H * f0, v1 = y0 + H * f1;
          P.caja(m, s0, s1, v0, v1, d + 0.03, d + 0.036, osc); P.caja(m, s0 + 0.035, s1 - 0.035, v0 + 0.035, v1 - 0.035, d + 0.036, d + 0.05, c);
        }
      }
    } else if (tipo === 1) {
      const n = Math.max(4, Math.round(w / 0.14)), k = (w - 0.12) / n;
      for (let i = 0; i < n; i++) P.caja(m, a + 0.06 + i * k + 0.004, a + 0.06 + (i + 1) * k - 0.004, y0 + 0.02 + azar(sem + i) * 0.03, y1 - 0.06, d + 0.004, d + 0.028 + azar(sem * 3 + i) * 0.006, matiz('#' + (typeof c === 'string' ? new Color(c) : c).getHexString(), azar(sem * 7 + i), 0.12));
      for (const f of [0.14, 0.78]) P.caja(m, a + 0.08, b - 0.08, y0 + H * f, y0 + H * f + 0.1, d + 0.034, d + 0.055, osc);
    } else {
      P.caja(m, a + 0.06, b - 0.06, y0 + 0.02, y0 + H * 0.34, d + 0.004, d + 0.03, c);
      P.caja(m, a + 0.14, b - 0.14, y0 + 0.1, y0 + H * 0.3, d + 0.03, d + 0.042, osc);
      P.caja(m, a + 0.06, b - 0.06, y0 + H * 0.34, y0 + H * 0.38, d + 0.004, d + 0.045, c);
    }
  });
  if (tipo === 2 || tipo === 3) {
    m.con(MAT.vidrio, () => P.plano(m, a + 0.06, b - 0.06, y0 + H * 0.38, y1 - 0.06, d + 0.008, '#3a4146'));
    m.con(MAT.metal, () => { const n = 5; for (let i = 1; i < n; i++) barra(m, P, a + 0.06 + ((w - 0.12) * i) / n, y0 + H * 0.38, y1 - 0.06, d + 0.03, 0.008, tono(c, 0.8)); });
  }
  if (tipo === 3) m.con(MAT.tela, () => {
    const cc = (cortina ?? ['#7c5a3a', '#8a7452', '#6b5a48'][Math.floor(azar(sem + 9) * 3)]).split('|'), n = Math.round(w / 0.07);
    for (let i = 0; i < n; i++) { const s = a + 0.02 + (i * (w - 0.04)) / n, q = i % 2 ? 0.02 : 0; P.caja(m, s, s + (w - 0.04) / n, y0 + 0.06, y1 - 0.03, -0.07 + q, -0.05 + q, matiz(cc[(i >> 1) % cc.length], azar(sem + i), cc.length > 1 ? 0.05 : 0.12)); }
  });
  m.con(MAT.metal, () => { const s = b - 0.13; P.caja(m, s - 0.02, s + 0.02, y0 + H * 0.45, y0 + H * 0.52, d + 0.03, d + 0.045, '#8c7a4a'); P.caja(m, s - 0.06, s + 0.01, y0 + H * 0.49, y0 + H * 0.505, d + 0.06, d + 0.08, '#8c7a4a'); });
  m.con(MAT.piedra, () => P.caja(m, a - 0.02, b + 0.02, y0 - 0.2, y0 + 0.02, -D, 0.05, '#a39c90'));
}

/** Cochera de la ficha: persiana enrollable de lamas o basculante de chapa con nervios verticales. */
let COCHERA = '';
export const elegirCochera = (v?: string) => { COCHERA = v ?? ''; };

export function portonR(mm: Malla, m: Malla, P: Pared, h: Hueco, c: C, metal: boolean, pared: C, sem: number) { h.paso = true;
  const D = 0.2, { a, b, y0, y1 } = h, w = b - a, osc = tono(c, 0.7);
  caja_(mm, P, h, D, pared, c, metal ? MAT.plastico : MAT.madera, '#8f8a80');
  if (COCHERA === 'basculante') {
    const n = Math.round(w / 0.085);
    m.con(MAT.metal, () => {
      for (let i = 0; i < n; i++) P.caja(m, a + (w * i) / n + 0.006, a + (w * (i + 1)) / n - 0.006, y0 + 0.02, y1 - 0.14, -D + 0.004, -D + 0.022, c);
      P.caja(m, a, b, y1 - 0.13, y1, -D + 0.004, -D + 0.03, osc);
      P.caja(m, (a + b) / 2 - 0.05, (a + b) / 2 + 0.05, y0 + (y1 - y0) * 0.6, y0 + (y1 - y0) * 0.6 + 0.09, -D + 0.022, -D + 0.05, '#4a4038');
    });
    return;
  }
  if (COCHERA.startsWith('chapa')) {
    // Portón de nave: chapa nervada con cerco, dos largueros y puerta de paso (chapa:centro en tanto por uno, visto desde la calle).
    const q = 1 - (Number(COCHERA.split(':')[1]) || 0.5), n = Math.round(w / 0.2), H = y1 - y0, pw = Math.min(0.85, w * 0.3), s = a + Math.max(pw / 2 + 0.1, Math.min(w - pw / 2 - 0.1, w * q)), ph = Math.min(2, H - 0.35), claro = tono(c, 1.08);
    m.con(MAT.metal, () => {
      P.plano(m, a, b, y0, y1, -D + 0.01, c);
      for (let i = 0; i < n; i++) P.caja(m, a + (w * (i + 0.3)) / n, a + (w * (i + 0.7)) / n, y0 + 0.03, y1 - 0.03, -D + 0.01, -D + 0.035, claro);
      for (const [u, v] of [[a, a + 0.07], [b - 0.07, b]]) P.caja(m, u, v, y0, y1, -D, -D + 0.07, osc);
      for (const y of [y0 + H * 0.16, y0 + ph + 0.06, y1 - 0.09]) P.caja(m, a + 0.05, b - 0.05, y, y + 0.07, -D + 0.02, -D + 0.055, osc);
      for (const u of [s - pw / 2 - 0.03, s + pw / 2]) P.caja(m, u, u + 0.03, y0 + 0.04, y0 + ph + 0.03, -D + 0.02, -D + 0.05, osc);
      P.caja(m, s - pw / 2, s + pw / 2, y0 + ph, y0 + ph + 0.03, -D + 0.02, -D + 0.05, osc); P.caja(m, s + pw / 2 - 0.13, s + pw / 2 - 0.09, y0 + 0.95, y0 + 1.1, -D + 0.03, -D + 0.09, '#33353a');
    });
    return;
  }
  if (COCHERA === 'persiana' || (metal && COCHERA !== 'hojas' && azar(sem) < 0.6)) {
    lamas(m, P, a + 0.03, b - 0.03, y0, y1, -D + 0.01, c, 0.09);
    m.con(MAT.metal, () => { for (const s of [a, b - 0.05]) P.caja(m, s, s + 0.05, y0, y1, -D, -D + 0.06, osc); });
    return;
  }
  const hojas = (w > 3.2 || (COCHERA === 'hojas' && w > 2.8)) && metal ? 3 : 2, hw = w / hojas;
  m.con(metal ? MAT.metal : MAT.madera, () => {
    for (let k = 0; k < hojas; k++) {
      const q = a + k * hw + 0.008, r = a + (k + 1) * hw - 0.008, n = Math.max(3, Math.round(hw / (metal ? 0.2 : 0.15)));
      for (let i = 0; i < n; i++) P.caja(m, q + ((r - q) * i) / n + 0.004, q + ((r - q) * (i + 1)) / n - 0.004, y0 + 0.03, y1 - 0.02, -D + 0.004, -D + 0.028, metal ? c : matiz('#' + (typeof c === 'string' ? new Color(c) : c).getHexString(), azar(sem + i * 3 + k), 0.12));
      for (const f of metal ? [0.5] : [0.1, 0.5, 0.88]) P.caja(m, q + 0.02, r - 0.02, y0 + (y1 - y0) * f, y0 + (y1 - y0) * f + 0.09, -D + 0.028, -D + 0.055, osc);
    }
    P.caja(m, a, b, y1 - 0.07, y1, -D + 0.004, -D + 0.07, osc);
  });
}

/** Media caña de teja: va de `p` a `q` (eje) con la boca hacia abajo. */
export function teja(m: Malla, p: V3, q: V3, r: number, c: C, lados = 4, boca = true) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1, vx = -dz / l, vz = dx / l;
  const L = Math.hypot(l, dy), nx = (-dx / l) * (dy / L), ny = l / L, nz = (-dz / l) * (dy / L);
  const en = (o: V3, a: number, k: number): V3 => { const s = Math.cos(a) * r * k, h = Math.sin(a) * r * k; return [o[0] + vx * s + nx * h, o[1] + ny * h, o[2] + vz * s + nz * h]; };
  for (let i = 0; i < lados; i++) {
    const a = (Math.PI * i) / lados, b = (Math.PI * (i + 1)) / lados, am = (a + b) / 2;
    m.quad(en(p, a, 1), en(p, b, 1), en(q, b, 0.86), en(q, a, 0.86), c, [vx * Math.cos(am) + nx * Math.sin(am), ny * Math.sin(am), vz * Math.cos(am) + nz * Math.sin(am)]);
    if (boca) m.tri(p, en(p, a, 1), en(p, b, 1), '#2a1d17', [-dx, -dy, -dz]);
  }
}

export function balconR(m: Malla, mm: Malla, P: Pared, s0: number, s1: number, y: number, losa: C) {
  const v = 0.55, a = Math.max(0.05, s0 - 0.28), b = Math.min(P.L - 0.05, s1 + 0.28), d = v - 0.04, H = 0.98;
  mm.con(MAT.piedra, () => { P.caja(mm, a, b, y - 0.09, y - 0.01, 0, v, losa); });
  m.con(MAT.piedra, () => { P.caja(m, a + 0.04, b - 0.04, y - 0.13, y - 0.09, 0, v - 0.05, losa); P.caja(m, a + 0.09, b - 0.09, y - 0.17, y - 0.13, 0, v - 0.12, losa); });
  m.con(MAT.metal, () => {
    for (const [yy, g] of [[y + 0.09, 0.012], [y + 0.82, 0.01], [y + H, 0.02]]) {
      P.caja(m, a + 0.02, b - 0.02, yy - g, yy + g * 0.4, d - 0.018, d + 0.018, FORJA);
      for (const x of [a + 0.02, b - 0.05]) P.caja(m, x, x + 0.03, yy - g, yy + g * 0.4, 0, d, FORJA);
    }
    const n = Math.max(4, Math.round((b - a - 0.06) / 0.115)), p = (b - a - 0.06) / n;
    for (let i = 0; i <= n; i++) barra(m, P, a + 0.03 + i * p, y - 0.01, y + H, d, i === 0 || i === n ? 0.012 : 0.0065, FORJA);
    for (const x of [a + 0.035, b - 0.035]) for (let q = 0.1; q < d - 0.05; q += 0.115) barra(m, P, x, y - 0.01, y + H, q, 0.0065, FORJA);
  });
}


/** Mazo de cables grapado a la fachada, con sus pequeñas combas. En las esquinas pasa a la altura exacta (ya, yb), la misma que usa la casa vecina: el tendido no se corta. */
export function cables(m: Malla, P: Pared, ya: number, yb: number, sem: number) {
  const L = P.L, n = Math.max(3, Math.round(L / 0.45)), r = 0.011;
  m.con(MAT.plastico, () => { for (let c = 0; c < 3; c++) {
    const yy = (i: number) => {
      const t = i / n, libre = i === 0 || i === n ? 0 : 1;
      return ya + (yb - ya) * t + c * 0.028 - libre * (0.022 * Math.abs(Math.sin(t * L * 2.1 + c)) - 0.008 * azar(sem + i * 3 + c));
    };
    const d = 0.022 + (c % 2) * 0.018;
    for (let i = 0; i < n; i++) {
      const s0 = (i * L) / n, s1 = ((i + 1) * L) / n, a = yy(i), b = yy(i + 1);
      m.quad(P.en(s0, a - r, d + r), P.en(s1, b - r, d + r), P.en(s1, b + r, d + r), P.en(s0, a + r, d + r), CABLE, [P.nx, 0, P.nz]);
      m.quad(P.en(s0, a + r, d - r), P.en(s1, b + r, d - r), P.en(s1, b + r, d + r), P.en(s0, a + r, d + r), CABLE, [0, 1, 0]);
      m.quad(P.en(s0, a - r, d - r), P.en(s1, b - r, d - r), P.en(s1, b - r, d + r), P.en(s0, a - r, d + r), CABLE, [0, -1, 0]);
    }
    for (const [sv, y, k] of [[0, ya, -1], [L, yb, 1]]) {
      const v = y + c * 0.028;
      m.quad(P.en(sv, v - r, d - r), P.en(sv, v - r, d + r), P.en(sv, v + r, d + r), P.en(sv, v + r, d - r), CABLE, [P.ux * k, 0, P.uz * k]);
    }
  } });
}

export function bajante(m: Malla, P: Pared, s: number, y0: number, y1: number, c: C) {
  const r = 0.045, n = 8, d = 0.065;
  m.con(MAT.plastico, () => {
    for (let k = 0; k < n; k++) {
      const a = (k * 2 * Math.PI) / n, b = ((k + 1) * 2 * Math.PI) / n, am = (a + b) / 2;
      m.quad(P.en(s + Math.cos(a) * r, y0, d + Math.sin(a) * r), P.en(s + Math.cos(b) * r, y0, d + Math.sin(b) * r), P.en(s + Math.cos(b) * r, y1, d + Math.sin(b) * r), P.en(s + Math.cos(a) * r, y1, d + Math.sin(a) * r), c,
        [P.ux * Math.cos(am) + P.nx * Math.sin(am), 0, P.uz * Math.cos(am) + P.nz * Math.sin(am)]);
    }
    for (let y = y0 + 0.4; y < y1; y += 1.7) P.caja(m, s - r - 0.012, s + r + 0.012, y, y + 0.03, 0, d + r + 0.006, tono(c, 0.7));
  });
}

export function contador(m: Malla, P: Pared, s: number, y: number, t: number) {
  m.con(MAT.plastico, () => { P.caja(m, s - 0.15, s + 0.15, y, y + 0.42, 0, t < 0.5 ? 0.12 : 0.025, t < 0.75 ? '#b9b8b2' : '#8b8d8c'); P.caja(m, s - 0.09, s + 0.09, y + 0.2, y + 0.36, t < 0.5 ? 0.12 : 0.025, t < 0.5 ? 0.126 : 0.031, '#5d6163'); });
}

export function antena(m: Malla, x: number, y: number, z: number, t: number) {
  const a = t * 6.28, ux = Math.cos(a), uz = Math.sin(a), c = '#8f9395';
  const tubo = (p: V3, q: V3, r: number) => { const d: V3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = Math.abs(d[1]) > 0.5; const e1: V3 = v ? [r, 0, 0] : [0, r, 0], e2: V3 = v ? [0, 0, r] : [-uz * r, 0, ux * r];
    for (const [f, g] of [[e1, e2], [e2, e1]] as const) for (const s of [1, -1]) { const o = (w: V3, k: number): V3 => [w[0] + f[0] * s + g[0] * k, w[1] + f[1] * s + g[1] * k, w[2] + f[2] * s + g[2] * k]; m.quad(o(p, -1), o(q, -1), o(q, 1), o(p, 1), c, [f[0] * s, f[1] * s, f[2] * s]); } };
  m.con(MAT.metal, () => {
    const h = y + 1.7 + t; tubo([x, y - 0.4, z], [x, h, z], 0.016);
    tubo([x - ux * 0.5, h - 0.12, z - uz * 0.5], [x + ux * 0.6, h - 0.12, z + uz * 0.6], 0.01);
    for (let k = -4; k <= 5; k++) { const px = x + ux * k * 0.11, pz = z + uz * k * 0.11, l = 0.2 - k * 0.012; m.quad([px - uz * l, h - 0.13, pz + ux * l], [px + uz * l, h - 0.13, pz - ux * l], [px + uz * l, h - 0.118, pz - ux * l], [px - uz * l, h - 0.118, pz + ux * l], c, [ux, 0, uz]); }
  });
}

// Siete segmentos por cifra: arriba, medio, abajo, izq. alta, der. alta, izq. baja, der. baja (vistos desde la calle).
const CIFRAS = ['1011111', '0000101', '1110110', '1110101', '0101101', '1111001', '1111011', '1000101', '1111111', '1111101'];
const PLACAS = { b: ['#23315c', '#edeae2', '#1f2d58'], n: ['#17181b', '#17181b', '#f0eee8'], a: ['#e6e8ea', '#26409a', '#f2f0ea'], h: ['', '', '#1c1c1e'], l: ['', '', '#b08a3c'], v: ['#23324f', '#23324f', '#f2f0ea'] };
/** Número de portal: donde diga `sitio` o, sin él, sobre la puerta. El estilo es el que se ve en las fotos del pueblo. */
export function placa(m: Malla, P: Pared, cortes: Hueco[], n: number, g: number, yCable?: number, sitio?: Sitio, est: Estilo = sitio?.est ?? ESTILO) {
  const fijo = sitio?.a !== undefined, puertas = cortes.filter((h) => h.y0 < g + (fijo ? 0.75 : 0.5)), pu = sitio?.cual !== undefined ? puertas.sort((x, y) => y.b - x.b)[sitio.cual] : puertas.sort((x, y) => (y.y1 - y.y0) - (x.y1 - x.y0))[0];
  const t = String(n), w = 0.065 * t.length + 0.05, sale = sitio?.sale ?? 0; let s: number, y: number;
  if (fijo && sitio!.en === 'pared') { s = P.L - sitio!.a!; y = g + sitio!.b!; }
  else if (!pu) return;
  else if (fijo) { const { en = 'sobre', a = 0, b = 0 } = sitio!; s = en === 'sobre' ? (pu.a + pu.b) / 2 - b : en === 'izq' ? pu.b + a : pu.a - a; y = pu.y1 + (en === 'sobre' ? a : b); }
  else {
    // El tope de 2,72 m no puede meter la placa debajo del recercado de la puerta.
    const sobre = pu.y1 + 0.26, y0 = sobre - (g + 2.72) < 0.15 ? sobre : g + 2.72; s = (pu.a + pu.b) / 2;
    // Si el mazo de cables pasa por delante, la placa sube justo por encima.
    y = yCable !== undefined && Math.abs(y0 - yCable) < 0.19 ? yCable + 0.19 : y0;
    if (cortes.some((h) => h.a < s + w && h.b > s - w && h.y0 < y + 0.09 && h.y1 > y - 0.09)) return;
  }
  const [marco, fondo, tinta] = PLACAS[est], filo = est === 'n' ? 0.004 : 0.007;
  m.con(MAT.plastico, () => {
    if (marco) P.caja(m, s - w / 2, s + w / 2, y - 0.075, y + 0.075, 0, sale + 0.012, marco);
    if (est === 'n') P.plano(m, s - w / 2 + 0.01, s + w / 2 - 0.01, y - 0.065, y + 0.065, sale + 0.0135, tinta);
    if (marco && est !== 'v') P.plano(m, s - w / 2 + filo + (est === 'n' ? 0.01 : 0), s + w / 2 - filo - (est === 'n' ? 0.01 : 0), y - 0.075 + filo + (est === 'n' ? 0.01 : 0), y + 0.075 - filo - (est === 'n' ? 0.01 : 0), sale + 0.015, fondo);
    [...t].forEach((c, i) => {
      const x = s + ((t.length - 1) / 2 - i) * 0.065, q = CIFRAS[+c], a = 0.02, h = est === 'n' ? 0.04 : 0.045, r = est === 'v' ? 0.005 : 0.0065;
      const f = (s0: number, s1: number, y0: number, y1: number) => !marco ? P.caja(m, s0, s1, y0, y1, 0, sale + 0.012, tinta) : P.plano(m, s0, s1, y0, y1, sale + 0.0175, tinta);
      [y + h, y, y - h].forEach((yy, k) => { if (q[k] === '1') f(x - a - r, x + a + r, yy - r, yy + r); });
      if (q[3] === '1') f(x + a - r, x + a + r, y, y + h); if (q[4] === '1') f(x - a - r, x - a + r, y, y + h);
      if (q[5] === '1') f(x + a - r, x + a + r, y - h, y); if (q[6] === '1') f(x - a - r, x - a + r, y - h, y);
    });
  });
}
