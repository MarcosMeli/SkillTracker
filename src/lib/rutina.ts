import { guiaDe } from '../data/guias'
import { catalogo, metricaNivel } from './catalogo'
import { avanceSkill, listoParaAvanzar, porcentajePorGrupo, siguienteObjetivo } from './progreso'
import { grupoDe } from './catalogo'
import type { Estado, Metrica, Skill } from './types'
import { ajustarDeload, deloadActivo } from './sesiones'
import { adaptacion, lesionesActivas, NOMBRE_ZONA, nivelSeguro } from './lesiones'

export interface Bloque {
  skill: Skill
  nivel: number
  series: number
  meta: number
  metrica: Metrica
  descanso: number // segundos
  motivo: string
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
  const bloques = elegidas.map<Bloque>(({ s, motivo }) => {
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
      motivo: adaptada
        ? `Adaptado por tu ${NOMBRE_ZONA[adaptacion(e, s.id)[0].zona]}`
        : deload
          ? `Descarga · ${motivo.toLowerCase()}`
          : motivo,
    }
  })
  const fuerza = [...new Set(bloques.flatMap((b) => b.skill.fuerza))].slice(0, deload ? 2 : 4)
  const activas = lesionesActivas(e)
  const lesion = activas.length ? { zonas: [...new Set(activas.map((l) => NOMBRE_ZONA[l.zona]))], quitadas, rehab: true } : undefined
  return { bloques, fuerza, deload, lesion }
}
