"""Alrededores del torreón de Lazán: retira las tapias que no existen en la foto de la calle (enero de 2025), que ahora se levantan en src/mundo/ruina.ts, y planta el matorral de la ladera. Se puede repetir."""
import json, os, random
J = os.path.dirname(os.path.abspath(__file__)) + '/../public/data/pueblo.json'; d = json.load(open(J))
FUERA = [(-70.6, 9.8), (-63.2, 55.8), (-63.25, 55.79), (-28.5, 44.4), (-28.53, 44.37), (-72.1, 14.8), (-71.9, 10.5)]
T, K = [], []
for t, k in zip(d['tapias'], d['tapiaTipos']):
    if any(abs(t[0] - a) < 0.12 and abs(t[1] - b) < 0.12 for a, b in FUERA): continue
    if abs(t[0] + 55.7) < 0.12 and abs(t[1] + 18.9) < 0.12: t = t[:4]
    T.append(t); K.append(k)
print('tapias:', len(d['tapias']), 'a', len(T)); d['tapias'], d['tapiaTipos'] = T, K
def dentro(x, z, p):
    s = False
    for a in range(0, len(p), 2):
        xa, za, xb, zb = p[a], p[a + 1], p[a - 2], p[a - 1]
        if (za > z) != (zb > z) and x < (xb - xa) * (z - za) / (zb - za) + xa: s = not s
    return s
# Zonas de matorral leídas en la foto: contorno, metros entre matas, talla menor y mayor.
Z = [([-69.4, 0, -60, -0.5, -55.2, 3.5, -57, 13, -62, 14, -68.4, 10], 1.05, 1.2, 2.4), ([-66, 14.5, -58, 13, -58.8, 27, -59.8, 33, -67.2, 33, -68.6, 24], 1.15, 1.1, 2.3),
     ([-67, 33, -60, 33, -61.4, 42, -65, 48, -66.2, 42], 1.15, 1.05, 1.9), ([-63.5, 50.8, -54, 49.6, -40, 45.4, -31, 44.4, -40.5, 46, -54, 51.2, -62.6, 54.4], 1.2, 1.05, 1.5), ([-71, 1, -68.8, 1, -68, 12, -66.4, 27, -69.8, 26.6, -71, 14], 2.1, 1.0, 1.4), ([-71, -13, -59, -13, -58.6, -2.2, -70, -3], 2, 1.3, 2.2), ([-56.6, 30.5, -51, 30.5, -51, 44, -56, 44], 3.4, 1.05, 1.3)]
r = random.Random(28); viejas = [m for m in d.get('matas') or [] if not any(dentro(m[0], m[1], z[0]) for z in Z)]; n = []
for p, paso, a, b in Z:
    x0, x1, z0, z1 = min(p[::2]), max(p[::2]), min(p[1::2]), max(p[1::2]); z = z0
    while z < z1:
        x = x0
        while x < x1:
            u, v = x + r.uniform(-.7, .7) * paso, z + r.uniform(-.7, .7) * paso
            if dentro(u, v, p) and r.random() < .8:
                n.append([round(u, 2), round(v, 2), round(a + (b - a) * r.random() ** 1.6, 2)])
                for _ in range(2): n.append([round(u + r.uniform(-1, 1), 2), round(v + r.uniform(-1, 1), 2), r.choice([0, 0.9, 1])])
            x += paso
        z += paso
d['matas'] = viejas + [m for m in n if any(dentro(m[0], m[1], z[0]) for z in Z)]
print('matas de la ladera:', len(d['matas']) - len(viejas))
# Almacén del Corralaz: el alero, a la altura que da la foto de la pared del mural.
for e in d['edificios']:
    if e['id'].startswith('4195406'): e['at'] = 5.85
# Los muros automáticos del borde de la calle tapaban la ladera: aquí mandan los de ruina.ts.
C = [[-70, z, 7.5] for z in range(-12, 48, 6)] + [[-66, 52, 7], [-60, 55, 6.5], [-52, 51.5, 5.5], [-45, 48.5, 5], [-38, 46.3, 5], [-32, 45, 4]]
d['sinContencion'] = [q for q in d.get('sinContencion') or [] if q not in C] + C
json.dump(d, open(J, 'w'), ensure_ascii=False, separators=(',', ':'))
