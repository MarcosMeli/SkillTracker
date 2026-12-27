# SkillTracker · Calistenia

PWA para trackear las skills de calistenia que vas desbloqueando, sus progresiones y tus marcas (reps o segundos), con el % de cada grupo muscular pintado sobre un diagrama del cuerpo. Dark mode, pensada para móvil y ordenador.

<p>
  <img src="docs/progreso.png" width="260" alt="Pantalla de progreso">
  <img src="docs/skill.png" width="260" alt="Detalle de una skill">
  <img src="docs/registrar.png" width="260" alt="Registrar marca">
</p>

## Qué hace

- **Progreso**: diagrama del cuerpo (frente/espalda) cuyo color se intensifica con el %, anillo con el % total, % por grupo (toca un grupo para ver cada músculo), siguiente objetivo sugerido y últimas marcas. Pestañas Cuerpo / Skills / Historial.
- **Skills**: catálogo de 20 skills con sus progresiones, filtrable por grupo. En el detalle tocas una progresión para marcarla como desbloqueada, ves músculos principales/secundarios y los ejercicios de fuerza para llegar.
- **Registrar (+)**: skill, progresión y reps o segundos. Para holds (L-sit, dead hang, front lever…) tiene cronómetro.
- **Entrenar**: rutina del día generada según tus objetivos (series, meta y descanso con temporizador), tests de nivel periódicos y ejercicios de fuerza.
- **Evolución**: gráfica por skill y progresión con récord y meta.
- **Árbol de skills**: ramas Tirón / Empuje / Core / Piernas con qué desbloquea cada skill.
- **Racha y calendario**: días y semanas seguidas, calendario mensual y recordatorio semanal (.ics para el calendario del móvil).
- **Logros**: badges dorados por skill completa e hitos, con aviso al conseguirlos y resumen semanal.
- **Notas por sesión**: RPE, molestias y sensaciones; aviso de sobrecarga si se repiten molestias o el esfuerzo es muy alto.
- **Compartir**: imagen PNG del cuerpo con tus % para redes.
- **Cronómetro manos libres**: cuenta atrás y segundos en voz alta, pitido en la meta, pantalla siempre encendida.
- **Cámara (detección de pose)**: MediaPipe Pose Landmarker corre en el móvil (wasm servido por la app, modelo lite de Google). Empieza y para el hold según tu postura y avisa si cae la cadera. El vídeo no sale del dispositivo.
- **Calentamiento y movilidad** según las skills de la rutina del día.
- **Peso corporal y lastre**: fuerza relativa (1RM estimado / peso) en dominadas, fondos y muscle-up.
- **Tu nivel**: principiante / intermedio / avanzado / élite por skill (estándares orientativos).
- **Sincronización offline**: cola de cambios pendientes y fusión entre dispositivos (historial unido, gana la edición más reciente de cada marca o nota).
- **Volumen semanal**: el diagrama del cuerpo se colorea con las series de los últimos 7 días por grupo y marca los grupos descuidados.
- **Semana de descarga automática**: si el RPE medio es alto, se repiten molestias o llevas 6+ semanas sin parar, propone 7 días con la mitad de series y ~70% de la meta.
- **Comparar técnica**: tu vídeo y una referencia lado a lado o apilados, sincronizados, a 0,25×/0,5×/1×, cuadro a cuadro y con desfase para alinear. Los vídeos no salen del dispositivo.
- **Amigos y retos**: perfil opcional con código de 6 letras; sigue el progreso de un compañero y retaos a una progresión antes de una fecha (requiere `supabase/amigos.sql`).
- **Salud y otras apps**: “Enviar a Salud” con un atajo de iOS, exportar sesiones en TCX (Strava → Health Connect) o CSV.
- **Colores**: 7 temas, incluido dorado sobre negro.
- **Accesos rápidos**: mantén pulsado el icono de la app instalada (Registrar serie, Cronómetro, Rutina).
- **Test inicial (onboarding)**: la primera vez que abres la app en un dispositivo te pregunta peso, altura, tipo de cuerpo y lo más difícil que te sale en tirón, empuje, core y piernas. Desbloquea esas progresiones (y deduce las que implican: si haces muscle-up, haces dominadas y fondos), te muestra tu % de partida y por dónde empezar. Se puede repetir desde Perfil.
- **Kg por ejercicio**: con tu peso, altura y tipo de cuerpo estima cuántos kg mueves en cada progresión (flexión ≈ 64 % de tu peso, dominada ≈ 95 %…), los kg por serie al registrar, los kg movidos en la semana y, en levers, plancha y bandera, la palanca en el hombro.
- **Contador de reps con cámara**: dominadas (prono, supinas, anillas, remo australiano), flexiones, fondos, pike/HSPU, toes to bar / knee raise / leg raise, pistol, búlgara y shrimp. Cuenta en voz alta, avisa y no cuenta las reps parciales. Probado con tests simulados (`npm test`) y con vídeos reales de flexiones, dominadas y sentadillas.
- **Ranking entre amigos**: por skill (progresión y mejor marca), racha, series y kg de la semana o % total.
- **Enseñar una skill**: ficha con los pasos, cómo se hace cada uno y cuándo avanzar, para mandar a un amigo por enlace (la ve sin cuenta) o como texto.
- **Lesiones**: historial por zona (hombro, codo, muñeca, espalda baja, rodilla). Mientras dura, la rutina quita lo que hay que evitar y baja el resto a una progresión que cargue menos la zona, con alternativas y ejercicios de mantenimiento. Propone registrarla si anotas molestias 3+ días en dos semanas.
- **Cámara sin conexión**: el detector de pose (≈ 21 MB) se precarga al instalar la app; los vídeos de referencia siguen necesitando internet.
- **Movilidad** (Entrenar › Movilidad): 8 skills con progresiones (pike, pancake, spagat frontal y lateral, puente, extensión de hombro, sentadilla profunda, muñecas) y su propio % por zona, también como vista del diagrama en Progreso. Tests de rango de movimiento con gráfica de evolución; el ángulo de pike, la apertura de hombros en el puente y la del spagat se pueden medir con la cámara. Rutinas guiadas de 5, 10 y 20 min con temporizador, voz y pitidos. 5 min diarios suman a la racha y tienen sus logros. Las skills de fuerza avisan de la movilidad que piden (handstand → hombros y muñecas, L-sit → pike…) y la rutina del día termina con un enfriamiento según lo entrenado.
- **Modo minimalista (greasing the groove)**: eliges una skill y cuántas series al día; la app reparte las horas, propone la mitad de tu máximo por serie y avisa con una notificación (con la app abierta o en segundo plano) o con eventos en el calendario del móvil (fiable con la app cerrada).
- **¿Qué te falta?** (en cada skill): qué te frena para llegar al final —skills previas, músculos poco desarrollados, movilidad y tendones— ordenado por impacto. Todo se calcula en local.
- **Nota de calidad del hold**: con la cámara, cada hold puntúa de 0 a 100 la línea del cuerpo y el temblor (además de los segundos); se guarda en el historial.
- **Flows**: encadena skills (con segundos o reps y descansos) y la app te los va cantando por voz.
- **Intervalos EMOM, AMRAP, Tabata y escalera**: temporizador con voz; al acabar registra la mejor serie y el total de la sesión.
- **Mantenimiento de skills**: una skill sin practicar 14 días se oxida en el árbol (35 días, muy oxidada) y vuelve a brillar con una serie.
- **Tendones** (Entrenar › Tendones): muñecas, codos, dedos, manguito rotador, rodilla y Aquiles, cada uno con 4-5 ejercicios de isométrico a excéntrico y carga lenta, ordenados según las skills que entrenas. Marcas el día y te propone subir tras 4 sesiones sin molestias.
- **Bandas elásticas**: al registrar eliges la banda (fina a muy fuerte) y en la skill ves cómo baja la asistencia hasta hacerlo sin banda, con aviso de cuándo pasar a una más ligera.
- **Tempo y pausas**: series 3-1-3 (bajada, pausa, subida y, si quieres, pausa arriba) con un pitido distinto por fase.
- **Descanso inteligente**: el descanso se ajusta según las reps que hiciste frente a la meta; lo corriges con Fácil / Bien / Duro / Al límite.
- **Cambiar ejercicio**: un toque en la rutina y sale otro que trabaja los mismos músculos principales; respeta requisitos y lesiones.
- **Errores comunes y agarres**: en cada skill, los fallos típicos con su corrección y el agarre recomendado, con guía de prono, supino, neutro y falso.
- **Velocidad por rep**: el contador con cámara mide cuánto tarda cada rep y marca en cuál empieza la fatiga (20 % más lenta que las primeras).
- **Tiempo** (Progreso): fecha de cada progresión desbloqueada y un slider que muestra cómo se fue pintando el cuerpo.
- **Balance empuje / tirón / piernas**: reparto de series de los últimos 14 días; avisa si uno baja del 18 %.
- **Skill sorpresa**: un reto al azar de tu nivel cada día.
- **Rangos**: de Novato a Leyenda con XP calculada a partir de tus registros (no ocupa espacio extra).
- **Congelar la racha**: por viaje o enfermedad; esos días no la rompen ni suman.
- **Funciones por nivel** (Perfil › Funciones): Nuevo (lo esencial), Regular o Avanzado (todo), y cada módulo se enciende o apaga por separado. Se elige en el test inicial, la app propone subir a los 8 y a los 30 días de entreno, y apagar algo solo lo oculta. La lista está en `src/lib/modulos.ts`.
- **Nombres calistenia o CrossFit** (Perfil): flexiones, dominadas, fondos… o push-ups, pull-ups, dips.
- **Prueba de notificaciones** (temporal, en Perfil): pide permiso si hace falta y manda una notificación local al minuto.
- **Reto semanal** (Entrenar › Hoy): una meta de reps para la semana (lunes a domingo) en tu ejercicio más atrasado respecto a los estándares; la repartes como quieras, con progreso y reps por día, y cuenta la racha de semanas cumplidas. Se fija al empezar la semana. Avisa con una notificación el lunes a las 10:00 (arranca) y el domingo a las 20:00 (cómo fue); salta con la app abierta o en segundo plano y, para que suene con la app cerrada, hay un .ics con los dos avisos para el calendario del móvil. Con Supabase (plan gratuito) también hay **push con la app cerrada**: una Edge Function y un cron horario envían los avisos a la hora local de cada dispositivo; guía en [`supabase/PUSH.md`](supabase/PUSH.md).
- **Series a medida**: si una serie se queda por debajo del 60 % de la meta, te ofrece terminarla con el paso anterior; en holds propone los segundos por serie (≈70 % de tu máximo); y si la meta de reps está lejos de tu mejor serie, un **cluster** la parte en mini series con pausas de 15-20 s (suma volumen, no sube la marca).
- **Orden óptimo**: la rutina pone primero lo que más técnica pide (handstand, planche, levers…) y al final lo que más cansa (dead hang, gemelos).
- **Skills más cercanas** (Progreso): las tres que tienes más a mano, con lo que falta y lo que más te frena.
- **Salidas seguras** y **señales clave**: en cada skill, cómo abandonarla sin lastimarte y una frase corta que la voz dice antes de la serie y al acabar el descanso.
- **Silueta en la cámara**: durante el hold, una línea ideal colocada sobre tu hombro y a tu escala, junto a tu línea real.
- **Simulador de peso** (Perfil › Kg): cómo cambian tu fuerza relativa y tus reps si subes o bajas de peso.
- **Perfil**: sincronización opcional con Supabase (enlace mágico por email), copia de seguridad en un archivo (al importar puedes juntarla con tus datos o reemplazarlos), volver al perfil inicial.

