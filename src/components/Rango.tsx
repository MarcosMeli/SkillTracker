import { useMemo, useState } from 'react'
import Sheet from './Sheet'
import { Bar } from './Ring'
import { IconCheck, IconChevron } from './Icons'
import { diaDe } from '../lib/store'
import { RANGOS, rangoActual, XP, xpDelDia } from '../lib/xp'
import type { Estado } from '../lib/types'

/** Rango (Novato → Leyenda) con la XP y lo que falta para el siguiente. */
export default function TarjetaRango({ estado }: { estado: Estado }) {
  const r = useMemo(() => rangoActual(estado), [estado])
  const hoy = useMemo(() => xpDelDia(estado, diaDe(new Date())), [estado])
  const [abierto, setAbierto] = useState(false)
  const n = (x: number) => x.toLocaleString('es')
  return (
    <>
      <button onClick={() => setAbierto(true)} className="flex w-full flex-col gap-2 rounded-2xl bg-card px-3.5 py-3 text-left">
        <span className="flex w-full items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent text-[13px] font-bold text-accent-ink">{r.indice + 1}</span>
          <span className="flex-1 text-[15px] font-semibold">{r.nombre}</span>
          {hoy > 0 && <span className="text-xs font-semibold text-accent-soft">+{hoy} hoy</span>}
          <span className="text-sm text-muted">{n(r.xp)} XP</span>
          <IconChevron className="text-muted" />
        </span>
        <Bar pct={r.pct} className="w-full" />
        <span className="text-xs text-muted">{r.siguiente ? `Te faltan ${n(r.siguiente.xp - r.xp)} XP para ${r.siguiente.nombre}` : 'Rango máximo'}</span>
      </button>
      {abierto && (
        <Sheet titulo="Rangos" onClose={() => setAbierto(false)}>
          <div className="flex flex-col rounded-2xl bg-card-2">
            {RANGOS.map((x, i) => (
              <div key={x.nombre} className={`flex items-center gap-3 px-3.5 py-2.5 text-sm ${i > r.indice ? 'text-muted' : ''} ${i === r.indice ? 'font-semibold text-accent-soft' : ''}`}>
                <span className="flex w-5 justify-center">{i <= r.indice ? <IconCheck width={14} height={14} /> : i + 1}</span>
                <span className="flex-1">{x.nombre}</span>
                <span className="tabular-nums">{n(x.xp)} XP</span>
              </div>
            ))}
          </div>
          <p className="m-0 pb-4 text-[13px] leading-relaxed text-muted">
            Cada día de entreno da {XP.dia} XP más {XP.serie} por serie (hasta {XP.maxSeries} series). La movilidad guiada de 5 min o más da {XP.movilidad} XP, y cada progresión desbloqueada {XP.progresion} XP.
          </p>
        </Sheet>
      )}
    </>
  )
}
