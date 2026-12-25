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
sal = []
for k, g in list(limpio.items()) + list(alta.items()):
    for q in trozos(set_precision(g.buffer(.012, join_style=2).buffer(-.012, join_style=2), .01)):
        if q.area < (.05 if k[2] else .3): continue
        for s in trozos(q.simplify(.03)):
            sal.append({'mat': k[0], 'color': k[1], **({'alto': k[2]} if k[2] else {}), 'p': [round(v, 2) for x in s.exterior.coords[:-1] for v in x], 'h': [[round(v, 2) for x in i.coords[:-1] for v in x] for i in s.interiors if Polygon(i).area > .05]})
json.dump({'n': 'Lo escriben scripts/firmes_dibujo.py y scripts/firmes_juntas.py', 'firmes': sal}, open(F, 'w'), ensure_ascii=False, separators=(',', ':'))
fin = unary_union(list(limpio.values()) + list(alta.values()))
print(len(fir['firmes']), 'piezas antes,', len(sal), 'ahora;', round(antes.difference(fin).area), 'm2 de cintas fuera y', round(fin.difference(antes).area), 'm2 de huecos cerrados')
