import type { MeshStandardMaterial } from 'three';
/** Las piezas finas de las fachadas adelantan su profundidad con la distancia (aparejo.ts). Una pintura pegada a la pared necesita adelantarla un poco más o el fondo la tapa a pocos metros. */
export function porDelante(m: MeshStandardMaterial): MeshStandardMaterial {
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 ade = projectionMatrix * vec4(mvPosition.xyz * 0.99, 1.); gl_Position.z = ade.z / ade.w * gl_Position.w;'); };
  m.customProgramCacheKey = () => 'por-delante'; return m;
}
