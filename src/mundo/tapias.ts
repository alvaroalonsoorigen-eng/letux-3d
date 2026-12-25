import { Color } from 'three';
import { azar, caja, dentro, type Datos, type TipoTapia } from '../datos';
import { prisma } from './piezas';
import { Malla, MAT, matiz, type V3 } from './malla';

const PIEDRAS = ['#b49a72', '#a89070', '#b8a07a', '#a8957a', '#b09670'];
const ENCALADO = '#ebe6dc', TEJA = '#967969', MADERA = '#6a4a32';
const GRUESO = 0.5;

export function mallaTapias(d: Datos, suelo: (x: number, z: number) => number) {
  const m = new Malla();
  const segmentos: [number, number, number, number][] = [];
  // Esquina entre dos tapias distintas: las dos acaban en el mismo inglete, sin rendija. `vecina` da hacia dónde sale la otra desde el extremo.
  const MURO = new Set([undefined, 'piedra', 'encalada', 'sillar', 'tapial', 'terraza', 'verja', 'barandilla']);
  const puntas = (d.tapias ?? []).flatMap((t, n) => {
    const tt = d.tapiaTipos?.[n] ?? {}, g = tt.grueso ?? (tt.tipo === 'verja' || tt.tipo === 'barandilla' ? 0.35 : GRUESO); let q: [number, number][] = [];
    for (let k = 0; k < t.length; k += 2) q.push([t[k], t[k + 1]]);
    if (tt.porton_en) q = simplificar(q, 0.3);
    if (!MURO.has(tt.tipo) || tt.muere || q.length < 2) return [];
    // Trazos que vuelven sobre sí mismos (restos del dibujo): no hay esquina que cerrar.
    if (q.some((p, k) => k > 0 && k + 1 < q.length && (p[0] - q[k - 1][0]) * (q[k + 1][0] - p[0]) + (p[1] - q[k - 1][1]) * (q[k + 1][1] - p[1]) < -0.9 * Math.hypot(p[0] - q[k - 1][0], p[1] - q[k - 1][1]) * Math.hypot(q[k + 1][0] - p[0], q[k + 1][1] - p[1]))) return [];
    return [[q[0], q[1], 0], [q[q.length - 1], q[q.length - 2], 1]].map(([a, b, fin]) => { const A = a as [number, number], B = b as [number, number], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; return { n, fin: fin as number, x: A[0], z: A[1], u: (B[0] - A[0]) / L, w: (B[1] - A[1]) / L, L, g }; });
  });
  const vecina = (n: number, fin: number): [number, number] | undefined => {
    const a = puntas.find((p) => p.n === n && p.fin === fin);
    if (!a || (a.x > -10 && a.x < 135 && a.z > 50 && a.z < 140)) return;
    const o = puntas.filter((p) => p.n !== n && Math.hypot(p.x - a.x, p.z - a.z) < 0.08), c = o[0];
    // Solo si se juntan dos, del mismo grueso y sin volver casi sobre sí mismas.
    if (o.length !== 1 || Math.abs(c.g - a.g) > 0.01) return;
    const cos = a.u * c.u + a.w * c.w, falta = (a.g / 2) * Math.sqrt((1 + cos) / Math.max(1e-6, 1 - cos)) + 0.02; // lo que el inglete se come de cada tramo
    return cos < 0.6 && Math.min(a.L, c.L) > falta ? [c.u, c.w] : undefined;
  };
  (d.tapias ?? []).forEach((t, n) => {
    const pts: [number, number][] = [];
    for (let k = 0; k < t.length; k += 2) pts.push([t[k], t[k + 1]]);
    const tt = d.tapiaTipos?.[n] ?? {};
    tapia(m, suelo, tt.porton_en ? simplificar(pts, 0.3) : pts, tt, 'tapia' + n, segmentos, [vecina(n, 0), vecina(n, 1)]);
  });
  for (const s of d.setos ?? []) for (let k = 0; k + 3 < s.p.length; k += 2) {
    // Setos recortados que nacen del suelo; los tramos largos se parten para seguir la cuesta.
    const [ax, az, bx, bz] = s.p.slice(k, k + 4), n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 4));
    for (let i = 0; i < n; i++) { const P = (t: number): [number, number] => [ax + (bx - ax) * t, az + (bz - az) * t], a = P(i / n), b = P((i + 1) / n); if (s.alto > 0.7) seto(m, a, b, suelo(...a) - 0.05, suelo(...b) - 0.05, s.alto + 0.05, 'seto' + a, s.ancho / 0.58); else seto(m, a, b, suelo(...a) - 0.05, suelo(...b) - 0.05, s.alto * 0.55, 'seto' + a, s.ancho / 1.15, false); }
    if (s.alto > 0.7) segmentos.push([ax, az, bx, bz]);
  }
  contencion(d, suelo, m, segmentos);
  return { malla: m, segmentos };
}

type Seg = [number, number, number, number];

/** Larguero entre dos puntos con cotas distintas: sigue la cuesta, igual que los barrotes. h0 y h1 se cuentan desde cada cota. */
function larguero(m: Malla, a: [number, number], b: [number, number], ya: number, yb: number, ancho: number, h0: number, h1: number, c: Color | string) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, w = ancho / 2;
  const A = (s: number, h: number): V3 => [a[0] - uz * s, ya + h, a[1] + ux * s], B = (s: number, h: number): V3 => [b[0] - uz * s, yb + h, b[1] + ux * s];
  for (const s of [w, -w]) m.quad(A(s, h0), B(s, h0), B(s, h1), A(s, h1), c, [-uz * Math.sign(s), 0, ux * Math.sign(s)]);
  m.quad(A(w, h1), A(-w, h1), B(-w, h1), B(w, h1), c, [0, 1, 0]);
  m.quad(A(w, h0), A(-w, h0), B(-w, h0), B(w, h0), c, [0, -1, 0]);
  m.quad(A(w, h0), A(-w, h0), A(-w, h1), A(w, h1), c, [-ux, 0, -uz]);
  m.quad(B(w, h0), B(-w, h0), B(-w, h1), B(w, h1), c, [ux, 0, uz]);
}

