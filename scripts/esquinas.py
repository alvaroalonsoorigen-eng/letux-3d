"""Último paso de la cadena de datos: esquinas de tapia que quedaban abiertas o con un gancho. Los dos tramos acaban en el mismo punto y `mallaTapias` hace el inglete.
Se puede repetir sin que se acumule nada. No cambia el orden de la lista: de él sale el color de cada tapia."""
import json, math, os, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); P = R + '/public/data/pueblo.json'
d = json.load(open(P)); T = d['tapias']
CAMBIOS = [  # de, a
    # Corral de (399,-180): el quiebro va donde se cruzan las dos paredes.
    ([392.5, -177.5, 393.31, -177.76, 399.4, -179.87, 399.33, -180.17], [392.5, -177.5, 393.31, -177.76, 399.79, -180.27]),
    ([406.9, -181.8, 399.0, -180.1, 399.33, -180.17], [406.9, -181.8, 399.79, -180.27]),
    # Tapia de (137,183): sobraba un garabato entre los dos tramos; queda sin largo, que no se dibuja.
    ([137.37, 182.84, 137.07, 182.7, 136.18, 184.17, 136.69, 183.47, 137.0, 183.6], [137.8, 181.95, 137.8, 181.95]),
    ([134.0, 187.1, 136.9, 183.8], [134.0, 187.1, 137.0, 183.6]),
    # Corral de (-1,147): en la aérea del IGN la esquina es una sola, sin entrante.
    ([4.09, 139.15, -1.3, 147.5, -2.7, 148.4], [4.09, 139.15, -1.3, 147.5]),
    ([-2.7, 148.4, -2.5, 147.2, -6.3, 146.4, -7.5, 145, -9.39, 143.0], [-1.3, 147.5, -6.3, 146.4, -7.5, 145, -9.39, 143.0]),
    ([-2.7, 148.4, -0.4, 151.4], [-1.28, 147.6, -0.4, 151.4]),
    # Portón azul de (278,320) y nave de (106,-67): faltaban 13 cm.
    ([278.0, 320.0, 276.8, 334.5], [277.9, 319.9, 276.8, 334.5]),
    ([106.01, -66.67, 102.11, -63.48], [106, -66.8, 102.11, -63.48])]
igual = lambda a, b: len(a) == len(b) and max(abs(x - y) for x, y in zip(a, b)) < .02
sitio = []
for de, a in CAMBIOS:
    n = [k for k, t in enumerate(T) if igual(t, de) or igual(t, a)]
    if len(n) != 1: sys.exit(f'esquinas: no encuentro una sola tapia {de}: {n}. No se ha escrito nada.')
    sitio.append((n[0], a))
n = sum(not igual(T[k], a) for k, a in sitio)
for k, a in sitio: T[k] = a
if n: json.dump(d, open(P, 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'esquinas: {n} tapias corregidas de {len(CAMBIOS)}')
