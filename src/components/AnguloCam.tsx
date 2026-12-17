import { useEffect, useRef, useState } from 'react'
import { IconX } from './Icons'
import type { TestRom } from '../data/movilidad'
import { medirAngulo } from '../lib/angulos'
import { cargarPose } from '../lib/pose'
import type { Punto } from '../lib/reps'
import { registrarRom } from '../lib/store'
import { decir, mantenerPantalla, pitido } from '../lib/voz'

/**
 * Mide un ángulo de movilidad con la cámara. Guarda la mejor lectura estable
 * (mantenida ~1 s) y la registra como medición del test.
 */
export default function AnguloCam({ test, onClose }: { test: TestRom; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [estado, setEstado] = useState<string | null>('Cargando detector de pose…')
  const [actual, setActual] = useState<number | null>(null)
  const [mejor, setMejor] = useState<number | null>(null)
  const tipo = test.camara!
  const esMejor = (a: number, b: number | null) => b === null || (test.mejor === 'mayor' ? a > b : a < b)

  useEffect(() => {
    let stream: MediaStream | null = null
    let raf = 0
    let vivo = true
    let soltar = () => {}
    const ventana: number[] = []
    let mejorLocal: number | null = null
    let ultimoPitido = 0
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
        decir('Colócate y aguanta la posición')
        let ultimo = 0
        const loop = () => {
          if (!vivo) return
          if (v.readyState >= 2) {
            const res = lm.detectForVideo(v, performance.now())
            const a = medirAngulo((res.landmarks[0] ?? []) as Punto[], tipo)
            if (a !== null) {
              ventana.push(a)
              if (ventana.length > 20) ventana.shift()
              // estable: 20 lecturas (~0,7-1 s) con menos de 6° de diferencia
              if (ventana.length === 20 && Math.max(...ventana) - Math.min(...ventana) < 6) {
                const media = Math.round(ventana.reduce((x, y) => x + y, 0) / ventana.length)
                if (esMejor(media, mejorLocal)) {
                  mejorLocal = media
                  setMejor(media)
                  if (performance.now() - ultimoPitido > 1500) {
                    ultimoPitido = performance.now()
                    pitido(1100, 120)
                  }
                }
              }
            }
            if (performance.now() - ultimo > 150) {
              ultimo = performance.now()
              setActual(a === null ? null : Math.round(a))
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
      stream?.getTracks().forEach((t) => t.stop())
      soltar()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const guardar = () => {
    if (mejor !== null) registrarRom(test.id, mejor, true)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[55] flex flex-col bg-bg" role="dialog" aria-modal="true" aria-label={`Medir ${test.nombre}`}>
      <div className="pt-safe flex items-center justify-between px-4">
        <div className="flex flex-col">
          <span className="text-xs font-semibold text-accent-soft">MEDIR CON LA CÁMARA</span>
          <span className="text-[15px] font-semibold">{test.nombre}</span>
        </div>
        <button aria-label="Cerrar" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full bg-card-2 text-muted">
          <IconX />
        </button>
      </div>
      <div className="relative mx-4 mt-3 overflow-hidden rounded-2xl bg-black">
        <video ref={videoRef} playsInline muted className="aspect-[4/3] w-full -scale-x-100 object-cover" />
        <span className="absolute top-2 left-2 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold">{estado ?? (actual === null ? 'No te veo bien' : `Ahora ${actual}°`)}</span>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-1">
        <span className="text-sm text-muted">Mejor lectura estable</span>
        <span className="text-[88px] leading-none font-bold tabular-nums">{mejor ?? '—'}°</span>
        <span className="text-xs text-muted">
          {test.mejor === 'mayor' ? 'Más es mejor' : 'Menos es mejor'} · referencia: {test.ref[0]}° justo, {test.ref[1]}° bien
        </span>
      </div>
      <div className="pb-safe flex flex-col gap-2 px-4 pb-4">
        <p className="m-0 rounded-2xl bg-card px-3.5 py-3 text-[13px] text-muted">{test.como} Aguanta un segundo quieto en tu mejor posición: guarda la mejor lectura estable.</p>
        <button onClick={guardar} disabled={mejor === null} className="h-14 rounded-2xl bg-accent text-base font-semibold text-accent-ink disabled:opacity-40">
          Guardar {mejor ?? ''}°
        </button>
      </div>
    </div>
  )
}
