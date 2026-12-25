// Vuelca los suelos duros ya levantados (calles y piezas a mano) para que pie_firmes.py sepa dónde queda zanja al pie de las paredes.
// Uso: node scripts/firmes_vistos.mjs salida.json   (sin los rellenos: vacía antes src/mundo/rellenos.json)
import { createServer } from 'vite'; import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const R = process.cwd(); if (existsSync(R + '/src/mundo/rellenos.json')) writeFileSync(R + '/src/mundo/rellenos.json', '[]');
globalThis.location = { search: '', origin: 'http://x', pathname: '/' }; globalThis.addEventListener = () => {}; globalThis.matchMedia = () => ({ matches: false });
globalThis.document = { getElementById: () => null, addEventListener() {} }; globalThis.localStorage ??= { getItem: () => null };
globalThis.fetch = async (u) => { const b = readFileSync(R + '/public/data/' + String(u).split('data/')[1]); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
const s = await createServer({ server: { middlewareMode: true, watch: null, hmr: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const M = (f) => s.ssrLoadModule('/src/mundo/' + f + '.ts'), D = await s.ssrLoadModule('/src/datos.ts'), d = await D.cargarDatos();
const suelo = (x, z) => D.alturaSuelo(d, x, z), { MAT } = await M('malla');
const urb = (await M('urbano')).mallaUrbano(d, suelo); (await M('edificios')).mallaEdificios(d.edificios, suelo, d); (await M('tapias')).mallaTapias(d, suelo); const mob = (await M('mobiliario')).mallaMobiliario(d, suelo);
const L = [(await M('calles')).mallaCalles(d), urb.malla, mob.malla];
const DURO = { [MAT.asfalto]: 'asfalto', [MAT.hormigon]: 'hormigon', [MAT.adoquin]: 'adoquin', [MAT.baldosa]: 'baldosa', [MAT.losa]: 'losa' }, o = [];
for (const [q, m] of L.entries()) { const g = m.geometria(), p = g.attributes.position.array, n = g.attributes.normal.array, a = g.attributes.aspecto.array, c = g.attributes.color.array;
  for (let t = 0; t < p.length / 9; t++) { const k = DURO[Math.round(a[t * 12 + 2])]; if (!k || Math.abs(n[t * 12 + 1]) < 100) continue; const v = [0, 1, 2].map((i) => [p[t * 9 + i * 3], p[t * 9 + i * 3 + 1], p[t * 9 + i * 3 + 2]]), x = (v[0][0] + v[1][0] + v[2][0]) / 3, y = (v[0][1] + v[1][1] + v[2][1]) / 3, z = (v[0][2] + v[1][2] + v[2][2]) / 3, h = y - suelo(x, z); if (h > 0.6) continue; const w3 = v.map((w) => w[1] - suelo(w[0], w[2])), e = Math.max(...w3) - Math.min(...w3); if (q === 0 && e > 0.017 && e < 0.034) continue; // el canto gastado del borde no es firme: el relleno lo tapa
    o.push([k, [c[t * 12], c[t * 12 + 1], c[t * 12 + 2]], +h.toFixed(3), v.flatMap((w) => [+w[0].toFixed(3), +w[2].toFixed(3)]), q]); } }
writeFileSync(process.argv[2], JSON.stringify(o)); console.log('suelos duros', o.length); process.exit(0);
