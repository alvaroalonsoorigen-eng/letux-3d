"""Zanja al pie de las fachadas: el firme acaba a un ancho fijo y la pared queda algo más atrás; en medio asomaba el terreno, 10 a 15 cm más bajo.
Cierra (ensanchar y encoger) firme + casas + tapias y se queda con lo que rellena. Método de Almazul 3D, versión de Huerta llevada a Letux: parte de la malla
ya levantada (scripts/firmes_vistos.mjs) y deja las piezas en src/mundo/rellenos.json, que dibuja calles.ts.
Uso: node scripts/firmes_vistos.mjs X.json && uv run --no-project --with shapely python scripts/pie_firmes.py X.json"""
import json, os, statistics, sys
from shapely.geometry import LineString, Polygon, box
from shapely.ops import unary_union
from shapely.strtree import STRtree
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PARED = .6      # medio ancho del hueco que se cierra: hasta 1,2 m entre firme y pared; más allá, en la foto suele haber hierba
d = json.load(open(R + '/public/data/pueblo.json')); V = json.load(open(sys.argv[1]))
par = lambda p: [(p[i], p[i + 1]) for i in range(0, len(p), 2)]
trozos = lambda g: [q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon' and not q.is_empty]
tri = [(k, c, h, Polygon(par(p)).buffer(0)) for k, c, h, p, _ in V]; tri = [t for t in tri if t[3].area > 1e-4]
arbol = STRtree([t[3] for t in tri])
firme = unary_union([t[3].buffer(.004, join_style=2) for t in tri])
casas = unary_union([Polygon(par(e['p'])).buffer(0) for e in d['edificios']]); cerca = casas.buffer(30)
muros = unary_union([LineString(par(t)).buffer(.2, cap_style=2, join_style=2) for t in d['tapias'] if len(t) > 3])
eje = lambda c: LineString([(c['p'][k], c['p'][k + 2]) for k in range(0, len(c['p']), 3)])
ruta = unary_union([eje(c).buffer(c['ancho'] / 2 + .4, cap_style=2) for c in d['calles'] if c['tipo'] in ('primary', 'secondary', 'tertiary')])   # las carreteras tienen cuneta
pol = lambda p: Polygon(par(p)).buffer(0)
MINGUEZ = unary_union([pol(e['p']) for e in d['edificios'] if e['id'][:7] in ('4195831', '4195826', '4195825')]).convex_hull.buffer(6)   # Mínguez 7, 17 y 19 con sus corrales: ahí no se toca nada
recintos = unary_union([pol(p) for p in d.get('parcelas') or []])
veda = unary_union([MINGUEZ] + [pol(h['p']) for h in d.get('huertos') or []] + [pol(v['p']) for v in d.get('verdes') or []] + [pol(z['p']) for z in d['zonas'] if z['tipo'] in ('verde', 'deporte', 'piscina', 'cementerio')])
f = firme.intersection(cerca).difference(ruta); solido = unary_union([casas, muros])
nuevo = unary_union([f, solido]).buffer(PARED, quad_segs=3).buffer(-PARED, quad_segs=3).difference(casas.buffer(-.08, join_style=2)).difference(muros.buffer(-.08)).difference(firme).difference(veda).difference(ruta)
nuevo = nuevo.intersection(f.buffer(1.3))
sale, area = [], 0
todo = unary_union([firme, solido]).buffer(.07); borde = STRtree(lineas := [LineString(x) for g in trozos(firme) for r in [g.exterior, *g.interiors] for x in zip(list(r.coords), list(r.coords)[1:])])
def toca(t): z = t.buffer(.06); return sum(lineas[i].intersection(z).length for i in borde.query(z))
def parte(q):
    """Sin huecos: se corta por la mitad de cada uno."""
    if not q.interiors: return [q]
    x = Polygon(q.interiors[0]).centroid.x; a, _, b, _ = q.bounds; return [w for lado in (box(-9e3, -9e3, x, 9e3), box(x, -9e3, 9e3, 9e3)) for t in trozos(q.intersection(lado)) for w in parte(t)]
for q in trozos(nuevo):
    # Fuera los pelos: lo que no llega a 6 cm de ancho no se ve.
    q = q.buffer(-.03).buffer(.03, join_style=2)
    for t in trozos(q):
        if t.area < .015 or t.distance(solido) > .15 or toca(t) < .15: continue
        if t.intersection(recintos).area > .5 * t.area: continue   # dentro de una finca, no en la calle
        for w in parte(t):
            w = w.buffer(.02, join_style=2).simplify(.03)
            if w.geom_type != 'Polygon' or w.area < .015: continue
            v = [tri[i] for i in arbol.query(w.buffer(.12)) if tri[i][3].distance(w) < .12 and tri[i][2] < .32]
            if not v: continue
            k = max({x[0] for x in v}, key=lambda m: sum(x[3].area for x in v if x[0] == m)); v = [x for x in v if x[0] == k]
            # Borde que da al aire: ni firme ni pared al lado.
            libre = w.exterior.difference(todo); lib = [[round(n, 2) for p in g.coords for n in p] for g in getattr(libre, 'geoms', [libre]) if g.geom_type == 'LineString' and g.length > .15]
            c = [round(statistics.median(x[1][i] for x in v)) for i in range(3)]
            sale.append({'m': k, 'c': '#%02x%02x%02x' % tuple(c), 's': round(max(.03, statistics.median(x[2] for x in v) - .004), 3), 'p': [round(n, 2) for p in list(w.exterior.coords)[:-1] for n in p], 'l': lib}); area += w.area
json.dump(sale, open(R + '/src/mundo/rellenos.json', 'w'), separators=(',', ':'))
print('rellenos', len(sale), round(area, 1), 'm2; por material', {m: sum(s['m'] == m for s in sale) for m in {s['m'] for s in sale}}, 'mayores', sorted([(round(Polygon(par(s['p'])).area, 1), [round(v) for v in s['p'][:2]]) for s in sale], reverse=True)[:14])
