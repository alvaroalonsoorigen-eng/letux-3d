"""N19: quita del contorno de hormigón de la plaza (scripts/firmes.json) una lengua de 20 cm que entraba 1,8 m en el solar del palacio. Uso: python3 monumentos-5.py RUTA_DEL_PROYECTO"""
import sys
f = sys.argv[1] + '/scripts/firmes.json'; t = open(f, encoding='utf-8').read()
a, b = '-72.22,15.9,-72.19,15.87,-70.37,15.94,-70.39,15.74,-72.22,15.66', '-72.22,15.9,-72.22,15.66'
if a in t: assert t.count(a) == 1; open(f, 'w', encoding='utf-8').write(t.replace(a, b)); print('quitada')
else: print('ya estaba o ha cambiado el contorno: no se toca nada')
