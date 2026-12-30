#!/usr/bin/env python3
"""Ayuntamiento y casas pegadas, según las fotos del 5 de abril de 2026 (Juan Emilio Prades Bel, Wikimedia Commons, CC BY 4.0; solo como referencia)
y Street View de enero de 2025. Alturas por proporción con la fachada medida en el Catastro. Va el último de `npm run datos` y se puede repetir."""
import json, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public/data/pueblo.json')
d = json.load(open(R, encoding='utf-8')); por = {e['id']: e for e in d['edificios']}
NARANJA = {'c': '#e0a066', 'zc': 'piedra', 'qc': '#c9936f', 'zh': 0.72, 'rc': '#efe4c2', 'at': 6.6}
F = {
    # Costado y trasera enfoscados: el costado se ve en Street View; la trasera no sale en ninguna foto y va lisa.
    '4096617XL8649E_part1': {'m': 'y', 'c': '#c26a45', 'otras': [{'frente': [-12.3, -48.1, -14.6, -34.1], 'h': '', 'c': '#9b8b78', 'm': 'r'}, {'frente': [-5.9, -47.3, -12.3, -48.1], 'h': '', 'c': '#9b8b78', 'm': 'r'}]},
    # Cochera de la izquierda: teja con el agua a la plaza, canalón y portón de chapa nervada con puerta de paso. La pendiente es estimada.
    '4096621XL8649E_part1': {'tj': 1, 'pd': 0.27, 'vu': 0.22, 'al': 'no', 'po': 'chapa:0.67', 'k': '#a9b0b3', 'c': '#e2cfc8'},
    # Una sola casa pintada de naranja, con el alero a la altura del Ayuntamiento.
    '4096616XL8649E_part3': {**NARANJA, 'k': '#4a3626', 'kp': '#3f3630', 'h': 'P@2.3:.85:0:.05:2.15 B@2.3:1.1:1.85:2.7:4.68 v@2.3:.6:0:5.45:5.95'},
    '4096615XL8649E_part4': {**NARANJA, 'h': 'P@.8:.9:0:.05:2.25 v@2.65:1.3:0:1:2.4 B@1.55:1.05:1.75:2.7:4.68 v@1.6:.6:0:5.45:5.95'},
}
for i, f in F.items():
    por[i]['fachada'].update(f)
    if 'at' in f: por[i]['at'] = f['at']
# El árbol de delante, desmochado: lo levanta plaza.ts (especie 9).
for t in d['arboles']:
    if abs(t[0] + 14.4) < 0.7 and abs(t[1] + 29.05) < 0.7: t[:] = [-14.4, -29.05, 0.9, 9, 3.3]
json.dump(d, open(R, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('ayuntamiento: fichas y árbol puestos')
