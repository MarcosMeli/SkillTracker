import { useEffect, useMemo, useRef, useState } from 'react'
import Sheet from './Sheet'
import { IconX } from './Icons'
import { catalogo, esMovilidad, getSkill, metricaNivel, unidad } from '../lib/catalogo'
import { guiaDe } from '../data/guias'
import { CONFIG_DEFECTO, duracionPlan, etiquetaModo, MODOS, planIntervalos, resultadoIntervalos, type ConfigIntervalo, type Segmento } from '../lib/intervalos'
import { registrar } from '../lib/store'
import { decir, mantenerPantalla, pitido } from '../lib/voz'
import type { Estado, ModoIntervalo } from '../lib/types'

interface Sesion {
  skillId: string
  nivel: number
  config: ConfigIntervalo
}

/** Tarjeta de modos EMOM / AMRAP / Tabata / escalera en la rutina de hoy. */
export function TarjetaIntervalos({ estado }: { estado: Estado }) {
  const [config, setConfig] = useState(false)
  const [sesion, setSesion] = useState<Sesion | null>(null)
  return (
    <>
      <button onClick={() => setConfig(true)} className="flex flex-col gap-0.5 rounded-2xl bg-card px-3.5 py-3 text-left">
        <span className="text-xs font-semibold text-accent-soft">EMOM · AMRAP · TABATA · ESCALERA</span>
        <span className="text-sm">Temporizador con voz que registra la sesión solo. Estilo CrossFit con tus skills.</span>
        <span className="text-xs text-accent">Elegir modo</span>
      </button>
      {config && (
        <ConfigSheet
          estado={estado}
          onClose={() => setConfig(false)}
          onEmpezar={(s) => {
            setConfig(false)
            setSesion(s)
          }}
        />
      )}
      {sesion && <Reproductor sesion={sesion} onClose={() => setSesion(null)} />}
    </>
  )
}

function ConfigSheet({ estado, onClose, onEmpezar }: { estado: Estado; onClose: () => void; onEmpezar: (s: Sesion) => void }) {
  const skills = useMemo(() => catalogo.skills.filter((s) => !esMovilidad(s)), [])
  const [skillId, setSkillId] = useState(() => estado.gtg?.skillId ?? (estado.marcas['dominadas-prono'] ? 'dominadas-prono' : skills[0].id))
  const s = getSkill(skillId)!
  const [nivel, setNivel] = useState(() => Math.max(0, estado.marcas[skillId]?.nivel ?? 0))
  const [modo, setModo] = useState<ModoIntervalo>('emom')
  const segundos = metricaNivel(s, nivel) === 'segundos'
  const [params, setParams] = useState(CONFIG_DEFECTO)
  const c = params[modo]
  const set = (p: Partial<typeof c>) => setParams({ ...params, [modo]: { ...c, ...p } })
  // objetivo por defecto: un tercio de lo que haces en el nivel (cómodo para repetir muchas veces)
  const sugerido = (n: number) => {
    const mejor = estado.historial.filter((r) => r.skillId === skillId && r.nivel === n).reduce((a, r) => Math.max(a, r.valor), 0)
    const base = mejor || guiaDe(skillId, n)?.meta || 6
    return Math.max(1, Math.round(base * 0.6))
  }
  const cambiarSkill = (id: string, n: number) => {
    setSkillId(id)
    setNivel(n)
    const sg = getSkill(id)!
    if (metricaNivel(sg, n) === 'segundos' && modo === 'escalera') setModo('emom')
  }
  const modoValido = modo !== 'escalera' || !segundos
  const plan = planIntervalos({ modo, ...c, objetivo: modo === 'tabata' ? 0 : c.objetivo })
  const unid = segundos ? 's' : 'reps'
  return (
    <Sheet titulo="Intervalos" onClose={onClose}>
      <div className="grid grid-cols-4 gap-1.5">
        {MODOS.filter((m) => !(m.id === 'escalera' && segundos)).map((m) => (
          <button key={m.id} onClick={() => setModo(m.id)} aria-pressed={modo === m.id} className={`h-10 rounded-xl text-[13px] font-semibold ${modo === m.id ? 'bg-accent text-accent-ink' : 'bg-card-2'}`}>
            {m.nombre}
          </button>
        ))}
      </div>
      <span className="-mt-2 text-xs text-muted">{MODOS.find((m) => m.id === modo)!.resumen}</span>
      <select value={skillId} onChange={(e) => cambiarSkill(e.target.value, Math.max(0, estado.marcas[e.target.value]?.nivel ?? 0))} aria-label="Skill" className="h-11 rounded-xl bg-card-2 px-3 text-[15px]">
        {skills.map((x) => (
          <option key={x.id} value={x.id}>{x.nombre}</option>
        ))}
      </select>
      <select value={nivel} onChange={(e) => cambiarSkill(skillId, Number(e.target.value))} aria-label="Progresión" className="h-11 rounded-xl bg-card-2 px-3 text-[15px]">
        {s.progresiones.map((x, i) => (
          <option key={x} value={i}>{x}</option>
        ))}
      </select>
      {(modo === 'emom' || modo === 'amrap') && (
        <Campo label="Minutos" valor={c.minutos} min={1} max={60} onChange={(v) => set({ minutos: v })} />
      )}
      {(modo === 'emom' || modo === 'amrap') && (
        <Campo label={modo === 'emom' ? `${unid} por minuto` : `${unid} por ronda`} valor={c.objetivo} min={1} max={200} onChange={(v) => set({ objetivo: v })} ayuda={`Sugerido: ${sugerido(nivel)}`} />
      )}
      {modo === 'escalera' && (
        <>
          <Campo label="Peldaño máximo" valor={c.objetivo} min={2} max={30} onChange={(v) => set({ objetivo: v })} />
          <Campo label="Descanso entre peldaños (s)" valor={c.descanso} min={0} max={300} onChange={(v) => set({ descanso: v })} />
        </>
      )}
      <span className="text-xs text-muted">Duración aproximada: {Math.ceil(duracionPlan(plan) / 60) || '~'} min{modo === 'escalera' ? ' (más lo que tardes en cada peldaño)' : ''}.</span>
      <button
        onClick={() => onEmpezar({ skillId, nivel, config: { modo, ...c, objetivo: modo === 'tabata' ? 0 : c.objetivo } })}
        disabled={!modoValido}
        className="h-12 rounded-2xl bg-accent text-[15px] font-semibold text-accent-ink disabled:opacity-40"
      >
        Empezar {etiquetaModo(modo)}
      </button>
    </Sheet>
  )
}

