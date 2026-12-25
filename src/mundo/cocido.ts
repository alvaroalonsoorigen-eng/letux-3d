// Carga los trozos precocinados por scripts/cocer.mjs.
import { BufferGeometry, BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute, Mesh, Sphere, Vector3, type Material } from 'three';
import { registrarSuelo, type Datos } from '../datos';
import { expande, type Tramo } from './codec';
import { avance, baja } from '../baja';
import Trabajador from './celda.worker?worker&inline';

type Ficha = { capa: string; i: number; j: number; o: number[]; esc: number; r: number; grande: number; medio: number; p: Tramo; n: Tramo; c: Tramo; m: Tramo | null; x: Tramo };
type Cabecera = { mallas: Ficha[]; suelos: { x0: number; z0: number; paso: number; nx: number; nz: number; v: Tramo }[]; segs: [number, number]; cables: [number, number]; matas: [number, number]; celdas: string[] };
export type Pieza = { capa: string; g: BufferGeometry; o: number[]; esc: number; r: number; grande: number; medio: number; total: number };
export type Pueblo = { mallas: Pieza[]; segs: Float32Array; cables: Float32Array; matas: Float32Array; celdas: Set<string>; /** Carreteras y caminos alejados: bajan cuando ya se puede entrar. Cada pieza se abre al colocarla. */ lejana: () => Promise<(() => Pieza)[]> };

async function lee(n: string, avisa?: (parte: number) => void, luego = false): Promise<{ cab: Cabecera; b: Uint8Array }> {
  const id = 'coc-' + n.replace(/\W/g, '-'), dentro = document.getElementById(id)?.textContent;
  const z = await baja(dentro ? 'data:application/octet-stream;base64,' + dentro : `${import.meta.env.BASE_URL}cocido/${n}${import.meta.env.MARCA}`, dentro ? undefined : avisa, luego && !dentro);
  const a = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), L = new DataView(a).getUint32(0, true);
  return { cab: JSON.parse(new TextDecoder().decode(new Uint8Array(a, 4, L))) as Cabecera, b: new Uint8Array(a, 4 + L) };
}

type Listas = { p: Int16Array; n: Int8Array; c: Uint8Array; m: Int16Array | null; x: Uint16Array | Uint32Array };
function pieza(f: Ficha, b: Uint8Array): Pieza {
  const v = <T,>(t: Tramo) => expande(b.subarray(t[0]), t) as unknown as T;
  return monta(f, { p: v(f.p), n: v(f.n), c: v(f.c), m: f.m && v(f.m), x: v(f.x) });
}
function monta(f: Ficha, l: Listas): Pieza {
  const g = new BufferGeometry(), p = new InterleavedBuffer(l.p, 4), n = new InterleavedBuffer(l.n, 4);
  g.setAttribute('position', new InterleavedBufferAttribute(p, 3, 0)); g.setAttribute('tipo', new InterleavedBufferAttribute(p, 1, 3));
  g.setAttribute('normal', new InterleavedBufferAttribute(n, 3, 0, true)); g.setAttribute('giro', new InterleavedBufferAttribute(n, 1, 3));
  g.setAttribute('color', new BufferAttribute(l.c, 4, true));
  if (l.m) g.setAttribute('muro', new BufferAttribute(l.m, 4));
  g.setIndex(new BufferAttribute(l.x, 1));
  // Una vez en la tarjeta gráfica, la copia en memoria sobra: en el móvil es la diferencia entre aguantar o recargarse la página.
  const suelta = function (this: { array: unknown }) { this.array = null; } as unknown as () => void;
  p.onUpload(suelta); n.onUpload(suelta); (g.attributes.color as BufferAttribute).onUpload(suelta); (g.attributes.muro as BufferAttribute | undefined)?.onUpload(suelta); g.index!.onUpload(suelta);
  g.boundingSphere = new Sphere(new Vector3(), f.r / f.esc);
  return { capa: f.capa, g, o: f.o, esc: f.esc, r: f.r, grande: f.grande, medio: f.medio, total: f.x[1] };
}

/** `d` puede llegar más tarde: lo grande empieza a bajar ya, sin esperar a los datos. */
export async function cargarPueblo(datos: Datos | Promise<Datos>): Promise<Pueblo> {
  const [{ cab, b }, d] = await Promise.all([lee('base.letux', avance.pon), datos]), f32 = ([o, n]: [number, number]) => new Float32Array(b.slice(o, o + n * 4).buffer);
  for (const s of cab.suelos) {
    const v = expande(b.subarray(s.v[0]), s.v), en = (x: number, z: number) => v[Math.round((z - s.z0) / s.paso) * s.nx + Math.round((x - s.x0) / s.paso)];
    registrarSuelo(d, { x0: s.x0, z0: s.z0, x1: s.x0 + (s.nx - 1) * s.paso, z1: s.z0 + (s.nz - 1) * s.paso, dentro: (x, z) => en(x, z) > -32768, y: (x, z) => en(x, z) / 200 });
  }
  return { mallas: cab.mallas.map((f) => pieza(f, b)), segs: f32(cab.segs), cables: f32(cab.cables), matas: f32(cab.matas), celdas: new Set(cab.celdas),
    lejana: () => lee('lejana.letux', undefined, true).then(({ cab: c, b: q }) => c.mallas.map((f) => () => pieza(f, q))) };
}

let hilo: Worker | null = null, sinHilo = false;
const esperan = new Map<string, { ok: (p: Pieza) => void; mal: (e: Error) => void }>();
export function cargarCelda(k: string): Promise<Pieza> {
  const n = `c_${k.replace(',', '_')}.letux`, aqui = () => lee(n).then(({ cab, b }) => pieza(cab.mallas[0], b));
  // En el archivo de doble clic los trozos van dentro de la página y se leen aquí mismo; también si el navegador no deja abrir el hilo.
  if (sinHilo || document.getElementById('datos-pueblo')) return aqui();
  if (!hilo) {
    try { hilo = new Trabajador(); } catch { sinHilo = true; return aqui(); }
    hilo.onerror = () => { sinHilo = true; for (const q of esperan.values()) q.mal(new Error('Sin hilo de carga')); esperan.clear(); };
    hilo.onmessage = ({ data }: MessageEvent<{ k: string; f: Ficha; l: Listas; error?: string }>) => { const q = esperan.get(data.k); esperan.delete(data.k); if (data.error) q?.mal(new Error(data.error)); else q?.ok(monta(data.f, data.l)); };
  }
  return new Promise((ok, mal) => { esperan.set(k, { ok, mal }); hilo!.postMessage({ k, url: new URL(`${import.meta.env.BASE_URL}cocido/${n}${import.meta.env.MARCA}`, location.href).href }); });
}

export function malla(p: Pieza, mat: Material, sombra: boolean): Mesh {
  const m = new Mesh(p.g, mat);
  m.position.set(p.o[0], p.o[1], p.o[2]); m.scale.setScalar(p.esc); m.updateMatrix(); m.matrixAutoUpdate = false;
  // Nada de esto se mueve: su sitio se calcula una vez y no en cada imagen.
  m.matrixWorld.copy(m.matrix); m.updateMatrixWorld = () => {};
  m.castShadow = sombra; m.receiveShadow = true; m.name = p.capa;
  return m;
}
