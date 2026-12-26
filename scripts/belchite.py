#!/usr/bin/env python3
"""Pabellón de fiestas y Camino de Belchite: fichas, tapias y la casa del balcón, separada de la nave de piedra (belchite.json).
Último paso de `npm run datos`; se puede repetir sin que se acumule."""
import json, os, sys

RAIZ = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
RUTA = os.path.join(RAIZ, 'public/data/pueblo.json')
crudo = open(RUTA, encoding='utf-8').read(); d = json.loads(crudo)
r = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'belchite.json'), encoding='utf-8'))
por = {e['id']: e for e in d['edificios']}

def error(t): sys.exit('belchite.py: ' + t + '. No se ha escrito nada.')

for i, f in r['fichas'].items():
    if i not in por: error('falta el edificio ' + i)
    por[i].update(f)
for i, p in r['planta'].items():
    if 'at' in por[i]: del por[i]['at']
    por[i]['p'] = p
e = r['escuelas']; f = por[e['id']]['fachada']; f['otras'] = [o for o in f.get('otras', []) if o['frente'] != e['otra']['frente']] + [e['otra']]
n = r['nueva']
if n['id'] in por: por[n['id']].clear(); por[n['id']].update(n)
else: d['edificios'].append(n)
for q in r['tapias']:
    k = [i for i, t in enumerate(d['tapias']) if t[:len(q['de'])] == q['de'] or ('p' in q and t == q['p'])]
    if len(k) != 1: error('no encuentro la tapia ' + str(q['de']))
    if 'p' in q: d['tapias'][k[0]] = q['p']
    d['tapiaTipos'][k[0]] = q.get('t', d['tapiaTipos'][k[0]])
for a in r['arboles_fuera']: d['arboles'] = [t for t in d['arboles'] if t[:2] != a]
nuevo = json.dumps(d, ensure_ascii=False, separators=(',', ':'))
if nuevo == crudo: print('belchite: ya estaba'); sys.exit()
open(RUTA, 'w', encoding='utf-8').write(nuevo); print('belchite: aplicado')
