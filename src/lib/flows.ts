import type { Flow, PasoFlow } from './types'

export type TipoEvento = 'prep' | 'trabajo' | 'descanso'

export interface Evento {
  tipo: TipoEvento
  /** índice del paso */
  paso: number
  /** segundos; 0 = sin límite (repeticiones: termina cuando pulsas "Hecho") */
  dur: number
}

/** Cuenta atrás antes de cada paso. */
export const PREP = 3

/**
 * Línea de tiempo de un flow. Los pasos de segundos duran lo que pide el paso; los de repeticiones esperan a que pulses.
 * El descanso después del último paso no se incluye.
 */
export function lineaDeTiempo(pasos: PasoFlow[], segundos: (p: PasoFlow) => boolean): Evento[] {
  const out: Evento[] = []
  pasos.forEach((p, i) => {
    out.push({ tipo: 'prep', paso: i, dur: PREP })
    out.push({ tipo: 'trabajo', paso: i, dur: segundos(p) ? p.valor : 0 })
    if (i < pasos.length - 1 && p.descanso > 0) out.push({ tipo: 'descanso', paso: i, dur: p.descanso })
  })
  return out
}

/** Duración estimada en segundos (las repeticiones cuentan ~3 s cada una). */
export function duracionFlow(f: Pick<Flow, 'pasos'>, segundos: (p: PasoFlow) => boolean): number {
  return lineaDeTiempo(f.pasos, segundos).reduce((a, e) => a + (e.tipo === 'trabajo' && e.dur === 0 ? (f.pasos[e.paso].valor || 1) * 3 : e.dur), 0)
}

export function textoDuracion(seg: number): string {
  const m = Math.round(seg / 60)
  return m < 1 ? `${seg} s` : `${m} min`
}
