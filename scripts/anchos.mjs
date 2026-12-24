// Ancho libre de cada calle: de pared a pared (casas y tapias), descontando aceras, y comparado con el hueco entre parcelas del Catastro.
// Uso: node scripts/anchos.mjs <lindes.json>   (no cambia nada)
import { createServer } from 'vite'; import { existsSync, readFileSync } from 'node:fs';
const R = process.cwd();
globalThis.location = { search: '', origin: 'http://x', pathname: '/' }; globalThis.addEventListener = () => {}; globalThis.matchMedia = () => ({ matches: false });
globalThis.document = { getElementById: () => null, addEventListener() {} }; globalThis.localStorage ??= { getItem: () => null };
globalThis.fetch = async (u) => { const b = readFileSync(R + '/public/data/' + String(u).split('data/')[1]); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
const s = await createServer({ server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const M = (f) => s.ssrLoadModule('/src/mundo/' + f + '.ts'), D = await s.ssrLoadModule('/src/datos.ts'), d = await D.cargarDatos();
if (existsSync(R + '/src/mundo/rio.ts')) (await M('rio')).suelosPropios?.(d);
const suelo = (x, z) => D.alturaSuelo(d, x, z), HOJA = -15, AGUA = -20;
// Posiciones sin hojas ni agua: la vegetación no cuenta como pieza.
const pos = (m, limpia) => { const g = m.geometria(), p = g.attributes.position.array; if (!limpia) return p; const a = g.attributes.aspecto.array, o = []; for (let v = 0; v < p.length / 3; v += 3) { const t = Math.round(a[v * 4 + 2]); if (t !== HOJA && t !== AGUA) for (let q = 0; q < 9; q++) o.push(p[v * 3 + q]); } return new Float32Array(o); };
const urb = (await M('urbano')).mallaUrbano(d, suelo), ed = (await M('edificios')).mallaEdificios(d.edificios, suelo, d), tap = (await M('tapias')).mallaTapias(d, suelo), mob = (await M('mobiliario')).mallaMobiliario(d, suelo), cal = (await M('calles')).mallaCalles(d);
const cob = existsSync(R + '/src/mundo/cobertizos.ts') ? (await M('cobertizos')).mallaCobertizos(d, suelo).malla : null;
const CABLES = existsSync(R + '/src/mundo/bordes.ts') ? (await M('bordes')).CABLES : [];
const pU = pos(urb.malla, true), pM = pos(mob.malla, true), pE = pos(ed.malla), pT = Float32Array.from([...pos(tap.malla), ...(cob ? pos(cob) : [])]), pC = pos(cal), detalle = ed.detalles.map((q) => pos(q.malla));
const aceras = (await M('urbano')).ACERAS_PUESTAS;

const LIN = process.argv[2] ? JSON.parse(readFileSync(process.argv[2])) : [];
// Segmentos en planta que cortan a la altura del pecho (0,5 a 2 m) de paredes y tapias.
const C = 6, G = new Map(), H = new Map();
const mete = (g, a) => { for (let i = Math.floor(Math.min(a[0], a[2]) / C); i <= Math.floor(Math.max(a[0], a[2]) / C); i++) for (let j = Math.floor(Math.min(a[1], a[3]) / C); j <= Math.floor(Math.max(a[1], a[3]) / C); j++) { const k = i + ',' + j; (g.get(k) ?? g.set(k, []).get(k)).push(a); } };
const corta = (p, nom) => { for (let q = 0; q < p.length; q += 9) for (const alto of [0.5, 1.5]) { const y = suelo((p[q] + p[q + 3] + p[q + 6]) / 3, (p[q + 2] + p[q + 5] + p[q + 8]) / 3) + alto, r = []; for (const [i, j] of [[0, 3], [3, 6], [6, 0]]) { const a = p[q + i + 1] - y, b = p[q + j + 1] - y; if (a * b < 0) { const t = a / (a - b); r.push(p[q + i] + (p[q + j] - p[q + i]) * t, p[q + i + 2] + (p[q + j + 2] - p[q + i + 2]) * t); } } if (r.length === 4 && Math.hypot(r[0] - r[2], r[1] - r[3]) > 0.05) mete(G, [...r, nom]); } };
corta(pE, 'casa'); corta(pT, 'tapia'); for (const q of detalle) corta(q, 'detalle');
for (const r of LIN) for (let k = 0; k + 3 < r.length; k += 2) mete(H, [r[k], r[k + 1], r[k + 2], r[k + 3], 'linde']);
const rayo = (g, x, z, dx, dz, max = 14) => { let b = [max, '']; const vis = new Set(); for (let s = 0; s <= max; s += C / 2) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = Math.floor((x + dx * s) / C) + i + ',' + (Math.floor((z + dz * s) / C) + j); if (vis.has(k)) continue; vis.add(k); for (const [ax, az, bx, bz, n] of g.get(k) ?? []) { const ex = bx - ax, ez = bz - az, q = dx * ez - dz * ex; if (Math.abs(q) < 1e-9) continue; const t = ((ax - x) * ez - (az - z) * ex) / q, u = ((ax - x) * dz - (az - z) * dx) / q; if (t > 0 && t < b[0] && u >= 0 && u <= 1) b = [t, n]; } } return b; };
const sal = [];
for (const c of d.calles) { if (['path', 'track', 'footway', 'steps'].includes(c.tipo)) continue; for (let k = 0; k + 3 < c.p.length; k += 3) { const ax = c.p[k], az = c.p[k + 2], bx = c.p[k + 3], bz = c.p[k + 5], L = Math.hypot(bx - ax, bz - az); if (L < 0.5) continue; const nx = -(bz - az) / L, nz = (bx - ax) / L;
  for (let s = 0.5; s < L; s += 1) { const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L; const [i, ni] = rayo(G, x, z, nx, nz), [j, nj] = rayo(G, x, z, -nx, -nz), W = i + j; const [li] = rayo(H, x, z, nx, nz), [lj] = rayo(H, x, z, -nx, -nz);
    let ac = 0; for (const lado of [1, -1]) { let m = 0; const tope = lado > 0 ? i : j; for (let q = 0; q < tope; q += 0.15) { const X = x + nx * lado * q, Z = z + nz * lado * q; if (aceras.some((a) => { const dx = X - a.x, dz = Z - a.z, w = dx * a.nx + dz * a.nz; return w >= 0 && w <= a.ancho && Math.abs(dx * a.nz - dz * a.nx) < 1; })) m += 0.15; } ac += m; }
    sal.push({ c: c.nombre ?? c.tipo, x, z, i, j, ni, nj, W, li, lj, ac, libre: W - ac }); } } }
const f = (v) => v.toFixed(1), tramo = (l, txt, que) => { let g = []; const vac = () => { if (g.length) { const p = g.reduce((a, b) => (que(a) < que(b) ? a : b)); console.log(`${txt} ${g[0].c}: ${g.length} m, de (${f(g[0].x)},${f(g[0].z)}) a (${f(g.at(-1).x)},${f(g.at(-1).z)}); peor en (${f(p.x)},${f(p.z)}): paredes ${f(p.W)} [${p.ni} ${f(p.i)} | ${p.nj} ${f(p.j)}], lindes ${f(p.li)} | ${f(p.lj)}, aceras ${f(p.ac)}, libre ${f(p.libre)}`); g = []; } }; for (const q of l) { if (g.length && (g.at(-1).c !== q.c || Math.hypot(g.at(-1).x - q.x, g.at(-1).z - q.z) > 3)) vac(); g.push(q); } vac(); };
tramo(sal.filter((q) => q.libre < 3), 'ESTRECHA', (q) => q.libre);
tramo(sal.filter((q) => q.libre < q.W / 2 && q.libre >= 3), 'ACERAS EXCESIVAS', (q) => q.libre / q.W);
// Obra que sale del lindero hacia la calle más de 0,6 m.
tramo(sal.filter((q) => (q.ni && q.li < 13 && q.li - q.i > 0.6 && q.li > 0.8) || (q.nj && q.lj < 13 && q.lj - q.j > 0.6 && q.lj > 0.8)), 'INVADE', (q) => Math.min(q.i - q.li, q.j - q.lj));
console.log(sal.length + ' puntos medidos'); process.exit(0);
