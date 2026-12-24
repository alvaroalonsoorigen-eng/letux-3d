// Recorre el pueblo con la colisión del juego (0,35 m) desde las calles y dice a qué corrales privados se puede entrar a pie.
import { createServer } from 'vite'; import { readFileSync, writeFileSync } from 'node:fs';
const R = process.cwd();
globalThis.location = { search: '', origin: 'http://x', pathname: '/' }; globalThis.addEventListener = () => {}; globalThis.matchMedia = () => ({ matches: false });
globalThis.document = { getElementById: () => null, addEventListener() {} }; globalThis.localStorage ??= { getItem: () => null };
globalThis.fetch = async (u) => { const b = readFileSync(R + '/public/data/' + String(u).split('data/')[1]); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
const s = await createServer({ server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { cargarDatos } = await s.ssrLoadModule('/src/datos.ts'), M = await s.ssrLoadModule('/src/mundo/cocina.ts');
const d = await cargarDatos(); let segs; M.cocer(d, () => {}, (q) => { segs = q; });
const X0 = -110, Z0 = -260, W = 480, H = 720, P = 0.25, nx = W / P, nz = H / P, lib = new Uint8Array(nx * nz).fill(1), RAD = 0.35;
for (let k = 0; k < segs.length; k += 4) { const [ax, az, bx, bz] = segs.subarray(k, k + 4), l2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1e-9;
  for (let i = Math.max(0, Math.floor((Math.min(ax, bx) - RAD - X0) / P)); i <= Math.min(nx - 1, (Math.max(ax, bx) + RAD - X0) / P); i++) for (let j = Math.max(0, Math.floor((Math.min(az, bz) - RAD - Z0) / P)); j <= Math.min(nz - 1, (Math.max(az, bz) + RAD - Z0) / P); j++) {
    const x = X0 + (i + 0.5) * P, z = Z0 + (j + 0.5) * P, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2)); if (Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t) < RAD) lib[j * nx + i] = 0; } }
const ve = new Uint8Array(nx * nz), cola = [];
for (const c of d.calles) if (['residential', 'tertiary', 'primary', 'living_street', 'pedestrian'].includes(c.tipo)) for (let k = 0; k + 3 < c.p.length; k += 3) { const L = Math.hypot(c.p[k + 3] - c.p[k], c.p[k + 5] - c.p[k + 2]); for (let t = 0; t < L; t += 1) { const i = Math.floor((c.p[k] + ((c.p[k + 3] - c.p[k]) * t) / L - X0) / P), j = Math.floor((c.p[k + 2] + ((c.p[k + 5] - c.p[k + 2]) * t) / L - Z0) / P); if (i > 0 && j > 0 && i < nx - 1 && j < nz - 1 && lib[j * nx + i] && !ve[j * nx + i]) { ve[j * nx + i] = 1; cola.push(j * nx + i); } } }
while (cola.length) { const q = cola.pop(), i = q % nx; for (const [o, ok] of [[-1, i > 0], [1, i < nx - 1], [-nx, true], [nx, true]]) { const w = q + o; if (ok && w >= 0 && w < ve.length && lib[w] && !ve[w]) { ve[w] = 1; cola.push(w); } } }
writeFileSync(process.argv[2] ?? '/tmp/pasos.bin', Buffer.from(ve)); console.log(nx, nz, ve.reduce((a, b) => a + b, 0)); process.exit(0);
