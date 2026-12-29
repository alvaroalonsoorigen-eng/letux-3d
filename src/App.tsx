import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import type { Datos } from './datos';
import { avance } from './baja';
import { LUGARES, type Lugar, SENS_RATON, TACTIL, URL_, abrirAyuda, abrirMenu, arrastrar, capturarRaton, entrada, getUi, girar, invertirGiro, irA, setUi, useUi, ventanaAbierta } from './entrada';
import { cargarPueblo, type Pueblo } from './mundo/cocido';
import { Mundo } from './mundo/Mundo';
import { cargarMateriales, type Materiales } from './mundo/aparejo';
import { Mapa } from './ui/Mapa';
import escudo from './escudo.webp?inline';

// Va dentro del código: así no puede aparecer roto si falla una descarga.
const ESCUDO = escudo;
if (URL_.has('foto')) document.documentElement.classList.add('foto');

export default function App() {
  const tactil = useUi((u) => u.tactil);
  const [datos, setDatos] = useState<Datos | null>(null);
  const [mats, setMats] = useState<Materiales | null>(null), [pueblo, setPueblo] = useState<Pueblo | null>(null);
  const dentro = useUi((u) => u.dentro), error = useUi((u) => u.error), [intento, setIntento] = useState(0);
  const reintentar = () => { setUi({ error: null }); setIntento((n) => n + 1); };
  useEffect(() => {
    Promise.all([cargarPueblo(), cargarMateriales(TACTIL)]).then(([p, mt]) => { setMats(mt); setPueblo(p); setDatos(p.datos); setUi({ cargado: true }); }, (e) => setUi({ error: String(e) }));
  }, [intento]);
  return (
    <>
      {datos && mats && pueblo && (
        <Canvas shadows="soft" frameloop={dentro ? 'always' : 'demand'} dpr={[1, TACTIL ? 1.25 : 1.5]} camera={{ fov: TACTIL ? 72 : 68, near: 0.1, far: 9000 }}
          gl={{ antialias: true, powerPreference: 'high-performance', toneMappingExposure: 1.18 }}>
          <Mundo datos={datos} mats={mats} pueblo={pueblo} />
        </Canvas>
      )}
      {tactil ? <MandosTactiles /> : <RatonEscritorio />}
      <Rotulo />
      {datos && <Mapa datos={datos} />}
      {datos && <Creditos texto={datos.attribution.texto} />}
      <Menu />
      <ComoJugar />
      {error && dentro && <Fallo reintentar={reintentar} />}
      <Entrada reintentar={reintentar} />
    </>
  );
}

/** Si se corta la descarga cuando ya se está dentro (enlace directo a un lugar): aviso y botón, en vez de una pantalla vacía. */
function Fallo({ reintentar }: { reintentar: () => void }) {
  return (
    <div className="velo"><div className="panel" role="alertdialog" aria-modal="true" aria-label="No se ha podido cargar">
      <h2>No se ha podido cargar el pueblo</h2>
      <p>Parece que se ha cortado la conexión. Comprueba la cobertura y vuelve a intentarlo.</p>
      <button className="principal" autoFocus onClick={reintentar}>Reintentar</button>
    </div></div>
  );
}

