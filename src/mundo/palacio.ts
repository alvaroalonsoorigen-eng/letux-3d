// Palacio de los Marqueses de Lazán y su torreón. Planta del Catastro y de la foto aérea; alturas estimadas comparando la foto de la plaza
// con la fachada de la iglesia, y contrastadas con el láser del IGN (cuerpo principal, 12 a 13 m con el tejado; ala sur, 9 a 10 m).
import { azar } from '../datos';
import { MAT, type Malla, type V3 } from './malla';
import type { Segmento } from './edificios';
import { kit } from './kit';
import { al, APLANTILLADO, cuadro, esfera, LABRADA, LADRILLO, obra, type P2, Plano, TABLON, tono, torno, tubo, vano } from './obra';
import { corre, farolCorona, lados, MAMPUESTO, rebajado } from './cantera';

const OCRE = '#9f7a51', OCRE2 = '#a8825b', ROJO = '#8f4a36', ALMAGRE = '#a56a4b', ALMAGRE2 = '#b17c5c', YESO = '#c9b08c', PIEDRA = '#ab9375', CORN = '#b39065', TEJA = '#8c7b81', TEJAS = ['#8d7a63', '#9a836a', '#7f6f5c', '#a08468'], ANIL = '#4a7fd0', HUECO = '#231d19', VIEJA = '#8a7560';

