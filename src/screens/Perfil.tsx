import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Nav } from '../App'
import { IconChevron } from '../components/Icons'
import { TEMAS, getTema } from '../lib/tema'
import { csv, descargar as descargarArchivo, NOMBRE_ATAJO, sesiones, tcx, urlAtajo } from '../lib/salud'
import { Card, Header, Screen, SectionTitle } from '../components/ui'
import { exportar, guardarCuerpo, guardarEstilo, guardarRecordatorio, guardarTema, importar, pesoActual, registrarPeso, reiniciar, useEstado } from '../lib/store'
import { COMPOSICIONES, fuerzaRelativa, imc, masaMagra } from '../lib/fuerza'
import { icsRecordatorio } from '../lib/ics'
import { cargaNivel, formatoKg, tonelajeSemanal } from '../lib/carga'
import { catalogo } from '../lib/catalogo'
import Lesiones from '../components/Lesiones'
import { detectorOffline } from '../lib/pose'
import { notificacionDePrueba, pedirPermiso, permisoNotificaciones, type PermisoNoti } from '../lib/notificaciones'
import { useDesktop } from '../lib/desktop'
import { cerrarSesion, enviarMagicLink, useSync } from '../lib/sync'

const PARTES = [
  { id: 'cuenta', nombre: 'Cuenta y amigos', desc: 'Sincronización, retos' },
  { id: 'cuerpo', nombre: 'Cuerpo y fuerza', desc: 'Altura, peso, kg que mueves' },
  { id: 'lesiones', nombre: 'Lesiones', desc: 'Molestias y adaptaciones' },
  { id: 'avisos', nombre: 'Avisos', desc: 'Recordatorio, notificaciones' },
  { id: 'aspecto', nombre: 'Aspecto', desc: 'Color, nombres de ejercicios' },
  { id: 'salud', nombre: 'Salud y otras apps', desc: 'Apple Salud, Strava, CSV' },
  { id: 'datos', nombre: 'Datos', desc: 'Copia, test inicial, reiniciar' },
  { id: 'app', nombre: 'Sobre la app', desc: 'Sin conexión, atajos, fuentes' },
] as const
type Parte = (typeof PARTES)[number]['id']

// recuerda la parte abierta al volver de otra pantalla
let parteGuardada: Parte = 'cuenta'

/** Parte elegida en el submenú de escritorio; null en el móvil, donde se ven todas seguidas. */
const Activa = createContext<Parte | null>(null)
const ParteActiva = Activa.Provider

/** Bloque del perfil. En escritorio solo se ve si su parte está elegida en el submenú. */
function Seccion({ de, titulo, children }: { de: Parte; titulo?: string; children: ReactNode }) {
  const activa = useContext(Activa)
  if (activa && activa !== de) return null
  return (
    <section className="flex min-w-0 flex-col gap-3.5">
      {titulo && <SectionTitle>{titulo}</SectionTitle>}
      {children}
    </section>
  )
}

function Submenu({ parte, onChange }: { parte: Parte; onChange: (p: Parte) => void }) {
  return (
    <nav aria-label="Partes del perfil" className="sticky top-5 flex flex-col gap-1">
      {PARTES.map((p) => (
        <button
          key={p.id}
          onClick={() => onChange(p.id)}
          aria-current={parte === p.id ? 'true' : undefined}
          className={`flex flex-col gap-0.5 rounded-xl px-3.5 py-2.5 text-left ${parte === p.id ? 'bg-card' : 'hover:bg-card/60'}`}
        >
          <span className={`text-sm font-semibold ${parte === p.id ? 'text-accent' : ''}`}>{p.nombre}</span>
          <span className="text-xs text-muted">{p.desc}</span>
        </button>
      ))}
    </nav>
  )
}

