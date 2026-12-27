import { avisosListos } from './avisosReto'
import { supabase, usuarioId } from './sync'
import type { Estado } from './types'

/** Clave pública VAPID (ver supabase/PUSH.md). Sin ella, los avisos son solo locales. */
const VAPID = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined
export const pushDisponible = !!VAPID && !!supabase && typeof window !== 'undefined' && 'PushManager' in window && 'serviceWorker' in navigator

const KEY_ON = 'skilltracker:push'
const KEY_TEXTOS = 'skilltracker:push-textos'

/** ¿Este dispositivo ya está suscrito al push del servidor? (lo usan los avisos locales para no duplicar) */
export const pushActivo = () => localStorage.getItem(KEY_ON) === '1'

const aBytes = (b64: string) => {
  const p = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + p).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

export type ResultadoPush = 'ok' | 'sin-sesion' | 'no-disponible' | 'error'

/** Suscribe este dispositivo y guarda en Supabase la suscripción, su zona horaria y los textos de los avisos. */
export async function activarPush(estado: Estado): Promise<ResultadoPush> {
  if (!pushDisponible || !supabase) return 'no-disponible'
  if (!usuarioId()) return 'sin-sesion'
  try {
    const reg = await navigator.serviceWorker.ready
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(VAPID!) as BufferSource }))
    const j = sub.toJSON()
    const t = avisosListos(estado)
    const { error } = await supabase.from('push_subscriptions').upsert({
      endpoint: sub.endpoint,
      user_id: usuarioId(),
      p256dh: j.keys?.p256dh,
      auth: j.keys?.auth,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      aviso_inicio: t.inicio,
      aviso_balance: t.balance,
      updated_at: new Date().toISOString(),
    })
    if (error) return 'error'
    localStorage.setItem(KEY_ON, '1')
    localStorage.setItem(KEY_TEXTOS, JSON.stringify(t))
    return 'ok'
  } catch {
    return 'error'
  }
}

/** Mantiene al día los textos del servidor (reps hechas, reto nuevo…) cuando cambian. */
export async function actualizarTextosPush(estado: Estado): Promise<void> {
  if (!pushActivo() || !supabase || !usuarioId()) return
  const t = avisosListos(estado)
  const txt = JSON.stringify(t)
  if (txt === localStorage.getItem(KEY_TEXTOS)) return
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription()
  if (!sub) return localStorage.removeItem(KEY_ON)
  const { error } = await supabase.from('push_subscriptions').update({ aviso_inicio: t.inicio, aviso_balance: t.balance, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, updated_at: new Date().toISOString() }).eq('endpoint', sub.endpoint)
  if (!error) localStorage.setItem(KEY_TEXTOS, txt)
}

export async function desactivarPush(): Promise<void> {
  localStorage.removeItem(KEY_ON)
  localStorage.removeItem(KEY_TEXTOS)
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription()
  if (!sub) return
  await supabase?.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
  await sub.unsubscribe()
}
