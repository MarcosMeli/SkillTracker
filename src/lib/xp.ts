import { diaDe } from './store'
import type { Estado } from './types'

/**
 * XP calculada a partir de tus datos (no se guarda aparte, así que no ocupa sitio ni se desincroniza):
 * - cada día entrenado: 20 XP + 5 por serie (hasta 15 series);
 * - 5+ min de movilidad guiada: 15 XP;
 * - cada progresión desbloqueada: 25 XP.
 * Los registros del test inicial no cuentan como entreno (sí sus progresiones).
 */
export const XP = { dia: 20, serie: 5, maxSeries: 15, movilidad: 15, progresion: 25 }

export const RANGOS = [
  { nombre: 'Novato', xp: 0 },
  { nombre: 'Aprendiz', xp: 200 },
  { nombre: 'Constante', xp: 600 },
  { nombre: 'Atleta', xp: 1500 },
  { nombre: 'Avanzado', xp: 3000 },
  { nombre: 'Élite', xp: 6000 },
  { nombre: 'Maestro', xp: 11000 },
  { nombre: 'Leyenda', xp: 20000 },
]

function seriesPorDia(e: Estado): Map<string, number> {
  const diaTest = e.onboarding ? diaDe(e.onboarding) : ''
  const m = new Map<string, number>()
  for (const r of e.historial) {
    const d = diaDe(r.fecha)
    if (r.test && d === diaTest) continue
    m.set(d, (m.get(d) ?? 0) + 1)
  }
  return m
}

/** XP que diste un día (entreno + movilidad). */
export function xpDelDia(e: Estado, dia: string): number {
  const n = seriesPorDia(e).get(dia) ?? 0
  const mov = (e.movilidad?.[dia]?.minutos ?? 0) >= 5 ? XP.movilidad : 0
  return (n ? XP.dia + XP.serie * Math.min(XP.maxSeries, n) : 0) + mov
}

export function xpTotal(e: Estado): number {
  let xp = 0
  for (const n of seriesPorDia(e).values()) xp += XP.dia + XP.serie * Math.min(XP.maxSeries, n)
  for (const m of Object.values(e.movilidad ?? {})) if (m.minutos >= 5) xp += XP.movilidad
  for (const m of Object.values(e.marcas)) xp += XP.progresion * (m.nivel + 1)
  return xp
}

export interface Rango {
  indice: number
  nombre: string
  xp: number
  siguiente: { nombre: string; xp: number } | null
  /** % hacia el siguiente rango */
  pct: number
}

export function rangoActual(e: Estado): Rango {
  const xp = xpTotal(e)
  let i = 0
  while (i < RANGOS.length - 1 && xp >= RANGOS[i + 1].xp) i++
  const siguiente = RANGOS[i + 1] ?? null
  return {
    indice: i,
    nombre: RANGOS[i].nombre,
    xp,
    siguiente,
    pct: siguiente ? Math.round((100 * (xp - RANGOS[i].xp)) / (siguiente.xp - RANGOS[i].xp)) : 100,
  }
}
