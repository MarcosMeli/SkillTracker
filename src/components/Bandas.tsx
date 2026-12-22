import { useMemo } from 'react'
import { BANDAS, bandaPorId, evolucionBanda, sugerirBanda } from '../lib/bandas'
import type { Estado } from '../lib/types'
import { Card, SectionTitle } from './ui'

/** Selector de banda al registrar (0 = sin banda). */
export function SelectorBanda({ valor, onChange }: { valor: number; onChange: (v: number) => void }) {
  return (
    <label className="flex items-center justify-between rounded-xl bg-card-2 px-3 py-1.5">
      <span className="text-sm text-muted">Banda elástica</span>
      <select value={valor} onChange={(e) => onChange(Number(e.target.value))} className="h-9 rounded-lg bg-card px-2 text-sm font-semibold text-fg outline-none focus:ring-2 focus:ring-accent">
        <option value={0}>Sin banda</option>
        {BANDAS.map((b) => (
          <option key={b.id} value={b.id}>
            {b.nombre} (≈{b.kg} kg)
          </option>
        ))}
      </select>
    </label>
  )
}

/** Cómo baja la asistencia hasta hacerlo sin banda. */
export function BandasSkill({ estado, skillId }: { estado: Estado; skillId: string }) {
  const puntos = useMemo(() => evolucionBanda(estado, skillId).slice(-12), [estado, skillId])
  const sug = useMemo(() => sugerirBanda(estado, skillId), [estado, skillId])
  if (!puntos.length) return null
  const ult = puntos[puntos.length - 1]
  const sin = ult.kg === 0
  const f = (x: string) => new Date(x).toLocaleDateString('es', { day: 'numeric', month: 'short' })
  const max = Math.max(...puntos.map((p) => p.kg))
  return (
    <>
      <SectionTitle derecha={<span className="text-sm text-muted">{sin ? 'Sin banda' : `Banda ${bandaPorId(ult.banda)?.nombre.toLowerCase()}`}</span>}>Asistencia con banda</SectionTitle>
      <Card className="flex flex-col gap-2.5 p-3.5">
        <div className="flex h-24 items-end gap-1.5" role="img" aria-label={`Asistencia: de ${puntos[0].kg} kg a ${ult.kg} kg`}>
          {puntos.map((p) => (
            <div key={p.fecha} className="flex h-full max-w-10 flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[10px] text-muted tabular-nums">{p.kg || 'sin'}</span>
              <div className={`w-full rounded-t-md ${p.kg ? 'bg-accent' : 'bg-accent-soft'}`} style={{ height: p.kg ? `${(75 * p.kg) / max}%` : 3 }} />
            </div>
          ))}
        </div>
        <div className="flex justify-between text-[11px] text-muted">
          <span>{f(puntos[0].fecha)}</span>
          {puntos.length > 1 && <span>{f(ult.fecha)}</span>}
        </div>
        <span className={`text-[13px] ${sug?.listo || sin ? 'font-semibold text-accent-soft' : 'text-muted'}`}>{sin ? '¡Ya lo haces sin banda!' : sug?.texto}</span>
        <span className="text-[11px] text-muted">Kg de ayuda aproximados: cambian según la marca y cuánto se estire la banda.</span>
      </Card>
    </>
  )
}
