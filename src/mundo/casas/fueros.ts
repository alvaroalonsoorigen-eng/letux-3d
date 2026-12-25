/** Fachadas de Fueros de Aragón, La Muela, la Travesía y Lazán rehechas con la foto de fachada del Catastro y Street View (enero de 2025).
 *  u es la distancia a la esquina izquierda vista desde la calle; las medidas salen de la perspectiva: error de un palmo. */
import { Color } from 'three';
import { portonR, teja } from '../carpinteria';
import { MAT, type V3 } from '../malla';
import type { Kit } from './detalle';
import { choca, metida, pano } from './fuera';
import { hondo, saltado } from './artal';

type P2 = [number, number];
const NEGRO = '#232326';
const pie = (k: Kit, u: number, d: number) => { const [x, , z] = k.P.en(k.P.L - u, 0, d); return (k.c as unknown as { suelo: (x: number, z: number) => number }).suelo(x, z) - k.g; };
const porton = (k: Kit, l: number, r: number, y1: number, c: string, y0 = 0.05) => portonR(k.mm, k.m, k.P, k.hueco(l, r, y0, y1), new Color(c), true, k.pared(1), l * 3);
/** Recerco de moldura: faja sobre el dintel y dos orejas cortas a los lados. */
const moldura = (k: Kit, l: number, r: number, y: number, c: string) => {
  k.caja(l - 0.16, r + 0.16, y + 0.03, y + 0.2, 0, 0.05, c, MAT.piedra); k.caja(l - 0.2, r + 0.2, y + 0.2, y + 0.25, 0, 0.08, c, MAT.piedra);
  for (const [a, b] of [[l - 0.16, l - 0.02], [r + 0.02, r + 0.16]]) k.caja(a, b, y - 0.32, y + 0.03, 0, 0.045, c, MAT.piedra);
};

/** Fueros 4: ocre con despiece, molduras claras y zócalo de sillares. */
export function fueros4(k: Kit) {
  const L = k.P.L, A = k.c.ale - k.g, M = '#e0cc9c', y2 = A - 1.55;
  k.puerta(0.5, 1.45, 2.2, 0, '#43291d'); k.ventana(2.55, 3.45, 1.0, 2.25, { reja: NEGRO, persiana: '#4a3228', baja: 0.6, carp: '#4a2c24' });
  k.ventana(1.4, 2.2, 3.15, 5.1, { persiana: '#5b4038', baja: 0.8, carp: '#4a2c24' }); k.baranda(1.0, 2.75, 3.15, 0.62, { losa: '#4d4a48', c: NEGRO });
  k.ventana(1.5, 2.1, y2, y2 + 0.75, { carp: '#4a2c24', alfeizar: M });
  for (const [l, r, y] of [[0.5, 1.45, 2.2], [2.55, 3.45, 2.25], [1.4, 2.2, 5.1], [1.5, 2.1, y2 + 0.75]]) moldura(k, l, r, y, M);
  // Zócalo: una hilada de sillar claro y otra tostada, a los dos lados de la puerta.
  for (const [a, b] of [[0, 0.5], [1.45, L]] as P2[]) { k.aparejo(a, b, -0.8, 0.42, 1, '#d8d0bd', 0.022); k.aparejo(a, b, 0.42, 0.92, 1, '#cdb074', 0.026); k.caja(a, b, 0.92, 0.96, 0, 0.035, '#d9c48f', MAT.piedra); }
  // Despiece: junta fina cada 70 cm, interrumpida en los huecos.
  const huecos: [number, number, number, number][] = [[0.3, 1.65, 0, 2.5], [2.35, 3.65, 0.9, 2.55], [1.0, 2.75, 2.9, 4.1], [1.2, 2.4, 4.1, 5.4], [1.3, 2.3, y2 - 0.1, y2 + 1.05]];
  for (let y = 1.62; y < A - 0.35; y += 0.7) {
    let u = 0; const corta = huecos.filter((h) => y > h[2] && y < h[3]).map((h): P2 => [h[0], h[1]]).sort((p, q) => p[0] - q[0]);
    for (const [a, b] of [...corta, [L, L] as P2]) { if (a > u + 0.05) k.trazo([[u, y], [a, y]], 0.006, 0.018, '#a8743f', MAT.enfoscado); u = Math.max(u, b); }
  }
  k.caja(1.98, 2.28, 0.18, 0.62, 0.02, 0.04, NEGRO, MAT.metal);
}

