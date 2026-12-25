// Construye el pueblo entero fuera del navegador (scripts/cocer.mjs) y lo guarda en trozos compactos.
import type { BufferGeometry } from 'three';
import { alturaSuelo, azar, suelosExtra, type Datos } from '../datos';
import { mallaCalles } from './calles';
import { mallaEdificios } from './edificios';
import { mallaMobiliario } from './mobiliario';
import { mallaRio } from './rio';
import { mallaCementerio } from './cementerio';
import { mallaPuentes, registrarPuentes } from './puentes';
import { mallaTapias } from './tapias';
import { mallaCobertizos } from './cobertizos';
import { mallaCasco, mallaEntorno } from './terreno';
import { mallaUrbano } from './urbano';
import { enRampa, recorta, registrarRampas } from './rampas';
import { puestos } from './puestos';
import type { Malla } from './malla';
import { comprime, type Tramo } from './codec';
import { LUGARES } from '../entrada';

/** Lado de los trozos: los grandes van siempre cargados; los finos (ventanas, rejas...) solo cerca. */
export const LADO = 96, FINO = 32;
type Saco = { capa: string; i: number; j: number; p: number[]; n: number[]; c: number[]; t: number[]; g: number[]; m: number[]; muro: boolean };

class Paquete {
  trozos: Uint8Array[] = []; largo = 0;
  meter(v: ArrayBufferView): [number, number] {
    while (this.largo % 4) { this.trozos.push(new Uint8Array(1)); this.largo++; }
    const o = this.largo; this.trozos.push(new Uint8Array(v.buffer as ArrayBuffer, v.byteOffset, v.byteLength)); this.largo += v.byteLength;
    return [o, (v as Uint8Array).length];
  }
  lista(v: Int8Array | Uint8Array | Int16Array | Uint16Array | Uint32Array, paso: number): Tramo {
    const [o] = this.meter(comprime(v, paso)), t = v instanceof Int8Array ? 'i8' : v instanceof Uint8Array ? 'u8' : v instanceof Int16Array ? 'i16' : v instanceof Uint16Array ? 'u16' : 'u32';
    return [o, v.length, t, paso];
  }
  cerrar(cab: object): Uint8Array {
    let txt = new TextEncoder().encode(JSON.stringify(cab));
    const hueco = (4 - ((txt.length + 4) % 4)) % 4; txt = new TextEncoder().encode(JSON.stringify(cab) + ' '.repeat(hueco));
    const r = new Uint8Array(4 + txt.length + this.largo); new DataView(r.buffer).setUint32(0, txt.length, true); r.set(txt, 4);
    let o = 4 + txt.length; for (const t of this.trozos) { r.set(t, o); o += t.length; }
    return r;
  }
}

function envasar(s: Saco, P: Paquete, suave: boolean) {
  const nt = s.p.length / 9, area = new Float32Array(nt), orden = new Uint32Array(nt);
  for (let k = 0; k < nt; k++) {
    const o = k * 9, p = s.p, ux = p[o + 3] - p[o], uy = p[o + 4] - p[o + 1], uz = p[o + 5] - p[o + 2], vx = p[o + 6] - p[o], vy = p[o + 7] - p[o + 1], vz = p[o + 8] - p[o + 2];
    area[k] = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; orden[k] = k;
  }
  // Tres tandas, de piezas grandes a pequeñas: a media distancia basta con dibujar el principio de la lista.
  const tanda = (k: number) => (area[k] > 0.03 ? 0 : area[k] > 0.004 ? 1 : 2);
  if (s.capa === 'fino') orden.sort((a, b) => tanda(a) - tanda(b) || a - b);
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  for (let k = 0; k < s.p.length; k += 3) { x0 = Math.min(x0, s.p[k]); x1 = Math.max(x1, s.p[k]); y0 = Math.min(y0, s.p[k + 1]); y1 = Math.max(y1, s.p[k + 1]); z0 = Math.min(z0, s.p[k + 2]); z1 = Math.max(z1, s.p[k + 2]); }
  const o = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], esc = Math.max(x1 - x0, y1 - y0, z1 - z0, 1) / 2 / 32700;
  const pos: number[] = [], nor: number[] = [], col: number[] = [], mu: number[] = [], idx: number[] = [], vistos = new Map<string, number>();
  let grande = 0, medio = 0;
  orden.forEach((k) => {
    if (tanda(k) < 1) grande = idx.length + 3; if (tanda(k) < 2) medio = idx.length + 3;
    for (let q = 0; q < 3; q++) {
      const v = k * 3 + q, e = [0, 1, 2].map((c) => Math.round((s.p[v * 3 + c] - o[c]) / esc));
      const nn = [0, 1, 2].map((c) => s.n[v * 3 + c]), cc = [0, 1, 2].map((c) => s.c[v * 3 + c]), mm = s.muro ? [0, 1, 2].map((c) => s.m[v * 3 + c]) : [];
      const kk = `${e},${s.t[v]},${nn},${s.g[v]},${cc},${mm}`;
      let i = vistos.get(kk);
      if (i === undefined) { vistos.set(kk, i = pos.length / 4); pos.push(...e, s.t[v]); nor.push(...nn, s.g[v]); col.push(...cc, 255); if (s.muro) mu.push(...mm, 0); }
      idx.push(i);
    }
    if (!suave && vistos.size > 4000) vistos.clear();
  });
  const nv = pos.length / 4;
  return {
    capa: s.capa, i: s.i, j: s.j, o: o.map((v) => +v.toFixed(3)), esc, r: +(Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2).toFixed(2), grande, medio,
    p: P.lista(new Int16Array(pos), 4), n: P.lista(new Int8Array(nor), 4), c: P.lista(new Uint8Array(col), 4), m: s.muro ? P.lista(new Int16Array(mu), 4) : null,
    x: P.lista(nv < 65536 ? new Uint16Array(idx) : new Uint32Array(idx), 1),
  };
}

