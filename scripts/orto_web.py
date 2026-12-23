"""Prepara la ortofoto del IGN (PNOA, CC BY 4.0) como suelo de la web: una fina del casco y otra amplia de los campos."""
import json, math, os, site, sys, urllib.request
sys.path.append(site.getusersitepackages())
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
C = json.load(open(R + '/config.json')); D = json.load(open(R + '/public/data/pueblo.json'))
mg, des = D['metrosPorGrado'], D['orto']['desfase']
lat0, lon0 = D['origen']['lat'], D['origen']['lon']
print(mg, C)
kx = mg.get('lon') or mg.get('x'); kz = mg.get('lat') or mg.get('z')
def lados(o):
    v = {k[0].lower(): o[k] for k in o}
    return v['s'], v['n'], v['o'], v['e']
def caja(s, n, w, e): return [round((w - lon0) * kx - des['dx'], 2), round((lat0 - n) * kz - des['dz'], 2), round((e - w) * kx, 2), round((n - s) * kz, 2)]
s, n, w, e = lados(C['casco']); S, N, W, E = lados(C['entorno'])
a = R + '/data/raw/orto-amplia.jpg'
if not os.path.exists(a):
    an = 4000; al = round(an * (N - S) * kz / ((E - W) * kx))
    if al > 4000: an = round(an * 4000 / al); al = 4000
    u = ('https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:4326'
         f'&BBOX={S},{W},{N},{E}&WIDTH={an}&HEIGHT={al}&FORMAT=image/jpeg')
    b = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'pueblo-3d-local'}), timeout=300).read()
    assert b[:2] == b'\xff\xd8', b[:300]
    open(a, 'wb').write(b)
for nombre, f, t1 in (('orto', R + '/data/raw/orto.jpg', 2560), ('lejos', a, 2048)):
    im = Image.open(f).convert('RGB'); print(nombre, im.size)
    for t, m in ((1024, t1), (512, 1280)): im.resize((m, round(m * im.height / im.width)), Image.LANCZOS).save(f'{R}/public/mat/{t}/{nombre}.webp', quality=66, method=6)
json.dump({'casco': caja(s, n, w, e), 'lejos': caja(S, N, W, E)}, open(R + '/src/mundo/orto.json', 'w'))
