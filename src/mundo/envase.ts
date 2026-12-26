// Reparte lo que levanta cocina.ts en archivos: uno de inicio, con lo justo para entrar, y el resto por cuadros que bajan por cercanía.
import { comunes, siluetaFirme, siluetaMuros } from './silueta';
import { Escribe, choques, cifra, guarda, numeros, rejilla, type Traza } from './codec';
import type { Cabecera, Ficha, Rejas, Tierra, Zona } from './abre';
import { SALTO_ENTORNO, type Datos } from '../datos';

export type Saco = { capa: string; i: number; j: number; p: number[]; n: number[]; c: number[]; t: number[]; g: number[]; m: number[]; muro: boolean; /** Metros por paso, si no es el de su capa. */ paso?: number };
type Punto = { x: number; z: number; yaw?: number };
type Todo = {
  d: Datos; suelo: (x: number, z: number) => number; sacos: Iterable<Saco>; finos: Map<string, Saco>; suelos: (Rejas & { v: Int16Array })[]; segs: Float32Array; cables: ArrayLike<number>; matas: Float32Array;
  lado: number; inicio: Punto; aviso: (t: string) => void;
};
/** Metros por paso de cada capa. Los detalles van a 0,6 mm; muros y calles, a 2,5 mm; lo lejano, a lo que ya traían los datos. */
const PASO: Record<string, number> = { fino: 1 / 1600, muros: 1 / 400, calle: 1 / 400, urbano: 1 / 400, suelo: 1 / 200, orilla: 1 / 200, rio: 1 / 100, lejos: 1 / 20 };
/** Suelos con la normal suavizada entre caras vecinas. */
const SUAVE = new Set(['suelo', 'lejos', 'orilla']);
/** Escalones de color que no se distinguen bajo la foto del terreno. */
const TONO: Record<string, number> = { suelo: 2, lejos: 3 };
/** Lo que se reparte por cuadros. Suelo, río, choques y alturas van siempre en el de inicio. */
const POR_CUADROS = new Set(['muros', 'calle', 'urbano']);
/** Hasta aquí llega, desde el punto de partida, lo que va entero en el archivo de inicio. */
/** Trozos de suelo de 160 m: desde aquí, en un comienzo cargado, bajan después de entrar. */
const LADO_SUELO = 160, SUELO_LEJOS = 100, BLOQUE = 20, SUB = 32;
const CERCA = Number(globalThis.process?.env?.CERCA ?? 45), LEJOS = 150, GRUPO = 4;

/** Suelo con un color por triángulo, distinto del vecino: ahí un escalón doble de tono no se distingue. */
const moteado = (s: Saco) => { let n = 0; for (let k = 0; k < s.c.length; k += 9) if (s.c[k] === s.c[k + 3] && s.c[k] === s.c[k + 6] && s.c[k + 1] === s.c[k + 4] && s.c[k + 1] === s.c[k + 7]) n++; return n * 9 > s.c.length * 0.9; };