/** La carnicería, en la esquina de Fueros: rótulo en relieve sobre la puerta verde de chapa, balcón y ventanuco. */
export function carniceria(k: Kit) {
  const A = k.c.ale - k.g, B = '#e9e7e0';
  k.puerta(2.0, 2.85, 2.3, 1, '#1f6b48', undefined, B); k.caja(1.72, 3.12, 2.42, 2.74, 0, 0.03, '#aaa392', MAT.enfoscado, k.mm); k.texto('CARNICERIA', 2.42, 2.58, 0.15, 0.036, '#6d675b');
  k.caja(3.35, 3.8, 1.25, 1.85, 0, 0.06, '#8d979b', MAT.metal); k.caja(1.62, 1.86, 1.35, 1.6, 0, 0.1, '#ecebe6', MAT.plastico);
  k.ventana(1.75, 2.75, 2.98, 5.1, { persiana: '#eceae4', baja: 0.55, carp: '#e4e3de', jamba: B }); k.baranda(1.35, 3.15, 2.98, 0.6, { losa: '#c9c5ba', c: NEGRO });
  k.ventana(2.0, 2.65, A - 1.5, A - 0.75, { carp: '#8d8b84', persiana: '#8d8b84', baja: 0.35 });
  saltado(k, [[3.95, 1.0, 0.8, 0.75, 0.75], [0.7, 1.05, 1.0, 0.4, 0.7], [3.8, 2.4, 0.6, 0.7, 0.55], [2.3, 5.6, 1.9, 0.7, 0.3]], '#b2a792');
  k.cable([[0.02, 2.86], [1.3, 2.84], [3.3, 2.88], [3.75, 3.1], [3.78, 5.2], [4.3, 5.35]]);
}

/** La Muela 34: ladrillo y adobe viejos, arco de descarga sobre la puerta de chapa y dos huecos altos. */
export function muela34(k: Kit) {
  const { m, P } = k, c = 1.72, Y = 2.05, y = Math.min(3.35, k.c.ale - k.g - 1.15);
  porton(k, 1.3, 2.12, 2.0, '#a9b0b1');
  m.con(MAT.enfoscado, () => { const n = 25; for (let i = 0; i < n; i++) {
    const a = Math.PI * (1 - (i + 0.5) / n), w = (Math.PI * 0.62) / n / 2 - 0.006, f = (r: number, o: number): V3 => P.en(k.s(c + Math.cos(a + o) * r), k.g + Y - 0.1 + Math.sin(a + o) * r * 0.86, 0.02);
    m.quad(f(0.62, w), f(0.62, -w), f(1.0, -w), f(1.0, w), i % 2 ? '#b5794c' : '#a56a40', [P.nx, 0, P.nz]); } });
  k.ventana(1.15, 1.65, y, y + 0.72, { carp: '#8a5a38', persiana: '#9a6a44', baja: 0.99, prof: 0.14 }); k.ventana(2.0, 2.6, y + 0.05, y + 0.78, { carp: '#4a3a2e', jamba: '#cfc6b2', prof: 0.3 });
  saltado(k, [[0.6, 0.55, 0.99, 1.08, 0.75], [2.95, 0.4, 0.72, 0.72, 0.75]], '#cfc3a8'); k.caja(0.12, 0.38, 2.75, 3.1, 0, 0.12, '#d8d6ce', MAT.plastico); k.mazo(0.05, P.L - 0.05, 2.72, 3);
}

/** La Muela 8: alero de cuatro filas de teja pintada, puerta con recerco rojo y desconchados. */
export function muela8(k: Kit) {
  const { mm, P } = k, A = k.c.ale - k.g, R = '#a8382c', n = Math.round(P.L / 0.21);
  k.ventana(1.05, 1.8, Math.min(2.85, A - 1.6), Math.min(3.75, A - 0.75), { persiana: '#3c8f99', baja: 0.99, carp: '#3c8f99', prof: 0.3 });
  k.puerta(2.82, 3.68, 2.05, 1, '#6b7479', '#1f2a2c|#e8e6df', '#ece8de');
  for (const [a, b, y0, y1] of [[2.6, 2.82, -0.3, 2.05], [3.68, 3.9, -0.3, 2.05], [2.6, 3.9, 2.05, 2.28]]) k.caja(a, b, y0, y1, 0, 0.022, R);
  mm.con(MAT.enfoscado, () => { for (let f = 0; f < 4; f++) for (let i = 0; i < n; i++) {
    const s = (P.L * (i + 0.5 + (f % 2) * 0.5)) / n; if (s > P.L - 0.04) continue;
    const y = k.c.ale - 0.1 - f * 0.11, d = 0.5 - f * 0.12; teja(mm, P.en(s, y, 0), P.en(s, y - 0.03, d), 0.095, f % 2 ? '#8f3428' : R, 3); } });
  k.caja(2.2, 2.44, 1.35, 1.7, 0, 0.02, '#c9a94a', MAT.plastico);
  saltado(k, [[0.8, 1.05, 0.7, 0.4, 0.7], [1.75, 1.35, 0.6, 0.35, 0.55]], '#a18f74');
}

