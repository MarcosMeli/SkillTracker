import { useState } from 'react'
import { IconX } from './Icons'
import { getSkill, GRUPOS, gruposDeSkill, metricaNivel, MUSCULO_NOMBRE, unidad } from '../lib/catalogo'
import { guiaDe, RR_URL, urlVideo } from '../data/guias'
import { useEstado } from '../lib/store'

/** Enlace que abre la ficha en la app de quien la recibe (no hace falta cuenta). */
export function urlFicha(skillId: string) {
  return `${window.location.origin}${window.location.pathname}?ficha=${encodeURIComponent(skillId)}`
}

/** Ficha en texto plano para pegar en WhatsApp, Telegram o notas. */
export function textoFicha(skillId: string, miNivel?: number): string {
  const s = getSkill(skillId)!
  const lineas = [`${s.nombre.toUpperCase()} · cómo llegar paso a paso`, '']
  s.progresiones.forEach((p, i) => {
    const g = guiaDe(s.id, i)
    const crit = g ? ` → avanza con ${g.series}×${g.meta} ${unidad({ metrica: metricaNivel(s, i) }, g.meta)}` : ''
    lineas.push(`${i + 1}. ${p}${crit}`)
  })
  lineas.push('', `Músculos: ${s.primarios.map((m) => MUSCULO_NOMBRE[m] ?? m).join(', ')}`)
  if (s.fuerza.length) lineas.push(`Fuerza de apoyo: ${s.fuerza.join(', ')}`)
  if (miNivel !== undefined && miNivel >= 0) lineas.push('', `Yo voy por: ${s.progresiones[miNivel]}`)
  return lineas.join('\n')
}

/**
 * Modo enseñar: la ficha de una skill para pasársela a un amigo, con cada progresión,
 * cómo se hace y el criterio para avanzar. `recibida` = la abrió alguien desde un enlace.
 */
