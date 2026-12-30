import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { BackSide, BufferGeometry, Color, Float32BufferAttribute, type DirectionalLight, Group, type Material, Mesh as MeshCls, type Mesh, PMREMGenerator, Scene, ShaderMaterial, SphereGeometry, type Texture, Vector3 } from 'three';
import { alturaSuelo, caja, dentro, type Datos } from '../datos';
import { LUGARES, TACTIL, URL_, entrada, getUi } from '../entrada';
import { Paredes } from './colision';
import { Arboles } from './verde/Arboles';
import { deLetux, matasLetux } from './verde/traduce';
import { cargarFina, cargarNitidas, comunes, materialMuros, type Materiales } from './aparejo';
import type { Segmento } from './edificios';
import { cargarCelda, cargarZona, malla, type Lejania, type Pieza, type Pueblo } from './cocido';
import { Jugador } from './Jugador';
import { comunes as matasComunes, Matas } from './verde/Matas';
import { Jardin } from './Jardin';
import { Baturros } from './Baturros';
import { Mural } from './Mural';
import { Ayuntamiento } from './Ayuntamiento';

const matas = matasLetux(matasComunes);
const Efectos = lazy(() => import('./Efectos').then((m) => ({ default: m.Efectos })));
const FINO = 32, LADO = 96;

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

/** Distancias en metros: hasta dónde se cargan los detalles y desde dónde basta con las piezas medianas y las grandes. */
const CERCA = TACTIL ? 60 : 100, MEDIO = TACTIL ? 14 : 26, POCO = TACTIL ? 32 : 58, SOMBRA = TACTIL ? 18 : 34, ALCANCE = TACTIL ? 34 : 56;

/** Hay un aviso «Llegando…» en pantalla: la línea entera, para las casas que faltan. */
let llegando = false;
/** Metros hasta la casa más próxima que aún no ha bajado. Mientras quede alguna cerca, el detalle, las matas lejanas y las fotos le ceden la línea. */
let pendiente = 0;
const CEDE = 40;
/** Trozos de detalle cercano que faltan: las fotos nítidas, que pesan mucho, van después (como mucho 25 s). */
let detalle = 0;

/** Ventanas, rejas, tejas sueltas...: se bajan al acercarse y se sueltan al alejarse. */
function Detalles({ pueblo, mat }: { pueblo: Pueblo; mat: Material }) {
  const grupo = useRef<Group>(null);
  const e = useRef({ t: 1, puestas: new Map<string, { m: Mesh; p: Pieza } | null>(), listas: [] as [string, Pieza][] });
  const { gl, camera, invalidate } = useThree();
  useFrame((_, dt) => {
    const q = e.current, g = grupo.current;
    if (!g) return;
    // Trozos nuevos de uno en uno (dos en ordenador), para que no se note el tirón.
    for (let k = 0; k < (TACTIL ? 1 : 2) && q.listas.length; k++) { const [c, p] = q.listas.shift()!, m = malla(p, mat, false); g.add(m); q.puestas.set(c, { m, p }); q.t = 1; }
    q.t += dt;
    if (q.t < 0.2) return;
    q.t = 0;
    const { x, y, z } = camera.position, d = (k: string) => { const [i, j] = k.split(',').map(Number); return Math.hypot(Math.max(0, Math.abs(x - (i + 0.5) * FINO) - FINO / 2), Math.max(0, Math.abs(z - (j + 0.5) * FINO) - FINO / 2)); };
    if (y < 120 && !llegando) {
      const faltan: [number, string][] = [], R = Math.ceil(CERCA / FINO), ci = Math.floor(x / FINO), cj = Math.floor(z / FINO);
      let bajando = 0; for (const v of q.puestas.values()) if (!v) bajando++;
      for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) { const k = i + ',' + j; for (let n = 0, p = k; pueblo.celdas.has(p); p = `${k},${++n}`) if (!q.puestas.has(p) && d(p) < CERCA) faltan.push([d(p), p]); }
      detalle = faltan.length + bajando; faltan.sort((a, b) => a[0] - b[0]).slice(0, Math.max(0, (pendiente < CEDE ? 1 : 5) - bajando)).filter(([l]) => pendiente >= CEDE || l < 12).forEach(([, k]) => {
        q.puestas.set(k, null);
        cargarCelda(k).then((p) => { q.listas.push([k, p]); invalidate(); }, () => setTimeout(() => q.puestas.delete(k), 3000));
      });
    }
    for (const [k, v] of q.puestas) {
      if (!v) continue;
      const l = Math.hypot(d(k), Math.max(0, y - 12));
      if (l > CERCA + 50) { g.remove(v.m); v.p.g.dispose(); q.puestas.delete(k); continue; }
      v.m.visible = l < CERCA + 6;
      v.p.g.setDrawRange(0, l < MEDIO * entrada.nivel ? v.p.total : l < POCO * entrada.nivel ? v.p.medio : v.p.grande);
      const s = l < SOMBRA * entrada.nivel; if (s !== v.m.castShadow) { v.m.castShadow = s; gl.shadowMap.needsUpdate = true; }
    }
  });
  return <group ref={grupo} name="detalles" />;
}

