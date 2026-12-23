"""Descarga materiales fotográficos y cielo de Poly Haven (CC0) y los prepara para la web.

Cada material se guarda dividido por su color medio: así la casa pone su color real y la foto pone el grano.
  public/mat/<talla>/c<capa>.webp   grano (relación con el color medio, gamma 2.2, tope 2.5)
  public/mat/<talla>/n<capa>.webp   relieve en rojo y verde, rugosidad en azul
"""
import io, json, os, site, sys, urllib.request
sys.path.append(site.getusersitepackages())
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
CRUDO, SALIDA = os.path.join(RAIZ, 'data/raw/materiales'), os.path.join(RAIZ, 'public/mat')
# El orden es el número de capa que usa src/mundo/aparejo.ts.
CAPAS = ['grey_plaster_03', 'cracked_concrete_wall', 'large_sandstone_blocks_01', 'old_stone_wall', 'brick_wall_006', 'plaster_brick_pattern',
         'clay_roof_tiles', 'old_planks_02', 'concrete_floor_worn_001', 'asphalt_02', 'brick_pavement_02', 'dirt', 'sparse_grass', 'coral_stone_wall', 'wood_chips']
CIELO = 'kloofendal_48d_partly_cloudy_puresky'
H = {'User-Agent': 'pueblo-3d-local'}

def baja(url, a):
    if not os.path.exists(a):
        b = urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=120).read()
        with open(a, 'wb') as f: f.write(b)
    return a

def api(k): return json.loads(urllib.request.urlopen(urllib.request.Request('https://api.polyhaven.com/files/' + k, headers=H), timeout=60).read())

# Capas que también se guardan a 2048 (2K) para Santiago Mínguez y la plaza.
FINAS = {0, 2, 3, 8}

def capa(ik, res='1k', tallas=(1024, 512)):
    i, k = ik
    f = None
    r = {}
    for n, claves in (('c', ('Diffuse', 'diffuse')), ('n', ('nor_gl',)), ('r', ('Rough', 'rough')), ('a', ('AO', 'ao'))):
        a = os.path.join(CRUDO, f'{k}_{n}.jpg' if res == '1k' else f'{k}_{n}_{res}.jpg')
        if not os.path.exists(a):
            f = f or api(k)
            c = next((q for q in claves if q in f), None)
            if not c: r[n] = None; continue
            baja(f[c][res]['jpg']['url'], a)
        r[n] = Image.open(a).convert('RGB')
    col = r['c']
    chico = col.resize((64, 64), Image.BOX).getdata()
    lin = lambda v: (v / 255) ** 2.2
    med = [sum(lin(p[q]) for p in chico) / len(chico) for q in range(3)]
    gris = sum(med) / 3
    bandas = []
    ao = r['a'].split()[0] if r['a'] else None
    for q, b in enumerate(col.split()):
        m = med[q] * 0.75 + gris * 0.25
        bandas.append(b.point([min(255, round(255 * min(1, lin(v) / m / 2.5) ** (1 / 2.2))) for v in range(256)]))
    grano = Image.merge('RGB', bandas)
    if ao:
        from PIL import ImageChops
        s = ao.point([round(255 * (0.35 + 0.65 * v / 255) ** (1 / 2.2)) for v in range(256)])
        grano = ImageChops.multiply(grano, Image.merge('RGB', (s, s, s)))
    nx, ny, _ = r['n'].split()
    rel = Image.merge('RGB', (nx, ny, r['r'].split()[0] if r['r'] else Image.new('L', nx.size, 230)))
    for t in tallas:
        os.makedirs(f'{SALIDA}/{t}', exist_ok=True)
        grano.resize((t, t), Image.LANCZOS).save(f'{SALIDA}/{t}/c{i}.webp', quality=74, method=6)
        rel.resize((t, t), Image.LANCZOS).save(f'{SALIDA}/{t}/n{i}.webp', quality=80, method=6)
    return k, [round(v, 3) for v in med]

def cielo():
    a = baja(api(CIELO)['tonemapped']['url'], os.path.join(CRUDO, 'cielo.jpg'))
    im = Image.open(a).convert('RGB')
    for t, w in ((1024, 4096), (512, 2048)): im.resize((w, w // 2), Image.LANCZOS).save(f'{SALIDA}/{t}/cielo.webp', quality=82, method=6)
    p = im.resize((512, 256), Image.BOX); d = list(p.convert('L').getdata()); m = max(d)
    top = [n for n, v in enumerate(d) if v >= m - 1]
    return 'cielo: sol en u=%.3f v=%.3f' % (sum(n % 512 for n in top) / len(top) / 512, sum(n // 512 for n in top) / len(top) / 256)

if __name__ == '__main__':
    os.makedirs(CRUDO, exist_ok=True)
    with ThreadPoolExecutor(5) as ex:
        if '--2k' not in sys.argv:
            for r in ex.map(capa, enumerate(CAPAS)): print(r)
        for r in ex.map(lambda q: capa(q, '2k', (2048,)), [q for q in enumerate(CAPAS) if q[0] in FINAS]): print('2k', r)
    if '--2k' not in sys.argv: print(cielo())
