import { BufferAttribute, BufferGeometry, Color, Sphere, Vector3 } from 'three';

export type V3 = [number, number, number];

/** Material de las piezas sueltas (carpintería, forja, tejas...). Los muros usan `marco` con su aparejo (tipo positivo). */
export const MAT = {
  liso: 0, teja: -1, madera: -2, metal: -3, vidrio: -4, enfoscado: -5, hormigon: -6, adoquin: -7, asfalto: -8,
  tierra: -9, hierba: -10, piedra: -11, plastico: -12, tela: -13, barro: -14, hoja: -15, persiana: -16, cierre: -17, baldosa: -18, losa: -19, agua: -20, placa: -21, corteza: -22, granito: -23, perforada: -24,
} as const;

/** Colores ya convertidos: se repiten miles de veces y convertirlos cada vez costaba segundos en el móvil. */
const TONOS = new Map<string, [number, number, number]>();
const temporal = new Color();
// Raíz cuadrada para no perder los tonos oscuros con 8 bits; el sombreador la deshace.
const byte = (v: number) => Math.round(255 * Math.sqrt(v < 0 ? 0 : v > 1 ? 1 : v));

/** Acumula triángulos en listas compactas que crecen solas: rápido de llenar y ligero de memoria. */
export class Malla {
  private n = 0;
  private cabe = 384;
  private pos = new Float32Array(this.cabe * 3);
  private col = new Uint8Array(this.cabe * 4);
  private nor = new Int8Array(this.cabe * 4);
  private tipo = new Int8Array(this.cabe * 4);
  /** Solo existe si hay muros con aparejo: las piezas sueltas se apañan con `tipo`. */
  private asp: Float32Array | null = null;
  marco: { ox: number; oz: number; ux: number; uz: number; tipo: number; L: number; g?: number; g1?: number } | null = null;
  /** Material de lo que se dibuje a partir de ahora mientras `marco` sea null. */
  mat: number = MAT.liso;
  /** Dirección de las baldosas en el suelo, en radianes: así siguen la calle y no el norte. */
  giro = 0;

  /** Dibuja `f` con otro material y deja el anterior como estaba. */
  con(mat: number, f: () => void) { const a = this.mat; this.mat = mat; f(); this.mat = a; }

  private crece() {
    this.cabe *= 2;
    const mas = <T extends Float32Array | Uint8Array | Int8Array>(v: T, t: T): T => { t.set(v); return t; };
    this.pos = mas(this.pos, new Float32Array(this.cabe * 3));
    this.col = mas(this.col, new Uint8Array(this.cabe * 4));
    this.nor = mas(this.nor, new Int8Array(this.cabe * 4));
    this.tipo = mas(this.tipo, new Int8Array(this.cabe * 4));
    if (this.asp) this.asp = mas(this.asp, new Float32Array(this.cabe * 4));
  }

  tri(a: V3, b: V3, c: V3, color: Color | string, hacia?: V3) {
    if (this.n + 3 > this.cabe) this.crece();
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (hacia && nx * hacia[0] + ny * hacia[1] + nz * hacia[2] < 0) { const t = b; b = c; c = t; nx = -nx; ny = -ny; nz = -nz; }
    const l = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= l; ny *= l; nz *= l;
    let r: number, g: number, z: number;
    if (typeof color === 'string') {
      let k = TONOS.get(color);
      if (!k) { temporal.set(color); TONOS.set(color, k = [byte(temporal.r), byte(temporal.g), byte(temporal.b)]); }
      r = k[0]; g = k[1]; z = k[2];
    } else { r = byte(color.r); g = byte(color.g); z = byte(color.b); }
    const f = this.marco, { pos, col, nor } = this;
    if (f && !this.asp) {
      // Primer muro de la malla: pasa lo ya dibujado a la lista completa.
      this.asp = new Float32Array(this.cabe * 4);
      for (let i = 0; i < this.n * 4; i++) this.asp[i] = this.tipo[i];
    }
    const asp = this.asp;
    for (let q = 0; q < 3; q++) {
      const v = q === 0 ? a : q === 1 ? b : c, i = this.n++, o = i * 3, k = i * 4;
      pos[o] = v[0]; pos[o + 1] = v[1]; pos[o + 2] = v[2];
      col[k] = r; col[k + 1] = g; col[k + 2] = z; col[k + 3] = 255;
      nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz;
      if (!asp) { this.tipo[k + 2] = this.mat; this.tipo[k + 1] = Math.round(this.giro * 40); }
      // u, v en metros sobre el muro; g es la cota de la calle para la suciedad del pie.
      else if (f) { asp[k] = (v[0] - f.ox) * f.ux + (v[2] - f.oz) * f.uz; asp[k + 1] = v[1]; asp[k + 2] = f.tipo; asp[k + 3] = (f.tipo >= 10 && f.tipo < 40 && f.tipo !== 37) || f.tipo > 40 ? f.L : f.g === undefined ? -999 : f.g + ((f.g1 ?? f.g) - f.g) * Math.max(0, Math.min(1, asp[k] / (f.L || 1))); }
      else { asp[k + 2] = this.mat; asp[k + 1] = Math.round(this.giro * 40); }
    }
  }

