import { Color, SRGBColorSpace } from 'three';
import { ANILLO, SALTO_ENTORNO, alturaEntorno, azar, caja, cota, dentro, type Datos, type Rejilla, type Zona } from '../datos';
import { Malla, MAT, matiz, type V3 } from './malla';

const SUELO: Record<string, string> = {
  tierra: '#b59a72',
  cultivo: '#cdb27a',
  matorral: '#9a9466',
  bosque: '#5e7442',
  verde: '#7c9550',
  deporte: '#a7a091',
  piscina: '#d8d0bf',
  cesped: '#7f9e4f',
  agua: '#5a9ab6',
  roca: '#cfc4b0',
  cementerio: '#ab9f8a',
  plaza: '#c9b796',
  aparcamiento: '#a49d91',
  corral: '#a89070',
};
const ARRIBA: V3 = [0, 1, 0];

type ZonaIdx = { z: Zona; t: string; b: ReturnType<typeof caja>; area: number };

function indiceZonas(zonas: Zona[]): ZonaIdx[] {
  const piscinas = zonas.filter((z) => z.tipo === 'piscina').map((z) => caja(z.p));
  const cesped = (z: Zona) => z.tipo === 'deporte' && piscinas.some((b) => dentro((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, z.p));
  return zonas
    .filter((z) => z.tipo !== 'residencial' && SUELO[z.tipo])
    .map((z) => {
      const b = caja(z.p);
      return { z, t: cesped(z) ? 'cesped' : z.tipo, b, area: (b.x1 - b.x0) * (b.z1 - b.z0) };
    })
    .sort((a, b) => a.area - b.area);
}

function zonaEn(idx: ZonaIdx[], x: number, z: number): ZonaIdx | null {
  for (const q of idx) {
    if (x < q.b.x0 || x > q.b.x1 || z < q.b.z0 || z > q.b.z1) continue;
    if (!dentro(x, z, q.z.p)) continue;
    if (q.z.huecos?.some((h) => dentro(x, z, h))) continue;
    return q;
  }
  return null;
}

function pendiente(a: V3, b: V3, c: V3) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  return 1 - Math.abs(ny) / Math.hypot(nx, ny, nz);
}

const ROCA = new Color('#a8957a');
const tmp = new Color();

export function mallaCasco(d: Datos): Malla {
  const r = d.casco, m = new Malla(), idx = indiceZonas(d.zonas);
  m.mat = MAT.tierra;
  const v = (i: number, j: number): V3 => [r.x0 + i * r.paso, cota(r, i, j), r.z0 + j * r.paso];
  const oc = d.colorCasco, foto = new Color(), hsl = { h: 0, s: 0, l: 0 };
  const color = (a: V3, b: V3, c: V3, ks: number[]) => {
    const cx = (a[0] + b[0] + c[0]) / 3, cz = (a[2] + b[2] + c[2]) / 3;
    const q = zonaEn(idx, cx, cz);
    const t = q ? (q.t === 'cultivo' ? azar(q.z.p[0] + q.z.p[1]) : azar(Math.round(cx) * 7 + Math.round(cz))) : azar(Math.round(cx) * 13 + Math.round(cz));
    const out = matiz(SUELO[q?.t ?? 'tierra'], t, q?.t === 'cultivo' ? 0.1 : 0.05, tmp);
    if (q?.t === 'cultivo') out.lerp(matiz(SUELO.cultivo, azar(cx * 31 + cz), 0.04), 0.3);
    if (oc) {
      let rr = 0, gg = 0, bb = 0;
      for (const k of ks) { rr += oc[k * 3]; gg += oc[k * 3 + 1]; bb += oc[k * 3 + 2]; }
      foto.setRGB(rr / ks.length / 255, gg / ks.length / 255, bb / ks.length / 255, SRGBColorSpace);
      foto.getHSL(hsl);
      foto.setHSL(hsl.h, Math.min(1, hsl.s * 1.35), hsl.l * 0.97);
      if (q?.t === 'cultivo') {
        const e = azar(q.z.p[0] * 3 + q.z.p[1] * 7);
        const tono = e < 0.6 ? '#7f9448' : e < 0.85 ? '#98a457' : '#9a7a58';
        out.set(tono).multiplyScalar(Math.min(1.25, Math.max(0.8, hsl.l / 0.55))).lerp(foto, 0.25);
      } else out.lerp(foto, q?.t === 'piscina' || q?.t === 'deporte' ? 0.3 : 0.8);
    }
    const s = pendiente(a, b, c);
    if (s > 0.08 && q?.t !== 'piscina') out.lerp(ROCA, Math.min(oc ? 0.3 : 0.55, (s - 0.08) * 2.2));
    return out;
  };
  for (let j = 0; j < r.nz - 1; j++) {
    for (let i = 0; i < r.nx - 1; i++) {
      const a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), e = v(i + 1, j + 1);
      const k = (ii: number, jj: number) => jj * r.nx + ii;
      m.tri(a, b, c, color(a, b, c, [k(i, j), k(i + 1, j), k(i, j + 1)]), ARRIBA);
      m.tri(b, e, c, color(b, e, c, [k(i + 1, j), k(i + 1, j + 1), k(i, j + 1)]), ARRIBA);
    }
  }
  // Anillo de enlace con el terreno lejano: baja o sube poco a poco hasta él, sin corte en el borde.
  const borde: { i: number; j: number; n: [number, number][] }[] = [];
  for (let i = 0; i < r.nx - 1; i++) borde.push({ i, j: 0, n: i ? [[0, -1]] : [[-1, 0], [-1, -1], [0, -1]] });
  for (let j = 0; j < r.nz - 1; j++) borde.push({ i: r.nx - 1, j, n: j ? [[1, 0]] : [[0, -1], [1, -1], [1, 0]] });
  for (let i = r.nx - 1; i > 0; i--) borde.push({ i, j: r.nz - 1, n: i < r.nx - 1 ? [[0, 1]] : [[1, 0], [1, 1], [0, 1]] });
  for (let j = r.nz - 1; j > 0; j--) borde.push({ i: 0, j, n: j < r.nz - 1 ? [[-1, 0]] : [[0, 1], [-1, 1], [-1, 0]] });
  const radios = borde.flatMap(({ i, j, n }) => n.map((e) => ({ p: v(i, j), k: j * r.nx + i, e }))), campo = colorCampo(), aqui = new Color();
  for (let q = 0; q < radios.length; q++) {
    const A = radios[q], B = radios[(q + 1) % radios.length], en = (R: typeof A, o: number): V3 => { const x = R.p[0] + R.e[0] * o, z = R.p[2] + R.e[1] * o; return o ? [x, alturaEntorno(d, x, z) ?? R.p[1], z] : R.p; };
    const col = (a: V3, b: V3, c: V3, f: number) => { aqui.copy(color(A.p, B.p, B.p, [A.k, B.k])); return aqui.lerp(campo(a, b, c), 1 - f); };
    for (let o = 0; o + 1 < ANILLO.length; o++) {
      const a = en(A, ANILLO[o][0]), b = en(B, ANILLO[o][0]), a1 = en(A, ANILLO[o + 1][0]), b1 = en(B, ANILLO[o + 1][0]), f = (ANILLO[o][1] + ANILLO[o + 1][1]) / 2;
      if (Math.hypot(a[0] - b[0], a[2] - b[2]) > 0.01) m.tri(a, b, b1, col(a, b, b1, f), ARRIBA);
      m.tri(a, b1, a1, col(a, b1, a1, f), ARRIBA);
    }
    const a = en(A, ANILLO[ANILLO.length - 1][0]), b = en(B, ANILLO[ANILLO.length - 1][0]); // faldón fino: tapa la junta con la malla lejana, que es más basta
    m.quad(a, b, [b[0], b[1] - 1, b[2]], [a[0], a[1] - 1, a[2]], campo(a, b, b), [A.e[0] + B.e[0], 0, A.e[1] + B.e[1]]);
  }
  return m;
}

