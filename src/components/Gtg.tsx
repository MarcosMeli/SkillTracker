import { useEffect, useState } from 'react'
import Sheet from './Sheet'
import { catalogo, getSkill, metricaNivel, unidad } from '../lib/catalogo'
import { gtgSugerido, horariosGtg, icsGtg, msHasta, proximaGtg, seriesGtgHoy, valorGtg } from '../lib/gtg'
import { pedirPermiso, permisoNotificaciones } from '../lib/notificaciones'
import { guardarGtg, registrar } from '../lib/store'
import type { ConfigGtg, Estado } from '../lib/types'

/** Tarjeta del modo minimalista (greasing the groove) en la rutina de hoy. */
export function TarjetaGtg({ estado, onAbrir }: { estado: Estado; onAbrir: (skillId: string) => void }) {
  const [config, setConfig] = useState(false)
  const c = estado.gtg
  const s = c ? getSkill(c.skillId) : undefined
  const [valor, setValor] = useState(() => (c ? valorGtg(estado, c.skillId, c.nivel) : 0))
  useEffect(() => {
    if (c) setValor(valorGtg(estado, c.skillId, c.nivel))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c?.skillId, c?.nivel])

  if (!c?.activo || !s) {
    return (
      <>
        <button onClick={() => setConfig(true)} className="flex flex-col gap-0.5 rounded-2xl bg-card px-3.5 py-3 text-left">
          <span className="text-xs font-semibold text-accent-soft">MODO MINIMALISTA · GREASING THE GROOVE</span>
          <span className="text-sm">Pocas series fáciles de una skill repartidas por el día, con avisos. ~7 min en total.</span>
          <span className="text-xs text-accent">Activar</span>
        </button>
        {config && <ConfigGtgSheet estado={estado} onClose={() => setConfig(false)} />}
      </>
    )
  }

  const hechas = seriesGtgHoy(estado)
  const prox = proximaGtg(c, hechas)
  const u = unidad({ metrica: metricaNivel(s, c.nivel) }, valor)
  const paso = metricaNivel(s, c.nivel) === 'segundos' ? 5 : 1
  return (
    <div className="flex flex-col gap-2.5 rounded-2xl bg-goal px-3.5 py-3">
      <div className="flex items-start gap-2">
        <button onClick={() => onAbrir(s.id)} className="flex flex-1 flex-col text-left">
          <span className="text-xs font-semibold text-accent-soft">
            GREASING THE GROOVE · {Math.min(hechas, c.series)}/{c.series} HOY
          </span>
          <span className="text-[15px] font-semibold">{s.progresiones[c.nivel]}</span>
          <span className="text-xs text-muted">
            {hechas >= c.series ? '¡Hecho por hoy! Mañana más.' : prox ? `Próxima a las ${prox}` : 'Quedan series: hazlas cuando puedas, con 1 h entre medias.'}
          </span>
        </button>
        <button onClick={() => setConfig(true)} className="h-8 rounded-full bg-card-2 px-3 text-xs">
          Ajustes
        </button>
      </div>
      <div className="flex items-center gap-1.5">
        {Array.from({ length: c.series }, (_, i) => (
          <span key={i} className={`h-2 flex-1 rounded-full ${i < hechas ? 'bg-accent' : 'bg-track'}`} />
        ))}
      </div>
      <div className="flex items-center gap-2">
        <button aria-label="Menos" onClick={() => setValor((v) => Math.max(paso, v - paso))} className="h-10 w-10 rounded-lg bg-card-2 text-lg">
          −
        </button>
        <span className="w-16 text-center text-sm font-semibold">
          {valor} {u}
        </span>
        <button aria-label="Más" onClick={() => setValor((v) => v + paso)} className="h-10 w-10 rounded-lg bg-card-2 text-lg">
          +
        </button>
        <button onClick={() => registrar(s.id, c.nivel, valor, { gtg: true })} className="h-10 flex-1 rounded-xl bg-accent text-sm font-semibold text-accent-ink">
          Serie hecha
        </button>
      </div>
      <span className="text-[11px] text-muted">Mitad de tu máximo, técnica perfecta y nunca al fallo.</span>
      {config && <ConfigGtgSheet estado={estado} onClose={() => setConfig(false)} />}
    </div>
  )
}

