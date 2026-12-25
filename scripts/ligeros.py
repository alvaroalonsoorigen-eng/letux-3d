"""Fotos ligeras con las que se entra al pueblo; las de siempre las sustituyen en cuanto bajan. Sale de public/mat/512 y va a public/mat/ini.
Uso: uv run --no-project --with pillow python scripts/ligeros.py  (lo llama solo scripts/cocer.mjs cuando cambian las fotos)."""
import glob, os
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'mat'); T = 256
n = len(glob.glob(R + '/512/c[0-9]*.webp')); os.makedirs(R + '/ini', exist_ok=True)
hoja = Image.new('RGB', (7 * T, -(-2 * n // 7) * T))
for i in range(2 * n): hoja.paste(Image.open(f"{R}/512/{'c' if i < n else 'n'}{i % n}.webp").convert('RGB').resize((T, T), Image.LANCZOS), (i % 7 * T, i // 7 * T))
hoja.save(R + '/ini/hoja.webp', quality=45, method=6)
for k in ('orto', 'lejos'):
    f = Image.open(f'{R}/512/{k}.webp').convert('RGB'); f.resize((f.width // 2, f.height // 2), Image.LANCZOS).save(f'{R}/ini/{k}.webp', quality=45, method=6)
print('fotos ligeras:', ', '.join(f"{k} {os.path.getsize(R + '/ini/' + k + '.webp') // 1024} KB" for k in ('hoja', 'orto', 'lejos')))
