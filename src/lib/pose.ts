import type { PoseLandmarker } from '@mediapipe/tasks-vision'

/**
 * Detección de pose 100 % en el dispositivo con MediaPipe Pose Landmarker (lite).
 * El wasm y el modelo (~6 MB) se sirven desde la propia app (/mediapipe/) y el service worker
 * los precarga al instalar: la cámara funciona sin conexión. El vídeo no sale del móvil.
 */
export const MODELO_LOCAL = 'mediapipe/pose_landmarker_lite.task'
const MODELO_REMOTO = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'

/** ¿Está el detector guardado en el móvil (sirve sin conexión)? */
export async function detectorOffline(): Promise<boolean> {
  if (!('caches' in window)) return false
  const base = document.baseURI
  const [m, w] = await Promise.all([caches.match(new URL(MODELO_LOCAL, base).href, { ignoreSearch: true }), caches.match(new URL('mediapipe/vision_wasm_internal.wasm', base).href, { ignoreSearch: true })])
  return !!m && !!w
}

let cargando: Promise<PoseLandmarker> | null = null
export function cargarPose(): Promise<PoseLandmarker> {
  if (!cargando) {
    cargando = (async () => {
      const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision')
      const base = new URL('./mediapipe', document.baseURI).href
      const fileset = await FilesetResolver.forVisionTasks(base)
      const crear = (modelAssetPath: string) =>
        PoseLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath, delegate: 'GPU' },
          runningMode: 'VIDEO',
          numPoses: 1,
        })
      // primero el modelo de la app (precargado); si no está, el de Google
      return crear(new URL(MODELO_LOCAL, document.baseURI).href).catch(() => crear(MODELO_REMOTO))
    })()
    cargando.catch(() => (cargando = null))
  }
  return cargando
}

export interface Punto {
  x: number
  y: number
  visibility?: number
}

/** Ángulo ABC en grados. */
export function angulo(a: Punto, b: Punto, c: Punto) {
  const v1 = [a.x - b.x, a.y - b.y]
  const v2 = [c.x - b.x, c.y - b.y]
  const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2) || 1)
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI
}
/** Inclinación del segmento AB respecto a la horizontal (0 = horizontal, 90 = vertical). */
export function inclinacion(a: Punto, b: Punto) {
  return (Math.atan2(Math.abs(b.y - a.y), Math.abs(b.x - a.x)) * 180) / Math.PI
}

/** Elige el lado (izq./dcha.) más visible: la cámara suele estar de perfil. */
export function lado(lm: Punto[]) {
  const vis = (i: number) => lm[i]?.visibility ?? 0
  const izq = vis(11) + vis(23) + vis(25) + vis(27)
  const der = vis(12) + vis(24) + vis(26) + vis(28)
  const [hom, mun, cad, rod, tob] = izq >= der ? [11, 15, 23, 25, 27] : [12, 16, 24, 26, 28]
  return { hombro: lm[hom], muneca: lm[mun], cadera: lm[cad], rodilla: lm[rod], tobillo: lm[tob], visible: Math.max(izq, der) / 4 }
}

export interface Lectura {
  enPosicion: boolean
  aviso?: string
}

type Regla = (l: ReturnType<typeof lado>, nivel: number) => Lectura

// En imagen, y crece hacia abajo.
const REGLAS: Record<string, Regla> = {
  'l-sit': (l, nivel) => {
    const cadera = angulo(l.hombro, l.cadera, l.tobillo)
    const rodilla = angulo(l.cadera, l.rodilla, l.tobillo)
    const tuck = nivel <= 2
    const piernasArriba = tuck ? l.rodilla.y <= l.cadera.y + 0.05 : l.tobillo.y <= l.cadera.y + 0.06
    if (!piernasArriba) return { enPosicion: false, aviso: 'Sube las piernas' }
    if (!tuck && rodilla < 150) return { enPosicion: true, aviso: 'Estira las rodillas' }
    if (!tuck && cadera > 125) return { enPosicion: true, aviso: 'Lleva las piernas más arriba' }
    return { enPosicion: true }
  },
  'front-lever': (l, nivel) => {
    const torso = inclinacion(l.hombro, l.cadera)
    if (l.muneca.y > l.hombro.y + 0.05) return { enPosicion: false }
    if (torso > 35) return { enPosicion: false, aviso: 'Torso más horizontal' }
    if (nivel >= 2) {
      const linea = angulo(l.hombro, l.cadera, l.tobillo)
      if (l.cadera.y > (l.hombro.y + l.tobillo.y) / 2 + 0.03) return { enPosicion: torso < 25, aviso: '¡Cadera! Súbela' }
      if (linea < 155) return { enPosicion: true, aviso: 'Alinea el cuerpo' }
    }
    return { enPosicion: torso < 25, aviso: torso >= 20 ? 'Baja un poco los hombros' : undefined }
  },
  'back-lever': (l, nivel) => {
    const torso = inclinacion(l.hombro, l.cadera)
    if (torso > 35) return { enPosicion: false, aviso: 'Torso más horizontal' }
    if (nivel >= 3 && l.cadera.y < (l.hombro.y + l.tobillo.y) / 2 - 0.03) return { enPosicion: true, aviso: '¡Cadera! No la subas' }
    return { enPosicion: torso < 25 }
  },
  planche: (l) => {
    const torso = inclinacion(l.hombro, l.cadera)
    if (l.tobillo.y > l.muneca.y - 0.02 && l.rodilla.y > l.muneca.y - 0.02) return { enPosicion: false, aviso: 'Pies en el aire' }
    if (torso > 35) return { enPosicion: false, aviso: 'Más inclinado hacia delante' }
    return { enPosicion: true, aviso: l.cadera.y < l.hombro.y - 0.08 ? 'Cadera demasiado alta' : undefined }
  },
  handstand: (l) => {
    const invertido = l.muneca.y > l.hombro.y && l.hombro.y > l.cadera.y && l.cadera.y > l.tobillo.y - 0.02
    if (!invertido) return { enPosicion: false }
    const linea = angulo(l.hombro, l.cadera, l.tobillo)
    return { enPosicion: true, aviso: linea < 160 ? (l.cadera.x < l.hombro.x ? 'Cierra la cadera (banana)' : 'Alinea cadera y piernas') : undefined }
  },
  'dead-hang': (l) => {
    const colgado = l.muneca.y < l.hombro.y - 0.05 && l.tobillo.y > l.cadera.y
    return { enPosicion: colgado, aviso: colgado && angulo(l.muneca, l.hombro, l.cadera) < 150 ? 'Brazos estirados' : undefined }
  },
  'human-flag': (l) => {
    const torso = inclinacion(l.hombro, l.tobillo)
    return { enPosicion: torso < 30, aviso: torso >= 20 && torso < 30 ? 'Sube las piernas' : undefined }
  },
}

export function soportaPose(skillId: string) {
  return skillId in REGLAS
}

export function evaluar(skillId: string, nivel: number, lm: Punto[]): Lectura & { visible: boolean } {
  const regla = REGLAS[skillId]
  if (!regla) return { enPosicion: false, visible: false }
  if (lm.length < 29) return { enPosicion: false, visible: false, aviso: 'No te veo entero: aléjate un poco y ponte de perfil' }
  const l = lado(lm)
  if (l.visible < 0.5) return { enPosicion: false, visible: false, aviso: 'Que se te vea el cuerpo entero, de perfil' }
  return { ...regla(l, nivel), visible: true }
}