/** Fueros 9: puerta con cortina de rayas, reja, balcón de carpintería azul y el enlucido bajo saltado. */
export function fueros9(k: Kit) {
  const A = k.c.ale - k.g, AZ = '#86a9bb';
  k.puerta(0.3, 1.15, 2.15, 1, '#8b8f90', '#d7a3a8|#efe9e4'); k.ventana(1.9, 2.75, 0.95, 2.2, { reja: '#3a2c28', carp: '#d9d8d2', persiana: '#d9d8d2', baja: 0.3 });
  k.ventana(1.05, 2.0, 2.95, 4.95, { carp: AZ, metal: true }); k.baranda(0.8, 2.35, 2.95, 0.55, { losa: '#e6e3da', c: NEGRO, ornada: true });
  k.ventana(1.2, 1.75, A - 1.45, A - 0.75, { persiana: '#b98a54', baja: 0.99, carp: '#a07a4c' });
  saltado(k, [[0.15, 0.8, 0.3, 0.45, 0.7], [1.5, 0.7, 0.4, 0.35, 0.6], [2.95, 0.6, 0.7, 0.45, 0.7]], '#a18f74'); k.caja(0.06, 0.26, 2.4, 2.75, 0, 0.1, '#dedcd4', MAT.plastico);
}

/** 4197103, frente: medio de ladrillo con portón gris y medio pintado de negro con portón verde. */
export function cobertizoFrente(k: Kit) {
  const A = k.c.ale - k.g; k.aparejo(0.75, 3.75, 2.8, A - 0.12, 8, '#b5694e', 0.02); porton(k, 0.75, 3.6, 2.7, '#7f878b');
  k.aparejo(4.55, 7.55, 2.25, A - 0.1, 3, '#222325', 0.02); for (const [a, b] of [[4.55, 4.85], [7.25, 7.55]]) k.aparejo(a, b, -0.5, 2.25, 3, '#222325', 0.02);
  porton(k, 4.85, 7.25, 2.25, '#83b844'); k.texto('CONFUSION', 5.95, A - 0.62, 0.3, 0.03, '#9cc7ac', 0.045);
}
/** 4197103, cara del oeste: piedra y barro, puerta de chapa negra y cinco peldaños de piedra que suben de frente. */
export function cobertizoOeste(k: Kit) {
  const u = 2.75, a = u - 0.5, b = u + 0.5, n = 5, F = 0.3, g0 = pie(k, u, n * F), Y = Math.max(g0 + n * 0.18, pie(k, u, 0.1) + 0.05);
  k.puerta(a, b, Y + 1.9, 1, '#26262a', undefined, undefined, Y);
  for (let i = 0; i < n; i++) k.caja(a - 0.15 + (i % 2) * 0.05, b + 0.15 - ((i + 1) % 2) * 0.05, g0 - 0.6, g0 + ((Y - g0) * (i + 1)) / n, 0, F * (n - i), i % 2 ? '#a99a7f' : '#b5a68a', MAT.piedra, k.mm);
  saltado(k, [[1.0, Y + 0.9, 1.44, 1.26, 0.75], [4.7, Y + 1.0, 1.8, 1.17, 0.75], [6.0, Y + 0.3, 0.9, 0.9, 0.75], [3.9, Y + 2.0, 1.26, 0.54, 0.75], [1.5, Y + 2.2, 1.44, 0.54, 0.75]], '#b9a688');
}

