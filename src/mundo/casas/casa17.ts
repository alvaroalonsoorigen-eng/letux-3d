/**
 * Casa nº 17 de la calle Santiago Mínguez (parcela 4195826): ladrillo ocre a cara vista.
 *
 * Las medidas salen de rectificar la foto con la propia retícula del ladrillo (soga de 24 cm más junta):
 * todos los huecos caen en medias sogas y en hiladas enteras, igual que en la obra real.
 * En la foto el alero queda a unos 5,1 m de la calle; si el modelo lo pone más alto, `reparto` añade
 * hiladas en los paños ciegos y muy pocas en los huecos, para no deformar puertas y ventanas.
 */
import { Color } from 'three';
import { azar } from '../../datos';
import { MAT, type Malla, type V3 } from '../malla';
import type { Pared } from '../pared';

type P2 = [number, number];
/** Hueco u objeto que interrumpe el ladrillo. `fondo` > 0: hueco de verdad, con jambas de ladrillo. */
type Corte = { s0: number; s1: number; y0: number; y1: number; fondo: number };

const HILADA = 0.07, JUNTA = 0.011, REHUNDIDO = 0.008, SARDINEL = 0.2476, BAJO_TABLA = 0.036;
const ALTO_FOTO = 5.1;
const MORTERO = '#7f6c54', CREMA = '#d6cfb8', NEGRO = '#17181a';

/** Azar determinista entre -1 y 1. */
const az = (k: string) => azar('casa17' + k) * 2 - 1;

const tinte = new Color();
function tono(base: string, k: number, calor = 0): Color {
  tinte.set(base);
  return tinte.setRGB(tinte.r * k * (1 + calor), tinte.g * k, tinte.b * k * (1 - calor * 1.6));
}

/** Tubo de `n` caras que recorre los puntos (s, y, d). */
function tubo(m: Malla, P: Pared, pts: V3[], r: number, n: number, c: Color | string, tapas = false) {
  const anillos: V3[][] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let t: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l = Math.hypot(...t) || 1; t = [t[0] / l, t[1] / l, t[2] / l];
    const ref: V3 = Math.abs(t[2]) > 0.8 ? [0, 1, 0] : [0, 0, 1];
    let u: V3 = [t[1] * ref[2] - t[2] * ref[1], t[2] * ref[0] - t[0] * ref[2], t[0] * ref[1] - t[1] * ref[0]];
    const lu = Math.hypot(...u) || 1; u = [u[0] / lu, u[1] / lu, u[2] / lu];
    const v: V3 = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
    anillos.push(Array.from({ length: n }, (_, k): V3 => {
      const g = (2 * Math.PI * (k + 0.5)) / n, x = Math.cos(g) * r, y = Math.sin(g) * r;
      return [pts[i][0] + u[0] * x + v[0] * y, pts[i][1] + u[1] * x + v[1] * y, pts[i][2] + u[2] * x + v[2] * y];
    }));
  }
  const e = (p: V3) => P.en(p[0], p[1], p[2]);
  const fuera = (p: V3, q: V3, o: V3): V3 => {
    const x = P.en((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2), y = P.en(...o);
    return [x[0] - y[0], x[1] - y[1], x[2] - y[2]];
  };
  for (let i = 0; i + 1 < anillos.length; i++) for (let k = 0; k < n; k++) {
    const j = (k + 1) % n, A = anillos[i], B = anillos[i + 1];
    const medio: V3 = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2, (pts[i][2] + pts[i + 1][2]) / 2];
    m.quad(e(A[k]), e(A[j]), e(B[j]), e(B[k]), c, fuera(A[k], B[j], medio));
  }
  if (tapas) for (const [an, p, q] of [[anillos[0], pts[0], pts[1]], [anillos[pts.length - 1], pts[pts.length - 1], pts[pts.length - 2]]] as [V3[], V3, V3][])
    for (let k = 1; k + 1 < n; k++) m.tri(e(an[0]), e(an[k]), e(an[k + 1]), c, fuera(p, p, q));
}

/** Pieza maciza de sección (d, y) convexa o casi, extruida de s0 a s1, con testas. */
function perfil(m: Malla, P: Pared, s0: number, s1: number, sec: P2[], c: Color | string, testas = true) {
  let area = 0;
  sec.forEach((a, i) => { const b = sec[(i + 1) % sec.length]; area += a[0] * b[1] - b[0] * a[1]; });
  const giro = Math.sign(area) || 1;
  sec.forEach((a, i) => {
    const b = sec[(i + 1) % sec.length], nd = (b[1] - a[1]) * giro, ny = -(b[0] - a[0]) * giro;
    m.quad(P.en(s0, a[1], a[0]), P.en(s1, a[1], a[0]), P.en(s1, b[1], b[0]), P.en(s0, b[1], b[0]), c, [P.nx * nd, ny, P.nz * nd]);
  });
  if (!testas) return;
  for (const [s, k] of [[s0, -1], [s1, 1]]) for (let i = 1; i + 1 < sec.length; i++)
    m.tri(P.en(s, sec[0][1], sec[0][0]), P.en(s, sec[i][1], sec[i][0]), P.en(s, sec[i + 1][1], sec[i + 1][0]), c, [P.ux * k, 0, P.uz * k]);
}

/** Cotas de todos los elementos. Todo cuelga del alero, en hiladas enteras. */
function reparto(P: Pared, g: (s: number) => number, ale: number) {
  const soga = P.L / 14.375, calle = g(soga * 2.75);
  const extra = Math.max(-0.8, ale - calle - ALTO_FOTO), mas = (peso: number) => Math.round((peso * extra) / HILADA);
  const sardAlto = ale - BAJO_TABLA - SARDINEL;
  const vTop = sardAlto - HILADA * (5 + mas(0.12)), vBajo = vTop - HILADA * (14 + mas(0.14));
  const banda = vBajo - HILADA * (12 + mas(0.5)) - 0.025, bandaBajo = banda - SARDINEL;
  const pTop = bandaBajo - HILADA * 4, bTop = bandaBajo - HILADA * 7;
  const bBajo = bTop - HILADA * (16 + mas(0.06));
  return { soga, calle, sardAlto, vTop, vBajo, banda, bandaBajo, pTop, bTop, bBajo, umbral: calle + 0.1 };
}

