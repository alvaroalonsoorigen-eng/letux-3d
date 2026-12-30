import { baja } from './baja';

export type Edificio = {
  id: string; p: number[]; huecos?: number[][]; plantas: number | null; sotanos?: number;
  h0: number; h1: number; color: string | null; uso?: string; estado?: string; ano?: number;
  fuente?: string; especial?: string; at?: number; eje?: [number, number]; fachada?: Fachada;
};
export type Fachada = {
  m: string; c: string; k: string; b?: number; arco?: number; z?: number; e?: string; frente?: number[]; h?: string;
  zc?: string; pb?: number; pj?: number; rc?: string; q?: number; al?: string; bc?: number; mi?: number; ch?: number;
  rj?: number; po?: string; pu?: string; te?: number; mp?: number;
 gw?: number; gh?: number;
  /** c2, m2: color y aparejo de la planta alta. pt: tipo de puerta (0 a 3). pv: 1 si la carpintería es metálica. */
  c2?: string; m2?: string; pt?: number; pv?: number; zh?: number; kp?: string;
  /** at: altura del alero sobre la rasante; vu: vuelo; pd: pendiente del tejado. */
  cb?: number; /** Cochera con tejado de teja, no de nave. */ tj?: number; no?: number; gi?: number; at?: number; vu?: number; pd?: number;
 ac?: number; fj?: string; sol?: number[][]; kc?: string; otras?: { frente: number[]; h: string; c?: string; m?: string; z?: number; zc?: string; q?: number }[]; // z: alto del zócalo de esa cara (0, sin él); zc: su color; q: 0 sin cadenas de esquina
  /** cu: 1 si el tejado es a cuatro aguas; ej: 1 si la nave respeta el caballete de «eje»; kg: color del portón si no es el de las ventanas. */
  cu?: number; ej?: number; kg?: string;
  /** vp: vuelo del tejado en los hastiales; bj: color del bajo y del canto del alero. */
  vp?: number; bj?: string;
  /** pl: 1 si la cubierta es plana. sp: 1 si la foto enseña las ventanas sin persiana. */
  pl?: number; sp?: number;
  /** zn: 1 si la cubierta es de chapa aunque no sea una nave. */
  zn?: number;
  /** pr: color del pretil de celosía de una cubierta plana. ya: altura sobre la rasante a la que empieza el color de arriba (c2, m2). */
  pr?: string; ya?: number;
  /** pm: forma de ese pretil; sin él, celosía. */
  pm?: 'macizo' | 'balaustre';
  /** bd: franjas de color en esquinas y entre pisos: color, cotas sobre h1 y ancho; az: 1 si remata en azotea con cornisa ajedrezada; h: alto de la franja entre pisos; bl: alto de cada bloque, si la esquina va a bloques. */
  bd?: { c: string; y: number[]; w?: number; az?: number; h?: number; bl?: number };
  /** un: tejado de una sola agua; 1 o -1, el lado del caballete donde queda la cumbre. */
  un?: number;
  /** qc: color de las cadenas de esquina. */
  qc?: string;
  /** lo: color del vuelo de los balcones y de los alféizares. */
  lo?: string;
};
export type Calle = { id: number; tipo: string; nombre?: string; ancho: number; firme?: string; p: number[] };
export type Zona = { id?: number; tipo: string; nombre?: string; p: number[]; huecos?: number[][] };
export type Poi = { nombre: string; tipo: string; x: number; y: number; z: number };
type MetaRejilla = { x0: number; z0: number; paso: number; nx: number; nz: number; offset: number };
export type Rejilla = MetaRejilla & { v: Int16Array };
type Json = {
  origen: { lat: number; lon: number; alt: number };
  terreno: { casco: MetaRejilla; entorno: MetaRejilla; colorCasco?: number };
  edificios: Edificio[]; calles: Calle[]; cauces: Calle[]; zonas: Zona[]; pois: Poi[];
  arboles?: number[][];
  /** Matas leídas en la foto en solares y huertos: x, z y talla (de 1 a 3, zarza). */
  matas?: number[][];
  parcelas?: number[][]; tapias?: number[][];
  tapiaTipos?: TipoTapia[];
  sinContencion?: number[][];
  marquesinas?: number[][];
  cobertizos?: { id: string; p: number[]; h: [number, number]; sube: [number, number]; color: string; muros?: number[]; pared?: string; aparejo?: number; pilar?: string }[];
  /** Huertos vistos en foto: contorno, dirección y separación de los surcos, y color de la tierra. */
  huertos?: { id: string; p: number[]; dir: [number, number]; paso: number; color: string; alto?: number; tramo?: number }[];
  /** Relleno macizo entre casas pegadas: planta, cota de arriba, caras que dan al aire, color y aparejo. */
  juntas?: { p: number[]; y: number; caras: number[]; c: string; m: number }[];
  /** Rollizos entre dos medianeras: x, z, x, z y altura. */
  rollizos?: number[][];
  /** Setos recortados que nacen del suelo: línea, altura y ancho en metros. */
  setos?: { p: number[]; alto: number; ancho: number }[];
  /** Zonas verdes leídas en la aérea y de qué se siembran. */
  verdes?: { t: 'cesped' | 'prado' | 'seto' | 'ribera' | 'jardin' | 'matorral'; p: number[]; n?: string; talla?: number }[];
  mobiliario?: { t: string; x: number; z: number; r?: number }[];
  attribution: { texto: string; fuentes: { nombre: string; licencia: string; url: string }[] };
};
export type TipoTapia = {
  tipo?: 'piedra' | 'encalada' | 'sillar' | 'tapial' | 'poyete' | 'verja' | 'barandilla' | 'jardin' | 'malla' | 'terraza' | 'cancela' | 'balaustrada';
  /** Seto visto en la foto: 1 si asoma por encima del murete con verja, 2 si baja recortado hasta el suelo. */
  seto?: number;
  alto?: number; color?: string; teja?: boolean; opaca?: boolean; murete?: number; muere?: number;
  porton?: 'no' | 'madera' | 'verde' | 'gris' | 'azul' | 'blanco' | 'arco' | 'amarillo'; porton_en?: [number, number]; porton_w?: number; porton_h?: number;
 reja_color?: string; reja_h?: number;
  /** Aparejo (el mismo número que en las fachadas) y remate, cuando se han visto en la calle. */
  /** Zócalo de otro material (alto, color y aparejo) y grueso propio, para tapias hechas de dos fábricas o puertas de chapa. */
  bajo?: number; bajo_c?: string; bajo_m?: number; grueso?: number;
  marco?: number; remate?: 'teja' | 'losa' | 'piedras' | 'nada';
};
export type Datos = Json & { casco: Rejilla; entorno: Rejilla; colorCasco?: Uint8Array };

