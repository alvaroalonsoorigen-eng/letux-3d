import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { BackSide, BufferGeometry, Color, Float32BufferAttribute, type DirectionalLight, type Material, Mesh as MeshCls, type Mesh, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, type Texture } from 'three';
import { alturaSuelo, caja, dentro, type Datos } from '../datos';
import { TACTIL } from '../entrada';
import { mallaCalles } from './calles';
import { Paredes } from './colision';
import { Arboles } from './Arboles';
import { materialMuros, type Materiales } from './aparejo';
import { mallaEdificios, SALAS, TROZO } from './edificios';
import { mallaTapias } from './tapias';
import { mallaUrbano } from './urbano';
import { mallaRio } from './rio';
import { mallaMobiliario } from './mobiliario';
import { Jugador } from './Jugador';
import { Matas } from './Matas';
import { Efectos } from './Efectos';
import { URL_ } from '../entrada';
import { mallaCasco, mallaEntorno } from './terreno';

export const HORIZONTE = '#c3d0dc';

/** Cielo fotográfico; por debajo del horizonte pone suelo, para que la luz reflejada sea cálida. */
function materialCielo(cielo: Texture, brillo = 1, gris = 0) {
  return new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    uniforms: { t: { value: cielo }, k: { value: brillo }, gris: { value: gris }, suelo: { value: new Color('#bdb19d') }, bruma: { value: new Color(HORIZONTE) } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; vec4 p = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`,
    fragmentShader: `uniform sampler2D t; uniform float k; uniform float gris; uniform vec3 suelo; uniform vec3 bruma; varying vec3 vP;
      void main(){ vec3 d = normalize(vP);
        vec2 uv = vec2(atan(d.z, d.x) / 6.2831853 + 0.5, asin(clamp(d.y, -1., 1.)) / 3.14159265 + 0.5);
        vec3 c = textureLod(t, uv, 0.).rgb;
        c = mix(bruma, c, smoothstep(-0.005, 0.09, d.y));
        c = mix(suelo, c, smoothstep(-0.03, 0.0, d.y));
        c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))), gris);
        gl_FragColor = vec4(c * k, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

function Cielo({ mats }: { mats: Materiales }) {
  const { gl, scene, camera } = useThree();
  const mat = useMemo(() => materialCielo(mats.cielo, 1.5), [mats]);
  const ref = useRef<Mesh>(null);
  useEffect(() => {
    const p = new PMREMGenerator(gl), e = new Scene(), g = new SphereGeometry(10, 32, 16), me = materialCielo(mats.cielo, 1.25, 0.6);
    e.add(new MeshCls(g, me));
    const rt = p.fromScene(e, 0, 0.1, 50);
    scene.environment = rt.texture; scene.environmentIntensity = 1.0;
    p.dispose(); g.dispose(); me.dispose();
    return () => { scene.environment = null; rt.dispose(); };
  }, [gl, scene, mats]);
  useFrame(() => { ref.current?.position.copy(camera.position); });
  return <mesh ref={ref} material={mat} renderOrder={-1} frustumCulled={false}><sphereGeometry args={[5000, 48, 24]} /></mesh>;
}

function lineas(v: number[]) {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(v, 3));
  return g;
}

const CERCA = TACTIL ? 85 : 140, ALCANCE = TACTIL ? 48 : 70;

function Detalles({ trozos, sombras, mat }: { trozos: { x: number; z: number; g: BufferGeometry }[]; sombras: boolean; mat: Material }) {
  const refs = useRef<(Mesh | null)[]>([]);
  useFrame(({ camera }) => {
    const lim = CERCA + TROZO * 0.71;
    trozos.forEach((t, i) => {
      const m = refs.current[i];
      if (m) m.visible = Math.hypot(t.x - camera.position.x, t.z - camera.position.z) < lim && camera.position.y < 400;
    });
  });
  return <>{trozos.map((t, i) => (
    <mesh name="detalles" key={i} ref={(m) => { refs.current[i] = m; }} geometry={t.g} material={mat} castShadow={sombras} receiveShadow />
  ))}</>;
}

