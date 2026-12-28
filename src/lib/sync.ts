import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { estadoVacio, getEstado, onCambioLocal, setEstado } from './store'
import { fusionar } from './merge'
import type { Estado } from './types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null = url && anon ? createClient(url, anon) : null
export const syncDisponible = !!supabase

type SyncStatus = 'off' | 'sin-sesion' | 'sincronizando' | 'ok' | 'error' | 'offline'
let status: SyncStatus = supabase ? 'sin-sesion' : 'off'
let session: Session | null = null
let ultimoMsg: string | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const setStatus = (s: SyncStatus) => {
  status = s
  emit()
}

// Cola de cambios pendientes: cuántos cambios locales aún no subieron. Persiste entre recargas.
const KEY_PEND = 'skilltracker:pendientes'
const KEY_ULT = 'skilltracker:ultimaSync'
let pendientes = Number(localStorage.getItem(KEY_PEND) ?? 0)
let ultimaSync = localStorage.getItem(KEY_ULT)
const setPendientes = (n: number) => {
  pendientes = n
  localStorage.setItem(KEY_PEND, String(n))
  emit()
}

let syncTimer: ReturnType<typeof setTimeout> | undefined
let enCurso: Promise<void> | null = null

/**
 * Sincroniza: baja la copia remota, la fusiona con la local (sin perder registros de ningún
 * dispositivo), guarda el resultado en los dos lados y vacía la cola.
 */
async function sincronizar(): Promise<void> {
  if (!supabase || !session) return
  if (!navigator.onLine) return setStatus('offline')
  if (enCurso) return enCurso
  enCurso = (async () => {
    setStatus('sincronizando')
    const enviados = pendientes
    const { data, error } = await supabase!.from('user_state').select('data').eq('user_id', session!.user.id).maybeSingle()
    if (error) return setStatus('error')
    // datos de ejemplo: nunca se mezclan con la cuenta; manda lo que haya en la nube (o vacío)
    const local = getEstado().demo ? estadoVacio() : getEstado()
    const remoto = data?.data as Estado | undefined
    let final = local
    if (getEstado().demo) {
      final = remoto ?? estadoVacio()
      setEstado(final, { remoto: true })
    } else if (remoto) {
      const r = fusionar(local, remoto)
      final = r.estado
      if (r.traidos || r.conflictos) {
        ultimoMsg = [r.traidos && `${r.traidos} cambios traídos de otro dispositivo`, r.conflictos && `${r.conflictos} conflictos resueltos (quedó la edición más reciente)`]
          .filter(Boolean)
          .join(' · ')
        setEstado(final, { remoto: true })
      }
    }
    const { error: e2 } = await supabase!.from('user_state').upsert({ user_id: session!.user.id, data: final, updated_at: new Date().toISOString() })
    if (e2) return setStatus('error')
    setPendientes(Math.max(0, pendientes - enviados))
    ultimaSync = new Date().toISOString()
    localStorage.setItem(KEY_ULT, ultimaSync)
    setStatus('ok')
    trasSync.forEach((f) => f())
  })().finally(() => {
    enCurso = null
  })
  return enCurso
}

const trasSync = new Set<() => void>()
/** Se llama tras cada sincronización correcta (p. ej. para refrescar el perfil de amigos). */
export function onTrasSync(fn: () => void) {
  trasSync.add(fn)
}

export function usuarioId(): string | null {
  return session?.user.id ?? null
}

export function iniciarSync() {
  onCambioLocal(() => {
    if (!supabase) return
    setPendientes(pendientes + 1)
    clearTimeout(syncTimer)
    syncTimer = setTimeout(() => sincronizar(), 1200)
  })
  if (!supabase) return
  supabase.auth.getSession().then(({ data }) => {
    session = data.session
    if (session) sincronizar()
    emit()
  })
  supabase.auth.onAuthStateChange((_ev, s) => {
    const nueva = !session && s
    session = s
    if (!s) setStatus('sin-sesion')
    else if (nueva) sincronizar()
    emit()
  })
  window.addEventListener('online', () => sincronizar())
  window.addEventListener('offline', () => session && setStatus('offline'))
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') sincronizar()
  })
}

export async function enviarMagicLink(email: string) {
  if (!supabase) throw new Error('Supabase no configurado')
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin + window.location.pathname },
  })
  if (error) throw error
}

export async function cerrarSesion() {
  await supabase?.auth.signOut()
}

export function useSync() {
  const [, set] = useState(0)
  useEffect(() => {
    const l = () => set((n) => n + 1)
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  }, [])
  return { status, email: session?.user.email ?? null, disponible: syncDisponible, sincronizar, pendientes, ultimaSync, ultimoMsg }
}
