import { diaDe } from './store'
import type { Estado } from './types'

/** Copia de seguridad: todo el estado en un archivo JSON (también acepta las copias antiguas, solo el estado). */
interface Copia {
  app: 'skilltracker'
  formato: 2
  exportado: string
  estado: Estado
}

const KEY_ULTIMA = 'skilltracker:ultimaCopia'

export function crearCopia(e: Estado): string {
  const c: Copia = { app: 'skilltracker', formato: 2, exportado: new Date().toISOString(), estado: e }
  return JSON.stringify(c)
}

export interface CopiaLeida {
  estado: Estado
  /** fecha de la copia (o de la última edición en las antiguas) */
  fecha: string
  registros: number
  skills: number
  dias: number
}

/** Lee y valida un archivo de copia. Lanza un Error con el motivo si no sirve. */
export function leerCopia(texto: string): CopiaLeida {
  let j: unknown
  try {
    j = JSON.parse(texto)
  } catch {
    throw new Error('El archivo no es una copia de Skill Tracker (no es JSON).')
  }
  const o = j as Partial<Copia> & Partial<Estado>
  const estado = (o?.app === 'skilltracker' ? o.estado : o) as Estado | undefined
  if (!estado || estado.version !== 1 || typeof estado.marcas !== 'object' || estado.marcas === null || !Array.isArray(estado.historial))
    throw new Error('El archivo no es una copia de Skill Tracker.')
  const ok = estado.historial.every((r) => r && typeof r.id === 'string' && typeof r.skillId === 'string' && typeof r.fecha === 'string' && typeof r.valor === 'number')
  if (!ok) throw new Error('La copia está dañada: hay registros incompletos.')
  const limpio = { ...estado, actualizado: estado.actualizado ?? new Date().toISOString() }
  return {
    estado: limpio,
    fecha: o.exportado ?? limpio.actualizado,
    registros: estado.historial.length,
    skills: Object.keys(estado.marcas).length,
    dias: new Set(estado.historial.map((r) => diaDe(r.fecha))).size,
  }
}

export function anotarCopia() {
  try {
    localStorage.setItem(KEY_ULTIMA, new Date().toISOString())
  } catch {
    /* sin almacenamiento */
  }
}

/** Días desde la última copia exportada en este dispositivo (null = nunca). */
export function diasSinCopia(): number | null {
  const f = localStorage.getItem(KEY_ULTIMA)
  return f ? Math.floor((Date.now() - new Date(f).getTime()) / 86400000) : null
}
