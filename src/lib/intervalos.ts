import type { ModoIntervalo } from './types'

export interface ConfigIntervalo {
  modo: ModoIntervalo
  /** EMOM / AMRAP: duración total en minutos */
  minutos: number
  /** EMOM: reps (o segundos) por minuto · AMRAP: reps por ronda · escalera: peldaño máximo */
  objetivo: number
  /** escalera: descanso entre peldaños en segundos */
  descanso: number
}

export const MODOS: { id: ModoIntervalo; nombre: string; resumen: string }[] = [
  { id: 'emom', nombre: 'EMOM', resumen: 'Cada minuto, haz las reps y descansa lo que sobre.' },
  { id: 'amrap', nombre: 'AMRAP', resumen: 'Tantas rondas como puedas en el tiempo marcado.' },
  { id: 'tabata', nombre: 'Tabata', resumen: '8 rondas de 20 s a tope y 10 s de descanso.' },
  { id: 'escalera', nombre: 'Escalera', resumen: '1, 2, 3… reps con descanso entre peldaños, hasta tu tope.' },
]

export const CONFIG_DEFECTO: Record<ModoIntervalo, Omit<ConfigIntervalo, 'modo'>> = {
  emom: { minutos: 10, objetivo: 5, descanso: 0 },
  amrap: { minutos: 8, objetivo: 5, descanso: 0 },
  tabata: { minutos: 4, objetivo: 0, descanso: 10 },
  escalera: { minutos: 0, objetivo: 5, descanso: 60 },
}

export interface Segmento {
  tipo: 'prep' | 'trabajo' | 'descanso'
  /** segundos; 0 = hasta que pulses "Hecho" */
  dur: number
  /** ronda (1-based) a la que pertenece; 0 para la cuenta atrás */
  ronda: number
  /** reps que toca hacer en este segmento (escalera: el peldaño; EMOM: objetivo) */
  reps: number
}

export const PREP_S = 5
export const TABATA = { rondas: 8, trabajo: 20, descanso: 10 }

/** Línea de tiempo de una sesión de intervalos. */
export function planIntervalos(c: ConfigIntervalo): Segmento[] {
  const prep: Segmento = { tipo: 'prep', dur: PREP_S, ronda: 0, reps: 0 }
  switch (c.modo) {
    case 'emom':
      return [prep, ...Array.from({ length: Math.max(1, c.minutos) }, (_, i): Segmento => ({ tipo: 'trabajo', dur: 60, ronda: i + 1, reps: c.objetivo }))]
    case 'amrap':
      return [prep, { tipo: 'trabajo', dur: Math.max(1, c.minutos) * 60, ronda: 1, reps: c.objetivo }]
    case 'tabata':
      return [
        prep,
        ...Array.from({ length: TABATA.rondas }, (_, i): Segmento[] => [
          { tipo: 'trabajo', dur: TABATA.trabajo, ronda: i + 1, reps: 0 },
          ...(i < TABATA.rondas - 1 ? [{ tipo: 'descanso' as const, dur: TABATA.descanso, ronda: i + 1, reps: 0 }] : []),
        ]).flat(),
      ]
    case 'escalera': {
      const tope = Math.max(1, c.objetivo)
      return [
        prep,
        ...Array.from({ length: tope }, (_, i): Segmento[] => [
          { tipo: 'trabajo', dur: 0, ronda: i + 1, reps: i + 1 },
          ...(i < tope - 1 ? [{ tipo: 'descanso' as const, dur: c.descanso, ronda: i + 1, reps: 0 }] : []),
        ]).flat(),
      ]
    }
  }
}

export function duracionPlan(plan: Segmento[]): number {
  return plan.reduce((a, s) => a + s.dur, 0)
}

export interface Resultado {
  /** mejor serie: lo que se registra como marca */
  mejor: number
  /** total de reps (o segundos) de toda la sesión */
  total: number
  rondas: number
}

/**
 * Resultado a partir de lo hecho en cada ronda de trabajo (reps o segundos por ronda, 0 = saltada).
 * La marca es la mejor serie suelta, no la suma: así una sesión larga no infla tu máximo.
 */
export function resultadoIntervalos(hecho: number[]): Resultado {
  const r = hecho.filter((x) => x > 0)
  return { mejor: r.length ? Math.max(...r) : 0, total: r.reduce((a, b) => a + b, 0), rondas: r.length }
}

export function etiquetaModo(m: ModoIntervalo): string {
  return MODOS.find((x) => x.id === m)!.nombre
}
