"""Altura real de cada edificio con el modelo de superficies normalizado del IGN (vuelo láser PNOA, 2,5 m).
Descarga data/raw/mdsn_e.tif si falta y deja data/raw/alturas.json: id -> [mediana, percentil 85, muestras]."""
import json, os, struct, array, sys, urllib.request
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
T = R + '/data/raw/mdsn_e.tif'
URL = ('https://wcs-mds.idee.es/mds?SERVICE=WCS&REQUEST=GetCoverage&VERSION=2.0.1&COVERAGEID=mdsn_e025'
       '&SUBSETTINGCRS=http://www.opengis.net/def/crs/EPSG/0/4258&SUBSET=Lat(41.2495,41.2600)&SUBSET=Long(-0.8095,-0.7960)&FORMAT=image/tiff')
if not os.path.exists(T): open(T, 'wb').write(urllib.request.urlopen(URL, timeout=90).read())
b = open(T, 'rb').read()
n, = struct.unpack_from("<H", b, struct.unpack_from("<I", b, 4)[0])
o = struct.unpack_from('<I', b, 4)[0] + 2
tag = {}
F = {1: 'B', 2: 's', 3: 'H', 4: 'I', 11: 'f', 12: 'd'}
for k in range(n):
    t, ty, c, _ = struct.unpack_from('<HHII', b, o + 12 * k)
    if ty not in F: continue
    s = struct.calcsize(F[ty]) * c
    p = o + 12 * k + 8 if s <= 4 else struct.unpack_from('<I', b, o + 12 * k + 8)[0]
    tag[t] = b[p:p + c] if ty == 2 else struct.unpack_from(f'<{c}{F[ty]}', b, p)
W, H = tag[256][0], tag[257][0]
raw = b''.join(b[x:x + y] for x, y in zip(tag[273], tag[279]))
fmt = tag.get(339, (1,))[0]
f = struct.unpack(f'<{W * H}' + {1: 'H', 2: 'h', 3: 'e'}[fmt], raw)
if '-v' in sys.argv: print('formato', fmt, W, H, tag.get(33550), tag.get(33922), 'min', min(f), 'max', max(f))
sx, sy = tag[33550][:2]; X0, Y0 = tag[33922][3:5]
d = json.load(open(R + '/public/data/pueblo.json')); og, mg = d['origen'], d['metrosPorGrado']
def dentro(x, z, p):
    s = False
    for i in range(0, len(p), 2):
        xa, za, xb, zb = p[i], p[i + 1], p[i - 2], p[i - 1]
        if (za > z) != (zb > z) and x < (xb - xa) * (z - za) / (zb - za) + xa: s = not s
    return s
out = {}
for e in d['edificios']:
    p = e['p']; xs, zs, v = p[::2], p[1::2], []
    x = min(xs) + .3
    while x < max(xs):
        z = min(zs) + .3
        while z < max(zs):
            if dentro(x, z, p):
                c = int((og['lon'] + x / mg['lon'] - X0) / sx); r = int((Y0 - (og['lat'] - z / mg['lat'])) / sy)
                if 0 <= c < W and 0 <= r < H: v.append(f[r * W + c])
            z += .7
        x += .7
    v = sorted(a for a in v if 1.5 < a < 60)
    if len(v) > 8: out[e['id']] = [round(v[len(v) // 2], 2), round(v[int(len(v) * .85)], 2), len(v), e.get('plantas')]
json.dump(out, open(R + '/data/raw/alturas.json', 'w'))
print(len(out), 'de', len(d['edificios']), 'edificios con altura medida')
