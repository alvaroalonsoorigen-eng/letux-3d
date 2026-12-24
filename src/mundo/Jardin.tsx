// Arbustos de la plaza, hoja a hoja: fotos de hojas reales (Poly Haven, CC0) sobre brotes levantados por código.
import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, SRGBColorSpace, TextureLoader, Vector3 } from 'three';
import { TACTIL } from '../entrada';
import { viento } from './follaje';
import { JARDIN, type Planta } from './plantas';

const LADO = 1024;
function semilla(s: number) { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Celdas de la lámina: 0 a 3 hojas sueltas (dos verdes, bronce y rojiza); 4 mata redonda, 5 gris, 6 romero, 7 brote. */
class Follaje {
  h: { p: number[]; n: number[]; c: number[] ; u: number[] }[] = [];
  private lista(ps: Vector3[], ns: Vector3[], uv: number[][], c: Color) {
    const q = { p: [] as number[], n: [] as number[], c: [] as number[], u: [] as number[] };
    ps.forEach((v, i) => { q.p.push(v.x, v.y, v.z); q.n.push(ns[i].x, ns[i].y, ns[i].z); q.c.push(c.r, c.g, c.b); q.u.push(uv[i][0], uv[i][1]); });
    this.h.push(q);
  }
  /** Hoja doblada por el nervio y caída hacia la punta: `d` hacia dónde crece, `cara` hacia dónde mira. */
  hoja(o: Vector3, d: Vector3, cara: Vector3, l: number, celda: number, c: Color, fuera: Vector3, dobla = 0.25, cae = 0.18) {
    const x = d.clone().cross(cara).normalize(), n = x.clone().cross(d).normalize(), w = l * 0.25;
    const P = (s: number, t: number) => o.clone().addScaledVector(d, l * t).addScaledVector(x, w * s).addScaledVector(n, w * dobla * Math.abs(s) - l * cae * t * t);
    const u0 = (celda % 4) * 0.25, v0 = celda < 4 ? 0.5 : 0, U = (s: number, t: number) => [u0 + 0.125 + s * 0.062, v0 + 0.008 + t * 0.484];
    const nl = n.clone().multiplyScalar(0.55).addScaledVector(fuera, 0.75).normalize(), ni = nl.clone().addScaledVector(x, 0.3).normalize(), nd = nl.clone().addScaledVector(x, -0.3).normalize();
    const ps: Vector3[] = [], ns: Vector3[] = [], uv: number[][] = [];
    const pon = (s: number, t: number, k: Vector3) => { ps.push(P(s, t)); ns.push(k); uv.push(U(s, t)); };
    for (const [s, k] of [[-1, nd], [1, ni]] as [number, Vector3][]) for (const [a, b] of [[0, 0.5], [0.5, 1]]) { pon(0, a, nl); pon(s, a, k); pon(s, b, k); pon(0, a, nl); pon(s, b, k); pon(0, b, nl); }
    this.lista(ps, ns, uv, c);
  }
  /** Ramito entero en un solo plano. */
  ramito(o: Vector3, d: Vector3, cara: Vector3, l: number, celda: number, c: Color, fuera: Vector3) {
    const x = d.clone().cross(cara).normalize(), w = l * 0.25, P = (s: number, t: number) => o.clone().addScaledVector(d, l * t).addScaledVector(x, w * s);
    const u0 = (celda % 4) * 0.25, v0 = celda < 4 ? 0.5 : 0, U = (s: number, t: number) => [u0 + 0.125 + s * 0.062, v0 + 0.008 + t * 0.484], n = fuera.clone().multiplyScalar(0.8).addScaledVector(d, 0.35).normalize();
    this.lista([P(-1, 0), P(1, 0), P(1, 1), P(-1, 0), P(1, 1), P(-1, 1)], [n, n, n, n, n, n], [U(-1, 0), U(1, 0), U(1, 1), U(-1, 0), U(1, 1), U(-1, 1)], c);
  }
  /** Tallo de tres caras: usa un punto liso y opaco de la hoja verde. */
  tallo(a: Vector3, b: Vector3, r0: number, r1: number, c: Color) {
    const d = b.clone().sub(a).normalize(), i = new Vector3(d.y, -d.x, 0.02).cross(d).normalize(), j = d.clone().cross(i), W = (k: number) => i.clone().multiplyScalar(Math.cos(k * 2.0944)).addScaledVector(j, Math.sin(k * 2.0944)), t = [0.125, 0.75];
    for (let k = 0; k < 3; k++) { const p = W(k), q = W(k + 1); this.lista([a.clone().addScaledVector(p, r0), a.clone().addScaledVector(q, r0), b.clone().addScaledVector(q, r1), a.clone().addScaledVector(p, r0), b.clone().addScaledVector(q, r1), b.clone().addScaledVector(p, r1)], [p, q, q, p, q, p], [t, t, t, t, t, t], c); }
  }
  /** Bulto oscuro de dentro: tapa los huecos para que no se vea a través. */
  nucleo(o: Vector3, rx: number, ry: number, rz: number, c: Color) {
    const N = 9, M = 6, p = (i: number, j: number) => { const a = (i / N) * 6.2832, b = (j / M) * Math.PI; return new Vector3(Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)); };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const q = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j), p(i + 1, j + 1), p(i, j + 1)], t = [0.125, 0.75]; this.lista(q.map((v) => new Vector3(v.x * rx, v.y * ry, v.z * rz).add(o)), q, [t, t, t, t, t, t], c); }
  }
  geo(r: () => number) {
    // Orden al azar: de lejos basta con dibujar una parte y el bulto sigue entero.
    const f = this.h; for (let i = f.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [f[i], f[k]] = [f[k], f[i]]; }
    const g = new BufferGeometry(), une = (k: 'p' | 'n' | 'c' | 'u') => f.flatMap((q) => q[k]);
    g.setAttribute('position', new Float32BufferAttribute(une('p'), 3)); g.setAttribute('normal', new Float32BufferAttribute(une('n'), 3)); g.setAttribute('color', new Float32BufferAttribute(une('c'), 3)); g.setAttribute('uv', new Float32BufferAttribute(une('u'), 2));
    g.computeBoundingSphere(); return g;
  }
}

