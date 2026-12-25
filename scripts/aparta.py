"""Aparta los árboles cuya copa atraviesa una tapia o una fachada (repaso28.py) y, con suelo=True, los que tienen el tronco sobre un firme (repaso30.py)."""
import json, math, os
from collections import defaultdict
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')

def dist(x, z, a, b, c, e):
    l = (c - a) ** 2 + (e - b) ** 2 or 1; t = max(0, min(1, ((x - a) * (c - a) + (z - b) * (e - b)) / l))
    return math.hypot(a + (c - a) * t - x, b + (e - b) * t - z)


def cruza(p, q, s):
    o = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); a, b = s[:2], s[2:4]
    return o(p, q, a) * o(p, q, b) < 0 and o(a, b, p) * o(a, b, q) < 0


def dentro(x, z, p):
    s = False
    for k in range(0, len(p), 2):
        if (p[k + 1] > z) != (p[k - 1] > z) and x < (p[k - 2] - p[k]) * (z - p[k + 1]) / (p[k - 1] - p[k + 1]) + p[k]: s = not s
    return s


def aparta(d, suelo=False):
    C, M, V, E = 8, defaultdict(list), defaultdict(list), defaultdict(list)


    def mete(g, s, m):
        for a in range(int((min(s[0], s[2]) - m) // C), int((max(s[0], s[2]) + m) // C) + 1):
            for b in range(int((min(s[1], s[3]) - m) // C), int((max(s[1], s[3]) + m) // C) + 1): g[a, b].append(s)


    for t, q in zip(d['tapias'], d['tapiaTipos']):
        for k in range(0, len(t) - 3, 2): mete(M, (*t[k:k + 4], ((q or {}).get('grueso') or .5) / 2), 6)
    for e in d['edificios'] + (d.get('cobertizos') or []):
        p = e['p']; xs, zs = p[::2], p[1::2]; mete(E, (min(xs), min(zs), max(xs), max(zs), p), 1)
        for k in range(0, len(p), 2): mete(M, (p[k - 2], p[k - 1], p[k], p[k + 1], 0), 6)
    for c in d['calles']:
        p = c['p']
        for k in range(0, len(p) - 3, 3): mete(V, (p[k], p[k + 2], p[k + 3], p[k + 5], (c.get('ancho') or 3) / 2), 12)
    celda = lambda x, z: (int(x // C), int(z // C))
    libre = lambda x, z: min((dist(x, z, *s[:4]) - s[4] for s in M[celda(x, z)]), default=9)
    via = lambda x, z: min((dist(x, z, *s[:4]) - s[4] for s in V[celda(x, z)]), default=12)
    F = defaultdict(list)
    for f in json.load(open(R + '/scripts/firmes.json'))['firmes']:
        p = f['p']; mete(F, (min(p[::2]), min(p[1::2]), max(p[::2]), max(p[1::2]), p, f['h']), 1)
    firme = lambda x, z: any(dentro(x, z, s[4]) and not any(dentro(x, z, h) for h in s[5]) for s in F[celda(x, z)])
    movidos = encogidos = 0; quedan = []
    for a in d['arboles']:
        x, z, r0 = a[:3]
        pisa = suelo and firme(x, z); justo = r0 + .05
        if pisa: justo = min(justo, libre(x, z))  # el que pisa el firme sale a la tierra más cercana sin acercarse más a la pared
        elif a[3] == 3 or libre(x, z) >= r0 * .92: continue  # los cipreses pegados a su tapia son así
        encima = libre(x, z) < .5; cand = []
        for paso in range(1, 6 if suelo and not pisa else 15):  # lo leído en la aérea se queda en su sitio: si no cabe, encoge
            for g in range(24):
                D, w = paso * .3, g * math.pi / 12; X, Z = x + math.cos(w) * D, z + math.sin(w) * D
                if libre(X, Z) < justo or via(X, Z) < min(via(x, z), .8) or any(dentro(X, Z, s[4]) for s in E[celda(X, Z)]) or firme(X, Z): continue
                if not encima and any(cruza((x, z), (X, Z), s) for s in M[celda(x, z)]): continue
                cand.append((D, -via(X, Z), X, Z))
        if cand:  # el que estaba encima del muro se va al lado de dentro, el más lejano de la calle
            D = min(cand)[0]; _, _, X, Z = min((q for q in cand if q[0] < D + (1.5 if encima else .01)), key=lambda q: q[1])
            a[0], a[1] = round(X, 1), round(Z, 1); movidos += 1
        elif pisa: quedan.append((x, z))
        elif libre(x, z) > .45:
            k = libre(x, z) / r0; a[4] = round(a[4] * max(.7, k), 1); a[2] = round(max(.5, r0 * k), 1); encogidos += 1
    return movidos, encogidos, quedan
