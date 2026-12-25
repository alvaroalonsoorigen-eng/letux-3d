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
export const baja = (url: string, avisa?: (parte: number) => void, luego = false): Promise<ArrayBuffer> => insiste(async () => {
  const r = await (luego ? fetch(url, { priority: 'low' }) : fetch(url));
  if (!r.ok) throw new Error(`No se ha podido descargar ${url} (${r.status})`);
  const total = avisa && r.body ? Number(r.headers.get('content-length')) : 0;
  if (!total) return r.arrayBuffer();
  const lector = r.body!.getReader(), partes: Uint8Array[] = []; let n = 0;
  for (;;) { const { done, value } = await lector.read(); if (done) break; partes.push(value); n += value.length; avisa!(Math.min(1, n / total)); }
  const todo = new Uint8Array(n); let o = 0; for (const p of partes) { todo.set(p, o); o += p.length; }
  return todo.buffer;
});

/** Cuánto lleva bajado el pueblo, de 0 a 100: lo enseña el botón de la portada. */
let oyente: ((n: number) => void) | null = null, llevo = 0;
export const avance = { pon(n: number) { const e = Math.floor(n * 100); if (e !== llevo) { llevo = e; oyente?.(e); } }, oye(f: (n: number) => void) { oyente = f; f(llevo); return () => { oyente = null; }; } };
