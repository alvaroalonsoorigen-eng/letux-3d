import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, DoubleSide, MeshStandardMaterial, SRGBColorSpace, TextureLoader, type Texture } from 'three';
import { TACTIL } from '../entrada';
import { porDelante } from './pordelante';
import { Plano, type P2 } from './taller';
import { caras, telaCaida, type Opciones, type P3 } from './tela';

/** Banderas, carteles y frente del buzón del Ayuntamiento: una sola malla y una sola imagen (scripts/banderas.html), que se pide al acercarse y se suelta al alejarse.
 *  Orden de las banderas, de izquierda a derecha, como en las fotos: Letux, España, Aragón y Unión Europea. */
const IZQ: P2 = [-14.6, -34.1], DER: P2 = [-7.5, -31.9], MEDIO: P2 = [-10.87, -32.43], VER = TACTIL ? 70 : 120, ALERO = 6.25, IMG = 2048;
const PX = (px: number, L: number) => ((px - 315) / 600) * L; // de la foto de fachada del Catastro a metros

/** Como en las fotos del 5 de abril de 2026: sin viento, recogidas en haz junto al mástil y abiertas solo abajo. `baja` es lo que cuelga el amarre por debajo de la punta.
 *  Las medidas de los paños (1,80 x 1,20 y 1,50 x 1,00 m) son estimadas por lo que cuelga cada uno. La baranda se pasa por fuera: barra de arriba y panza de los balaustres. */
