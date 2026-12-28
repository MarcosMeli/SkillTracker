import { useEffect, useMemo, useRef, useState } from 'react'
import { IconFuerza, IconMas, IconPerfil, IconProgreso, IconSkills } from './components/Icons'
import Progreso from './screens/Progreso'
import Skills from './screens/Skills'
import SkillDetalle from './screens/SkillDetalle'
import Registrar from './screens/Registrar'
import Rutina from './screens/Rutina'
import LogroToast from './components/LogroToast'
import HoldTimer from './components/HoldTimer'
import RepCounter from './components/RepCounter'
import Onboarding from './screens/Onboarding'
import FichaSkill from './components/FichaSkill'
import AvisoDemo from './components/AvisoDemo'
import { esPrimeraVez, getEstado, necesitaOnboarding, useEstado } from './lib/store'
import { useAvisosGtg } from './components/Gtg'
import { useAvisosReto, useTextosPush } from './components/Mejoras'
import { aplicarEstilo, metricaNivel, getSkill } from './lib/catalogo'
import Perfil from './screens/Perfil'
import Amigos from './screens/Amigos'
import VideoComparar from './components/VideoComparar'
import { useModulos } from './components/Modulos'
import { useTema } from './lib/tema'

export type Tab = 'progreso' | 'skills' | 'rutina' | 'perfil'

export interface Nav {
  abrirSkill: (id: string) => void
  registrar: (skillId?: string, nivel?: number) => void
  irA: (t: Tab) => void
  /** cronómetro de holds; con camara=true abre directamente la detección de postura */
  hold: (skillId: string, nivel: number, camara?: boolean) => void
  /** contador de repeticiones con la cámara */
  reps: (skillId: string, nivel: number) => void
  comparar: (skillId?: string, nivel?: number) => void
  amigos: () => void
  /** modo enseñar: ficha de la skill para compartir */
  ficha: (skillId: string) => void
  /** repetir el test inicial */
  onboarding: () => void
}

// Accesos rápidos (atajos del icono de la app): ?accion=registrar | hold, ?tab=rutina
const params = new URLSearchParams(window.location.search)
const accion = params.get('accion')
// ?ficha=<skillId>: ficha de una skill que te pasó un amigo (modo enseñar)
const fichaInicial = params.get('ficha')
const tabInicial = (params.get('tab') as Tab | null) ?? 'progreso'
if (accion || params.get('tab') || fichaInicial) history.replaceState(null, '', window.location.pathname)

/** Skill de holds más reciente (para abrir el cronómetro directo). */
function holdReciente(): { skillId: string; nivel: number } {
  const e = getEstado()
  for (const r of e.historial) {
    const s = getSkill(r.skillId)
    if (s && metricaNivel(s, r.nivel) === 'segundos') return { skillId: r.skillId, nivel: e.marcas[r.skillId]?.nivel ?? r.nivel }
  }
  return { skillId: 'l-sit', nivel: Math.max(0, e.marcas['l-sit']?.nivel ?? 0) }
}