export function fachadaCasa17(m: Malla, P: Pared, o: { g: (s: number) => number; ale: number }): void {
  const marco = m.marco, mat = m.mat;
  m.marco = null;
  const { L } = P, { g, ale } = o, R = reparto(P, g, ale), { soga } = R;
  let suelo = Infinity;
  for (let i = 0; i <= 8; i++) suelo = Math.min(suelo, g((L * i) / 8));
  const pie = suelo - 1.5;

  const alta: Corte = { s0: soga, s1: soga * 5, y0: R.vBajo, y1: R.vTop, fondo: 0.25 };
  const baja: Corte = { s0: soga * 7, s1: soga * 11, y0: R.bBajo, y1: R.bTop, fondo: 0.22 };
  const puerta: Corte = { s0: soga, s1: soga * 4.5, y0: pie, y1: R.pTop, fondo: 0.16 };
  const contador: Corte = { s0: soga * 12.5, s1: soga * 13.45, y0: R.bTop - HILADA * 5.5, y1: R.bTop - HILADA * 0.5, fondo: 0 };
  const huecos = [alta, baja, puerta];
  const pieza = (s0: number, s1: number, y0: number, y1: number): Corte => ({ s0, s1, y0, y1, fondo: 0 });
  const dintelAlta = pieza(alta.s0 - 0.05, alta.s1 + 0.045, R.vTop, R.vTop + HILADA);
  const dintelBaja = pieza(baja.s0 - 0.055, baja.s1 + 0.035, R.bTop, R.bTop + HILADA);
  const dintelPuerta = pieza(0.012, puerta.s1 + 0.02, R.pTop, R.pTop + HILADA);
  const alfeizar = pieza(0, alta.s1 + 0.045, R.vBajo - HILADA, R.vBajo);
  const alfBaja = pieza(baja.s0 - 0.04, baja.s1 + 0.04, R.bBajo - HILADA, R.bBajo);
  const cortes = [...huecos, contador, dintelAlta, dintelBaja, dintelPuerta, alfeizar, alfBaja];

  // --- Mortero: un plano rehundido con los huecos recortados y sus jambas ---
  m.mat = MAT.enfoscado;
  const j = REHUNDIDO;
  const ss = [0, L, ...huecos.flatMap((h) => [h.s0 - j, h.s1 + j])].sort((a, b) => a - b);
  const ys = [pie, ale, ...huecos.flatMap((h) => [h.y0, h.y1])].filter((y, i, t) => t.indexOf(y) === i).sort((a, b) => a - b);
  for (let a = 0; a + 1 < ss.length; a++) for (let b = 0; b + 1 < ys.length; b++) {
    const sc = (ss[a] + ss[a + 1]) / 2, yc = (ys[b] + ys[b + 1]) / 2;
    if (ss[a + 1] - ss[a] < 1e-6 || huecos.some((h) => sc > h.s0 - j && sc < h.s1 + j && yc > h.y0 && yc < h.y1)) continue;
    P.plano(m, ss[a], ss[a + 1], ys[b], ys[b + 1], -j, MORTERO);
  }
  for (const h of huecos) {
    const n: V3 = [P.ux, 0, P.uz], f = -h.fondo - 0.03;
    m.quad(P.en(h.s0 - j, h.y0, f), P.en(h.s0 - j, h.y0, -j), P.en(h.s0 - j, h.y1, -j), P.en(h.s0 - j, h.y1, f), MORTERO, n);
    m.quad(P.en(h.s1 + j, h.y0, f), P.en(h.s1 + j, h.y0, -j), P.en(h.s1 + j, h.y1, -j), P.en(h.s1 + j, h.y1, f), MORTERO, [-n[0], 0, -n[2]]);
    // Fondo cerrado y opaco, más tapas superior e inferior por detrás de dintel y alféizar.
    P.plano(m, h.s0 - j, h.s1 + j, h.y0, h.y1, f, '#1b1a18');
    m.quad(P.en(h.s0 - j, h.y1, f), P.en(h.s1 + j, h.y1, f), P.en(h.s1 + j, h.y1, -j), P.en(h.s0 - j, h.y1, -j), '#5d564a', [0, -1, 0]);
    m.quad(P.en(h.s0 - j, h.y0, f), P.en(h.s1 + j, h.y0, f), P.en(h.s1 + j, h.y0, -j), P.en(h.s0 - j, h.y0, -j), '#5d564a', [0, 1, 0]);
  }

  // --- Ladrillo a ladrillo ---
  m.mat = MAT.barro;
  const barro = (s: number, y: number, k: string): Color => {
    const alto = Math.min(1, Math.max(0, (y - R.calle) / (ale - R.calle)));
    let luz = 1 + az(k + 'l') * 0.075, calor = 0.05 * (1 - alto) + az(k + 'c') * 0.035;
    const raro = azar('casa17r' + k);
    if (raro > 0.95) { luz *= 0.9; calor += 0.05; } else if (raro < 0.06) { luz *= 1.05; calor -= 0.05; }
    // Bajo el alféizar de arriba el ladrillo se ve más anaranjado.
    if (y < alfeizar.y0 && y > alfeizar.y0 - HILADA * 1.2 && s < alfeizar.s1) { calor += 0.09; luz *= 0.97; }
    // Humedad del zócalo.
    luz *= 1 - 0.16 * Math.max(0, 1 - (y - g(s)) / 0.45);
    return tono('#d4b184', luz, calor);
  };
  const ladrillo = (s0: number, s1: number, y0: number, y1: number, k: string, atras: number) => {
    const c = barro((s0 + s1) / 2, (y0 + y1) / 2, k);
    const d = az(k + 'd') * 0.0013, gs = az(k + 'gs') * 0.0008, gy = az(k + 'gy') * 0.0006;
    const e = (s: number, y: number) => P.en(s, y, d + (s === s0 ? -gs : gs) + (y === y0 ? -gy : gy));
    const e0 = (s: number, y: number) => P.en(s, y, atras);
    const A = e(s0, y0), B = e(s1, y0), C = e(s1, y1), D = e(s0, y1);
    m.quad(A, B, C, D, c, [P.nx, 0, P.nz]);
    m.quad(D, C, e0(s1, y1), e0(s0, y1), c, [0, 1, 0]);
    m.quad(A, B, e0(s1, y0), e0(s0, y0), c, [0, -1, 0]);
    m.quad(A, D, e0(s0, y1), e0(s0, y0), c, [-P.ux, 0, -P.uz]);
    m.quad(B, C, e0(s1, y1), e0(s1, y0), c, [P.ux, 0, P.uz]);
  };
  const hilada = (y1: number, n: number, zona: string) => {
    const y0 = y1 - HILADA + JUNTA, yc = (y0 + y1) / 2;
    const tapan = cortes.filter((h) => yc > h.y0 && yc < h.y1).sort((a, b) => a.s0 - b.s0);
    // Tramos libres de la hilada, sabiendo si cada extremo es jamba de hueco.
    let libres: { a: number; b: number; ja: number; jb: number }[] = [{ a: 0, b: L, ja: 0, jb: 0 }];
    for (const h of tapan) libres = libres.flatMap((t) => {
      if (h.s1 <= t.a || h.s0 >= t.b) return [t];
      const r: typeof libres = [];
      if (h.s0 > t.a + 0.012) r.push({ a: t.a, b: h.s0, ja: t.ja, jb: h.fondo });
      if (h.s1 < t.b - 0.012) r.push({ a: h.s1, b: t.b, ja: h.fondo, jb: t.jb });
      return r;
    });
    for (const t of libres) {
      const fase = n % 2 ? 0.5 : 0;
      for (let q = -1; q < 16; q++) {
        const i0 = (q + fase) * soga, i1 = i0 + soga;
        const a = Math.max(t.a, i0 + JUNTA / 2), b = Math.min(t.b, i1 - JUNTA / 2);
        const s0 = i0 < t.a + 1e-4 ? t.a : a, s1 = i1 > t.b - 1e-4 ? t.b : b;
        if (s1 - s0 < 0.015 || i1 < t.a + 1e-4 || i0 > t.b - 1e-4) continue;
        if (y1 < g((s0 + s1) / 2) - 0.03) continue;
        const fondo = Math.max(s0 === t.a ? t.ja : 0, s1 === t.b ? t.jb : 0);
        ladrillo(s0, s1, y0, y1, `${zona}${n}_${q}`, fondo ? -fondo - 0.02 : -REHUNDIDO - 0.004);
      }
    }
  };
  const sardinel = (y1: number, zona: string) => {
    const n = Math.round(L / HILADA), w = L / n;
    for (let i = 0; i < n; i++) {
      const caida = az(zona + i + 'y') * 0.0015;
      ladrillo(i * w + JUNTA / 2, (i + 1) * w - JUNTA / 2, y1 - SARDINEL + JUNTA + caida, y1 + caida * 0.5, zona + i, -REHUNDIDO - 0.004);
    }
  };
  sardinel(ale - BAJO_TABLA, 'A');
  const nAlto = Math.floor((R.sardAlto - R.banda) / HILADA);
  for (let i = 0; i < nAlto; i++) hilada(R.sardAlto - i * HILADA, i + 1, 'u');
  sardinel(R.banda, 'B');
  for (let i = 0; R.bandaBajo - i * HILADA > suelo - 0.03; i++) hilada(R.bandaBajo - i * HILADA, i, 'd');

  // --- Dinteles y alféizares de piedra artificial ---
  m.mat = MAT.piedra;
  const dintel = (q: Corte, f: number, sale: number, c: string) => perfil(m, P, q.s0, q.s1, [
    [-f, q.y0 - 0.006], [sale - 0.006, q.y0 - 0.006], [sale, q.y0], [sale, q.y1 - 0.02], [sale - 0.012, q.y1 - 0.008], [-0.006, q.y1 - 0.003], [-f, q.y1 - 0.003],
  ], c);
  dintel(dintelAlta, alta.fondo, 0.1, CREMA);
  dintel(dintelBaja, baja.fondo, 0.065, '#c2c1b5');
  dintel(dintelPuerta, puerta.fondo, 0.065, '#cfcdbf');
  const repisa = (q: Corte, f: number, sale: number) => perfil(m, P, q.s0 + 0.001, q.s1, [
    [-f, q.y0 + 0.012], [-0.006, q.y0 + 0.012], [sale, q.y0 + 0.008], [sale, q.y1 - 0.012], [sale - 0.006, q.y1 - 0.004], [-f, q.y1 + 0.014],
  ], CREMA);
  repisa(alfeizar, alta.fondo, 0.03);
  repisa(alfBaja, baja.fondo, 0.03);
  m.con(MAT.hormigon, () => P.caja(m, puerta.s0 - 0.006, puerta.s1 + 0.006, pie, R.umbral, -puerta.fondo - 0.02, 0.012, '#8f8a7f', false));

  muroVecino(m, P, soga * 13.45, pie, R.calle, ale - BAJO_TABLA - SARDINEL * 1.2);
  ventanaAlta(m, P, alta);
  ventanaBaja(m, P, baja);
  hojaPuerta(m, P, puerta, R.umbral);
  cajaContador(m, P, contador);
  // Armario blanco de la acometida, alto y a la izquierda, sobre el mazo de cables.
  m.con(MAT.plastico, () => {
    const a = soga * 12.85, b = a + 0.21, y = R.banda + 0.34;
    P.caja(m, a, b, y, y + 0.44, 0.002, 0.13, '#dcdbd3');
    P.caja(m, a + 0.012, b - 0.012, y + 0.012, y + 0.428, 0.13, 0.136, '#e6e5de');
    m.tri(P.en(a + 0.075, y + 0.19, 0.139), P.en(a + 0.135, y + 0.19, 0.139), P.en(a + 0.105, y + 0.245, 0.139), '#d8b22c', [P.nx, 0, P.nz]);
    tubo(m, P, [[a + 0.09, y, 0.06], [a + 0.08, y - 0.16, 0.06], [a + 0.02, y - 0.33, 0.06]], 0.013, 6, NEGRO);
  });
  // Piedra vista al pie de la jamba derecha de la puerta.
  m.con(MAT.piedra, () => { for (let k = 0; k < 5; k++) P.caja(m, 0.01, puerta.s0 - 0.01 + az('pj' + k) * 0.03, R.calle + 0.02 + k * 0.15, R.calle + 0.155 + k * 0.15, 0, 0.035 + azar('pj' + k) * 0.02, tono('#9d8a70', 1 + az('pk' + k) * 0.18)); });
  placa(m, P, soga * 2.76, R.bandaBajo - HILADA * 1.28);
  cableado(m, P, R.banda, dintelPuerta.y1);

  m.marco = marco; m.mat = mat;
}

