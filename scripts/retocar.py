"""Afina public/data/pueblo.json: fachada en la calle de su dirección oficial, número de portal, tejado paralelo a la calle
y las correcciones a mano de scripts/retoques.json. Se puede repetir las veces que haga falta."""
import json, math, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
P = R + '/public/data/pueblo.json'
d, t = json.load(open(P)), json.load(open(R + '/scripts/retoques.json'))
dirs = json.load(open(R + '/data/raw/direcciones.json'))
CLAVE = {'GREGORIO ARTAL': 'Gregorio Artal', 'MUELA': 'La Muela', 'MINGUEZ': 'Santiago Mínguez', 'AV ARAGON': 'Avenida de Aragón', 'CL ARAGON': 'Fueros de Aragón',
         'VIRGEN': 'Avenida de la Virgen', 'FRONTON': 'Calle Frontón', 'PZ ESPAÑA': 'Plaza de España', 'GOYA': 'Francisco de Goya', 'AGUAS VIVAS': 'Aguasvivas',
         'CARRETERIA': 'Carretería', 'ATANASIO': 'San Atanasio', 'ERAS': 'Calle Eras', 'LAZAN': 'Señorío de Lazán', 'CONSTITUCION': 'Constitución', 'HUERTA': 'Calle Huerta',
         'TRADICIONES': 'Tradiciones', 'LABORDETA': 'Miguel Labordeta', 'NIEVES': 'de las Nieves', 'CM BELCHITE': 'Camino de Belchite', 'BARRANCO': 'Barranco',
         'GARCIA LORCA': 'García Lorca', 'BERNAMA': 'Bernama'}
def ds(p, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]; l = dx * dx + dz * dz or 1
    k = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l))
    q = (a[0] + k * dx, a[1] + k * dz)
    return math.dist(p, q), q, (dx / math.sqrt(l), dz / math.sqrt(l))
def pts(p): return [(p[i], p[i + 1]) for i in range(0, len(p), 2)]
def dentro(x, z, r):
    s = False
    for i in range(len(r)):
        (xa, za), (xb, zb) = r[i], r[i - 1]
        if (za > z) != (zb > z) and x < (xb - xa) * (z - za) / (zb - za) + xa: s = not s
    return s
tramos = [((c['p'][k], c['p'][k + 2]), (c['p'][k + 3], c['p'][k + 5]), c['ancho'], c.get('nombre') or '') for c in d['calles'] if c['tipo'] not in ('track', 'path', 'footway') for k in range(0, len(c['p']) - 3, 3)]
def funde(a, b):
    """Une dos polígonos que comparten pared."""
    def con(r, otro):
        o = []
        for i, p in enumerate(r):
            q = r[(i + 1) % len(r)]; o.append(p)
            en = [v for v in otro if math.dist(v, p) > .05 and math.dist(v, q) > .05 and ds(v, p, q)[0] < .12]
            o += sorted(en, key=lambda v: math.dist(v, p))
        return o
    ar = lambda r: sum(r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1] for i in range(len(r)))
    if ar(a) * ar(b) < 0: b = b[::-1]
    a, b = con(a, b), con(b, a)
    lad = lambda r: [(r[i], r[(i + 1) % len(r)]) for i in range(len(r))]
    ig = lambda p, q: math.dist(p, q) < .13
    A = [s for s in lad(a) if not any(ig(s[0], t[1]) and ig(s[1], t[0]) for t in lad(b))]
    B = [s for s in lad(b) if not any(ig(s[0], t[1]) and ig(s[1], t[0]) for t in lad(a))]
    if len(A) == len(a): return None
    todos = A + B; r = [todos[0][0]]; act = todos.pop(0)
    while todos:
        k = next((i for i, s in enumerate(todos) if ig(s[0], act[1])), None)
        if k is None: return None
        act = todos.pop(k); r.append(act[0])
        if ig(act[1], r[0]) and todos: return None
    # Quita los puntos que quedan en mitad de una fachada recta.
    return [p for i, p in enumerate(r) if ds(p, r[i - 1], r[(i + 1) % len(r)])[0] > .12]
# Casas que el Catastro parte en varios volúmenes con la misma altura y que en la calle son una sola fachada (Street View).
for ref, partes in json.load(open(R + '/scripts/street_view.json')).get('fundir', {}).items():
    g = [next((e for e in d['edificios'] if e['id'].startswith(ref) and e['id'].endswith('_part' + str(k))), None) for k in partes]
    if None in g: continue
    base = next((e for e in g if (e.get('fachada') or {}).get('frente')), g[0]); r = pts(base['p']); queda = [e for e in g if e is not base]
    while queda:
        e = next((e for e in queda if funde(r, pts(e['p']))), None)
        if e is None: print('no se puede fundir', ref); break
        r = funde(r, pts(e['p'])); queda.remove(e); d['edificios'].remove(e)
    base['p'] = [c for p in r for c in p]
