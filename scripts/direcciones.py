"""Pide al Catastro (servicio público) la calle y el número de cada parcela. Guarda data/raw/direcciones.json."""
import json, os, urllib.request
from concurrent.futures import ThreadPoolExecutor
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A = R + '/data/raw/direcciones.json'
U = 'https://ovc.catastro.meh.es/OVCServWeb/OVCWcfCallejero/COVCCallejero.svc/json/Consulta_DNPRC?RefCat='
ks = [k for k in json.load(open(R + '/scripts/fachadas.json'))]
D = json.load(open(A)) if os.path.exists(A) else {}
def busca(o, c):
    if isinstance(o, dict):
        for k, v in o.items():
            if k == c: return v
            r = busca(v, c)
            if r is not None: return r
    elif isinstance(o, list):
        for v in o:
            r = busca(v, c)
            if r is not None: return r
def uno(k):
    try:
        j = json.loads(urllib.request.urlopen(urllib.request.Request(U + k, headers={'User-Agent': 'pueblo-3d-local'}), timeout=25).read())
        d = busca(j, 'dir') or {}
        return k, [d.get('tv'), d.get('nv'), d.get('pnp')]
    except Exception as e: return k, str(e)[:60]
if __name__ == '__main__':
    with ThreadPoolExecutor(6) as ex:
        for k, v in ex.map(uno, [k for k in ks if not isinstance(D.get(k), list)]): D[k] = v
    json.dump(D, open(A, 'w'), ensure_ascii=False)
    from collections import Counter
    print(Counter(f'{v[0]} {v[1]}' if isinstance(v, list) else v for v in D.values()).most_common(50))
