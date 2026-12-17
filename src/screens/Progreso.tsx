import { useMemo, useState } from 'react'
import type { Nav } from '../App'
import Body from '../components/Body'
import { IconChevron, IconTrash } from '../components/Icons'
import Ring, { Bar } from '../components/Ring'
import { Card, Header, SectionTitle, Screen, Segmented, fechaCorta } from '../components/ui'
import { catalogo, getSkill, GRUPOS, metricaNivel, MUSCULO_NOMBRE, unidad } from '../lib/catalogo'
import { avanceSkill, listoParaAvanzar, porcentajePorGrupo, porcentajePorMusculo, porcentajeTotal, siguienteObjetivo } from '../lib/progreso'
import { borrarRegistro, useEstado } from '../lib/store'
import type { GrupoId } from '../lib/types'

type Seg = 'cuerpo' | 'skills' | 'historial'

export default function Progreso({ nav }: { nav: Nav }) {
  const [seg, setSeg] = useState<Seg>('cuerpo')
  return (
    <Screen>
      <Header
        titulo="Progreso"
        derecha={
          <button onClick={() => nav.irA('perfil')} aria-label="Perfil" className="flex h-9 w-9 items-center justify-center rounded-full bg-card-2 text-[15px] font-semibold">
            M
          </button>
        }
      />
      <Segmented
        opciones={[
          { id: 'cuerpo', label: 'Cuerpo' },
          { id: 'skills', label: 'Skills' },
          { id: 'historial', label: 'Historial' },
        ]}
        valor={seg}
        onChange={setSeg}
      />
      {seg === 'cuerpo' && <Cuerpo nav={nav} />}
      {seg === 'skills' && <MisSkills nav={nav} />}
      {seg === 'historial' && <Historial nav={nav} />}
    </Screen>
  )
}

function Cuerpo({ nav }: { nav: Nav }) {
  const estado = useEstado()
  const pg = useMemo(() => porcentajePorGrupo(estado), [estado])
  const pm = useMemo(() => porcentajePorMusculo(estado), [estado])
  const total = useMemo(() => porcentajeTotal(estado), [estado])
  const obj = useMemo(() => siguienteObjetivo(estado), [estado])
  const [sel, setSel] = useState<GrupoId | null>(null)
  const ultimas = estado.historial.slice(0, 4)
  const toggle = (g: GrupoId) => setSel((s) => (s === g ? null : g))

  return (
    <>
      <Card className="flex items-center gap-2 rounded-[20px] p-3.5">
        <Body pct={pg} width={170} seleccionado={sel} onSelect={toggle} />
        <div className="flex flex-1 flex-col items-center gap-2.5">
          <Ring pct={total} />
          <span className="text-center text-[13px] text-muted">
            del cuerpo
            <br />
            desbloqueado
          </span>
        </div>
      </Card>

      <div className="grid grid-cols-3 gap-2">
        {GRUPOS.map((g) => (
          <button
            key={g.id}
            onClick={() => toggle(g.id)}
            aria-pressed={sel === g.id}
            className={`flex flex-col gap-0.5 rounded-[14px] px-3 py-2.5 text-left transition-colors ${sel === g.id ? 'bg-card-2 ring-1 ring-accent' : 'bg-card'}`}
          >
            <span className="text-xs text-muted">{g.nombre}</span>
            <span className="text-lg font-bold">{pg[g.id]}%</span>
          </button>
        ))}
      </div>

      {sel && (
        <Card className="anim-fade flex flex-col gap-2.5 p-3.5">
          <span className="text-xs font-semibold tracking-wide text-muted uppercase">Músculos · {GRUPOS.find((g) => g.id === sel)?.nombre}</span>
          {catalogo.musculos[sel].filter((m) => pm[m] !== undefined).map((m) => (
            <div key={m} className="flex flex-col gap-1">
              <div className="flex justify-between text-[13px]">
                <span>{MUSCULO_NOMBRE[m] ?? m}</span>
                <span className="font-semibold">{pm[m]}%</span>
              </div>
              <Bar pct={pm[m]} />
            </div>
          ))}
        </Card>
      )}

      {obj && (
        <div className="flex items-center gap-3 rounded-2xl bg-goal px-3.5 py-3">
          <button onClick={() => nav.abrirSkill(obj.skill.id)} className="flex flex-1 flex-col gap-0.5 text-left">
            <span className="text-xs font-semibold text-accent-soft">SIGUIENTE OBJETIVO</span>
            <span className="text-[15px] font-semibold">
              {obj.skill.progresiones[obj.nivel]} · {obj.meta} {unidad(obj, obj.meta)}
            </span>
            <span className="text-xs text-goal-fg">
              {obj.skill.nombre} · suma a {obj.grupos.map((g) => GRUPOS.find((x) => x.id === g)!.nombre.toLowerCase()).join(', ')}
            </span>
          </button>
          <button
            onClick={() => nav.registrar(obj.skill.id, obj.nivel)}
            className="h-9 rounded-full bg-accent px-3.5 text-[13px] font-semibold text-accent-ink"
          >
            Empezar
          </button>
        </div>
      )}

      <SectionTitle>Últimas marcas</SectionTitle>
      <Card className="flex flex-col">
        {ultimas.length === 0 && <p className="m-0 p-4 text-sm text-muted">Todavía no registraste nada. Toca + para empezar.</p>}
        {ultimas.map((r, i) => {
          const s = getSkill(r.skillId)
          if (!s) return null
          return (
            <button
              key={r.id}
              onClick={() => nav.abrirSkill(s.id)}
              className={`flex items-center gap-3 px-3.5 py-2.5 text-left ${i < ultimas.length - 1 ? 'border-b border-card-2' : ''}`}
            >
              <span className="flex flex-1 flex-col">
                <span className="text-sm">{s.nombre}</span>
                <span className="text-xs text-muted">{s.progresiones[r.nivel]}</span>
              </span>
              <span className="text-sm font-semibold">
                {r.valor} {unidad({ metrica: metricaNivel(s, r.nivel) }, r.valor)}
              </span>
            </button>
          )
        })}
      </Card>
    </>
  )
}

