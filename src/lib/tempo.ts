/**
 * Tempo de una repetición, p. ej. "3-1-3": 3 s bajando, 1 s de pausa abajo, 3 s subiendo.
 * Un cuarto número opcional es la pausa arriba ("3-1-3-1").
 */
export interface Tempo {
  baja: number
  pausa: number
  sube: number
  arriba: number
}

export type NombreFase = 'Baja' | 'Pausa' | 'Sube' | 'Arriba'

export interface Fase {
  nombre: NombreFase
  seg: number
}

export const TEMPOS_RAPIDOS = ['3-1-3', '4-0-1', '3-2-1', '2-2-2', '5-0-5']

export function parseTempo(t: string): Tempo | null {
  const n = t.trim().split(/[-\s.,/:]+/).filter(Boolean).map(Number)
  if (n.length < 3 || n.length > 4 || n.some((x) => !Number.isFinite(x) || x < 0 || x > 30)) return null
  const [baja, pausa, sube, arriba = 0] = n
  if (baja + pausa + sube + arriba <= 0) return null
  return { baja, pausa, sube, arriba }
}

export function textoTempo(t: Tempo): string {
  return [t.baja, t.pausa, t.sube, ...(t.arriba ? [t.arriba] : [])].join('-')
}

/** Skills que arrancan desde abajo (colgado o con el talón bajo): la rep empieza subiendo. */
const DESDE_ABAJO = ['dominadas-supinas', 'dominadas-prono', 'dominadas-anillas', 'muscle-up', 'toes-to-bar', 'calf-raise']
export function empiezaAbajo(skillId: string): boolean {
  return DESDE_ABAJO.includes(skillId)
}

/** Fases de una repetición en orden (las de 0 segundos se saltan). */
export function fasesDeRep(t: Tempo, desdeAbajo = false): Fase[] {
  const bajar: Fase[] = [
    { nombre: 'Baja', seg: t.baja },
    { nombre: 'Pausa', seg: t.pausa },
  ]
  const subir: Fase[] = [
    { nombre: 'Sube', seg: t.sube },
    { nombre: 'Arriba', seg: t.arriba },
  ]
  return (desdeAbajo ? [...subir, ...bajar] : [...bajar, ...subir]).filter((x) => x.seg > 0)
}

export function duracionRep(t: Tempo): number {
  return t.baja + t.pausa + t.sube + t.arriba
}

export interface PosicionTempo {
  /** repetición en curso (1-based); si terminó, reps + 1 */
  rep: number
  fase: Fase | null
  /** segundos que quedan de la fase */
  restante: number
  /** número único de cada fase de la serie, para detectar cambios */
  indice: number
  terminado: boolean
}

/** Dónde estás `seg` segundos después de empezar una serie de `reps` repeticiones. */
export function posicionEn(t: Tempo, reps: number, seg: number, desdeAbajo = false): PosicionTempo {
  const fases = fasesDeRep(t, desdeAbajo)
  const dur = duracionRep(t)
  if (seg >= dur * reps) return { rep: reps + 1, fase: null, restante: 0, indice: -1, terminado: true }
  const rep = Math.floor(seg / dur)
  let resto = seg - rep * dur
  for (let i = 0; i < fases.length; i++) {
    if (resto < fases[i].seg) return { rep: rep + 1, fase: fases[i], restante: fases[i].seg - resto, indice: rep * 10 + i, terminado: false }
    resto -= fases[i].seg
  }
  return { rep: reps + 1, fase: null, restante: 0, indice: -1, terminado: true }
}

/** Frecuencia del pitido de cada fase: grave al bajar, medio en las pausas, agudo al subir. */
export const PITIDO_FASE: Record<NombreFase, number> = { Baja: 520, Pausa: 780, Sube: 1100, Arriba: 780 }
