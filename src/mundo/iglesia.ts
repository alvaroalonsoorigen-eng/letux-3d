// Iglesia de Nuestra Señora de las Nieves. Planta del Catastro; alturas estimadas con las fotos libres de Wikimedia Commons
// y contrastadas con el láser del IGN (nave, 12 m; torre, 25 m en una celda de 2,5 m).
import { azar } from '../datos';
import { MAT, type Malla, type V3 } from './malla';
import type { Segmento } from './edificios';
import { kit } from './kit';
import { al, APLANTILLADO, arco, cuadro, esfera, LABRADA, LADRILLO, obra, type P2, Plano, tono, torno, tubo, vano } from './obra';
import { ancho, corre, esquina, farolCorona, lados, MAMPUESTO, rebajado } from './cantera';

const PIEDRA = '#b4a289', SILLAR = ['#b8a88c', '#ac9b80', '#c0b196'], LABRA = '#baa684', LAD = '#a87a5a', LAD2 = '#b58a68', CORN = '#ad8c65', TEJAS = ['#8d7a63', '#9a836a', '#7f6f5c', '#a08468'], TEJA = '#8a7c85';
const AZUL = '#717e8b', AZUL2 = '#4c617a', NEGRO = '#1c1d1f', PIZARRA = '#474c53', SOMBRA = '#241e19';

