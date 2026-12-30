// Carga los trozos precocinados por scripts/cocer.mjs. El nombre de cada archivo lleva la huella de su contenido: una página nunca puede mezclar trozos de dos versiones.
import { BufferGeometry, BufferAttribute, InterleavedBuffer, InterleavedBufferAttribute, Mesh, Sphere, Vector3, type Material } from 'three';
import { alturaSuelo, registrarSuelo, type Datos } from '../datos';
import type { Listas } from './codec';
import { abre, type Abierto, type Ficha, type Zona } from './abre';
import { avance, baja } from '../baja';
import SELLO from './sello.json';
import { monte, tierraLejana } from './monte';
import Trabajador from './celda.worker?worker&inline';
import { siHayVersionNueva } from '../version';

export type Pieza = { capa: string; g: BufferGeometry; o: number[]; esc: number; r: number; grande: number; medio: number; total: number };
/** Trozo que baja cuando ya se puede entrar. `r` son sus cuadros de LADO metros; `silueta`, lo que se ve mientras llega. */
export type Lejania = { n: string; r: [number, number][]; silueta: Pieza[] };
export type Pueblo = { datos: Datos; mallas: Pieza[]; /** El monte del horizonte: se levanta justo después de la primera imagen. */ tarde: () => Pieza[]; segs: Float32Array; cables: Float32Array; matas: Float32Array; celdas: Map<string, string>; zonas: Lejania[]; /** Matas alejadas del comienzo: llegan justo después de entrar. */ yerba: (() => Promise<Float32Array>) | null };

let hilo: Worker | null = null, sinHilo = false;
const esperan = new Map<string, { ok: (q: Abierto) => void; mal: (e: Error) => void; avisa?: (parte: number) => void }>();
const pide = (n: string, avisa?: (parte: number) => void) => trae(n, avisa).catch((e) => { void siHayVersionNueva(e); throw e; });
async function trae(n: string, avisa?: (parte: number) => void): Promise<Abierto> {
  const dentro = document.getElementById('coc-' + n.replace(/\W/g, '-'))?.textContent, url = new URL(`${import.meta.env.BASE_URL}cocido/${n}`, location.href).href;
  // En el archivo de doble clic los trozos van dentro de la página y se leen aquí mismo; también si el navegador no deja abrir el hilo.
  if (dentro) return abre(await baja('data:application/octet-stream;base64,' + dentro));
  const aqui = async () => abre(await baja(url, avisa));
  if (!hilo && !sinHilo) {
    try {
      hilo = new Trabajador();
      hilo.onerror = () => { sinHilo = true; hilo = null; for (const q of esperan.values()) q.mal(new Error('Sin hilo de carga')); esperan.clear(); };
      hilo.onmessage = ({ data }: MessageEvent<{ k: string; q?: Abierto; parte?: number; error?: string }>) => {
        const e = esperan.get(data.k); if (data.parte !== undefined) return e?.avisa?.(data.parte);
        esperan.delete(data.k); if (data.q) e?.ok(data.q); else e?.mal(new Error(data.error));
      };
    } catch { sinHilo = true; }
  }
  if (!hilo) return aqui();
  return new Promise<Abierto>((ok, mal) => { esperan.set(n, { ok, mal, avisa }); if (!avisa) return hilo!.postMessage({ k: n, url, cuenta: false });
    // El de inicio lo baja la página, que ya lo tiene pedido desde el principio, y se lo pasa al otro hilo.
    baja(url, avisa).then((b) => { const u = URL.createObjectURL(new Blob([b])); setTimeout(() => URL.revokeObjectURL(u), 60000); hilo ? hilo.postMessage({ k: n, url: u, cuenta: false }) : mal(new Error('Sin hilo de carga')); }, mal); }).catch((e) => { if (sinHilo) return aqui(); throw e; });
}