function Campo({ label, valor, min, max, onChange, ayuda }: { label: string; valor: number; min: number; max: number; onChange: (v: number) => void; ayuda?: string }) {
  return (
    <label className="flex items-center gap-3 text-sm">
      <span className="flex flex-1 flex-col">
        {label}
        {ayuda && <span className="text-xs text-muted">{ayuda}</span>}
      </span>
      <button aria-label={`Menos ${label}`} onClick={() => onChange(Math.max(min, valor - 1))} className="h-10 w-10 rounded-full bg-card-2 text-lg">−</button>
      <input type="number" inputMode="numeric" value={valor} min={min} max={max} onChange={(e) => onChange(Math.min(max, Math.max(min, Number(e.target.value) || min)))} className="h-10 w-16 rounded-lg bg-card-2 text-center" />
      <button aria-label={`Más ${label}`} onClick={() => onChange(Math.min(max, valor + 1))} className="h-10 w-10 rounded-full bg-card-2 text-lg">+</button>
    </label>
  )
}

function Reproductor({ sesion, onClose }: { sesion: Sesion; onClose: () => void }) {
  const { skillId, nivel, config } = sesion
  const s = getSkill(skillId)!
  const segundos = metricaNivel(s, nivel) === 'segundos'
  const plan = useMemo<Segmento[]>(() => planIntervalos(config), [config])
  const [i, setI] = useState(-1)
  const [resta, setResta] = useState(0)
  const [hecho, setHecho] = useState<number[]>([])
  const [contador, setContador] = useState(0)
  const [rondaHecha, setRondaHecha] = useState(false)
  const [pausa, setPausa] = useState(false)
  const [guardado, setGuardado] = useState(false)
  const soltar = useRef<() => void>(() => {})
  const pausaRef = useRef(false)
  pausaRef.current = pausa
  const contadorRef = useRef(0)
  contadorRef.current = contador
  const fin = i >= plan.length
  const seg = plan[i]
  const nombre = s.progresiones[nivel]
  const u = (n: number) => (segundos ? 'segundos' : n === 1 ? 'repetición' : 'repeticiones')

  useEffect(() => () => soltar.current(), [])

  const avanzar = () => setI((x) => x + 1)
  const terminar = () => setI(plan.length)

  useEffect(() => {
    if (i < 0) return
    if (i >= plan.length) {
      pitido(1320, 500)
      decir('¡Sesión terminada! Buen trabajo')
      return
    }
    const e = plan[i]
    setContador(0)
    setRondaHecha(false)
    // anuncio de cada segmento
    if (e.tipo === 'prep') decir(`${etiquetaModo(config.modo)}. ${nombre}. Prepárate`)
    else if (e.tipo === 'descanso') decir('Descanso')
    else {
      pitido(1200, 300)
      if (config.modo === 'emom') decir(`Minuto ${e.ronda}. ${e.reps} ${u(e.reps)}`)
      else if (config.modo === 'tabata') decir(`Ronda ${e.ronda}`)
      else if (config.modo === 'escalera') decir(`${e.reps} ${u(e.reps)}`)
      else decir(`¡Ya! ${config.minutos} minutos`)
    }
    if (!e.dur) return
    let restante = e.dur
    setResta(restante)
    const t = setInterval(() => {
      if (pausaRef.current) return
      restante -= 1
      setResta(restante)
      const largo = e.dur >= 60
      if (restante <= 3 && restante > 0) pitido(restante === 1 ? 990 : 660, 120)
      if (e.tipo === 'prep' && restante > 0 && restante <= 3) decir(String(restante))
      if (config.modo === 'amrap' && e.tipo === 'trabajo') {
        if (restante === Math.floor(e.dur / 2)) decir('Mitad del tiempo')
        else if (restante === 60 && largo) decir('Último minuto')
        else if (restante === 10) decir('Diez segundos')
      }
      if (config.modo === 'emom' && restante === 10 && e.tipo === 'trabajo') decir('Diez segundos')
      if (restante <= 0) {
        clearInterval(t)
        // tabata con reps: lo contado en el intervalo se guarda al acabar
        if (config.modo === 'tabata' && e.tipo === 'trabajo' && !segundos && contadorRef.current > 0) setHecho((h) => [...h, contadorRef.current])
        avanzar()
      }
    }, 1000)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, plan])

  const empezar = async () => {
    soltar.current = await mantenerPantalla()
    setI(0)
  }
  const resultado = resultadoIntervalos(hecho)

  /** Marca la ronda actual como hecha con el valor dado. */
  const hecha = (v: number) => {
    setHecho((h) => [...h, v])
    setRondaHecha(true)
    pitido(880, 120)
    if (config.modo === 'escalera') avanzar()
  }

  const guardar = () => {
    if (resultado.mejor > 0) registrar(skillId, nivel, resultado.mejor, { modo: config.modo, total: resultado.total })
    setGuardado(true)
    onClose()
  }

  const etiquetaSeg = seg?.tipo === 'prep' ? 'Prepárate' : seg?.tipo === 'descanso' ? 'Descanso' : config.modo === 'emom' ? `Minuto ${seg?.ronda} de ${config.minutos}` : config.modo === 'tabata' ? `Ronda ${seg?.ronda} de 8` : config.modo === 'escalera' ? `Peldaño ${seg?.ronda}` : 'AMRAP'
  const mm = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`

  return (
    <div className="fixed inset-0 z-[55] flex flex-col bg-bg" role="dialog" aria-modal="true" aria-label={`Sesión ${etiquetaModo(config.modo)}`}>
      <div className="pt-safe flex items-center justify-between px-4">
        <div className="flex flex-col">
          <span className="text-xs font-semibold text-accent-soft">{etiquetaModo(config.modo).toUpperCase()}</span>
          <span className="text-[15px] font-semibold">{nombre}</span>
        </div>
        <button aria-label="Cerrar" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full bg-card-2 text-muted">
          <IconX />
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        {i < 0 && <span className="text-muted">{MODOS.find((m) => m.id === config.modo)!.resumen}</span>}
        {seg && (
          <>
            <span className="text-sm font-semibold tracking-wide text-muted uppercase">{etiquetaSeg}</span>
            {seg.dur > 0 ? (
              <span className={`leading-none font-bold tabular-nums ${seg.dur >= 60 ? 'text-[88px]' : 'text-[120px]'} ${seg.tipo === 'trabajo' ? 'text-accent' : ''}`}>{seg.dur >= 60 ? mm(resta) : resta}</span>
            ) : (
              <span className="text-[96px] leading-none font-bold text-accent tabular-nums">{seg.reps}</span>
            )}
            {seg.tipo === 'trabajo' && config.modo === 'emom' && <span className="text-lg">{seg.reps} {segundos ? 's' : 'reps'} y descansa lo que sobre</span>}
            {seg.tipo === 'trabajo' && config.modo === 'amrap' && (
              <span className="text-lg">
                {resultado.rondas} {resultado.rondas === 1 ? 'ronda' : 'rondas'} · {resultado.total} {segundos ? 's' : 'reps'}
              </span>
            )}
            {seg.tipo === 'trabajo' && config.modo === 'tabata' && !segundos && <span className="text-5xl font-bold tabular-nums">{contador}</span>}
            {seg.tipo === 'trabajo' && config.modo === 'escalera' && <span className="text-lg">{segundos ? 's' : unidad({ metrica: 'reps' }, seg.reps)}</span>}
            {seg.tipo === 'descanso' && config.modo === 'escalera' && <span className="text-muted">Siguiente: {plan[i + 1]?.reps} reps</span>}
          </>
        )}
        {fin && (
          <>
            <span className="text-3xl font-bold">¡Sesión completa!</span>
            <span className="text-lg">
              {resultado.rondas} {resultado.rondas === 1 ? 'ronda' : 'rondas'} · {resultado.total} {segundos ? 'segundos' : 'repeticiones'}
            </span>
            <span className="text-sm text-muted">Se registra como serie de {resultado.mejor} {segundos ? 's' : 'reps'} (tu mejor serie), con el total anotado en el historial.</span>
          </>
        )}
      </div>

      <div className="pb-safe flex flex-col gap-2 px-4 pb-4">
        {i < 0 && (
          <button onClick={empezar} className="h-14 rounded-2xl bg-accent text-base font-semibold text-accent-ink">
            Empezar
          </button>
        )}
        {seg?.tipo === 'trabajo' && config.modo === 'tabata' && !segundos && (
          <button onClick={() => setContador((c) => c + 1)} className="h-20 rounded-2xl bg-accent text-xl font-bold text-accent-ink active:scale-[0.98]">
            +1 rep
          </button>
        )}
        {seg?.tipo === 'trabajo' && config.modo === 'tabata' && segundos && (
          <button onClick={() => !rondaHecha && hecha(seg.dur)} disabled={rondaHecha} className="h-16 rounded-2xl bg-accent text-lg font-bold text-accent-ink disabled:opacity-40">
            {rondaHecha ? 'Hecha' : '¡Aguanté!'}
          </button>
        )}
        {seg?.tipo === 'trabajo' && config.modo === 'emom' && (
          <button onClick={() => !rondaHecha && hecha(seg.reps)} disabled={rondaHecha} className="h-16 rounded-2xl bg-accent text-lg font-bold text-accent-ink disabled:opacity-40">
            {rondaHecha ? 'Hecho: descansa' : '¡Hecho!'}
          </button>
        )}
        {seg?.tipo === 'trabajo' && config.modo === 'amrap' && (
          <button onClick={() => hecha(config.objetivo)} className="h-16 rounded-2xl bg-accent text-lg font-bold text-accent-ink active:scale-[0.98]">
            Ronda hecha (+{config.objetivo})
          </button>
        )}
        {seg?.tipo === 'trabajo' && config.modo === 'escalera' && (
          <>
            <button onClick={() => hecha(seg.reps)} className="h-16 rounded-2xl bg-accent text-lg font-bold text-accent-ink">
              ¡Hecho!
            </button>
            <button onClick={terminar} className="h-11 rounded-2xl bg-card-2 text-sm font-semibold">
              No llego: terminar escalera
            </button>
          </>
        )}
        {seg && seg.dur > 0 && (
          <div className="flex gap-2">
            <button onClick={() => setPausa((x) => !x)} className="h-12 flex-1 rounded-2xl bg-card-2 text-sm font-semibold">
              {pausa ? 'Seguir' : 'Pausa'}
            </button>
            {config.modo === 'amrap' && seg.tipo === 'trabajo' && (
              <button onClick={terminar} className="h-12 flex-1 rounded-2xl bg-card-2 text-sm font-semibold">
                Terminar ya
              </button>
            )}
          </div>
        )}
        {fin && (
          <>
            <button onClick={guardar} disabled={guardado || resultado.mejor === 0} className="h-14 rounded-2xl bg-accent text-base font-semibold text-accent-ink disabled:opacity-40">
              {resultado.mejor === 0 ? 'Nada que guardar' : 'Guardar en el historial'}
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