/** El margen de sombra se aplica hacia la cara que se ve: si no, el revés del paño se da sombra a sí mismo y sale negro. */
const tela = (m: MeshStandardMaterial) => { const antes = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { antes.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', 'if (dot(transformedNormal, mvPosition.xyz) > 0.) transformedNormal = -transformedNormal;\n#include <shadowmap_vertex>'); }; m.customProgramCacheKey = () => 'tela-por-delante'; return m; };
const PUNTA = ALERO + 0.14, BARANDA = 3.45, FONDO = 0.605;
type Pano = Omit<Opciones, 'barras'> & { px: number; img: [number, number]; baja: number };
const PANOS: Pano[] = [
  { px: 449, img: [0, 0], baja: 0.42, largo: 1.8, alto: 1.2, semilla: 3, pliegues: 4, giro: -1, haz: [[0, 0.03, 0.005], [0.95, 0.055, 0.005], [1.3, 0.12, 0], [1.7, 0.22, 0.04], [2.16, 0.12, 0.12]] },
  { px: 537, img: [1024, 0], baja: 0.3, largo: 1.8, alto: 1.2, semilla: 3, pliegues: 4, giro: -3.4, haz: [[0, 0.035, 0], [1.05, 0.055, -0.005], [1.5, 0.13, -0.05], [2.16, 0.09, 0.02]] },
  { px: 641, img: [0, 683], baja: 0.3, largo: 1.5, alto: 1, semilla: 8, giro: -3.4, haz: [[0, 0.03, 0], [1.2, 0.055, 0], [1.5, 0.09, -0.02], [1.8, 0.06, -0.03]], fondo: 0.08 },
  { px: 739, img: [1024, 683], baja: 0.58, largo: 1.5, alto: 1, semilla: 8, pliegues: 3.5, giro: 1, haz: [[0, 0.03, 0], [0.5, 0.075, 0], [1, 0.12, 0.01], [1.8, 0.08, 0.05]], fondo: 0.11 }];

export function Ayuntamiento({ suelo }: { suelo: (x: number, z: number) => number }) {
  const [t, setT] = useState<Texture | null>(null), pide = useRef(false), cada = useRef(1), { gl, invalidate } = useThree();
  const geo = useMemo(() => {
    const g0 = suelo(...MEDIO), P = new Plano(IZQ, DER, g0), p: number[] = [], n: number[] = [], u: number[] = [], ix: number[] = [], L = P.L;
    for (const { px, img, baja, ...o } of PANOS) {
      const base = p.length / 3, s = PX(px, L), h = PUNTA - g0 - baja, barra = (y: number, z: number): [P3, P3, number] => [[-1, BARANDA + y - h, 0.64 - FONDO + z], [1, BARANDA + y - h, 0.64 - FONDO + z], 0.016];
      const t = telaCaida({ ...o, barras: [barra(0.95, 0), barra(0.5, 0.1), barra(0.3, 0.17)] });
      for (let k = 0; k < t.p.length; k += 3) { p.push(...P.en(s + t.p[k], h + t.p[k + 1], FONDO + t.p[k + 2])); n.push(...P.dir(t.n[k], t.n[k + 1], t.n[k + 2])); }
      for (let k = 0; k < t.uv.length; k += 2) u.push((img[0] + 2 + t.uv[k] * 1020) / IMG, 1 - (img[1] + 2 + t.uv[k + 1] * 679) / IMG);
      for (const k of caras(t.nu, t.nv)) ix.push(base + k);
    }
    // Carteles: izquierda, derecha, abajo, arriba (metros desde la esquina izquierda y la acera), vuelo y recuadro en la imagen.
    const y = 0.03, buz = PX(620, L), pl = PX(710, L);
    for (const [a, b, h0, h1, v, x, w0, w, h] of [
      [buz - 0.203, buz + 0.203, y + 1.0, y + 1.5, 0.203, 0, 1366, 480, 592], [buz - 0.115, buz + 0.105, y + 2.2, y + 2.55, 0.008, 490, 1366, 300, 478], [buz - 0.05, buz + 0.055, y + 2.02, y + 2.18, 0.008, 800, 1366, 150, 230],
      [pl - 0.147, pl + 0.147, y + 2.95, y + 3.075, 0.048, 800, 1610, 320, 136], [PX(796, L), PX(913, L), y + 1.22, y + 1.44, 0.112, 800, 1800, 1240, 188]]) {
      const k = p.length / 3; p.push(...P.en(a, h0, v), ...P.en(b, h0, v), ...P.en(b, h1, v), ...P.en(a, h1, v)); for (let q = 0; q < 4; q++) n.push(...P.n); const U = (d: number) => (x + d) / IMG, V = (d: number) => 1 - (w0 + d) / IMG; u.push(U(1), V(h - 1), U(w - 1), V(h - 1), U(w - 1), V(1), U(1), V(1)); ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(u), 2)); g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3)); g.setIndex(ix); return g;
  }, [suelo]);
  const mat = useMemo(() => t && tela(porDelante(new MeshStandardMaterial({ map: t, side: DoubleSide, shadowSide: DoubleSide, roughness: 0.82, metalness: 0, envMapIntensity: 0.75 }))), [t]);
  useEffect(() => () => { geo.dispose(); }, [geo]);
  useEffect(() => { if (mat) { gl.shadowMap.needsUpdate = true; invalidate(); } }, [mat, gl, invalidate]); // al llegar la imagen hay que redibujar aunque la escena esté quieta
  useEffect(() => () => { t?.dispose(); mat?.dispose(); }, [t, mat]);
  useFrame(({ camera }, dt) => {
    if ((cada.current += dt) < 0.4) return; cada.current = 0;
    const lejos = Math.hypot(camera.position.x - MEDIO[0], camera.position.z - MEDIO[1]);
    if (t && lejos > VER * 1.6) { pide.current = false; setT(null); }
    if (pide.current || lejos > VER) return; pide.current = true;
    new TextureLoader().load(document.getElementById('mat-ayuntamiento-m-webp')?.textContent || `${import.meta.env.BASE_URL}mat/${TACTIL ? 'ayuntamiento-m' : 'ayuntamiento'}.webp${import.meta.env.MARCA}`, (x) => { x.colorSpace = SRGBColorSpace; x.anisotropy = Math.min(TACTIL ? 4 : 12, gl.capabilities.getMaxAnisotropy()); setT(x); invalidate(); }, undefined, () => { pide.current = false; });
  });
  return mat ? <mesh geometry={geo} material={mat} castShadow receiveShadow /> : null;
}