function monta({ f, l }: { f: Ficha; l: Listas }): Pieza {
  const g = new BufferGeometry(), p = new InterleavedBuffer(l.p, 4), n = new InterleavedBuffer(l.n, 4), esc = f.z.paso;
  g.setAttribute('position', new InterleavedBufferAttribute(p, 3, 0)); g.setAttribute('tipo', new InterleavedBufferAttribute(p, 1, 3));
  g.setAttribute('normal', new InterleavedBufferAttribute(n, 3, 0, true)); g.setAttribute('giro', new InterleavedBufferAttribute(n, 1, 3));
  g.setAttribute('color', new BufferAttribute(l.c, 4, true));
  if (l.m) g.setAttribute('muro', new BufferAttribute(l.m, 4));
  g.setIndex(new BufferAttribute(l.x, 1));
  // Una vez en la tarjeta gráfica, la copia en memoria sobra: en el móvil es la diferencia entre aguantar o recargarse la página.
  const suelta = function (this: { array: unknown }) { this.array = null; } as unknown as () => void;
  p.onUpload(suelta); n.onUpload(suelta); (g.attributes.color as BufferAttribute).onUpload(suelta); (g.attributes.muro as BufferAttribute | undefined)?.onUpload(suelta); g.index!.onUpload(suelta);
  g.boundingSphere = new Sphere(new Vector3(), f.r / esc);
  return { capa: f.capa, g, o: f.z.o.map((v) => v * esc), esc, r: f.r, grande: f.grande, medio: f.medio, total: f.z.t };
}

let nombres: Map<string, string> = new Map();
export async function cargarPueblo(): Promise<Pueblo> {
  const q = await pide(SELLO.inicio, avance.pon), i = q.inicio!;
  const datos = { ...(i.datos as Datos), casco: { ...i.rejas[0], v: i.terreno[0] }, entorno: { ...i.rejas[1], v: i.terreno[1] } } as Datos;
  for (const { r, v } of i.suelos) {
    const en = (x: number, z: number) => v[Math.round((z - r.z0) / r.paso) * r.nx + Math.round((x - r.x0) / r.paso)];
    registrarSuelo(datos, { x0: r.x0, z0: r.z0, x1: r.x0 + (r.nx - 1) * r.paso, z1: r.z0 + (r.nz - 1) * r.paso, dentro: (x, z) => en(x, z) > -32768, y: (x, z) => en(x, z) / 200 });
  }
  // Cada mata guarda cuánto se levanta del suelo; su cota se calcula aquí con el mismo suelo que se pisa.
  const enSuelo = (m: Float32Array) => { for (let k = 0; k < m.length; k += 4) { m[k + 1] = m[k + 1] / 2 + alturaSuelo(datos, m[k], m[k + 2]); m[k + 3] /= 20; } return m; }, matas = enSuelo(i.matas);
  const piezas = q.mallas.map(monta); let s = piezas.length - i.zonas.reduce((a, z) => a + z.s, 0); const mallas = piezas.slice(0, s);
  const zonas = i.zonas.map((z: Zona) => ({ n: z.n, r: z.r, silueta: [...piezas.slice(s, s += z.s), ...(z.t && i.tierra ? tierraLejana(datos, i.tierra, z.t) : [])] }));
  return { datos, mallas, tarde: () => monte(datos), segs: i.segs, cables: i.cables, matas, celdas: nombres = new Map(Object.entries(i.celdas)), zonas, yerba: i.yerba ? () => pide(i.yerba).then((y) => enSuelo(y.matas!)) : null };
}
export const cargarCelda = (k: string): Promise<Pieza> => pide(nombres.get(k)!).then((q) => monta(q.mallas[0]));
export const cargarZona = (z: Lejania): Promise<Pieza[]> => pide(z.n).then((q) => q.mallas.map(monta));

export function malla(p: Pieza, mat: Material, sombra: boolean): Mesh {
  const m = new Mesh(p.g, mat);
  m.position.set(p.o[0], p.o[1], p.o[2]); m.scale.setScalar(p.esc); m.updateMatrix(); m.matrixAutoUpdate = false;
  // Nada de esto se mueve: su sitio se calcula una vez y no en cada imagen.
  m.matrixWorld.copy(m.matrix); m.updateMatrixWorld = () => {};
  m.castShadow = sombra; m.receiveShadow = true; m.name = p.capa;
  return m;
}