/** Persiana de lamas: cada lama es una superficie algo abombada con su ranura oscura. */
function persiana(m: Malla, P: Pared, s0: number, s1: number, y0: number, y1: number, d: number, c: string, k: string) {
  const n = Math.max(1, Math.round((y1 - y0) / 0.043)), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const y = y0 + i * h, t = tono(c, 1 + az(k + i) * 0.035);
    const sec: P2[] = [[d - 0.006, y + h * 0.2], [d + 0.003, y + h * 0.3], [d + 0.004, y + h * 0.68], [d - 0.004, y + h]];
    for (let q = 0; q < 3; q++) {
      const [a, b] = [sec[q], sec[q + 1]];
      m.quad(P.en(s0, a[1], a[0]), P.en(s1, a[1], a[0]), P.en(s1, b[1], b[0]), P.en(s0, b[1], b[0]), t, [P.nx, 0, P.nz]);
    }
    P.plano(m, s0, s1, y, y + h * 0.2, d - 0.006, '#7d817f');
  }
}

const soga17 = (L: number) => (L / 14.375) * 13.45;
/** Grueso encalado de la casa nº 15 que monta sobre el ladrillo, con zócalo azul y dos tejas de remate. */
function muroVecino(m: Malla, P: Pared, s0: number, pie: number, calle: number, top: number) {
  const n = 26, sale = 0.06, col = (y: number) => (y < calle + 1.0 ? '#3a64b0' : '#e6e1d8');
  m.mat = MAT.enfoscado;
  const borde = (i: number) => s0 + az('mv' + i) * 0.012, ys = [pie, calle + 1.0, ...Array.from({ length: n }, (_, i) => calle + 1.0 + ((top - calle - 1.0) * (i + 1)) / n)];
  for (let i = 0; i + 1 < ys.length; i++) {
    const a = i < 2 ? s0 : borde(i), b = i === 0 ? s0 : borde(i + 1), c = tono(col((ys[i] + ys[i + 1]) / 2), 1 + az('mc' + i) * 0.03);
    m.quad(P.en(a, ys[i], sale), P.en(P.L, ys[i], sale), P.en(P.L, ys[i + 1], sale), P.en(b, ys[i + 1], sale), c, [P.nx, 0, P.nz]);
    m.quad(P.en(a, ys[i], -0.01), P.en(a, ys[i], sale), P.en(b, ys[i + 1], sale), P.en(b, ys[i + 1], -0.01), c, [-P.ux, 0, -P.uz]);
  }
  P.caja(m, s0 - 0.01, P.L, top, top + 0.03, -0.01, sale + 0.01, '#b9ad97');
  m.mat = MAT.barro;
  for (const k of [0, 1]) P.caja(m, s0 - 0.02 + k * 0.1, s0 + 0.075 + k * 0.1, top + 0.028, top + 0.05, -0.01, sale + 0.045 - k * 0.02, k ? '#a98463' : '#9c7a5e');
}