/** Fueros 15: a la derecha del garaje, murete de piedra y ladrillo con pilares, verja de puntas, cancela negra y porche de teja. */
export function fueros15(k: Kit) {
  const { m, mm, P } = k, g = k.g, L = P.L, LAD = '#94674a', fin = L + 7.75, S = (u: number) => L - u, y = (u: number) => pie(k, u, 0) + 0.02;
  porton(k, 1.1, 3.75, 2.35, '#4a2a22');
  const muro = (a: number, b: number) => {
    const q = Math.min(y(a), y(b)) - 0.4, t = Math.max(y(a), y(b));
    for (const [d, s] of [[0.1, 1], [-0.1, -1]]) { pano(mm, P, [a, d], [b, d], g + q, g + t + 0.7, g + t + 0.7, 6, '#a79f90', [0, s]); pano(mm, P, [a, d], [b, d], g + t + 0.7, g + t + 1.0, g + t + 1.0, 8, LAD, [0, s]); }
    k.caja(a, b, t + 1.0, t + 1.06, -0.14, 0.14, '#7d5a44', MAT.piedra);
    m.con(MAT.metal, () => {
      for (const o of [0.14, 0.72]) P.caja(m, S(b), S(a), g + t + 1.0 + o, g + t + 1.03 + o, -0.015, 0.015, NEGRO);
      const n = Math.round((b - a) / 0.13); for (let i = 0; i <= n; i++) { const u = a + ((b - a) * i) / n; P.caja(m, S(u) - 0.008, S(u) + 0.008, g + t + 1.05, g + t + 1.86, -0.008, 0.008, NEGRO); } });
  };
  const pilar = (u: number, al: number) => {
    const t = y(u), r = 0.17;
    for (const [p, q, s] of [[[u - r, r], [u + r, r], [0, 1]], [[u - r, -r], [u + r, -r], [0, -1]], [[u - r, r], [u - r, -r], [-1, 0]], [[u + r, r], [u + r, -r], [1, 0]]] as [P2, P2, P2][]) pano(mm, P, p, q, g + t - 0.4, g + t + al, g + t + al, 8, LAD, s);
    if (al < 2.2) k.caja(u - 0.21, u + 0.21, t + al, t + al + 0.07, -0.21, 0.21, '#e4e0d6', MAT.piedra);
  };
  const p1 = L + 2.75, p2 = L + 4.05; muro(L + 0.12, p1 - 0.17); muro(p2 + 0.17, fin - 0.34); pilar(p1, 1.95); pilar(p2, 2.6); pilar(fin - 0.17, 2.6);
  { const t = y((p1 + p2) / 2), a = p1 + 0.19, b = p2 - 0.19; k.caja(a, b, t + 0.06, t + 0.75, -0.02, 0.02, NEGRO, MAT.metal);
    m.con(MAT.metal, () => { for (const q of [0.06, 1.0, 1.86]) P.caja(m, S(b), S(a), g + t + q, g + t + q + 0.045, -0.025, 0.025, NEGRO); for (let i = 0; i <= 8; i++) { const u = a + ((b - a) * i) / 8; P.caja(m, S(u) - 0.01, S(u) + 0.01, g + t + 0.7, g + t + 1.9, -0.012, 0.012, NEGRO); } });
    k.caja(p1 - 0.17, p2 + 0.17, t - 0.3, t + 0.1, -0.2, 0.22, '#8a4f3c', MAT.baldosa, mm); }
  // Porche: del pilar de la cancela al de la derecha, con cargadero de ladrillo; el tejado sube hacia la casa.
  { const a = p2, b = fin, H = y(b) + 2.6, e = (u: number, d: number, o: number): V3 => P.en(S(u), g + H + o, d), F = -4.05, A = a - 0.25;
    for (const [d, s] of [[0.1, 1], [-0.1, -1]]) pano(mm, P, [a, d], [b, d], g + H, g + H + 0.3, g + H + 0.3, 8, LAD, [0, s]); pano(mm, P, [a, 0.1], [a, -0.1], g + H, g + H + 0.3, g + H + 0.3, 8, LAD, [-1, 0]);
    mm.con(MAT.enfoscado, () => mm.quad(e(a, 0, 0.1), e(b, 0, 0.1), e(b, 0, -0.1), e(a, 0, -0.1), LAD, [0, -1, 0]));
    mm.con(MAT.teja, () => mm.tri(e(A, 0.4, 0.3), e(b, 0.4, 0.3), e(A, F, 1.1), '#b98a68', [0, 1, 0]));
    mm.con(MAT.enfoscado, () => { mm.tri(e(A, 0.4, 0.22), e(b, 0.4, 0.22), e(A, F, 1.02), '#d8cfbd', [0, -1, 0]); mm.quad(e(A, 0.4, 0.22), e(b, 0.4, 0.22), e(b, 0.4, 0.3), e(A, 0.4, 0.3), '#9a6a50', [P.nx, 0, P.nz]); mm.quad(e(A, 0.4, 0.22), e(A, F, 1.02), e(A, F, 1.1), e(A, 0.4, 0.3), '#9a6a50', [P.ux, 0, P.uz]); }); }
  choca(P, [[L, 0], [fin, 0]]);
}

