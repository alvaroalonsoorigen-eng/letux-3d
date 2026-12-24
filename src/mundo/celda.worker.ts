// Baja, descomprime y expande un trozo de detalle en otro hilo: al andar, la imagen no espera a esto.
import { baja } from '../baja';
import { expande, type Tramo } from './codec';

type Ficha = Record<'p' | 'n' | 'c' | 'x', Tramo> & { m: Tramo | null };
const envia = (m: object, t: Transferable[] = []) => (self as unknown as { postMessage(m: object, t: Transferable[]): void }).postMessage(m, t);
async function prepara(k: string, url: string) {
  const z = await baja(url), a = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), L = new DataView(a).getUint32(0, true);
  const f = (JSON.parse(new TextDecoder().decode(new Uint8Array(a, 4, L))) as { mallas: Ficha[] }).mallas[0], b = new Uint8Array(a, 4 + L), v = (t: Tramo) => expande(b.subarray(t[0]), t);
  const l = { p: v(f.p), n: v(f.n), c: v(f.c), m: f.m && v(f.m), x: v(f.x) };
  envia({ k, f, l }, Object.values(l).flatMap((q) => (q ? [q.buffer as ArrayBuffer] : [])));
}
// Un fallo aquí no llega solo a la página: se manda como texto.
self.onmessage = ({ data: { k, url } }: MessageEvent<{ k: string; url: string }>) => { prepara(k, url).catch((e) => envia({ k, error: String(e) })); };
