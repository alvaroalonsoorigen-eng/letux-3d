import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, Color, MeshStandardMaterial, SRGBColorSpace, TextureLoader, type Texture } from 'three';
import { TACTIL } from '../entrada';
import { porDelante } from './pordelante';
import { contorno, PARED, PIE, VUELO } from './paredmural';
import { Plano } from './taller';

/** El mural del Corralaz. La imagen se pide al acercarse y se suelta al alejarse; mientras llega se ve la pared en azul. */
const VER = TACTIL ? 90 : 160, ALTO = 6.5, ANCHO = 21.9;
export function Mural({ suelo }: { suelo: (x: number, z: number) => number }) {
  const [t, setT] = useState<Texture | null>(null), pide = useRef(false), cada = useRef(1), { gl, invalidate } = useThree();
  const geo = useMemo(() => {
    const P = new Plano(...PARED, suelo(...PIE)), q = contorno(P.L), p: number[] = [], u: number[] = [], n: number[] = [];
    for (const [a, b, c] of [[0, 1, 2], [0, 2, 3], [0, 3, 5], [3, 4, 5]]) for (const k of [a, b, c]) { p.push(...P.en(...q[k], VUELO)); u.push((q[k][0] / P.L) * (P.L / ANCHO), q[k][1] / ALTO); n.push(...P.n); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(u), 2)); g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3)); return g;
  }, [suelo]);
  const mat = useMemo(() => t && porDelante(new MeshStandardMaterial({ map: t, color: new Color(0.9, 0.9, 0.9), roughness: 0.96, metalness: 0, envMapIntensity: 0.7 })), [t]);
  useEffect(() => () => { geo.dispose(); }, [geo]);
  useEffect(() => { if (mat) invalidate(); }, [mat, invalidate]); // al llegar la imagen hay que redibujar aunque la escena esté quieta
  useEffect(() => () => { t?.dispose(); mat?.dispose(); }, [t, mat]);
  useFrame(({ camera }, dt) => {
    if ((cada.current += dt) < 0.4) return; cada.current = 0;
    const lejos = Math.hypot(camera.position.x - PIE[0], camera.position.z - PIE[1]);
    if (t && lejos > VER * 1.6) { pide.current = false; setT(null); }
    if (pide.current || lejos > VER) return; pide.current = true;
    const f = TACTIL ? 'mural-m' : 'mural';
    new TextureLoader().load(document.getElementById('mat-mural-m-webp')?.textContent || `${import.meta.env.BASE_URL}mat/${f}.webp${import.meta.env.MARCA}`, (x) => { x.colorSpace = SRGBColorSpace; x.anisotropy = Math.min(TACTIL ? 4 : 12, gl.capabilities.getMaxAnisotropy()); setT(x); invalidate(); }, undefined, () => { pide.current = false; });
  });
  return mat ? <mesh geometry={geo} material={mat} receiveShadow /> : null;
}
