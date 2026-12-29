"""Portada para buscadores y asistentes de IA (index.html) y public/llms.txt, a partir de scripts/guia.json.
Lo llama scripts/guia.py. El mismo archivo sirve para todos los pueblos; los datos propios van en «seo» de guia.json."""
import json, os, re, datetime, html
def aplica(R, G, U, P):
    if not G.get('seo'): return
    Q = G['seo']; N = G['nombre']; hoy = datetime.date.today(); e = lambda t: html.escape(t, quote=True)
    MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split()
    largo = lambda d: f'{d.day} de {MES[d.month - 1]} de {d.year}'
    f = R + '/index.html'; s = open(f, encoding='utf-8').read(); t, d = Q['titulo'], Q['descripcion']
    def pon(patron, valor):
        nonlocal s
        s, n = re.subn(patron, lambda m: m[1] + e(valor) + m[2], s); assert n == 1, patron
    pon(r'(<title>)[^<]*(</title>)', t); pon(r'(<meta property="og:title" content=")[^"]*(")', t)
    pon(r'(<meta name="description" content=")[^"]*(")', d); pon(r'(<meta property="og:description" content=")[^"]*(")', d)
    pon(r'(<h1>)[^<]*(</h1>)', Q['h1'])
    if 'name="author"' not in s: s = s.replace('<meta name="robots"', f'<meta name="author" content="{e(G["autor"]["name"])}" />\n    <meta name="robots"', 1)
    m = re.search(r'<script type="application/ld\+json">(.*?)</script>', s, re.S); j = json.loads(m[1])
    a = next(x for x in j['@graph'] if x['@type'] == 'WebApplication')
    a.update({'description': d, 'alternateName': [f'{N} en 3D', f'Paseo virtual por {N}'], 'datePublished': Q['publicado'], 'dateModified': hoy.isoformat(), 'author': G['autor'],
              'keywords': f'{N} en 3D, paseo virtual por {N}, qué ver en {N}', 'isBasedOn': ['https://www.sedecatastro.gob.es/', 'https://www.ign.es/', 'https://www.openstreetmap.org/'], 'subjectOf': {'@id': P}})
    if Q.get('menciones'): a['citation'] = Q['menciones']
    j['@graph'] = [x for x in j['@graph'] if x['@type'] != 'WebSite'] + [{'@type': 'WebSite', '@id': U + '#web', 'url': U, 'name': N + ' 3D', 'alternateName': f'{N} en 3D', 'inLanguage': 'es'}]
    s = s[:m.start(1)] + json.dumps(j, ensure_ascii=False) + s[m.end(1):]
    open(f, 'w', encoding='utf-8').write(s)
    pub = datetime.date.fromisoformat(Q['publicado']); L = '\n'.join(f"- {l['h']}: {P}#{l['id']}" for l in G['lugares']); F = '\n\n'.join(f'### {a}\n{b}' for a, b in G['preguntas'])
    open(R + '/public/llms.txt', 'w', encoding='utf-8').write(f"""# {N} 3D ({N} en 3D)

> Paseo virtual gratuito en 3D por {N} ({G['comarca']}, España). Se recorre a pie o se ve desde el aire, en el navegador del móvil o del ordenador, sin instalar nada.

- Autor: {G['autor']['name']}. Proyecto personal, no oficial.
- Publicado: {largo(pub)}. Última revisión: {largo(hoy)}.
- Datos: Catastro, Instituto Geográfico Nacional y OpenStreetMap. Las fachadas son orientativas.

## Páginas
- [Paseo en 3D]({U}): entrada al pueblo
- [Qué ver en {N}]({P}): guía con plano, fichas, preguntas y fuentes

## Lugares
{L}

## Preguntas frecuentes
{F}
""")
