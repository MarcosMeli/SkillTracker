import { TENDONES } from '../data/tendones'
import { REQUISITOS_MOVILIDAD } from '../data/movilidad'
import { getSkill, grupoDe, MUSCULO_NOMBRE } from './catalogo'
import { porcentajePorMusculo } from './progreso'
import { REQUISITOS } from './requisitos'
import { diaDe } from './store'
import type { Estado } from './types'

export type TipoFreno = 'skill' | 'musculo' | 'movilidad' | 'tendon'

export interface Freno {
  tipo: TipoFreno
  titulo: string
  detalle: string
  /** 0-100: cuánto te frena (para ordenar) */
  impacto: number
  /** skill a la que ir para trabajarlo */
  skillId?: string
  nivel?: number
  /** ejercicios de fuerza sugeridos */
  ejercicios?: string[]
}

/**
 * "¿Qué me falta para…?": qué te frena para llegar a la última progresión de una skill, ordenado por impacto.
 * Mezcla requisitos de otras skills, músculos poco desarrollados, movilidad y tendones.
 */
export function queFalta(e: Estado, skillId: string, hoy = new Date()): Freno[] {
  const s = getSkill(skillId)
  if (!s) return []
  const meta = s.progresiones.length - 1
  const out: Freno[] = []

  // 1. requisitos en otras skills
  for (const r of REQUISITOS[skillId] ?? []) {
    const rs = getSkill(r.skillId)
    const actual = e.marcas[r.skillId]?.nivel ?? -1
    if (!rs || actual >= r.nivel) continue
    const hueco = r.nivel - actual
    out.push({
      tipo: 'skill',
      titulo: rs.progresiones[r.nivel],
      detalle: `${rs.nombre}: ahora ${actual >= 0 ? rs.progresiones[actual] : 'sin empezar'}. Faltan ${hueco} ${hueco === 1 ? 'paso' : 'pasos'}.`,
      impacto: Math.min(100, 55 + hueco * 12),
      skillId: r.skillId,
      nivel: r.nivel,
    })
  }

  // 2. movilidad que pide alguna progresión de la skill
  for (const r of REQUISITOS_MOVILIDAD[skillId] ?? []) {
    const ms = getSkill(r.skillId)
    const actual = e.marcas[r.skillId]?.nivel ?? -1
    if (!ms || actual >= r.nivel || r.desde > meta) continue
    const hueco = r.nivel - actual
    out.push({
      tipo: 'movilidad',
      titulo: `${ms.nombre}: ${ms.progresiones[r.nivel]}`,
      detalle: `${r.porque}. Te frena desde «${s.progresiones[r.desde]}».`,
      // cuanto antes aparece en la progresión, más frena
      impacto: Math.min(100, 40 + hueco * 8 + (meta - r.desde) * 6),
      skillId: r.skillId,
      nivel: r.nivel,
    })
  }

  // 3. músculos principales poco desarrollados (los secundarios pesan la mitad)
  const pct = porcentajePorMusculo(e)
  const musculos = [...s.primarios.map((m) => [m, 1] as const), ...s.secundarios.map((m) => [m, 0.5] as const)]
    .filter(([m]) => grupoDe(m) && (pct[m] ?? 0) < 60)
    .map(([m, peso]) => ({ m, peso, p: pct[m] ?? 0 }))
    .sort((a, b) => (100 - b.p) * b.peso - (100 - a.p) * a.peso)
    .slice(0, 3)
  for (const { m, peso, p } of musculos) {
    out.push({
      tipo: 'musculo',
      titulo: MUSCULO_NOMBRE[m] ?? m,
      detalle: `Lo tienes al ${p} % entre todas tus skills${peso === 1 ? ' y es músculo principal aquí' : ''}.`,
      impacto: Math.round(Math.min(100, (100 - p) * peso * 0.8)),
      ejercicios: s.fuerza.slice(0, 3),
    })
  }

  // 4. tendones que cargan esta skill y llevas días sin trabajar
  const dias = Object.entries(e.tendonesLog ?? {})
  for (const t of TENDONES.filter((x) => x.skills.includes(skillId))) {
    const ultimo = dias.filter(([, v]) => v.ids.includes(t.id)).map(([d]) => d).sort().pop()
    const sin = ultimo ? Math.floor((Date.parse(diaDe(hoy)) - Date.parse(ultimo)) / 86400000) : null
    if (sin !== null && sin <= 7) continue
    const nivel = e.tendones?.[t.id]?.nivel ?? 0
    out.push({
      tipo: 'tendon',
      titulo: t.nombre,
      detalle: `${sin === null ? 'Aún no los has trabajado' : `Llevas ${sin} días sin trabajarlos`}; van por ejercicio ${nivel + 1} de ${t.progresion.length}.`,
      impacto: Math.round(25 + (1 - nivel / t.progresion.length) * 25 + (sin === null ? 8 : Math.min(8, sin / 4))),
    })
  }

  return out.sort((a, b) => b.impacto - a.impacto)
}

/** Etiqueta corta del tipo de freno. */
export const ETIQUETA_FRENO: Record<TipoFreno, string> = { skill: 'Skill previa', musculo: 'Músculo', movilidad: 'Movilidad', tendon: 'Tendones' }
