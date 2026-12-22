import { esMovilidad, getSkill } from '../lib/catalogo'
import { skillsOxidadas } from '../lib/oxido'
import type { Estado } from '../lib/types'

/** Skills que llevas semanas sin practicar: una serie y vuelven a brillar en el árbol. */
export default function TarjetaOxido({ estado, onRegistrar }: { estado: Estado; onRegistrar: (skillId: string, nivel: number) => void }) {
  const lista = skillsOxidadas(
    estado,
    Object.keys(estado.marcas).filter((id) => !esMovilidad(getSkill(id))),
  ).slice(0, 3)
  if (!lista.length) return null
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-card px-3.5 py-3">
      <span className="text-xs font-semibold text-amber-300">SE ESTÁN OXIDANDO</span>
      {lista.map((o) => {
        const s = getSkill(o.skillId)!
        const nivel = estado.marcas[o.skillId].nivel
        return (
          <div key={o.skillId} className="flex items-center gap-2">
            <span className="flex flex-1 flex-col">
              <span className="text-sm">{s.progresiones[nivel]}</span>
              <span className="text-xs text-muted">
                {s.nombre} · {o.dias} días sin practicar
              </span>
            </span>
            <button onClick={() => onRegistrar(o.skillId, nivel)} className="h-9 rounded-full bg-card-2 px-3.5 text-[13px] font-semibold">
              Una serie
            </button>
          </div>
        )
      })}
    </div>
  )
}
