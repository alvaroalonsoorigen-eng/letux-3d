// Precocina el pueblo: levanta toda la geometría aquí y deja en public/cocido los trozos comprimidos que carga la web.
import { createServer } from 'vite'; import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs'; import { gunzipSync, gzipSync } from 'node:zlib'; import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process'; import { existsSync, statSync } from 'node:fs';
const R = process.cwd(), S = R + '/public/cocido/', t0 = Date.now();
globalThis.location = { search: '', origin: 'http://x', pathname: '/' }; globalThis.addEventListener = () => {}; globalThis.matchMedia = () => ({ matches: false });
globalThis.document = { getElementById: () => null, addEventListener() {} }; globalThis.localStorage ??= { getItem: () => null };
globalThis.fetch = async (u) => { const b = readFileSync(R + '/public/data/' + String(u).split('data/')[1]); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }; };
const s = await createServer({ server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { cargarDatos } = await s.ssrLoadModule('/src/datos.ts'), { cocer } = await s.ssrLoadModule('/src/mundo/cocina.ts');
const d = await cargarDatos(), { cierra } = cocer(d, console.log);
mkdirSync(S, { recursive: true }); for (const f of readdirSync(S)) unlinkSync(S + f);
let total = 0, mayor = 0, archivos = 0;
// El nombre lleva la huella del contenido: lo que no cambia conserva su nombre y una versión nunca lee trozos de otra.
// El de inicio es lo que se espera antes de entrar: se comprime con zopfli, que da el mismo gzip un 7 % más pequeño. Tarda uno o dos minutos y se guarda por si no cambia. Sin red, o si falla, va con la compresión normal.
const prensa = (b) => {
  const normal = gzipSync(b, { level: 9 }), C = R + '/node_modules/.cache/', f = `${C}inicio-${createHash('sha1').update(b).digest('hex')}.gz`; mkdirSync(C, { recursive: true });
  try {
    if (!existsSync(f)) { writeFileSync(C + 'inicio.crudo', b); execFileSync(process.env.HOME + '/.local/bin/uv', ['run', '--script', '--frozen', R + '/scripts/prensa.py', C + 'inicio.crudo', f], { stdio: 'pipe', timeout: 900000 }); }
    const z = readFileSync(f); if (z.length < normal.length && gunzipSync(z).equals(Buffer.from(b))) return z;
  } catch (e) { console.log('OJO: el archivo de inicio va con la compresión normal (scripts/prensa.py):', String(e).slice(0, 200)); }
  return normal;
};
const guarda = (n, b) => { const z = n === 'inicio' ? prensa(b) : gzipSync(b, { level: 9 }), f = `${n}-${createHash('sha1').update(b).digest('hex').slice(0, 8)}.letux`; total += z.length; archivos++; mayor = Math.max(mayor, n === 'inicio' ? 0 : z.length); writeFileSync(S + f, z); if (n === 'inicio') console.log('inicio', (z.length / 1024).toFixed(0), 'KB'); return f; };
const { casco, entorno, colorCasco, tapias, tapiaTipos, solares, mobiliario, ...web } = d;
web.edificios = d.edificios.map(({ id, p, plantas, uso, especial }) => ({ id, p, plantas, uso, especial, h0: 0, h1: 0, color: null }));
// Al plano y a las plazas les basta con diez centímetros.
web.zonas = web.zonas.map((z) => ({ ...z, p: z.p.map((v) => Math.round(v * 10) / 10) })); delete web.terreno;
writeFileSync(R + '/src/mundo/sello.json', JSON.stringify({ inicio: cierra(JSON.parse(JSON.stringify(web)), guarda) }) + '\n');
const M = R + '/public/mat/', hora = (f) => (existsSync(M + f) ? statSync(M + f).mtimeMs : 0);
if (['orto', 'lejos'].some((k) => hora(`512/${k}.webp`) > hora(`ini/${k}.webp`)) || !hora('ini/hoja.webp')) { try { console.log(execFileSync(process.env.HOME + '/.local/bin/uv', ['run', '--no-project', '--with', 'pillow', 'python', R + '/scripts/ligeros.py'], { encoding: 'utf8' }).trim()); } catch (e) { console.log('OJO: no se han podido hacer las fotos ligeras (scripts/ligeros.py):', String(e).slice(0, 200)); if (!hora('ini/hoja.webp')) process.exit(1); } }
console.log(`total ${(total / 1048576).toFixed(1)} MB en ${archivos} archivos (el mayor después del de inicio, ${(mayor / 1024).toFixed(0)} KB), ${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(0);