export default function Perfil({ nav }: { nav: Nav }) {
  const sync = useSync()
  const desktop = useDesktop()
  const [parte, setParteState] = useState<Parte>(parteGuardada)
  const setParte = (p: Parte) => {
    parteGuardada = p
    setParteState(p)
    setMsg(null)
  }
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const estado = useEstado()
  const [dias, setDias] = useState<number[]>(estado.recordatorio?.dias ?? [1, 3, 5])
  const [hora, setHora] = useState(estado.recordatorio?.hora ?? '19:00')
  const [peso, setPeso] = useState(String(pesoActual(estado) ?? ''))
  const fr = fuerzaRelativa(estado)
  const pesos = estado.pesos ?? []
  const [altura, setAltura] = useState(String(estado.cuerpo?.alturaCm ?? ''))
  const kgActual = pesoActual(estado)
  const vImc = imc(kgActual, estado.cuerpo?.alturaCm)
  const magra = masaMagra(kgActual, estado.cuerpo?.composicion)
  const ses = useMemo(() => sesiones(estado), [estado])
  const [ayudaSalud, setAyudaSalud] = useState(false)
  const [offline, setOffline] = useState<boolean | null>(null)
  const [permiso, setPermiso] = useState<PermisoNoti>(() => permisoNotificaciones())
  const [notiHasta, setNotiHasta] = useState<number | null>(null)
  const [ahoraMs, setAhoraMs] = useState(() => Date.now())
  useEffect(() => {
    if (!notiHasta) return
    const t = setInterval(() => setAhoraMs(Date.now()), 1000)
    return () => clearInterval(t)
  }, [notiHasta])
  const probarNoti = async () => {
    const r = await notificacionDePrueba(60)
    setPermiso(permisoNotificaciones())
    if (r === 'programada') {
      setNotiHasta(Date.now() + 60000)
      setAhoraMs(Date.now())
    }
  }
  useEffect(() => {
    let vivo = true
    const mirar = () => detectorOffline().then((x) => vivo && setOffline(x))
    mirar()
    const t = setInterval(mirar, 5000)
    return () => {
      vivo = false
      clearInterval(t)
    }
  }, [])
  const tema = getTema(estado.tema)
  const toggleDia = (d: number) => setDias((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d].sort()))
  const descargarIcs = () => {
    if (dias.length === 0) return
    const r = { dias, hora }
    guardarRecordatorio(r)
    const blob = new Blob([icsRecordatorio(r, window.location.origin + window.location.pathname)], { type: 'text/calendar' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'entreno-calistenia.ics'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    setMsg('Abre el archivo descargado para añadir el recordatorio a tu calendario.')
  }

  const descargar = () => {
    const blob = new Blob([exportar()], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `skilltracker-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const subir = (f: File | undefined) => {
    if (!f) return
    f.text()
      .then((t) => {
        importar(t)
        setMsg('Datos importados.')
      })
      .catch(() => setMsg('No se pudo importar el archivo.'))
  }

  const estadoSync: Record<string, string> = {
    off: 'Solo en este dispositivo',
    'sin-sesion': 'Sin sesión',
    sincronizando: 'Sincronizando…',
    ok: 'Sincronizado',
    error: 'Error al sincronizar',
    offline: 'Sin conexión',
  }

  return (
    <Screen>
      <Header titulo="Perfil" />
      <ParteActiva value={desktop ? parte : null}>
      <div className="screen-span contents lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:items-start lg:gap-8">
      {desktop && <Submenu parte={parte} onChange={setParte} />}
      <div className="contents lg:grid lg:items-start lg:gap-x-6 lg:gap-y-8 xl:grid-cols-2">
      <Seccion de="cuenta" titulo="Sincronización">
      <Card className="flex flex-col gap-3 p-3.5">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted">Estado</span>
          <span className="font-semibold">{estadoSync[sync.status]}</span>
        </div>
        {sync.disponible && (
          <div className="flex flex-col gap-1 text-xs text-muted">
            <span>
              {sync.pendientes > 0 ? (
                <b className="text-accent-soft">
                  {sync.pendientes} {sync.pendientes === 1 ? 'cambio pendiente' : 'cambios pendientes'} de subir
                </b>
              ) : (
                'Todo subido'
              )}
              {sync.ultimaSync && ` · última sincronización ${new Date(sync.ultimaSync).toLocaleString('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`}
            </span>
            {sync.ultimoMsg && <span>{sync.ultimoMsg}</span>}
            <span>Sin conexión todo se guarda en el dispositivo y se sube solo al volver. Si editas en dos dispositivos, se juntan los registros de ambos.</span>
          </div>
        )}
        {!sync.disponible && (
          <p className="m-0 text-xs text-muted">
            Tus datos se guardan en este dispositivo y funcionan sin conexión. Para sincronizar móvil y ordenador hay que configurar Supabase (ver README).
          </p>
        )}
        {sync.disponible && !sync.email && (
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              enviarMagicLink(email)
                .then(() => setMsg('Te enviamos un enlace. Ábrelo en este dispositivo.'))
                .catch((err) => setMsg(String(err.message ?? err)))
            }}
          >
            <label htmlFor="email" className="text-xs text-muted">
              Entra con tu email para sincronizar entre dispositivos
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@email.com"
              className="h-11 rounded-xl bg-card-2 px-3 text-[15px] text-fg outline-none focus:ring-2 focus:ring-accent"
            />
            <button className="h-11 rounded-xl bg-accent text-sm font-semibold text-accent-ink">Enviar enlace mágico</button>
          </form>
        )}
        {sync.email && (
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm">{sync.email}</span>
            <div className="flex gap-2">
              <button onClick={() => sync.sincronizar()} className="h-9 rounded-full bg-card-2 px-3 text-[13px]">
                Sincronizar
              </button>
              <button onClick={() => cerrarSesion()} className="h-9 rounded-full bg-card-2 px-3 text-[13px] text-muted">
                Salir
              </button>
            </div>
          </div>
        )}
      </Card>
      </Seccion>

      <Seccion de="cuenta">
      <button onClick={nav.amigos} className="flex items-center gap-3 rounded-2xl bg-card px-3.5 py-3 text-left">
        <span className="flex flex-1 flex-col">
          <span className="text-[15px] font-semibold">Amigos y retos</span>
          <span className="text-xs text-muted">Sigue el progreso de tu compañero y retaos a una skill</span>
        </span>
        <IconChevron className="text-muted" />
      </button>
      </Seccion>

      <Seccion de="lesiones" titulo="Lesiones">
      <Lesiones onAbrirSkill={nav.abrirSkill} />
      </Seccion>

      <Seccion de="cuerpo" titulo="Tu cuerpo">
      <Card className="flex flex-col gap-3 p-3.5">
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const cm = Number(altura.replace(',', '.'))
            if (cm > 100 && cm < 250) guardarCuerpo({ alturaCm: Math.round(cm) })
          }}
        >
          <label className="flex flex-1 items-center gap-2 rounded-xl bg-card-2 px-3">
            <span className="sr-only">Altura en cm</span>
            <input
              type="text"
              inputMode="numeric"
              value={altura}
              onChange={(e) => setAltura(e.target.value)}
              placeholder="Tu altura"
              className="h-11 w-full bg-transparent text-[15px] text-fg outline-none"
            />
            <span className="text-sm text-muted">cm</span>
          </label>
          <button className="h-11 rounded-xl bg-card-2 px-4 text-sm font-semibold">Guardar</button>
        </form>
        <span className="text-xs text-muted">¿Cómo te ves en el espejo?</span>
        <div className="grid grid-cols-3 gap-2">
          {COMPOSICIONES.map((c) => {
            const on = estado.cuerpo?.composicion === c.id
            return (
              <button
                key={c.id}
                onClick={() => guardarCuerpo({ composicion: c.id })}
                aria-pressed={on}
                className={`flex flex-col items-center gap-0.5 rounded-xl px-1.5 py-2.5 text-center ${on ? 'bg-accent text-accent-ink' : 'bg-card-2'}`}
              >
                <span className="text-xl" aria-hidden>
                  {c.emoji}
                </span>
                <span className="text-[13px] font-semibold">{c.nombre}</span>
                <span className={`text-[10px] leading-tight ${on ? 'text-accent-ink/80' : 'text-muted'}`}>{c.desc}</span>
              </button>
            )
          })}
        </div>
        {(vImc || magra) && (
          <span className="text-xs text-muted">
            {vImc && (
              <>
                IMC <b className="text-fg">{vImc.toFixed(1)}</b>
              </>
            )}
            {vImc && magra && ' · '}
            {magra && (
              <>
                masa magra estimada <b className="text-fg">{magra.toFixed(0)} kg</b>
              </>
            )}
          </span>
        )}
      </Card>
      </Seccion>

      <Seccion de="cuerpo" titulo="Cuántos kg mueves">
      <Card className="flex flex-col gap-2 p-3.5">
        {kgActual ? (
          <>
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-muted">Últimos 7 días</span>
              <span className="text-lg font-bold text-accent-soft">{formatoKg(tonelajeSemanal(estado))}</span>
            </div>
            <div className="flex flex-col">
              {catalogo.skills
                .filter((s) => estado.marcas[s.id])
                .map((s) => {
                  const n = estado.marcas[s.id].nivel
                  const c = cargaNivel(estado, s.id, n)
                  if (!c) return null
                  return (
                    <div key={s.id} className="flex items-center justify-between gap-2 border-t border-card-2 py-2 text-sm">
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate">{s.progresiones[n]}</span>
                        <span className="text-xs text-muted">
                          {s.nombre.replace(/\s*\(.*\)/, '')} · {Math.round(c.fraccion * 100)} % de tu peso
                          {c.palanca ? ` · palanca ≈ ${c.palanca.equivKg} kg` : ''}
                        </span>
                      </span>
                      <span className="shrink-0 text-right font-semibold">
                        {c.kg} kg<span className="block text-[11px] font-normal text-muted">{c.verbo === 'mueves' ? 'por rep' : 'sostenidos'}</span>
                      </span>
                    </div>
                  )
                })}
            </div>
            <span className="text-[11px] text-muted">
              Estimación: peso × fracción del cuerpo que cargas en cada ejercicio (estudios de flexiones de Ebben et al. 2011 y tablas de segmentos corporales). El tipo de cuerpo
              ajusta cuánto pesan tus piernas y la masa magra; la altura, la palanca de levers, plancha y bandera.
            </span>
          </>
        ) : (
          <span className="text-xs text-muted">Guarda tu peso corporal para ver cuántos kg mueves en cada ejercicio (una flexión ≈ 64 % de tu peso, una dominada ≈ 95 %).</span>
        )}
      </Card>
      </Seccion>

      <Seccion de="cuerpo" titulo="Peso corporal y fuerza relativa">
      <Card className="flex flex-col gap-3 p-3.5">
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const kg = Number(peso.replace(',', '.'))
            if (kg > 20 && kg < 300) registrarPeso(kg)
          }}
        >
          <label className="flex flex-1 items-center gap-2 rounded-xl bg-card-2 px-3">
            <span className="sr-only">Peso en kg</span>
            <input
              type="text"
              inputMode="decimal"
              value={peso}
              onChange={(e) => setPeso(e.target.value)}
              placeholder="Tu peso"
              className="h-11 w-full bg-transparent text-[15px] text-fg outline-none"
            />
            <span className="text-sm text-muted">kg</span>
          </label>
          <button className="h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink">Guardar hoy</button>
        </form>
        {pesos.length > 1 && (
          <span className="text-xs text-muted">
            {pesos.length} registros · {pesos[0].kg} kg → {pesos[pesos.length - 1].kg} kg ({(pesos[pesos.length - 1].kg - pesos[0].kg > 0 ? '+' : '') + (pesos[pesos.length - 1].kg - pesos[0].kg).toFixed(1)} kg)
          </span>
        )}
        {fr.length > 0 ? (
          <div className="flex flex-col">
            {fr.map((f) => (
              <div key={f.skillId} className="flex items-center justify-between border-t border-card-2 py-2 text-sm">
                <span className="flex flex-col">
                  <span>{f.nombre}</span>
                  <span className="text-xs text-muted">1RM est. {f.rm} kg · {f.base}</span>
                </span>
                <span className="text-base font-bold text-accent-soft">×{f.relativa.toFixed(2)}</span>
              </div>
            ))}
          </div>
        ) : (
          <span className="text-xs text-muted">Guarda tu peso y registra dominadas o fondos (con o sin lastre) para ver tu fuerza relativa.</span>
        )}
        <span className="text-[11px] text-muted">Fuerza relativa = 1RM estimado (peso + lastre, fórmula de Epley) / tu peso.</span>
      </Card>
      </Seccion>

      <Seccion de="avisos" titulo="Recordatorio de entreno">
      <Card className="flex flex-col gap-3 p-3.5">
        <div className="grid grid-cols-7 gap-1">
          {['D', 'L', 'M', 'X', 'J', 'V', 'S'].map((d, i) => (
            <button
              key={d}
              onClick={() => toggleDia(i)}
              aria-pressed={dias.includes(i)}
              aria-label={['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][i]}
              className={`h-10 rounded-lg text-sm font-semibold ${dias.includes(i) ? 'bg-accent text-accent-ink' : 'bg-card-2 text-muted'}`}
            >
              {d}
            </button>
          ))}
        </div>
        <label className="flex items-center justify-between text-sm">
          <span className="text-muted">Hora</span>
          <input type="time" value={hora} onChange={(e) => setHora(e.target.value)} className="h-10 rounded-lg bg-card-2 px-3 text-fg outline-none" />
        </label>
        <button onClick={descargarIcs} disabled={dias.length === 0} className="h-11 rounded-xl bg-accent text-sm font-semibold text-accent-ink disabled:opacity-40">
          Añadir al calendario del móvil
        </button>
        <span className="text-xs text-muted">Crea un evento semanal con aviso en tu calendario (iPhone, Android o Google Calendar), que te recuerda entrenar aunque la app esté cerrada.</span>
      </Card>
      </Seccion>

      <Seccion de="aspecto" titulo="Nombres de los ejercicios">
      <Card className="flex flex-col gap-3 p-3.5">
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ['calistenia', 'Calistenia', 'Flexiones, dominadas, fondos'],
              ['crossfit', 'CrossFit', 'Push-ups, pull-ups, dips'],
            ] as const
          ).map(([id, nombre, ej]) => {
            const on = (estado.estilo ?? 'calistenia') === id
            return (
              <button
                key={id}
                onClick={() => guardarEstilo(id)}
                aria-pressed={on}
                className={`flex flex-col gap-0.5 rounded-xl px-3 py-2.5 text-left ${on ? 'bg-accent text-accent-ink' : 'bg-card-2'}`}
              >
                <span className="text-sm font-semibold">{nombre}</span>
                <span className={`text-xs ${on ? '' : 'text-muted'}`}>{ej}</span>
              </button>
            )
          })}
        </div>
        <span className="text-xs text-muted">Cambia cómo se llaman las skills y sus progresiones en toda la app. Tus registros no cambian.</span>
      </Card>
      </Seccion>

      <Seccion de="aspecto" titulo="Color de la app">
      <Card className="flex flex-col gap-3 p-3.5">
        <div className="grid grid-cols-7 gap-2">
          {TEMAS.map((t) => (
            <button
              key={t.id}
              onClick={() => guardarTema(t.id)}
              aria-pressed={tema.id === t.id}
              aria-label={`Tema ${t.nombre}`}
              title={t.nombre}
              className={`flex aspect-square items-center justify-center rounded-full ${tema.id === t.id ? 'ring-2 ring-fg ring-offset-2 ring-offset-card' : ''}`}
              style={{ background: t.fondos ? `radial-gradient(circle at 35% 30%, ${t.suave}, ${t.acento} 55%, #000 120%)` : t.acento }}
            />
          ))}
        </div>
        <span className="text-xs text-muted">
          <b className="text-fg">{tema.nombre}</b>
          {tema.fondos ? ': dorado sobre negro puro, como los badges.' : '. Se guarda en tu perfil y se sincroniza entre dispositivos.'}
        </span>
      </Card>
      </Seccion>

      <Seccion de="salud" titulo="Salud y otras apps">
      <Card className="flex flex-col gap-3 p-3.5">
        {ses[0] ? (
          <div className="flex items-center justify-between text-sm">
            <span className="flex flex-col">
              <span>Última sesión · {new Date(ses[0].dia + 'T12:00').toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
              <span className="text-xs text-muted">
                {ses[0].minutos} min · {ses[0].series} series
              </span>
            </span>
            <a href={urlAtajo(ses[0])} className="flex h-9 items-center rounded-full bg-accent px-3.5 text-[13px] font-semibold text-accent-ink">
              Enviar a Salud
            </a>
          </div>
        ) : (
          <span className="text-xs text-muted">Cuando registres series aparecerán aquí tus sesiones.</span>
        )}
        <div className="flex gap-2">
          <button
            disabled={!ses.length}
            onClick={() => descargarArchivo('sesiones-calistenia.tcx', tcx(ses), 'application/vnd.garmin.tcx+xml')}
            className="h-10 flex-1 rounded-xl bg-card-2 text-[13px] font-semibold disabled:opacity-40"
          >
            Descargar TCX
          </button>
          <button
            disabled={!ses.length}
            onClick={() => descargarArchivo('sesiones-calistenia.csv', csv(ses), 'text/csv')}
            className="h-10 flex-1 rounded-xl bg-card-2 text-[13px] font-semibold disabled:opacity-40"
          >
            Descargar CSV
          </button>
        </div>
        <button onClick={() => setAyudaSalud((x) => !x)} className="self-start text-xs text-accent" aria-expanded={ayudaSalud}>
          {ayudaSalud ? 'Ocultar cómo funciona' : 'Cómo funciona con Apple Salud y Android'}
        </button>
        {ayudaSalud && (
          <div className="anim-fade flex flex-col gap-2 text-xs leading-relaxed text-muted">
            <span>
              Una web (PWA) no puede escribir directamente en Apple Salud ni en Health Connect: esas APIs solo existen para apps nativas. Por eso usamos atajos y archivos.
            </span>
            <span>
              <b className="text-fg">iPhone (una vez):</b> app Atajos › + › añade la acción <i>Registrar entreno</i> (Log Workout) de Salud › tipo <i>Entrenamiento de fuerza funcional</i>, duración = <i>Entrada del atajo</i> en minutos › llama al atajo <b className="text-fg">“{NOMBRE_ATAJO}”</b>. Desde entonces, “Enviar a Salud” lo abre con la duración de la sesión.
            </span>
            <span>
              <b className="text-fg">Android:</b> Google Fit dejó de aceptar apps nuevas y Health Connect no tiene API web. Lo más práctico: sube el TCX a Strava (web › Subir actividad › Archivo); si tienes Strava conectado a Health Connect, pasa de ahí.
            </span>
            <span>El CSV sirve para tu propia hoja de cálculo. La duración se estima desde el primer al último registro del día.</span>
          </div>
        )}
      </Card>
      </Seccion>

      <Seccion de="avisos" titulo="Notificaciones (prueba)">
      <Card className="flex flex-col gap-2.5 p-3.5">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted">Permiso</span>
          <span className={`font-semibold ${permiso === 'granted' ? 'text-accent-soft' : permiso === 'denied' ? 'text-red-300' : ''}`}>
            {{ granted: 'Concedido', denied: 'Bloqueado', default: 'Sin pedir', 'no-soportado': 'No soportado', 'instalar-ios': 'Instala la app' }[permiso]}
          </span>
        </div>
        {permiso === 'default' && (
          <button onClick={() => pedirPermiso().then(setPermiso)} className="h-11 rounded-xl bg-card-2 text-sm font-semibold">
            Pedir permiso
          </button>
        )}
        <button
          onClick={probarNoti}
          disabled={permiso === 'denied' || permiso === 'no-soportado' || permiso === 'instalar-ios' || (!!notiHasta && notiHasta > ahoraMs)}
          className="h-11 rounded-xl bg-accent text-sm font-semibold text-accent-ink disabled:opacity-40"
        >
          {notiHasta && notiHasta > ahoraMs ? `Llega en ${Math.ceil((notiHasta - ahoraMs) / 1000)} s…` : 'Enviarme una notificación en 1 minuto'}
        </button>
        <span className="text-xs text-muted">
          {permiso === 'denied'
            ? 'Las bloqueaste: actívalas en los ajustes del navegador o del móvil (Ajustes › Notificaciones › SkillTracker) y vuelve a probar.'
            : permiso === 'instalar-ios'
              ? 'En iPhone las notificaciones solo funcionan con la app instalada: Compartir › Añadir a pantalla de inicio, y ábrela desde ahí (iOS 16.4 o superior).'
              : permiso === 'no-soportado'
                ? 'Este navegador no soporta notificaciones.'
                : 'Pide permiso si hace falta y programa un aviso. Puedes salir de la app o bloquear el móvil: si llega, el móvil muestra notificaciones de la app.'}
        </span>
      </Card>
      </Seccion>

      <Seccion de="app" titulo="Sin conexión">
      <Card className="flex items-center gap-3 p-3.5">
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${offline ? 'bg-accent' : 'bg-chip'}`} />
        <span className="flex flex-1 flex-col text-sm">
          <span>{offline === null ? 'Comprobando…' : offline ? 'Detector de cámara guardado en el móvil' : 'Detector de cámara descargándose'}</span>
          <span className="text-xs text-muted">
            {offline
              ? 'El contador de reps y el cronómetro con cámara funcionan sin conexión, por ejemplo en el gimnasio.'
              : 'Se guarda solo (≈ 21 MB) la primera vez que abres la app con conexión. Los vídeos de referencia siguen necesitando internet.'}
          </span>
        </span>
      </Card>
      </Seccion>

      <Seccion de="app" titulo="Accesos rápidos">
      <Card className="flex flex-col gap-1.5 p-3.5 text-[13px] text-muted">
        <span>
          Con la app instalada en la pantalla de inicio, <b className="text-fg">mantén pulsado el icono</b> para ir directo a <b className="text-fg">Registrar serie</b>,{' '}
          <b className="text-fg">Cronómetro manos libres</b> o <b className="text-fg">Rutina de hoy</b>. Puedes arrastrar un atajo a la pantalla de inicio (Android).
        </span>
        <span>En iPhone: Atajos › nuevo atajo › "Abrir URL" con {window.location.origin + window.location.pathname}?accion=registrar y añádelo a inicio.</span>
      </Card>
      </Seccion>

      <Seccion de="datos" titulo="Datos">
      <Card className="flex flex-col">
        <button onClick={descargar} className="border-b border-card-2 px-3.5 py-3 text-left text-sm">
          Exportar copia (JSON)
        </button>
        <label className="cursor-pointer border-b border-card-2 px-3.5 py-3 text-sm">
          Importar copia
          <input type="file" accept="application/json" className="hidden" onChange={(e) => subir(e.target.files?.[0])} />
        </label>
        <button onClick={nav.onboarding} className="border-b border-card-2 px-3.5 py-3 text-left text-sm">
          Repetir el test inicial
        </button>
        <button
          onClick={() => confirm('Esto borra tus marcas y vuelve al perfil inicial. ¿Seguro?') && reiniciar()}
          className="px-3.5 py-3 text-left text-sm text-red-400"
        >
          Volver al perfil inicial
        </button>
      </Card>
      </Seccion>
      {msg && <p className="m-0 lg:col-span-full text-sm text-accent-soft">{msg}</p>}

      <Seccion de="app" titulo="Fuentes">
      <p className="m-0 text-xs leading-relaxed text-muted">
        Progresiones basadas en guías públicas de r/bodyweightfitness. Nombres de músculos según free-exercise-db (Unlicense). El % de cada músculo suma
        el nivel alcanzado en cada skill que lo trabaja: principal pesa 1, secundario 0,5.
      </p>
      </Seccion>
      </div>
      </div>
      </ParteActiva>
    </Screen>
  )
}
