# Avisos push del reto semanal

Llegan con la app cerrada: lunes 10:00 (arranca el reto) y domingo 20:00 (cómo fue), a la hora del dispositivo. Todo cabe en el plan gratuito de Supabase (500.000 invocaciones de Edge Functions al mes; esto usa ~720). Solo hace falta iniciar sesión en la app (la sincronización de Perfil).

1. **Claves VAPID** (una vez): `npx web-push generate-vapid-keys`. Guarda la pública y la privada.
2. **Tabla**: ejecuta `supabase/push.sql` en *SQL Editor*.
3. **Secretos** de la función (*Edge Functions › Secrets*, o `supabase secrets set …`):
   `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (por ejemplo `mailto:tu@correo.com`) y `CRON_SECRET` (una cadena larga al azar).
4. **Desplegar** (con la CLI de Supabase): `supabase functions deploy enviar-avisos --no-verify-jwt`. La función rechaza cualquier llamada sin la cabecera `x-cron-secret`.
5. **Cron**: descomenta y ejecuta el bloque del final de `supabase/push.sql` con tu proyecto y tu `CRON_SECRET`.
6. **App**: añade `VITE_VAPID_PUBLIC_KEY` (la clave pública) junto a las otras variables y vuelve a desplegar. En la app, abre la tarjeta del reto y toca *Activar avisos*.

Notas: los proyectos gratuitos se pausan tras una semana sin actividad; si entrenas con la app y la sincronizas, no pasa. En iPhone solo funciona con la app instalada en la pantalla de inicio (iOS 16.4 o superior).
