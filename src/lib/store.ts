import { useSyncExternalStore } from 'react'
import { catalogo, getSkill, progresionesOriginales } from './catalogo'
import type { Congelacion, ConfigGtg, ConfigModulos, Cuerpo, Deload, Estado, Flow, Lesion, ModoIntervalo, NotaSesion, Recordatorio, Registro, RetoSemanal } from './types'

const KEY = 'skilltracker:v1'
const listeners = new Set<() => void>()

function ahora() {
  return new Date().toISOString()
}

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}

/** Perfil inicial de Marcos a partir de catalogo.perfilInicial. */
export function estadoInicial(): Estado {
  const fecha = ahora()
  const marcas: Estado['marcas'] = {}
  const historial: Registro[] = []
  for (const [id, p] of Object.entries(catalogo.perfilInicial)) {
    const s = getSkill(id)
    if (!s) continue
    const nivel = Math.max(0, progresionesOriginales(id).indexOf(p.nivel))
    marcas[id] = { nivel, valor: p.valor, fecha }
    historial.push({ id: uid(), skillId: id, nivel, valor: p.valor, fecha })
  }
  return { version: 1, marcas, historial, actualizado: fecha }
}

/** Datos de ejemplo de la primera instalación, marcados como demo. */
export function estadoDemo(): Estado {
  return { ...estadoInicial(), demo: true }
}

/** true si este dispositivo no tenía datos guardados al abrir la app (primera vez). */
const primeraVez = (() => {
  try {
    return !localStorage.getItem(KEY)
  } catch {
    return false
  }
})()

/** Estado vacío para quien empieza de cero (el test inicial lo rellena). */
export function estadoVacio(): Estado {
  return { version: 1, marcas: {}, historial: [], actualizado: ahora() }
}

/** Mostrar el test inicial: primera vez en el dispositivo y sin datos (tampoco llegados por sincronización). */
export function necesitaOnboarding(e: Estado): boolean {
  return primeraVez && !e.demo && !e.onboarding && e.historial.length === 0 && Object.keys(e.marcas).length === 0
}

export interface ResultadoTest {
  kg?: number
  alturaCm?: number
  composicion?: Cuerpo['composicion']
  /** skillId -> nivel dominado y mejor marca en ese nivel (0 = sin dato) */
  marcas: Record<string, { nivel: number; valor: number }>
  /** nivel de la app elegido (solo la primera vez) */
  nivelApp?: ConfigModulos['nivel']
}

/** Guarda el test inicial: desbloquea las progresiones que ya dominas y registra tus marcas como test. */
export function completarOnboarding(t: ResultadoTest) {
  const fecha = ahora()
  const marcas: Estado['marcas'] = {}
  const historial: Registro[] = []
  for (const [id, m] of Object.entries(t.marcas)) {
    if (!getSkill(id) || m.nivel < 0) continue
    marcas[id] = { nivel: m.nivel, valor: m.valor, fecha }
    if (m.valor > 0) historial.push({ id: uid(), skillId: id, nivel: m.nivel, valor: m.valor, fecha, test: true })
  }
  const base = estado.historial.length || Object.keys(estado.marcas).length ? estado : estadoVacio()
  const cuerpo: Cuerpo | undefined = t.alturaCm || t.composicion ? { alturaCm: t.alturaCm, composicion: t.composicion, fecha } : base.cuerpo
  setEstado({
    ...base,
    marcas: { ...base.marcas, ...marcas },
    historial: [...historial, ...base.historial],
    pesos: t.kg ? [...(base.pesos ?? []), { fecha, kg: t.kg }] : base.pesos,
    cuerpo,
    modulos: t.nivelApp ? { nivel: t.nivelApp, fecha } : base.modulos,
    onboarding: fecha,
    actualizado: fecha,
  })
}

/** true si el dispositivo se acaba de instalar (el cartel de bienvenida se muestra una vez). */
export const esPrimeraVez = primeraVez

/** Borra los datos de ejemplo y deja la app vacía (sin cuenta, sin marcas). */
export function borrarDatosEjemplo() {
  setEstado({ ...estadoVacio(), modulos: estado.modulos, tema: estado.tema })
}

/** Quita el cartel sin borrar nada (el usuario decide quedarse con los datos). */
export function conservarDatosEjemplo() {
  const { demo: _d, ...resto } = estado
  setEstado({ ...resto, actualizado: ahora() })
}

/** Marca el test inicial como saltado (empiezas con todo bloqueado). */
export function saltarOnboarding() {
  const fecha = ahora()
  setEstado({ ...estado, modulos: estado.modulos ?? { nivel: 'nuevo', auto: true, fecha }, onboarding: fecha, actualizado: fecha })
}

function cargar(): Estado {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const e = JSON.parse(raw) as Estado
      if (e && e.version === 1 && e.marcas) return e
    }
  } catch {
    /* estado corrupto: se reinicia */
  }
  // primera vez en este dispositivo: datos de ejemplo, avisados con un cartel
  return estadoDemo()
}

