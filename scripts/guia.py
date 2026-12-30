"""Página «Qué ver en…» y mapa del sitio, a partir de scripts/guia.json. Texto propio con fuentes citadas al pie.
Las imágenes (public/<carpeta>/<id>.webp, 1200 x 675, y portada.webp) son capturas del propio paseo.
El plano sale de public/data/pueblo.json (Catastro y OpenStreetMap). El mismo archivo sirve para los cuatro pueblos."""
import json, os, re, html, hashlib, datetime, math
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
G = json.load(open(R + '/scripts/guia.json')); e = html.escape
W = 'https://alvaroalonsoorigen-eng.github.io/'; U = W + G['clave'] + '/'; P = U + G['carpeta'] + '/'; D = R + '/public/' + G['carpeta']
# La huella de la imagen va en su dirección: al cambiar la foto cambia la dirección, y WhatsApp y las redes no enseñan la guardada.
huella = lambda f: hashlib.md5(open(f, 'rb').read()).hexdigest()[:8]
OG = U + 'og.jpg?v=' + huella(R + '/public/og.jpg')
_i = open(R + '/index.html', encoding='utf-8').read(); _n = re.sub(r'og\.jpg(\?v=\w+)?(?=")', OG.rsplit('/', 1)[1], _i)
if _n != _i: open(R + '/index.html', 'w', encoding='utf-8').write(_n)
os.makedirs(D, exist_ok=True); hoy = datetime.date.today().isoformat(); N = G['nombre']
OTROS = [('Letux', 'letux-3d', 'Zaragoza'), ('Huerta de Arriba', 'huerta-de-arriba-3d', 'Burgos'), ('Moyuela', 'moyuela-3d', 'Zaragoza'), ('Almazul', 'almazul-3d', 'Soria'), ('Palo', 'palo-3d', 'Huesca'), ('Polaciones', 'polaciones-3d', 'Cantabria'), ('Villanueva de Oscos', 'villanueva-de-oscos-3d', 'Asturias')]
OBRA = {'palo-3d', 'polaciones-3d', 'villanueva-de-oscos-3d'}  # pueblos en construcción
obra = lambda s: ' (en construcción)' if s in OBRA else ''
foto = lambda l: os.path.exists(f"{D}/{l['id']}.webp")
src = lambda i: f"{i}.webp?v={huella(f'{D}/{i}.webp')}"
sitios = [l for l in G['lugares'] if l['pos']]; resto = [l for l in G['lugares'] if not l['pos']]
def texto(t):  # los teléfonos se pueden pulsar
    return re.sub(r'\b9\d\d(?: \d\d){3}\b|\b9\d\d \d{3} \d{3}\b', lambda m: f'<a class="tel" href="tel:+34{m[0].replace(" ", "")}">{m[0]}</a>', e(t))

# ---- Plano: cada número va en el edificio que se ve desde el punto de vista del paseo, o unos metros por delante en calles y plazas.
M = json.load(open(R + '/public/data/pueblo.json'))
def corte(o, d, p):
    mejor = None
    for i in range(0, len(p), 2):
        ax, az = p[i], p[i + 1]; bx, bz = p[(i + 2) % len(p)], p[(i + 3) % len(p)]
        ex, ez = bx - ax, bz - az; den = d[0] * ez - d[1] * ex
        if abs(den) < 1e-9: continue
        t = ((ax - o[0]) * ez - (az - o[1]) * ex) / den; u = ((ax - o[0]) * d[1] - (az - o[1]) * d[0]) / den
        if t > 1 and 0 <= u <= 1 and (mejor is None or t < mejor): mejor = t
    return mejor
EDIF = ('Church', 'CityHall', 'LandmarksOrHistoricalBuildings')
for n, l in enumerate(sitios, 1):
    x, z = map(float, l['pos'].split('&')[0].split(',')[:2]); y = math.radians(float(re.search(r'yaw=(-?[\d.]+)', l['pos'])[1]))
    d = (-math.sin(y), -math.cos(y)); l['n'] = n; l['edif'] = None; t = None
    if l['tipo'] in EDIF:
        c = [(corte((x, z), d, b['p']), b) for b in M['edificios']]; c = [q for q in c if q[0] and q[0] < 90]
        if c: t, b = min(c, key=lambda q: q[0]); l['edif'] = b['p']
    t = t + 4 if t else 14
    l['x'], l['z'] = x + d[0] * t, z + d[1] * t
