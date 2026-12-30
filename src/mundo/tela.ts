/** Bandera caída sin viento, en asta vertical o inclinada. Sin dependencias y al instante.
 *  Idea: un paño sujeto por la punta de la vaina cuelga como un cono arrugado. Cada recta que sale de ese amarre baja casi a plomo y todas juntas hacen un haz de
 *  pliegues, estrecho arriba y más ancho abajo, con el bajo en cascada (vaina, esquina larga y vuelo miden distinto). El paño se dobla pero no se estira, y las aristas
 *  de la malla siguen los pliegues: por eso no salen dientes. Con el asta inclinada, el primer tramo se abre desde el asta hasta la vertical.
 *  Ejes locales: x a la derecha vista de frente, y hacia arriba, z hacia el que mira. Metros. El origen es el amarre alto de la vaina. */
export type P3 = [number, number, number];
export type Opciones = {
  largo: number; alto: number;        // paño: vuelo y vaina
  asta?: P3;                          // dirección del asta desde la punta hacia el pie; por defecto vertical, [0, -1, 0]
  radio?: number;                     // radio del asta
  pliegues?: number;                  // cuántos pliegues hace el haz (3 a 6)
  haz?: [number, number, number][];   // ancho visible: [bajada desde el amarre, media anchura, desvío en x]. Sin él, sale el natural de los pliegues
  fondo?: number;                     // medio grueso del haz en z, abajo del todo
  rumbo?: number;                     // hacia dónde se apilan los pliegues, en radianes: 0 a la derecha, 1,57 al frente
  giro?: number;                      // cuánto tuerce el haz de arriba abajo, en radianes
  barras?: [P3, P3, number][];        // barandilla que la tela pasa por fuera: dos puntas y radio
  tope?: (y: number) => number;       // z máxima a cada altura: para que caiga por dentro de una barandilla
  suelo?: (y: number) => number;      // z mínima a cada altura: pared o alero que no se atraviesa
  semilla?: number; nu?: number; nv?: number;
};
export type Tela = { nu: number; nv: number; p: number[]; n: number[]; uv: number[] }; // filas de arriba abajo y, dentro, columnas de la vaina al vuelo

