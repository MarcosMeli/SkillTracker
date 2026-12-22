import { useEffect, useState } from 'react'
import Badge from './Badge'
import { getLogro, logrosConseguidos } from '../lib/logros'
import { moduloActivo } from '../lib/modulos'
import { guardarLogros, useEstado } from '../lib/store'

/** Detecta logros nuevos, los guarda con fecha y muestra un aviso dorado. */
export default function LogroToast({ onAbrirSkill }: { onAbrirSkill?: (id: string) => void }) {
  const estado = useEstado()
  const [cola, setCola] = useState<string[]>([])

  useEffect(() => {
    const ids = logrosConseguidos(estado)
    const ya = estado.logros
    const nuevos = ids.filter((id) => !ya?.[id])
    if (nuevos.length === 0) return
    const fecha = new Date().toISOString()
    guardarLogros(Object.fromEntries(nuevos.map((id) => [id, fecha])))
    // la primera vez se registran en silencio los que ya tenías
    if (ya && moduloActivo(estado, 'logros')) setCola((c) => [...c, ...nuevos])
  }, [estado])

  useEffect(() => {
    if (cola.length === 0) return
    const t = setTimeout(() => setCola((c) => c.slice(1)), 4000)
    return () => clearTimeout(t)
  }, [cola])

  const l = cola[0] ? getLogro(cola[0]) : undefined
  if (!l) return null
  return (
    <button
      onClick={() => {
        if (l.skillId) onAbrirSkill?.(l.skillId)
        setCola((c) => c.slice(1))
      }}
      className="anim-fade fixed top-4 left-1/2 z-[60] flex w-[calc(100%-24px)] max-w-[480px] -translate-x-1/2 items-center gap-3 rounded-2xl bg-black p-3 text-left shadow-2xl ring-1 ring-[#D4AF37]/60"
      role="status"
    >
      <Badge sigla={l.sigla} conseguido size={56} />
      <span className="flex flex-1 flex-col">
        <span className="text-[11px] font-bold tracking-wide text-[#D4AF37]">¡LOGRO DESBLOQUEADO!</span>
        <span className="text-[15px] font-semibold text-[#F5E3A1]">{l.titulo}</span>
        <span className="text-xs text-muted">{l.detalle}</span>
      </span>
    </button>
  )
}
