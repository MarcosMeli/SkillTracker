import { getSkill, metricaNivel } from './catalogo'
import { guiaDe } from '../data/guias'
import { mejorEnNivel, siguienteObjetivo } from './progreso'
import { diaDe } from './store'
import type { ConfigGtg, Estado } from './types'

/**
 * Greasing the groove (Pavel Tsatsouline): muchas series sueltas y fáciles de una sola skill a lo largo del día,
 * ~50 % de tu máximo, nunca al fallo y con al menos 1 h entre series. Mejora la técnica y la fuerza sin fatiga.
 */

/** Configuración sugerida: la skill del siguiente objetivo, o dominadas. */
export function gtgSugerido(e: Estado): Omit<ConfigGtg, 'fecha'> {
  const o = siguienteObjetivo(e)
  const skillId = o?.skill.id ?? 'dominadas-prono'
  const nivel = o?.nivel ?? Math.max(0, e.marcas[skillId]?.nivel ?? 0)
  return { activo: true, skillId, nivel, series: 6, desde: '09:00', hasta: '21:00' }
}

/** Valor por serie: la mitad de tu mejor marca en esa progresión (o de la meta de la guía). */
export function valorGtg(e: Estado, skillId: string, nivel: number): number {
  const s = getSkill(skillId)
  const segundos = !!s && metricaNivel(s, nivel) === 'segundos'
  const base = mejorEnNivel(skillId, nivel, e) || guiaDe(skillId, nivel)?.meta || (segundos ? 20 : 6)
  const v = Math.floor(base / 2)
  return segundos ? Math.max(5, Math.round(v / 5) * 5) : Math.max(1, v)
}

/** Series de GtG registradas hoy. */
export function seriesGtgHoy(e: Estado, hoy = new Date()): number {
  const d = diaDe(hoy)
  return e.historial.filter((r) => r.gtg && diaDe(r.fecha) === d).length
}

const aMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
const aHora = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

/** Horas del día para cada serie, repartidas entre `desde` y `hasta`. */
export function horariosGtg(c: Pick<ConfigGtg, 'series' | 'desde' | 'hasta'>): string[] {
  const a = aMin(c.desde)
  const b = Math.max(a, aMin(c.hasta))
  if (c.series <= 1) return [aHora(a)]
  const paso = (b - a) / (c.series - 1)
  // la primera y la última exactas; las de en medio redondeadas a 5 min
  return Array.from({ length: c.series }, (_, i) => aHora(i === 0 ? a : i === c.series - 1 ? b : Math.round((a + i * paso) / 5) * 5))
}

/** Próximo aviso (hora HH:MM de hoy) según las series hechas, o null si ya acabaste o no quedan horas. */
export function proximaGtg(c: ConfigGtg, hechas: number, ahora = new Date()): string | null {
  if (hechas >= c.series) return null
  const min = ahora.getHours() * 60 + ahora.getMinutes()
  const hs = horariosGtg(c)
  return hs.find((h) => aMin(h) > min) ?? null
}

/** Milisegundos hasta una hora HH:MM de hoy (negativo si ya pasó). */
export function msHasta(hhmm: string, ahora = new Date()): number {
  const d = new Date(ahora)
  const [h, m] = hhmm.split(':').map(Number)
  d.setHours(h, m, 0, 0)
  return d.getTime() - ahora.getTime()
}

/** Calendario con un evento diario por serie (aviso a la hora), para avisos fiables con la app cerrada. */
export function icsGtg(c: ConfigGtg, titulo: string, url: string): string {
  const p = (n: number) => String(n).padStart(2, '0')
  const d = new Date()
  const dia = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const eventos = horariosGtg(c).flatMap((h, i) => {
    const [hh, mm] = h.split(':').map(Number)
    const fin = new Date(0, 0, 0, hh, mm + 5)
    return [
      'BEGIN:VEVENT',
      `UID:skilltracker-gtg-${i}-${stamp}@skilltracker`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${dia}T${p(hh)}${p(mm)}00`,
      `DTEND:${dia}T${p(fin.getHours())}${p(fin.getMinutes())}00`,
      'RRULE:FREQ=DAILY',
      `SUMMARY:${titulo}`,
      `DESCRIPTION:Serie fácil, lejos del fallo. Anótala en ${url}`,
      `URL:${url}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${titulo}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
    ]
  })
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SkillTracker//ES', ...eventos, 'END:VCALENDAR'].join('\r\n')
}
