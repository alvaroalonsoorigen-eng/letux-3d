// Lo que se ve de un cuadro de casas mientras llega: el volumen verdadero, con cada fachada lisa y de su color. Sin ventanas ni puertas: mejor una pared lisa que un hueco roto.
import type { Saco } from './envase';

type Plano = { ux: number; uz: number; nx: number; nz: number; d: number; t: number[]; area: number; b?: [number, number, number, number] };
/** Ancho de columna con que se recorre una fachada, y lo que puede apartarse el contorno del verdadero. */
const PASO_U = 0.4, HOLGURA = 0.12, PROVISIONAL = -5;
/** Hojas, cristales, persianas y herrajes: cuentan poco al buscar el color de una fachada. */
const HUECO = new Set([-2, -3, -4, -16, -17]);
/** De aceras y muretes solo van el hormigón y la piedra de bordillos y remates: un pavimento a medias se ve roto. */
const REMATE = new Set([-6, -11]);

export function siluetaMuros(s: Saco): Saco {
  const r: Saco = { capa: s.capa, i: s.i, j: s.j, p: [], n: [], c: [], t: [], g: [], m: [], muro: false, paso: 1 / 20 }, p = s.p, nt = p.length / 9;
  const tri = (a: number[], b: number[], c: number[], n: number[], col: number[], tipo = PROVISIONAL, giro = 0) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], k = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.hypot(k[0], k[1], k[2]) < 0.02) return; if (k[0] * n[0] + k[1] * n[1] + k[2] * n[2] < 0) [b, c] = [c, b];
    for (const v of [a, b, c]) { r.p.push(v[0], v[1], v[2]); r.n.push(...n.map((q) => Math.round(q * 127))); r.c.push(...col); r.t.push(tipo); r.g.push(giro); r.m.push(0, 0, 0); }
  };
  const aguja = (t: number) => { const o = t * 9, l = Math.max(...[[0, 3], [3, 6], [0, 6]].map(([a, b]) => Math.hypot(p[o + a] - p[o + b], p[o + a + 1] - p[o + b + 1], p[o + a + 2] - p[o + b + 2]))); return (2 * area[t]) / l < 0.3; };
  const area = new Float32Array(nt), orden: number[] = [];
  for (let t = 0; t < nt; t++) {
    const o = t * 9, ux = p[o + 3] - p[o], uy = p[o + 4] - p[o + 1], uz = p[o + 5] - p[o + 2], vx = p[o + 6] - p[o], vy = p[o + 7] - p[o + 1], vz = p[o + 8] - p[o + 2], a = uy * vz - uz * vy, b = uz * vx - ux * vz, c = ux * vy - uy * vx, l = Math.hypot(a, b, c); if (l < 1e-6) continue;
    area[t] = l / 2; const mira = s.n[o] * a + s.n[o + 1] * b + s.n[o + 2] * c < 0 ? -1 : 1, ny = (b / l) * mira;
    if (Math.abs(ny) < 0.25) orden.push(t);
    // Tejados y cubiertas: sus mismos triángulos, sin los menudos.
    else if (ny > 0 && (s.capa === 'urbano' ? area[t] > 0.08 && REMATE.has(s.t[t * 3]) : area[t] > 0.3)) tri([p[o], p[o + 1], p[o + 2]], [p[o + 3], p[o + 4], p[o + 5]], [p[o + 6], p[o + 7], p[o + 8]], [(a / l) * mira, ny, (c / l) * mira], [s.c[o], s.c[o + 1], s.c[o + 2]], s.t[t * 3] > 0 ? PROVISIONAL : s.t[t * 3], s.t[t * 3] > 0 ? 0 : s.g[t * 3]);
  }
  // Paños: triángulos en el mismo plano, con 30 cm de margen para que el cristal metido en su hueco cuente como fachada. Empiezan por los grandes.
  orden.sort((a, b) => area[b] - area[a]); const casillas = new Map<string, Plano[]>(), planos: Plano[] = [];
  for (const t of orden) {
    const o = t * 9, h = Math.hypot(s.n[o], s.n[o + 2]) || 1, nx = s.n[o] / h, nz = s.n[o + 2] / h, x = (p[o] + p[o + 3] + p[o + 6]) / 3, z = (p[o + 2] + p[o + 5] + p[o + 8]) / 3, a = Math.round((Math.atan2(nz, nx) * 180) / Math.PI / 8), d = nx * x + nz * z, e = Math.round(d / 2);
    let q: Plano | undefined;
    for (let i = -1; i <= 1 && !q; i++) for (let j = -2; j <= 2 && !q; j++) q = casillas.get(`${(a + i + 45) % 45},${e + j}`)?.find((k) => k.nx * nx + k.nz * nz > 0.997 && Math.abs(k.nx * x + k.nz * z - k.d) < 0.3);
    if (!q) { if (area[t] < 0.15) continue; q = { nx, nz, ux: -nz, uz: nx, d, t: [], area: 0 }; planos.push(q); const k = `${(a + 45) % 45},${e}`, l = casillas.get(k); if (l) l.push(q); else casillas.set(k, [q]); }
    q.t.push(t); q.area += area[t];
  }
  const U = (q: Plano, k: number) => q.ux * p[k] + q.uz * p[k + 2];
  for (const q of planos) { const b: Plano['b'] = [1e9, -1e9, 1e9, -1e9]; for (const t of q.t) for (let v = 0; v < 3; v++) { const k = t * 9 + v * 3, u = U(q, k), y = p[k + 1]; b[0] = Math.min(b[0], u); b[1] = Math.max(b[1], u); b[2] = Math.min(b[2], y); b[3] = Math.max(b[3], y); } q.b = b; }
  const grandes = planos.filter((q) => q.area > 6);
  /** Un paño pequeño a menos de 60 cm de una pared mayor que lo abarca (fondo de balcón, jamba, zócalo) no se dibuja. */
  const tapado = (q: Plano, B = q.b!, area = q.area) => grandes.some((r) => { if (r === q || r.area < area * 2 || r.nx * q.nx + r.nz * q.nz < 0.99) return false; const u = (B[0] + B[1]) / 2, x = q.nx * q.d + q.ux * u, z = q.nz * q.d + q.uz * u, w = r.ux * x + r.uz * z; return Math.abs(r.nx * x + r.nz * z - r.d) < 0.6 && w > r.b![0] - 0.2 && w < r.b![1] + 0.2 && B[2] > r.b![2] - 0.5 && B[3] < r.b![3] + 0.4; });
  for (const q of planos) {
    const lleno = q.area / ((q.b![1] - q.b![0]) * (q.b![3] - q.b![2]) || 1);
    // Una puerta o una persiana metida en su hueco no es fachada: la pared ya la tapa.
    const hojas = q.t.reduce((a, t) => a + (HUECO.has(s.t[t * 3]) ? area[t] : 0), 0); if ((hojas > q.area * 0.5 && q.area < 12) || ((q.area < 10 || lleno < 0.4) && tapado(q))) continue;
    if (s.capa === 'urbano' && (q.b![3] - q.b![2] > 2.5 && q.b![1] - q.b![0] < 0.9)) continue; // postes
    const [u0, u1] = q.b!;
    if (q.area < 1.2 || u1 - u0 < 0.9 || lleno < 0.3 || (u1 - u0 < 1.4 && lleno < 0.7)) {
      // Murete en curva, hecho de tramos cortos, o cornisa y pilares de un porche: van sus propios triángulos.
      for (const t of q.t) if (area[t] > (s.capa === 'urbano' ? 0.08 : 0.25) && !HUECO.has(s.t[t * 3]) && (s.capa === 'urbano' || !aguja(t))) { const o = t * 9; tri([p[o], p[o + 1], p[o + 2]], [p[o + 3], p[o + 4], p[o + 5]], [p[o + 6], p[o + 7], p[o + 8]], [q.nx, 0, q.nz], [s.c[o], s.c[o + 1], s.c[o + 2]]); }
      continue;
    }
    // Contorno: en cada columna, dónde empieza y dónde acaba la pared, y sus colores.
    const N = Math.max(1, Math.round((u1 - u0) / PASO_U)), ancho = (u1 - u0) / N, lo = new Float64Array(N).fill(1e9), hi = new Float64Array(N).fill(-1e9), tono: Map<number, number>[] = Array.from({ length: N }, () => new Map()), trozos: number[][] = [], cubre = new Float64Array(N);
    for (const t of q.t) {
      const V = [0, 1, 2].map((v) => [U(q, t * 9 + v * 3), p[t * 9 + v * 3 + 1]]), a = Math.min(V[0][0], V[1][0], V[2][0]), b = Math.max(V[0][0], V[1][0], V[2][0]), col = (s.c[t * 9] << 16) | (s.c[t * 9 + 1] << 8) | s.c[t * 9 + 2];
      for (let k = Math.max(0, Math.ceil((a - u0) / ancho - 0.5)); k < N && u0 + (k + 0.5) * ancho <= b; k++) {
        const u = u0 + (k + 0.5) * ancho; let y0 = 1e9, y1 = -1e9;
        for (let e = 0; e < 3; e++) { const [A, B] = [V[e], V[(e + 1) % 3]]; if ((A[0] - u) * (B[0] - u) > 0 || A[0] === B[0]) continue; const y = A[1] + ((B[1] - A[1]) * (u - A[0])) / (B[0] - A[0]); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        if (y1 <= y0) continue; lo[k] = Math.min(lo[k], y0); hi[k] = Math.max(hi[k], y1); cubre[k] += y1 - y0; trozos.push([k, y0, y1, col, HUECO.has(s.t[t * 3]) || (s.t[t * 3] <= 0 && s.c[t * 9] + s.c[t * 9 + 1] + s.c[t * 9 + 2] < 330) ? 0.15 : 1]);
      }
    }
    // El color se mira en la mitad de arriba: el zócalo sigue bajo tierra y pesaba más que la pared.
    for (const [k, y0, y1, c, w] of trozos) { const v = y1 - Math.max(y0, (lo[k] + hi[k]) / 2); if (v > 0) tono[k].set(c, (tono[k].get(c) ?? 0) + v * w); }
    // Color que manda en unas columnas; los muy parecidos cuentan juntos.
    const lejos = (a: number, b: number) => Math.abs((a >> 16) - (b >> 16)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255)) > 40;
    const manda = (a: number, b: number) => {
      const m = new Map<number, number>(); for (let k = Math.max(0, a); k < Math.min(N, b); k++) for (const [c, l] of tono[k]) m.set(c, (m.get(c) ?? 0) + l);
      const l = [...m].sort((p, q) => q[1] - p[1]).slice(0, 24); let mejor = 0, c0 = l[0]?.[0] ?? 0; for (const [c] of l) { let v = 0; for (const [d, h] of l) if (!lejos(c, d)) v += h; if (v > mejor + 1e-6) { mejor = v; c0 = c; } } return c0;
    };
    const tramos: { k0: number; k1: number; col: number }[] = [], V = Math.max(1, Math.round(3 / ancho));
    for (let k0 = 0; k0 < N; ) {
      if (hi[k0] < lo[k0]) { k0++; continue; }
      // Se corta donde la pared se acaba, da un salto de alto o cambia de casa (otro color a un lado y al otro en más de tres metros).
      let k1 = k0 + 1; while (k1 < N && hi[k1] >= lo[k1] && Math.abs(hi[k1] - hi[k1 - 1]) < 0.5 && Math.abs(lo[k1] - lo[k1 - 1]) < 1) { if (k1 - k0 >= V && k1 + V <= N && lejos(manda(k0, k1), manda(k1, k1 + V)) && lejos(manda(k1 - V, k1), manda(k1, N))) break; k1++; }
      tramos.push({ k0, k1, col: manda(k0, k1) }); k0 = k1;
    }
    for (let i = 0; i < tramos.length; i++) {
      const t = tramos[i], a = tramos[i - 1], b = tramos[i + 1]; if ((t.k1 - t.k0) * ancho > 0.9) continue;
      const v = a && a.k1 === t.k0 && (a.k1 - a.k0) * ancho > 0.9 ? a : b && b.k0 === t.k1 && (b.k1 - b.k0) * ancho > 0.9 ? b : undefined;
      if (v) { const de = v === a ? a.k1 - 1 : b.k0; for (let k = t.k0; k < t.k1; k++) { lo[k] = lo[de]; hi[k] = hi[de]; } if (v === a) a.k1 = t.k1; else b.k0 = t.k0; tramos.splice(i--, 1); }
    }
    for (const { k0, k1, col } of tramos) {
      // Un trozo de cornisa con el marco de una ventana debajo no es pared si detrás ya hay una.
      let hay = 0, alto = 0, y0 = 1e9, y1 = -1e9; for (let k = k0; k < k1; k++) { hay += Math.min(cubre[k], hi[k] - lo[k]); alto += hi[k] - lo[k]; y0 = Math.min(y0, lo[k]); y1 = Math.max(y1, hi[k]); }
      if (hay < alto * 0.6 && tapado(q, [u0 + k0 * ancho, u0 + k1 * ancho, y0, y1], hay * ancho)) continue;
      const C = [col >> 16, (col >> 8) & 255, col & 255], X = (k: number) => (k === k0 ? u0 + k0 * ancho : k === k1 - 1 ? u0 + k1 * ancho : u0 + (k + 0.5) * ancho), n = [q.nx, 0, q.nz];
      if (k1 - k0 === 1) { const a = u0 + k0 * ancho, b = a + ancho, P = (u: number, y: number) => [q.nx * q.d + q.ux * u, y, q.nz * q.d + q.uz * u]; tri(P(a, lo[k0]), P(b, lo[k0]), P(b, hi[k0]), n, C); tri(P(a, lo[k0]), P(b, hi[k0]), P(a, hi[k0]), n, C); continue; }
      const corta = (f: Float64Array) => { const s1 = new Set([k0, k1 - 1]), parte = (a: number, b: number) => { let m = HOLGURA, w = -1; for (let k = a + 1; k < b; k++) { const e = Math.abs(f[k] - (f[a] + ((f[b] - f[a]) * (X(k) - X(a))) / (X(b) - X(a)))); if (e > m) { m = e; w = k; } } if (w > 0) { s1.add(w); parte(a, w); parte(w, b); } }; parte(k0, k1 - 1); return [...s1].sort((a, b) => a - b); };
      const P = (k: number, f: Float64Array) => [q.nx * q.d + q.ux * X(k), f[k], q.nz * q.d + q.uz * X(k)], A = corta(lo), B = corta(hi);
      // Cremallera entre el contorno de abajo y el de arriba.
      let i = 0, j = 0; while (i < A.length - 1 || j < B.length - 1) { if (j === B.length - 1 || (i < A.length - 1 && A[i + 1] <= B[j + 1])) { tri(P(A[i], lo), P(A[i + 1], lo), P(B[j], hi), n, C); i++; } else { tri(P(A[i], lo), P(B[j + 1], hi), P(B[j], hi), n, C); j++; } }
    }
  }
  return r;
}

