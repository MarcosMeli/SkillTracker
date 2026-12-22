export type Esfuerzo = 'facil' | 'bien' | 'duro' | 'limite'

export const ESFUERZOS: { id: Esfuerzo; nombre: string; factor: number }[] = [
  { id: 'facil', nombre: 'Fácil', factor: 0.6 },
  { id: 'bien', nombre: 'Bien', factor: 1 },
  { id: 'duro', nombre: 'Duro', factor: 1.25 },
  { id: 'limite', nombre: 'Al límite', factor: 1.5 },
]

/** Esfuerzo estimado a partir de lo que hiciste frente a la meta de la serie. */
export function esfuerzoEstimado(valor: number, meta: number): Esfuerzo {
  if (meta <= 0) return 'bien'
  const r = valor / meta
  if (r < 0.7) return 'limite'
  if (r < 0.9) return 'duro'
  if (r <= 1.15) return 'bien'
  return 'facil'
}

/** Descanso (segundos) según el esfuerzo de la última serie; entre 45 s y 5 min, de 5 en 5. */
export function descansoInteligente(base: number, esfuerzo: Esfuerzo): number {
  const f = ESFUERZOS.find((x) => x.id === esfuerzo)!.factor
  return Math.min(300, Math.max(45, Math.round((base * f) / 5) * 5))
}
