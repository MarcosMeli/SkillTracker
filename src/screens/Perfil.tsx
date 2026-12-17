import { useState } from 'react'
import { Card, Header, Screen, SectionTitle } from '../components/ui'
import { exportar, importar, reiniciar } from '../lib/store'
import { cerrarSesion, enviarMagicLink, useSync } from '../lib/sync'

export default function Perfil() {
  const sync = useSync()
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState<string | null>(null)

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
