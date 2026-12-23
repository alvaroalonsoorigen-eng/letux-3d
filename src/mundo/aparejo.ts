import { DataArrayTexture, DoubleSide, LinearMipmapLinearFilter, MeshStandardMaterial, RGBAFormat, RepeatWrapping, SRGBColorSpace, Texture, UnsignedByteType, Vector4, type WebGLRenderer } from 'three';

import ORTO from './orto.json';

/** Capas fotográficas de Poly Haven (CC0), en el mismo orden que scripts/materiales.py. */
const CAPAS = 14;

export type Materiales = { grano: DataArrayTexture; relieve: DataArrayTexture; cielo: Texture; orto: Texture; lejos: Texture };

const GLSL_V = `
attribute vec4 aspecto;
varying vec4 vAsp;
varying vec3 vMun;
varying vec3 vNor;
`;

const GLSL = `
precision highp sampler2DArray;
varying vec4 vAsp;
varying vec3 vMun;
varying vec3 vNor;
uniform sampler2DArray tGrano;
uniform sampler2DArray tRelieve;
uniform sampler2D tOrto;
uniform vec4 uOrto;
uniform sampler2D tLejos;
uniform vec4 uLejos;
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y);
}
float nubes(vec2 p) { return ruido(p) * 0.5 + ruido(p * 2.1 + 7.) * 0.3 + ruido(p * 4.3 + 19.) * 0.2; }
struct Sup { vec3 c; vec3 rel; float fuerza; float rug; float met; vec2 uv; };
vec3 grano(vec2 uv, float capa, float fuerza) {
  vec3 g = 2.5 * pow(texture(tGrano, vec3(uv, capa)).rgb, vec3(2.2));
  return mix(vec3(1.), g, fuerza);
}
// Mezcla dos encuadres de la misma foto con una máscara lenta: así no se nota que se repite.
vec3 granoVario(vec2 uv, float capa, float fuerza) {
  float k = smoothstep(0.35, 0.65, ruido(uv * 0.63 + 3.));
  return mix(grano(uv, capa, fuerza), grano(uv.yx * vec2(0.83, -0.83) + 0.37, capa, fuerza), k);
}
Sup superficie(vec3 c, vec4 a, vec3 w, vec3 n) {
  Sup s; s.c = c; s.rel = vec3(0.5, 0.5, 0.9); s.fuerza = 0.; s.rug = 0.9; s.met = 0.; s.uv = vec2(0.);
  float tipo = floor(a.z + 0.5);
  if (tipo > 0.5) {
    float u = a.x, v = a.y, pie = a.w, L = 1e3;
    float esq = floor(tipo / 10.); tipo -= esq * 10.;
    if (esq > 0.5) { L = a.w; pie = -999.; }
    vec2 q = vec2(u, v);
    float capa = 0., t = 2.4, f = 0.9, rel = 0.8;
    if (tipo == 1.) { capa = 2.; t = 2.6; rel = 1.0; }
    else if (tipo == 2.) { capa = 3.; t = 2.3; f = 1.0; rel = 1.3; }
    else if (tipo == 4.) { capa = 4.; t = 1.9; f = 0.85; rel = 0.9; }
    else if (tipo == 5.) { capa = 5.; t = 2.6; rel = 0.8; }
    else if (tipo == 6.) { capa = 13.; t = 2.1; f = 0.95; rel = 1.1; }
    if (esq > 0.5) {
      float fila = floor(v / 0.34), ancho = mod(fila, 2.) < 1. ? 0.5 : 0.28;
      bool ini = mod(esq, 2.) > 0.5, fin = esq > 1.5;
      float d = min(ini ? u : 1e3, fin ? L - u : 1e3);
      if (d < ancho) {
        c = vec3(0.55, 0.42, 0.24) * (0.88 + 0.2 * h21(vec2(fila, step(L * 0.5, u))));
        if (fract(v / 0.34) < 0.07 || ancho - d < 0.025) c *= 0.7;
        capa = 0.; f = 1.; tipo = 1.;
      }
    }
    s.uv = q / t; s.fuerza = rel;
    bool revoco = tipo == 3. || tipo == 7.;
    vec3 g = revoco ? granoVario(s.uv, capa, 0.5) : grano(s.uv, capa, f);
    s.c = c * g;
    s.rel = texture(tRelieve, vec3(s.uv, capa)).rgb;
    if (revoco) {
      s.c *= 0.93 + 0.13 * nubes(q * 0.7);
      if (tipo == 7.) {
        // Revoco viejo: asoma la mampostería por donde se ha caído, más cerca del suelo.
        float alto = pie > -900. ? clamp((v - pie) / 4., 0., 1.) : 0.6;
        float k = nubes(q * vec2(0.9, 1.1) + 11.) + (0.16 - alto * 0.2);
        float borde = smoothstep(0.57, 0.6, k);
        vec3 piedra = vec3(0.47, 0.36, 0.23) * grano(q / 2.3, 3., 1.);
        s.c = mix(s.c * mix(1., 0.75, smoothstep(0.5, 0.57, k)), piedra, borde);
        s.rel = mix(s.rel, texture(tRelieve, vec3(q / 2.3, 3.)).rgb, borde);
        s.fuerza = mix(s.fuerza, 1.3, borde);
        s.c = mix(s.c, s.c * grano(q / 3., 1., 0.8), 1. - borde);
      }
      // Churretes verticales bajo aleros y alféizares.
      float ch = ruido(vec2(u * 5., v * 0.35)) * ruido(vec2(u * 1.3 + 5., v * 0.2));
      s.c *= 1. - 0.15 * smoothstep(0.35, 0.75, ch);
    }
    if (tipo == 8.) {
      // Ladrillo cara vista: soga de 24 cm y tendel oscuro rehundido.
      float hil = 0.064, fila = floor(v / hil), uu = u + mod(fila, 2.) * 0.125;
      vec2 id = vec2(floor(uu / 0.25), fila), f2 = vec2(fract(uu / 0.25) * 0.25, fract(v / hil) * hil);
      float nit = smoothstep(0.03, 0.006, fwidth(v));
      vec2 bo = min(f2, vec2(0.25, hil) - f2);
      float lad = smoothstep(0.002, 0.0065, min(bo.x, bo.y));
      vec3 cl = c * (0.86 + 0.26 * h21(id)) * mix(vec3(1.), grano(q / 1.1, 0., 1.), 0.6);
      vec3 mo = mix(c * 0.45, vec3(0.2, 0.18, 0.16), 0.4);
      s.c = mix(mix(cl, mo, 0.2), mix(mo, cl, lad), nit);
      vec2 g = vec2(f2.x < 0.0065 ? -1. : f2.x > 0.2435 ? 1. : 0., f2.y < 0.0065 ? -1. : f2.y > hil - 0.0065 ? 1. : 0.);
      s.rel = vec3(0.5 + 0.4 * g * nit, 0.82); s.fuerza = 1.;
    }
    if (pie > -900.) {
      float h = v - pie;
      float sucio = smoothstep(0.75, 0., h - 0.35 * nubes(vec2(u * 1.4, 0.)));
      s.c *= mix(vec3(1.), vec3(0.62, 0.57, 0.5), sucio * 0.75);
      s.c *= mix(0.72, 1., smoothstep(-0.02, 0.14, h));
    }
    s.rug = s.rel.b;
    return s;
  }
  if (tipo > -0.5) { s.c *= 0.95 + 0.08 * ruido(w.xz * 3. + w.y * 5.); return s; }
  int m = int(-tipo + 0.5);
  // Coordenadas sobre la propia cara: a lo largo (horizontal) y a favor de la pendiente.
  vec2 hz = length(n.xz) > 0.02 ? normalize(n.xz) : vec2(0., 1.);
  float ny = abs(n.y);
  vec2 plano = ny > 0.98 ? w.xz : vec2(dot(w.xz, vec2(-hz.y, hz.x)), ny > 0.05 && ny < 0.98 && m == 1 ? dot(w.xz, hz) / max(ny, 0.2) : w.y);
  if (ny > 0.7 && m != 1) plano = m == 2 && length(n.xz) > 0.02 ? vec2(dot(w.xz, vec2(-hz.y, hz.x)), dot(w.xz, hz)) : w.xz;
  float capa = 0., t = 2., f = 0.8, rel = 0.6;
  if (m == 1) { capa = 6.; t = 2.2; f = 0.95; rel = 1.6; s.c *= 0.8 + 0.4 * nubes(w.xz * 0.5); }
  else if (m == 2) { capa = 7.; t = 1.6; f = 0.75; rel = 0.7; }
  else if (m == 3) { s.rug = 0.42; s.met = 0.35; s.c *= 0.9 + 0.2 * ruido(w.xz * 6. + w.y * 9.); return s; }
  else if (m == 4) { s.rug = 0.06; s.met = 0.; s.c *= 0.7 + 0.6 * nubes(plano * 0.8); return s; }
  else if (m == 5) { capa = 0.; t = 2.4; }
  else if (m == 6) { capa = 8.; t = 3.; f = 0.7; rel = 0.5;
    float p = nubes(w.xz * 0.16); s.c *= 0.86 + 0.26 * p; s.c *= 1. - 0.16 * smoothstep(0.56, 0.62, nubes(w.xz * 0.55 + 31.));
    s.c *= grano(w.xz / 4.6, 9., 0.32) * mix(1., 0.9, smoothstep(0.4, 0.75, ruido(w.xz * 1.7)));
    s.c *= mix(vec3(1.), vec3(0.8, 0.77, 0.72), smoothstep(0.52, 0.75, nubes(w.xz * 0.09 + 77.))); }
  else if (m == 7) { capa = 10.; t = 1.7; f = 0.8; rel = 0.9; }
  else if (m == 8) { capa = 9.; t = 3.; f = 0.7; rel = 0.6; s.c *= 0.88 + 0.22 * nubes(w.xz * 0.2); }
  else if (m == 9) {
    vec2 uo = (w.xz - uOrto.xy) / uOrto.zw;
    float enO = step(0., uo.x) * step(uo.x, 1.) * step(0., uo.y) * step(uo.y, 1.);
    float cerca = smoothstep(120., 15., distance(w, cameraPosition));
    vec3 o1 = textureGrad(tOrto, uo, dFdx(uo), dFdy(uo)).rgb;
    vec2 ul = (w.xz - uLejos.xy) / uLejos.zw;
    vec3 o = mix(texture(tLejos, ul).rgb, o1, enO);
    s.c = mix(o, mix(o, c, 0.6), cerca) * 0.95;
    float verde = smoothstep(0.0, 0.09, s.c.g - max(s.c.r, s.c.b) * 0.97);
    s.uv = w.xz / 2.;
    float lej = smoothstep(90., 10., distance(w, cameraPosition));
    s.c *= mix(granoVario(s.uv, 11., 0.75 * lej), granoVario(s.uv, 12., 0.85 * lej), verde);
    s.rel = mix(texture(tRelieve, vec3(s.uv, 11.)).rgb, texture(tRelieve, vec3(s.uv, 12.)).rgb, verde);
    s.fuerza = 0.9 * lej; s.rug = 0.95; return s;
  }
  else if (m == 10 || m == 15) { s.rug = 0.8; s.c *= 0.75 + 0.5 * nubes(w.xz * 3. + w.y * 2.); return s; }
  else if (m == 11) { capa = 8.; t = 1.3; f = 0.6; rel = 0.4; }
  else if (m == 12) { s.rug = 0.5; s.c *= 0.96 + 0.06 * ruido(w.xz * 3. + w.y); return s; }
  else if (m == 13) { s.rug = 0.95; s.c *= 0.88 + 0.2 * sin(plano.x * 55.); return s; }
  else if (m == 16 || m == 17) {
    // Lamas: perfil curvo y ranura oscura, sin gastar geometría.
    float paso = m == 16 ? 0.052 : 0.085, y = w.y / paso, f1 = fract(y), nit = smoothstep(0.7, 0.2, fwidth(y));
    s.c *= mix(0.9, (0.55 + 0.5 * smoothstep(0.02, 0.22, f1)) * (0.94 + 0.1 * f1), nit);
    s.c *= 0.95 + 0.07 * ruido(vec2(plano.x * 0.7, floor(y)));
    s.uv = vec2(plano.x, y); s.rel = vec3(0.5, 0.5 + 0.38 * (f1 - 0.45) * 1.4, 0.5); s.fuerza = nit; s.rug = 0.5; return s;
  }
  else if (m == 14) { capa = 8.; t = 0.9; f = 0.75; rel = 0.5; }
  s.uv = plano / t;
  s.c *= m == 1 || m == 2 || m == 7 ? grano(s.uv, capa, f) : granoVario(s.uv, capa, f);
  s.rel = texture(tRelieve, vec3(s.uv, capa)).rgb;
  s.fuerza = rel; s.rug = s.rel.b;
  return s;
}
vec3 relieve(vec3 N, vec3 p, vec2 uv, vec3 t, float fuerza) {
  vec3 q0 = dFdx(p), q1 = dFdy(p); vec2 s0 = dFdx(uv), s1 = dFdy(uv);
  vec3 q1p = cross(q1, N), q0p = cross(N, q0);
  vec3 T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y;
  float det = max(dot(T, T), dot(B, B));
  if (det < 1e-12) return N;
  vec3 m = vec3((t.xy * 2. - 1.) * fuerza, 1.);
  float k = inversesqrt(det);
  return normalize(T * m.x * k + B * m.y * k + N);
}
Sup sup;
`;

