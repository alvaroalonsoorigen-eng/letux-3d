"""Va detrás de firmes_dibujo.py. El ramal de tierra de Señorío de Lazán (148.8, 253.9) empieza en el borde de la calle de hormigón, no dentro de ella (foto aérea). Se puede repetir."""
import json, os
from shapely.geometry import Polygon
J = os.path.dirname(os.path.abspath(__file__)) + '/firmes.json'; d = json.load(open(J)); F = d['firmes']
pares = lambda p: [(p[k], p[k + 1]) for k in range(0, len(p), 2)]
plano = lambda r: [round(v, 2) for q in list(r.coords)[:-1] for v in q]
CRUCE = Polygon([(147.3, 250.13), (152.46, 253.09), (153.5, 258), (144.5, 258)])
for f in list(F):
    if f['mat'] != 'tierra': continue
    g = Polygon(pares(f['p']), [pares(h) for h in f['h']]).buffer(0); c = g.intersection(CRUCE)
    if c.area < 1: continue
    q = max(getattr(g.difference(CRUCE), 'geoms', [g.difference(CRUCE)]), key=lambda x: x.area); c = max(getattr(c, 'geoms', [c]), key=lambda x: x.area)
    f['p'] = plano(q.exterior); f['h'] = [plano(i) for i in q.interiors]
    F.append({'mat': 'hormigon', 'color': '#cbc7be', 'p': plano(c.exterior), 'h': []}); print('cruce de Señorío de Lazán:', round(c.area, 1), 'm2 pasan a hormigón')
json.dump(d, open(J, 'w'), ensure_ascii=False, separators=(',', ':'))
