"""Dibuja el suelo de las calles del casco en piezas que encajan sin solaparse: escribe scripts/firmes.json (lo lee src/mundo/calles.ts).
Calle = franja alrededor de su eje, menos parcelas y casas (Catastro). Material y color: Street View (enero de 2025) y foto aérea del IGN.
Solo hace falta repetirlo si cambia un eje, una planta o una parcela: uv run --with shapely python scripts/firmes_dibujo.py"""
import json, math, os, re
from shapely import set_precision
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
d = json.load(open(R + '/public/data/pueblo.json')); O, K = d['origen'], d['metrosPorGrado']
pol = lambda p: Polygon([(p[i], p[i + 1]) for i in range(0, len(p), 2)]).buffer(0)
CAJA = Polygon([(-112, -272), (300, -272), (300, 300), (-112, 300)])
# Parcelas que en la foto aérea son calle abierta, aunque el Catastro las dibuje.
PUBLICAS = {'4095201'}
FUERA = {'4095201XL8649E_part1'}  # casa ya derribada: hay coches aparcados en su sitio
parc = []
for b in open(R + '/data/raw/catastro_parcelas.gml', encoding='latin-1').read().split('<cp:CadastralParcel ')[1:]:
    ref = re.search(r'nationalCadastralReference>(\w+)', b).group(1)
    if ref[:7] in PUBLICAS or (ref.startswith('50140A') and ref[9:11] == '09'): continue
    for q in re.findall(r'<gml:exterior>.*?<gml:posList[^>]*>([^<]+)', b, re.S):
        w = list(map(float, q.split())); P = Polygon([((w[i + 1] - O['lon']) * K['lon'], -(w[i] - O['lat']) * K['lat']) for i in range(0, len(w), 2)]).buffer(0)
        if P.intersects(CAJA): parc.append(P)
casas = unary_union([pol(e['p']) for e in d['edificios'] if e['id'] not in FUERA and pol(e['p']).intersects(CAJA)])
plazas = unary_union([pol(z['p']) for z in d['zonas'] if z['tipo'] == 'plaza' and z['id'] in (980694323, 980694324, 980694325, 980694326)])
muros = unary_union([unary_union(parc), casas])
tapias = unary_union([LineString([(t[k], t[k + 1]) for k in range(0, len(t), 2)]) for t in d['tapias']])
tapa = unary_union([p.buffer(-.1, join_style=2) for p in parc] + [casas.buffer(-.12, join_style=2)])
libre = CAJA.difference(tapa).difference(plazas)
A, H, T, L = 'asfalto', 'hormigon', 'tierra', 'adoquin'
cC = '#948b80'
# (nombre o número, material, color, metros de más a cada lado del eje, acera)
#   acera: (ancho, alto, material, color)
rojo, liso = '#a88478', '#b9b1a4'
TIPOS = [
    (r'Goya|Travesía|Labordeta', (A, '#8d867c', 3.5, None)),
    (r'^(980661170|202190194)$', None), (r'Calle Carretera$|Avenida de la Virgen', (A, cC, .3, (1.5, .12, H, liso))),
    (r'Gregorio Artal', (H, '#cbc7be', 4, (.95, .09, L, rojo))), (r'Avenida de Aragón', (H, '#cbc7be', 3.5, (.95, .08, L, rojo))),
    (r'Fueros de Aragón$', (H, '#bfb9ad', 3.5, (.95, .07, L, rojo))), (r'Constituci', (A, '#6f6b66', 3.5, (.7, .09, L, '#b08d80'))),
    (r'Mínguez', (H, '#aa9e8e', 3.5, (.95, 0, L, '#b39a8c'))), (r'Huerta', (H, '#aa9e8e', 3.5, (.95, 0, H, '#b3a692'))),
    (r'La Muela', (H, '#b3a792', 3.5, (.95, 0, L, '#b39a8c'))), (r'Frontón|Carretería|Eras', (H, '#cbc7be', 3.5, (.95, 0, L, '#b39a8c'))),
    (r'Lorca', (H, '#d3cdc1', 3.5, None)), (r'Plaza de España', (H, '#a99a83', 3.5, None)),
]
GRIS, CLARO = '#8a857c', '#c9c2b5'
pieza, SAL = [], []
def estilo(c):
    n = c.get('nombre') or ''
    if 'Ronda' in n: return (A, GRIS, 1.2, None) if c['id'] == 980661170 else (H, CLARO, 1.6, None)
    if n == 'Calle Fueros de Aragón' and c.get('firme') == 'asphalt': return (A, GRIS, 1, None)
    if n == 'Calle Eras' and c.get('firme') == 'tierra': return (T, '#b3a07e', 2, None)
    if n == 'Calle Señorío de Lazán' and c.get('firme') == 'tierra': return (T, '#b3a07e', 2, None)
    for r, e in TIPOS:
        if e and re.search(r, n): return e
    if c['tipo'] == 'residential': return (H, '#cbc7be', 3, None)
    if c['tipo'] == 'service': return (H, '#a39985', 2, None)
