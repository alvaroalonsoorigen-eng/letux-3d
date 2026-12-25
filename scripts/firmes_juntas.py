"""Repasa scripts/firmes.json después de dibujarlo: quita las cintas sueltas entre linderos, lleva el firme hasta la pared o la tapia
cuando queda a menos de 1,6 m, funde los parches diminutos con el suelo de al lado y endereza los cantos de las aceras.
Se puede repetir sin que se acumule nada: uv run --with shapely python scripts/firmes_juntas.py"""
import json, os
from shapely import set_precision
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F = R + '/scripts/firmes.json'
d, fir = json.load(open(R + '/public/data/pueblo.json')), json.load(open(F))
par = lambda p: [(p[i], p[i + 1]) for i in range(0, len(p), 2)]
pol = lambda p, h=(): Polygon(par(p), [par(q) for q in h if len(q) >= 6]).buffer(0)
trozos = lambda g: [q for q in (g.geoms if hasattr(g, 'geoms') else [g]) if q.geom_type == 'Polygon' and not q.is_empty]
abre = lambda g, r: g.buffer(-r, join_style=2).buffer(r, join_style=2, mitre_limit=2)
cierra = lambda g, r: g.buffer(r, join_style=2, mitre_limit=2).buffer(-r, join_style=2, mitre_limit=2)
casas = unary_union([pol(e['p']) for e in d['edificios']]); tap = unary_union([LineString(par(t)) for t in d['tapias']])
# Lenguas de hormigón que quedaban en alto sin nada detrás.
QUITA = [Point(203.6, 288.2).buffer(1.6)]
# Remates a mano: la acera se corta recta donde acababa en pico, y el firme llega al portón o a la tapia donde quedaba un triángulo de tierra.
CORTA = [Polygon([(250.6, 5.8), (253.2, 6.25), (253.2, 4), (250.6, 4)]), Polygon([(255.9, -2.6), (256.7, -2.6), (256.7, -.6), (255.9, -.6)])]
LLENA = [('hormigon', Polygon([(140.2, -228.5), (141, -227.8), (146.3, -234.9), (145.9, -236.6), (144.2, -236.5)])),
         ('asfalto', Polygon([(-28, -159), (-26.32, -158.04), (-25.27, -158.9), (-24.57, -160.73), (-24.5, -161.8), (-23.3, -164.03), (-23.6, -166.6)])),
         ('tierra', Polygon([(154.6, 226.5), (160.1, 231.6), (154.6, 243.2), (151.5, 243.2), (154.6, 232)]))]
capas = {}
for f in fir['firmes']:
    k = (f['mat'], f['color'], f.get('alto', 0)); capas[k] = unary_union([capas.get(k, Polygon()), pol(f['p'], f['h'])])
alta = {k: g for k, g in capas.items() if k[2]}; baja = {k: g for k, g in capas.items() if not k[2]}
antes = unary_union(list(capas.values()))
for mat, g in LLENA:
    k = max((k for k in baja if k[0] == mat), key=lambda k: baja[k].intersection(g.buffer(.4)).area)
    baja[k] = unary_union([baja[k], g.difference(casas).difference(unary_union(list(alta.values())))])
for g in CORTA:
    k = max((k for k in baja if k[0] == 'hormigon'), key=lambda k: baja[k].intersection(g.buffer(.6)).area)
    baja[k] = unary_union([baja[k], unary_union([a.intersection(g) for a in alta.values()])]); alta = {j: a.difference(g) for j, a in alta.items()}
# 1. Cintas de menos de 0,8 m que no son acera ni franja: el terreno llega limpio hasta la pared.
todo = unary_union(list(baja.values()) + list(alta.values())).buffer(.06, join_style=2).buffer(-.06, join_style=2); ancho = abre(todo, .36).buffer(.06)
baja = {k: g.intersection(ancho).difference(unary_union(QUITA)) for k, g in baja.items()}
# Lo que se ha quedado suelto y pequeño, fuera.
piso = unary_union([q for q in trozos(unary_union(list(baja.values()) + list(alta.values())).buffer(.02)) if q.area > 8])
baja = {k: g.intersection(piso) for k, g in baja.items()}; alta = {k: unary_union([q for q in trozos(g.intersection(piso)) if q.area > .4 or k[1] == '#b9b3a7']) for k, g in alta.items()}
piso = unary_union(list(baja.values()) + list(alta.values())).buffer(.05, join_style=2).buffer(-.05, join_style=2)
# 2. Del firme a la pared o a la tapia, si el hueco es estrecho.
muro = unary_union([casas, tap.buffer(.12, cap_style=2)])
hueco = cierra(unary_union([piso, muro]), .8).difference(piso).difference(casas.buffer(-.12, join_style=2)).difference(tap.buffer(.02))
puestos = []
for q in trozos(hueco):
    if q.area < .02 or q.area > 40: continue
    roce = q.buffer(.04).intersection(piso).area / .04
    if roce < .4 or roce < .27 * q.length: continue
    k = max(baja, key=lambda k: baja[k].intersection(q.buffer(.25)).area)
    if baja[k].intersection(q.buffer(.25)).is_empty: continue
    baja[k] = unary_union([baja[k], q.buffer(.03)]); puestos.append(q)