const gris = (v: number) => new Color(v, v, v), Y = new Vector3(0, 1, 0);

function planta(e: Planta): BufferGeometry {
  const F = new Follaje(), r = semilla(Math.round(Math.abs(e.x * 97 + e.z * 31))), D = TACTIL ? 0.6 : 1, G = TACTIL ? 1.22 : 1;
  const az = (k = 1) => new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(2 * k), A = e.alto, rx = e.ancho / 2, rz = (e.largo ?? e.ancho) / 2;
  if (e.tipo === 'fotinia') {
    // Varas que salen del suelo, se abren y acaban en brotes rojizos; hojas en espiral y ramas cortas.
    const vara = (a: Vector3, b: Vector3, c: Vector3, l: number, desde: number, r0: number) => {
      const en = (t: number) => a.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(b, 2 * t * (1 - t)).addScaledVector(c, t * t);
      for (let k = 0; k < 5; k++) F.tallo(en(k / 5), en((k + 1) / 5), r0 * (1 - k * 0.15), r0 * (1 - (k + 1) * 0.15), new Color(0.42, 0.3, 0.2));
      const n = Math.round((l * (1 - desde)) / 0.019 * D);
      for (let k = 0; k < n; k++) {
        const t = desde + ((1 - desde) * (k + r() * 0.6)) / n, p = en(t), d = en(Math.min(1, t + 0.05)).sub(en(Math.min(0.95, t - 0.05))).normalize(), an = k * 2.4 + r() * 0.5;
        const i = new Vector3(0, 0, 1).cross(d).normalize(), j = d.clone().cross(i), s = i.multiplyScalar(Math.cos(an)).addScaledVector(j, Math.sin(an));
        const cima = Math.max(0, (t - 0.8) / 0.2), abre = 1.15 - cima * 0.75, dir = d.clone().multiplyScalar(Math.cos(abre)).addScaledVector(s, Math.sin(abre)).addScaledVector(az(), 0.12).normalize();
        const q = new Vector3(p.x / rx, (p.y - A * 0.45) / (A * 0.55), p.z / rz), hondo = Math.min(1, q.length()), fuera = q.clone().add(new Vector3(0, 0.35, 0)).normalize();
        const luz = 0.8 * (0.26 + 0.8 * hondo * hondo) * (0.75 + r() * 0.5) * (0.72 + 0.28 * Math.min(1, p.y / (A * 0.6)));
        const roja = p.y > A * 0.62 && r() < cima * 0.62, cel = roja ? (r() < 0.55 ? 3 : 2) : r() < 0.07 ? 2 : r() < 0.5 ? 0 : 1;
        F.hoja(p, dir, d.clone().addScaledVector(Y, 0.6), (0.062 + r() * 0.03) * (1 - cima * 0.25) * G, cel, roja ? new Color(luz * 1.25, luz * 0.98, luz * 0.95) : new Color(luz * 0.92, luz * 0.86, luz * 0.86), fuera, 0.3, 0.12 + r() * 0.2);
      }
    };
    const N = 58;
    for (let k = 0; k < N; k++) {
      const a = k * 2.39996 + r() * 0.4, q = Math.sqrt((k + 0.5) / N), x = Math.cos(a) * q, z = Math.sin(a) * q, h = A * (1 - 0.42 * q * q) * (0.78 + r() * 0.24);
      const o = new Vector3(x * rx * 0.42, 0, z * rz * 0.5), c = new Vector3(x * rx * 0.95, h, z * rz * 0.95), b = new Vector3(x * rx * 0.85, h * 0.5, z * rz * 0.85), l = c.distanceTo(o) * 1.06;
      vara(o, b, c, l, 0.14 + 0.1 * (1 - q), 0.0085);
      for (let j = 0; j < 3; j++) {
        const t = 0.35 + j * 0.17 + r() * 0.08, p = o.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(b, 2 * t * (1 - t)).addScaledVector(c, t * t), g = a + (r() - 0.5) * 3.2, m = 0.16 + r() * 0.13;
        vara(p, p.clone().add(new Vector3(Math.cos(g) * m * 0.6, m * 0.4, Math.sin(g) * m * 0.6)), p.clone().add(new Vector3(Math.cos(g) * m * 0.8, m * 1.05, Math.sin(g) * m * 0.8)), m * 1.3, 0.12, 0.004);
      }
    }
    F.nucleo(new Vector3(0, A * 0.3, 0), rx * 0.3, A * 0.24, rz * 0.4, gris(0.012));
  } else if (e.tipo === 'romero') {
    F.nucleo(new Vector3(0, A * 0.32, 0), rx * 0.62, A * 0.32, rz * 0.72, new Color(0.035, 0.045, 0.03));
    const N = Math.round(210 * D);
    for (let k = 0; k < N; k++) {
      const x = (r() * 2 - 1) * Math.sqrt(r()), z = r() * 2 - 1, q = Math.min(1, Math.hypot(x, z)), h = A * (1 - 0.35 * q * q) * (0.62 + r() * 0.42);
      const o = new Vector3(x * rx * 0.7, A * 0.08, z * rz * 0.8), dir = new Vector3(x * 0.55 + (r() - 0.5) * 0.35, 1, z * 0.35 + (r() - 0.5) * 0.35).normalize(), fuera = new Vector3(x, 0.55, z).normalize();
      for (let j = 0; j < 4; j++) { const p = o.clone().addScaledVector(dir, h * (0.08 + j * 0.23)), luz = (0.42 + 0.2 * j) * (0.85 + r() * 0.35), an = r() * 6.28; for (let c = 0; c < 2; c++) F.ramito(p, dir.clone().addScaledVector(az(), 0.1).normalize(), new Vector3(Math.cos(an + c * 1.57), 0.1, Math.sin(an + c * 1.57)), h * 0.34 * G, 6, new Color(luz * 0.72, luz * 0.7, luz * 0.8), fuera); }
    }
  } else {
    // Matas recortadas: ramitos muy juntos en la superficie y algunos asomando.
    const bola = e.tipo === 'bola', bro = e.tipo === 'brote', cel = bola ? 5 : bro ? 7 : 4, c0 = new Vector3(0, bola ? A * 0.5 : bro ? A * 0.45 : A * 0.56, 0), ry = A - c0.y, l0 = bola ? 0.115 : bro ? 0.17 : 0.105;
    F.nucleo(c0, rx * 0.74, ry * 0.76, rz * 0.74, bola ? new Color(0.09, 0.09, 0.075) : new Color(0.03, 0.05, 0.02));
    if (!bola) for (let k = 0; k < 4; k++) F.tallo(new Vector3((r() - 0.5) * 0.05, -0.02, (r() - 0.5) * 0.05), new Vector3((r() - 0.5) * rx, c0.y, (r() - 0.5) * rz), 0.011, 0.007, new Color(0.45, 0.36, 0.26));
    const N = Math.round((bola ? 3400 : bro ? 90 : 1300) * D);
    for (let k = 0; k < N; k++) {
      const y = 1 - (2 * (k + 0.5)) / N, a = k * 2.39996, h = Math.sqrt(1 - y * y), s = 1 + 0.07 * Math.sin(a * 3 + y * 5) + 0.05 * Math.sin(a * 7 + 1), n = new Vector3(Math.cos(a) * h, y, Math.sin(a) * h);
      if (c0.y + y * ry < 0.02) continue;
      const q = (0.66 + r() * 0.22) * s, o = new Vector3(n.x * rx * q, y * ry * q, n.z * rz * q).add(c0), d = n.clone().addScaledVector(az(), 0.55).addScaledVector(Y, 0.35).normalize();
      const luz = (0.6 + 0.4 * Math.max(0, y * 0.6 + 0.4)) * (0.72 + r() * 0.5) * (0.6 + 0.5 * (q - 0.55) / 0.4);
      F.ramito(o, d, az().normalize(), l0 * (0.75 + r() * 0.55) * G, cel, bola ? new Color(luz * 0.74, luz * 0.7, luz * 0.78) : new Color(luz * 0.72, luz * 0.68, luz * 0.7), n);
    }
  }
  return F.geo(r);
}

