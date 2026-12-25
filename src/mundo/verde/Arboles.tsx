import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Color, DynamicDrawUsage, Frustum, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, type PerspectiveCamera, Quaternion, Sphere, Vector3 } from 'three';
import { azar } from '../../datos';
import { TACTIL, entrada } from '../../entrada';
import { viento } from '../follaje';
import { AIRE_ESTAMPA, materialEstampa, plano, retrata } from './estampas';
import { comun, materialArbol } from './hojas';
import { modelo, type Porte, PORTES, TALLA } from './portes';

/** Un árbol ya traducido (ver traduce.ts): radio de copa y altura en metros, y tono que multiplica al del porte. */
export type Arbol = { x: number; z: number; r: number; h: number; porte: Porte; tono?: readonly [number, number, number] };
/** Metros: hasta dónde se ve cada hoja, hasta dónde hay árbol de láminas y hasta dónde se dibuja la estampa. */
const R1 = TACTIL ? 22 : 42, R2 = TACTIL ? 55 : 92, FIN = TACTIL ? 480 : 950, PASO = TACTIL ? 2.5 : 4;

export function Arboles({ lista, suelo }: { lista: Arbol[]; suelo: (x: number, z: number) => number }) {
  const { gl, camera } = useThree();
  const o = useMemo(() => monta(lista, suelo), [lista, suelo]);
  useEffect(() => { const rt = retrata(gl, o.modelos); o.pon(rt); return () => { rt.dispose(); o.suelta(); }; }, [gl, o]);
  const u = useRef({ x: 1e9, y: 0, z: 0, d: new Vector3(), n: 0 });
  useFrame((_, dt) => {
    viento.value += Math.min(dt, 0.1); // el reloj de antes: lo siguen leyendo otras plantas del pueblo (Jardin.tsx, en Letux)
    comun.uViento.value = (comun.uViento.value + Math.min(dt, 0.1)) % 6283; const c = camera.position, q = u.current; comun.uCam.value.copy(c);
    const lejos = Math.hypot(c.x - q.x, c.y - q.y, c.z - q.z) > PASO || q.n !== entrada.nivel;
    if (lejos) { o.clasifica(c, entrada.nivel); q.x = c.x; q.y = c.y; q.z = c.z; q.n = entrada.nivel; }
    const d = camera.getWorldDirection(D); if (lejos || d.dot(q.d) < 0.993) { o.encuadra(camera as PerspectiveCamera); q.d.copy(d); }
  });
  return <primitive object={o.grupo} />;
}
const D = new Vector3(), esfera = new Sphere(), cono = new Frustum(), PV = new Matrix4();

