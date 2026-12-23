self.onmessage = async ({ data }: MessageEvent<{ talla: number; urls: string[] }>) => {
  const { talla, urls } = data, n = talla * talla * 4, todo = new Uint8Array(n * urls.length);
  const g = new OffscreenCanvas(talla, talla).getContext('2d', { willReadFrequently: true })!;
  const ims = await Promise.all(urls.map(async (u) => createImageBitmap(await (await fetch(u)).blob())));
  // Las filas se dan la vuelta para que "arriba" de la foto sea "arriba" en el muro.
  g.setTransform(1, 0, 0, -1, 0, talla);
  ims.forEach((im, i) => { g.drawImage(im, 0, 0, talla, talla); im.close(); todo.set(g.getImageData(0, 0, talla, talla).data, i * n); });
  (self as unknown as { postMessage(m: ArrayBuffer, t: Transferable[]): void }).postMessage(todo.buffer, [todo.buffer]);
};
export {};
