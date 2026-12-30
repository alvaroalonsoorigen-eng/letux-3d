import { baja } from '../baja';
import { DataArrayTexture, DoubleSide, LinearMipmapLinearFilter, MeshStandardMaterial, RGBAFormat, RepeatWrapping, SRGBColorSpace, Texture, UnsignedByteType, Vector4, type WebGLRenderer } from 'three';

import ORTO from './orto.json';
import { TACTIL } from '../entrada';
import Apila from './apila.worker?worker&inline';

/** Capas fotográficas de Poly Haven (CC0), en el mismo orden que scripts/materiales.py. */
const CAPAS = 15;

export type Materiales = { grano: DataArrayTexture; relieve: DataArrayTexture; cielo: Texture; orto: Texture; lejos: Texture };

const GLSL_V = `
// Formato compacto de scripts/cocer.mjs: tipo de material, giro del suelo y, en los muros, sus metros a lo largo y a lo alto.
attribute float tipo;
attribute float giro;
attribute vec4 muro;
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
uniform sampler2DArray tGrano2;
uniform sampler2DArray tRelieve2;
uniform float u2k;
// Capas que tienen versión de alta definición: revoco, mampostería, hormigón y enfoscado gris.
float fina(float c) { return c == 2. ? 0. : c == 3. ? 1. : c == 8. ? 2. : c == 0. ? 3. : -1.; }
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y);
}
float nubes(vec2 p) { return ruido(p) * 0.5 + ruido(p * 2.1 + 7.) * 0.3 + ruido(p * 4.3 + 19.) * 0.2; }
#ifdef LIGERO
#define nubes(p) ruido((p) * 1.3)
#endif
uniform float uT;
// Piezas de w x h metros: xy dentro de la pieza, z cercanía a la junta (0 junta, 1 pieza), w número al azar.
vec4 pieza(vec2 p, vec2 t, float junta) {
  vec2 q = p / t, id = floor(q), f = (q - id) * t, b = min(f, t - f);
  float e = min(b.x, b.y), g = max(fwidth(p.x), fwidth(p.y));
  float k = smoothstep(junta * 0.5 - g * 0.5, junta * 0.5 + g * 0.8 + 0.002, e);
  return vec4(f, mix(k, 0.88, smoothstep(0.02, 0.09, g)), h21(id));
}
vec2 gira(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c * p.x + s * p.y, -s * p.x + c * p.y); }
struct Sup { vec3 c; vec3 rel; float fuerza; float rug; float met; vec2 uv; };
vec3 grano(vec2 uv, float capa, float fuerza) {
  vec3 g; float k2 = u2k > 0.5 ? fina(capa) : -1.;
  if (k2 >= 0.) g = texture(tGrano2, vec3(uv, k2)).rgb; else g = texture(tGrano, vec3(uv, capa)).rgb;
  g = 2.5 * pow(g, vec3(2.2));
  return mix(vec3(1.), g, fuerza);
}
vec3 relie(vec2 uv, float capa) {
  float k2 = u2k > 0.5 ? fina(capa) : -1.;
  return k2 >= 0. ? texture(tRelieve2, vec3(uv, k2)).rgb : texture(tRelieve, vec3(uv, capa)).rgb;
}
// Mezcla dos encuadres de la misma foto con una máscara lenta: así no se nota que se repite.
vec3 granoVario(vec2 uv, float capa, float fuerza) {
  float k = smoothstep(0.35, 0.65, ruido(uv * 0.63 + 3.));
  return mix(grano(uv, capa, fuerza), grano(uv.yx * vec2(0.83, -0.83) + 0.37, capa, fuerza), k);
}
// Materiales de los monumentos (tipos 41 a 48): los usan iglesia.ts, palacio.ts y ermita.ts. a.w es la cota de la calle.
Sup iglesia(vec3 c, vec4 a, vec3 w, vec3 n, float tipo) {
  Sup s; s.rel = vec3(0.5, 0.5, 0.9); s.fuerza = 0.; s.rug = 0.93; s.met = 0.; s.uv = a.xy;
  float u = a.x, v = a.y, fb = max(fwidth(u), fwidth(v)) * 0.7; vec2 q = a.xy;
  if (tipo > 47.5) {
    // Mampostería de piedra rodada y partida (48): cada piedra con su forma y su tono, tendel ancho y sin dibujo que se repita.
    vec2 g = vec2(u / 0.31, v / 0.145) + 0.5 * (vec2(ruido(q * 1.9), ruido(q * 1.9 + 9.)) - 0.5), b = floor(g), e = g - b, id = b, ce = vec2(0.);
    float f1 = 9., f2 = 9.;
    for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) {
      vec2 k = vec2(float(i), float(j)), o = k + 0.5 + 0.62 * (vec2(h21(b + k + 1.3), h21(b + k + 7.9)) - 0.5) - e; float d = dot(o * vec2(1., 1.12), o * vec2(1., 1.12)) * (0.8 + 0.5 * h21(b + k + 4.4));
      if (d < f1) { f2 = f1; f1 = d; id = b + k; ce = o; } else if (d < f2) f2 = d;
    }
    float nit = smoothstep(0.075, 0.015, fb), r1 = h21(id + 3.), r2 = h21(id + 17.), bd = sqrt(f2) - sqrt(f1) + 0.14 * (ruido(q * 17.) - 0.5), pz = smoothstep(0.08 - fb * 3., 0.17 + fb * 3., bd);
    vec3 to = mix(vec3(0.84, 0.81, 0.78), vec3(1.14, 1.11, 1.07), r1); to = mix(to, vec3(1.24, 1.26, 1.28), step(0.93, r2)); to = mix(to, to * vec3(1.03, 0.93, 0.82), step(r2, 0.2));
    vec3 cl = c * to * (0.84 + 0.22 * nubes(q * 5. + r1 * 9.) + 0.12 * ruido(q * vec2(16., 30.))), mo = c * vec3(0.8, 0.79, 0.79) * (0.92 + 0.16 * ruido(q * 26.));
    s.c = mix(c * 0.93, mix(mo, cl, pz), nit) * (0.9 + 0.2 * nubes(q * 0.33 + 5.)); s.c *= 1. - 0.2 * nit * (1. - pz) * smoothstep(0.1, -0.25, ce.y);
    s.rel = vec3(0.5 - 0.3 * nit * normalize(ce + 1e-3) * vec2(1., 1.) * smoothstep(0.42, 0.1, bd) * step(0.05, bd) + 0.12 * nit * (vec2(ruido(q * 23.), ruido(q * 23. + 7.)) - 0.5), 0.85); s.fuerza = 1.1;
    float h = v - a.w; s.c *= mix(vec3(1.), vec3(0.7, 0.655, 0.61), smoothstep(2.3, 1.5, h + 0.9 * (nubes(vec2(u * 0.7, v)) - 0.5)) * (0.7 + 0.3 * ruido(q * 2.1))); s.c *= mix(0.74, 1., smoothstep(-0.02, 0.2, h));
    return s;
  }
  if (tipo > 45.5) {
    // Ladrillo cara vista del Ayuntamiento (46, a soga; 47, a sardinel): 24 x 5 cm, esmaltado, con llaga clara rehundida.
    bool de = tipo > 46.5; float hil = 0.06, fila = de ? 0. : floor(v / hil), lar = de ? hil : 0.25, uu = u + mod(fila, 2.) * 0.125;
    vec2 id = vec2(floor(uu / lar), fila), f2 = vec2(fract(uu / lar) * lar, de ? 0.03 : fract(v / hil) * hil), bo = min(f2, vec2(lar, hil) - f2);
    float nit = smoothstep(0.0145, 0.005, fb), lad = smoothstep(0.0035 - fb, 0.0065 + fb, min(bo.x, bo.y) + 0.0015 * (ruido(q * 60.) - 0.5)), r1 = h21(id + 3.), r2 = h21(id + 17.);
    vec3 cl = c * mix(vec3(0.72, 0.7, 0.72), vec3(1.2, 1.16, 1.1), r1) * mix(vec3(1.), vec3(0.62, 0.6, 0.66), step(0.94, r2)) * (0.92 + 0.16 * ruido(q * vec2(22., 60.)));
    vec3 mo = vec3(0.42, 0.33, 0.23) * (0.85 + 0.3 * ruido(q * 24.));
    s.c = mix(mix(c, mo, 0.24), mix(mo, cl, lad), nit) * (0.86 + 0.26 * nubes(q * 0.45));
    s.rel = vec3(0.5 + 0.34 * nit * (f2.x < 0.0095 ? -1. : f2.x > lar - 0.0095 ? 1. : 0.) + nit * 0.05 * (r1 - 0.5), 0.5 + (de ? 0. : 0.34 * nit * (f2.y < 0.0095 ? -1. : f2.y > hil - 0.0095 ? 1. : 0.)) + nit * 0.05 * (r2 - 0.5), 0.9); s.fuerza = 0.9; s.rug = mix(0.6, mix(0.95, 0.46, lad), nit);
    return s;
  }
  if (tipo < 41.5) {
    // Sillería de arenisca: dos hiladas por cada 92 cm, llagas desiguales y cada bloque con su propio encuadre del grano.
    float par = floor(v / 0.92), alt = 0.4 + 0.12 * h21(vec2(par, 5.)), vv = v - par * 0.92, arriba = step(alt, vv);
    float fila = par * 2. + arriba, hf = arriba > 0.5 ? 0.92 - alt : alt, y = arriba > 0.5 ? vv - alt : vv;
    float an = 0.68 + 0.32 * h21(vec2(fila, 3.)), uu = u / an + 7. * h21(vec2(fila, 7.)), k = floor(uu);
    float j0 = k + 0.5 * (h21(vec2(k, fila)) - 0.5), j1 = k + 1. + 0.5 * (h21(vec2(k + 1., fila)) - 0.5);
    if (uu < j0) { k -= 1.; j1 = j0; j0 = k + 0.5 * (h21(vec2(k, fila)) - 0.5); }
    else if (uu > j1) { k += 1.; j0 = j1; j1 = k + 1. + 0.5 * (h21(vec2(k + 1., fila)) - 0.5); }
    vec2 id = vec2(k, fila), xy = vec2((uu - j0) * an, y), tam = vec2((j1 - j0) * an, hf), bo = min(xy, tam - xy);
    float r1 = h21(id + 1.7), r2 = h21(id + 9.3), r3 = h21(id + 4.1), nit = smoothstep(0.14, 0.02, fb);
    float abre = 0.004 + 0.007 * smoothstep(0.62, 0.8, ruido(q * 1.1 + 5.)), dj = min(bo.x, bo.y) + 0.012 * (ruido(q * 9.) - 0.5) * smoothstep(0.03, 0., min(bo.x, bo.y)) - 0.012 * smoothstep(0.7, 0.86, ruido(q * 3.7 + 2.)) * smoothstep(0.05, 0., min(bo.x, bo.y));
    float pz = smoothstep(abre - fb, abre + 0.008 + fb, dj);
    vec3 to = mix(vec3(0.88, 0.84, 0.8), vec3(1.1, 1.08, 1.04), r1);
    to = mix(to, to * vec3(1.03, 0.94, 0.88), step(0.78, r2)); to = mix(to, to * vec3(1.05, 1.06, 1.05), step(r2, 0.16));
    vec2 gq = (r3 > 0.5 ? xy : -xy) + vec2(r1, r2) * 23.;
    float veta = ruido(vec2(gq.x * 1.3, gq.y * 13.)), mancha = nubes(gq * 2.3), poro = smoothstep(0.7, 0.88, ruido(gq * 34.)) * smoothstep(0.02, 0.004, fb);
    vec3 cl = c * mix(vec3(1.), to, 0.35 + 0.65 * nit) * (0.86 + 0.2 * mancha + 0.09 * veta) * mix(vec3(1.), grano(gq / 1.3, 8., 0.55), nit);
    cl *= 1. - 0.13 * poro; cl *= 0.93 + 0.12 * nubes(q * 0.28 + 3.);
    s.c = mix(cl * 0.96, mix(c * vec3(0.5, 0.46, 0.42), cl, pz), nit);
    vec2 g = vec2(xy.x < tam.x * 0.5 ? -1. : 1., y < hf * 0.5 ? -1. : 1.) * step(bo, vec2(0.02)) * nit;
    s.rel = vec3(0.5 + 0.34 * g + 0.16 * vec2(ruido(gq * 21.) - 0.5, ruido(gq * 21. + 9.) - 0.5) * smoothstep(0.03, 0.006, fb), 0.9); s.fuerza = 0.9;
    float h = v - a.w, pieS = smoothstep(1.3, 0.1, h - 0.7 * nubes(vec2(u * 0.8, v * 0.7)));
    float pat = smoothstep(0.52, 0.74, nubes(q * 0.55 + 11.)) * (0.35 + 0.65 * ruido(q * 6.)); s.c *= mix(vec3(1.), vec3(0.8, 0.77, 0.75), pat * 0.7); s.c *= mix(vec3(1.), vec3(0.68, 0.64, 0.61), pieS * (0.55 + 0.5 * ruido(q * vec2(2.3, 3.1)))); s.c *= mix(0.78, 1., smoothstep(-0.02, 0.16, h));
    return s;
  }
  if (tipo < 42.5) {
    // Ladrillo aragonés: 30 x 4,2 cm con tendel claro de yeso.
    float hil = 0.056, fila = floor(v / hil), uu = u + mod(fila, 2.) * 0.15 + 0.03 * h21(vec2(fila, 2.));
    vec2 id = vec2(floor(uu / 0.31), fila), f2 = vec2(fract(uu / 0.31) * 0.31, fract(v / hil) * hil), bo = min(f2, vec2(0.31, hil) - f2);
    float nit = smoothstep(0.022, 0.005, fb), lad = smoothstep(0.0035 - fb, 0.008 + fb, min(bo.x, bo.y) + 0.003 * (ruido(q * 30.) - 0.5)), r1 = h21(id + 3.);
    vec3 cl = c * mix(vec3(0.84, 0.8, 0.78), vec3(1.12, 1.1, 1.06), r1) * (0.9 + 0.2 * ruido(q * vec2(16., 40.)));
    vec3 mo = mix(c, vec3(0.6, 0.49, 0.37), 0.6) * 0.92;
    s.c = mix(mix(c, mo, 0.18) * (0.9 + 0.2 * ruido(q * vec2(4., 16.))), mix(mo, cl, lad), nit) * (0.8 + 0.34 * nubes(q * 0.6));
    s.rel = vec3(0.5, 0.5 + 0.3 * nit * (f2.y < 0.009 ? -1. : f2.y > hil - 0.009 ? 1. : 0.), 0.9); s.fuerza = 0.8;
    return s;
  }
  if (tipo < 43.5) {
    // Piedra labrada de la portada: grano fino, tono vivo, líquenes en lo que mira al cielo y sombra bajo los vuelos.
    float m1 = 0.5 * (nubes(w.xy * 2.1) + nubes(w.zy * 2.1 + 5.)), m2 = 0.5 * (ruido(w.xy * 17.) + ruido(w.zy * 17. + 3.));
    s.c = c * (0.8 + 0.3 * m1 + 0.1 * m2) * grano(vec2(w.x - w.z, w.y * 1.4) / 1.5, 8., 0.4);
    s.c *= 1. - 0.12 * smoothstep(0.62, 0.8, 0.5 * (ruido(w.xy * 42.) + ruido(w.zy * 42.))) * smoothstep(0.02, 0.004, fb);
    s.c = mix(s.c, s.c * vec3(0.66, 0.64, 0.6), smoothstep(0.45, 0.9, n.y) * (0.45 + 0.75 * m1)); s.c *= 1. - 0.16 * smoothstep(0.3, 0.9, -n.y);
    s.c *= mix(vec3(0.8, 0.76, 0.72), vec3(1.), smoothstep(0.05, 0.8, v - a.w + 0.5 * m1));
    return s;
  }
  if (tipo < 44.5) {
    // Tablón de madera: vetas a lo largo, alguna aguada más oscura y nudos sueltos.
    float t0 = floor(u * 5.) * 3.7, v1 = ruido(vec2(u * 62. + 1.6 * ruido(vec2(u * 6., v * 1.7)), v * 1.6 + t0)), v2 = ruido(vec2(u * 170., v * 4. + t0));
    vec2 nq = vec2(u * 5., v * 0.95 + t0), ni = floor(nq), nf = (fract(nq) - vec2(0.3 + 0.4 * h21(ni), 0.5)) * vec2(1., 3.2); float nudo = step(0.62, h21(ni + 8.)) * smoothstep(0.13, 0.05, length(nf));
    float cer = smoothstep(0.02, 0.004, fb);
    s.c = c * mix(1., 0.72 + 0.4 * v1 + 0.14 * v2, 0.35 + 0.65 * cer) * (0.88 + 0.22 * nubes(vec2(u * 3., v * 0.7) + t0));
    s.c = mix(s.c, s.c * vec3(0.5, 0.42, 0.36), nudo * 0.8);
    s.rel = vec3(0.5 + 0.22 * (v1 - 0.5) * cer, 0.5, 0.7); s.fuerza = 0.7; s.rug = 0.72;
    return s;
  }
  // Cornisa de piezas aplantilladas puestas de canto: junta fina cada 7 cm.
  float ps = 0.072, k = floor(u / ps), x = fract(u / ps) * ps, nit = smoothstep(0.03, 0.006, fb), ju = smoothstep(0.002 - fb, 0.008 + fb, min(x, ps - x));
  float m1 = 0.5 * (nubes(w.xy * 1.7) + nubes(w.zy * 1.7 + 5.));
  s.c = c * (0.82 + 0.28 * m1) * mix(1., 0.82 + 0.3 * h21(vec2(k, 3.)), nit) * mix(1. - 0.08, mix(0.52, 1., ju), nit) * (0.94 + 0.1 * ruido(vec2(u * 40., v * 25.)));
  s.c = mix(s.c, s.c * vec3(0.66, 0.64, 0.6), smoothstep(0.5, 0.95, n.y) * (0.4 + 0.7 * m1)); s.c *= 1. - 0.12 * smoothstep(0.3, 0.9, -n.y);
  s.rel = vec3(0.5 + 0.3 * nit * (x < 0.011 ? -1. : x > ps - 0.011 ? 1. : 0.), 0.5, 0.9); s.fuerza = 0.8;
  return s;
}
Sup superficie(vec3 c, vec4 a, vec3 w, vec3 n) {
  Sup s; s.c = c; s.rel = vec3(0.5, 0.5, 0.9); s.fuerza = 0.; s.rug = 0.9; s.met = 0.; s.uv = vec2(0.);
  float tipo = floor(a.z + 0.5);
  if (tipo > 40.5) return iglesia(c, a, w, n, tipo);
  if (tipo > 0.5) {
    float u = a.x, v = a.y, pie = a.w, L = 1e3;
    float esq = floor(tipo / 10.); tipo -= esq * 10.;
    // 37: revoco deteriorado de una casa en uso, con pocas calvas; el 7 a secas es el de las ruinas.
    bool leve = esq > 2.5 && tipo > 6.5; if (leve) esq = 0.;
    if (esq > 0.5) { L = a.w; pie = -999.; }
    vec2 q = vec2(u, v);
    float capa = 0., t = 2.4, f = 0.9, rel = 0.8;
    if (tipo == 1.) { capa = 2.; t = 2.6; f = 0.62; rel = 1.0; if (esq < 0.5) q.x += floor(h21(vec2(floor(v / 2.6), 7.)) * 5.) * 0.52; }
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
    // Los agujeros negros de la foto se quedan en picaduras del tono de la piedra.
    if (tipo == 1. && capa == 0.) g = max(g, vec3(0.3));
    s.c = c * g;
    s.rel = relie(s.uv, capa).rgb;
    if (revoco) {
      s.c *= 0.93 + 0.13 * nubes(q * 0.7);
      if (tipo == 7.) {
        // Revoco viejo: asoma la mampostería por donde se ha caído, más cerca del suelo.
        float alto = pie > -900. ? clamp((v - pie) / 4., 0., 1.) : 0.6;
        float k = nubes(q * vec2(0.9, 1.1) + 11.) + (leve ? 0.03 - alto * 0.1 : 0.16 - alto * 0.2);
        float borde = smoothstep(0.57, 0.6, k);
        vec3 piedra = vec3(0.47, 0.36, 0.23) * grano(q / 2.3, 3., 1.);
        s.c = mix(s.c * mix(1., 0.75, smoothstep(0.5, 0.57, k)), piedra, borde);
        s.rel = mix(s.rel, relie(q / 2.3, 3.).rgb, borde);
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
      float nit = smoothstep(0.02, 0.005, fwidth(v)), fb = max(fwidth(u), fwidth(v)) * 0.6;
      vec2 bo = min(f2, vec2(0.25, hil) - f2);
      float lad = smoothstep(0.002 - fb, 0.0065 + fb, min(bo.x, bo.y));
      vec3 cl = c * (0.86 + 0.26 * h21(id)) * mix(vec3(1.), grano(q / 1.1, 0., 1.), 0.6);
      vec3 mo = c.r > 0.25 && c.r > c.g * 2.5 ? vec3(0.62, 0.55, 0.46) : mix(c * 0.45, vec3(0.2, 0.18, 0.16), 0.4);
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
  float gir = a.y / 40., dis = distance(w, cameraPosition);
  if (m == 7) {
    // Adoquín de doble T a ras de calle: cada pieza con su tono y la junta con tierra.
    vec2 p = gira(w.xz, gir); float fila = floor(p.y / 0.1);
    p.x += mod(fila, 2.) * 0.1 + 0.014 * (abs(fract(p.y / 0.1) - 0.5) * 4. - 1.);
    vec4 z = pieza(p, vec2(0.2, 0.1), 0.007);
    s.uv = w.xz / 1.1;
    vec3 t1 = c * (0.76 + 0.42 * z.w) * mix(vec3(1.), vec3(1.08, 0.97, 0.9), h21(vec2(z.w, 3.)));
    t1 *= grano(s.uv, 8., 0.85) * (0.84 + 0.3 * nubes(w.xz * 0.5));
    s.c = mix(vec3(0.17, 0.145, 0.115), t1, z.z);
    vec2 g = (z.xy / vec2(0.2, 0.1) - 0.5) * 2.;
    s.rel = vec3(0.5 + 0.42 * sign(g) * smoothstep(0.82, 1., abs(g)), relie(s.uv, 8.).b);
    s.fuerza = 0.9 * smoothstep(30., 8., dis); s.uv = p; s.rug = 0.93; return s;
  }
  if (m == 18 || m == 19) {
    // Losa de árido lavado de la plaza (60 x 40 cm, junta fina con tierra y hierba) y losa abujardada de la acera.
    vec2 p = gira(w.xz, gir), t = vec2(0.6, 0.4);
    if (m == 19) p.x += mod(floor(p.y / t.y), 2.) * 0.3;
    float temb = ruido(p * 2.3 + 5.) - 0.5;
    vec4 z = pieza(p + 0.006 * temb, t, m == 18 ? 0.005 + 0.006 * smoothstep(0.45, 0.8, ruido(p * 3.1)) : 0.011);
    s.uv = w.xz / 1.2;
    vec3 fo = grano(s.uv, 8., m == 18 ? 0.55 : 0.9);
    float an = max(fwidth(w.x), fwidth(w.z));
    vec3 t1 = c * (0.9 + 0.17 * z.w) * fo;
    if (m == 18) {
      // Chinas a la vista: granos claros, oscuros y del color de la masa, de 5 a 9 mm.
      vec2 q = w.xz * 125., ig = floor(q); float mejor = 9., cual = 0.;
#ifdef LIGERO
      vec2 o0 = ig + 0.25 + 0.5 * vec2(h21(ig), h21(ig + 31.)); mejor = distance(q, o0); cual = h21(ig + 7.);
#else
      if (an < 0.012) for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 k = ig + vec2(i, j); float dd = distance(q, k + vec2(h21(k), h21(k + 31.))); if (dd < mejor) { mejor = dd; cual = h21(k + 7.); } }
#endif
      vec3 china = cual < 0.3 ? c * 1.32 + 0.03 : cual < 0.48 ? c * vec3(0.62, 0.6, 0.6) : cual < 0.62 ? mix(c, vec3(0.34, 0.3, 0.26), 0.6) : c * (0.92 + 0.2 * h21(ig));
      t1 = mix(t1, mix(c * 0.8, china, smoothstep(0.62, 0.38, mejor)) * fo * (0.9 + 0.17 * z.w), 0.85 * smoothstep(0.0065, 0.0015, an));
      t1 *= mix(0.93 + 0.14 * ruido(w.xz * 38.), 1., smoothstep(0.02, 0.05, an));
    } else t1 *= mix(1., 0.86 + 0.28 * h21(floor(w.xz * 240.)), smoothstep(9., 2., dis));
    // Desgaste, cercos de agua, polvo en los bordes y alguna pieza cambiada.
    float n1 = nubes(w.xz * 0.45 + 9.);
    t1 *= 0.86 + 0.26 * n1; t1 = mix(t1, t1 * vec3(0.74, 0.71, 0.66), smoothstep(0.6, 0.78, nubes(w.xz * 1.3 + 40.)) * 0.6);
    t1 = mix(t1, vec3(0.4, 0.33, 0.24), 0.28 * smoothstep(0.5, 0.75, nubes(w.xz * 0.8 + 71.)));
    if (z.w > 0.965) t1 *= vec3(1.12, 1.1, 1.07);
    vec3 ju = mix(vec3(0.17, 0.14, 0.105), vec3(0.115, 0.115, 0.06), smoothstep(0.62, 0.74, ruido(w.xz * 1.9 + 23.)));
    // La junta es tierra: ensucia un par de centímetros a cada lado.
    vec2 bj = min(z.xy, t - z.xy); float borde = min(bj.x, bj.y);
    t1 *= mix(1., 0.72 + 0.28 * smoothstep(0., 0.022, borde), 0.75 * smoothstep(0.03, 0.006, an));
    s.c = mix(ju, t1, mix(z.z, 1., smoothstep(0.004, 0.03, an) * 0.55));
    vec2 g = (z.xy / t - 0.5) * 2., bo = 1. - 0.02 / t;
    vec3 rr = relie(s.uv, 8.).rgb;
    s.rel = vec3(0.5 + (rr.xy - 0.5) * 0.8 + 0.4 * sign(g) * smoothstep(bo, vec2(1.), abs(g)), rr.b);
    s.fuerza = 0.75 * smoothstep(40., 8., dis); s.rug = 0.9; return s;
  }
  if (m == 23) {
    // Granito: cristales de feldespato, cuarzo y mica.
    vec2 q = plano * 210.; float k1 = h21(floor(q)), k2 = h21(floor(q * 0.55 + 9.)), an = max(fwidth(plano.x), fwidth(plano.y));
    vec3 g = c * mix(1., (k1 < 0.17 ? 0.42 : k1 > 0.8 ? 1.32 : 1.) * (k2 < 0.12 ? 0.62 : 1.), smoothstep(0.006, 0.0015, an));
    s.uv = plano / 1.1; s.c = g * grano(s.uv, 8., 0.45) * (0.9 + 0.18 * nubes(plano * 2.3)); s.rel = relie(s.uv, 8.); s.fuerza = 0.35; s.rug = 0.6; return s;
  }
  if (m == 24) {
    // Chapa perforada al tresbolillo.
    float an2 = atan(n.z, n.x) * 0.185; vec2 q = vec2(an2, w.y) / vec2(0.0125, 0.011); q.x += 0.5 * mod(floor(q.y), 2.);
    float ag = smoothstep(0.3, 0.2, length(fract(q) - 0.5)), nit = smoothstep(0.9, 0.25, max(fwidth(q.y), 0.));
    s.c = mix(c * 0.72, mix(c, c * 0.1, ag), nit); s.rug = 0.5; s.met = 0.3; return s;
  }
  if (m == 20) {
    // Agua: fondo claro de gresite, reflejos que se mueven y superficie rizada.
    vec2 p = w.xz * 1.7 + 0.35 * vec2(sin(uT * 0.7 + w.z * 1.3), cos(uT * 0.6 + w.x * 1.1));
    float k1 = abs(ruido(p + uT * 0.12) - 0.5), k2 = abs(ruido(p * 1.9 - uT * 0.17 + 5.) - 0.5);
    float ca = pow(1. - min(1., (k1 + k2) * 1.7), 3.);
    vec4 z = pieza(w.xz + 0.012 * vec2(k1, k2) * 10., vec2(0.05), 0.004);
    s.c = c * mix(1., 0.9 + 0.1 * z.z, smoothstep(12., 3., dis)) * (0.82 + 0.1 * z.w) + ca * vec3(0.2, 0.27, 0.25) * smoothstep(0.08, 0.35, c.g);
    s.uv = w.xz; s.rel = vec3(0.5 + 0.13 * vec2(ruido(p * 2.3 + uT * 0.5) - 0.5, ruido(p * 2.1 - uT * 0.45 + 9.) - 0.5), 0.05); s.fuerza = 1.; s.rug = mix(0.45, 0.07, smoothstep(0.08, 0.35, c.g)); return s;
  }
  if (m == 21) {
    vec2 q = fract(plano / vec2(0.166)); float li = step(0.05, min(q.x, q.y));
    s.c = mix(vec3(0.16, 0.18, 0.22), c, li); s.rug = 0.12; s.met = 0.2; return s;
  }
  if (m == 1) { capa = 6.; t = 2.2; f = 0.95; rel = 1.6; s.c *= 0.8 + 0.4 * nubes(w.xz * 0.5); }
  else if (m == 2) { capa = 7.; t = 1.6; f = 0.75; rel = 0.7; }
  else if (m == 3) { s.rug = 0.42; s.met = 0.35; s.c *= 0.9 + 0.2 * ruido(w.xz * 6. + w.y * 9.); return s; }
  else if (m == 4) { s.rug = 0.06; s.met = 0.; s.c *= 0.7 + 0.6 * nubes(plano * 0.8); return s; }
  else if (m == 5) { capa = 0.; t = 2.4; }
  else if (m == 6) { capa = 8.; t = 3.; f = 0.7; rel = 0.5;
    if (ny <= 0.7) w = vec3(plano.x, w.y, plano.y); // en los cantos, el dibujo sigue la cara y no se estira
    float p = nubes(w.xz * 0.16); s.c *= 0.86 + 0.26 * p; s.c *= 1. - 0.16 * smoothstep(0.56, 0.62, nubes(w.xz * 0.55 + 31.));
    s.c *= grano(w.xz / 4.6, 9., 0.32) * mix(1., 0.9, smoothstep(0.4, 0.75, ruido(w.xz * 1.7)));
    s.c *= mix(vec3(1.), vec3(0.8, 0.77, 0.72), smoothstep(0.52, 0.75, nubes(w.xz * 0.09 + 77.)));
    if (dis < 45.) {
      // Grietas finas, árido visto y parches de cemento, como en las losas reales.
      float nn = smoothstep(45., 18., dis), an = max(fwidth(w.x), fwidth(w.z));
#ifndef LIGERO
      // La grieta sigue el borde entre celdas irregulares: tramos casi rectos y quebrados, solo en algunas losas.
      float zona = smoothstep(0.54, 0.64, ruido(w.xz * 0.21 + 61.));
      if (zona > 0.01 && dis < 26.) {
        vec2 pg = w.xz * 0.38 + 0.05 * vec2(ruido(w.xz * 5.), ruido(w.xz * 5. + 31.)) + 0.1 * vec2(ruido(w.xz * 1.3), ruido(w.xz * 1.3 + 17.)), ig = floor(pg);
        float d1 = 9., d2 = 9.;
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
          vec2 q = ig + vec2(i, j); float dd = distance(pg, q + vec2(h21(q), h21(q + 57.)));
          if (dd < d1) { d2 = d1; d1 = dd; } else d2 = min(d2, dd);
        }
        s.c *= 1. - 0.4 * zona * smoothstep(22., 8., dis) * smoothstep(0.0022 + an * 0.3, 0.0004, (d2 - d1) * 0.5) * smoothstep(0.35, 0.6, ruido(w.xz * 0.9 + 3.));
      }
#endif
      float par = step(0.8, h21(floor(w.xz / vec2(2.3, 1.9) + 0.35 * ruido(w.xz * 0.6))));
      s.c *= mix(1., 0.9, par * nn);
      s.c *= mix(1., 0.84 + 0.32 * h21(floor(w.xz * 170.)), smoothstep(8., 1.5, dis));
      // Polvo de tierra que se posa a corros.
      s.c = mix(s.c, vec3(0.42, 0.34, 0.235), 0.42 * smoothstep(0.48, 0.74, nubes(w.xz * 0.23 + 53.) * 0.75 + 0.25 * ruido(w.xz * 2.6)) * nn);
      rel = 0.9;
    } }
  else if (m == 8) { capa = 9.; t = 3.; f = 0.7; rel = 0.6; s.c *= 0.88 + 0.22 * nubes(w.xz * 0.2); }
  else if (m == 9) {
    vec2 uo = (w.xz - uOrto.xy) / uOrto.zw;
    float enO = step(0., uo.x) * step(uo.x, 1.) * step(0., uo.y) * step(uo.y, 1.);
    float cerca = smoothstep(120., 15., distance(w, cameraPosition));
    vec3 o1 = textureGrad(tOrto, uo, dFdx(uo), dFdy(uo)).rgb;
    vec2 ul = (w.xz - uLejos.xy) / uLejos.zw;
    vec3 o = mix(texture(tLejos, ul).rgb, o1, enO);
    // Azules y violetas de la foto aérea (sombras, coches, toldos): a gris tierra.
    o = mix(o, dot(o, vec3(0.3, 0.6, 0.1)) * vec3(1.08, 1., 0.86), smoothstep(-0.01, 0.03, o.b - min(o.r, o.g) * 0.97));
    s.c = mix(o, mix(o, c, 0.6), cerca) * 0.95;
    float verde = smoothstep(0.0, 0.09, s.c.g - max(s.c.r, s.c.b) * 0.97);
    s.uv = w.xz / 2.;
    float lej = smoothstep(90., 10., distance(w, cameraPosition));
    vec3 hebra = granoVario(s.uv, 12., 0.85 * lej); hebra = mix(dot(hebra, vec3(0.3, 0.59, 0.11)) * vec3(1.04, 1.02, 0.74), hebra, 0.3);
    s.c *= mix(granoVario(s.uv, 11., 0.75 * lej), hebra, verde);
    s.rel = mix(texture(tRelieve, vec3(s.uv, 11.)).rgb, texture(tRelieve, vec3(s.uv, 12.)).rgb, verde);
    s.fuerza = 0.9 * lej; s.rug = 0.95; return s;
  }
  else if (m == 10 || m == 15) { s.rug = 0.8; s.c *= 0.75 + 0.5 * nubes(w.xz * 3. + w.y * 2.); return s; }
  else if (m == 11) { capa = 8.; t = 1.3; f = 0.6; rel = 0.4; }
  else if (m == 12) { s.rug = 0.5; s.c *= 0.96 + 0.06 * ruido(w.xz * 3. + w.y); return s; }
  else if (m == 13) { s.rug = 0.95; s.c *= 0.88 + 0.2 * sin(plano.x * 55.); return s; }
  else if (m == 16 || m == 17) {
    // Lamas: perfil curvo y ranura oscura, sin gastar geometría.
    // La ranura se ensancha y se aclara a la vez que se aleja: más fina que un píxel salía a rayas sueltas.
    float paso = m == 16 ? 0.052 : 0.085, y = w.y / paso, f1 = fract(y), fw = fwidth(y), nit = smoothstep(0.5, 0.15, fw), an = max(0.13, fw * 1.1);
    s.c *= mix(0.92, (1.02 - 0.5 * (0.13 / an) * smoothstep(an, 0., min(f1, 1. - f1))) * (0.95 + 0.07 * f1 * smoothstep(0.25, 0.1, fw)), nit);
    s.c *= 0.985 + 0.07 * (ruido(vec2(plano.x * 0.7, floor(y))) - 0.5) * smoothstep(0.25, 0.1, fw);
    s.uv = vec2(plano.x, y); s.rel = vec3(0.5, 0.5 + 0.38 * (f1 - 0.45) * 1.4, 0.5); s.fuerza = smoothstep(0.25, 0.1, fw); s.rug = 0.5; return s;
  }
  else if (m == 22) { capa = 14.; t = 0.9; f = 1.; rel = 1.5; }
  else if (m == 14) { capa = 8.; t = 0.9; f = 0.75; rel = 0.5; }
  s.uv = plano / t;
  s.c *= m == 1 || m == 2 || m == 7 ? grano(s.uv, capa, f) : granoVario(s.uv, capa, f);
  s.rel = relie(s.uv, capa).rgb;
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

const hueca = () => { const t = new DataArrayTexture(new Uint8Array(4), 1, 1, 1); t.needsUpdate = true; return t; };
/** Valores que comparten todos los materiales: reloj del agua y texturas de alta definición (se cargan al acercarse). */
export const comunes = { uT: { value: 0 }, u2k: { value: 0 }, tGrano2: { value: hueca() }, tRelieve2: { value: hueca() } };

/** Un único material para todo lo que sale de Malla. `capa` separa superficies casi coplanares. */
export function materialMuros(mats: Materiales, capa = 0) {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, side: DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, comunes); s.uniforms.uCapa = { value: capa * 0.0012 };
    s.uniforms.tGrano = fotoInicial('tGrano', mats.grano);
    s.uniforms.tRelieve = fotoInicial('tRelieve', mats.relieve);
    s.uniforms.tOrto = fotoInicial('tOrto', mats.orto);
    s.uniforms.uOrto = { value: new Vector4(...(ORTO.casco as [number, number, number, number])) };
    s.uniforms.tLejos = fotoInicial('tLejos', mats.lejos);
    s.uniforms.uLejos = { value: new Vector4(...(ORTO.lejos as [number, number, number, number])) };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uCapa;\n' + GLSL_V)
      // Adelanta la profundidad en proporción a la distancia. Con polygonOffset, el canto de los postes asomaba por delante de las señales.
      .replace('#include <project_vertex>', '#include <project_vertex>\nif (uCapa > 0.) { vec4 ade = projectionMatrix * vec4(mvPosition.xyz * (1. - uCapa), 1.); gl_Position.z = ade.z / ade.w * gl_Position.w; }')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= vColor.rgb;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAsp = tipo > 0.5 ? vec4(muro.xy / 400., tipo, muro.z < -32700. ? -999. : muro.z / 400.) : vec4(0., giro, tipo, 0.); vMun = (modelMatrix * vec4(position, 1.)).xyz; vNor = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL)
      .replace('#include <color_fragment>', '#include <color_fragment>\nsup = superficie(diffuseColor.rgb, vAsp, vMun, normalize(vNor)); diffuseColor.rgb = sup.c;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(sup.rug, 0.05, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = sup.met;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (sup.fuerza > 0.) normal = relieve(normal, -vViewPosition, sup.uv, sup.rel, sup.fuerza);');
  };
  if (TACTIL) m.defines = { ...m.defines, LIGERO: '' };
  m.customProgramCacheKey = () => 'muros29';
  return m;
}

// En el archivo único, `data-de` apunta a la copia ligera ya incrustada para no repetirla.
const incrustado = (id: string): string | undefined => { const e = document.getElementById(id); return e?.dataset.de ? incrustado(e.dataset.de) : e?.textContent || undefined; };
const ruta = (n: string) => incrustado('mat-' + n.replace(/\W/g, '-')) || `${import.meta.env.BASE_URL}mat/${n}${import.meta.env.MARCA}`;

async function imagen(n: string): Promise<HTMLImageElement> {
  const i = new Image(), u = URL.createObjectURL(new Blob([await baja(ruta(n))], { type: 'image/webp' }));
  try { i.src = u; await i.decode(); return i; } finally { URL.revokeObjectURL(u); }
}

/** Descomprime y apila las fotos en otro hilo, para que la página no se quede parada. */
function apilada(data: Uint8Array<ArrayBuffer>, talla: number, capas: number, anis: number) {
  const t = new DataArrayTexture(data, talla, talla, capas);
  t.format = RGBAFormat; t.type = UnsignedByteType; t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = 1006;
  t.generateMipmaps = true; t.anisotropy = anis; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null as unknown as Uint8Array<ArrayBuffer>; t.onUpdate = null; };
  return t;
}
/** Todas las fotos de materiales en pequeño, en una sola hoja. */
function hoja(anis: number): Promise<[DataArrayTexture, DataArrayTexture]> {
  const T = 256, n = T * T * 4 * CAPAS;
  return new Promise((ok, mal) => {
    const w = new Apila(); w.onerror = (e) => { w.terminate(); mal(new Error(e.message)); };
    w.onmessage = ({ data }: MessageEvent<ArrayBuffer | string>) => { w.terminate(); if (typeof data === 'string') mal(new Error(data)); else ok([apilada(new Uint8Array(data, 0, n), T, CAPAS, anis), apilada(new Uint8Array(data, n, n), T, CAPAS, anis)]); };
    // La baja la página, que ya la tiene pedida desde el principio, y se la pasa al otro hilo.
    baja(ruta('ini/hoja.webp')).then((b) => { const u = URL.createObjectURL(new Blob([b])); setTimeout(() => URL.revokeObjectURL(u), 60000); w.postMessage({ talla: T, urls: [u], hoja: CAPAS * 2 }); }, mal);
  });
}
function pila(talla: number, letra: string, anis: number, capas = Array.from({ length: CAPAS }, (_, i) => i)): Promise<DataArrayTexture> {
  return new Promise((ok, mal) => {
    const w = new Apila();
    w.onerror = (e) => { w.terminate(); mal(new Error(e.message)); };
    w.onmessage = ({ data }: MessageEvent<ArrayBuffer | string>) => {
      w.terminate();
      if (typeof data === 'string') { mal(new Error(data)); return; }
      const t = new DataArrayTexture(new Uint8Array(data), talla, talla, capas.length);
      t.format = RGBAFormat; t.type = UnsignedByteType;
      t.wrapS = t.wrapT = RepeatWrapping;
      t.minFilter = LinearMipmapLinearFilter; t.magFilter = 1006;
      t.generateMipmaps = true; t.anisotropy = anis; t.needsUpdate = true;
      t.onUpdate = () => { t.image.data = null as unknown as Uint8Array<ArrayBuffer>; t.onUpdate = null; };
      ok(t);
    };
    w.postMessage({ talla, urls: capas.map((i) => new URL(ruta(`${talla}/${letra}${i}.webp`), location.href).href) });
  });
}

/** Fotos que comparten todos los materiales: se entra con las ligeras y las nítidas ocupan su sitio al llegar. */
const FOTOS: Record<string, { value: Texture }> = {};
/** Al preparar un material se usa la foto que haya puesta. Antes se volvía a poner la ligera del principio, ya vaciada de memoria, y paredes y suelos salían negros de repente. */
const fotoInicial = (k: string, t: Texture) => (FOTOS[k] ??= { value: t });
const foto = (k: string, t: Texture) => { if (FOTOS[k]) FOTOS[k].value = t; else FOTOS[k] = { value: t }; return FOTOS[k]; };
/** Subir fotos a la tarjeta gráfica cuesta un tirón: se hace de una en una y mientras la persona está parada (como mucho 20 s de espera). */
const parada = (quieto: () => boolean) => new Promise<void>((ok) => { const t0 = performance.now(); let n = 0; const mira = () => { n = quieto() ? n + 1 : 0; if (n >= 4 || performance.now() - t0 > 20000) ok(); else setTimeout(mira, 100); }; mira(); });
/** Con la tarjeta gráfica llena, una foto grande se queda vacía sin avisar y paredes y hierba salían negras. Se lee su nivel más pequeño: si no hay nada, se sigue con la ligera. */
function llego(gl: WebGLRenderer, t: Texture): boolean {
  const g = gl.getContext() as WebGL2RenderingContext, w = (gl.properties.get(t) as { __webglTexture?: WebGLTexture }).__webglTexture, im = t.image as { width: number; height: number; depth?: number };
  if (!w || g.isContextLost()) return false;
  const fb = g.createFramebuffer(), antes = gl.getRenderTarget(), px = new Uint8Array(4), nivel = Math.floor(Math.log2(Math.max(im.width, im.height))), pila = t instanceof DataArrayTexture; let bien = true;
  g.bindFramebuffer(g.FRAMEBUFFER, fb);
  for (let i = 0; i < (pila ? im.depth ?? 1 : 1) && bien; i++) {
    if (pila) g.framebufferTextureLayer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, w, nivel, i); else g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, w, nivel);
    if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) break; // no se puede mirar: se da por buena
    g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); bien = px[0] + px[1] + px[2] > 6;
  }
  g.deleteFramebuffer(fb); gl.resetState(); gl.setRenderTarget(antes); return bien;
}
export async function cargarNitidas(gl: WebGLRenderer, quieto: () => boolean, pinta: () => void) {
  if (document.getElementById('datos-pueblo')) return;
  for (;;) try {
    const m = await plenas(TACTIL, gl);
    for (const [k, t] of [['tGrano', m.grano], ['tRelieve', m.relieve], ['tOrto', m.orto], ['tLejos', m.lejos]] as const) { await parada(quieto); gl.initTexture(t); if (!llego(gl, t)) { t.dispose(); continue; } const vieja = FOTOS[k]?.value; foto(k, t); vieja?.dispose(); pinta(); }
    m.cielo.dispose(); return;
  } catch { await new Promise((ok) => setTimeout(ok, 15000)); }
}

let fina: Promise<void> | null = null;
/** Santiago Mínguez y la plaza: revoco, piedra, hormigón y enfoscado a 2048 píxeles (1024 en el móvil). */
export function cargarFina(gl: WebGLRenderer, quieto: () => boolean) {
  if (fina || document.getElementById('datos-pueblo')) return;
  const talla = TACTIL ? 1024 : 2048;
  // Subir estas fotos a la tarjeta gráfica cuesta un tirón: se hace de una en una y mientras la persona está parada (como mucho 20 s de espera).
  const pausa = () => new Promise<void>((ok) => { const t0 = performance.now(); let n = 0; const mira = () => { n = quieto() ? n + 1 : 0; if (n >= 4 || performance.now() - t0 > 20000) ok(); else setTimeout(mira, 100); }; mira(); });
  fina = (async () => {
    const a = await pila(talla, 'c', 8, [2, 3, 8, 0]); await pausa(); gl.initTexture(a);
    const b = await pila(talla, 'n', 8, [2, 3, 8, 0]); await pausa(); gl.initTexture(b);
    if (!llego(gl, a) || !llego(gl, b)) { a.dispose(); b.dispose(); return; }
    comunes.tGrano2.value = a; comunes.tRelieve2.value = b; comunes.u2k.value = 1;
  })().catch(() => { /* sin alta definición se sigue con la normal */ });
}

/** Lo justo para entrar: la hoja de materiales y el terreno en pequeño. En el archivo de doble clic van ya las de siempre. */
export async function cargarMateriales(ligero: boolean): Promise<Materiales> {
  if (document.getElementById('datos-pueblo')) return plenas(ligero);
  const una = async (n: string, flip: boolean) => { const t = new Texture(await imagen(n)); t.colorSpace = SRGBColorSpace; t.flipY = flip; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const [[grano, relieve], cielo, orto, lejos] = await Promise.all([hoja(4), una('512/cielo.webp', true), una('ini/orto.webp', false), una('ini/lejos.webp', false)]);
  return { grano, relieve, cielo, orto, lejos };
}

async function plenas(ligero: boolean, gl?: WebGLRenderer): Promise<Materiales> {
  const talla = ligero || document.getElementById('datos-pueblo') ? 512 : 1024, anis = ligero ? 4 : Math.min(8, gl?.capabilities.getMaxAnisotropy() ?? 8);
  const foto = async (n: string, flip: boolean) => {
    const t = new Texture(await imagen(`${talla}/${n}.webp`));
    t.colorSpace = SRGBColorSpace; t.flipY = flip; t.anisotropy = anis; t.needsUpdate = true;
    return t;
  };
  const [grano, relieve, cielo, orto, lejos] = await Promise.all([pila(talla, 'c', anis), pila(talla, 'n', anis), foto('cielo', true), foto('orto', false), foto('lejos', false)]);
  return { grano, relieve, cielo, orto, lejos };
}