function ventanaAlta(m: Malla, P: Pared, h: Corte) {
  const { s0, s1, y0, y1 } = h, d = -0.225;
  m.mat = MAT.plastico;
  persiana(m, P, s0 + 0.02, s1 - 0.02, y0 + 0.03, y1 - 0.01, d, '#cdc5b3', 'pa');
  // Lama final, guías laterales y rendija oscura por debajo.
  P.caja(m, s0 + 0.02, s1 - 0.02, y0 + 0.15, y0 + 0.177, d - 0.006, d + 0.009, '#b4b7b4');
  m.mat = MAT.vidrio;
  P.plano(m, s0, s1, y0 + 0.008, y0 + 0.17, d - 0.015, '#23272a');
  m.mat = MAT.metal;
  P.caja(m, (s0 + s1) / 2 - 0.045, (s0 + s1) / 2 + 0.045, y0 + 0.01, y0 + 0.14, d - 0.012, d - 0.002, '#9b9e9b');
  for (const [a, b] of [[s0, s0 + 0.022], [s1 - 0.022, s1]]) P.caja(m, a, b, y0 + 0.012, y1, d - 0.012, d + 0.014, '#9da19f');
  // Cerco exterior de aluminio, unos 8 cm por dentro del paramento.
  const f0 = -0.1, f1 = -0.078, cerco = '#d2d3cd';
  P.caja(m, s0, s1, y1 - 0.085, y1 - 0.004, f0, f1, cerco);
  P.caja(m, s0, s1, y1 - 0.095, y1 - 0.085, f0, f1 + 0.01, '#e2e2dc');
  for (const [a, b] of [[s0, s0 + 0.024], [s1 - 0.024, s1]]) {
    P.caja(m, a, b, y0 + 0.012, y1 - 0.095, f0, f1, cerco);
  }
  P.caja(m, s0 + 0.024, s0 + 0.031, y0 + 0.012, y1 - 0.095, f0 + 0.004, f1 - 0.006, '#3b3e3f');
}

