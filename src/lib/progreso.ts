import { guiaDe } from '../data/guias'
import { catalogo, GRUPOS, grupoDe, movilidad } from './catalogo'
import type { Estado, GrupoId, Skill } from './types'

const PESO_PRIMARIO = 1
const PESO_SECUNDARIO = 0.5

/** 0..1: cuánto de la skill está desbloqueado (nivel alcanzado / total de niveles). */
export function avanceSkill(skill: Skill, estado: Estado): number {
  const m = estado.marcas[skill.id]
  if (!m) return 0
  return Math.min(1, (m.nivel + 1) / skill.progresiones.length)
}

function pesos(skill: Skill): [string, number][] {
  return [
    ...skill.primarios.map((m) => [m, PESO_PRIMARIO] as [string, number]),
    ...skill.secundarios.map((m) => [m, PESO_SECUNDARIO] as [string, number]),
  ]
}

/** % por músculo: Σ(peso · avance) / Σ(peso) sobre todas las skills que trabajan ese músculo. */
export function porcentajePorMusculo(estado: Estado): Record<string, number> {
  const num: Record<string, number> = {}
  const den: Record<string, number> = {}
  for (const s of catalogo.skills) {
    const a = avanceSkill(s, estado)
    for (const [m, p] of pesos(s)) {
      num[m] = (num[m] ?? 0) + p * a
      den[m] = (den[m] ?? 0) + p
    }
  }
  const out: Record<string, number> = {}
  for (const m of Object.keys(den)) out[m] = Math.round((100 * num[m]) / den[m])
  return out
}

/** % por grupo: mismo cálculo, agregando todos los músculos del grupo. */
export function porcentajePorGrupo(estado: Estado, skills: Skill[] = catalogo.skills): Record<GrupoId, number> {
  const num = {} as Record<GrupoId, number>
  const den = {} as Record<GrupoId, number>
  for (const g of GRUPOS) {
    num[g.id] = 0
    den[g.id] = 0
  }
  for (const s of skills) {
    const a = avanceSkill(s, estado)
    for (const [m, p] of pesos(s)) {
      const g = grupoDe(m)
      if (!g) continue
      num[g] += p * a
      den[g] += p
    }
  }
  const out = {} as Record<GrupoId, number>
  for (const g of GRUPOS) out[g.id] = den[g.id] ? Math.round((100 * num[g.id]) / den[g.id]) : 0
  return out
}

/** % total del cuerpo: media ponderada de todos los músculos. */
export function porcentajeTotal(estado: Estado): number {
  let num = 0
  let den = 0
  for (const s of catalogo.skills) {
    const a = avanceSkill(s, estado)
    for (const [, p] of pesos(s)) {
      num += p * a
      den += p
    }
  }
  return den ? Math.round((100 * num) / den) : 0
}

export interface Objetivo {
  skill: Skill
  nivel: number
  meta: number
  metrica: Skill['metrica']
  grupos: GrupoId[]
}

/**
 * Siguiente objetivo: la skill que más sube el grupo más débil.
 * Prioriza skills ya empezadas (siguiente nivel) y si no, el primer nivel de una nueva.
 */
export function siguienteObjetivo(estado: Estado): Objetivo | null {
  const pg = porcentajePorGrupo(estado)
  let mejor: { o: Objetivo; score: number } | null = null
  for (const s of catalogo.skills) {
    const m = estado.marcas[s.id]
    const nivel = m ? m.nivel + 1 : 0
    if (nivel >= s.progresiones.length) continue
    const grupos = new Set<GrupoId>()
    let score = 0
    for (const [mu, p] of pesos(s)) {
      const g = grupoDe(mu)
      if (!g) continue
      grupos.add(g)
      score += p * (100 - pg[g])
    }
    // un poco de preferencia por lo que ya está en marcha y por niveles bajos (más alcanzables)
    score *= (m ? 1.3 : 1) / (1 + nivel * 0.15)
    if (!mejor || score > mejor.score) {
      const meta = guiaDe(s.id, nivel)?.meta ?? s.objetivo
      mejor = { o: { skill: s, nivel, meta, metrica: guiaDe(s.id, nivel)?.metrica ?? s.metrica, grupos: [...grupos] }, score }
    }
  }
  return mejor?.o ?? null
}


/** Mejor valor registrado en un nivel concreto de una skill. */
export function mejorEnNivel(skillId: string, nivel: number, estado: Estado): number {
  let best = 0
  const m = estado.marcas[skillId]
  if (m && m.nivel === nivel) best = m.valor
  for (const r of estado.historial) if (r.skillId === skillId && r.nivel === nivel && !r.cluster && r.valor > best) best = r.valor
  return best
}

/** ¿Cumple el criterio del nivel actual para pasar al siguiente? */
export function listoParaAvanzar(skill: Skill, estado: Estado): boolean {
  const m = estado.marcas[skill.id]
  if (!m || m.nivel >= skill.progresiones.length - 1) return false
  const g = guiaDe(skill.id, m.nivel)
  return !!g && mejorEnNivel(skill.id, m.nivel, estado) >= g.meta
}

/** % de movilidad: media del avance en las skills de movilidad. */
export function porcentajeMovilidad(estado: Estado): number {
  const ms = movilidad
  return Math.round((100 * ms.reduce((a, s) => a + avanceSkill(s, estado), 0)) / ms.length)
}

/** % de movilidad por zona (cadera, hombros…). */
export function movilidadPorZona(estado: Estado): Record<string, number> {
  const num: Record<string, number> = {}
  const den: Record<string, number> = {}
  for (const s of movilidad)
    for (const z of s.zonas ?? []) {
      num[z] = (num[z] ?? 0) + avanceSkill(s, estado)
      den[z] = (den[z] ?? 0) + 1
    }
  return Object.fromEntries(Object.keys(den).map((z) => [z, Math.round((100 * num[z]) / den[z])]))
}