export async function cargarDatos(): Promise<Datos> {
  const base = import.meta.env.BASE_URL;
  // En el archivo único los datos van dentro de la propia página (scripts/archivo-unico.mjs).
  const dentroPagina = (id: string) => document.getElementById(id)?.textContent;
  const texto = dentroPagina('datos-pueblo'), b64 = dentroPagina('datos-terreno');
  const [json, bin] = texto && b64 ? [JSON.parse(texto) as Json, Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)).buffer] : await Promise.all([
    baja(`${base}${import.meta.env.SSR ? 'data/pueblo.json' : 'cocido/pueblo.json' + import.meta.env.MARCA}`).then((b) => JSON.parse(new TextDecoder().decode(b)) as Json),
    baja(`${base}data/terreno.bin${import.meta.env.SSR ? '' : import.meta.env.MARCA}`),
  ]);
  const rejilla = (m: MetaRejilla): Rejilla => ({ ...m, v: new Int16Array(bin, m.offset, m.nx * m.nz) });
  const c = json.terreno.casco, oc = json.terreno.colorCasco;
  return {
    ...json, casco: rejilla(c), entorno: rejilla(json.terreno.entorno),
    colorCasco: oc !== undefined ? new Uint8Array(bin, oc, c.nx * c.nz * 3) : undefined,
  };
}

export const cota = (r: Rejilla, i: number, j: number) => r.v[j * r.nx + i] / 10;

