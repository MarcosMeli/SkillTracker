import { guiaDe } from '../data/guias'
import { catalogo, metricaNivel } from './catalogo'
import { avanceSkill, listoParaAvanzar, porcentajePorGrupo, siguienteObjetivo } from './progreso'
import { grupoDe } from './catalogo'
import type { Estado, Metrica, Skill } from './types'
import { REQUISITOS } from './requisitos'
import { ajustarDeload, deloadActivo } from './sesiones'
import { ordenOptimo } from './entreno'
import { adaptacion, lesionesActivas, NOMBRE_ZONA, nivelSeguro } from './lesiones'

export interface Bloque {
  skill: Skill
  nivel: number
  series: number
  meta: number
  metrica: Metrica
  descanso: number // segundos
  motivo: string
  /** skill que había antes de cambiar el ejercicio */
  original?: string
}

export interface Rutina {
  bloques: Bloque[]
  fuerza: string[]
  /** semana de descarga activa: volumen e intensidad reducidos */
  deload: boolean
  /** zonas lesionadas que adaptan la rutina, y skills que se quitaron */
  lesion?: { zonas: string[]; quitadas: string[]; rehab: boolean }
}

/** Semilla por día: la rutina cambia cada día pero es estable dentro del mismo día. */
function semilla(d = new Date()) {
  return d.getFullYear() * 1000 + Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86400000)
}

/**
 * Rutina del día:
 *  - el siguiente objetivo sugerido,
 *  - 2-3 skills en curso (rotando por día), priorizando las listas para subir de nivel,
 *  - 1 skill del grupo más flojo,
 *  - ejercicios de fuerza de esas skills.
 */
export function rutinaDelDia(e: Estado, hoy = new Date()): Rutina {
  const elegidas: { s: Skill; motivo: string }[] = []
  const add = (s: Skill | undefined, motivo: string) => {
    if (!s || elegidas.some((x) => x.s.id === s.id) || elegidas.length >= 5) return
    // con una lesión activa, fuera lo que hay que evitar
    if (nivelSeguro(e, s.id, 0) === null) {
      if (!quitadas.includes(s.nombre)) quitadas.push(s.nombre)
      return
    }
    elegidas.push({ s, motivo })
  }
  const quitadas: string[] = []

  for (const s of catalogo.skills) if (listoParaAvanzar(s, e)) add(s, 'Nuevo nivel desbloqueable')

  const obj = siguienteObjetivo(e)
  if (obj) add(obj.skill, 'Siguiente objetivo')

  const enCurso = catalogo.skills.filter((s) => {
    const a = avanceSkill(s, e)
    return a > 0 && a < 1
  })
  const seed = semilla(hoy)
  for (let i = 0; i < enCurso.length && elegidas.length < 4; i++) add(enCurso[(seed + i) % enCurso.length], 'En curso')

  const pg = porcentajePorGrupo(e)
  const flojo = (Object.keys(pg) as (keyof typeof pg)[]).sort((a, b) => pg[a] - pg[b])[0]
  add(
    catalogo.skills.find((s) => avanceSkill(s, e) < 1 && s.primarios.some((m) => grupoDe(m) === flojo)),
    `Tu grupo más flojo (${flojo})`,
  )

  const deload = deloadActivo(e, hoy)
  const bloques = ordenOptimo(elegidas.map(({ s, motivo }) => crearBloque(e, s, motivo, deload)))
  const fuerza = fuerzaDe(bloques, deload)
  const activas = lesionesActivas(e)
  const lesion = activas.length ? { zonas: [...new Set(activas.map((l) => NOMBRE_ZONA[l.zona]))], quitadas, rehab: true } : undefined
  return { bloques, fuerza, deload, lesion }
}