function simplificar(pts: [number, number][], tol: number): [number, number][] {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  let peor = 0, k = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const dd = Math.abs((b[0] - a[0]) * (a[1] - pts[i][1]) - (a[0] - pts[i][0]) * (b[1] - a[1])) / L;
    if (dd > peor) { peor = dd; k = i; }
  }
  if (peor <= tol) return [a, b];
  return [...simplificar(pts.slice(0, k + 1), tol).slice(0, -1), ...simplificar(pts.slice(k), tol)];
}
const SILLAR = '#c2aa7c', HIERRO = '#2b2b2b', VERDE_TUBO = '#3f6b45', GRIS = '#8a8d8f';
const PORTONES = { madera: MADERA, verde: '#3f6e3e', gris: '#8f9497', azul: '#2f6fb8', blanco: '#e6e4de', arco: '#5a3a26', amarillo: '#b08a35' } as const;

function tapia(m: Malla, suelo: (x: number, z: number) => number, pts: [number, number][], tt: TipoTapia, id: string, segs: Seg[], vec: ([number, number] | undefined)[] = []) {
  const tipo = tt.tipo ?? (azar(id) < 0.25 ? 'encalada' : 'piedra');
  const largos = pts.slice(1).map((p, k) => Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1]));
  const total = largos.reduce((a, b) => a + b, 0);
  const cMuro = new Color(), cRem = new Color();
  const muroAlto = ['piedra', 'encalada', 'sillar', 'tapial', 'terraza'].includes(tipo);
  let alto = tt.alto ?? (muroAlto ? 1.9 + azar(id + 'h') * 0.5 : 0), grueso = GRUESO, marco = 2;
  let remate: 'teja' | 'losa' | 'piedras' | 'nada' = 'teja';
  let reja: null | { h: number; color: string; paso: number; tablas?: boolean; malla?: boolean } = null;
  switch (tipo) {
    case 'encalada': matiz(tt.color ?? ENCALADO, azar(id + 'c'), 0.03, cMuro); marco = 3; break;
    case 'sillar': matiz(tt.color ?? SILLAR, azar(id + 'c'), 0.03, cMuro); marco = 1; remate = 'losa'; break;
    case 'tapial': matiz(tt.color ?? '#b39b76', azar(id + 'c'), 0.03, cMuro); marco = 3; remate = 'piedras'; break;
    case 'terraza': matiz(tt.color ?? '#a8977c', azar(id + 'c'), 0.04, cMuro); remate = 'losa'; reja = { h: 1.0, color: HIERRO, paso: 0.14 }; break;
    case 'poyete': matiz(tt.color ?? SILLAR, azar(id + 'c'), 0.03, cMuro); marco = 1; remate = 'losa'; alto = tt.alto ?? 0.55; grueso = 0.4; break;
    case 'verja': matiz(tt.color ?? SILLAR, azar(id + 'c'), 0.03, cMuro); marco = 1; remate = 'losa'; alto = tt.murete ?? 0.45; grueso = 0.35; reja = { h: 0.9, color: HIERRO, paso: 0.13 }; break;
    case 'barandilla': matiz(tt.color ?? '#b8a888', azar(id + 'c'), 0.03, cMuro); remate = 'losa'; alto = tt.murete ?? 0.35; grueso = 0.35; reja = { h: 0.95, color: VERDE_TUBO, paso: 0.16 }; break;
    case 'jardin': matiz(tt.color ?? '#cdbb98', azar(id + 'c'), 0.03, cMuro); marco = 5; remate = 'losa'; alto = tt.murete ?? 0.7; grueso = 0.3; reja = { h: 0.85, color: '#7a5a3c', paso: 0, tablas: true }; break;
    case 'malla': cMuro.set(tt.color ?? '#b9b3a8'); marco = tt.marco ?? (tt.murete ? 2 : 0); remate = 'losa'; alto = tt.murete ?? 0.25; grueso = 0.2; reja = { h: 1.65, color: GRIS, paso: 0, malla: true }; break;
    default: matiz(tt.color ?? PIEDRAS[Math.floor(azar(id + 'c') * PIEDRAS.length)], azar(id + 'm'), 0.05, cMuro);
  }
  if (reja && tt.reja_color) reja.color = tt.reja_color;
  if (reja && tt.reja_h) reja.h = tt.reja_h;
  if (tt.teja === false && remate === 'teja') remate = 'losa';
  if (tt.marco) marco = tt.marco;
  if (tt.grueso) grueso = tt.grueso;
  if (tt.remate) remate = tt.remate;
  if (remate === 'teja') matiz(TEJA, azar(id + 't'), 0.08, cRem);
  else if (remate === 'piedras') matiz('#8f8068', azar(id + 't'), 0.05, cRem);
  else cRem.copy(cMuro).offsetHSL(0, -0.03, 0.06);
  // Como en los tejados: la textura de teja tira a naranja y el paño lo compensa.
  const cPano = new Color(cRem.r * 0.84, cRem.g * 0.98, cRem.b * 1.62);
  let porton = -1;
  const pc = tt.porton && tt.porton !== 'no' ? PORTONES[tt.porton] : MADERA;
  if (tt.porton && tt.porton !== 'no' && total > Math.min(2.2, (tt.porton_w ?? 2.3) + 0.3)) {
    porton = total / 2;
    if (tt.porton_en) {
      let mejor = 1e9, acc = 0;
      for (let k = 0; k + 1 < pts.length; k++) {
        const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = largos[k];
        const u = Math.max(0, Math.min(L, ((tt.porton_en[0] - ax) * (bx - ax) + (tt.porton_en[1] - az) * (bz - az)) / (L || 1)));
        const dd = Math.hypot(ax + ((bx - ax) * u) / (L || 1) - tt.porton_en[0], az + ((bz - az) * u) / (L || 1) - tt.porton_en[1]);
        if (dd < mejor) { mejor = dd; porton = acc + u; }
        acc += L;
      }
    }
    const mw = (tt.porton_w ?? 2.3) / 2;
    porton = Math.max(mw + 0.15, Math.min(total - mw - 0.15, porton)) - mw;
  } else if (!tt.porton && !tt.tipo && total > 7 && azar(id + 'p') < 0.5) porton = 1.5 + azar(id + 'pp') * (total - 4.5);

  // Tramos de 2,5 m como mucho, para que el muro siga el suelo; el hueco del portón no se parte.
  { const w = tt.porton_w ?? (tt.porton ? 2.3 : 2.6), o: [number, number][] = [pts[0]]; let s = 0;
    for (let k = 0; k + 1 < pts.length; k++) { const L = largos[k], n = Math.max(1, Math.ceil(L / 2.5)); for (let i = 1; i < n; i++) { const t = (L * i) / n; if (porton < 0 || s + t < porton - 0.15 || s + t > porton + w + 0.15) o.push([pts[k][0] + ((pts[k + 1][0] - pts[k][0]) * t) / L, pts[k][1] + ((pts[k + 1][1] - pts[k][1]) * t) / L]); } if (L > 0.02) o.push(pts[k + 1]); s += L; }
    if (o.length < 2) return; pts = o; largos.splice(0, largos.length, ...pts.slice(1).map((p, k) => Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1]))); }
  // Inglete en cada quiebro y coronación suavizada: cuerpo y albardilla corridos, sin escalones ni piezas sueltas.
  const nor = largos.map((L, k): [number, number] => [(pts[k + 1][1] - pts[k][1]) / L, -(pts[k + 1][0] - pts[k][0]) / L]);
  const ing = pts.map((_, k): [number, number] => { const a = nor[Math.max(0, k - 1)], b = nor[Math.min(nor.length - 1, k)], x = a[0] + b[0], z = a[1] + b[1], l = Math.hypot(x, z); if (l < 0.6) return b; const c = Math.max(0.62, (x * b[0] + z * b[1]) / l); return [x / l / c, z / l / c]; });
  for (const [e, k] of [[0, 0], [1, pts.length - 1]]) {
    const v = vec[e]; if (!v) continue;
    const a = nor[e ? nor.length - 1 : 0], b = e ? [v[1], -v[0]] : [-v[1], v[0]], c = 1 + a[0] * b[0] + a[1] * b[1];
    ing[k] = [(a[0] + b[0]) / c, (a[1] + b[1]) / c];
  }
  let cima = pts.map((p) => suelo(...p) + alto); for (let v = 0; v < 2; v++) cima = cima.map((y, k) => (k && k + 1 < cima.length ? (cima[k - 1] + 2 * y + cima[k + 1]) / 4 : y));
  // Pretil que muere en el suelo: baja en los últimos metros hasta meterse en el firme.
  const ladea = pts.map(() => 0);
  if (tt.muere) { let s = 0; for (let k = pts.length - 1; k >= 0 && s < tt.muere; k--) { ladea[k] = Math.min(1, 2 * (1 - s / tt.muere)); cima[k] = suelo(...pts[k]) - 0.35 + ((alto + 0.35) * s) / tt.muere; s += largos[k - 1] ?? 0; } }
  if (tipo === 'cancela') { cancela(m, suelo, pts[0], pts[pts.length - 1], alto, tt.color ?? '#d9ae45', tt.marco ?? 1, tt.murete === 0, tt.reja_color); segs.push([...pts[0], ...pts[pts.length - 1]]); return; }

  if (tipo === 'balaustrada') { for (let k = 0; k + 1 < pts.length; k++) segs.push([...pts[k], ...pts[k + 1]]); balaustrada(m, suelo, pts[0], pts[pts.length - 1], tt.color ?? '#dccdb0'); return; }
  let acum = 0;
  for (let k = 0; k + 1 < pts.length; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[k + 1], L = largos[k];
    if (L < 1e-3) continue;
    const ux = (bx - ax) / L, uz = (bz - az) / L, nx = uz, nz = -ux, h = grueso / 2;
    const p0: [number, number] = [ax, az], p1: [number, number] = [bx, bz], N0 = ing[k], N1 = ing[k + 1];
    const g0 = suelo(...p0), g1 = suelo(...p1);
    const ya = cima[k], yb = cima[k + 1];
    const P = (p: [number, number], s: number, y: number): V3 => { const n = p === p0 ? N0 : p === p1 ? N1 : [nx, nz], x = p[0] + n[0] * s, z = p[1] + n[1] * s, l = p === p0 ? ladea[k] : p === p1 ? ladea[k + 1] : 0; return [x, l ? y + l * (suelo(x, z) - suelo(...p)) : y, z]; }; // donde muere, cada canto sigue su lado del suelo y se hunde a escuadra
    if (alto > 0.05) {
      m.marco = marco ? { ox: ax - ux * (acum % 40), oz: az - uz * (acum % 40), ux, uz, tipo: marco, L } : null; // el aparejo sigue de un tramo a otro; el cocido no guarda más de 81 m seguidos
      const bj = tt.bajo ?? -0.6, ba = Math.min(ya, g0 + bj), bb = Math.min(yb, g1 + bj), arriba = m.marco, abajo = tt.bajo && arriba ? { ...arriba, tipo: tt.bajo_m ?? 2 } : null, cBajo = tt.bajo_c ?? '#a08a68';
      for (const s of [h, -h]) {
        m.quad(P(p0, s, ba), P(p1, s, bb), P(p1, s, yb), P(p0, s, ya), cMuro, [nx * s, 0, nz * s]);
        if (abajo) { m.marco = abajo; m.quad(P(p0, s, g0 - 0.6), P(p1, s, g1 - 0.6), P(p1, s, bb), P(p0, s, ba), cBajo, [nx * s, 0, nz * s]); m.marco = arriba; }
      }
      // Testeros con el mismo aparejo que el muro.
      m.marco = marco ? { ox: ax, oz: az, ux: nx, uz: nz, tipo: marco, L: grueso } : null;
      if (k === 0) m.quad(P(p0, h, g0 - 0.6), P(p0, -h, g0 - 0.6), P(p0, -h, ya), P(p0, h, ya), cMuro, [-ux, 0, -uz]);
      if (k === pts.length - 2) m.quad(P(p1, -h, g1 - 0.6), P(p1, h, g1 - 0.6), P(p1, h, yb), P(p1, -h, yb), cMuro, [ux, 0, uz]);
      m.marco = null;
      if (remate === 'teja') {
        const v = h + 0.1, c = 0.22;
        m.con(MAT.teja, () => { for (const s of [1, -1]) m.quad(P(p0, s * v, ya - 0.06), P(p1, s * v, yb - 0.06), P(p1, 0, yb + c), P(p0, 0, ya + c), cPano, [nx * s, 1, nz * s]); });
        for (const [q, y, e] of [[p0, ya, -1], [p1, yb, 1]] as const) if (e < 0 ? k === 0 : k === pts.length - 2) m.tri(P(q, v, y - 0.06), P(q, -v, y - 0.06), P(q, 0, y + c), cRem, [ux * e, 0, uz * e]);
      } else if (remate === 'losa') {
        const v = h + 0.05;
        m.quad(P(p0, v, ya + 0.08), P(p0, -v, ya + 0.08), P(p1, -v, yb + 0.08), P(p1, v, yb + 0.08), cRem, [0, 1, 0]);
        for (const [q, y, e] of [[p0, ya, -1], [p1, yb, 1]] as const) if (e < 0 ? k === 0 : k === pts.length - 2) m.quad(P(q, v, y - 0.02), P(q, -v, y - 0.02), P(q, -v, y + 0.08), P(q, v, y + 0.08), cRem, [ux * e, 0, uz * e]);
        for (const s of [v, -v]) m.quad(P(p0, s, ya - 0.02), P(p1, s, yb - 0.02), P(p1, s, yb + 0.08), P(p0, s, ya + 0.08), cRem, [nx * Math.sign(s), 0, nz * Math.sign(s)]);
      } else if (remate === 'piedras') {
        // Hilada de lajas asentadas: cada una con su tono y casi a ras de la vecina, con las juntas cerradas.
        const nP = Math.max(1, Math.round(L / 0.55)), tono = new Color(), v = h + 0.03, c = 0.09;
        for (let i = 0; i < nP; i++) {
          const f0 = i / nP, f1 = (i + 1) / nP, hh = c + azar(id + k + 'r' + i) * 0.005, en = (f: number, s: number, dy: number): V3 => { const A = P(p0, s, ya + dy), B = P(p1, s, yb + dy); return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f]; };
          tono.copy(cRem).offsetHSL(0, 0, (azar(id + k + 'q' + i) - 0.5) * 0.06);
          m.con(MAT.piedra, () => {
            m.quad(en(f0, v, hh), en(f0, -v, hh), en(f1, -v, hh), en(f1, v, hh), tono, [0, 1, 0]);
            for (const s of [v, -v]) m.quad(en(f0, s, -0.02), en(f1, s, -0.02), en(f1, s, hh), en(f0, s, hh), tono, [nx * Math.sign(s), 0, nz * Math.sign(s)]);
            for (const [f, e] of [[f0, -1], [f1, 1]]) m.quad(en(f, v, c - 0.01), en(f, -v, c - 0.01), en(f, -v, hh), en(f, v, hh), tono, [ux * e, 0, uz * e]);
            for (const [f, e, si] of [[f0, -1, i === 0 && k === 0], [f1, 1, i === nP - 1 && k === pts.length - 2]] as [number, number, boolean][]) if (si) m.quad(en(f, v, -0.02), en(f, -v, -0.02), en(f, -v, hh), en(f, v, hh), tono, [ux * e, 0, uz * e]);
          });
        }
      }
    }
    if (reja) {
      const base0 = ya + (remate === 'losa' ? 0.08 : 0), base1 = yb + (remate === 'losa' ? 0.08 : 0), H = reja.h;
      const nPost = Math.max(1, Math.ceil(L / (reja.malla ? 2.5 : 2)));
      for (let i = 0; i <= nPost; i++) {
        if (i === 0 && k > 0) continue;
        const f = i / nPost, x = ax + ux * L * f, z = az + uz * L * f, y = base0 + (base1 - base0) * f;
        prisma(m, x, z, ux, uz, reja.tablas ? 0.09 : 0.05, reja.tablas ? 0.09 : 0.05, y - (reja.malla ? 0.2 : 0), y + H + (reja.malla ? 0.2 : 0), reja.color);
      }
      // Los largueros siguen la pendiente del murete, no quedan horizontales en el aire.
      const largo = (dy: number, g: number, alt: number, c: string) => larguero(m, [ax, az], [bx, bz], base0, base1, g, dy, dy + alt, c);
      if (reja.tablas) {
        for (const hh of [0.12, 0.42, 0.72]) largo(hh, 0.03, 0.2, reja.color);
      } else if (reja.malla) {
        // Con postes de madera la malla va tensada con alambres, sin tubo arriba.
        if (tt.reja_color) for (let hh = 0.1; hh < H + 0.12; hh += 0.18) largo(hh, 0.012, 0.012, '#9ea5a9');
        else largo(H + 0.15, 0.05, 0.05, GRIS);
        if (tt.opaca) largo(0.05, 0.02, H + 0.05, '#2f5a3c');
        else if (!tt.reja_color) for (const hh of [0.35, 0.75, 1.15]) if (hh < H) largo(hh, 0.015, 0.015, '#9ea5a9');
      } else {
        largo(H - 0.05, 0.05, 0.05, reja.color);
        largo(0.08, 0.03, 0.03, reja.color);
        const nb = Math.max(1, Math.round(L / reja.paso));
        for (let i = 1; i < nb; i++) {
          const f = i / nb;
          prisma(m, ax + ux * L * f, az + uz * L * f, ux, uz, 0.018, 0.018, base0 + (base1 - base0) * f, base0 + (base1 - base0) * f + H, reja.color);
        }
      }
    }
    if (tt.seto) { const b = tt.seto === 2 ? -0.22 : 0.35; seto(m, [ax, az], [bx, bz], ya + b, yb + b, tt.seto === 2 ? 0.6 : 0.4, id + k, 0.6, false); }
    if (porton >= acum && porton < acum + L - Math.min(1.4, tt.porton_w ?? 1.4) && alto > 1.5) {
      const s0 = Math.max(0.1, porton - acum), w = Math.min(tt.porton_w ?? (tt.porton ? 2.3 : 2.6), L - s0 - 0.1);
      if (w > (tt.porton_w ? 0.6 : 1.6)) {
        const q0: [number, number] = [ax + ux * s0, az + uz * s0], q1: [number, number] = [ax + ux * (s0 + w), az + uz * (s0 + w)];
        const gq = Math.max(suelo(...q0), suelo(...q1)) + 0.15, hp = Math.min(alto - 0.42, tt.porton_h ?? (tt.porton === 'arco' ? 2.6 : 2.3));
        const qm: [number, number] = [(q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2];
        for (const s of [h + 0.03, -h - 0.03]) {
          const sg = Math.sign(s), N: V3 = [nx * sg, 0, nz * sg];
          if (tt.porton === 'arco') {
            const r = w / 2, yr = gq + hp - r;
            m.quad(P(q0, s, gq), P(q1, s, gq), P(q1, s, yr), P(q0, s, yr), pc, N);
            for (let i = 0; i < 8; i++) {
              const a0 = (Math.PI * i) / 8, a1 = (Math.PI * (i + 1)) / 8;
              const A0: [number, number] = [qm[0] + ux * r * Math.cos(a0), qm[1] + uz * r * Math.cos(a0)], A1: [number, number] = [qm[0] + ux * r * Math.cos(a1), qm[1] + uz * r * Math.cos(a1)];
              m.quad(P(qm, s, yr), P(A0, s, yr + r * Math.sin(a0)), P(A1, s, yr + r * Math.sin(a1)), P(qm, s, yr), pc, N);
              const B0: [number, number] = [qm[0] + ux * (r + 0.3) * Math.cos(a0), qm[1] + uz * (r + 0.3) * Math.cos(a0)], B1: [number, number] = [qm[0] + ux * (r + 0.3) * Math.cos(a1), qm[1] + uz * (r + 0.3) * Math.cos(a1)];
              m.quad(P(A0, s * 1.01, yr + r * Math.sin(a0)), P(B0, s * 1.01, yr + (r + 0.3) * Math.sin(a0)), P(B1, s * 1.01, yr + (r + 0.3) * Math.sin(a1)), P(A1, s * 1.01, yr + r * Math.sin(a1)), '#d4c29c', N);
            }
          } else {
            m.quad(P(q0, s, gq), P(q1, s, gq), P(q1, s, gq + hp), P(q0, s, gq + hp), pc, N);
            const oscuro = tt.porton === 'gris' ? '#6d7275' : tt.porton === 'verde' ? '#2f5a33' : tt.porton === 'azul' ? '#24568f' : tt.porton === 'blanco' ? '#b9b7b0' : '#4a3424';
            if (w > 1.3) m.quad(P([qm[0] - ux * 0.03, qm[1] - uz * 0.03], s * 1.02, gq), P([qm[0] + ux * 0.03, qm[1] + uz * 0.03], s * 1.02, gq),
              P([qm[0] + ux * 0.03, qm[1] + uz * 0.03], s * 1.02, gq + hp), P([qm[0] - ux * 0.03, qm[1] - uz * 0.03], s * 1.02, gq + hp), oscuro, N);
            if (tt.porton === 'gris' || tt.porton === 'verde' || tt.porton === 'azul' || tt.porton === 'madera') for (let i = 1; i < (tt.porton === 'verde' || tt.porton === 'madera' ? 16 : 8); i++) {
              const nn = tt.porton === 'verde' || tt.porton === 'madera' ? 16 : 8;
              const f = i / nn, c: [number, number] = [q0[0] + (q1[0] - q0[0]) * f, q0[1] + (q1[1] - q0[1]) * f];
              m.quad(P([c[0] - ux * 0.015, c[1] - uz * 0.015], s * 1.015, gq), P([c[0] + ux * 0.015, c[1] + uz * 0.015], s * 1.015, gq),
                P([c[0] + ux * 0.015, c[1] + uz * 0.015], s * 1.015, gq + hp), P([c[0] - ux * 0.015, c[1] - uz * 0.015], s * 1.015, gq + hp), oscuro, N);
            }
            // Marco, umbral, bisagras y tirador en relieve: la hoja no es un rectángulo pintado.
            const en = (a: number, b: number, y0: number, y1: number, f0: number, f1: number, c: string | Color) => prisma(m, q0[0] + ux * ((a + b) / 2) + nx * sg * ((f0 + f1) / 2), q0[1] + uz * ((a + b) / 2) + nz * sg * ((f0 + f1) / 2), ux, uz, b - a, f1 - f0, gq + y0, gq + y1, c);
            const f0 = Math.abs(s), marcoC = tt.porton === 'madera' ? '#5d4633' : tt.porton === 'blanco' ? '#e3e1da' : oscuro, doble = w > 1.3;
            en(-0.07, 0, 0, hp + 0.07, f0 - 0.04, f0 + 0.05, marcoC); en(w, w + 0.07, 0, hp + 0.07, f0 - 0.04, f0 + 0.05, marcoC); en(0, w, hp, hp + 0.07, f0 - 0.04, f0 + 0.05, marcoC);
            m.con(MAT.hormigon, () => en(-0.07, w + 0.07, -0.4, 0, f0 - 0.04, f0 + 0.1, '#a49a8a'));
            m.con(MAT.metal, () => {
              for (const y of [0.25, hp * 0.5, hp - 0.3]) for (const x of doble ? [0.015, w - 0.015] : [0.015]) en(x - 0.018, x + 0.018, y, y + 0.12, f0, f0 + 0.045, '#4b4a48');
              const x = doble ? w / 2 + 0.09 : w - 0.1; en(x - 0.02, x + 0.02, 0.94, 1.14, f0, f0 + 0.015, '#6d6a64'); en(x - 0.055, x + 0.055, 1.07, 1.09, f0 + 0.035, f0 + 0.055, '#8f8c86'); en(x - 0.008, x + 0.008, 1.07, 1.09, f0, f0 + 0.05, '#8f8c86');
            });
            // Puerta blanca de chapa: dos cuarterones hundidos con su moldura.
            if (tt.porton === 'blanco') for (const [a, b] of doble ? [[0, w / 2], [w / 2, w]] : [[0, w]]) for (const [y0, y1] of [[0.14, 0.86], [1.2, hp - 0.14]]) if (y1 - y0 > 0.2) {
              const l = a + 0.12, r = b - 0.12, C = '#cfcdc6'; en(l, r, y0, y0 + 0.025, f0, f0 + 0.014, C); en(l, r, y1 - 0.025, y1, f0, f0 + 0.014, C); en(l, l + 0.025, y0, y1, f0, f0 + 0.014, C); en(r - 0.025, r, y0, y1, f0, f0 + 0.014, C);
            }
          }
        }
      }
    }
    acum += L;
    for (const s of [h, -h]) segs.push([ax + nx * s, az + nz * s, bx + nx * s, bz + nz * s]);
  }
}

