"""Último paso de la cadena de datos: aplica scripts/repaso25.json sobre public/data/pueblo.json.
Solo toca los volúmenes y las tapias que nombra ese archivo. Se puede repetir sin que se acumule nada."""
import json, math, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); P = R + '/public/data/pueblo.json'
d, r = json.load(open(P)), json.load(open(R + '/scripts/repaso25.json')); porId = {e['id']: e for e in d['edificios']}
for i, f in r['fichas'].items():
    e = porId.get(i)
    if e is None: print('sin volumen', i); continue
    q = e.setdefault('fachada', {'m': 'r', 'c': '#d8ccb8', 'k': '#6a5a48'})
    for k, v in f.items():
        if k == 'eje': e['eje'] = v
        elif v == '': q.pop(k, None)
        else: q[k] = v
for t in r['tapias']:
    c = t.get('en') or t['nueva'][:2]; n = [k for k, a in enumerate(d['tapias']) if math.dist(a[:2], c) < .05 or ('p' in t and math.dist(a[:2], t['p'][:2]) < .05)]
    if t.get('quita'):  # delante de esa fachada la foto no enseña ningún muro
        for k in reversed(n): del d['tapias'][k], d['tapiaTipos'][k]
        continue
    if not n and 'nueva' in t: d['tapias'].append(t['nueva']); d['tapiaTipos'].append({}); n = [len(d['tapias']) - 1]
    if not n: print('sin tapia', c); continue
    d['tapiaTipos'][n[0]] = dict(t['t'], sv=1)
    if 'p' in t: d['tapias'][n[0]] = t['p']
json.dump(d, open(P, 'w'), ensure_ascii=False, separators=(',', ':'))
print(f"repaso: {len(r['fichas'])} volúmenes y {len(r['tapias'])} tapias")
F = R + '/scripts/firmes.json'; txt = open(F).read(); f = json.loads(txt); toca = 0
for q in r['firmes']:
    for g in f['firmes']:
        v = [g['p'][k:k + 2] for k in range(0, len(g['p']), 2)]
        if q['de'] in v and q['a'] in v and v.index(q['de']) < v.index(q['a']):
            i, j = v.index(q['de']), v.index(q['a']); g['p'] = sum(v[:i + 1], []) + q['por'] + sum(v[j:], []); toca += 1
if json.dumps(f) != json.dumps(json.loads(txt)): json.dump(f, open(F, 'w'), ensure_ascii=False, separators=(',', ':'))
print('firmes corregidos', toca, 'de', len(r['firmes']))
