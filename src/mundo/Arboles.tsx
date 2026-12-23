import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { type BufferGeometry, Color, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { azar, type Datos } from '../datos';
import { arbol, type Especie, materialFollaje, podado, viento } from './follaje';

const E: (Especie & { escala: number })[] = [
  { alto: 2.0, copa: [1.15, 0.95, 1.15], tronco: 1.0, grueso: 0.1, verde: '#a3b46c', corteza: '#5d4c3c', celda: 1, ramos: 78, tam: 0.42, ramas: 6, escala: 1 },
  { alto: 3.1, copa: [1.35, 1.15, 1.35], tronco: 1.7, grueso: 0.12, verde: '#86a352', corteza: '#6d5d49', celda: 0, ramos: 100, tam: 0.46, ramas: 7, escala: 1.6 },
  { alto: 3.4, copa: [0.72, 2.6, 0.72], tronco: 1.0, grueso: 0.09, verde: '#a6bb62', corteza: '#8b8574', celda: 0, ramos: 105, tam: 0.38, ramas: 6, escala: 2 },
  { alto: 2.7, copa: [0.5, 2.6, 0.5], tronco: 0.5, grueso: 0.09, verde: '#587545', corteza: '#5d4c3c', celda: 2, ramos: 110, tam: 0.33, ramas: 0, escala: 2.1 },
  { alto: 1.9, copa: [1.35, 1.0, 1.35], tronco: 0.8, grueso: 0.13, verde: '#718c4c', corteza: '#5a4736', celda: 2, ramos: 95, tam: 0.42, ramas: 6, escala: 1.5 },
];
// Plátanos podados de la plaza de España, situados según las fotos de las fachadas.
const PLAZA: [number, number][] = [[-15, -29.5], [-20.2, -27], [17.2, -4]];
const MAX = 260;

export function Arboles({ datos, suelo, sombras }: { datos: Datos; suelo: (x: number, z: number) => number; sombras: boolean }) {
  const tipos = useMemo(() => {
    const todos = (datos.arboles ?? []).filter((a) => !PLAZA.some(([x, z]) => Math.hypot(a[0] - x, a[1] - z) < 5));
    return [...E.map((e, t) => ({ e: e.escala, cerca: arbol(e, true, 11 + t), lejos: arbol(e, false, 11 + t), lista: todos.filter((a) => a[3] === t) })),
      { e: 1, cerca: podado(true), lejos: podado(false), lista: PLAZA.map(([x, z]) => [x, z, 1.6, 5]) }];
  }, [datos]);
  useFrame((_, dt) => { viento.value += Math.min(dt, 0.1); });
  return <>{tipos.map((t, i) => t.lista.length > 0 && <Tipo key={i} {...t} suelo={suelo} sombras={sombras} />)}</>;
}

function Tipo({ cerca, lejos, e, lista, suelo, sombras }: { cerca: BufferGeometry; lejos: BufferGeometry; e: number; lista: number[][]; suelo: (x: number, z: number) => number; sombras: boolean }) {
  const a = useRef<InstancedMesh>(null), b = useRef<InstancedMesh>(null), ult = useRef(new Vector3(1e9, 0, 0));
  const { camera } = useThree();
  const R = sombras ? 75 : 45, FIN = sombras ? 1400 : 700;
  const { m, c } = useMemo(() => {
    const m = new Float32Array(lista.length * 16), c = new Float32Array(lista.length * 3), mt = new Matrix4(), q = new Quaternion(), eje = new Vector3(0, 1, 0), k = new Color();
    lista.forEach(([x, z, r], i) => {
      const t = azar(x * 31 + z), s = (r / 1.6) * e;
      q.setFromAxisAngle(eje, t * Math.PI * 2);
      mt.compose(new Vector3(x, suelo(x, z), z), q, new Vector3(s, s * (0.88 + t * 0.3), s)).toArray(m, i * 16);
      k.setRGB(0.86 + azar(z * 3 + x) * 0.3, 0.88 + t * 0.24, 0.85 + t * 0.15).toArray(c, i * 3);
    });
    return { m, c };
  }, [lista, suelo, e]);
  const reparte = () => {
    const A = a.current, B = b.current;
    if (!A || !B) return;
    const { x, z } = camera.position; let na = 0, nb = 0;
    for (let i = 0; i < lista.length; i++) {
      const d = Math.hypot(lista[i][0] - x, lista[i][1] - z);
      if (d > FIN) continue;
      const cer = d < R && na < MAX, im = cer ? A : B, k = cer ? na++ : nb++;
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
