import { catalogo, getSkill } from './catalogo'
import { diaDe } from './store'
import type { Estado, Marca, Registro } from './types'

export interface Desbloqueo {
  skillId: string
  nivel: number
  fecha: string
  /** último paso de la skill */
  completa: boolean
}

export interface LineaTiempo {
  /** lo desbloqueado en el test inicial (todo el mismo día) */
  inicio: { fecha: string; desbloqueos: Desbloqueo[] } | null
  /** desbloqueos posteriores, del más nuevo al más viejo */
  eventos: Desbloqueo[]
}

/** ¿Es un registro del test inicial (mismo día en que se completó)? */
function esDelTestInicial(e: Estado, r: Registro) {
  return !!r.test && !!e.onboarding && diaDe(r.fecha) === diaDe(e.onboarding)
}

/**
 * Fecha en que se desbloqueó cada progresión: el primer registro en ese nivel (o uno superior).
 * Si se marcó a mano sin registrar, usa la fecha de la marca.
 */
export function lineaDeSkills(e: Estado): LineaTiempo {
  const primeros = new Map<string, Registro[]>()
  for (const r of e.historial) {
    const l = primeros.get(r.skillId) ?? []
    l.push(r)
    primeros.set(r.skillId, l)
  }
  const inicio: Desbloqueo[] = []
  const eventos: Desbloqueo[] = []
  for (const [skillId, m] of Object.entries(e.marcas)) {
    const s = getSkill(skillId)
    if (!s) continue
    const regs = (primeros.get(skillId) ?? []).sort((a, b) => a.fecha.localeCompare(b.fecha))
    for (let i = 0; i <= Math.min(m.nivel, s.progresiones.length - 1); i++) {
      const r = regs.find((x) => x.nivel >= i)
      const d: Desbloqueo = { skillId, nivel: i, fecha: r?.fecha ?? m.fecha, completa: i === s.progresiones.length - 1 }
      if ((r && esDelTestInicial(e, r)) || (!r && e.onboarding && diaDe(m.fecha) === diaDe(e.onboarding))) inicio.push(d)
      else eventos.push(d)
    }
  }
  eventos.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.nivel - a.nivel)
  return {
    inicio: inicio.length ? { fecha: e.onboarding!, desbloqueos: inicio } : null,
    eventos,
  }
}

/** Primera fecha con datos (registro o marca), o null si no hay nada. */
export function primeraFecha(e: Estado): string | null {
  const f = [...e.historial.map((r) => r.fecha), ...Object.values(e.marcas).map((m) => m.fecha)].sort()
  return f[0] ?? null
}

/** Las marcas que tenías al final del día `dia` (YYYY-MM-DD). */
export function marcasEn(e: Estado, dia: string): Record<string, Marca> {
  const out: Record<string, Marca> = {}
  for (const s of catalogo.skills) {
    const m = e.marcas[s.id]
    const antes = e.historial.filter((r) => r.skillId === s.id && diaDe(r.fecha) <= dia)
    let nivel = antes.reduce((a, r) => Math.max(a, r.nivel), -1)
    // niveles marcados a mano
    if (m && diaDe(m.fecha) <= dia) nivel = Math.max(nivel, m.nivel)
    if (m) nivel = Math.min(nivel, m.nivel) // por si se corrigió a la baja
    if (nivel < 0) continue
    const valor = antes.filter((r) => r.nivel === nivel).reduce((a, r) => Math.max(a, r.valor), 0)
    out[s.id] = { nivel, valor, fecha: antes[0]?.fecha ?? m!.fecha }
  }
  return out
}

/** Estado "como estaba" ese día, para pintar el diagrama con las funciones de siempre. */
export function estadoEn(e: Estado, dia: string): Estado {
  return { ...e, marcas: marcasEn(e, dia) }
}
