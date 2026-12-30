# Ayuntamiento de Letux y sus cinco metros

Parche contra la base 919414c. No incluye `dist`, `public/cocido` ni `src/mundo/sello.json`: los rehace `npm run build`. La fecha de última actualización de la web no la he tocado; hay que ponerla al integrar.

## Qué he puesto y con qué foto
Fotos: Juan Emilio Prades Bel, 5 de abril de 2026, CC BY 4.0, Wikimedia Commons (`foto.jpg` es una de ellas). Apoyo: Street View de enero de 2025 y foto de fachada del Catastro (sin fecha) para las medidas. Solo como referencia: ninguna foto va en la web.

- **Banderas**, de izquierda a derecha: Letux, España, Aragón y Unión Europea. Dibujo oficial, dos caras, pliegues amplios, mástil de acero sujeto a la baranda. Imagen de 2048 (1024 en móvil), 133 y 51 KB, que solo se carga al acercarse.
- **Fachada**: ladrillo visto con su llaga, arcos y dinteles a sardinel, mochetas, puertas metidas con herraje, boca de buzón y vitrina, rejas y baranda con volutas y nudos, losa del balcón, tubos, cables, cajas y tiesto.
- **Faroles**: rehechos como los de la foto. En la foto no tienen cristales: son cuatro varillas, aro, cúpula con cresta y corona, y brazo sobre placa. Por eso siguen abiertos.
- **Carteles**: Verisure, Vigilante 24H, Daex Seguridad, buzón de Correos y la pancarta infantil «Cuando nos cuidamos crecemos juntos». Sin teléfonos.
- **Tejado**: alero de hormigón, 24 placas solares, dos chimeneas y torre de antena con vientos.
- **Alrededor**: papelera gris perforada, árbol desmochado, casa naranja con zócalo de piedra y alero a la altura del Ayuntamiento, y cochera con teja, canalón y portón de chapa con puerta de paso.

## Huecos revisados (`huecos.jpg`)
- Costados de la baranda: eran barrotes rectos que no casaban con el frente curvo. Ahora abomban igual y cierran contra la pared (fotos de 2026).
- Extremo oeste del balcón con la cochera: el tejado de la cochera cierra contra el costado del Ayuntamiento y el canalón llega a la bajante. La baranda vuela un poco sobre la cochera, como en la foto.
- Extremo este: el alero, la losa y la pared de la casa naranja quedan cerrados.
- Pie de fachada y acera: sin ranura. No he visto cielo entre edificios en las vistas revisadas.

## Estimado
- Caída de las banderas: en la foto están más recogidas y algo más bajas; las he abierto para que se lea el dibujo. Tamaño de 1,50 x 1,00 m, supuesto.
- Altura y fondo de chimeneas y antena; pendiente del tejado de la cochera; fondo de las ramas del árbol; alturas de los huecos de la casa naranja (por proporción con la foto).
- Dibujo fino de la forja, simplificado. La tipografía de los carteles es parecida, no la original.

## Qué falta
- Trasera del Ayuntamiento: no sale en ninguna foto; va lisa. El costado oeste, liso y enfoscado, sí se ve en Street View.
- La pancarta infantil es temporal: conviene quitarla cuando deje de estar.
- El otro árbol y la casa roja quedan fuera de los cinco metros y no los he tocado. Al bajar el alero de la casa naranja se nota más el escalón con la roja.
- No lo he probado en un móvil real.

## Peso
- `dist`: de 31.95 a 32.17 MB (+0.7 %).
- Triángulos de frente: de 441.975 a 455.207 (+3,0 %). Son unos 11.000 a 13.200 más según la vista; donde se ve menos pueblo el porcentaje sube algo (puerta +3,1 %, lateral derecho +3,7 %).
- Una llamada de dibujo más. 60 fotogramas por segundo en este Mac en las 21 vistas, sin errores de página.
- Las capturas son de la compilación completa; después solo añadí los créditos de las banderas y repetí el paso final (`vite build`), sin errores.

## Licencias de las banderas (Wikimedia Commons)
- Letux: Ecelan, a partir del escudo de Anenja, CC BY-SA 3.0.
- Aragón: CarpetanoComplutense, CC BY-SA 3.0.
- España: Jmabel, Echando una mano y Pedro A. Gracia Fajardo, dominio público.
- Unión Europea: Verdy p, -xfi-, Paddu, Nightstallion, Funakoshi, Jeltz, Dbenbenn y Zscout370, dominio público.

Las dos CC BY-SA piden citar autor y licencia: lo he añadido a los créditos de la web (`src/App.tsx`).

## Cómo rehacerlo
Si `pueblo.json` choca al integrar (es una sola línea), basta con descartar ese trozo del parche y lanzar el primer comando.
`python3 scripts/ayuntamiento.py` vuelve a poner las fichas (va el último en `npm run datos`). `scripts/banderas.mjs` rehace la imagen a partir de `scripts/banderas.html`.