function monta(lista: Arbol[], suelo: (x: number, z: number) => number) {
  const N = lista.length, grupo = new Group(), M = new Float32Array(N * 16), E = new Float32Array(N * 16), C = new Float32Array(N * 3), P = new Float32Array(N * 3), H = new Float32Array(N), L = new Float32Array(N), T = new Uint8Array(N);
  const mt = new Matrix4(), q = new Quaternion(), inc = new Quaternion(), eje = new Vector3(), k = new Color(); grupo.name = 'arboles';
  lista.forEach((a, i) => {
    const t = azar(a.x * 31 + a.z), t2 = azar(a.z * 17 - a.x * 3), t3 = azar(a.x * 7.3 + a.z * 5.1), [r0, h0] = TALLA[a.porte], sx = a.r / r0, sy = a.h / h0, g = 0.3;
    // El pie va a la cota más baja de su contorno: en una ladera el tronco entra en la tierra y no flota.
    const y = Math.min(suelo(a.x, a.z), suelo(a.x + g, a.z), suelo(a.x - g, a.z), suelo(a.x, a.z + g), suelo(a.x, a.z - g)); P.set([a.x, y, a.z], i * 3); H[i] = Math.max(a.h, a.r * 2);
    q.setFromAxisAngle(eje.set(0, 1, 0), t * Math.PI * 2); inc.setFromAxisAngle(eje.set(Math.cos(t2 * 6.28), 0, Math.sin(t2 * 6.28)), a.porte === 'cipres' || a.porte === 'abeto' || a.porte === 'cedro' ? 0.012 : 0.05 * t3);
    mt.compose(new Vector3(a.x, y, a.z), inc.multiply(q), new Vector3(sx * (0.95 + t2 * 0.1), sy, sx * (0.95 + t3 * 0.1))).toArray(M, i * 16);
    mt.makeScale(a.r * 2 * AIRE_ESTAMPA, a.h * AIRE_ESTAMPA, a.r * 2 * AIRE_ESTAMPA).setPosition(a.x, y, a.z).toArray(E, i * 16);
    const l = 0.84 + t * 0.3, c = (t3 - 0.5) * 0.2, w = a.tono ?? [1, 1, 1]; k.setRGB(l * (1 + c) * w[0], l * (1 + c * 0.25) * w[1], l * (1 - c * 0.6) * w[2]).toArray(C, i * 3);
    T[i] = PORTES.indexOf(a.porte) * 2 + (t2 > 0.5 ? 1 : 0);
  });
  // De un porte con pocos ejemplares basta una variante: menos llamadas a la gráfica.
  const n = new Array(PORTES.length * 2).fill(0); for (const t of T) n[t]++;
  for (let i = 0; i < N; i++) { const p = T[i] & ~1; if (n[p] + n[p + 1] < 12 || TACTIL) T[i] = p; }
  const mat = materialArbol(), usa = [...new Set(T)], modelos: { celda: number; geo: ReturnType<typeof modelo>['cerca'] }[] = [];
  const nueva = (g: ReturnType<typeof modelo>['cerca'], m: ConstructorParameters<typeof InstancedMesh>[1], cap: number, sombra: boolean) => {
    const im = new InstancedMesh(g, m, cap); im.instanceMatrix.setUsage(DynamicDrawUsage); im.instanceColor = new InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(DynamicDrawUsage); im.count = 0; im.frustumCulled = false; im.receiveShadow = true; im.castShadow = sombra; im.name = 'arboles'; im.matrixAutoUpdate = false; grupo.add(im); return im;
  };
  const de = new Map(usa.map((t) => {
    const g = modelo(PORTES[t >> 1], t & 1), cap = T.reduce((s, v) => s + +(v === t), 0); modelos.push({ celda: t, geo: g.cerca });
    const cerca = nueva(g.cerca, mat.m, cap, true), media = nueva(g.media, mat.m, cap, false); cerca.customDepthMaterial = mat.p; media.renderOrder = 0.5;
    return [t, { cerca, media, a: [] as number[], b: [] as number[] }];
  }));
  let est: InstancedMesh | null = null;
  const fin = (im: InstancedMesh, k: number) => { im.count = k; im.visible = k > 0; if (!k) return; for (const [a, w] of [[im.instanceMatrix, 16], [im.instanceColor!, 3]] as const) { a.clearUpdateRanges(); a.addUpdateRange(0, k * w); a.needsUpdate = true; } };
  const llena = (im: InstancedMesh, l: number[], F: Float32Array) => { const A = im.instanceMatrix.array, B = im.instanceColor!.array; for (let k = 0; k < l.length; k++) { const i = l[k]; for (let j = 0; j < 16; j++) A[k * 16 + j] = F[i * 16 + j]; for (let j = 0; j < 3; j++) B[k * 3 + j] = C[i * 3 + j]; } fin(im, l.length); };
  const TRAMOS = 24, cubo: number[][] = Array.from({ length: TRAMOS }, () => []);
  return {
    grupo, modelos,
    pon(rt: Parameters<typeof materialEstampa>[0]) { est = nueva(plano(N), materialEstampa(rt), N, false); est.renderOrder = 1; },
    suelta() { if (est) { grupo.remove(est); est.geometry.dispose(); (est.material as { dispose(): void }).dispose(); est.dispose(); est = null; } },
    /** Reparte los árboles por distancia. Las franjas llevan margen para lo que se ande hasta el próximo reparto. */
    clasifica(c: Vector3, nivel: number) {
      const r1 = R1 * nivel, r2 = R2 * nivel, f = FIN * nivel, b0 = r2 * 0.8; comun.uRA.value.set(r1 * 0.5, r1 - PASO); comun.uRB.value.set(b0, r2 - PASO); comun.uFin.value.set(f * 0.86, f);
      for (const v of de.values()) { v.a.length = 0; v.b.length = 0; } for (const l of cubo) l.length = 0;
      for (let i = 0; i < N; i++) {
        const d = Math.hypot(P[i * 3] - c.x, P[i * 3 + 1] - c.y, P[i * 3 + 2] - c.z); L[i] = d;
        if (d < r1) de.get(T[i])!.a.push(i); else if (d < r2) de.get(T[i])!.b.push(i);
        if (d > b0 - PASO && d < f + PASO) cubo[Math.min(TRAMOS - 1, Math.floor(Math.sqrt(d / f) * TRAMOS))].push(i);
      }
      // De cerca a lejos: lo que tapa se pinta antes y la gráfica se ahorra lo de detrás.
      for (const v of de.values()) { v.a.sort((i, j) => L[i] - L[j]); v.b.sort((i, j) => L[i] - L[j]); }
      if (est) { const l = cubo.flat(), a = est.geometry.attributes.aCel as InstancedBufferAttribute; llena(est, l, E); l.forEach((i, k) => { a.array[k] = T[i]; }); a.clearUpdateRanges(); a.addUpdateRange(0, l.length); a.needsUpdate = true; }
    },
    /** Fuera de cuadro no se dibujan hojas. Los de al lado se quedan siempre: su sombra sí entra en la vista. */
    encuadra(cam: PerspectiveCamera) {
      const p = cam.projectionMatrix.elements, x = p[0], y = p[5]; p[0] *= 0.72; p[5] *= 0.72; cam.updateMatrixWorld(); cono.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); p[0] = x; p[5] = y;
      const ve = (i: number, cerca: number) => { esfera.center.set(P[i * 3], P[i * 3 + 1] + H[i] * 0.5, P[i * 3 + 2]); esfera.radius = H[i] * 0.62; return (cerca && esfera.center.distanceToSquared(cam.position) < cerca) || cono.intersectsSphere(esfera); };
      for (const v of de.values()) { llena(v.cerca, v.a.filter((i) => ve(i, 500)), M); llena(v.media, v.b.filter((i) => ve(i, 0)), M); }
    },
  };
}