function MisSkills({ nav }: { nav: Nav }) {
  const estado = useEstado()
  const mias = catalogo.skills.filter((s) => estado.marcas[s.id]).sort((a, b) => avanceSkill(b, estado) - avanceSkill(a, estado))
  return (
    <Card className="flex flex-col">
      {mias.length === 0 && <p className="m-0 p-4 text-sm text-muted">Aún no desbloqueaste skills.</p>}
      {mias.map((s, i) => {
        const m = estado.marcas[s.id]
        const pct = Math.round(avanceSkill(s, estado) * 100)
        return (
          <button key={s.id} onClick={() => nav.abrirSkill(s.id)} className={`flex flex-col gap-2 px-3.5 py-3 text-left ${i < mias.length - 1 ? 'border-b border-card-2' : ''}`}>
            <div className="flex items-center gap-2">
              <span className="flex-1 text-[15px] font-medium">{s.nombre}</span>
              {listoParaAvanzar(s, estado) && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-ink">SUBE DE NIVEL</span>}
              {m.valor > 0 && (
                <span className="text-sm font-semibold">
                  {m.valor} {unidad({ metrica: metricaNivel(s, m.nivel) }, m.valor)}
                </span>
              )}
              <IconChevron className="text-muted" />
            </div>
            <div className="flex items-center gap-2">
              <Bar pct={pct} className="flex-1" />
              <span className="w-24 truncate text-right text-xs text-muted">{s.progresiones[m.nivel]}</span>
            </div>
          </button>
        )
      })}
    </Card>
  )
}

function Historial({ nav }: { nav: Nav }) {
  const estado = useEstado()
  const grupos = new Map<string, typeof estado.historial>()
  for (const r of estado.historial) {
    const k = fechaCorta(r.fecha)
    if (!grupos.has(k)) grupos.set(k, [])
    grupos.get(k)!.push(r)
  }
  if (estado.historial.length === 0) return <p className="text-sm text-muted">Sin registros todavía.</p>
  return (
    <div className="flex flex-col gap-3">
      {[...grupos.entries()].map(([dia, rs]) => (
        <div key={dia} className="flex flex-col gap-1.5">
          <span className="px-1 text-xs font-semibold text-muted uppercase">{dia}</span>
          <Card className="flex flex-col">
            {rs.map((r, i) => {
              const s = getSkill(r.skillId)
              if (!s) return null
              return (
                <div key={r.id} className={`flex items-center gap-3 py-2.5 pr-2 pl-3.5 ${i < rs.length - 1 ? 'border-b border-card-2' : ''}`}>
                  <button onClick={() => nav.abrirSkill(s.id)} className="flex flex-1 flex-col text-left">
                    <span className="text-sm">{s.nombre}</span>
                    <span className="text-xs text-muted">{s.progresiones[r.nivel]}</span>
                  </button>
                  <span className="text-sm font-semibold">
                    {r.valor} {unidad({ metrica: metricaNivel(s, r.nivel) }, r.valor)}
                  </span>
                  <button aria-label="Borrar registro" onClick={() => confirm('¿Borrar este registro?') && borrarRegistro(r.id)} className="flex h-9 w-9 items-center justify-center text-muted">
                    <IconTrash />
                  </button>
                </div>
              )
            })}
          </Card>
        </div>
      ))}
    </div>
  )
}
