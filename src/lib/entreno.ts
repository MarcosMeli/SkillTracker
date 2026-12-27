import { guiaDe } from '../data/guias'
import { catalogo, metricaNivel, unidad } from './catalogo'
import { mejorEnNivel } from './progreso'
import type { Bloque } from './rutina'
import type { Estado, Metrica, Skill } from './types'

const redondea = (n: number, paso: number) => Math.max(paso, Math.round(n / paso) * paso)

/**
 * Holds a medida: segundos por serie según tu máximo en ese paso. Con ~70 % de tu máximo
 * acumulas volumen sin llegar al fallo; nunca más que la meta del paso. null si aún no tienes marca.
 */
export function holdsAMedida(maximo: number, meta: number): { porSerie: number; texto: string } | null {
  if (maximo <= 0) return null
  const x = maximo * 0.7
  const porSerie = Math.min(meta, maximo < 20 ? Math.max(2, Math.round(x)) : redondea(x, 5))
  return { porSerie, texto: `Tu máximo es ${maximo} s: ${porSerie} s por serie (≈70 %) te deja acumular sin llegar al límite.` }
}

/**
 * Clusters: si la meta de reps queda lejos de tu mejor serie, se parte en mini series con pausas
 * cortas. Devuelve las partes (suman la meta, máx. 6) o null si no hacen falta.
 */
export function clusters(mejor: number, meta: number): { partes: number[]; pausa: number } | null {
  if (mejor <= 0 || meta <= 1 || meta <= mejor * 1.15) return null
  let n = Math.max(2, Math.ceil(meta / Math.max(1, Math.round(mejor * 0.6))))
  n = Math.min(6, n)
  const base = Math.floor(meta / n)
  const resto = meta - base * n
  // las primeras partes llevan una rep más si no sale exacto
  const partes = Array.from({ length: n }, (_, i) => base + (i < resto ? 1 : 0))
  return { partes, pausa: meta >= 20 ? 20 : 15 }
}

export interface OfertaBajada {
  nivel: number
  nombre: string
  /** lo que falta para completar la serie, en la métrica del paso anterior */
  objetivo: number
  metrica: Metrica
}

/**
 * Bajar sobre la marcha: si la serie se queda en menos del 60 % de la meta, se ofrece terminarla
 * con el paso anterior. null si no aplica (ya es el primer paso o la serie fue buena).
 */
export function ofertaBajada(skill: Skill, nivel: number, hecho: number, meta: number): OfertaBajada | null {
  if (nivel <= 0 || meta <= 0 || hecho >= meta * 0.6) return null
  const previo = nivel - 1
  const metrica = metricaNivel(skill, previo)
  const metaPrevio = guiaDe(skill.id, previo)?.meta ?? skill.objetivo
  // lo que falta, proporcional al paso anterior (que es más fácil): al menos 1
  const falta = Math.max(0, meta - hecho) / meta
  const objetivo = Math.max(metrica === 'segundos' ? 5 : 1, Math.round(metaPrevio * Math.min(1, falta + 0.2) / (metrica === 'segundos' ? 5 : 1)) * (metrica === 'segundos' ? 5 : 1))
  return { nivel: previo, nombre: skill.progresiones[previo], objetivo, metrica }
}

/** Cuánto exige cada skill (técnica y coordinación primero, lo que más cansa al final). Menor = antes. */
const ORDEN: Record<string, number> = {
  handstand: 1, hspu: 2, planche: 3, 'front-lever': 4, 'back-lever': 4, 'human-flag': 4, 'muscle-up': 5,
  'l-sit': 6, 'dragon-flag': 6, 'pistol-squat': 7, 'shrimp-squat': 7, 'dominadas-prono': 8, 'dominadas-supinas': 8, 'dominadas-anillas': 8,
  fondos: 9, flexiones: 9, 'toes-to-bar': 10, 'nordic-curl': 11, 'dead-hang': 12, 'calf-raise': 13,
}

/** Rutina en orden óptimo: lo que pide más técnica, fresco y primero; lo que más fatiga, al final. Estable. */
export function ordenOptimo<T extends { skill: Skill }>(bloques: T[]): T[] {
  return bloques.map((b, i) => ({ b, i })).sort((x, y) => (ORDEN[x.b.skill.id] ?? 8) - (ORDEN[y.b.skill.id] ?? 8) || x.i - y.i).map((x) => x.b)
}

export interface Cercana {
  skill: Skill
  /** paso actual y siguiente */
  nivel: number
  siguiente: string
  mejor: number
  meta: number
  metrica: Metrica
  /** 0..1 hacia la meta del paso actual */
  pct: number
  /** ya cumples el criterio: solo falta intentar el siguiente paso */
  listo: boolean
  falta: string
}

/** Las skills que tienes más a mano: las que están más cerca de pasar al siguiente paso. */
export function skillsCercanas(e: Estado, n = 3): Cercana[] {
  const out: Cercana[] = []
  for (const skill of catalogo.skills) {
    const m = e.marcas[skill.id]
    if (!m || m.nivel >= skill.progresiones.length - 1) continue
    const meta = guiaDe(skill.id, m.nivel)?.meta ?? skill.objetivo
    const mejor = mejorEnNivel(skill.id, m.nivel, e)
    const metrica = metricaNivel(skill, m.nivel)
    const pct = Math.min(1, mejor / meta)
    const u = unidad({ metrica }, meta - mejor)
    out.push({
      skill, nivel: m.nivel, siguiente: skill.progresiones[m.nivel + 1], mejor, meta, metrica, pct, listo: pct >= 1,
      falta: pct >= 1 ? `Cumples el criterio: prueba ${skill.progresiones[m.nivel + 1]}.` : `Te faltan ${meta - mejor} ${u} en ${skill.progresiones[m.nivel]}.`,
    })
  }
  return out.sort((a, b) => b.pct - a.pct || b.nivel - a.nivel).slice(0, n)
}

export type { Bloque }