export function telaCaida(o: Opciones): Tela {
  const { largo, alto, radio = 0.016, pliegues = 4, fondo = 0.13, rumbo = 1.2, giro = 0.8, barras = [], semilla = 1, nu = 60, nv = 11 } = o, TOT = Math.PI / 2, C = nu + 1;
  let h = semilla * 7919 + 13; for (let k = 0; k < 5; k++) h = (h * 16807) % 2147483647; const azar = () => { h = (h * 16807) % 2147483647; return h / 2147483647; };
  const D = o.asta ?? [0, -1, 0], lD = Math.hypot(...D), d: P3 = [D[0] / lD, D[1] / lD, D[2] / lD], caida = Math.acos(Math.min(1, Math.max(-1, -d[1]))), hor = Math.hypot(d[0], d[2]) || 1, q0: [number, number] = [(d[0] / hor) * caida, (d[2] / hor) * caida];
  // Curva de direcciones: primero del asta a la vertical y luego la serpentina. Su longitud es el ángulo del paño, así que no hay estirones.
  const M = 1200, ds = TOT / M, recto = Math.min(TOT, Math.max(0, caida - 0.05)), resto = Math.max(1e-6, TOT - recto), np = Math.max(1, pliegues * (resto / TOT)), anchos = Array.from({ length: 12 }, () => 0.78 + azar() * 0.5), cierre = Array.from({ length: 12 }, () => 1.9 + azar() * 0.25), lado = azar() < 0.5 ? -1 : 1;
  const fases = [0]; for (let k = 0; k < 11; k++) fases.push(fases[k] + anchos[k]); const esc = fases[Math.min(11, Math.ceil(np))] / np;
  const qx = [q0[0]], qz = [q0[1]]; let ap = Math.atan2(-q0[1], -q0[0]);
  for (let m = 0; m < M; m++) { const s = (m + 0.5) * ds, t = (s - recto) / resto; let a = ap;
    if (t > 0) { const f = t * np * esc; let k = 0; while (k < 10 && fases[k + 1] < f) k++; const w = (f - fases[k]) / anchos[k], abre = Math.min(1, t * np * 2.5), base = rumbo + (t - 0.4) * 0.9; a = base + lado * cierre[k] * Math.sin(w * Math.PI * 2 + 0.0) * abre; if (caida > 0.1) { const g = Math.min(1, t * 5), dif = Math.atan2(Math.sin(a - ap), Math.cos(a - ap)); a = ap + dif * g; } }
    qx.push(qx[m] + Math.cos(a) * ds); qz.push(qz[m] + Math.sin(a) * ds); }
  // Columnas: una cae justo en la esquina larga para que el bajo termine en punta limpia.
  const esquina = Math.atan2(largo, alto), ke = Math.round((nu * esquina) / TOT), ang = Array.from({ length: C }, (_, i) => (i <= ke ? (esquina * i) / ke : esquina + ((TOT - esquina) * (i - ke)) / (nu - ke)));
  const lee = (T: number[], a: number) => { const f = Math.min(M - 1e-6, a / ds), i = Math.floor(f); return T[i] + (T[i + 1] - T[i]) * (f - i); };
  const f1 = azar() * 6.28, f2 = azar() * 6.28, f3 = azar() * 6.28, P = new Float64Array(C * (nv + 1) * 3), uv: number[] = [];
  const perfil = (b: number): [number, number] => { const H = o.haz!; let q = 0; while (q + 2 < H.length && H[q + 1][0] < b) q++; const a = H[q], c = H[q + 1], t = Math.min(1, Math.max(0, (b - a[0]) / (c[0] - a[0]))), s = t * t * (3 - 2 * t); return [a[1] + (c[1] - a[1]) * s, a[2] + (c[2] - a[2]) * s]; };
  // Medidas del haz (sin contar el tramo que se abre desde el asta).
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let m = 0; m <= M; m++) if (m * ds >= recto) { x0 = Math.min(x0, qx[m]); x1 = Math.max(x1, qx[m]); z0 = Math.min(z0, qz[m]); z1 = Math.max(z1, qz[m]); }
  const cx = (x0 + x1) / 2, mw = Math.max(1e-4, (x1 - x0) / 2), zw = Math.max(1e-4, z1 - z0), R = Math.hypot(largo, alto);
  for (let j = 0; j <= nv; j++) for (let i = 0; i < C; i++) {
    const a = ang[i], rm = i === ke ? R : Math.min(alto / Math.max(1e-9, Math.cos(a)), largo / Math.max(1e-9, Math.sin(a))), t = (j / nv) ** 1.15, r = rm * t, k = (j * C + i) * 3; uv.push((r * Math.sin(a)) / largo, (r * Math.cos(a)) / alto);
    const X = lee(qx, a), Z = lee(qz, a), q = Math.min(1, Math.max(0, (a - recto) / Math.min(0.25, resto))), suave = q * q * (3 - 2 * q);
    // Dentro del haz: posición de -1 a 1 a lo ancho y a lo grueso, girada poco a poco al bajar (así no se cruzan las capas) y llevada al ancho y grueso pedidos.
    const y = -r, g = (giro * r) / R, U = (X - cx) / mw, N = ((Z - z0) / zw) * 2 - 1, co = Math.cos(g), si = Math.sin(g), f = fondo * (r / R), [w, c] = o.haz ? perfil(r) : [mw * r, cx * r], tira = Math.min(1, t * 3);
    let x = X * r + (c + (U * co + N * si) * w * tira - X * r) * suave, z = Z * r + (f + (N * co - U * si) * f - Z * r) * suave;
    const cae = Math.min(1, r / 0.5) * suave; x += (0.011 * Math.sin(r * 5.1 + f1) + 0.005 * Math.sin(r * 9.7 + f2)) * cae; z += 0.012 * Math.sin(r * 4.3 + f3) * cae;
    const l = Math.max(0.6, 1 - (X * X + Z * Z) / 2); P[k] = x; P[k + 1] = y * (caida > 0.1 && a < recto ? Math.cos(Math.hypot(X, Z)) : l); P[k + 2] = z;
    if (caida > 0.1 && a < recto + 0.25) { const m = Math.hypot(X, Z), n = m ? Math.sin(m) / m : 1, e = suave; P[k] = X * n * r * (1 - e) + P[k] * e; P[k + 1] = -Math.cos(m) * r * (1 - e) + P[k + 1] * e; P[k + 2] = Z * n * r * (1 - e) + P[k + 2] * e; }
    P[k + 2] += radio + 0.004;
  }
  // Barandilla por dentro, tope y pared: cada recta del paño se desplaza entera y suave, sin aplastarse de golpe.
  for (const [A, B, rb] of barras) for (let i = 0; i < C; i++) { const at = (j: number) => (j * C + i) * 3, yb = A[1], zb = Math.max(A[2], B[2]) + rb + 0.012; if (P[at(nv) + 1] > yb + 0.03) continue; let zz = 0; for (let j = 0; j < nv; j++) if (P[at(j) + 1] >= yb && P[at(j + 1) + 1] < yb) { const t = (P[at(j) + 1] - yb) / (P[at(j) + 1] - P[at(j + 1) + 1]); zz = P[at(j) + 2] + (P[at(j + 1) + 2] - P[at(j) + 2]) * t; } const falta = zb + (zz - radio) * 0.45 - zz; if (falta <= 0) continue; for (let j = 0; j <= nv; j++) { const e = Math.min(1, Math.max(0, (0.75 + yb - P[at(j) + 1] + 0) / 0.75)); P[at(j) + 2] += falta * e * e * (3 - 2 * e); } }
  for (let j = 1; j <= nv; j++) for (let i = 0; i < C; i++) { const k = (j * C + i) * 3, y = P[k + 1]; if (o.tope) { const m = o.tope(y), b = m - 0.06; if (P[k + 2] > b) P[k + 2] = b + 0.06 * (1 - Math.exp(-(P[k + 2] - b) / 0.06)); } if (o.suelo) { const m = o.suelo(y), b = m + 0.05; if (P[k + 2] < b) P[k + 2] = b - 0.05 * (1 - Math.exp(-(b - P[k + 2]) / 0.05)); } }
  const n: number[] = [], at = (i: number, j: number) => (Math.min(nv, Math.max(0, j)) * C + Math.min(nu, Math.max(0, i))) * 3;
  for (let j = 0; j <= nv; j++) for (let i = 0; i < C; i++) { const J = Math.max(1, j), l = at(i - 1, J), r = at(i + 1, J), t = at(i, J - 1), b = at(i, J + 1), e = [0, 1, 2].map((c) => P[r + c] - P[l + c]), g = [0, 1, 2].map((c) => P[b + c] - P[t + c]), m = [g[1] * e[2] - g[2] * e[1], g[2] * e[0] - g[0] * e[2], g[0] * e[1] - g[1] * e[0]], q = Math.hypot(m[0], m[1], m[2]) || 1; n.push(m[0] / q, m[1] / q, m[2] / q); }
  return { nu, nv, p: Array.from(P), n, uv };
}
/** Triángulos de la malla. La primera fila es el amarre: ahí solo hace falta uno por columna. */
export function caras(nu: number, nv: number) { const ix: number[] = [], C = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * C + i; if (j) ix.push(k, k + C, k + 1); ix.push(k + 1, k + C, k + C + 1); } return ix; }
