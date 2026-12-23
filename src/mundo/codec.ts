// Guarda cada lista como diferencias entre vecinos y por planos de bytes: gzip la deja en una fracción.
type Lista = Int8Array | Uint8Array | Int16Array | Uint16Array | Uint32Array;
export type Tramo = [inicio: number, largo: number, tipo: 'i8' | 'u8' | 'i16' | 'u16' | 'u32', paso: number];
const TIPOS = { i8: Int8Array, u8: Uint8Array, i16: Int16Array, u16: Uint16Array, u32: Uint32Array };

export function comprime(v: Lista, paso: number): Uint8Array {
  const n = v.length / paso, b = v.BYTES_PER_ELEMENT, r = new Uint8Array(v.length * b);
  for (let c = 0; c < paso; c++) {
    let ant = 0;
    for (let k = 0; k < n; k++) {
      let d = v[k * paso + c] - ant; ant = v[k * paso + c];
      if (b > 1) d = b === 2 ? (((d << 16) >> 15) ^ ((d << 16) >> 31)) : ((d << 1) ^ (d >> 31));
      for (let q = 0; q < b; q++) r[(c * b + q) * n + k] = (d >>> (8 * q)) & 255;
    }
  }
  return r;
}

export function expande(f: Uint8Array, [, largo, tipo, paso]: Tramo): Lista {
  const v = new TIPOS[tipo](largo), b = v.BYTES_PER_ELEMENT, n = largo / paso;
  for (let c = 0; c < paso; c++) {
    let ant = 0; const o = c * b * n;
    if (b === 1) for (let k = 0, i = c; k < n; k++, i += paso) { ant = (ant + f[o + k]) & 255; v[i] = ant; }
    else if (b === 2) for (let k = 0, i = c; k < n; k++, i += paso) { const z = f[o + k] | (f[o + n + k] << 8); ant += (z >>> 1) ^ -(z & 1); v[i] = ant; }
    else for (let k = 0, i = c; k < n; k++, i += paso) { const z = (f[o + k] | (f[o + n + k] << 8) | (f[o + 2 * n + k] << 16) | (f[o + 3 * n + k] << 24)) >>> 0; ant += (z >>> 1) ^ -(z & 1); v[i] = ant; }
  }
  return v;
}
