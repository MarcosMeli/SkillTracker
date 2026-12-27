import type { Estado, NivelApp } from './types'

/** Módulos que se pueden encender o apagar desde Perfil. Apagar uno solo lo oculta: nunca borra datos. */
export type ModuloId =
  | 'calentamiento' | 'errores' | 'cambiar' | 'congelar' | 'logros'
  | 'movilidad' | 'fuerza' | 'bandas' | 'agarres' | 'arbol' | 'faltan' | 'test' | 'notas' | 'sorpresa' | 'oxido' | 'balance' | 'tiempo' | 'amigos'
  | 'reto' | 'cercanas' | 'adaptar' | 'salidas' | 'senales'
  | 'tempo' | 'camara' | 'intervalos' | 'flows' | 'gtg' | 'tendones' | 'kg' | 'salud'

export const NIVELES: { id: NivelApp; nombre: string; desc: string }[] = [
  { id: 'nuevo', nombre: 'Nuevo', desc: 'Lo esencial: tu rutina, tus skills y cómo hacerlas bien.' },
  { id: 'regular', nombre: 'Regular', desc: 'Suma movilidad, bandas, tests, balance y tu evolución en el tiempo.' },
  { id: 'avanzado', nombre: 'Avanzado', desc: 'Todo: cámara, tempo, intervalos, flows, tendones y kg.' },
]

export interface Modulo {
  id: ModuloId
  nombre: string
  desc: string
  grupo: 'Entrenar' | 'Skills y técnica' | 'Progreso' | 'Perfil'
  /** primer nivel en el que viene encendido */
  desde: NivelApp
}