eds = d['edificios']; plantas = [pts(e['p']) for e in eds]
cajas = [(min(x for x, _ in r), max(x for x, _ in r), min(z for _, z in r), max(z for _, z in r)) for r in plantas]
def tapado(x, z): return any(c[0] <= x <= c[1] and c[2] <= z <= c[3] and dentro(x, z, r) for c, r in zip(cajas, plantas))
def lados(i):
    """Lados que dan a la calle: (nota, a, b, calle)."""
    r = plantas[i]; o = []
    for k in range(len(r)):
        a, b = r[k], r[(k + 1) % len(r)]; L = math.dist(a, b)
        if L < 1.6: continue
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); n = ((b[1] - a[1]) / L, -(b[0] - a[0]) / L)
        if dentro(m[0] + n[0] * .2, m[1] + n[1] * .2, r): n = (-n[0], -n[1])
        if tapado(m[0] + n[0] * .6, m[1] + n[1] * .6): continue
        for A, B, an, nom in tramos:
            q, c, u = ds(m, A, B); q -= an / 2
            if q > 5 or (c[0] - m[0]) * n[0] + (c[1] - m[1]) * n[1] < 0: continue
            par = abs(u[0] * (b[0] - a[0]) + u[1] * (b[1] - a[1])) / L
            if par > .75: o.append((L - max(0, q) * 1.2, a, b, nom, n))
    return o
def calle_de(ref):
    v = dirs.get(ref)
    if not isinstance(v, list) or not v[1]: return None, None
    s = f'{v[0]} {v[1]}'
    return next((c for k, c in CLAVE.items() if k in s), None), v[2]
SVF = json.load(open(R + '/scripts/street_view.json'))
grupos = {}
for i, e in enumerate(eds): grupos.setdefault(e['id'].split('_')[0], []).append(i)
mov = num = ejes = 0
for ref, ix in grupos.items():
    L = {i: lados(i) for i in ix}
    for i in ix:
        if L[i]:
            s = max(L[i], key=lambda q: q[0]); l = math.dist(s[1], s[2])
            eds[i]['eje'] = [round((s[2][0] - s[1][0]) / l, 4), round((s[2][1] - s[1][1]) / l, 4)]; ejes += 1
    calle, n = calle_de(ref)
    con = next((i for i in ix if (eds[i].get('fachada') or {}).get('frente')), None)
    buenos = [(q[0], i, q) for i in ix for q in L[i] if calle and calle in q[3] and eds[i].get('fachada')]
    # Con varias fachadas ya fijadas en la parcela no se mueve ninguna: se perdían los huecos de la principal.
    if sum(1 for i in ix if (eds[i].get('fachada') or {}).get('frente')) > 1 or any((SVF.get(eds[i]['id']) or {}).get('frente') for i in ix): continue
    if buenos:
        fr = eds[con]['fachada']['frente'] if con is not None else None
        igual = fr and any({(round(q[1][0], 1), round(q[1][1], 1)), (round(q[2][0], 1), round(q[2][1], 1))} == {(fr[0], fr[1]), (fr[2], fr[3])} for _, _, q in buenos)
        i = con
        if not igual:
            _, i, q = max(buenos, key=lambda b: b[0]); h = None
            if con is not None: h = eds[con]['fachada'].pop('h', None); eds[con]['fachada'].pop('frente', None); eds[con]['fachada'].pop('no', None)
            eds[i]['fachada']['frente'] = [*q[1], *q[2]]
            if h: eds[i]['fachada']['h'] = h
            mov += 1
        if n and n not in ('0', 'S/N') and n.isdigit(): eds[i]['fachada']['no'] = int(n); num += 1
# En Santiago Mínguez el mazo de cables corre por casi todas las fachadas de dos o más plantas (Street View).
for ref, ix in grupos.items():
    if 'nguez' in (calle_de(ref)[0] or ''):
        for i in ix:
            f = eds[i].get('fachada') or {}
            if f.get('frente') and (eds[i].get('plantas') or 1) >= 2: f.setdefault('cb', 3.05)
