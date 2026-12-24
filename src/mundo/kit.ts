/** Piezas para modelar edificios singulares: muros con aparejo, cornisas, cubiertas, arcos y rejas. */
import { Color, ShapeUtils, Vector2 } from 'three';
import { azar } from '../datos';
import { Malla, MAT, matiz, type V3 } from './malla';
import type { Segmento } from './edificios';

export type P2 = [number, number];
export const PIEDRA = '#cbbb9f', SILLAR = '#cdb994', LADRILLO = '#b98a62', LADRILLO_TORRE = '#c69670', TEJA = '#a87a5c';
export const PIZARRA = '#3b4047', HUECO = '#2a2724', FORJA = '#1f1d1b', MADERA = '#6b4a32', AZUL = '#7f9fb5', ANIL = '#3f7fd0';
export const REVOCO = '#cfc3ac';
export const ARRIBA: V3 = [0, 1, 0];
// Tipos de aparejo del sombreador: 1 sillar, 2 mampostería, 3 revoco, 4 ladrillo.
export const SILLERIA = 1, MAMPOSTERIA = 2, ENLUCIDO = 3, DE_LADRILLO = 4;


export function kit(m: Malla, d: Malla, segmentos: Segmento[], piedras: string[] = []) {
  const PIEDRAS = new Set([...piedras, SILLAR, PIEDRA, '#dcc79d', '#e0cda6', '#cbb08a', '#d8c4a0', '#cdb68a', '#b79a68', '#b9b2a6', '#c3bcb0', '#b9ab93', '#bdb3a2', '#b3a07e']);
  const deColor = (c: string | Color): number => { const k = typeof c === 'string' ? c : ''; return PIEDRAS.has(k) ? MAT.piedra : k === FORJA || k === PIZARRA ? MAT.metal : k === HUECO || k === '#3d4a57' ? MAT.vidrio : k === MADERA || k === AZUL || k === '#4b3222' || k === '#4d5238' ? MAT.madera : k === TEJA || k === '#8e4a42' ? MAT.teja : MAT.enfoscado; };
  // ---------- piezas ----------
  const muro = (a: P2, b: P2, a0: number, b0: number, a1: number, b1: number, c: string | Color, tipo: number, fuera?: V3) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 1e-3) return;
    m.marco = { ox: a[0], oz: a[1], ux: (b[0] - a[0]) / L, uz: (b[1] - a[1]) / L, tipo, L };
    m.quad([a[0], a0, a[1]], [b[0], b0, b[1]], [b[0], b1, b[1]], [a[0], a1, a[1]], c, fuera);
    m.marco = null;
  };
  const haciaFuera = (r: P2[], k: number): V3 => {
    const a = r[k], b = r[(k + 1) % r.length], nx = b[1] - a[1], nz = -(b[0] - a[0]);
    let s = 0;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1];
    return s > 0 ? [nx, 0, nz] : [-nx, 0, -nz];
  };
  const muros = (r: P2[], y0: number, y1: number, c: string, tipo: number, choca = true) => r.forEach((a, k) => {
    const b = r[(k + 1) % r.length];
    muro(a, b, y0, y0, y1, y1, c, tipo, haciaFuera(r, k));
    if (choca) segmentos.push([a[0], a[1], b[0], b[1]]);
  });
  const ensanchar = (r: P2[], v: number): P2[] => r.map((p, k) => {
    const n1 = haciaFuera(r, (k + r.length - 1) % r.length), n2 = haciaFuera(r, k);
    const l1 = Math.hypot(n1[0], n1[2]) || 1, l2 = Math.hypot(n2[0], n2[2]) || 1;
    const ax = n1[0] / l1, az = n1[2] / l1, bx = n2[0] / l2, bz = n2[2] / l2;
    const f = v / Math.max(0.35, 1 + ax * bx + az * bz);
    return [p[0] + (ax + bx) * f, p[1] + (az + bz) * f];
  });
  // Banda que sobresale del muro: cornisas, impostas y aleros.
  const banda = (r: P2[], y0: number, y1: number, v: number, c: string) => {
    m.mat = deColor(c);
    const e = ensanchar(r, v);
    e.forEach((a, k) => {
      const b = e[(k + 1) % e.length], i = r[k], j = r[(k + 1) % r.length];
      m.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], c, haciaFuera(r, k));
      m.quad([i[0], y0, i[1]], [j[0], y0, j[1]], [b[0], y0, b[1]], [a[0], y0, a[1]], c, [0, -1, 0]);
      m.quad([i[0], y1, i[1]], [j[0], y1, j[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], c, ARRIBA);
    });
    m.mat = MAT.liso;
  };
  const cornisa = (r: P2[], y: number, c: string) => { for (let i = 0; i < 3; i++) banda(r, y - 0.6 + i * 0.2, y - 0.4 + i * 0.2, 0.12 * (i + 1), c); };
  // Faldones desde el contorno hasta un punto (cubierta a varias aguas).
  const aPunta = (r: P2[], y: number, punta: V3, c: string, vuelo = 0.45) => {
    const e = ensanchar(r, vuelo); m.mat = MAT.teja;
    e.forEach((a, k) => {
      const b = e[(k + 1) % e.length];
      m.tri([a[0], y, a[1]], [b[0], y, b[1]], punta, matiz(c, azar(k + a[0]), 0.05), ARRIBA);
      m.quad([a[0], y - 0.15, a[1]], [b[0], y - 0.15, b[1]], [b[0], y, b[1]], [a[0], y, a[1]], '#7a553f', haciaFuera(r, k));
    });
    m.mat = MAT.liso;
  };
  // Cuadrilátero con cumbrera de p a q (los lados 0-1 y 2-3 son los largos).
  const dosAguas = (r: [P2, P2, P2, P2], y: number, p: P2, q: P2, yc: number, c: string, vuelo = 0.45) => {
    const e = ensanchar(r, vuelo), v = (a: P2, h: number): V3 => [a[0], h, a[1]]; m.mat = MAT.teja;
    m.quad(v(e[0], y), v(e[1], y), v(q, yc), v(p, yc), matiz(c, 0.3), ARRIBA);
    m.quad(v(e[2], y), v(e[3], y), v(p, yc), v(q, yc), matiz(c, 0.7), ARRIBA);
    m.tri(v(e[1], y), v(e[2], y), v(q, yc), matiz(c, 0.5), ARRIBA);
    m.tri(v(e[3], y), v(e[0], y), v(p, yc), matiz(c, 0.5), ARRIBA);
    e.forEach((a, k) => { const b = e[(k + 1) % 4]; m.quad(v(a, y - 0.15), v(b, y - 0.15), v(b, y), v(a, y), '#7a553f', haciaFuera(r, k)); });
    m.mat = MAT.liso;
  };
  const inclinado = (r: P2[], ys: number[], c: string) => { m.mat = deColor(c);
    const vs = r.map(([x, z]) => new Vector2(x, z));
    for (const [i, j, k] of ShapeUtils.triangulateShape(vs, []))
      m.tri([r[i][0], ys[i], r[i][1]], [r[j][0], ys[j], r[j][1]], [r[k][0], ys[k], r[k][1]], c, ARRIBA);
    m.mat = MAT.liso;
  };
  const poligono = (cx: number, cz: number, r: number, n: number, giro = 0): P2[] =>
    Array.from({ length: n }, (_, k) => { const a = giro + (k / n) * Math.PI * 2; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; });
  const tronco = (cx: number, cz: number, r0: number, r1: number, y0: number, y1: number, n: number, giro: number, c: string, tipo = 0) => {
    const a = poligono(cx, cz, r0, n, giro), b = poligono(cx, cz, r1, n, giro);
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n, L = Math.hypot(a[j][0] - a[k][0], a[j][1] - a[k][1]);
      m.marco = tipo ? { ox: a[k][0], oz: a[k][1], ux: (a[j][0] - a[k][0]) / L, uz: (a[j][1] - a[k][1]) / L, tipo, L } : null;
      m.quad([a[k][0], y0, a[k][1]], [a[j][0], y0, a[j][1]], [b[j][0], y1, b[j][1]], [b[k][0], y1, b[k][1]], c, haciaFuera(a, k));
      m.marco = null;
    }
  };

  // Plano de fachada: s de izquierda a derecha visto desde fuera, y la altura, v lo que sobresale.
  const plano = (izq: P2, der: P2, y: number) => {
    const L = Math.hypot(der[0] - izq[0], der[1] - izq[1]), ux = (der[0] - izq[0]) / L, uz = (der[1] - izq[1]) / L, n: V3 = [-uz, 0, ux];
    const en = (s: number, h: number, v: number): V3 => [izq[0] + ux * s + n[0] * v, y + h, izq[1] + uz * s + n[2] * v];
    const rect = (s0: number, s1: number, h0: number, h1: number, v: number, c: string) => { d.mat = deColor(c); d.quad(en(s0, h0, v), en(s1, h0, v), en(s1, h1, v), en(s0, h1, v), c, n); };
    const caja = (s0: number, s1: number, h0: number, h1: number, v: number, c: string) => {
      rect(s0, s1, h0, h1, v, c);
      d.quad(en(s0, h1, 0), en(s1, h1, 0), en(s1, h1, v), en(s0, h1, v), c, ARRIBA);
      d.quad(en(s0, h0, 0), en(s1, h0, 0), en(s1, h0, v), en(s0, h0, v), c, [0, -1, 0]);
      d.quad(en(s0, h0, 0), en(s0, h0, v), en(s0, h1, v), en(s0, h1, 0), c, [-ux, 0, -uz]);
      d.quad(en(s1, h0, 0), en(s1, h0, v), en(s1, h1, v), en(s1, h1, 0), c, [ux, 0, uz]);
    };
    const arco = (s: number, w: number, h0: number, h1: number, v: number, c: string) => {
      const r = w / 2, hr = h1 - r; d.mat = deColor(c);
      if (hr > h0) rect(s - r, s + r, h0, hr, v, c);
      for (let i = 0; i < 20; i++) {
        const a = (Math.PI * i) / 20, b = (Math.PI * (i + 1)) / 20;
        d.tri(en(s, hr, v), en(s + Math.cos(a) * r, hr + Math.sin(a) * r, v), en(s + Math.cos(b) * r, hr + Math.sin(b) * r, v), c, n);
      }
    };
    const reja = (s0: number, s1: number, h0: number, h1: number, v: number, paso = 0.14) => {
      for (let s = s0; s <= s1 + 1e-3; s += paso) rect(s - 0.012, s + 0.012, h0, h1, v, FORJA);
      for (const h of [h0, h1 - 0.03]) rect(s0, s1, h, h + 0.03, v, FORJA);
    };
    const balcon = (s: number, w: number, h: number) => {
      caja(s - w / 2, s + w / 2, h - 0.12, h, 0.55, '#bdb3a2');
      reja(s - w / 2, s + w / 2, h, h + 1.0, 0.54);
      for (const q of [s - w / 2, s + w / 2]) for (let v = 0.08; v < 0.55; v += 0.14)
        d.quad(en(q, h, v), en(q, h, v + 0.02), en(q, h + 1, v + 0.02), en(q, h + 1, v), FORJA, [ux, 0, uz]);
    };
    return { L, en, rect, caja, arco, reja, balcon };
  };


  /** Muro con huecos en arco de verdad: se ve el fondo por ellos. vanos = [centro, ancho, arranque, clave]; D = grueso del muro. */
  const arcada = (izq: P2, der: P2, y: number, h0: number, h1: number, vanos: number[][], D: number, c: string, tipo: number) => {
    const L = Math.hypot(der[0] - izq[0], der[1] - izq[1]), ux = (der[0] - izq[0]) / L, uz = (der[1] - izq[1]) / L, n: V3 = [-uz, 0, ux];
    const p = (s: number): P2 => [izq[0] + ux * s, izq[1] + uz * s], q = (s: number, h: number, v: number): V3 => [izq[0] + ux * s + n[0] * v, y + h, izq[1] + uz * s + n[2] * v];
    let s0 = 0;
    const paño = (a: number, b: number, ha: number, hb: number) => { m.mat = MAT.piedra; muro(p(a), p(b), y + ha, y + hb, y + h1, y + h1, c, tipo, n); };
    for (const [sc, w, hb, ht] of vanos) {
      const r = w / 2, yr = ht - r, N = 12;
      paño(s0, sc - r, h0, h0); if (hb > h0) { m.mat = MAT.piedra; muro(p(sc - r), p(sc + r), y + h0, y + h0, y + hb, y + hb, c, tipo, n); }
      let ant: P2 = [sc - r, yr];
      const jamba = (a: P2, b: P2, f: V3) => { m.mat = MAT.piedra; m.quad(q(a[0], a[1], 0), q(b[0], b[1], 0), q(b[0], b[1], -D), q(a[0], a[1], -D), c, f); };
      jamba([sc - r, hb], [sc - r, yr], [ux, 0, uz]); jamba([sc + r, hb], [sc + r, yr], [-ux, 0, -uz]);
      for (let k = 1; k <= N; k++) { const a = Math.PI - (Math.PI * k) / N, e: P2 = [sc + Math.cos(a) * r, yr + Math.sin(a) * r]; paño(ant[0], e[0], ant[1], e[1]); jamba(ant, e, [0, -1, 0]); ant = e; }
      s0 = sc + r;
    }
    paño(s0, L, h0, h0); m.mat = MAT.liso;
  };
  return { muro, muros, haciaFuera, ensanchar, banda, cornisa, aPunta, dosAguas, inclinado, poligono, tronco, plano, arcada };
}
