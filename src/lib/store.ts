import { useSyncExternalStore } from 'react'
import { catalogo, getSkill } from './catalogo'
import type { Estado, Registro } from './types'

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
    const nivel = Math.max(0, s.progresiones.indexOf(p.nivel))
    marcas[id] = { nivel, valor: p.valor, fecha }
    historial.push({ id: uid(), skillId: id, nivel, valor: p.valor, fecha })
  }
  return { version: 1, marcas, historial, actualizado: fecha }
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
  return estadoInicial()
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
export function registrar(skillId: string, nivel: number, valor: number) {
  const fecha = ahora()
  const prev = estado.marcas[skillId]
  const mejora = !prev || nivel > prev.nivel || (nivel === prev.nivel && valor >= prev.valor)
  setEstado({
    ...estado,
    marcas: mejora ? { ...estado.marcas, [skillId]: { nivel, valor, fecha } } : estado.marcas,
    historial: [{ id: uid(), skillId, nivel, valor, fecha }, ...estado.historial],
    actualizado: fecha,
  })
}

/** Fija el nivel desbloqueado sin registrar valor (tocar una progresión). -1 = bloqueada. */
export function fijarNivel(skillId: string, nivel: number) {
  const fecha = ahora()
  const marcas = { ...estado.marcas }
  if (nivel < 0) delete marcas[skillId]
  else marcas[skillId] = { nivel, valor: marcas[skillId]?.nivel === nivel ? marcas[skillId].valor : 0, fecha }
  setEstado({ ...estado, marcas, actualizado: fecha })
}

export function borrarRegistro(id: string) {
  setEstado({ ...estado, historial: estado.historial.filter((r) => r.id !== id), actualizado: ahora() })
}

export function reiniciar() {
  setEstado(estadoInicial())
}

export function exportar(): string {
  return JSON.stringify(estado, null, 2)
}

export function importar(json: string) {
  const e = JSON.parse(json) as Estado
  if (!e || e.version !== 1 || typeof e.marcas !== 'object' || !Array.isArray(e.historial)) {
    throw new Error('Archivo no válido')
  }
  setEstado({ ...e, actualizado: ahora() })
}
