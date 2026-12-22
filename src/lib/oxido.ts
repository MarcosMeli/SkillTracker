import type { Estado } from './types'

/** Días sin practicar para que una skill se oxide, y para que se considere muy oxidada. */
export const DIAS_OXIDO = 14
export const DIAS_MUY_OXIDO = 35
/** Una serie tras estar oxidada hace que la skill "vuelva a brillar" durante estos días. */
export const DIAS_BRILLO = 3

const DIA = 86400000

export type EstadoOxido = 'fresca' | 'oxidada' | 'muy-oxidada'

export interface Oxido {
  skillId: string
  /** días desde la última serie (o desde que la desbloqueaste) */
  dias: number
  estado: EstadoOxido
  /** true: se practicó hace poco tras un parón largo */
  brilla: boolean
}

function fechas(e: Estado, skillId: string): number[] {
  const f = e.historial.filter((r) => r.skillId === skillId).map((r) => Date.parse(r.fecha))
  const m = e.marcas[skillId]
  if (m && !f.length) f.push(Date.parse(m.fecha))
  return f.filter((x) => !Number.isNaN(x)).sort((a, b) => b - a)
}

/** Estado de oxidación de una skill desbloqueada (null si aún no la has empezado). */
export function oxidoDe(e: Estado, skillId: string, ahora = Date.now()): Oxido | null {
  if (!e.marcas[skillId]) return null
  const fs = fechas(e, skillId)
  if (!fs.length) return null
  const dias = Math.max(0, Math.floor((ahora - fs[0]) / DIA))
  const estado: EstadoOxido = dias >= DIAS_MUY_OXIDO ? 'muy-oxidada' : dias >= DIAS_OXIDO ? 'oxidada' : 'fresca'
  const parones = fs.length > 1 ? Math.floor((fs[0] - fs[1]) / DIA) : 0
  return { skillId, dias, estado, brilla: dias < DIAS_BRILLO && parones >= DIAS_OXIDO }
}

/** Skills oxidadas, las más antiguas primero. Las de movilidad se excluyen con `ids` si se quiere. */
export function skillsOxidadas(e: Estado, ids: string[] = Object.keys(e.marcas), ahora = Date.now()): Oxido[] {
  return ids
    .map((id) => oxidoDe(e, id, ahora))
    .filter((o): o is Oxido => !!o && o.estado !== 'fresca')
    .sort((a, b) => b.dias - a.dias)
}
