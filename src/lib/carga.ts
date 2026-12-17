import { getSkill, metricaNivel } from './catalogo'
import { pesoActual } from './store'
import type { Composicion, Estado } from './types'

/**
 * Carga estimada en cada progresión a partir de tu peso, tu altura y tu tipo de cuerpo.
 *
 * - Ejercicios de reps: kg que mueves en cada repetición = peso × fracción del peso corporal
 *   que cargan brazos/piernas en ese ejercicio (+ lastre). Ej.: flexión ≈ 64 %.
 * - Holds horizontales (levers, plancha, bandera): además del peso que sostienes se estima el
 *   momento en el hombro con la distancia del centro de masas, que depende de tu altura.
 *
 * Fracciones orientativas: Ebben et al. 2011 (flexiones: 64 % arriba, 75 % abajo; de rodillas 49 %;
 * inclinadas a 60 cm 41 %; pies elevados 30 cm 70 %), Suprak et al. 2011 y tablas de segmentos
 * corporales de Dempster/Winter (cada pierna ≈ 16 % del peso, antebrazo + mano ≈ 2,2 %).
 * El resto son aproximaciones razonadas, no mediciones.
 */

/** 'P' = peso de las piernas (para elevaciones de piernas), número = fracción del peso. */
type F = number | 'P' | 'P2'

const FRACCION: Record<string, F[]> = {
  // colgado con pies apoyados, 30 s, 60 s, una mano
  'dead-hang': [0.5, 1, 1, 1],
  // remo australiano, negativas, con banda (~ −30 %), completa, con lastre
  'dominadas-supinas': [0.6, 0.95, 0.65, 0.95, 0.95],
  'dominadas-prono': [0.6, 0.95, 0.65, 0.95, 0.95],
  'dominadas-anillas': [0.6, 0.95, 0.95, 0.95],
  // knee raise y leg raise mueven solo las piernas; toes to bar algo más (cadera y lumbares)
  'toes-to-bar': ['P', 'P', 'P2', 'P2'],
  'dragon-flag': [0.55, 0.6, 0.7, 0.8, 0.8],
  'l-sit': [0.85, 1, 1, 1, 1],
  fondos: [1, 0.95, 0.95, 0.95],
  // inclinadas, flexiones, diamante, pseudo planche, a una mano
  flexiones: [0.45, 0.64, 0.66, 0.78, 0.78],
  'muscle-up': [0.95, 0.95, 0.75, 0.95, 0.95],
  'front-lever': [1, 1, 1, 1, 1],
  'back-lever': [1, 1, 1, 1, 1],
  'planche': [0.75, 1, 1, 1, 1, 1],
  handstand: [0.6, 1, 1, 1, 1],
  // pike, pike elevado, HSPU pared, HSPU libre
  hspu: [0.7, 0.82, 0.92, 0.92],
  'human-flag': [1, 1, 1, 1],
  // sentadilla profunda (sin las espinillas), búlgara (pierna delantera), pistol…
  'pistol-squat': [0.85, 0.8, 0.9, 0.9, 0.92],
  // el nordic se mide por el momento en la rodilla: el cuerpo por encima de las rodillas
  'nordic-curl': [0.6, 0.9, 0.75, 0.9],
  'shrimp-squat': [0.8, 0.75, 0.92, 0.92],
  // dos piernas (la mitad en cada pierna), una pierna, una pierna rango completo
  'calf-raise': [1, 1, 1],
}

/**
 * Distancia hombro → centro de masas, como fracción de tu altura, en holds de palanca.
 * Cuanto más estirado el cuerpo, más lejos queda el centro de masas y más cuesta.
 */
const PALANCA: Record<string, number[]> = {
  'front-lever': [0.17, 0.22, 0.27, 0.28, 0.32],
  'back-lever': [0.15, 0.17, 0.22, 0.28, 0.32],
  planche: [0.06, 0.08, 0.17, 0.22, 0.28, 0.32],
  'human-flag': [0.1, 0.2, 0.28, 0.32],
}

