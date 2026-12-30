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

/** Milisegundos sin recibir nada a partir de los que una descarga se da por muerta: sin cobertura, muchos móviles ni avisan. */
const MUDA = 20000;

/** Descarga un archivo entero; si se corta o se queda muda a medias, también cuenta como fallo. */
export const baja = (url: string, avisa?: (parte: number) => void, luego = false): Promise<ArrayBuffer> => insiste(async () => {
  const corte = new AbortController(); let reloj = 0;
  const late = () => { clearTimeout(reloj); reloj = setTimeout(() => corte.abort(), luego ? MUDA * 3 : MUDA) as unknown as number; };
  late();
  try {
    const r = await fetch(url, luego ? { priority: 'low', signal: corte.signal } : { signal: corte.signal });
    if (!r.ok) throw new Error(`No se ha podido descargar ${url} (${r.status})`);
    if (!r.body) return await r.arrayBuffer();
    const total = avisa ? Number(r.headers.get('content-length')) : 0, lector = r.body.getReader(), partes: Uint8Array[] = []; let n = 0;
    for (;;) { late(); const { done, value } = await lector.read(); if (done) break; partes.push(value); n += value.length; if (total) avisa!(Math.min(1, n / total)); }
    const todo = new Uint8Array(n); let o = 0; for (const p of partes) { todo.set(p, o); o += p.length; }
    return todo.buffer;
  } finally { clearTimeout(reloj); }
});

/** Cuánto lleva bajado el pueblo, de 0 a 100: lo enseña el botón de la portada. */
const oyentes = new Set<(n: number) => void>(); let llevo = 0;
export const avance = { pon(n: number) { const e = Math.floor(n * 100); if (e !== llevo) { llevo = e; oyentes.forEach((f) => f(e)); } }, oye(f: (n: number) => void) { oyentes.add(f); f(llevo); return () => { oyentes.delete(f); }; } };