usado = unary_union(list(alta.values()))
# 3. La franja de adoquín sigue delante de las tapias, sin cortarse entre casa y casa.
for k in [k for k in baja if k[0] == 'adoquin']:
    paso = cierra(baja[k], 3.2).difference(baja[k]).intersection(tap.buffer(.95, cap_style=2)).intersection(piso)
    paso = unary_union([q for q in trozos(abre(paso, .2)) if q.area > .8 and len([1 for w in trozos(baja[k]) if w.distance(q) < .3]) > 1])
    if not paso.is_empty: baja[k] = unary_union([baja[k], paso])
# 4. Parches de menos de 7 m2 rodeados de otro suelo: toman el suyo.
orden = sorted(baja, key=lambda k: k[0] != 'adoquin'); limpio = {}; hecho = usado
for k in orden:
    g = baja[k].difference(hecho); limpio[k] = g; hecho = unary_union([hecho, g])
for k in orden:
    if k[0] == 'adoquin': continue
    for q in trozos(limpio[k]):
        if q.area > 7: continue
        o = max((j for j in orden if j != k and j[0] != 'adoquin'), key=lambda j: limpio[j].intersection(q.buffer(.2)).area)
        if limpio[o].intersection(q.buffer(.2)).area < .15 * q.length * .2: continue
        limpio[k] = limpio[k].difference(q.buffer(.001)); limpio[o] = unary_union([limpio[o], q.buffer(.002)])
# 5. Remate al estilo de pie_firmes.py (Almazul): muescas y esquinas de campo redondeadas, e islas de tierra de menos de 6 m2 entre firme y pared, cerradas.
redondo = lambda g, r: g.buffer(r, join_style=1, quad_segs=3).buffer(-r, join_style=1, quad_segs=3)
VIAS = ('secondary', 'primary', 'tertiary', 'unclassified', 'residential', 'living_street', 'pedestrian', 'service')
cintas = unary_union([LineString([(c['p'][k], c['p'][k + 2]) for k in range(0, len(c['p']), 3)]).buffer((c.get('ancho') or 3) / 2, cap_style=2) for c in d['calles'] if len(c['p']) > 5 and c['tipo'] in VIAS and c.get('firme') != 'tierra'])
ruta = unary_union([LineString([(c['p'][k], c['p'][k + 2]) for k in range(0, len(c['p']), 3)]).buffer((c.get('ancho') or 3) / 2 + .3, cap_style=2) for c in d['calles'] if len(c['p']) > 5 and c['tipo'] in ('secondary', 'primary', 'tertiary')])
veda = unary_union([pol(e['p']) for e in d['edificios'] if e['id'][:7] in ('4195831', '4195826', '4195825')]).convex_hull.buffer(6)  # Mínguez 7, 17 y 19 con sus corrales: ahí no se toca nada
blando = unary_union([g for k, g in limpio.items() if k[0] == 'tierra']); solido = unary_union([casas, tap.buffer(.22, cap_style=2)])
duro = unary_union([g for k, g in limpio.items() if k[0] != 'tierra'] + list(alta.values())); todo = unary_union([duro, cintas.intersection(casas.buffer(40))])
recintos = unary_union([pol(p) for p in d.get('parcelas') or []] + [pol(h['p']) for h in d.get('huertos') or []] + [pol(z['p']) for z in d['zonas'] if z['tipo'] == 'plaza'])
nuevo = redondo(todo, 2.2).difference(solido).difference(todo).difference(ruta)
masa = unary_union([todo, nuevo, solido]).buffer(.03)
nuevo = unary_union([nuevo] + [Polygon(h).buffer(.05) for q in trozos(masa) for h in q.interiors if Polygon(h).area < 6 and Polygon(h).distance(todo) < 1.3])
nuevo = nuevo.difference(casas.buffer(-.1, join_style=2)).difference(todo).difference(unary_union([veda, blando]))
rell = 0
for q in trozos(nuevo):
    if q.area < .03 or q.area > 12 or q.intersection(recintos).area > .5 * q.area: continue
    k = max((k for k in limpio if k[0] in ('hormigon', 'asfalto')), key=lambda k: limpio[k].intersection(q.buffer(.05)).area)
    if limpio[k].intersection(q.buffer(.05)).area < .005: continue
    limpio[k] = unary_union([limpio[k], q.buffer(.015, join_style=2)]); rell += q.area
