// Notificaciones locales (se importa desde el service worker generado por Workbox).
// Prueba: la página pide una notificación dentro de N segundos; el service worker espera y la muestra,
// así llega aunque cierres la pestaña o bloquees el móvil (mientras el sistema no mate el service worker).
self.addEventListener('message', (event) => {
  const d = event.data
  if (!d || d.tipo !== 'notificacion-prueba') return
  const espera = Math.max(0, Math.min(5 * 60, d.segundos || 60)) * 1000
  event.waitUntil(
    new Promise((resolve) => setTimeout(resolve, espera)).then(() =>
      self.registration.showNotification(d.titulo || 'SkillTracker', {
        body: d.texto || 'Notificación de prueba: si la ves, las notificaciones funcionan.',
        icon: 'icon-192.png',
        badge: 'icon-192.png',
        tag: 'prueba',
        data: { url: self.registration.scope },
      }),
    ),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || self.registration.scope
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
      const w = ws.find((c) => c.url.startsWith(self.registration.scope))
      return w ? w.focus() : self.clients.openWindow(url)
    }),
  )
})

// Push del servidor (avisos del reto semanal): llega aunque la app esté cerrada.
self.addEventListener('push', (event) => {
  let d = {}
  try {
    d = event.data ? event.data.json() : {}
  } catch {
    d = { titulo: 'SkillTracker', texto: event.data ? event.data.text() : '' }
  }
  event.waitUntil(
    self.registration.showNotification(d.titulo || 'SkillTracker', {
      body: d.texto || '',
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      tag: 'reto-' + (d.tipo || 'aviso'),
      data: { url: self.registration.scope },
    }),
  )
})
