import { useEffect, useRef, useState } from 'react'
import Sheet from './Sheet'
import { IconCheck } from './Icons'
import { Card, SectionTitle } from './ui'
import { getSkill, unidad } from '../lib/catalogo'
import { salidaDe } from '../data/salidas'
import { ofertaBajada, skillsCercanas, type OfertaBajada } from '../lib/entreno'
import { queFalta } from '../lib/faltan'
import { fuerzaConPeso } from '../lib/fuerza'
import { calcularReto, estadoReto, lunesDe } from '../lib/reto'
import { HORA_BALANCE, HORA_INICIO, icsAvisosReto, proximoAviso, textoAviso } from '../lib/avisosReto'
import { pedirPermiso, permisoNotificaciones, type PermisoNoti } from '../lib/notificaciones'
import { activarPush, actualizarTextosPush, desactivarPush, pushActivo, pushDisponible } from '../lib/push'
import { guardarReto, pesoActual, registrar } from '../lib/store'
import { decir, pitido } from '../lib/voz'
import type { Bloque } from '../lib/rutina'
import type { Estado } from '../lib/types'

/** Avisos del reto: notificación local el lunes y el domingo (con la app abierta o en segundo plano). */
export function useAvisosReto(estado: Estado, activo: boolean) {
  const [tick, setTick] = useState(0)
  const ref = useRef(estado)
  ref.current = estado
  useEffect(() => {
    if (!activo || permisoNotificaciones() !== 'granted' || pushActivo()) return
    const a = proximoAviso()
    const clave = `skilltracker:aviso-reto:${a.cuando.toISOString()}`
    const t = setTimeout(async () => {
      if (localStorage.getItem(clave)) return setTick((x) => x + 1)
      localStorage.setItem(clave, '1')
      const { titulo, texto } = textoAviso(ref.current, a)
      const reg = await navigator.serviceWorker.ready
      reg.showNotification(titulo, { body: texto, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'reto-' + a.tipo, data: { url: reg.scope } })
      setTick((x) => x + 1)
    }, Math.min(a.cuando.getTime() - Date.now() + 500, 2 ** 31 - 1))
    return () => clearTimeout(t)
  }, [activo, tick])
}

/** Deja al día en el servidor los textos de los avisos push (reps hechas, reto nuevo…). */
export function useTextosPush(estado: Estado, activo: boolean) {
  useEffect(() => {
    if (!activo || !pushActivo()) return
    const t = setTimeout(() => void actualizarTextosPush(estado), 4000)
    return () => clearTimeout(t)
  }, [estado, activo])
}

