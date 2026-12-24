"""Ajustes de calles y tapias sobre public/data/pueblo.json. Va siempre después de retocar.py y se puede repetir.
1) quita la casa derribada de la Ronda; 2) centra los ejes que pisaban una casa; 3) une a su cierre los trozos de tapia sin foto o los quita."""
import json, math, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); J = R + '/public/data/pueblo.json'
d = json.load(open(J))
# 4095201 (Ronda del Aguasvivas): en la foto aérea del IGN hay calzada seguida y coches aparcados en su sitio.
d['edificios'] = [e for e in d['edificios'] if not e['id'].startswith('4095201')]
EJES = {980668054: [(42, -16.4), (41.5, -9), (41.2, -5), (40.2, 0), (38.8, 8), (35.1, 27)]}
g = d['terreno']['casco']
import struct
v = struct.unpack_from('<%dh' % (g['nx'] * g['nz']), open(R + '/public/data/terreno.bin', 'rb').read(), g['offset'])
cota = lambda x, z: v[round((z - g['z0']) / g['paso']) * g['nx'] + round((x - g['x0']) / g['paso'])] / 10
for c in d['calles']:
    if c['id'] in EJES: c['p'] = [w for x, z in EJES[c['id']] for w in (x, cota(x, z), z)]

def cerca(p, a, b):
    ex, ez = b[0] - a[0], b[1] - a[1]; t = max(0, min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / (ex * ex + ez * ez or 1)))
    q = (a[0] + ex * t, a[1] + ez * t); return math.dist(p, q), q
casas = [(e['p'][k:k + 2], (e['p'] * 2)[k + 2:k + 4]) for e in d['edificios'] for k in range(0, len(e['p']), 2)]
# Tapias vistas en la foto que se quitan o cambian a mano: principio de la tapia -> nuevo trazado (None: fuera).
MANO = json.load(open(R + '/scripts/tapias_mano.json')) if os.path.exists(R + '/scripts/tapias_mano.json') else {}
# 'mirada': ya pasó por aquí; una segunda pasada no la toca.
vista = lambda b: b.get('sv') or b.get('vista') or b.get('mirada')
T = [[list(t), dict(b)] for t, b in zip(d['tapias'], d['tapiaTipos'])]
for q in MANO.get('quita', []): T = [w for w in T if math.dist(w[0][:2], q) > .3]
for c in MANO.get('pon', []): T = [w for w in T if not (w[1].get('mano') and math.dist(w[0][:2], c['p'][:2]) < .05)] + [[c['p'], dict({k: w for k, w in c.items() if k not in ('p', 'n')}, sv=1, mano=1)]]
def largo(t): return sum(math.dist(t[k:k + 2], t[k + 2:k + 4]) for k in range(0, len(t) - 2, 2))
def apoyo(i, p):
    o = min((cerca(p, a, b) for a, b in casas), default=(99, p))
    for j, (t, _) in enumerate(T):
        if j != i and t: o = min([o] + [cerca(p, t[k:k + 2], t[k + 2:k + 4]) for k in range(0, len(t) - 2, 2)], key=lambda q: q[0])
    return o
unidas = quitadas = 0
# Una tapia sin foto pegada a la pared de una casa tapa ventanas y no cierra nada: ese tramo sobra.
def despega(t):
    P = [t[:2]]
    for k in range(0, len(t) - 2, 2):
        a, b = t[k:k + 2], t[k + 2:k + 4]; n = max(1, math.ceil(math.dist(a, b) / .5)); P += [[a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n] for i in range(1, n + 1)]
    def pegado(p, u):
        for a, b in casas:
            D, _ = cerca(p, a, b)
            if D < .95:
                l = math.dist(a, b) or 1
                if l > 1 and abs(((b[0] - a[0]) * u[0] + (b[1] - a[1]) * u[1]) / l) > .9: return True
        return False
    ok = []
    for i, p in enumerate(P):
        a, b = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]; l = math.dist(a, b) or 1; ok.append(not pegado(p, ((b[0] - a[0]) / l, (b[1] - a[1]) / l)))
    if sum(ok) >= len(ok) - 3: return [t]
    o, u = [], []
    for p, v in list(zip(P, ok)) + [(None, False)]:
        if v: u.append(p)
        else:
            if len(u) > 5: o.append([round(w, 2) for q in (u[::5] + ([u[-1]] if (len(u) - 1) % 5 else [])) for w in q])
            u = []
    return o
n0 = sum(largo(t) for t, b in T); T = [[q, b] for t, b in T for q in ([t] if vista(b) else despega(t))]
print(f'{n0 - sum(largo(t) for t, b in T):.0f} m de tapia sin foto pegada a casas, fuera')
for vuelta in range(3):
    for i, (t, b) in enumerate(T):
        if not t or vista(b) or b.get('unida'): continue
        # Puntos repetidos fuera, y un cierre que vuelve sobre sí mismo no es un trozo suelto.
        L = largo(t); sueltos = 0; cambio = False
        for fin in (0, 1):
            p = t[-2:] if fin else t[:2]; q = t[-4:-2] if fin else t[2:4]; D, w = apoyo(i, p)
            if D < .3: continue
            u = ((p[0] - q[0]), (p[1] - q[1])); l = math.hypot(*u) or 1; cos = ((w[0] - p[0]) * u[0] + (w[1] - p[1]) * u[1]) / l / (D or 1)
            if D <= 1.4 or (D <= 2.8 and cos > .5):
                w = [round(w[0], 2), round(w[1], 2)]
                if fin: t += w
                else: t[:0] = w
                cambio = True
            else: sueltos += 1
        unidas += cambio
        # Un trozo corto que sigue con un extremo al aire no cierra nada y ninguna foto lo respalda.
        if vuelta == 2 and ((sueltos == 2 and L < 12) or (sueltos == 1 and L < 5)): T[i][0] = None; quitadas += 1
T = [w for w in T if w[0]]
for t, b in T:
    if not vista(b): b['mirada'] = 1
# Portones vistos en las fotos del Catastro: van en la tapia que pasa por su centro.
F = R + '/scripts/tapias_portones.json'; puestos = 0
for q in (json.load(open(F))['portones'] if os.path.exists(F) else []):
    c = q['porton_en']; t, b = min(T, key=lambda w: min(cerca(c, w[0][k:k + 2], w[0][k + 2:k + 4])[0] for k in range(0, len(w[0]) - 2, 2)))
    if min(cerca(c, t[k:k + 2], t[k + 2:k + 4])[0] for k in range(0, len(t) - 2, 2)) > .8 or largo(t) < q['porton_w'] + .1: print('sin sitio para el portón', q['n']); continue
    # El tramo del portón va recto: fuera los quiebros que le caen dentro, o el motor no lo dibuja.
    n = t[:2] + [v for k in range(2, len(t) - 2, 2) if math.dist(t[k:k + 2], c) > q['porton_w'] / 2 + .3 for v in t[k:k + 2]] + t[-2:]; t[:] = n
    b.update({k: q[k] for k in ('porton', 'porton_en', 'porton_w', 'porton_h')}, **q.get('tapia', {}), sv=1); puestos += 1
print(puestos, 'portones puestos')
d['tapias'], d['tapiaTipos'] = [t for t, _ in T], [b for _, b in T]
# Muro de contención que el relieve inventaba en la isleta de Goya con Fueros: en la foto aérea no hay muro.
if [57, -54, 9] not in d.setdefault('sinContencion', []): d['sinContencion'].append([57, -54, 9])
json.dump(d, open(J, 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'{unidas} extremos de tapia unidos, {quitadas} trozos sueltos fuera, {len(T)} tapias')
