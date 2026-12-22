import { useState } from 'react'
import HoldTimer from '../components/HoldTimer'
import RepCounter from '../components/RepCounter'
import { useModulos } from '../components/Modulos'
import TempoPlayer from '../components/TempoPlayer'
import { SelectorBanda } from '../components/Bandas'
import { CON_BANDA } from '../lib/bandas'
import { soportaReps } from '../lib/reps'
import { cargaNivel } from '../lib/carga'
import { IconX } from '../components/Icons'
import { catalogo, getSkill, metricaNivel, unidad, movilidad } from '../lib/catalogo'
import { guiaDe } from '../data/guias'
import { mejorEnNivel } from '../lib/progreso'
import { registrar, useEstado } from '../lib/store'

export const CON_LASTRE = ['dominadas-supinas', 'dominadas-prono', 'dominadas-anillas', 'fondos', 'muscle-up']

export default function Registrar({ inicial, onClose }: { inicial: { skillId?: string; nivel?: number }; onClose: () => void }) {
  const estado = useEstado()
  const on = useModulos()
  // skills usadas recientemente: acceso en un toque
  const recientes = [...new Set(estado.historial.map((r) => r.skillId))].slice(0, 5)
  const [skillId, setSkillId] = useState(inicial.skillId ?? recientes[0] ?? catalogo.skills[0].id)
  const [lastre, setLastre] = useState(0)
  // recuerda la banda de la última serie de la skill
  const bandaDe = (id: string) => estado.historial.find((r) => r.skillId === id)?.banda ?? 0
  const [banda, setBanda] = useState(() => bandaDe(inicial.skillId ?? recientes[0] ?? catalogo.skills[0].id))
  const [tempo, setTempo] = useState(false)
  const [manosLibres, setManosLibres] = useState(false)
  const [contador, setContador] = useState(false)
  const s = getSkill(skillId)!
  const actual = estado.marcas[skillId]
  const [nivel, setNivel] = useState(inicial.nivel ?? actual?.nivel ?? 0)
  const [valor, setValor] = useState<number>(() => {
    const n = inicial.nivel ?? actual?.nivel ?? 0
    return mejorEnNivel(skillId, n, estado) || (metricaNivel(s, n) === 'segundos' ? 10 : 1)
  })
  const met = metricaNivel(s, nivel)
  const guia = guiaDe(skillId, nivel)
  const mejor = mejorEnNivel(skillId, nivel, estado)

  const cambiarSkill = (id: string) => {
    setSkillId(id)
    const sk = getSkill(id)!
    const m = estado.marcas[id]
    setNivel(m?.nivel ?? 0)
    setValor(m?.valor || (metricaNivel(sk, m?.nivel ?? 0) === 'segundos' ? 10 : 1))
    setLastre(0)
    setBanda(bandaDe(id))
  }

  const guardar = () => {
    if (valor <= 0) return
    registrar(skillId, nivel, valor, { lastre: conLastre && lastre > 0 ? lastre : undefined, banda: conBanda && banda ? banda : undefined })
    onClose()
  }

  // aunque el módulo esté apagado, el paso que pide banda o lastre ("Dominada con banda") lo muestra
  const nombrePaso = s.progresiones[nivel]
  const conLastre = CON_LASTRE.includes(skillId) && met === 'reps' && (on('kg') || /lastre|weighted/i.test(nombrePaso))
  const conBanda = CON_BANDA.includes(skillId) && !lastre && (on('bandas') || /banda|banded/i.test(nombrePaso))
  const paso = met === 'segundos' ? 5 : 1

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center" role="dialog" aria-modal="true" aria-label="Registrar marca">
      <button aria-label="Cerrar" className="anim-fade absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="anim-sheet pb-safe relative flex w-full max-w-[520px] flex-col gap-4 rounded-t-3xl bg-card px-4 pt-3 lg:max-w-[640px] lg:rounded-3xl lg:px-6 lg:pb-6">
        <div className="mx-auto h-1 w-10 rounded-full bg-chip" />
        <div className="flex items-center justify-between">
          <h2 className="m-0 text-xl font-bold">Registrar marca</h2>
          <button aria-label="Cerrar" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full bg-card-2 text-muted">
            <IconX width={18} height={18} />
          </button>
        </div>

        {recientes.length > 1 && (
          <div className="no-scrollbar -mx-4 -mb-2 flex gap-2 overflow-x-auto px-4">
            {recientes.map((id) => (
              <button
                key={id}
                onClick={() => cambiarSkill(id)}
                aria-pressed={id === skillId}
                className={`h-8 shrink-0 rounded-full px-3 text-xs ${id === skillId ? 'bg-chip font-semibold text-fg' : 'bg-card-2 text-muted'}`}
              >
                {getSkill(id)?.nombre.replace(/\s*\(.*\)/, '')}
              </button>
            ))}
          </div>
        )}
        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-muted uppercase">Skill</span>
          <select
            value={skillId}
            onChange={(e) => cambiarSkill(e.target.value)}
            className="h-11 rounded-xl bg-card-2 px-3 text-[15px] text-fg outline-none focus:ring-2 focus:ring-accent"
          >
            <optgroup label="Fuerza">
              {catalogo.skills.map((sk) => (
                <option key={sk.id} value={sk.id}>
                  {sk.nombre}
                </option>
              ))}
            </optgroup>
            <optgroup label="Movilidad">
              {movilidad.map((sk) => (
                <option key={sk.id} value={sk.id}>
                  {sk.nombre}
                </option>
              ))}
            </optgroup>
          </select>
        </label>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-muted uppercase">Progresión</span>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            {s.progresiones.map((p, i) => (
              <button
                key={p}
                onClick={() => setNivel(i)}
                aria-pressed={nivel === i}
                ref={nivel === i ? (el) => el?.scrollIntoView({ inline: 'center', block: 'nearest' }) : undefined}
                className={`h-9 shrink-0 rounded-full px-3.5 text-[13px] ${nivel === i ? 'bg-accent font-semibold text-accent-ink' : 'bg-card-2 text-muted'}`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-muted uppercase">{met === 'segundos' ? 'Tiempo aguantado' : 'Repeticiones'}</span>
          <div className="flex items-center gap-3">
            <button aria-label="Menos" onClick={() => setValor((v) => Math.max(0, v - paso))} className="h-14 w-14 rounded-2xl bg-card-2 text-2xl">
              −
            </button>
            <label className="flex flex-1 items-baseline justify-center gap-1.5">
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={valor}
                onChange={(e) => setValor(Math.max(0, Number(e.target.value) || 0))}
                style={{ width: `${Math.max(2, String(valor).length) + 0.5}ch` }}
                className="bg-transparent text-center text-[44px] font-bold text-fg outline-none"
                aria-label={met === 'segundos' ? 'Segundos' : 'Repeticiones'}
              />
              <span className="text-muted">{unidad({ metrica: met }, valor)}</span>
            </label>
            <button aria-label="Más" onClick={() => setValor((v) => v + paso)} className="h-14 w-14 rounded-2xl bg-card-2 text-2xl">
              +
            </button>
          </div>
          {met === 'segundos' && (
            <button onClick={() => setManosLibres(true)} className="h-11 rounded-xl bg-card-2 text-sm font-semibold text-fg">
              Cronómetro manos libres
            </button>
          )}
          {on('camara') && met === 'reps' && soportaReps(skillId, nivel) && (
            <button onClick={() => setContador(true)} className="h-11 rounded-xl bg-card-2 text-sm font-semibold text-fg">
              Contar reps con la cámara
            </button>
          )}
          {on('tempo') && met === 'reps' && (
            <button onClick={() => setTempo(true)} className="h-11 rounded-xl bg-card-2 text-sm font-semibold text-fg">
              Serie con tempo (3-1-3)
            </button>
          )}
          {conBanda && <SelectorBanda valor={banda} onChange={setBanda} />}
          {conLastre && !(conBanda && banda > 0) && (
            <div className="flex items-center justify-between rounded-xl bg-card-2 px-3 py-1.5">
              <span className="text-sm text-muted">Lastre</span>
              <div className="flex items-center gap-2">
                <button aria-label="Menos lastre" onClick={() => setLastre((l) => Math.max(0, l - 2.5))} className="h-9 w-9 rounded-lg bg-card text-lg">
                  −
                </button>
                <span className="w-16 text-center text-sm font-semibold">{lastre ? `+${lastre} kg` : 'sin'}</span>
                <button aria-label="Más lastre" onClick={() => setLastre((l) => l + 2.5)} className="h-9 w-9 rounded-lg bg-card text-lg">
                  +
                </button>
              </div>
            </div>
          )}
          {(() => {
            const c = cargaNivel(estado, skillId, nivel, CON_LASTRE.includes(skillId) && met === 'reps' ? lastre : 0)
            if (!c || !on('kg')) return null
            return (
              <span className="text-center text-xs text-muted">
                {c.verbo === 'mueves' ? (
                  <>
                    ≈ <b className="text-fg">{c.kg} kg</b> por rep · <b className="text-fg">{(c.kg * valor).toLocaleString('es')} kg</b> en la serie
                  </>
                ) : (
                  <>
                    Sostienes ≈ <b className="text-fg">{c.kg} kg</b>
                    {c.palanca && <> · palanca como {c.palanca.equivKg} kg con el brazo estirado</>}
                  </>
                )}
              </span>
            )
          })()}
          {guia && (
            <span className={`text-center text-xs ${mejor >= guia.meta || valor >= guia.meta ? 'font-semibold text-accent-soft' : 'text-muted'}`}>
              Para avanzar: {guia.series} × {guia.meta} {unidad({ metrica: met }, guia.meta)}
              {mejor > 0 && ` · tu mejor: ${mejor}`}
              {valor >= guia.meta && ' · ¡cumples el objetivo!'}
            </span>
          )}
        </div>

        <button onClick={guardar} disabled={valor <= 0} className="mb-3 h-12 rounded-2xl bg-accent text-[15px] font-semibold text-accent-ink disabled:opacity-40">
          Guardar
        </button>
      </div>
      {tempo && (
        <TempoPlayer
          skillId={skillId}
          nivel={nivel}
          reps={valor}
          onClose={() => setTempo(false)}
          onGuardar={(n) => {
            setValor(n)
            setTempo(false)
          }}
        />
      )}
      {contador && (
        <RepCounter
          skillId={skillId}
          nivel={nivel}
          onClose={() => {
            setContador(false)
            onClose()
          }}
        />
      )}
      {manosLibres && (
        <HoldTimer
          skillId={skillId}
          nivel={nivel}
          onClose={() => {
            setManosLibres(false)
            onClose()
          }}
        />
      )}
    </div>
  )
}