/** 4294824: portón azul alto y ventanas de cuadrícula metálica gris. */
export function nave24(k: Kit) {
  const A = k.c.ale - k.g, V = '#8b9091';
  for (const [c, w, y0, y1, nx, ny] of [[3.67, 1.75, 1.75, 3.05, 3, 5], [8.43, 1.4, 1.7, 2.65, 3, 4], [18.15, 0.8, 1.65, 2.3, 2, 3]]) {
    const l = c - w / 2, r = c + w / 2, t = Math.min(y1, A - 0.35), y = t - (y1 - y0); k.ventana(l, r, y, t, { carp: V, prof: 0.22, metal: true });
    for (let i = 0; i <= nx; i++) { const u = l + (w * i) / nx; k.caja(Math.max(l, u - 0.022), Math.min(r, u + 0.022), y, t, -0.1, -0.04, V, MAT.metal); }
    for (let i = 0; i <= ny; i++) { const h = y + ((t - y) * i) / ny; k.caja(l, r, Math.max(y, h - 0.03), Math.min(t, h + 0.03), -0.11, -0.03, V, MAT.metal); }
  }
  porton(k, 11.7, 16.6, Math.min(3.9, A - 0.2), '#3f86c4');
}

/** 4294817, hastial de la calle: ladrillo hueco sobre la mampostería. */
export function hastialLadrillo(k: Kit) {
  const { P, mm, g } = k, n = 10, techo = (k.c as unknown as { techo: (x: number, z: number) => number }).techo, t = (u: number) => { const [x, , z] = P.en(P.L - u, 0, -0.05); return techo(x, z) - 0.16; }, y = Math.min(t(0.3), t(P.L - 0.3)) - 0.35;
  for (let i = 0; i < n; i++) { const a = 0.25 + ((P.L - 0.5) * i) / n, b = 0.25 + ((P.L - 0.5) * (i + 1)) / n; pano(mm, P, [a, 0.015], [b, 0.015], Math.max(y, g + 1.5), t(a), t(b), 8, '#c4814f', [0, 1]); }
}

/** 4294821: portón morado hundido en su hueco, con la franja de abajo pelada y un paño oscuro encima (Street View, enero de 2025; el fondo, estimado). */
export function portonMorado(k: Kit) {
  const F = 0.7, l = 1.2, r = 4.1, p: [number, number, number, number] = [l, r, 0.02, 2.85], hoja: [number, number, number, number] = [l, r, 0.02, 2.45];
  const { Q, h } = hondo(k, p, F, { c: '#b9a98f', tipo: 3, techo: '#a59678', suelo: '#9b968c', fondo: [hoja] }); portonR(k.mm, k.m, Q, h(hoja), new Color('#63475a'), true, new Color('#b9a98f'), 5);
  k.caja(l, r, 2.45, 2.85, -F, -F + 0.03, '#2a2523', MAT.plastico); choca(k.P, [[l, -F], [r, -F]]);
  saltado(Object.create(k, { P: { value: metida(k.P, -F + 0.05) }, c: { value: { ...k.c, cortes: [] } } }) as Kit, [[1.9, 0.12, 1.0, 0.42, 1], [2.9, 0.1, 1.0, 0.4, 1], [3.7, 0.12, 0.7, 0.42, 1]], '#cfc8c6', 0, 0.03);
  k.ventana(2.4, 3.05, k.c.ale - k.g - 1.25, k.c.ale - k.g - 0.45, { carp: '#4a3a2e' }); k.caja(0.62, 0.88, 2.7, 3.05, 0, 0.1, '#dedcd4', MAT.plastico);
}

/** 4197105, cara de la Travesía: portón blanco de chapa y ventana ancha de marco marrón encima. */
export function travesia(k: Kit) {
  const A = k.c.ale - k.g, y = pie(k, 1.9, 0.4) + 0.05; porton(k, 0.75, 3.15, y + 2.35, '#e4e3dd', y);
  k.ventana(1.0, 2.9, Math.min(y + 3.0, A - 1.1), Math.min(y + 3.9, A - 0.25), { carp: '#6a4430' }); saltado(k, [[0.45, y + 0.7, 0.6, 0.8, 0.7], [3.7, y + 1.2, 1.0, 1.0, 0.65]], '#a18f74');
}

/** 4294818: parra seca pegada a la mampostería. */
export function parra(k: Kit) {
  const c = '#5d4a3a', r: P2[] = [[1.2, 0], [1.3, 0.7], [1.0, 1.0], [1.4, 1.35], [2.2, 1.25], [3.1, 1.5], [3.9, 1.3], [4.8, 1.45]];
  k.trazo(r, 0.05, 0.05, c, MAT.madera); k.trazo([[1.4, 1.35], [1.1, 1.7], [0.6, 1.75]], 0.05, 0.035, c, MAT.madera); k.trazo([[3.1, 1.5], [3.4, 1.8], [4.1, 1.85]], 0.05, 0.03, c, MAT.madera);
}