class Archivo {
  e = new Escribe(); mallas: Ficha[] = []; apretado = false;
  mete(s: Saco) {
    const nt = s.p.length / 9, area = new Float32Array(nt), orden: number[] = [];
    for (let k = 0; k < nt; k++) {
      const o = k * 9, p = s.p, ux = p[o + 3] - p[o], uy = p[o + 4] - p[o + 1], uz = p[o + 5] - p[o + 2], vx = p[o + 6] - p[o], vy = p[o + 7] - p[o + 1], vz = p[o + 8] - p[o + 2];
      area[k] = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; orden.push(k);
    }
    // Tres tandas, de piezas grandes a pequeñas: a media distancia basta con dibujar el principio de la lista.
    const tanda = (k: number) => (area[k] > 0.03 ? 0 : area[k] > 0.004 ? 1 : 2);
    if (s.capa === 'fino') orden.sort((a, b) => tanda(a) - tanda(b) || a - b);
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let k = 0; k < s.p.length; k++) { lo[k % 3] = Math.min(lo[k % 3], s.p[k]); hi[k % 3] = Math.max(hi[k % 3], s.p[k]); }
    let paso = s.paso ?? PASO[s.capa] ?? 1 / 400; while (Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 / paso > 32600) paso *= 2;
    const q: number[] = [], tipo: number[] = [], n: number[] = [], giro: number[] = [], c: number[] = [], m: number[] = [], x: number[] = [], vistos = new Map<string, number>(), tono = (TONO[s.capa] ?? 1) * (this.apretado && TONO[s.capa] && moteado(s) ? 2 : 1);
    let grande = 0, medio = 0;
    for (const k of orden) {
      const e = [0, 1, 2].map((v) => [0, 1, 2].map((a) => Math.round(s.p[k * 9 + v * 3 + a] / paso))), igual = (a: number[], b: number[]) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
      if (igual(e[0], e[1]) || igual(e[1], e[2]) || igual(e[0], e[2])) continue; // en la rejilla no tiene superficie
      if (tanda(k) < 1) grande = x.length + 3; if (tanda(k) < 2) medio = x.length + 3;
      for (let v = 0; v < 3; v++) {
        const w = k * 3 + v, nn = [s.n[w * 3], s.n[w * 3 + 1], s.n[w * 3 + 2]], cc = [0, 1, 2].map((a) => Math.min(255, Math.round(s.c[w * 3 + a] / tono) * tono)), mm = s.muro ? [s.m[w * 3], s.m[w * 3 + 1], s.m[w * 3 + 2]] : [];
        const kk = `${e[v]},${s.t[w]},${nn},${s.g[w]},${cc},${mm}`; let i = vistos.get(kk);
        if (i === undefined) { vistos.set(kk, i = tipo.length); q.push(...e[v]); tipo.push(s.t[w]); n.push(...nn); giro.push(s.g[w]); c.push(...cc); if (s.muro) m.push(...mm); }
        x.push(i);
      }
    }
    if (!x.length) return;
    const z: Traza = cifra(this.e, { q: new Int32Array(q), tipo, n, giro, c, m: s.muro ? m : null, x, paso, suave: SUAVE.has(s.capa) });
    this.mallas.push({ capa: s.capa, r: +(Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 + paso * 2).toFixed(2), grande, medio, z });
  }
  cierra(cab: Partial<Cabecera> = {}): Uint8Array {
    const { largos, datos } = this.e.cierra(), t = new TextEncoder().encode(JSON.stringify({ ...cab, largos, mallas: this.mallas })), r = new Uint8Array(4 + t.length + datos.length);
    new DataView(r.buffer).setUint32(0, t.length, true); r.set(t, 4); r.set(datos, 4 + t.length); return r;
  }
}

/** Lo que se ve de un cuadro mientras llega: el firme lejano con los vértices juntados de dos en dos metros. */
function silueta(s: Saco): Saco {
  // Es provisional y queda a decenas de metros: a los muros les basta con cinco centímetros. Los firmes, a uno, para que no se hundan en la tierra.
  const paso = s.capa === 'calle' ? 1 / 100 : 1 / 20, D = s.capa === 'calle' ? 3 : 1.8, H = s.capa === 'calle' ? 1e3 : 1.8, G = new Map<string, number[]>(), r: Saco = { capa: s.capa, i: s.i, j: s.j, p: [], n: [], c: [], t: [], g: [], m: [], muro: false, paso };
  const de = (k: number) => { const x = s.p[k * 3], y = s.p[k * 3 + 1], z = s.p[k * 3 + 2], q = `${Math.floor(x / D)},${Math.floor(y / H)},${Math.floor(z / D)}`; let g = G.get(q); if (!g) G.set(q, g = [0, 0, 0, 0]); return { g, x, y, z }; };
  const nv = s.p.length / 3, grupo = Array.from({ length: nv }, (_, k) => { const { g, x, y, z } = de(k); g[0] += x; g[1] += y; g[2] += z; g[3]++; return g; }), vistas = new Map<string, number>(), num = new Map<number[], number>();
  for (let t = 0; t < nv; t += 3) {
    const [a, b, c] = [grupo[t], grupo[t + 1], grupo[t + 2]]; if (a === b || b === c || a === c) continue;
    const id = [a, b, c].map((g) => { let v = num.get(g); if (v === undefined) num.set(g, v = num.size); return v; }).sort((p, q) => p - q).join(); if (vistas.has(id)) continue; vistas.set(id, 1);
    const P = [a, b, c].map((g) => [0, 1, 2].map((k) => Math.round(g[k] / g[3] / paso) * paso)), u = P[1].map((v, k) => v - P[0][k]), w = P[2].map((v, k) => v - P[0][k]);
    let N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...N); if (l < 0.3) continue;
    // Al juntar vértices una cara puede quedar del revés: manda hacia dónde miraba.
    const rev = N[0] * s.n[t * 3] + N[1] * s.n[t * 3 + 1] + N[2] * s.n[t * 3 + 2] < 0; if (rev) { N = N.map((v) => -v); [P[1], P[2]] = [P[2], P[1]]; }
    const tp = s.t[t] > 0 ? -5 : s.t[t], co = [0, 1, 2].map((k) => Math.round(s.c[t * 3 + k] / 6) * 6);
    for (const v of P) { r.p.push(...v); r.n.push(...N.map((q) => Math.trunc((q / l) * 127))); r.c.push(...co.map((q) => Math.min(255, q))); r.t.push(tp); r.g.push(0); r.m.push(0, 0, 0); }
  }
  return r;
}

