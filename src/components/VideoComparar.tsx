import { useEffect, useRef, useState } from 'react'
import { IconX } from './Icons'
import { getSkill } from '../lib/catalogo'
import { guiaDe, urlVideo } from '../data/guias'

const VELOCIDADES = [0.25, 0.5, 1]
const FRAME = 1 / 30

/**
 * Compara tu técnica con una referencia: dos vídeos locales lado a lado (o uno encima de otro),
 * reproducción sincronizada, cámara lenta, avance cuadro a cuadro y desfase para alinear el inicio.
 * Los vídeos se abren desde el dispositivo y nunca se suben.
 */
export default function VideoComparar({ skillId, nivel, onClose }: { skillId?: string; nivel?: number; onClose: () => void }) {
  const s = skillId ? getSkill(skillId) : undefined
  const guia = skillId ? guiaDe(skillId, nivel ?? 0) : undefined
  const [mio, setMio] = useState<string | null>(null)
  const [ref, setRef] = useState<string | null>(null)
  const [vel, setVel] = useState(0.5)
  const [desfase, setDesfase] = useState(0) // segundos que la referencia va adelantada
  const [tiempo, setTiempo] = useState(0)
  const [duracion, setDuracion] = useState(0)
  const [play, setPlay] = useState(false)
  const [apilado, setApilado] = useState(false)
  const [espejo, setEspejo] = useState(false)
  const vMio = useRef<HTMLVideoElement>(null)
  const vRef = useRef<HTMLVideoElement>(null)

  useEffect(() => () => {
    if (mio) URL.revokeObjectURL(mio)
  }, [mio])
  useEffect(() => () => {
    if (ref) URL.revokeObjectURL(ref)
  }, [ref])

  const videos = () => [vMio.current, vRef.current].filter((v): v is HTMLVideoElement => !!v && !!v.src)

  useEffect(() => {
    for (const v of videos()) v.playbackRate = vel
  }, [vel, mio, ref])

  // mantiene la referencia sincronizada con tu vídeo mientras se reproduce
  useEffect(() => {
    if (!play) return
    let raf = 0
    const loop = () => {
      const a = vMio.current
      const b = vRef.current
      const base = a?.src ? a : b
      if (base) setTiempo(base.currentTime)
      if (a?.src && b?.src) {
        const objetivo = a.currentTime + desfase
        if (Math.abs(b.currentTime - objetivo) > 0.08) b.currentTime = Math.max(0, objetivo)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [play, desfase])

  const irA = (t: number) => {
    const a = vMio.current
    const b = vRef.current
    if (a?.src) a.currentTime = Math.max(0, t)
    if (b?.src) b.currentTime = Math.max(0, a?.src ? t + desfase : t)
    setTiempo(Math.max(0, t))
  }

  const alternar = async () => {
    const vs = videos()
    if (!vs.length) return
    if (play) {
      vs.forEach((v) => v.pause())
      setPlay(false)
    } else {
      irA(tiempo >= duracion - 0.05 ? 0 : tiempo)
      await Promise.all(vs.map((v) => v.play().catch(() => undefined)))
      setPlay(true)
    }
  }

  const paso = (n: number) => {
    videos().forEach((v) => v.pause())
    setPlay(false)
    irA(tiempo + n * FRAME)
  }

  const onMeta = () => {
    const base = vMio.current?.src ? vMio.current : vRef.current
    setDuracion(base?.duration && isFinite(base.duration) ? base.duration : 0)
    for (const v of videos()) v.playbackRate = vel
  }

  const fmt = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`

  return (
    <div className="anim-fade fixed inset-0 z-50 flex flex-col bg-bg" role="dialog" aria-modal="true" aria-label="Comparar técnica">
      <div className="pt-safe flex items-center justify-between px-4 pb-2">
        <div className="flex flex-col">
          <span className="text-xs text-muted">Comparar técnica</span>
          <span className="text-[17px] font-semibold">{s ? (nivel !== undefined ? s.progresiones[nivel] : s.nombre) : 'Tu vídeo vs referencia'}</span>
        </div>
        <button aria-label="Cerrar" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full bg-card-2 text-muted">
          <IconX width={18} height={18} />
        </button>
      </div>

      <div className={`flex min-h-0 flex-1 gap-1.5 px-2 ${apilado ? 'flex-col' : 'flex-row'}`}>
        <Panel titulo="Tú" url={mio} vRef={vMio} onArchivo={setMio} onMeta={onMeta} grabar />
        <Panel titulo="Referencia" url={ref} vRef={vRef} onArchivo={setRef} onMeta={onMeta} espejo={espejo} />
      </div>

      <div className="pb-safe flex flex-col gap-2.5 px-4 pt-3 pb-4">
        <div className="flex items-center gap-2 text-xs text-muted tabular-nums">
          <span className="w-12">{fmt(tiempo)}</span>
          <input
            type="range"
            min={0}
            max={duracion || 1}
            step={FRAME}
            value={Math.min(tiempo, duracion || 1)}
            onChange={(e) => irA(Number(e.target.value))}
            aria-label="Posición"
            className="flex-1 accent-[var(--color-accent)]"
          />
          <span className="w-12 text-right">{fmt(duracion)}</span>
        </div>
        <div className="flex items-center justify-center gap-2">
          <button onClick={() => paso(-1)} aria-label="Cuadro anterior" className="h-11 w-14 rounded-xl bg-card-2 text-sm font-semibold">
            ◀︎ 1
          </button>
          <button onClick={alternar} disabled={!mio && !ref} className="h-11 flex-1 rounded-xl bg-accent text-sm font-semibold text-accent-ink disabled:opacity-40">
            {play ? 'Pausa' : 'Reproducir'}
          </button>
          <button onClick={() => paso(1)} aria-label="Cuadro siguiente" className="h-11 w-14 rounded-xl bg-card-2 text-sm font-semibold">
            1 ▶︎
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          {VELOCIDADES.map((v) => (
            <button key={v} onClick={() => setVel(v)} aria-pressed={vel === v} className={`h-9 flex-1 rounded-lg text-[13px] font-semibold ${vel === v ? 'bg-chip text-fg' : 'bg-card text-muted'}`}>
              {v}×
            </button>
          ))}
          <button onClick={() => setApilado((x) => !x)} className="h-9 flex-1 rounded-lg bg-card text-[13px] text-muted">
            {apilado ? 'Lado a lado' : 'Apilar'}
          </button>
          <button onClick={() => setEspejo((x) => !x)} aria-pressed={espejo} className={`h-9 flex-1 rounded-lg text-[13px] ${espejo ? 'bg-chip text-fg' : 'bg-card text-muted'}`}>
            Espejo
          </button>
        </div>
        {mio && ref && (
          <div className="flex items-center gap-2 text-[13px]">
            <span className="whitespace-nowrap text-muted">Alinear</span>
            <button onClick={() => setDesfase((d) => Math.round((d - 0.1) * 10) / 10)} className="h-8 w-10 rounded-lg bg-card-2">
              −
            </button>
            <span className="w-20 text-center tabular-nums">
              ref {desfase >= 0 ? '+' : ''}
              {desfase.toFixed(1)} s
            </span>
            <button onClick={() => setDesfase((d) => Math.round((d + 0.1) * 10) / 10)} className="h-8 w-10 rounded-lg bg-card-2">
              +
            </button>
            <button
              onClick={() => {
                if (vMio.current && vRef.current) setDesfase(Math.round((vRef.current.currentTime - vMio.current.currentTime) * 10) / 10)
              }}
              className="ml-auto h-8 rounded-lg bg-card-2 px-2.5 text-xs"
            >
              Fijar aquí
            </button>
          </div>
        )}
        {!(mio && ref) && (
          <span className="text-xs text-muted">
            Graba tu serie o elige un vídeo, y como referencia otro vídeo tuyo (tu mejor serie) o uno descargado o grabado de pantalla
            {guia && (
              <>
                {' '}
                (
                <a href={urlVideo(guia)} target="_blank" rel="noreferrer" className="text-accent">
                  buscar referencias
                </a>
                )
              </>
            )}
            . Los vídeos no salen del dispositivo.
          </span>
        )}
      </div>
    </div>
  )
}

function Panel({
  titulo,
  url,
  vRef,
  onArchivo,
  onMeta,
  grabar,
  espejo,
}: {
  titulo: string
  url: string | null
  vRef: React.RefObject<HTMLVideoElement | null>
  onArchivo: (u: string) => void
  onMeta: () => void
  grabar?: boolean
  espejo?: boolean
}) {
  const elegir = (f: File | undefined) => f && onArchivo(URL.createObjectURL(f))
  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-card">
      <span className="absolute top-2 left-2 z-10 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold">{titulo}</span>
      {url ? (
        <>
          <video
            ref={vRef}
            src={url}
            playsInline
            muted
            preload="auto"
            onLoadedMetadata={onMeta}
            className="h-full w-full object-contain"
            style={espejo ? { transform: 'scaleX(-1)' } : undefined}
          />
          <label className="absolute top-2 right-2 z-10 cursor-pointer rounded-full bg-black/60 px-2 py-0.5 text-[11px]">
            Cambiar
            <input type="file" accept="video/*" className="hidden" onChange={(e) => elegir(e.target.files?.[0])} />
          </label>
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-3">
          {grabar && (
            <label className="flex h-10 w-full max-w-[160px] cursor-pointer items-center justify-center rounded-xl bg-accent text-[13px] font-semibold text-accent-ink">
              Grabar
              <input type="file" accept="video/*" capture="environment" className="hidden" onChange={(e) => elegir(e.target.files?.[0])} />
            </label>
          )}
          <label className="flex h-10 w-full max-w-[160px] cursor-pointer items-center justify-center rounded-xl bg-card-2 text-[13px] font-semibold">
            Elegir vídeo
            <input type="file" accept="video/*" className="hidden" onChange={(e) => elegir(e.target.files?.[0])} />
          </label>
        </div>
      )}
    </div>
  )
}
