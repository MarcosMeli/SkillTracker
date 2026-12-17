import { useState } from 'react'
import { IconAtras, IconChevron } from './Icons'
import { diaDe } from '../lib/store'
import type { Estado } from '../lib/types'

/** Calendario mensual: días entrenados en naranja (más intenso con más registros), con nota marcada. */
export default function Calendario({ estado, onDia }: { estado: Estado; onDia: (dia: string) => void }) {
  const [mes, setMes] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const cuenta = new Map<string, number>()
  for (const r of estado.historial) {
    const k = diaDe(r.fecha)
    cuenta.set(k, (cuenta.get(k) ?? 0) + 1)
  }
  const notas = estado.notas ?? {}
  const offset = (mes.getDay() + 6) % 7
  const diasMes = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate()
  const hoy = diaDe(new Date())
  const celdas: (string | null)[] = [...Array(offset).fill(null)]
  for (let d = 1; d <= diasMes; d++) celdas.push(diaDe(new Date(mes.getFullYear(), mes.getMonth(), d)))
  const entrenados = celdas.filter((c) => c && (cuenta.has(c) || notas[c])).length
  const mover = (n: number) => setMes(new Date(mes.getFullYear(), mes.getMonth() + n, 1))

  return (
    <div className="flex flex-col gap-2.5 rounded-2xl bg-card p-3.5">
      <div className="flex items-center justify-between">
        <button aria-label="Mes anterior" onClick={() => mover(-1)} className="flex h-9 w-9 items-center justify-center rounded-full bg-card-2 text-muted">
          <IconAtras width={16} height={16} />
        </button>
        <div className="flex flex-col items-center">
          <span className="text-sm font-semibold capitalize">{mes.toLocaleDateString('es', { month: 'long', year: 'numeric' })}</span>
          <span className="text-xs text-muted">{entrenados} {entrenados === 1 ? 'día' : 'días'} entrenados</span>
        </div>
        <button aria-label="Mes siguiente" onClick={() => mover(1)} className="flex h-9 w-9 items-center justify-center rounded-full bg-card-2 text-muted">
          <IconChevron />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-muted">
        {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {celdas.map((c, i) => {
          if (!c) return <span key={'v' + i} />
          const n = cuenta.get(c) ?? 0
          const nota = notas[c]
          const activo = n > 0 || !!nota
          const alpha = n === 0 ? 0.35 : Math.min(1, 0.45 + n * 0.12)
          return (
            <button
              key={c}
              onClick={() => onDia(c)}
              aria-label={`${c}${activo ? `, ${n} registros` : ''}`}
              className={`relative flex aspect-square items-center justify-center rounded-lg text-xs font-semibold ${c === hoy ? 'ring-1 ring-fg' : ''} ${activo ? 'text-accent-ink' : 'bg-card-2 text-muted'}`}
              style={activo ? { background: `color-mix(in srgb, var(--color-accent) ${Math.round(alpha * 100)}%, transparent)` } : undefined}
            >
              {Number(c.slice(8))}
              {nota?.molestias.length ? <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-red-500" /> : null}
            </button>
          )
        })}
      </div>
      <span className="text-[11px] text-muted">Punto rojo = anotaste molestias ese día. Toca un día para ver o añadir notas.</span>
    </div>
  )
}
