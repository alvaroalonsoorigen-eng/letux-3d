const ESPERAS = [800, 2500];

/** Hace algo que depende de la red. Si falla, lo intenta hasta tres veces, esperando cada vez más. */
export async function insiste<T>(f: () => Promise<T>): Promise<T> {
  for (let k = 0; ; k++) {
    try { return await f(); } catch (e) {
      if (k >= ESPERAS.length) throw e;
      await new Promise((ok) => setTimeout(ok, ESPERAS[k]));
    }
  }
}

/** Descarga un archivo entero; si se corta a medias, también cuenta como fallo. */
export const baja = (url: string): Promise<ArrayBuffer> => insiste(async () => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`No se ha podido descargar ${url} (${r.status})`);
  return r.arrayBuffer();
});
