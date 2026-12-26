// Construye el pueblo entero fuera del navegador (scripts/cocer.mjs) y lo guarda en trozos compactos.
import type { BufferGeometry } from 'three';
import { alturaSuelo, azar, suelosExtra, type Datos } from '../datos';
import { mallaCalles } from './calles';
import { mallaEdificios } from './edificios';
import { mallaMobiliario } from './mobiliario';
import { mallaRio } from './rio';
import { mallaCementerio } from './cementerio';
import { mallaMacetas } from './macetas';
import { mallaPuentes, registrarPuentes } from './puentes';
import { mallaTapias } from './tapias';
import { mallaCobertizos } from './cobertizos';
import { mallaCasco, mallaEntorno } from './terreno';
import { mallaUrbano } from './urbano';
import { enRampa, recorta, registrarRampas } from './rampas';
import { puestos } from './puestos';
import type { Malla } from './malla';
import { empaqueta, type Saco } from './envase';
import { LUGARES } from '../entrada';

/** Lado de los trozos: los grandes van siempre cargados; los finos (ventanas, rejas...) solo cerca. */
export const LADO = 96, FINO = 32;


/** `soloParedes` devuelve los muros de la colisión sin levantar nada más (scripts/pasos.mjs). */
export function cocer(d: Datos, aviso: (t: string) => void, soloParedes?: (s: Float32Array) => void) {
  const suelo = (x: number, z: number) => alturaSuelo(d, x, z);
  registrarPuentes(d);
  // Primero la calle: las puertas se apoyan en la acera que de verdad se ha puesto.
  const urb = mallaUrbano(d, suelo), ed = mallaEdificios(d.edificios, suelo, d), tap = mallaTapias(d, suelo), mob = mallaMobiliario(d, suelo); mallaPuentes(d, mob.malla); if (d.origen.lat === 41.2551) mallaCementerio(suelo, mob.malla, mob.segmentos);
  const cob = mallaCobertizos(d, suelo);
  const troncos = (d.arboles ?? []).flatMap(([x, z]) => { const r = 0.25; return [x - r, z - r, x + r, z - r, x + r, z - r, x + r, z + r, x + r, z + r, x - r, z + r, x - r, z + r, x - r, z - r]; });
  const segs = new Float32Array([...[...ed.segmentos, ...tap.segmentos, ...urb.segmentos, ...mob.segmentos, ...cob.segmentos].flat(), ...troncos]);
  if (soloParedes) { soloParedes(segs); return { cierra: () => '' }; }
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
  const calle = recorta(g(mallaCalles(d))), firme = g(urb.malla); if (d.origen.lat === 41.2551) mallaMacetas(suelo, [calle, firme], mob.malla);
  echa(calle, 'calle', 'reparte'); echa(g(ed.malla), 'muros', 'todo'); echa(g(tap.malla), 'muros', 'reparte'); echa(g(cob.malla), 'muros', 'reparte');
  echa(firme, 'urbano', 'reparte'); echa(g(mob.malla), 'urbano', 'reparte');
  ed.detalles.forEach((q) => echa(g(q.malla), 'fino', 'fino'));
  registrarRampas(d);
  // Los suelos especiales (plaza, aceras, vasos) se guardan como una rejilla de alturas de 12 cm.
  const suelos = suelosExtra(d).map((s) => {
    const paso = 0.125, nx = Math.ceil((s.x1 - s.x0) / paso) + 1, nz = Math.ceil((s.z1 - s.z0) / paso) + 1, v = new Int16Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = s.x0 + i * paso, z = s.z0 + j * paso; v[j * nx + i] = s.dentro(x, z) ? Math.round(s.y(x, z) * 200) : -32768; }
    return { x0: s.x0, z0: s.z0, paso, nx, nz, v };
  });
  const matas = new Float32Array(puestos(d).filter(([x, z, v]) => (v > 0.2 && v < 0.3) || (azar(x * 3 + z) < 0.75 && !enRampa(x, z))).flatMap(([x, z, v, dy]) => [x, suelo(x, z) + (dy ?? 0), z, v]));
  /** Lo guarda todo: `web` son los datos que necesita la página y `escribe` guarda un archivo y devuelve su nombre. */
  const cierra = (web: Record<string, unknown>, escribe: (nombre: string, datos: Uint8Array) => string) => empaqueta({ d, suelo, sacos: sacos.values(), finos, suelos, segs, cables: urb.cables, matas, lado: LADO, inicio: LUGARES[0], aviso }, web, escribe, LUGARES);
  return { cierra };
}
