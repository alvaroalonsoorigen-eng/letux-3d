import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, MeshStandardMaterial, SRGBColorSpace, TextureLoader, type Texture } from 'three';
import { TACTIL } from '../entrada';
import { porDelante } from './pordelante';
import { PANELES } from './casas/baturros';

/** Los dos paneles de azulejo de Fueros de Aragón 16. Una sola imagen para ambos, que se pide al acercarse y se suelta al alejarse. */
const IZQ = [101, -4.6], DER = [103.5, -0.9], VUELO = 0.036, VER = TACTIL ? 60 : 110, SUELO = -3;
export function Baturros() {
  const [t, setT] = useState<Texture | null>(null), pide = useRef(false), cada = useRef(1), { gl, invalidate } = useThree();
  const geo = useMemo(() => {
    const L = Math.hypot(DER[0] - IZQ[0], DER[1] - IZQ[1]), ux = (DER[0] - IZQ[0]) / L, uz = (DER[1] - IZQ[1]) / L, nx = -uz, nz = ux, p: number[] = [], u: number[] = [], n: number[] = [];
    PANELES.forEach(([l, r, a, b], i) => { for (const [x, y, s, v] of [[l, a, 0, 0], [r, a, 1, 0], [r, b, 1, 1], [l, a, 0, 0], [r, b, 1, 1], [l, b, 0, 1]]) { p.push(IZQ[0] + ux * x + nx * VUELO, SUELO + y, IZQ[1] + uz * x + nz * VUELO); u.push((i + 0.002 + s * 0.996) / 2, v); n.push(nx, 0, nz); } });
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(u), 2)); g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3)); return g;
  }, []);
  const mat = useMemo(() => t && porDelante(new MeshStandardMaterial({ map: t, roughness: 0.34, metalness: 0, envMapIntensity: 0.6 })), [t]);
  useEffect(() => () => { geo.dispose(); }, [geo]);
  useEffect(() => { if (mat) invalidate(); }, [mat, invalidate]); // al llegar la imagen hay que redibujar aunque la escena esté quieta
  useEffect(() => () => { t?.dispose(); mat?.dispose(); }, [t, mat]);
  useFrame(({ camera }, dt) => {
    if ((cada.current += dt) < 0.4) return; cada.current = 0;
    const lejos = Math.hypot(camera.position.x - IZQ[0], camera.position.z - IZQ[1]);
    if (t && lejos > VER * 1.6) { pide.current = false; setT(null); }
    if (pide.current || lejos > VER) return; pide.current = true;
    new TextureLoader().load(document.getElementById('mat-baturros-m-webp')?.textContent || `${import.meta.env.BASE_URL}mat/${TACTIL ? 'baturros-m' : 'baturros'}.webp${import.meta.env.MARCA}`, (x) => { x.colorSpace = SRGBColorSpace; x.anisotropy = Math.min(TACTIL ? 4 : 12, gl.capabilities.getMaxAnisotropy()); setT(x); invalidate(); }, undefined, () => { pide.current = false; });
  });
  return mat ? <mesh geometry={geo} material={mat} receiveShadow /> : null;
}