function ConfigGtgSheet({ estado, onClose }: { estado: Estado; onClose: () => void }) {
  const [c, setC] = useState<Omit<ConfigGtg, 'fecha'>>(() => (estado.gtg ? { ...estado.gtg, activo: true } : gtgSugerido(estado)))
  const s = getSkill(c.skillId)!
  const [permiso, setPermiso] = useState(permisoNotificaciones())
  const guardar = async () => {
    guardarGtg(c)
    if (permiso === 'default') setPermiso(await pedirPermiso())
    onClose()
  }
  const calendario = () => {
    const url = window.location.origin + window.location.pathname
    const blob = new Blob([icsGtg({ ...c, fecha: '' }, `Serie fácil: ${s.progresiones[c.nivel]}`, url)], { type: 'text/calendar' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'greasing-the-groove.ics'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }
  const valor = valorGtg(estado, c.skillId, c.nivel)
  return (
    <Sheet titulo="Modo minimalista" onClose={onClose}>
      <p className="m-0 text-[13px] text-muted">
        Greasing the groove: en vez de una sesión larga, haces series sueltas y fáciles de una sola skill a lo largo del día (≈50 % de tu máximo, al menos 1 h entre series, nunca al fallo). Mejora la técnica y la fuerza sin cansarte, ideal para días con poco tiempo.
      </p>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-muted uppercase">Skill</span>
        <select
          value={c.skillId}
          onChange={(e) => setC({ ...c, skillId: e.target.value, nivel: Math.max(0, estado.marcas[e.target.value]?.nivel ?? 0) })}
          className="h-11 rounded-xl bg-card-2 px-3 text-[15px]"
        >
          {catalogo.skills.map((x) => (
            <option key={x.id} value={x.id}>
              {x.nombre}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-muted uppercase">Progresión</span>
        <select value={c.nivel} onChange={(e) => setC({ ...c, nivel: Number(e.target.value) })} className="h-11 rounded-xl bg-card-2 px-3 text-[15px]">
          {s.progresiones.map((p, i) => (
            <option key={p} value={i}>
              {p}
            </option>
          ))}
        </select>
        <span className="text-xs text-muted">
          Cada serie: {valor} {unidad({ metrica: metricaNivel(s, c.nivel) }, valor)} (la mitad de tu mejor marca).
        </span>
      </label>
      <div className="flex items-center gap-3">
        <span className="flex-1 text-sm">Series al día</span>
        <button aria-label="Menos series" onClick={() => setC({ ...c, series: Math.max(2, c.series - 1) })} className="h-10 w-10 rounded-lg bg-card-2 text-lg">
          −
        </button>
        <span className="w-6 text-center font-semibold">{c.series}</span>
        <button aria-label="Más series" onClick={() => setC({ ...c, series: Math.min(12, c.series + 1) })} className="h-10 w-10 rounded-lg bg-card-2 text-lg">
          +
        </button>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="flex-1">Avisos entre</span>
        <input type="time" aria-label="Desde" value={c.desde} onChange={(e) => setC({ ...c, desde: e.target.value })} className="h-10 rounded-lg bg-card-2 px-2" />
        <span>y</span>
        <input type="time" aria-label="Hasta" value={c.hasta} onChange={(e) => setC({ ...c, hasta: e.target.value })} className="h-10 rounded-lg bg-card-2 px-2" />
      </div>
      <span className="-mt-2 text-xs text-muted">Avisos a las {horariosGtg(c).join(', ')}.</span>
      <button onClick={guardar} className="h-12 rounded-2xl bg-accent text-[15px] font-semibold text-accent-ink">
        {estado.gtg?.activo ? 'Guardar' : 'Activar'}
      </button>
      <button onClick={calendario} className="h-11 rounded-xl bg-card-2 text-sm font-semibold">
        Añadir los avisos al calendario
      </button>
      <span className="-mt-2 text-xs text-muted">
        {permiso === 'granted'
          ? 'Con la app abierta o en segundo plano te avisa con una notificación. Para que te avise con la app cerrada, añade los avisos al calendario.'
          : 'El calendario del móvil es la forma fiable de que te avise aunque la app esté cerrada.'}
      </span>
      {estado.gtg?.activo && (
        <button
          onClick={() => {
            guardarGtg({ ...c, activo: false })
            onClose()
          }}
          className="mb-4 h-10 text-sm text-muted underline"
        >
          Desactivar el modo minimalista
        </button>
      )}
    </Sheet>
  )
}

/** Mientras la app está abierta (o en segundo plano), notifica a la hora de cada serie. */
export function useAvisosGtg(estado: Estado) {
  const c = estado.gtg
  const hechas = seriesGtgHoy(estado)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!c?.activo || permisoNotificaciones() !== 'granted') return
    const prox = proximaGtg(c, hechas)
    if (!prox) return
    const s = getSkill(c.skillId)
    const t = setTimeout(async () => {
      const reg = await navigator.serviceWorker.ready
      reg.showNotification('Serie fácil', {
        body: `${s?.progresiones[c.nivel] ?? ''}: ${valorGtg(estado, c.skillId, c.nivel)}. Lejos del fallo (${hechas + 1}/${c.series}).`,
        icon: 'icon-192.png',
        tag: 'gtg',
      })
      setTick((x) => x + 1) // programa el siguiente
    }, msHasta(prox))
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c?.activo, c?.skillId, c?.nivel, c?.series, c?.desde, c?.hasta, hechas, tick])
}
