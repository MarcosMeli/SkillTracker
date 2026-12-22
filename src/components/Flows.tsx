import { useEffect, useMemo, useRef, useState } from 'react'
import Sheet from './Sheet'
import { IconX } from './Icons'
import { catalogo, esMovilidad, getSkill, metricaNivel, unidad } from '../lib/catalogo'
import { guiaDe } from '../data/guias'
import { duracionFlow, lineaDeTiempo, textoDuracion } from '../lib/flows'
import { borrarFlow, guardarFlow, registrar } from '../lib/store'
import { decir, mantenerPantalla, pitido } from '../lib/voz'
import type { Estado, Flow, PasoFlow } from '../lib/types'

const esSegundos = (p: PasoFlow) => {
  const s = getSkill(p.skillId)
  return !!s && metricaNivel(s, p.nivel) === 'segundos'
}
const nombrePaso = (p: PasoFlow) => getSkill(p.skillId)?.progresiones[p.nivel] ?? p.skillId
const textoValor = (p: PasoFlow) => (esSegundos(p) ? `${p.valor} segundos` : `${p.valor} ${p.valor === 1 ? 'repetición' : 'repeticiones'}`)

/** Paso por defecto de una skill: tu nivel actual y la mitad de la meta de la guía (un flow no es para llegar al límite). */
function pasoNuevo(e: Estado, skillId: string): PasoFlow {
  const nivel = Math.max(0, e.marcas[skillId]?.nivel ?? 0)
  const s = getSkill(skillId)!
  const meta = guiaDe(skillId, nivel)?.meta ?? s.objetivo
  const seg = metricaNivel(s, nivel) === 'segundos'
  return { skillId, nivel, valor: seg ? Math.max(5, Math.round(meta / 2 / 5) * 5) : Math.max(1, Math.round(meta / 2)), descanso: 15 }
}

/** Flow de ejemplo con las skills que ya tienes empezadas (barra → fondo → core). */
function flowSugerido(e: Estado): Omit<Flow, 'id' | 'fecha'> | null {
  const ids = ['muscle-up', 'l-sit', 'handstand', 'front-lever', 'dominadas-prono', 'fondos'].filter((id) => e.marcas[id])
  if (ids.length < 2) return null
  return { nombre: 'Mi primer flow', pasos: ids.slice(0, 3).map((id) => pasoNuevo(e, id)) }
}

/** Tarjeta de flows en la rutina de hoy. */
export function TarjetaFlows({ estado }: { estado: Estado }) {
  const [editar, setEditar] = useState<Flow | 'nuevo' | null>(null)
  const [jugar, setJugar] = useState<Flow | null>(null)
  const flows = estado.flows ?? []
  const sugerido = useMemo(() => flowSugerido(estado), [estado])
  return (
    <>
      <div className="flex flex-col gap-2.5 rounded-2xl bg-card px-3.5 py-3">
        <div className="flex items-center gap-2">
          <div className="flex flex-1 flex-col">
            <span className="text-xs font-semibold text-accent-soft">FLOWS</span>
            <span className="text-sm">Encadena skills y la app te las va cantando por voz.</span>
          </div>
          <button onClick={() => setEditar('nuevo')} className="h-9 rounded-full bg-card-2 px-3.5 text-[13px] font-semibold">
            Nuevo
          </button>
        </div>
        {flows.map((f) => (
          <div key={f.id} className="flex items-center gap-2 rounded-xl bg-card-2 py-2 pr-2 pl-3">
            <button onClick={() => setEditar(f)} className="flex flex-1 flex-col text-left" aria-label={`Editar ${f.nombre}`}>
              <span className="text-sm font-semibold">{f.nombre}</span>
              <span className="text-xs text-muted">
                {f.pasos.length} pasos · ~{textoDuracion(duracionFlow(f, esSegundos))}
              </span>
            </button>
            <button onClick={() => setJugar(f)} className="h-9 rounded-full bg-accent px-4 text-[13px] font-semibold text-accent-ink">
              Empezar
            </button>
          </div>
        ))}
        {!flows.length && sugerido && (
          <button
            onClick={() => {
              guardarFlow(sugerido)
            }}
            className="text-left text-xs text-accent"
          >
            Crear uno con tus skills: {sugerido.pasos.map(nombrePaso).join(' → ')}
          </button>
        )}
      </div>
      {editar && <EditorFlow estado={estado} flow={editar === 'nuevo' ? null : editar} onClose={() => setEditar(null)} />}
      {jugar && <ReproductorFlow flow={jugar} onClose={() => setJugar(null)} />}
    </>
  )
}

