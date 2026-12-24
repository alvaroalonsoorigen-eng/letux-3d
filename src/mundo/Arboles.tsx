import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { type BufferGeometry, Color, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { azar, type Datos } from '../datos';
import { TACTIL, entrada } from '../entrada';
import { arbol, type Especie, materialFollaje, podado, viento } from './follaje';

/** Una entrada por especie de scripts/arboles_reales.py, en metros reales: así el tamaño de la hoja no depende de la talla del árbol. */
const E: Especie[] = [
  { alto: 2.1, copa: [1.3, 1, 1.3], tronco: 1, grueso: 0.09, verde: '#a3b46c', corteza: '#5d4c3c', celda: 1, ramos: 80, tam: 0.45, ramas: 6, lobulo: 0.2 },
  { alto: 4.6, copa: [2.9, 2.9, 2.9], tronco: 2, grueso: 0.17, verde: '#8fa95c', corteza: '#6d5d49', celda: 0, ramos: 150, tam: 0.95, ramas: 7, lobulo: 0.24 },
  { alto: 8, copa: [2.6, 5.4, 2.6], tronco: 2.8, grueso: 0.13, verde: '#9db561', corteza: '#756c5b', celda: 0, ramos: 190, tam: 0.9, ramas: 6, lobulo: 0.16 },
  { alto: 3.05, copa: [0.9, 3.3, 0.9], tronco: 0.35, grueso: 0.055, verde: '#5d7a4a', corteza: '#5d4c3c', celda: 2, ramos: 150, tam: 0.42, ramas: 0 },
  { alto: 3.3, copa: [2, 1.9, 2], tronco: 1.3, grueso: 0.15, verde: '#718c4c', corteza: '#5a4736', celda: 2, ramos: 120, tam: 0.62, ramas: 6, lobulo: 0.18 },
  { alto: 2, copa: [1.6, 1.15, 1.6], tronco: 0.9, grueso: 0.17, verde: '#98a585', corteza: '#6b6152', celda: 1, ramos: 85, tam: 0.5, ramas: 5, lobulo: 0.22 },
];
// Plátanos podados de la plaza de España, situados según las fotos de las fachadas.
const PLAZA: [number, number][] = [[-15, -29.5], [-20.2, -27], [17.2, -4]];
const MAX = 260;

export function Arboles({ datos, suelo }: { datos: Datos; suelo: (x: number, z: number) => number }) {
  const tipos = useMemo(() => {
    const todos = (datos.arboles ?? []).filter((a) => !PLAZA.some(([x, z]) => Math.hypot(a[0] - x, a[1] - z) < 5));
    return [...E.map((e, t) => ({ r: e.copa[0] + e.tam * 0.4, h: e.alto + e.copa[1] + e.tam * 0.3, cerca: arbol(e, true, 11 + t), lejos: arbol(e, false, 11 + t), lista: todos.filter((a) => a[3] === t) })),
      { r: 1.6, h: 3.4, cerca: podado(true), lejos: podado(false), lista: PLAZA.map(([x, z]) => [x, z, 1.6, 0, 3.4]) }];
  }, [datos]);
  useFrame((_, dt) => { viento.value += Math.min(dt, 0.1); });
  return <>{tipos.map((t, i) => t.lista.length > 0 && <Tipo key={i} {...t} suelo={suelo} />)}</>;
}

/** r y h: radio de copa y altura del modelo; cada árbol trae los suyos en `lista` ([x, z, radio, especie, altura]). */
function Tipo({ cerca, lejos, r: r0, h: h0, lista, suelo }: { cerca: BufferGeometry; lejos: BufferGeometry; r: number; h: number; lista: number[][]; suelo: (x: number, z: number) => number }) {
  const a = useRef<InstancedMesh>(null), b = useRef<InstancedMesh>(null), ult = useRef(new Vector3(1e9, 0, 0));
  const { camera } = useThree();
  const R = TACTIL ? 24 : 45, FIN = TACTIL ? 450 : 900;
  const { m, c } = useMemo(() => {
    const m = new Float32Array(lista.length * 16), c = new Float32Array(lista.length * 3), mt = new Matrix4(), q = new Quaternion(), eje = new Vector3(0, 1, 0), k = new Color();
    lista.forEach(([x, z, r, , h], i) => {
      const t = azar(x * 31 + z), s = r / r0, v = h ? h / h0 : s;
      q.setFromAxisAngle(eje, t * Math.PI * 2);
      mt.compose(new Vector3(x, suelo(x, z), z), q, new Vector3(s, v, s)).toArray(m, i * 16);
      k.setRGB(0.86 + azar(z * 3 + x) * 0.3, 0.88 + t * 0.24, 0.85 + t * 0.15).toArray(c, i * 3);
    });
    return { m, c };
  }, [lista, suelo, r0, h0]);
  const reparte = () => {
    const A = a.current, B = b.current;
    if (!A || !B) return;
    const { x, z } = camera.position; let na = 0, nb = 0;
    for (let i = 0; i < lista.length; i++) {
      const d = Math.hypot(lista[i][0] - x, lista[i][1] - z);
      if (d > FIN * entrada.nivel) continue;
      const cer = d < R * entrada.nivel && na < MAX, im = cer ? A : B, k = cer ? na++ : nb++;
      im.instanceMatrix.array.set(m.subarray(i * 16, i * 16 + 16), k * 16); im.instanceColor!.array.set(c.subarray(i * 3, i * 3 + 3), k * 3);
    }
    A.count = na; B.count = nb;
    for (const im of [A, B]) { im.instanceMatrix.needsUpdate = true; im.instanceColor!.needsUpdate = true; }
    ult.current.copy(camera.position);
  };
  useLayoutEffect(() => {
    for (const im of [a.current, b.current]) if (im && !im.instanceColor) im.setColorAt(im.instanceMatrix.count - 1, new Color(1, 1, 1));
    reparte();
  }, [m]);
  useFrame(() => { if (Math.hypot(camera.position.x - ult.current.x, camera.position.z - ult.current.z) > 9) reparte(); });
  const mat = materialFollaje();
  return <>
    <instancedMesh name="arboles" ref={a} args={[cerca, mat, Math.min(MAX, lista.length)]} castShadow receiveShadow frustumCulled={false} />
    <instancedMesh name="arboles" ref={b} args={[lejos, mat, lista.length]} receiveShadow frustumCulled={false} />
  </>;
}