/** Un único material para todo lo que sale de Malla. `capa` separa superficies casi coplanares. */
export function materialMuros(mats: Materiales, capa = 0) {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, side: DoubleSide });
  if (capa) { m.polygonOffset = true; m.polygonOffsetFactor = -capa; m.polygonOffsetUnits = -capa; }
  m.onBeforeCompile = (s) => {
    s.uniforms.tGrano = { value: mats.grano };
    s.uniforms.tRelieve = { value: mats.relieve };
    s.uniforms.tOrto = { value: mats.orto };
    s.uniforms.uOrto = { value: new Vector4(...(ORTO.casco as [number, number, number, number])) };
    s.uniforms.tLejos = { value: mats.lejos };
    s.uniforms.uLejos = { value: new Vector4(...(ORTO.lejos as [number, number, number, number])) };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + GLSL_V)
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= vColor.rgb;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAsp = aspecto; vMun = position; vNor = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL)
      .replace('#include <color_fragment>', '#include <color_fragment>\nsup = superficie(diffuseColor.rgb, vAsp, vMun, normalize(vNor)); diffuseColor.rgb = sup.c;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(sup.rug, 0.05, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = sup.met;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (sup.fuerza > 0.) normal = relieve(normal, -vViewPosition, sup.uv, sup.rel, sup.fuerza);');
  };
  m.customProgramCacheKey = () => 'muros2';
  return m;
}

