import { useMemo, useState } from 'react'
import { diaDe } from '../lib/store'
import { retoCumplido, retoSorpresa, type Reto } from '../lib/sorpresa'
import { getSkill } from '../lib/catalogo'
import type { Estado } from '../lib/types'
import { IconCheck } from './Icons'

type Guardado = { intento: number; reto: Omit<Reto, 'skill'> & { skillId: string } }
const KEY = () => `skilltracker:sorpresa:${diaDe(new Date())}`

function leer(): Guardado | null {
  try {
    return JSON.parse(localStorage.getItem(KEY()) ?? 'null')
  } catch {
    return null
  }
}

/** Skill sorpresa: un reto al azar de tu nivel. Una vez destapado queda fijo todo el día (salvo que pidas otro). */
export default function TarjetaSorpresa({ estado, onRegistrar }: { estado: Estado; onRegistrar: (skillId: string, nivel: number) => void }) {
  const [g, setG] = useState<Guardado | null>(leer)
  const hayRetos = useMemo(() => !!retoSorpresa(estado, 0), [estado])
  const sacar = () => {
    // hasta 8 intentos para no repetir la misma skill
    let intento = (g?.intento ?? -1) + 1
    let r = retoSorpresa(estado, intento)
    for (let i = 0; i < 8 && (!r || r.skill.id === g?.reto.skillId); i++) r = retoSorpresa(estado, ++intento)
    if (!r) return
    const { skill, ...resto } = r
    const nuevo = { intento, reto: { ...resto, skillId: skill.id } }
    localStorage.setItem(KEY(), JSON.stringify(nuevo))
    setG(nuevo)
  }
  const skill = g ? getSkill(g.reto.skillId) : undefined
  if (!g || !skill) {
    if (!hayRetos) return null
    return (
      <button onClick={sacar} className="flex w-full flex-col gap-0.5 rounded-2xl bg-card px-3.5 py-3 text-left">
        <span className="text-xs font-semibold text-accent-soft">SKILL SORPRESA</span>
        <span className="text-sm">Un reto al azar de tu nivel para hoy.</span>
        <span className="text-xs text-accent">Destapar</span>
      </button>
    )
  }
  const ok = retoCumplido(estado, { ...g.reto, skill })
  return (
    <div className="anim-fade flex flex-col gap-2 rounded-2xl bg-goal px-3.5 py-3">
      <span className="text-xs font-semibold text-accent-soft">SKILL SORPRESA · {skill.nombre.toUpperCase()}</span>
      <span className="text-[15px] font-semibold">{g.reto.texto}</span>
      {ok ? (
        <span className="flex items-center gap-1.5 text-sm font-semibold text-accent-soft">
          <IconCheck width={14} height={14} /> ¡Reto cumplido!
        </span>
      ) : (
        <div className="flex gap-2">
          <button onClick={sacar} className="h-9 flex-1 rounded-full bg-card-2 text-[13px]">
            Otro reto
          </button>
          <button onClick={() => onRegistrar(skill.id, g.reto.nivel)} className="h-9 flex-[2] rounded-full bg-accent text-[13px] font-semibold text-accent-ink">
            Registrar intento
          </button>
        </div>
      )}
    </div>
  )
}
