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

export interface Recordatorio {
  dias: number[] // 0 = domingo … 6 = sábado
  hora: string // HH:MM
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
}
