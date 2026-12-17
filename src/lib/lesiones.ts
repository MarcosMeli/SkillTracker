import { getSkill } from './catalogo'
import { diaDe } from './store'
import type { Estado, Lesion, Zona } from './types'

/**
 * Qué hacer con cada skill mientras tienes una zona lesionada.
 * - evitar: no se entrena (sale de la rutina del día) y se propone otra cosa.
 * - max: se entrena como mucho hasta esa progresión (índice), que carga menos la zona.
 * Orientativo: no sustituye a un fisio o médico.
 */
type Regla = { evitar: true; motivo: string; alternativa: string } | { evitar?: false; max: number; motivo: string; alternativa?: string }

const R: Record<Zona, Record<string, Regla>> = {
  hombros: {
    planche: { evitar: true, motivo: 'Mucha carga en el hombro con el brazo estirado', alternativa: 'Plancha frontal y scapular push-ups' },
    handstand: { evitar: true, motivo: 'Todo el peso sobre los hombros en flexión máxima', alternativa: 'Pike hold suave si no duele' },
    hspu: { evitar: true, motivo: 'Empuje vertical con todo el peso', alternativa: 'Flexiones inclinadas' },
    'muscle-up': { evitar: true, motivo: 'La transición fuerza el hombro en rotación interna', alternativa: 'Remo australiano y dominadas al pecho suaves' },
    'back-lever': { evitar: true, motivo: 'Extensión de hombro máxima con carga', alternativa: 'German hang muy suave o nada' },
    'human-flag': { evitar: true, motivo: 'Carga asimétrica muy alta en el hombro', alternativa: 'Plancha lateral' },
    'front-lever': { max: 0, motivo: 'Mucha palanca en el hombro', alternativa: 'Tuck corto o active hang' },
    fondos: { max: 0, motivo: 'El fondo profundo estira la cápsula anterior del hombro', alternativa: 'Support hold' },
    flexiones: { max: 1, motivo: 'Evita variantes adelantadas', alternativa: 'Flexiones inclinadas o normales sin dolor' },
    'dominadas-prono': { max: 0, motivo: 'Tirón vertical con brazos por encima de la cabeza', alternativa: 'Remo australiano' },
    'dominadas-supinas': { max: 0, motivo: 'Tirón vertical con brazos por encima de la cabeza', alternativa: 'Remo australiano' },
    'dominadas-anillas': { max: 0, motivo: 'Tirón vertical con brazos por encima de la cabeza', alternativa: 'Remo en anillas' },
  },
  codos: {
    'muscle-up': { evitar: true, motivo: 'Mucho estrés en el codo en la transición', alternativa: 'Trabajo de piernas y core' },
    planche: { evitar: true, motivo: 'Brazo recto con mucha carga en el bíceps distal', alternativa: 'Planche lean muy suave o nada' },
    'back-lever': { evitar: true, motivo: 'Brazo recto en supinación, tira del bíceps', alternativa: 'Core en el suelo' },
    'front-lever': { evitar: true, motivo: 'Brazo recto con palanca larga', alternativa: 'Hollow body hold' },
    'dominadas-supinas': { max: 0, motivo: 'El agarre supino carga el bíceps y el codo', alternativa: 'Remo australiano con agarre neutro' },
    'dominadas-prono': { max: 0, motivo: 'Tirón con todo el peso', alternativa: 'Remo australiano' },
    'dominadas-anillas': { max: 0, motivo: 'Tirón con todo el peso', alternativa: 'Remo en anillas' },
    fondos: { max: 0, motivo: 'Mucha flexión de codo con todo el peso', alternativa: 'Support hold' },
    flexiones: { max: 1, motivo: 'Evita diamante y pseudo planche', alternativa: 'Flexiones con manos abiertas' },
    hspu: { max: 0, motivo: 'Mucha carga en el codo', alternativa: 'Pike push-up suave' },
  },
  munecas: {
    planche: { evitar: true, motivo: 'Extensión de muñeca máxima con mucho peso', alternativa: 'Remo y core' },
    handstand: { evitar: true, motivo: 'Todo el peso sobre las muñecas extendidas', alternativa: 'Trabajo de hombro sin apoyo de manos' },
    hspu: { evitar: true, motivo: 'Todo el peso sobre las muñecas', alternativa: 'Flexiones sobre puños o paralelas' },
    flexiones: { max: 1, motivo: 'Con las manos planas la muñeca se extiende mucho', alternativa: 'Sobre puños, paralelas o mancuernas' },
    'l-sit': { max: 2, motivo: 'En el suelo la muñeca se extiende', alternativa: 'L-sit en paralelas' },
    'human-flag': { evitar: true, motivo: 'Agarre lateral muy exigente', alternativa: 'Plancha lateral' },
  },
  'espalda-baja': {
    'dragon-flag': { evitar: true, motivo: 'Mucha carga en la zona lumbar si se arquea', alternativa: 'Dead bug y hollow body' },
    'front-lever': { evitar: true, motivo: 'La cadera cae y arquea la lumbar', alternativa: 'Remo australiano' },
    'back-lever': { evitar: true, motivo: 'Extensión lumbar con carga', alternativa: 'Bird dog' },
    'toes-to-bar': { max: 1, motivo: 'Evita el balanceo (kipping)', alternativa: 'Knee raise lento' },
    'nordic-curl': { max: 0, motivo: 'La cadera se dobla y tira de la lumbar', alternativa: 'Puente de glúteo' },
    'pistol-squat': { max: 1, motivo: 'Abajo la pelvis se mete y redondea la lumbar', alternativa: 'Búlgara' },
    'human-flag': { evitar: true, motivo: 'Mucha carga lateral en la columna', alternativa: 'Plancha lateral corta' },
  },
  rodillas: {
    'pistol-squat': { evitar: true, motivo: 'Flexión profunda de rodilla con todo el peso en una pierna', alternativa: 'Puente de glúteo y sentadilla a caja alta' },
    'shrimp-squat': { evitar: true, motivo: 'Flexión profunda con la rodilla de atrás apoyada', alternativa: 'Puente de glúteo' },
    'nordic-curl': { evitar: true, motivo: 'Mucha presión sobre la rodilla apoyada', alternativa: 'Curl de isquios con deslizamiento (slider)' },
    'calf-raise': { max: 0, motivo: 'De pie con las dos piernas', alternativa: 'Elevación de talones sentado' },
  },
}

