// Precocina el pueblo: levanta toda la geometría aquí y deja en public/cocido los trozos comprimidos que carga la web.
import { createServer } from 'vite'; import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'; import { gzipSync } from 'node:zlib';
const R = process.cwd(), S = R + '/public/cocido/', t0 = Date.now();
globalThis.location = { search: '', origin: 'http://x', pathname: '/' }; globalThis.addEventListener = () => {}; globalThis.matchMedia = () => ({ matches: false });
globalThis.document = { getElementById: () => null, addEventListener() {} }; globalThis.localStorage ??= { getItem: () => null };
globalThis.fetch = async (u) => { const b = readFileSync(R + '/public/data/' + String(u).split('data/')[1]); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
const s = await createServer({ server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { cargarDatos } = await s.ssrLoadModule('/src/datos.ts'), { cocer } = await s.ssrLoadModule('/src/mundo/cocina.ts');
const d = await cargarDatos(), { base, lejana, celdas } = cocer(d, console.log);
mkdirSync(S, { recursive: true }); for (const f of readdirSync(S)) unlinkSync(S + f);
let total = 0; const guarda = (n, b) => { const z = gzipSync(b, { level: 9 }); total += z.length; writeFileSync(S + n, z); return z.length; };
console.log('base', (guarda('base.letux', base) / 1048576).toFixed(2), 'MB y aparte', (guarda('lejana.letux', lejana) / 1048576).toFixed(2), 'MB'); let mayor = 0; for (const c of celdas) mayor = Math.max(mayor, guarda(c.nombre, c.datos));
const { casco, entorno, colorCasco, tapias, tapiaTipos, solares, mobiliario, ...web } = d;
web.edificios = d.edificios.map(({ id, p, plantas, uso, especial }) => ({ id, p, plantas, uso, especial, h0: 0, h1: 0, color: null }));
writeFileSync(S + 'pueblo.json', JSON.stringify(web));
console.log(`total ${(total / 1048576).toFixed(1)} MB en ${celdas.length + 2} archivos (el mayor, ${(mayor / 1024).toFixed(0)} KB), ${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(0);
