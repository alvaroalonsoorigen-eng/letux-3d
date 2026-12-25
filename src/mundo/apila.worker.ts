import { baja } from '../baja';

const envia = (m: ArrayBuffer | string, t: Transferable[] = []) => (self as unknown as { postMessage(m: ArrayBuffer | string, t: Transferable[]): void }).postMessage(m, t);
/** Con `hoja`, todas las capas vienen en una sola imagen, de siete en siete. */
async function apila(talla: number, urls: string[], hoja = 0) {
  const n = talla * talla * 4, todo = new Uint8Array(n * (hoja || urls.length));
  const g = new OffscreenCanvas(talla, talla).getContext('2d', { willReadFrequently: true })!;
  const ims = await Promise.all(urls.map(async (u) => createImageBitmap(new Blob([await baja(u)]))));
  // Las filas se dan la vuelta para que "arriba" de la foto sea "arriba" en el muro.
  g.setTransform(1, 0, 0, -1, 0, talla);
  for (let i = 0; i < (hoja || ims.length); i++) {
    if (hoja) g.drawImage(ims[0], (i % 7) * talla, Math.floor(i / 7) * talla, talla, talla, 0, 0, talla, talla); else g.drawImage(ims[i], 0, 0, talla, talla);
    todo.set(g.getImageData(0, 0, talla, talla).data, i * n);
  }
  ims.forEach((im) => im.close());
  envia(todo.buffer, [todo.buffer]);
}
// Un fallo aquí no llega solo a la página: se manda como texto.
self.onmessage = ({ data }: MessageEvent<{ talla: number; urls: string[]; hoja?: number }>) => { apila(data.talla, data.urls, data.hoja).catch((e) => envia(String(e))); };
