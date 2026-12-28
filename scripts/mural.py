"""Une las dos mitades del mural del Corralaz en una sola imagen a la medida de la pared (21,9 x 6,65 m). Uso: python3 mural.py izquierda.png derecha.png"""
import sys, os, site; site.addsitedir(site.getusersitepackages())
from PIL import Image
import numpy as np
S, X0, X1, Y0, Y1 = 2.1, 4, 1914, 113, 693
def pon(f, a, b):
    im = Image.open(f).convert('RGB').resize((round((b - a) * S), round(585 * S)), Image.LANCZOS); A = np.asarray(im, float)
    W, H = round((X1 - X0) * S), round((Y1 - Y0) * S); xs = np.clip(np.arange(W) - round((a - X0) * S), 0, A.shape[1] - 1); ys = np.clip(np.arange(H), 0, A.shape[0] - 1); return A[ys][:, xs]
I, D = pon(sys.argv[1], 0, 1040), pon(sys.argv[2], 555, 1920); x = np.arange(I.shape[1]) / S + X0
z = (x > 610) & (x < 790); dif = (D[:, z].mean(1) - I[:, z].mean(1)); k = np.ones(61) / 61
dif = np.stack([np.convolve(np.pad(dif[:, c], 30, 'edge'), k, 'valid') for c in range(3)], 1)[:, None]
cerca = np.clip((x - 100) / 600, 0, 1)[None, :, None]; I = I + dif * 0.5 * cerca; D = D - dif * 0.5 * np.clip((1900 - x) / 1000, 0, 1)[None, :, None]
f = np.clip((x - 615) / 170, 0, 1); f = (f * f * (3 - 2 * f))[None, :, None]; M = Image.fromarray(np.clip(I * (1 - f) + D * f, 0, 255).astype('uint8'))
R = os.path.dirname(os.path.abspath(__file__)) + '/../public/mat/'; print(M.size)
M.resize((4096, 1244), Image.LANCZOS).save(R + 'mural.webp', quality=84, method=6); M.resize((2048, 622), Image.LANCZOS).save(R + 'mural-m.webp', quality=82, method=6)
