# Letux 3D

Letux (Campo de Belchite, Zaragoza) en 3D para pasear desde el navegador del móvil o del ordenador.

- **Web:** https://alvaroalonsoorigen-eng.github.io/letux-3d/
- **Base:** proyecto abierto [pueblo-3d de noentiendox](https://github.com/noentiendox/pueblo-3d). Versión 1 y versión hiperrealista: 23 de diciembre de 2026.

## Abrirlo sin internet
Doble clic en `Abrir Letux 3D.command` (o en `Letux 3D.html`, que es un solo archivo y se puede enviar). Lleva las texturas en su versión ligera. La versión 1 está guardada en `versiones/`.

| Tecla | Qué hace |
|---|---|
| W A S D o flechas | Andar |
| Ratón | Mirar |
| Mayúsculas | Correr |
| L | Lugares: saltar a una zona |
| V | Vista aérea |
| R | Ir rápido |
| M | Plano grande |
| Esc | Soltar el ratón |

En el móvil: mando de la derecha para andar y arrastrar en cualquier otro punto para mirar. El botón «Cómo jugar» lo explica.

## Qué es real y qué es aproximado
- **Real:** planta y número de plantas de cada edificio, calle y número de portal (Catastro); relieve, altura de los edificios medida por láser (vuelos LiDAR) y foto aérea del suelo (IGN, Instituto Geográfico Nacional); calles y nombres (OpenStreetMap).
- **Tomado de fotos, a ojo:** color, materiales y huecos de las fachadas. Repasadas casa a casa: calle Santiago Mínguez, El Corralaz, plaza de España y calle Huerta. Muros de la carretera y final de Mínguez, según Street View. Piscinas, según la foto aérea del IGN y Street View desde la carretera: su interior no se ve desde la calle.
- **A medida:** la casa nº 17 de Santiago Mínguez, el Ayuntamiento, la iglesia, el palacio y la ermita. Alturas estimadas.
- **Orientativo:** anchura del río, farolas de pared, antenas, chimeneas y hojas de los árboles.
- Las fotos de fachada del Catastro no se publican: solo sirvieron de referencia.

## Rehacerlo
1. `npm install`
2. `npm run datos` rehace el pueblo y aplica las correcciones de `scripts/retoques.json`.
3. `npm run cocer` levanta la geometría y la deja en trozos comprimidos en `public/cocido`; la web solo descarga lo que tienes cerca.
4. `python3 -I scripts/materiales.py` y `python3 -I scripts/orto_web.py` rehacen las texturas (`materiales.py --2k`, las de alta definición de Mínguez y la plaza).
5. `npm run archivo` compila la web y rehace `Letux 3D.html`.

La web se publica con la rama `gh-pages`, que contiene la carpeta `dist` compilada.

## Licencias
- **Código:** © 2026 noentiendox, PolyForm Noncommercial 1.0.0 (`LICENSE.md`, `NOTICE`), con cambios para Letux. Solo uso no comercial.
- **Datos:** Dirección General del Catastro; IGN, CC BY 4.0; OpenStreetMap, ODbL.
- **Texturas y cielo:** Poly Haven, CC0.
- **Escudo de Letux:** Anenja, Wikimedia Commons, CC BY-SA 3.0 (convertido a imagen para los iconos).
