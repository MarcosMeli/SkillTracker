import { useState } from 'react'
import { Card, Header, Screen, SectionTitle } from '../components/ui'
import { exportar, guardarRecordatorio, importar, pesoActual, registrarPeso, reiniciar, useEstado } from '../lib/store'
import { fuerzaRelativa } from '../lib/fuerza'
import { icsRecordatorio } from '../lib/ics'
import { cerrarSesion, enviarMagicLink, useSync } from '../lib/sync'

export default function Perfil() {
  const sync = useSync()
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const estado = useEstado()
  const [dias, setDias] = useState<number[]>(estado.recordatorio?.dias ?? [1, 3, 5])
  const [hora, setHora] = useState(estado.recordatorio?.hora ?? '19:00')
  const [peso, setPeso] = useState(String(pesoActual(estado) ?? ''))
  const fr = fuerzaRelativa(estado)
  const pesos = estado.pesos ?? []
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

      <SectionTitle>Sincronización</SectionTitle>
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

      <SectionTitle>Peso corporal y fuerza relativa</SectionTitle>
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

      <SectionTitle>Recordatorio de entreno</SectionTitle>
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

      <SectionTitle>Accesos rápidos</SectionTitle>
      <Card className="flex flex-col gap-1.5 p-3.5 text-[13px] text-muted">
        <span>
          Con la app instalada en la pantalla de inicio, <b className="text-fg">mantén pulsado el icono</b> para ir directo a <b className="text-fg">Registrar serie</b>,{' '}
          <b className="text-fg">Cronómetro manos libres</b> o <b className="text-fg">Rutina de hoy</b>. Puedes arrastrar un atajo a la pantalla de inicio (Android).
        </span>
        <span>En iPhone: Atajos › nuevo atajo › "Abrir URL" con {window.location.origin + window.location.pathname}?accion=registrar y añádelo a inicio.</span>
      </Card>

      <SectionTitle>Datos</SectionTitle>
      <Card className="flex flex-col">
        <button onClick={descargar} className="border-b border-card-2 px-3.5 py-3 text-left text-sm">
          Exportar copia (JSON)
        </button>
        <label className="cursor-pointer border-b border-card-2 px-3.5 py-3 text-sm">
          Importar copia
          <input type="file" accept="application/json" className="hidden" onChange={(e) => subir(e.target.files?.[0])} />
        </label>
        <button
          onClick={() => confirm('Esto borra tus marcas y vuelve al perfil inicial. ¿Seguro?') && reiniciar()}
          className="px-3.5 py-3 text-left text-sm text-red-400"
        >
          Volver al perfil inicial
        </button>
      </Card>
      {msg && <p className="m-0 text-sm text-accent-soft">{msg}</p>}

      <SectionTitle>Fuentes</SectionTitle>
      <p className="m-0 text-xs leading-relaxed text-muted">
        Progresiones basadas en guías públicas de r/bodyweightfitness. Nombres de músculos según free-exercise-db (Unlicense). El % de cada músculo suma
        el nivel alcanzado en cada skill que lo trabaja: principal pesa 1, secundario 0,5.
      </p>
    </Screen>
  )
}