const MEDIR = new URLSearchParams(location.search).has('perf');

function Medidor({ montaje }: { montaje: number }) {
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
      Object.assign(window, { __perf: { montaje: Math.round(montaje), fps: Math.round(a.n / a.t), peorMs: Math.round(a.peor * 1000), llamadas: gl.info.render.calls, triangulos: gl.info.render.triangles, geometrias: gl.info.memory.geometries, texturas: gl.info.memory.textures, mallas, visibles: geos, grupos } });
      a.t = 0; a.n = 0; a.peor = 0;
    }
  });
  return null;
}

/** Zonas en alta definición: Santiago Mínguez y la plaza de España. */
function AltaDefinicion({ datos }: { datos: Datos }) {
  const puntos = useMemo(() => [[-6, -8], [106.5, 8.8], [86.4, -19.9], [230, -115], [280, -385], [215, 130], [152, -8], ...datos.calles.filter((c) => /Santiago Mínguez|Calle Huerta|Avenida de Aragón/.test(c.nombre ?? '')).flatMap((c) => { const r: number[][] = []; for (let k = 0; k < c.p.length; k += 3) r.push([c.p[k], c.p[k + 2]]); return r; })], [datos]);
  const t = useRef(0), quieto = () => performance.now() - entrada.movido > 250;
  useFrame(({ camera, gl }, dt) => {
    comunes.uT.value = (comunes.uT.value + Math.min(dt, 0.1)) % 600;
    if ((t.current += dt) < 1.5 || !getUi().dentro) return;
    t.current = 0;
    if (puntos.some(([x, z]) => Math.hypot(x - camera.position.x, z - camera.position.z) < 90) && pendiente >= CEDE && (!detalle || performance.now() > 40000)) cargarFina(gl, quieto);
  });
  return null;
}