# Goya con Labordeta: el asfalto acababa en una lengua y un diente; la junta va recta de fachada a fachada.
for mat, g in (('asfalto', Polygon([(62, -91), (71.5, -91), (71.5, -88.3), (62, -88.3)])), ('hormigon', Polygon([(62, -88.3), (71.5, -88.3), (71.5, -83), (62, -83)]))):
    otro = 'hormigon' if mat == 'asfalto' else 'asfalto'; k = max((k for k in limpio if k[0] == mat), key=lambda k: limpio[k].intersection(g.buffer(1)).area)
    for j in [j for j in limpio if j[0] == otro]: limpio[k] = unary_union([limpio[k], limpio[j].intersection(g).buffer(.002)]); limpio[j] = limpio[j].difference(g)
# Las letras de seto de LETUX están en la tierra: en la aérea el asfalto empieza unos 2 m más al este de lo que se había dibujado.
fuera = Polygon([(20, -238), (34.6, -238), (36.4, -228), (37.1, -220), (38.1, -212), (39.2, -203), (39.4, -197), (20, -197)])
# Ribera de matas junto a la calle del río: el firme se comía la franja plantada que se ve en la aérea. Y una isla de tierra con matojos.
fuera = unary_union([fuera, Polygon([(-52.5, 85), (-47.5, 93.5), (-44, 99), (-41, 103), (-36, 111.5), (-31, 121), (-27.5, 128), (-31, 130), (-50, 118), (-60, 90)]),
                     Polygon([(61, 209.5), (65, 211.5), (69, 214.5), (72, 219.5), (73.5, 226), (71, 225.5), (66, 219), (62.5, 213.5)]).buffer(.6).buffer(-.6)])
for k in list(limpio): limpio[k] = limpio[k].difference(fuera)
# Dientes entre asfalto y hormigón: el escalón de menos de 2 m que dibujaba la foto pasa al suelo de al lado.
A = max((k for k in limpio if k[0] == 'asfalto'), key=lambda k: limpio[k].area); H = [k for k in limpio if k[0] == 'hormigon']
for origen, destino in ((H, [A]), ([A], H)):
    G = unary_union([limpio[k] for k in origen]); otro = unary_union([limpio[k] for k in destino]); base = unary_union([G, solido, veda])
    for q in trozos(G.difference(abre(base, .9).buffer(.01)).difference(veda)):
        if not .05 < q.area < 6 or otro.intersection(q.buffer(.05)).area < .03 * q.length * .5: continue
        k = max(destino, key=lambda k: limpio[k].intersection(q.buffer(.05)).area); limpio[k] = unary_union([limpio[k], q.buffer(.01, join_style=2)])
        for j in origen: limpio[j] = limpio[j].difference(q.buffer(.009, join_style=2))