export function iglesia(m: Malla, d: Malla, suelo: (x: number, z: number) => number, segs: Segmento[]) {
  const K = kit(m, d, segs), O = obra(m, d);
  const A: P2 = [-26.7, 4.2], u: P2 = [0.214, -0.977], w: P2 = [-0.977, -0.214];
  const F = (s: number, t: number): P2 => [A[0] + u[0] * s + w[0] * t, A[1] + u[1] * s + w[1] * t];
  const y = suelo(...F(8, -6)) + 0.78, calle = y - 0.47, hondo = -5; // `y` es el umbral de la puerta, tres peldaños sobre la plaza
  const caja = (s0: number, s1: number, t0: number, t1: number): [P2, P2, P2, P2] => [F(s0, t0), F(s0, t1), F(s1, t1), F(s1, t0)];
  const muro = (r: P2[], h0: number, h1: number, c: string, tipo: number, salvo: number[] = []) => { lados(r, y, calle + 0.2).forEach((P, k) => { if (!salvo.includes(k)) P.con(m, tipo, () => P.rect(m, 0, P.L, h0, h1, 0, c)); }); r.forEach((a, k) => { const b = r[(k + 1) % r.length]; segs.push([a[0], a[1], b[0], b[1]]); }); };
  const alero = (r: P2[], h: number, v: number, salvo: number[] = [], pend = 0.27) => lados(r, y).forEach((P, k) => { if (!salvo.includes(k)) O.tejas(P, -v, P.L + v, h, v + 0.07, pend, TEJAS); });

  // ---------- cuerpos ----------
  const nave = caja(0, 12.6, 0, 14), crucero = caja(0, 16.6, 13, 24.5), H = 10.92;
  const CORNISA: P2[] = [[0, 0], [0.05, 0.01], [0.07, 0.08], [0.17, 0.24], [0.17, 0.27], [0.22, 0.29], [0.24, 0.52], [0.27, 0.54], [0.27, 0.8], [0.45, 0.8], [0.47, 0.9]];
  muro(nave, hondo, H, PIEDRA, MAMPUESTO, [3]); corre(m, nave, CORNISA, y + H, CORN, APLANTILLADO);
  lados(nave, y).forEach((P, k) => { if (k !== 1) P.con(k === 3 ? m : d, LADRILLO, () => { const n = Math.round(P.L / 0.39); for (let i = 0; i <= n; i++) { const s = (P.L * i) / n; P.caja(k === 3 ? m : d, s - 0.09, s + 0.09, H + 0.55, H + 0.8, 0.27, 0.43, tono(LAD2, al(i * 3.7 + k), 0.16)); } }); });
  K.dosAguas(nave, y + H + 0.92, F(6.3, 5.5), F(6.3, 15), y + H + 2.7, TEJA, 0.5); alero(nave, H + 0.88, 0.48, [1]);
  muro(crucero, hondo, 11.1, PIEDRA, MAMPUESTO); corre(m, crucero, CORNISA.slice(0, 7), y + 11.1, CORN, APLANTILLADO);
  { const c = F(8.3, 18.7); K.aPunta(crucero, y + 11.65, [c[0], y + 14.6, c[1]], TEJA, 0.42); alero(crucero, 11.62, 0.4); }
  // Capilla del norte: delante, cuerpo bajo con su tejadillo; detrás, el bloque de mampostería más alto.
  const baja = caja(12.6, 16, 0, 4), alta = caja(12.6, 15.7, 4, 13);
  muro(baja, hondo, 5.55, PIEDRA, MAMPUESTO, [3]); corre(m, baja, [[0, 0], [0.06, 0.02], [0.06, 0.08], [0.13, 0.1], [0.13, 0.16], [0.2, 0.18], [0.2, 0.24]], y + 5.5, CORN, LADRILLO);
  K.inclinado([F(12.6, -0.28), F(12.6, 4), F(16.25, 4), F(16.25, -0.28)], [y + 5.76, y + 7.15, y + 7.15, y + 5.76], TEJA);
  { const P = new Plano(F(12.6, 0), F(16, 0), y); O.tejas(P, 0, 3.6, 5.74, 0.3, 0.32, TEJAS, 0.092, 0.9); }
  { const P = new Plano(F(16, 0), F(16, 4), y, calle); P.con(m, MAMPUESTO, () => m.tri(P.en(0, 5.5, 0), P.en(4, 5.5, 0), P.en(4, 7.1, 0), PIEDRA, P.n)); }
  muro(caja(12.62, 13.15, 1.2, 1.7), 5.5, 7, PIEDRA, MAMPUESTO);
  muro(alta, hondo, 9.4, PIEDRA, MAMPUESTO);
  { const P = new Plano(F(12.6, 4), F(15.7, 4), y, calle); P.con(m, MAMPUESTO, () => m.tri(P.en(0, 9.4, 0), P.en(3.1, 9.4, 0), P.en(0, 10.4, 0), PIEDRA, P.n)); esquina(m, P, 3.1, -1, 5.6, 9.4, SILLAR);
    K.inclinado([F(12.6, 3.8), F(12.6, 13), F(16.05, 13), F(16.05, 3.8)], [y + 10.52, y + 10.52, y + 9.38, y + 9.38], TEJA); m.con(MAT.teja, () => m.quad(P.en(0, 10.38, 0.2), P.en(3.45, 9.24, 0.2), P.en(3.45, 9.38, 0.2), P.en(0, 10.52, 0.2), '#8a7660', P.n)); }
  // Sacristía y casa pegadas detrás.
  const REVOCO = '#cfc3ac', oeste = caja(3.9, 13, 24.5, 29.7);
  K.muros(oeste, y + hondo - 3, y + 4.6, REVOCO, 3); K.inclinado(ancho(oeste, 0.35), [y + 6.2, y + 4.6, y + 4.6, y + 6.2], '#a87a5c');
  K.muro(oeste[0], oeste[1], y + 4.6, y + 4.6, y + 6.1, y + 4.6, REVOCO, 3); K.muro(oeste[3], oeste[2], y + 4.6, y + 4.6, y + 6.1, y + 4.6, REVOCO, 3);
  const casa: P2[] = [F(16.6, 19.5), F(16.6, 24.5), F(13, 24.5), F(13, 27.2), F(14.5, 26.4), F(19, 23.7)];
  K.muros(casa, y + hondo, y + 4.2, REVOCO, 3); K.inclinado(ancho(casa, 0.3), casa.map(() => y + 4.3), '#a87a5c');

  // ---------- cimborrio y linterna ----------
  const oct = (c: P2, a: number, b: number): P2[] => ([[b, a], [-b, a], [-a, b], [-a, -b], [-b, -a], [b, -a], [a, -b], [a, b]] as P2[]).map(([p, q]) => [c[0] + u[0] * p + w[0] * q, c[1] + u[1] * p + w[1] * q]);
  const liso = (r: P2[], h0: number, h1: number, c: string, tipo: number, M = m) => lados(r, y, calle).forEach((P) => P.con(M, tipo, () => P.rect(M, 0, P.L, h0, h1, 0, c)));
  { const c = F(8.3, 18.7), T = 0.4142, ci = oct(c, 4.25, 4.25 * T), li = oct(c, 1.38, 1.38 * T);
    liso(ci, 11.5, 14.9, LAD, LADRILLO); corre(m, ci, [[0, 0], [0.1, 0.05], [0.1, 0.13], [0.22, 0.18], [0.22, 0.3]], y + 14.9, CORN, APLANTILLADO);
    K.aPunta(ci, y + 15.25, [c[0], y + 17.1, c[1]], TEJA, 0.35); alero(ci, 15.22, 0.32);
    // Linterna de ladrillo con un arco abierto en cada cara, pilastrillas y remate de bola.
    lados(li, y).forEach((P) => { const e = P.L / 2; O.paño(P, LADRILLO, cuadro(0, P.L, 15.8, 18.9), [vano(e, 0.46, 16.6, 18.2, 10)], LAD2, 0.18); P.con(m, MAT.vidrio, () => P.fondo(m, vano(e, 0.46, 16.6, 18.2, 10), -0.17, '#59636c')); P.con(m, LADRILLO, () => { for (const s of [0, P.L - 0.16]) P.caja(m, s - 0.02, s + 0.18, 16.3, 18.6, 0, 0.06, LAD); }); });
    corre(m, li, [[0, 0], [0.08, 0.04], [0.08, 0.14], [0.2, 0.2], [0.2, 0.3], [0.3, 0.34], [0.3, 0.42]], y + 18.75, LAD2, LADRILLO); corre(m, li, [[0.1, 0], [0.1, 0.12], [0, 0.2]], y + 16.35, LAD2, LADRILLO);
    K.aPunta(li, y + 19.2, [c[0], y + 20.1, c[1]], TEJA, 0.36); alero(li, 19.17, 0.32, [], 0.6);
    m.con(MAT.piedra, () => torno(m, [c[0], y + 20, c[1]], [[0.2, 0], [0.16, 0.12], [0.1, 0.2], [0.08, 0.32], [0.13, 0.36]], 10, LABRA)); m.con(MAT.piedra, () => esfera(m, [c[0], y + 20.52, c[1]], 0.18, LABRA, 12));
  }

  // ---------- torre ----------
  { const T = F(2.7, 2.5), PV = 0.1;
    /** Contorno quebrado: la pilastra de cada arista sobresale PV y el paño del centro queda atrás. */
    const quebrado = (r: P2[], pw: (L: number) => number, v = PV): P2[] => lados(r, 0).reverse().flatMap((P): P2[] => { const q = pw(P.L), g = v * 0.4142, p = (s: number, k: number): P2 => { const e = P.en(s, 0, k); return [e[0], e[2]]; }; return [p(P.L + g, v), p(P.L - q, v), p(P.L - q, 0), p(q, 0), p(q, v)]; });
    const b1 = oct(T, 1.98, 0.95), b2 = oct(T, 1.72, 0.85), pw1 = (L: number) => L * 0.19, pw2 = (L: number) => L * 0.18, q1 = quebrado(b1, pw1), q2 = quebrado(b2, pw2);
    const pilastras = (P: Plano, pw: number, h0: number, h1: number, v0: number, v1: number, c: string) => P.con(m, LADRILLO, () => { const g = v1 * 0.4142; P.caja(m, -g, pw, h0, h1, v0, v1, c); P.caja(m, P.L - pw, P.L + g, h0, h1, v0, v1, c); });
    const ANILLO: P2[] = [[0, 0], [0.05, 0.03], [0.05, 0.09], [0.12, 0.12], [0.12, 0.2], [0.02, 0.26], [0, 0.26]];
    const GRANDE: P2[] = [[0, 0], [0.04, 0.02], [0.04, 0.09], [0.1, 0.14], [0.1, 0.22], [0.17, 0.27], [0.24, 0.38], [0.24, 0.46], [0.32, 0.49], [0.32, 0.57], [0, 0.72]];
    // Cuerpo bajo
    lados(b1, y, calle).forEach((P, k) => { const pw = pw1(P.L), e = P.L / 2, abre = k % 2 === 0, x0 = pw + 0.1, x1 = P.L - pw - 0.1, hueco = vano(e, 0.56, 13.6, 16, 14), marco = cuadro(x0, x1, 13.95, 16.55);
      if (abre) { // Recuadro rehundido con el vano estrecho en arco.
        O.paño(P, LADRILLO, cuadro(0, P.L, 11.2, 18.1), [cuadro(x0, x1, 13.6, 16.55)], LAD2, 0.09); O.paño(P, LADRILLO, cuadro(x0, x1, 13.6, 16.55), [hueco], LAD2, 0.4, -0.09); P.con(m, MAT.liso, () => P.fondo(m, hueco, -0.48, SOMBRA));
        P.con(d, LADRILLO, () => { P.moldura(d, [marco[1], marco[2], marco[3], marco[0]], [[0, 0], [0.03, 0], [0.03, 0.06], [0, 0.06]], LAD); for (const s of [e - 0.28 - 0.08, e + 0.28]) P.caja(d, s, s + 0.08, 15.62, 15.72, -0.09, -0.03, LAD); }); O.rosca(P, e, 15.72, 0.28, 0.24, -0.075, 15, [LAD2, LAD, '#c19a78'], { M: d, base: -0.09 });
        P.con(d, MAT.metal, () => P.caja(d, e - 0.28, e + 0.28, 14.6, 14.63, -0.3, -0.27, NEGRO));
      } else P.con(m, LADRILLO, () => P.rect(m, 0, P.L, 11.2, 18.1, 0, LAD2));
      // Dibujo escalonado en T sobre el recuadro.
      P.con(d, LADRILLO, () => { const z = 17.68; for (const g of [-1, 1]) { const c = (a: number, b: number, h0: number, h1: number) => P.caja(d, e + Math.min(g * a, g * b), e + Math.max(g * a, g * b), h0, h1, 0, 0.05, '#9c6a4c'); c(x1 - e - 0.04, x1 - e + 0.04, 17.3, z); c(0.3, x1 - e, 17.26, 17.33); c(0.26, 0.32, 16.98, 17.33); } P.caja(d, e - 0.32, e + 0.32, 16.9, 16.98, 0, 0.05, '#9c6a4c'); });
      pilastras(P, pw, 11.2, 13.7, 0, PV + 0.05, LAD2); pilastras(P, pw, 13.95, 17.75, 0, PV, LAD2); pilastras(P, pw, 13.95, 14.25, PV, PV + 0.04, LAD);
      for (let s = pw + 0.08; s < P.L - pw - 0.04; s += 0.135) O.esquinilla(P, s, 17.86, 0.1, 0.075, 0.062, LAD, d); for (let s = pw + 0.14; s < P.L - pw - 0.08; s += 0.135) O.esquinilla(P, s, 17.97, 0.1, 0.075, 0.062, LAD2, d);
    });
    corre(m, q1, ANILLO, y + 13.7, LAD, LADRILLO); corre(m, q1, ANILLO.slice(0, 5).concat([[0, 0.2]]), y + 17.68, LAD, LADRILLO); corre(m, q1, GRANDE, y + 18.08, LAD2, LADRILLO);
    // Cuerpo de campanas: ocho arcos abiertos de verdad, se ve el cielo a través.
    m.con(MAT.enfoscado, () => { for (const [h, n] of [[19.95, 1], [22.95, -1]]) { const c: V3 = [T[0], y + h, T[1]]; b2.forEach((a, k) => { const b = b2[(k + 1) % 8]; m.tri([a[0], y + h, a[1]], [b[0], y + h, b[1]], c, n > 0 ? '#8d7760' : '#5d4a3a', [0, n, 0]); }); } });
    const dentro = ancho(b2, -0.42);
    lados(b2, y, calle).forEach((P, k) => { const pw = pw2(P.L), e = P.L / 2, W = k % 2 ? 0.6 : 0.7, v = vano(e, W, 20.25, 22.2, 14);
      O.paño(P, LADRILLO, cuadro(0, P.L, 18.6, 23.4), [v], LAD2, 0.42);
      const I = lados(dentro, y)[k], R = new Plano([I.en(I.L, 0, 0)[0], I.en(I.L, 0, 0)[2]], [I.a[0], I.a[1]], y); O.paño(R, LADRILLO, cuadro(0, R.L, 19.95, 22.95), [vano(R.L / 2, W, 20.25, 22.2, 14)], '#a98465');
      pilastras(P, pw, 18.75, 20, 0, PV + 0.06, LAD2); pilastras(P, pw, 20.25, 22.55, 0, PV, LAD); pilastras(P, pw, 20.25, 20.5, PV, PV + 0.04, LAD2);
      P.con(m, LABRADA, () => { for (const s of [-0.03, P.L - pw - 0.02]) { P.caja(m, s, s + pw + 0.05, 22.55, 22.62, 0, PV + 0.05, LABRA); P.caja(m, s + 0.03, s + pw + 0.02, 22.62, 22.85, 0, PV + 0.01, LABRA); P.caja(m, s, s + pw + 0.05, 22.85, 22.95, 0, PV + 0.07, LABRA); } });
      P.con(d, LADRILLO, () => { for (const g of [-1, 1]) P.caja(d, e + g * (W / 2 + 0.05) - 0.05, e + g * (W / 2 + 0.05) + 0.05, 21.74, 21.84, 0, 0.05, LAD); }); O.rosca(P, e, 22.2 - W / 2, W / 2, 0.24, 0.012, 17, [LAD2, LAD, '#c19a78'], { M: d });
      for (let s = pw + 0.07; s < P.L - pw - 0.03; s += 0.125) O.esquinilla(P, s, 22.98, 0.09, 0.07, 0.058, LAD, d);
      if (k % 2) { O.rosca(P, e, 19.4, 0.13, 0.08, 0.02, 10, [LAD, LAD2], { M: d, a1: Math.PI * 2 }); P.con(m, MAT.liso, () => P.fondo(m, arco(e, 19.4, 0.13, 0, Math.PI * 1.875, 15), 0.006, SOMBRA)); }
      // Campanas de los dos arcos en chaflán que miran a la plaza (son las que enseña la foto).
      if (k % 2 && P.n[0] > 0.3) { const c = P.en(e, 20.42, -0.32); m.con(MAT.metal, () => torno(m, c, [[0.31, 0], [0.3, 0.05], [0.25, 0.14], [0.2, 0.36], [0.18, 0.5], [0.1, 0.58], [0.01, 0.6]], 16, '#4a4438')); m.con(MAT.madera, () => P.caja(m, e - 0.34, e + 0.34, 21.02, 21.24, -0.42, -0.22, '#4b3a2c')); }
      if (P.n[0] > 0.9) { // Reloj calado sobre la fábrica y bocina de los bandos.
        const h = 19.36, R0 = 0.52, z = PV + 0.09; P.con(m, MAT.metal, () => { P.moldura(m, [...arco(e, h, R0, 0, Math.PI * 2, 36)].slice(0, 36), [[z - 0.03, 0], [z, 0], [z, 0.035], [z - 0.03, 0.035]], NEGRO, { cerrado: true }); });
        P.con(d, MAT.metal, () => { for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, c = Math.cos(a), s = Math.sin(a), t = i % 3 ? 0.016 : 0.026; d.quad(P.en(e + c * 0.36 - s * t, h + s * 0.36 + c * t, z), P.en(e + c * 0.46 - s * t, h + s * 0.46 + c * t, z), P.en(e + c * 0.46 + s * t, h + s * 0.46 - c * t, z), P.en(e + c * 0.36 + s * t, h + s * 0.36 - c * t, z), NEGRO, P.n); }
          for (const [a, l, g] of [[1.72, 0.42, 0.018], [1.45, 0.27, 0.024]]) { const c = Math.cos(a), s = Math.sin(a); d.quad(P.en(e + s * g, h - c * g, z + 0.02), P.en(e + c * l, h + s * l, z + 0.02), P.en(e + c * l, h + s * l, z + 0.02), P.en(e - s * g, h + c * g, z + 0.02), '#8f9aa6', P.n); } });
        O.rosca(P, e, h, 0.13, 0.09, 0.03, 10, [LAD, LAD2], { M: d, a1: Math.PI * 2 }); P.con(m, MAT.liso, () => P.fondo(m, arco(e, h, 0.13, 0, Math.PI * 1.875, 15), 0.006, SOMBRA));
        d.con(MAT.plastico, () => { const c = P.en(e + 0.08, 20.45, 0.2); torno(d, [c[0], c[1] - 0.05, c[2]], [[0.03, 0], [0.05, 0.03], [0.16, 0.12], [0.17, 0.13]], 12, '#c9ccca'); });
      }
    });
    corre(m, q2, ANILLO, y + 20, LAD, LADRILLO); corre(m, q2, GRANDE, y + 23.05, LAD2, LADRILLO);
    // Tambor cilíndrico: recuadros rehundidos y óculos con rosca de ladrillo.
    const N = 32, cil = (r: number, n = N): P2[] => Array.from({ length: n }, (_, k) => { const a = Math.atan2(u[1], u[0]) + ((k + 0.5) / n) * Math.PI * 2; return [T[0] + Math.cos(a) * r, T[1] + Math.sin(a) * r]; });
    liso(cil(1.62), 23.6, 25.6, LAD2, LADRILLO); corre(m, cil(1.62), [[0, 0], [0.08, 0.04], [0.08, 0.14], [0.17, 0.18], [0.2, 0.3]], y + 25.35, LAD2, LADRILLO);
    lados(cil(1.62, 8), y).forEach((P) => { const e = P.L / 2, z = 1.62 * (1 - Math.cos(Math.PI / 8)); P.con(m, MAT.liso, () => P.fondo(m, arco(e, 24.45, 0.19, 0, Math.PI * 1.875, 15), z + 0.015, SOMBRA)); O.rosca(P, e, 24.45, 0.19, 0.15, z + 0.05, 14, [LAD, LAD2, '#c19a78'], { M: d, a1: Math.PI * 2, base: z - 0.06 });
      // El recuadro se dibuja con cuatro listones que siguen la curva del tambor.
      P.con(d, LADRILLO, () => { for (const s of [e - 0.52, e + 0.44]) P.caja(d, s, s + 0.08, 23.9, 25.1, z - 0.2, z - 0.02, LAD); }); });
    const Z = (h: number): V3 => [T[0], y + h, T[1]];
    m.con(MAT.metal, () => { torno(m, Z(0), [[1.8, 25.62], [1.98, 25.62], [1.98, 25.7], [1.2, 26.25], [0.95, 26.6]], 32, PIZARRA); torno(m, Z(0), [[0.95, 26.6], [0.62, 27.4], [0.4, 28.1]], 8, PIZARRA, 0, false); torno(m, Z(0), [[0.4, 28.05], [0.52, 28.1], [0.52, 28.32], [0.3, 28.42], [0.05, 29.4]], 8, PIZARRA, 0, false); esfera(m, Z(29.48), 0.15, PIZARRA, 12); tubo(m, [Z(29.5), Z(30.35)], 0.022, '#6a6c6e', 5); esfera(m, Z(30.38), 0.07, '#6a6c6e', 8); });
    d.con(MAT.metal, () => { for (let k = 0; k < 5; k++) { const a = k * 1.257; tubo(d, [Z(30.4), [T[0] + Math.cos(a) * 0.14, y + 30.56, T[1] + Math.sin(a) * 0.14]], 0.006, '#6a6c6e', 3); } });
  }

  // ---------- fachada a la plaza ----------
  const P = new Plano(F(0, 0), F(16, 0), y, calle + 0.25), e = 8.06;
  const puerta = vano(e, 2.6, 0, 3.92, 28), v1 = rebajado(7.41, 8.63, 7.29, 9.05, 0.2), v2 = rebajado(7.56, 8.38, 7.33, 8.74, 0.12), rejas: [number, number, number, number][] = [[1.82, 2.42, 4.86, 5.57], [13.48, 13.99, 3.69, 4.57]];
  const cu = ([a, b, c, q]: number[]) => cuadro(a, b, c, q);
  O.paño(P, MAMPUESTO, cuadro(0, 12.6, hondo, H + 0.05), [puerta, vano(e, 0.62, 5.42, 6.44, 18), v1, cu(rejas[0])], PIEDRA, [0, 0, 0.27, 0.32]);
  O.paño(P, MAMPUESTO, cuadro(12.6, 16, hondo, 5.55), [cu(rejas[1])], PIEDRA, 0.32);
  P.con(m, MAMPUESTO, () => P.rect(m, 12.55, 12.6, hondo, 5.5, 0, PIEDRA));
  esquina(m, P, 0, 1, 0.1, H, SILLAR); esquina(m, P, 12.6, -1, 5.9, H, SILLAR); esquina(m, new Plano(F(12.6, 0), F(12.6, 4), y, calle), 0, 1, 5.9, H, SILLAR, 0.46, 0.78);
  for (const [a, b, c, q] of rejas) { P.con(m, LABRADA, () => { P.caja(m, a - 0.12, b + 0.14, q, q + 0.27, 0, 0.02, SILLAR[2], 0.01); P.caja(m, a - 0.02, b + 0.02, c - 0.08, c, 0, 0.05, SILLAR[1], 0.01); P.caja(m, a - 0.36, a, c, q - 0.12, 0, 0.014, SILLAR[2], 0.008); P.caja(m, b, b + 0.24, c + 0.06, q - 0.08, 0, 0.014, SILLAR[0], 0.008); }); P.con(m, MAT.vidrio, () => P.rect(m, a, b, c, q, -0.3, '#23272b')); O.reja(P, a, b, c, q, -0.12, 0.12, [c + (q - c) / 3, c + ((q - c) * 2) / 3], NEGRO, 0.007); }
  // Ventana del coro: jambas de ladrillo dentadas, arco rebajado y vidrio oscuro.
  P.con(m, LADRILLO, () => { let h = 7.29, i = 0; while (h < 8.9) { const t = Math.min(8.9, h + 0.4), o = i % 2 ? 0.14 : 0; P.caja(m, 6.9 - o, 7.41, h, t, 0, 0.014, LAD2); P.caja(m, 8.63, 9.15 + o, h, t, 0, 0.014, LAD2); h = t; i++; } });
  O.rosca(P, 8.02, 9.05 - 1.03, 1.03, 0.2, 0.03, 19, [LAD2, '#c19a78', LAD, '#b77d5e'], { a0: Math.PI / 2 - 0.66, a1: Math.PI / 2 + 0.66 });
  O.paño(P, LADRILLO, v1, [v2], LAD2, 0.14, -0.26); P.con(m, MAT.vidrio, () => P.fondo(m, v2, -0.4, '#2a3848')); P.con(m, LABRADA, () => P.caja(m, 7.38, 8.66, 7.22, 7.29, -0.2, 0.05, LABRA, 0.01));
  for (const s of [4.41, 11.55]) farolCorona(m, d, P, s, 5.72);

  // ---------- portada ----------
  { const pi = [5.98, 6.43], pd = [9.69, 10.14], ped = [5.91, 6.5], pdd = [9.62, 10.21], con = (f: () => void, M = m) => P.con(M, LABRADA, f), L = LABRA, L2 = '#b39a74';
    con(() => {
      P.pano(m, cuadro(6.35, 9.77, 0, 4.7), [puerta], 0.1, L, 0.45); // paño de sillares con el arco
      P.moldura(m, arco(e, 2.62, 1.3, Math.PI, 0, 30), [[0.1, 0], [0.15, 0], [0.16, 0.1], [0.14, 0.11], [0.14, 0.23], [0.19, 0.25], [0.21, 0.3], [0.21, 0.34], [0.1, 0.37]], L, { suave: true });
      for (const [a, b] of [[6.42, 6.83], [9.29, 9.7]]) { P.caja(m, a, b, 2.36, 2.42, 0.1, 0.16, L); P.caja(m, a - 0.01, b + 0.01, 2.5, 2.56, 0.1, 0.2, L, 0.01); P.caja(m, a - 0.03, b + 0.03, 2.56, 2.64, 0.1, 0.25, L, 0.015); }
      for (const [[a, b], [c, q]] of [[ped, pi], [pdd, pd]]) {
        P.caja(m, a - 0.09, b + 0.09, -0.3, 0.17, 0, 0.42, L2, 0.03); P.caja(m, a, b, 0.17, 1.34, 0, 0.34, L, 0.012); P.imposta(m, [[a, 0], [a, 0.34], [b, 0.34], [b, 0]], [[0, 0], [0.03, 0.02], [0.05, 0.07], [0.05, 0.11], [0, 0.14]], 1.32, L);
        P.imposta(m, [[c, 0], [c, 0.24], [q, 0.24], [q, 0]], [[0.05, 0], [0.05, 0.05], [0.02, 0.1], [0, 0.13]], 1.45, L); P.caja(m, c, q, 1.45, 4.35, 0, 0.24, L, 0.01);
        P.imposta(m, [[c, 0], [c, 0.24], [q, 0.24], [q, 0]], [[0, 0], [0.025, 0.02], [0.025, 0.05], [0, 0.07]], 4.08, L); P.imposta(m, [[c, 0], [c, 0.24], [q, 0.24], [q, 0]], [[0, 0], [0.03, 0.03], [0.06, 0.1], [0.06, 0.15], [0, 0.15]], 4.22, L);
        P.caja(m, c - 0.02, q + 0.02, 4.36, 4.66, 0, 0.27, L, 0.01);
      }
      const q = (c: number, f: number): P2[] => [[c, 0], [c, 0.27], [6.46, 0.27], [6.46, f], [9.66, f], [9.66, 0.27], [16.12 - c, 0.27], [16.12 - c, 0]];
      P.imposta(m, [[6.46, 0.1], [9.66, 0.1]], [[0, 0], [0.03, 0.01], [0.03, 0.05], [0, 0.07]], 4.33, L);
      P.imposta(m, q(5.96, 0.12), [[0, 0], [0.04, 0.02], [0.08, 0.1], [0.08, 0.14], [0.17, 0.18], [0.21, 0.24], [0.23, 0.32], [0.23, 0.35]], 4.64, L);
      P.imposta(m, q(6, 0.14), [[0, 0], [0, 0.2], [0.04, 0.23], [0.04, 0.28], [0.12, 0.35], [0.12, 0.42]], 4.98, L);
      // Pedestales con su bola de punta.
      for (const [a, b] of [[6.02, 6.42], [9.7, 10.1]]) { const c = (a + b) / 2; P.caja(m, a, b, 5.4, 5.84, 0, 0.32, L, 0.01); P.imposta(m, [[a, 0], [a, 0.32], [b, 0.32], [b, 0]], [[0, 0], [0.03, 0.02], [0.09, 0.07], [0.09, 0.12]], 5.82, L); const o = P.en(c, 0, 0.2); torno(m, o, [[0.17, 5.94], [0.16, 5.98], [0.08, 6.08], [0.07, 6.18]], 14, L); esfera(m, P.en(c, 6.34, 0.2), 0.18, L); torno(m, o, [[0.07, 6.5], [0.03, 6.55], [0.005, 6.68]], 10, L); }
      P.caja(m, 5.98, 6.5, 5.94, 6.85, 0, 0.018, SILLAR[2]);
      // Ático: hornacina vacía entre pilastrillas, frontón curvo y aletones.
      const n = vano(e, 0.62, 5.4, 6.44, 18), at: [number, number] = [7.32, 8.8];
      P.pano(m, cuadro(at[0], at[1], 5.38, 6.8), [n], 0.16, L, 0.36); P.fondo(m, n, -0.2, '#8f7a58');
      for (const [a, b] of [[7.32, 7.54], [8.58, 8.8]]) { P.caja(m, a, b, 5.4, 6.72, 0, 0.23, L, 0.008); P.caja(m, a - 0.02, b + 0.02, 6.6, 6.72, 0, 0.26, L, 0.01); }
      P.moldura(m, arco(e, 6.13, 0.31, Math.PI, 0, 20), [[0.16, 0], [0.2, 0.01], [0.2, 0.15], [0.23, 0.17], [0.23, 0.2], [0.16, 0.21]], L, { suave: true }); for (const g of [-1, 1]) { const s = e + g * 0.42; P.caja(m, s - 0.12, s + 0.12, 6.07, 6.13, 0.16, 0.24, L, 0.01); P.caja(m, s - 0.1, s + 0.1, 5.4, 6.07, 0.16, 0.19, L); }
      P.imposta(m, [[7.32, 0], [7.32, 0.23], [8.8, 0.23], [8.8, 0]], [[0, 0], [0.03, 0.02], [0.05, 0.06], [0.1, 0.09], [0.1, 0.13]], 6.71, L);
      { const r = 1.09, cy = 7.24 - r, a = Math.asin(0.84 / r), ar = arco(e, cy, r - 0.1, Math.PI / 2 + a, Math.PI / 2 - a, 20); P.fondo(m, [...ar, [e + 0.75, 6.84], [e - 0.75, 6.84]], 0.18, L); P.moldura(m, ar, [[0.18, 0], [0.24, 0.01], [0.27, 0.05], [0.33, 0.07], [0.33, 0.11], [0, 0.13]], L, { suave: true, tapas: true }); }
      for (const g of [-1, 1]) { // aletón cóncavo
        const X = (s: number) => e + g * s, cx = 1.64, cy = 6.72, cur = Array.from({ length: 15 }, (_, k): P2 => { const a = (k / 14) * Math.PI / 2; return [X(cx - 0.9 * Math.cos(a)), cy - 1.08 * Math.sin(a)]; }); P.fondo(m, [...cur, [X(1.64), 5.39], [X(0.74), 5.39]], 0.13, L);
        const cam = g > 0 ? cur : [...cur].reverse(); P.moldura(m, cam, [[0.13, -0.09], [0.17, -0.08], [0.17, -0.02], [0.21, 0], [0.21, 0.04], [0, 0.05]], L, { suave: true });
      }
    });
    // Puerta de chapa azul: dos hojas con su postigo, clavos cuadrados en filas y tiradores negros.
    const z = -0.34; P.con(m, MAT.metal, () => P.fondo(m, puerta, z, AZUL)); P.con(m, MAT.metal, () => { P.rect(m, 6.77, 9.35, 0.02, 1.3, z + 0.004, AZUL2);
      // La pintura se va aclarando hacia arriba, con restregones y salpicaduras de óxido.
      for (let i = 0; i < 6; i++) { const f = (i + 0.5) / 6, h = 1.3 + i * 0.08, q = (a: string, b: string) => '#' + [1, 3, 5].map((k) => Math.round(parseInt(a.slice(k, k + 2), 16) * (1 - f) + parseInt(b.slice(k, k + 2), 16) * f).toString(16).padStart(2, '0')).join(''); P.rect(m, 6.77, 9.35, h, h + 0.08, z + 0.004, q(AZUL2, AZUL)); }
      for (let i = 0; i < 44; i++) { const r = azar(i * 3.7), x = 6.85 + 2.4 * azar(i * 5.1), h = 0.1 + 1.9 * r * r, w = 0.012 + 0.05 * azar(i * 7.7), g = 0.02 + 0.09 * azar(i * 2.9); P.fondo(m, Array.from({ length: 9 }, (_, k): P2 => { const a = (k / 9) * 6.2832, q = 0.6 + 0.5 * azar(i * 11 + k); return [Math.max(6.78, Math.min(9.34, x + Math.cos(a) * w * q)), Math.max(0.03, h + Math.sin(a) * g * q)]; }), z + 0.0055 + i * 0.0001, i % 4 ? tono(h > 1.4 ? '#75818d' : '#546881', azar(i), 0.05).getStyle() : '#55585f'); } P.rect(m, e - 0.012, e + 0.012, 0, 3.9, z + 0.008, '#20262e'); });
    P.con(d, MAT.metal, () => { for (const g of [-1, 1]) { const X = (s: number) => e + g * s, lin = (a: number, b: number, h0: number, h1: number) => P.rect(d, Math.min(X(a), X(b)), Math.max(X(a), X(b)), h0, h1, z + 0.009, '#232b35'); lin(0.2, 0.21, 0.19, 2.15); lin(1.08, 1.09, 0.19, 2.15); lin(0.2, 1.09, 0.19, 0.2); lin(0.2, 1.09, 2.14, 2.15);
      const clavo = (s: number, h: number) => { const c = X(s), t = 0.036, k = P.en(c, h, z + 0.035); if (azar(s * 31 + h * 17 + g) < 0.13) return; const q: P2[] = [[c - t, h - t], [c + t, h - t], [c + t, h + t], [c - t, h + t]]; q.forEach((a, i) => { const b = q[(i + 1) % 4]; d.tri(P.en(...a, z + 0.006), P.en(...b, z + 0.006), k, '#33251f', P.dir((a[0] + b[0]) / 2 - c, (a[1] + b[1]) / 2 - h, 0.06)); }); };
      for (const h of [3.25, 2.75, 2.24, 1.53, 0.99, 0.12]) for (const s of [0.1, 0.36, 0.58, 0.8, 1.2]) if (s < 1 || h < 3) clavo(s, h); for (const h of [3.76, 3.5, 3, 2.49, 1.9, 1.27, 0.56]) clavo(0.1, h); clavo(0.36, 3.76); for (const h of [2.49, 1.9, 1.27, 0.56]) clavo(1.2, h);
      P.caja(d, X(0.41) - 0.03, X(0.41) + 0.03, 1.1, 1.42, z, z + 0.012, NEGRO); tubo(d, [P.en(X(0.41), 1.14, z + 0.01), P.en(X(0.41), 1.17, z + 0.06), P.en(X(0.41), 1.35, z + 0.06), P.en(X(0.41), 1.38, z + 0.01)], 0.013, NEGRO, 5);
    } });
    P.con(m, LABRADA, () => P.caja(m, 6.6, 9.5, -0.3, 0.015, -0.4, 0.44, '#b9b3a6'));
  }
  // Rampa de dos chapas de acero oxidado ante la puerta (foto de abril de 2026): apoya en el canto del peldaño alto y del bajo, sigue la línea
  // de los peldaños y baja a la calzada con un faldón corto, cerrado por los costados. Medidas estimadas en la foto; el trazado de los peldaños es el de plaza.ts.
  { const S0 = 6.72, S1 = 9.36, C = '#523a2e', C2 = '#3a2a22', E = 0.025, SOBRE = 0.042, q = (s: number, v: number, h: number): V3 => { const p = P.en(s, 0, v); return [p[0], h, p[2]]; };
    const tierra = (s: number, v: number) => y - 0.78 + 0.326 - 0.0544 * v - 0.0325 * (s - 8), alto = (s: number) => 2.156 - 0.131 * (s - 8.03), bajo = (s: number) => 3.894 - 0.192 * (s - 8.03);
    const filas = (s: number): P2[] => { const a = alto(s), b = bajo(s) + 0.16, ha = tierra(s, a) + 0.465 + SOBRE, hb = tierra(s, bajo(s)) + 0.225 + SOBRE, c = b + 0.5, w = P.en(s, 0, c); return [[a - 0.12, ha + 0.12 * (ha - hb) / (b - a)], [b, hb], [c, suelo(w[0], w[2]) + 0.03]]; };
    m.con(MAT.metal, () => { for (const [s0, s1] of [[S0, (S0 + S1) / 2 - 0.006], [(S0 + S1) / 2 + 0.006, S1]]) { const a = filas(s0), b = filas(s1); for (let k = 0; k < 2; k++) m.quad(q(s0, ...a[k]), q(s1, ...b[k]), q(s1, ...b[k + 1]), q(s0, ...a[k + 1]), C, [0, 1, 0]);
      if (s0 > S0) for (let k = 0; k < 2; k++) { const l = filas(s0 - 0.014), r = filas(s0 + 0.002), z = (f: P2): [number, number] => [f[0], f[1] - 0.006]; m.quad(q(s0 - 0.014, ...z(l[k])), q(s0 + 0.002, ...z(r[k])), q(s0 + 0.002, ...z(r[k + 1])), q(s0 - 0.014, ...z(l[k + 1])), '#1f1815', [0, 1, 0]); }
      for (const [s, f, g] of [[s0, a, -1], [s1, b, 1]] as [number, P2[], number][]) for (let k = 0; k < 2; k++) m.quad(q(s, ...f[k]), q(s, ...f[k + 1]), q(s, f[k + 1][0], f[k + 1][1] - E), q(s, f[k][0], f[k][1] - (k ? 0.2 : E)), C2, P.dir(g, 0, 0));
      m.quad(q(s0, ...a[2]), q(s1, ...b[2]), q(s1, b[2][0], b[2][1] - 0.04), q(s0, a[2][0], a[2][1] - 0.04), C2, P.n); } }); }
}