sv = json.load(open(R + '/scripts/street_view.json'))
n = 0
es_solar = lambda e: (sv.get(e['id'][:7]) or {}).get('solar') or (sv.get(e['id']) or {}).get('solar')
solares = [e['p'] for e in eds if es_solar(e)]
d['edificios'] = eds = [e for e in eds if not es_solar(e)]
# Medianeras afinadas con Street View: el Catastro parte dos fachadas que en la calle son una sola.
for viejo, nuevo, refs in [((105.2, 1.4), (105.4, 1.88), ('4196612', '4196613')), ((114.2, 14.8), (114.48, 15.16), ('4196615', '4196616')), ((34.8, 101.2), (34.97, 101.08), ('4195811',))]:
    for e in eds:
        if e['id'][:7] not in refs: continue
        q = e['p']
        for i in range(0, len(q), 2):
            if math.dist(q[i:i + 2], viejo) < .05: q[i:i + 2] = nuevo
# El costado del Casino Agrícola solo es fachada hasta donde arranca la casa 49.
for e in eds:
    if e['id'] == '4195810XL8649E_part3' and [34.97, 101.08] not in [e['p'][i:i + 2] for i in range(0, len(e['p']), 2)]:
        i = next(i for i in range(0, len(e['p']), 2) if math.dist(e['p'][i:i + 2], (32.8, 98.2)) < .05); e['p'][i:i] = [34.97, 101.08]
for e in eds:
    ref = e['id'].split('_')[0]
    if ref == 'fundir': continue
    capas = [t.get(ref) or t.get(ref[:7]), sv.get(ref[:7]), sv.get(e['id'])]
    if not any(capas): continue
    f = e.setdefault('fachada', {'m': 'r', 'c': '#d8ccb8', 'k': '#6a5a48'})
    for c in capas:
        for k, v in (c or {}).items():
            if k == 'eje': e['eje'] = v; continue
            # Los huecos solo van en el volumen que da a la calle: el resto del solar no hereda puertas.
            if k == 'h' and not (f.get('frente') or (c or {}).get('frente')): continue
            if v == '' or v == 0: f.pop(k, None) if k != 'h' else f.update(h='_')
            else: f[k] = v
    n += 1
# Alturas de cornisa medidas por láser (IGN). La medida incluye el tejado, así que se descuenta media pendiente.
med = 0
try: alt = json.load(open(R + '/data/raw/alturas.json'))
except OSError: alt = {}
for e in eds:
    v, f = alt.get(e['id']), e.get('fachada')
    if not v or v[2] < (40 if '@' in ((f or {}).get('h') or '') else 34) or not e.get('plantas') or e.get('uso') in ('industrial', 'agricola') or e.get('especial'): continue
    fijo = (sv.get(e['id']) or {}).get('at') or (sv.get(e['id'][:7]) or {}).get('at') or (t.get(e['id'][:7]) or {}).get('at')
    if fijo: continue
    r = pts(e['p']); fondo = min(max(x for x, _ in r) - min(x for x, _ in r), max(z for _, z in r) - min(z for _, z in r))
    k = e['plantas']; base = 3 + (k - 1) * 2.65
    a = v[0] - min(fondo * .5 * .32, 3.2) * .5
    a = max(2.3 + (k - 1) * 2.2, min(base + 1.8, a))
    if abs(a - base) > .45: e['at'] = round(a, 2); med += 1
    else: e.pop('at', None)
d['solares'] = d.get('solares') or solares
# Muros y vallas vistos en Street View que no están en el Catastro.
import os
AQUI = os.path.dirname(os.path.abspath(__file__))
MUROS = [
    ([-13.4, 9.3, -13.1, 12.4, -12.2, 16.2, -11.8, 18.6], {'tipo': 'piedra', 'alto': .9, 'teja': False, 'color': '#a08f74', 'porton': 'no'}),
    ([-43.2, -29.8, -40.3, -35.9], {'tipo': 'malla', 'murete': .02, 'reja_h': 1.5, 'reja_color': '#7a6248', 'porton': 'no'}),
]
# Santiago Mínguez: terraza con cochera junto al 14 y final de la calle (verja, muro de piedra, cochera verde y solar abierto).
MUROS += [
    ([64.7, 69, 66.8, 67.3], {'tipo': 'terraza', 'marco': 1, 'alto': 3, 'color': '#dcc6a0', 'reja_color': '#e9e7e1', 'reja_h': .85, 'porton': 'no'}),
    ([-21.7, 97.5, -10.6, 98.9], {'tipo': 'verja', 'marco': 8, 'murete': .55, 'color': '#9c6a4c', 'reja_h': .95, 'porton': 'no'}),
    ([-10.5, 98.9, -9.6, 99], {'tipo': 'encalada', 'color': '#6d7c88', 'alto': 1.9, 'remate': 'nada', 'porton': 'no'}),
    ([-9.5, 99, -4.9, 99.2, -1, 98.6], {'tipo': 'piedra', 'alto': 1.75, 'remate': 'piedras', 'porton': 'no'}),
    ([-.9, 98.6, 4, 98.4], {'tipo': 'encalada', 'color': '#b3a994', 'alto': 2.5, 'porton': 'verde', 'porton_w': 2.7}),
    ([-33.5, 93.4, -26.6, 96.6], {'tipo': 'encalada', 'color': '#d6d0c0', 'alto': 2.4, 'porton': 'verde', 'porton_w': 2.6}),
    ([-12.6, 103.4, -3, 104.3], {'tipo': 'encalada', 'color': '#a9a79f', 'alto': 2.6, 'remate': 'losa', 'porton': 'no'}),
]
# Carretera (avenida de la Virgen, calle Carretera y Gregorio Artal Molinos): solo lo que se ve en Street View.
def eje(*nombres):
    r = []
    for q in nombres:
        for c in d['calles']:
            if c.get('nombre') == q: r += [(c['p'][k], c['p'][k + 2]) for k in range(0, len(c['p']), 3)]
    return sorted(set(r), key=lambda p: -p[1])
