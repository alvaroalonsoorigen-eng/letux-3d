"""Pone la fecha de hoy como última actualización en la web, la guía y los datos para buscadores. Se ejecuta en cada publicación."""
import re, os, sys, shutil, datetime, subprocess, json
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
hoy = datetime.date.today().isoformat(); C = json.load(open('scripts/guia.json'))['carpeta'].strip('/').split('/')[-1]
def meta(s):
    m = f'<meta name="actualizado" content="{hoy}" />'
    return re.sub(r'<meta name="actualizado"[^>]*>', m, s) if 'name="actualizado"' in s else s.replace('<meta name="author"', m + '\n    <meta name="author"', 1)
subprocess.run([sys.executable, 'scripts/guia.py'], check=True)
s = meta(open('index.html').read()); assert hoy in s; open('index.html', 'w').write(s)
if os.path.isfile('dist/index.html'):  # la web ya compilada: mismos datos, sin volver a compilar
    L = re.compile(r'<script type="application/ld\+json">.*?</script>', re.S); n = iter(L.findall(s)); d = open('dist/index.html').read()
    assert len(L.findall(s)) == len(L.findall(d)); d = meta(L.sub(lambda _: next(n), d)); assert f'name="actualizado" content="{hoy}"' in d; open('dist/index.html', 'w').write(d)
    shutil.copytree('public/' + C, 'dist/' + C, dirs_exist_ok=True)
    for f in ('sitemap.xml', 'llms.txt'): shutil.copy('public/' + f, 'dist/' + f)
print('actualizado', hoy)
