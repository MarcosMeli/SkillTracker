import { useEffect, useRef, useState } from 'react'
import { IconX } from '../components/Icons'
import { catalogo, getSkill, metricaNivel, unidad } from '../lib/catalogo'
import { guiaDe } from '../data/guias'
import { mejorEnNivel } from '../lib/progreso'
import { registrar, useEstado } from '../lib/store'

export default function Registrar({ inicial, onClose }: { inicial: { skillId?: string; nivel?: number }; onClose: () => void }) {
  const estado = useEstado()
  const [skillId, setSkillId] = useState(inicial.skillId ?? catalogo.skills[0].id)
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

  // Cronómetro para holds (L-sit, dead hang, front lever…)
  const [corriendo, setCorriendo] = useState(false)
  const inicio = useRef(0)
  useEffect(() => {
    if (!corriendo) return
    const t = setInterval(() => setValor(Math.floor((Date.now() - inicio.current) / 1000)), 200)
    return () => clearInterval(t)
  }, [corriendo])

  const cambiarSkill = (id: string) => {
    setSkillId(id)
    const sk = getSkill(id)!
    const m = estado.marcas[id]
    setNivel(m?.nivel ?? 0)
    setValor(m?.valor || (metricaNivel(sk, m?.nivel ?? 0) === 'segundos' ? 10 : 1))
    setCorriendo(false)
  }

  const guardar = () => {
    if (valor <= 0) return
    registrar(skillId, nivel, valor)
    onClose()
  }

  const paso = met === 'segundos' ? 5 : 1

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label="Registrar marca">
      <button aria-label="Cerrar" className="anim-fade absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="anim-sheet pb-safe relative flex w-full max-w-[520px] flex-col gap-4 rounded-t-3xl bg-card px-4 pt-3">
        <div className="mx-auto h-1 w-10 rounded-full bg-chip" />
        <div className="flex items-center justify-between">
          <h2 className="m-0 text-xl font-bold">Registrar marca</h2>
          <button aria-label="Cerrar" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full bg-card-2 text-muted">
            <IconX width={18} height={18} />
          </button>
        </div>

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-muted uppercase">Skill</span>
          <select
            value={skillId}
            onChange={(e) => cambiarSkill(e.target.value)}
            className="h-11 rounded-xl bg-card-2 px-3 text-[15px] text-fg outline-none focus:ring-2 focus:ring-accent"
          >
            {catalogo.skills.map((sk) => (
              <option key={sk.id} value={sk.id}>
                {sk.nombre}
              </option>
            ))}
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
            <button
              onClick={() => {
                if (!corriendo) {
                  inicio.current = Date.now()
                  setValor(0)
                }
                setCorriendo(!corriendo)
              }}
              className={`h-11 rounded-xl text-sm font-semibold ${corriendo ? 'bg-accent text-accent-ink' : 'bg-card-2 text-fg'}`}
            >
              {corriendo ? 'Parar cronómetro' : 'Usar cronómetro'}
            </button>
          )}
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
    </div>
  )
}
