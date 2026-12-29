import { useSyncExternalStore } from 'react';

export const URL_ = new URLSearchParams(location.search);

/**
 * Móvil o tableta. No basta con preguntar por «hover: none»: muchos Android (los Samsung, entre otros) dicen que
 * sí tienen puntero fino. Se mira también el sistema, y el iPad, que se presenta como un Mac con pantalla táctil.
 */
function esTactil() {
  const n = navigator as Navigator & { userAgentData?: { mobile?: boolean } }, ua = n.userAgent || '';
  const cumple = (q: string) => typeof matchMedia === 'function' && matchMedia(q).matches;
  return cumple('(hover: none) and (pointer: coarse)') || !!n.userAgentData?.mobile
    || /Android|iPhone|iPad|iPod|Mobile|Silk|HarmonyOS|OpenHarmony|Tablet/i.test(ua)
    || (/Macintosh/.test(ua) && n.maxTouchPoints > 1)
    // «Sitio de ordenador» en Android: el agente dice Linux de PC, pero el procesador sigue siendo de móvil.
    || (n.maxTouchPoints > 0 && /arm|aarch/i.test(n.platform || '') && !/CrOS/.test(ua))
    || (n.maxTouchPoints > 0 && cumple('(pointer: coarse)') && !cumple('(any-pointer: fine)'));
}
export const TACTIL = esTactil();

export type Lugar = { nombre: string; que: string; x: number; z: number; yaw: number; pitch: number };
export const LUGARES: Lugar[] = [
  { nombre: 'Plaza de España', que: 'Ayuntamiento', x: 1, z: -15, yaw: 24, pitch: 8 },
  { nombre: 'Santiago Mínguez', que: 'Calle casa a casa', x: 82.6, z: 57, yaw: -52, pitch: 8 },
  { nombre: 'El Corralaz', que: 'Fueros de Aragón', x: 98, z: -7, yaw: 75, pitch: 8 },
  { nombre: 'Calle Huerta', que: 'Junto a las huertas', x: 115, z: 85, yaw: 125, pitch: 4 },
  { nombre: 'Iglesia y palacio', que: 'Marqueses de Lazán', x: -6, z: 0, yaw: 95, pitch: 14 },
  { nombre: 'Ermita', que: 'Virgen de los Dolores', x: 178, z: 536, yaw: 88, pitch: 8 },
  { nombre: 'Frontón', que: 'Junto al camino de Belchite', x: 221, z: -122, yaw: -126, pitch: 8 },
  { nombre: 'Piscinas', que: 'Junto a la A-1506', x: 284.5, z: -371, yaw: 63, pitch: -6 },
];
export function irA(l: Lugar) {
  entrada.ir = l;
  if (entrada.aereo) alternarAereo();
  setUi({ mapa: false, menu: false });
}

export const entrada = {
  yaw: 0, pitch: 0,
  teclas: new Set<string>(),
  joyX: 0, joyY: 0,
  aereo: false,
  rapido: false,
  x: 0, z: 0,
  /** Sitio al que saltar en el próximo fotograma. */
  ir: null as Lugar | null,
  /** Momento del último giro o paso: las cargas pesadas esperan a que la persona esté quieta. */
  movido: 0,
  /** Nivel de detalle que aguanta el aparato: 1 completo; baja si no llega a una imagen fluida. */
  nivel: 1,
};

/** Preferencias que se recuerdan entre visitas (si el navegador lo permite). */
function guardado(k: string) { try { return localStorage.getItem('letux-' + k) === '1'; } catch { return false; } }
export function invertirGiro() {
  const v = !ui.invertido;
  try { localStorage.setItem('letux-invertido', v ? '1' : '0'); } catch { /* sin almacenamiento */ }
  setUi({ invertido: v });
}

type Ui = { dentro: boolean; lugar: string; cargado: boolean; error: string | null; aereo: boolean; mapa: boolean; rapido: boolean; raton: boolean; fijo: boolean; menu: boolean; ayuda: boolean; invertido: boolean; tactil: boolean };
let ui: Ui = { dentro: URL_.has('go'), lugar: '', cargado: false, error: null, aereo: false, mapa: false, rapido: false, raton: false, fijo: false, menu: false, ayuda: false, invertido: guardado('invertido'), tactil: TACTIL };
const oyentes = new Set<() => void>();
export const getUi = () => ui;
export function setUi(p: Partial<Ui>) {
  const n = { ...ui, ...p };
  if ((Object.keys(p) as (keyof Ui)[]).every((k) => n[k] === ui[k])) return;
  ui = n;
  oyentes.forEach((f) => f());
}
export function useUi<T>(sel: (u: Ui) => T): T {
  return useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, () => sel(ui));
}

