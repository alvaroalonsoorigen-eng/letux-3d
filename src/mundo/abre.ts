// Abre un archivo de public/cocido: lo descomprime y reconstruye sus piezas. Corre en el hilo de carga (celda.worker.ts) y, si no lo hay, en la propia página.
import { Lee, deNumeros, deRejilla, descifra, recupera, type Listas, type Traza } from './codec';

export type Ficha = { capa: string; r: number; grande: number; medio: number; z: Traza };
export type Zona = { n: string; r: [number, number][]; s: number };
export type Rejas = { x0: number; z0: number; paso: number; nx: number; nz: number };
/** Lo que solo trae el archivo de inicio. */
type Inicio = { datos: unknown; terreno: [Rejas, Rejas]; suelos: Rejas[]; segs: number; matas: number; cables: number; celdas: Record<string, string>; zonas: Zona[] };
export type Cabecera = { largos: number[]; mallas: Ficha[]; inicio?: Inicio };
export type Abierto = { mallas: { f: Ficha; l: Listas }[]; inicio?: { datos: unknown; terreno: [Int16Array, Int16Array]; rejas: [Rejas, Rejas]; suelos: { r: Rejas; v: Int16Array }[]; segs: Float32Array; matas: Float32Array; cables: Float32Array; celdas: Record<string, string>; zonas: Zona[] } };

export async function abre(z: ArrayBuffer): Promise<Abierto> {
  const a = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), L = new DataView(a).getUint32(0, true);
  const cab = JSON.parse(new TextDecoder().decode(new Uint8Array(a, 4, L))) as Cabecera, e = new Lee(new Uint8Array(a, 4 + L), cab.largos), i = cab.inicio;
  const mallas = cab.mallas.map((f) => ({ f, l: descifra(e, f.z) }));
  if (!i) return { mallas };
  const rej = (r: Rejas) => deRejilla(e, r.nx * r.nz, r.nx), num = (n: number, col: number, por: number) => Float32Array.from(deNumeros(e, n, col), (v) => v / por);
  return { mallas, inicio: { datos: recupera(e, i.datos), terreno: [rej(i.terreno[0]), rej(i.terreno[1])], rejas: i.terreno, suelos: i.suelos.map((r) => ({ r, v: rej(r) })), segs: num(i.segs, 4, 1000), matas: num(i.matas, 4, 50), cables: num(i.cables, 3, 200), celdas: i.celdas, zonas: i.zonas } };
}
/** Las listas de números pasan de un hilo a otro sin copiarse. */
export function listas(q: Abierto): ArrayBuffer[] {
  const r = q.mallas.flatMap(({ l }) => [l.p, l.n, l.c, l.m, l.x]).flatMap((v) => (v ? [v.buffer as ArrayBuffer] : [])), i = q.inicio;
  return i ? [...r, ...[...i.terreno, ...i.suelos.map((s) => s.v), i.segs, i.matas, i.cables].map((v) => v.buffer as ArrayBuffer)] : r;
}
