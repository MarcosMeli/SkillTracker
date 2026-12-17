import { useState } from 'react'
import { guiaDe } from '../data/guias'
import { metricaNivel, unidad } from '../lib/catalogo'
import type { Estado, Skill } from '../lib/types'

/** Gráfica de evolución de una skill: valor por fecha en una progresión, con la meta y el récord. */
export default function Evolucion({ skill, estado }: { skill: Skill; estado: Estado }) {
  const regs = estado.historial.filter((r) => r.skillId === skill.id)
  const niveles = [...new Set(regs.map((r) => r.nivel))].sort((a, b) => a - b)
  const porDefecto = estado.marcas[skill.id]?.nivel ?? niveles[niveles.length - 1] ?? 0
  const [nivel, setNivel] = useState(niveles.includes(porDefecto) ? porDefecto : (niveles[niveles.length - 1] ?? 0))
  if (regs.length === 0) return null

  // un punto por día: el mejor valor de ese día
  const porDia = new Map<string, number>()
  for (const r of regs.filter((r) => r.nivel === nivel)) {
    const d = r.fecha.slice(0, 10)
    porDia.set(d, Math.max(porDia.get(d) ?? 0, r.valor))
  }
  const puntos = [...porDia.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([d, v]) => ({ t: new Date(d).getTime(), v, d }))
  const meta = guiaDe(skill.id, nivel)?.meta
  const u = unidad({ metrica: metricaNivel(skill, nivel) }, 2)
  const W = 320
  const H = 150
  const pad = { l: 30, r: 12, t: 14, b: 24 }
  const maxV = Math.max(meta ?? 0, ...puntos.map((p) => p.v)) * 1.15 || 1
  const t0 = puntos[0]?.t ?? 0
  const t1 = puntos[puntos.length - 1]?.t ?? 1
  const x = (t: number) => (puntos.length < 2 ? (pad.l + W - pad.r) / 2 : pad.l + ((t - t0) / (t1 - t0)) * (W - pad.l - pad.r))
  const y = (v: number) => pad.t + (1 - v / maxV) * (H - pad.t - pad.b)
  const best = Math.max(...puntos.map((p) => p.v))
  const linea = puntos.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')
  const fmt = (t: number) => new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'short' })

  return (
    <div className="flex flex-col gap-2.5 rounded-2xl bg-card p-3.5">
      {niveles.length > 1 && (
        <div className="no-scrollbar -mx-3.5 flex gap-1.5 overflow-x-auto px-3.5">
          {niveles.map((n) => (
            <button
              key={n}
              onClick={() => setNivel(n)}
              aria-pressed={n === nivel}
              className={`h-8 shrink-0 rounded-full px-3 text-xs ${n === nivel ? 'bg-chip font-semibold text-fg' : 'bg-card-2 text-muted'}`}
            >
              {skill.progresiones[n]}
            </button>
          ))}
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Evolución en ${skill.progresiones[nivel]}: récord ${best} ${u}`}>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={pad.l} x2={W - pad.r} y1={y(maxV * f)} y2={y(maxV * f)} stroke="#26272C" strokeWidth="1" />
            <text x={pad.l - 6} y={y(maxV * f) + 4} textAnchor="end" fontSize="10" fill="#A1A1AA">
              {Math.round(maxV * f)}
            </text>
          </g>
        ))}
        {meta !== undefined && (
          <g>
            <line x1={pad.l} x2={W - pad.r} y1={y(meta)} y2={y(meta)} style={{ stroke: 'var(--color-accent-soft)' }} strokeDasharray="4 4" strokeWidth="1.2" />
            <text x={W - pad.r} y={y(meta) - 5} textAnchor="end" fontSize="10" style={{ fill: 'var(--color-accent-soft)' }}>
              meta {meta}
            </text>
          </g>
        )}
        {puntos.length > 1 && <path d={linea} fill="none" style={{ stroke: 'var(--color-accent)' }} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
        {puntos.map((p) => (
          <circle key={p.d} cx={x(p.t)} cy={y(p.v)} r={p.v === best ? 5 : 3.5} style={{ fill: p.v === best ? 'var(--color-accent)' : 'var(--color-card)', stroke: 'var(--color-accent)' }} strokeWidth="2" />
        ))}
        {puntos.length > 0 && (
          <>
            <text x={pad.l} y={H - 6} fontSize="10" fill="#A1A1AA">
              {fmt(t0)}
            </text>
            {puntos.length > 1 && (
              <text x={W - pad.r} y={H - 6} textAnchor="end" fontSize="10" fill="#A1A1AA">
                {fmt(t1)}
              </text>
            )}
          </>
        )}
      </svg>
      <div className="flex justify-between text-xs text-muted">
        <span>
          Récord: <b className="text-fg">{best} {u}</b>
        </span>
        <span>{puntos.length} {puntos.length === 1 ? 'día' : 'días'} registrados</span>
      </div>
    </div>
  )
}