// Red de seguridad: si un dedo toca la pantalla, salen los mandos aunque el aparato se haya presentado como ordenador.
// En un portátil con pantalla táctil, al volver al ratón vuelven los de escritorio.
addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse') { if (!ui.tactil) { setUi({ tactil: true }); soltarRaton(); } }
  else if (!TACTIL && ui.tactil) setUi({ tactil: false });
}, true);
addEventListener('touchstart', () => { if (!ui.tactil) setUi({ tactil: true }); }, { capture: true, passive: true });

/**
 * Tamaño de los mandos según la pantalla de verdad. En «sitio de ordenador» el móvil dibuja una página de 980 puntos
 * en una pantalla de 390: todo sale a menos de la mitad, y se agranda en esa proporción. En tableta el mando crece algo.
 */
export function medir() {
  if (typeof innerWidth === 'undefined') return;
  const h = document.documentElement, a = innerWidth, b = innerHeight, l = [screen.width || a, screen.height || b].sort((p, q) => p - q);
  let f = ui.tactil ? Math.min(3.2, a / (a > b ? l[1] : l[0])) : 1;
  if (!(f > 1.15)) f = 1;
  const real = Math.min(a, b) / f, d = f * Math.max(112, Math.min(152, 112 + (real - 480) * 0.12));
  h.style.setProperty('--joy', Math.round(d) + 'px'); h.style.setProperty('--f', f.toFixed(3));
  h.classList.toggle('con-dedos', ui.tactil); h.classList.toggle('ampliada', f > 1);
}
addEventListener('resize', medir); oyentes.add(medir); medir();

const MOVIMIENTO = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight']);
addEventListener('keydown', (e) => {
  const t = e.target as HTMLElement | null;
  if (t?.tagName === 'TEXTAREA' || t?.tagName === 'INPUT') return;
  if (MOVIMIENTO.has(e.code)) { entrada.teclas.add(e.code); e.preventDefault(); }
  if (e.code === 'KeyV' && !e.repeat) alternarAereo();
  if (e.code === 'KeyM' && !e.repeat) { const si = !ui.mapa; setUi({ mapa: si, menu: false }); if (si) soltarRaton(); }
  if (e.code === 'KeyQ' && !e.repeat && ui.dentro) mirarSinPulsar();
  if (e.code === 'KeyR' && !e.repeat) alternarRapido();
  if (e.code === 'KeyL' && !e.repeat && ui.dentro) abrirMenu(!ui.menu);
  if (e.code === 'KeyH' && !e.repeat) abrirAyuda(!ui.ayuda);
  if (e.code === 'Escape' && !document.pointerLockElement) { if (ventanaAbierta()) setUi({ menu: false, mapa: false, ayuda: false }); else if (ui.dentro && !ui.tactil) setUi({ dentro: false }); }
});
export function soltarRaton() { if (document.pointerLockElement) document.exitPointerLock(); }
/** El cursor va siempre libre para poder pulsar los botones. Quien lo prefiera puede pedir que la vista siga al ratón; un clic o Esc lo devuelve. */
export function mirarSinPulsar() {
  if (document.pointerLockElement) { soltarRaton(); return; }
  if (ui.tactil) return;
  setUi({ menu: false, mapa: false, ayuda: false });
  try { (document.querySelector('canvas')?.requestPointerLock() as Promise<void> | undefined)?.catch?.(() => {}); } catch { /* navegador sin captura */ }
}
export const ventanaAbierta = () => ui.menu || ui.mapa || ui.ayuda;
export function abrirAyuda(si: boolean) {
  setUi({ ayuda: si, menu: false, mapa: false });
  if (si) soltarRaton();
}
/** Abre o cierra el panel de lugares; al abrirlo se suelta el ratón para poder pulsar. */
export function abrirMenu(si: boolean) {
  setUi({ menu: si, mapa: false });
  if (si) soltarRaton();
}

export function alternarRapido() {
  entrada.rapido = !entrada.rapido;
  setUi({ rapido: entrada.rapido });
}
export function alternarAereo() {
  entrada.aereo = !entrada.aereo;
  if (entrada.aereo) entrada.pitch = Math.min(entrada.pitch, -0.55);
  else entrada.pitch = Math.max(entrada.pitch, -0.2);
  setUi({ aereo: entrada.aereo });
}
addEventListener('keyup', (e) => entrada.teclas.delete(e.code));
addEventListener('blur', () => entrada.teclas.clear());

export const SENS_RATON = 0.0022, SENS_DEDO = 0.0055;
export function girar(dx: number, dy: number, sens: number) {
  entrada.movido = performance.now();
  entrada.yaw -= dx * sens;
  entrada.pitch = Math.max(-1.35, Math.min(1.35, entrada.pitch - dy * sens));
}
/** Con el dedo se arrastra la escena, como en Street View: si el dedo va a la derecha, la vista gira a la izquierda. */
export function arrastrar(dx: number, dy: number) {
  const k = ui.invertido ? 1 : -1;
  girar(dx * k, dy * k, SENS_DEDO);
}
