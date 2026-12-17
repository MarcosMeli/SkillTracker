import { useState } from 'react'
import Sheet from './Sheet'
import { getSkill } from '../lib/catalogo'
import { registrar } from '../lib/store'
import { TESTS } from '../lib/tests'

/** Test de nivel: registra tus máximos y recalcula el % automáticamente. */
export default function TestSheet({ onClose }: { onClose: () => void }) {
  const [vals, setVals] = useState<Record<string, string>>({})
  const [niveles, setNiveles] = useState<Record<string, number>>(Object.fromEntries(TESTS.map((t) => [t.id, t.nivel])))
  const hechos = TESTS.filter((t) => Number(vals[t.id]) > 0)

  const guardar = () => {
    for (const t of hechos) registrar(t.skillId, niveles[t.id], Number(vals[t.id]), { test: true })
    onClose()
  }

  return (
    <Sheet titulo="Test de nivel" onClose={onClose}>
      <p className="-mt-2 m-0 text-sm text-muted">
        Calienta bien y haz cada test una vez, a tope y con buena técnica. Deja en blanco los que no hagas. Al guardar se actualiza tu nivel y el % del cuerpo.
      </p>
      <div className="flex flex-col gap-2">
        {TESTS.map((t) => {
          const s = getSkill(t.skillId)!
          return (
            <div key={t.id} className="flex flex-col gap-2 rounded-2xl bg-card-2 p-3">
              <div className="flex items-center gap-3">
                <div className="flex flex-1 flex-col">
                  <span className="text-sm font-medium">{t.nombre}</span>
                  <span className="text-xs text-muted">{t.ayuda}</span>
                </div>
                <label className="flex items-baseline gap-1">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={vals[t.id] ?? ''}
                    onChange={(e) => setVals({ ...vals, [t.id]: e.target.value })}
                    aria-label={t.nombre}
                    placeholder="–"
                    className="h-11 w-16 rounded-xl bg-card text-center text-lg font-bold text-fg outline-none focus:ring-2 focus:ring-accent"
                  />
                  <span className="text-xs text-muted">{t.metrica === 'segundos' ? 's' : 'reps'}</span>
                </label>
              </div>
              <select
                value={niveles[t.id]}
                onChange={(e) => setNiveles({ ...niveles, [t.id]: Number(e.target.value) })}
                aria-label={`Progresión para ${t.nombre}`}
                className="h-9 rounded-lg bg-card px-2 text-xs text-muted outline-none"
              >
                {s.progresiones.map((p, i) => (
                  <option key={p} value={i}>
                    Hecho en: {p}
                  </option>
                ))}
              </select>
            </div>
          )
        })}
      </div>
      <button onClick={guardar} disabled={hechos.length === 0} className="mb-3 h-12 shrink-0 rounded-2xl bg-accent text-[15px] font-semibold text-accent-ink disabled:opacity-40">
        Guardar {hechos.length > 0 ? `${hechos.length} ${hechos.length === 1 ? 'resultado' : 'resultados'}` : ''}
      </button>
    </Sheet>
  )
}
