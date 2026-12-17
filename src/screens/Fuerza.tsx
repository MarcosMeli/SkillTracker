import type { Nav } from '../App'
import { IconChevron } from '../components/Icons'
import { Card, Header, Screen, SectionTitle } from '../components/ui'
import { catalogo, GRUPOS, grupoDe } from '../lib/catalogo'
import { avanceSkill, porcentajePorGrupo } from '../lib/progreso'
import { useEstado } from '../lib/store'

/** Ejercicios de fuerza recomendados para las skills en curso o del grupo más flojo. */
export default function Fuerza({ nav, embebido }: { nav: Nav; embebido?: boolean }) {
  const estado = useEstado()
  const pg = porcentajePorGrupo(estado)
  const flojos = [...GRUPOS].sort((a, b) => pg[a.id] - pg[b.id]).slice(0, 2)

  const enCurso = catalogo.skills.filter((s) => {
    const a = avanceSkill(s, estado)
    return a > 0 && a < 1
  })
  const paraFlojos = catalogo.skills
    .filter((s) => avanceSkill(s, estado) === 0 && s.primarios.some((m) => flojos.some((g) => grupoDe(m) === g.id)))
    .slice(0, 4)

  // ranking de ejercicios: cuántas skills pendientes ayuda a desbloquear
  const cuenta = new Map<string, string[]>()
  for (const s of catalogo.skills) {
    if (avanceSkill(s, estado) >= 1) continue
    for (const f of s.fuerza) cuenta.set(f, [...(cuenta.get(f) ?? []), s.nombre])
  }
  const top = [...cuenta.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, 6)

  const bloque = (titulo: string, skills: typeof catalogo.skills) =>
    skills.length > 0 && (
      <>
        <SectionTitle>{titulo}</SectionTitle>
        <div className="flex flex-col gap-2">
          {skills.map((s) => (
            <button key={s.id} onClick={() => nav.abrirSkill(s.id)} className="flex flex-col gap-1.5 rounded-2xl bg-card px-3.5 py-3 text-left">
              <div className="flex items-center">
                <span className="flex-1 text-[15px] font-medium">{s.nombre}</span>
                <IconChevron className="text-muted" />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {s.fuerza.map((f) => (
                  <span key={f} className="rounded-full bg-card-2 px-2.5 py-1 text-xs text-fg">
                    {f}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>
      </>
    )

  const contenido = (
    <>
      <p className="-mt-1 m-0 text-sm text-muted">Ejercicios de base para desbloquear las próximas progresiones.</p>

      <SectionTitle>Los que más skills desbloquean</SectionTitle>
      <Card className="flex flex-col">
        {top.map(([f, skills], i) => (
          <div key={f} className={`flex items-center gap-3 px-3.5 py-2.5 ${i < top.length - 1 ? 'border-b border-card-2' : ''}`}>
            <span className="flex flex-1 flex-col">
              <span className="text-sm font-medium">{f}</span>
              <span className="line-clamp-1 text-xs text-muted">{skills.join(', ')}</span>
            </span>
            <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs font-semibold text-accent-soft">{skills.length}</span>
          </div>
        ))}
      </Card>

      {bloque('Para tus skills en curso', enCurso)}
      {bloque(`Para tus grupos más flojos (${flojos.map((g) => g.nombre.toLowerCase()).join(' y ')})`, paraFlojos)}
    </>
  )
  if (embebido) return contenido
  return (
    <Screen>
      <Header titulo="Fuerza" />
      {contenido}
    </Screen>
  )
}