/** Cancela de dos hojas de forja, ciega abajo, entre dos pilares de obra. */
function cancela(m: Malla, suelo: (x: number, z: number) => number, a: [number, number], b: [number, number], alto: number, color: string, marco: number, fina = false, hierro = '#1b1c1e') {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, una = L < 2.2, w = fina ? 0.08 : una ? 0.28 : 0.42, ciego = una ? 0.04 : fina ? 0.2 : 0.4, at = (s: number): [number, number] => [a[0] + ux * s, a[1] + uz * s], g = (s: number) => suelo(...at(s));
  for (const s of [w / 2, L - w / 2]) { const [x, z] = at(s), y = g(s); m.marco = { ox: x, oz: z, ux, uz, tipo: marco, L: w }; prisma(m, x, z, ux, uz, w, w, y - 0.5, y + alto, color); m.marco = null; if (!fina) m.con(MAT.hormigon, () => prisma(m, x, z, ux, uz, w + 0.08, w + 0.08, y + alto, y + alto + 0.06, '#cfc7b4')); }
  m.con(MAT.metal, () => {
    const y0 = Math.max(g(w), g(L - w)) + 0.16, H = alto - 0.15, C = fina ? color : hierro, tramo = (s0: number, s1: number, h0: number, h1: number, e: number) => { const [x, z] = at((s0 + s1) / 2); prisma(m, x, z, ux, uz, s1 - s0, e, y0 + h0, y0 + h1, C); };
    for (const [s0, s1] of una ? [[w + 0.02, L - w - 0.02]] : [[w + 0.02, L / 2 - 0.01], [L / 2 + 0.01, L - w - 0.02]]) {
      tramo(s0, s1, 0, H * ciego, 0.03); for (const h of [H * ciego, H * 0.86]) tramo(s0, s1, h, h + 0.04, 0.045); for (const s of [s0, s1 - 0.05]) tramo(s, s + 0.05, 0, H, 0.05);
      const n = Math.round((s1 - s0) / 0.13); for (let i = 1; i < n; i++) { const s = s0 + ((s1 - s0) * i) / n; tramo(s - 0.009, s + 0.009, H * ciego, H + 0.06, 0.018); }
    }
  });
}
/** Pieza torneada: perfil [altura, radio] de abajo arriba. */
function torno(m: Malla, x: number, z: number, y: number, perfil: [number, number][], c: string, n = 8) {
  for (let i = 0; i + 1 < perfil.length; i++) for (let k = 0; k < n; k++) {
    const [h0, r0] = perfil[i], [h1, r1] = perfil[i + 1], a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2, P = (r: number, a: number, h: number): V3 => [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r], q = (a0 + a1) / 2;
    m.quad(P(r0, a0, h0), P(r0, a1, h0), P(r1, a1, h1), P(r1, a0, h1), c, [Math.cos(q), (r0 - r1) / (h1 - h0 || 1), Math.sin(q)]);
  }
}
/** Balaustrada de piedra artificial: zócalo de bloque, balaustres torneados, pasamanos y pilares con bola. */
function balaustrada(m: Malla, suelo: (x: number, z: number) => number, a: [number, number], b: [number, number], color: string) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, at = (s: number): [number, number] => [a[0] + ux * s, a[1] + uz * s], ALTOS = [0.14, L / 2, L - 0.14].map((s) => suelo(...at(s))), y = Math.max(...ALTOS), pie = Math.min(...ALTOS) - 0.4;
  const tramo = (s: number, l: number, e: number, y0: number, y1: number) => { const [x, z] = at(s); prisma(m, x, z, ux, uz, l, e, y0, y1, color); };
  m.marco = { ox: a[0], oz: a[1], ux, uz, tipo: 1, L }; tramo(L / 2, L, 0.2, pie, y + 0.45); for (const s of [0.14, L - 0.14]) tramo(s, 0.3, 0.3, pie, y + 1.25); m.marco = null;
  m.con(MAT.piedra, () => {
    tramo(L / 2, L - 0.5, 0.24, y + 0.95, y + 1.05);
    const n = Math.round((L - 0.6) / 0.24); for (let i = 0; i < n; i++) { const [x, z] = at(0.3 + ((L - 0.6) * (i + 0.5)) / n); torno(m, x, z, y + 0.45, [[0, 0.06], [0.06, 0.06], [0.1, 0.035], [0.2, 0.075], [0.36, 0.035], [0.44, 0.06], [0.5, 0.06]], color); }
    for (const s of [0.14, L - 0.14]) { tramo(s, 0.38, 0.38, y + 1.25, y + 1.31); const [x, z] = at(s); torno(m, x, z, y + 1.31, [[0, 0.05], [0.04, 0.1], [0.13, 0.14], [0.22, 0.1], [0.27, 0]], color); }
  });
}
/** Seto que asoma por encima de un murete con verja: cara ondulada y hojas sueltas. */
function seto(m: Malla, a: [number, number], b: [number, number], ya: number, yb: number, h: number, id: string, g = 1, suelta = true) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = uz, nz = -ux, n = Math.max(2, Math.round(L / 0.3));
  const R = (x: number, z: number, q: number) => 0.24 + 0.1 * azar(Math.round(x * 5) * 3.3 + Math.round(z * 5) * 7.1 + q), v = (i: number, j: number, lado: number): V3 => { const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, r = R(x, z, j + lado * 9) * [0.75, 1.1, 0.8, 0.1][j] * g; return [x + nx * r * lado, ya + (yb - ya) * t + h * [0, 0.45, 0.9, 1.05][j] + (j ? (R(x, z, 40 + j) - 0.29) * 0.3 : 0), z + nz * r * lado]; };
  m.con(MAT.hierba, () => { for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) for (const l of [-1, 1]) m.quad(v(i, j, l), v(i + 1, j, l), v(i + 1, j + 1, l), v(i, j + 1, l), matiz(suelta ? '#3e4c2a' : '#4d5a2f', azar(id + i + ',' + j + l), 0.05), [nx * l, j === 2 ? 1.4 : 0.2, nz * l]); });
  // Las dos puntas, cerradas.
  m.con(MAT.hierba, () => { for (const [i, s] of [[0, -1], [n, 1]]) for (let j = 0; j < 3; j++) m.quad(v(i, j, -1), v(i, j, 1), v(i, j + 1, 1), v(i, j + 1, -1), matiz(suelta ? '#3e4c2a' : '#4d5a2f', azar(id + i + j), 0.05), [ux * s, 0.1, uz * s]); });
  if (!suelta) return; // seto bajo: la hoja la ponen las matas (puestos.ts); esto es el corazón en sombra
  m.con(MAT.hoja, () => { for (let i = 0; i < L * 90; i++) { const q = azar(id + 'a' + i), w = azar(id + 'b' + i), l = azar(id + 'c' + i) < 0.5 ? -1 : 1, e = 0.05 + azar(id + 'd' + i) * 0.04, x = a[0] + (b[0] - a[0]) * q + nx * l * 0.3 * g, z = a[1] + (b[1] - a[1]) * q + nz * l * 0.3 * g, y = ya + (yb - ya) * q + w * h, t = azar(id + 'e' + i) * 2 - 1; m.tri([x - ux * e, y - e * t, z - uz * e], [x + ux * e, y + e * t, z + uz * e], [x + nx * l * 0.03, y + e * 1.3, z + nz * l * 0.03], matiz('#4a5a30', azar(id + 'f' + i), 0.12), [nx * l, 0.4, nz * l]); } });
}

