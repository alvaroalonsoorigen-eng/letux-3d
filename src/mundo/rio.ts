// Lámina de agua de los ríos (Aguasvivas y Cámaras) sobre el trazado de OpenStreetMap. La anchura es orientativa.
import { alturaTerreno, azar, type Datos } from '../datos';
import { Malla, MAT, matiz, type V3 } from './malla';

export function mallaRio(d: Datos): Malla {
  const m = new Malla(), c = d.casco;
  const x1 = c.x0 + (c.nx - 1) * c.paso, z1 = c.z0 + (c.nz - 1) * c.paso;
  const dentroCasco = (x: number, z: number) => x > c.x0 + 1 && x < x1 - 1 && z > c.z0 + 1 && z < z1 - 1;
  // El barro de la orilla se corta antes de las calles y caminos.
  const pisada = (x: number, z: number) => d.calles.some((c) => {
    for (let k = 0; k + 5 < c.p.length; k += 3) {
      const ax = c.p[k], az = c.p[k + 2], ux = c.p[k + 3] - ax, uz = c.p[k + 5] - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1)));
      if (Math.hypot(x - ax - ux * t, z - az - uz * t) < c.ancho / 2 + 1.6) return true;
    }
    return false;
  });
  for (const r of d.cauces) {
    if (r.tipo !== 'river') continue;
    const semi = r.nombre === 'Aguasvivas' ? 2.6 : 1.8, pts: [number, number][] = [];
    for (let k = 0; k + 3 < r.p.length; k += 3) {
      const [ax, az, bx, bz] = [r.p[k], r.p[k + 2], r.p[k + 3], r.p[k + 5]], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2.5));
      for (let i = 0; i < n; i++) pts.push([ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n]);
    }
    // El trazado viene en tramos rectos: se redondean las esquinas para que las orillas no se quiebren.
    for (let v = 0; v < 3; v++) { const q = pts.map((p) => [...p] as [number, number]); for (let k = 1; k + 1 < pts.length; k++) pts[k] = [(q[k - 1][0] + q[k][0] * 2 + q[k + 1][0]) / 4, (q[k - 1][1] + q[k][1] * 2 + q[k + 1][1]) / 4]; }
    const tira = (w: number, sobre: number, color: string, orilla = false) => {
      const filas = pts.map(([x, z], k): V3[] => {
        const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, 
          // Cada orilla entra y sale por su cuenta, con curvas suaves: ni recta ni a tirones.
          onda = (q: number) => { const t = k / 3 + q, i = Math.floor(t), f = t - i, e = f * f * (3 - 2 * f); return azar(i * 3.1 + q) * (1 - e) + azar((i + 1) * 3.1 + q) * e; };
        return [-1, -0.5, 0, 0.5, 1].map((f): V3 => { const s = w * (0.78 + 0.4 * onda(f < 0 ? 7 : 19)) + (orilla ? 0.5 * (azar(k * 1.7 + f) - 0.5) : 0), px = x + nx * s * f, pz = z + nz * s * f; return [px, alturaTerreno(d, px, pz) + (orilla && Math.abs(f) === 1 ? -0.05 : sobre), pz]; });
      });
      for (let k = 0; k + 1 < filas.length; k++) {
        if (!dentroCasco(...pts[k]) || !dentroCasco(...pts[k + 1])) continue;
        for (let f = 0; f < 4; f++) if (!orilla || (!pisada((filas[k][f][0] + filas[k + 1][f + 1][0]) / 2, (filas[k][f][2] + filas[k + 1][f + 1][2]) / 2))) m.quad(filas[k][f], filas[k][f + 1], filas[k + 1][f + 1], filas[k + 1][f], matiz(color, azar(k * 5 + f), 0.02), [0, 1, 0]);
      }
    };
    // Barro húmedo que muere bajo la hierba del terreno, y encima el agua. La hierba de la ribera es la del propio terreno.
    m.con(MAT.tierra, () => tira(semi + 1.3, 0.05, '#5f5a43', true));
    m.con(MAT.agua, () => tira(semi, 0.09, '#46584a'));
  }
  return m;
}
