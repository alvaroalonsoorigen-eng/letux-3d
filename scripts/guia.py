"""Página «Qué ver en…» y mapa del sitio, a partir de scripts/guia.json. Texto propio con fuentes citadas al pie.
Las imágenes (public/<carpeta>/<id>.webp, 1200 x 675) son capturas del propio paseo."""
import json, os, re, html, hashlib, datetime
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
G = json.load(open(R + '/scripts/guia.json')); e = html.escape
W = 'https://alvaroalonsoorigen-eng.github.io/'; U = W + G['clave'] + '/'; P = U + G['carpeta'] + '/'; D = R + '/public/' + G['carpeta']
# La huella de la imagen va en su dirección: al cambiar la foto cambia la dirección, y WhatsApp y las redes no enseñan la guardada.
OG = U + 'og.jpg?v=' + hashlib.md5(open(R + '/public/og.jpg', 'rb').read()).hexdigest()[:8]
_i = open(R + '/index.html', encoding='utf-8').read(); _n = re.sub(r'og\.jpg(\?v=\w+)?(?=")', OG.rsplit('/', 1)[1], _i)
if _n != _i: open(R + '/index.html', 'w', encoding='utf-8').write(_n)
os.makedirs(D, exist_ok=True); hoy = datetime.date.today().isoformat(); N = G['nombre']
OTROS = [('Huerta de Arriba 3D', 'huerta-de-arriba-3d', 'Burgos'), ('Letux 3D', 'letux-3d', 'Zaragoza'), ('Moyuela 3D', 'moyuela-3d', 'Zaragoza'), ('Almazul 3D', 'almazul-3d', 'Soria')]
foto = lambda l: os.path.exists(f"{D}/{l['id']}.webp")
def bloque(i, l):
    img = f'<img src="{l["id"]}.webp" width="1200" height="675" alt="{e(l["alt"])}"{"" if i == 0 else " loading=lazy"} decoding="async">' if foto(l) else ''
    ir = f'<p><a class="ir" href="../?pos={e(l["pos"])}&amp;go=1">Verlo en 3D<span class="oc">: {e(l["h"])}</span></a></p>' if l['pos'] else ''
    return f'<section id="{l["id"]}"><h2>{e(l["h"])}</h2>{img}{"".join(f"<p>{e(t)}</p>" for t in l["t"])}{ir}</section>'
ld = {'@context': 'https://schema.org', '@graph': [
    {'@type': 'WebPage', '@id': P, 'url': P, 'name': G['titulo'], 'description': G['descripcion'], 'inLanguage': 'es', 'dateModified': hoy, 'primaryImageOfPage': OG, 'about': {'@id': U + '#pueblo'}},
    {'@type': ['Place', 'TouristDestination'], '@id': U + '#pueblo', 'name': N, 'geo': {'@type': 'GeoCoordinates', 'latitude': G['geo'][0], 'longitude': G['geo'][1]},
     'address': {'@type': 'PostalAddress', 'addressLocality': N, 'addressRegion': G['region'], 'addressCountry': 'ES'}, 'sameAs': G['mismo'],
     'includesAttraction': [{'@type': l['tipo'], 'name': l['h'], 'url': P + '#' + l['id'], **({'image': f"{P}{l['id']}.webp"} if foto(l) else {})} for l in G['lugares'] if l['tipo']]},
    {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': N + ' 3D', 'item': U}, {'@type': 'ListItem', 'position': 2, 'name': 'Qué ver en ' + N, 'item': P}]}]}
pag = f'''<!doctype html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(G['titulo'])}</title>
<meta name="description" content="{e(G['descripcion'])}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="{P}">
<link rel="icon" href="../favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="../apple-touch-icon.png">
<meta name="theme-color" content="{G['color']}">
<meta property="og:type" content="article"><meta property="og:locale" content="es_ES"><meta property="og:site_name" content="{N} 3D">
<meta property="og:url" content="{P}"><meta property="og:title" content="{e(G['titulo'])}"><meta property="og:description" content="{e(G['descripcion'])}">
<meta property="og:image" content="{OG}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<style>
*{{box-sizing:border-box}}body{{margin:0;background:#fbf8f3;color:#2b2320;font:18px/1.6 'Avenir Next','Segoe UI',system-ui,sans-serif}}
.c{{max-width:760px;margin:0 auto;padding:28px 20px 56px}}h1{{font-size:clamp(30px,6vw,44px);line-height:1.12;margin:18px 0 14px;text-wrap:balance}}h2{{font-size:25px;line-height:1.22;margin:44px 0 12px}}
a{{color:{G['color']}}}img{{display:block;width:100%;height:auto;border-radius:10px;background:#e8e0d4}}nav{{font-size:16px}}nav a{{display:inline-block;padding:10px 14px 10px 0}}
.ir,.cta{{display:inline-block;background:{G['color']};color:#fff;text-decoration:none;font-weight:600;border-radius:8px;padding:12px 20px}}.ir:focus-visible,.cta:focus-visible{{outline:3px solid #2b2320;outline-offset:3px}}
.oc{{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}}dt{{font-weight:700;margin-top:18px}}dd{{margin:4px 0 0}}footer{{margin-top:52px;border-top:1px solid #ddd2c3;padding-top:18px;font-size:16px}}li{{margin:8px 0}}
</style>
</head>
<body><div class="c">
<nav aria-label="Ruta"><a href="../">{N} 3D</a></nav>
<main>
<h1>Qué ver en {N}</h1>
<p>{e(G['entradilla'])}</p>
<p><a class="cta" href="../">Pasear por {N} en 3D</a></p>
{chr(10).join(bloque(i, l) for i, l in enumerate(G['lugares']))}
<section id="preguntas"><h2>Preguntas frecuentes</h2><dl>{''.join(f'<dt>{e(a)}</dt><dd>{e(b)}</dd>' for a, b in G['preguntas'])}</dl></section>
</main>
<footer>
<h2>Otros pueblos en 3D</h2><ul>{''.join(f'<li><a href="{W}{s}/">{a}</a> ({b})</li>' for a, s, b in OTROS if s != G['clave'])}</ul>
<h2>Fuentes</h2><ul>{''.join(f'<li><a href="{e(b)}">{e(a)}</a></li>' for a, b in G['fuentes'])}</ul>
<p>Las imágenes son capturas del paseo en 3D, no fotografías. Datos del modelo: Catastro, Instituto Geográfico Nacional y OpenStreetMap.</p>
</footer>
</div><script src="../c.js" defer></script></body></html>
'''
open(D + '/index.html', 'w').write(pag)
im = ''.join(f"<image:image><image:loc>{P}{l['id']}.webp</image:loc></image:image>" for l in G['lugares'] if foto(l))
open(R + '/public/sitemap.xml', 'w').write(f'''<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
<url><loc>{U}</loc><lastmod>{hoy}</lastmod><image:image><image:loc>{OG}</image:loc></image:image></url>
<url><loc>{P}</loc><lastmod>{hoy}</lastmod>{im}</url>
</urlset>
''')
print('guía', len(pag), 'bytes, imágenes', sum(map(foto, G['lugares'])), 'de', len(G['lugares']), '| título', len(G['titulo']), '| descripción', len(G['descripcion']))
