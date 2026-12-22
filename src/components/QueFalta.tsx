import type { Nav } from '../App'
import { Card, SectionTitle } from './ui'
import { ETIQUETA_FRENO, queFalta, type Freno } from '../lib/faltan'
import type { Estado } from '../lib/types'

const COLOR: Record<Freno['tipo'], string> = {
  skill: 'bg-accent/20 text-accent-soft',
  musculo: 'bg-card-2 text-fg',
  movilidad: 'bg-sky-900/40 text-sky-300',
  tendon: 'bg-amber-900/40 text-amber-300',
}

/** "¿Qué me falta para…?": lo que te frena para llegar al final de la skill, por orden de impacto. */
export default function QueFalta({ estado, skillId, nav }: { estado: Estado; skillId: string; nav: Nav }) {
  const frenos = queFalta(estado, skillId).slice(0, 6)
  return (
    <>
      <SectionTitle>¿Qué te falta?</SectionTitle>
      <Card className="flex flex-col">
        {frenos.length === 0 && <span className="px-3.5 py-3 text-sm text-muted">Nada te frena ahora mismo: ¡tienes todo para ir a por ella!</span>}
        {frenos.map((f, i) => (
          <div key={f.tipo + f.titulo} className={`flex flex-col gap-1.5 px-3.5 py-3 ${i < frenos.length - 1 ? 'border-b border-card-2' : ''}`}>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${COLOR[f.tipo]}`}>{ETIQUETA_FRENO[f.tipo]}</span>
              <span className="flex-1 text-sm font-semibold">{f.titulo}</span>
              <span className="text-xs text-muted tabular-nums" title="Impacto">{f.impacto}</span>
            </div>
            <span className="text-[13px] text-muted">{f.detalle}</span>
            {f.ejercicios && f.ejercicios.length > 0 && <span className="text-xs text-accent-soft">Trabájalo con: {f.ejercicios.join(', ')}</span>}
            {f.skillId && (
              <button onClick={() => nav.abrirSkill(f.skillId!)} className="self-start text-xs text-accent">
                Ver {f.skillId !== skillId ? 'esa skill' : 'skill'} →
              </button>
            )}
          </div>
        ))}
      </Card>
      <span className="-mt-2 px-1 text-xs text-muted">Ordenado por impacto (0-100). Se calcula con tus marcas, músculos, movilidad y tendones; sin conexión.</span>
    </>
  )
}
