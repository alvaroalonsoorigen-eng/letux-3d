"""Último paso de la cadena de datos, después de repaso29.py: zonas verdes y arbolado leídos en la aérea y el láser del IGN.
Aplica scripts/inventario-verde/*.json con las correcciones de scripts/repaso30.json. Se puede repetir sin que se acumule nada."""
import glob, json, math, os
from aparta import aparta
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); P = R + '/public/data/pueblo.json'
d, r = json.load(open(P)), json.load(open(R + '/scripts/repaso30.json'))
ESPECIE = {'frutal': 0, 'generico': 1, 'chopo': 2, 'cipres': 3, 'pino': 4, 'olivo': 5, 'arbol podado, copa plana': 6, 'arbol podado en cabeza': 6, 'podado': 6, 'conifera': 7, 'cedro': 7, 'abeto': 7, 'arbusto': 8}
ALTO = {0: 2, 1: 2.4, 2: 5.5, 3: 6, 4: 2.5, 5: 1.9, 6: 1.3, 7: 2.6, 8: 1.2}
# El arbolado de antes de este paso se guarda aparte: así repetirlo parte siempre de lo mismo.
B = R + '/scripts/inventario-verde/antes.txt'
if 'verdes' in d: d['arboles'] = json.load(open(B))
else: json.dump(d['arboles'], open(B, 'w'), separators=(',', ':'))
A = d['arboles']; ANTES = {(a[0], a[1]) for a in A}; puestos = set()
d['setos'] = r['setos']; d['verdes'] = list(r['zonas']); cuenta = {}
cerca = lambda x, z, r=1.2: min((a for a in A if abs(a[0] - x) < r and abs(a[1] - z) < r and math.dist(a[:2], (x, z)) < r), key=lambda a: math.dist(a[:2], (x, z)), default=None)
def quita(x, z):
    a = cerca(x, z)
    if a: A.remove(a)
    return a