VIA = [p for p in eje('Avenida de la Virgen', 'Calle Carretera')]
ARTAL = [(277, -195), (278, -202), (281, -209), (289, -220), (352, -299), (380, -333)]
def paralelo(via, z0, z1, sep):
    """Línea paralela al eje entre dos cotas z (de sur a norte); sep > 0 queda al este."""
    r = []
    for (ax, az), (bx, bz) in zip(via, via[1:]):
        if az - bz < .5: continue
        L = math.dist((ax, az), (bx, bz)); ux, uz = (bx - ax) / L, (bz - az) / L
        for z in [q for q in (z0, az, bz, z1) if min(z0, az) >= q >= max(z1, bz)]:
            k = (az - z) / (az - bz); p = (ax + (bx - ax) * k - uz * sep, z + ux * sep)
            if not r or math.dist(r[-1], p) > .6: r.append(p)
    return [round(v, 1) for p in r for v in p]
BLOQUE = {'tipo': 'encalada', 'marco': 1, 'color': '#c9b48a', 'remate': 'losa', 'porton': 'no'}
SECA = {'tipo': 'piedra', 'alto': .95, 'color': '#a98f66', 'remate': 'piedras', 'porton': 'no'}
LADRILLO = {'tipo': 'encalada', 'marco': 8, 'color': '#b56a45', 'remate': 'nada', 'porton': 'no'}
for via, z0, z1, sep, tipo in [
    (VIA, 527, 487, 4.6, {'tipo': 'encalada', 'color': '#a8a294', 'alto': 2, 'remate': 'nada', 'porton': 'no'}),
    (VIA, 500, 470, -5.6, {'tipo': 'verja', 'marco': 2, 'murete': .55, 'color': '#b89d74', 'reja_h': .8, 'porton': 'no'}),
    (VIA, 441, 424, 4.6, dict(LADRILLO, alto=1.6)),
    (VIA, 314, 296, -4.8, dict(BLOQUE, alto=.6)),
    (VIA, 307, 288, 6.8, dict(BLOQUE, color='#cfc3ab', alto=2.2)),
    (VIA, 240, 221, 4.4, {'tipo': 'verja', 'marco': 2, 'murete': 1.4, 'color': '#a8977c', 'reja_h': .7, 'porton': 'no'}),
    (VIA, 211, 186, 4.4, dict(SECA, alto=1.25)),
    (VIA, 128, 118, 8, {'tipo': 'verja', 'murete': .3, 'color': '#dccdb0', 'reja_color': '#dccdb0', 'reja_h': .9, 'porton': 'no'}),
    (VIA, 100, -14, 3.5, SECA),
    (VIA, -14, -52, 5.2, dict(BLOQUE, alto=.85)),
    (VIA, -52, -103, 5.2, dict(BLOQUE, alto=.4)),
    (VIA, -138, -178, 5, dict(LADRILLO, alto=1.35)),
    (VIA, 54, 22, -5.4, {'tipo': 'verja', 'murete': .5, 'color': '#cdbf9c', 'reja_h': .9, 'porton': 'no'}),
    (VIA, -46, -127, -4.2, {'tipo': 'encalada', 'color': '#b3a58c', 'alto': 1.9, 'remate': 'nada', 'porton': 'no'}),
    (ARTAL, -224, -300, -6.4, {'tipo': 'verja', 'marco': 2, 'murete': 1.05, 'color': '#c2a27a', 'reja_h': .75, 'reja_color': '#8d9296', 'porton': 'no'}),
]: MUROS.append((paralelo(via, z0, z1, sep), tipo))
# El trazado bueno es el lindero del Catastro, contrastado con la foto aérea del IGN. Los que ya caen en su sombra real se dejan.
import re
_g, _m = d['origen'], d['metrosPorGrado']; LINDES = []
for b in re.findall(r'<gml:posList[^>]*>([^<]+)', open(R + '/data/raw/catastro_parcelas.gml', encoding='utf8', errors='replace').read()):
    v = [float(x) for x in b.split()]; r = [((v[i + 1] - _g['lon']) * _m['lon'], (_g['lat'] - v[i]) * _m['lat']) for i in range(0, len(v) - 1, 2)]
    LINDES += [(a, b) for a, b in zip(r, r[1:]) if a != b]
