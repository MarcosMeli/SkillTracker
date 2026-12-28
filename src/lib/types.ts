export type Metrica = 'reps' | 'segundos'
export type GrupoId = 'espalda' | 'hombros' | 'pecho' | 'brazos' | 'core' | 'piernas'

export interface Skill {
  id: string
  nombre: string
  metrica: Metrica
  objetivo: number
  primarios: string[]
  secundarios: string[]
  progresiones: string[]
  fuerza: string[]
  /** 'movilidad': skill de movilidad (no suma al % de fuerza) */
  tipo?: 'movilidad'
  /** zonas de movilidad que trabaja */
  zonas?: string[]
}

export interface Catalogo {
  version: number
  musculos: Record<GrupoId, string[]>
  skills: Skill[]
  perfilInicial: Record<string, { nivel: string; valor: number }>
}

/** Marca actual de una skill: índice de la progresión alcanzada (0-based) y mejor valor en ese nivel. */
export interface Marca {
  nivel: number
  valor: number
  fecha: string
}

export interface Registro {
  id: string
  skillId: string
  nivel: number
  valor: number
  fecha: string
  /** true si viene de un test de nivel */
  test?: boolean
  /** kg de lastre (dominadas/fondos lastrados) */
  lastre?: number
  /** serie suelta del modo greasing the groove */
  gtg?: true
  /** nota de calidad del hold (0-100) medida con la cámara */
  calidad?: number
  /** modo de intervalos con el que se hizo */
  modo?: ModoIntervalo
  /** total de reps (o segundos) de toda la sesión de intervalos */
  total?: number
  /** banda elástica usada (1 fina … 5 muy fuerte); sin campo = sin banda */
  banda?: number
  /** duración de cada rep medida con la cámara, en décimas de segundo */
  repDs?: number[]
  /** serie partida en mini series (clusters): suma al volumen pero no cuenta como marca */
  cluster?: true
}

/** Racha congelada por viaje, enfermedad…: esos días no rompen la racha. */
export interface Congelacion {
  id: string
  /** YYYY-MM-DD, ambos incluidos */
  desde: string
  hasta: string
  motivo: 'viaje' | 'enfermedad' | 'otro'
  /** true si se canceló */
  cancelada?: boolean
  /** última edición, para fusionar */
  fecha: string
}

export type ModoIntervalo = 'emom' | 'amrap' | 'tabata' | 'escalera'

export interface PasoFlow {
  skillId: string
  nivel: number
  /** segundos (holds) o repeticiones */
  valor: number
  /** descanso tras el paso, en segundos */
  descanso: number
}

/** Encadenado de skills que la app va cantando por voz. */
export interface Flow {
  id: string
  nombre: string
  pasos: PasoFlow[]
  /** última edición, para fusionar */
  fecha: string
}

export interface Peso {
  fecha: string
  kg: number
}

export type Zona = 'hombros' | 'codos' | 'munecas' | 'espalda-baja' | 'rodillas'

/** Nota de una sesión (un día de entreno), clave YYYY-MM-DD. */
export interface NotaSesion {
  /** última edición, para fusionar entre dispositivos */
  fecha?: string
  rpe?: number
  molestias: Zona[]
  texto?: string
}

/** Lesión o molestia persistente en una zona; activa mientras no tenga `hasta`. */
export interface Lesion {
  id: string
  zona: Zona
  tipo: 'molestia' | 'lesion'
  /** YYYY-MM-DD */
  desde: string
  /** YYYY-MM-DD en que te diste el alta */
  hasta?: string
  nota?: string
  /** última edición, para fusionar entre dispositivos */
  fecha: string
}

export interface MedicionRom {
  id: string
  test: string
  valor: number
  fecha: string
  /** medida con la cámara */
  camara?: boolean
}

export interface SesionMovilidad {
  minutos: number
  rutinas: string[]
  /** última edición, para fusionar */
  fecha: string
}

export interface Recordatorio {
  dias: number[] // 0 = domingo … 6 = sábado
  hora: string // HH:MM
}

/** Semana de descarga: menos series y menos intensidad hasta `hasta` (YYYY-MM-DD, incluido). */
export interface Deload {
  desde: string
  hasta: string
  motivo: string
  /** true si se canceló antes de tiempo */
  cancelado?: boolean
}

export type Composicion = 'fideo' | 'marcado' | 'musculado' | 'normalito' | 'regordete' | 'obeso'

/** Datos corporales (para estimar la carga que mueves en cada ejercicio). */
export interface Cuerpo {
  alturaCm?: number
  composicion?: Composicion
  fecha: string
}

export interface Estado {
  version: 1
  marcas: Record<string, Marca>
  historial: Registro[]
  actualizado: string
  notas?: Record<string, NotaSesion>
  /** logroId -> fecha en que se consiguió */
  logros?: Record<string, string>
  recordatorio?: Recordatorio
  pesos?: Peso[]
  /** marcas de borrado para la sincronización: 'r:<registroId>' o 'm:<skillId>' -> fecha */
  borrados?: Record<string, string>
  deload?: Deload
  /** id del tema de color (ver lib/tema.ts) */
  tema?: string
  cuerpo?: Cuerpo
  lesiones?: Lesion[]
  /** mediciones de tests de rango de movimiento */
  rom?: MedicionRom[]
  /** minutos de movilidad guiada por día (YYYY-MM-DD) */
  movilidad?: Record<string, SesionMovilidad>
  /** nombres de ejercicios: estilo calistenia (flexiones, dominadas) o CrossFit (push-ups, pull-ups) */
  estilo?: 'calistenia' | 'crossfit'
  /** modo minimalista (greasing the groove) */
  gtg?: ConfigGtg
  /** ejercicio actual de cada tendón (índice en su progresión) */
  tendones?: Record<string, { nivel: number; fecha: string }>
  /** sesiones de tendones por día: ids de tendón trabajados */
  tendonesLog?: Record<string, { ids: string[]; fecha: string }>
  flows?: Flow[]
  congelados?: Congelacion[]
  /** qué funciones se ven (ver lib/modulos.ts); sin campo = todas */
  modulos?: ConfigModulos
  /** fecha en que se hizo (o se saltó) el test inicial */
  onboarding?: string
  /** true si los datos son de ejemplo (primera instalación sin cuenta): no se suben ni se mezclan con los reales */
  demo?: boolean
  /** reto semanal por lunes (YYYY-MM-DD de la semana) */
  retos?: Record<string, RetoSemanal>
}

/** Reto de la semana: total de reps en un ejercicio, repartido como quieras. Se fija al empezar la semana. */
export interface RetoSemanal {
  skillId: string
  nivel: number
  /** total de reps de la semana */
  meta: number
  /** última edición, para fusionar */
  fecha: string
}

export type NivelApp = 'nuevo' | 'regular' | 'avanzado'

export interface ConfigModulos {
  nivel: NivelApp
  /** módulos encendidos o apagados aparte de lo que trae el nivel */
  cambios?: Record<string, boolean>
  /** nivel que se propuso y se descartó */
  descartado?: NivelApp
  /** true si lo puso la app al empezar, sin que nadie lo eligiera */
  auto?: boolean
  /** última edición, para fusionar */
  fecha: string
}

export interface ConfigGtg {
  activo: boolean
  skillId: string
  nivel: number
  /** series al día */
  series: number
  /** ventana de avisos HH:MM */
  desde: string
  hasta: string
  fecha: string
}