for x, z in r['quita']: quita(x, z)
for f in sorted(glob.glob(R + '/scripts/inventario-verde/*.json')):
    j = json.load(open(f))
    casco, planta = f.endswith('casco.json'), 'plantaciones' in f
    for q in j['arboles']:
        ac = q['accion']; banda = ac == 'quitar' and 'banda continua' in q['fuente']
        if not (q['seguro'] or banda) or [q['x'], q['z']] in r['salta'] + r['sustituidos'] * ('vega-norte' in f) or 'PLAZA' in q['fuente']: continue
        cuenta[ac] = cuenta.get(ac, 0) + 1
        if ac == 'quitar':
            v = quita(q['x'], q['z'])
            # Lo que está dentro de una banda de cañas no se borra: pasa a ser mata alta, para que la masa también se vea de lejos.
            if v and banda: A.append([v[0], v[1], round(min(2.6, max(1.4, v[2])), 1), 8, 3.4])
            continue
        v = quita(*(q.get('de') or (q['x'], q['z']))) or quita(q['x'], q['z'])
        k = ESPECIE.get(q['tipo'], 1); c = q['copa_m'] / 2
        if k == 1 and v and v[3] in (0, 2, 5) and ac != 'poner': k = v[3]  # lo genérico no borra la especie que ya se había leído
        h = q['alto_m'] or (v[4] if v and len(v) > 4 and k not in (6, 8) else 0) or max(2, c * ALTO[k])
        if planta:  # el tipo es el que ya tenía; sin medida, la altura de los vecinos de la misma plantación
            w = sorted(a for a in A if math.dist(a[:2], (q['x'], q['z'])) < 25 and a[3] in (0, 1, 5)); k = v[3] if v else (max({a[3] for a in w}, key=[a[3] for a in w].count) if w else 0)
            h = q['alto_m'] or (v[4] if v else sorted(a[4] for a in w)[len(w) // 2] if w else max(2, c * 2))
        elif not casco and h <= 3 and k == 1: k, c = 0, min(c, h * .7)  # frutales de la vega
        if k == 1 and h <= 3 and c > 1 and not planta: k, c = 8, min(c, h * .85)  # masas de 2 a 3 m: matorral alto, no árboles aplastados
        A.append([q['x'], q['z'], round(c, 1), k, round(h, 1)])
        if ac != 'cambiar': puestos.add(id(A[-1]))
    for w in j.get('zonas', []):
        t = {'huerto': None, 'tierra': None}.get(w['tipo'], w['tipo']); m = r['matas_zona'].get(w['nombre'], ['ribera', 8] if 'cañaveral' in (w.get('nota') or '') else [t])
        if t and w['nombre'] not in r['sin_zona']: d['verdes'].append({'t': m[0], 'p': w['poligono'], 'n': w['nombre'], **({'talla': m[1]} if len(m) > 1 else {})})
for a in r['pon']: A.append(a['a'])
for x, z, X, Z in r['mueve']:
    a = cerca(x, z)
    if a: a[0], a[1] = X, Z
# El detector (arboles_reales.py) dejaba cada árbol 0,75 m al norte de su copa: se corrige una vez, salvo los puestos a mano.
fijos = {tuple(q) for q in r['sin_correr']}; corridos = 0
for a in A:
    if (a[0], a[1]) in ANTES and (a[0], a[1]) not in fijos and id(a) not in puestos: a[0], a[1] = round(a[0] - .15, 2), round(a[1] + .75, 2); corridos += 1
# Los de acera se ven en Street View (enero de 2025): cada uno en su alcorque (firmes_juntas.py, paso 6), con su porte.
# En el json: x, z de antes; x, z, radio, especie y altura de ahora. Se colocan al final, para que apartar del firme no los mueva.
acera = [(cerca(q[0], q[1], 2), q) for q in r['acera']]; assert all(a for a, _ in acera), [(q, [b for b in A if math.dist(b[:2], q[:2]) < 6]) for a, q in acera if not a]
movidos, encogidos, quedan = aparta(d, True)
# Segunda lectura de la aérea sobre lo ya colocado: sombras y ribazos que no eran árboles, y árboles de hilera que faltaban.
revisados = 0
for q in json.load(open(R + '/scripts/repaso30-revision.json'))['cambios']:
    if not q['seguro']: continue
    if q['accion'] == 'poner':
        w = sorted((a for a in A if a[3] == q['especie']), key=lambda a: math.dist(a[:2], (q['x'], q['z'])))[:5]
        A.append([q['x'], q['z'], round(q['radio'], 1), q['especie'], q.get('altura') or sorted(a[4] for a in w)[2]])
    else: assert quita(q['x'], q['z']), q
    revisados += 1
for a, (x, z, X, Z, ra, es, al) in acera: a[:] = [X, Z, ra or a[2], es, al or a[4]]
# Ribera de la A-2307: los chopos, uno a uno, donde se ven sus troncos en Street View.
for x, z in r['ribera']['quita']: assert quita(x, z), (x, z)
for a in r['ribera']['pon']: A.append(list(a))
# Fichas de fachada (foto del Catastro), tapias y anchura de calles corregidas al final.
for e in d['edificios']: e.get('fachada', {}).update(r['fichas'].get(e['id'], {}))
# Cuerpos de casa que la foto y la aérea enseñan de otra manera que el Catastro: se juntan, se recortan o se separan.
E = d['edificios']; q = r['edificios']; nuevos = {p['id'] for p in q['pon']}
E[:] = [e for e in E if e['id'] not in q['quita'] and e['id'] not in nuevos]
def cambia(e, c): e['fachada'].update(c.get('fachada', {})); e.update({k: v for k, v in c.items() if k not in ('fachada', 'de')})
for e in E: cambia(e, q['cambia'].get(e['id'], {})) if e['id'] in q['cambia'] else None
for p in q['pon']: n = json.loads(json.dumps(next(e for e in E if e['id'] == p['de']))); cambia(n, p); E.append(n)
# Fachadas y árboles de Artal, en su propia lista.
q31 = json.load(open(R + '/scripts/repaso31-artal.json'))
for e in E: e.get('fachada', {}).update(q31['fichas'].get(e['id'], {}))
assert not set(q31['fichas']) - {e['id'] for e in E}
for x, z in q31['quita']: assert quita(x, z), (x, z)
for a in q31['pon']: A.append(list(a['a']))
for h in d['huertos']: h['p'] = r['huertos'].get(h['id'], h['p'])  # los surcos paran en la linde, no en el camino
# Tapias de otro trazado y tapias que faltaban: las nuevas van al final y llevan marca, para que repetir el paso no las acumule.
while d['tapiaTipos'][-1].get('r30'): d['tapiaTipos'].pop(); d['tapias'].pop()
for i, p in r['tapias_linea'].items(): d['tapias'][int(i)] = p
for i, t in r['tapias'].items(): d['tapiaTipos'][int(i)].update(t)
for i, t in r.get('trazos', {}).items(): d['tapias'][int(i)] = t  # tapias que la aérea de 2024 enseña por otro sitio o más cortas
for q in r['tapias_pon']: d['tapias'].append(q['p']); d['tapiaTipos'].append({**q['t'], 'r30': 1})
d['mobiliario'] = r['mobiliario']
for c in list(d['calles']):
    q = r['calles'].get(str(c['id']))
    if not q or q['ancho'] == c['ancho']: continue
    c.update(ancho=q['ancho'], anchoFuente='Catastro y aérea de 2024'); p = c['p']; k = min(range(0, len(p), 3), key=lambda k: math.dist((p[k], p[k + 2]), q['corte']))
    assert math.dist((p[k], p[k + 2]), q['corte']) < 1; c['p'] = p[:k + 3]; d['calles'].insert(d['calles'].index(c) + 1, {**c, 'id': c['id'] * 10, 'ancho': q['ancho2'], 'p': p[k:]})
json.dump(d, open(P, 'w'), ensure_ascii=False, separators=(',', ':'))
print(f"repaso 30: {len(A)} árboles, {cuenta}, {corridos} corridos 0,75 m, {len(d['verdes'])} zonas, {len(d['setos'])} trazos de seto; {revisados} revisados, {movidos} apartados, {encogidos} encogidos, sobre firme {quedan}")