let mat: MeshStandardMaterial | null = null;
function material() {
  if (mat) return mat;
  const t = new TextureLoader().load(document.getElementById('mat-hojas-webp')?.textContent || `${import.meta.env.BASE_URL}mat/hojas.webp${import.meta.env.MARCA}`); t.colorSpace = SRGBColorSpace; t.anisotropy = TACTIL ? 4 : 8;
  mat = new MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.62, metalness: 0, envMapIntensity: 0.75, alphaTest: 0.45, side: DoubleSide });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uViento = viento;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uViento;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xz += 0.007 * position.y * vec2(sin(uViento * 1.7 + position.x * 9. + position.y * 5.), cos(uViento * 1.4 + position.z * 9.));');
    // Una sola normal por las dos caras y un poco de luz que atraviesa la hoja.
    s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(1., roughness, smoothstep(0.05, 0.4, vColor.g));').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec2 dx = dFdx(vMapUv) * ${LADO}., dy = dFdy(vMapUv) * ${LADO}.;
      diffuseColor.a *= 1. + max(0., 0.5 * log2(max(dot(dx, dx), dot(dy, dy)) + 1e-6)) * 0.3;`);
  };
  return mat;
}

const VER = TACTIL ? 70 : 130;
export function Jardin({ suelo }: { suelo: (x: number, z: number) => number }) {
  const grupo = useRef<Group>(null), [lista, setLista] = useState<Mesh[]>([]), t = useRef(1), { gl } = useThree();
  const pide = useRef(false), hechas = useRef(0);
  useEffect(() => () => lista.forEach((m) => m.geometry.dispose()), [lista]);
  useFrame(({ camera }, dt) => {
    // Se levantan de una en una y solo al acercarse a la plaza, para no frenar la entrada.
    if ((t.current += dt) < 0.12) return;
    t.current = 0;
    const d = Math.hypot(camera.position.x + 8, camera.position.z + 12, camera.position.y * 0.5);
    if (d < VER) pide.current = true;
    if (pide.current && hechas.current < JARDIN.length && grupo.current) {
      const e = JARDIN[hechas.current++], m = new Mesh(planta(e), material());
      m.position.set(e.x, suelo(e.x, e.z) + 0.02, e.z); m.rotation.y = e.giro ?? 0; m.castShadow = m.receiveShadow = true; m.name = 'jardin';
      grupo.current.add(m); lista.push(m); setLista(lista); gl.shadowMap.needsUpdate = true;
    }
    for (const m of lista) { const l = Math.hypot(m.position.x - camera.position.x, m.position.y - camera.position.y, m.position.z - camera.position.z), n = m.geometry.attributes.position.count; m.visible = l < VER; m.geometry.setDrawRange(0, l < 14 ? n : l < 32 ? Math.floor(n / 18) * 9 : Math.floor(n / 36) * 9); }
  });
  return <group ref={grupo} />;
}