libre = unary_union([casas, tap, cintas, veda, recintos, blando] + list(alta.values())).buffer(.3); firme = unary_union(list(limpio.values()))
pico = [q for q in trozos(firme.difference(firme.buffer(-1.2, join_style=1, quad_segs=3).buffer(1.2, join_style=1, quad_segs=3))) if .02 < q.area < .9 and not q.intersects(libre)]
if pico: limpio = {k: g.difference(unary_union(pico).buffer(.02)) for k, g in limpio.items()}
# 6. Aceras que faltaban, leídas en Street View (enero de 2025) y casadas con la aérea: Camino del Cementerio y Artal del 9 al 29.
hueco_arbol = lambda x, z, l, dx, dz: Polygon([(x + (a * dx - b * dz) * l, z + (a * dz + b * dx) * l) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
SUR1 = Polygon([(208.4, 288.9), (208.6, 287.9), (209.2, 287.1), (210.2, 286.4), (211.5, 286.4), (216.6, 289.1), (218.9, 290.2), (221.2, 291.6), (224.1, 293.1), (227, 294.5), (231, 296.4), (232.4, 297.1), (231.9, 298.9), (223.9, 297.1), (222.61, 296.57), (220.75, 295.41), (219.1, 293.9), (217.1, 293.04), (216.06, 292.33), (215.1, 291.7), (209.9, 289.4)])
SUR2 = Polygon([(237.2, 299), (244.2, 302.2), (249.4, 304.7), (262, 310.4), (261.2, 311.5), (253.2, 307.75), (249, 306), (245.8, 304.68), (245.1, 304.3), (237.6, 301.3)])
NOR1 = Polygon([(225.9, 287.1), (226.2, 287.8), (230.6, 290.4), (234.4, 292.4), (234.8, 291.6), (231.01, 289.7), (229.63, 288.8), (228.17, 288.1)])
NOR2 = Polygon([(242.6, 293.6), (242.1, 295.4), (244.3, 296.3), (249.7, 298.6), (262, 303.9), (262, 303.1), (244.5, 294.3)])
CALZADA = Polygon([(236, 297), (232.4, 297.1), (237.2, 299), (244.2, 302.2), (249.4, 304.7), (262, 310.4), (264, 304.6), (262, 303.3), (254.5, 299.4), (250, 297.5)])
P, U, N = (185.34, -75.48), (.5306, -.8476), (.8476, .5306); pt = lambda s, n: (P[0] + U[0] * s + N[0] * n, P[1] + U[1] * s + N[1] * n)
ARTAL = Polygon([pt(-16, 3.2), pt(53.2, 3.2), pt(53.2, 0), pt(0, -.05), pt(-2, -2.5), pt(-16, -2.5)])
arbol = unary_union([hueco_arbol(x, z, .5, .92, .4) for x, z in ((217.6, 290.75), (227.3, 295.7), (245.5, 295.75), (247.2, 304.6))] + [hueco_arbol(x, z, l, *U) for x, z, l in ((200.6, -97.3, .65), (188, -75.8, .5), (183.05, -69.25, .5), (179.95, -63.6, .5))])
h = max((k for k in limpio if k[0] == 'hormigon'), key=lambda k: limpio[k].intersection(CALZADA.buffer(1)).area); limpio[h] = unary_union([limpio[h], CALZADA.difference(solido)])
for g, k in ((unary_union([SUR1, SUR2, NOR1, NOR2]), ('hormigon', '#a9a192', .12)), (ARTAL, ('hormigon', '#cbc0ab', .11))):
    g = g.difference(casas.buffer(-.05, join_style=2)); limpio = {j: q.difference(g) for j, q in limpio.items()}; alta = {j: q.difference(g.buffer(.02)) for j, q in alta.items()}
    alta[k] = unary_union([alta.get(k, Polygon()), g.difference(arbol)])
# Suelo de juegos del parque de la ermita: mancha granate de las aéreas de 2021 y 2024. Solo el suelo.
JUEGOS = Polygon([(137.4, 494.6), (138.6, 492.9), (141.5, 492.6), (146, 493.8), (146.9, 495), (146.5, 504.4), (145.8, 505), (137.6, 504.2), (136.9, 503.4)])
limpio = {j: q.difference(JUEGOS) for j, q in limpio.items()}; limpio[('enfoscado', '#5f3f44', 0)] = JUEGOS
print(round(rell, 1), 'm2 de muescas e islas y', round(sum(q.area for q in pico), 1), 'm2 de esquinas')
sal = []
for k, g in list(limpio.items()) + list(alta.items()):
    for q in trozos(set_precision(g.buffer(.012, join_style=2).buffer(-.012, join_style=2), .01)):
        if q.area < (.05 if k[2] else .3): continue
        for s in trozos(q.simplify(.03)):
            sal.append({'mat': k[0], 'color': k[1], **({'alto': k[2]} if k[2] else {}), 'p': [round(v, 2) for x in s.exterior.coords[:-1] for v in x], 'h': [[round(v, 2) for x in i.coords[:-1] for v in x] for i in s.interiors if Polygon(i).area > .05]})
json.dump({'n': 'Lo escriben scripts/firmes_dibujo.py y scripts/firmes_juntas.py', 'firmes': sal}, open(F, 'w'), ensure_ascii=False, separators=(',', ':'))
fin = unary_union(list(limpio.values()) + list(alta.values()))
print(len(fir['firmes']), 'piezas antes,', len(sal), 'ahora;', round(antes.difference(fin).area), 'm2 de cintas fuera y', round(fin.difference(antes).area), 'm2 de huecos cerrados')
