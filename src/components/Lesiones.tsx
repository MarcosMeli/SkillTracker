import { useState } from 'react'
import { Card } from './ui'
import { ZONAS } from '../lib/sesiones'
import { diasEntre, lesionesActivas, NOMBRE_ZONA, REHAB, skillsAfectadas, zonasARegistrar } from '../lib/lesiones'
import { borrarLesion, diaDe, guardarLesion, useEstado } from '../lib/store'
import type { Lesion, Zona } from '../lib/types'

const fecha = (d: string) => new Date(d + 'T12:00').toLocaleDateString('es', { day: 'numeric', month: 'short', year: '2-digit' })

/** Historial de lesiones por zona: alta, baja y qué se adapta mientras dura. */
export default function Lesiones({ onAbrirSkill }: { onAbrirSkill: (id: string) => void }) {
  const estado = useEstado()
  const todas = estado.lesiones ?? []
  const activas = lesionesActivas(estado)
  const pasadas = todas.filter((l) => l.hasta)
  const sugeridas = zonasARegistrar(estado)
  const [nueva, setNueva] = useState<{ zona?: Zona; tipo: Lesion['tipo']; desde: string; nota: string } | null>(null)
  const [abierta, setAbierta] = useState<string | null>(activas[0]?.id ?? null)

  const empezar = (zona?: Zona) => setNueva({ zona, tipo: 'molestia', desde: diaDe(new Date()), nota: '' })

  return (
    <Card className="flex flex-col gap-3 p-3.5">
      {sugeridas.length > 0 && !nueva && (
        <button onClick={() => empezar(sugeridas[0])} className="rounded-xl bg-goal px-3 py-2 text-left text-[13px]">
          <b className="text-accent-soft">Anotaste molestias de {NOMBRE_ZONA[sugeridas[0]]} 3+ días en dos semanas.</b> ¿Registrarlo para adaptar la rutina?
        </button>
      )}

      {activas.length === 0 && !nueva && <span className="text-[13px] text-muted">Sin lesiones activas. Si te lesionas, regístralo y la rutina quita o baja las skills que cargan esa zona.</span>}

      {activas.map((l) => {
        const ab = abierta === l.id
        const afectadas = skillsAfectadas(l.zona)
        return (
          <div key={l.id} className="flex flex-col gap-2.5 rounded-xl bg-red-500/10 p-3 ring-1 ring-red-400/30">
            <button onClick={() => setAbierta(ab ? null : l.id)} className="flex items-center gap-2 text-left" aria-expanded={ab}>
              <span className="flex flex-1 flex-col">
                <span className="text-[15px] font-semibold">
                  {l.tipo === 'lesion' ? 'Lesión' : 'Molestia'} de {NOMBRE_ZONA[l.zona]}
                </span>
                <span className="text-xs text-muted">
                  Desde el {fecha(l.desde)} · {diasEntre(l.desde)} días{l.nota ? ` · ${l.nota}` : ''}
                </span>
              </span>
              <span className="text-xs text-red-300">{ab ? 'Ocultar' : 'Qué cambia'}</span>
            </button>
            {ab && (
              <div className="anim-fade flex flex-col gap-2">
                <div className="flex flex-col">
                  {afectadas.map((a) => (
                    <button key={a.id} onClick={() => onAbrirSkill(a.id)} className="flex items-baseline justify-between gap-2 border-t border-white/5 py-1.5 text-left text-[13px]">
                      <span className={a.evitar ? 'text-red-300' : ''}>{a.nombre}</span>
                      <span className="text-right text-xs text-muted">{a.texto}</span>
                    </button>
                  ))}
                </div>
                <span className="text-xs text-muted">
                  <b className="text-fg">Para mantener:</b> {REHAB[l.zona].join(' · ')}
                </span>
              </div>
            )}
            <div className="flex gap-2">
              <button
                onClick={() => guardarLesion({ ...l, hasta: diaDe(new Date()) })}
                className="h-10 flex-[2] rounded-xl bg-accent text-sm font-semibold text-accent-ink"
              >
                Ya estoy recuperado
              </button>
              <button onClick={() => guardarLesion({ ...l, tipo: l.tipo === 'lesion' ? 'molestia' : 'lesion' })} className="h-10 flex-1 rounded-xl bg-card-2 text-[13px]">
                {l.tipo === 'lesion' ? 'Es molestia' : 'Es lesión'}
              </button>
            </div>
          </div>
        )
      })}

      {nueva ? (
        <form
          className="anim-fade flex flex-col gap-2.5"
          onSubmit={(e) => {
            e.preventDefault()
            if (!nueva.zona) return
            guardarLesion({ zona: nueva.zona, tipo: nueva.tipo, desde: nueva.desde, nota: nueva.nota.trim() || undefined })
            setNueva(null)
          }}
        >
          <span className="text-xs font-semibold text-muted uppercase">Zona</span>
          <div className="flex flex-wrap gap-1.5">
            {ZONAS.map((z) => (
              <button
                type="button"
                key={z.id}
                onClick={() => setNueva({ ...nueva, zona: z.id })}
                aria-pressed={nueva.zona === z.id}
                className={`h-9 rounded-full px-3 text-[13px] ${nueva.zona === z.id ? 'bg-accent font-semibold text-accent-ink' : 'bg-card-2 text-muted'}`}
              >
                {z.nombre}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            {(['molestia', 'lesion'] as const).map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => setNueva({ ...nueva, tipo: t })}
                aria-pressed={nueva.tipo === t}
                className={`h-9 flex-1 rounded-xl text-[13px] ${nueva.tipo === t ? 'bg-chip font-semibold text-fg' : 'bg-card-2 text-muted'}`}
              >
                {t === 'lesion' ? 'Lesión' : 'Molestia'}
              </button>
            ))}
          </div>
          <label className="flex items-center justify-between gap-2 text-sm">
            <span className="text-muted">Desde</span>
            <input type="date" value={nueva.desde} max={diaDe(new Date())} onChange={(e) => setNueva({ ...nueva, desde: e.target.value })} className="h-10 rounded-lg bg-card-2 px-3 text-fg outline-none" />
          </label>
          <input
            value={nueva.nota}
            onChange={(e) => setNueva({ ...nueva, nota: e.target.value })}
            maxLength={80}
            placeholder="Nota (opcional): qué pasó, qué dijo el fisio…"
            aria-label="Nota"
            className="h-10 rounded-xl bg-card-2 px-3 text-sm text-fg outline-none focus:ring-2 focus:ring-accent"
          />
          {nueva.zona && (
            <span className="text-xs text-muted">
              Se adaptan: {skillsAfectadas(nueva.zona).map((a) => a.nombre).join(', ')}.
            </span>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={() => setNueva(null)} className="h-11 flex-1 rounded-xl bg-card-2 text-sm">
              Cancelar
            </button>
            <button disabled={!nueva.zona} className="h-11 flex-[2] rounded-xl bg-accent text-sm font-semibold text-accent-ink disabled:opacity-40">
              Registrar
            </button>
          </div>
        </form>
      ) : (
        <button onClick={() => empezar()} className="h-11 rounded-xl bg-card-2 text-sm font-semibold">
          Registrar lesión o molestia
        </button>
      )}

      {pasadas.length > 0 && (
        <div className="flex flex-col">
          <span className="pb-1 text-xs font-semibold text-muted uppercase">Historial</span>
          {pasadas.map((l) => (
            <div key={l.id} className="flex items-center justify-between gap-2 border-t border-card-2 py-2 text-[13px]">
              <span className="flex flex-col">
                <span>
                  {l.tipo === 'lesion' ? 'Lesión' : 'Molestia'} de {NOMBRE_ZONA[l.zona]}
                </span>
                <span className="text-xs text-muted">
                  {fecha(l.desde)} → {fecha(l.hasta!)} · {diasEntre(l.desde, l.hasta)} días{l.nota ? ` · ${l.nota}` : ''}
                </span>
              </span>
              <button onClick={() => confirm('¿Borrar esta lesión del historial?') && borrarLesion(l.id)} className="text-xs text-muted" aria-label="Borrar del historial">
                Borrar
              </button>
            </div>
          ))}
        </div>
      )}
      <span className="text-[11px] text-muted">Orientativo: no sustituye a un fisio o médico. Ante dolor agudo, hinchazón o pérdida de fuerza, consulta.</span>
    </Card>
  )
}
