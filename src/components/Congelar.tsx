import { useState } from 'react'
import Sheet from './Sheet'
import { cancelarCongelacion, congelarRacha, diaDe, useEstado } from '../lib/store'
import type { Congelacion } from '../lib/types'

const MOTIVOS: { id: Congelacion['motivo']; nombre: string }[] = [
  { id: 'viaje', nombre: 'Viaje' },
  { id: 'enfermedad', nombre: 'Enfermedad' },
  { id: 'otro', nombre: 'Otro' },
]
const MAX_DIAS = 30

const mas = (n: number) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return diaDe(d)
}
const corta = (dia: string) => new Date(dia + 'T12:00').toLocaleDateString('es', { day: 'numeric', month: 'short' })

/** Botón y hoja para congelar la racha: esos días no la rompen (ni suman). */
export default function CongelarRacha() {
  const estado = useEstado()
  const [abierto, setAbierto] = useState(false)
  const hoy = diaDe(new Date())
  const vigentes = (estado.congelados ?? []).filter((c) => !c.cancelada && c.hasta >= hoy).sort((a, b) => a.desde.localeCompare(b.desde))
  const activa = vigentes.find((c) => c.desde <= hoy)
  return (
    <>
      <button onClick={() => setAbierto(true)} className={`-mt-1 self-start px-1 text-left text-xs ${activa ? 'font-semibold text-sky-300' : 'text-accent'}`}>
        {activa ? `Racha congelada hasta el ${corta(activa.hasta)}` : vigentes[0] ? `Racha congelada del ${corta(vigentes[0].desde)} al ${corta(vigentes[0].hasta)}` : 'Congelar la racha por viaje o enfermedad'}
      </button>
      {abierto && <CongelarSheet vigentes={vigentes} onClose={() => setAbierto(false)} />}
    </>
  )
}

function CongelarSheet({ vigentes, onClose }: { vigentes: Congelacion[]; onClose: () => void }) {
  const [motivo, setMotivo] = useState<Congelacion['motivo']>('viaje')
  const [desde, setDesde] = useState(mas(0))
  const [hasta, setHasta] = useState(mas(6))
  const dias = Math.round((new Date(hasta + 'T12:00').getTime() - new Date(desde + 'T12:00').getTime()) / 86400000) + 1
  const error = !desde || !hasta || dias < 1 ? 'La fecha de fin va después de la de inicio.' : dias > MAX_DIAS ? `Máximo ${MAX_DIAS} días por vez.` : null
  const input = 'h-11 min-w-0 rounded-xl bg-card-2 px-3 text-[15px] text-fg outline-none [color-scheme:dark] focus:ring-2 focus:ring-accent'
  return (
    <Sheet titulo="Congelar la racha" onClose={onClose}>
      <p className="m-0 text-[13px] text-muted">Los días congelados no rompen la racha, pero tampoco suman. Si entrenas alguno, ese sí cuenta.</p>
      {vigentes.map((c) => (
        <div key={c.id} className="flex items-center gap-3 rounded-xl bg-card-2 px-3 py-2.5 text-sm">
          <span className="flex-1">
            {MOTIVOS.find((m) => m.id === c.motivo)?.nombre}: {corta(c.desde)} a {corta(c.hasta)}
          </span>
          <button onClick={() => cancelarCongelacion(c.id)} className="h-9 text-[13px] text-accent">
            Quitar
          </button>
        </div>
      ))}
      <div className="flex gap-2">
        {MOTIVOS.map((m) => (
          <button key={m.id} onClick={() => setMotivo(m.id)} aria-pressed={motivo === m.id} className={`h-9 flex-1 rounded-full text-[13px] ${motivo === m.id ? 'bg-accent font-semibold text-accent-ink' : 'bg-card-2 text-muted'}`}>
            {m.nombre}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="flex min-w-0 flex-col gap-1 text-xs text-muted">
          Desde
          <input type="date" value={desde} min={mas(-MAX_DIAS)} onChange={(e) => setDesde(e.target.value)} className={input} />
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs text-muted">
          Hasta
          <input type="date" value={hasta} min={desde} onChange={(e) => setHasta(e.target.value)} className={input} />
        </label>
      </div>
      {error && <span className="text-xs text-red-300">{error}</span>}
      <button
        disabled={!!error}
        onClick={() => {
          congelarRacha({ desde, hasta, motivo })
          onClose()
        }}
        className="mb-3 h-12 shrink-0 rounded-2xl bg-accent text-[15px] font-semibold text-accent-ink disabled:opacity-40"
      >
        Congelar{error ? '' : ` ${dias} ${dias === 1 ? 'día' : 'días'}`}
      </button>
    </Sheet>
  )
}
