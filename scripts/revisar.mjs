// Revisión física del pueblo: piezas flotantes, hundidas o en la calzada, farolas sin pared y cables sin apoyo o que atraviesan casas.
// Uso: node scripts/revisar.mjs   (no cambia nada; lista x, z, altura y motivo)
import { createServer } from 'vite'; import { existsSync, readFileSync } from 'node:fs';
const R = process.cwd();
globalThis.location = { search: '', origin: 'http://x', pathname: '/' }; globalThis.addEventListener = () => {}; globalThis.matchMedia = () => ({ matches: false });
globalThis.document = { getElementById: () => null, addEventListener() {} }; globalThis.localStorage ??= { getItem: () => null };
globalThis.fetch = async (u) => { const b = readFileSync(R + '/public/data/' + String(u).split('data/')[1]); return { json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
const s = await createServer({ server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const M = (f) => s.ssrLoadModule('/src/mundo/' + f + '.ts'), D = await s.ssrLoadModule('/src/datos.ts'), d = await D.cargarDatos();
if (existsSync(R + '/src/mundo/rio.ts')) (await M('rio')).suelosPropios?.(d);
const suelo = (x, z) => D.alturaSuelo(d, x, z), HOJA = -15, AGUA = -20;
// Posiciones sin hojas ni agua: la vegetación no cuenta como pieza.
const pos = (m, limpia) => { const g = m.geometria(), p = g.attributes.position.array; if (!limpia) return p; const a = g.attributes.aspecto.array, o = []; for (let v = 0; v < p.length / 3; v += 3) { const t = Math.round(a[v * 4 + 2]); if (t !== HOJA && t !== AGUA) for (let q = 0; q < 9; q++) o.push(p[v * 3 + q]); } return new Float32Array(o); };
const ed = (await M('edificios')).mallaEdificios(d.edificios, suelo, d), tap = (await M('tapias')).mallaTapias(d, suelo), urb = (await M('urbano')).mallaUrbano(d, suelo), mob = (await M('mobiliario')).mallaMobiliario(d, suelo), cal = (await M('calles')).mallaCalles(d);
const CABLES = existsSync(R + '/src/mundo/bordes.ts') ? (await M('bordes')).CABLES : [];
const pU = pos(urb.malla, true), pM = pos(mob.malla, true), pE = pos(ed.malla), pT = pos(tap.malla), pC = pos(cal), detalle = ed.detalles.map((q) => pos(q.malla));
// Rejilla de triángulos por planta.
class Rej { constructor(c) { this.c = c; this.m = new Map(); this.t = []; } mete(p, filtra) { for (let o = 0; o < p.length; o += 9) { const t = p.subarray(o, o + 9); if (filtra && !filtra(t)) continue; const id = this.t.push(t) - 1, xs = [t[0], t[3], t[6]], zs = [t[2], t[5], t[8]]; for (let i = Math.floor(Math.min(...xs) / this.c); i <= Math.floor(Math.max(...xs) / this.c); i++) for (let j = Math.floor(Math.min(...zs) / this.c); j <= Math.floor(Math.max(...zs) / this.c); j++) { const k = i * 100003 + j; let q = this.m.get(k); if (!q) this.m.set(k, q = []); q.push(id); } } } cerca(x, z, r) { const o = new Set(); for (let i = Math.floor((x - r) / this.c); i <= Math.floor((x + r) / this.c); i++) for (let j = Math.floor((z - r) / this.c); j <= Math.floor((z + r) / this.c); j++) for (const k of this.m.get(i * 100003 + j) ?? []) o.add(k); return o; } }
const alturaEn = (t, x, z) => { const [ax, ay, az, bx, by, bz, cx, cy, cz] = t, q = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(q) < 1e-9) return null; const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / q, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / q, w = 1 - u - v; return u < -1e-3 || v < -1e-3 || w < -1e-3 ? null : u * ay + v * by + w * cy; };
const llano = (t) => { const ux = t[3] - t[0], uy = t[4] - t[1], uz = t[5] - t[2], vx = t[6] - t[0], vy = t[7] - t[1], vz = t[8] - t[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); return l > 0.02 && ny / l > 0.85; };
const tumbado = (t) => { const ux = t[3] - t[0], uy = t[4] - t[1], uz = t[5] - t[2], vx = t[6] - t[0], vy = t[7] - t[1], vz = t[8] - t[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1) > 0.8; };
const pisos = new Rej(2); pisos.mete(pC, llano); pisos.mete(pU, llano); pisos.mete(pM, llano); pisos.mete(pE, llano); pisos.mete(pT, llano);
const piso = (x, z, hasta) => { let y = suelo(x, z); for (const k of pisos.cerca(x, z, 0)) { const h = alturaEn(pisos.t[k], x, z); if (h !== null && h > y && h <= hasta) y = h; } return y; };
const fijo = new Rej(3); fijo.mete(pE); fijo.mete(pT); for (const q of detalle) fijo.mete(q);
// Distancia de un punto a un triángulo, por muestreo del más cercano.
const dTri = (p, t) => { const a = [t[0], t[1], t[2]], b = [t[3] - a[0], t[4] - a[1], t[5] - a[2]], c = [t[6] - a[0], t[7] - a[1], t[8] - a[2]], q = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], dot = (m, n) => m[0] * n[0] + m[1] * n[1] + m[2] * n[2], bb = dot(b, b), cc = dot(c, c), bc = dot(b, c), qb = dot(q, b), qc = dot(q, c), D2 = bb * cc - bc * bc; let best = Infinity; const pr = (u, v) => { const e = [q[0] - b[0] * u - c[0] * v, q[1] - b[1] * u - c[1] * v, q[2] - b[2] * u - c[2] * v]; best = Math.min(best, dot(e, e)); }, L = (x) => Math.max(0, Math.min(1, x)); if (D2 > 1e-12) { const u = (cc * qb - bc * qc) / D2, v = (bb * qc - bc * qb) / D2; if (u >= 0 && v >= 0 && u + v <= 1) pr(u, v); } pr(L(qb / (bb || 1)), 0); pr(0, L(qc / (cc || 1))); const e = [c[0] - b[0], c[1] - b[1], c[2] - b[2]], w = L(dot([q[0] - b[0], q[1] - b[1], q[2] - b[2]], e) / (dot(e, e) || 1)); pr(1 - w, w); return Math.sqrt(best); };
const aFijo = (p, r = 0.5) => { let b = Infinity; for (const k of fijo.cerca(p[0], p[2], r)) b = Math.min(b, dTri(p, fijo.t[k])); return b; };
// Piezas: se juntan los triángulos que se tocan, por encima de 0,3 m del suelo (así el propio suelo no las une).
const V = 0.14, vox = new Map(), padre = [], raiz = (a) => { while (padre[a] !== a) a = padre[a] = padre[padre[a]]; return a; }, junta = (a, b) => { a = raiz(a); b = raiz(b); if (a !== b) padre[a] = b; }, tri = [];
const deCable = (x, y, z) => CABLES.some(({ a, b, flecha }) => { const ex = b[0] - a[0], ez = b[2] - a[2], t = ((x - a[0]) * ex + (z - a[2]) * ez) / (ex * ex + ez * ez); if (t < -0.02 || t > 1.02) return false; return Math.hypot(a[0] + ex * t - x, a[2] + ez * t - z) < 0.06 && Math.abs(a[1] + (b[1] - a[1]) * t - 4 * flecha * t * (1 - t) - y) < 0.12; });
for (const p of [pU, pM]) for (let o = 0; o < p.length; o += 9) {
  const t = p.subarray(o, o + 9), cx = (t[0] + t[3] + t[6]) / 3, cy = (t[1] + t[4] + t[7]) / 3, cz = (t[2] + t[5] + t[8]) / 3, top = Math.max(t[1], t[4], t[7]) - suelo(cx, cz);
  if (top < 0.3 || deCable(cx, cy, cz) || (top < 0.5 && tumbado(t))) continue;
  const id = padre.push(padre.length) - 1; tri.push(t);
  const L = Math.max(Math.hypot(t[3] - t[0], t[4] - t[1], t[5] - t[2]), Math.hypot(t[6] - t[0], t[7] - t[1], t[8] - t[2]), Math.hypot(t[6] - t[3], t[7] - t[4], t[8] - t[5])), n = Math.min(70, Math.max(1, Math.ceil(L / V)));
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v, x = t[0] * w + t[3] * u + t[6] * v, y = t[1] * w + t[4] * u + t[7] * v, z = t[2] * w + t[5] * u + t[8] * v; if (y - suelo(x, z) < 0.28) continue; const I = Math.round(x / V), J = Math.round(y / V), K = Math.round(z / V); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const q = vox.get(`${I + a},${J + b},${K + c}`); if (q !== undefined) junta(id, q); } vox.set(`${I},${J},${K}`, id); }
}
const grupos = new Map(); padre.forEach((_, k) => { const r = raiz(k); (grupos.get(r) ?? grupos.set(r, []).get(r)).push(tri[k]); });
const ejes = []; for (const c of d.calles) if (!['track', 'path', 'footway', 'steps', 'service'].includes(c.tipo)) for (let k = 0; k + 3 < c.p.length; k += 3) ejes.push([c, c.p[k], c.p[k + 2], c.p[k + 3], c.p[k + 5]]);
const enCalzada = (x, z) => { let m = -9, n = ''; for (const [c, ax, az, bx, bz] of ejes) { const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))), q = c.ancho / 2 - Math.hypot(ax + ex * t - x, az + ez * t - z); if (q > m) { m = q; n = c.nombre ?? c.tipo; } } return [m, n]; };
const info = (g) => { let y0 = Infinity, y1 = -Infinity, x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (const t of g) for (let q = 0; q < 9; q += 3) { x0 = Math.min(x0, t[q]); x1 = Math.max(x1, t[q]); y0 = Math.min(y0, t[q + 1]); y1 = Math.max(y1, t[q + 1]); z0 = Math.min(z0, t[q + 2]); z1 = Math.max(z1, t[q + 2]); } const pie = []; for (const t of g) for (let q = 0; q < 9; q += 3) if (t[q + 1] < y0 + 0.06) pie.push([t[q], t[q + 1], t[q + 2]]); const m = pie.reduce((a, p) => [a[0] + p[0] / pie.length, a[1] + p[2] / pie.length], [0, 0]); return { y0, y1, x0, x1, z0, z1, m, pie }; };
const dueño = new Map(), todas = new Rej(1);
for (const [r, g] of grupos) for (const t of g) { dueño.set(todas.t.length, r); todas.mete(t); }
const toca = (p) => { for (const t of p.g.slice(0, 300)) for (let q = 0; q < 9; q += 3) for (const k of todas.cerca(t[q], t[q + 2], 0.15)) if (dueño.get(k) !== p.r && dTri([t[q], t[q + 1], t[q + 2]], todas.t[k]) < 0.15) return true; return false; };
const I = [...grupos].map(([r, g]) => ({ r, g, ...info(g) })), mal = [], f = (v) => v.toFixed(1);
const rios = []; for (const c of d.cauces ?? []) for (let k = 0; k + 3 < c.p.length; k += 3) rios.push([c.p[k], c.p[k + 2], c.p[k + 3], c.p[k + 5]]);
const enRio = (x, z) => rios.some(([ax, az, bx, bz]) => { const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(ax + ex * t - x, az + ez * t - z) < 7; });
for (const p of I) {
  if (p.y1 - p.y0 < 0.6 && enRio(...p.m)) continue; // espuma y cantos del agua
  const [x, z] = p.m, dondeV = `x ${f(x)}, z ${f(z)}, tamaño ${f(p.x1 - p.x0)} x ${f(p.y1 - p.y0)} x ${f(p.z1 - p.z0)}`;
  const hueco = Math.min(...p.pie.slice(0, 40).map((q) => q[1] - piso(q[0], q[2], q[1] + 0.06)));
  if (hueco > 0.05) {
    let cerca = Infinity; for (const t of p.g.slice(0, 400)) { for (let q = 0; q < 9 && cerca > 0.12; q += 3) cerca = Math.min(cerca, aFijo([t[q], t[q + 1], t[q + 2]])); if (cerca <= 0.12) break; }
    if (cerca > 0.12) { if (toca(p)) continue; mal.push([hueco > 2 ? 'FAROLA O PIEZA SIN PARED' : 'FLOTA', `${f(hueco)} m sobre el suelo, ${cerca > 9 ? 'sin nada cerca' : 'a ' + cerca.toFixed(2) + ' m de lo más próximo'}; ${dondeV}`]); }
  } else if (p.x1 - p.x0 < 4 && p.z1 - p.z0 < 4) { const [dentro, n] = enCalzada(x, z); if (dentro > 0.35) mal.push(['EN CALZADA', `${f(dentro)} m dentro de ${n}; ${dondeV}`]); if (p.y1 - piso(x, z, p.y1) < 0.05 && p.y1 - suelo(x, z) < 0.4) mal.push(['HUNDIDA', dondeV]); }
}
// Cables: cada extremo, pegado a pared, tapia o poste; el tendido, por encima de los tejados que cruza.
const sueltos = new Rej(3); sueltos.mete(pU); sueltos.mete(pM);
for (const { a, b, flecha } of CABLES) {
  for (const p of [a, b]) { let c = aFijo(p, 0.6); if (c > 0.3) for (const k of sueltos.cerca(p[0], p[2], 0.5)) { const t = sueltos.t[k]; if (!deCable((t[0] + t[3] + t[6]) / 3, (t[1] + t[4] + t[7]) / 3, (t[2] + t[5] + t[8]) / 3)) c = Math.min(c, dTri(p, t)); } if (c > 0.3) mal.push(['CABLE SIN APOYO', `extremo x ${f(p[0])}, z ${f(p[2])}, a ${f(p[1] - suelo(p[0], p[2]))} m de altura`]); }
  const n = 60; let q = 0; for (let k = 3; k < n - 3; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t - 4 * flecha * t * (1 - t); if (d.edificios.some((e) => D.dentro(x, z, e.p) && y < suelo(x, z) + (e.h1 - e.h0 > 1.5 ? e.h1 - e.h0 : 3 * (e.plantas || 1)))) q++; } if (q) mal.push(['CABLE ATRAVIESA CASA', `de x ${f(a[0])}, z ${f(a[2])} a x ${f(b[0])}, z ${f(b[2])}`]);
}
mal.sort((a, b) => a[0].localeCompare(b[0])); for (const q of mal) console.log(q.join(': ')); console.log(`\n${I.length} piezas y ${CABLES.length} cables revisados, ${mal.length} avisos.`); process.exit(0);
