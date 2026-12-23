import { BufferAttribute, BufferGeometry, Color, Float32BufferAttribute } from 'three';

export type V3 = [number, number, number];

/** Material de las piezas sueltas (carpintería, forja, tejas...). Los muros usan `marco` con su aparejo (tipo positivo). */
export const MAT = {
  liso: 0, teja: -1, madera: -2, metal: -3, vidrio: -4, enfoscado: -5, hormigon: -6, adoquin: -7, asfalto: -8,
  tierra: -9, hierba: -10, piedra: -11, plastico: -12, tela: -13, barro: -14, hoja: -15, persiana: -16, cierre: -17,
} as const;

export class Malla {
  pos: number[] = [];
  col: number[] = [];
  asp: number[] = [];
  marco: { ox: number; oz: number; ux: number; uz: number; tipo: number; L: number; g?: number } | null = null;
  /** Material de lo que se dibuje a partir de ahora mientras `marco` sea null. */
  mat: number = MAT.liso;
  private c = new Color();

  /** Dibuja `f` con otro material y deja el anterior como estaba. */
  con(mat: number, f: () => void) { const a = this.mat; this.mat = mat; f(); this.mat = a; }

  tri(a: V3, b: V3, c: V3, color: Color | string, hacia?: V3) {
    if (hacia) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * hacia[0] + ny * hacia[1] + nz * hacia[2] < 0) [b, c] = [c, b];
    }
    this.pos.push(...a, ...b, ...c);
    const k = typeof color === 'string' ? this.c.set(color) : color;
    for (let i = 0; i < 3; i++) this.col.push(k.r, k.g, k.b);
    const f = this.marco;
    for (const v of [a, b, c]) {
      // u, v en metros sobre el muro; g es la cota de la calle para la suciedad del pie.
      if (f) this.asp.push((v[0] - f.ox) * f.ux + (v[2] - f.oz) * f.uz, v[1], f.tipo, f.tipo >= 10 ? f.L : f.g ?? -999);
      else this.asp.push(0, 0, this.mat, 0);
    }
  }

  quad(a: V3, b: V3, c: V3, d: V3, color: Color | string, hacia?: V3) {
    this.tri(a, b, c, color, hacia);
    this.tri(a, c, d, color, hacia);
  }

  get triangulos() { return this.pos.length / 9; }

  /** Vacía las listas al terminar: en el móvil, la memoria manda. */
  geometria(suave = false): BufferGeometry {
    const g = new BufferGeometry(), n = this.pos.length / 3;
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3));
    const col = new Uint8Array(n * 4);
    // Raíz cuadrada para no perder los tonos oscuros con 8 bits; el sombreador la deshace.
    for (let i = 0; i < n; i++) { for (let q = 0; q < 3; q++) col[i * 4 + q] = Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, this.col[i * 3 + q])))); col[i * 4 + 3] = 255; }
    g.setAttribute('color', new BufferAttribute(col, 4, true));
    // Las piezas sueltas solo llevan el número de material: un byte en vez de dieciséis.
    if (this.asp.every((v, i) => i % 4 === 2 ? v <= 0 : v === 0)) g.setAttribute('aspecto', new BufferAttribute(Int8Array.from(this.asp), 4));
    else g.setAttribute('aspecto', new Float32BufferAttribute(this.asp, 4));
    const nor = new Int8Array(n * 4), p = this.pos;
    for (let i = 0; i < n; i += 3) {
      const o = i * 3;
      const ux = p[o + 3] - p[o], uy = p[o + 4] - p[o + 1], uz = p[o + 5] - p[o + 2], vx = p[o + 6] - p[o], vy = p[o + 7] - p[o + 1], vz = p[o + 8] - p[o + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      for (let k = 0; k < 3; k++) nor.set([nx * 127, ny * 127, nz * 127, 0], (i + k) * 4);
    }
    if (suave) {
      // Normales compartidas entre triángulos vecinos: el terreno se ve continuo, sin facetas.
      const suma = new Map<string, [number, number, number]>(), clave = (i: number) => `${Math.round(p[i * 3] * 10)},${Math.round(p[i * 3 + 2] * 10)}`;
      for (let i = 0; i < n; i++) { const k = clave(i), q = suma.get(k) ?? suma.set(k, [0, 0, 0]).get(k)!; for (let c = 0; c < 3; c++) q[c] += nor[i * 4 + c]; }
      for (let i = 0; i < n; i++) { const q = suma.get(clave(i))!, l = Math.hypot(...q) || 1; for (let c = 0; c < 3; c++) nor[i * 4 + c] = (q[c] / l) * 127; }
    }
    g.setAttribute('normal', new BufferAttribute(nor, 4, true));
    g.computeBoundingSphere();
    this.pos = []; this.col = []; this.asp = [];
    return g;
  }
}

export function matiz(base: string, t: number, f = 0.06, out = new Color()): Color {
  out.set(base);
  const k = 1 + (t * 2 - 1) * f;
  return out.setRGB(out.r * k, out.g * k, out.b * k);
}