let estado: Estado = cargar()

export function getEstado() {
  return estado
}

/** Reemplaza el estado (usado por la sync remota) y notifica. */
export function setEstado(next: Estado, opts: { remoto?: boolean } = {}) {
  estado = next
  localStorage.setItem(KEY, JSON.stringify(estado))
  listeners.forEach((l) => l())
  if (!opts.remoto) onLocalChange?.(estado)
}

let onLocalChange: ((e: Estado) => void) | undefined
export function onCambioLocal(fn: (e: Estado) => void) {
  onLocalChange = fn
}

export function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useEstado(): Estado {
  return useSyncExternalStore(subscribe, getEstado)
}

/** Registra una marca: guarda en el historial y sube el nivel/valor si mejora. */
export function registrar(skillId: string, nivel: number, valor: number, opts: { test?: boolean; lastre?: number; gtg?: boolean; calidad?: number; modo?: ModoIntervalo; total?: number; banda?: number; repDs?: number[]; cluster?: boolean } = {}) {
  const fecha = ahora()
  const prev = estado.marcas[skillId]
  const mejora = !opts.cluster && (!prev || nivel > prev.nivel || (nivel === prev.nivel && valor >= prev.valor))
  const r: Registro = { id: uid(), skillId, nivel, valor, fecha }
  if (opts.test) r.test = true
  if (opts.lastre) r.lastre = opts.lastre
  if (opts.gtg) r.gtg = true
  if (opts.calidad !== undefined) r.calidad = Math.round(opts.calidad)
  if (opts.modo) r.modo = opts.modo
  if (opts.total) r.total = opts.total
  if (opts.banda) r.banda = opts.banda
  if (opts.repDs?.length) r.repDs = opts.repDs
  if (opts.cluster) r.cluster = true
  setEstado({
    ...estado,
    marcas: mejora ? { ...estado.marcas, [skillId]: { nivel, valor, fecha } } : estado.marcas,
    historial: [r, ...estado.historial],
    actualizado: fecha,
  })
}