export function palacio(m: Malla, d: Malla, suelo: (x: number, z: number) => number, segs: Segmento[]) {
  const K = kit(m, d, segs), O = obra(m, d);
  const N: P2 = [-29.1, 3.95], S: P2 = [-24, 37.2], NO: P2 = [-34.6, 3.95], SO: P2 = [-31.8, 39.3], y = suelo(-25.3, 12), LS = Math.hypot(S[0] - N[0], S[1] - N[1]), corte = 21.2;
  const mz = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], M = mz(N, S, corte / LS), Mo = mz(NO, SO, corte / LS);
  const cuerpo: P2[] = [N, M, Mo, NO], ala: P2[] = [M, S, SO, Mo], alto = 11.3, bajo = 9.2;
  for (const r of [cuerpo, ala]) r.forEach((a, k) => { const b = r[(k + 1) % 4]; segs.push([a[0], a[1], b[0], b[1]]); });
  const P = new Plano(S, N, y, y), D = (s: number) => LS - s, con = (t: number, f: () => void, M_ = m) => P.con(M_, t, f);
  /** Forro de yeso o pintura por dentro de un hueco, un poco metido para no pelearse con el ladrillo. */
  const forro = (q: P2[], v0: number, v1: number, c: string) => { const cs = q.reduce((a, b) => a + b[0], 0) / q.length, ch = q.reduce((a, b) => a + b[1], 0) / q.length; P.derrame(m, q.map(([a, b]): P2 => [a - Math.sign(a - cs) * 0.008, b - Math.sign(b - ch) * 0.008]), v0, v1, c); };
  const alero = (r: P2[], h: number, v: number, salvo: number[]) => lados(r, y).forEach((Q, k) => { if (!salvo.includes(k)) O.tejas(Q, -v, Q.L + v, h, v + 0.07, 0.27, TEJAS); });

  // ---------- fachada de la plaza ----------
  const bajas = [1.6, 7.9].map((q) => rebajado(D(q) - 0.7, D(q) + 0.7, 2.5, 4, 0.2)), altas = [1.6, 7.9].map((q) => cuadro(D(q) - 0.95, D(q) + 0.95, 6.3, 8.8)), azules = [15.4, 19.1].map((q) => cuadro(D(q) - 0.62, D(q) + 0.62, 7.4, 9.1));
  const vieja = cuadro(D(12.4) - 0.62, D(12.4) + 0.62, 1.1, 4.1), anil = cuadro(D(15.4) - 0.6, D(15.4) + 0.6, 0.85, 3.85), bodega = cuadro(D(19.1) - 0.6, D(19.1) + 0.6, 0, 2.5);
  O.paño(P, LADRILLO, cuadro(D(corte), LS, -5, alto), [...bajas, ...altas, ...azules, vieja, anil, bodega], OCRE, [0.4, 0.4, 0.5, 0.5, 0.42, 0.42, 0.5, 0.5, 0.3]);
  { // Galería aragonesa: arcos doblados entre pilares, y en el fondo de cada uno un hueco pequeño en arco.
    const n = 18, p = (corte - 0.5) / n, h0 = 9.95, clave = 11.05, W = p * 0.62, z = 0.2;
    con(LADRILLO, () => { P.imposta(m, [[D(corte), 0], [LS, 0]], [[0, 0], [0.06, 0.02], [0.06, 0.08], [z + 0.03, 0.1], [z + 0.03, 0.16], [z, 0.18]], h0 - 0.2, OCRE2);
      P.pano(m, cuadro(D(corte), LS, h0 - 0.03, alto), Array.from({ length: n }, (_, i) => vano(D(0.25 + (i + 0.5) * p), W, h0, clave, 12)), z, ALMAGRE2, z); });
    for (let i = 0; i < n; i++) { const s = D(0.25 + (i + 0.5) * p), v = vano(s, 0.3, 10.1, 10.8, 8); con(LADRILLO, () => { P.moldura(m, vano(s, W - 0.18, h0, clave - 0.09, 12).slice(1).concat([[s - W / 2 + 0.09, h0]]), [[0, 0], [0.1, 0], [0.1, 0.1]], OCRE); }); con(MAT.liso, () => { P.fondo(m, v, 0.004, HUECO); const r = al(i * 5.3), k = 0.055 + 0.045 * r; if (i < 14) P.fondo(m, Array.from({ length: 9 }, (_, j): P2 => { const a = (j / 9) * 6.2832, q = k * (0.7 + 0.5 * azar(i * 9.1 + j)); return [s + 0.03 * (r - 0.5) + Math.cos(a) * q, 10.32 + 0.08 * r + Math.sin(a) * q * 1.5]; }), 0.008, '#c3d2dd'); }); // por el hueco se ve el cielo: detrás no hay techo
      O.rosca(P, s, clave - W / 2, W / 2, 0.14, z + 0.02, 15, [ALMAGRE, ALMAGRE2, '#9a5d40'], { M: d, base: z }); con(LADRILLO, () => { P.caja(d, s - p / 2 - 0.13, s - p / 2 + 0.17, clave - W / 2 - 0.05, clave - W / 2 + 0.01, z, z + 0.03, OCRE2); }, d); }
  }
  // Los demás lados del cuerpo y el ala, sin inventar huecos donde no hay foto.
  const otros = (r: P2[], h: number, c: string, tipo: number, cuales: number[]) => { const L = lados(r, y, y - 3); for (const k of cuales) L[k].con(m, tipo, () => L[k].rect(m, 0, L[k].L, -6, h, 0, c)); };
  otros(cuerpo, alto, OCRE, LADRILLO, [1, 3]); otros(ala, bajo, OCRE, LADRILLO, [1]); otros(cuerpo, alto, PIEDRA, MAMPUESTO, [2]); otros(ala, bajo, PIEDRA, MAMPUESTO, [2]);
  corre(m, cuerpo, [[0, 0], [0.2, 0], [0.26, 0.03], [0.26, 0.12], [0.33, 0.16], [0.42, 0.34], [0.42, 0.4], [0.5, 0.44], [0.54, 0.62], [0.54, 0.7]], y + alto, CORN, APLANTILLADO, y, [2]);
  K.dosAguas(cuerpo as [P2, P2, P2, P2], y + alto + 0.72, [-31.6, 6.5], [-29.7, 22.3], y + alto + 1.95, TEJA, 0.57); alero(cuerpo, alto + 0.69, 0.55, [1, 2, 3]);
  corre(m, ala, [[0, 0], [0.08, 0.04], [0.08, 0.12], [0.2, 0.18], [0.2, 0.26]], y + bajo, CORN, APLANTILLADO, y, [2, 3]); K.dosAguas(ala as [P2, P2, P2, P2], y + bajo + 0.28, [-29.3, 26.5], [-28.2, 36], y + bajo + 1.5, TEJA, 0.35); alero(ala, bajo + 0.25, 0.33, [2, 3]);
  // Dinteles de ladrillo a sardinel, en abanico.
  const abanico = (s: number, w: number, h: number, g: number, sesgo = 0.3, n = Math.round(w / 0.085)) => con(LADRILLO, () => { for (let i = 0; i < n; i++) { const a = -0.5 + i / n, b = -0.5 + (i + 1) / n - 0.012, c = tono(OCRE2, al(i * 3.1 + s), 0.2), q = (t: number, e: number): V3 => P.en(s + t * (w + e * sesgo * 2), h + e * g, 0.008); d.quad(q(a, 0), q(b, 0), q(b, 1), q(a, 1), c, P.n); } }, d);
  for (const [i, dist] of [1.6, 7.9].entries()) {
    const c = D(dist);
    // Ventana baja: recerco de ladrillo claro, arco rebajado y reja.
    con(LADRILLO, () => { for (const [a, b] of [[c - 0.98, c - 0.7], [c + 0.7, c + 0.98]]) P.caja(m, a, b, 2.45, 3.85, 0, 0.018, '#bf9f76'); }); O.rosca(P, c, 4 - 1.325, 1.325, 0.36, 0.02, 17, ['#bf9f76', '#b5946b', '#c7a982'], { a0: Math.PI / 2 - 0.6, a1: Math.PI / 2 + 0.6 }); abanico(c, 1.9, 4.4, 0.45);
    con(MAT.enfoscado, () => P.caja(m, c - 0.95, c + 0.95, 2.4, 2.5, 0, 0.04, YESO)); con(MAT.vidrio, () => P.fondo(m, bajas[i], -0.4, HUECO)); con(MAT.madera, () => { P.caja(m, c - 0.03, c + 0.03, 2.5, 3.98, -0.38, -0.33, '#6b5140'); P.rect(m, c + 0.05, c + 0.62, 2.5, 3.1, -0.36, '#7d4a38'); }); O.reja(P, c - 0.7, c + 0.7, 2.52, 3.84, -0.08, 0.14, [2.95, 3.4], '#3a2c26', 0.009);
    // Balcón: derrames enlucidos, persiana de esterilla y baranda fina de barrotes.
    abanico(c, 2.1, 8.82, 0.55); con(MAT.enfoscado, () => { forro(altas[i], 0.004, -0.49, '#d3c8a6'); P.caja(m, c - 1.02, c - 0.95, 6.3, 8.8, 0, 0.012, YESO); P.caja(m, c + 0.95, c + 1.02, 6.3, 8.8, 0, 0.012, YESO); P.rect(m, c - 0.95, c + 0.95, 6.3, 8.8, -0.5, HUECO); });
    con(MAT.persiana, () => P.rect(m, c - 0.82, c + 0.82, i ? 6.35 : 6.75, 8.5, -0.42, '#6d6b4c')); con(MAT.madera, () => { for (let h = i ? 6.4 : 6.8; h < 8.48; h += 0.06) P.rect(d, c - 0.82, c + 0.82, h, h + 0.022, -0.413, '#4d4c36'); P.caja(m, c - 0.86, c + 0.86, 8.48, 8.56, -0.45, -0.38, '#5d4634'); });
    con(MAT.piedra, () => P.caja(m, c - 1.2, c + 1.2, 6.18, 6.28, 0, 0.48, '#a08a70', 0.02));
    m.con(MAT.metal, () => { const V = 0.44, F = '#3b2a25', e: [number, number][] = [[c - 1.16, 0], [c - 1.16, V], [c + 1.16, V], [c + 1.16, 0]]; for (const h of [6.4, 7.45]) tubo(m, e.map(([s, v]) => P.en(s, h, v)), h > 7 ? 0.018 : 0.012, F, 4); for (let k = 0; k <= 17; k++) { const s = c - 1.16 + (2.32 * k) / 17; tubo(m, [P.en(s, 6.28, V), P.en(s, 7.45, V)], 0.008, F, 4); } for (const s of [c - 1.16, c + 1.16]) for (const v of [0.12, 0.28]) tubo(m, [P.en(s, 6.28, v), P.en(s, 7.45, v)], 0.008, F, 4); });
  }
  // Ventanas con el derrame pintado de añil.
  azules.forEach((q, i) => { const c = D([15.4, 19.1][i]); con(MAT.enfoscado, () => { forro(q, 0.006, -0.41, ANIL); for (const [a, b, e, f] of [[c - 0.68, c - 0.62, 7.36, 9.14], [c + 0.62, c + 0.68, 7.36, 9.14], [c - 0.62, c + 0.62, 9.1, 9.15]]) P.caja(m, a, b, e, f, 0, 0.01, ANIL); P.rect(m, c - 0.62, c + 0.62, 7.4, 9.1, -0.42, ANIL); }); abanico(c, 1.5, 9.17, 0.5);
    con(MAT.madera, () => { P.caja(m, c - 0.46, c + 0.46, 7.42, 8.92, -0.42, -0.36, '#4a3a30'); }); con(MAT.vidrio, () => { for (const g of [-0.21, 0.21]) P.rect(m, c + g - 0.17, c + g + 0.17, 7.5, 8.82, -0.352, '#5c6a70'); }); });
  // Puerta vieja de tablas, con montante de rejilla y recerco de ladrillo claro.
  { const c = D(12.4); con(LADRILLO, () => { for (const [a, b] of [[c - 0.86, c - 0.62], [c + 0.62, c + 0.86]]) P.caja(m, a, b, 3.5, 4.1, 0, 0.016, '#bf9f76'); P.caja(m, c - 0.86, c + 0.86, 4.1, 4.42, 0, 0.016, '#bf9f76'); }); con(MAT.enfoscado, () => forro(vieja, 0.003, -0.49, '#b5a48a')); O.hojaTablas(P, c - 0.62, c + 0.62, 1.12, () => 3.45, -0.46, 9, ['#8c7a66', '#7d6b58', '#968570']); con(MAT.madera, () => { P.caja(m, c - 0.62, c + 0.62, 3.45, 3.62, -0.5, -0.42, VIEJA); }); con(MAT.liso, () => P.rect(m, c - 0.62, c + 0.62, 3.62, 4.1, -0.5, HUECO)); O.reja(P, c - 0.58, c + 0.58, 3.64, 4.08, -0.46, 0.09, [], '#3a2c26', 0.006); con(MAT.madera, () => P.caja(d, c - 0.02, c + 0.02, 1.12, 3.45, -0.455, -0.435, '#5f5040'), d);
    // Peldaños de piedra gastada: cada hilada, de varias losas sueltas, con el canto comido y sin escuadra.
    for (let i = 0; i < 6; i++) { const g = 1.9 - i * 0.2, v = 1.95 - i * 0.3, n = 4 + (i % 2); con(LABRADA, () => { let s = c - g + 0.12 * al(i * 3); const fin = c + g - 0.12 * al(i * 7); P.caja(m, s + 0.04, fin - 0.04, i ? i * 0.18 - 0.02 : -0.4, (i + 1) * 0.18 - 0.05, 0, v - 0.09, '#8d7c62');
        for (let j = 0; j < n; j++) { const t = j === n - 1 ? fin : s + ((fin - s) / (n - j)) * (0.75 + 0.5 * al(i * 11 + j * 3)), e = al(i * 5 + j * 7); P.caja(m, s + 0.008, t - 0.008, i ? i * 0.18 + 0.01 * e : -0.4, (i + 1) * 0.18 - 0.035 * e, 0, v - 0.1 * al(i * 13 + j * 5), ['#b9a27a', '#a8926c', '#c4b084', '#9c8a6a'][Math.floor(al(i * 17 + j * 9) * 4)], 0.035); s = t; } }); } }
  // Puerta añil con peldaños de baldosa y frente de azulejo.
  { const c = D(15.4); con(MAT.enfoscado, () => { P.caja(m, c - 0.82, c + 0.82, 3.95, 4.95, 0, 0.012, '#cbb193'); P.caja(m, c - 0.74, c - 0.6, 0.85, 3.98, 0, 0.02, ANIL); P.caja(m, c + 0.6, c + 0.74, 0.85, 3.98, 0, 0.02, ANIL); P.caja(m, c - 0.6, c + 0.6, 3.85, 3.98, 0, 0.02, ANIL); forro(anil, 0.003, -0.49, '#d8dcdf'); }); con(MAT.madera, () => { P.rect(m, c - 0.6, c + 0.6, 0.85, 3.85, -0.5, '#b4b6b0'); P.caja(d, c - 0.5, c + 0.5, 0.95, 3.7, -0.5, -0.47, '#c3c5bf', 0.02); });
    for (let i = 0; i < 5; i++) { const h = i * 0.17, v = 1.7 - i * 0.33; con(MAT.baldosa, () => P.caja(m, c - 0.9, c + 0.9, i ? h : -0.4, h + 0.17, 0, v, '#a4573d')); con(MAT.plastico, () => { for (let s = -6; s < 6; s++) { P.rect(d, c + s * 0.15 + 0.005, c + s * 0.15 + 0.145, h + 0.01, h + 0.135, v + 0.004, '#e4dfcf'); P.con(d, MAT.plastico, () => d.quad(P.en(c + s * 0.15 + 0.075, h + 0.03, v + 0.006), P.en(c + s * 0.15 + 0.115, h + 0.072, v + 0.006), P.en(c + s * 0.15 + 0.075, h + 0.115, v + 0.006), P.en(c + s * 0.15 + 0.035, h + 0.072, v + 0.006), s % 2 ? '#5673a4' : '#b9854a', P.n)); } }, d); } }
  { const c = D(19.1); abanico(c, 2.2, 4.95, 0.7, 0.35); O.hojaTablas(P, c - 0.6, c + 0.6, 0, () => 2.45, -0.25, 7, ['#7a5c46', '#6b4f3b', '#84664e']); con(MAT.madera, () => P.caja(m, c - 1.7, c + 1.6, 3.75, 3.87, 0, 0.03, '#5b4634')); const v = vano(c, 0.4, 3.9, 4.5, 8); con(MAT.liso, () => P.fondo(m, v, 0.006, HUECO)); }
  farolCorona(m, d, P, D(17.9), 4.9);
  con(MAT.metal, () => { const c = D(5.5); m.quad(P.en(c - 0.2, 7.3, 0.02), P.en(c, 7.02, 0.02), P.en(c + 0.2, 7.3, 0.02), P.en(c, 7.62, 0.02), '#2a2320', P.n); P.caja(m, D(6.1), D(5.85), 1.5, 1.95, 0, 0.03, '#2c2826'); }); con(MAT.plastico, () => { P.caja(m, D(14.05), D(13.8), 4.9, 5.25, 0, 0.12, '#bdb8aa'); P.caja(m, D(12.75), D(12.58), 4.7, 4.9, 0, 0.1, '#6f9ec4'); });
  // Acometidas grapadas a la fachada y del poste al muro.
  d.con(MAT.plastico, () => { const C = '#1d1c1b', hilo = (l: V3[], r = 0.012) => tubo(d, l, r, C, 5), comba = (a: V3, b: V3, f: number) => Array.from({ length: 9 }, (_, k): V3 => { const t = k / 8; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - f * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; }), poste = (h: number) => P.en(D(14.2) + (D(13.8) - D(14.2)) * (h / 9.5), h, 0.86 - 0.035 * h);
    hilo(comba(poste(7.3), P.en(D(13.1), 6.85, 0.03), 0.12)); hilo([P.en(D(13.1), 6.85, 0.03), P.en(D(13.05), 6.1, 0.03), P.en(D(13.25), 5.95, 0.03), P.en(D(13.3), 5.2, 0.03), P.en(D(13.85), 5.1, 0.05)]); hilo(comba(poste(6.3), P.en(D(13.95), 5.25, 0.06), 0.1));
    hilo([P.en(D(14.05), 5, 0.04), P.en(D(14.5), 4.95, 0.03), P.en(D(14.55), 3.2, 0.03), P.en(D(14.6), 2.3, 0.03)]); for (const h of [6.9, 7.6]) hilo(comba(poste(h), P.en(D(21), h + 0.35, 0.05), 0.25)); hilo(comba(poste(6.1), P.en(D(17.9), 6.05, 0.05), 0.1)); });
  // Poste de madera delante de la fachada, algo vencido.
  m.con(MAT.madera, () => tubo(m, [P.en(D(14.2), -0.3, 0.75), P.en(D(13.8), 9.5, 0.42)], 0.12, '#86543d', 8, 0.095));
  // Basamento gastado: calvas de enfoscado, ladrillo rojo a la vista y la franja de yeso.
  const calva = (s: number, h: number, w: number, g: number, tipo: number, c: string, v: number, sem: number) => con(tipo, () => P.fondo(m, Array.from({ length: 18 }, (_, k): P2 => { const a = (k / 18) * 6.2832, r = 0.72 + 0.4 * azar(sem * 7.1 + k * 3.3); return [Math.min(LS, s + Math.cos(a) * w * r), Math.max(-0.2, h + Math.sin(a) * g * r)]; }), v, c));
  // Revoco pardo corrido, de la puerta vieja a la esquina, con el borde de arriba roto.
  con(MAT.enfoscado, () => { const a = D(10.4), n = 90, h = (k: number) => 1.42 + 0.2 * Math.sin(k * 0.21) * Math.sin(k * 0.083 + 1) + 0.11 * Math.sin(k * 0.13 + 2) + 0.045 * al(k * 3.7) + 0.07 * al(Math.floor(k / 4) * 5.3); for (let k = 0; k < n; k++) { const s0 = a + ((LS - 0.02 - a) * k) / n, s1 = a + ((LS - 0.02 - a) * (k + 1)) / n; m.quad(P.en(s0, -0.4, 0.008), P.en(s1, -0.4, 0.008), P.en(s1, h(k + 1), 0.008), P.en(s0, h(k), 0.008), tono('#94765a', al(Math.floor(k / 9) * 5), 0.04).getStyle(), P.n); } });
  for (let i = 0; i < 6; i++) calva(D(1.4 + i * 1.55 + 0.6 * al(i)), 0.7 + 0.8 * al(i * 3), 0.7, 0.35, MAT.enfoscado, tono('#a08366', al(i * 5), 0.1).getStyle(), 0.0095 + 0.0004 * i, i);
  /** Ladrillo rojo a la vista donde ha caído el revoco: por hiladas, con los extremos a dientes. */
  const roto = (q: number, h: number, w: number, g: number, sem: number) => con(LADRILLO, () => { const n = Math.round((g * 2) / 0.066); for (let k = 0; k < n; k++) { const y0 = h - g + k * 0.066, f = Math.sqrt(Math.max(0, 1 - ((k + 0.5) / n * 2 - 1) ** 2)), i = D(q) - w * f * (0.55 + 0.6 * azar(sem * 3.1 + k)), j = D(q) + w * f * (0.55 + 0.6 * azar(sem * 5.7 + k)); if (y0 < -0.1) continue; const corte = azar(sem + k * 1.7) > 0.72 ? i + (j - i) * (0.3 + 0.4 * azar(sem * 2 + k)) : 0, fila = (a: number, b: number) => b - a > 0.08 && P.rect(m, a, Math.min(LS - 0.02, b), y0, y0 + 0.058, 0.0145, tono(ROJO, azar(sem * 7 + k * 2.3), 0.22).getStyle()); if (corte) { fila(i, corte - 0.09); fila(corte + 0.09, j); } else fila(i, j); } });
  for (const [k, [q, h, w, g]] of [[2.4, 1.52, 1.05, 0.26], [3.9, 1.4, 0.5, 0.2], [1.5, 1.12, 0.8, 0.26], [5.1, 0.92, 0.55, 0.13], [7.6, 0.86, 0.9, 0.16], [1.9, 0.62, 0.7, 0.22], [0.9, 0.42, 0.9, 0.36], [3.2, 0.2, 1.2, 0.2], [6.1, 0.24, 0.8, 0.12], [8.6, 0.28, 0.7, 0.18], [9.7, 0.8, 0.35, 0.12]].entries()) roto(q, h, w, g, 3 + k * 1.31);
  con(MAT.enfoscado, () => { let s = D(11.2); for (let i = 0; s < D(3.6); i++) { const t = s + 0.4 + 0.5 * al(i * 3), a = 2.12 + 0.08 * al(i * 7), b = 2.36 + 0.08 * al(i * 11); P.rect(m, s, Math.min(t, D(3.6)), a, b, 0.012, YESO); s = t; } });

  // ---------- ala sur ----------
  { const G = '#a89a82', G2 = '#9c917d', c = D(23.85), W = 1.5, T = 4.25; // portada de sillería con escudo, con las fotos de fachada del Catastro
    const ven: [number, number, number, number][] = [[29.6, 0.36, 7.1, 8.2], [31.8, 0.36, 7, 8.1], [29.6, 0.33, 4, 5.1], [31.3, 0.36, 4.2, 5.3], [29.8, 0.42, 1.65, 2.75]], az = cuadro(D(25.6) - 0.5, D(25.6) + 0.5, 7, 8.5), [hx, , hz] = P.en(D(31.2), 0, 0.3), pie = Math.min(0, suelo(hx, hz) + 0.14 - y), chica = cuadro(D(31.2) - 0.42, D(31.2) + 0.42, pie, 2.1); // la puerta baja hasta la calle, que ahí va en cuesta
    O.paño(P, LADRILLO, cuadro(0, D(corte), -5, bajo), [cuadro(c - W, c + W, 0, T), az, chica, ...ven.map(([s, w, a, b]) => cuadro(D(s) - w, D(s) + w, a, b))], OCRE, 0.3);
    con(MAT.enfoscado, () => { const a = D(25.6); for (const [x, z, h0, h1] of [[a - 0.72, a - 0.5, 6.85, 8.75], [a + 0.5, a + 0.72, 6.85, 8.75], [a - 0.5, a + 0.5, 8.5, 8.75], [a - 0.5, a + 0.5, 6.85, 7]]) P.caja(m, x, z, h0, h1, 0, 0.012, ANIL); forro(az, 0.003, -0.29, ANIL);
      for (const [s, w, h0, h1] of ven.filter((_, k) => k !== 3)) for (const [x, z, e, f] of [[-w - 0.16, -w, h0 - 0.12, h1 + 0.14], [w, w + 0.16, h0 - 0.12, h1 + 0.14], [-w, w, h1, h1 + 0.14], [-w, w, h0 - 0.12, h0]]) P.caja(m, D(s) + x, D(s) + z, e, f, 0, 0.012, '#c9c1b1');
      const q = D(31.2); P.caja(m, q - 0.75, q + 0.6, 2.1, 2.5, 0, 0.012, '#cfcabd'); P.caja(m, q - 0.62, q - 0.42, pie, 2.1, 0, 0.012, '#cfcabd'); P.caja(m, q + 0.42, q + 0.56, pie, 2.1, 0, 0.012, '#cfcabd'); });
    con(MAT.vidrio, () => { P.rect(m, D(25.6) - 0.5, D(25.6) + 0.5, 7, 8.5, -0.29, '#5c6a70'); for (const [s, w, a, b] of ven) P.rect(m, D(s) - w, D(s) + w, a, b, -0.29, HUECO); }); con(MAT.madera, () => { P.caja(m, D(25.6) - 0.04, D(25.6) + 0.04, 7, 8.5, -0.29, -0.24, '#3e4b58'); P.rect(m, D(31.3) - 0.36, D(31.3) + 0.36, 4.2, 5.3, -0.27, '#4f4036'); });
    O.reja(P, D(29.8) - 0.42, D(29.8) + 0.42, 1.65, 2.75, -0.06, 0.13, [2.2], '#3a3632', 0.007); O.hojaTablas(P, D(31.2) - 0.42, D(31.2) + 0.42, pie, () => 2.08, -0.22, 5, ['#6a5442', '#5e4a3a']); farolCorona(m, d, P, D(31), 5.6);
    // Zócalo de enfoscado viejo hasta el suelo, cortado en el recerco de la puerta y por debajo de la ventana (foto del Catastro).
    const corta = (q: P2[], lim: number, g: number): P2[] => q.flatMap((a, k): P2[] => { const b = q[(k + 1) % q.length], fa = (a[0] - lim) * g, fb = (b[0] - lim) * g, r: P2[] = fa >= 0 ? [a] : []; if (fa * fb < 0) r.push([lim, a[1] + ((b[1] - a[1]) * fa) / (fa - fb)]); return r; });
    for (let i = 0; i < 7; i++) { const cs = D(26.8 + i * 0.95), ch = 0.75 + 0.3 * al(i * 3), mancha = Array.from({ length: 22 }, (_, k): P2 => { const a = (k / 22) * 6.2832, r = 0.72 + 0.4 * azar((40 + i) * 7.1 + k * 3.3); return [Math.max(0, cs + Math.cos(a) * 0.95 * r), Math.sin(a) < -0.05 ? -1.3 : Math.min(1.5, ch + Math.max(0, Math.sin(a)) * 0.75 * r)]; });
      for (const t of [corta(mancha, D(31.2) - 0.63, -1), corta(mancha, D(31.2) + 0.57, 1)]) if (t.length > 2) con(MAT.enfoscado, () => P.fondo(m, t, 0.006 + 0.0004 * i, tono('#a3957f', al(i * 5), 0.1).getStyle())); }
    con(LABRADA, () => {
      // Jambas de sillares cajeados, cada uno con su resalto.
      for (const g of [-1, 1]) { const x = Math.min(c + g * W, c + g * (W + 0.85)), z = x + 0.85; let h = -0.3; for (let i = 0; h < T + 0.9; i++) { const t = Math.min(T + 0.95, h + (i ? 0.62 + 0.08 * al(i * 3) : 0.95)); P.caja(m, x, z, h + 0.01, t - 0.01, 0, 0.1, tono(G, al(i * 7 + g), 0.12), 0.015); if (i) P.caja(m, x + 0.13, z - 0.13, h + 0.11, t - 0.11, 0.1, 0.15, tono(G2, al(i * 11 + g), 0.1), 0.03); h = t; } }
      // Dintel adovelado.
      for (let i = 0; i < 7; i++) { const a = -W + (2 * W * i) / 7, b = -W + (2 * W * (i + 1)) / 7 - 0.012, e = 0.12; m.quad(P.en(c + a, T, 0.1), P.en(c + b, T, 0.1), P.en(c + b * (1 + e), T + 0.95, 0.1), P.en(c + a * (1 + e), T + 0.95, 0.1), tono(G, al(i * 5), 0.14), P.n); } P.rect(m, c - W, c + W, T, T + 0.95, 0.09, G2); P.caja(m, c - W, c + W, T - 0.12, T, 0, 0.04, '#cfc8b8');
      P.imposta(m, [[c - 2.4, 0], [c - 2.4, 0.1], [c + 2.4, 0.1], [c + 2.4, 0]], [[0, 0], [0.06, 0.03], [0.08, 0.12], [0.2, 0.18], [0.22, 0.3], [0, 0.34]], T + 0.95, G);
      // Remate de lados cóncavos con el escudo en medio y tres bolas. El blasón está gastado y no se lee: el campo va liso.
      const h = T + 1.28, lado = Array.from({ length: 13 }, (_, k): P2 => { const a = (k / 12) * Math.PI / 2; return [0.72 + 1.6 * (1 - Math.sin(a)), h + 0.12 + 1.35 * (1 - Math.cos(a))]; }), der = lado.map(([s, q]): P2 => [c + s, q]), izq = lado.map(([s, q]): P2 => [c - s, q]);
      P.fondo(m, [[c - 2.32, h], [c + 2.32, h], ...der.slice().reverse(), [c + 0.45, h + 1.75], [c - 0.45, h + 1.75], ...izq], 0.13, G);
      P.moldura(m, izq.slice().reverse().sort((a, b) => a[0] - b[0]), [[0.13, -0.1], [0.2, -0.08], [0.24, 0], [0.24, 0.06], [0, 0.08]], G, { suave: true }); P.moldura(m, der.slice().sort((a, b) => a[0] - b[0]), [[0.13, -0.1], [0.2, -0.08], [0.24, 0], [0.24, 0.06], [0, 0.08]], G, { suave: true });
      const el = (rx: number, ry: number) => Array.from({ length: 24 }, (_, k): P2 => { const a = (-k / 24) * 6.2832; return [c + Math.cos(a) * rx, h + 0.85 + Math.sin(a) * ry]; }); P.moldura(m, el(0.56, 0.7), [[0.13, -0.03], [0.26, 0], [0.29, 0.06], [0.24, 0.13], [0.2, 0.15]], '#b3a68f', { cerrado: true, suave: true }); P.fondo(m, el(0.57, 0.71), 0.23, '#a39782'); P.caja(m, c - 0.34, c + 0.34, h + 1.58, h + 1.74, 0.1, 0.3, '#b3a68f', 0.02);
      for (const o of [-2.1, 0, 2.1]) { const a = o ? h : h + 1.74, b = P.en(c + o, 0, 0.18); torno(m, b, [[0.13, a], [0.13, a + 0.06], [0.06, a + 0.12], [0.06, a + 0.18]], 12, G); esfera(m, P.en(c + o, a + 0.3, 0.18), 0.15, G, 12); }
    });
    // Portón de tablas en espiga, dos hojas con sus cuarteles.
    con(TABLON, () => P.rect(m, c - W, c + W, 0, T, -0.29, '#564b41')); m.con(MAT.madera, () => { const F = 4, n = 9; for (const g of [0, 1]) for (let f = 0; f < F; f++) { const x0 = c - W + g * W + 0.02, w = W - 0.04, y0 = (T * f) / F + 0.02, hh = T / F - 0.04, sube = (f + g) % 2 ? 1 : -1; for (const mitad of [0, 1]) for (let i = -n; i < n; i++) { // cada tabla, recortada al medio cuartel
          const a = x0 + (mitad * w) / 2, b = a + w / 2 - 0.004, p = 0.13, ss = sube * (mitad ? -1 : 1), hA = y0 + i * p, hB = hA + ss * (w / 2) * 0.9, r = (v: number) => Math.max(y0, Math.min(y0 + hh, v)), t = p - 0.008; if (Math.max(hA, hB) + t < y0 || Math.min(hA, hB) > y0 + hh) continue; m.quad(P.en(a, r(hA), -0.27), P.en(b, r(hB), -0.27), P.en(b, r(hB + t), -0.27), P.en(a, r(hA + t), -0.27), tono(['#80756a', '#6f655b', '#8d8274'][(i + n) % 3], al(i * 3 + f * 7 + g), 0.14), P.n); } } P.caja(m, c - 0.03, c + 0.03, 0, T, -0.29, -0.23, '#4c4239'); });
  }

  // ---------- parte trasera en ruina ----------
  /** Muro sin cubierta: remate roto en escalones menudos, hecho de la misma fábrica, con sus huecos abiertos de verdad. */
  const ruina = (r0: P2, r1: P2, h0: number, h1: number, c: string, tipo: number, huecos: [number, number, number, number][] = [], g = 0.45) => {
    const A = new Plano(r0, r1, y, y - 2), L = A.L, n = Math.max(3, Math.round(L / 0.42)), H = (k: number) => h0 + ((h1 - h0) * k) / n + (azar(r0[0] * 3 + r1[1] * 7 + Math.floor(k / 3)) - 0.55) * 1 + (azar(k * 5.3 + r0[1]) - 0.5) * 0.28;
    const borde: P2[] = [[0, -9], [L, -9]]; for (let k = n - 1; k >= 0; k--) { const h = H(k); borde.push([(L * (k + 1)) / n, h], [(L * k) / n, h - 0.02]); }
    const q = huecos.map(([s, w, a, b]) => cuadro(s - w / 2, s + w / 2, a, b)), B = new Plano(r1, r0, y, y - 2);
    const inv = (l: P2[]) => l.map(([s, h]): P2 => [L - s, h]);
    A.con(m, tipo, () => { A.pano(m, borde, q, g / 2, c, g); }); B.con(m, tipo, () => { B.pano(m, inv(borde), q.map(inv), g / 2, c); });
    A.con(m, LABRADA, () => { for (let k = 0; k < n; k++) { const h = H(k), s0 = (L * k) / n, s1 = (L * (k + 1)) / n; m.quad(A.en(s0, h - 0.02, g / 2), A.en(s1, h, g / 2), A.en(s1, h, -g / 2), A.en(s0, h - 0.02, -g / 2), c, [0, 1, 0]); if (k + 1 < n) { const t = H(k + 1) - 0.02; m.quad(A.en(s1, h, g / 2), A.en(s1, t, g / 2), A.en(s1, t, -g / 2), A.en(s1, h, -g / 2), c, A.dir(t > h ? -1 : 1, 0, 0)); } } for (const [s, h, z] of [[0, H(0) - 0.02, -1], [L, H(n - 1), 1]]) m.quad(A.en(s, -9, g / 2), A.en(s, h, g / 2), A.en(s, h, -g / 2), A.en(s, -9, -g / 2), c, A.dir(z, 0, 0)); });
    for (const v of [g / 2, -g / 2]) { const a = A.en(0, 0, v), b = A.en(L, 0, v); segs.push([a[0], a[2], b[0], b[2]]); }
  };
  const REV = '#bda98d', MIN = '#ae9675';
  ruina([-53.2, 3], [-55.7, 16.3], 10.2, 9.3, REV, 7, [[2.6, 0.9, 5.2, 6.8], [6.5, 0.9, 5.2, 6.8], [10.5, 0.9, 5.2, 6.8]]); ruina([-55.7, 16.3], [-57, 27.6], 8, 5.2, MIN, MAMPUESTO, [[3, 0.9, 3, 4.6], [7, 0.9, 2.6, 3.9]]);
  ruina([-53.2, 3], [-35, 5], 9.6, 10, MIN, MAMPUESTO, [[4.5, 0.8, 5.4, 6.8], [9.5, 0.8, 5.4, 6.8]]); ruina([-45.9, 4.2], [-47.6, 28], 8.6, 5.4, MIN, MAMPUESTO, [[5, 0.9, 4.2, 5.8], [11, 0.9, 4, 5.6], [17, 0.9, 3, 4.4]]);
  ruina([-55.7, 16.3], [-34.4, 16], 7.6, 8.4, '#bd9a70', MAMPUESTO, [[5, 0.9, 4, 5.5], [14, 0.9, 4, 5.5]]); ruina([-57, 27.6], [-47.6, 28], 4.9, 4.6, MIN, MAMPUESTO, [[3, 0.8, 2, 3.2]]);
  ruina([-51, 29.5], [-51.6, 44.5], 4.6, 7, MIN, MAMPUESTO, [[11.6, 0.8, 1.6, 2.4], [11.6, 0.8, 3.6, 4.4]]); ruina([-57.6, 29], [-60.5, 42.5], 1.6, 3.4, MIN, MAMPUESTO);
  // Tres tornapuntas de acero oscuro que sujetan el muro del oeste.
  { const W = new Plano([-55.7, 16.3], [-53.2, 3], y), oeste = W.n[0] < 0 ? W : new Plano([-53.2, 3], [-55.7, 16.3], y), pie = suelo(-58.5, 10) - y; m.con(MAT.metal, () => { for (const s of [3, 6.4, 9.8]) { tubo(m, [oeste.en(s, pie - 0.3, 4.6), oeste.en(s, 8.2, 0.25)], 0.11, '#3a2a27', 4); tubo(m, [oeste.en(s, pie - 0.3, 2.6), oeste.en(s, 4.8, 0.25)], 0.09, '#3a2a27', 4); oeste.caja(m, s - 0.08, s + 0.08, 2, 9, 0.225, 0.3, '#3a2a27'); } }); }

  // ---------- torreón ----------
  { const cx = -59.3, cz = 46.3, gi = Math.atan2(-9, 31), base = Math.max(suelo(cx, cz), suelo(cx + 3, cz - 3));
    const c4 = (r: number): P2[] => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [cx + (Math.cos(gi) * a - Math.sin(gi) * b) * r, cz + (Math.sin(gi) * a + Math.cos(gi) * b) * r]);
    const R = 2.85, alta = c4(R), talud = (r0: number, r1: number, h0: number, h1: number, c: string) => corre(m, c4(r1), [[r0 - r1, h0], [0, h1]], base, c, MAMPUESTO, base - 1);
    talud(3.95, 3.15, -4, 7.3, '#a18b6f'); talud(3.12, R, 7.3, 9.3, '#ae9b83');
    c4(3.9).forEach((a, k, t) => { const b = t[(k + 1) % 4]; segs.push([a[0], a[1], b[0], b[1]]); });
    corre(m, c4(3.15), [[0, 7.2], [0.09, 7.2], [0.09, 7.34], [0, 7.34]], base, '#6e2f2c', MAT.metal); corre(m, alta, [[0, 9.2], [0.09, 9.2], [0.09, 9.34], [0, 9.34]], base, '#6e2f2c', MAT.metal);
    lados(alta, base, base - 9).forEach((Q, i) => {
      const e = Q.L / 2; O.paño(Q, LADRILLO, cuadro(0, Q.L, 9.3, 14.5), [cuadro(e + 0.7, e + 0.82, 11, 11.5)], '#a5764a', 0.25); Q.con(m, MAT.liso, () => Q.rect(m, e + 0.7, e + 0.82, 11, 11.5, -0.24, HUECO));
      // Frisos de esquinillas: dos abajo y dos arriba, entre hiladas salientes.
      for (const h of [9.95, 10.2, 12.35, 12.6]) { for (let s = 0.12; s < Q.L - 0.05; s += 0.21) O.esquinilla(Q, s, h, 0.12, 0.1, 0.1, '#a97a4f', d); Q.con(m, LADRILLO, () => { Q.caja(m, 0, Q.L, h - 0.06, h, 0, 0.07, '#9c6d47'); Q.caja(m, 0, Q.L, h + 0.12, h + 0.18, 0, 0.07, '#9c6d47'); }); }
      if (i % 2 === 0) { const v = vano(e, 0.36, 7.75, 8.55, 8); Q.con(m, MAT.liso, () => Q.fondo(m, v, 0.17, HUECO)); }
    });
    corre(m, alta, [[0, 0], [0.08, 0.04], [0.08, 0.12], [0.18, 0.16], [0.18, 0.24]], base + 14.3, '#a97a4f', LADRILLO); lados(alta, base).forEach((Q) => O.tejas(Q, -0.2, Q.L + 0.2, 14.55, 0.3, 0.27, TEJAS));
    // Cubierta de chapa a dos aguas, más ancha que la torre, sobre pies derechos.
    { const Q = lados(alta, base)[0], V = 0.75, L = Q.L, h = 15.05, s0 = -V, s1 = L + V; m.con(MAT.metal, () => { for (const v of [0.02, -L - 0.02]) for (const s of [0.3, L - 0.3]) Q.caja(m, s - 0.05, s + 0.05, 13.4, 15.1, v - 0.05, v + 0.05, '#6e2f2c');
      for (const [a, b] of [[s0, L / 2], [s1, L / 2]]) { const n = 14; for (let k = 0; k < n; k++) for (const [o, w, z] of [[0, 0.5, 0], [0.5, 0.5, 0.035]]) { const v0 = V - ((k + o) * (L + 2 * V)) / n, v1 = V - ((k + o + w) * (L + 2 * V)) / n; m.quad(Q.en(a, h + z, v0), Q.en(b, h + 1.05 + z, v0), Q.en(b, h + 1.05 + z, v1), Q.en(a, h + z, v1), z ? '#8d3d42' : '#7b3338', [0, 1, 0]); m.quad(Q.en(a, h - 0.03, v0), Q.en(b, h + 1.02, v0), Q.en(b, h + 1.02, v1), Q.en(a, h - 0.03, v1), '#77736c', [0, -1, 0]); } }
      for (const v of [V, -L - V]) for (const [a, b] of [[s0, L / 2], [s1, L / 2]]) m.quad(Q.en(a, h - 0.06, v), Q.en(b, h + 0.99, v), Q.en(b, h + 1.09, v), Q.en(a, h + 0.04, v), '#5a2a2a', v > 0 ? Q.n : [-Q.n[0], 0, -Q.n[2]]); }); }
  }
}
