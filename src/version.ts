import { entrada, getUi } from './entrada';

/** Recarga la página en el mismo sitio y con la misma mirada. */
export function recargaAqui() {
  const u = new URL(location.href), g = (r: number) => ((r * 180) / Math.PI).toFixed(1);
  if (getUi().dentro) { u.searchParams.set('pos', `${entrada.x.toFixed(2)},${entrada.z.toFixed(2)},0`); u.searchParams.set('yaw', g(entrada.yaw)); u.searchParams.set('pitch', g(entrada.pitch)); u.searchParams.set('go', '1'); }
  location.replace(u);
}

let mirando = false;
/**
 * Al publicar, los trozos del pueblo cambian de nombre: a quien estaba dentro le empiezan a faltar. Si uno ya no existe, se mira
 * si la página publicada es otra y, solo entonces, se recarga en el mismo sitio. Una vez por versión: nunca entra en bucle.
 */
export async function siHayVersionNueva(fallo: unknown) {
  if (mirando || !/\(404\)/.test(String(fallo))) return;
  mirando = true; setTimeout(() => { mirando = false; }, 60000);
  try {
    const guion = /<script[^>]+type="module"[^>]+src="([^"]+)"/, mia = document.querySelector('script[type="module"][src]')?.getAttribute('src');
    const r = await fetch(location.pathname, { cache: 'no-store' }), nueva = r.ok ? guion.exec(await r.text())?.[1] : undefined;
    if (!mia || !nueva || nueva === mia || sessionStorage.getItem('version-nueva') === nueva) return;
    sessionStorage.setItem('version-nueva', nueva); recargaAqui();
  } catch { /* sin red o sin almacenamiento: se sigue como estaba */ }
}
