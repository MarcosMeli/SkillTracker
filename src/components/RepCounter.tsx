import { useEffect, useRef, useState } from 'react'
import { IconX } from './Icons'
import { getSkill } from '../lib/catalogo'
import { guiaDe } from '../data/guias'
import { cargarPose } from '../lib/pose'
import { ContadorReps, reglaReps, type Punto } from '../lib/reps'
import RitmoReps from './RitmoReps'
import { registrar } from '../lib/store'
import { cargaNivel } from '../lib/carga'
import { getEstado } from '../lib/store'
import { decir, mantenerPantalla, pitido } from '../lib/voz'

/**
 * Contador de repeticiones con la cámara: dice cada rep en voz alta, avisa de las parciales
 * (no las cuenta) y al terminar guarda la serie. Todo se analiza en el móvil.
 */
export default function RepCounter({ skillId, nivel, onClose }: { skillId: string; nivel: number; onClose: () => void }) {
  const s = getSkill(skillId)!
  const regla = reglaReps(skillId, nivel)!
  const meta = guiaDe(skillId, nivel)?.meta ?? s.objetivo
  const [reps, setReps] = useState(0)
  /** duración de cada rep, en décimas de segundo */
  const [ds, setDs] = useState<number[]>([])
  const [parciales, setParciales] = useState(0)
  const [listo, setListo] = useState(false)
  const [angulo, setAngulo] = useState<number | null>(null)
  const [estado, setEstado] = useState<string | null>('Cargando detector de pose…')
  const [aviso, setAviso] = useState<string | null>(null)
  const [fin, setFin] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const carga = cargaNivel(getEstado(), skillId, nivel)

  useEffect(() => {
    if (fin) return
    let stream: MediaStream | null = null
    let raf = 0
    let vivo = true
    let soltar = () => {}
    let avisoT: ReturnType<typeof setTimeout> | undefined
    const contador = new ContadorReps(regla)
    ;(async () => {
      try {
        const [lm, st] = await Promise.all([cargarPose(), navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false })])
        stream = st
        if (!vivo) return st.getTracks().forEach((t) => t.stop())
        const v = videoRef.current!
        v.srcObject = st
        await v.play()
        soltar = await mantenerPantalla()
        setEstado(null)
        decir('Colócate en la posición de inicio')
        let ultimoAng = 0
        const loop = () => {
          if (!vivo) return
          if (v.readyState >= 2) {
            const res = lm.detectForVideo(v, performance.now())
            const ev = contador.pasoPose((res.landmarks[0] ?? []) as Punto[], performance.now())
            const ang = contador.angulo
            const ahora = performance.now()
            if (ahora - ultimoAng > 120) {
              ultimoAng = ahora
              setAngulo(ang === null ? null : Math.round(ang))
            }
            if (ev?.tipo === 'listo') {
              setListo(true)
              pitido(1200, 200)
              decir('¡Vamos!')
            } else if (ev?.tipo === 'rep') {
              setReps(ev.n)
              const d = Math.max(1, Math.round(ev.ms / 100))
              // en skills de una pierna puede cambiar el lado que lidera: se guarda por número de rep
              setDs((x) => [...x.slice(0, ev.n - 1), d])
              pitido(ev.n === meta ? 1320 : 990, ev.n === meta ? 400 : 120)
              decir(ev.n === meta ? `${ev.n}. ¡Meta!` : String(ev.n))
            } else if (ev?.tipo === 'parcial') {
              setParciales(contador.parciales)
              pitido(330, 200)
              setAviso(regla.parcial)
              clearTimeout(avisoT)
              avisoT = setTimeout(() => setAviso(null), 2500)
            }
          }
          raf = requestAnimationFrame(loop)
        }
        loop()
      } catch (e) {
        setEstado(e instanceof DOMException && e.name === 'NotAllowedError' ? 'Sin permiso para la cámara' : 'No se pudo iniciar la cámara o el detector')
      }
    })()
    return () => {
      vivo = false
      cancelAnimationFrame(raf)
      clearTimeout(avisoT)
      stream?.getTracks().forEach((t) => t.stop())
      soltar()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fin])

  const terminar = () => {
    setFin(true)
    decir(`${reps} repeticiones`)
  }
  const guardar = () => {
    if (reps > 0) registrar(skillId, nivel, reps, { repDs: ds.length === reps && reps >= 3 ? ds : undefined })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[55] flex flex-col bg-bg" role="dialog" aria-modal="true" aria-label="Contador de repeticiones">
      <div className="pt-safe flex items-center justify-between px-4">
        <div className="flex flex-col">
          <span className="text-xs font-semibold text-accent-soft">CONTADOR DE REPS</span>
          <span className="text-[15px] font-semibold">{s.progresiones[nivel]}</span>
        </div>
        <button aria-label="Cerrar" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full bg-card-2 text-muted">
          <IconX />
        </button>
      </div>

      {!fin && (
        <div className="relative mx-4 mt-3 overflow-hidden rounded-2xl bg-black">
          <video ref={videoRef} playsInline muted className="aspect-[4/3] w-full -scale-x-100 object-cover" />
          <span className={`absolute top-2 left-2 rounded-full px-2.5 py-1 text-xs font-semibold ${listo ? 'bg-accent text-accent-ink' : 'bg-black/60 text-fg'}`}>
            {estado ?? (angulo === null ? 'No te veo bien' : listo ? 'Contando' : 'Ponte en la posición de inicio')}
          </span>
          {angulo !== null && !estado && (
            <span className="absolute top-2 right-2 rounded-full bg-black/60 px-2.5 py-1 text-xs tabular-nums">
              {regla.articulacion} {angulo}°
            </span>
          )}
          {aviso && <span className="absolute right-2 bottom-2 left-2 rounded-xl bg-red-500/85 px-3 py-2 text-center text-sm font-bold text-white">{aviso}</span>}
        </div>
      )}

      <div className="flex flex-1 flex-col items-center justify-center gap-2">
        <span className={`text-[96px] leading-none font-bold tabular-nums ${reps >= meta ? 'text-accent' : ''}`}>{reps}</span>
        <span className="text-muted">
          reps · meta {meta}
          {parciales > 0 && ` · ${parciales} parcial${parciales > 1 ? 'es' : ''} sin contar`}
        </span>
        {carga && reps > 0 && (
          <span className="text-sm text-muted">
            ≈ <b className="text-fg">{(carga.kg * reps).toLocaleString('es')} kg</b> movidos en la serie
          </span>
        )}
        {fin && (
          <div className="mt-2 flex items-center gap-3">
            <button aria-label="Una rep menos" onClick={() => setReps((r) => Math.max(0, r - 1))} className="h-12 w-12 rounded-2xl bg-card-2 text-2xl">
              −
            </button>
            <span className="text-xs text-muted">corrige si hace falta</span>
            <button aria-label="Una rep más" onClick={() => setReps((r) => r + 1)} className="h-12 w-12 rounded-2xl bg-card-2 text-2xl">
              +
            </button>
          </div>
        )}
      </div>

      {fin && ds.length >= 3 && (
        <div className="px-4 pb-3">
          <RitmoReps ds={ds} />
        </div>
      )}

      <div className="pb-safe flex flex-col gap-2 px-4 pb-4">
        {!fin ? (
          <>
            {!listo && (
              <ol className="m-0 flex list-decimal flex-col gap-1 rounded-2xl bg-card px-4 py-3 pl-8 text-[13px] text-muted">
                <li>{regla.camara}</li>
                <li>Ponte en la posición de inicio (brazos o piernas estirados): oirás un pitido y empieza a contar.</li>
                <li>Cada rep completa suma; si te quedas corto suena un pitido grave y no cuenta.</li>
                <li>El vídeo se analiza en el móvil y no se guarda ni se sube.</li>
              </ol>
            )}
            <button onClick={terminar} className="h-14 rounded-2xl bg-accent text-base font-semibold text-accent-ink">
              Terminar serie
            </button>
          </>
        ) : (
          <>
            <button onClick={guardar} disabled={reps === 0} className="h-14 rounded-2xl bg-accent text-base font-semibold text-accent-ink disabled:opacity-40">
              Guardar {reps} reps
            </button>
            <button
              onClick={() => {
                setReps(0)
                setDs([])
                setParciales(0)
                setListo(false)
                setEstado('Cargando detector de pose…')
                setFin(false)
              }}
              className="h-12 rounded-2xl bg-card-2 text-sm font-semibold"
            >
              Otra serie sin guardar
            </button>
          </>
        )}
      </div>
    </div>
  )
}
