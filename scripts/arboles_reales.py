"""Coloca los árboles con la ortofoto del IGN: uno por cada copa que se ve (mancha oscura y redonda más oscura que su entorno).
Prados, rastrojos y surcos no llevan árboles. Uso: python3 -I scripts/arboles_reales.py [--ver | --separar]  (con --ver no guarda; --separar solo aparta los troncos pegados a muros y calzadas)
Cada árbol: [x, z, radio de copa medido, especie, altura estimada por especie y copa].
Especies: 0 frutal o almendro, 1 frondoso, 2 chopo de ribera, 3 ciprés, 4 pino, 5 olivo."""
import site, sys, json, math, os
sys.path.append(site.getusersitepackages())
from PIL import Image, ImageChops, ImageDraw, ImageFilter
Image.MAX_IMAGE_PIXELS = None
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P = R + '/public/data/pueblo.json'
d = json.load(open(P)); X0, Z0, AN, AL = json.load(open(R + '/src/mundo/orto.json'))['casco']; df = d['orto']['desfase']
# Tronco a un metro o más de fachadas, tapias, pretiles y calzadas: se aparta lo justo. En un hueco estrecho queda en el sitio más holgado, y solo se quita si ni así libra 0,3 m.
PUENTES = [(-101.5, 16.2, -87.3, 13, 1.7), (-74.2, 254.8, -82.2, 270.7, 3.8), (-351, 418, -360, 408, 3.6)]  # los de src/mundo/puentes.ts
def separa(d, lista):
    G = {}; pol = [e['p'] for e in d['edificios'] + (d.get('cobertizos') or [])]
    def pon(ax, az, bx, bz, w):
        n = int(math.hypot(bx - ax, bz - az) / 8) + 1
        q = {(int((ax + (bx - ax) * k / n) // 8) + a, int((az + (bz - az) * k / n) // 8) + b) for k in range(n + 1) for a in (-1, 0, 1) for b in (-1, 0, 1)}
        for c in q: G.setdefault(c, []).append((ax, az, bx, bz, w))
    for p in pol:
        for i in range(0, len(p), 2): pon(p[i - 2], p[i - 1], p[i], p[i + 1], 0)
    for t in d.get('tapias') or []:
        for i in range(0, len(t) - 2, 2): pon(*t[i:i + 4], 0.2)
    for c in d['calles']:
        p = c['p']
        for i in range(0, len(p) - 3, 3): pon(p[i], p[i + 2], p[i + 3], p[i + 5], (c.get('ancho') or 3) / 2)
    for q in PUENTES: pon(*q[:4], q[4] / 2)
    rio = {}
    for c in d['cauces']:
        p = c['p']
        for i in range(0, len(p) - 3, 3):
            if min(abs(p[i]), abs(p[i + 3])) < 1200: rio[(p[i], p[i + 2], p[i + 3], p[i + 5])] = 1
    def dentro(x, z, p):
        s = False
        for i in range(0, len(p), 2):
            xa, za, xb, zb = p[i], p[i + 1], p[i - 2], p[i - 1]
            if (za > z) != (zb > z) and x < (xb - xa) * (z - za) / (zb - za) + xa: s = not s
        return s
    def peor(x, z, r):
        m = (0, 0, 0)
        for ax, az, bx, bz, w in G.get((int(x // 8), int(z // 8)), ()):
            ux, uz = bx - ax, bz - az; t = max(0, min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz or 1))); vx, vz = x - ax - ux * t, z - az - uz * t; l = math.hypot(vx, vz)
            f = w + 1.05 + 0.06 * r - l
            if f > m[0] + 1e-6: m = (f, vx / l, vz / l) if l > 0.01 else (f, uz / math.hypot(ux, uz), -ux / math.hypot(ux, uz))
        for ax, az, bx, bz in rio:
            if min(ax, bx) - 4 > x or max(ax, bx) + 4 < x or min(az, bz) - 4 > z or max(az, bz) + 4 < z: continue
            ux, uz = bx - ax, bz - az; t = max(0, min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz or 1))); vx, vz = x - ax - ux * t, z - az - uz * t; l = math.hypot(vx, vz) or 0.01
            if 3.3 - l > m[0] + 1e-6: m = (3.3 - l, vx / l, vz / l)
        return m
    out, mov, quita, justo = [], 0, [], []
    for a in lista:
        x, z, r = a[:3]; f0 = peor(x, z, r)[0]
        if f0 > 0:
            op = []
            for k in range(1, 23):  # de cerca a lejos, hasta 4,4 m
                for n in range(24):
                    X, Z = round(x + 0.2 * k * math.cos(n * math.pi / 12), 1), round(z + 0.2 * k * math.sin(n * math.pi / 12), 1); f = peor(X, Z, r)[0]
                    if f < f0 and not any(dentro(X, Z, p) for p in pol if abs(p[0] - X) < 90 and abs(p[1] - Z) < 90): op.append((max(0, round(f, 1)), k, X, Z))
                if op and min(op)[0] == 0: break
            if not op or min(op)[0] > 0.75 + 0.06 * r: quita.append(a); continue
            if min(op)[0] > 0: justo.append((a[:2], min(op)))
            x, z = min(op)[2:]; mov += 1
        out.append([x, z] + a[2:])
    print('troncos apartados', mov, 'quitados', len(quita), quita, 'en hueco estrecho', justo)
    return out
if '--separar' in sys.argv:  # solo aparta los troncos de la lista que ya hay, sin volver a leer la foto
    d['arboles'] = separa(d, d['arboles']); json.dump(d, open(P, 'w'), ensure_ascii=False, separators=(',', ':')); sys.exit()
SO, RG = float(os.environ.get('SO', 58)), float(os.environ.get('RG', 34))
mt = 0.5  # metros por celda
im = Image.open(R + '/data/raw/orto.jpg').convert('RGB').resize((int(AN / mt), int(AL / mt)), Image.LANCZOS)
nx, nz = im.size; L = im.convert('L'); G = lambda i, m: i.filter(ImageFilter.GaussianBlur(m / mt))
cel = lambda x, z: ((x + df['dx'] - X0) / mt, (z + df['dz'] - Z0) / mt)
# Máscaras: 255 edificio o calzada; 'cerca', hasta 5 m de una casa (sombras).
ocup = Image.new('L', (nx, nz), 0); dr = ImageDraw.Draw(ocup)
for e in d['edificios']:
    p = [cel(e['p'][i], e['p'][i + 1]) for i in range(0, len(e['p']), 2)]; dr.polygon(p, fill=255); dr.line(p + p[:1], fill=255, width=3)
for t in d.get('tapias') or []: dr.line([cel(t[i], t[i + 1]) for i in range(0, len(t), 2)], fill=255, width=4)
cerca = ocup.resize((nx // 4, nz // 4), Image.BOX).filter(ImageFilter.MaxFilter(5)).resize((nx, nz)).load()
for c in d['calles']:
    dr.line([cel(c['p'][i], c['p'][i + 2]) for i in range(0, len(c['p']), 3)], fill=255, width=round(((c.get('ancho') or 3) + 1.2) / mt))
for z in d['zonas']:
    if z['tipo'] in ('piscina', 'plaza'): r = z['p']; dr.polygon([cel(r[i], r[i + 1]) for i in range(0, len(r), 2)], fill=255)
for t in d.get('tapias') or []: dr.line([cel(t[i], t[i + 1]) for i in range(0, len(t), 2)], fill=255, width=8)
oc = ocup.load(); col = G(im, 0.8).load(); luz = G(L, 0.7).load()
OCHO = [(math.cos(k * math.pi / 4), math.sin(k * math.pi / 4)) for k in range(8)]; cand = []
for s in (0.8, 1.15, 1.6, 2.2, 3.0):
    D = ImageChops.subtract(G(L, s * 1.7), G(L, s * 0.9), 0.2); M = D.filter(ImageFilter.MaxFilter(3)); a, b = D.load(), M.load(); l_ = G(L, s * 0.5).load()
    for j in range(3, nz - 3):
        for i in range(3, nx - 3):
            v = a[i, j]
            if v < (62 if s < 1 else 46) or v != b[i, j] or oc[i, j]: continue
            r_, g_, b_ = col[i, j]
            if luz[i, j] > (136 if v > 78 and s < 2 else 104 if s < 1.5 or col[i, j][1] > col[i, j][0] else 80) or b_ > g_ + 8 or r_ > g_ + (26 if v > 78 and s < 2 else 12): continue
            if luz[i, j] > 100 and g_ - b_ < 13 or luz[i, j] > 74 and g_ - b_ < 5: continue  # tierra desnuda o gris
            if cerca[i, j] and not (g_ > b_ + 8 and g_ > r_ + 3): continue
            # Copa y no linde, surco ni sombra de tapia: en cada eje hay al menos un lado más claro, y en total seis de ocho.
            q = 1.75 * s / mt; w = [l_[min(nx - 1, max(0, round(i + q * c_))), min(nz - 1, max(0, round(j + q * s_)))] > l_[i, j] + 7 for c_, s_ in OCHO]
            if sum(w) < 6 or not all(w[k] or w[k + 4] for k in range(4)): continue
            cand.append((v * (1 + 0.1 * s), i, j, 1.55 * s, g_ - r_, g_ - b_))
# Vistos a mano en la foto: copas pegadas a las casas que la regla de sombras descarta, y manchas que no son árboles (toldos, coches, camiones).
A_MANO = [(260.5, -213.7, 2.2), (287.7, -229.5, 2.6), (233.6, -192.6, 2), (237.9, -79, 3.6), (265, -122, 2.6), (1, 20, 2.6), (179, 424, 3.8), (162, 445.7, 3.6), (131.6, 441, 4.4), (236.8, 28.4, 3.2), (256, 138, 3.5), (287.5, -70, 2.8), (277, -95, 2.6), (5.35, -17.3, 2.3), (4.95, -4.4, 2.3)]
# Cementerio: cipreses y coníferas vistos en la foto aérea (los de la entrada, también en la foto de la verja). Dentro no se busca nada más: el resto son sepulturas.
CEMENTERIO = [(416, 501, 2.4), (418.6, 509.5, 1.8), (420.6, 519.5, 1.8), (422.4, 526.6, 1.8), (430.6, 520, 2), (433.6, 524.6, 2.4), (402, 508, 2.4), (427, 508, 1.3), (442, 512, 1.3), (446.4, 528.4, 1.2)]
A_MANO += CEMENTERIO
def dentro_(x, z, p):
    s = False
    for i in range(0, len(p), 2):
        xa, za, xb, zb = p[i], p[i + 1], p[i - 2], p[i - 1]
        if (za > z) != (zb > z) and x < (xb - xa) * (z - za) / (zb - za) + xa: s = not s
    return s
NO_SON = [(14, 25), (176, 487), (-3.8, -64.8), (2.5, 61.5), (176, -206), (184, -210), (185, -222)]
cand = [c for c in cand if not any(math.hypot(X0 + c[1] * mt - df['dx'] - x, Z0 + c[2] * mt - df['dz'] - z) < 5 for x, z in NO_SON)]
cem = next((z['p'] for z in d['zonas'] if z['tipo'] == 'cementerio'), [])
cand = [c for c in cand if not (cem and dentro_(X0 + c[1] * mt - df['dx'], Z0 + c[2] * mt - df['dz'], cem))]
cand += [(9999, round(cel(x, z)[0]), round(cel(x, z)[1]), r, 20, 30) for x, z, r in A_MANO]
cand.sort(reverse=True)
# Sotos cerrados: donde las copas se tocan no hay manchas sueltas. Se rellenan las masas muy oscuras y rugosas, con copas cada 5 m.
sua = G(L, 1.6).load(); anc = G(L, 4).load(); rug = G(ImageChops.difference(L, G(L, 1.5)).point(lambda v: min(255, v * 8)), 2.5).load(); masa = []
for j in range(6, nz - 6, 3):
    for i in range(6, nx - 6, 3):
        r_, g_, b_ = col[i, j]
        if sua[i, j] < SO and rug[i, j] > RG and anc[i, j] < SO + 14 and not oc[i, j] and not cerca[i, j] and b_ < g_ + 10 and not (cem and dentro_(X0 + i * mt - df['dx'], Z0 + j * mt - df['dz'], cem)): masa.append((-1000 - sua[i, j], i, j, 3.4, g_ - r_, 20))
masa.sort(); cand += masa
def cauce(x, z):
    m = 99, 0, 0
    for c in d['cauces']:
        p = c['p']
        for k in range(0, len(p) - 3, 3):
            ax, az, ux, uz = p[k], p[k + 2], p[k + 3] - p[k], p[k + 5] - p[k + 2]
            if abs(ax - x) > 60 or abs(az - z) > 60: continue
            t = max(0, min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz or 1))); m = min(m, (math.hypot(x - ax - ux * t, z - az - uz * t), x - ax - ux * t, z - az - uz * t))
    return m
cip = [(a[0], a[1]) for a in d['arboles'] if a[3] == 3] + [(x, z) for x, z, _ in CEMENTERIO]
celdas = {}; out = []
for v, i, j, r, gr, gb in cand:
    x, z = X0 + i * mt - df['dx'], Z0 + j * mt - df['dz']; agua, ux, uz = cauce(x, z)
    if agua < 3.4: q = (3.4 - agua) / (agua or 1); x += ux * q; z += uz * q  # el tronco, en la orilla y no en el agua
    ci, cj = int(x // 6), int(z // 6)
    if any(math.hypot(x - q[0], z - q[1]) < max(2.1, 0.72 * (r + q[2])) for m in (-1, 0, 1) for n in (-1, 0, 1) for q in celdas.get((ci + m, cj + n), ())): continue
    celdas.setdefault((ci, cj), []).append((x, z, r)); t = (math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1
    if any(math.hypot(x - a, z - b) < 4 for a, b in cip): e, h, r = 3, 3 + r * 2.2, min(r, 1.5)
    elif 300 < x < 402 and 15 < z < 118: e, h = 4, 2.2 + r * 1.5
    elif gr < 5 and gb < 16 and r < 3.2 and agua > 25: e, h = 5, 1.7 + r * 0.85
    elif agua < 24 and r > 2: e, h = 2, 4 + r * 2.6
    elif r > 2.4: e, h = 1, 2.5 + r * 1.6
    else: e, h = 0, 1.6 + r * 0.95
    if e == 5 and r < 1.4 and -60 < x < 330 and -280 < z < 170: continue  # en el casco, eso son matas y sombras de tapia
    out.append([round(x, 1), round(z, 1), round(r * (0.92 + 0.16 * t), 1), e, round(h * (0.88 + 0.24 * t), 1)])
print('antes', len(d['arboles']), 'ahora', len(out), 'candidatos', len(cand), {k: sum(a[3] == k for a in out) for k in range(6)})
d['arboles'] = separa(d, out)
if '--ver' in sys.argv: json.dump(d, open(sys.argv[-1], 'w'))
else: json.dump(d, open(P, 'w'), ensure_ascii=False, separators=(',', ':'))