xs = [l['x'] for l in sitios]; zs = [l['z'] for l in sitios]; MA = max(70, .08 * max(max(xs) - min(xs), max(zs) - min(zs)))
V = [min(xs) - MA, min(zs) - MA, max(xs) - min(xs) + 2 * MA, max(zs) - min(zs) + 2 * MA]
FUERA = 420; dentro = lambda x, z: V[0] - FUERA < x < V[0] + V[2] + FUERA and V[1] - FUERA < z < V[1] + V[3] + FUERA
def camino(p, paso, cerrar):
    q = [(round(p[i]), round(p[i + paso - 1])) for i in range(0, len(p), paso)]; s = f'M{q[0][0]} {q[0][1]}'; a = q[0]
    for b in q[1:]:
        if b != a: s += f'l{b[0] - a[0]} {b[1] - a[1]}'; a = b
    return s + ('z' if cerrar else '')
casas = ''.join(camino(b['p'], 2, True) for b in M['edificios'] if dentro(b['p'][0], b['p'][1]))
def lineas(L):
    r = {}
    for c in L:
        a = round(min(max(c.get('ancho') or 4, 3), 9)); tr = []; p = c['p']
        for i in range(0, len(p), 3):
            if dentro(p[i], p[i + 2]): tr += p[i:i + 3]
            elif len(tr) > 3: r.setdefault(a, []).append(camino(tr, 3, False)); tr = []
            else: tr = []
        if len(tr) > 3: r.setdefault(a, []).append(camino(tr, 3, False))
    return ''.join(f'<path stroke-width="{a}" d="{"".join(v)}"/>' for a, v in sorted(r.items()))
# En la vista general los números cercanos se separan unos píxeles; al acercarse, vuelven a su sitio.
K = max(V[2] / 390, V[3] / 468); q = [[l['x'] / K, l['z'] / K] for l in sitios]; o = [list(a) for a in q]
for _ in range(400):
    for i in range(len(q)):
        for j in range(i):
            dx, dz = q[i][0] - q[j][0], q[i][1] - q[j][1]; h = math.hypot(dx, dz) or .01
            if h < 33: s = (33 - h) / 2 / h; dx = dx or .01; q[i][0] += dx * s; q[i][1] += dz * s; q[j][0] -= dx * s; q[j][1] -= dz * s
pines = ''.join(f'<a href="#{l["id"]}" data-n="{l["n"]}" data-x="{l["x"]:.0f}" data-z="{l["z"]:.0f}" aria-label="{l["n"]}, {e(l["corto"])}"><g style="transform:translate({l["x"]:.0f}px,{l["z"]:.0f}px) scale(var(--k)) translate({a[0] - b[0]:.0f}px,{a[1] - b[1]:.0f}px)"><circle class="toque" r="21"/><circle class="pin" r="14"/><text y="5">{l["n"]}</text></g></a>' for l, a, b in zip(sitios, q, o))
marcas = ''.join(f'<path data-n="{l["n"]}" d="{camino(l["edif"], 2, True)}"/>' for l in sitios if l['edif'])
plano = f'''<svg id="mapa" viewBox="{' '.join(f'{v:.0f}' for v in V)}" style="--k:{K:.3f}" role="group" aria-label="Plano de {N} con los lugares numerados">
<g class="agua">{lineas([c for c in M['cauces']])}</g><g class="calles">{lineas(M['calles'])}</g><path class="casas" d="{casas}"/><g class="marcas">{marcas}</g><g class="pines">{pines}</g></svg>'''

# ---- Fichas: las de texto corto van de dos en dos; si queda una suelta, ocupa el ancho entero.
corta = [sum(map(len, l['t'])) < 215 for l in sitios]; i = 0
while i < len(sitios):
    if not corta[i]: i += 1; continue
    j = i
    while j < len(sitios) and corta[j]: j += 1
    if (j - i) % 2: corta[i] = False
    i = j
