// Baja, descomprime y reconstruye los trozos del pueblo en otro hilo: ni la portada ni el paseo esperan a esto.
import { baja } from '../baja';
import { abre, listas } from './abre';

const envia = (m: object, t: Transferable[] = []) => (self as unknown as { postMessage(m: object, t: Transferable[]): void }).postMessage(m, t);
async function prepara(k: string, url: string, cuenta: boolean) {
  const q = await abre(await baja(url, cuenta ? (parte) => envia({ k, parte }) : undefined));
  envia({ k, q }, listas(q));
}
// Un fallo aquí no llega solo a la página: se manda como texto.
self.onmessage = ({ data: { k, url, cuenta } }: MessageEvent<{ k: string; url: string; cuenta: boolean }>) => { prepara(k, url, cuenta).catch((e) => envia({ k, error: String(e) })); };
