import { catalogo } from './catalogo'
import { diaDe } from './store'
import { avanceSkill } from './progreso'
import { RAMAS } from './requisitos'
import type { Estado } from './types'

export type Patron = 'empuje' | 'tiron' | 'piernas'

export const PATRONES: { id: Patron; nombre: string; rama: string }[] = [
  { id: 'empuje', nombre: 'Empuje', rama: 'Empuje' },
  { id: 'tiron', nombre: 'Tirón', rama: 'Tirón' },
  { id: 'piernas', nombre: 'Piernas', rama: 'Piernas' },
]

/** Patrón de movimiento de una skill (el core no entra en el balance). */
export function patronDe(skillId: string): Patron | null {
  const r = RAMAS.find((x) => x.skills.includes(skillId))
  return PATRONES.find((p) => p.rama === r?.nombre)?.id ?? null
}

export interface Balance {
  dias: number
  series: Record<Patron, number>
  pct: Record<Patron, number>
  total: number
  /** patrones descuidados, con el motivo */
  avisos: { patron: Patron; texto: string; skillId?: string }[]
}

export const DIAS_BALANCE = 14
/** por debajo de esta parte del total, el patrón está descuidado (lo ideal es ~33 %) */
export const MIN_PCT_BALANCE = 18

/** Reparto de series entre empuje, tirón y piernas en los últimos 14 días. */
export function balance(e: Estado, hoy = new Date()): Balance {
  const desde = new Date(hoy)
  desde.setDate(desde.getDate() - (DIAS_BALANCE - 1))
  desde.setHours(0, 0, 0, 0)
  const series: Record<Patron, number> = { empuje: 0, tiron: 0, piernas: 0 }
  for (const r of e.historial) {
    if (new Date(r.fecha) < desde) continue
    const p = patronDe(r.skillId)
    if (p) series[p]++
  }
  const total = series.empuje + series.tiron + series.piernas
  const pct = Object.fromEntries(PATRONES.map((p) => [p.id, total ? Math.round((100 * series[p.id]) / total) : 0])) as Record<Patron, number>
  const avisos: Balance['avisos'] = []
  // con muy pocas series aún no se puede decir nada
  if (total >= 6)
    for (const p of PATRONES)
      if (pct[p.id] < MIN_PCT_BALANCE) {
        const sk = catalogo.skills.find((s) => patronDe(s.id) === p.id && avanceSkill(s, e) < 1)
        avisos.push({
          patron: p.id,
          texto: series[p.id] === 0 ? `Ninguna serie de ${p.nombre.toLowerCase()} en ${DIAS_BALANCE} días` : `Solo ${series[p.id]} de ${total} series son de ${p.nombre.toLowerCase()}`,
          skillId: sk?.id,
        })
      }
  return { dias: DIAS_BALANCE, series, pct, total, avisos }
}

/** Día del último entreno de un patrón (YYYY-MM-DD) o null. */
export function ultimoDe(e: Estado, p: Patron): string | null {
  const r = e.historial.find((x) => patronDe(x.skillId) === p)
  return r ? diaDe(r.fecha) : null
}
