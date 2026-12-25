"""Último paso de la cadena de datos, después de repaso27.py: aplica scripts/repaso28.json (verja de la escuela y fichas) y aparta los árboles cuya copa
atravesaba una tapia o una fachada: se corren lo justo y, si no caben, encogen. Se puede repetir sin que se acumule nada."""
import json, math, os
from aparta import aparta
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); P = R + '/public/data/pueblo.json'
d, r = json.load(open(P)), json.load(open(R + '/scripts/repaso28.json'))
for t in r['nuevas']:
    n = [k for k, a in enumerate(d['tapias']) if len(a) >= 4 and math.dist(a[:4], t['nueva'][:4]) < .03]
    if n: d['tapias'][n[0]], d['tapiaTipos'][n[0]] = t['nueva'], t['t']
    else: d['tapias'].append(t['nueva']); d['tapiaTipos'].append(t['t'])
porId = {e['id']: e for e in d['edificios']}
for i, f in r['fichas'].items(): porId[i]['fachada'].update(f)
movidos, encogidos, _ = aparta(d)
json.dump(d, open(P, 'w'), ensure_ascii=False, separators=(',', ':'))
print(f"repaso 28: {len(r['nuevas'])} tramos de verja, {len(r['fichas'])} fichas, {movidos} árboles apartados y {encogidos} encogidos")
