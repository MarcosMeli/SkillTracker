/**
 * Contador de repeticiones a partir de los puntos de MediaPipe Pose (sin dependencias, testeable).
 *
 * Cada ejercicio se reduce a un ángulo articular (codo, rodilla o cadera). Una repetición es:
 * posición de inicio (ángulo > `alto`) → extremo (ángulo < `bajo`) → vuelta al inicio.
 * Si vuelves al inicio sin llegar al extremo pero pasaste de la mitad, es una rep parcial: no cuenta y avisa.
 */
export interface Punto {
  x: number
  y: number
  visibility?: number
}

type Articulacion = 'codo' | 'rodilla' | 'cadera'

export interface ReglaReps {
  articulacion: Articulacion
  /** ángulo (grados) por encima del cual estás en la posición de inicio */
  alto: number
  /** ángulo por debajo del cual llegaste al extremo de la rep */
  bajo: number
  /** aviso si la rep se queda corta */
  parcial: string
  /** cómo poner la cámara */
  camara: string
  /** 'cada': sigue cada lado por separado (piernas: en pistol o shrimp solo trabaja una) */
  lado?: 'visible' | 'cada'
}

const EMPUJE = (parcial = 'Baja más: pecho cerca del suelo'): ReglaReps => ({
  articulacion: 'codo',
  alto: 150,
  bajo: 100,
  parcial,
  camara: 'Móvil en el suelo a 1,5-2 m, de lado: que se te vea de perfil de la cabeza a los pies.',
})
const TIRON = (bajo = 90): ReglaReps => ({
  articulacion: 'codo',
  alto: 145,
  bajo,
  parcial: 'Rep corta: barbilla por encima de la barra y baja hasta estirar los brazos',
  camara: 'Móvil a 2-3 m, de frente o de lado, que se vean barra, manos y cadera.',
})
const PIERNA: ReglaReps = {
  articulacion: 'rodilla',
  alto: 155,
  bajo: 100,
  parcial: 'Baja más: cadera por debajo de la rodilla',
  camara: 'Móvil a 2-3 m a la altura de la cadera, de perfil.',
  lado: 'cada',
}

/** Reglas por skill y nivel (null = ese paso no se cuenta con cámara). */
const REGLAS: Record<string, (ReglaReps | null)[]> = {
  flexiones: [EMPUJE(), EMPUJE(), EMPUJE(), EMPUJE(), EMPUJE()],
  fondos: [null, EMPUJE('Baja más: hombro a la altura del codo'), EMPUJE('Baja más: hombro a la altura del codo'), EMPUJE('Baja más: hombro a la altura del codo')],
  'dominadas-supinas': [TIRON(100), TIRON(), TIRON(), TIRON(), TIRON()],
  'dominadas-prono': [TIRON(100), TIRON(), TIRON(), TIRON(), TIRON()],
  'dominadas-anillas': [TIRON(100), TIRON(), TIRON(), TIRON()],
  hspu: [EMPUJE('Baja más: cabeza cerca del suelo'), EMPUJE('Baja más: cabeza cerca del suelo'), EMPUJE('Baja más: cabeza cerca del suelo'), EMPUJE('Baja más: cabeza cerca del suelo')],
  'pistol-squat': [PIERNA, PIERNA, PIERNA, PIERNA, PIERNA],
  'shrimp-squat': [PIERNA, PIERNA, PIERNA, PIERNA],
  'toes-to-bar': [
    { articulacion: 'cadera', alto: 150, bajo: 100, parcial: 'Sube más las piernas', camara: 'Móvil a 2-3 m, de perfil, que se vea todo el cuerpo colgado.' },
    { articulacion: 'cadera', alto: 150, bajo: 95, parcial: 'Piernas al menos a 90°', camara: 'Móvil a 2-3 m, de perfil, que se vea todo el cuerpo colgado.' },
    { articulacion: 'cadera', alto: 150, bajo: 60, parcial: 'Lleva los pies hasta la barra', camara: 'Móvil a 2-3 m, de perfil, que se vea todo el cuerpo colgado.' },
    { articulacion: 'cadera', alto: 150, bajo: 60, parcial: 'Lleva los pies hasta la barra', camara: 'Móvil a 2-3 m, de perfil, que se vea todo el cuerpo colgado.' },
  ],
}

export function reglaReps(skillId: string, nivel: number): ReglaReps | null {
  return REGLAS[skillId]?.[nivel] ?? null
}

export function soportaReps(skillId: string, nivel: number): boolean {
  return !!reglaReps(skillId, nivel)
}

function angulo(a: Punto, b: Punto, c: Punto) {
  const v1 = [a.x - b.x, a.y - b.y]
  const v2 = [c.x - b.x, c.y - b.y]
  const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(v1[0], v1[1]) * Math.hypot(v2[0], v2[1]) || 1)
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI
}

// índices de MediaPipe Pose: hombro 11/12, codo 13/14, muñeca 15/16, cadera 23/24, rodilla 25/26, tobillo 27/28
const TRIOS: Record<Articulacion, [number, number, number][]> = {
  codo: [
    [11, 13, 15],
    [12, 14, 16],
  ],
  rodilla: [
    [23, 25, 27],
    [24, 26, 28],
  ],
  cadera: [
    [11, 23, 25],
    [12, 24, 26],
  ],
}