def al_lindero(t, tope=3.2):
    r = []
    for k in range(0, len(t) - 2, 2):
        A, B = t[k:k + 2], t[k + 2:k + 4]; n = max(1, round(math.dist(A, B) / 1.5))
        for i in range(n + 1):
            p = (A[0] + (B[0] - A[0]) * i / n, A[1] + (B[1] - A[1]) * i / n); D = math.dist(A, B)
            c = [ds(p, a, b) for a, b in LINDES if min(a[0], b[0]) - 4 < p[0] < max(a[0], b[0]) + 4 and min(a[1], b[1]) - 4 < p[1] < max(a[1], b[1]) + 4]
            c = [q for q in c if q[0] < tope and abs(q[2][0] * (B[0] - A[0]) + q[2][1] * (B[1] - A[1])) / D > .75]
            if c:
                q = min(c, key=lambda w: w[0])[1]
                if not r or math.dist(r[-1], q) > .5: r.append(q)
    s = r[:1]
    for i in range(1, len(r) - 1):
        if ds(r[i], s[-1], r[i + 1])[0] > .12 or math.dist(s[-1], r[i]) > 25: s.append(r[i])
    return [round(v, 2) for p in s + r[-1:] for v in p]
for k, (t, b) in enumerate(MUROS):
    if any(abs(t[1] - z) < 2.5 for z in (240, 211, 100, -14, -52, 54, -224)) and t[0] > 200 or (abs(t[1] + 228) < 5 and t[0] > 200):
        nuevo = al_lindero(t)
        if len(nuevo) >= 4: MUROS[k] = (nuevo, b)
        else: print('sin lindero', t[:4])
    elif abs(t[1] - 128.6) < 1: MUROS[k] = ([219.8, 112.4, 219.9, 118, 220.1, 122, 221.5, 125.4], b)
    elif abs(t[1] - 525.7) < 1: MUROS[k] = ([176.7, 513.6, 168.6, 485.7], b)  # la caseta de z 514 a 521 cierra el resto
    elif abs(t[1] - 441) < 2: MUROS[k] = ([163.9, 424.7, 161.7, 430.9], b)  # hasta la caseta, no a través de ella