function ventanaBaja(m: Malla, P: Pared, h: Corte) {
  const { s0, s1, y0, y1 } = h, w = s1 - s0, dv = -0.2, corte = y1 - 0.5;
  // Vidrio oscuro con visillo apenas visible, carpintería gris y persiana a medio bajar.
  m.mat = MAT.vidrio;
  P.plano(m, s0, s1, y0, corte + 0.03, dv, '#1d2224');
  m.mat = MAT.tela;
  const pliegues = 20, v0 = s0 + 0.21, v1 = s1 - 0.16;
  for (let i = 0; i < pliegues; i++) {
    const a = v0 + ((v1 - v0) * i) / pliegues, b = v0 + ((v1 - v0) * (i + 1)) / pliegues, da = i % 2 ? 0.007 : 0.013, db = i % 2 ? 0.013 : 0.007;
    m.quad(P.en(a, y0, dv + da), P.en(b, y0, dv + db), P.en(b, corte + 0.02, dv + db), P.en(a, corte + 0.02, dv + da), tono('#3a3a38', 1 + az('v' + i) * 0.35), [P.nx, 0, P.nz]);
  }
  m.mat = MAT.plastico;
  persiana(m, P, s0 + 0.012, s1 - 0.012, corte + 0.03, y1, -0.165, '#b7a78b', 'pb');
  P.caja(m, s0 + 0.012, s1 - 0.012, corte, corte + 0.032, -0.176, -0.156, '#a6a9a3');
  m.mat = MAT.metal;
  const gris = '#6c6f69';
  P.caja(m, s0, s0 + 0.15, y0 + 0.01, corte, dv, -0.17, gris);
  P.caja(m, s0 + 0.15, s0 + 0.18, y0 + 0.01, corte, dv, -0.16, '#868983');
  P.caja(m, s1 - w * 0.4, s1 - w * 0.4 + 0.032, y0 + 0.01, corte, dv, -0.165, '#868983');
  P.caja(m, s1 - 0.025, s1, y0 + 0.01, corte, dv, -0.165, gris);
  P.caja(m, s0, s1, y0 + 0.006, y0 + 0.05, dv, -0.163, gris);
  // Tras el paño izquierdo se adivinan unas lamas estrechas.
  for (let i = 0; i < 9; i++) P.caja(m, s1 - 0.15, s1 - 0.028, corte - 0.035 - i * 0.037, corte - 0.014 - i * 0.037, dv + 0.002, dv + 0.016, '#666963');

  // Reja recta: pletinas verticales de arriba abajo entre dos llantas, a ras del ladrillo (Street View, enero de 2025).
  const fin = y0 + 0.05, REJA = '#a9a69c', nB = 12;
  P.caja(m, s0 + 0.004, s1 - 0.004, y1 - 0.05, y1 - 0.022, -0.045, -0.02, REJA);
  P.caja(m, s0 + 0.004, s1 - 0.004, y0 + 0.022, y0 + 0.05, -0.045, -0.02, REJA);
  for (let i = 0; i < nB; i++) {
    const s = s0 + 0.03 + ((w - 0.06) * i) / (nB - 1);
    P.caja(m, s - 0.011, s + 0.011, y0 + 0.006, y1 - 0.004, -0.02, -0.008, tono(REJA, 1 + az('b' + i) * 0.05), false);
  }

  // Mata verde que asoma en la esquina izquierda, tras la reja.
  m.mat = MAT.hoja;
  for (let i = 0; i < 190; i++) {
    const a = 'h' + i, s = s1 - 0.05 - azar(a + 's') * (w - 0.1), y = fin + 0.03 + azar(a + 'y') * 0.42 * (0.55 + 0.45 * Math.sin((s1 - s) * 9)), d = -0.15 + azar(a + 'd') * 0.1;
    const g = azar(a + 'g') * 6.28, l = 0.035 + azar(a + 'l') * 0.03, x = Math.cos(g) * l, z = Math.sin(g) * l, u = az(a + 'u') * 0.03;
    m.quad(P.en(s, y, d), P.en(s + x / 2 - z * 0.25, y + 0.012, d + z / 2 + x * 0.25), P.en(s + x, y + u, d + z), P.en(s + x / 2 + z * 0.25, y + 0.004, d + z / 2 - x * 0.25), tono('#55803a', 1 + az(a) * 0.35), [0, 1, 0]);
  }
}

function hojaPuerta(m: Malla, P: Pared, h: Corte, y0: number) {
  const { s0, s1, y1 } = h, d = -h.fondo + 0.012, top = y1 - 0.085;
  // Listón claro bajo el dintel, separado de él por una franja en sombra.
  m.mat = MAT.metal;
  P.caja(m, s0, s1, top, top + 0.046, d, d + 0.045, '#c4c5bb');
  // Dos hojas oscuras de acanalado vertical fino, con aguas suaves de luz como en la foto.
  m.mat = MAT.plastico;
  const medio = s0 + (s1 - s0) * 0.41;
  for (const [a, b, k] of [[s0 + 0.012, medio - 0.003, 'x'], [medio + 0.003, s1 - 0.012, 'z']] as [number, number, string][]) {
    const n = Math.round((b - a) / 0.03);
    for (let i = 0; i < n; i++) {
      const x0 = a + ((b - a) * i) / n, x2 = a + ((b - a) * (i + 1)) / n, x1 = x0 + (x2 - x0) * 0.72;
      const agua = 1 + 0.2 * Math.sin(x0 * 17 + 0.6) + az('p' + k + i) * 0.2, c = tono('#54402f', agua);
      const q = (p0: number, d0: number, p1: number, d1: number) =>
        m.quad(P.en(p0, y0 + 0.012, d0), P.en(p1, y0 + 0.012, d1), P.en(p1, top, d1), P.en(p0, top, d0), c, [P.nx, 0, P.nz]);
      const xm = (x0 + x1) / 2;
      q(x0, d + 0.006, xm, d + 0.009); q(xm, d + 0.009, x1, d + 0.006); q(x1, d + 0.006, x2, d + 0.006);
    }
  }
  P.caja(m, s0, s0 + 0.012, y0, top, d - 0.01, d + 0.016, '#3c3b38');
  P.caja(m, s1 - 0.012, s1, y0, top, d - 0.01, d + 0.016, '#3c3b38');
  P.plano(m, s0, s1, y0, top, d, '#2a2927');
}

