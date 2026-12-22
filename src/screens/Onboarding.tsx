import { useMemo, useState } from 'react'
import { IconAtras } from '../components/Icons'
import { Bar } from '../components/Ring'
import Ring from '../components/Ring'
import { Card } from '../components/ui'
import { catalogo, getSkill, GRUPOS, metricaNivel, unidad } from '../lib/catalogo'
import { guiaDe } from '../data/guias'
import { COMPOSICIONES } from '../lib/fuerza'
import { porcentajePorGrupo, porcentajeTotal } from '../lib/progreso'
import { RAMAS, REQUISITOS } from '../lib/requisitos'
import { SelectorNivel } from '../components/Modulos'
import { completarOnboarding, getEstado, saltarOnboarding, type ResultadoTest } from '../lib/store'
import type { Composicion, Estado, NivelApp } from '../lib/types'
import type { Tab } from '../App'

/** Skills que se preguntan siempre; el resto va en "Más skills" de cada bloque. */
const CLAVE = new Set(['dead-hang', 'dominadas-prono', 'dominadas-supinas', 'flexiones', 'fondos', 'handstand', 'toes-to-bar', 'l-sit', 'pistol-squat'])

const PREGUNTA: Record<string, string> = {
  'dead-hang': '¿Cuánto aguantas colgado de una barra?',
  'dominadas-prono': '¿Dominadas con agarre prono (palmas hacia delante)?',
  'dominadas-supinas': '¿Y con agarre supino (chin-up)?',
  flexiones: '¿Qué flexiones te salen con buena técnica?',
  fondos: '¿Fondos en paralelas?',
  handstand: '¿Haces el pino (handstand)?',
  'toes-to-bar': '¿Elevaciones de piernas colgado?',
  'l-sit': '¿L-sit en el suelo o en paralelas?',
  'pistol-squat': '¿Sentadillas a una pierna?',
}

const BLOQUES = RAMAS.map((r) => ({ nombre: r.nombre, skills: r.skills }))
type Respuesta = { nivel: number; valor: string }

/**
 * Deduce niveles de skills no contestadas a partir de los requisitos: si dominas una skill,
 * tienes al menos los niveles que pide para empezarla (p. ej. muscle-up → dominada completa y fondos).
 */
/** Equivalencias además de los requisitos: si haces pull-ups, haces chin-ups (y casi al revés). */
const EQUIVALE: Record<string, (n: number) => { skillId: string; nivel: number }[]> = {
  'dominadas-prono': (n) => (n >= 3 ? [{ skillId: 'dominadas-supinas', nivel: 3 }] : []),
  'dominadas-supinas': (n) => (n >= 3 ? [{ skillId: 'dominadas-prono', nivel: 2 }] : []),
}

function deducir(r: Record<string, Respuesta>): Record<string, number> {
  const ded: Record<string, number> = {}
  let cambio = true
  const nivelDe = (id: string) => Math.max(r[id]?.nivel ?? -1, ded[id] ?? -1)
  while (cambio) {
    cambio = false
    for (const [id, reqs] of Object.entries(REQUISITOS)) {
      if (nivelDe(id) < 0) continue
      for (const q of [...reqs, ...(EQUIVALE[id]?.(nivelDe(id)) ?? [])]) {
        if (q.skillId in r) continue // contestada: manda la respuesta
        if ((ded[q.skillId] ?? -1) < q.nivel) {
          ded[q.skillId] = q.nivel
          cambio = true
        }
      }
    }
  }
  return ded
}