export function alturaRejilla(r: Rejilla, x: number, z: number, salto = 1): number | null {
  const paso = r.paso * salto;
  const u = (x - r.x0) / paso, w = (z - r.z0) / paso;
  const ni = Math.floor((r.nx - 1) / salto), nj = Math.floor((r.nz - 1) / salto);
  if (u < 0 || w < 0 || u > ni || w > nj) return null;
  const i = Math.min(Math.floor(u), ni - 1), j = Math.min(Math.floor(w), nj - 1);
  const fx = u - i, fz = w - j;
  const a = cota(r, i * salto, j * salto), b = cota(r, (i + 1) * salto, j * salto);
  const c = cota(r, i * salto, (j + 1) * salto), d = cota(r, (i + 1) * salto, (j + 1) * salto);
  return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
}

export const SALTO_ENTORNO = 2;

/** Anillo de enlace alrededor del casco: distancias a su borde y parte del desnivel que queda en cada una (en medio, recta). */
export const ANILLO: [number, number][] = [[0, 1], [8, 0.94], [22, 0.74], [45, 0.42], [80, 0.12], [125, 0]];
/** Terreno de fuera del casco: el modelo de 25 m, corregido cerca del borde para que empalme con el de 5 m sin escalón. */
export function alturaEntorno(d: Datos, x: number, z: number): number | null {
  const h = alturaRejilla(d.entorno, x, z, SALTO_ENTORNO), c = d.casco; if (h === null) return null;
  const x1 = c.x0 + (c.nx - 1) * c.paso, z1 = c.z0 + (c.nz - 1) * c.paso, bx = Math.max(c.x0, Math.min(x1, x)), bz = Math.max(c.z0, Math.min(z1, z)), q = Math.max(Math.abs(x - bx), Math.abs(z - bz));
  const k = ANILLO.findIndex((a) => a[0] >= q); if (k < 0) return h;
  const [q1, f1] = ANILLO[k], [q0, f0] = ANILLO[Math.max(0, k - 1)], f = q1 > q0 ? f0 + ((f1 - f0) * (q - q0)) / (q1 - q0) : f1;
  return h + f * ((alturaRejilla(c, bx, bz) ?? h) - (alturaRejilla(d.entorno, bx, bz, SALTO_ENTORNO) ?? h));
}

export function alturaTerreno(d: Datos, x: number, z: number): number {
  return alturaRejilla(d.casco, x, z) ?? alturaEntorno(d, x, z) ?? 0;
}

export type SueloExtra = { x0: number; z0: number; x1: number; z1: number; dentro: (x: number, z: number) => boolean; y: (x: number, z: number) => number };
const EXTRA = new WeakMap<Datos, SueloExtra[]>();
export function registrarSuelo(d: Datos, s: SueloExtra, primero = false) {
  const l = EXTRA.get(d) ?? [];
  if (primero) l.unshift(s); else l.push(s);
  EXTRA.set(d, l);
}

export const suelosExtra = (d: Datos) => EXTRA.get(d) ?? [];

export function alturaSuelo(d: Datos, x: number, z: number): number {
  for (const s of EXTRA.get(d) ?? []) if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && s.dentro(x, z)) return s.y(x, z);
  return alturaTerreno(d, x, z);
}

export function pares(p: number[]): [number, number][] {
  const r: [number, number][] = [];
  for (let k = 0; k < p.length; k += 2) r.push([p[k], p[k + 1]]);
  return r;
}

export function dentro(x: number, z: number, p: number[]): boolean {
  let s = false;
  for (let a = 0, b = p.length - 2; a < p.length; b = a, a += 2) {
    const xa = p[a], za = p[a + 1], xb = p[b], zb = p[b + 1];
    if ((za > z) !== (zb > z) && x < ((xb - xa) * (z - za)) / (zb - za) + xa) s = !s;
  }
  return s;
}

export function caja(p: number[]) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let k = 0; k < p.length; k += 2) {
    x0 = Math.min(x0, p[k]); x1 = Math.max(x1, p[k]); z0 = Math.min(z0, p[k + 1]); z1 = Math.max(z1, p[k + 1]);
  }
  return { x0, x1, z0, z1 };
}

export function azar(semilla: string | number): number {
  let h = 2166136261;
  const s = String(semilla);
  for (let k = 0; k < s.length; k++) { h ^= s.charCodeAt(k); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
