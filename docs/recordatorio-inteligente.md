# Propuesta: recordatorio inteligente (no implementado)

**Idea.** En vez de un aviso fijo (lunes, miércoles y viernes a las 19:00), que la app aprenda cuándo entrenas de verdad y avise solo cuando tenga sentido.

## Qué decidiría el recordatorio

1. **A qué hora.** Mediana de la hora del primer registro de cada sesión en las últimas 6 semanas, por día de la semana. Si entrenas los martes a las 7:30 y los jueves a las 20:00, avisa 30 min antes de cada una.
2. **Qué días.** Los días con 50 % o más de probabilidad de entreno según el historial. Si hoy ya entrenaste, no avisa.
3. **Si conviene descansar.** No avisa (o avisa “hoy toca descanso”) si:
   - entrenaste 3 días seguidos,
   - hay una semana de descarga activa y ya hiciste 2 sesiones,
   - la última nota tiene RPE 9-10 o molestias.
4. **Qué decir.** Un mensaje con algo concreto: “Te faltan 2 s para desbloquear Tuck front lever”, “Llevas 5 días sin espalda”, “Tu racha de 4 semanas se corta si no entrenas hoy”.

## Cómo se podría hacer

| Opción | Funciona con la app cerrada | Coste | Limitaciones |
|---|---|---|---|
| A. Calendario (.ics) recalculado | Sí | Nada | Hay que volver a importar el .ics cuando cambian los horarios; el texto no puede cambiar a diario. |
| B. Web Push con servidor (Supabase Edge Function + cron) | Sí (iPhone con la app instalada en inicio, iOS 16.4+; Android sí) | Gratis en el plan free de Supabase | Hay que guardar la suscripción push y claves VAPID; el servidor calcula el aviso con el resumen del usuario. |
| C. Solo dentro de la app | No | Nada | Solo sirve como banner al abrir la app. |

**Recomendación:** B. La función programada corre cada 15 min, mira a quién “le toca” según su patrón y manda un push con el mensaje del punto 4. El cálculo usa solo el resumen que ya se sincroniza (no hace falta subir nada nuevo).

## Pasos si se decide hacerlo

1. Generar claves VAPID y guardar la pública en la app; pedir permiso de notificaciones desde Perfil.
2. Tabla `push_subscriptions` (user_id, endpoint, keys, zona horaria) con RLS.
3. Edge Function `recordatorios` + `pg_cron` cada 15 min.
4. Ajustes en Perfil: activar/desactivar, “no molestar” de X a Y, máximo 1 aviso al día.