/** Triángulos de detalle que caben en un archivo: más, tardan en llegar y dan un tirón al subirlos a la tarjeta gráfica. */
const TOPE = 45000;
/** Una celda con muchísimo detalle se corta en franjas parejas por su lado más largo; las demás se quedan enteras. */
function franjas(s: Saco): Saco[] {
  const nt = s.p.length / 9, N = Math.ceil(nt / TOPE); if (N < 2) return [s];
  const en = (t: number, a: number) => s.p[t * 9 + a] + s.p[t * 9 + 3 + a] + s.p[t * 9 + 6 + a], T = Array.from({ length: nt }, (_, t) => t), largo = (a: number) => { let l = 1e12, h = -1e12; for (const t of T) { const v = en(t, a); l = Math.min(l, v); h = Math.max(h, v); } return h - l; }, eje = largo(0) > largo(2) ? 0 : 2;
  T.sort((a, b) => en(a, eje) - en(b, eje) || a - b);
  return Array.from({ length: N }, (_, n) => {
    const r: Saco = { capa: s.capa, i: s.i, j: s.j, p: [], n: [], c: [], t: [], g: [], m: [], muro: s.muro };
    for (const t of T.slice(Math.floor((n * nt) / N), Math.floor(((n + 1) * nt) / N)).sort((a, b) => a - b)) for (let v = t * 3; v < t * 3 + 3; v++) { for (let a = v * 3; a < v * 3 + 3; a++) { r.p.push(s.p[a]); r.n.push(s.n[a]); r.c.push(s.c[a]); r.m.push(s.m[a]); } r.t.push(s.t[v]); r.g.push(s.g[v]); }
    return r;
  });
}

