"""Iconos de la web a partir del escudo de Letux (Anenja, Wikimedia Commons, CC BY-SA 3.0)."""
import site, sys, os; sys.path.append(site.getusersitepackages())
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public') + '/'
e = Image.open(sys.argv[1]).convert('RGBA'); e = e.crop(e.getbbox()); print(e.size)
def en(n, fondo, margen):
    W = Image.new('RGBA', (n, n), fondo); h = round(n * (1 - 2 * margen)); w = round(h * e.width / e.height)
    W.alpha_composite(e.resize((w, h), Image.LANCZOS), ((n - w) // 2, (n - h) // 2)); return W
en(48, (0, 0, 0, 0), 0).save(R + 'favicon-48.png'); en(192, (0, 0, 0, 0), 0).save(R + 'icono-192.png'); en(512, (255, 255, 255, 255), .12).save(R + 'icono-512.png')
en(180, (255, 255, 255, 255), .1).convert('RGB').save(R + 'apple-touch-icon.png')
en(48, (0, 0, 0, 0), 0).save(R + 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
e.resize((186, round(186 * e.height / e.width)), Image.LANCZOS).save(R + 'escudo.webp', quality=90)
