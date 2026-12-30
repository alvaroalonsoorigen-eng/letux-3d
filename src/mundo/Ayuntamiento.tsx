import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, DoubleSide, MeshStandardMaterial, SRGBColorSpace, TextureLoader, type Texture } from 'three';
import { TACTIL } from '../entrada';
import { porDelante } from './pordelante';
import { Plano, type P2 } from './taller';

/** Banderas, carteles y frente del buzón del Ayuntamiento: una sola malla y una sola imagen (scripts/banderas.html), que se pide al acercarse y se suelta al alejarse.
 *  Orden de las banderas, de izquierda a derecha, como en las fotos: Letux, España, Aragón y Unión Europea. */
const IZQ: P2 = [-14.6, -34.1], DER: P2 = [-7.5, -31.9], MEDIO: P2 = [-10.87, -32.43], VER = TACTIL ? 70 : 120, ALERO = 6.25, IMG = 2048;
const PX = (px: number, L: number) => ((px - 315) / 600) * L; // de la foto de fachada del Catastro a metros

/** Paño de 1,50 x 1,00 m colgado de la esquina alta: se gira hasta que cae a plomo y se pliega en vertical, sin estirarse. El escudo queda en el pliegue ancho del frente. */
const LARGO = 1.5, ALTO = 1, GIRO = 0.72, NU = 42, NV = 12;
type Pano = { px: number; img: [number, number]; escudo: number; sem: number };
const PANOS: Pano[] = [{ px: 449, img: [0, 0], escudo: 0.75, sem: 0 }, { px: 537, img: [1024, 0], escudo: 0.5, sem: 1.3 }, { px: 641, img: [0, 683], escudo: 0.48, sem: 2.1 }, { px: 739, img: [1024, 683], escudo: 0.75, sem: 3.2 }];

/** Perfil de los pliegues, amplios y sin volver sobre sí mismos para que el borde del paño acabe en onda suave: para cada distancia sobre la tela, cuánto avanza de lado y hacia fuera. */
function pliegues(centro: number, sem: number) {
  const n = 400, s0 = -0.7, paso = 2.1 / n, X = [0], Z = [0], ang = (s: number) => { const q = s - centro, f = Math.max(0, Math.abs(q) - 0.13), g = Math.min(1, f / 0.1); return Math.sin(q * 5 + sem) * 0.28 * (1 - g) + g * 1.6 * Math.sin((Math.sign(q) * f * 6.28319) / 0.56); };
  for (let k = 0; k < n; k++) { const a = ang(s0 + (k + 0.5) * paso); X.push(X[k] + Math.cos(a) * paso); Z.push(Z[k] + Math.sin(a) * paso); }
  const lee = (T: number[], s: number) => { const f = Math.min(n - 0.001, Math.max(0, (s - s0) / paso)), i = Math.floor(f); return T[i] + (T[i + 1] - T[i]) * (f - i); }, x0 = lee(X, 0), z0 = lee(Z, 0);
  return (s: number): [number, number] => [lee(X, s) - x0, lee(Z, s) - z0];
}

export function Ayuntamiento({ suelo }: { suelo: (x: number, z: number) => number }) {
  const [t, setT] = useState<Texture | null>(null), pide = useRef(false), cada = useRef(1), { gl, invalidate } = useThree();
  const geo = useMemo(() => {
    const g0 = suelo(...MEDIO), P = new Plano(IZQ, DER, g0), p: number[] = [], u: number[] = [], ix: number[] = [], L = P.L;
    for (const { px, img, escudo, sem } of PANOS) {
      const base = p.length / 3, s = PX(px, L), alto = ALERO - g0 - 0.02, c = Math.cos(GIRO), q = Math.sin(GIRO), f = pliegues(escudo * c - 0.5 * q, sem);
      for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
        const a = (i / NU) * LARGO, b = (j / NV) * ALTO, [x, z] = f(a * c - b * q), cae = a * q + b * c, w = 0.012 * Math.sin(cae * 5 + sem) * Math.min(1, cae * 2);
        p.push(...P.en(s + 0.02 + x + w, alto - cae, 0.605 + 0.05 + z + 0.02 * Math.min(1, cae)));
        u.push((img[0] + 2 + (i / NU) * 1020) / IMG, 1 - (img[1] + 2 + (j / NV) * 679) / IMG);
      }
      for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const k = base + j * (NU + 1) + i; ix.push(k, k + NU + 1, k + 1, k + 1, k + NU + 1, k + NU + 2); }
    }
    // Carteles: izquierda, derecha, abajo, arriba (metros desde la esquina izquierda y la acera), vuelo y recuadro en la imagen.
    const y = 0.03, buz = PX(620, L), pl = PX(710, L);
    for (const [a, b, h0, h1, v, x, w0, w, h] of [
      [buz - 0.203, buz + 0.203, y + 1.0, y + 1.5, 0.203, 0, 1366, 480, 592], [buz - 0.115, buz + 0.105, y + 2.2, y + 2.55, 0.008, 490, 1366, 300, 478], [buz - 0.05, buz + 0.055, y + 2.02, y + 2.18, 0.008, 800, 1366, 150, 230],
      [pl - 0.147, pl + 0.147, y + 2.95, y + 3.075, 0.048, 800, 1610, 320, 136], [PX(796, L), PX(913, L), y + 1.22, y + 1.44, 0.112, 800, 1800, 1240, 188]]) {
      const k = p.length / 3; p.push(...P.en(a, h0, v), ...P.en(b, h0, v), ...P.en(b, h1, v), ...P.en(a, h1, v)); const U = (d: number) => (x + d) / IMG, V = (d: number) => 1 - (w0 + d) / IMG; u.push(U(1), V(h - 1), U(w - 1), V(h - 1), U(w - 1), V(1), U(1), V(1)); ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(u), 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }, [suelo]);
  const mat = useMemo(() => t && porDelante(new MeshStandardMaterial({ map: t, side: DoubleSide, shadowSide: DoubleSide, roughness: 0.82, metalness: 0, envMapIntensity: 0.75 })), [t]);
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
