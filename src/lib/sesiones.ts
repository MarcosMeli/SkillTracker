import { diaDe } from './store'
import { getSkill, grupoDe } from './catalogo'
import type { Estado, GrupoId, Zona } from './types'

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
  // la movilidad guiada (5+ min) también cuenta para la racha
  for (const [d, m] of Object.entries(e.movilidad ?? {})) if (m.minutos >= 5) s.add(d)
  return s
}

function restarDias(d: Date, n: number) {
  const x = new Date(d)
  x.setDate(x.getDate() - n)
  return x
}

/** ¿Ese día (YYYY-MM-DD) tiene la racha congelada? */
export function estaCongelado(e: Estado, dia: string): boolean {
  return (e.congelados ?? []).some((c) => !c.cancelada && c.desde <= dia && dia <= c.hasta)
}

/**
 * Racha de días seguidos entrenando (cuenta si el último fue hoy o ayer).
 * Los días congelados (viaje, enfermedad) no rompen la racha, pero tampoco suman.
 */
export function rachaDias(e: Estado, hoy = new Date()): number {
  const dias = diasEntrenados(e)
  let i = 0
  // hoy todavía puedes entrenar: si no lo hiciste aún, se empieza a contar desde ayer
  if (!dias.has(diaDe(hoy)) && !estaCongelado(e, diaDe(hoy))) i = 1
  let n = 0
  for (; i < 5000; i++) {
    const d = diaDe(restarDias(hoy, i))
    if (dias.has(d)) n++
    else if (!estaCongelado(e, d)) break
  }
  return n
}

function lunes(d: Date) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7))
  return x
}

/**
 * Semanas seguidas con al menos `min` días entrenados (la semana actual cuenta si ya llegó).
 * Una semana que no llega por tener días congelados se salta: ni suma ni rompe la racha.
 */
export function rachaSemanas(e: Estado, min = 2, hoy = new Date()): number {
  const dias = diasEntrenados(e)
  const mirar = (inicio: Date) => {
    let entrenados = 0
    let congelados = 0
    for (let k = 0; k < 7; k++) {
      const d = new Date(inicio)
      d.setDate(d.getDate() + k)
      if (dias.has(diaDe(d))) entrenados++
      else if (estaCongelado(e, diaDe(d))) congelados++
    }
    return entrenados >= min ? 'activa' : entrenados + congelados >= min ? 'congelada' : 'floja'
  }
  let sem = lunes(hoy)
  let n = mirar(sem) === 'activa' ? 1 : 0
  for (let i = 0; i < 1000; i++) {
    sem = restarDias(sem, 7)
    const t = mirar(sem)
    if (t === 'floja') break
    if (t === 'activa') n++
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

/** Rango orientativo de series semanales por grupo muscular. */
export const SERIES_OBJETIVO = { min: 6, max: 20 }

/**
 * Volumen de los últimos 7 días por grupo: cada registro cuenta como una serie;
 * suma 1 a los grupos de músculos principales y 0,5 a los secundarios (sin contar doble).
 */
export function volumenSemanal(e: Estado, hoy = new Date()): Record<GrupoId, number> {
  const desde = restarDias(hoy, 6)
  desde.setHours(0, 0, 0, 0)
  const v: Record<GrupoId, number> = { espalda: 0, hombros: 0, pecho: 0, brazos: 0, core: 0, piernas: 0 }
  for (const r of e.historial) {
    if (new Date(r.fecha) < desde) continue
    const s = getSkill(r.skillId)
    if (!s || s.tipo === 'movilidad') continue
    const peso: Partial<Record<GrupoId, number>> = {}
    for (const m of s.secundarios) {
      const g = grupoDe(m)
      if (g) peso[g] = Math.max(peso[g] ?? 0, 0.5)
    }
    for (const m of s.primarios) {
      const g = grupoDe(m)
      if (g) peso[g] = 1
    }
    for (const [g, p] of Object.entries(peso)) v[g as GrupoId] += p!
  }
  for (const g of Object.keys(v) as GrupoId[]) v[g] = Math.round(v[g] * 2) / 2
  return v
}

/** Pasa series a la escala de colorPct (0 → gris, SERIES_OBJETIVO.max → color pleno). */
export function seriesAPct(series: number): number {
  return series <= 0 ? 0 : Math.min(62.5, (series / SERIES_OBJETIVO.max) * 62.5)
}

export interface SugerenciaDeload {
  motivo: string
  detalle: string
}

const KEY_NO_DELOAD = 'skilltracker:deloadDescartado'

export function descartarDeload() {
  localStorage.setItem(KEY_NO_DELOAD, diaDe(new Date()))
}

/** ¿Hay una semana de descarga activa hoy? */
export function deloadActivo(e: Estado, hoy = new Date()): boolean {
  const d = e.deload
  if (!d || d.cancelado) return false
  const h = diaDe(hoy)
  return d.desde <= h && h <= d.hasta
}

/**
 * Propone una semana de descarga si:
 *  - la media de RPE de las 3 últimas sesiones anotadas es ≥ 8,5, o
 *  - anotaste molestias en 3+ días de los últimos 10, o
 *  - llevas 6+ semanas seguidas entrenando sin descargar.
 * No vuelve a proponer si hubo una descarga en los últimos 21 días o la descartaste hace < 7 días.
 */
export function sugerirDeload(e: Estado, hoy = new Date()): SugerenciaDeload | null {
  if (deloadActivo(e, hoy)) return null
  if (e.deload && !e.deload.cancelado && diaDe(restarDias(hoy, 21)) <= e.deload.hasta) return null
  const desc = localStorage.getItem(KEY_NO_DELOAD)
  if (desc && desc >= diaDe(restarDias(hoy, 7))) return null
  const notas = e.notas ?? {}
  const dias = Object.keys(notas).sort().reverse()
  const rpes = dias
    .map((d) => notas[d].rpe)
    .filter((x): x is number => typeof x === 'number')
    .slice(0, 3)
  if (rpes.length === 3) {
    const media = rpes.reduce((a, b) => a + b, 0) / 3
    if (media >= 8.5)
      return { motivo: 'Esfuerzo alto acumulado', detalle: `Tus 3 últimas sesiones promedian RPE ${media.toFixed(1)}. Una semana más suave te ayuda a recuperar y volver más fuerte.` }
  }
  const limite = diaDe(restarDias(hoy, 9))
  const conMolestias = dias.filter((d) => d >= limite && notas[d].molestias.length > 0).length
  if (conMolestias >= 3) return { motivo: 'Molestias repetidas', detalle: `Anotaste molestias en ${conMolestias} de los últimos 10 días. Bajar la carga una semana suele ser lo más rápido para que se vayan.` }
  const sem = rachaSemanas(e, 2, hoy)
  if (sem >= 6) return { motivo: `${sem} semanas seguidas`, detalle: 'Llevas más de 6 semanas entrenando sin descargar. Una semana suave cada 6-8 semanas ayuda a consolidar.' }
  return null
}

/** Ajuste de un bloque de la rutina durante la descarga: mitad de series y ~70% de la meta. */
export function ajustarDeload(series: number, meta: number, metrica: 'reps' | 'segundos') {
  const m = Math.max(1, Math.round(meta * 0.7))
  return { series: Math.max(2, Math.round(series / 2)), meta: metrica === 'segundos' ? Math.max(5, Math.round(m / 5) * 5) : m }
}