// En el archivo único, `data-de` apunta a la copia ligera ya incrustada para no repetirla.
const incrustado = (id: string): string | undefined => { const e = document.getElementById(id); return e?.dataset.de ? incrustado(e.dataset.de) : e?.textContent || undefined; };
const ruta = (n: string) => incrustado('mat-' + n.replace(/\W/g, '-')) || `${import.meta.env.BASE_URL}mat/${n}`;

async function imagen(n: string): Promise<HTMLImageElement> {
  const i = new Image();
  i.src = ruta(n);
  await i.decode();
  return i;
}

async function pila(talla: number, letra: string, anis: number): Promise<DataArrayTexture> {
  const datos = new Uint8Array(talla * talla * 4 * CAPAS);
  const lienzo = document.createElement('canvas'); lienzo.width = lienzo.height = talla;
  const g = lienzo.getContext('2d', { willReadFrequently: true })!;
  const ims = await Promise.all(Array.from({ length: CAPAS }, (_, i) => imagen(`${talla}/${letra}${i}.webp`)));
  ims.forEach((im, i) => {
    // Las filas se dan la vuelta para que "arriba" de la foto sea "arriba" en el muro.
    g.setTransform(1, 0, 0, -1, 0, talla); g.drawImage(im, 0, 0, talla, talla);
    datos.set(g.getImageData(0, 0, talla, talla).data, i * talla * talla * 4);
  });
  const t = new DataArrayTexture(datos, talla, talla, CAPAS);
  t.format = RGBAFormat; t.type = UnsignedByteType;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = LinearMipmapLinearFilter; t.magFilter = 1006;
  t.generateMipmaps = true; t.anisotropy = anis; t.needsUpdate = true;
  return t;
}

export async function cargarMateriales(ligero: boolean, gl?: WebGLRenderer): Promise<Materiales> {
  const talla = ligero || document.getElementById('datos-pueblo') ? 512 : 1024, anis = ligero ? 4 : Math.min(8, gl?.capabilities.getMaxAnisotropy() ?? 8);
  const foto = async (n: string, flip: boolean) => {
    const t = new Texture(await imagen(`${talla}/${n}.webp`));
    t.colorSpace = SRGBColorSpace; t.flipY = flip; t.anisotropy = anis; t.needsUpdate = true;
    return t;
  };
  const [grano, relieve, cielo, orto, lejos] = await Promise.all([pila(talla, 'c', anis), pila(talla, 'n', anis), foto('cielo', true), foto('orto', false), foto('lejos', false)]);
  return { grano, relieve, cielo, orto, lejos };
}
