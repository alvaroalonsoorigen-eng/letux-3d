// De los números de `arboles` en pueblo.json a árboles de verdad. Cada pueblo tiene su formato: ver LEEME.md.
import type { Arbol } from './Arboles';
import type { Traductor } from './Matas';
import type { Porte } from './portes';

type Fila = number[]; type Regla = [Porte, number?, ([number, number, number])?];
/** Matas de Letux. De 0,25 a 0,27: setos recortados (letras, sobre murete y ante casa), con un solo verde; las cañas altas tienen su propia forma. */
const SETO: Record<string, [number, number]> = { 0.25: [0.37, 0.4], 0.26: [0.4, 0.74], 0.27: [0.46, 0.98] };
export const matasLetux = (comunes: Traductor): Traductor => (v, t, t2) => {
  const s = v > 0.2 && v < 0.3 && SETO[v.toFixed(2)];
  if (s) return { forma: 'zarza', r: s[0] + t * 0.06, h: s[1] + t2 * 0.09, seca: false, tono: '#7d8c52', fijo: true };
  const m = comunes(v, t, t2);
  return m.forma === 'cesped' ? { ...m, r: 0.26 + t * 0.14, h: 0.26 + t2 * 0.16 } : m.forma === 'carrizo' && m.h < 1.25 ? { forma: 'hierba', r: 0.75 + t * 0.35, h: m.h * (0.75 + t2 * 0.3), seca: false, luz: 0.95 + t * 0.2 } : m.forma === 'carrizo' ? { forma: 'cana', r: 1 + m.h * (0.16 + t * 0.16), h: m.h * (0.86 + t2 * 0.24), seca: t2 < 0.12, luz: 1.1 + t * 0.24 } : m;
};
const nada: [number, number, number] = [1, 1, 1];
const ROJIZO: [number, number, number] = [1.35, 0.7, 0.72], AZUL: [number, number, number] = [0.92, 1.08, 1.3];

/** Almazul: [x, z, radio, especie, altura en metros]. La conífera frondosa desde el suelo (6) es un ciprés ancho; el 7, el cedro azul del atrio. */
const ALMAZUL: Regla[] = [['frutal'], ['generico'], ['chopo'], ['cipres'], ['pino'], ['generico'], ['cipres'], ['abeto', 0, AZUL]];
export const deAlmazul = (l: Fila[]): Arbol[] => l.map(([x, z, r, t, h]) => ({ x, z, r, h, porte: ALMAZUL[t][0], tono: ALMAZUL[t][2] }));

/** Letux: [x, z, radio, especie, altura en metros]; el 5 es olivo; el 9, un árbol desmochado que levanta plaza.ts. */
const LETUX: Regla[] = [['frutal'], ['generico'], ['chopo'], ['cipres'], ['pino'], ['olivo'], ['podado'], ['abeto'], ['arbusto']];
/** Los plátanos podados de la plaza de España no están en `arboles`: iban escritos en Arboles.tsx y quitan lo que haya a menos de 5 m. */
const PLAZA_L: Fila[] = [[-15, -29.5], [-20.2, -27], [17.2, -4]];
const sin = (l: Fila[], plaza: Fila[]) => l.filter((a) => !plaza.some(([x, z]) => Math.hypot(a[0] - x, a[1] - z) < 5));
export const deLetux = (l: Fila[], plaza = PLAZA_L): Arbol[] => [...plaza.map(([x, z]): Arbol => ({ x, z, r: 1.7, h: 3.9, porte: 'podado' })), ...sin(l, plaza).filter((a) => LETUX[a[3]]).map(([x, z, r, t, h]) => ({ x, z, r, h: h || r * 2.2, porte: LETUX[t][0] }) satisfies Arbol)];

/** Moyuela: [x, z, radio, especie, altura en metros (falta en 135), tono de la copa (0 a 3)]. Sin altura, la que daba el modelo de antes para ese radio. */
const MOYUELA: Regla[] = [['frutal', 1.8], ['generico', 2.7], ['chopo', 7.5], ['cipres', 7.2], ['encina', 2.8], ['arbusto', 1], ['chopo', 7.4], ['frutal', 2.6]], TONO_M: [number, number, number][] = [nada, [1.02, 1.08, 1.32], [0.76, 0.82, 0.86], [1.14, 1.04, 0.8]];
export const deMoyuela = (l: Fila[]): Arbol[] => l.map(([x, z, r, t, h, c]) => ({ x, z, r, h: h || r * MOYUELA[t][1]!, porte: MOYUELA[t][0], tono: TONO_M[c ?? 0] }));

/** Huerta: [x, z, talla, especie, factor de altura (no metros; falta en casi todos)]. Se convierte con el radio y la altura que tenía cada modelo de antes: [porte, radio por talla, tono, altura por talla]. */
const HUERTA: [Porte, number, [number, number, number], number][] = [['frutal', 0.85, nada, 1.94], ['generico', 1.48, nada, 4.4], ['chopo', 1.08, nada, 7.6], ['cipres', 0.8, nada, 7.1], ['encina', 1.4, nada, 2.85], ['abeto', 0.95, nada, 3.95], ['podado', 1.05, nada, 2.15], ['frutal', 0.85, ROJIZO, 1.94], ['generico', 1.55, nada, 3.6]];
/** `platanos` es PLATANOS, de mon/plaza; los dos abetos iban escritos en Arboles.tsx. Ninguno está en `arboles`. */
const ABETOS_H: Fila[] = [[-145.3, 273.4, 2.9, 5], [35.6, -86.3, 1.75, 5]];
export const deHuerta = (l: Fila[], platanos: readonly (readonly number[])[]): Arbol[] => [...platanos.map(([x, z]) => [x, z, 1.6, 6]), ...ABETOS_H, ...sin(l, platanos as Fila[])].map(([x, z, s, t, f]) => { const [porte, kr, tono, kh] = HUERTA[t]; return { x, z, r: s * kr, h: s * kh * (f || 0.95 + 0.1 * Math.abs(Math.sin(x * 12.9 + z * 78.2))), porte, tono }; });

/** Inventario de S/rep2/verde/<pueblo>.json: {x, z, copa_m (diámetro), alto_m, tipo}. Sin altura, la proporción corriente del porte. */
const PROPORCION: Record<Porte, number> = { chopo: 5.5, platano: 2.1, podado: 2.1, cipres: 8, pino: 2.5, encina: 1.9, frutal: 2, generico: 2.4, olivo: 1.9, abeto: 3.7, arbusto: 1.2, cedro: 3.5 };
export const deInventario = (l: { x: number; z: number; copa_m: number; alto_m: number | null; tipo: Porte }[]): Arbol[] => l.map((a) => ({ x: a.x, z: a.z, r: a.copa_m / 2, h: a.alto_m ?? (a.copa_m / 2) * PROPORCION[a.tipo], porte: a.tipo }));
