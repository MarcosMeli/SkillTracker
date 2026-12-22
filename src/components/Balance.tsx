import { useMemo } from 'react'
import { getSkill } from '../lib/catalogo'
import { balance, DIAS_BALANCE, PATRONES, type Balance } from '../lib/balance'
import type { Estado } from '../lib/types'
import { Card } from './ui'

function Avisos({ b, onAbrir }: { b: Balance; onAbrir: (id: string) => void }) {
  return b.avisos.map((a) => {
    const s = a.skillId ? getSkill(a.skillId) : undefined
    return (
      <div key={a.patron} className="flex items-center justify-between gap-2 text-[13px]">
        <span>{a.texto}.</span>
        {s && (
          <button onClick={() => onAbrir(s.id)} className="min-h-9 shrink-0 text-accent">
            Ver {s.nombre.replace(/\s*\(.*\)/, '')}
          </button>
        )}
      </div>
    )
  })
}

/** Reparto de series entre empuje, tirón y piernas, con aviso si se descuida uno. */
export function TarjetaBalance({ estado, onAbrir }: { estado: Estado; onAbrir: (id: string) => void }) {
  const b = useMemo(() => balance(estado), [estado])
  const max = Math.max(1, ...Object.values(b.series))
  return (
    <Card className="flex flex-col gap-2.5 p-3.5">
      <div className="flex items-baseline justify-between">
        <span className="text-[15px] font-semibold">Balance</span>
        <span className="text-xs text-muted">últimos {DIAS_BALANCE} días</span>
      </div>
      {PATRONES.map((p) => {
        const flojo = b.avisos.some((a) => a.patron === p.id)
        return (
          <div key={p.id} className="flex items-center gap-2.5 text-[13px]">
            <span className="w-14">{p.nombre}</span>
            <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-track">
              <div className={`h-full rounded-full ${flojo ? 'bg-red-400' : 'bg-accent'}`} style={{ width: `${(100 * b.series[p.id]) / max}%` }} />
            </div>
            <span className="shrink-0 basis-[104px] text-right whitespace-nowrap text-muted tabular-nums">
              <b className="text-fg">{b.series[p.id]}</b> {b.series[p.id] === 1 ? 'serie' : 'series'} · {b.pct[p.id]}%
            </span>
          </div>
        )
      })}
      {b.total < 6 ? (
        <span className="text-xs text-muted">Con 6 series o más te digo si estás descuidando algo.</span>
      ) : b.avisos.length ? (
        <Avisos b={b} onAbrir={onAbrir} />
      ) : (
        <span className="text-xs text-muted">Bien repartido.</span>
      )}
    </Card>
  )
}

/** Aviso corto en la rutina de hoy, solo si hay algo descuidado. */
export function AvisoBalance({ estado, onAbrir }: { estado: Estado; onAbrir: (id: string) => void }) {
  const b = useMemo(() => balance(estado), [estado])
  if (!b.avisos.length) return null
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-red-400/30 bg-red-400/10 px-3.5 py-3">
      <span className="text-xs font-semibold text-red-300">BALANCE DESCUIDADO</span>
      <Avisos b={b} onAbrir={onAbrir} />
    </div>
  )
}