MANCHAS = [  # suelos abiertos leídos en la foto aérea
    ('explanada norte de la Ronda', A, GRIS, [(-11, -206), (-4, -205), (1, -193), (4, -186), (1, -181), (-9, -177), (-19, -168), (-26, -172), (-21, -188)]),
    ('explanada de la Ronda con Carretería', H, CLARO, [(-72, 57), (-66, 54), (-58, 58), (-48, 71), (-38, 82), (-38, 97), (-47, 97), (-60, 82), (-70, 70)]),
    ('plazuela de Artal', H, '#cbc7be', [(185, -56), (196, -70), (207, -88), (209, -103), (214, -104), (212, -90), (222, -82), (229, -90), (233, -92), (218, -78), (203, -64), (192, -53)]),
    ('Artal con la carretera', H, '#cbc7be', [(264, -190), (267, -197), (274, -209), (277, -212), (276.5, -206), (275, -199), (274.5, -190)]),
    ('Travesía con Goya', A, '#8d867c', [(38, -160), (45, -186), (52, -178), (58, -160), (48, -158)]),
    ('boca de la carretera con la Virgen', A, cC, [(207, 128), (212, 119), (219, 122), (221, 134), (217, 140), (210, 138)]),
]
CARR = [c for c in d['calles'] if c.get('nombre') in ('Calle Carretera', 'Avenida de la Virgen')]
linea = lambda c: LineString([(c['p'][k], c['p'][k + 2]) for k in range(0, len(c['p']), 3)])
SUR = Polygon([(40, -88), (66.5, -88), (66.5, -84), (90, -84), (90, -30), (40, -30)])  # Goya pasa de asfalto a hormigón al llegar a San Atanasio
# Lo que en la foto aérea no es calle: la isleta de tierra entre Goya y Fueros
ISLETAS = [Polygon([(51.5, -57), (54.2, -59.2), (56.3, -58.6), (56.9, -55.5), (58.8, -50.7), (63.8, -45.3), (57.4, -50.2)]),
    Polygon([(220, 106.5), (226, 106.5), (226, 124), (221.4, 125), (220, 122)])]  # y el jardín de la esquina de Carretera con Aragón
# Solares cerrados con malla o muro (La Muela 13 y Tradiciones con Frontón): dentro hay tierra y hierba, no calle.
SOLARES = [Polygon([(-43.2, -29.8), (-40.3, -35.9), (-38.1, -40.9), (-49, -44.5), (-54, -34)]), Polygon([(11.6, 36.4), (7.5, 37.4), (6.3, 38.1), (8.9, 46.2), (13.5, 45.5)])]
libre = libre.difference(unary_union(ISLETAS[1:] + SOLARES))
# Carretera, 213,111: la acera acaba afilándose contra la pared, como en la foto aérea, y enfrente no hay ninguna.
# En Virgen 11 la acera va por fuera de la verja: entre la verja y la casa es patio.
SIN_ACERA = unary_union([Polygon([(212.27, 240.84), (215.2, 229.6), (221, 231), (218, 242.5)]), Polygon([(217, 102.8), (213.9, 110.3), (213, 114.5), (216, 114.5)]), Polygon([(217.5, 106.5), (221, 106.5), (221, 113), (217.5, 113)])])
hecho, capas = Polygon(), {}
def partes(g): return [q for q in (g.geoms if hasattr(g, 'geoms') else [g]) if q.geom_type == 'Polygon' and not q.is_empty]
def pon(g, e, eje=None):
    global hecho
    g = g.intersection(libre).difference(hecho)
    if eje is not None: g = unary_union([q for q in partes(g) if q.distance(eje) < .05 or q.distance(hecho) < .05])
    if g.is_empty: return
    if e[1] == '#8d867c' and g.intersects(SUR):
        s = g.intersection(SUR); g = g.difference(SUR); q = (H, '#cbc7be', None); capas[q] = capas.get(q, Polygon()).union(s); hecho = hecho.union(s)
    k = e[:2] + (e[3],); capas[k] = capas.get(k, Polygon()).union(g); hecho = hecho.union(g)
calles = [c for c in d['calles'] if c['tipo'] in ('residential', 'service', 'tertiary') and estilo(c) and linea(c).intersects(CAJA) and (c['tipo'] != 'tertiary' or c in CARR)]
orden = lambda c: (0 if c in CARR else 1 if re.search('Constituci|Ronda|Goya|Travesía', c.get('nombre') or '') else 2 if c.get('nombre') else 3, -c['ancho'])
k = (T, '#8f8562', None); capas[k] = ISLETAS[0]; hecho = ISLETAS[0]
# Artal 47: la calzada acaba en el murete, a 5,2 m del eje (lindero del Catastro y foto aérea); detrás, el hormigón claro de la entrada.
k = (H, '#cbc7be', None); capas[k] = Polygon([(277, -211), (281.9, -219.1), (280, -220.1), (275.1, -211.7)]).intersection(libre); hecho = hecho.union(capas[k])
for _, m, col, p in [q for q in MANCHAS if q[1] == A]: pon(Polygon(p).buffer(0), (m, col, 0, None))
for c in sorted(calles, key=orden):  # primero el centro de cada calle; luego, lo que queda hasta la pared
    e = estilo(c); pon(linea(c).buffer(c['ancho'] / 2, cap_style=1 if c['tipo'] != 'service' else 2), e, linea(c))