const URBANAS = new Set(['residential', 'living_street', 'unclassified', 'tertiary', 'pedestrian', 'service']);
function contencion(d: Datos, suelo: (x: number, z: number) => number, m: Malla, segmentos: [number, number, number, number][]) {
  const plantas = d.edificios.map((e) => ({ p: e.p, b: caja(e.p) }));
  const centros = plantas.map((q) => [(q.b.x0 + q.b.x1) / 2, (q.b.z0 + q.b.z1) / 2]);
  const C = 10, celda = (x: number, z: number) => Math.floor(x / C) * 100003 + Math.floor(z / C);
  const indice = <T,>(items: T[], caja_: (t: T) => [number, number, number, number]) => {
    const r = new Map<number, T[]>();
    for (const it of items) {
      const [x0, z0, x1, z1] = caja_(it);
      for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) for (let j = Math.floor(z0 / C); j <= Math.floor(z1 / C); j++) {
        const k = i * 100003 + j, l = r.get(k);
        if (l) l.push(it); else r.set(k, [it]);
      }
    }
    return r;
  };
  const iPlantas = indice(plantas, (q) => [q.b.x0 - 0.6, q.b.z0 - 0.6, q.b.x1 + 0.6, q.b.z1 + 0.6]);
  const enCasa = (x: number, z: number) => (iPlantas.get(celda(x, z)) ?? []).some((q) => x >= q.b.x0 - 0.6 && x <= q.b.x1 + 0.6 && z >= q.b.z0 - 0.6 && z <= q.b.z1 + 0.6 && dentro(x, z, q.p));
  const quitado = (x: number, z: number) => (d.sinContencion ?? []).some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);
  const C35 = new Map<number, number[][]>();
  for (const c of centros) { const k = Math.floor(c[0] / 35) * 100003 + Math.floor(c[1] / 35), l = C35.get(k); if (l) l.push(c); else C35.set(k, [c]); }
  const cerca = (x: number, z: number) => {
    if (quitado(x, z)) return false;
    const i = Math.floor(x / 35), j = Math.floor(z / 35);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++)
      if ((C35.get(a * 100003 + b) ?? []).some(([cx, cz]) => Math.abs(cx - x) < 35 && Math.abs(cz - z) < 35)) return true;
    return false;
  };
  const tap: [number, number, number, number][] = [];
  for (const t of d.tapias ?? []) for (let k = 0; k + 3 < t.length; k += 2) tap.push([t[k], t[k + 1], t[k + 2], t[k + 3]]);
  const iTap = indice(tap, ([ax, az, bx, bz]) => [Math.min(ax, bx) - 1.5, Math.min(az, bz) - 1.5, Math.max(ax, bx) + 1.5, Math.max(az, bz) + 1.5]);
  const junto = (x: number, z: number) => (iTap.get(celda(x, z)) ?? []).some(([ax, az, bx, bz]) => {
    const l2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1, u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2));
    return Math.hypot(ax + (bx - ax) * u - x, az + (bz - az) * u - z) < 1.5;
  });
  const cMuro = new Color(), cRem = new Color();
  for (const [ci, c] of d.calles.entries()) {
    if (!URBANAS.has(c.tipo)) continue;
    for (let k = 0; k + 3 < c.p.length; k += 3) {
      const ax = c.p[k], az = c.p[k + 2], bx = c.p[k + 3], bz = c.p[k + 5], L = Math.hypot(bx - ax, bz - az);
      if (L < 1) continue;
      const ux = (bx - ax) / L, uz = (bz - az) / L, n = Math.max(1, Math.round(L / 2));
      for (const sg of [1, -1]) {
        const nx = uz * sg, nz = -ux * sg, borde = c.ancho / 2 + 0.3;
        const perfil = Array.from({ length: n + 1 }, (_, i) => {
          const sx = ax + (ux * L * i) / n, sz = az + (uz * L * i) / n, ex = sx + nx * borde, ez = sz + nz * borde, base = suelo(ex, ez);
          let top = base, malo = enCasa(ex, ez) || junto(ex, ez) || !cerca(ex, ez);
          for (let o = 0.5; o <= 6 && !malo; o += 0.5) {
            const px = ex + nx * o, pz = ez + nz * o;
            if (enCasa(px, pz)) malo = true;
            top = Math.max(top, suelo(px, pz));
          }
          return { ex, ez, base, top, ok: !malo && top - base > 0.95 };
        });
        // Un muro de contención de menos de 6 m seguidos es ruido del relieve, no un muro: quedaba como un bloque suelto.
        for (let i = 0; i <= n; ) { let j = i; while (j <= n && perfil[j].ok) j++; if (j > i && (i > 0 || L > 6) && (j <= n || L > 6) && (j - i - 1) * (L / n) < 6) for (let q = i; q < j; q++) perfil[q].ok = false; i = Math.max(j, i + 1); }
        const id = `${ci}:${k}:${sg}`, horm = azar(id + 'h') < 0.2;
        matiz(horm ? '#b4ada2' : '#9c8668', azar(id), 0.06, cMuro);
        matiz(horm ? '#c4beb4' : '#b2a084', azar(id + 'r'), 0.05, cRem);
        for (let i = 0; i < n; i++) {
          const a = perfil[i], b = perfil[i + 1];
          if (!a.ok || !b.ok) continue;
          const ya = a.top + 0.15, yb = b.top + 0.15, G = 0.5;
          const A = (y: number, o = 0): V3 => [a.ex + nx * o, y, a.ez + nz * o], B = (y: number, o = 0): V3 => [b.ex + nx * o, y, b.ez + nz * o];
          m.marco = { ox: perfil[0].ex, oz: perfil[0].ez, ux, uz, tipo: horm ? 3 : 2, L: 2 };
          m.quad(B(b.base - 0.4), A(a.base - 0.4), A(ya), B(yb), cMuro, [-nx, 0, -nz]);
          m.marco = null;
          m.quad(A(ya), A(ya, G), B(yb, G), B(yb), cRem, [0, 1, 0]);
          m.quad(A(Math.min(a.base, ya - 1)), B(Math.min(b.base, yb - 1)), B(yb, G), A(ya, G), cMuro, [nx, 0, nz]);
          m.quad(B(yb - 0.12, -0.06), A(ya - 0.12, -0.06), A(ya, -0.06), B(yb, -0.06), cRem, [-nx, 0, -nz]);
          if (!perfil[i - 1]?.ok) m.quad(A(a.base - 0.4), A(a.base - 0.4, G), A(ya, G), A(ya), cMuro, [-ux, 0, -uz]);
          if (!perfil[i + 2]?.ok) m.quad(B(b.base - 0.4, G), B(b.base - 0.4), B(yb), B(yb, G), cMuro, [ux, 0, uz]);
          if (Math.min(a.top - a.base, b.top - b.base) > 1.4 && azar(id + 'v') < 0.6) {
            const pc = (P: (y: number, o?: number) => V3, y: number) => {
              const [x, , z] = P(0, 0.25);
              m.quad([x - 0.03, y, z], [x + 0.03, y, z], [x + 0.03, y + 1.3, z], [x - 0.03, y + 1.3, z], '#8d9296', [-nx, 0, -nz]);
              m.quad([x, y, z - 0.03], [x, y, z + 0.03], [x, y + 1.3, z + 0.03], [x, y + 1.3, z - 0.03], '#8d9296', [-ux, 0, -uz]);
            };
            pc(A, ya);
            m.quad(B(yb + 1.24, 0.25), A(ya + 1.24, 0.25), A(ya + 1.3, 0.25), B(yb + 1.3, 0.25), '#8d9296', [-nx, 0, -nz]);
            for (const h of [0.15, 0.55, 0.9]) m.quad(B(yb + h, 0.25), A(ya + h, 0.25), A(ya + h + 0.025, 0.25), B(yb + h + 0.025, 0.25), '#9aa1a6', [-nx, 0, -nz]);
          }
          segmentos.push([a.ex, a.ez, b.ex, b.ez]);
        }
      }
    }
  }
}
