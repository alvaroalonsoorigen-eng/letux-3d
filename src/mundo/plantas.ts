// Plantas de la isleta de la plaza de España, situadas con la ortofoto del IGN y Street View (enero de 2025).
export type Planta = { tipo: 'fotinia' | 'bola' | 'redonda' | 'romero' | 'brote'; x: number; z: number; alto: number; ancho: number; largo?: number; giro?: number };
export const JARDIN: Planta[] = [
  { tipo: 'fotinia', x: -4.6, z: -10.5, alto: 1.4, ancho: 0.95, largo: 1.75 },
  { tipo: 'bola', x: -13.0, z: -17.75, alto: 1.02, ancho: 1.12 },
  { tipo: 'brote', x: -12.85, z: -18.9, alto: 0.3, ancho: 0.32 },
  { tipo: 'redonda', x: -7.25, z: -3.5, alto: 0.66, ancho: 0.6 },
  { tipo: 'romero', x: -8.75, z: -3.45, alto: 0.62, ancho: 0.62, largo: 1.35, giro: Math.PI / 2 },
  { tipo: 'redonda', x: -10.2, z: -3.5, alto: 0.74, ancho: 0.62 },
];