def ficha(i, l):
    ir = f'../?pos={e(l["pos"])}&amp;go=1'
    img = f'<img src="{src(l["id"])}" width="1200" height="675" alt="{e(l["alt"])}"{"" if i == 0 else " loading=lazy"} decoding="async">'
    return f'''<article id="{l["id"]}" data-n="{l["n"]}"{' class="corta"' if corta[i] else ''}><a class="foto" href="{ir}">{img}<span class="ir">Verlo en 3D<span class="oc">: {e(l["h"])}</span></span></a>
<h3><span class="num">{l["n"]}</span>{e(l["h"])}</h3>{"".join(f"<p>{texto(t)}</p>" for t in l["t"])}</article>'''
telas = lambda t: '' if not t else f'<div class="telas" id="{t["id"]}"><div class="par{" una" if len(t["figuras"])==1 else ""}">' + ''.join(f'<figure><img src="{src(a)}" width="900" height="675" alt="{e(b)}" loading="lazy" decoding="async"><figcaption><b>{e(c)}</b>{e(d)}</figcaption></figure>' for a, b, c, d in t['figuras']) + f'</div><div class="cab"><h2>{e(t["h"])}</h2>' + ''.join(f'<p>{texto(x)}</p>' for x in t['t']) + '</div></div>'
banda = next((l for l in resto if l.get('figuras')), None); resto = [l for l in resto if l is not banda]
sellos = '' if not banda else f'''<section id="{banda["id"]}" class="sellos"><div class="ancho"><div class="cab"><h2>{e(banda["h"])}</h2><p>{texto(banda["t"][0])}</p></div>
<div class="par{" cuatro" if len(banda["figuras"])>2 else ""}">{"".join(f'<figure><img src="{src(a)}" width="900" height="{h}" alt="{e(b)}" loading="lazy" decoding="async"><figcaption><b>{e(c)}</b>{e(d)}</figcaption></figure>' for a, h, b, c, d in banda["figuras"])}</div>
<div class="notas">{"".join(f"<div><h3>{e(a)}</h3><p>{texto(b)}</p></div>" for a, b in banda["notas"])}</div>{telas(banda.get("telas"))}</div></section>
'''
mas = ''.join(f'<section id="{l["id"]}"><h3>{e(l["h"])}</h3>{"".join(f"<p>{texto(t)}</p>" for t in l["t"])}</section>' for l in resto)
presenta = G['entradilla'].split(' Estos son')[0]
ld = {'@context': 'https://schema.org', '@graph': [
    {'@type': 'WebPage', '@id': P, 'url': P, 'name': G['titulo'], 'description': G['descripcion'], 'inLanguage': 'es', 'dateModified': hoy, 'primaryImageOfPage': OG, 'about': {'@id': U + '#pueblo'}},
    {'@type': ['Place', 'TouristDestination'], '@id': U + '#pueblo', 'name': N, 'geo': {'@type': 'GeoCoordinates', 'latitude': G['geo'][0], 'longitude': G['geo'][1]},
     'address': {'@type': 'PostalAddress', 'addressLocality': N, 'addressRegion': G['region'], 'addressCountry': 'ES'}, 'sameAs': G['mismo'],
     'includesAttraction': [{'@type': l['tipo'], 'name': l['h'], 'url': P + '#' + l['id'], **({'image': f"{P}{l['id']}.webp"} if foto(l) else {})} for l in G['lugares'] if l['tipo']]},
    {'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': N + ' 3D', 'item': U}, {'@type': 'ListItem', 'position': 2, 'name': 'Qué ver en ' + N, 'item': P}]}]}
if G.get('autor'): ld['@graph'][0]['author'] = G['autor']
if G.get('proyecto'):  # sección que explica el paseo; las preguntas también van como datos para buscadores y asistentes
    ld['@graph'][0]['mainEntity'] = {'@id': P + '#faq'}
    ld['@graph'].append({'@type': 'FAQPage', '@id': P + '#faq', 'inLanguage': 'es', 'mainEntity': [{'@type': 'Question', 'name': a, 'acceptedAnswer': {'@type': 'Answer', 'text': b}} for a, b in G['preguntas']]})