/** Bloque de una skill en tu nivel, ajustado a descarga y lesiones. La skill debe ser entrenable (nivelSeguro ≠ null). */
export function crearBloque(e: Estado, s: Skill, motivo: string, deload: boolean): Bloque {
  const m = e.marcas[s.id]
  let nivel = m ? m.nivel : 0
  if (listoParaAvanzar(s, e) && !deload) nivel = m!.nivel + 1
  nivel = Math.min(nivel, s.progresiones.length - 1)
  const seguro = nivelSeguro(e, s.id, nivel)!
  const adaptada = seguro < nivel
  nivel = seguro
  const g = guiaDe(s.id, nivel)
  const metrica = metricaNivel(s, nivel)
  let series = g?.series ?? 3
  let meta = g?.meta ?? s.objetivo
  if (deload) ({ series, meta } = ajustarDeload(series, meta, metrica))
  return {
    skill: s,
    nivel,
    series,
    meta,
    metrica,
    descanso: metrica === 'segundos' ? 120 : 150,
    motivo: adaptada ? `Adaptado por tu ${NOMBRE_ZONA[adaptacion(e, s.id)[0].zona]}` : deload ? `Descarga · ${motivo.toLowerCase()}` : motivo,
  }
}

/** Ejercicios de fuerza complementaria de esos bloques. */
export function fuerzaDe(bloques: Bloque[], deload: boolean): string[] {
  return [...new Set(bloques.flatMap((b) => b.skill.fuerza))].slice(0, deload ? 2 : 4)
}

/**
 * Ejercicios que trabajan lo mismo que `skill`, del más parecido al menos: comparten músculos
 * principales, cumples sus requisitos y ninguna lesión los desaconseja.
 */
export function alternativas(e: Estado, skill: Skill, excluir: string[] = []): Skill[] {
  const parecido = (s: Skill) => {
    const comunes = s.primarios.filter((m) => skill.primarios.includes(m)).length
    if (!comunes) return 0
    const todos = new Set([...s.primarios, ...skill.primarios]).size
    const secundarios = s.secundarios.filter((m) => skill.secundarios.includes(m)).length
    return comunes / todos + secundarios * 0.05
  }
  return catalogo.skills
    .filter((s) => s.id !== skill.id && !excluir.includes(s.id) && nivelSeguro(e, s.id, 0) !== null)
    .filter((s) => e.marcas[s.id] || (REQUISITOS[s.id] ?? []).every((r) => (e.marcas[r.skillId]?.nivel ?? -1) >= r.nivel))
    .map((s) => ({ s, p: parecido(s) }))
    .filter((x) => x.p > 0)
    .sort((a, b) => b.p - a.p)
    .map((x) => x.s)
}

/** Cambia un bloque por la siguiente alternativa; al acabarlas vuelve al original. null si no hay ninguna. */
export function reemplazarBloque(e: Estado, bloques: Bloque[], b: Bloque, deload: boolean): Bloque | null {
  const base = catalogo.skills.find((s) => s.id === (b.original ?? b.skill.id))!
  const otros = bloques.filter((x) => x !== b).map((x) => x.skill.id)
  const ciclo = [base, ...alternativas(e, base, otros)].filter((s) => !otros.includes(s.id))
  const i = ciclo.findIndex((s) => s.id === b.skill.id)
  const sig = ciclo[(i + 1) % ciclo.length]
  if (!sig || sig.id === b.skill.id) return null
  if (sig.id === base.id) return crearBloque(e, base, 'En curso', deload)
  return { ...crearBloque(e, sig, `En vez de ${base.nombre}`, deload), original: base.id }
}

/** Vuelve a aplicar los cambios de ejercicio de hoy (id original → id elegido) a la rutina recién calculada. */
export function aplicarCambios(e: Estado, r: Rutina, cambios: Record<string, string>): Rutina {
  let bloques = r.bloques
  for (const [de, a] of Object.entries(cambios)) {
    const viejo = bloques.find((b) => b.skill.id === de)
    const s = catalogo.skills.find((x) => x.id === a)
    const base = catalogo.skills.find((x) => x.id === de)
    if (!base || !s || nivelSeguro(e, a, 0) === null) continue
    // el elegido ya entró por su cuenta: solo se quita el que cambiaste
    if (bloques.some((b) => b.skill.id === a)) {
      bloques = bloques.filter((b) => b !== viejo)
      continue
    }
    const nuevo = { ...crearBloque(e, s, `En vez de ${base.nombre}`, r.deload), original: de }
    // al registrar series la rutina se recalcula y el original puede haber salido: el elegido se queda igual
    bloques = viejo ? bloques.map((b) => (b === viejo ? nuevo : b)) : [nuevo, ...bloques]
  }
  return bloques === r.bloques ? r : { ...r, bloques, fuerza: fuerzaDe(bloques, r.deload) }
}