/** Ejercicios suaves de mantenimiento por zona (orientativos). */
export const REHAB: Record<Zona, string[]> = {
  hombros: ['Rotación externa con banda', 'Face pull con banda', 'Scapular push-ups', 'Movilidad de hombro sin dolor'],
  codos: ['Excéntricos de muñeca con mancuerna ligera', 'Pronación y supinación con mancuerna', 'Isométricos de bíceps suaves'],
  munecas: ['Movilidad de muñeca en cuadrupedia', 'Flexiones sobre puños', 'Fortalecer antebrazo con banda'],
  'espalda-baja': ['Dead bug', 'Bird dog', 'Puente de glúteo', 'Caminar'],
  rodillas: ['Isométrico en pared (wall sit) sin dolor', 'Extensión terminal de rodilla con banda', 'Puente de glúteo'],
}

export const NOMBRE_ZONA: Record<Zona, string> = {
  hombros: 'hombro',
  codos: 'codo',
  munecas: 'muñeca',
  'espalda-baja': 'espalda baja',
  rodillas: 'rodilla',
}

export function lesionesActivas(e: Estado): Lesion[] {
  return (e.lesiones ?? []).filter((l) => !l.hasta)
}

export interface Adaptacion {
  zona: Zona
  evitar: boolean
  /** progresión máxima recomendada (si no se evita) */
  max?: number
  motivo: string
  alternativa?: string
}

/** Cómo adaptar una skill por las lesiones activas (la más restrictiva primero). */
export function adaptacion(e: Estado, skillId: string): Adaptacion[] {
  const out: Adaptacion[] = []
  for (const l of lesionesActivas(e)) {
    const r = R[l.zona][skillId]
    if (!r) continue
    out.push(r.evitar ? { zona: l.zona, evitar: true, motivo: r.motivo, alternativa: r.alternativa } : { zona: l.zona, evitar: false, max: r.max, motivo: r.motivo, alternativa: r.alternativa })
  }
  return out.sort((a, b) => Number(b.evitar) - Number(a.evitar) || (a.max ?? 99) - (b.max ?? 99))
}

/** Nivel con el que entrenar una skill teniendo en cuenta las lesiones, o null si hay que evitarla. */
export function nivelSeguro(e: Estado, skillId: string, nivel: number): number | null {
  const a = adaptacion(e, skillId)
  if (a.some((x) => x.evitar)) return null
  const tope = Math.min(...a.map((x) => x.max ?? 99))
  return Math.min(nivel, tope)
}

/** Skills afectadas por una zona (para el resumen de la lesión). */
export function skillsAfectadas(zona: Zona): { id: string; nombre: string; evitar: boolean; texto: string }[] {
  return Object.entries(R[zona]).map(([id, r]) => {
    const s = getSkill(id)!
    return {
      id,
      nombre: s.nombre.replace(/\s*\(.*\)/, ''),
      evitar: !!r.evitar,
      texto: r.evitar ? `Evitar · ${r.alternativa}` : `Hasta ${s.progresiones[(r as { max: number }).max]}${r.alternativa ? ` · ${r.alternativa}` : ''}`,
    }
  })
}

/** Zonas con molestias en 3+ de los últimos 14 días y sin lesión activa: proponer registrarla. */
export function zonasARegistrar(e: Estado, hoy = new Date()): Zona[] {
  const d = new Date(hoy)
  d.setDate(d.getDate() - 13)
  const desde = diaDe(d)
  const cuenta: Partial<Record<Zona, number>> = {}
  for (const [dia, n] of Object.entries(e.notas ?? {})) if (dia >= desde) for (const z of n.molestias) cuenta[z] = (cuenta[z] ?? 0) + 1
  const activas = new Set(lesionesActivas(e).map((l) => l.zona))
  return (Object.keys(cuenta) as Zona[]).filter((z) => cuenta[z]! >= 3 && !activas.has(z))
}

export function diasEntre(desde: string, hasta?: string): number {
  const a = new Date(desde + 'T12:00')
  const b = hasta ? new Date(hasta + 'T12:00') : new Date()
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / 86400000))
}

