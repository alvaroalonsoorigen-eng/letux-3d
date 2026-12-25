import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { type BufferGeometry, Color, Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { azar } from '../../datos';
import { TACTIL, entrada } from '../../entrada';
import { comun, materialMata } from './hojas';
import { type Forma, FORMAS, mata } from './portes';

/** Lo que se dibuja en cada punto de la lista cocida: forma, ancho y alto en metros, y si va seca. */
export type Mata = { forma: Forma; r: number; h: number; seca: boolean; luz?: number; tono?: string };
/** [x, y, z, valor] de `pueblo.matas` a mata. `t` es un azar fijo de 0 a 1 para ese punto. */
export type Traductor = (v: number, t: number, t2: number) => Mata;
/** Valor: 0 seca baja, 0,4 a 0,6 césped, 0,9 hierba alta, 1 verde suelta, más de 1 zarza de esa talla, 3 o más carrizo. Vale para Almazul y Letux; Moyuela solo usa 0 y 1. */
export const comunes: Traductor = (v, t, t2) =>
  v >= 3 ? { forma: 'carrizo', r: 0.8 + t * 0.3, h: 0.95 + (v - 3) * 0.6 + t * 0.35, seca: false }
    : v > 1 ? { forma: 'zarza', r: v * 0.62, h: v * 0.62 * (0.72 + t * 0.62), seca: false }
      : v >= 0.4 && v <= 0.6 ? { forma: 'cesped', r: 0.75 + t * 0.35, h: 0.2 + t2 * 0.16, seca: t < 0.12 }
        : v === 1 && t2 < 0.3 ? { forma: 'zarza', r: 0.4 + t * 0.3, h: 0.35 + t * 0.25, seca: false }
          : v > 0 ? { forma: 'hierba', r: 0.5 + t * 0.35, h: 0.4 + t * 0.4, seca: v < 1 && t2 < 0.4 }
            : { forma: 'hierba', r: 0.38 + t * 0.3, h: 0.26 + t * 0.26, seca: true };
/** Huerta: la talla de las zarzas lleva 0,6 sumado. */
export const deHuerta: Traductor = (v, t, t2) => (v > 1 ? { forma: 'zarza', r: v - 0.6, h: (v - 0.6) * (0.66 + t * 0.58), seca: false } : comunes(v, t, t2));

const TROZO = 20, CERCA = TACTIL ? 11 : 24, LEJOS = TACTIL ? 46 : 88;
const SECO = ['#c9b982', '#d2c492', '#b8ab74', '#b0aa70', '#c2b07c'].map((h) => new Color(h)), VERDE = ['#84915a', '#76854f', '#949a64', '#9c9a68', '#6e7d4a'].map((h) => new Color(h));

export function Matas({ lista, traduce = comunes }: { lista: Float32Array; traduce?: Traductor }) {
  const geos = useMemo(() => FORMAS.map((f) => mata(f)), []), grupo = useRef<Group>(null), t = useRef(1);
  const trozos = useMemo(() => {
    const r = new Map<string, number[]>();
    for (let k = 0; k < lista.length; k += 4) { const x = lista[k], z = lista[k + 2], c = Math.floor(x / TROZO) + ',' + Math.floor(z / TROZO) + ',' + FORMAS.indexOf(traduce(lista[k + 3], azar(x * 17 + z * 3), azar(x * 5 + z)).forma), l = r.get(c); if (l) l.push(k); else r.set(c, [k]); }
    return [...r].map(([c, l]) => { const [i, j, g] = c.split(',').map(Number); return { l, g, x: (i + 0.5) * TROZO, z: (j + 0.5) * TROZO, im: null as InstancedMesh | null }; });
  }, [lista, traduce]);
  useFrame(({ camera }, dt) => {
    const n = entrada.nivel, R = CERCA * n, F = LEJOS * n; comun.uMA.value.set(R * 0.45, R); comun.uMF.value.set(F * 0.7, F);
    if ((t.current += dt) < 0.2) return;
    t.current = 0; let nuevos = 0; const p = camera.position;
    for (const q of trozos) {
      const d = Math.hypot(Math.max(0, Math.abs(q.x - p.x) - TROZO / 2), Math.max(0, Math.abs(q.z - p.z) - TROZO / 2)), si = d < F + 2 && p.y < 90;
      if (si && !q.im && nuevos < 8) { q.im = levanta(lista, q.l, geos[q.g].media, traduce); grupo.current?.add(q.im); nuevos++; }
      if (q.im) { q.im.visible = si; q.im.geometry = geos[q.g][d < R + 2 ? 'cerca' : 'media']; }
    }
  });
  return <group ref={grupo} name="matas" />;
}
function levanta(v: Float32Array, l: number[], geo: BufferGeometry, traduce: Traductor) {
  const im = new InstancedMesh(geo, materialMata().m, l.length), mt = new Matrix4(), q = new Quaternion(), eje = new Vector3(0, 1, 0), c = new Color();
  l.forEach((k, i) => {
    const x = v[k], z = v[k + 2], t = azar(x * 17 + z * 3), t2 = azar(x * 5 + z), m = traduce(v[k + 3], t, t2), T = m.seca ? SECO : VERDE;
    im.setMatrixAt(i, mt.compose(new Vector3(x, v[k + 1] - 0.03 - (m.forma === 'zarza' ? m.h * 0.08 : 0), z), q.setFromAxisAngle(eje, t * 6.28), new Vector3(m.r, m.h, m.r * (0.8 + t2 * 0.4))));
    im.setColorAt(i, (m.tono ? c.set(m.tono) : c.copy(T[Math.floor(azar(x + z * 11) * T.length)])).multiplyScalar(m.luz ?? (m.forma === 'cesped' ? 1.45 : 1) * (0.92 + t * 0.24)));
  });
  im.name = 'matas'; im.receiveShadow = true; im.matrixAutoUpdate = false; im.computeBoundingSphere(); return im;
}
