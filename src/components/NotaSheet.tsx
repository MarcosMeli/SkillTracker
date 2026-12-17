import { useState } from 'react'
import Sheet from './Sheet'
import { ZONAS } from '../lib/sesiones'
import { diaDe, guardarNota, useEstado } from '../lib/store'
import type { Zona } from '../lib/types'

export default function NotaSheet({ dia = diaDe(new Date()), onClose }: { dia?: string; onClose: () => void }) {
  const estado = useEstado()
  const prev = estado.notas?.[dia]
  const [rpe, setRpe] = useState<number | undefined>(prev?.rpe)
  const [molestias, setMolestias] = useState<Zona[]>(prev?.molestias ?? [])
  const [texto, setTexto] = useState(prev?.texto ?? '')
  const toggle = (z: Zona) => setMolestias((m) => (m.includes(z) ? m.filter((x) => x !== z) : [...m, z]))
  const fecha = new Date(dia + 'T12:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <Sheet titulo="Notas de la sesión" onClose={onClose}>
      <span className="-mt-2 text-sm text-muted capitalize">{fecha}</span>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-muted uppercase">Esfuerzo (RPE)</span>
        <div className="grid grid-cols-10 gap-1">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              onClick={() => setRpe(rpe === n ? undefined : n)}
              aria-pressed={rpe === n}
              className={`h-10 rounded-lg text-sm font-semibold ${rpe === n ? 'bg-accent text-accent-ink' : 'bg-card-2 text-muted'}`}
            >
              {n}
            </button>
          ))}
        </div>
        <span className="text-xs text-muted">1 = muy suave · 7 = te quedaban 3 reps · 10 = al fallo</span>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-muted uppercase">Molestias o dolor</span>
        <div className="flex flex-wrap gap-2">
          {ZONAS.map((z) => (
            <button
              key={z.id}
              onClick={() => toggle(z.id)}
              aria-pressed={molestias.includes(z.id)}
              className={`h-9 rounded-full px-3.5 text-[13px] ${molestias.includes(z.id) ? 'bg-red-400/20 font-semibold text-red-300' : 'bg-card-2 text-muted'}`}
            >
              {z.nombre}
            </button>
          ))}
        </div>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-muted uppercase">Sensaciones</span>
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          rows={3}
          placeholder="Cómo te sentiste, qué costó, qué mejorar…"
          className="rounded-xl bg-card-2 p-3 text-[15px] text-fg outline-none focus:ring-2 focus:ring-accent"
        />
      </label>
      <button
        onClick={() => {
          guardarNota(dia, { rpe, molestias, texto: texto.trim() || undefined })
          onClose()
        }}
        className="mb-3 h-12 rounded-2xl bg-accent text-[15px] font-semibold text-accent-ink"
      >
        Guardar notas
      </button>
    </Sheet>
  )
}
