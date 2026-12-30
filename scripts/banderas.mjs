// Convierte scripts/banderas.html en public/mat/ayuntamiento.webp (2048) y ayuntamiento-m.webp (1024). Uso: node scripts/banderas.mjs <carpeta de node_modules con playwright-core> <ejecutable de Chromium>
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(process.argv[2] + '/')('playwright-core'), R = process.cwd(), b = await chromium.launch({ executablePath: process.argv[3] }), p = await b.newPage({ viewport: { width: 2048, height: 2048 } });
await p.goto(pathToFileURL(R + '/scripts/banderas.html').href); await p.waitForTimeout(1200); const png = (await p.screenshot()).toString('base64');
for (const [n, w, q] of [['ayuntamiento', 2048, 0.88], ['ayuntamiento-m', 1024, 0.86]]) {
  const u = await p.evaluate(async ([d, w, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = w; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, w, w); return c.toDataURL('image/webp', q); }, [png, w, q]);
  const z = Buffer.from(u.split(',')[1], 'base64'); writeFileSync(`${R}/public/mat/${n}.webp`, z); console.log(n, (z.length / 1024).toFixed(0), 'KB');
}
await b.close();