# Calles revisadas en Street View (enero de 2025), sobre el trazado que ya daba el Catastro.
HUECO = {'tipo': 'encalada', 'marco': 8, 'color': '#b9694a', 'remate': 'nada', 'porton': 'no'}
OCRE = {'tipo': 'piedra', 'color': '#b08d5e', 'remate': 'piedras', 'porton': 'no'}
VISTAS = {
    # Tapia de ladrillo al principio de la calle Huerta (n.º 29).
    (29.4, 148.1): {'tipo': 'encalada', 'marco': 8, 'color': '#b9674a', 'alto': 2.1, 'remate': 'nada', 'porton': 'no'}, (23.5, 151.9): {'tipo': 'encalada', 'marco': 8, 'color': '#b9674a', 'alto': 2.1, 'remate': 'nada', 'porton': 'no'}, (27.1, 148.9): {'tipo': 'encalada', 'marco': 8, 'color': '#b9674a', 'alto': 2.1, 'remate': 'nada', 'porton': 'no'},
    (24.5, -84.5): {'tipo': 'terraza', 'marco': 1, 'color': '#dcd8cf', 'alto': 2.7, 'reja_h': .85, 'porton': 'madera', 'porton_w': 1.7, 'porton_h': 2.1},
    (8.2, -136.7): {'tipo': 'encalada', 'marco': 5, 'color': '#a3a19b', 'alto': 2.1, 'remate': 'nada', 'porton': 'no'},
    (49.2, 191.7): dict(OCRE, alto=2.3, porton='azul', porton_en=[45.9, 189.2], porton_w=2.4),
    (-10.8, -161.2): dict(HUECO, alto=2),
    (-6.8, -164.4): {'tipo': 'tapial', 'color': '#c1a06c', 'alto': 1.7, 'remate': 'nada', 'porton': 'no'},
    (154.7, 202.6): dict(OCRE, alto=1.7), (155.1, 212.3): dict(OCRE, alto=1.7),
    (158.8, 233.7): dict(HUECO, alto=1.9),
    (160.2, 120.6): {'tipo': 'encalada', 'marco': 5, 'color': '#a08a74', 'alto': 2.3, 'remate': 'losa', 'porton': 'gris', 'porton_w': 2.4},
    (125.7, -80.4): dict(OCRE, alto=2.4, porton='azul', porton_w=2.5),
    (122.7, -83.2): dict(OCRE, alto=2.2, porton='gris', porton_w=2.4),
    (-0.8, -166.8): dict(OCRE, alto=.6),
}
MUROS.append(([8.3, -166, 11.1, -155.6, 13.8, -145.4], dict(OCRE, alto=.7)))
# Calle Huerta y plaza del palacio: cierres vistos de frente en Street View (enero de 2025), sobre la línea de fachada del Catastro.
MUROS += [
    ([103.2, 90.7, 104.5, 89.8], {'tipo': 'encalada', 'marco': 5, 'color': '#a3a097', 'alto': 2.5, 'remate': 'losa', 'porton': 'blanco', 'porton_en': [103.6, 90.4], 'porton_w': .75, 'porton_h': 2.05}),
    ([91.2, 98.5, 94.7, 96.2], {'tipo': 'tapial', 'color': '#8f7d63', 'alto': 2.35, 'remate': 'nada', 'porton': 'madera', 'porton_w': 3.4, 'porton_h': 2.05}),
    ([65.7, 115.6, 68.1, 114], {'tipo': 'piedra', 'color': '#b99c72', 'alto': 2.7, 'remate': 'piedras', 'porton': 'madera', 'porton_en': [66.7, 114.9], 'porton_w': 1.6, 'porton_h': 2}),
    ([68.1, 114, 71.2, 111.9], {'tipo': 'tapial', 'color': '#bd9c70', 'alto': 3.3, 'remate': 'piedras', 'porton': 'no'}),
    ([60.8, 121.5, 63.1, 117.4], {'tipo': 'encalada', 'color': '#8b9095', 'alto': 2.6, 'remate': 'nada', 'porton': 'gris', 'porton_w': 4.2, 'porton_h': 2.3}),
    ([-5.7, 16.1, -6.1, 22.1], {'tipo': 'encalada', 'color': '#dcae86', 'alto': 2.6, 'remate': 'losa', 'porton': 'blanco', 'porton_en': [-5.9, 18.6], 'porton_w': .9, 'porton_h': 2}),
]
# Corrales de la manzana entre Mínguez y Huerta: tapias por el lindero del Catastro (altura estimada). Y pasos estrechos entre casas que daban a corrales privados.
MUROS += [(q, {'tipo': 'encalada', 'marco': 5, 'color': '#a99c88', 'alto': 1.9, 'remate': 'nada', 'porton': 'no'}) for q in json.load(open(AQUI + '/medianeras.json'))]
MUROS += [(q, {'tipo': 'encalada', 'color': '#b8a98f', 'alto': 2.2, 'remate': 'losa', 'porton': 'no'}) for q in json.load(open(AQUI + '/cierres.json'))]
# Tapias automáticas que esos cierres sustituyen.
PIEDRA_PALACIO = {'tipo': 'piedra', 'color': '#b39b76', 'remate': 'losa', 'porton': 'no'}
# Alrededores del palacio y calle Frontón: lo que se ve en Street View (enero de 2025); alturas estimadas. La parcela 4096805 está abierta de verdad.
MUROS += [([-72.1, 14.8, -71.9, 10.5], {'tipo': 'piedra', 'color': '#a98f6c', 'alto': 1.7, 'remate': 'piedras', 'porton': 'no'}),
          ([-63.8, 55.9, -66, 51.9, -67.8, 47.6, -69, 41.5, -70, 35.2, -70.9, 26.8, -71.4, 22.4], dict(PIEDRA_PALACIO, alto=2)),
          ([-29.2, 44.5, -40.7, 46.8, -54.1, 52.3, -63.3, 55.8], dict(PIEDRA_PALACIO, alto=2.5)),
          ([17.4, 31.4, 13.6, 32.4, 11.6, 33], {'tipo': 'piedra', 'color': '#b08d62', 'alto': 1.5, 'remate': 'piedras', 'porton': 'no'})]
# Pretil bajo de piedra del borde del río, situado por su sombra en la foto aérea del IGN.
MUROS += [([-82.2, 6, -81.2, 16, -79.6, 28, -79, 37], dict(PIEDRA_PALACIO, alto=.55))]
SUSTITUIDAS = [(17, 29), (-70.9, 26.8), (-67.8, 47.6), (-63.8, 55.9), (-52.3, 57.7), (-45.6, 64.2), (60.2, 121), (66.4, 115.8), (91.1, 98.6), (-5.3, 16)]
def recto(t):
    p = pts(t); r = p[:1]
    for i in range(1, len(p) - 1):
        if max(ds(q, r[-1], p[i + 1])[0] for q in p[p.index(r[-1]) + 1:i + 1]) > .35: r.append(p[i])
    return [v for q in r + p[-1:] for v in q]