function Entrada({ reintentar }: { reintentar: () => void }) {
  const tactil = useUi((u) => u.tactil);
  const dentro = useUi((u) => u.dentro), cargado = useUi((u) => u.cargado), error = useUi((u) => u.error);
  const [yaEntro, setYaEntro] = useState(false), [parte, setParte] = useState(0);
  useEffect(() => avance.oye(setParte), []);
  if (dentro) return null;
  const entrar = (l?: Lugar) => {
    if (!cargado) return;
    if (l) irA(l);
    if (!getUi().tactil) capturarRaton();
    else document.documentElement.requestFullscreen?.().catch(() => {});
    setYaEntro(true);
    setUi({ dentro: true });
  };
  return (
    <main className="entrada">
      <div className="tarjeta">
        <img className="escudo" src={ESCUDO} width="62" height="79" alt="Escudo de Letux" />
        <h1>Letux en 3D</h1>
        <p className="sub">Campo de Belchite, Zaragoza</p>
        <p className="intro">Paseo virtual a pie por las calles de Letux, desde el navegador y sin instalar nada.</p>
        <button className="principal" disabled={!cargado && !error} onClick={() => (error ? reintentar() : entrar())} aria-live="polite">
          {error ? 'Reintentar' : !cargado ? <>Preparando el pueblo…{parte > 0 && <span aria-hidden="true"> {parte} %</span>}</> : yaEntro ? 'Seguir paseando' : 'Entrar en el pueblo'}
        </button>
        {error && <p className="fallo">No se ha podido cargar el pueblo. Comprueba la cobertura y vuelve a intentarlo. Si sigue igual, prueba con otro navegador actualizado.</p>}
        {!error && <>
          <p className="empieza">o empieza en</p>
          <div className="lugares">{LUGARES.slice(1, 5).map((l) => <button key={l.nombre} disabled={!cargado} onClick={() => entrar(l)}>{l.nombre}</button>)}</div>
        </>}
        <button className="como" onClick={() => abrirAyuda(true)}>Cómo jugar</button>
        {!document.getElementById('datos-pueblo') && <a className="como" href="./que-ver-en-letux/">Qué ver en Letux</a>}
        <p className="nota">{tactil
          ? 'Mando de la derecha para andar. Arrastra el resto de la pantalla para mirar.'
          : <><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> o flechas para andar, ratón para mirar, <kbd>Mayús</kbd> para correr y <kbd>Esc</kbd> para salir.</>}</p>
        <a className="autor" href="https://www.linkedin.com/in/alvaroalonso227" target="_blank" rel="noopener author"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect width="24" height="24" rx="4" fill="#0a66c2"/><path fill="#fff" d="M5 9.5h3V19H5zM6.5 5a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4M10 9.5h2.9v1.3c.5-.9 1.5-1.6 3-1.6 2.6 0 3.6 1.6 3.6 4.3V19h-3v-5c0-1.3-.4-2.2-1.6-2.2-1.3 0-1.900.9-1.9 2.3V19h-3z"/></svg><span>Descubre más proyectos de Álvaro Alonso en LinkedIn</span></a>
      </div>
    </main>
  );
}