export default function FichaSkill({ skillId, recibida = false, onClose }: { skillId: string; recibida?: boolean; onClose: () => void }) {
  const s = getSkill(skillId)
  const estado = useEstado()
  const [abierto, setAbierto] = useState<number | null>(0)
  const [conMarca, setConMarca] = useState(true)
  const [msg, setMsg] = useState<string | null>(null)
  if (!s) return null
  const miNivel = estado.marcas[s.id]?.nivel
  const grupos = gruposDeSkill(s).map((g) => GRUPOS.find((x) => x.id === g)!.nombre)

  const compartir = async () => {
    const text = textoFicha(s.id, conMarca ? miNivel : undefined)
    const url = urlFicha(s.id)
    if (navigator.share) {
      await navigator.share({ title: `${s.nombre} · paso a paso`, text, url }).catch(() => undefined)
      return
    }
    await navigator.clipboard?.writeText(`${text}\n\n${url}`)
    setMsg('Ficha y enlace copiados: pégalos en el chat.')
  }
  const copiarEnlace = async () => {
    await navigator.clipboard?.writeText(urlFicha(s.id))
    setMsg('Enlace copiado.')
  }

  return (
    <div className="fixed inset-0 z-[56] flex flex-col overflow-y-auto bg-bg" role="dialog" aria-modal="true" aria-label={`Ficha de ${s.nombre}`}>
      <div className="mx-auto flex w-full max-w-[520px] flex-col gap-3.5 px-4 pb-6">
        <div className="pt-safe flex items-center justify-between">
          <span className="text-xs font-bold tracking-[2px] text-accent-soft">{recibida ? 'TE PASARON ESTA SKILL' : 'MODO ENSEÑAR'}</span>
          <button aria-label="Cerrar" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full bg-card-2 text-muted">
            <IconX />
          </button>
        </div>

        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-[30px] leading-tight font-bold tracking-[-0.5px]">{s.nombre}</h1>
          <span className="text-[13px] text-muted">
            {s.progresiones.length} pasos · trabaja {grupos.join(', ').toLowerCase()} · meta final {s.objetivo} {unidad(s, s.objetivo)}
          </span>
        </div>

        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {s.progresiones.map((p, i) => {
            const g = guiaDe(s.id, i)
            const open = abierto === i
            const u = unidad({ metrica: metricaNivel(s, i) }, g?.meta)
            const mio = !recibida && miNivel !== undefined && i <= miNivel
            return (
              <li key={p} className="rounded-2xl bg-card">
                <button onClick={() => setAbierto(open ? null : i)} aria-expanded={open} className="flex w-full items-center gap-3 px-3 py-2.5 text-left">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${mio ? 'bg-accent text-accent-ink' : 'bg-card-2 text-fg'}`}>{i + 1}</span>
                  <span className="flex flex-1 flex-col">
                    <span className="text-[15px] font-semibold">{p}</span>
                    {g && (
                      <span className="text-xs text-muted">
                        Avanza con {g.series} × {g.meta} {u}
                      </span>
                    )}
                  </span>
                </button>
                {open && g && (
                  <div className="anim-fade flex flex-col gap-2 border-t border-card-2 px-3.5 pt-2.5 pb-3">
                    <p className="m-0 text-sm leading-relaxed">{g.como}</p>
                    <p className="m-0 text-[13px] leading-relaxed text-muted">{g.porque}</p>
                    <a href={urlVideo(g)} target="_blank" rel="noreferrer" className="self-start text-[13px] font-semibold text-accent">
                      Ver vídeos de técnica →
                    </a>
                  </div>
                )}
              </li>
            )
          })}
        </ol>

        <div className="flex flex-col gap-1.5 rounded-2xl bg-card px-3.5 py-3 text-[13px]">
          <span>
            <b>Músculos:</b> {s.primarios.map((m) => MUSCULO_NOMBRE[m] ?? m).join(', ')}
            {s.secundarios.length > 0 && <span className="text-muted"> · también {s.secundarios.map((m) => (MUSCULO_NOMBRE[m] ?? m).toLowerCase()).join(', ')}</span>}
          </span>
          {s.fuerza.length > 0 && (
            <span>
              <b>Fuerza de apoyo:</b> {s.fuerza.join(', ')}
            </span>
          )}
          <span className="text-xs text-muted">
            Criterios basados en la{' '}
            <a href={RR_URL} target="_blank" rel="noreferrer" className="text-accent">
              Recommended Routine de r/bodyweightfitness
            </a>
            . Pasa al siguiente paso cuando completes las series con buena técnica.
          </span>
        </div>

        {recibida ? (
          <button onClick={onClose} className="h-13 rounded-2xl bg-accent text-[15px] font-semibold text-accent-ink">
            Empezar a trackearla en SkillTracker
          </button>
        ) : (
          <>
            {miNivel !== undefined && (
              <label className="flex items-center justify-between rounded-xl bg-card px-3.5 py-2.5 text-sm">
                <span>
                  Incluir hasta dónde llegué <span className="text-muted">({s.progresiones[miNivel]})</span>
                </span>
                <input type="checkbox" checked={conMarca} onChange={(e) => setConMarca(e.target.checked)} className="h-5 w-5 accent-[var(--color-accent)]" />
              </label>
            )}
            <button onClick={compartir} className="h-13 rounded-2xl bg-accent text-[15px] font-semibold text-accent-ink">
              Compartir ficha
            </button>
            <button onClick={copiarEnlace} className="h-11 rounded-2xl bg-card-2 text-sm font-semibold">
              Copiar enlace
            </button>
            <span className="text-center text-xs text-muted">Tu amigo ve la ficha completa con el enlace, sin cuenta. En el texto van los pasos y los criterios.</span>
          </>
        )}
        {msg && <p className="m-0 text-center text-sm text-accent-soft">{msg}</p>}
      </div>
    </div>
  )
}
