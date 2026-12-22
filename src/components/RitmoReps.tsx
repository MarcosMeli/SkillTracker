import { analizarVelocidad } from '../lib/velocidad'

/** Velocidad de cada rep: barra más baja = más lenta. Marca dónde empieza la fatiga. */
export default function RitmoReps({ ds }: { ds: number[] }) {
  const a = analizarVelocidad(ds)
  if (!a) return null
  const s = (d: number) => (d / 10).toFixed(1).replace('.', ',')
  const max = Math.max(...a.relativa)
  return (
    <div className="flex w-full flex-col gap-2 rounded-2xl bg-card p-3.5">
      <span className="text-xs font-semibold text-muted">Velocidad por rep</span>
      <div className="flex h-20 items-end gap-1" role="img" aria-label={`Segundos por rep: ${ds.map(s).join(', ')}`}>
        {ds.map((d, i) => {
          const lenta = a.fatigaRep !== undefined && i + 1 >= a.fatigaRep
          return (
            <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-0.5">
              {ds.length <= 12 && <span className="text-[10px] text-muted tabular-nums">{s(d)}</span>}
              <div className={`w-full max-w-8 rounded-t-sm ${lenta ? 'bg-red-400' : 'bg-accent'}`} style={{ height: `${(65 * a.relativa[i]) / max}%` }} />
              {ds.length <= 20 && <span className="text-[10px] text-muted">{i + 1}</span>}
            </div>
          )
        })}
      </div>
      <span className="text-[13px]">
        {a.fatigaRep ? (
          <>
            La fatiga empieza en la <b>rep {a.fatigaRep}</b>: tardas un 20 % más que al principio.
          </>
        ) : (
          'Mantuviste la velocidad hasta el final.'
        )}
      </span>
      <span className="text-[11px] text-muted">Más alta = más rápida. Los números de arriba son segundos.</span>
    </div>
  )
}