function EditorFlow({ estado, flow, onClose }: { estado: Estado; flow: Flow | null; onClose: () => void }) {
  const [nombre, setNombre] = useState(flow?.nombre ?? '')
  const [pasos, setPasos] = useState<PasoFlow[]>(flow?.pasos ?? [])
  const skills = useMemo(() => catalogo.skills.filter((s) => !esMovilidad(s)), [])
  const cambiar = (i: number, p: Partial<PasoFlow>) => setPasos(pasos.map((x, j) => (j === i ? { ...x, ...p } : x)))
  const guardar = () => {
    guardarFlow({ id: flow?.id, nombre: nombre.trim() || 'Flow', pasos })
    onClose()
  }
  return (
    <Sheet titulo={flow ? 'Editar flow' : 'Nuevo flow'} onClose={onClose}>
      <input
        value={nombre}
        onChange={(e) => setNombre(e.target.value)}
        placeholder="Nombre (p. ej. Flow de barra)"
        aria-label="Nombre del flow"
        className="h-11 rounded-xl bg-card-2 px-3 text-[15px] outline-none focus:ring-2 focus:ring-accent"
      />
      {pasos.map((p, i) => {
        const s = getSkill(p.skillId)!
        const seg = esSegundos(p)
        return (
          <div key={i} className="flex flex-col gap-2 rounded-2xl bg-card-2 p-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-muted">PASO {i + 1}</span>
              <span className="flex-1" />
              <button aria-label="Subir" disabled={i === 0} onClick={() => setPasos(pasos.map((x, j) => (j === i - 1 ? pasos[i] : j === i ? pasos[i - 1] : x)))} className="h-8 w-8 rounded-full bg-chip disabled:opacity-30">↑</button>
              <button aria-label="Bajar" disabled={i === pasos.length - 1} onClick={() => setPasos(pasos.map((x, j) => (j === i + 1 ? pasos[i] : j === i ? pasos[i + 1] : x)))} className="h-8 w-8 rounded-full bg-chip disabled:opacity-30">↓</button>
              <button aria-label="Quitar paso" onClick={() => setPasos(pasos.filter((_, j) => j !== i))} className="flex h-8 w-8 items-center justify-center rounded-full bg-chip text-muted"><IconX width={14} height={14} /></button>
            </div>
            <select value={p.skillId} onChange={(e) => setPasos(pasos.map((x, j) => (j === i ? pasoNuevo(estado, e.target.value) : x)))} aria-label="Skill" className="h-11 rounded-xl bg-card px-3 text-[15px]">
              {skills.map((x) => (
                <option key={x.id} value={x.id}>{x.nombre}</option>
              ))}
            </select>
            <select
              value={p.nivel}
              onChange={(e) => {
                const nivel = Number(e.target.value)
                cambiar(i, { nivel, valor: pasoNuevo({ ...estado, marcas: { ...estado.marcas, [p.skillId]: { nivel, valor: 0, fecha: '' } } }, p.skillId).valor })
              }}
              aria-label="Progresión"
              className="h-11 rounded-xl bg-card px-3 text-[15px]"
            >
              {s.progresiones.map((x, n) => (
                <option key={x} value={n}>{x}</option>
              ))}
            </select>
            <div className="flex gap-3 text-sm">
              <label className="flex flex-1 items-center gap-2">
                <input type="number" inputMode="numeric" min={1} value={p.valor} onChange={(e) => cambiar(i, { valor: Math.max(1, Number(e.target.value) || 1) })} className="h-10 w-16 rounded-lg bg-card px-2 text-center" aria-label={seg ? 'Segundos' : 'Repeticiones'} />
                <span className="text-muted">{seg ? 'segundos' : 'reps'}</span>
              </label>
              <label className="flex flex-1 items-center gap-2">
                <input type="number" inputMode="numeric" min={0} value={p.descanso} onChange={(e) => cambiar(i, { descanso: Math.max(0, Number(e.target.value) || 0) })} className="h-10 w-16 rounded-lg bg-card px-2 text-center" aria-label="Descanso" />
                <span className="text-muted">s descanso</span>
              </label>
            </div>
          </div>
        )
      })}
      <button onClick={() => setPasos([...pasos, pasoNuevo(estado, pasos[pasos.length - 1]?.skillId ?? skills[0].id)])} className="h-11 rounded-2xl bg-card-2 text-sm font-semibold">
        + Añadir paso
      </button>
      <button onClick={guardar} disabled={!pasos.length} className="h-12 rounded-2xl bg-accent text-[15px] font-semibold text-accent-ink disabled:opacity-40">
        Guardar flow
      </button>
      {flow && (
        <button
          onClick={() => {
            borrarFlow(flow.id)
            onClose()
          }}
          className="h-11 text-sm text-red-400"
        >
          Borrar flow
        </button>
      )}
    </Sheet>
  )
}

