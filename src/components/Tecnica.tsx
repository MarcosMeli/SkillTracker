import { useState } from 'react'
import Sheet from './Sheet'
import { IconChevron } from './Icons'
import { Card, SectionTitle } from './ui'
import { AGARRE_SKILL, AGARRES, getAgarre, type AgarreId } from '../data/agarres'
import { erroresDe } from '../data/errores'

/** Errores comunes de la skill y cómo corregir cada uno. */
export function ErroresComunes({ skillId }: { skillId: string }) {
  const lista = erroresDe(skillId)
  if (!lista.length) return null
  return (
    <>
      <SectionTitle>Errores comunes</SectionTitle>
      <Card className="flex flex-col">
        {lista.map((x) => (
          <div key={x.error} className="flex flex-col gap-0.5 border-b border-card-2 px-3.5 py-3 last:border-0">
            <span className="text-sm font-semibold">{x.error}</span>
            <span className="text-[13px] leading-relaxed text-muted">{x.corregir}</span>
          </div>
        ))}
      </Card>
    </>
  )
}

/** Agarre recomendado para la skill, con acceso a la guía. */
export function AgarreSkill({ skillId }: { skillId: string }) {
  const [abierta, setAbierta] = useState(false)
  const a = AGARRE_SKILL[skillId]
  if (!a) return null
  return (
    <>
      <SectionTitle>Agarre</SectionTitle>
      <button onClick={() => setAbierta(true)} className="flex w-full items-center gap-3 rounded-2xl bg-card px-3.5 py-3 text-left">
        <span className="flex flex-1 flex-col gap-0.5">
          <span className="text-sm font-semibold">{a.agarres.map((g) => getAgarre(g).nombre).join(' o ')}</span>
          <span className="text-[13px] text-muted">{a.nota}</span>
        </span>
        <IconChevron className="shrink-0 text-muted" />
      </button>
      {abierta && <GuiaAgarres inicial={a.agarres[0]} onClose={() => setAbierta(false)} />}
    </>
  )
}

/** Entrada a la guía desde la lista de skills. */
export function BotonGuiaAgarres() {
  const [abierta, setAbierta] = useState(false)
  return (
    <>
      <button onClick={() => setAbierta(true)} className="flex w-full items-center gap-3 rounded-2xl bg-card px-3.5 py-3 text-left">
        <span className="flex flex-1 flex-col">
          <span className="text-[15px] font-medium">Guía de agarres</span>
          <span className="text-xs text-muted">Prono, supino, neutro y falso: cuándo usar cada uno</span>
        </span>
        <IconChevron className="text-muted" />
      </button>
      {abierta && <GuiaAgarres onClose={() => setAbierta(false)} />}
    </>
  )
}

function GuiaAgarres({ inicial = 'prono', onClose }: { inicial?: AgarreId; onClose: () => void }) {
  const [id, setId] = useState<AgarreId>(inicial)
  const a = getAgarre(id)
  const bloque = (t: string, x: string) => (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs font-semibold text-muted">{t}</span>
      <p className="m-0 text-sm leading-relaxed">{x}</p>
    </div>
  )
  return (
    <Sheet titulo="Guía de agarres" onClose={onClose}>
      <div className="flex gap-1.5">
        {AGARRES.map((x) => (
          <button key={x.id} onClick={() => setId(x.id)} aria-pressed={x.id === id} className={`h-9 flex-1 rounded-full text-[13px] ${x.id === id ? 'bg-accent font-semibold text-accent-ink' : 'bg-card-2 text-muted'}`}>
            {x.nombre.replace(/\s*\(.*\)/, '')}
          </button>
        ))}
      </div>
      <Dibujo id={id} />
      {bloque('Cómo se coloca', a.como)}
      {bloque('Qué trabaja', a.trabaja)}
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold text-muted">Cuándo usarlo</span>
        <ul className="m-0 flex flex-col gap-1 pl-5 text-sm leading-relaxed">
          {a.cuando.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </div>
      <div className="pb-4">{bloque('Ten cuidado', a.cuidado)}</div>
    </Sheet>
  )
}

/** Esquema: antebrazos y manos sobre la barra (nudillos = dorso visible, líneas = palma visible). */
function Dibujo({ id }: { id: AgarreId }) {
  const piel = 'var(--color-accent-soft)'
  const barra = 'var(--color-muted)'
  const mano = (x: number) => (
    <g key={x} transform={`translate(${x} 0)`}>
      <rect x={-9} y={50} width={18} height={56} rx={8} fill={piel} opacity={0.55} />
      <rect x={-15} y={26} width={30} height={30} rx={9} fill={piel} />
      {id === 'prono' && [-9, -3, 3, 9].map((k) => <circle key={k} cx={k} cy={32} r={2} fill="var(--color-card)" />)}
      {id === 'supino' && [-6, 0, 6].map((k) => <line key={k} x1={k} x2={k} y1={30} y2={44} stroke="var(--color-card)" strokeWidth={2} strokeLinecap="round" />)}
    </g>
  )
  const texto = { prono: 'Ves tus nudillos', supino: 'Ves tus palmas', neutro: 'Las palmas se miran', falso: 'La muñeca, por encima de la anilla' }[id]
  return (
    <figure className="m-0 flex flex-col items-center gap-1 rounded-2xl bg-card-2 py-3">
      <svg viewBox="0 0 220 112" className="h-28" aria-hidden="true">
        {(id === 'prono' || id === 'supino') && (
          <>
            <rect x={10} y={36} width={200} height={8} rx={4} fill={barra} />
            {[70, 150].map(mano)}
          </>
        )}
        {id === 'neutro' &&
          [70, 150].map((x) => (
            <g key={x}>
              <rect x={x - 7} y={50} width={14} height={56} rx={7} fill={piel} opacity={0.55} />
              <rect x={x - 9} y={24} width={18} height={32} rx={8} fill={piel} />
              <circle cx={x} cy={40} r={5} fill={barra} />
            </g>
          ))}
        {id === 'falso' && (
          <>
            <circle cx={110} cy={48} r={30} fill="none" stroke={barra} strokeWidth={7} />
            <rect x={101} y={66} width={18} height={44} rx={8} fill={piel} opacity={0.55} />
            <path d="M110 74 C 92 66, 96 52, 118 58 L 146 66" fill="none" stroke={piel} strokeWidth={15} strokeLinecap="round" />
          </>
        )}
      </svg>
      <figcaption className="text-xs text-muted">{texto}</figcaption>
    </figure>
  )
}
