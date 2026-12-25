"""Último paso de la cadena de datos, después de repaso25.py: aplica scripts/repaso26.json sobre public/data/pueblo.json.
Añade los volúmenes, muros, cobertizos, vigas y plantas que faltaban en parcelas sin edificio y corrige fichas. Se puede repetir sin que se acumule nada."""
import json, math, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); P = R + '/public/data/pueblo.json'
d, r = json.load(open(P)), json.load(open(R + '/scripts/repaso26.json')); nuevos = {e['id'] for e in r['edificios']}
d['edificios'] = [e for e in d['edificios'] if e['id'] not in nuevos] + r['edificios']; porId = {e['id']: e for e in d['edificios']}
for i, f in r['fichas'].items():
    e = porId.get(i)
    if e is None: print('sin volumen', i); continue
    q = e.setdefault('fachada', {'m': 'r', 'c': '#d8ccb8', 'k': '#6a5a48'})
    for k, v in f.items():
        if v == '': q.pop(k, None)
        elif k == 'otras': q[k] = [o for o in q.get(k, []) if not any(math.dist(o['frente'], n['frente']) < .1 for n in v)] + v  # las caras ya leídas se conservan
        else: q[k] = v
for t in r['tapias']:
    c = t.get('en') or t['nueva'][:2]; ref = t.get('solo') or t.get('nueva')
    n = [k for k, a in enumerate(d['tapias']) if math.dist(a[:2], c) < .1 and (not ref or (len(a) >= 4 and math.dist(a[2:4], ref[2:4]) < .05))]
    if t.get('quita'):
        for k in reversed(n): del d['tapias'][k], d['tapiaTipos'][k]
        continue
    if not n and 'nueva' in t: d['tapias'].append(t['nueva']); d['tapiaTipos'].append({}); n = [len(d['tapias']) - 1]
    if not n: print('sin tapia', c); continue
    d['tapiaTipos'][n[0]] = dict(t['t'], sv=1)
    if 'nueva' in t: d['tapias'][n[0]] = t['nueva']
ids = {c['id'] for c in r['cobertizos']}; d['cobertizos'] = [c for c in d['cobertizos'] if c['id'] not in ids] + r['cobertizos']
d['rollizos'] = [v for v in d['rollizos'] if not any(math.dist(v[:4], n[:4]) < .05 for n in r['rollizos'])] + r['rollizos']
fuera = r['arboles']['quita'] + r['arboles']['pon']
d['arboles'] = [a for a in d['arboles'] if not any(math.dist(a[:2], q[:2]) < .15 for q in fuera)] + r['arboles']['pon']
d['matas'] = r['matas']
json.dump(d, open(P, 'w'), ensure_ascii=False, separators=(',', ':'))
print(f"repaso 26: {len(r['fichas'])} fichas, {len(r['edificios'])} volúmenes, {len(r['tapias'])} muros, {len(r['cobertizos'])} cobertizos, {len(r['rollizos'])} vigas, {len(r['arboles']['pon'])} árboles y {len(r['matas'])} matas")