export const MODULOS: Modulo[] = [
  { id: 'calentamiento', nombre: 'Calentamiento y enfriamiento', desc: 'Qué hacer antes y después de la rutina', grupo: 'Entrenar', desde: 'nuevo' },
  { id: 'cambiar', nombre: 'Cambiar ejercicio', desc: 'Otro que trabaja lo mismo, con un toque', grupo: 'Entrenar', desde: 'nuevo' },
  { id: 'congelar', nombre: 'Congelar la racha', desc: 'Por viaje o enfermedad', grupo: 'Entrenar', desde: 'nuevo' },
  { id: 'movilidad', nombre: 'Movilidad', desc: 'Skills, rutinas guiadas y tests de movilidad', grupo: 'Entrenar', desde: 'regular' },
  { id: 'fuerza', nombre: 'Fuerza complementaria', desc: 'Ejercicios de apoyo para tus skills', grupo: 'Entrenar', desde: 'regular' },
  { id: 'notas', nombre: 'Notas y descarga', desc: 'Esfuerzo, molestias y semanas suaves', grupo: 'Entrenar', desde: 'regular' },
  { id: 'test', nombre: 'Tests de nivel', desc: 'Test periódico y tu nivel de principiante a élite', grupo: 'Entrenar', desde: 'regular' },
  { id: 'sorpresa', nombre: 'Skill sorpresa', desc: 'Un reto al azar de tu nivel', grupo: 'Entrenar', desde: 'regular' },
  { id: 'oxido', nombre: 'Skills oxidadas', desc: 'Aviso de lo que llevas semanas sin practicar', grupo: 'Entrenar', desde: 'regular' },
  { id: 'reto', nombre: 'Reto semanal', desc: 'Una meta de reps en una semana, en tu ejercicio más atrasado', grupo: 'Entrenar', desde: 'regular' },
  { id: 'adaptar', nombre: 'Series a medida', desc: 'Bajar de paso a mitad de serie, holds según tu máximo y clusters', grupo: 'Entrenar', desde: 'regular' },
  { id: 'tempo', nombre: 'Tempo y pausas', desc: 'Series 3-1-3 con pitidos', grupo: 'Entrenar', desde: 'avanzado' },
  { id: 'intervalos', nombre: 'Intervalos', desc: 'EMOM, AMRAP, Tabata y escalera', grupo: 'Entrenar', desde: 'avanzado' },
  { id: 'flows', nombre: 'Flows', desc: 'Encadenar skills con voz', grupo: 'Entrenar', desde: 'avanzado' },
  { id: 'gtg', nombre: 'Modo minimalista', desc: 'Series fáciles repartidas en el día, con avisos', grupo: 'Entrenar', desde: 'avanzado' },
  { id: 'tendones', nombre: 'Tendones', desc: 'Progresiones para codos, muñecas, rodillas…', grupo: 'Entrenar', desde: 'avanzado' },
  { id: 'errores', nombre: 'Errores comunes', desc: 'Fallos típicos de cada skill y cómo corregirlos', grupo: 'Skills y técnica', desde: 'nuevo' },
  { id: 'salidas', nombre: 'Salidas seguras', desc: 'Cómo caer o abandonar cada skill sin lastimarte', grupo: 'Skills y técnica', desde: 'nuevo' },
  { id: 'senales', nombre: 'Señales clave', desc: 'Una frase por skill, dicha en voz alta antes de la serie', grupo: 'Skills y técnica', desde: 'regular' },
  { id: 'agarres', nombre: 'Guía de agarres', desc: 'Prono, supino, neutro y falso', grupo: 'Skills y técnica', desde: 'regular' },
  { id: 'bandas', nombre: 'Bandas elásticas', desc: 'Qué banda usas y cómo baja la ayuda', grupo: 'Skills y técnica', desde: 'regular' },
  { id: 'arbol', nombre: 'Árbol de skills', desc: 'Qué desbloquea cada skill', grupo: 'Skills y técnica', desde: 'regular' },
  { id: 'faltan', nombre: '¿Qué te falta?', desc: 'Qué te frena para llegar a cada skill', grupo: 'Skills y técnica', desde: 'regular' },
  { id: 'camara', nombre: 'Cámara', desc: 'Contar reps, velocidad, medir holds y comparar vídeos', grupo: 'Skills y técnica', desde: 'avanzado' },
  { id: 'logros', nombre: 'Logros y rangos', desc: 'Medallas y XP, de Novato a Leyenda', grupo: 'Progreso', desde: 'nuevo' },
  { id: 'cercanas', nombre: 'Skills más cercanas', desc: 'Las tres que tienes más a mano y qué te falta', grupo: 'Progreso', desde: 'nuevo' },
  { id: 'tiempo', nombre: 'Línea de tiempo', desc: 'Cuándo desbloqueaste cada cosa y el cuerpo en el tiempo', grupo: 'Progreso', desde: 'regular' },
  { id: 'balance', nombre: 'Volumen y balance', desc: 'Series por músculo y aviso si descuidas algo', grupo: 'Progreso', desde: 'regular' },
  { id: 'amigos', nombre: 'Amigos y retos', desc: 'Seguir a un compañero y retarse', grupo: 'Perfil', desde: 'regular' },
  { id: 'kg', nombre: 'Kg, lastre y fuerza relativa', desc: 'Cuántos kg mueves en cada ejercicio y cómo cambia tu fuerza si cambia tu peso', grupo: 'Perfil', desde: 'avanzado' },
  { id: 'salud', nombre: 'Salud y otras apps', desc: 'Apple Salud, Strava y CSV', grupo: 'Perfil', desde: 'avanzado' },
]

const ORDEN: Record<NivelApp, number> = { nuevo: 0, regular: 1, avanzado: 2 }

/** Nivel elegido. Quien ya usaba la app antes de que existieran los niveles sigue viéndolo todo. */
export function nivelApp(e: Estado): NivelApp {
  return e.modulos?.nivel ?? 'avanzado'
}

export function enNivel(id: ModuloId, nivel: NivelApp): boolean {
  return ORDEN[MODULOS.find((m) => m.id === id)!.desde] <= ORDEN[nivel]
}

export function moduloActivo(e: Estado, id: ModuloId): boolean {
  return e.modulos?.cambios?.[id] ?? enNivel(id, nivelApp(e))
}

/** Días de entreno a partir de los que se propone pasar al siguiente nivel. */
export const DIAS_SUBIR: Partial<Record<NivelApp, number>> = { nuevo: 8, regular: 30 }

/** Siguiente nivel que conviene ofrecer, o null si aún no toca o ya se descartó. */
export function nivelSugerido(e: Estado, diasEntrenados: number): NivelApp | null {
  const n = nivelApp(e)
  const min = DIAS_SUBIR[n]
  if (min === undefined || diasEntrenados < min) return null
  const sig = NIVELES[ORDEN[n] + 1].id
  return e.modulos?.descartado === sig ? null : sig
}