/** Clave de día local YYYY-MM-DD. */
export function diaDe(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function guardarNota(dia: string, nota: NotaSesion) {
  const fecha = ahora()
  setEstado({ ...estado, notas: { ...(estado.notas ?? {}), [dia]: { ...nota, fecha } }, actualizado: fecha })
}

export function guardarLogros(nuevos: Record<string, string>) {
  setEstado({ ...estado, logros: { ...(estado.logros ?? {}), ...nuevos }, actualizado: ahora() })
}

export function guardarRecordatorio(r: Recordatorio | undefined) {
  setEstado({ ...estado, recordatorio: r, actualizado: ahora() })
}

/** Fija el nivel desbloqueado sin registrar valor (tocar una progresión). -1 = bloqueada. */
export function fijarNivel(skillId: string, nivel: number) {
  const fecha = ahora()
  const marcas = { ...estado.marcas }
  let borrados = estado.borrados
  if (nivel < 0) {
    delete marcas[skillId]
    borrados = { ...(borrados ?? {}), ['m:' + skillId]: fecha }
  } else marcas[skillId] = { nivel, valor: marcas[skillId]?.nivel === nivel ? marcas[skillId].valor : 0, fecha }
  setEstado({ ...estado, marcas, borrados, actualizado: fecha })
}

export function borrarRegistro(id: string) {
  const fecha = ahora()
  setEstado({ ...estado, historial: estado.historial.filter((r) => r.id !== id), borrados: { ...(estado.borrados ?? {}), ['r:' + id]: fecha }, actualizado: fecha })
}

export function reiniciar() {
  setEstado(estadoInicial())
}

export function registrarPeso(kg: number) {
  const fecha = ahora()
  const hoy = diaDe(fecha)
  const pesos = (estado.pesos ?? []).filter((p) => diaDe(p.fecha) !== hoy)
  setEstado({ ...estado, pesos: [...pesos, { fecha, kg }].sort((a, b) => a.fecha.localeCompare(b.fecha)), actualizado: fecha })
}

export function pesoActual(e: Estado = estado): number | undefined {
  const p = e.pesos ?? []
  return p.length ? p[p.length - 1].kg : undefined
}

export function guardarDeload(d: Deload | undefined) {
  setEstado({ ...estado, deload: d, actualizado: ahora() })
}

export function guardarTema(tema: string) {
  setEstado({ ...estado, tema, actualizado: ahora() })
}

export function guardarCuerpo(c: Omit<Cuerpo, 'fecha'>) {
  const fecha = ahora()
  setEstado({ ...estado, cuerpo: { ...estado.cuerpo, ...c, fecha }, actualizado: fecha })
}

/** Crea o actualiza una lesión (por id). */
export function guardarLesion(l: Omit<Lesion, 'id' | 'fecha'> & { id?: string }) {
  const fecha = ahora()
  const id = l.id ?? uid()
  const resto = (estado.lesiones ?? []).filter((x) => x.id !== id)
  setEstado({ ...estado, lesiones: [{ ...l, id, fecha }, ...resto], actualizado: fecha })
}

export function borrarLesion(id: string) {
  const fecha = ahora()
  setEstado({
    ...estado,
    lesiones: (estado.lesiones ?? []).filter((x) => x.id !== id),
    borrados: { ...(estado.borrados ?? {}), ['l:' + id]: fecha },
    actualizado: fecha,
  })
}

/** Guarda una medición de un test de rango de movimiento. */
export function registrarRom(test: string, valor: number, camara = false) {
  const fecha = ahora()
  setEstado({ ...estado, rom: [{ id: uid(), test, valor, fecha, ...(camara ? { camara } : {}) }, ...(estado.rom ?? [])], actualizado: fecha })
}

export function borrarRom(id: string) {
  const fecha = ahora()
  setEstado({ ...estado, rom: (estado.rom ?? []).filter((r) => r.id !== id), borrados: { ...(estado.borrados ?? {}), ['rom:' + id]: fecha }, actualizado: fecha })
}

/** Suma minutos de movilidad guiada al día de hoy (cuenta para la racha). */
export function registrarMovilidad(minutos: number, rutina: string) {
  const fecha = ahora()
  const dia = diaDe(fecha)
  const prev = estado.movilidad?.[dia]
  setEstado({
    ...estado,
    movilidad: { ...(estado.movilidad ?? {}), [dia]: { minutos: (prev?.minutos ?? 0) + minutos, rutinas: [...(prev?.rutinas ?? []), rutina], fecha } },
    actualizado: fecha,
  })
}

export function guardarEstilo(estilo: 'calistenia' | 'crossfit') {
  setEstado({ ...estado, estilo, actualizado: ahora() })
}

export function guardarGtg(c: Omit<ConfigGtg, 'fecha'>) {
  const fecha = ahora()
  setEstado({ ...estado, gtg: { ...c, fecha }, actualizado: fecha })
}

/** Cambia el ejercicio actual de un tendón. */
export function fijarTendon(id: string, nivel: number) {
  const fecha = ahora()
  setEstado({ ...estado, tendones: { ...(estado.tendones ?? {}), [id]: { nivel, fecha } }, actualizado: fecha })
}

/** Marca o desmarca un tendón como trabajado hoy. */
export function marcarTendonHoy(id: string) {
  const fecha = ahora()
  const dia = diaDe(fecha)
  const prev = estado.tendonesLog?.[dia]?.ids ?? []
  const ids = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
  setEstado({ ...estado, tendonesLog: { ...(estado.tendonesLog ?? {}), [dia]: { ids, fecha } }, actualizado: fecha })
}

/** Crea o actualiza un flow (por id). */
export function guardarFlow(f: Omit<Flow, 'id' | 'fecha'> & { id?: string }): string {
  const fecha = ahora()
  const id = f.id ?? uid()
  const resto = (estado.flows ?? []).filter((x) => x.id !== id)
  setEstado({ ...estado, flows: [...resto, { ...f, id, fecha }], actualizado: fecha })
  return id
}

export function borrarFlow(id: string) {
  const fecha = ahora()
  setEstado({ ...estado, flows: (estado.flows ?? []).filter((x) => x.id !== id), borrados: { ...(estado.borrados ?? {}), ['f:' + id]: fecha }, actualizado: fecha })
}

/** Congela la racha entre dos días (YYYY-MM-DD, incluidos). */
export function congelarRacha(c: Pick<Congelacion, 'desde' | 'hasta' | 'motivo'>) {
  const fecha = ahora()
  setEstado({ ...estado, congelados: [{ ...c, id: uid(), fecha }, ...(estado.congelados ?? [])], actualizado: fecha })
}

/** Cancela una congelación (los días que faltan dejan de estar congelados). */
export function cancelarCongelacion(id: string) {
  const fecha = ahora()
  setEstado({ ...estado, congelados: (estado.congelados ?? []).map((c) => (c.id === id ? { ...c, cancelada: true, fecha } : c)), actualizado: fecha })
}

export function guardarModulos(m: Omit<ConfigModulos, 'fecha' | 'auto'>) {
  const fecha = ahora()
  setEstado({ ...estado, modulos: { ...m, fecha }, actualizado: fecha })
}

/** Fija el reto de una semana (clave: lunes YYYY-MM-DD). */
export function guardarReto(semana: string, r: Omit<RetoSemanal, 'fecha'>) {
  const fecha = ahora()
  setEstado({ ...estado, retos: { ...(estado.retos ?? {}), [semana]: { ...r, fecha } }, actualizado: fecha })
}

/** Reemplaza el estado por el de una copia de seguridad. */
export function reemplazarEstado(e: Estado) {
  setEstado({ ...e, actualizado: ahora() })
}