export function Mundo({ datos, mats, pueblo }: { datos: Datos; mats: Materiales; pueblo: Pueblo }) {
  const { invalidate, camera, gl } = useThree(), [yerba, setYerba] = useState<Float32Array | null>(null);
  const sol = useRef<DirectionalLight>(null);
  const { fijas, M, cables, fino, paredes, libre, suelo, montaje } = useMemo(() => {
    const t0 = performance.now();
    const M: Record<string, Material> = { base: materialMuros(mats), calle: materialMuros(mats, 2), urbano: materialMuros(mats, 3) };
    const rio = materialMuros(mats, 1);
    const fijas = new Group();
    for (const p of pueblo.mallas) fijas.add(malla(p, p.capa === 'rio' ? rio : M[p.capa] ?? M.base, p.capa === 'muros' || p.capa === 'urbano'));
    const suelo = (x: number, z: number) => alturaSuelo(datos, x, z), segs: Segmento[] = [];
    for (let k = 0; k < pueblo.segs.length; k += 4) segs.push([pueblo.segs[k], pueblo.segs[k + 1], pueblo.segs[k + 2], pueblo.segs[k + 3]]);
    const paredes = new Paredes(segs), plantas = datos.edificios.map((e) => ({ p: e.p, b: caja(e.p) }));
    const enEdificio = (x: number, z: number) => plantas.some((q) => x >= q.b.x0 && x <= q.b.x1 && z >= q.b.z0 && z <= q.b.z1 && dentro(x, z, q.p));
    const libre = (x: number, z: number): [number, number] => {
      for (let r = 0; r < 60; r += 0.5) for (let a = 0; a < 16; a++) {
        const px = x + r * Math.cos((a / 16) * Math.PI * 2), pz = z + r * Math.sin((a / 16) * Math.PI * 2);
        if (!enEdificio(px, pz)) return paredes.mover(px, pz, 0, 0, 0.36);
        if (r === 0) break;
      }
      return [x, z];
    };
    const cables = new BufferGeometry(); cables.setAttribute('position', new Float32BufferAttribute(pueblo.cables, 3));
    return { fijas, M, cables, fino: M.urbano, paredes, libre, suelo, montaje: performance.now() - t0 };
  }, [datos, mats, pueblo]);
  // Con la primera imagen puesta se quita el aviso de carga y se levanta el monte del horizonte.
  useEffect(() => { let r = requestAnimationFrame(() => { r = requestAnimationFrame(() => { dispatchEvent(new Event('pintado')); }); }), t = setTimeout(() => { const l = pueblo.tarde().map((p) => malla(p, M[p.capa] ?? M.base, false)); l.forEach((o) => fijas.add(o)); invalidate(); }, 120); return () => { cancelAnimationFrame(r); clearTimeout(t); }; }, [fijas, M, pueblo, invalidate]);
  // Las matas alejadas del comienzo, nada más entrar; si falla la red, se vuelve a pedir.
  useEffect(() => {
    let fin = false; const pide = (): unknown => fin ? 0 : pendiente < CEDE ? setTimeout(pide, 400) : pueblo.yerba?.().then((l) => { if (!fin) { setYerba(l); invalidate(); } }, () => { if (!fin) setTimeout(pide, 8000); });
    pide(); return () => { fin = true; };
  }, [pueblo, invalidate]);
  // El resto del pueblo, por cercanía: primero lo que rodea a quien pasea, después los sitios del menú y al final lo demás. Mientras llega un cuadro se ve su silueta.
  useEffect(() => {
    let fin = false, nitidas = false, turno: Promise<unknown> = Promise.resolve(); const cola = [...pueblo.zonas], bajo = new Map<Lejania, Mesh[]>();
    const pinta = (p: Pieza) => malla(p, M[p.capa] ?? M.base, p.capa === 'muros' || p.capa === 'urbano');
    for (const z of cola) { const s = z.silueta.map(pinta); s.forEach((m) => fijas.add(m)); bajo.set(z, s); }
    const espera = (ms: number) => new Promise((ok) => setTimeout(ok, ms)), cuadro = () => Promise.race([new Promise(requestAnimationFrame), espera(250)]);
    const lejos = (z: Lejania, x: number, y: number) => Math.min(...z.r.map(([i, j]) => Math.hypot(Math.max(0, Math.abs(x - (i + 0.5) * LADO) - LADO / 2), Math.max(0, Math.abs(y - (j + 0.5) * LADO) - LADO / 2))));
    const mira = new Vector3(), prisa = (z: Lejania) => {
      const { x, z: y } = camera.position; camera.getWorldDirection(mira);
      // Cuenta también dónde estará dentro de unos pasos: lo de delante llega antes que lo que se deja atrás.
      const d = Math.min(lejos(z, x, y), 4 + lejos(z, x + mira.x * 25, y + mira.z * 25));
      const [i, j] = z.r[0], a = ((i + 0.5) * LADO - x) * mira.x + ((j + 0.5) * LADO - y) * mira.z;
      return Math.min(d * (d > 8 && a < 0 ? 2 : 1), ...LUGARES.map((l, k) => (lejos(z, l.x, l.z) < 40 ? 130 + k : 1e9)));
    };
    const quieto = () => performance.now() - entrada.movido > 250;
    // Al saltar a un sitio que aún no ha bajado, un aviso tapa la vista hasta que llega lo que lo rodea (como mucho 8 s). Si ya está, no sale.
    const faltan = new Set(cola), aviso = document.createElement('div'); aviso.className = 'llegando'; aviso.setAttribute('role', 'status'); let ax = camera.position.x, az = camera.position.z, desde = 0, situado = false;
    const vigila = setInterval(() => {
      const { x, z: y } = camera.position, salto = Math.hypot(x - ax, y - az) > 25 && (situado || URL_.has('pos') || LUGARES.some((l, k) => k > 0 && Math.hypot(x - l.x, y - l.z) < 3));
      // Colocarse en el punto de partida no es un salto: pasaba al pulsar «Entrar» antes del primer fotograma.
      if (x !== ax || y !== az) situado = true; ax = x; az = y; pendiente = Math.min(1e9, ...[...faltan].map((z) => lejos(z, x, y)));
      const falta = getUi().dentro && !entrada.aereo && [...faltan].some((z) => lejos(z, x, y) < 30);
      if (salto && falta) { llegando = true; desde = performance.now(); aviso.textContent = 'Llegando…'; if (!aviso.isConnected) document.body.append(aviso); aviso.style.opacity = '1'; }
      else if (desde && (!falta || performance.now() - desde > 8000)) { llegando = false; desde = 0; aviso.style.opacity = '0'; setTimeout(() => { if (!desde) aviso.remove(); }, 300); }
    }, 60);
    const tope = performance.now() + 25000, tira = async () => {
      while (!fin && cola.length) {
        let k = 0, mejor = 1e12; cola.forEach((z, i) => { const v = prisa(z); if (v < mejor) { mejor = v; k = i; } });
        if (mejor > 100 && !nitidas && !llegando && (!detalle || performance.now() > tope)) { nitidas = true; await cargarNitidas(gl, quieto, invalidate); continue; }
        const [z] = cola.splice(k, 1);
        try {
          const piezas = await cargarZona(z);
          await (turno = turno.then(cuadro)); if (fin) return;
          piezas.forEach((p) => fijas.add(pinta(p))); faltan.delete(z); bajo.get(z)!.forEach((m) => { fijas.remove(m); m.geometry.dispose(); }); gl.shadowMap.needsUpdate = true; invalidate();
        } catch { cola.push(z); await espera(8000); }
      }
      if (!fin && !nitidas) { nitidas = true; await cargarNitidas(gl, quieto, invalidate); }
    };
    tira(); tira(); return () => { fin = true; clearInterval(vigila); llegando = false; pendiente = 0; aviso.remove(); };
  }, [fijas, M, pueblo, invalidate, camera, gl]);

  // Los de la plaza ya van en los datos (repaso30), en el sitio que enseña la foto.
  const arboles = useMemo(() => deLetux(datos.arboles ?? [], []), [datos]);

  return (
    <>
      <fog attach="fog" args={[HORIZONTE, 180, 3600]} />
      <Cielo mats={mats} />
      {MEDIR && <Medidor montaje={montaje} />}
      <directionalLight ref={sol} color="#fff6e8" intensity={3.9} castShadow
        shadow-mapSize={TACTIL ? [1024, 1024] : [2048, 2048]} shadow-bias={-0.0003} shadow-normalBias={0.035} shadow-radius={2.2}
        shadow-camera-left={-ALCANCE} shadow-camera-right={ALCANCE} shadow-camera-top={ALCANCE} shadow-camera-bottom={-ALCANCE}
        shadow-camera-near={1} shadow-camera-far={450} />
      <primitive object={fijas} />
      <Detalles pueblo={pueblo} mat={fino} />
      <lineSegments geometry={cables}><lineBasicMaterial color="#2a2623" /></lineSegments>
      <Arboles lista={arboles} suelo={suelo} />
      <Matas lista={pueblo.matas} traduce={matas} suelo={suelo} />
      {yerba && <Matas lista={yerba} traduce={matas} suelo={suelo} />}
      <Jardin suelo={suelo} />
      <Mural suelo={suelo} />
      <Baturros />
      <Ayuntamiento suelo={suelo} />
      <AltaDefinicion datos={datos} />
      <Calidad />
      <Recupera />
      <Jugador datos={datos} paredes={paredes} libre={libre} sol={sol} />
    </>
  );
}