function cajaContador(m: Malla, P: Pared, h: Corte) {
  const { s0, s1, y0, y1 } = h, w = s1 - s0, a = y1 - y0;
  m.mat = MAT.plastico;
  P.caja(m, s0 + 0.002, s1 - 0.002, y0 + 0.002, y1 - 0.004, -0.02, 0.016, '#565953');
  // Tapa con canto rebajado.
  const t0 = s0 + 0.012, t1 = s1 - 0.012, b0 = y0 + 0.012, b1 = y1 - 0.014, c = '#686c65';
  const n: V3 = [P.nx, 0, P.nz], fr = 0.03, q = 0.01;
  P.plano(m, t0 + q, t1 - q, b0 + q, b1 - q, fr, c);
  m.quad(P.en(t0, b0, 0.016), P.en(t1, b0, 0.016), P.en(t1 - q, b0 + q, fr), P.en(t0 + q, b0 + q, fr), c, [n[0], -1, n[2]]);
  m.quad(P.en(t0, b1, 0.016), P.en(t1, b1, 0.016), P.en(t1 - q, b1 - q, fr), P.en(t0 + q, b1 - q, fr), c, [n[0], 1, n[2]]);
  m.quad(P.en(t0, b0, 0.016), P.en(t0 + q, b0 + q, fr), P.en(t0 + q, b1 - q, fr), P.en(t0, b1, 0.016), c, [n[0] - P.ux, 0, n[2] - P.uz]);
  m.quad(P.en(t1, b0, 0.016), P.en(t1 - q, b0 + q, fr), P.en(t1 - q, b1 - q, fr), P.en(t1, b1, 0.016), c, [n[0] + P.ux, 0, n[2] + P.uz]);
  // Visor, etiqueta, triángulo de aviso y tirador vertical.
  const v0 = s0 + w * 0.42, v1 = s0 + w * 0.78, vy = y0 + a * 0.62;
  P.caja(m, v0 - 0.006, v1 + 0.006, vy - 0.006, vy + 0.046, fr, fr + 0.005, '#868a82');
  P.plano(m, v0, v1, vy, vy + 0.04, fr + 0.0095, '#363a3a');
  P.plano(m, v0 + 0.004, v1 - 0.012, vy + 0.004, vy + 0.018, fr + 0.014, '#8b8f89');
  P.caja(m, v0 - 0.004, v1 + 0.006, y0 + a * 0.22, y0 + a * 0.55, fr, fr + 0.004, '#74786f');
  m.tri(P.en(v0 + 0.028, vy + 0.062, fr + 0.004), P.en(v0 + 0.064, vy + 0.062, fr + 0.004), P.en(v0 + 0.046, vy + 0.094, fr + 0.004), '#a3a69c', n);
  P.caja(m, s0 + w * 0.2, s0 + w * 0.28, y0 + a * 0.2, y0 + a * 0.44, fr, fr + 0.012, '#7b7f77');
  m.mat = MAT.metal;
  for (const s of [t0 + 0.018, t1 - 0.018]) for (const y of [b0 + 0.02, b1 - 0.02]) P.caja(m, s - 0.005, s + 0.005, y - 0.005, y + 0.005, fr, fr + 0.004, '#8f918b');
}

/** Placa del número. Mirando desde la calle la izquierda es s creciente: los trazos se dan ya espejados. */
function placa(m: Malla, P: Pared, sc: number, yc: number) {
  const w = 0.077, h = 0.056, r = 0.013, d = 0.012, n: V3 = [P.nx, 0, P.nz];
  m.mat = MAT.metal;
  const contorno = (e: number): P2[] => {
    const out: P2[] = [], R = r - e * 0.6;
    for (const [x, y, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 3; i++) {
      const g = ((a + i / 3) * Math.PI) / 2;
      out.push([x * (w - e - R) + Math.cos(g) * R, y * (h - e - R) + Math.sin(g) * R]);
    }
    return out;
  };
  const losa = (e: number, d0: number, d1: number, c: string) => {
    const k = contorno(e);
    k.forEach((a, i) => {
      const b = k[(i + 1) % k.length], x = a[0] + b[0], y = a[1] + b[1];
      m.quad(P.en(sc + a[0], yc + a[1], d0), P.en(sc + b[0], yc + b[1], d0), P.en(sc + b[0], yc + b[1], d1), P.en(sc + a[0], yc + a[1], d1), c, [P.ux * x, y, P.uz * x]);
      m.tri(P.en(sc, yc, d1), P.en(sc + a[0], yc + a[1], d1), P.en(sc + b[0], yc + b[1], d1), c, n);
    });
  };
  losa(0, 0, d, '#3f4244');
  losa(0.007, d, d + 0.005, '#121314');
  // Dígitos en relieve; x crece hacia la derecha del que mira.
  const z = d + 0.0055, f = z + 0.0045, blanco = '#f1f1ea';
  const trazo = (pts: P2[]) => {
    const en = (p: P2, dd: number) => P.en(sc - p[0], yc + p[1], dd);
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length], x = (a[0] + b[0]) / 2 - cx, y = (a[1] + b[1]) / 2 - cy;
      m.quad(en(a, z), en(b, z), en(b, f), en(a, f), blanco, [-P.ux * x, y, -P.uz * x]);
      if (i > 0 && i + 1 < pts.length) m.tri(en(pts[0], f), en(a, f), en(b, f), blanco, n);
    });
  };
  trazo([[-0.024, -0.03], [-0.012, -0.03], [-0.012, 0.033], [-0.024, 0.033]]);
  trazo([[-0.0242, 0.033], [-0.0242, 0.021], [-0.035, 0.014], [-0.035, 0.022]]);
  trazo([[-0.033, -0.0302], [-0.033, -0.036], [-0.003, -0.036], [-0.003, -0.0302]]);
  trazo([[0.004, 0.022], [0.038, 0.022], [0.038, 0.034], [0.004, 0.034]]);
  trazo([[0.004, 0.0218], [0.004, 0.013], [0.009, 0.013], [0.011, 0.0218]]);
  trazo([[0.026, 0.0218], [0.038, 0.0218], [0.024, -0.036], [0.011, -0.036]]);
}

