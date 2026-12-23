import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { type BufferGeometry, Color, type Group, InstancedMesh, Matrix4, type MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { azar, caja, dentro, type Datos } from '../datos';
import { TACTIL } from '../entrada';
import { mata, materialFollaje } from './follaje';

const FUERA = new Set(['cultivo', 'plaza', 'deporte', 'piscina', 'cementerio', 'aparcamiento', 'agua']);

export function puestos(d: Datos): number[][] {
  const r = d.casco, oc = d.colorCasco;
  if (!oc) return [];
  const C = 2;
  const ocupa = new Set<number>();
  const marca = (x: number, z: number) => ocupa.add(Math.floor(x / C) * 100003 + Math.floor(z / C));
  for (const c of d.calles) for (let k = 0; k + 3 < c.p.length; k += 3) {
    const ax = c.p[k], az = c.p[k + 2], bx = c.p[k + 3], bz = c.p[k + 5], L = Math.hypot(bx - ax, bz - az), w = c.ancho / 2 + 1;
    for (let s = 0; s <= L; s += 1) for (let o = -w; o <= w; o += 1) {
      const x = ax + ((bx - ax) * s) / (L || 1) - ((bz - az) / (L || 1)) * o, z = az + ((bz - az) * s) / (L || 1) + ((bx - ax) / (L || 1)) * o;
      marca(x, z);
    }
  }
  for (const e of d.edificios) {
    const b = caja(e.p);
    for (let x = b.x0 - 1; x <= b.x1 + 1; x += 1) for (let z = b.z0 - 1; z <= b.z1 + 1; z += 1) if (dentro(x, z, e.p) || x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) marca(x, z);
  }
  for (const t of d.tapias ?? []) for (let k = 0; k + 3 < t.length; k += 2) {
    const L = Math.hypot(t[k + 2] - t[k], t[k + 3] - t[k + 1]);
    for (let s = 0; s <= L; s += 1) marca(t[k] + ((t[k + 2] - t[k]) * s) / (L || 1), t[k + 1] + ((t[k + 3] - t[k + 1]) * s) / (L || 1));
  }
  const zonas = d.zonas.filter((z) => FUERA.has(z.tipo)).map((z) => ({ z, b: caja(z.p) }));
  const enZona = (x: number, z: number) => zonas.some(({ z: q, b }) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && dentro(x, z, q.p));
  const out: number[][] = [];
  const paso = 2.5;
  for (let z = r.z0 + 1; z < r.z0 + (r.nz - 2) * r.paso; z += paso) for (let x = r.x0 + 1; x < r.x0 + (r.nx - 2) * r.paso; x += paso) {
    const jx = x + (azar(x * 7.1 + z) - 0.5) * paso, jz = z + (azar(x + z * 3.3) - 0.5) * paso;
    const i = Math.round((jx - r.x0) / r.paso), j = Math.round((jz - r.z0) / r.paso), k = (j * r.nx + i) * 3;
    const R = oc[k], G = oc[k + 1], B = oc[k + 2];
    const verde = G - (R + B) / 2;
    const p = verde > 6 ? 0.55 : verde > 1 ? 0.25 : 0.06;
    if (azar(jx * 13.7 + jz * 5.1) > p) continue;
    if (ocupa.has(Math.floor(jx / C) * 100003 + Math.floor(jz / C)) || enZona(jx, jz)) continue;
    out.push([jx, jz, verde > 6 ? 1 : 0]);
  }
  return out;
}

const TROZO_M = 40, LEJOS = TACTIL ? 45 : 85;

export function Matas({ lista }: { lista: Float32Array }) {
  const geo = useMemo(() => [mata(3), mata(1)], []);
  const mat = materialFollaje();
  const grupo = useRef<Group>(null), t = useRef(1);
  const trozos = useMemo(() => {
    const r = new Map<string, number[]>();
    for (let k = 0; k < lista.length; k += 4) {
      const x = lista[k], z = lista[k + 2], c = Math.floor(x / TROZO_M) + ',' + Math.floor(z / TROZO_M) + ',' + (lista[k + 3] && azar(x * 5 + z) < 0.45 ? 1 : 0), l = r.get(c);
      if (l) l.push(k); else r.set(c, [k]);
    }
    return [...r].map(([c, l]) => { const [i, j, g] = c.split(',').map(Number); return { l, g, x: (i + 0.5) * TROZO_M, z: (j + 0.5) * TROZO_M, im: null as InstancedMesh | null }; });
  }, [lista]);
  useFrame(({ camera }, dt) => {
    if ((t.current += dt) < 0.25) return;
    t.current = 0;
    let nuevos = 0;
    for (const q of trozos) {
      const d = Math.hypot(q.x - camera.position.x, q.z - camera.position.z), si = d < LEJOS + TROZO_M * 0.71 && camera.position.y < 60;
      if (si && !q.im && nuevos < 6) { q.im = levanta(lista, q.l, geo[q.g], mat); grupo.current?.add(q.im); nuevos++; }
      if (q.im) q.im.visible = si;
    }
  });
  return <group ref={grupo} />;
}

const TONOS = ['#7d8a4a', '#6f7d44', '#8e8f5a', '#9a9468', '#6a7a3e'].map((h) => new Color(h));
function levanta(v: Float32Array, l: number[], geo: BufferGeometry, mat: MeshStandardMaterial) {
  const im = new InstancedMesh(geo, mat, l.length), mt = new Matrix4(), q = new Quaternion(), eje = new Vector3(0, 1, 0), c = new Color();
  l.forEach((k, i) => {
    const x = v[k], z = v[k + 2], t = azar(x * 17 + z * 3), r = (v[k + 3] ? 0.45 : 0.3) + t * 0.45;
    q.setFromAxisAngle(eje, t * 6.28);
    im.setMatrixAt(i, mt.compose(new Vector3(x, v[k + 1] - 0.04, z), q, new Vector3(r, r * (0.55 + t * 0.3), r * (0.8 + t * 0.4))));
    im.setColorAt(i, c.copy(TONOS[Math.floor(azar(x + z * 11) * TONOS.length)]).multiplyScalar(0.9 + t * 0.2));
  });
  im.name = 'matas'; im.receiveShadow = true; im.computeBoundingSphere();
  return im;
}
