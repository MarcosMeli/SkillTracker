/** Calentamiento y movilidad por zona; cada skill pide las zonas que más carga. */
export type ZonaCal = 'general' | 'munecas' | 'hombros' | 'escapulas' | 'core' | 'cadera' | 'tobillos' | 'isquios'

export interface Ejercicio {
  nombre: string
  dosis: string
  buscar: string
}

export const EJERCICIOS: Record<ZonaCal, Ejercicio[]> = {
  general: [
    { nombre: 'Saltos a la comba o jumping jacks', dosis: '2 min', buscar: 'jumping jacks' },
    { nombre: 'Círculos de brazos y cadera', dosis: '10 por lado', buscar: 'arm circles hip circles warm up' },
  ],
  munecas: [
    { nombre: 'Rotaciones de muñeca', dosis: '10 por lado', buscar: 'wrist warm up calisthenics' },
    { nombre: 'Balanceos de muñeca en cuadrupedia (palmas y dorsos)', dosis: '10 por posición', buscar: 'wrist prep routine gymnastics' },
  ],
  hombros: [
    { nombre: 'Dislocaciones con banda o palo', dosis: '2 × 10', buscar: 'shoulder dislocates band' },
    { nombre: 'Rotaciones externas con banda', dosis: '2 × 12', buscar: 'band external rotation' },
  ],
  escapulas: [
    { nombre: 'Scapular pulls en barra', dosis: '2 × 8', buscar: 'scapular pull ups' },
    { nombre: 'Scapular push-ups', dosis: '2 × 10', buscar: 'scapular push ups' },
  ],
  core: [
    { nombre: 'Hollow body hold', dosis: '2 × 20 s', buscar: 'hollow body hold' },
    { nombre: 'Arch body hold', dosis: '2 × 20 s', buscar: 'arch body hold' },
  ],
  cadera: [
    { nombre: 'Sentadilla profunda con rotaciones', dosis: '1 min', buscar: 'deep squat mobility' },
    { nombre: 'Pike compression (elevaciones sentado)', dosis: '2 × 10', buscar: 'seated pike compression lifts' },
  ],
  tobillos: [{ nombre: 'Movilidad de tobillo rodilla a la pared', dosis: '10 por lado', buscar: 'knee to wall ankle mobility' }],
  isquios: [{ nombre: 'Buenos días o péndulos de pierna', dosis: '10 por lado', buscar: 'leg swings warm up' }],
}

export const ZONAS_SKILL: Record<string, ZonaCal[]> = {
  'dead-hang': ['escapulas'],
  'dominadas-supinas': ['escapulas', 'hombros'],
  'dominadas-prono': ['escapulas', 'hombros'],
  'dominadas-anillas': ['escapulas', 'hombros', 'munecas'],
  'toes-to-bar': ['core', 'escapulas'],
  'dragon-flag': ['core'],
  'l-sit': ['munecas', 'cadera', 'core'],
  fondos: ['hombros', 'munecas'],
  flexiones: ['munecas', 'escapulas'],
  'muscle-up': ['escapulas', 'hombros', 'munecas'],
  'front-lever': ['escapulas', 'core'],
  'back-lever': ['hombros', 'munecas'],
  planche: ['munecas', 'hombros', 'escapulas'],
  handstand: ['munecas', 'hombros'],
  hspu: ['munecas', 'hombros'],
  'human-flag': ['hombros', 'core'],
  'pistol-squat': ['tobillos', 'cadera'],
  'nordic-curl': ['isquios'],
  'shrimp-squat': ['tobillos', 'cadera'],
  'calf-raise': ['tobillos'],
}

/** Calentamiento para una lista de skills: general + zonas que piden, sin repetir. */
export function calentamientoPara(skillIds: string[]): { zona: ZonaCal; ej: Ejercicio }[] {
  const zonas = new Set<ZonaCal>(['general'])
  for (const id of skillIds) for (const z of ZONAS_SKILL[id] ?? []) zonas.add(z)
  return [...zonas].flatMap((z) => EJERCICIOS[z].map((ej) => ({ zona: z, ej })))
}
