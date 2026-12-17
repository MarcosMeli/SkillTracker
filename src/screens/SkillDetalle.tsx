import type { Nav } from '../App'
import { IconAtras, IconCheck, IconLock } from '../components/Icons'
import Ring from '../components/Ring'
import { Card, SectionTitle, fechaCorta } from '../components/ui'
import { getSkill, GRUPOS, grupoDe, MUSCULO_NOMBRE, unidad } from '../lib/catalogo'
import { avanceSkill } from '../lib/progreso'
import { fijarNivel, useEstado } from '../lib/store'

export default function SkillDetalle({ id, nav, onBack }: { id: string; nav: Nav; onBack: () => void }) {
  const estado = useEstado()
  const s = getSkill(id)
  if (!s) return null
  const m = estado.marcas[s.id]
  const nivel = m?.nivel ?? -1
  const pct = Math.round(avanceSkill(s, estado) * 100)
  const registros = estado.historial.filter((r) => r.skillId === s.id).slice(0, 8)
  const mejor = registros.filter((r) => r.nivel === nivel).reduce((a, r) => Math.max(a, r.valor), 0)

  const tocarNivel = (i: number) => {
    // tocar el nivel actual lo "re-bloquea" (baja uno); tocar otro lo fija
    fijarNivel(s.id, i === nivel ? i - 1 : i)
  }

  const musculo = (mu: string, tipo: string) => (
    <span key={mu + tipo} className={`rounded-full px-2.5 py-1 text-xs ${tipo === 'p' ? 'bg-accent/20 text-accent-soft' : 'bg-card-2 text-muted'}`}>
      {MUSCULO_NOMBRE[mu] ?? mu}
    </span>
  )

  return (
    <div className="pt-safe flex flex-col gap-3.5 px-4 pb-6">
      <button onClick={onBack} className="-ml-2 flex h-9 items-center gap-1 self-start text-[15px] text-accent">
        <IconAtras /> Volver
      </button>
      <Card className="flex items-center gap-4 rounded-[20px] p-4">
        <Ring pct={pct} size={84} />
        <div className="flex flex-1 flex-col gap-1">
          <h1 className="m-0 text-[22px] leading-tight font-bold">{s.nombre}</h1>
          <span className="text-[13px] text-muted">{nivel >= 0 ? s.progresiones[nivel] : 'Sin empezar'}</span>
          {m && m.valor > 0 && (
            <span className="text-sm font-semibold">
              Mejor: {Math.max(mejor, m.valor)} {unidad(s, m.valor)}
            </span>
          )}
        </div>
      </Card>

      <button
        onClick={() => nav.registrar(s.id, Math.min(Math.max(nivel, 0), s.progresiones.length - 1))}
        className="h-12 rounded-2xl bg-accent text-[15px] font-semibold text-accent-ink active:scale-[0.99]"
      >
        Registrar {s.metrica === 'segundos' ? 'tiempo' : 'repeticiones'}
      </button>

      <SectionTitle>Progresiones</SectionTitle>
      <Card className="flex flex-col py-1">
        {s.progresiones.map((p, i) => {
          const hecho = i <= nivel
          const siguiente = i === nivel + 1
          return (
            <button key={p} onClick={() => tocarNivel(i)} className="flex items-center gap-3 px-3.5 py-2.5 text-left" aria-pressed={hecho}>
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  hecho ? 'bg-accent text-accent-ink' : siguiente ? 'border-2 border-accent text-accent' : 'bg-card-2 text-muted'
                }`}
              >
                {hecho ? <IconCheck /> : siguiente ? i + 1 : <IconLock />}
              </span>
              <span className={`flex-1 text-sm ${hecho ? '' : 'text-muted'}`}>{p}</span>
              {siguiente && <span className="text-xs font-semibold text-accent-soft">Siguiente</span>}
            </button>
          )
        })}
      </Card>
      <p className="-mt-2 m-0 px-1 text-xs text-muted">Toca una progresión para marcarla como desbloqueada.</p>

      <SectionTitle>Músculos</SectionTitle>
      <Card className="flex flex-col gap-2.5 p-3.5">
        <div className="flex flex-wrap gap-1.5">{s.primarios.map((mu) => musculo(mu, 'p'))}</div>
        {s.secundarios.length > 0 && <div className="flex flex-wrap gap-1.5">{s.secundarios.map((mu) => musculo(mu, 's'))}</div>}
        <span className="text-xs text-muted">
          Naranja = principal (cuenta 100%), gris = secundario (50%). Suma a{' '}
          {[...new Set([...s.primarios, ...s.secundarios].map(grupoDe))]
            .filter(Boolean)
            .map((g) => GRUPOS.find((x) => x.id === g)!.nombre.toLowerCase())
            .join(', ')}
          .
        </span>
      </Card>

      <SectionTitle>Fuerza para llegar</SectionTitle>
      <Card className="flex flex-col">
        {s.fuerza.map((f, i) => (
          <div key={f} className={`px-3.5 py-2.5 text-sm ${i < s.fuerza.length - 1 ? 'border-b border-card-2' : ''}`}>
            {f}
          </div>
        ))}
      </Card>

      {registros.length > 0 && (
        <>
          <SectionTitle>Registros</SectionTitle>
          <Card className="flex flex-col">
            {registros.map((r, i) => (
              <div key={r.id} className={`flex items-center gap-3 px-3.5 py-2.5 ${i < registros.length - 1 ? 'border-b border-card-2' : ''}`}>
                <span className="flex flex-1 flex-col">
                  <span className="text-sm">{s.progresiones[r.nivel]}</span>
                  <span className="text-xs text-muted">{fechaCorta(r.fecha)}</span>
                </span>
                <span className="text-sm font-semibold">
                  {r.valor} {unidad(s, r.valor)}
                </span>
              </div>
            ))}
          </Card>
        </>
      )}
    </div>
  )
}
