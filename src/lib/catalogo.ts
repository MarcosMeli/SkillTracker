import data from '../data/catalogo.json'
import type { Catalogo, GrupoId, Skill } from './types'

export const catalogo = data as unknown as Catalogo

export const GRUPOS: { id: GrupoId; nombre: string }[] = [
  { id: 'espalda', nombre: 'Espalda' },
  { id: 'core', nombre: 'Core' },
  { id: 'brazos', nombre: 'Brazos' },
  { id: 'hombros', nombre: 'Hombros' },
  { id: 'piernas', nombre: 'Piernas' },
  { id: 'pecho', nombre: 'Pecho' },
]

export const MUSCULO_NOMBRE: Record<string, string> = {
  'upper-back': 'Dorsales / espalda alta',
  'lower-back': 'Lumbares',
  trapezius: 'Trapecio',
  'front-deltoids': 'Deltoides anterior',
  'back-deltoids': 'Deltoides posterior',
  chest: 'Pectoral',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  forearm: 'Antebrazo',
  abs: 'Abdominales',
  obliques: 'Oblicuos',
  quadriceps: 'Cuádriceps',
  hamstring: 'Isquios',
  gluteal: 'Glúteos',
  calves: 'Gemelos',
  adductor: 'Aductores',
  abductors: 'Abductores',
}

const grupoDeMusculo: Record<string, GrupoId> = {}
for (const [g, ms] of Object.entries(catalogo.musculos)) for (const m of ms) grupoDeMusculo[m] = g as GrupoId

export function grupoDe(musculo: string): GrupoId | undefined {
  return grupoDeMusculo[musculo]
}

export function gruposDeSkill(skill: Skill): GrupoId[] {
  const set = new Set<GrupoId>()
  for (const m of [...skill.primarios, ...skill.secundarios]) {
    const g = grupoDe(m)
    if (g) set.add(g)
  }
  return GRUPOS.map((g) => g.id).filter((g) => set.has(g))
}

export function getSkill(id: string): Skill | undefined {
  return catalogo.skills.find((s) => s.id === id)
}

export function unidad(skill: Skill | { metrica: Skill['metrica'] }, valor?: number): string {
  if (skill.metrica === 'segundos') return 's'
  return valor === 1 ? 'rep' : 'reps'
}

import { guiaDe } from '../data/guias'
/** Métrica efectiva de un nivel (algunos pasos son holds dentro de skills de reps). */
export function metricaNivel(skill: Skill, nivel: number): Skill['metrica'] {
  return guiaDe(skill.id, nivel)?.metrica ?? skill.metrica
}
