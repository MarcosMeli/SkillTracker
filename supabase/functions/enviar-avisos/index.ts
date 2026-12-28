// Edge Function: envía los avisos push del reto semanal. La llama pg_cron cada hora (ver supabase/push.sql).
// Secretos: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto:…) y CRON_SECRET.
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'
import { avisoToca } from './horario.ts'

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== Deno.env.get('CRON_SECRET')) return new Response('no autorizado', { status: 401 })
  webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT')!, Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!)
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: subs, error } = await db.from('push_subscriptions').select('*')
  if (error) return new Response(error.message, { status: 500 })

  const ahora = new Date()
  let enviados = 0
  const caducadas: string[] = []
  for (const s of subs ?? []) {
    const tipo = avisoToca(ahora, s.tz)
    if (!tipo) continue
    // no repetir si este mismo aviso ya salió hace poco
    if (s.last_sent && ahora.getTime() - new Date(s.last_sent).getTime() < 20 * 3600 * 1000) continue
    const aviso = tipo === 'inicio' ? s.aviso_inicio : s.aviso_balance
    if (!aviso) continue
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ tipo, titulo: aviso.titulo, texto: aviso.texto }), { TTL: 6 * 3600 })
      await db.from('push_subscriptions').update({ last_sent: ahora.toISOString() }).eq('endpoint', s.endpoint)
      enviados++
    } catch (e) {
      // 404/410: el navegador dio de baja la suscripción
      const code = (e as { statusCode?: number }).statusCode
      if (code === 404 || code === 410) caducadas.push(s.endpoint)
    }
  }
  if (caducadas.length) await db.from('push_subscriptions').delete().in('endpoint', caducadas)
  return Response.json({ enviados, caducadas: caducadas.length })
})