function cableado(m: Malla, P: Pared, banda: number, dintel: number) {
  const { L } = P, y = banda - 0.035;
  m.mat = MAT.plastico;
  // Mazo de cables combados: van juntos en las grapas y se descuelgan entre ellas, cada uno a su aire.
  const tramos = 28, fin = -0.09;
  for (let i = 0; i < 8; i++) {
    const r = i < 4 ? 0.0115 : 0.0075, fase = azar('cf' + i) * 6.28, base = y + 0.026 - i * 0.0088, suelta = i > 5 ? 1.7 : 1;
    const pts: V3[] = [];
    for (let q = 0; q <= tramos; q++) {
      const s = fin + ((L + 0.16 - fin) * q) / tramos, tapa = 0.11 * Math.min(1, Math.max(0, (s - soga17(L) + 0.2) / 0.16)), junto = 1 - 0.6 * Math.max(0, 1 - s / 0.4);
      const comba = Math.sin(s * 2.4 + fase) * 0.011 + Math.sin(s * 5.3 + fase * 2) * 0.006;
      const cuelga = i > 4 ? 0.022 * Math.max(0, Math.sin(((s - 0.25) / 1.15) * Math.PI)) * (s > 0.25 && s < 1.4 ? 1 : 0) : 0;
      pts.push([s, y + (base - y) * junto + comba * suelta * junto - cuelga, tapa + 0.02 + (i % 3) * 0.0125 + Math.sin(s * 3.1 + fase) * 0.003]);
    }
    tubo(m, P, pts, r, 5, i === 4 ? '#2b2c2e' : NEGRO);
  }
  // Grapas: una por llaga, como marcan las muescas de la foto.
  const paso = L / 14.375;
  for (let i = 0; i < 14; i++) {
    const s = (i + 0.5) * paso + az('g' + i) * 0.012;
    P.caja(m, s - 0.0032, s + 0.0032, y - 0.026, y + 0.046, 0.0565, 0.0585, '#222325');
    P.caja(m, s - 0.0032, s + 0.0032, y + 0.042, y + 0.046, 0.002, 0.0565, '#222325');
  }
  // Tubo gris acodado del extremo izquierdo y el hilo claro que sale de él hacia la derecha.
  const yt = banda + 0.112, tubi: V3[] = [[L - 0.262, y + 0.03, 0.03], [L - 0.275, yt - 0.055, 0.03], [L - 0.305, yt - 0.02, 0.03], [L - 0.36, yt, 0.028], [L - 0.5, yt + 0.002, 0.028], [L - 0.72, yt + 0.012, 0.028]];
  tubo(m, P, tubi, 0.0125, 7, '#a39c89', true);
  P.caja(m, L - 0.735, L - 0.7, yt - 0.006, yt + 0.03, 0.002, 0.042, '#8f8977');
  P.caja(m, L - 0.46, L - 0.445, yt - 0.018, yt + 0.02, 0.002, 0.043, '#8a8578');
  const hilo: V3[] = [];
  for (let q = 0; q <= 22; q++) { const s = L - 0.72 - ((L - 0.72) * q) / 22; hilo.push([s, yt + 0.004 + az('w' + q) * 0.0035 - 0.012 * (q / 22), 0.006]); }
  tubo(m, P, hilo, 0.0028, 4, '#c8bfa6');
  // Bajante de cable junto a la medianera derecha, hasta la cajita del dintel de la puerta.
  tubo(m, P, [[-0.07, y, 0.035], [-0.055, y - 0.05, 0.03], [-0.035, y - 0.22, 0.025], [-0.012, dintel + 0.06, 0.04], [0.014, dintel - 0.012, 0.074]], 0.0045, 5, NEGRO);
  P.caja(m, 0.004, 0.044, dintel - 0.045, dintel - 0.008, 0.066, 0.092, '#3a3632');
  tubo(m, P, [[0.012, dintel - 0.04, 0.078], [-0.004, dintel - 0.1, 0.035], [-0.012, dintel - 0.32, 0.016]], 0.0045, 5, NEGRO);
}