# Solar de la esquina de la plaza: muro de bloque, malla en el hueco y machón de vuelta (foto de enero de 2025).
BLOQUE_GRIS = {'tipo': 'encalada', 'marco': 5, 'color': '#8f8c85', 'alto': 2.15, 'remate': 'nada', 'porton': 'no'}
MUROS += [([5.95, -11.05, 6.35, -17.9], BLOQUE_GRIS), ([6.75, -22.6, 6.85, -23.65, 11.3, -22.5], BLOQUE_GRIS),
          ([6.38, -18.1, 6.72, -22.4], {'tipo': 'malla', 'murete': .03, 'reja_h': 1.7, 'porton': 'no'})]
def en_solar(t): return any(4.8 < t[k] < 12 and -24.5 < t[k + 1] < -11.4 for k in range(0, len(t), 2))
def al_eje(x, z, via):
    m = 1e9
    for (ax, az), (bx, bz) in zip(via, via[1:]):
        dx, dz = bx - ax, bz - az; k = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz or 1)))
        m = min(m, math.hypot(x - ax - k * dx, z - az - k * dz))
    return m
CALLES = [([(c['p'][k], c['p'][k + 2]) for k in range(0, len(c['p']), 3)], c['ancho']) for c in d['calles'] if c['tipo'] in ('residential', 'tertiary', 'secondary', 'unclassified') and c.get('nombre') != 'Avenida de Gregorio Artal Molinos']
CALLES += [([(c['p'][k], c['p'][k + 2]) for k in range(0, len(c['p']), 3)], min(c['ancho'], 9)) for c in d['calles'] if c.get('nombre') == 'Avenida de Gregorio Artal Molinos']
MINGUEZ = [(-42, 98), (-3, 101), (4, 101)]
def sobra(x, z):
    """Tramo automático que cae junto a la carretera, en el final de Mínguez o dentro de cualquier calzada."""
    if al_eje(x, z, VIA) < 9.7 or al_eje(x, z, ARTAL) < 9.7 or al_eje(x, z, MINGUEZ) < 6: return True
    return any(al_eje(x, z, v) < a / 2 - .25 for v, a in CALLES)
def limpia(t, b):
    r, act = [], []
    for k in range(0, len(t) - 2, 2):
        A, B = t[k:k + 2], t[k + 2:k + 4]; n = max(1, math.ceil(math.dist(A, B) / 1.5))
        for q in range(n):
            p, w = [[A[i] + (B[i] - A[i]) * f / n for i in (0, 1)] for f in (q, q + 1)]
            if sobra((p[0] + w[0]) / 2, (p[1] + w[1]) / 2):
                if act: r.append(act); act = []
            else:
                if not act: act = [*p]
                if q == 0 or len(act) == 2 or q == n - 1: act += w
                else: act[-2:] = w
    if act: r.append(act)
    if len(r) == 1 and abs(sum(math.dist(r[0][k:k + 2], r[0][k + 2:k + 4]) for k in range(0, len(r[0]) - 2, 2)) - sum(math.dist(t[k:k + 2], t[k + 2:k + 4]) for k in range(0, len(t) - 2, 2))) < .1: return [(t, b)]
    return [([round(v, 1) for v in q], b) for q in r if sum(math.dist(q[k:k + 2], q[k + 2:k + 4]) for k in range(0, len(q) - 2, 2)) > 1.2]
# Y sin muros de contención automáticos a lo largo de la carretera.
d['sinContencion'] = [q for q in d.get('sinContencion') or [] if len(q) < 4] + [[round(ax + (bx - ax) * i / 6, 1), round(az + (bz - az) * i / 6, 1), 16, 1] for v in (VIA, ARTAL, [(-42, 98), (4, 101)]) for (ax, az), (bx, bz) in zip(v, v[1:]) for i in range(7)]
tt = d.get('tapiaTipos') or [{} for _ in d['tapias']]
antes = len(d['tapias'])
auto = [(a, b) for a, b in zip(d['tapias'], tt) if not b.get('sv') and not en_solar(a)]; hechas = set()
for i, (a, b) in enumerate(auto):
    for c, w in VISTAS.items():
        if math.dist(a[:2], c) < .3 or (c == (-6.8, -164.4) and any(math.dist(q, c) < .3 for q in pts(a))): r = [q for q in pts(a)]; k = min(range(len(r)), key=lambda j: math.dist(r[j], c)); auto[i] = (recto([v for q in r[k:] for v in q]), dict(w, vista=1)); hechas.add(c)