/** Si el móvil le quita la tarjeta gráfica a la página (al cambiar de aplicación), se recarga en el mismo sitio: las piezas ya no guardan copia en memoria. */
function Recupera() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const c = gl.domElement, vuelve = (e: Event) => {
      e.stopImmediatePropagation();
      const u = new URL(location.href);
      if (getUi().dentro) { const g = (r: number) => ((r * 180) / Math.PI).toFixed(1); u.searchParams.set('pos', `${entrada.x.toFixed(2)},${entrada.z.toFixed(2)},0`); u.searchParams.set('yaw', g(entrada.yaw)); u.searchParams.set('pitch', g(entrada.pitch)); u.searchParams.set('go', '1'); }
      location.replace(u);
    };
    c.addEventListener('webglcontextrestored', vuelve, true);
    // En el ordenador, una pestaña oculta más de un minuto suelta la memoria gráfica: con muchas abiertas se agotaba. Al volver se recarga en el mismo sitio.
    let reloj = 0, suelta = false;
    const mira = () => { clearTimeout(reloj); if (document.hidden) { if (!TACTIL) reloj = window.setTimeout(() => { suelta = true; gl.forceContextLoss(); }, 60000); } else if (suelta) { suelta = false; gl.forceContextRestore(); } };
    document.addEventListener('visibilitychange', mira);
    return () => { clearTimeout(reloj); document.removeEventListener('visibilitychange', mira); c.removeEventListener('webglcontextrestored', vuelve, true); };
  }, [gl]);
  return null;
}