export default function Onboarding({ onFin, repetir = false }: { onFin: (destino?: Tab) => void; repetir?: boolean }) {
  const [paso, setPaso] = useState(0) // 0 bienvenida, 1 cuerpo, 2..5 bloques, 6 resultado
  const [kg, setKg] = useState('')
  const [altura, setAltura] = useState('')
  const [comp, setComp] = useState<Composicion | undefined>()
  const [resp, setResp] = useState<Record<string, Respuesta>>(() => {
    // al repetir el test, parte de lo que ya tienes
    if (!repetir) return {}
    const e = getEstado()
    return Object.fromEntries(Object.entries(e.marcas).map(([id, m]) => [id, { nivel: m.nivel, valor: m.valor ? String(m.valor) : '' }]))
  })
  const [nivelApp, setNivelApp] = useState<NivelApp>('nuevo')
  const [mas, setMas] = useState<Record<string, boolean>>({})

  const deducidas = useMemo(() => deducir(resp), [resp])
  const resultado: ResultadoTest = useMemo(() => {
    const marcas: ResultadoTest['marcas'] = {}
    for (const [id, n] of Object.entries(deducidas)) marcas[id] = { nivel: n, valor: 0 }
    for (const [id, r] of Object.entries(resp)) if (r.nivel >= 0) marcas[id] = { nivel: r.nivel, valor: Math.max(0, Math.round(Number(r.valor.replace(',', '.')) || 0)) }
    const n = (s: string) => Number(s.replace(',', '.')) || undefined
    const k = n(kg)
    const h = n(altura)
    return { kg: k && k > 20 && k < 300 ? k : undefined, alturaCm: h && h > 100 && h < 250 ? Math.round(h) : undefined, composicion: comp, marcas }
  }, [resp, deducidas, kg, altura, comp])

  // vista previa del % con lo contestado
  const previa: Estado = useMemo(
    () => ({ version: 1, actualizado: '', historial: [], marcas: Object.fromEntries(Object.entries(resultado.marcas).map(([id, m]) => [id, { ...m, fecha: '' }])) }),
    [resultado],
  )

  const terminar = (destino?: Tab) => {
    completarOnboarding(repetir ? resultado : { ...resultado, nivelApp })
    onFin(destino)
  }

  const set = (id: string, r: Respuesta) => setResp((x) => ({ ...x, [id]: r }))
  const nadaEnBloque = (skills: string[]) => {
    setResp((x) => {
      const y = { ...x }
      for (const id of skills) y[id] = { nivel: -1, valor: '' }
      return y
    })
    setPaso((p) => p + 1)
  }

  const total = 7
  const cabecera = (titulo: string, sub?: string) => (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <button onClick={() => setPaso((p) => p - 1)} aria-label="Atrás" className="-ml-2 flex h-10 w-10 items-center justify-center text-accent">
          <IconAtras />
        </button>
        <div className="flex-1">
          <Bar pct={Math.round((paso / (total - 1)) * 100)} />
        </div>
        <span className="text-xs text-muted tabular-nums">
          {paso}/{total - 1}
        </span>
      </div>
      <h1 className="m-0 text-[26px] leading-tight font-bold tracking-[-0.4px]">{titulo}</h1>
      {sub && <p className="m-0 text-[13px] text-muted">{sub}</p>}
    </div>
  )

  const siguiente = (texto = 'Siguiente') => (
    <button onClick={() => setPaso((p) => p + 1)} className="h-13 shrink-0 rounded-2xl bg-accent text-[15px] font-semibold text-accent-ink">
      {texto}
    </button>
  )

  if (paso === 0)
    return (
      <div className="pt-safe pb-safe flex flex-1 flex-col justify-between gap-6 overflow-y-auto px-5 py-6">
        <div className="flex flex-col gap-4 pt-8">
          <span className="text-xs font-bold tracking-[2px] text-accent-soft">SKILLTRACKER · CALISTENIA</span>
          <h1 className="m-0 text-[34px] leading-[1.1] font-bold tracking-[-0.6px]">{repetir ? 'Repite el test inicial' : 'Armemos tu perfil en 2 minutos'}</h1>
          <p className="m-0 text-[15px] leading-relaxed text-muted">
            Te preguntamos qué ejercicios ya dominas. Con eso desbloqueamos tus progresiones, pintamos tu % por músculo y te decimos por dónde seguir. Si no sabes hacer nada todavía,
            perfecto: empiezas desde el primer paso.
          </p>
          <Card className="flex flex-col gap-1.5 p-3.5 text-[13px] text-muted">
            <span>1 · Tu cuerpo (para calcular cuántos kg mueves)</span>
            <span>2 · Tirón, empuje, core y piernas: lo más difícil que te sale</span>
            <span>3 · Tu punto de partida</span>
          </Card>
        </div>
        <div className="flex flex-col gap-2">
          {siguiente('Empezar el test')}
          {!repetir && (
            <button
              onClick={() => {
                saltarOnboarding()
                onFin('perfil')
              }}
              className="h-12 shrink-0 rounded-2xl bg-card-2 text-sm font-semibold"
            >
              Ya tengo cuenta: sincronizar mis datos
            </button>
          )}
          <button
            onClick={() => {
              if (!repetir) saltarOnboarding()
              onFin()
            }}
            className="h-10 text-sm text-muted"
          >
            {repetir ? 'Cancelar' : 'Saltar y empezar de cero'}
          </button>
        </div>
      </div>
    )

  if (paso === 1)
    return (
      <div className="pt-safe pb-safe flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
        {cabecera('Tu cuerpo', 'Opcional, pero sin peso no podemos estimar la carga de cada ejercicio (una flexión ≈ 64 % de tu peso).')}
        <div className="grid grid-cols-2 gap-2">
          <label className="flex items-center gap-2 rounded-xl bg-card px-3">
            <input inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value)} placeholder="Peso" aria-label="Peso en kg" className="h-12 w-full bg-transparent text-[16px] text-fg outline-none" />
            <span className="text-sm text-muted">kg</span>
          </label>
          <label className="flex items-center gap-2 rounded-xl bg-card px-3">
            <input inputMode="numeric" value={altura} onChange={(e) => setAltura(e.target.value)} placeholder="Altura" aria-label="Altura en cm" className="h-12 w-full bg-transparent text-[16px] text-fg outline-none" />
            <span className="text-sm text-muted">cm</span>
          </label>
        </div>
        <span className="text-xs text-muted">¿Cómo te ves en el espejo?</span>
        <div className="grid grid-cols-3 gap-2">
          {COMPOSICIONES.map((c) => {
            const on = comp === c.id
            return (
              <button
                key={c.id}
                onClick={() => setComp(on ? undefined : c.id)}
                aria-pressed={on}
                className={`flex flex-col items-center gap-0.5 rounded-xl px-1.5 py-2.5 text-center ${on ? 'bg-accent text-accent-ink' : 'bg-card'}`}
              >
                <span className="text-xl" aria-hidden>
                  {c.emoji}
                </span>
                <span className="text-[13px] font-semibold">{c.nombre}</span>
                <span className={`text-[10px] leading-tight ${on ? 'text-accent-ink/80' : 'text-muted'}`}>{c.desc}</span>
              </button>
            )
          })}
        </div>
        <div className="flex-1" />
        {siguiente()}
      </div>
    )

  if (paso >= 2 && paso <= 5) {
    const b = BLOQUES[paso - 2]
    const visibles = b.skills.filter((id) => CLAVE.has(id) || mas[b.nombre] || (resp[id]?.nivel ?? -1) >= 0)
    const ocultas = b.skills.filter((id) => !visibles.includes(id))
    return (
      <div className="pt-safe pb-safe flex flex-1 flex-col gap-3.5 overflow-y-auto px-5 py-4">
        {cabecera(b.nombre, 'Marca lo más difícil que te sale con buena técnica. Todo lo anterior queda desbloqueado.')}
        <button onClick={() => nadaEnBloque(b.skills)} className="h-10 self-start rounded-full bg-card-2 px-4 text-[13px] font-semibold">
          Nada de esto todavía
        </button>
        {visibles.map((id) => (
          <PreguntaSkill key={id} id={id} r={resp[id]} deducido={deducidas[id]} onChange={(r) => set(id, r)} />
        ))}
        {ocultas.length > 0 && (
          <button onClick={() => setMas((m) => ({ ...m, [b.nombre]: true }))} className="h-11 rounded-2xl border border-dashed border-line text-[13px] text-muted">
            Más skills de {b.nombre.toLowerCase()} ({ocultas.map((id) => getSkill(id)!.nombre.replace(/\s*\(.*\)/, '')).join(', ')})
          </button>
        )}
        <div className="flex-1" />
        {siguiente(paso === 5 ? 'Ver mi punto de partida' : 'Siguiente')}
      </div>
    )
  }

  // resultado
  const pct = porcentajeTotal(previa)
  const grupos = porcentajePorGrupo(previa)
  const desbloqueadas = Object.values(resultado.marcas).reduce((a, m) => a + m.nivel + 1, 0)
  const nDed = Object.keys(deducidas).filter((id) => !(id in resp) || resp[id].nivel < 0).length
  return (
    <div className="pt-safe pb-safe flex flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
      {cabecera('Tu punto de partida')}
      <Card className="flex items-center gap-4 rounded-[20px] p-4">
        <Ring pct={pct} size={92} />
        <div className="flex flex-col gap-1">
          <span className="text-[15px] font-semibold">{desbloqueadas ? `${desbloqueadas} progresiones desbloqueadas` : 'Empiezas desde el primer paso'}</span>
          <span className="text-[13px] text-muted">
            {desbloqueadas
              ? `En ${Object.keys(resultado.marcas).length} skills${nDed ? `, ${nDed} deducidas de lo que ya dominas` : ''}.`
              : 'Ideal: cada paso que desbloquees sube tu % por músculo.'}
          </span>
        </div>
      </Card>
      <div className="grid grid-cols-2 gap-2">
        {GRUPOS.map((g) => (
          <div key={g.id} className="flex flex-col gap-1.5 rounded-xl bg-card px-3 py-2.5">
            <div className="flex justify-between text-[13px]">
              <span>{g.nombre}</span>
              <span className="font-semibold">{grupos[g.id]}%</span>
            </div>
            <Bar pct={grupos[g.id]} />
          </div>
        ))}
      </div>
      <Card className="flex flex-col gap-1.5 p-3.5">
        <span className="text-xs font-semibold text-muted uppercase">Por dónde empezar</span>
        {catalogo.skills
          .filter((s) => CLAVE.has(s.id))
          .slice(0, 9)
          .map((s) => {
            const actual = resultado.marcas[s.id]?.nivel ?? -1
            if (actual >= s.progresiones.length - 1)
              return (
                <div key={s.id} className="flex justify-between gap-2 text-[13px]">
                  <span className="text-muted">{s.nombre.replace(/\s*\(.*\)/, '')}</span>
                  <span className="font-semibold text-accent-soft">¡Completa!</span>
                </div>
              )
            const n = actual + 1
            const g = guiaDe(s.id, n)
            return (
              <div key={s.id} className="flex justify-between gap-2 text-[13px]">
                <span className="text-muted">{s.nombre.replace(/\s*\(.*\)/, '')}</span>
                <span className="text-right">
                  {s.progresiones[n]}
                  {g && <span className="text-muted"> · {g.series}×{g.meta} {unidad({ metrica: metricaNivel(s, n) }, g.meta)}</span>}
                </span>
              </div>
            )
          })}
      </Card>
      {!repetir && (
        <Card className="flex flex-col gap-2.5 p-3.5">
          <span className="text-[15px] font-semibold">¿Cuánto quieres ver en la app?</span>
          <SelectorNivel valor={nivelApp} onChange={setNivelApp} />
          <span className="text-xs text-muted">Lo cambias cuando quieras en Perfil › Funciones.</span>
        </Card>
      )}
      <div className="flex-1" />
      <button onClick={() => terminar()} className="h-13 shrink-0 rounded-2xl bg-accent text-[15px] font-semibold text-accent-ink">
        Guardar y ver mi progreso
      </button>
      <button onClick={() => terminar('rutina')} className="h-12 shrink-0 rounded-2xl bg-card-2 text-sm font-semibold">
        Guardar e ir a la rutina de hoy
      </button>
    </div>
  )
}