if len(hechas) < len(VISTAS): print('tapias vistas sin localizar', set(VISTAS) - hechas)
# En las demás no se pone portón: antes salía al azar.
auto = [(a, b if b.get('tipo') or b.get('porton') else dict(b, porton='no')) for a, b in auto]
par = [q for a, b in auto for q in ([(a, b)] if b.get('vista') else limpia(a, b))] + [(a, dict(b, sv=1)) for a, b in MUROS]
# Tramos de tierra: Eras de (123, 149) a (158, 142) y su ramal hasta (141, 118), y el arranque de Señorío de Lazán.
for c in list(d['calles']):
    if c['id'] in (980694313, 980661176): c['firme'] = 'tierra'
    if c['id'] == 980694314 and c.get('firme') != 'tierra':
        k = min(range(0, len(c['p']), 3), key=lambda j: math.dist((c['p'][j], c['p'][j + 2]), (141, 118)))
        if 0 < k < len(c['p']) - 3: d['calles'].append(dict(c, id=9806943141, firme='tierra', p=c['p'][:k + 3])); c['p'] = c['p'][k:]
# Esta tapia tapaba el rincón del Casino Agrícola y no existe.
par = [q for q in par if math.dist(q[0][:2], (33.7, 99.7)) > .3]
par = [q for q in par if q[1].get('sv') or min(math.dist(q[0][:2], c) for c in SUSTITUIDAS) > .3]
# Parcelas con casa: el plano las pinta como corral y no como calle.
import re as _re
_con = {e['id'][:7] for e in d['edificios']}; d['parcelas'] = []
for _b in _re.findall(r'<cp:CadastralParcel .*?</cp:CadastralParcel>', open(AQUI + '/../data/raw/catastro_parcelas.gml', encoding='utf8', errors='replace').read(), _re.S):
    _r = _re.search(r'nationalCadastralReference>([^<]+)', _b)
    if not _r or _r.group(1)[:7] not in _con or _r.group(1).startswith('50140'): continue
    _q = [float(v) for v in _re.search(r'posList[^>]*>([^<]+)', _b).group(1).split()]
    d['parcelas'].append([round(v, 1) for k in range(0, len(_q) - 3, 2) for v in ((_q[k + 1] - d['origen']['lon']) * d['metrosPorGrado']['lon'], (d['origen']['lat'] - _q[k]) * d['metrosPorGrado']['lat'])])
d['tapias'], d['tapiaTipos'] = [a for a, _ in par], [b for _, b in par]
print(f'tapias: {antes} antes, {len(par)} ahora')
# Los dos árboles de la acera este de la plaza.
d['arboles'] = [a for a in d['arboles'] if not (3 < a[0] < 7 and -25 < a[1] < 2)] + [[5.35, -17.3, 2.4, 0], [4.95, -4.4, 2.6, 0]]
# Las calles secundarias acaban en el borde de la carretera: si llegan al eje, el hormigón asoma entre el asfalto como una raya clara.
_car = [c for c in d['calles'] if c['tipo'] in ('primary', 'secondary', 'tertiary')]
_n = 0
for c in d['calles']:
    if c in _car or c.get('firme') == 'asphalt': continue
    for i, j in ((0, 3), (len(c['p']) - 3, len(c['p']) - 6)):
        x, z, x1, z1 = c['p'][i], c['p'][i + 2], c['p'][j], c['p'][j + 2]
        L = math.hypot(x1 - x, z1 - z)
        def dentro(px, pz):
            m = -9
            for o in _car:
                q = o['p']
                for k in range(0, len(q) - 3, 3):
                    ex, ez = q[k + 3] - q[k], q[k + 5] - q[k + 2]
                    t = max(0, min(1, ((px - q[k]) * ex + (pz - q[k + 2]) * ez) / (ex * ex + ez * ez or 1)))
                    m = max(m, o['ancho'] / 2 - math.hypot(px - q[k] - ex * t, pz - q[k + 2] - ez * t))
            return m
        r = 0
        while r < L - 1 and dentro(x + (x1 - x) * r / L, z + (z1 - z) * r / L) > 0.45: r += 0.1
        if r > 0.1: c['p'][i], c['p'][i + 2] = round(x + (x1 - x) * r / L, 2), round(z + (z1 - z) * r / L, 2); _n += 1
print(f'{_n} extremos de calle recortados al borde de la carretera')
json.dump(d, open(P, 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'{n} volúmenes retocados, {mov} fachadas recolocadas, {num} números de portal, {ejes} tejados orientados, {med} alturas corregidas con láser')
