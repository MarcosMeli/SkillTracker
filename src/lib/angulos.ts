import type { Punto } from './reps'

/** Ángulo ABC en grados. */
function angulo(a: Punto, b: Punto, c: Punto) {
  const v1 = [a.x - b.x, a.y - b.y]
  const v2 = [c.x - b.x, c.y - b.y]
  const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(v1[0], v1[1]) * Math.hypot(v2[0], v2[1]) || 1)
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI
}
const vis = (lm: Punto[], ...ids: number[]) => Math.min(...ids.map((i) => lm[i]?.visibility ?? 0))

/**
 * Ángulos de movilidad a partir de los puntos de MediaPipe Pose:
 * - pike: hombro-cadera-tobillo (tronco contra piernas; menor = más flexible).
 * - puente: cadera-hombro-muñeca (apertura del hombro; 180° = abierto del todo).
 * - spagat: tobillo izq.-centro de la cadera-tobillo dcho. (apertura de piernas; 180° = spagat).
 * Devuelve null si no se ve bien.
 */
export function medirAngulo(lm: Punto[], tipo: 'pike' | 'puente' | 'spagat'): number | null {
  if (lm.length < 29) return null
  if (tipo === 'spagat') {
    if (vis(lm, 23, 24, 27, 28) < 0.5) return null
    const centro = { x: (lm[23].x + lm[24].x) / 2, y: (lm[23].y + lm[24].y) / 2 }
    return angulo(lm[27], centro, lm[28])
  }
  const lados = tipo === 'pike' ? [[11, 23, 27], [12, 24, 28]] : [[23, 11, 15], [24, 12, 16]]
  const mejor = lados.map(([a, b, c]) => ({ v: vis(lm, a, b, c), ang: angulo(lm[a], lm[b], lm[c]) })).sort((x, y) => y.v - x.v)[0]
  return mejor.v >= 0.5 ? mejor.ang : null
}
