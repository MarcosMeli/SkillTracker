import { useEffect, useMemo, useRef, useState } from 'react'
import { IconChevron, IconX } from './Icons'
import { COMO_EJ, type RutinaMov } from '../data/movilidad'
import { registrarMovilidad } from '../lib/store'
import { decir, mantenerPantalla, pitido } from '../lib/voz'

interface Paso {
  nombre: string
  seg: number
  lado?: 'izquierdo' | 'derecho'
  pista?: string
}

/** Rutina de movilidad guiada: temporizador por ejercicio, voz y pitidos, manos libres. */
export default function RutinaGuiada({ rutina, onClose }: { rutina: RutinaMov; onClose: () => void }) {
  const pasos = useMemo<Paso[]>(
    () =>
      rutina.pasos.flatMap((p) =>
        p.lados
          ? [
              { nombre: p.nombre, seg: p.seg, lado: 'izquierdo' as const, pista: p.pista },
              { nombre: p.nombre, seg: p.seg, lado: 'derecho' as const, pista: p.pista },
            ]
          : [{ nombre: p.nombre, seg: p.seg, pista: p.pista }],
      ),
    [rutina],
  )
  const total = pasos.reduce((a, p) => a + p.seg, 0)
  const [fase, setFase] = useState<'listo' | 'prepara' | 'en-curso' | 'fin'>('listo')
  const [i, setI] = useState(0)
  const [restante, setRestante] = useState(pasos[0].seg)
  const [pausa, setPausa] = useState(false)
  const [abierto, setAbierto] = useState<number | null>(null)
  const hecho = useRef(0)
  const soltar = useRef<() => void>(() => {})

  useEffect(() => () => soltar.current(), [])

  // anuncia cada paso
  const anunciar = (k: number) => {
    const p = pasos[k]
    const cambio = p.lado === 'derecho' && pasos[k - 1]?.nombre === p.nombre
    decir(cambio ? 'Cambia de lado' : `${p.nombre}${p.lado ? `, lado ${p.lado}` : ''}. ${p.seg} segundos`)
    pitido(cambio ? 990 : 1200, 200)
  }

  useEffect(() => {
    if (fase !== 'prepara') return
    if (restante <= 0) {
      setFase('en-curso')
      setRestante(pasos[0].seg)
      anunciar(0)
      return
    }
    const t = setTimeout(() => setRestante((r) => r - 1), 1000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, restante])

  useEffect(() => {
    if (fase !== 'en-curso' || pausa) return
    if (restante === 10 && pasos[i].seg >= 30) decir('10 segundos')
    if (restante > 0 && restante <= 3) pitido(660, 120)
    if (restante <= 0) {
      hecho.current += pasos[i].seg
      if (i + 1 >= pasos.length) {
        pitido(1320, 500)
        decir('¡Rutina terminada! Buen trabajo')
        registrarMovilidad(Math.max(1, Math.round(hecho.current / 60)), rutina.id)
        setFase('fin')
        soltar.current()
        return
      }
      setI(i + 1)
      setRestante(pasos[i + 1].seg)
      anunciar(i + 1)
      return
    }
    const t = setTimeout(() => setRestante((r) => r - 1), 1000)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase, restante, pausa, i])

  const empezar = async () => {
    soltar.current = await mantenerPantalla()
    decir(`Rutina de ${rutina.nombre.toLowerCase()}. Prepárate`)
    setRestante(5)
    setFase('prepara')
  }
  const saltar = () => {
    if (fase !== 'en-curso') return
    setRestante(0)
  }
  const salir = () => {
    // si dejas la rutina a medias, cuenta lo hecho (si pasa de 1 minuto)
    if (fase === 'en-curso' && hecho.current >= 60) registrarMovilidad(Math.round(hecho.current / 60), rutina.id)
    onClose()
  }

  const p = pasos[i]
  const transcurrido = pasos.slice(0, i).reduce((a, x) => a + x.seg, 0) + (fase === 'en-curso' ? p.seg - restante : 0)
  const sig = pasos[i + 1]
  return (
    <div className="fixed inset-0 z-[55] flex flex-col bg-bg" role="dialog" aria-modal="true" aria-label={`Rutina de movilidad: ${rutina.nombre}`}>
      <div className="pt-safe flex items-center justify-between px-4">
        <div className="flex flex-col">
          <span className="text-xs font-semibold text-accent-soft">MOVILIDAD GUIADA · {Math.round(total / 60)} MIN</span>
          <span className="text-[15px] font-semibold">{rutina.nombre}</span>
        </div>
        <button aria-label="Cerrar" onClick={salir} className="flex h-10 w-10 items-center justify-center rounded-full bg-card-2 text-muted">
          <IconX />
        </button>
      </div>
      <div className="mx-4 mt-3 h-1.5 overflow-hidden rounded-full bg-track">
        <div className="h-full bg-accent transition-[width] duration-700" style={{ width: `${(100 * transcurrido) / total}%` }} />
      </div>

      {fase === 'listo' && (
        <div className="flex flex-1 flex-col gap-2 overflow-y-auto px-4 py-4">
          <span className="text-xs text-muted">Toca un ejercicio para ver cómo se hace.</span>
          {pasos.map((x, k) => {
            const c = COMO_EJ[x.nombre]
            const ab = abierto === k
            return (
              <div key={k} className="flex flex-col gap-1.5 rounded-xl bg-card px-3.5 py-2.5 text-sm">
                <button onClick={() => setAbierto(ab ? null : k)} aria-expanded={ab} className="flex items-center justify-between gap-2 text-left">
                  <span>
                    {x.nombre}
                    {x.lado && <span className="text-muted"> · {x.lado}</span>}
                  </span>
                  <span className="flex items-center gap-1.5 text-muted tabular-nums">
                    {x.seg} s <IconChevron className={`transition-transform ${ab ? 'rotate-90' : ''}`} />
                  </span>
                </button>
                {ab && (
                  <>
                    {(c?.como || x.pista) && <span className="text-[13px] text-muted">{c?.como ?? x.pista}</span>}
                    <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(c?.buscar ?? x.nombre + ' estiramiento')}`} target="_blank" rel="noreferrer" className="self-start text-xs text-accent">
                      Ver vídeo
                    </a>
                  </>
                )}
              </div>
            )
          })}
        </div>
      )}

      {(fase === 'prepara' || fase === 'en-curso') && (
        <button onClick={() => setPausa((x) => !x)} className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center" aria-label={pausa ? 'Seguir' : 'Pausar'}>
          <span className="text-sm text-muted">{fase === 'prepara' ? 'Empieza en' : `Ejercicio ${i + 1} de ${pasos.length}`}</span>
          <span className="text-[26px] leading-tight font-bold">
            {fase === 'prepara' ? pasos[0].nombre : p.nombre}
            {fase === 'en-curso' && p.lado && <span className="block text-base font-semibold text-accent-soft">lado {p.lado}</span>}
          </span>
          <span className={`text-[110px] leading-none font-bold tabular-nums ${pausa ? 'text-muted' : ''}`}>{restante}</span>
          {fase === 'en-curso' && (p.pista || COMO_EJ[p.nombre]) && <span className="text-[15px] text-muted">{p.pista ?? COMO_EJ[p.nombre].como}</span>}
          <span className="text-xs text-muted">{pausa ? 'En pausa · toca para seguir' : 'Toca la pantalla para pausar'}</span>
          {sig && fase === 'en-curso' && (
            <span className="mt-2 text-[13px] text-muted">
              Después: {sig.nombre}
              {sig.lado ? ` (${sig.lado})` : ''}
            </span>
          )}
        </button>
      )}

      {fase === 'fin' && (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
          <span className="text-[56px]" aria-hidden>
            🧘
          </span>
          <span className="text-2xl font-bold">¡Rutina terminada!</span>
          <span className="text-muted">{Math.round(total / 60)} minutos de movilidad: suma a tu racha de hoy.</span>
        </div>
      )}

      <div className="pb-safe flex flex-col gap-2 px-4 pb-4">
        {fase === 'listo' && (
          <button onClick={empezar} className="h-14 rounded-2xl bg-accent text-base font-semibold text-accent-ink">
            Empezar ({Math.round(total / 60)} min, con voz)
          </button>
        )}
        {fase === 'en-curso' && (
          <button onClick={saltar} className="h-12 rounded-2xl bg-card-2 text-sm font-semibold">
            Saltar ejercicio
          </button>
        )}
        {fase === 'fin' && (
          <button onClick={onClose} className="h-14 rounded-2xl bg-accent text-base font-semibold text-accent-ink">
            Listo
          </button>
        )}
      </div>
    </div>
  )
}