/** `soloParedes` devuelve los muros de la colisión sin levantar nada más (scripts/pasos.mjs). */
export function cocer(d: Datos, aviso: (t: string) => void, soloParedes?: (s: Float32Array) => void) {
  const suelo = (x: number, z: number) => alturaSuelo(d, x, z);
  registrarPuentes(d);
  // Primero la calle: las puertas se apoyan en la acera que de verdad se ha puesto.
  const urb = mallaUrbano(d, suelo), ed = mallaEdificios(d.edificios, suelo, d), tap = mallaTapias(d, suelo), mob = mallaMobiliario(d, suelo); mallaPuentes(d, mob.malla); if (d.origen.lat === 41.2551) mallaCementerio(suelo, mob.malla, mob.segmentos);
  const cob = mallaCobertizos(d, suelo);
  const troncos = (d.arboles ?? []).flatMap(([x, z]) => { const r = 0.25; return [x - r, z - r, x + r, z - r, x + r, z - r, x + r, z + r, x + r, z + r, x - r, z + r, x - r, z + r, x - r, z - r]; });
  const segs = new Float32Array([...[...ed.segmentos, ...tap.segmentos, ...urb.segmentos, ...mob.segmentos, ...cob.segmentos].flat(), ...troncos]);
  if (soloParedes) { soloParedes(segs); return { base: new Uint8Array(), lejana: new Uint8Array(), celdas: [] }; }
  const sacos = new Map<string, Saco>(), finos = new Map<string, Saco>();
  const echa = (g: BufferGeometry, capa: string, modo: 'todo' | 'fino' | 'reparte', lado = LADO) => {
    const p = g.attributes.position.array as Float32Array, n = g.attributes.normal.array as Int8Array, c = g.attributes.color.array as Uint8Array, a = g.attributes.aspecto.array as Float32Array;
    for (let t = 0; t < p.length / 9; t++) {
      const o = t * 9, cx = (p[o] + p[o + 3] + p[o + 6]) / 3, cz = (p[o + 2] + p[o + 5] + p[o + 8]) / 3;
      const ux = p[o + 3] - p[o], uy = p[o + 4] - p[o + 1], uz = p[o + 5] - p[o + 2], vx = p[o + 6] - p[o], vy = p[o + 7] - p[o + 1], vz = p[o + 8] - p[o + 2];
      const s2 = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2, l = Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz));
      if (s2 < 1e-7) continue;
      const fino = modo === 'fino' || (modo === 'reparte' && (s2 < 0.03 || s2 / l < 0.02)), L = fino ? FINO : lado, i = Math.floor(cx / L), j = Math.floor(cz / L);
      const M = fino ? finos : sacos, k = (fino ? '' : capa + ',') + i + ',' + j;
      let s = M.get(k);
      if (!s) M.set(k, s = { capa: fino ? 'fino' : capa, i, j, p: [], n: [], c: [], t: [], g: [], m: [], muro: false });
      for (let q = 0; q < 3; q++) {
        const v = t * 3 + q, tp = Math.round(a[v * 4 + 2]);
        s.p.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2]); s.n.push(n[v * 4], n[v * 4 + 1], n[v * 4 + 2]); s.c.push(c[v * 4], c[v * 4 + 1], c[v * 4 + 2]);
        s.t.push(tp);
        if (tp > 0) { s.muro = true; const w = a[v * 4 + 3]; s.m.push(Math.round(a[v * 4] * 400), Math.round(a[v * 4 + 1] * 400), w < -900 ? -32768 : Math.round(w * 400)); s.g.push(0); }
        else { s.m.push(0, 0, 0); s.g.push(Math.round(a[v * 4 + 1])); }
      }
    }
  };
  const g = (m: Malla, suave = false) => m.geometria(suave);
  echa(recorta(g(mallaCasco(d), true)), 'suelo', 'todo', 160); echa(g(mallaEntorno(d), true), 'lejos', 'todo', 1600); echa(g(mallaRio(d)), 'rio', 'todo', 400);
  echa(recorta(g(mallaCalles(d))), 'calle', 'reparte'); echa(g(ed.malla), 'muros', 'todo'); echa(g(tap.malla), 'muros', 'reparte'); echa(g(cob.malla), 'muros', 'reparte');
  echa(g(urb.malla), 'urbano', 'reparte'); echa(g(mob.malla), 'urbano', 'reparte');
  ed.detalles.forEach((q) => echa(g(q.malla), 'fino', 'fino'));
  registrarRampas(d);
  // Las carreteras y los caminos que caen lejos de todos los sitios con botón van en otro archivo, que baja cuando ya se puede entrar.
  const aparte = (s: Saco) => s.capa === 'calle' && LUGARES.every((l) => Math.hypot(Math.max(0, Math.abs(l.x - (s.i + 0.5) * LADO) - LADO / 2), Math.max(0, Math.abs(l.z - (s.j + 0.5) * LADO) - LADO / 2)) > 150);
  const B = new Paquete(), mallas = [...sacos.values()].filter((s) => !aparte(s)).map((s) => envasar(s, B, s.capa === 'suelo' || s.capa === 'lejos'));
  const A = new Paquete(), lejanas = [...sacos.values()].filter(aparte).map((s) => envasar(s, A, false));
  // Los suelos especiales (plaza, aceras, vasos) se guardan como una rejilla de alturas de 12 cm.
  const suelos = suelosExtra(d).map((s) => {
    const paso = 0.125, nx = Math.ceil((s.x1 - s.x0) / paso) + 1, nz = Math.ceil((s.z1 - s.z0) / paso) + 1, v = new Int16Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = s.x0 + i * paso, z = s.z0 + j * paso; v[j * nx + i] = s.dentro(x, z) ? Math.round(s.y(x, z) * 200) : -32768; }
    return { x0: s.x0, z0: s.z0, paso, nx, nz, v: B.lista(v, 1) };
  });
  const matas = new Float32Array(puestos(d).filter(([x, z, v]) => (v > 0.2 && v < 0.3) || (azar(x * 3 + z) < 0.75 && !enRampa(x, z))).flatMap(([x, z, v, dy]) => [x, suelo(x, z) + (dy ?? 0), z, v]));
  const celdas: Record<string, { nombre: string; datos: Uint8Array }> = {};
  let tri = 0;
  for (const [k, s] of finos) { const P = new Paquete(), h = envasar(s, P, false); tri += s.p.length / 9; celdas[k] = { nombre: `c_${k.replace(',', '_')}.letux`, datos: P.cerrar({ mallas: [h] }) }; }
  aviso(`fijo: ${mallas.reduce((a, q) => a + q.x[1] / 3, 0)} triángulos en ${mallas.length} trozos; fino: ${tri} en ${finos.size}`);
  const base = B.cerrar({ mallas, suelos, segs: B.meter(segs), cables: B.meter(new Float32Array(urb.cables)), matas: B.meter(matas), celdas: Object.keys(celdas) });
  return { base, lejana: A.cerrar({ mallas: lejanas }), celdas: Object.values(celdas) };
}