/** Proporción del peso en las dos piernas según el tipo de cuerpo (más grasa abdominal → piernas proporcionalmente menos). */
const PIERNAS: Record<Composicion, number> = {
  fideo: 0.33,
  marcado: 0.33,
  musculado: 0.32,
  normalito: 0.32,
  regordete: 0.3,
  obeso: 0.28,
}

/** Longitud del brazo (hombro → agarre) como fracción de la altura. */
const BRAZO = 0.37
const ALTURA_POR_DEFECTO = 175

export interface Carga {
  /** kg que mueves (reps) o sostienes (holds), incluido el lastre */
  kg: number
  /** fracción del peso corporal (sin lastre) */
  fraccion: number
  /** 'mueves' en ejercicios de reps, 'sostienes' en holds */
  verbo: 'mueves' | 'sostienes'
  /** kg por kg de masa magra (si hay tipo de cuerpo) */
  porMagra?: number
  /** holds de palanca: momento en el hombro y kg equivalentes sostenidos con el brazo estirado */
  palanca?: { nm: number; equivKg: number; alturaEstimada: boolean }
}

const GRASA: Record<Composicion, number> = { fideo: 12, marcado: 11, musculado: 15, normalito: 20, regordete: 26, obeso: 33 }

/** Fracción del peso corporal que carga una progresión (sin lastre). */
export function fraccionNivel(skillId: string, nivel: number, comp?: Composicion): number | undefined {
  const f = FRACCION[skillId]?.[nivel]
  if (f === undefined) return undefined
  const piernas = PIERNAS[comp ?? 'normalito']
  if (f === 'P') return piernas
  if (f === 'P2') return piernas + 0.1
  return f
}

/** Carga estimada en una progresión. undefined si no hay peso guardado o no hay dato para esa skill. */
export function cargaNivel(e: Estado, skillId: string, nivel: number, lastre = 0): Carga | undefined {
  const peso = pesoActual(e)
  const s = getSkill(skillId)
  if (!peso || !s) return undefined
  const comp = e.cuerpo?.composicion
  const fraccion = fraccionNivel(skillId, nivel, comp)
  if (fraccion === undefined) return undefined
  const kg = peso * fraccion + lastre
  const c: Carga = { kg: Math.round(kg), fraccion, verbo: metricaNivel(s, nivel) === 'segundos' ? 'sostienes' : 'mueves' }
  if (comp) c.porMagra = Math.round((kg / (peso * (1 - GRASA[comp] / 100))) * 100) / 100
  const d = PALANCA[skillId]?.[nivel]
  if (d) {
    const h = (e.cuerpo?.alturaCm ?? ALTURA_POR_DEFECTO) / 100
    const nm = peso * 9.81 * d * h
    c.palanca = { nm: Math.round(nm), equivKg: Math.round(nm / (9.81 * BRAZO * h)), alturaEstimada: !e.cuerpo?.alturaCm }
  }
  return c
}

/** kg totales movidos (kg × reps) en los registros de reps desde una fecha. */
export function tonelaje(e: Estado, desde: Date): number {
  const peso = pesoActual(e)
  if (!peso) return 0
  let t = 0
  for (const r of e.historial) {
    if (new Date(r.fecha) < desde) continue
    const s = getSkill(r.skillId)
    if (!s || metricaNivel(s, r.nivel) !== 'reps') continue
    const f = fraccionNivel(r.skillId, r.nivel, e.cuerpo?.composicion)
    if (f === undefined) continue
    t += (peso * f + (r.lastre ?? 0)) * r.valor
  }
  return Math.round(t)
}

/** kg movidos en los últimos 7 días. */
export function tonelajeSemanal(e: Estado, hoy = new Date()): number {
  const d = new Date(hoy)
  d.setDate(d.getDate() - 6)
  d.setHours(0, 0, 0, 0)
  return tonelaje(e, d)
}

export function formatoKg(kg: number): string {
  return kg >= 10000 ? `${(kg / 1000).toFixed(1).replace('.', ',')} t` : `${kg.toLocaleString('es')} kg`
}