function AvisosReto({ estado }: { estado: Estado }) {
  const [permiso, setPermiso] = useState<PermisoNoti>(() => permisoNotificaciones())
  const [push, setPush] = useState(pushActivo)
  const [msg, setMsg] = useState<string | null>(null)
  const activar = async () => {
    const p = permiso === 'default' ? await pedirPermiso() : permiso
    setPermiso(p)
    if (p !== 'granted' || !pushDisponible) return
    const r = await activarPush(estado)
    setPush(r === 'ok')
    setMsg(r === 'sin-sesion' ? 'Para recibirlos con la app cerrada, inicia sesión en Perfil › Sincronización y vuelve a tocar.' : r === 'error' ? 'No se pudo activar el push; los avisos seguirán con la app abierta.' : null)
  }
  const descargar = () => {
    const url = new URL('./', document.baseURI).href
    const blob = new Blob([icsAvisosReto(url)], { type: 'text/calendar' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'reto-semanal.ics'
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const dia = `lunes ${HORA_INICIO}:00 y domingo ${HORA_BALANCE}:00`
  return (
    <div className="flex flex-col gap-1.5 border-t border-card-2 pt-2">
      {permiso === 'granted' ? (
        <>
          <span className="text-xs text-muted">Avisos activados: {dia}{push ? ', también con la app cerrada (push).' : '.'}</span>
          {pushDisponible && !push && (
            <button onClick={activar} className="self-start text-xs font-semibold text-accent">
              Recibirlos también con la app cerrada
            </button>
          )}
          {push && (
            <button onClick={async () => { await desactivarPush(); setPush(false) }} className="self-start text-xs text-muted underline">
              Quitar el push de este dispositivo
            </button>
          )}
          {msg && <span className="text-xs text-red-300">{msg}</span>}
        </>
      ) : permiso === 'default' ? (
        <button onClick={activar} className="self-start text-xs font-semibold text-accent">
          Activar avisos ({dia})
        </button>
      ) : (
        <span className="text-xs text-muted">{permiso === 'denied' ? 'Notificaciones bloqueadas en el navegador.' : 'Este navegador no admite notificaciones (en iPhone, instala la app en el inicio).'}</span>
      )}
      <button onClick={descargar} className="self-start text-xs text-muted underline">
        Avisos en el calendario (suenan aunque la app esté cerrada)
      </button>
    </div>
  )
}

/** Reto de la semana: total de reps en tu ejercicio más atrasado, repartido como quieras. */
export function TarjetaReto({ estado, onRegistrar }: { estado: Estado; onRegistrar: (skillId: string, nivel: number) => void }) {
  const e = estadoReto(estado)
  // el reto se fija una vez al empezar la semana, para que no cambie a medida que mejoras
  useEffect(() => {
    if (e) return
    const nuevo = calcularReto(estado)
    if (nuevo) guardarReto(lunesDe(new Date()), nuevo)
  }, [e, estado])
  const skill = e ? getSkill(e.reto.skillId) : undefined
  if (!e || !skill) return null
  const u = unidad({ metrica: 'reps' }, e.reto.meta)
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-goal px-3.5 py-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold text-accent-soft">RETO DE LA SEMANA · {skill.nombre.toUpperCase()}</span>
        {e.racha > 0 && <span className="text-xs text-muted">{e.racha} {e.racha === 1 ? 'semana' : 'semanas'} seguidas</span>}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-3xl font-bold tabular-nums">{e.hecho}</span>
        <span className="text-sm text-muted">
          / {e.reto.meta} {u}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-track" role="progressbar" aria-valuenow={Math.round(e.pct * 100)} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full bg-accent transition-[width]" style={{ width: `${e.pct * 100}%` }} />
      </div>
      {e.cumplido ? (
        <span className="flex items-center gap-1.5 text-sm font-semibold text-accent-soft">
          <IconCheck width={14} height={14} /> ¡Reto cumplido! Lo que sumes ya es de más.
        </span>
      ) : (
        <>
          <span className="text-[13px] text-muted">
            Tu ejercicio más atrasado. Reparte las reps como quieras: {e.diasRestantes === 1 ? 'hoy es el último día' : `quedan ${e.diasRestantes} días`}, unas {e.porDia} al día. Cuentan todas tus series de {skill.nombre.toLowerCase()}.
          </span>
          <button onClick={() => onRegistrar(skill.id, e.reto.nivel)} className="h-9 self-start rounded-full bg-accent px-4 text-[13px] font-semibold text-accent-ink">
            Registrar serie
          </button>
        </>
      )}
      <AvisosReto estado={estado} />
    </div>
  )
}

/** Terminar una serie floja con el paso anterior. */
export function BajarSheet({ bloque, hecho, oferta, onClose }: { bloque: Bloque; hecho: number; oferta: OfertaBajada; onClose: () => void }) {
  const [valor, setValor] = useState(oferta.objetivo)
  const paso = oferta.metrica === 'segundos' ? 5 : 1
  const u = unidad({ metrica: oferta.metrica }, valor)
  return (
    <Sheet titulo="¿Terminas la serie más fácil?" onClose={onClose}>
      <p className="m-0 text-sm text-muted">
        Te quedaste en {hecho} de {bloque.meta} {unidad({ metrica: bloque.metrica }, bloque.meta)} en <b className="text-fg">{bloque.skill.progresiones[bloque.nivel]}</b>. Para sumar volumen de calidad, termina con el paso anterior:
      </p>
      <div className="flex flex-col gap-2 rounded-2xl bg-card-2 p-3.5">
        <span className="text-[15px] font-semibold">{oferta.nombre}</span>
        <div className="flex items-center gap-3">
          <button aria-label="Menos" onClick={() => setValor((v) => Math.max(paso, v - paso))} className="h-10 w-10 rounded-lg bg-card text-lg">−</button>
          <span className="w-20 text-center text-lg font-semibold">{valor} {u}</span>
          <button aria-label="Más" onClick={() => setValor((v) => v + paso)} className="h-10 w-10 rounded-lg bg-card text-lg">+</button>
        </div>
      </div>
      <div className="flex gap-2 pb-2">
        <button onClick={onClose} className="h-12 flex-1 rounded-xl bg-card-2 text-sm font-semibold">No, gracias</button>
        <button
          onClick={() => {
            registrar(bloque.skill.id, oferta.nivel, valor)
            onClose()
          }}
          className="h-12 flex-[2] rounded-xl bg-accent text-sm font-semibold text-accent-ink"
        >
          Registrar {valor} {u}
        </button>
      </div>
    </Sheet>
  )
}

export { ofertaBajada }

/** Serie partida en mini series con pausas cortas. Al acabar devuelve el total. */
export function ClusterSheet({ bloque, partes, pausa, onFin, onClose }: { bloque: Bloque; partes: number[]; pausa: number; onFin: (total: number) => void; onClose: () => void }) {
  const [i, setI] = useState(0)
  const [resto, setResto] = useState(0)
  const fin = useRef(0)
  useEffect(() => {
    if (resto <= 0) return
    const t = setInterval(() => {
      const r = Math.max(0, Math.ceil((fin.current - Date.now()) / 1000))
      setResto(r)
      if (r === 0) {
        pitido(1000, 250)
        decir('Siguiente mini serie')
      }
    }, 250)
    return () => clearInterval(t)
  }, [resto > 0]) // eslint-disable-line react-hooks/exhaustive-deps
  const hecha = () => {
    if (i + 1 >= partes.length) return onFin(partes.reduce((a, b) => a + b, 0))
    setI(i + 1)
    fin.current = Date.now() + pausa * 1000
    setResto(pausa)
  }
  const u = unidad({ metrica: bloque.metrica }, partes[i])
  return (
    <Sheet titulo="Cluster" onClose={onClose}>
      <p className="m-0 text-sm text-muted">
        {bloque.meta} reps de <b className="text-fg">{bloque.skill.progresiones[bloque.nivel]}</b> en {partes.length} mini series, con {pausa} s de pausa. Cuenta como una serie, pero no sube tu marca.
      </p>
      <div className="flex flex-wrap gap-2">
        {partes.map((p, k) => (
          <span key={k} className={`flex h-9 min-w-9 items-center justify-center rounded-full px-3 text-sm font-semibold ${k < i ? 'bg-accent text-accent-ink' : k === i ? 'bg-card-2 ring-2 ring-accent' : 'bg-card-2 text-muted'}`}>
            {p}
          </span>
        ))}
      </div>
      <div className="flex flex-col items-center gap-1 py-2">
        {resto > 0 ? (
          <>
            <span className="text-xs text-muted">Pausa</span>
            <span className="text-6xl font-bold tabular-nums">{resto}</span>
          </>
        ) : (
          <>
            <span className="text-xs text-muted">Mini serie {i + 1} de {partes.length}</span>
            <span className="text-6xl font-bold tabular-nums">{partes[i]}</span>
            <span className="text-muted">{u}</span>
          </>
        )}
      </div>
      <button onClick={hecha} disabled={resto > 0} className="mb-2 h-14 rounded-2xl bg-accent text-base font-semibold text-accent-ink disabled:opacity-40">
        {i + 1 >= partes.length ? 'Terminar cluster' : 'Mini serie hecha'}
      </button>
    </Sheet>
  )
}

/** Las skills que tienes más a mano y qué te falta para cada una. */
export function TarjetaCercanas({ estado, onAbrir }: { estado: Estado; onAbrir: (id: string) => void }) {
  const lista = skillsCercanas(estado, 3)
  if (!lista.length) return null
  return (
    <>
      <SectionTitle>Tus skills más cercanas</SectionTitle>
      <Card className="flex flex-col">
        {lista.map((c) => {
          const freno = c.listo ? undefined : queFalta(estado, c.skill.id)[0]
          return (
            <button key={c.skill.id} onClick={() => onAbrir(c.skill.id)} className="flex flex-col gap-1.5 border-b border-card-2 px-3.5 py-3 text-left last:border-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[15px] font-semibold">{c.skill.nombre}</span>
                <span className="text-xs font-semibold text-accent-soft">{c.listo ? 'Lista' : `${Math.round(c.pct * 100)} %`}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-track">
                <div className="h-full bg-accent" style={{ width: `${c.pct * 100}%` }} />
              </div>
              <span className="text-[13px] text-muted">{c.falta}</span>
              {freno && <span className="text-xs text-muted">Te frena: {freno.titulo}</span>}
            </button>
          )
        })}
      </Card>
    </>
  )
}

/** Cómo caer o abandonar la skill sin lastimarte. */
export function SalidasSeguras({ skillId }: { skillId: string }) {
  const s = salidaDe(skillId)
  if (!s) return null
  return (
    <>
      <SectionTitle>Salida segura</SectionTitle>
      <Card className="flex flex-col gap-2 p-3.5">
        <span className="text-sm font-semibold">{s.clave}</span>
        <ul className="m-0 flex flex-col gap-1 pl-5 text-[13px] leading-relaxed text-muted">
          {s.pasos.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </Card>
    </>
  )
}

/** Fuerza relativa si cambia tu peso: el mismo 1RM contra un peso corporal distinto. */
export function SimuladorPeso({ estado }: { estado: Estado }) {
  const kg = pesoActual(estado)
  const [delta, setDelta] = useState(0)
  if (!kg) return null
  const sim = fuerzaConPeso(estado, Math.max(30, kg + delta))
  if (!sim.length) return null
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-card-2 p-3">
      <span className="text-xs font-semibold text-accent-soft">¿Y SI CAMBIAS DE PESO?</span>
      <div className="flex items-center gap-3">
        <input type="range" min={-15} max={15} step={0.5} value={delta} onChange={(ev) => setDelta(Number(ev.target.value))} aria-label="Cambio de peso en kg" className="flex-1 accent-[var(--color-accent)]" />
        <span className="w-24 text-right text-sm font-semibold tabular-nums">
          {(kg + delta).toFixed(1)} kg <span className="text-xs text-muted">({delta > 0 ? '+' : ''}{delta})</span>
        </span>
      </div>
      {sim.map((f) => {
        const d = f.relativaNueva - f.relativa
        return (
          <div key={f.skillId} className="flex items-baseline justify-between text-sm">
            <span>{f.nombre}</span>
            <span>
              <b className="text-accent-soft">×{f.relativaNueva.toFixed(2)}</b>{' '}
              <span className={`text-xs ${d > 0.005 ? 'text-accent-soft' : d < -0.005 ? 'text-red-300' : 'text-muted'}`}>{Math.abs(d) < 0.005 ? '=' : `${d > 0 ? '+' : ''}${d.toFixed(2)}`}</span>
              <span className="text-xs text-muted"> · {f.repsNuevas} reps</span>
            </span>
          </div>
        )
      })}
      <span className="text-[11px] text-muted">Supone que tu fuerza absoluta no cambia: con menos peso, la misma fuerza da más fuerza relativa y más reps (estimación orientativa).</span>
    </div>
  )
}
