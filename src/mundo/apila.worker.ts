import { baja } from '../baja';

const envia = (m: ArrayBuffer | string, t: Transferable[] = []) => (self as unknown as { postMessage(m: ArrayBuffer | string, t: Transferable[]): void }).postMessage(m, t);
async function apila(talla: number, urls: string[]) {
  const n = talla * talla * 4, todo = new Uint8Array(n * urls.length);
  const g = new OffscreenCanvas(talla, talla).getContext('2d', { willReadFrequently: true })!;
  const ims = await Promise.all(urls.map(async (u) => createImageBitmap(new Blob([await baja(u)]))));
  // Las filas se dan la vuelta para que "arriba" de la foto sea "arriba" en el muro.
  g.setTransform(1, 0, 0, -1, 0, talla);
  ims.forEach((im, i) => { g.drawImage(im, 0, 0, talla, talla); im.close(); todo.set(g.getImageData(0, 0, talla, talla).data, i * n); });
  envia(todo.buffer, [todo.buffer]);
}
// Un fallo aquí no llega solo a la página: se manda como texto.
self.onmessage = ({ data }: MessageEvent<{ talla: number; urls: string[] }>) => { apila(data.talla, data.urls).catch((e) => envia(String(e))); };
