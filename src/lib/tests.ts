import type { Metrica } from './types'

/** Tests de nivel: un máximo en un ejercicio que se registra en la progresión correspondiente. */
export interface TestNivel {
  id: string
  nombre: string
  skillId: string
  nivel: number
  metrica: Metrica
  ayuda: string
}

export const TESTS: TestNivel[] = [
  { id: 'max-pullups', nombre: 'Máximo de dominadas prono', skillId: 'dominadas-prono', nivel: 3, metrica: 'reps', ayuda: 'Sin kipping, barbilla sobre la barra.' },
  { id: 'max-chinups', nombre: 'Máximo de dominadas supinas', skillId: 'dominadas-supinas', nivel: 3, metrica: 'reps', ayuda: 'Desde brazos estirados.' },
  { id: 'max-dips', nombre: 'Máximo de fondos', skillId: 'fondos', nivel: 2, metrica: 'reps', ayuda: 'Hombros bajo los codos en cada rep.' },
  { id: 'max-pushups', nombre: 'Máximo de flexiones', skillId: 'flexiones', nivel: 1, metrica: 'reps', ayuda: 'Pecho al suelo, cuerpo recto.' },
  { id: 'max-t2b', nombre: 'Máximo de toes to bar', skillId: 'toes-to-bar', nivel: 2, metrica: 'reps', ayuda: 'Pies tocan la barra.' },
  { id: 'hold-lsit', nombre: 'Hold de L-sit (tuck si no llegas)', skillId: 'l-sit', nivel: 3, metrica: 'segundos', ayuda: 'Si no aguantas el L, haz el test en tuck y elige ese nivel.' },
  { id: 'hold-deadhang', nombre: 'Dead hang máximo', skillId: 'dead-hang', nivel: 1, metrica: 'segundos', ayuda: 'Hombros activos, sin balanceo.' },
  { id: 'max-pistol', nombre: 'Pistol squat (por pierna)', skillId: 'pistol-squat', nivel: 4, metrica: 'reps', ayuda: 'Si no sale, regístralo como pistol a caja.' },
]

export const DIAS_ENTRE_TESTS = 28
