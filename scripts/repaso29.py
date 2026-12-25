"""Último paso de la cadena de datos, después de repaso28.py: aplica scripts/repaso29.json. Se puede repetir sin que se acumule nada."""
import json, math, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); P = R + '/public/data/pueblo.json'
d, r = json.load(open(P)), json.load(open(R + '/scripts/repaso29.json'))
for q in r['tapias']:
    k = next(k for k, t in enumerate(d['tapias']) if math.dist(t[:2], q['en']) < .05); d['tapias'][k] = q['p']; d['tapiaTipos'][k].update(q['t'])
ya = {(m[0], m[1]) for m in r['matas']}; d['matas'] = [m for m in d['matas'] if (m[0], m[1]) not in ya] + r['matas']
json.dump(d, open(P, 'w'), ensure_ascii=False, separators=(',', ':'))
print(f"repaso 29: {len(r['tapias'])} pretiles y {len(r['matas'])} matas")
