import { useEffect, useMemo, useState } from 'react'
import Body from './Body'
import Ring from './Ring'
import { IconCheck } from './Icons'
import { Card, SectionTitle } from './ui'
import { getSkill } from '../lib/catalogo'
import { porcentajePorGrupo, porcentajeTotal } from '../lib/progreso'
import { diaDe } from '../lib/store'
import { estadoEn, lineaDeSkills, primeraFecha, type Desbloqueo } from '../lib/tiempo'
import type { Estado } from '../lib/types'

const DIA = 86400000

export default function Tiempo({ estado, onAbrir, inicial = 30 }: { estado: Estado; onAbrir: (id: string) => void; /** desbloqueos que se ven de entrada */ inicial?: number }) {
  if (!primeraFecha(estado)) return <p className="text-sm text-muted">Todavía no hay nada que mostrar. Registra tu primera marca con +.</p>
  return (
    <>
      <CuerpoEnElTiempo estado={estado} />
      <Linea estado={estado} onAbrir={onAbrir} inicial={inicial} />
    </>
  )
}

/** Slider que muestra cómo se fue pintando el diagrama. */
function CuerpoEnElTiempo({ estado }: { estado: Estado }) {
  const desde = useMemo(() => {
    const d = new Date(primeraFecha(estado)!)
    d.setHours(12, 0, 0, 0)
    return d
  }, [estado])
  const hoy = new Date()
  hoy.setHours(12, 0, 0, 0)
  const total = Math.max(0, Math.round((hoy.getTime() - desde.getTime()) / DIA))
  const [n, setN] = useState(total)
  const [play, setPlay] = useState(false)
  const pos = Math.min(n, total)
  const fecha = new Date(desde)
  fecha.setDate(fecha.getDate() + pos)
  const dia = diaDe(fecha)
  const e = useMemo(() => estadoEn(estado, dia), [estado, dia])
  const pct = useMemo(() => porcentajePorGrupo(e), [e])

  useEffect(() => {
    if (!play) return
    // el recorrido completo dura unos 5 segundos
    const paso = Math.max(1, Math.round(total / 60))
    const t = setInterval(() => setN((x) => Math.min(total, x + paso)), Math.max(80, 5000 / Math.max(1, total)))
    return () => clearInterval(t)
  }, [play, total])
  useEffect(() => {
    if (play && n >= total) setPlay(false)
  }, [play, n, total])

  return (
    <>
      <SectionTitle>Cuerpo en el tiempo</SectionTitle>
      <Card className="flex flex-col gap-3 rounded-[20px] p-3.5">
        <div className="flex items-center gap-2">
          <Body pct={pct} width={170} />
          <div className="flex flex-1 flex-col items-center gap-2.5">
            <Ring pct={porcentajeTotal(e)} />
            <span className="text-center text-[13px] font-semibold">{fecha.toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          </div>
        </div>
        {total > 0 ? (
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (!play && pos >= total) setN(0)
                setPlay(!play)
              }}
              className="h-10 w-20 shrink-0 rounded-full bg-card-2 text-[13px] font-semibold"
            >
              {play ? 'Pausa' : 'Ver'}
            </button>
            <input
              type="range"
              min={0}
              max={total}
              value={pos}
              onChange={(ev) => {
                setPlay(false)
                setN(Number(ev.target.value))
              }}
              aria-label="Fecha del diagrama"
              aria-valuetext={fecha.toLocaleDateString('es')}
              className="h-10 min-w-0 flex-1 [accent-color:var(--color-accent)]"
            />
          </div>
        ) : (
          <span className="text-xs text-muted">Empezaste hoy. Desde mañana podrás mover la fecha.</span>
        )}
      </Card>
    </>
  )
}

function Linea({ estado, onAbrir, inicial }: { estado: Estado; onAbrir: (id: string) => void; inicial: number }) {
  const { inicio, eventos } = useMemo(() => lineaDeSkills(estado), [estado])
  const [limite, setLimite] = useState(inicial)
  const meses = new Map<string, Desbloqueo[]>()
  for (const d of eventos.slice(0, limite)) {
    const m = new Date(d.fecha).toLocaleDateString('es', { month: 'long', year: 'numeric' })
    meses.set(m, [...(meses.get(m) ?? []), d])
  }
  return (
    <>
      <SectionTitle derecha={<span className="text-sm text-muted">{eventos.length}</span>}>Skills desbloqueadas</SectionTitle>
      {eventos.length === 0 && <p className="m-0 text-[13px] text-muted">Lo próximo que desbloquees aparecerá aquí con su fecha.</p>}
      {[...meses.entries()].map(([mes, ds]) => (
        <div key={mes} className="flex flex-col gap-1.5">
          <span className="px-1 text-xs font-semibold text-muted uppercase">{mes}</span>
          <Card className="flex flex-col py-1">
            {ds.map((d) => (
              <Fila key={d.skillId + d.nivel} d={d} onAbrir={onAbrir} />
            ))}
          </Card>
        </div>
      ))}
      {eventos.length > limite && (
        <button onClick={() => setLimite(limite + 50)} className="h-11 rounded-2xl bg-card-2 text-sm font-semibold">
          Ver anteriores
        </button>
      )}
      {inicio && (
        <details className="rounded-2xl bg-card px-3.5 py-3">
          <summary className="cursor-pointer text-sm">
            Punto de partida · {new Date(inicio.fecha).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })}
            <span className="text-muted"> · {inicio.desbloqueos.length} progresiones</span>
          </summary>
          <span className="mt-2 block text-[13px] leading-relaxed text-muted">{inicio.desbloqueos.map((d) => getSkill(d.skillId)!.progresiones[d.nivel]).join(', ')}</span>
        </details>
      )}
    </>
  )
}

function Fila({ d, onAbrir }: { d: Desbloqueo; onAbrir: (id: string) => void }) {
  const s = getSkill(d.skillId)!
  return (
    <button onClick={() => onAbrir(d.skillId)} className="flex items-center gap-3 px-3.5 py-2 text-left">
      <span className="w-12 shrink-0 text-xs text-muted tabular-nums">{new Date(d.fecha).toLocaleDateString('es', { day: 'numeric', month: 'short' })}</span>
      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${d.completa ? 'bg-accent text-accent-ink' : 'bg-card-2 text-accent-soft'}`}>
        <IconCheck width={11} height={11} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm">{s.progresiones[d.nivel]}</span>
        <span className="text-xs text-muted">{s.nombre}</span>
      </span>
      {d.completa && <span className="text-[11px] font-bold text-accent-soft">COMPLETA</span>}
    </button>
  )
}