/** Vértices que aparecen en más de un cuadro: no se tocan, para que los firmes sigan casando. */
const clave = (x: number, y: number, z: number) => `${Math.round(x * 100)},${Math.round(y * 50)},${Math.round(z * 100)}`;
export function comunes(l: Saco[]): Set<string> {
  const de = new Map<string, Saco>(), r = new Set<string>();
  for (const s of l) for (let k = 0; k < s.p.length; k += 3) { const q = clave(s.p[k], s.p[k + 1], s.p[k + 2]), o = de.get(q); if (!o) de.set(q, s); else if (o !== s) r.add(q); }
  return r;
}
/** Un firme con la misma forma y menos triángulos: quita los vértices que no cambian ni el borde (12 cm) ni la cota (5 cm). Ninguno se mueve. */
export function siluetaFirme(s: Saco, fijos: Set<string>, BORDE = 0.12, COTA = 0.05): Saco {
  const id = new Map<string, number>(), X: number[] = [], Y: number[] = [], Z: number[] = [], fijo: boolean[] = [], T: number[][] = [], de: number[] = [], V: Set<number>[] = [];
  const vert = (k: number) => { const q = clave(s.p[k], s.p[k + 1], s.p[k + 2]); let v = id.get(q); if (v === undefined) { id.set(q, v = X.length); X.push(s.p[k]); Y.push(s.p[k + 1]); Z.push(s.p[k + 2]); fijo.push(fijos.has(q)); V.push(new Set()); } return v; };
  const M: number[] = [];
  // Dos tonos parecidos del mismo pavimento son el mismo firme: solo hace borde un cambio que se ve.
  const tonos: number[][] = [], mat = (t: number) => { const q = [s.t[t * 3], s.c[t * 9], s.c[t * 9 + 1], s.c[t * 9 + 2]]; let k = tonos.findIndex((o) => o[0] === q[0] && Math.abs(o[1] - q[1]) + Math.abs(o[2] - q[2]) + Math.abs(o[3] - q[3]) < 60); if (k < 0) k = tonos.push(q) - 1; return k; };
  const doble = (a: number, b: number, c: number) => (X[b] - X[a]) * (Z[c] - Z[a]) - (Z[b] - Z[a]) * (X[c] - X[a]);
  // El arcén (tierra oscura) es una tira de medio metro: al quitarle vértices salían picos, y sin él el borde queda limpio.
  for (let t = 0; t < s.p.length / 9; t++) { if (s.t[t * 3] === -9 && s.c[t * 9] < 130) continue; const v = [vert(t * 9), vert(t * 9 + 3), vert(t * 9 + 6)]; if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue; const n = T.length; T.push(v); de.push(t); M.push(mat(t)); v.forEach((k) => V[k].add(n)); }
  const vivo = new Uint8Array(T.length).fill(1), quieto = new Uint8Array(X.length);
  for (let vuelta = 0; vuelta < 40; vuelta++) {
    let hechos = 0;
    for (let v = 0; v < X.length; v++) {
      if (fijo[v] || quieto[v] || !V[v].size) continue;
      // Aristas del vértice: las que separan dos materiales, o quedan sueltas, son borde.
      const lados = new Map<number, number[]>(); for (const t of V[v]) for (const w of T[t]) if (w !== v) { const l = lados.get(w); if (l) l.push(t); else lados.set(w, [t]); }
      const borde = [...lados].filter(([, l]) => l.length !== 2 || M[l[0]] !== M[l[1]]).map(([w]) => w); let van: number[];
      if (!borde.length) van = [...lados.keys()];
      else if (borde.length === 2) { const [a, b] = borde, L = Math.hypot(X[b] - X[a], Z[b] - Z[a]), f = ((X[v] - X[a]) * (X[b] - X[a]) + (Z[v] - Z[a]) * (Z[b] - Z[a])) / (L * L || 1); if (L < 1e-3 || f <= 0 || f >= 1 || Math.abs(doble(a, b, v)) / L > BORDE || Math.abs(Y[a] + (Y[b] - Y[a]) * f - Y[v]) > COTA) { quieto[v] = 1; continue; } van = borde; }
      else { quieto[v] = 1; continue; }
      let mejor = -1, nota = 0.05;
      for (const u of van) {
        // Al llevar v sobre u ningún triángulo se da la vuelta ni queda en aguja, y la cota donde estaba v no cambia.
        let ok = true, peor = 1, cubre = borde.length > 0;
        for (const t of V[v]) {
          const w = T[t]; if (w.includes(u)) continue; const n = w.map((k) => (k === v ? u : k)), a0 = doble(w[0], w[1], w[2]), a1 = doble(n[0], n[1], n[2]); if (a0 * a1 <= 0 || Math.abs(a1) < 0.01) { ok = false; break; }
          const l = Math.max(Math.hypot(X[n[0]] - X[n[1]], Z[n[0]] - Z[n[1]]), Math.hypot(X[n[1]] - X[n[2]], Z[n[1]] - Z[n[2]]), Math.hypot(X[n[0]] - X[n[2]], Z[n[0]] - Z[n[2]])); if (l > 30) { ok = false; break; } peor = Math.min(peor, Math.abs(a1) / (l * l));
          const p = doble(v, n[1], n[2]) / a1, q = doble(n[0], v, n[2]) / a1, r = 1 - p - q; if (p >= -1e-6 && q >= -1e-6 && r >= -1e-6) { cubre = true; if (Math.abs(p * Y[n[0]] + q * Y[n[1]] + r * Y[n[2]] - Y[v]) > COTA) { ok = false; break; } }
        }
        if (ok && cubre && peor > nota) { nota = peor; mejor = u; }
      }
      if (mejor < 0) continue;
      for (const t of [...V[v]]) { if (T[t].includes(mejor)) { vivo[t] = 0; T[t].forEach((k) => V[k].delete(t)); } else { T[t] = T[t].map((k) => (k === v ? mejor : k)); V[mejor].add(t); } }
      V[v].clear(); hechos++;
    }
    quieto.fill(0); if (hechos < 5) break;
  }
  const r: Saco = { capa: s.capa, i: s.i, j: s.j, p: [], n: [], c: [], t: [], g: [], m: [], muro: false, paso: 1 / 100 }, N = new Float64Array(X.length * 3);
  T.forEach((w, t) => { if (!vivo[t]) return; const [a, b, c] = w, e = Math.sign(doble(a, b, c)), u = [X[b] - X[a], Y[b] - Y[a], Z[b] - Z[a]], q = [X[c] - X[a], Y[c] - Y[a], Z[c] - Z[a]], k = [u[1] * q[2] - u[2] * q[1], u[2] * q[0] - u[0] * q[2], u[0] * q[1] - u[1] * q[0]]; for (const v of w) for (let i = 0; i < 3; i++) N[v * 3 + i] -= k[i] * e; });
  T.forEach((w, t) => { if (!vivo[t]) return; const o = de[t], L = Math.max(...[0, 1, 2].map((i) => Math.hypot(X[w[i]] - X[w[(i + 1) % 3]], Z[w[i]] - Z[w[(i + 1) % 3]])));
    if (s.t[o * 3] === -9 && Math.abs(doble(w[0], w[1], w[2])) / L < 0.35) return; // una astilla de tierra no aporta nada: debajo ya hay tierra
    for (const v of doble(w[0], w[1], w[2]) > 0 ? [w[0], w[2], w[1]] : w) { const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1; r.p.push(X[v], Y[v], Z[v]); r.n.push(...[0, 1, 2].map((i) => Math.round((N[v * 3 + i] / l) * 127))); r.c.push(s.c[o * 9], s.c[o * 9 + 1], s.c[o * 9 + 2]); r.t.push(s.t[o * 3]); r.g.push(s.g[o * 3]); r.m.push(0, 0, 0); } });
  return r;
}
