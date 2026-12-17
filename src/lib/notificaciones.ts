/** Estado del permiso de notificaciones en este navegador. */
export type PermisoNoti = NotificationPermission | 'no-soportado' | 'instalar-ios'

const esIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent)
const instalada = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

export function permisoNotificaciones(): PermisoNoti {
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return esIOS() && !instalada() ? 'instalar-ios' : 'no-soportado'
  return Notification.permission
}

/** Pide permiso si todavía no se pidió. Devuelve el permiso final. */
export async function pedirPermiso(): Promise<PermisoNoti> {
  const p = permisoNotificaciones()
  if (p !== 'default') return p
  return await Notification.requestPermission()
}

/** Programa una notificación de prueba dentro de `segundos` (la muestra el service worker). */
export async function notificacionDePrueba(segundos = 60): Promise<'programada' | PermisoNoti> {
  const p = await pedirPermiso()
  if (p !== 'granted') return p
  const reg = await navigator.serviceWorker.ready
  const sw = reg.active
  const msg = { tipo: 'notificacion-prueba', segundos, titulo: 'SkillTracker · prueba', texto: '¡Funciona! Esta notificación se programó hace 1 minuto desde Perfil.' }
  if (sw) sw.postMessage(msg)
  // respaldo si no hay service worker activo: con la página abierta
  else setTimeout(() => reg.showNotification(msg.titulo, { body: msg.texto, icon: 'icon-192.png' }), segundos * 1000)
  return 'programada'
}
