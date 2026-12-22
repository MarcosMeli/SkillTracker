/**
 * Velocidad por repetición: tiempos de cada rep (décimas de segundo) medidos con la cámara.
 * La fatiga se nota cuando una rep tarda un 20 % más que tus primeras (pérdida de velocidad habitual).
 */
export interface AnalisisVelocidad {
  /** tiempo de referencia: mediana de las 3 primeras reps (ds) */
  base: number
  /** primera rep (1-based) un 20 % más lenta que la referencia, si la hay */
  fatigaRep?: number
  /** lo que tarda más la última rep respecto a la referencia, en % */
  perdida: number
  /** velocidad relativa de cada rep (100 = igual que la referencia) */
  relativa: number[]
}

export const UMBRAL_FATIGA = 0.2

export function analizarVelocidad(ds: number[]): AnalisisVelocidad | null {
  if (ds.length < 3) return null
  const ini = [...ds.slice(0, 3)].sort((a, b) => a - b)
  const base = ini[1]
  if (base <= 0) return null
  const relativa = ds.map((d) => Math.round((100 * base) / Math.max(1, d)))
  let fatigaRep: number | undefined
  if (ds.length >= 4) {
    const i = ds.findIndex((d, k) => k >= 2 && d >= base * (1 + UMBRAL_FATIGA))
    if (i >= 0) fatigaRep = i + 1
  }
  return { base, fatigaRep, perdida: Math.round((100 * (ds[ds.length - 1] - base)) / base), relativa }
}

/** Texto corto para el historial y el resumen. */
export function resumenVelocidad(ds: number[]): string | null {
  const a = analizarVelocidad(ds)
  if (!a) return null
  return a.fatigaRep ? `fatiga desde la rep ${a.fatigaRep}` : 'sin pérdida de velocidad notable'
}
