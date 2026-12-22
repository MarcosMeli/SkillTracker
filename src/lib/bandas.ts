import { guiaDe } from '../data/guias'
import { diaDe } from './store'
import type { Estado, Registro } from './types'

/** Bandas elásticas de menos a más asistencia (kg de ayuda orientativos con el cuerpo colgando). */
export const BANDAS = [
  { id: 1, nombre: 'Fina', kg: 5 },
  { id: 2, nombre: 'Ligera', kg: 12 },
  { id: 3, nombre: 'Media', kg: 20 },
  { id: 4, nombre: 'Fuerte', kg: 32 },
  { id: 5, nombre: 'Muy fuerte', kg: 45 },
] as const

/** Skills en las que tiene sentido ayudarse con una banda. */
export const CON_BANDA = ['dominadas-supinas', 'dominadas-prono', 'dominadas-anillas', 'fondos', 'muscle-up', 'pistol-squat', 'shrimp-squat', 'nordic-curl', 'front-lever', 'back-lever']

export function bandaPorId(id: number | undefined) {
  return BANDAS.find((b) => b.id === id)
}

/** kg de asistencia de un registro (0 = sin banda). */
export function asistenciaKg(r: Pick<Registro, 'banda'>): number {
  return bandaPorId(r.banda)?.kg ?? 0
}

export interface PuntoBanda {
  fecha: string
  kg: number
  banda?: number
}

/**
 * Evolución de la asistencia en una skill: un punto por día (la banda más ligera de ese día),
 * desde el primer registro con banda. Los registros sin banda posteriores cuentan como 0 kg.
 * Devuelve [] si nunca usaste banda en esa skill.
 */
export function evolucionBanda(e: Estado, skillId: string): PuntoBanda[] {
  const regs = e.historial.filter((r) => r.skillId === skillId).sort((a, b) => a.fecha.localeCompare(b.fecha))
  const primero = regs.findIndex((r) => r.banda)
  if (primero < 0) return []
  const porDia = new Map<string, PuntoBanda>()
  for (const r of regs.slice(primero)) {
    const dia = diaDe(r.fecha)
    const kg = asistenciaKg(r)
    const prev = porDia.get(dia)
    if (!prev || kg < prev.kg) porDia.set(dia, { fecha: r.fecha, kg, banda: r.banda })
  }
  return [...porDia.values()]
}

export interface SugerenciaBanda {
  /** banda con la que entrenas ahora (undefined = ya sin banda) */
  actual?: number
  /** siguiente paso: banda más ligera o sin banda */
  siguiente: number | 'sin'
  /** ¿ya cumples el objetivo con la banda actual? */
  listo: boolean
  texto: string
}

/**
 * Cuándo bajar de banda: si en el último registro con banda de ese nivel llegaste a la meta de
 * reps de la guía (o 20+ s en holds), toca una banda más ligera.
 */
export function sugerirBanda(e: Estado, skillId: string): SugerenciaBanda | null {
  const ult = e.historial.find((r) => r.skillId === skillId && r.banda)
  if (!ult) return null
  const meta = guiaDe(skillId, ult.nivel)?.meta ?? 8
  const listo = ult.valor >= meta
  const i = BANDAS.findIndex((b) => b.id === ult.banda)
  const siguiente = i <= 0 ? 'sin' : BANDAS[i - 1].id
  const sigNombre = siguiente === 'sin' ? 'sin banda' : `la banda ${bandaPorId(siguiente)!.nombre.toLowerCase()}`
  return {
    actual: ult.banda,
    siguiente,
    listo,
    texto: listo
      ? `Llegaste a ${ult.valor} con la banda ${bandaPorId(ult.banda)!.nombre.toLowerCase()}: prueba ${sigNombre}.`
      : `Con la banda ${bandaPorId(ult.banda)!.nombre.toLowerCase()} llevas ${ult.valor} de ${meta}. Al llegar a ${meta}, prueba ${sigNombre}.`,
  }
}