function angulosPorLado(lm: Punto[], art: Articulacion): { vis: number; ang: number | null }[] {
  return TRIOS[art].map(([a, b, c]) => {
    if (!lm[a] || !lm[b] || !lm[c]) return { vis: 0, ang: null }
    const vis = Math.min(lm[a].visibility ?? 1, lm[b].visibility ?? 1, lm[c].visibility ?? 1)
    return { vis, ang: vis >= 0.5 ? angulo(lm[a], lm[b], lm[c]) : null }
  })
}

/** Ángulo de la articulación del lado más visible, o null si no se ve bien. */
export function anguloArticulacion(lm: Punto[], art: Articulacion): number | null {
  const l = angulosPorLado(lm, art).filter((x) => x.ang !== null)
  if (!l.length) return null
  return l.reduce((m, x) => (x.vis > m.vis ? x : m)).ang
}

export type EventoRep = { tipo: 'rep'; n: number; /** lo que duró la rep, si se pasó el tiempo */ ms: number } | { tipo: 'parcial' } | { tipo: 'listo' } | null

/** Máquina de estados sobre un ángulo: inicio → extremo → inicio = 1 rep. */
class Maquina {
  reps = 0
  parciales = 0
  fase: 'esperando' | 'inicio' | 'bajando' | 'extremo' = 'esperando'
  angulo: number | null = null
  /** ángulo más cerrado visto (para elegir la pierna que trabaja) */
  minHistorico = 180
  private suave: number | null = null
  private minimo = 180
  private salida = 0
  private regla: ReglaReps
  constructor(regla: ReglaReps) {
    this.regla = regla
  }

  paso(ang: number | null, t = 0): EventoRep {
    if (ang === null) return null
    // suavizado exponencial para quitar el temblor del detector
    this.suave = this.suave === null ? ang : this.suave * 0.6 + ang * 0.4
    const a = this.suave
    this.angulo = a
    if (this.fase !== 'esperando') this.minHistorico = Math.min(this.minHistorico, a)
    const { alto, bajo } = this.regla
    switch (this.fase) {
      case 'esperando':
        if (a > alto) {
          this.fase = 'inicio'
          return { tipo: 'listo' }
        }
        return null
      case 'inicio':
        if (a < alto - 10) {
          this.fase = 'bajando'
          this.minimo = a
          this.salida = t
        }
        return null
      case 'bajando':
        this.minimo = Math.min(this.minimo, a)
        if (a < bajo) this.fase = 'extremo'
        else if (a > alto) {
          this.fase = 'inicio'
          // bajó claramente pero no llegó al extremo: rep parcial
          if (this.minimo < alto - 15) {
            this.parciales++
            return { tipo: 'parcial' }
          }
        }
        return null
      case 'extremo':
        if (a > alto) {
          this.fase = 'inicio'
          this.reps++
          return { tipo: 'rep', n: this.reps, ms: t - this.salida }
        }
        return null
    }
  }
}

/**
 * Contador de reps. Con `paso(angulo)` sigue un solo ángulo; con `pasoPose(puntos)` lee la pose:
 * - lado 'visible' (brazos, cadera): el lado más visible.
 * - lado 'cada' (piernas): sigue cada pierna por separado y cuenta la que trabaja. Así funciona
 *   en pistol (la pierna libre va estirada) y shrimp (la de atrás va doblada todo el rato).
 */
export class ContadorReps {
  private m: [Maquina, Maquina]
  private lider = 0
  private regla: ReglaReps
  constructor(regla: ReglaReps) {
    this.regla = regla
    this.m = [new Maquina(regla), new Maquina(regla)]
  }
  get reps() {
    return this.m[this.lider].reps
  }
  get parciales() {
    return this.m[this.lider].parciales
  }
  get fase() {
    return this.m[this.lider].fase
  }
  get angulo() {
    return this.m[this.lider].angulo
  }

  paso(ang: number | null, t = 0): EventoRep {
    return this.m[0].paso(ang, t)
  }

  /** `t`: instante del fotograma en ms, para medir cuánto dura cada rep */
  pasoPose(lm: Punto[], t = 0): EventoRep {
    if ((this.regla.lado ?? 'visible') === 'visible') {
      this.lider = 0
      return this.m[0].paso(anguloArticulacion(lm, this.regla.articulacion), t)
    }
    const lados = angulosPorLado(lm, this.regla.articulacion)
    const ev = lados.map((l, i) => this.m[i].paso(l.ang, t))
    // la pierna que trabaja: la que lleva más reps; si empatan, la que se flexiona más
    const [a, b] = this.m
    this.lider = a.reps !== b.reps ? (a.reps > b.reps ? 0 : 1) : a.minHistorico <= b.minHistorico ? 0 : 1
    const e = ev[this.lider]
    // 'listo' vale de cualquier pierna; reps y parciales solo de la que trabaja
    return e ?? (ev.find((x) => x?.tipo === 'listo') ?? null)
  }
}
