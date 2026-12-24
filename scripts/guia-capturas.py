"""Capturas de la guía. NO ejecutar hasta que «main» avise con la compilación definitiva.
Uso: zsh A/turno.sh ~/.local/bin/uv run --with playwright --with pillow python guia-capturas.py <carpeta dist> <carpeta de salida> [ids: solo esas fotos]
Sirve dist en el puerto 5249, abre un navegador propio, hace las fotos de guia.json y lo cierra todo al acabar."""
import sys, os, json, io, functools, threading, http.server
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
A = os.path.dirname(os.path.abspath(__file__)); G = json.load(open(A + '/guia.json')); dist, sal = sys.argv[1:3]; os.makedirs(sal, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 5249), functools.partial(H, directory=dist)); threading.Thread(target=srv.serve_forever, daemon=True).start()
err, fotos = [], []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=metal', '--enable-gpu'])
        try:
            pg = b.new_context(viewport={'width': 1200, 'height': 675}).new_page(); pg.on('pageerror', lambda e: err.append(str(e)[:200]))
            for l in G['lugares']:
                if not l['pos'] or (sys.argv[3:] and l['id'] not in sys.argv[3:]): continue
                pg.goto(f"http://localhost:5249/?pos={l['pos']}&go=1&foto=1"); pg.wait_for_timeout(9000)
                m = Image.open(io.BytesIO(pg.screenshot())).convert('RGB'); f = f"{sal}/{l['id']}.webp"; m.save(f, quality=80, method=6); fotos.append((l['id'], m)); print(l['id'], os.path.getsize(f) // 1024, 'KB')
        finally: b.close()
finally: srv.shutdown()
W = Image.new('RGB', (1640, 465 * ((len(fotos) + 1) // 2)))
for i, (n, m) in enumerate(fotos):
    m = m.resize((816, 459)); ImageDraw.Draw(m).text((8, 440), n, fill='red'); W.paste(m, (i % 2 * 820, i // 2 * 465))
W.save(sal + '/hoja-capturas.jpg', quality=88); print('errores', err)
