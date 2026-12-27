import type { Punto } from './pose'

/** Puntos de la postura ideal, de perfil y mirando a la derecha, en coordenadas 0..1 de la imagen. */
export interface Silueta {
  muneca: Punto
  hombro: Punto
  cadera: Punto
  rodilla: Punto
  tobillo: Punto
}

const p = (x: number, y: number): Punto => ({ x, y })
const horizontal = (muneca: Punto, y = 0.55): Silueta => ({ muneca, hombro: p(0.28, y), cadera: p(0.48, y), rodilla: p(0.64, y), tobillo: p(0.8, y) })
const tuck = (muneca: Punto, y = 0.55): Silueta => ({ muneca, hombro: p(0.3, y), cadera: p(0.5, y), rodilla: p(0.6, y + 0.1), tobillo: p(0.5, y + 0.2) })

/** Silueta ideal de cada skill con detección de pose (null si no hay). `nivel` distingue tuck de la posición completa. */
export function siluetaIdeal(skillId: string, nivel: number): Silueta | null {
  switch (skillId) {
    case 'front-lever': return nivel <= 1 ? tuck(p(0.28, 0.3)) : horizontal(p(0.28, 0.3))
    case 'back-lever': return nivel <= 2 ? tuck(p(0.28, 0.3)) : horizontal(p(0.28, 0.3))
    case 'planche': return nivel <= 3 ? tuck(p(0.3, 0.78), 0.55) : horizontal(p(0.3, 0.78), 0.55)
    case 'human-flag': return horizontal(p(0.28, 0.25), 0.5)
    case 'handstand': return { muneca: p(0.5, 0.92), hombro: p(0.5, 0.74), cadera: p(0.5, 0.46), rodilla: p(0.5, 0.28), tobillo: p(0.5, 0.08) }
    case 'dead-hang': return { muneca: p(0.5, 0.06), hombro: p(0.5, 0.22), cadera: p(0.5, 0.52), rodilla: p(0.5, 0.72), tobillo: p(0.5, 0.92) }
    case 'l-sit': return nivel <= 2
      ? { muneca: p(0.4, 0.62), hombro: p(0.4, 0.3), cadera: p(0.4, 0.6), rodilla: p(0.55, 0.48), tobillo: p(0.5, 0.64) }
      : { muneca: p(0.4, 0.62), hombro: p(0.4, 0.3), cadera: p(0.4, 0.6), rodilla: p(0.6, 0.6), tobillo: p(0.8, 0.6) }
    default: return null
  }
}

/**
 * Coloca la silueta ideal sobre el cuerpo: el hombro ideal sobre el tuyo, a la escala de tu cuerpo
 * (tu hombro-tobillo contra el ideal) y mirando hacia donde miras. Así la desviación se ve a simple vista.
 */
export function anclarSilueta(ideal: Silueta, user: { hombro: Punto; tobillo: Punto }): Silueta {
  const dist = (a: Punto, b: Punto) => Math.hypot(a.x - b.x, a.y - b.y)
  const escala = dist(user.hombro, user.tobillo) / (dist(ideal.hombro, ideal.tobillo) || 1)
  // posturas horizontales: orientar según hacia dónde están tus pies; verticales: sin espejo
  const vertical = Math.abs(ideal.tobillo.x - ideal.hombro.x) < Math.abs(ideal.tobillo.y - ideal.hombro.y)
  const espejo = !vertical && user.tobillo.x < user.hombro.x ? -1 : 1
  const mover = (q: Punto): Punto => ({ x: user.hombro.x + (q.x - ideal.hombro.x) * escala * espejo, y: user.hombro.y + (q.y - ideal.hombro.y) * escala })
  return { muneca: mover(ideal.muneca), hombro: mover(ideal.hombro), cadera: mover(ideal.cadera), rodilla: mover(ideal.rodilla), tobillo: mover(ideal.tobillo) }
}

/** Puntos de la silueta como lista de pares para dibujar: muñeca-hombro-cadera-rodilla-tobillo. */
export function lineaSilueta(s: Silueta): Punto[] {
  return [s.muneca, s.hombro, s.cadera, s.rodilla, s.tobillo]
}
