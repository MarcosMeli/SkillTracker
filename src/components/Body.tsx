import type { GrupoId } from '../lib/types'
import { getEstado } from '../lib/store'
import { getTema, rgb } from '../lib/tema'

/** Intensidad del color según %: 0% = base, >0 arranca en 30% de mezcla y satura hacia ~60%. */
export function colorPct(p: number): string {
  const t0 = getTema(getEstado().tema)
  const BASE = rgb(t0.fondos?.track ?? '#2E2F35')
  const ACCENT = rgb(t0.acento)
  if (p <= 0) return `rgb(${BASE.join(',')})`
  const t = Math.min(1, 0.3 + (0.7 * p * 1.6) / 100)
  return `rgb(${BASE.map((v, i) => Math.round(v + (ACCENT[i] - v) * t)).join(',')})`
}

interface Props {
  pct: Record<GrupoId, number>
  width?: number
  seleccionado?: GrupoId | null
  onSelect?: (g: GrupoId) => void
}

/** Diagrama simplificado frente/espalda (mismo SVG que el diseño "Actual"). */
export default function Body({ pct, width = 170, seleccionado, onSelect }: Props) {
  const c = (g: GrupoId) => colorPct(pct[g])
  const neutral = colorPct(0)
  const h = Math.round((width * 222) / 210)
  const props = (g: GrupoId) => ({
    fill: c(g),
    onClick: onSelect ? () => onSelect(g) : undefined,
    style: { cursor: onSelect ? 'pointer' : undefined },
    opacity: seleccionado && seleccionado !== g ? 0.45 : 1,
  })
  const resumen = (Object.keys(pct) as GrupoId[]).map((g) => `${g} ${pct[g]}%`).join(', ')
  return (
    <svg viewBox="0 0 210 222" width={width} height={h} role="img" aria-label={`Diagrama del cuerpo: ${resumen}`}>
      <g stroke={getTema(getEstado().tema).fondos?.card ?? '#1C1D21'} strokeWidth={1.5} strokeLinejoin="round" style={{ transition: 'opacity .2s' }}>
        {/* Frente */}
        <circle cx="50" cy="15" r="11" fill={neutral} />
        <rect x="45" y="25" width="10" height="8" rx="2" fill={neutral} />
        <ellipse cx="30" cy="41" rx="9" ry="7.5" {...props('hombros')} />
        <ellipse cx="70" cy="41" rx="9" ry="7.5" {...props('hombros')} />
        <rect x="37" y="34" width="12.5" height="18" rx="4" {...props('pecho')} />
        <rect x="50.5" y="34" width="12.5" height="18" rx="4" {...props('pecho')} />
        <rect x="20" y="49" width="9" height="25" rx="4.5" {...props('brazos')} />
        <rect x="71" y="49" width="9" height="25" rx="4.5" {...props('brazos')} />
        <rect x="17" y="76" width="8" height="28" rx="4" {...props('brazos')} />
        <rect x="75" y="76" width="8" height="28" rx="4" {...props('brazos')} />
        <rect x="38" y="54" width="24" height="36" rx="5" {...props('core')} />
        <rect x="37" y="93" width="12" height="52" rx="5.5" {...props('piernas')} />
        <rect x="51" y="93" width="12" height="52" rx="5.5" {...props('piernas')} />
        <rect x="38" y="148" width="10" height="44" rx="5" {...props('piernas')} />
        <rect x="52" y="148" width="10" height="44" rx="5" {...props('piernas')} />
        {/* Espalda */}
        <circle cx="160" cy="15" r="11" fill={neutral} />
        <path d="M150 26 L170 26 L182 36 L160 44 L138 36 Z" {...props('espalda')} />
        <ellipse cx="140" cy="41" rx="9" ry="7.5" {...props('hombros')} />
        <ellipse cx="180" cy="41" rx="9" ry="7.5" {...props('hombros')} />
        <path d="M147 46 L159 47 L159 76 L150 72 Z" {...props('espalda')} />
        <path d="M173 46 L161 47 L161 76 L170 72 Z" {...props('espalda')} />
        <rect x="150" y="76" width="20" height="14" rx="4" {...props('espalda')} />
        <rect x="130" y="49" width="9" height="25" rx="4.5" {...props('brazos')} />
        <rect x="181" y="49" width="9" height="25" rx="4.5" {...props('brazos')} />
        <rect x="127" y="76" width="8" height="28" rx="4" {...props('brazos')} />
        <rect x="185" y="76" width="8" height="28" rx="4" {...props('brazos')} />
        <rect x="147" y="93" width="12" height="52" rx="5.5" {...props('piernas')} />
        <rect x="161" y="93" width="12" height="52" rx="5.5" {...props('piernas')} />
        <rect x="148" y="148" width="10" height="44" rx="5" {...props('piernas')} />
        <rect x="162" y="148" width="10" height="44" rx="5" {...props('piernas')} />
      </g>
      <text x="50" y="214" textAnchor="middle" fontSize="9" fill="#A1A1AA" letterSpacing="1" fontFamily="Inter, system-ui, sans-serif">FRENTE</text>
      <text x="160" y="214" textAnchor="middle" fontSize="9" fill="#A1A1AA" letterSpacing="1" fontFamily="Inter, system-ui, sans-serif">ESPALDA</text>
    </svg>
  )
}
