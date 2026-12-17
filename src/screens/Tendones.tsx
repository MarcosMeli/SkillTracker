import type { Nav } from '../App'
import { IconCheck } from '../components/Icons'
import { Card, SectionTitle } from '../components/ui'
import { PRINCIPIOS_TENDONES, SESIONES_PARA_SUBIR, TENDONES, type Tendon } from '../data/tendones'
import { getSkill } from '../lib/catalogo'
import { diaDe, fijarTendon, marcarTendonHoy, useEstado } from '../lib/store'
import type { Estado } from '../lib/types'

/** Skills que entrenas (con alguna progresión desbloqueada) que cargan el tendón. */
export function skillsQueCargan(e: Estado, t: Tendon): string[] {
  return t.skills.filter((id) => (e.marcas[id]?.nivel ?? -1) >= 0)
}

/** Sesiones hechas con el ejercicio actual del tendón (desde que se eligió). */
export function sesionesTendon(e: Estado, id: string): number {
  const desde = e.tendones?.[id]?.fecha ? diaDe(e.tendones[id].fecha) : ''
  return Object.entries(e.tendonesLog ?? {}).filter(([d, l]) => d >= desde && l.ids.includes(id)).length
}

/** Días desde la última sesión de ese tendón (null si nunca). */
function diasDesde(e: Estado, id: string): number | null {
  const dias = Object.entries(e.tendonesLog ?? {})
    .filter(([, l]) => l.ids.includes(id))
    .map(([d]) => d)
    .sort()
  const u = dias.at(-1)
  if (!u) return null
  return Math.round((new Date(diaDe(new Date()) + 'T12:00').getTime() - new Date(u + 'T12:00').getTime()) / 86400000)
}

export default function Tendones({ nav }: { nav: Nav }) {
  const estado = useEstado()
  const hoy = estado.tendonesLog?.[diaDe(new Date())]?.ids ?? []
  // primero los tendones que más cargan tus skills
  const orden = [...TENDONES].sort((a, b) => skillsQueCargan(estado, b).length - skillsQueCargan(estado, a).length)
  const semana = Object.entries(estado.tendonesLog ?? {}).filter(([d]) => d > diaDe(new Date(Date.now() - 7 * 86400000))).reduce((a, [, l]) => a + l.ids.length, 0)

  return (
    <>
      <Card className="flex flex-col gap-1.5 p-3.5">
        <span className="text-xs font-semibold text-accent-soft">TENDONES · {semana} {semana === 1 ? 'SESIÓN' : 'SESIONES'} ESTA SEMANA</span>
        <span className="text-[13px]">Los tendones se adaptan más lento que el músculo. Trabájalos aparte y sube despacio:</span>
        <ul className="m-0 flex flex-col gap-1 pl-5 text-[13px] text-muted">
          {PRINCIPIOS_TENDONES.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </Card>

      <SectionTitle derecha={<span className="text-sm text-muted">{hoy.length} hoy</span>}>Según tus skills</SectionTitle>
      {orden.map((t) => {
        const nivel = Math.min(estado.tendones?.[t.id]?.nivel ?? 0, t.progresion.length - 1)
        const ej = t.progresion[nivel]
        const cargan = skillsQueCargan(estado, t)
        const hecho = hoy.includes(t.id)
        const ses = sesionesTendon(estado, t.id)
        const listo = ses >= SESIONES_PARA_SUBIR && nivel < t.progresion.length - 1
        const dd = diasDesde(estado, t.id)
        return (
          <Card key={t.id} className="flex flex-col gap-2.5 p-3.5">
            <div className="flex items-start gap-2">
              <div className="flex flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-semibold">{t.nombre}</span>
                <span className="text-xs text-muted">{t.detalle}</span>
              </div>
              {cargan.length > 0 && <span className="shrink-0 rounded-full bg-accent/20 px-2 py-0.5 text-[11px] font-semibold text-accent-soft">PRIORIDAD</span>}
            </div>
            {cargan.length > 0 && (
              <span className="text-xs">
                Lo cargan:{' '}
                {cargan.map((id, i) => (
                  <span key={id}>
                    {i > 0 && ', '}
                    <button onClick={() => nav.abrirSkill(id)} className="text-accent underline">
                      {getSkill(id)?.nombre}
                    </button>
                  </span>
                ))}
              </span>
            )}
            <div className="flex flex-col gap-0.5 rounded-xl bg-card-2 px-3 py-2.5">
              <span className="text-[11px] text-muted">
                Paso {nivel + 1}/{t.progresion.length} · {ses} {ses === 1 ? 'sesión' : 'sesiones'}
                {dd !== null && ` · última hace ${dd === 0 ? 'hoy' : dd === 1 ? '1 día' : `${dd} días`}`.replace('hace hoy', 'hoy')}
              </span>
              <span className="text-sm font-semibold">{ej.nombre}</span>
              <span className="text-xs text-accent-soft">{ej.dosis}</span>
              <span className="text-xs text-muted">{ej.como}</span>
              <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(ej.buscar)}`} target="_blank" rel="noreferrer" className="self-start text-xs text-accent">
                Vídeo
              </a>
            </div>
            {listo && (
              <div className="flex items-center gap-2 rounded-xl bg-accent/15 px-3 py-2">
                <span className="flex-1 text-xs">
                  {ses} sesiones sin molestias: prueba <b>{t.progresion[nivel + 1].nombre}</b>.
                </span>
                <button onClick={() => fijarTendon(t.id, nivel + 1)} className="h-8 rounded-full bg-accent px-3 text-xs font-semibold text-accent-ink">
                  Subir
                </button>
              </div>
            )}
            <div className="flex gap-2">
              <button
                onClick={() => marcarTendonHoy(t.id)}
                aria-pressed={hecho}
                className={`flex h-10 flex-[2] items-center justify-center gap-1.5 rounded-xl text-sm font-semibold ${hecho ? 'bg-accent text-accent-ink' : 'bg-card-2'}`}
              >
                {hecho && <IconCheck width={14} height={14} />}
                {hecho ? 'Hecho hoy' : 'Marcar hecho hoy'}
              </button>
              <select
                aria-label={`Ejercicio de ${t.nombre}`}
                value={nivel}
                onChange={(e) => fijarTendon(t.id, Number(e.target.value))}
                className="h-10 min-w-0 flex-1 rounded-xl bg-card-2 px-2 text-xs"
              >
                {t.progresion.map((x, i) => (
                  <option key={x.nombre} value={i}>
                    {i + 1}. {x.nombre}
                  </option>
                ))}
              </select>
            </div>
          </Card>
        )
      })}
    </>
  )
}