/** Ajusta la nitidez a lo que dé el aparato: baja por pasos si no llega y sube hasta 2K en ordenador si le sobra. */
function Calidad() {
  const setDpr = useThree((s) => s.setDpr), dpr = useThree((s) => s.viewport.dpr), ao = !TACTIL && URL_.has('maxima');
  const m = useRef({ t: -3, n: 0, mal: 0, tope: Math.min(devicePixelRatio || 1, TACTIL ? 1.5 : 2) });
  useFrame((_, dt) => {
    if (document.hidden || dt > 0.5 || !getUi().dentro) return;
    const q = m.current; q.t += dt; if (q.t > 0) q.n++;
    if (q.t < 2.5) return;
    const fps = q.n / q.t; q.t = -0.5; q.n = 0;
    // Hacen falta dos medidas malas seguidas (o una muy mala): un tirón suelto al cargar no cambia la calidad.
    q.mal = fps < 45 ? q.mal + 1 : 0;
    if (q.mal >= 2 || fps < 25) {
      q.mal = 0;
      if (dpr > 0.85) { q.tope = Math.max(0.8, dpr - (fps < 25 ? 0.4 : 0.2)); setDpr(q.tope); }
      else if (entrada.nivel > 0.5) entrada.nivel = Math.max(0.5, entrada.nivel - 0.2); // con menos nitidez no basta: menos detalle lejano
    }
    else if (fps > 56 && dpr < q.tope - 0.05) setDpr(Math.min(q.tope, dpr + 0.25));
  });
  return ao ? <Suspense><Efectos /></Suspense> : null;
}