export default function App() {
  const [tab, setTab] = useState<Tab>(['progreso', 'skills', 'rutina', 'perfil'].includes(tabInicial) ? tabInicial : 'progreso')
  const [skillId, setSkillId] = useState<string | null>(null)
  const [sheet, setSheet] = useState<{ skillId?: string; nivel?: number } | null>(accion === 'registrar' ? {} : null)
  const [hold, setHold] = useState<{ skillId: string; nivel: number; camara?: boolean } | null>(accion === 'hold' ? holdReciente : null)
  const [video, setVideo] = useState<{ skillId?: string; nivel?: number } | null>(null)
  const [amigos, setAmigos] = useState(false)
  const [reps, setReps] = useState<{ skillId: string; nivel: number } | null>(null)
  const [ficha, setFicha] = useState<{ skillId: string; recibida?: boolean } | null>(fichaInicial && getSkill(fichaInicial) ? { skillId: fichaInicial, recibida: true } : null)
  const estado = useEstado()
  // nombres estilo calistenia o CrossFit: se aplica antes de pintar las pantallas
  aplicarEstilo(estado.estilo)
  const on = useModulos()
  const conGtg = on('gtg')
  useAvisosReto(estado, on('reto'))
  useTextosPush(estado, on('reto'))
  useAvisosGtg(useMemo(() => (conGtg ? estado : { ...estado, gtg: undefined }), [estado, conGtg]))
  // 'auto': primera vez en el dispositivo; 'manual': repetir el test desde Perfil
  const [onboarding, setOnboarding] = useState<'auto' | 'manual' | null>(() => (necesitaOnboarding(getEstado()) ? 'auto' : null))
  useTema()

  // cartel de bienvenida con aviso de datos de prueba: solo la primera vez en el dispositivo
  const [bienvenida, setBienvenida] = useState(() => esPrimeraVez && !!getEstado().demo)

  const mainRef = useRef<HTMLElement>(null)
  useEffect(() => {
    mainRef.current?.scrollTo(0, 0)
  }, [tab, skillId, amigos])

  const nav: Nav = {
    abrirSkill: (id) => setSkillId(id),
    registrar: (id, nivel) => setSheet({ skillId: id, nivel }),
    irA: (t) => {
      setSkillId(null)
      setAmigos(false)
      setTab(t)
    },
    hold: (id, nivel, camara) => setHold({ skillId: id, nivel, camara }),
    reps: (id, nivel) => setReps({ skillId: id, nivel }),
    ficha: (id) => setFicha({ skillId: id }),
    comparar: (id, nivel) => setVideo({ skillId: id, nivel }),
    onboarding: () => setOnboarding('manual'),
    amigos: () => {
      setSkillId(null)
      setAmigos(true)
    },
  }

  // si llega un perfil por sincronización mientras está abierto el test, se cierra solo
  const mostrarOnboarding = onboarding === 'manual' || (onboarding === 'auto' && necesitaOnboarding(estado))
  if (bienvenida && estado.demo)
    return (
      <div className="pt-safe pb-safe mx-auto flex h-full max-w-[520px] flex-col justify-center gap-6 overflow-y-auto px-5 py-6">
        <div className="flex flex-col gap-3">
          <span className="text-xs font-bold tracking-[2px] text-accent-soft">SKILLTRACKER · CALISTENIA</span>
          <h1 className="m-0 text-[32px] leading-[1.1] font-bold tracking-[-0.6px]">Bienvenido</h1>
          <p className="m-0 text-[15px] leading-relaxed text-muted">Para que veas cómo funciona, la app arranca con un perfil de ejemplo. Puedes explorarlo, usar tu cuenta o empezar de cero.</p>
        </div>
        <AvisoDemo
          grande
          onEmpezar={() => {
            setBienvenida(false)
            setTab('perfil')
          }}
          onBorrado={() => {
            setBienvenida(false)
            setOnboarding('auto')
          }}
        />
        <button onClick={() => setBienvenida(false)} className="h-10 text-sm text-muted">
          Explorar los datos de ejemplo
        </button>
      </div>
    )
  // quien abre una ficha compartida la ve antes que nada (también antes del test inicial)
  if (ficha?.recibida) return <FichaSkill skillId={ficha.skillId} recibida onClose={() => setFicha(null)} />
  if (mostrarOnboarding)
    return (
      <div className="mx-auto flex h-full max-w-[520px] flex-col">
        <Onboarding
          repetir={onboarding === 'manual'}
          onFin={(destino) => {
            setOnboarding(null)
            if (destino) setTab(destino)
          }}
        />
      </div>
    )

  return (
    <div className="mx-auto flex h-full max-w-[520px] flex-col lg:max-w-none lg:flex-row-reverse">
      <main ref={mainRef} className="no-scrollbar flex-1 overflow-y-auto">
        {estado.demo && !skillId && <div className="px-4 pt-3"><AvisoDemo onEmpezar={() => nav.irA('perfil')} /></div>}
        {skillId ? (
          <SkillDetalle key={skillId} id={skillId} nav={nav} onBack={() => setSkillId(null)} />
        ) : amigos ? (
          <Amigos nav={nav} onBack={() => setAmigos(false)} />
        ) : tab === 'progreso' ? (
          <Progreso nav={nav} />
        ) : tab === 'skills' ? (
          <Skills nav={nav} />
        ) : tab === 'rutina' ? (
          <Rutina nav={nav} />
        ) : (
          <Perfil nav={nav} />
        )}
      </main>

      <nav aria-label="Principal" className="pb-safe flex h-[76px] shrink-0 items-center justify-around border-t border-line bg-bar lg:h-full lg:w-[232px] lg:flex-col lg:items-stretch lg:justify-start lg:gap-1 lg:border-t-0 lg:border-r lg:px-3 lg:pt-8">
        <TabBtn label="Progreso" activo={!skillId && !amigos && tab === 'progreso'} onClick={() => nav.irA('progreso')}><IconProgreso /></TabBtn>
        <TabBtn label="Skills" activo={!!skillId || tab === 'skills'} onClick={() => nav.irA('skills')}><IconSkills /></TabBtn>
        <button
          aria-label="Registrar marca"
          onClick={() => nav.registrar(skillId ?? undefined)}
          className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-accent text-accent-ink active:scale-95 transition-transform lg:order-last lg:mt-4 lg:h-11 lg:w-full lg:rounded-xl"
        >
          <IconMas />
        </button>
        <TabBtn label="Entrenar" activo={!skillId && !amigos && tab === 'rutina'} onClick={() => nav.irA('rutina')}><IconFuerza /></TabBtn>
        <TabBtn label="Perfil" activo={!skillId && (amigos || tab === 'perfil')} onClick={() => nav.irA('perfil')}><IconPerfil /></TabBtn>
      </nav>

      {sheet && <Registrar inicial={sheet} onClose={() => setSheet(null)} />}
      {hold && <HoldTimer skillId={hold.skillId} nivel={hold.nivel} inicialCamara={hold.camara} onClose={() => setHold(null)} />}
      {ficha && <FichaSkill skillId={ficha.skillId} onClose={() => setFicha(null)} />}
      {reps && <RepCounter skillId={reps.skillId} nivel={reps.nivel} onClose={() => setReps(null)} />}
      {video && <VideoComparar skillId={video.skillId} nivel={video.nivel} onClose={() => setVideo(null)} />}
      <LogroToast onAbrirSkill={nav.abrirSkill} />
    </div>
  )
}

function TabBtn({ label, activo, onClick, children }: { label: string; activo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-current={activo ? 'page' : undefined}
      className={`flex min-w-[56px] flex-col items-center gap-[3px] text-[11px] lg:h-11 lg:flex-row lg:gap-3 lg:rounded-xl lg:px-3 lg:text-sm ${activo ? 'text-accent lg:bg-card' : 'text-muted lg:hover:bg-card/60'}`}
    >
      {children}
      {label}
    </button>
  )
}