const MEDIR = new URLSearchParams(location.search).has('perf');

function Medidor({ montaje, tiempos }: { montaje: number; tiempos: Record<string, number> }) {
  const { gl, scene } = useThree();
  const acc = useRef({ t: 0, n: 0, peor: 0 });
  useEffect(() => { Object.assign(window, { __escena: scene }); }, [scene]);
  useFrame((_, dt) => {
    const a = acc.current;
    a.t += dt; a.n++; a.peor = Math.max(a.peor, dt);
    if (a.t >= 2) {
      let mallas = 0, geos = 0;
      const grupos: Record<string, number> = {};
      scene.traverse((o) => {
        const me = o as Mesh;
        if (!me.isMesh) return;
        mallas++; if (me.visible) geos++;
        const g = me.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3;
        const inst = (me as unknown as { count?: number; isInstancedMesh?: boolean }).isInstancedMesh ? (me as unknown as { count: number }).count : 1;
        let k = me.name, q = me.parent;
        while (!k && q) { k = q.name; q = q.parent; }
        k = k || (inst > 1 ? 'instancias' : 'otros');
        grupos[k] = (grupos[k] ?? 0) + Math.round(n * inst);
      });
      Object.assign(window, { __perf: { montaje: Math.round(montaje), tiempos, fps: Math.round(a.n / a.t), peorMs: Math.round(a.peor * 1000), llamadas: gl.info.render.calls, triangulos: gl.info.render.triangles, geometrias: gl.info.memory.geometries, texturas: gl.info.memory.textures, mallas, visibles: geos, grupos } });
      a.t = 0; a.n = 0; a.peor = 0;
    }
  });
  return null;
}

