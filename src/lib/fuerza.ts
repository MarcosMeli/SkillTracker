import { getSkill } from './catalogo'
import { pesoActual } from './store'
import type { Estado } from './types'

/** Nivel a partir del cual la skill es el ejercicio completo (para estimar 1RM). */
const NIVEL_COMPLETO: Record<string, number> = {
  'dominadas-supinas': 3,
  'dominadas-prono': 3,
  'dominadas-anillas': 2,
  fondos: 2,
  'muscle-up': 3,
}

export interface FuerzaRelativa {
  skillId: string
  nombre: string
  /** 1RM estimado (Epley) en kg: (peso + lastre) · (1 + reps / 30) */
  rm: number
  /** 1RM / peso corporal */
  relativa: number
  mejorLastre: number
  base: string
}

/** Fuerza relativa por ejercicio a partir del peso corporal más reciente. */
export function fuerzaRelativa(e: Estado): FuerzaRelativa[] {
  const peso = pesoActual(e)
  if (!peso) return []
  const out: FuerzaRelativa[] = []
  for (const [id, min] of Object.entries(NIVEL_COMPLETO)) {
    const regs = e.historial.filter((r) => r.skillId === id && r.nivel >= min && r.valor > 0 && r.valor <= 30)
    if (!regs.length) continue
    let best = regs[0]
    let rm = 0
    for (const r of regs) {
      const x = (peso + (r.lastre ?? 0)) * (1 + r.valor / 30)
      if (x > rm) {
        rm = x
        best = r
      }
    }
    out.push({
      skillId: id,
      nombre: getSkill(id)!.nombre,
      rm: Math.round(rm),
      relativa: Math.round((rm / peso) * 100) / 100,
      mejorLastre: Math.max(0, ...regs.map((r) => r.lastre ?? 0)),
      base: `${best.valor} reps${best.lastre ? ` con +${best.lastre} kg` : ''}`,
    })
  }
  return out.sort((a, b) => b.relativa - a.relativa)
}
