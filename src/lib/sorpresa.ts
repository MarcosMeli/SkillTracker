import { catalogo, metricaNivel, unidad } from './catalogo'
import { mejorEnNivel } from './progreso'
import { nivelSeguro } from './lesiones'
import { REQUISITOS } from './requisitos'
import { diaDe } from './store'
import type { Estado, Metrica, Skill } from './types'

export interface Reto {
  skill: Skill
  nivel: number
  objetivo: number
  metrica: Metrica
  /** 'probar' el siguiente paso o 'superar' tu marca en el actual */
  tipo: 'probar' | 'superar'
  texto: string
}

/** Generador con semilla (mulberry32): mismo día e intento → mismo reto. */
function azar(semilla: number) {
  let a = semilla >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Reto al azar de tu nivel: skills cuyos requisitos ya cumples y que no has completado. Propone
 * probar el siguiente paso (1 rep o 5 s) o superar tu marca en el actual. `intento` cambia el reto.
 */
export function retoSorpresa(e: Estado, intento = 0, hoy = new Date()): Reto | null {
  const candidatas = catalogo.skills.filter((s) => {
    const m = e.marcas[s.id]
    const nivel = m ? m.nivel : -1
    if (nivel >= s.progresiones.length - 1 && !(m && m.valor > 0)) return false
    if (nivelSeguro(e, s.id, Math.max(0, nivel)) === null) return false
    return (REQUISITOS[s.id] ?? []).every((r) => (e.marcas[r.skillId]?.nivel ?? -1) >= r.nivel)
  })
  if (!candidatas.length) return null
  const rnd = azar(Number(diaDe(hoy).replace(/-/g, '')) * 31 + intento * 7919)
  const skill = candidatas[Math.floor(rnd() * candidatas.length)]
  const nivel = e.marcas[skill.id]?.nivel ?? -1
  const mejor = nivel >= 0 ? mejorEnNivel(skill.id, nivel, e) : 0
  const hayMas = nivel < skill.progresiones.length - 1
  // con lesión, no se propone un paso más duro que el seguro
  const probarOk = hayMas && nivelSeguro(e, skill.id, nivel + 1) === nivel + 1
  const superar = mejor > 0 && (!probarOk || rnd() < 0.5)
  if (!superar && !probarOk) return null
  const n = superar ? nivel : nivel + 1
  const metrica = metricaNivel(skill, n)
  const objetivo = superar ? mejor + (metrica === 'segundos' ? Math.max(2, Math.round(mejor * 0.1)) : 1) : metrica === 'segundos' ? 5 : 1
  const u = unidad({ metrica }, objetivo)
  const paso = skill.progresiones[n]
  return {
    skill,
    nivel: n,
    objetivo,
    metrica,
    tipo: superar ? 'superar' : 'probar',
    texto: superar ? `Supera tu marca en ${paso}: ${objetivo} ${u} (tu mejor es ${mejor})` : `Prueba ${paso}: consigue ${objetivo} ${u}`,
  }
}

/** ¿Cumpliste el reto hoy? */
export function retoCumplido(e: Estado, r: Reto, hoy = new Date()): boolean {
  const d = diaDe(hoy)
  return e.historial.some((x) => x.skillId === r.skill.id && diaDe(x.fecha) === d && (x.nivel > r.nivel || (x.nivel === r.nivel && x.valor >= r.objetivo)))
}