function Menu() {
  const menu = useUi((u) => u.menu), dentro = useUi((u) => u.dentro);
  const [copiado, setCopiado] = useState(false);
  if (!menu || !dentro) return null;
  const compartir = async () => {
    const url = location.origin + location.pathname;
    try {
      if (navigator.share && getUi().tactil) await navigator.share({ title: 'Letux 3D', text: 'Pasea por Letux en 3D', url });
      else { await navigator.clipboard.writeText(url); setCopiado(true); setTimeout(() => setCopiado(false), 2000); }
    } catch { /* la persona ha cerrado el panel de compartir */ }
  };
  const salir = () => { setUi({ menu: false, dentro: false }); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  return (
    <div className="velo" onClick={() => abrirMenu(false)}>
      <div className="panel" role="dialog" aria-modal="true" aria-label="Lugares de Letux" onClick={(e) => e.stopPropagation()}>
        <header><h2>¿Adónde vamos?</h2><button className="cierra" aria-label="Cerrar" autoFocus onClick={() => abrirMenu(false)}>×</button></header>
        <ul>{LUGARES.map((l) => <li key={l.nombre}><button onClick={() => { irA(l); capturarRaton(); }}><b>{l.nombre}</b><span>{l.que}</span></button></li>)}</ul>
        <footer>
          <button onClick={compartir}>{copiado ? 'Enlace copiado' : 'Compartir'}</button>
          <button onClick={salir}>Volver a la portada</button>
        </footer>
      </div>
    </div>
  );
}

function ComoJugar() {
  const tactil = useUi((u) => u.tactil);
  const ayuda = useUi((u) => u.ayuda), invertido = useUi((u) => u.invertido);
  if (!ayuda) return null;
  const pasos: [string, string][] = tactil ? [
    ['Andar', 'Usa el mando redondo de abajo a la derecha. Cuanto más lo empujes, más rápido.'],
    ['Mirar', 'Arrastra el dedo por cualquier otra parte de la pantalla para girar la vista.'],
    ['Lugares', 'Salta directamente a la plaza, la iglesia, la ermita y otras calles.'],
    ['Vista aérea', 'Sube por encima de los tejados. Pulsa «Bajar» para volver a la calle.'],
    ['Ir rápido', 'Recorre el pueblo a más velocidad.'],
    ['Mapa', 'Toca el círculo para verlo entero.'],
  ] : [
    ['Andar', 'Teclas W, A, S, D o flechas. Con Mayús, corres.'],
    ['Mirar', 'Mueve el ratón. Con Esc lo sueltas.'],
    ['Lugares', 'Tecla L: salta a la plaza, la iglesia, la ermita y otras calles.'],
    ['Vista aérea', 'Tecla V: sube por encima de los tejados y vuelve a bajar.'],
    ['Ir rápido', 'Tecla R: recorre el pueblo a más velocidad.'],
    ['Mapa', 'Tecla M: lo abre entero.'],
  ];
  return (
    <div className="velo" onClick={() => abrirAyuda(false)}>
      <div className="panel" role="dialog" aria-modal="true" aria-label="Cómo jugar" onClick={(e) => e.stopPropagation()}>
        <header><h2>Cómo jugar</h2><button className="cierra" aria-label="Cerrar" autoFocus onClick={() => abrirAyuda(false)}>×</button></header>
        <dl className="pasos">{pasos.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
        {tactil && <button className="alterna" aria-pressed={invertido} onClick={invertirGiro}>Invertir el giro: {invertido ? 'sí' : 'no'}</button>}
        <button className="principal" onClick={() => abrirAyuda(false)}>Entendido</button>
      </div>
    </div>
  );
}

function RatonEscritorio() {
  const dentro = useUi((u) => u.dentro), raton = useUi((u) => u.raton), ventana = useUi((u) => u.menu || u.mapa || u.ayuda);
  useEffect(() => {
    const mover = (e: MouseEvent) => { if (document.pointerLockElement) girar(e.movementX, e.movementY, SENS_RATON); };
    const cambio = () => {
      const capturado = !!document.pointerLockElement;
      setUi({ raton: capturado });
      if (!capturado && !ventanaAbierta() && !getUi().tactil) setUi({ dentro: false });
    };
    const clic = (e: MouseEvent) => {
      if ((e.target as Element | null)?.tagName === 'CANVAS' && getUi().dentro && !ventanaAbierta()) capturarRaton();
    };
    addEventListener('mousemove', mover);
    addEventListener('mousedown', clic);
    document.addEventListener('pointerlockchange', cambio);
    return () => { removeEventListener('mousemove', mover); removeEventListener('mousedown', clic); document.removeEventListener('pointerlockchange', cambio); };
  }, []);
  if (!dentro || raton || ventana) return null;
  return <div className="aviso-raton">Haz clic para mirar con el ratón</div>;
}

function MandosTactiles() {
  const dentro = useUi((u) => u.dentro), ventana = useUi((u) => u.menu || u.mapa || u.ayuda);
  const joy = useRef<{ id: number; x: number; y: number; R: number } | null>(null);
  const mira = useRef<{ id: number; x: number; y: number } | null>(null);
  const base = useRef<HTMLDivElement>(null);
  const [pomo, setPomo] = useState<{ dx: number; dy: number } | null>(null);
  const sueltaTodo = () => { joy.current = mira.current = null; entrada.joyX = entrada.joyY = 0; setPomo(null); };
  // A veces no llega el aviso de «dedo levantado» (otra aplicación, giro, menú abierto): se suelta a mano para que no ande solo.
  useEffect(() => {
    let ancho = innerWidth;
    const gira = () => { if (innerWidth !== ancho) { ancho = innerWidth; sueltaTodo(); } };
    const sinDedos = (e: TouchEvent) => { if (!e.touches.length) sueltaTodo(); };
    if (!dentro || ventana) sueltaTodo();
    const V = ['blur', 'orientationchange', 'pagehide', 'pageshow'], D = ['visibilitychange', 'fullscreenchange'];
    V.forEach((k) => addEventListener(k, sueltaTodo)); D.forEach((k) => document.addEventListener(k, sueltaTodo));
    addEventListener('resize', gira); addEventListener('touchend', sinDedos, true); addEventListener('touchcancel', sinDedos, true);
    return () => {
      V.forEach((k) => removeEventListener(k, sueltaTodo)); D.forEach((k) => document.removeEventListener(k, sueltaTodo));
      removeEventListener('resize', gira); removeEventListener('touchend', sinDedos, true); removeEventListener('touchcancel', sinDedos, true);
      sueltaTodo();
    };
  }, [dentro, ventana]);
  // Dentro del paseo no se amplía la página con dos dedos: si no, el mando se queda fuera de la pantalla. En la portada sí se puede.
  useEffect(() => {
    if (!dentro) return;
    const m = document.querySelector<HTMLMetaElement>('meta[name="viewport"]'), antes = m?.content ?? '', no = (e: Event) => { if (!ventanaAbierta()) e.preventDefault(); };
    if (m) m.content = antes + ', maximum-scale=1, user-scalable=no';
    document.addEventListener('gesturestart', no, { passive: false });
    return () => { if (m) m.content = antes; document.removeEventListener('gesturestart', no); };
  }, [dentro]);
  if (!dentro) return null;
  const abajo = (e: React.PointerEvent) => {
    if (e.isPrimary && e.pointerType === 'touch') sueltaTodo(); // primer dedo en la pantalla: no puede quedar ninguno de antes
    try { (e.target as Element).setPointerCapture(e.pointerId); } catch { /* navegador sin captura: el mando funciona igual */ }
    // El mando de andar no se mueve de su sitio: solo responde si se toca encima. El resto de la pantalla gira la vista.
    const b = base.current?.getBoundingClientRect(), x = b ? b.left + b.width / 2 : 0, y = b ? b.top + b.height / 2 : 0, R = b ? b.width / 2 : 56;
    if (b && !joy.current && Math.hypot(e.clientX - x, e.clientY - y) < R * 1.3) { joy.current = { id: e.pointerId, x, y, R }; mueve(e); }
    else if (!mira.current) mira.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const mueve = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && !e.buttons) { arriba(e); return; }
    const j = joy.current, m = mira.current;
    if (j && e.pointerId === j.id) {
      let dx = e.clientX - j.x, dy = e.clientY - j.y;
      const l = Math.hypot(dx, dy), R = j.R;
      if (l > R) { dx *= R / l; dy *= R / l; }
      entrada.joyX = dx / R; entrada.joyY = dy / R;
      setPomo({ dx, dy });
    } else if (m && e.pointerId === m.id) {
      arrastrar(e.clientX - m.x, e.clientY - m.y);
      m.x = e.clientX; m.y = e.clientY;
    }
  };
  const arriba = (e: React.PointerEvent) => {
    if (joy.current?.id === e.pointerId) { joy.current = null; entrada.joyX = entrada.joyY = 0; setPomo(null); }
    if (mira.current?.id === e.pointerId) mira.current = null;
  };
  return (
    <div className="tactil" onPointerDown={abajo} onPointerMove={mueve} onPointerUp={arriba} onPointerCancel={arriba} onLostPointerCapture={arriba} onContextMenu={(e) => e.preventDefault()}>
      <div ref={base} className={pomo ? 'joy activo' : 'joy'}><div className="pomo" style={{ transform: `translate(${pomo?.dx ?? 0}px, ${pomo?.dy ?? 0}px)` }} /></div>
      <Ayuda />
    </div>
  );
}

/** Primera vez en móvil: explica los dos pulgares y se va sola. */
function Ayuda() {
  const [ver, setVer] = useState(() => !URL_.has('foto'));
  useEffect(() => { const t = setTimeout(() => setVer(false), 6000); return () => clearTimeout(t); }, []);
  return ver ? <div className="ayuda" aria-hidden="true"><span>Arrastra la pantalla para mirar</span><span>Mueve el mando para andar</span></div> : null;
}

function Rotulo() {
  const lugar = useUi((u) => u.lugar), dentro = useUi((u) => u.dentro);
  if (!dentro || !lugar) return null;
  return <div className="rotulo">{lugar}</div>;
}

function Creditos({ texto }: { texto: string }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div className={`creditos${abierto ? ' abierto' : ''}`}>
      <button aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>{abierto ? 'Cerrar créditos' : '© Catastro, IGN, OpenStreetMap'}</button>
      {abierto && <div>
        <p>{texto}</p>
        <p>Hecho a partir de <a href="https://github.com/noentiendox/pueblo-3d" target="_blank" rel="noopener">pueblo-3d de noentiendox</a>, licencia PolyForm Noncommercial 1.0.0 (sin uso comercial).</p>
        <p>Texturas y cielo: Poly Haven (CC0). Escudo de Letux: Anenja, Wikimedia Commons (CC BY-SA 3.0).</p>
        <p>Las fachadas son una recreación orientativa: algunos detalles están estimados.</p>
      </div>}
    </div>
  );
}
