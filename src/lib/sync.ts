import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { getEstado, onCambioLocal, setEstado } from './store'
import type { Estado } from './types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const supabase: SupabaseClient | null = url && anon ? createClient(url, anon) : null
export const syncDisponible = !!supabase

type SyncStatus = 'off' | 'sin-sesion' | 'sincronizando' | 'ok' | 'error'
let status: SyncStatus = supabase ? 'sin-sesion' : 'off'
let session: Session | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const setStatus = (s: SyncStatus) => {
  status = s
  emit()
}

let pushTimer: ReturnType<typeof setTimeout> | undefined

async function push(e: Estado) {
  if (!supabase || !session) return
  setStatus('sincronizando')
  const { error } = await supabase
    .from('user_state')
    .upsert({ user_id: session.user.id, data: e, updated_at: e.actualizado })
  setStatus(error ? 'error' : 'ok')
}

/** Last-write-wins: gana el estado con `actualizado` más reciente. */
async function pull() {
  if (!supabase || !session) return
  setStatus('sincronizando')
  const { data, error } = await supabase
    .from('user_state')
    .select('data, updated_at')
    .eq('user_id', session.user.id)
    .maybeSingle()
  if (error) return setStatus('error')
  const local = getEstado()
  const remoto = data?.data as Estado | undefined
  if (remoto && remoto.actualizado > local.actualizado) {
    setEstado(remoto, { remoto: true })
    setStatus('ok')
  } else {
    await push(local)
  }
}

export function iniciarSync() {
  if (!supabase) return
  onCambioLocal((e) => {
    clearTimeout(pushTimer)
    pushTimer = setTimeout(() => push(e), 800)
  })
  supabase.auth.getSession().then(({ data }) => {
    session = data.session
    if (session) pull()
    emit()
  })
  supabase.auth.onAuthStateChange((_ev, s) => {
    const nueva = !session && s
    session = s
    if (!s) setStatus('sin-sesion')
    else if (nueva) pull()
    emit()
  })
  window.addEventListener('online', () => pull())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') pull()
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
  return { status, email: session?.user.email ?? null, disponible: syncDisponible, sincronizar: pull }
}
