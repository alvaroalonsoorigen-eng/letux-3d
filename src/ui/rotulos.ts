/** Rótulos del mapa grande: cada nombre junto a su punto, sin pisar a otro nombre, a otro punto ni salirse. Común a todos los pueblos. */
export type Punto = { x: number; z: number; nombre: string };
export type Rotulo = { x: number; y: number; px: number; py: number; lineas: string[]; w: number; guia: boolean };
type Caja = [number, number, number, number];

/** Encuadre del mapa: los lugares con nombre y donde está la persona, con aire alrededor. */
export function encuadre(puntos: Punto[], yo: [number, number], w: number, h: number) {
  const xs = [...puntos.map((p) => p.x), yo[0]], zs = [...puntos.map((p) => p.z), yo[1]], x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const esc = Math.min((w - 90) / Math.max(120, x1 - x0), (h - 130) / Math.max(120, z1 - z0));
  return { esc, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 };
}

export function colocar(puntos: Punto[], a: (x: number, z: number) => [number, number], medir: (t: string) => number, w: number, h: number, vetadas: Caja[] = []): Rotulo[] {
  const L = 14, sitio = puntos.map((p) => a(p.x, p.z)), puestas: Caja[] = [...vetadas], salida: Rotulo[] = [];
  const choca = (c: Caja, k: number) => c[0] < 6 || c[1] < 6 || c[2] > w - 6 || c[3] > h - 6
    || puestas.some((q) => c[0] < q[2] + 3 && c[2] > q[0] - 3 && c[1] < q[3] + 2 && c[3] > q[1] - 2)
    || sitio.some(([x, y], i) => i !== k && c[0] < x + 6 && c[2] > x - 6 && c[1] < y + 6 && c[3] > y - 6);
  // Primero los que tienen más vecinos cerca: son los que menos sitios libres encuentran.
  const vecinos = sitio.map(([x, y]) => sitio.filter(([u, v]) => Math.hypot(u - x, v - y) < 70).length);
  for (const k of puntos.map((_, i) => i).sort((i, j) => vecinos[j] - vecinos[i])) {
    const [px, py] = sitio[k], t = puntos[k].nombre, ps = t.split(' ');
    // Un nombre largo se parte en dos renglones parecidos.
    let lineas = [t];
    if (medir(t) > 92 && ps.length > 1) { let m = Infinity; for (let i = 1; i < ps.length; i++) { const q = [ps.slice(0, i).join(' '), ps.slice(i).join(' ')], l = Math.max(medir(q[0]), medir(q[1])); if (l < m) { m = l; lineas = q; } } }
    const lw = Math.max(...lineas.map(medir)), lh = lineas.length * L;
    let hecho = false;
    for (const r of [9, 18, 30, 44, 60, 80]) {
      for (const g of [-90, 0, 180, 90, -45, -135, 45, 135]) {
        const c = Math.cos((g * Math.PI) / 180), s = Math.sin((g * Math.PI) / 180), x = px + c * (r + lw / 2) * (Math.abs(c) < 0.1 ? 0 : 1), y = py + s * (r + lh / 2) * (Math.abs(s) < 0.1 ? 0 : 1);
        const q: Caja = [x - lw / 2, y - lh / 2, x + lw / 2, y + lh / 2];
        if (choca(q, k)) continue;
        puestas.push(q); salida.push({ x, y, px, py, lineas, w: lw, guia: r > 12 }); hecho = true; break;
      }
      if (hecho) break;
    }
  }
  return salida;
}

export function pintarRotulos(g: CanvasRenderingContext2D, rs: Rotulo[]) {
  g.lineWidth = 1; g.strokeStyle = 'rgba(46,38,29,0.65)';
  for (const r of rs) if (r.guia) { const cx = Math.max(r.x - r.w / 2, Math.min(r.x + r.w / 2, r.px)), a = r.lineas.length * 7, cy = Math.max(r.y - a, Math.min(r.y + a, r.py)); g.beginPath(); g.moveTo(r.px, r.py); g.lineTo(cx, cy); g.stroke(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(255,250,240,0.94)'; g.fillStyle = '#2e261d';
  for (const r of rs) r.lineas.forEach((t, i) => { const y = r.y + (i - (r.lineas.length - 1) / 2) * 14; g.strokeText(t, r.x, y); g.fillText(t, r.x, y); });
  g.textBaseline = 'alphabetic';
}