export function Mundo({ datos, mats }: { datos: Datos; mats: Materiales }) {
  const mat = useMemo(() => ({ base: materialMuros(mats), rio: materialMuros(mats, 1), calle: materialMuros(mats, 2), urbano: materialMuros(mats, 3) }), [mats]);
  const sol = useRef<DirectionalLight>(null);
  const { casco, entorno, edificios, detalles, tapias, urbano, mobiliario, cables, calles, rio, paredes, libre, suelo, montaje, tiempos } = useMemo(() => {
    const t0 = performance.now(), tiempos: Record<string, number> = {};
    let tt = t0;
    const marca = (k: string) => { const n = performance.now(); tiempos[k] = Math.round(n - tt); tt = n; };
    const suelo = (x: number, z: number) => alturaSuelo(datos, x, z);
    marca('suelos');
    const ed = mallaEdificios(datos.edificios, suelo, datos);
    marca('edificios');
    const tap = mallaTapias(datos, suelo);
    marca('tapias');
    const troncos = (datos.arboles ?? []).flatMap(([x, z]): [number, number, number, number][] => {
      const r = 0.25;
      return [[x - r, z - r, x + r, z - r], [x + r, z - r, x + r, z + r], [x + r, z + r, x - r, z + r], [x - r, z + r, x - r, z - r]];
    });
    const urb = mallaUrbano(datos, suelo);
    marca('urbano');
    const mob = mallaMobiliario(datos, suelo);
    marca('mobiliario');
    const paredes = new Paredes([...ed.segmentos, ...tap.segmentos, ...urb.segmentos, ...mob.segmentos, ...troncos]);
    const plantas = datos.edificios.map((e) => ({ p: e.p, b: caja(e.p) }));
    const enSala = (x: number, z: number) => SALAS.some((q) => dentro(x, z, q.p));
    const enEdificio = (x: number, z: number) => !enSala(x, z) && plantas.some((q) => x >= q.b.x0 && x <= q.b.x1 && z >= q.b.z0 && z <= q.b.z1 && dentro(x, z, q.p));
    const libre = (x: number, z: number): [number, number] => {
      for (let r = 0; r < 60; r += 0.5) {
        for (let a = 0; a < 16; a++) {
          const px = x + r * Math.cos((a / 16) * Math.PI * 2), pz = z + r * Math.sin((a / 16) * Math.PI * 2);
          if (!enEdificio(px, pz)) return paredes.mover(px, pz, 0, 0, 0.36);
          if (r === 0) break;
        }
      }
      return [x, z];
    };
    return {
      casco: mallaCasco(datos).geometria(true),
      entorno: mallaEntorno(datos).geometria(true),
      edificios: ed.malla.geometria(),
      detalles: ed.detalles.map((d) => ({ x: d.x, z: d.z, g: d.malla.geometria() })),
      calles: mallaCalles(datos).geometria(),
      rio: mallaRio(datos).geometria(),
      tapias: tap.malla.geometria(),
      urbano: urb.malla.geometria(),
      mobiliario: mob.malla.geometria(),
      cables: lineas(urb.cables),
      paredes, libre, suelo,
      montaje: performance.now() - t0, tiempos,
    };
  }, [datos]);
  const sombras = true;

  return (
    <>
      <fog attach="fog" args={[HORIZONTE, 180, 3600]} />
      <Cielo mats={mats} />
      {MEDIR && <Medidor montaje={montaje} tiempos={tiempos} />}
      <directionalLight ref={sol} color="#fff6e8" intensity={3.9} castShadow
        shadow-mapSize={TACTIL ? [2048, 2048] : [4096, 4096]} shadow-bias={-0.0003} shadow-normalBias={0.035} shadow-radius={2.2}
        shadow-camera-left={-ALCANCE} shadow-camera-right={ALCANCE} shadow-camera-top={ALCANCE} shadow-camera-bottom={-ALCANCE}
        shadow-camera-near={1} shadow-camera-far={450} />
      <mesh name="casco" geometry={casco} material={mat.base} receiveShadow />
      <mesh name="entorno" geometry={entorno} material={mat.base} />
      <mesh name="rio" geometry={rio} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.12} metalness={0.1} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
      </mesh>
      <mesh name="calles" geometry={calles} material={mat.calle} receiveShadow />
      <mesh name="edificios" geometry={edificios} material={mat.base} castShadow receiveShadow />
      <Detalles trozos={detalles} sombras={sombras} mat={mat.base} />
      <mesh name="tapias" geometry={tapias} material={mat.base} castShadow receiveShadow />
      <mesh name="urbano" geometry={urbano} material={mat.urbano} castShadow receiveShadow />
      <mesh name="mobiliario" geometry={mobiliario} material={mat.urbano} castShadow receiveShadow />
      <lineSegments geometry={cables}>
        <lineBasicMaterial color="#2a2623" />
      </lineSegments>
      <Arboles datos={datos} suelo={suelo} sombras={sombras} />
      <Matas datos={datos} suelo={suelo} />
      <Calidad />
      <Jugador datos={datos} paredes={paredes} libre={libre} sol={sol} />
    </>
  );
}

/** Si el aparato no llega a unos 30 fotogramas por segundo, baja la nitidez por pasos y, al final, quita la oclusión. */
function Calidad() {
  const setDpr = useThree((s) => s.setDpr), dpr = useThree((s) => s.viewport.dpr);
  const [ao, setAo] = useState(!TACTIL && !URL_.has('noao'));
  const m = useRef({ t: -4, n: 0 });
  useFrame((_, dt) => {
    if (document.hidden || dt > 0.5) return;
    const q = m.current; q.t += dt; if (q.t > 0) q.n++;
    if (q.t < 3) return;
    const fps = q.n / q.t; q.t = -1; q.n = 0;
    if (fps >= 32) return;
    if (dpr > 1) setDpr(Math.max(1, dpr - 0.35)); else if (ao) setAo(false); else if (dpr > 0.75) setDpr(0.75);
  });
  return ao ? <Efectos /> : null;
}
