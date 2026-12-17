import { useEffect, useRef, useState } from 'react'
import { IconFuerza, IconMas, IconPerfil, IconProgreso, IconSkills } from './components/Icons'
import Progreso from './screens/Progreso'
import Skills from './screens/Skills'
import SkillDetalle from './screens/SkillDetalle'
import Registrar from './screens/Registrar'
import Fuerza from './screens/Fuerza'
import Perfil from './screens/Perfil'

export type Tab = 'progreso' | 'skills' | 'fuerza' | 'perfil'

export interface Nav {
  abrirSkill: (id: string) => void
  registrar: (skillId?: string, nivel?: number) => void
  irA: (t: Tab) => void
}

export default function App() {
  const [tab, setTab] = useState<Tab>('progreso')
  const [skillId, setSkillId] = useState<string | null>(null)
  const [sheet, setSheet] = useState<{ skillId?: string; nivel?: number } | null>(null)

  const mainRef = useRef<HTMLElement>(null)
  useEffect(() => {
    mainRef.current?.scrollTo(0, 0)
  }, [tab, skillId])

  const nav: Nav = {
    abrirSkill: (id) => setSkillId(id),
    registrar: (id, nivel) => setSheet({ skillId: id, nivel }),
    irA: (t) => {
      setSkillId(null)
      setTab(t)
    },
  }

  return (
    <div className="mx-auto flex h-full max-w-[520px] flex-col">
      <main ref={mainRef} className="no-scrollbar flex-1 overflow-y-auto">
        {skillId ? (
          <SkillDetalle key={skillId} id={skillId} nav={nav} onBack={() => setSkillId(null)} />
        ) : tab === 'progreso' ? (
          <Progreso nav={nav} />
        ) : tab === 'skills' ? (
          <Skills nav={nav} />
        ) : tab === 'fuerza' ? (
          <Fuerza nav={nav} />
        ) : (
          <Perfil />
        )}
      </main>

      <nav aria-label="Principal" className="pb-safe flex h-[76px] shrink-0 items-center justify-around border-t border-line bg-bar">
        <TabBtn label="Progreso" activo={!skillId && tab === 'progreso'} onClick={() => nav.irA('progreso')}><IconProgreso /></TabBtn>
        <TabBtn label="Skills" activo={!!skillId || tab === 'skills'} onClick={() => nav.irA('skills')}><IconSkills /></TabBtn>
        <button
          aria-label="Registrar marca"
          onClick={() => nav.registrar(skillId ?? undefined)}
          className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-accent text-accent-ink active:scale-95 transition-transform"
        >
          <IconMas />
        </button>
        <TabBtn label="Fuerza" activo={!skillId && tab === 'fuerza'} onClick={() => nav.irA('fuerza')}><IconFuerza /></TabBtn>
        <TabBtn label="Perfil" activo={!skillId && tab === 'perfil'} onClick={() => nav.irA('perfil')}><IconPerfil /></TabBtn>
      </nav>

      {sheet && <Registrar inicial={sheet} onClose={() => setSheet(null)} />}
    </div>
  )
}

function TabBtn({ label, activo, onClick, children }: { label: string; activo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-current={activo ? 'page' : undefined}
      className={`flex min-w-[56px] flex-col items-center gap-[3px] text-[11px] ${activo ? 'text-accent' : 'text-muted'}`}
    >
      {children}
      {label}
    </button>
  )
}
