import { diaDe } from './store'
import type { Estado, Zona } from './types'

export const ZONAS: { id: Zona; nombre: string }[] = [
  { id: 'hombros', nombre: 'Hombros' },
  { id: 'codos', nombre: 'Codos' },
  { id: 'munecas', nombre: 'Muñecas' },
  { id: 'espalda-baja', nombre: 'Espalda baja' },
  { id: 'rodillas', nombre: 'Rodillas' },
]

/** Días (YYYY-MM-DD) con algún registro o nota. */
export function diasEntrenados(e: Estado): Set<string> {
  const s = new Set<string>()
  for (const r of e.historial) s.add(diaDe(r.fecha))
  for (const d of Object.keys(e.notas ?? {})) s.add(d)
  return s
}

function restarDias(d: Date, n: number) {
  const x = new Date(d)
  x.setDate(x.getDate() - n)
  return x
}

/** Racha de días seguidos entrenando (cuenta si el último fue hoy o ayer). */
export function rachaDias(e: Estado, hoy = new Date()): number {
  const dias = diasEntrenados(e)
  let i = dias.has(diaDe(hoy)) ? 0 : 1
  if (!dias.has(diaDe(restarDias(hoy, i)))) return 0
  let n = 0
  while (dias.has(diaDe(restarDias(hoy, i)))) {
    n++
    i++
  }
  return n
}

function lunes(d: Date) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
  return x
}

/** Semanas seguidas con al menos `min` días entrenados (la semana actual cuenta si ya llegó). */
export function rachaSemanas(e: Estado, min = 2, hoy = new Date()): number {
  const dias = diasEntrenados(e)
  const cuenta = (inicio: Date) => {
    let c = 0
    for (let k = 0; k < 7; k++) {
      const d = new Date(inicio)
      d.setDate(d.getDate() + k)
      if (dias.has(diaDe(d))) c++
    }
    return c
  }
  let sem = lunes(hoy)
  let n = 0
  if (cuenta(sem) >= min) n++
  sem = restarDias(sem, 7)
  while (cuenta(sem) >= min) {
    n++
    sem = restarDias(sem, 7)
  }
  return n
}

export interface Resumen {
  dias: number
  registros: number
  records: number
  nivelesNuevos: number
}

/** Resumen de los últimos 7 días. */
export function resumenSemanal(e: Estado, hoy = new Date()): Resumen {
  const desde = restarDias(hoy, 6)
  desde.setHours(0, 0, 0, 0)
  const enSemana = e.historial.filter((r) => new Date(r.fecha) >= desde)
  const antes = e.historial.filter((r) => new Date(r.fecha) < desde)
  const dias = new Set(enSemana.map((r) => diaDe(r.fecha))).size
  let records = 0
  let nivelesNuevos = 0
  const vistos = new Set<string>()
  for (const r of enSemana) {
    const k = r.skillId + ':' + r.nivel
    if (vistos.has(k)) continue
    vistos.add(k)
    const previos = antes.filter((a) => a.skillId === r.skillId)
    const prevNivel = Math.max(-1, ...previos.map((a) => a.nivel))
    if (r.nivel > prevNivel && previos.length) nivelesNuevos++
    const mejorSemana = Math.max(...enSemana.filter((a) => a.skillId === r.skillId && a.nivel === r.nivel).map((a) => a.valor))
    const mejorAntes = Math.max(0, ...previos.filter((a) => a.nivel === r.nivel).map((a) => a.valor))
    if (mejorSemana > mejorAntes && previos.some((a) => a.nivel === r.nivel)) records++
  }
  return { dias, registros: enSemana.length, records, nivelesNuevos }
}

export interface Aviso {
  titulo: string
  texto: string
}

/** Detecta posible sobrecarga a partir de las notas de los últimos 7 días. */
export function avisoSobrecarga(e: Estado, hoy = new Date()): Aviso | null {
  const notas = e.notas ?? {}
  const ultimos: string[] = []
  for (let i = 0; i < 7; i++) ultimos.push(diaDe(restarDias(hoy, i)))
  const cuenta: Partial<Record<Zona, number>> = {}
  for (const d of ultimos) for (const z of notas[d]?.molestias ?? []) cuenta[z] = (cuenta[z] ?? 0) + 1
  const repetida = ZONAS.find((z) => (cuenta[z.id] ?? 0) >= 2)
  if (repetida) {
    return {
      titulo: `Molestias en ${repetida.nombre.toLowerCase()}`,
      texto: `Las anotaste ${cuenta[repetida.id]} veces esta semana. Baja volumen en los ejercicios que cargan esa zona y, si sigue, consulta con un profesional.`,
    }
  }
  const rpes = Object.keys(notas)
    .sort()
    .reverse()
    .slice(0, 3)
    .map((d) => notas[d].rpe)
    .filter((x): x is number => typeof x === 'number')
  if (rpes.length === 3 && rpes.every((r) => r >= 9)) {
    return { titulo: 'Esfuerzo muy alto seguido', texto: 'Tus 3 últimas sesiones fueron RPE 9-10. Plantéate una sesión suave o un día de descanso.' }
  }
  return null
}