/** `escribe` guarda un archivo comprimido y devuelve su nombre con la huella del contenido. */
export function empaqueta(q: Todo, web: Record<string, unknown>, escribe: (nombre: string, datos: Uint8Array) => string, lugares: Punto[]): string {
  const L = q.lado, lejos = (p: Punto, i: number, j: number) => Math.hypot(Math.max(0, Math.abs(p.x - (i + 0.5) * L) - L / 2), Math.max(0, Math.abs(p.z - (j + 0.5) * L) - L / 2));
  const sacos = [...q.sacos], I = new Archivo(), cuadros = new Map<string, Saco[]>(), sitios = [q.inicio, ...lugares];
  // Una plaza muy trabajada pesa el doble: entonces lo que está a más de 25 m baja lo primero después de entrar y el color de la tierra va en escalones algo mayores.
  const pesa = (R: number) => sacos.reduce((a, s) => a + (POR_CUADROS.has(s.capa) && lejos(q.inicio, s.i, s.j) < R ? s.p.length / 9 : 0), 0);
  I.apretado = pesa(CERCA) > 200000; const cerca = I.apretado ? 25 : CERCA;
  // Con un comienzo muy cargado, la tierra lejana y los muros que quedan a la espalda y a más de 45 m también bajan nada más entrar.
  const K = q.d.casco, xf = K.x0 + (K.nx - 1) * K.paso, zf = K.z0 + (K.nz - 1) * K.paso, giro = ((q.inicio.yaw ?? 0) * Math.PI) / 180, tierras = new Map<string, { saco: Saco; t: string }[]>();
  const parte = (s: Saco, cual: (x: number, z: number) => boolean): [Saco, Saco] => {
    const vacio = (): Saco => ({ capa: s.capa, i: s.i, j: s.j, p: [], n: [], c: [], t: [], g: [], m: [], muro: s.muro }), si = vacio(), no = vacio();
    for (let t = 0; t < s.p.length / 9; t++) { const o = t * 9, r = cual((s.p[o] + s.p[o + 3] + s.p[o + 6]) / 3, (s.p[o + 2] + s.p[o + 5] + s.p[o + 8]) / 3) ? si : no; for (let k = o; k < o + 9; k++) { r.p.push(s.p[k]); r.n.push(s.n[k]); r.c.push(s.c[k]); r.m.push(s.m[k]); } for (let k = t * 3; k < t * 3 + 3; k++) { r.t.push(s.t[k]); r.g.push(s.g[k]); } }
    return [si, no];
  };
  const espalda = (x: number, z: number) => {
    const i = Math.floor(x / SUB), j = Math.floor(z / SUB), dx = (i + 0.5) * SUB - q.inicio.x, dz = (j + 0.5) * SUB - q.inicio.z; if (Math.hypot(Math.max(0, Math.abs(dx) - SUB / 2), Math.max(0, Math.abs(dz) - SUB / 2)) < 45) return false;
    return [[-1, -1], [-1, 1], [1, -1], [1, 1]].every(([a, b]) => { const u = dx + (a * SUB) / 2, v = dz + (b * SUB) / 2; return -Math.sin(giro) * u - Math.cos(giro) * v < 0.2 * Math.hypot(u, v); });
  };
  let tierra: Tierra | undefined, tonos: number[] = [];
  if (I.apretado) {
    const S = sacos.filter((s) => s.capa === 'suelo'), nx = Math.ceil((xf - K.x0) / BLOQUE), nz = Math.ceil((zf - K.z0) / BLOQUE), suma = new Float64Array(nx * nz * 4), en = (x: number, z: number) => x > K.x0 && x < xf && z > K.z0 && z < zf;
    for (const s of S) for (let t = 0; t < s.p.length / 9; t++) { const o = t * 9, x = (s.p[o] + s.p[o + 3] + s.p[o + 6]) / 3, z = (s.p[o + 2] + s.p[o + 5] + s.p[o + 8]) / 3; if (!en(x, z)) continue; const k = (Math.floor((z - K.z0) / BLOQUE) * nx + Math.floor((x - K.x0) / BLOQUE)) * 4; for (let a = 0; a < 3; a++) suma[k + a] += s.c[o + a] + s.c[o + 3 + a] + s.c[o + 6 + a]; suma[k + 3] += 3; }
    tonos = Array.from({ length: nx * nz * 3 }, (_, k) => { const b = Math.floor(k / 3) * 4; return suma[b + 3] ? Math.min(255, Math.round(suma[b + (k % 3)] / suma[b + 3] / 3) * 3) : 120; });
    tierra = { nx, nz, lado: BLOQUE, tipo: S[0].t[0], giro: S[0].g[0] };
    for (let n = sacos.length - 1; n >= 0; n--) {
      const s = sacos[n];
      if (s.capa === 'suelo') {
        const dx = Math.max(0, Math.abs(q.inicio.x - (s.i + 0.5) * LADO_SUELO) - LADO_SUELO / 2), dz = Math.max(0, Math.abs(q.inicio.z - (s.j + 0.5) * LADO_SUELO) - LADO_SUELO / 2); if (Math.hypot(dx, dz) < SUELO_LEJOS) continue;
        const k = `${Math.floor(s.i / 2)}_${Math.floor(s.j / 2)}`, l = tierras.get(k), v = { saco: s, t: `${s.i},${s.j}` }; if (l) l.push(v); else tierras.set(k, [v]); sacos.splice(n, 1);
      } else if (s.capa === 'muros' && lejos(q.inicio, s.i, s.j) < cerca) {
        const [detras, delante] = parte(s, espalda); if (!detras.p.length) continue;
        cuadros.set(`z_${s.i}_${s.j}_b`, [detras]); if (delante.p.length) sacos[n] = delante; else sacos.splice(n, 1);
      }
    }
  }
  for (const s of sacos) {
    if (s.capa === 'lejos') continue; // el monte sale de las alturas que ya van en este archivo: lo levanta monte.ts al abrir
    if (!POR_CUADROS.has(s.capa) || lejos(q.inicio, s.i, s.j) < cerca) { I.mete(s); continue; }
    const lejano = s.capa === 'calle' && sitios.every((p) => lejos(p, s.i, s.j) > LEJOS), k = lejano ? `l_${Math.floor(s.i / GRUPO)}_${Math.floor(s.j / GRUPO)}` : `z_${s.i}_${s.j}`;
    const l = cuadros.get(k); if (l) l.push(s); else cuadros.set(k, [s]);
  }
  const fijos = comunes([...q.sacos].filter((s) => s.capa === 'calle')), propias = I.mallas.length, zonas: Zona[] = [];
  for (const [k, l] of cuadros) {
    const A = new Archivo(), r = [...new Set(l.map((s) => `${s.i},${s.j}`))].map((t) => t.split(',').map(Number) as [number, number]); l.forEach((s) => A.mete(s)); if (!A.mallas.length) continue;
    const antes = I.mallas.length; if (k[0] === 'z') for (const s of l) { const cerca = lejos(q.inicio, s.i, s.j) < 200; if (s.capa === 'calle' && !cerca) I.mete(silueta(s)); else if (s.capa === 'calle') I.mete(siluetaFirme(s, fijos, cerca ? 0.25 : 1, cerca ? 0.05 : 0.12)); else if (cerca || s.capa === 'muros') I.mete(siluetaMuros(s)); }
    zonas.push({ n: escribe(k, A.cierra()), r, s: I.mallas.length - antes });
  }
  for (const [k, l] of tierras) {
    const A = new Archivo(); l.forEach((v) => A.mete(v.saco)); if (!A.mallas.length) continue;
    // Sus cuadros, en la misma cuadrícula que los demás: con ellos se sabe a qué distancia queda.
    const r = new Set<string>(); for (const { saco: s } of l) for (let x = Math.floor((s.i * LADO_SUELO) / L); x * L < (s.i + 1) * LADO_SUELO; x++) for (let z = Math.floor((s.j * LADO_SUELO) / L); z * L < (s.j + 1) * LADO_SUELO; z++) r.add(`${x},${z}`);
    zonas.push({ n: escribe('s_' + k, A.cierra()), r: [...r].map((t) => t.split(',').map(Number) as [number, number]), s: 0, t: l.map((v) => v.t) });
  }
  const celdas: Record<string, string> = {}; let tri = 0;
  for (const [k, s] of q.finos) {
    let n = 0; for (const t of franjas(s)) { const A = new Archivo(); A.mete(t); if (!A.mallas.length) continue; const kk = n ? `${k},${n}` : k; n++; tri += t.p.length / 9; celdas[kk] = escribe('c_' + kk.replace(/,/g, '_'), A.cierra()); }
  }
  q.aviso(`de inicio ${propias} piezas y ${I.mallas.length - propias} siluetas; ${zonas.length} zonas; detalle: ${tri} triángulos en ${Object.keys(celdas).length} celdas`);
  // Mismo orden que lee abre.ts.
  const datos = guarda(I.e, web), rejas = [q.d.casco, q.d.entorno].map(({ x0, z0, paso, nx, nz }) => ({ x0, z0, paso, nx, nz })) as [Rejas, Rejas]; rejilla(I.e, q.d.casco.v, q.d.casco.nx); {
    // Del terreno de alrededor solo se usa un punto de cada SALTO_ENTORNO en cada sentido: los demás no viajan.
    const { v, nx, nz } = q.d.entorno, S = SALTO_ENTORNO, w: number[] = []; for (let j = 0; j < nz; j += S) for (let i = 0; i < nx; i += S) w.push(v[j * nx + i]); rejilla(I.e, Int16Array.from(w), Math.ceil(nx / S));
  }
  for (const s of q.suelos) rejilla(I.e, s.v, s.nx);
  choques(I.e, Array.from(q.segs, (v) => Math.round(v * 1000)));
  // En orden de cuadros de ocho metros, vecina con vecina: así pesan la mitad.
  const M = q.matas, C = (v: number) => Math.floor(v / 8), todas = Array.from({ length: M.length / 4 }, (_, k) => k * 4).sort((a, b) => C(M[a + 2]) - C(M[b + 2]) || C(M[a]) - C(M[b]) || M[a] - M[b]);
  const lista = (l: number[]) => l.flatMap((k) => [Math.round(M[k] * 50), Math.round((M[k + 1] - q.suelo(M[k], M[k + 2])) * 100), Math.round(M[k + 2] * 50), Math.round(M[k + 3] * 1000)]);
  // Desde el comienzo no se dibuja una mata a más de 112 m: las demás van aparte y se piden nada más entrar.
  const aLaVista = (k: number) => Math.hypot(M[k] - q.inicio.x, M[k + 2] - q.inicio.z) < 150, matas = lista(todas.filter(aLaVista)), otras = lista(todas.filter((k) => !aLaVista(k))); numeros(I.e, matas, 4);
  let yerba = ''; if (otras.length) { const A = new Archivo(); numeros(A.e, otras, 4); yerba = escribe('m_lejos', A.cierra({ matas: otras.length })); }
  numeros(I.e, Array.from(q.cables, (v) => Math.round(v * 200)), 3);
  if (tierra) numeros(I.e, tonos, 3);
  return escribe('inicio', I.cierra({ inicio: { datos, terreno: rejas, suelos: q.suelos.map(({ x0, z0, paso, nx, nz }) => ({ x0, z0, paso, nx, nz })), segs: q.segs.length, matas: matas.length, cables: q.cables.length, celdas, zonas, yerba, tierra } }));
}
