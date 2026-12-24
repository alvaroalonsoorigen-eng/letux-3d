// Monumentos de Letux modelados a mano a partir de fotos libres (Wikimedia Commons), la planta del
// Catastro y la ortofoto del IGN. Las alturas están estimadas a partir de las fotos, no medidas.
import { Color, ShapeUtils, Vector2 } from 'three';
import { azar } from '../datos';
import { Malla, MAT, matiz, type V3 } from './malla';
import type { Segmento } from './edificios';

type Suelo = (x: number, z: number) => number;
type P2 = [number, number];

// Parcelas del Catastro que se sustituyen por el modelo hecho a mano.
const SUSTITUIDAS = new Set([
  '4096803XL8649E', // iglesia de Nuestra Señora de las Nieves
  '4096804XL8649E', '4096805XL8649E', '4096806XL8649E', '4096807XL8649E', // palacio de los Marqueses de Lazán
  '4290401XL8649A', // ermita de la Virgen de los Dolores
]);
export const esMonumento = (id: string) => SUSTITUIDAS.has(id.split('_')[0]);

const PIEDRA = '#cbbb9f', SILLAR = '#cdb994', LADRILLO = '#b98a62', LADRILLO_TORRE = '#c69670', TEJA = '#a87a5c';
const PIZARRA = '#3b4047', HUECO = '#2a2724', FORJA = '#1f1d1b', MADERA = '#6b4a32', AZUL = '#7f9fb5', ANIL = '#3f7fd0';
const REVOCO = '#cfc3ac';
const ARRIBA: V3 = [0, 1, 0];
// Tipos de aparejo del sombreador: 1 sillar, 2 mampostería, 3 revoco, 4 ladrillo.
const SILLERIA = 1, MAMPOSTERIA = 2, ENLUCIDO = 3, DE_LADRILLO = 4;

