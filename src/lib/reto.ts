import { catalogo, metricaNivel } from './catalogo'
import { comparar } from './estandares'
import { nivelSeguro } from './lesiones'
import { mejorEnNivel } from './progreso'
import { diaDe } from './store'
import type { Estado, RetoSemanal } from './types'

/** Lunes (YYYY-MM-DD) de la semana de `d`. */
export function lunesDe(d = new Date()): string {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12)
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
  return diaDe(x)
}

const sumaDias = (dia: string, n: number) => {
  const x = new Date(dia + 'T12:00')
  x.setDate(x.getDate() + n)
  return diaDe(x)
}

/**
 * Reto de la semana: el ejercicio de reps en el que vas más atrasado (el de peor categoría
 * y, a igualdad, el más lejos de su meta). La meta es el total de reps de la semana: tu mejor
 * serie por 3 series en 3 días, redondeado a 5. Sin marcas, flexiones.
 */
export function calcularReto(e: Estado): Omit<RetoSemanal, 'fecha'> | null {
  const cand = catalogo.skills
    .filter((s) => e.marcas[s.id] && metricaNivel(s, e.marcas[s.id].nivel) === 'reps' && nivelSeguro(e, s.id, e.marcas[s.id].nivel) !== null)
    .map((s) => {
      const nivel = e.marcas[s.id].nivel
      const tier = comparar(s, e)?.tier ?? 0
      const mejor = mejorEnNivel(s.id, nivel, e)
      return { s, nivel, tier, mejor }
    })
    .sort((a, b) => a.tier - b.tier || a.mejor - b.mejor)
  const c = cand[0]
  if (!c) {
    const fl = catalogo.skills.find((s) => s.id === 'flexiones')
    return fl && nivelSeguro(e, fl.id, 0) !== null ? { skillId: fl.id, nivel: 0, meta: 30 } : null
  }
  return { skillId: c.s.id, nivel: c.nivel, meta: Math.max(15, Math.round((Math.max(1, c.mejor) * 9) / 5) * 5) }
}

export interface EstadoReto {
  semana: string
  reto: RetoSemanal
  hecho: number
  pct: number
  cumplido: boolean
  /** días que quedan, hoy incluido */
  diasRestantes: number
  /** reps por día para llegar si repartes lo que falta */
  porDia: number
  /** semanas seguidas cumplidas justo antes de esta */
  racha: number
}

/** Reps hechas esa semana en el ejercicio (cualquier progresión; los clusters suman). */
export function repsDeLaSemana(e: Estado, skillId: string, semana: string): number {
  const fin = sumaDias(semana, 6)
  let n = 0
  for (const r of e.historial) {
    if (r.skillId !== skillId || r.test) continue
    const d = diaDe(r.fecha)
    if (d >= semana && d <= fin) n += r.valor
  }
  return n
}

/** Estado del reto de la semana actual; null si aún no se ha fijado. */
export function estadoReto(e: Estado, hoy = new Date()): EstadoReto | null {
  const semana = lunesDe(hoy)
  const reto = e.retos?.[semana]
  if (!reto) return null
  const hecho = repsDeLaSemana(e, reto.skillId, semana)
  const diasRestantes = 7 - ((hoy.getDay() + 6) % 7)
  const faltan = Math.max(0, reto.meta - hecho)
  let racha = 0
  for (let s = sumaDias(semana, -7); e.retos?.[s]; s = sumaDias(s, -7)) {
    const r = e.retos[s]
    if (repsDeLaSemana(e, r.skillId, s) < r.meta) break
    racha++
  }
  return { semana, reto, hecho, pct: Math.min(1, hecho / reto.meta), cumplido: hecho >= reto.meta, diasRestantes, porDia: Math.ceil(faltan / diasRestantes), racha }
}