  /** Triángulo con normal y color por vértice, mirando hacia arriba: la lámina de pavimento. */
  triSC(a: V3, b: V3, c: V3, ns: [V3, V3, V3], cs: [Color, Color, Color]) {
    if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) { const t = b; b = c; c = t; ns = [ns[0], ns[2], ns[1]]; cs = [cs[0], cs[2], cs[1]]; }
    const i = this.n; this.tri(a, b, c, cs[0]);
    for (let q = 0; q < 3; q++) { const v = ns[q], e = cs[q], l = 127 / (Math.hypot(v[0], v[1], v[2]) || 1), k = (i + q) * 4; this.nor[k] = v[0] * l; this.nor[k + 1] = v[1] * l; this.nor[k + 2] = v[2] * l; this.col[k] = byte(e.r); this.col[k + 1] = byte(e.g); this.col[k + 2] = byte(e.b); }
  }

  /** Triángulo con un color por vértice, para suelos sin manchas de esquina viva. */
  triC(p: [V3, V3, V3], c: [Color, Color, Color], hacia: V3) {
    const [a, b, e] = p, ny = (b[2] - a[2]) * (e[0] - a[0]) - (b[0] - a[0]) * (e[2] - a[2]), da = ny * hacia[1] < 0 ? [0, 2, 1] : [0, 1, 2], i = this.n;
    this.tri(a, b, e, c[0], hacia);
    da.forEach((o, q) => { const k = (i + q) * 4, t = c[o]; this.col[k] = byte(t.r); this.col[k + 1] = byte(t.g); this.col[k + 2] = byte(t.b); });
  }

  /** Triángulo con una normal por vértice, para superficies curvas (bolas, molduras, figuras). */
  triS(a: V3, b: V3, c: V3, na: V3, nb: V3, nc: V3, color: Color | string, cs?: Color[]) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    if ((uy * vz - uz * vy) * (na[0] + nb[0] + nc[0]) + (uz * vx - ux * vz) * (na[1] + nb[1] + nc[1]) + (ux * vy - uy * vx) * (na[2] + nb[2] + nc[2]) < 0) { let t = b; b = c; c = t; t = nb; nb = nc; nc = t; if (cs) cs = [cs[0], cs[2], cs[1]]; }
    const i = this.n; this.tri(a, b, c, color); cs?.forEach((e, q) => { const k = (i + q) * 4; this.col[k] = byte(e.r); this.col[k + 1] = byte(e.g); this.col[k + 2] = byte(e.b); });
    [na, nb, nc].forEach((v, q) => { const l = 127 / (Math.hypot(v[0], v[1], v[2]) || 1), k = (i + q) * 4; this.nor[k] = v[0] * l; this.nor[k + 1] = v[1] * l; this.nor[k + 2] = v[2] * l; });
  }

  quad(a: V3, b: V3, c: V3, d: V3, color: Color | string, hacia?: V3) {
    this.tri(a, b, c, color, hacia);
    this.tri(a, c, d, color, hacia);
  }

  get triangulos() { return this.n / 3; }

  /** Vacía las listas al terminar: en el móvil, la memoria manda. */
  geometria(suave = false): BufferGeometry {
    const g = new BufferGeometry(), n = this.n, p = this.pos, nor = this.nor.slice(0, n * 4);
    g.setAttribute('position', new BufferAttribute(p.slice(0, n * 3), 3));
    g.setAttribute('color', new BufferAttribute(this.col.slice(0, n * 4), 4, true));
    g.setAttribute('aspecto', new BufferAttribute(this.asp ? this.asp.slice(0, n * 4) : this.tipo.slice(0, n * 4), 4));
    if (suave) {
      // Normales compartidas entre triángulos vecinos: el terreno se ve continuo, sin facetas.
      const suma = new Map<number, [number, number, number]>(), clave = (i: number) => (Math.round(p[i * 3] * 10) + 1e6) * 4e6 + Math.round(p[i * 3 + 2] * 10) + 1e6;
      for (let i = 0; i < n; i++) { const k = clave(i); let q = suma.get(k); if (!q) suma.set(k, q = [0, 0, 0]); for (let c = 0; c < 3; c++) q[c] += nor[i * 4 + c]; }
      for (let i = 0; i < n; i++) { const q = suma.get(clave(i))!, l = Math.hypot(q[0], q[1], q[2]) || 1; for (let c = 0; c < 3; c++) nor[i * 4 + c] = (q[c] / l) * 127; }
    }
    g.setAttribute('normal', new BufferAttribute(nor, 4, true));
    // Esfera a partir de la caja: una pasada sin crear objetos.
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < n * 3; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    g.boundingSphere = n ? new Sphere(new Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2) : new Sphere();
    this.n = 0; this.cabe = 384; this.asp = null;
    this.pos = new Float32Array(1152); this.col = new Uint8Array(1536); this.nor = new Int8Array(1536); this.tipo = new Int8Array(1536);
    return g;
  }
}

export function matiz(base: string, t: number, f = 0.06, out = new Color()): Color {
  out.set(base);
  const k = 1 + (t * 2 - 1) * f;
  return out.setRGB(out.r * k, out.g * k, out.b * k);
}
