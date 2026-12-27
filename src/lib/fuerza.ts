import { getSkill } from './catalogo'
import { pesoActual } from './store'
import type { Composicion, Estado } from './types'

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
    const regs = e.historial.filter((r) => r.skillId === id && r.nivel >= min && r.valor > 0 && r.valor <= 30 && !r.cluster)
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

export interface FuerzaConPeso {
  skillId: string
  nombre: string
  relativa: number
  relativaNueva: number
  /** reps sin lastre que saldrían con el peso nuevo (Epley), con la misma fuerza absoluta */
  reps: number
  repsNuevas: number
}

/**
 * Qué pasa con tu fuerza si cambias de peso, suponiendo que la fuerza absoluta (el 1RM) no cambia:
 * con menos peso la misma fuerza da más fuerza relativa y más reps. Estimación orientativa.
 */
export function fuerzaConPeso(e: Estado, kgNuevo: number): FuerzaConPeso[] {
  const peso = pesoActual(e)
  if (!peso || kgNuevo <= 0) return []
  const reps = (rm: number, kg: number) => Math.max(0, Math.round(30 * (rm / kg - 1)))
  return fuerzaRelativa(e).map((f) => ({
    skillId: f.skillId,
    nombre: f.nombre,
    relativa: f.relativa,
    relativaNueva: Math.round((f.rm / kgNuevo) * 100) / 100,
    reps: reps(f.rm, peso),
    repsNuevas: reps(f.rm, kgNuevo),
  }))
}

/** Tipos de cuerpo (nombres en broma) con un % de grasa orientativo para estimar la masa magra. */
export const COMPOSICIONES: { id: Composicion; nombre: string; emoji: string; desc: string; grasa: number }[] = [
  { id: 'fideo', nombre: 'Fideo', emoji: '🍝', desc: 'Delgado, poco músculo', grasa: 12 },
  { id: 'marcado', nombre: 'Marcado', emoji: '🔪', desc: 'Abdominales a la vista', grasa: 11 },
  { id: 'musculado', nombre: 'Musculado', emoji: '💪', desc: 'Mucho músculo, algo de grasa', grasa: 15 },
  { id: 'normalito', nombre: 'Normalito', emoji: '🙂', desc: 'Ni fu ni fa', grasa: 20 },
  { id: 'regordete', nombre: 'Regordete', emoji: '🥐', desc: 'Algo de pancita', grasa: 26 },
  { id: 'obeso', nombre: 'Obeso', emoji: '🍔', desc: 'Bastante grasa que mover', grasa: 33 },
]

export function imc(kg?: number, alturaCm?: number): number | undefined {
  if (!kg || !alturaCm) return undefined
  return kg / (alturaCm / 100) ** 2
}

/** Masa magra estimada = peso × (1 − % grasa orientativo del tipo de cuerpo). */
export function masaMagra(kg?: number, c?: Composicion): number | undefined {
  const comp = COMPOSICIONES.find((x) => x.id === c)
  if (!kg || !comp) return undefined
  return kg * (1 - comp.grasa / 100)
}
