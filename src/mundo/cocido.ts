// Carga los trozos precocinados por scripts/cocer.mjs.
import { BufferGeometry, BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute, Mesh, Sphere, Vector3, type Material } from 'three';
import { registrarSuelo, type Datos } from '../datos';
import { expande, type Tramo } from './codec';

type Ficha = { capa: string; i: number; j: number; o: number[]; esc: number; r: number; grande: number; medio: number; p: Tramo; n: Tramo; c: Tramo; m: Tramo | null; x: Tramo };
type Cabecera = { mallas: Ficha[]; suelos: { x0: number; z0: number; paso: number; nx: number; nz: number; v: Tramo }[]; segs: [number, number]; cables: [number, number]; matas: [number, number]; celdas: string[] };
export type Pieza = { capa: string; g: BufferGeometry; o: number[]; esc: number; r: number; grande: number; medio: number; total: number };
export type Pueblo = { mallas: Pieza[]; segs: Float32Array; cables: Float32Array; matas: Float32Array; celdas: Set<string> };

async function lee(n: string): Promise<{ cab: Cabecera; b: Uint8Array }> {
  const id = 'coc-' + n.replace(/\W/g, '-'), dentro = document.getElementById(id)?.textContent;
  const r = await fetch(dentro ? 'data:application/octet-stream;base64,' + dentro : `${import.meta.env.BASE_URL}cocido/${n}`);
  if (!r.ok || !r.body) throw new Error('No se ha podido descargar ' + n);
  const a = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), L = new DataView(a).getUint32(0, true);
  return { cab: JSON.parse(new TextDecoder().decode(new Uint8Array(a, 4, L))) as Cabecera, b: new Uint8Array(a, 4 + L) };
}

function pieza(f: Ficha, b: Uint8Array): Pieza {
  const v = (t: Tramo) => expande(b.subarray(t[0]), t), g = new BufferGeometry();
  const p = new InterleavedBuffer(v(f.p) as Int16Array, 4), n = new InterleavedBuffer(v(f.n) as Int8Array, 4);
  g.setAttribute('position', new InterleavedBufferAttribute(p, 3, 0)); g.setAttribute('tipo', new InterleavedBufferAttribute(p, 1, 3));
  g.setAttribute('normal', new InterleavedBufferAttribute(n, 3, 0, true)); g.setAttribute('giro', new InterleavedBufferAttribute(n, 1, 3));
  g.setAttribute('color', new BufferAttribute(v(f.c), 4, true));
  if (f.m) g.setAttribute('muro', new BufferAttribute(v(f.m), 4));
  g.setIndex(new BufferAttribute(v(f.x), 1));
  g.boundingSphere = new Sphere(new Vector3(), f.r / f.esc);
  return { capa: f.capa, g, o: f.o, esc: f.esc, r: f.r, grande: f.grande, medio: f.medio, total: f.x[1] };
}

export async function cargarPueblo(d: Datos): Promise<Pueblo> {
  const { cab, b } = await lee('base.letux'), f32 = ([o, n]: [number, number]) => new Float32Array(b.slice(o, o + n * 4).buffer);
  for (const s of cab.suelos) {
    const v = expande(b.subarray(s.v[0]), s.v), en = (x: number, z: number) => v[Math.round((z - s.z0) / s.paso) * s.nx + Math.round((x - s.x0) / s.paso)];
    registrarSuelo(d, { x0: s.x0, z0: s.z0, x1: s.x0 + (s.nx - 1) * s.paso, z1: s.z0 + (s.nz - 1) * s.paso, dentro: (x, z) => en(x, z) > -32768, y: (x, z) => en(x, z) / 200 });
  }
  return { mallas: cab.mallas.map((f) => pieza(f, b)), segs: f32(cab.segs), cables: f32(cab.cables), matas: f32(cab.matas), celdas: new Set(cab.celdas) };
}

export async function cargarCelda(k: string): Promise<Pieza> {
  const { cab, b } = await lee(`c_${k.replace(',', '_')}.letux`);
  return pieza(cab.mallas[0], b);
}

export function malla(p: Pieza, mat: Material, sombra: boolean): Mesh {
  const m = new Mesh(p.g, mat);
  m.position.set(p.o[0], p.o[1], p.o[2]); m.scale.setScalar(p.esc); m.updateMatrix(); m.matrixAutoUpdate = false;
  m.castShadow = sombra; m.receiveShadow = true; m.name = p.capa;
  return m;
}
