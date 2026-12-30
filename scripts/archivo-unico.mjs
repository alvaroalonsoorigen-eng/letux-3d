// Junta la web compilada y los datos en un solo HTML que se abre con doble clic, sin internet.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const raiz = new URL('..', import.meta.url), lee = (r, e) => readFileSync(new URL(r, raiz), e);
const activos = readdirSync(new URL('dist/assets/', raiz));
const js = lee('dist/assets/' + activos.find((f) => /^index.*\.js$/.test(f)), 'utf8').replaceAll('</script', '<\\/script');
const css = lee('dist/assets/' + activos.find((f) => f.endsWith('.css')), 'utf8');
// Los datos van dentro del archivo de inicio; esta marca dice a la página que es el archivo de doble clic.
const datos = '{}', terreno = '';
const b64 = (r, t) => `data:${t};base64,${lee(r).toString('base64')}`;
// Materiales en su versión ligera: los nombres de id son los que busca aparejo.ts.
const mats = readdirSync(new URL('public/mat/512/', raiz)).map((f) => {
  const u = b64('public/mat/512/' + f, 'image/webp');
  return [`512/${f}`, `1024/${f}`].map((n, i) => i ? `<script type="text/plain" id="mat-${n.replace(/\W/g, '-')}" data-de="mat-${`512/${f}`.replace(/\W/g, '-')}"></script>` : `<script type="text/plain" id="mat-${n.replace(/\W/g, '-')}">${u}</script>`).join('');
}).join('\n');
const cocido = readdirSync(new URL('public/cocido/', raiz)).filter((f) => f.endsWith('.letux')).map((f) => `<script type="text/plain" id="coc-${f.replace(/\W/g, '-')}">${lee('public/cocido/' + f).toString('base64')}</script>`).join('\n');
let html = lee('dist/index.html', 'utf8').replace(/<script type="module"[^>]*><\/script>/, '').replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`);
html = html.replace(/<link rel="(manifest|icon|apple-touch-icon|preload|modulepreload)"[^>]*>\s*/g, '').replace('</head>', () => `<link rel="icon" href="${b64('public/favicon-48.png', 'image/png')}" /></head>`);
// La guía es otra página de la web: en un archivo suelto el enlace no llevaría a ningún sitio. El de la portada lo quita App.tsx.
html = html.replace(/\s*<p><a href="\.\/que-ver-en-letux\/">.*?<\/a><\/p>/, '');
if (html.includes('./que-ver-en-letux')) throw new Error('Queda un enlace a la guía en el archivo único');
html = html.replace('</body>', () => `${mats}
${cocido}
<script type="text/plain" id="mat-hojas-webp">${b64('public/mat/hojas.webp', 'image/webp')}</script>
<script type="text/plain" id="mat-mural-m-webp">${b64('public/mat/mural-m.webp', 'image/webp')}</script>
<script type="text/plain" id="mat-baturros-m-webp">${b64('public/mat/baturros-m.webp', 'image/webp')}</script>
<script type="text/plain" id="mat-ayuntamiento-m-webp">${b64('public/mat/ayuntamiento-m.webp', 'image/webp')}</script>
<script type="text/plain" id="escudo-letux">${b64('public/escudo.webp', 'image/webp')}</script>
<script type="application/json" id="datos-pueblo">${datos}</script>
<script type="text/plain" id="datos-terreno">${terreno}</script>
<!-- Required Notice: Copyright (c) 2026 noentiendox (https://github.com/noentiendox/pueblo-3d), PolyForm Noncommercial 1.0.0 -->
<script type="module">${js}</script>
</body>`);
writeFileSync(new URL('Letux 3D.html', raiz), html);
console.log(`Letux 3D.html: ${(html.length / 1048576).toFixed(1)} MB`);
