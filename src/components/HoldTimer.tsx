import { useEffect, useRef, useState } from 'react'
import { useModulos } from './Modulos'
import { IconX } from './Icons'
import { getSkill } from '../lib/catalogo'
import { guiaDe } from '../data/guias'
import { cargarPose, evaluar, lado, soportaPose, type Punto } from '../lib/pose'
import { anclarSilueta, lineaSilueta, siluetaIdeal } from '../lib/silueta'
import { senalDe } from '../data/senales'
import { CalidadHold, consejoCalidad, etiquetaCalidad, soportaCalidad, type Calidad } from '../lib/calidad'
import { registrar } from '../lib/store'
import { decir, mantenerPantalla, pitido } from '../lib/voz'

type Fase = 'listo' | 'cuenta' | 'hold' | 'fin'

/**
 * Cronómetro de holds manos libres: cuenta atrás con voz, cuenta los segundos en voz alta,
 * pitido al llegar a la meta. Con la cámara, empieza y para solo según tu postura.
 */
export default function HoldTimer({ skillId, nivel, onClose, inicialCamara = false }: { skillId: string; nivel: number; onClose: () => void; inicialCamara?: boolean }) {
  const s = getSkill(skillId)!
  const meta = guiaDe(skillId, nivel)?.meta ?? s.objetivo
  const [fase, setFase] = useState<Fase>('listo')
  const [cuenta, setCuenta] = useState(3)
  const [seg, setSeg] = useState(0)
  const on = useModulos()
  const [camara, setCamara] = useState(() => inicialCamara && soportaPose(skillId))
  const [camEstado, setCamEstado] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [enPos, setEnPos] = useState(false)
  const calidadRef = useRef<CalidadHold | null>(null)
  const [calidad, setCalidad] = useState<Calidad | null>(null)
  const inicio = useRef(0)
  const ultimoDicho = useRef(0)
  const soltar = useRef<() => void>(() => {})
  const videoRef = useRef<HTMLVideoElement>(null)
  const idealRef = useRef<SVGPolylineElement>(null)
  const cuerpoRef = useRef<SVGPolylineElement>(null)
  const faseRef = useRef(fase)
  faseRef.current = fase
  const puedeCamara = soportaPose(skillId)

  // cuenta atrás 3-2-1
  useEffect(() => {
    if (fase !== 'cuenta') return
    if (cuenta === 0) {
      pitido(1200, 300)
      decir('¡Ya!')
      inicio.current = Date.now()
      ultimoDicho.current = 0
      setSeg(0)
      setFase('hold')
      return
    }
    pitido(660)
    decir(String(cuenta))
    const t = setTimeout(() => setCuenta((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [fase, cuenta])

  // segundos en voz alta: cada segundo hasta 10, luego cada 5
  useEffect(() => {
    if (fase !== 'hold') return
    const t = setInterval(() => {
      const n = Math.floor((Date.now() - inicio.current) / 1000)
      setSeg(n)
      if (n > ultimoDicho.current) {
        ultimoDicho.current = n
        if (n === meta) {
          pitido(1320, 400)
          decir(`${n}. ¡Meta!`)
        } else if (n <= 10 || n % 5 === 0) decir(String(n))
      }
    }, 100)
    return () => clearInterval(t)
  }, [fase, meta])

  useEffect(() => () => soltar.current(), [])

  const empezar = async () => {
    soltar.current = await mantenerPantalla()
    const senal = on('senales') ? senalDe(skillId) : undefined
    decir(senal ? `Prepárate. ${senal}` : 'Prepárate')
    setCuenta(3)
    setFase('cuenta')
  }
  const parar = () => {
    if (faseRef.current !== 'hold') return
    const n = Math.floor((Date.now() - inicio.current) / 1000)
    setSeg(n)
    pitido(440, 400)
    const c = calidadRef.current?.resultado() ?? null
    setCalidad(c)
    decir(c ? `${n} segundos. Calidad ${c.total} sobre 100` : `${n} segundos`)
    setFase('fin')
  }

  // modo cámara: arranca al entrar en posición, para al perderla > 0,8 s
  useEffect(() => {
    if (!camara) return
    let stream: MediaStream | null = null
    let raf = 0
    let vivo = true
    let fuera = 0
    const dibujarSilueta = (pts: Punto[]) => {
      const ideal = siluetaIdeal(skillId, nivel)
      const puntos = (l: Punto[]) => l.map((q) => `${q.x * 640},${q.y * 480}`).join(' ')
      if (!ideal || pts.length < 29 || lado(pts).visible < 0.5) {
        idealRef.current?.setAttribute('points', '')
        cuerpoRef.current?.setAttribute('points', '')
        return
      }
      const l = lado(pts)
      idealRef.current?.setAttribute('points', puntos(lineaSilueta(anclarSilueta(ideal, l))))
      cuerpoRef.current?.setAttribute('points', puntos([l.muneca, l.hombro, l.cadera, l.rodilla, l.tobillo]))
    }
    let ultimoAviso = ''
    let ultimoAvisoT = 0
    ;(async () => {
      try {
        setCamEstado('Cargando detector de pose…')
        const [lm, st] = await Promise.all([cargarPose(), navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false })])
        stream = st
        if (!vivo) return
        const v = videoRef.current!
        v.srcObject = st
        await v.play()
        soltar.current = await mantenerPantalla()
        setCamEstado(null)
        decir('Ponte de perfil a la cámara')
        const loop = () => {
          if (!vivo) return
          if (v.readyState >= 2) {
            const res = lm.detectForVideo(v, performance.now())
            const pts = (res.landmarks[0] ?? []) as Punto[]
            const r = evaluar(skillId, nivel, pts)
            dibujarSilueta(pts)
            setEnPos(r.enPosicion)
            setAviso(r.aviso ?? null)
            const ahora = Date.now()
            if (r.aviso && faseRef.current === 'hold' && (r.aviso !== ultimoAviso || ahora - ultimoAvisoT > 4000)) {
              ultimoAviso = r.aviso
              ultimoAvisoT = ahora
              pitido(330, 120)
            }
            if (r.enPosicion) {
              fuera = 0
              if (faseRef.current === 'listo') {
                pitido(1200, 300)
                inicio.current = Date.now()
                ultimoDicho.current = 0
                calidadRef.current = new CalidadHold(skillId, nivel)
                setFase('hold')
              }
              if (faseRef.current === 'hold') calidadRef.current?.add(performance.now(), (res.landmarks[0] ?? []) as Punto[])
            } else if (faseRef.current === 'hold') {
              fuera ||= ahora
              if (ahora - fuera > 800) parar()
            }
          }
          raf = requestAnimationFrame(loop)
        }
        loop()
      } catch (e) {
        setCamEstado(e instanceof DOMException && e.name === 'NotAllowedError' ? 'Sin permiso para la cámara' : 'No se pudo iniciar la cámara o el detector')
      }
    })()
    return () => {
      vivo = false
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach((t) => t.stop())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camara])

  const guardar = () => {
    if (seg > 0) registrar(skillId, nivel, seg, calidad ? { calidad: calidad.total } : {})
    onClose()
  }

  const pct = Math.min(100, (seg / meta) * 100)
  return (
    <div className="fixed inset-0 z-[55] flex flex-col bg-bg" role="dialog" aria-modal="true" aria-label="Cronómetro manos libres">
      <div className="pt-safe flex items-center justify-between px-4">
        <div className="flex flex-col">
          <span className="text-xs font-semibold text-accent-soft">MANOS LIBRES</span>
          <span className="text-[15px] font-semibold">{s.progresiones[nivel]}</span>
        </div>
        <button aria-label="Cerrar" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full bg-card-2 text-muted">
          <IconX />
        </button>
      </div>

      {camara && (
        <div className="relative mx-4 mt-3 overflow-hidden rounded-2xl bg-black">
          <video ref={videoRef} playsInline muted className="aspect-[4/3] w-full -scale-x-100 object-cover" />
          <svg viewBox="0 0 640 480" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            <polyline ref={idealRef} fill="none" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="6" strokeDasharray="14 12" strokeLinecap="round" strokeLinejoin="round" />
            <polyline ref={cuerpoRef} fill="none" stroke="var(--color-accent, #a3e635)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className={`absolute top-2 left-2 rounded-full px-2.5 py-1 text-xs font-semibold ${enPos ? 'bg-accent text-accent-ink' : 'bg-black/60 text-fg'}`}>
            {camEstado ?? (enPos ? 'En posición' : 'Fuera de posición')}
          </span>
          {aviso && <span className="absolute right-2 bottom-2 left-2 rounded-xl bg-red-500/85 px-3 py-2 text-center text-sm font-bold text-white">{aviso}</span>}
        </div>
      )}

      {/* toda esta zona es un botón grande para parar sin apuntar */}
      <button
        onClick={fase === 'hold' ? parar : undefined}
        disabled={fase !== 'hold'}
        className="flex flex-1 flex-col items-center justify-center gap-3 disabled:cursor-default"
        aria-label={fase === 'hold' ? 'Parar' : undefined}
      >
        {fase === 'cuenta' ? (
          <span className="text-[120px] leading-none font-bold text-accent tabular-nums">{cuenta}</span>
        ) : (
          <>
            <span className={`leading-none font-bold tabular-nums ${camara ? 'text-[80px]' : 'text-[120px]'} ${seg >= meta ? 'text-accent' : ''}`}>{seg}</span>
            <span className="text-muted">segundos · meta {meta} s</span>
            <div className="h-2 w-60 overflow-hidden rounded-full bg-track">
              <div className="h-full bg-accent transition-[width]" style={{ width: `${pct}%` }} />
            </div>
            {fase === 'hold' && <span className="mt-2 text-sm text-muted">{camara ? 'Para sola al salir de la posición' : 'Toca la pantalla para parar'}</span>}
          </>
        )}
      </button>

      <div className="pb-safe flex flex-col gap-2 px-4 pb-4">
        {fase === 'fin' && calidad && (
          <div className="flex flex-col gap-2 rounded-2xl bg-card p-3.5">
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-accent tabular-nums">{calidad.total}</span>
              <span className="text-sm text-muted">/ 100 · {etiquetaCalidad(calidad.total)}</span>
            </div>
            <div className="flex gap-4 text-[13px]">
              <span>Línea del cuerpo <b>{calidad.linea}</b></span>
              <span>Temblor <b>{calidad.temblor}</b></span>
            </div>
            <span className="text-xs text-muted">{consejoCalidad(calidad)}</span>
          </div>
        )}
        {fase === 'fin' && camara && !calidad && soportaCalidad(skillId) && <span className="text-center text-xs text-muted">Hold demasiado corto para puntuar la calidad.</span>}
        {fase === 'listo' && (
          <>
            {!camara && (
              <button onClick={empezar} className="h-14 rounded-2xl bg-accent text-base font-semibold text-accent-ink">
                Empezar (cuenta atrás 3 s)
              </button>
            )}
            {puedeCamara && (camara || on('camara')) && (
              <button onClick={() => setCamara((c) => !c)} className="h-12 rounded-2xl bg-card-2 text-sm font-semibold">
                {camara ? 'Usar sin cámara' : 'Usar cámara (detecta la postura)'}
              </button>
            )}
            {camara && (
              <ol className="m-0 flex list-decimal flex-col gap-1 rounded-2xl bg-card px-4 py-3 pl-8 text-[13px] text-muted">
                <li>Apoya el móvil a 2-3 m, a la altura de la cadera, con la cámara frontal mirando hacia ti.</li>
                <li>Ponte <b className="text-fg">de perfil</b> y comprueba que se te ve entero, de la cabeza a los pies.</li>
                <li>Entra en la posición: el cronómetro arranca solo y para al salir. Avisa con un pitido si se te cae la cadera o doblas los codos.</li>
                <li>La línea blanca discontinua es la postura ideal, colocada sobre tu hombro: haz que tu línea de color la siga.</li>
                <li>El vídeo se analiza en el móvil y no se guarda ni se sube.</li>
              </ol>
            )}
          </>
        )}
        {fase === 'fin' && (
          <>
            <button onClick={guardar} className="h-14 rounded-2xl bg-accent text-base font-semibold text-accent-ink">
              Guardar {seg} s
            </button>
            <button
              onClick={() => {
                setSeg(0)
                setCalidad(null)
                setFase('listo')
              }}
              className="h-12 rounded-2xl bg-card-2 text-sm font-semibold"
            >
              Repetir sin guardar
            </button>
          </>
        )}
      </div>
    </div>
  )
}