LORCA = LineString([(116.5, -191.4), (121, -201), (131, -222), (140, -240), (149, -247)]); pon(LORCA.buffer(5.5, cap_style=2), estilo({'nombre': 'Lorca', 'id': 0, 'tipo': 'residential'}), LORCA)
for _, m, col, p in [q for q in MANCHAS if q[1] != A]: pon(Polygon(p).buffer(0), (m, col, 0, None))
for c in sorted(calles, key=orden):
    e = estilo(c); pon(linea(c).buffer(c['ancho'] / 2 + e[2], cap_style=2), e, linea(c))
# Huecos y retranqueos de menos de 1,3 m entre el firme y la pared: el firme de al lado llega hasta ella.
for k in list(capas):
    g = capas[k]; tira = g.buffer(1.3, join_style=2).intersection(unary_union([g, muros]).buffer(.8, join_style=2).buffer(-.8, join_style=2)).intersection(libre).difference(hecho)
    tira = unary_union([q for q in partes(tira) if q.area > .1 and q.distance(g) < .02]); capas[k] = g.union(tira); hecho = hecho.union(tira)
for q in partes(hecho):
    for r in q.interiors:
        h = Polygon(r).intersection(libre).difference(hecho)
        if not h.is_empty and h.area < 60:
            k = max(capas, key=lambda k: capas[k].buffer(.1).intersection(h.buffer(.1)).area); capas[k] = capas[k].union(h); hecho = hecho.union(h)
# Retranqueos: el paño de parcela abierto entre la calle y la casa (hasta 3,4 m, sin tapia en el lindero) lleva el mismo suelo que la calle.
dentro_casa = casas.buffer(-.12, join_style=2)
fondo = hecho.union(casas).buffer(1.7, join_style=2).buffer(-1.7, join_style=2).difference(hecho).difference(dentro_casa).difference(plazas).difference(tapias.buffer(.25)).difference(unary_union(ISLETAS + SOLARES))
for q in partes(fondo.buffer(-.1).buffer(.1)):
    if q.area > 45 or q.area < .3 or q.distance(casas) > .2 or q.boundary.intersection(hecho.buffer(.15)).length < 1: continue
    k = max(capas, key=lambda k: capas[k].intersection(q.buffer(.3)).area); n = q.buffer(.12).difference(hecho).difference(dentro_casa); capas[k] = capas[k].union(n); hecho = hecho.union(n)
# Aceras y franjas: una sola pieza corrida pegada a las casas, con sus esquinas; nunca dejan menos de 3 m de paso.
sal = []
def saca(g, mat, color, alto=0, minimo=1.2):
    for q in partes(set_precision(g.buffer(0), .01)):
        if q.area < minimo: continue
        s = q.simplify(.03)
        for s in partes(s): sal.append({'mat': mat, 'color': color, **({'alto': alto} if alto else {}), 'p': [round(v, 2) for x in s.exterior.coords[:-1] for v in x], 'h': [[round(v, 2) for x in i.coords[:-1] for v in x] for i in s.interiors if Polygon(i).area > .05]})
def abre(g, r): return g.buffer(-r, join_style=2).buffer(r, join_style=2, mitre_limit=2)
usado = Polygon()
for (mat, color, ac), g in capas.items():
    g = g.buffer(.02).buffer(-.02).difference(usado)
    if ac:
        ancho, alto, ma, ca = ac
        junto = casas.buffer(ancho, join_style=2, mitre_limit=2)
        paso = abre(hecho.difference(junto), 1.45 if alto else .5).buffer(ancho + .25)
        banda = g.intersection(junto).intersection(paso)
        # Sin puntas: la franja mide al menos 35 cm y 2,5 m de largo, y no dobla hacia los huecos entre casas.
        banda = abre(banda, .17).intersection(g); flecos = g.difference(banda).difference(abre(g.difference(banda), .3)).intersection(junto); banda = unary_union([banda] + [q for q in partes(flecos) if q.distance(banda) < .02 and q.area < 1.5]).buffer(.01).buffer(-.01).intersection(g); banda = unary_union([q for q in partes(banda) if q.area > ancho * 2.5])
        if alto: banda = banda.difference(SIN_ACERA)
        if not banda.is_empty:
            resto = g.difference(banda)
            if alto:
                calzada = abre(hecho.difference(banda), .25); bord = banda.intersection(calzada.buffer(.13, join_style=2)); saca(banda.difference(bord), ma, ca, alto, .3); saca(bord, H, '#b9b3a7', alto + .005, .05)
            else: saca(banda, ma, ca)
            g = resto
    saca(g, mat, color, 0, .3)
    usado = usado.union(g)
json.dump({'n': 'Lo escribe scripts/firmes_dibujo.py', 'firmes': sal}, open(R + '/scripts/firmes.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(sal), 'piezas,', sum(len(q['p']) // 2 for q in sal), 'vértices,', round(sum(pol(q['p']).area for q in sal)), 'm2')