/** Pantalla completa que canta el flow: cuenta atrás, el ejercicio, los segundos y el descanso. */
function ReproductorFlow({ flow, onClose }: { flow: Flow; onClose: () => void }) {
  const tl = useMemo(() => lineaDeTiempo(flow.pasos, esSegundos), [flow])
  const [i, setI] = useState(-1)
  const [resta, setResta] = useState(0)
  const [pausa, setPausa] = useState(false)
  const soltar = useRef<() => void>(() => {})
  const pausaRef = useRef(false)
  pausaRef.current = pausa
  const fin = i >= tl.length
  const ev = tl[i]
  const p = ev ? flow.pasos[ev.paso] : undefined

  useEffect(() => () => soltar.current(), [])

  // cada evento: anuncia por voz y, si tiene duración, cuenta atrás hasta pasar al siguiente
  useEffect(() => {
    if (i < 0) return
    if (i >= tl.length) {
      pitido(1320, 500)
      decir('¡Flow terminado! Buen trabajo')
      return
    }
    const e = tl[i]
    const paso = flow.pasos[e.paso]
    if (e.tipo === 'prep') decir(`Paso ${e.paso + 1} de ${flow.pasos.length}: ${nombrePaso(paso)}. ${textoValor(paso)}`)
    if (e.tipo === 'trabajo') {
      pitido(1200, 300)
      decir(e.dur ? '¡Ya!' : `¡Ya! ${textoValor(paso)}`)
    }
    if (e.tipo === 'descanso') decir(`Descansa ${e.dur} segundos. Siguiente: ${nombrePaso(flow.pasos[e.paso + 1])}`)
    if (!e.dur) return
    let restante = e.dur
    setResta(restante)
    const t = setInterval(() => {
      if (pausaRef.current) return
      restante -= 1
      setResta(restante)
      if (e.tipo === 'prep' && restante > 0) {
        pitido(660)
        decir(String(restante))
      } else if (e.tipo === 'trabajo' && restante > 0 && (restante <= 3 || (restante % 10 === 0 && e.dur > 15))) decir(String(restante))
      else if (e.tipo === 'descanso' && restante === 3) decir('Prepárate')
      if (restante <= 0) {
        clearInterval(t)
        setI((x) => x + 1)
      }
    }, 1000)
    return () => clearInterval(t)
  }, [i, tl, flow])

  const empezar = async () => {
    soltar.current = await mantenerPantalla()
    decir(`Flow ${flow.nombre}`)
    setI(0)
  }
  const guardar = () => {
    for (const x of flow.pasos) registrar(x.skillId, x.nivel, x.valor)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[55] flex flex-col bg-bg" role="dialog" aria-modal="true" aria-label={`Flow ${flow.nombre}`}>
      <div className="pt-safe flex items-center justify-between px-4">
        <div className="flex flex-col">
          <span className="text-xs font-semibold text-accent-soft">FLOW · {flow.nombre.toUpperCase()}</span>
          <span className="text-[15px] font-semibold">{fin ? 'Terminado' : ev ? `Paso ${ev.paso + 1} de ${flow.pasos.length}` : `${flow.pasos.length} pasos`}</span>
        </div>
        <button aria-label="Cerrar" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full bg-card-2 text-muted">
          <IconX />
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        {i < 0 && (
          <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-5 text-left text-[15px]">
            {flow.pasos.map((x, n) => (
              <li key={n}>
                {nombrePaso(x)} <span className="text-muted">· {x.valor} {esSegundos(x) ? 's' : unidad({ metrica: 'reps' }, x.valor)}</span>
              </li>
            ))}
          </ol>
        )}
        {ev && p && (
          <>
            <span className="text-sm font-semibold tracking-wide text-muted uppercase">{ev.tipo === 'prep' ? 'Prepárate' : ev.tipo === 'trabajo' ? '¡Ahora!' : 'Descanso'}</span>
            <span className="text-3xl font-bold">{ev.tipo === 'descanso' ? nombrePaso(flow.pasos[ev.paso + 1]) : nombrePaso(p)}</span>
            {ev.dur > 0 ? (
              <span className={`text-[110px] leading-none font-bold tabular-nums ${ev.tipo === 'trabajo' ? 'text-accent' : ''}`}>{resta}</span>
            ) : (
              <span className="text-[64px] leading-none font-bold text-accent tabular-nums">{p.valor}</span>
            )}
            <span className="text-muted">{ev.dur > 0 ? 'segundos' : unidad({ metrica: 'reps' }, p.valor)}</span>
          </>
        )}
        {fin && (
          <>
            <span className="text-3xl font-bold">¡Flow completo!</span>
            <span className="text-muted">¿Lo guardo en tu historial? Se registra cada paso con lo que tocaba.</span>
          </>
        )}
      </div>

      <div className="pb-safe flex flex-col gap-2 px-4 pb-4">
        {i < 0 && (
          <button onClick={empezar} className="h-14 rounded-2xl bg-accent text-base font-semibold text-accent-ink">
            Empezar
          </button>
        )}
        {ev?.tipo === 'trabajo' && ev.dur === 0 && (
          <button onClick={() => setI(i + 1)} className="h-16 rounded-2xl bg-accent text-lg font-bold text-accent-ink">
            ¡Hecho!
          </button>
        )}
        {ev && ev.dur > 0 && (
          <div className="flex gap-2">
            <button onClick={() => setPausa((x) => !x)} className="h-12 flex-1 rounded-2xl bg-card-2 text-sm font-semibold">
              {pausa ? 'Seguir' : 'Pausa'}
            </button>
            <button onClick={() => setI(i + 1)} className="h-12 flex-1 rounded-2xl bg-card-2 text-sm font-semibold">
              Saltar
            </button>
          </div>
        )}
        {fin && (
          <>
            <button onClick={guardar} className="h-14 rounded-2xl bg-accent text-base font-semibold text-accent-ink">
              Guardar en el historial
            </button>
            <button onClick={onClose} className="h-12 rounded-2xl bg-card-2 text-sm font-semibold">
              No guardar
            </button>
          </>
        )}
      </div>
    </div>
  )
}
