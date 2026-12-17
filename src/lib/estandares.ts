import { catalogo, metricaNivel, unidad } from './catalogo'
import { mejorEnNivel } from './progreso'
import type { Estado, Skill } from './types'

export const TIERS = ['Principiante', 'Intermedio', 'Avanzado', 'Élite'] as const
export type Tier = (typeof TIERS)[number]

/**
 * Estándares orientativos por skill: para cada categoría, la progresión (índice) y la marca
 * mínima en ella. Basados en progresiones habituales de calistenia; no son un baremo oficial.
 */
const E: Record<string, [number, number][]> = {
  'dead-hang': [[1, 30], [2, 60], [3, 10], [3, 30]],
  'dominadas-supinas': [[3, 1], [3, 8], [3, 15], [4, 5]],
  'dominadas-prono': [[3, 1], [3, 8], [3, 15], [4, 5]],
  'dominadas-anillas': [[2, 1], [2, 8], [3, 8], [3, 15]],
  'toes-to-bar': [[1, 10], [2, 5], [2, 15], [3, 15]],
  'dragon-flag': [[1, 5], [3, 5], [4, 3], [4, 8]],
  'l-sit': [[2, 10], [3, 10], [3, 30], [4, 10]],
  fondos: [[2, 1], [2, 10], [3, 10], [3, 20]],
  flexiones: [[1, 10], [1, 25], [3, 8], [4, 5]],
  'muscle-up': [[2, 5], [3, 1], [3, 5], [4, 5]],
  'front-lever': [[0, 10], [1, 10], [3, 10], [4, 10]],
  'back-lever': [[1, 10], [2, 10], [3, 10], [4, 10]],
  planche: [[1, 30], [2, 10], [3, 10], [5, 5]],
  handstand: [[1, 30], [3, 10], [4, 30], [4, 60]],
  hspu: [[0, 10], [1, 10], [2, 5], [3, 3]],
  'human-flag': [[0, 10], [1, 10], [2, 5], [3, 5]],
  'pistol-squat': [[2, 5], [4, 1], [4, 8], [4, 15]],
  'nordic-curl': [[1, 3], [2, 5], [3, 1], [3, 8]],
  'shrimp-squat': [[1, 5], [2, 8], [3, 5], [3, 12]],
  'calf-raise': [[0, 20], [1, 15], [2, 20], [2, 40]],
}

export interface Comparativa {
  /** índice en TIERS alcanzado, -1 = aún no principiante */
  tier: number
  /** requisito de cada categoría en texto */
  requisitos: string[]
  siguiente?: string
}

function cumple(s: Skill, e: Estado, nivel: number, valor: number) {
  const m = e.marcas[s.id]
  if (!m) return false
  if (m.nivel > nivel) return true
  if (m.nivel < nivel) return false
  return mejorEnNivel(s.id, nivel, e) >= valor
}

export function comparar(s: Skill, e: Estado): Comparativa | null {
  const t = E[s.id]
  if (!t) return null
  const requisitos = t.map(([n, v]) => `${v} ${unidad({ metrica: metricaNivel(s, n) }, v)} en ${s.progresiones[n]}`)
  let tier = -1
  t.forEach(([n, v], i) => {
    if (cumple(s, e, n, v)) tier = i
  })
  return { tier, requisitos, siguiente: tier < 3 ? requisitos[tier + 1] : undefined }
}

/** Resumen global: cuántas skills hay en cada categoría. */
export function resumenTiers(e: Estado) {
  const cuenta = [0, 0, 0, 0]
  for (const s of catalogo.skills) {
    const c = comparar(s, e)
    if (c && c.tier >= 0) cuenta[c.tier]++
  }
  return cuenta
}