export function aleroCasa17(m: Malla, P: Pared, o: { ale: number; vuelo: number; pendiente: number }): void {
  const marco = m.marco, mat = m.mat;
  m.marco = null;
  const { L } = P, { ale, vuelo, pendiente } = o;
  const techo = (d: number) => ale - pendiente * d;

  // --- Tablero oscuro, en tablas paralelas a la fachada ---
  m.mat = MAT.madera;
  const canto = vuelo - 0.03, tablas = 5;
  for (let i = 0; i < tablas; i++) {
    const a = -0.03 + ((canto + 0.03) * i) / tablas, b = -0.03 + ((canto + 0.03) * (i + 1)) / tablas - 0.006, baja = 0.034 + (i % 2) * 0.004;
    perfil(m, P, 0, L, [[a, techo(a) - baja], [b, techo(b) - baja], [b, techo(b) - 0.012], [a, techo(a) - 0.012]], tono('#7a4c38', 1 + az('t' + i) * 0.12), false);
  }
  // Listón liso que remata el canto y las testas del tablero.
  m.con(MAT.enfoscado, () => {
    perfil(m, P, -0.004, L + 0.004, [[canto - 0.008, techo(canto) - 0.042], [canto + 0.006, techo(canto) - 0.042], [canto + 0.006, techo(canto) - 0.008], [canto - 0.008, techo(canto) - 0.008]], '#4a3f34');
    for (const [a, b] of [[-0.004, 0.004], [L - 0.004, L + 0.004]]) perfil(m, P, a, b, [[-0.03, techo(-0.03) - 0.042], [canto, techo(canto) - 0.042], [canto, techo(canto) - 0.008], [-0.03, techo(-0.03) - 0.008]], '#4a3f34');
  });
  perfil(m, P, 0, L, [[-0.03, techo(-0.03) - 0.028], [canto, techo(canto) - 0.028], [canto, techo(canto) - 0.02], [-0.03, techo(-0.03) - 0.02]], '#3a332c', false);

  // --- Canecillos blancos moldurados ---
  // Canto por debajo del tablero según el avance: cuerpo recto, garganta, papo y punta.
  const largo = vuelo - 0.07;
  const moldura: P2[] = [[0, 0.112], [0.4, 0.11], [0.49, 0.106], [0.51, 0.062], [0.56, 0.044], [0.61, 0.044], [0.67, 0.056], [0.78, 0.078], [0.87, 0.084], [0.95, 0.076], [1, 0.054]];
  const N = 8, w = 0.033;
  for (let i = 0; i < N; i++) {
    const s = 0.05 + ((L - 0.1) * i) / (N - 1) + (i % (N - 1) ? az('k' + i) * 0.008 : 0), c = tono('#94897b', 1 + az('kc' + i) * 0.06);
    m.mat = MAT.enfoscado;
    const arriba = (d: number) => techo(d) - 0.036;
    for (let q = 0; q + 1 < moldura.length; q++) {
      const d0 = moldura[q][0] * largo - (q ? 0 : 0.012), d1 = moldura[q + 1][0] * largo, y0 = arriba(d0) - moldura[q][1], y1 = arriba(d1) - moldura[q + 1][1];
      m.quad(P.en(s - w, y0, d0), P.en(s + w, y0, d0), P.en(s + w, y1, d1), P.en(s - w, y1, d1), c, [0, -1, 0]);
      for (const k of [-1, 1]) m.quad(P.en(s + w * k, y0, d0), P.en(s + w * k, y1, d1), P.en(s + w * k, arriba(d1), d1), P.en(s + w * k, arriba(d0), d0), c, [P.ux * k, 0, P.uz * k]);
    }
    m.quad(P.en(s - w, arriba(largo) - 0.054, largo), P.en(s + w, arriba(largo) - 0.054, largo), P.en(s + w, arriba(largo), largo), P.en(s - w, arriba(largo), largo), c, [P.nx, 0, P.nz]);
  }

  // --- Tejas árabes: canales y cobijas en hiladas solapadas ---
  m.mat = MAT.barro;
  const cobijas = 14, paso = L / cobijas, dFin = vuelo + 0.06, dIni = -0.6, filas = 4, visto = (dFin - dIni) / filas;
  const teja = (sc: number, d0: number, d1: number, r0: number, r1: number, alza0: number, alza1: number, cobija: boolean, frente: boolean, c: Color, gira: number) => {
    const n = 8, f = cobija ? 0.92 : 0.62, k = cobija ? 1 : -1;
    const pt = (t: number, r: number, d: number, alza: number): V3 => {
      const a = Math.PI * (t / n);
      return P.en(sc + (d - d1) * gira + Math.cos(a) * r, techo(d) + alza + k * Math.sin(a) * r * f, d);
    };
    for (let q = 0; q < n; q++) {
      const a = Math.PI * ((q + 0.5) / n), h: V3 = [P.ux * Math.cos(a) * k, k * Math.sin(a) + (cobija ? 0.01 : 0), P.uz * Math.cos(a) * k];
      const arr: V3 = cobija ? h : [-P.ux * Math.cos(a), Math.sin(a), -P.uz * Math.cos(a)];
      m.quad(pt(q, r0, d0, alza0), pt(q + 1, r0, d0, alza0), pt(q + 1, r1, d1, alza1), pt(q, r1, d1, alza1), c, arr);
      // Canto de la boca, con el grueso del barro.
      const g = 0.013;
      m.quad(pt(q, r1, d1, alza1), pt(q + 1, r1, d1, alza1), pt(q + 1, r1 - g, d1, alza1), pt(q, r1 - g, d1, alza1), c, [P.nx, 0, P.nz]);
      if (frente) m.quad(pt(q, r1 - g, d1 - 0.16, alza1), pt(q + 1, r1 - g, d1 - 0.16, alza1), pt(q + 1, r1 - g, d1, alza1), pt(q, r1 - g, d1, alza1), c, [-arr[0], -arr[1], -arr[2]]);
    }
  };
  const pinta = (k: string) => {
    const t = azar('casa17tj' + k), base = t < 0.2 ? '#85735c' : t < 0.32 ? '#a08066' : t > 0.84 ? '#73614f' : '#917059';
    return tono(base, 1 + az(k + 'q') * 0.12);
  };
  for (let i = 0; i <= cobijas; i++) for (let q = 0; q < filas; q++) {
    const frente = q === filas - 1, d0 = dIni + visto * q - (q ? 0.07 : 0), base = dIni + visto * (q + 1);
    if (i < cobijas) {
      const k = `c${i}_${q}`, d1 = base + (frente ? az(k + 'v') * 0.014 - 0.03 : 0);
      teja((i + 0.5) * paso + az(k + 's') * 0.005, d0, d1, 0.074, 0.088, 0.066, 0.088, false, frente, pinta(k), 0);
    }
    const k = `t${i}_${q}`, borde = i === 0 ? 0.075 : i === cobijas ? -0.075 : 0, d1 = base + (frente ? az(k + 'v') * 0.018 - 0.004 : 0);
    if (frente) {
      // Boca de la cobija retacada con mortero, algo metida.
      const sc = i * paso + borde, dm = d1 - 0.07, r = 0.076;
      m.con(MAT.enfoscado, () => { for (let v = 0; v < 6; v++) {
        const a = (Math.PI * v) / 6, b = (Math.PI * (v + 1)) / 6, yb = techo(dm) + 0.076;
        m.tri(P.en(sc, yb - 0.004, dm), P.en(sc + Math.cos(a) * r, yb + Math.sin(a) * r * 0.92, dm), P.en(sc + Math.cos(b) * r, yb + Math.sin(b) * r * 0.92, dm), '#5a5044', [P.nx, 0, P.nz]);
        }
        P.plano(m, sc - r, sc + r, techo(dm) + 0.02, techo(dm) + 0.0725, dm, '#5a5044');
      });
    }
    teja(i * paso + borde + az(k + 's') * 0.008, d0, d1, 0.07, 0.086 + az(k + 'r') * 0.004, 0.058, 0.08 + az(k + 'a') * 0.006, true, frente, pinta(k), az(k + 'g') * 0.02);
  }
  // Bajo las canales, relleno de mortero en sombra que cierra el hueco con el tablero.
  m.mat = MAT.enfoscado;
  P.plano(m, 0, L, techo(vuelo - 0.05) - 0.02, techo(vuelo - 0.05) + 0.034, vuelo - 0.05, '#463e35');

  antena(m, P, ale, pendiente);
  m.marco = marco; m.mat = mat;
}

/** Antena de TV de rejilla sobre su mástil, algo por detrás del alero. */
function antena(m: Malla, P: Pared, ale: number, pendiente: number) {
  const s = 1.46, d = -1.2, y0 = ale - pendiente * d - 0.1, y = ale + 2.55;
  m.mat = MAT.metal;
  tubo(m, P, [[s, y0, d], [s, y + 0.12, d]], 0.013, 6, '#4b4e52', true);
  const c = '#d9dad6', x = (a: number, h: number, b: number): V3 => [s + a, y + h, d + b];
  // Travesaño hacia la calle con sus dipolos y las dos rejillas del reflector en V.
  tubo(m, P, [x(0, 0, -0.08), x(-0.12, 0.02, 0.55)], 0.009, 4, c, true);
  for (let i = 0; i < 7; i++) {
    const t = 0.12 + i * 0.07, sc = -0.12 * t / 0.6;
    tubo(m, P, [x(sc - 0.09, 0.012, t), x(sc + 0.09, 0.012, t)], 0.004, 4, c);
  }
  for (const k of [-1, 1]) {
    for (let i = 0; i < 5; i++) { const t = 0.04 + i * 0.06; tubo(m, P, [x(-0.18, k * t, -0.05 + t * 0.5), x(0.18, k * t, -0.05 + t * 0.5)], 0.005, 4, c); }
    for (const q of [-0.18, 0, 0.18]) tubo(m, P, [x(q, 0, -0.06), x(q, k * 0.29, 0.09)], 0.007, 4, c);
  }
}
