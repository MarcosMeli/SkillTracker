import { angulo, inclinacion, lado, type Punto } from './pose.ts'

/**
 * Nota de calidad de un hold (0-100) con la cámara:
 * - línea del cuerpo: cuánto se desvía tu postura de la ideal de esa skill (grados);
 * - temblor: cuánto oscilan hombro y cadera alrededor de su posición media (relativo al torso).
 * Todo se calcula en el dispositivo a partir de los puntos de la pose.
 */

type L = ReturnType<typeof lado>

/** Desviación en grados respecto a la línea ideal de la skill (0 = perfecta). */
const DESVIO: Record<string, (l: L, nivel: number) => number> = {
  'front-lever': (l, n) => (n >= 2 ? 180 - angulo(l.hombro, l.cadera, l.tobillo) : 0) + Math.max(0, inclinacion(l.hombro, l.cadera) - 10),
  'back-lever': (l, n) => (n >= 2 ? 180 - angulo(l.hombro, l.cadera, l.tobillo) : 0) + Math.max(0, inclinacion(l.hombro, l.cadera) - 10),
  planche: (l) => 180 - angulo(l.hombro, l.cadera, l.tobillo),
  handstand: (l) => 180 - angulo(l.hombro, l.cadera, l.tobillo),
  'human-flag': (l) => 180 - angulo(l.hombro, l.cadera, l.tobillo),
  'l-sit': (l, n) => (n <= 2 ? 0 : Math.max(0, 180 - angulo(l.cadera, l.rodilla, l.tobillo))) + Math.max(0, angulo(l.hombro, l.cadera, l.tobillo) - 95),
  'dead-hang': (l) => 180 - angulo(l.muneca, l.hombro, l.cadera),
}

export function soportaCalidad(skillId: string) {
  return skillId in DESVIO
}

/** Puntuación 0-100 de la línea en un fotograma; 10° de desvío ≈ 75, 40° ≈ 0. */
export function puntuarLinea(skillId: string, nivel: number, lm: Punto[]): number | null {
  const f = DESVIO[skillId]
  if (!f || lm.length < 29) return null
  const l = lado(lm)
  if (l.visible < 0.5) return null
  return Math.max(0, Math.min(100, 100 - f(l, nivel) * 2.5))
}

export interface Calidad {
  /** nota global 0-100 */
  total: number
  linea: number
  temblor: number
  fotogramas: number
}

/** Acumula fotogramas durante el hold y calcula la nota al final. */
export class CalidadHold {
  private lineas: number[] = []
  private pts: { t: number; hx: number; hy: number; cx: number; cy: number; torso: number }[] = []

  private skillId: string
  private nivel: number

  constructor(skillId: string, nivel: number) {
    this.skillId = skillId
    this.nivel = nivel
  }

  /** t en ms. Devuelve la nota de línea de este fotograma (para mostrarla en vivo). */
  add(t: number, lm: Punto[]): number | null {
    const s = puntuarLinea(this.skillId, this.nivel, lm)
    if (s === null) return null
    const l = lado(lm)
    this.lineas.push(s)
    this.pts.push({ t, hx: l.hombro.x, hy: l.hombro.y, cx: l.cadera.x, cy: l.cadera.y, torso: Math.hypot(l.hombro.x - l.cadera.x, l.hombro.y - l.cadera.y) || 0.2 })
    return s
  }

  resultado(): Calidad | null {
    const n = this.lineas.length
    if (n < 10) return null
    const linea = this.lineas.reduce((a, b) => a + b, 0) / n
    const temblor = puntuarTemblor(this.pts)
    return { total: Math.round(0.65 * linea + 0.35 * temblor), linea: Math.round(linea), temblor: Math.round(temblor), fotogramas: n }
  }
}

/**
 * 100 = quieto. Se resta la media móvil (~0,6 s) de cada punto para quitar la deriva lenta y se mide lo que queda
 * (el temblor); un RMS del 2 % del torso baja la nota a ~80 y del 10 % a 0.
 */
export function puntuarTemblor(pts: { t: number; hx: number; hy: number; cx: number; cy: number; torso: number }[]): number {
  if (pts.length < 5) return 100
  const VENTANA = 600
  let suma = 0
  let k = 0
  let j0 = 0
  let j1 = 0
  for (let i = 0; i < pts.length; i++) {
    while (pts[j0].t < pts[i].t - VENTANA / 2) j0++
    while (j1 < pts.length && pts[j1].t <= pts[i].t + VENTANA / 2) j1++
    const n = j1 - j0
    if (n < 3) continue
    let mhx = 0, mhy = 0, mcx = 0, mcy = 0
    for (let j = j0; j < j1; j++) {
      mhx += pts[j].hx; mhy += pts[j].hy; mcx += pts[j].cx; mcy += pts[j].cy
    }
    const p = pts[i]
    const dh = Math.hypot(p.hx - mhx / n, p.hy - mhy / n)
    const dc = Math.hypot(p.cx - mcx / n, p.cy - mcy / n)
    suma += ((dh * dh + dc * dc) / 2) / (p.torso * p.torso)
    k++
  }
  if (!k) return 100
  const rms = Math.sqrt(suma / k)
  return Math.max(0, Math.min(100, 100 - rms * 1000))
}

export function etiquetaCalidad(total: number): string {
  return total >= 85 ? 'Limpio' : total >= 70 ? 'Bien' : total >= 50 ? 'Mejorable' : 'Flojo'
}

/** Consejo según qué falló más. */
export function consejoCalidad(c: Calidad): string {
  if (c.linea >= 80 && c.temblor >= 80) return 'Línea y control buenos: puedes subir el tiempo o pasar a la siguiente progresión.'
  return c.linea < c.temblor ? 'Lo que más resta es la línea del cuerpo: cadera y piernas alineadas con el torso. Acorta el hold y hazlo limpio.' : 'Hay temblor: estás cerca de tu límite. Haz holds más cortos y de más series antes de alargar.'
}
