import type { Nav } from '../App'
import { getSkill } from '../lib/catalogo'
import { listoParaAvanzar } from '../lib/progreso'
import { DIAS_OXIDO, oxidoDe } from '../lib/oxido'
import { RAMAS, REQUISITOS } from '../lib/requisitos'
import type { Estado } from '../lib/types'

/** Árbol de skills por rama: cada skill es una cadena de progresiones; arriba, qué la desbloquea. */
export default function Arbol({ estado, nav }: { estado: Estado; nav: Nav }) {
  const cumple = (skillId: string, nivel: number) => (estado.marcas[skillId]?.nivel ?? -1) >= nivel
  return (
    <div className="screen-span flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 min-[100rem]:grid-cols-4">
      {RAMAS.map((rama) => (
        <div key={rama.nombre} className="flex flex-col gap-2">
          <span className="px-1 text-xs font-semibold tracking-wide text-muted uppercase">{rama.nombre}</span>
          <div className="relative flex flex-col gap-2 pl-4">
            <div className="absolute top-2 bottom-2 left-[7px] w-0.5 rounded bg-card-2" aria-hidden="true" />
            {rama.skills.map((id) => {
              const s = getSkill(id)
              if (!s) return null
              const nivel = estado.marcas[id]?.nivel ?? -1
              const reqs = REQUISITOS[id] ?? []
              const abierta = reqs.every((r) => cumple(r.skillId, r.nivel))
              const listo = listoParaAvanzar(s, estado)
              const ox = oxidoDe(estado, id)
              const oxidada = !!ox && ox.estado !== 'fresca'
              return (
                <button
                  key={id}
                  onClick={() => nav.abrirSkill(id)}
                  className={`relative flex flex-col gap-2 rounded-2xl bg-card p-3 text-left ${oxidada ? 'ring-1 ring-amber-700/60' : ''} ${ox?.brilla ? 'shadow-[0_0_18px_rgba(255,138,51,0.45)] ring-1 ring-accent' : ''}`}
                >
                  <span
                    className={`absolute top-5 -left-[13px] h-3 w-3 rounded-full border-2 border-bg ${oxidada ? 'bg-amber-700' : nivel >= s.progresiones.length - 1 ? 'bg-accent' : nivel >= 0 ? 'bg-accent-soft' : abierta ? 'bg-muted' : 'bg-card-2'}`}
                    aria-hidden="true"
                  />
                  <div className="flex items-center gap-2">
                    <span className={`flex-1 text-sm font-semibold ${abierta || nivel >= 0 ? '' : 'text-muted'}`}>{s.nombre}</span>
                    {oxidada && <span className="rounded-full bg-amber-900/50 px-2 py-0.5 text-[10px] font-bold text-amber-300">OXIDADA · {ox!.dias} d</span>}
                    {ox?.brilla && <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-bold text-accent-soft">✦ DE VUELTA</span>}
                    {listo && <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-ink">SUBE</span>}
                    {!abierta && nivel < 0 && <span className="text-[11px] text-muted">Bloqueada</span>}
                  </div>
                  {/* cadena de progresiones */}
                  <div className="flex items-center" aria-label={`${nivel + 1} de ${s.progresiones.length} progresiones`}>
                    {s.progresiones.map((p, i) => (
                      <div key={p} className="flex flex-1 items-center last:flex-none">
                        <span
                          title={p}
                          className={`h-4 w-4 shrink-0 rounded-full ${i <= nivel ? 'bg-accent' : i === nivel + 1 && abierta ? 'border-2 border-accent bg-bg' : 'bg-card-2'}`}
                        />
                        {i < s.progresiones.length - 1 && <span className={`h-0.5 flex-1 ${i < nivel ? 'bg-accent' : 'bg-card-2'}`} />}
                      </div>
                    ))}
                  </div>
                  <span className="text-xs text-muted">
                    {nivel >= 0 ? `Ahora: ${s.progresiones[nivel]}` : `Empieza por: ${s.progresiones[0]}`}
                    {nivel < s.progresiones.length - 1 && nivel >= 0 && ` → ${s.progresiones[nivel + 1]}`}
                  </span>
                  {reqs.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {reqs.map((r) => {
                        const rs = getSkill(r.skillId)!
                        const ok = cumple(r.skillId, r.nivel)
                        return (
                          <span key={r.skillId} className={`rounded-full px-2 py-0.5 text-[11px] ${ok ? 'bg-accent/15 text-accent-soft' : 'bg-card-2 text-muted'}`}>
                            {ok ? '✓' : '○'} {rs.progresiones[r.nivel]}
                          </span>
                        )
                      })}
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      ))}
      <p className="m-0 px-1 text-xs text-muted">Las etiquetas indican qué conviene tener antes de empezar cada skill. Una skill sin practicar durante {DIAS_OXIDO} días se oxida; con una serie vuelve a brillar.</p>
    </div>
  )
}
