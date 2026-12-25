"""Último paso de la cadena de datos, después de repaso26.py: aplica scripts/repaso27.json sobre public/data/pueblo.json.
Lleva las tapias hasta su pared, añade las cercas vistas en Street View, las juntas entre casas pegadas y los huertos. Se puede repetir sin que se acumule nada."""
import json, math, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); P = R + '/public/data/pueblo.json'
d, r = json.load(open(P)), json.load(open(R + '/scripts/repaso27.json'))
igual = lambda a, b: len(a) >= 4 and math.dist(a[:4], b[:4]) < .03
for t in r['tapias']:
    n = [k for k, a in enumerate(d['tapias']) if igual(a, t['de']) or igual(a, t['a'])]
    if not n: print('sin tapia', t['de']); continue
    for k in n[:1]:
        d['tapias'][k] = t['a']
        if 't' in t: d['tapiaTipos'][k] = t['t']
for t in r['nuevas']:
    n = [k for k, a in enumerate(d['tapias']) if igual(a, t['nueva'])]
    if n: d['tapias'][n[0]], d['tapiaTipos'][n[0]] = t['nueva'], t['t']
    else: d['tapias'].append(t['nueva']); d['tapiaTipos'].append(t['t'])
porId = {e['id']: e for e in d['edificios']}
for i, f in r['fichas'].items():
    q = porId[i]['fachada']
    for k, v in f.items():
        q[k] = [o for o in q.get(k, []) if not any(math.dist(o['frente'], n['frente']) < .1 for n in v)] + v if k == 'otras' else v
d['juntas'], d['huertos'] = r['juntas'], r['huertos']
d['arboles'] = [a for a in d['arboles'] if not any(math.dist(a[:2], q) < .15 for q in r['quita_arboles'])]
ya = {(m[0], m[1]) for m in r['matas']}; d['matas'] = [m for m in d['matas'] if (m[0], m[1]) not in ya] + r['matas']
json.dump(d, open(P, 'w'), ensure_ascii=False, separators=(',', ':'))
print(f"repaso 27: {len(r['tapias'])} tapias cerradas, {len(r['nuevas'])} tramos nuevos, {len(r['juntas'])} juntas, {len(r['huertos'])} huertos y {len(r['matas'])} matas")