/** Color de los campos de fuera del casco: por parcelas, y de monte en las cuestas. */
function colorCampo() {
  const CAMPOS = ['#cfb47c', '#c4a873', '#d6bf8d', '#b9a070', '#c8b486', '#a99a6c'], MONTE = new Color('#7f7d56'), sale = new Color();
  return (a: V3, b: V3, e: V3) => {
    const x = (a[0] + b[0] + e[0]) / 3, z = (a[2] + b[2] + e[2]) / 3;
    const parcela = azar(Math.floor(x / 210) * 977 + Math.floor(z / 190));
    const out = matiz(CAMPOS[Math.floor(parcela * CAMPOS.length)], azar(x * 3 + z), 0.04, sale);
    const p = pendiente(a, b, e);
    if (p > 0.05) out.lerp(MONTE, Math.min(0.85, (p - 0.05) * 5));
    return out;
  };
}

export function mallaEntorno(d: Datos): Malla {
  const r: Rejilla = d.entorno, c = d.casco, s = SALTO_ENTORNO, m = new Malla(), color = colorCampo(), F = ANILLO[ANILLO.length - 1][0];
  m.mat = MAT.tierra;
  const x0 = c.x0 - F, x1 = c.x0 + (c.nx - 1) * c.paso + F, z0 = c.z0 - F, z1 = c.z0 + (c.nz - 1) * c.paso + F;
  const v = (i: number, j: number): V3 => [r.x0 + i * r.paso, cota(r, i, j), r.z0 + j * r.paso];
  // Lo que cae dentro del casco o de su anillo ya lo pinta mallaCasco: los triángulos del borde se cortan justo en él.
  const LADOS = [(p: V3) => p[0] - x0, (p: V3) => x1 - p[0], (p: V3) => p[2] - z0, (p: V3) => z1 - p[2]];
  const pon = (t: V3[]) => {
    if (LADOS.some((f) => t.every((p) => f(p) <= 0))) { m.tri(t[0], t[1], t[2], color(t[0], t[1], t[2]), ARRIBA); return; }
    let resto = t; const col = color(t[0], t[1], t[2]).clone();
    for (const f of LADOS) {
      const den: V3[] = [], fuera: V3[] = [];
      resto.forEach((a, i) => { const b = resto[(i + 1) % resto.length], fa = f(a), fb = f(b); (fa >= 0 ? den : fuera).push(a); if ((fa > 0 && fb < 0) || (fa < 0 && fb > 0)) { const k = fa / (fa - fb), q: V3 = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; den.push(q); fuera.push(q); } });
      for (let k = 1; k + 1 < fuera.length; k++) m.tri(fuera[0], fuera[k], fuera[k + 1], col, ARRIBA);
      if (den.length < 3) return; resto = den;
    }
  };
  const ni = Math.floor((r.nx - 1) / s), nj = Math.floor((r.nz - 1) / s);
  for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) {
    const a = v(i * s, j * s), b = v((i + 1) * s, j * s), e = v(i * s, (j + 1) * s), f = v((i + 1) * s, (j + 1) * s);
    pon([a, b, e]); pon([b, f, e]);
  }
  return m;
}
