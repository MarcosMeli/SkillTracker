import { useState } from 'react'
import type { Nav } from '../App'
import { IconCheck, IconChevron } from '../components/Icons'
import { Bar } from '../components/Ring'
import { Header, Screen, Segmented } from '../components/ui'
import { BotonGuiaAgarres } from '../components/Tecnica'
import { useModulos } from '../components/Modulos'
import Arbol from '../components/Arbol'
import { catalogo, esMovilidad, GRUPOS, gruposDeSkill, movilidad } from '../lib/catalogo'
import { avanceSkill, listoParaAvanzar } from '../lib/progreso'
import { useEstado } from '../lib/store'
import type { GrupoId } from '../lib/types'

export default function Skills({ nav }: { nav: Nav }) {
  const estado = useEstado()
  const on = useModulos()
  const [filtro, setFiltro] = useState<GrupoId | 'todas' | 'movilidad'>('todas')
  const [vistaElegida, setVista] = useState<'lista' | 'arbol'>('lista')
  const vista = on('arbol') ? vistaElegida : 'lista'
  const lista = filtro === 'movilidad' ? movilidad : catalogo.skills.filter((s) => filtro === 'todas' || s.primarios.some((m) => catalogo.musculos[filtro].includes(m)))
  const desbloqueadas = catalogo.skills.filter((s) => avanceSkill(s, estado) >= 1).length

  return (
    <Screen>
      <Header titulo="Skills" derecha={<span className="text-sm text-muted">{desbloqueadas}/{catalogo.skills.length} completas</span>} />
      {on('arbol') && <Segmented
        opciones={[
          { id: 'lista', label: 'Lista' },
          { id: 'arbol', label: 'Árbol' },
        ]}
        valor={vista}
        onChange={setVista}
      />}
      {vista === 'arbol' ? (
        <Arbol estado={estado} nav={nav} />
      ) : (
      <>
      <div className="screen-span no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0">
        {[{ id: 'todas' as const, nombre: 'Todas' }, ...GRUPOS, ...(on('movilidad') ? [{ id: 'movilidad' as const, nombre: 'Movilidad' }] : [])].map((g) => (
          <button
            key={g.id}
            onClick={() => setFiltro(g.id)}
            aria-pressed={filtro === g.id}
            className={`h-8 shrink-0 rounded-full px-3.5 text-[13px] ${filtro === g.id ? 'bg-accent font-semibold text-accent-ink' : 'bg-card text-muted'}`}
          >
            {g.nombre}
          </button>
        ))}
      </div>
      <div className="screen-span flex flex-col gap-2 lg:grid lg:grid-cols-2 xl:grid-cols-3 min-[100rem]:grid-cols-4 lg:gap-3">
        {lista.map((s) => {
          const a = avanceSkill(s, estado)
          const m = estado.marcas[s.id]
          return (
            <button key={s.id} onClick={() => nav.abrirSkill(s.id)} className="flex flex-col gap-2 rounded-2xl bg-card px-3.5 py-3 text-left">
              <div className="flex items-center gap-2">
                <span className="flex-1 text-[15px] font-medium">{s.nombre}</span>
                {listoParaAvanzar(s, estado) && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-ink">SUBE DE NIVEL</span>}
                {a >= 1 && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-ink">
                    <IconCheck width={12} height={12} />
                  </span>
                )}
                <IconChevron className="text-muted" />
              </div>
              <div className="flex items-center gap-2">
                <Bar pct={Math.round(a * 100)} className="flex-1" />
                <span className="text-xs text-muted">
                  {m ? m.nivel + 1 : 0}/{s.progresiones.length}
                </span>
              </div>
              <span className="text-xs text-muted">
                {esMovilidad(s) ? 'Movilidad' : gruposDeSkill(s).map((g) => GRUPOS.find((x) => x.id === g)!.nombre).join(' · ')}
              </span>
            </button>
          )
        })}
      </div>
      {on('agarres') && <BotonGuiaAgarres />}
      </>
      )}
    </Screen>
  )
}
