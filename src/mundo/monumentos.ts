// Monumentos de Letux modelados a mano a partir de fotos libres (Wikimedia Commons), la planta del
// Catastro, la ortofoto y el láser del IGN. Las alturas están estimadas a partir de las fotos, no medidas.
import type { Malla } from './malla';
import type { Segmento } from './edificios';
import { iglesia } from './iglesia';
import { palacio } from './palacio';
import { ermita } from './ermita';
import { mural } from './paredmural';
import { ruina } from './ruina';
import type { Datos } from '../datos';

// Parcelas del Catastro que se sustituyen por el modelo hecho a mano.
const SUSTITUIDAS = new Set([
  '002504800XL86F', // cementerio: el Catastro da el recinto entero como un edificio (cementerio.ts)
  '4096803XL8649E', // iglesia de Nuestra Señora de las Nieves
  '4096804XL8649E', '4096805XL8649E', '4096806XL8649E', '4096807XL8649E', // palacio de los Marqueses de Lazán
  '4290401XL8649A', // ermita de la Virgen de los Dolores
]);
export const esMonumento = (id: string) => SUSTITUIDAS.has(id.split('_')[0]);

/** `m` es la malla que siempre se ve y `d` la de detalle, que se carga al acercarse. */
export function mallaMonumentos(m: Malla, d: Malla, suelo: (x: number, z: number) => number, datos: Datos): Segmento[] {
  const segmentos: Segmento[] = [];
  iglesia(m, d, suelo, segmentos); palacio(m, d, suelo, segmentos); ermita(m, d, suelo, segmentos); ruina(m, d, datos, segmentos); mural(m, d, suelo, segmentos);
  return segmentos;
}
