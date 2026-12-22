import { useEffect, useRef, useState } from 'react'
import { IconX } from './Icons'
import { getSkill } from '../lib/catalogo'
import { duracionRep, empiezaAbajo, fasesDeRep, parseTempo, PITIDO_FASE, posicionEn, TEMPOS_RAPIDOS, textoTempo, type Tempo } from '../lib/tempo'
import { decir, mantenerPantalla, pitido } from '../lib/voz'

const KEY = 'skilltracker:tempo'
const PREPARACION = 5

const CAMPOS: { id: keyof Tempo; nombre: string }[] = [
  { id: 'baja', nombre: 'Bajada' },
  { id: 'pausa', nombre: 'Pausa' },
  { id: 'sube', nombre: 'Subida' },
  { id: 'arriba', nombre: 'Arriba' },
]

/** Serie con tempo (3-1-3…): un pitido distinto marca la bajada, la pausa y la subida. */
export default function TempoPlayer({ skillId, nivel, reps: repsIni, onGuardar, onClose }: { skillId: string; nivel: number; reps: number; onGuardar: (reps: number) => void; onClose: () => void }) {
  const s = getSkill(skillId)!
  const abajo = empiezaAbajo(skillId)
  const [tempo, setTempo] = useState<Tempo>(() => parseTempo(localStorage.getItem(KEY) ?? '') ?? parseTempo('3-1-3')!)
  const [reps, setReps] = useState(Math.max(1, repsIni))
  const [fase, setFase] = useState<'config' | 'marcha' | 'fin'>('config')
  // segundos desde que empieza la primera rep (negativo durante la cuenta atrás)
  const [seg, setSeg] = useState(-PREPARACION)
  const [hechas, setHechas] = useState(0)
  const ultimo = useRef(-99)

  useEffect(() => {
    if (fase !== 'marcha') return
    const inicio = performance.now() + PREPARACION * 1000
    ultimo.current = -99
    let segPrevio = -99
    let soltar = () => {}
    let vivo = true
    void mantenerPantalla().then((f) => (vivo ? (soltar = f) : f()))
    const t = setInterval(() => {
      const x = (performance.now() - inicio) / 1000
      setSeg(x)
      if (x < 0) {
        const n = Math.ceil(-x)
        if (n !== segPrevio && n <= 3) pitido(600, 90)
        segPrevio = n
        return
      }
      const p = posicionEn(tempo, reps, x, abajo)
      if (p.terminado) {
        clearInterval(t)
        pitido(1320, 450)
        navigator.vibrate?.([150, 80, 150])
        decir(`${reps} repeticiones`)
        setHechas(reps)
        setFase('fin')
      } else if (p.indice !== ultimo.current) {
        ultimo.current = p.indice
        pitido(PITIDO_FASE[p.fase!.nombre], 200)
      }
    }, 40)
    return () => {
      vivo = false
      clearInterval(t)
      soltar()
    }
  }, [fase, tempo, reps, abajo])

  const empezar = () => {
    localStorage.setItem(KEY, textoTempo(tempo))
    setSeg(-PREPARACION)
    setFase('marcha')
  }
  const parar = () => {
    const p = seg < 0 ? 0 : posicionEn(tempo, reps, seg, abajo).rep - 1
    setHechas(Math.min(reps, p))
    setFase('fin')
  }
  const pos = posicionEn(tempo, reps, Math.max(0, seg), abajo)
  const dur = duracionRep(tempo)
  const total = Math.round(dur * reps)

  return (
    <div className="fixed inset-0 z-[55] flex justify-center bg-bg" role="dialog" aria-modal="true" aria-label="Serie con tempo">
      <div className="flex w-full max-w-[520px] flex-col">
        <div className="pt-safe flex items-center justify-between px-4">
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-accent-soft">TEMPO {textoTempo(tempo)}</span>
            <span className="text-[15px] font-semibold">{s.progresiones[nivel]}</span>
          </div>
          <button aria-label="Cerrar" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full bg-card-2 text-muted">
            <IconX />
          </button>
        </div>

        {fase === 'config' && (
          <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 pt-5">
            <div className="flex flex-wrap gap-2">
              {TEMPOS_RAPIDOS.map((t) => (
                <button key={t} onClick={() => setTempo(parseTempo(t)!)} aria-pressed={textoTempo(tempo) === t} className={`h-9 rounded-full px-3.5 text-[13px] tabular-nums ${textoTempo(tempo) === t ? 'bg-accent font-semibold text-accent-ink' : 'bg-card text-muted'}`}>
                  {t}
                </button>
              ))}
            </div>
            <div className="flex flex-col rounded-2xl bg-card">
              {CAMPOS.map((c) => (
                <Paso key={c.id} nombre={c.nombre} valor={`${tempo[c.id]} s`} onMenos={() => setTempo({ ...tempo, [c.id]: Math.max(c.id === 'baja' || c.id === 'sube' ? 1 : 0, tempo[c.id] - 1) })} onMas={() => setTempo({ ...tempo, [c.id]: Math.min(10, tempo[c.id] + 1) })} />
              ))}
              <Paso nombre="Repeticiones" valor={String(reps)} onMenos={() => setReps(Math.max(1, reps - 1))} onMas={() => setReps(reps + 1)} />
            </div>
            <p className="m-0 text-[13px] text-muted">
              Pitido grave al bajar, medio en las pausas y agudo al subir. {abajo ? 'Aquí la rep empieza subiendo. ' : ''}La serie dura {total} s: con tempo salen menos reps de las habituales.
            </p>
          </div>
        )}

        {fase === 'marcha' && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3">
            {seg < 0 ? (
              <>
                <span className="text-muted">Prepárate</span>
                <span className="text-[120px] leading-none font-bold tabular-nums">{Math.ceil(-seg)}</span>
              </>
            ) : (
              <>
                <span className="text-4xl font-bold text-accent">{pos.fase?.nombre}</span>
                <span className="text-[120px] leading-none font-bold tabular-nums">{Math.ceil(pos.restante)}</span>
                <span className="text-lg text-muted">
                  Rep {Math.min(pos.rep, reps)} de {reps}
                </span>
              </>
            )}
            <div className="mt-4 flex w-full gap-1.5 px-6">
              {fasesDeRep(tempo, abajo).map((f) => {
                const activa = seg >= 0 && pos.fase?.nombre === f.nombre
                return (
                  <div key={f.nombre} style={{ flex: f.seg }} className="flex flex-col gap-1">
                    <div className="h-2 overflow-hidden rounded-full bg-track">
                      <div className="h-full bg-accent" style={{ width: activa ? `${100 * (1 - pos.restante / f.seg)}%` : 0 }} />
                    </div>
                    <span className={`truncate text-center text-[11px] ${activa ? 'font-semibold text-fg' : 'text-muted'}`}>{f.nombre}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {fase === 'fin' && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3">
            <span className="text-muted">Reps completas</span>
            <div className="flex items-center gap-5">
              <button aria-label="Una rep menos" onClick={() => setHechas(Math.max(0, hechas - 1))} className="h-12 w-12 rounded-2xl bg-card-2 text-2xl">−</button>
              <span className="min-w-[2ch] text-center text-[96px] leading-none font-bold tabular-nums">{hechas}</span>
              <button aria-label="Una rep más" onClick={() => setHechas(hechas + 1)} className="h-12 w-12 rounded-2xl bg-card-2 text-2xl">+</button>
            </div>
          </div>
        )}

        <div className="pb-safe flex flex-col gap-2 px-4 pt-3 pb-4">
          {fase === 'config' && <button onClick={empezar} className="h-14 rounded-2xl bg-accent text-base font-semibold text-accent-ink">Empezar</button>}
          {fase === 'marcha' && <button onClick={parar} className="h-14 rounded-2xl bg-card-2 text-base font-semibold">Parar</button>}
          {fase === 'fin' && (
            <>
              <button onClick={() => onGuardar(hechas)} disabled={!hechas} className="h-14 rounded-2xl bg-accent text-base font-semibold text-accent-ink disabled:opacity-40">Guardar serie</button>
              <button onClick={() => setFase('config')} className="h-12 rounded-2xl bg-card-2 text-sm font-semibold">Repetir sin guardar</button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Paso({ nombre, valor, onMenos, onMas }: { nombre: string; valor: string; onMenos: () => void; onMas: () => void }) {
  return (
    <div className="flex items-center gap-2 border-b border-card-2 px-3.5 py-2 last:border-0">
      <span className="flex-1 text-sm">{nombre}</span>
      <button aria-label={`Menos ${nombre.toLowerCase()}`} onClick={onMenos} className="h-10 w-10 rounded-lg bg-card-2 text-lg">−</button>
      <span className="w-12 text-center text-sm font-semibold tabular-nums">{valor}</span>
      <button aria-label={`Más ${nombre.toLowerCase()}`} onClick={onMas} className="h-10 w-10 rounded-lg bg-card-2 text-lg">+</button>
    </div>
  )
}
