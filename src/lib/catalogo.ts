import data from '../data/catalogo.json'
import { NOMBRES_MOV_EN, SKILLS_MOVILIDAD } from '../data/movilidad'
import type { Catalogo, GrupoId, Skill } from './types'

export const catalogo = data as unknown as Catalogo

/** Skills de movilidad (aparte: no suman al % de fuerza ni a los logros de fuerza). */
export const movilidad: Skill[] = SKILLS_MOVILIDAD

/** Nombres en español (catálogo original), para lo que dependa de ellos (perfil inicial). */
const ORIGINAL = new Map([...catalogo.skills, ...movilidad].map((s) => [s.id, { nombre: s.nombre, progresiones: [...s.progresiones] }]))
export function progresionesOriginales(id: string): string[] {
  return ORIGINAL.get(id)?.progresiones ?? []
}

/** Nombres estilo CrossFit / inglés (push-ups, pull-ups…). */
const EN: Record<string, { nombre: string; progresiones: string[] }> = {
  'dead-hang': { nombre: 'Dead hang', progresiones: ['Feet-supported hang', 'Dead hang 30s', 'Dead hang 60s', 'One-arm dead hang'] },
  'dominadas-supinas': { nombre: 'Chin-ups', progresiones: ['Inverted row', 'Negatives', 'Banded chin-up', 'Strict chin-up', 'Weighted chin-up'] },
  'dominadas-prono': { nombre: 'Pull-ups', progresiones: ['Inverted row', 'Negatives', 'Banded pull-up', 'Strict pull-up', 'Weighted pull-up'] },
  'dominadas-anillas': { nombre: 'Ring pull-ups', progresiones: ['Ring row', 'Ring negatives', 'Ring pull-up', 'False-grip ring pull-up'] },
  'toes-to-bar': { nombre: 'Toes-to-bar (T2B)', progresiones: ['Hanging knee raise', 'Hanging leg raise (90°)', 'Toes-to-bar', 'Strict toes-to-bar'] },
  'dragon-flag': { nombre: 'Dragon flag', progresiones: ['Tuck negative', 'Tuck dragon flag', 'Single-leg dragon flag', 'Dragon flag negative', 'Full dragon flag'] },
  'l-sit': { nombre: 'L-sit', progresiones: ['Foot-supported L-sit', 'One-leg L-sit', 'Tuck L-sit', 'L-sit', 'V-sit'] },
  fondos: { nombre: 'Dips', progresiones: ['Support hold', 'Negative dips', 'Parallel bar dips', 'Ring dips'] },
  flexiones: { nombre: 'Push-ups', progresiones: ['Incline push-up', 'Push-up', 'Diamond push-up', 'Pseudo planche push-up', 'One-arm push-up'] },
  'muscle-up': { nombre: 'Muscle-up', progresiones: ['Chest-to-bar pull-up', 'Explosive pull-up', 'Banded transition', 'Bar muscle-up', 'Ring muscle-up'] },
  'front-lever': { nombre: 'Front lever', progresiones: ['Tuck', 'Advanced tuck', 'One leg', 'Straddle', 'Full front lever'] },
  'back-lever': { nombre: 'Back lever', progresiones: ['German hang', 'Tuck', 'Advanced tuck', 'Straddle', 'Full back lever'] },
  planche: { nombre: 'Planche', progresiones: ['Planche lean', 'Frog stand', 'Tuck planche', 'Advanced tuck planche', 'Straddle planche', 'Full planche'] },
  handstand: { nombre: 'Handstand', progresiones: ['Pike hold', 'Wall handstand', 'Kick-up', 'Freestanding 10s', 'Freestanding 30s'] },
  hspu: { nombre: 'Handstand push-ups (HSPU)', progresiones: ['Pike push-up', 'Elevated pike push-up', 'Wall HSPU', 'Freestanding HSPU'] },
  'human-flag': { nombre: 'Human flag', progresiones: ['Vertical flag', 'Tuck flag', 'Straddle flag', 'Full human flag'] },
  'pistol-squat': { nombre: 'Pistol squat', progresiones: ['Deep squat', 'Bulgarian split squat', 'Box pistol', 'Counterweight pistol', 'Pistol squat'] },
  'nordic-curl': { nombre: 'Nordic curl', progresiones: ['Banded negative', 'Full negative', 'Hand-assisted nordic', 'Full nordic curl'] },
  'shrimp-squat': { nombre: 'Shrimp squat', progresiones: ['Split squat', 'Assisted shrimp', 'Half shrimp', 'Full shrimp'] },
  'calf-raise': { nombre: 'Calf raises', progresiones: ['Double-leg', 'Single-leg', 'Single-leg deficit'] },
  ...NOMBRES_MOV_EN,
}

let estiloActual: 'calistenia' | 'crossfit' = 'calistenia'
/** Cambia los nombres que muestra la app (se aplica en el render de App al cambiar el perfil). */
export function aplicarEstilo(estilo: 'calistenia' | 'crossfit' = 'calistenia') {
  if (estilo === estiloActual) return
  estiloActual = estilo
  for (const s of [...catalogo.skills, ...movilidad]) {
    const src = estilo === 'crossfit' ? (EN[s.id] ?? ORIGINAL.get(s.id)!) : ORIGINAL.get(s.id)!
    s.nombre = src.nombre
    s.progresiones.splice(0, s.progresiones.length, ...src.progresiones)
  }
}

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
  return catalogo.skills.find((s) => s.id === id) ?? movilidad.find((s) => s.id === id)
}

export function esMovilidad(s: Skill | undefined): boolean {
  return s?.tipo === 'movilidad'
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
