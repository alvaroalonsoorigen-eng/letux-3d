#!/usr/bin/env python3
"""Fichas de la Plaza de España cotejadas con Street View (enero de 2025) y con la planta del Catastro. Alturas estimadas.
Último paso de `npm run datos`; se puede repetir sin que se acumule. La 4096616 no se toca: su color es de una foto de abril de 2026."""
import json, os, sys

RAIZ = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..'))
RUTA = os.path.join(RAIZ, 'public/data/pueblo.json')
FICHAS = {
    '4096620XL8649E_part1': {'h': 'V@1.56:1.2:0:.95:2.25 P@3.65:.85:0:.05:2.2 V@2.48:1.03:0:3.75:4.9'},
    '4096619XL8649E_part2': {'h': 'P@1.2:.8:0:.05:2.15 V@.89:.65:0:3:4.1 v@2.23:.75:0:5.4:6.6', 'k': '#5a3526'},
    '4096618XL8649E_part1': {'h': 'P@.8:.75:0:.05:2.1 B@.8:.9:1.3:2.85:4.95 v@.9:.45:0:6.2:6.75'},
    '4096621XL8649E_part1': {'h': 'G@5.13:3.46:0:.02:3', 'c': '#dccbc1', 'z': 1, 'zc': '#c9aaa0', 'zh': 0.9, 'at': 3.5},
    '4096615XL8649E_part4': {'h': 'P@.8:.9:0:.05:2.25 v@2.65:1.3:0:1:2.4 B@1.55:1.05:1.75:2.95:5.05 v@1.6:.6:0:5.8:6.35'},  # su reja, clara y con nudos dorados, va en plazadetalle.ts
    '4096614XL8649E_part2': {'h': 'v@1.0:1.2:0:.8:2.05 P@2.95:.95:0:.05:2.1 v@2.32:.85:0:3.85:5.15 v@2.53:.8:0:5.9:6.95'},
    '4096613XL8649E_part3': {'h': 'S@1.27:1.27:0:1:2.15 P@2.95:.86:0:.05:2.15 V@1.68:1.47:0:3.45:4.9 v@1.76:.9:0:6:6.5', 'no': None},
    '4096718XL8649E_part1': {'h': 'G@1.43:2.72:0:.02:2.5'},
    '4096719XL8649E_part4': {'h': 'P@1.2:.95:0:.02:2.1 R@3.05:1.2:0:1.1:2.45 V@2.45:1.35:0:3.95:5.35', 'c': '#a3aab4', 'c2': '#aba69b'},
    '4096802XL8649E_part1': {'c': '#e4d8b9'},
}
OTRAS = {'4096802XL8649E_part1': {'R@5.92:1.09': 'R@5.92:1.09:0:1:2.2 v@5.05:.75:0:5.8:6.9'}}
ARBOLES = [([-15, -29.5], [-14.4, -29.05]), ([-21, -30.2], [-20.76, -28.93]), ([2.9, -4.4], [3.2, -4.35])]  # al centro de su alcorque

d = json.load(open(RUTA, encoding='utf-8'))
por = {e['id']: e for e in d['edificios']}
n = 0
for i, f in FICHAS.items():
    q = por[i].setdefault('fachada', {})
    for k, v in f.items():
        if q.get(k) != v:
            n += 1
            if v is None: del q[k]
            else: q[k] = v
for i, f in OTRAS.items():
    for o in por[i]['fachada'].get('otras', []):
        if o['h'] in f:
            o['h'] = f[o['h']]; n += 1
for a, b in ARBOLES:
    for t in d['arboles']:
        if t[0] == a[0] and t[1] == a[1]:
            t[0], t[1] = b; n += 1
# Murete del palacio: enfoscado, con el escalón a 3,1 m del extremo norte (tramo sur 0,2 m más alto). La piedra del pie va en plazadetalle.ts.
COMUN = {'tipo': 'tapial', 'marco': 3, 'color': '#a88a64', 'remate': 'nada', 'grueso': 0.4, 'teja': False, 'porton': 'no', 'sv': 1}
for ini, tramo, alto in (([-13.4, 9.3], [-13.4, 9.3, -13.1, 12.4], 1.0), ([-13.1, 12.4], [-13.1, 12.4, -12.2, 16.2, -11.78, 18.75], 1.2)):
    k = next((i for i, t in enumerate(d['tapias']) if t[:2] == ini), None)
    if k is None:
        k = len(d['tapias']); d['tapias'].append([]); d['tapiaTipos'].append({})
    if d['tapias'][k] != tramo or d['tapiaTipos'][k] != {**COMUN, 'alto': alto}:
        d['tapias'][k] = tramo; d['tapiaTipos'][k] = {**COMUN, 'alto': alto}; n += 1
if n:
    json.dump(d, open(RUTA, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('plaza de España:', n, 'cambios')