Funciona offline (service worker) y se puede instalar en la pantalla de inicio.

## Cómo se calcula el %

Para cada músculo: `Σ(peso · avance) / Σ(peso)` sobre todas las skills que lo trabajan.
`avance` = nivel alcanzado / total de progresiones de la skill; `peso` = 1 si es músculo principal, 0,5 si es secundario. El % de un grupo (espalda, core, brazos, hombros, piernas, pecho) agrega todos sus músculos igual. Código en [`src/lib/progreso.ts`](src/lib/progreso.ts).

## Datos

- Catálogo: [`src/data/catalogo.json`](src/data/catalogo.json). Progresiones basadas en guías públicas de r/bodyweightfitness (no existe un dataset abierto de progresiones). Nombres de músculos compatibles con free-exercise-db (Unlicense) y react-body-highlighter.
- Tus marcas: `localStorage` del navegador. Si configuras Supabase, además se sincronizan entre dispositivos (último cambio gana).

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # genera dist/
```

Stack: React 19 + Vite + TypeScript + Tailwind v4 + vite-plugin-pwa. Supabase (`@supabase/supabase-js`) solo se activa si hay variables de entorno.

## Sincronizar móvil y ordenador (Supabase)

1. Crea un proyecto gratis en [supabase.com](https://supabase.com) → **New project**.
2. **SQL Editor** → pega y ejecuta [`supabase/schema.sql`](supabase/schema.sql) (crea la tabla `user_state` con RLS).
3. **Authentication → URL Configuration**: en *Site URL* y *Redirect URLs* añade la URL donde publiques la app (y `http://localhost:5173` para desarrollo).
4. **Project Settings → API**: copia *Project URL* y la clave *anon public*.
5. En local: copia `.env.example` a `.env` y pega los dos valores. En el deploy: ponlos como variables `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (en Vercel: *Environment Variables*; en GitHub Pages: *Settings → Secrets and variables → Actions* (como *secret* o *variable*)).
6. Abre la app → **Perfil** → pon tu email → abre el enlace en cada dispositivo.
7. (Opcional, modo amigos) ejecuta también [`supabase/amigos.sql`](supabase/amigos.sql): perfiles públicos solo visibles para tus amigos, amistades por código y retos, todo con RLS.

La clave *anon* es pública por diseño; la seguridad la dan las políticas RLS del SQL.

## Publicar

- **Vercel**: importa el repo, framework *Vite*, sin más configuración.
- **GitHub Pages**: *Settings → Pages → Source: GitHub Actions*. Cada push a `main` despliega con [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml).