function PreguntaSkill({ id, r, deducido, onChange }: { id: string; r?: Respuesta; deducido?: number; onChange: (r: Respuesta) => void }) {
  const s = getSkill(id)!
  const nivel = r?.nivel ?? -2 // -2 = sin contestar, -1 = todavía no
  const met = nivel >= 0 ? metricaNivel(s, nivel) : s.metrica
  return (
    <Card className="flex flex-col gap-2.5 p-3.5">
      <div className="flex flex-col">
        <span className="text-[15px] font-semibold">{PREGUNTA[id] ?? s.nombre}</span>
        {PREGUNTA[id] && <span className="text-xs text-muted">{s.nombre}</span>}
        {nivel === -2 && deducido !== undefined && <span className="text-xs text-accent-soft">Deducido: al menos {s.progresiones[deducido]}</span>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <button
          onClick={() => onChange({ nivel: -1, valor: '' })}
          aria-pressed={nivel === -1}
          className={`h-9 rounded-full px-3 text-[13px] ${nivel === -1 ? 'bg-chip font-semibold text-fg' : 'bg-card-2 text-muted'}`}
        >
          Todavía no
        </button>
        {s.progresiones.map((p, i) => (
          <button
            key={p}
            onClick={() => onChange({ nivel: i, valor: r?.nivel === i ? r.valor : '' })}
            aria-pressed={nivel === i}
            className={`h-9 rounded-full px-3 text-[13px] ${nivel === i ? 'bg-accent font-semibold text-accent-ink' : i < nivel ? 'bg-accent/20 text-accent-soft' : 'bg-card-2 text-muted'}`}
          >
            {p}
          </button>
        ))}
      </div>
      {nivel >= 0 && (
        <label className="flex items-center gap-2 rounded-xl bg-card-2 px-3">
          <span className="text-[13px] text-muted">{met === 'segundos' ? 'Aguanto' : 'Hago seguidas'}</span>
          <input
            inputMode="numeric"
            value={r?.valor ?? ''}
            onChange={(e) => onChange({ nivel, valor: e.target.value.replace(/[^\d]/g, '') })}
            placeholder={String(guiaDe(id, nivel)?.meta ?? '')}
            aria-label={met === 'segundos' ? 'Segundos' : 'Repeticiones'}
            className="h-10 w-16 bg-transparent text-right text-[16px] font-semibold text-fg outline-none"
          />
          <span className="text-[13px] text-muted">{met === 'segundos' ? 'segundos' : 'reps'} (opcional)</span>
        </label>
      )}
    </Card>
  )
}