pr = G.get('proyecto')
MESES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split()
HOY = (lambda d: f'{d.day} de {MESES[d.month - 1]} de {d.year}')(datetime.date.today())
fi = dict(pr['ficha']) if pr else {}
proyecto = f'''<section id="{pr['id']}" class="proyecto ancho"><h2>{e(pr['h'])}</h2><div class="dos"><div>{''.join(f'<p>{e(t)}</p>' for t in pr['t'])}<a class="boton" href="../">Entrar en {N} en 3D</a></div><div class="ficha"><p class="act">Última actualización<time datetime="{hoy}">{HOY}</time><span>Publicado el {e(fi['Publicado'])}{'. ' + e(fi['Estado']) if fi.get('Estado') else ''}</span></p><dl>{''.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a, b in (('Precio', e(fi['Precio'])), ('Funciona en', e(fi['Funciona en'])), ('Autor', '<a href="https://www.linkedin.com/in/alvaroalonso227" target="_blank" rel="noopener author">Álvaro Alonso Candial</a>, con la ayuda de la inteligencia artificial'), ('Datos', e(fi['Datos']))))}</dl></div></div></section>
''' if pr else ''
# Colores ya mezclados: los navegadores antiguos no entienden color-mix().
mezcla = lambda b, t: '#' + ''.join(f'{round(int(G["color"][i:i + 2], 16) * (1 - t) + b * t):02x}' for i in (1, 3, 5))
CSS = '''
@font-face{font-family:Sansita;src:url(sansita.woff2) format('woff2');font-weight:700;font-display:swap}
:root{--c:COLOR;--tinta:#2b2320;--suave:#665b54;--raya:#e4e1da;--plano:#e9ece4;--alto:0px}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:#fff;color:var(--tinta);font:18px/1.6 'Avenir Next','Segoe UI',system-ui,Roboto,sans-serif}
h1,h2,h3{font-family:Sansita,'Avenir Next',system-ui,sans-serif;font-weight:700;line-height:1.12;margin:0;text-wrap:balance}
h2{font-size:32px;font-size:clamp(30px,4vw,42px)}h3{font-size:26px}p{margin:12px 0 0;max-width:62ch}a{color:var(--c)}img{display:block;width:100%;height:auto}
:focus-visible{outline:3px solid var(--tinta);outline-offset:3px;border-radius:4px}
.oc{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.ancho{max-width:1280px;margin:0 auto;padding:0 20px}
.boton{display:inline-flex;align-items:center;min-height:52px;padding:0 26px;border-radius:8px;background:var(--c);color:#fff;font-weight:600;text-decoration:none}
.boton:hover{background:COSCURO}
.portada{position:relative}.portada picture img{height:46vh;min-height:260px;max-height:420px;object-fit:cover;background:var(--plano)}
.panel{position:relative;background:#fff;border-top:6px solid var(--c);margin:-64px 12px 0;padding:22px 20px 8px;border-radius:0 0 12px 12px}
.panel .escudo{width:auto;height:64px;margin-bottom:12px}.panel h1{font-size:40px;font-size:clamp(38px,5.4vw,60px);line-height:1}
.lugar{color:var(--suave);margin-top:8px}.panel .boton{margin-top:20px}
.datos{display:grid;grid-template-columns:1fr 1fr;gap:18px 20px;padding-top:28px;padding-bottom:36px}
.datos dt{color:var(--suave);font-size:16px}.datos dd{margin:0;font:700 23px/1.2 Sansita,'Avenir Next',sans-serif}
.tira{position:sticky;top:0;z-index:5;background:#fff;border-bottom:1px solid var(--raya);display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;padding:0 12px;overscroll-behavior-x:contain}
.tira::-webkit-scrollbar{display:none}.tira a{flex:none;display:flex;align-items:center;min-height:50px;padding:0 11px;color:var(--tinta);font-size:16px;text-decoration:none;border-bottom:4px solid transparent}
.tira a[aria-current]{border-color:var(--c);color:var(--c);font-weight:600}
.guia{--alto:50px}.plano{background:var(--plano);scroll-margin-top:51px;position:relative}
#mapa{display:block;width:100%;height:68vh;height:min(120vw,68vh);min-height:380px;overflow:hidden}
#mapa path{vector-effect:none}.calles,.agua{fill:none;stroke-linecap:round;stroke-linejoin:round}.calles{stroke:#fff}.agua{stroke:#a9cbd8}
.casas{fill:#c9c5ba}.marcas path{fill:CCLARO;transition:fill .25s}.marcas path.on{fill:var(--c)}
.pines a{text-decoration:none;outline:none}.toque{fill:transparent}.pin{fill:#fff;stroke:var(--c);stroke-width:2.5;transition:fill .2s}
.pines text{font:700 15px 'Avenir Next','Segoe UI',system-ui,sans-serif;text-anchor:middle;fill:var(--c)}
.pines a:hover .pin{fill:#f4e3df}.pines a:focus-visible .pin{fill:#f4e3df}.pines a.on .pin{fill:var(--c);stroke:#fff}.pines a.on text{fill:#fff}.pines a:focus-visible .pin{stroke:var(--tinta);stroke-width:4}
.pie{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 16px;font-size:15px;color:var(--suave);background:#fff}
.pie button{display:none}
.lista{padding-top:40px}.lista>h2+p{color:var(--suave)}
article{scroll-margin-top:66px;margin-top:44px}.foto{position:relative;display:block;border-radius:10px;overflow:hidden;background:var(--plano)}
.ir{position:absolute;left:12px;bottom:12px;display:flex;align-items:center;min-height:46px;padding:0 18px;border-radius:7px;background:#fff;color:var(--c);font-weight:600;font-size:17px}
.foto:hover .ir{background:var(--c);color:#fff}
article h3{margin-top:18px;padding-left:44px;position:relative}.num{position:absolute;left:0;top:-1px;width:32px;height:32px;border-radius:50%;background:var(--c);color:#fff;font:700 16px/32px 'Avenir Next','Segoe UI',system-ui,sans-serif;text-align:center}
.mas{background:#f4f6f1;padding:60px 0 64px}.mas .rejilla{margin-top:32px}.mas section{scroll-margin-top:66px;break-inside:avoid;padding-bottom:36px}.mas h3{font-size:24px}
.sellos{padding:60px 0 64px;scroll-margin-top:51px}.sellos .par{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:32px}.sellos figure{margin:0;text-align:center}.sellos figure img{max-width:330px;margin:0 auto;aspect-ratio:900/1016;object-fit:contain}
.sellos figcaption{margin-top:16px;color:var(--suave);font-size:16px;line-height:1.4}.sellos figcaption b{display:block;color:var(--tinta);font-size:18px}.sellos .notas{display:grid;gap:28px;margin-top:40px}.sellos h3{font-size:22px}.sellos .notas p{margin-top:8px;font-size:17px}
.sellos .cuatro{row-gap:32px}@media(min-width:880px){.sellos .cuatro figure img{max-width:250px}.sellos .cuatro{row-gap:36px}}
.telas{margin-top:56px;padding-top:44px;border-top:1px solid var(--raya);scroll-margin-top:51px;display:flex;flex-direction:column-reverse}.telas .par.una{grid-template-columns:1fr}.sellos .telas img{aspect-ratio:4/3;max-width:none;border-radius:3px}
@media(min-width:880px){.sellos{padding:88px 0}.telas{grid-column:1/-1;display:grid;grid-template-columns:7fr 5fr;column-gap:72px;align-items:center;margin-top:64px;padding-top:64px}.sellos .ancho{display:grid;grid-template-columns:5fr 7fr;column-gap:72px;align-items:center}.sellos .par{margin:0;gap:40px}.sellos .notas{grid-column:1/-1;grid-template-columns:repeat(3,1fr);gap:48px;margin-top:56px;padding-top:32px;border-top:1px solid var(--raya);align-items:start}}
.proyecto{padding-top:64px;scroll-margin-top:66px}.proyecto .boton{margin-top:24px}.ficha{margin-top:32px;padding:26px 24px 28px;background:#f4f6f1;border-radius:6px}.act{color:var(--suave);font-size:16px}.act time{display:block;margin:4px 0 6px;color:var(--tinta);font-family:Sansita,Georgia,serif;font-size:28px;font-weight:700;line-height:1.15}.act span{display:block}
.ficha a,.firma a{color:inherit;text-underline-offset:3px}.ficha dl{display:grid;grid-template-columns:1fr 1fr;gap:22px 20px;margin:24px 0 0}.ficha dt{color:var(--suave);font-size:15px}.ficha dd{margin:3px 0 0;font-size:16px;font-weight:600;line-height:1.35}@media(max-width:360px){.ficha dl{grid-template-columns:1fr;gap:16px}}
@media(min-width:880px){.proyecto{padding-top:88px}.proyecto .dos{display:grid;grid-template-columns:7fr 5fr;gap:64px;margin-top:8px}.ficha{margin-top:8px;padding:34px 36px 38px;align-self:start}.act time{font-size:34px}.ficha dl{gap:28px 32px;margin-top:30px}}
.dudas{padding-top:64px;padding-bottom:64px}details{border-bottom:1px solid var(--raya)}summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:20px;min-height:60px;padding:12px 0;font-weight:600;font-size:19px;line-height:1.35}
summary::-webkit-details-marker{display:none}summary::after{content:'';flex:none;margin-right:5px;width:11px;height:11px;border:solid var(--c);border-width:0 3px 3px 0;transform:translateY(-3px) rotate(45deg);transition:transform .2s}
details[open]>summary::after{transform:translateY(3px) rotate(225deg)}details p{margin:0 0 20px}
.pueblos{display:grid;gap:24px;margin-top:28px}.pueblos a{color:var(--tinta);text-decoration:none;display:block}.pueblos img{border-radius:10px;aspect-ratio:1200/630;object-fit:cover;background:var(--plano)}
.pueblos b{display:block;font:700 24px/1.2 Sansita,'Avenir Next',sans-serif;margin-top:12px}.pueblos span{color:var(--suave)}.pueblos a:hover b{color:var(--c);text-decoration:underline}
.autor{display:inline-flex;align-items:center;gap:12px;min-height:52px;margin:36px 0 4px;color:var(--tinta);font-weight:600;text-decoration:none}.autor svg{flex:none;width:26px;height:26px}.autor span{text-decoration:underline;text-underline-offset:3px}
footer{padding-top:56px;padding-bottom:56px}footer ul{margin:0 0 24px;padding-left:20px}footer li{margin:9px 0;overflow-wrap:anywhere}.nota{color:var(--suave);font-size:16px}.firma{margin-top:36px;font-size:18px;font-weight:600}
@media(max-width:639px){.panel .boton{display:flex;justify-content:center;padding:0 12px;font-size:17px}}
@media(min-width:640px){.datos{grid-template-columns:repeat(4,auto);justify-content:space-between}.pueblos{grid-template-columns:repeat(3,1fr)}.mas .rejilla{columns:2;column-gap:56px}
.lista .fichas{display:grid;grid-template-columns:1fr 1fr;column-gap:28px}article:not(.corta){grid-column:1/-1}.corta h3{font-size:23px}}
@media(min-width:880px){.portada{display:flex;align-items:flex-end;min-height:76vh;min-height:min(76vh,720px);padding:56px 20px 0;padding:56px 20px 0 max(20px,calc(50vw - 620px));background:var(--plano)}.portada picture img{position:absolute;top:0;left:0;height:100%;max-height:none;min-height:0}
.panel{width:480px;margin:0 0 -1px;padding:28px 32px 14px;border-radius:0}
.datos{padding-top:32px;padding-bottom:44px}.tira{display:none}.guia{display:grid;grid-template-columns:minmax(0,43fr) minmax(0,57fr);border-top:1px solid var(--raya)}
.plano{position:sticky;top:0;height:100vh;height:100dvh;display:flex;flex-direction:column}#mapa{flex:1;height:0;min-height:0}.pie button{display:block;font:inherit;font-weight:600;color:var(--c);background:none;border:0;padding:8px 0;cursor:pointer;text-decoration:underline}
.lista{padding:56px max(32px,calc(50vw - 640px)) 80px 32px}article{scroll-margin-top:40px;margin-top:64px}.fichas article:first-child{margin-top:36px}h3{font-size:30px}.mas{padding:80px 0 52px}.mas h3{font-size:26px}
.dudas{display:grid;grid-template-columns:4fr 7fr;gap:56px;padding-top:88px;padding-bottom:88px}}
@media(min-width:880px) and (max-width:1099px){.lista .fichas{display:block}.lista{padding-right:28px}}
@media(min-width:1100px){.lista{padding-left:48px}}
@media(prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}
'''.replace('COLOR', G['color']).replace('COSCURO', mezcla(0, .16)).replace('CCLARO', mezcla(255, .45))
JS = '''
(function(){var m=document.getElementById('mapa'),v0=m.getAttribute('viewBox').split(' ').map(Number),pc=matchMedia('(min-width:880px)'),q=matchMedia('(prefers-reduced-motion:reduce)'),
A=[].slice.call(document.querySelectorAll('article')),T=document.querySelector('.tira'),rot=document.getElementById('rot'),act=0,ver=null,raf=0,libre=false;
function caja(){return m.getBoundingClientRect()}
function pon(v){ver=v;m.setAttribute('viewBox',v.join(' '));var b=caja();m.style.setProperty('--k',Math.max(v[2]/b.width,v[3]/b.height))}
function encaja(v){var b=caja(),k=Math.max(v[2]/b.width,v[3]/b.height),w=b.width*k,h=b.height*k;return[v[0]+v[2]/2-w/2,v[1]+v[3]/2-h/2,w,h]}
function va(v){cancelAnimationFrame(raf);v=encaja(v);if(q.matches||!ver)return pon(v);var a=ver,t0=performance.now();(function f(t){var u=Math.min(1,Math.max(0,(t-t0)/650)),s=1-Math.pow(1-u,3);pon(a.map(function(x,i){return x+(v[i]-x)*s}));if(u<1)raf=requestAnimationFrame(f)})(t0)}
function todo(){va(v0)}
function marca(n){if(n===act)return;act=n;[].forEach.call(document.querySelectorAll('.pines a,.marcas path'),function(e){e.classList.toggle('on',+e.dataset.n===n)});
[].forEach.call(T.children,function(e){if(+e.dataset.n===n){e.setAttribute('aria-current','true');T.scrollTo({left:e.offsetLeft-(T.clientWidth-e.offsetWidth)/2,behavior:q.matches?'auto':'smooth'})}else e.removeAttribute('aria-current')});
if(!n)T.scrollTo({left:0});var p=m.querySelector('.pines a[data-n="'+n+'"]');rot.textContent=p?p.getAttribute('aria-label').replace(', ','. '):'Plano de NOMBRE';if(!pc.matches)return;if(!p)return todo();
var r=130;va([p.dataset.x-r,p.dataset.z-r,2*r,2*r])}
function mira(){var y=innerHeight*.42,n=0;A.forEach(function(a){if(a.getBoundingClientRect().top<y)n=+a.dataset.n});var u=A[A.length-1].getBoundingClientRect();if(!pc.matches&&u.bottom<60)n=0;
var c=A[n-1],d=A[n-2];if(pc.matches&&c&&d&&Math.abs(d.offsetTop-c.offsetTop)<4&&act!==n)n--;marca(n)}
var pend=0;addEventListener('scroll',function(){if(!pend)pend=requestAnimationFrame(function(){pend=0;mira()})},{passive:true});
A.forEach(function(a){function f(){if(pc.matches&&a.classList.contains('corta'))marca(+a.dataset.n)}a.addEventListener('mouseenter',f);a.addEventListener('focusin',f)});
document.getElementById('todo').addEventListener('click',todo);
addEventListener('resize',function(){ver=null;var n=act;act=-1;pon(encaja(v0));marca(n)});pon(encaja(v0));mira()})();
'''.replace('NOMBRE', N)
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
<link rel="preload" href="sansita.woff2" as="font" type="font/woff2" crossorigin>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<style>{CSS}</style>
</head>
<body>
<header class="portada"><picture><source media="(max-width:700px)" srcset="{src('portada-movil')}" width="960" height="840"><img src="{src('portada')}" width="2000" height="1000" alt="{N} visto desde el aire en el modelo 3D" fetchpriority="high"></picture>
<div class="panel"><img class="escudo" src="../escudo.webp" alt=""><h1>Qué ver en {N}</h1><p class="lugar">{e(G['comarca'])}</p><p>{e(presenta)}</p><a class="boton" href="../">Pasear por {N} en 3D</a></div></header>
<dl class="datos ancho">{''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>' for a, b in G['datos'])}</dl>
<main>
<div class="guia">
<nav class="tira" aria-label="Lugares"><a href="#plano">Plano</a>{''.join(f'<a href="#{l["id"]}" data-n="{l["n"]}">{e(l["corto"])}</a>' for l in sitios)}</nav>
<div class="plano" id="plano">{plano}<div class="pie"><span id="rot">Plano de {N}</span><button type="button" id="todo">Ver el plano entero</button></div></div>
<div class="lista ancho"><h2>Los lugares, uno a uno</h2><p>Pulsa un número del plano para ir a ese lugar. Con «Verlo en 3D» entras en el paseo y apareces delante.</p>
<div class="fichas">{chr(10).join(ficha(i, l) for i, l in enumerate(sitios))}</div></div>
</div>
{sellos}<div class="mas"><div class="ancho"><h2>Más sobre {N}</h2><div class="rejilla">{mas}</div></div></div>
{proyecto}<section id="preguntas" class="dudas ancho"><h2>Preguntas frecuentes</h2><div>{''.join(f'<details{" open" if i == 0 else ""}><summary>{e(a)}</summary><p>{texto(b)}</p></details>' for i, (a, b) in enumerate(G['preguntas']))}</div></section>
</main>
<footer class="ancho">
<h2>Otros pueblos en 3D</h2><div class="pueblos">{''.join(f'<a href="{W}{s}/que-ver-en-{s[:-3]}/"><img src="{W}{s}/og.jpg" width="1200" height="630" alt="" loading="lazy"><b>{a}{obra(s)}</b><span>{b}</span></a>' for a, s, b in OTROS if s != G['clave'])}</div>
<p>También puedes pasear por {', '.join(f'<a href="{W}{s}/">{a} en 3D</a>{obra(s)}' for a, s, b in OTROS if s != G['clave'])}. También puedes recorrer la <a href="https://alvaroalonsoorigen-eng.github.io/cincomarzada-3d/">Cincomarzada en 3D</a>, la Zaragoza de 1838 (en construcción).</p>
<details style="margin-top:48px"><summary>Fuentes de esta guía</summary><ul>{''.join(f'<li><a href="{e(b)}">{e(a)}</a></li>' for a, b in G['fuentes'])}</ul></details>
<p class="firma">Reconstrucción y creación de <a href="https://www.linkedin.com/in/alvaroalonso227" target="_blank" rel="noopener author">Álvaro Alonso Candial</a>, con la ayuda de la inteligencia artificial. Última actualización: {HOY}.</p>
<a class="autor" href="https://www.linkedin.com/in/alvaroalonso227" target="_blank" rel="noopener author"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect width="24" height="24" rx="4" fill="#0a66c2"/><path fill="#fff" d="M5 9.5h3V19H5zM6.5 5a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4M10 9.5h2.9v1.3c.5-.9 1.5-1.6 3-1.6 2.6 0 3.6 1.6 3.6 4.3V19h-3v-5c0-1.3-.4-2.2-1.6-2.2-1.3 0-1.900.9-1.9 2.3V19h-3z"/></svg><span>Descubre más proyectos de Álvaro Alonso Candial en LinkedIn</span></a>
<p class="nota">Las imágenes son capturas del paseo en 3D, no fotografías. Datos del modelo y del plano: Catastro, Instituto Geográfico Nacional y OpenStreetMap.</p>
</footer>
<script>{JS}</script><script src="../c.js" defer></script></body></html>
'''
open(D + '/index.html', 'w').write(pag)
im = ''.join(f"<image:image><image:loc>{P}{l['id']}.webp</image:loc></image:image>" for l in G['lugares'] if foto(l))
open(R + '/public/sitemap.xml', 'w').write(f'''<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
<url><loc>{U}</loc><lastmod>{hoy}</lastmod><image:image><image:loc>{OG}</image:loc></image:image></url>
<url><loc>{P}</loc><lastmod>{hoy}</lastmod>{im}</url>
</urlset>
''')
print(f"guía {len(pag.encode()) // 1024} KB, plano {len(plano) // 1024} KB, {len(sitios)} lugares, título {len(G['titulo'])}, descripción {len(G['descripcion'])}")
import sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True; import seo; seo.aplica(R, G, U, P)