export function mallaMonumentos(m: Malla, d: Malla, suelo: Suelo): Segmento[] {
  const segmentos: Segmento[] = [];

  const PIEDRAS = new Set([SILLAR, PIEDRA, '#dcc79d', '#e0cda6', '#cbb08a', '#d8c4a0', '#cdb68a', '#b79a68', '#b9b2a6', '#c3bcb0', '#b9ab93', '#bdb3a2', '#b3a07e']);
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
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI * i) / 10, b = (Math.PI * (i + 1)) / 10;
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
    return { n, L, en, rect, caja, arco, reja, balcon };
  };

  // ---------- iglesia de Nuestra Señora de las Nieves ----------
  {
    const A: P2 = [-26.7, 4.2], u: P2 = [0.214, -0.977], w: P2 = [-0.977, -0.214];
    const F = (s: number, t: number): P2 => [A[0] + u[0] * s + w[0] * t, A[1] + u[1] * s + w[1] * t];
    const y = suelo(...F(8, -1.5)), hondo = y - 4;
    const caja = (s0: number, s1: number, t0: number, t1: number): [P2, P2, P2, P2] => [F(s0, t0), F(s0, t1), F(s1, t1), F(s1, t0)];
    // nave, crucero, capillas del norte y sacristía
    const nave = caja(0, 12.6, 0, 14), crucero = caja(0, 16.6, 13, 24.5);
    muros(nave, hondo, y + 11, PIEDRA, MAMPOSTERIA); cornisa(nave, y + 11, LADRILLO);
    dosAguas(nave, y + 11, F(6.3, 5.5), F(6.3, 15), y + 13, TEJA);
    muros(crucero, hondo, y + 10.7, PIEDRA, MAMPOSTERIA); cornisa(crucero, y + 10.7, LADRILLO);
    aPunta(crucero, y + 10.7, [...F(8.3, 18.7)].flatMap((v, i) => (i ? [y + 13.4, v] : [v])) as V3, TEJA);
    const norte = caja(12.6, 16, 0, 13);
    muros(norte, hondo, y + 5.6, PIEDRA, MAMPOSTERIA); banda(norte, y + 5.4, y + 5.6, 0.25, LADRILLO);
    inclinado(ensanchar(norte, 0.3), [y + 7.1, y + 7.1, y + 5.6, y + 5.6], TEJA);
    muro(norte[0], norte[3], y + 5.6, y + 5.6, y + 7.1, y + 5.6, PIEDRA, MAMPOSTERIA);
    const oeste = caja(3.9, 13, 24.5, 29.7);
    muros(oeste, hondo - 3, y + 5, REVOCO, ENLUCIDO);
    inclinado(ensanchar(oeste, 0.35), [y + 6.6, y + 5, y + 5, y + 6.6], TEJA);
    muro(oeste[0], oeste[1], y + 5, y + 5, y + 6.5, y + 5, REVOCO, ENLUCIDO);
    muro(oeste[3], oeste[2], y + 5, y + 5, y + 6.5, y + 5, REVOCO, ENLUCIDO);
    const casa: P2[] = [F(16.6, 19.5), F(16.6, 24.5), F(13, 24.5), F(13, 27.2), F(14.5, 26.4), F(19, 23.7)];
    muros(casa, hondo, y + 4.6, REVOCO, ENLUCIDO); inclinado(ensanchar(casa, 0.3), casa.map(() => y + 4.7), TEJA);

    // cúpula: cimborrio octogonal con linterna
    const c = F(8.3, 18.7), giro = Math.atan2(u[1], u[0]) + Math.PI / 8;
    tronco(c[0], c[1], 4.6, 4.6, y + 11, y + 13.9, 8, giro, LADRILLO, DE_LADRILLO);
    aPunta(poligono(c[0], c[1], 4.6, 8, giro), y + 13.9, [c[0], y + 16, c[1]], TEJA, 0.35);
    tronco(c[0], c[1], 1.25, 1.25, y + 14.8, y + 17.8, 8, giro, LADRILLO_TORRE, DE_LADRILLO);
    const linterna = poligono(c[0], c[1], 1.25, 8, giro);
    linterna.forEach((a, k) => { const b = linterna[(k + 1) % 8], q = plano(b, a, y); q.arco(q.L / 2, 0.5, 15.9, 17.3, 0.02, HUECO); });
    banda(linterna, y + 17.7, y + 17.95, 0.25, LADRILLO_TORRE);
    aPunta(linterna, y + 17.95, [c[0], y + 19.1, c[1]], TEJA, 0.3);

    // torre: dos cuerpos octogonales, remate cilíndrico y chapitel de pizarra
    const T = F(2.7, 2.5), g8 = giro;
    const cuerpo = (r: number, y0: number, y1: number, hueco: [number, number, number], pilastra: boolean) => {
      const o = poligono(T[0], T[1], r, 8, g8);
      tronco(T[0], T[1], r, r, y0, y1, 8, g8, LADRILLO_TORRE, DE_LADRILLO);
      o.forEach((a, k) => {
        const b = o[(k + 1) % 8], q = plano(b, a, y0);
        q.arco(q.L / 2, hueco[0] + 0.24, hueco[1] - 0.05, hueco[2] + 0.12, 0.03, '#c99c70');
        q.arco(q.L / 2, hueco[0], hueco[1], hueco[2], 0.05, HUECO);
        if (pilastra) for (const s of [0.02, q.L - 0.22]) q.caja(s, s + 0.2, 0.2, y1 - y0 - 0.1, 0.1, '#c08f63');
      });
      banda(o, y1 - 0.3, y1 - 0.05, 0.16, '#c99c70'); banda(o, y1 - 0.05, y1 + 0.2, 0.32, LADRILLO_TORRE);
      banda(o, y0, y0 + 0.3, 0.12, '#c99c70');
    };
    cuerpo(2.15, y + 10.6, y + 16.4, [0.62, 2.1, 4.4], true);
    cuerpo(1.95, y + 16.6, y + 21, [0.72, 0.9, 3.4], true);
    tronco(T[0], T[1], 1.75, 1.75, y + 21.2, y + 22.9, 16, g8, LADRILLO_TORRE, DE_LADRILLO);
    const anillo = poligono(T[0], T[1], 1.75, 16, g8);
    anillo.forEach((a, k) => { if (k % 2) return; const b = anillo[(k + 1) % 16], q = plano(b, a, y); q.arco(q.L / 2, 0.36, 21.85, 22.25, 0.02, HUECO); });
    banda(anillo, y + 22.8, y + 23.1, 0.28, '#c99c70');
    for (const [r0, r1, a, b] of [[1.8, 1.25, 23.1, 23.7], [1.25, 0.5, 23.7, 24.3], [0.5, 0.05, 24.3, 26.2]]) tronco(T[0], T[1], r0, r1, y + a, y + b, 16, g8, PIZARRA);
    d.quad([T[0] - 0.02, y + 26, T[1]], [T[0] + 0.02, y + 26, T[1]], [T[0] + 0.02, y + 27.1, T[1]], [T[0] - 0.02, y + 27.1, T[1]], FORJA);
    d.quad([T[0] - 0.28, y + 26.65, T[1]], [T[0] + 0.28, y + 26.65, T[1]], [T[0] + 0.28, y + 26.72, T[1]], [T[0] - 0.28, y + 26.72, T[1]], FORJA);

    // portada a la plaza
    const q = plano(F(0, 0), F(16, 0), y);
    const e = 7.9;
    q.caja(e - 2.3, e + 2.3, 0.28, 5.3, 0.14, SILLAR);
    for (const s of [-2.05, 1.55]) q.caja(e + s, e + s + 0.5, 0.28, 5.1, 0.3, '#dcc79d');
    q.caja(e - 2.5, e + 2.5, 5.1, 5.7, 0.42, '#dcc79d');
    q.arco(e, 3.1, 0.28, 4.6, 0.16, '#e0cda6'); q.arco(e, 2.5, 0.28, 4.25, 0.18, AZUL);
    q.rect(e - 0.02, e + 0.02, 0.3, 4.2, 0.19, '#4c6a80');
    for (let i = 0; i < 5; i++) for (let k = 0; k < 6; k++) if (k < 5 || (i > 0 && i < 4)) q.rect(e - 1 + i * 0.5 - 0.04, e - 1 + i * 0.5 + 0.04, 0.8 + k * 0.6, 0.88 + k * 0.6, 0.195, '#3b5263');
    q.caja(e - 0.75, e + 0.75, 5.7, 7.1, 0.2, SILLAR); q.arco(e, 0.6, 5.9, 6.9, 0.22, '#8c7a5c'); q.caja(e - 0.95, e + 0.95, 7.1, 7.3, 0.3, '#dcc79d');
    for (const s of [-1.7, 1.7]) { q.caja(e + s - 0.18, e + s + 0.18, 5.7, 6.4, 0.25, SILLAR); }
    q.rect(e - 0.75, e + 0.75, 7.75, 9.75, 0.04, LADRILLO); q.arco(e, 0.95, 7.95, 9.5, 0.06, '#3d4a57');
    for (const [s, h] of [[2.1, 5], [14.4, 4.2]]) { q.rect(s - 0.42, s + 0.42, h - 0.42, h + 0.42, 0.03, SILLAR); q.rect(s - 0.3, s + 0.3, h - 0.3, h + 0.3, 0.05, HUECO); }
    for (const s of [4.4, 11.4]) { q.caja(s - 0.03, s + 0.03, 5, 5.9, 0.6, FORJA); q.caja(s - 0.16, s + 0.16, 5.6, 6.1, 0.75, '#efe2b4'); }
  }

  // ---------- palacio de los Marqueses de Lazán ----------
  {
    const N: P2 = [-29.1, 3.95], S: P2 = [-24, 37.2], y = suelo(-23, 20), alto = 9.6, bajo = 6.9;
    const OCRE = '#ab8f76', corte = 21.2, LS = Math.hypot(S[0] - N[0], S[1] - N[1]);
    const mz = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const M = mz(N, S, corte / LS), Mo = mz([-34.6, 3.95], [-31.8, 39.3], corte / LS);
    // Cuerpo principal con la galería y ala sur, más baja (Street View, enero de 2025).
    const cuerpo: [P2, P2, P2, P2] = [N, M, Mo, [-34.6, 3.95]], ala: [P2, P2, P2, P2] = [M, S, [-31.8, 39.3], Mo];
    muros(cuerpo, y - 5, y + alto, OCRE, DE_LADRILLO); cornisa(cuerpo, y + alto, OCRE);
    dosAguas(cuerpo, y + alto, [-31.6, 6.5], [-29.7, 22.3], y + alto + 1.6, TEJA, 0.5);
    muros(ala, y - 5, y + bajo, OCRE, DE_LADRILLO); banda(ala, y + bajo - 0.2, y + bajo, 0.2, OCRE);
    dosAguas(ala, y + bajo, [-29.3, 26.5], [-28.2, 36], y + bajo + 1.3, TEJA, 0.4);
    const q = plano(S, N, y), desde = (s: number) => q.L - s; // s medido desde la iglesia
    // galería aragonesa: arcos de medio punto doblados con su óculo
    q.caja(desde(corte), q.L - 0.1, 6.75, 6.9, 0.1, '#b8926a'); q.caja(desde(corte), q.L - 0.1, 8.95, 9.05, 0.08, '#b8926a');
    for (let i = 0; i < 18; i++) {
      const s = desde(0.6 + ((i + 0.5) * (corte - 1)) / 18), w = (corte - 1) / 18;
      q.arco(s, w * 0.88, 6.95, 8.75, 0.06, '#c4a07c'); q.arco(s, w * 0.68, 7.0, 8.55, 0.08, '#a88460'); q.arco(s, w * 0.5, 7.0, 8.35, 0.1, '#937252');
      q.rect(s - 0.13, s + 0.13, 7.3, 7.85, 0.11, HUECO);
    }
    // Basamento gastado: fábrica más oscura y mampostería a la vista, sin zócalo pintado.
    q.rect(0.05, q.L - 0.05, 0, 0.9, 0.02, '#a5886a');
    for (const s of [1.3, 6.5]) {
      const c = desde(s);
      q.rect(c - 0.8, c + 0.8, 1.55, 3.25, 0.03, '#cbb08a'); q.arco(c, 1.05, 1.75, 3.05, 0.05, HUECO); q.reja(c - 0.5, c + 0.5, 1.75, 2.95, 0.08);
      q.rect(c - 0.85, c + 0.85, 4.3, 6.2, 0.03, '#cdbd9f'); q.rect(c - 0.6, c + 0.6, 4.3, 6.05, 0.05, '#5a5040'); q.balcon(c, 1.8, 4.3);
    }
    const ventanaAzul = (c: number, h: number) => { q.rect(c - 0.72, c + 0.72, h, h + 1.6, 0.03, ANIL); q.rect(c - 0.45, c + 0.45, h + 0.12, h + 1.3, 0.05, '#3a2c22'); for (const o of [-0.22, 0.22]) q.rect(c + o - 0.15, c + o + 0.15, h + 0.35, h + 1.15, 0.06, '#aab4b6'); };
    ventanaAzul(desde(14.6), 4.55); ventanaAzul(desde(18.7), 4.55); ventanaAzul(desde(26), 4.5);
    const p = desde(10.6); // puerta de madera con escalones de piedra
    q.rect(p - 0.85, p + 0.85, 0.85, 3.45, 0.04, '#d8c4a0'); q.rect(p - 0.55, p + 0.55, 0.9, 3.2, 0.07, MADERA); q.rect(p - 0.012, p + 0.012, 0.9, 3.2, 0.08, '#3d2a1c');
    for (let i = 0; i < 5; i++) q.caja(p - 1.6 + i * 0.14, p + 1.6 - i * 0.14, i ? i * 0.18 : -0.4, (i + 1) * 0.18, 1.75 - i * 0.3, i % 2 ? '#b9ab93' : '#b0a28a');
    const a = desde(14.2); // puerta añil con peldaños de baldosa roja
    q.rect(a - 0.75, a + 0.75, 3.4, 4.1, 0.03, '#d8cdb8'); q.rect(a - 0.68, a + 0.68, 0.94, 3.4, 0.04, ANIL); q.rect(a - 0.5, a + 0.02, 0.96, 3.2, 0.06, '#26407e'); q.rect(a + 0.02, a + 0.5, 0.96, 3.2, 0.06, '#dfe2e2');
    for (let i = 0; i < 6; i++) q.caja(a - 0.85, a + 0.85, i ? i * 0.16 : -0.4, (i + 1) * 0.16, 1.9 - i * 0.29, i % 2 ? '#b0694c' : '#a45f45');
    const b = desde(17.7); // bodega, con su ventanuco
    q.rect(b - 0.6, b + 0.6, 0, 2.15, 0.04, '#7a5c42'); q.rect(b - 0.01, b + 0.01, 0, 2.1, 0.05, '#3d2a1c'); q.rect(b - 1.7, b + 1.7, 3.05, 3.12, 0.04, '#5b4634'); q.arco(b, 0.4, 3.15, 3.6, 0.05, HUECO);
    q.caja(desde(12.4) - 0.05, desde(12.4) + 0.05, 0, 9.3, 0.11, '#8a5a3c'); // bajante de color óxido, de arriba abajo
    { // portada de sillería con frontón y escudo
      const c = desde(24), G = '#b3a07e';
      for (const o of [-1, 1]) { q.caja(c + o * 1.75 - 0.42, c + o * 1.75 + 0.42, 0, 3.7, 0.12, G); q.caja(c + o * 1.75 - 0.5, c + o * 1.75 + 0.5, 0, 0.5, 0.18, G); }
      q.caja(c - 2.2, c + 2.2, 3.7, 4.35, 0.14, G); q.caja(c - 2.35, c + 2.35, 4.35, 4.5, 0.26, G);
      q.rect(c - 1.33, c + 1.33, 0, 3.7, 0.05, '#7d6b57');
      // Tablas en rombos concéntricos, dos hojas.
      for (const o of [-0.66, 0.66]) for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) { const w = 0.62 - i * 0.105, h = 0.6 - i * 0.1, y0 = 0.62 + k * 1.21; if (h <= 0) continue;
        const R: [number, number][] = [[o + c, y0 - h], [o + c + w, y0], [o + c, y0 + h], [o + c - w, y0]]; m.mat = MAT.madera; m.quad(q.en(R[0][0], R[0][1], 0.056 + i * 0.004), q.en(R[1][0], R[1][1], 0.056 + i * 0.004), q.en(R[2][0], R[2][1], 0.056 + i * 0.004), q.en(R[3][0], R[3][1], 0.056 + i * 0.004), i % 2 ? '#75644f' : '#8f7c66', q.n); }
      q.rect(c - 0.012, c + 0.012, 0, 3.7, 0.07, '#3d2a1c');
      for (let i = 0; i < 6; i++) q.caja(c - 1.9 + i * 0.27, c + 1.9 - i * 0.27, 4.5 + i * 0.19, 4.69 + i * 0.19, 0.12, G);
      // Escudo ovalado con cartela y corona. El blasón está gastado y no se lee: el campo va liso, solo cuartelado.
      { const oval = (rx: number, ry: number, v: number, w: number, col: string) => { m.mat = MAT.piedra; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, b = ((i + 1) / 20) * Math.PI * 2, C = 5.02;
          m.tri(q.en(c, C, w), q.en(c + Math.cos(a) * rx, C + Math.sin(a) * ry, w), q.en(c + Math.cos(b) * rx, C + Math.sin(b) * ry, w), col, q.n);
          m.quad(q.en(c + Math.cos(a) * rx, C + Math.sin(a) * ry, v), q.en(c + Math.cos(b) * rx, C + Math.sin(b) * ry, v), q.en(c + Math.cos(b) * rx, C + Math.sin(b) * ry, w), q.en(c + Math.cos(a) * rx, C + Math.sin(a) * ry, w), col, [q.n[0], Math.sin((a + b) / 2), q.n[2]]); } };
        oval(0.5, 0.52, 0.1, 0.17, '#aea592'); oval(0.4, 0.43, 0.17, 0.22, '#c3bcb0'); oval(0.33, 0.36, 0.2, 0.225, '#b3ab9d'); q.caja(c - 0.012, c + 0.012, 4.68, 5.36, 0.24, '#c3bcb0'); q.caja(c - 0.31, c + 0.31, 5.01, 5.034, 0.24, '#c3bcb0');
        q.caja(c - 0.24, c + 0.24, 5.48, 5.55, 0.25, '#c3bcb0'); for (const o of [-0.2, -0.1, 0, 0.1, 0.2]) q.caja(c + o - 0.03, c + o + 0.03, 5.55, 5.63, 0.24, '#c3bcb0'); }
      for (const o of [-2.1, 0, 2.1]) { q.caja(c + o - 0.09, c + o + 0.09, o ? 4.5 : 5.64, o ? 4.95 : 5.9, 0.2, G); q.caja(c + o - 0.15, c + o + 0.15, o ? 4.95 : 5.9, o ? 5.2 : 6.15, 0.25, G); }
    }
    for (const [s, h] of [[28.4, 4.6], [31.2, 4.6]]) { const c = desde(s); q.rect(c - 0.42, c + 0.42, h, h + 1, 0.03, '#d6c9b0'); q.rect(c - 0.28, c + 0.28, h + 0.1, h + 0.9, 0.05, HUECO); }
    for (const s of [28.2, 31]) { const c = desde(s); q.rect(c - 0.6, c + 0.6, 2.3, 3.4, 0.03, '#cfc6b4'); }

    // ala oeste en ruina: muros sin cubierta, coronación irregular
    const ruina = (r0: P2, r1: P2, h0: number, h1: number, c: string, tipo: number) => {
      const L = Math.hypot(r1[0] - r0[0], r1[1] - r0[1]), n = Math.max(1, Math.round(L / 1.3));
      const at = (k: number): P2 => [r0[0] + ((r1[0] - r0[0]) * k) / n, r0[1] + ((r1[1] - r0[1]) * k) / n];
      const h = (k: number) => y + h0 + ((h1 - h0) * k) / n + (azar(r0[0] * 3 + r1[1] * 7 + k) - 0.6) * 1.5;
      const nx = -(r1[1] - r0[1]) / L * 0.3, nz = (r1[0] - r0[0]) / L * 0.3;
      for (let k = 0; k < n; k++) {
        const p0 = at(k), p1 = at(k + 1), a1 = h(k), b1 = h(k + 1), a0 = suelo(...p0) - 1.5, b0 = suelo(...p1) - 1.5;
        const o0: P2 = [p0[0] + nx, p0[1] + nz], o1: P2 = [p1[0] + nx, p1[1] + nz];
        muro(p0, p1, a0, b0, a1, b1, c, tipo, [-nx, 0, -nz]); muro(o0, o1, a0, b0, a1, b1, c, tipo, [nx, 0, nz]);
        m.quad([p0[0], a1, p0[1]], [p1[0], b1, p1[1]], [o1[0], b1, o1[1]], [o0[0], a1, o0[1]], '#b3a07e', ARRIBA);
        const alza = (k + 1) % 3 === 0 && Math.min(a1, b1) - Math.max(suelo(...p0), y) > 4.5;
        if (alza) for (const [i, j] of [[p1, p0], [o0, o1]] as [P2, P2][]) {
          const f = plano(i, j, y); f.rect(f.L / 2 - 0.4, f.L / 2 + 0.4, 3.2, 4.4, 0.03, HUECO);
        }
        if (k === 0) muro(p0, o0, a0, a0, a1, a1, c, tipo); if (k === n - 1) muro(p1, o1, b0, b0, b1, b1, c, tipo);
      }
      segmentos.push([r0[0], r0[1], r1[0], r1[1]], [r0[0] + nx, r0[1] + nz, r1[0] + nx, r1[1] + nz]);
    };
    ruina([-53.2, 3], [-55.7, 16.3], 8, 7.4, REVOCO, ENLUCIDO); ruina([-55.7, 16.3], [-57, 27.6], 6.5, 4.8, '#c2ad88', MAMPOSTERIA);
    ruina([-53.2, 3], [-35, 5], 7.6, 8, '#c2ad88', MAMPOSTERIA); ruina([-45.9, 4.2], [-47.6, 28], 6.8, 4.6, '#c9b494', MAMPOSTERIA);
    ruina([-55.7, 16.3], [-34.4, 16], 6, 6.6, '#bd9a70', MAMPOSTERIA); ruina([-57, 27.6], [-47.6, 28], 4.4, 4.2, '#c2ad88', MAMPOSTERIA);
    ruina([-51, 29.5], [-51.6, 44.5], 4, 5.5, '#c2ad88', MAMPOSTERIA); ruina([-57.6, 29], [-60.5, 42.5], 1.6, 3.4, '#c2ad88', MAMPOSTERIA);

    // torreón: mampostería ataluzada, cuerpo alto de ladrillo con frisos en esquinilla
    const cx = -59.3, cz = 46.3, gi = Math.atan2(-9, 31) + Math.PI / 4, base = Math.max(suelo(cx, cz), suelo(cx + 3, cz - 3)), k = Math.SQRT1_2;
    tronco(cx, cz, 4.3 / k, 2.85 / k, base - 4, base + 9.3, 4, gi, '#b8a27e', MAMPOSTERIA);
    const alta = poligono(cx, cz, 2.85 / k, 4, gi), pie = poligono(cx, cz, 3.9 / k, 4, gi);
    tronco(cx, cz, 2.85 / k, 2.85 / k, base + 9.3, base + 14.4, 4, gi, '#b07d52', DE_LADRILLO);
    for (const h of [9.2, 11.2, 12, 13.6]) banda(alta, base + h, base + h + 0.16, 0.12, '#8f5f3e');
    alta.forEach((p0, i) => {
      const f = plano(alta[(i + 1) % 4], p0, base);
      f.rect(f.L / 2 - 0.12, f.L / 2 + 0.12, 9.9, 10.7, 0.03, HUECO); f.rect(f.L / 2 - 0.25, f.L / 2 + 0.25, 12.5, 13.1, 0.03, HUECO);
      for (const h of [11.45, 13.35]) for (let s = 0.15; s < f.L - 0.1; s += 0.3) f.rect(s, s + 0.15, h, h + 0.2, 0.03, '#7a4e33');
      const o = pie[(i + 1) % 4], p1 = pie[i]; segmentos.push([o[0], o[1], p1[0], p1[1]]);
    });
    aPunta(alta, base + 14.4, [cx, base + 15.4, cz], '#8e4a42', 0.4);
  }

  // ---------- ermita de la Virgen de los Dolores ----------
  {
    const c: P2 = [143.4, 534], y = suelo(163, 534.5), hondo = y - 3;
    const trebol: P2[] = [[148.3, 538.9], [147.7, 540.7], [146.4, 541.7], [144.8, 542.5], [143.5, 542.6], [141.9, 542.2], [140.3, 541.1], [139.1, 539.6], [138.9, 538.1],
      [137.4, 537.7], [135.6, 536.2], [134.9, 534.5], [134.9, 532.7], [136, 530.6], [137.6, 529.5], [139.9, 528.8], [140.9, 527], [143.1, 525.3], [145.2, 525.3], [147.3, 526.2], [148.3, 527.2], [149, 529.2]];
    muros(trebol, hondo, y + 7.3, PIEDRA, MAMPOSTERIA); cornisa(trebol, y + 7.3, SILLAR); aPunta(trebol, y + 7.3, [c[0], y + 10, c[1]], TEJA, 0.55);
    const nave: [P2, P2, P2, P2] = [[147, 538.85], [159.7, 539.45], [160.4, 529.85], [147.6, 529.15]];
    muros(nave, hondo, y + 7.3, PIEDRA, MAMPOSTERIA); cornisa(nave, y + 7.3, SILLAR);
    dosAguas(nave, y + 7.3, [146, 534], [160, 534.65], y + 9.1, TEJA);
    // hastial de la portada, más alto que la nave
    const frente: P2[] = [[160.2, 539.75], [161.3, 539.8], [162, 529.65], [160.9, 529.6]];
    muros(frente, hondo, y + 9.7, SILLAR, SILLERIA); cornisa(frente, y + 9.7, '#dcc79d'); inclinado(ensanchar(frente, 0.5), [y + 9.75, y + 9.75, y + 9.75, y + 9.75], TEJA);
    const q = plano(frente[1], frente[2], y), e = q.L / 2;
    q.caja(e - 2.4, e + 2.4, 0, 4.9, 0.12, '#cdb68a'); for (const s of [-2.25, 1.7]) q.caja(e + s, e + s + 0.55, 0, 4.8, 0.3, '#b79a68'); q.caja(e - 2.7, e + 2.7, 4.8, 5.3, 0.45, '#b79a68');
    q.arco(e, 3.1, 0, 4.2, 0.15, '#dcc79d'); q.arco(e, 2.3, 0, 3.75, 0.18, '#4b3222'); q.rect(e - 0.015, e + 0.015, 0, 3.7, 0.19, '#2c1c12');
    q.arco(e, 0.8, 5.5, 6.7, 0.05, '#8c7a5c');
    // espadaña con su campana
    const esp: P2[] = [[160.5, 531.6], [161.4, 531.65], [161.5, 530.3], [160.6, 530.25]];
    muros(esp, y + 9.6, y + 11, SILLAR, SILLERIA, false); inclinado(ensanchar(esp, 0.15), esp.map(() => y + 11.02), TEJA);
    const ce = plano(esp[1], esp[2], y); ce.arco(ce.L / 2, 0.6, 9.95, 10.75, 0.02, HUECO); ce.rect(ce.L / 2 - 0.16, ce.L / 2 + 0.16, 10.1, 10.45, 0.04, '#8a7238');
    // contrafuertes y ventanas de la nave
    for (const [a, b] of [[nave[0], nave[1]], [nave[2], nave[3]]] as [P2, P2][]) {
      const l = plano(a, b, y);
      for (const s of [4.8, 8.6]) l.caja(s - 0.35, s + 0.35, -2, 6, 0.6, SILLAR);
      for (const s of [3, 6.7, 10.5]) { l.rect(s - 0.5, s + 0.5, 4.6, 5.9, 0.03, SILLAR); l.rect(s - 0.33, s + 0.33, 4.8, 5.7, 0.05, HUECO); }
    }
    // cimborrio octogonal y linterna
    tronco(c[0], c[1], 4.3, 4.3, y + 8, y + 9.6, 8, Math.PI / 8, PIEDRA, SILLERIA);
    aPunta(poligono(c[0], c[1], 4.3, 8, Math.PI / 8), y + 9.6, [c[0], y + 11, c[1]], TEJA, 0.4);
    const li = poligono(c[0], c[1], 0.9, 8, Math.PI / 8);
    tronco(c[0], c[1], 0.9, 0.9, y + 10.2, y + 12.9, 8, Math.PI / 8, SILLAR);
    li.forEach((a, k) => { const f = plano(li[(k + 1) % 8], a, y); f.arco(f.L / 2, 0.36, 11.2, 12.5, 0.02, '#8f8a80'); });
    banda(li, y + 12.8, y + 13.05, 0.25, LADRILLO); aPunta(li, y + 13.05, [c[0], y + 13.7, c[1]], TEJA, 0.25);
    d.quad([c[0], y + 13.6, c[1] - 0.02], [c[0], y + 13.6, c[1] + 0.02], [c[0], y + 14.6, c[1] + 0.02], [c[0], y + 14.6, c[1] - 0.02], FORJA);
    d.quad([c[0], y + 14.2, c[1] - 0.25], [c[0], y + 14.2, c[1] + 0.25], [c[0], y + 14.27, c[1] + 0.25], [c[0], y + 14.27, c[1] - 0.25], FORJA);
  }

  return segmentos;
}
