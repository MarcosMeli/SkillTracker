import { useMemo, useRef, useState, type ReactNode } from 'react'
import type { Nav } from '../App'
import Body from '../components/Body'
import { IconChevron, IconTrash } from '../components/Icons'
import Ring, { Bar } from '../components/Ring'
import { TarjetaCercanas } from '../components/Mejoras'
import { Card, Header, SectionTitle, Screen, Segmented, fechaCorta } from '../components/ui'
import { catalogo, getSkill, GRUPOS, grupoDe, metricaNivel, MUSCULO_NOMBRE, unidad, movilidad } from '../lib/catalogo'
import { avanceSkill, listoParaAvanzar, porcentajeMovilidad, porcentajePorGrupo, porcentajePorMusculo, porcentajeTotal, siguienteObjetivo } from '../lib/progreso'
import { borrarRegistro, diaDe, useEstado } from '../lib/store'
import { avisoSobrecarga, rachaDias, rachaSemanas, resumenSemanal, SERIES_OBJETIVO, seriesAPct, volumenSemanal, ZONAS } from '../lib/sesiones'
import { useDesktop } from '../lib/desktop'
import { compartirImagen, imagenProgreso } from '../lib/compartir'
import Calendario from '../components/Calendario'
import NotaSheet from '../components/NotaSheet'
import { useModulos } from '../components/Modulos'
import Tiempo from '../components/Tiempo'
import TarjetaRango from '../components/Rango'
import { TarjetaBalance } from '../components/Balance'
import Badge from '../components/Badge'
import { LOGROS } from '../lib/logros'
import { comparar, resumenTiers, TIERS } from '../lib/estandares'
import type { GrupoId } from '../lib/types'

type Seg = 'cuerpo' | 'tiempo' | 'skills' | 'historial' | 'logros'

// recuerda la pestaña al volver de una skill (p. ej. desde Logros)
let segGuardado: Seg = 'cuerpo'

export default function Progreso({ nav }: { nav: Nav }) {
  const on = useModulos()
  const [segElegido, setSegState] = useState<Seg>(segGuardado)
  const seg: Seg = (segElegido === 'tiempo' && !on('tiempo')) || (segElegido === 'logros' && !on('logros')) ? 'cuerpo' : segElegido
  const setSeg = (s: Seg) => {
    segGuardado = s
    setSegState(s)
  }
  const desktop = useDesktop()
  return (
    <Screen>
      <Header
        titulo="Progreso"
        derecha={
          <button onClick={() => nav.irA('perfil')} aria-label="Perfil" className="flex h-9 w-9 items-center justify-center rounded-full bg-card-2 text-[15px] font-semibold">
            M
          </button>
        }
      />
      {desktop ? <Tablero nav={nav} /> : (
      <>
      <Segmented
        opciones={[
          { id: 'cuerpo', label: 'Cuerpo' },
          ...(on('tiempo') ? [{ id: 'tiempo' as const, label: 'Tiempo' }] : []),
          { id: 'skills', label: 'Skills' },
          { id: 'historial', label: 'Historial' },
          ...(on('logros') ? [{ id: 'logros' as const, label: 'Logros' }] : []),
        ]}
        valor={seg}
        onChange={setSeg}
      />
      {seg === 'cuerpo' && <Cuerpo nav={nav} />}
      {seg === 'tiempo' && <TiempoTab nav={nav} />}
      {seg === 'skills' && <MisSkills nav={nav} />}
      {seg === 'historial' && <Historial nav={nav} />}
      {seg === 'logros' && <Logros nav={nav} />}
      </>
      )}
    </Screen>
  )
}

function TiempoTab({ nav, enTablero = false }: { nav: Nav; enTablero?: boolean }) {
  return <Tiempo inicial={enTablero ? 6 : 30} estado={useEstado()} onAbrir={nav.abrirSkill} />
}

/** Escritorio: las pestañas del móvil a la vez, una por columna. */
function Tablero({ nav }: { nav: Nav }) {
  const on = useModulos()
  return (
    <div className="screen-span grid grid-cols-2 items-start gap-x-6 gap-y-8 xl:grid-cols-3 min-[100rem]:grid-cols-4">
      <Panel titulo="Cuerpo"><Cuerpo nav={nav} enTablero /></Panel>
      {on('tiempo') && <Panel titulo="Tiempo"><TiempoTab nav={nav} enTablero /></Panel>}
      <Panel titulo="Mis skills"><MisSkills nav={nav} /></Panel>
      <Panel titulo="Historial"><Historial nav={nav} enTablero /></Panel>
      {on('logros') && <Panel titulo="Logros" className={on('tiempo') ? 'col-span-2 min-[100rem]:col-span-4' : 'xl:col-span-3 min-[100rem]:col-span-1'}><Logros nav={nav} /></Panel>}
    </div>
  )
}

function Panel({ titulo, className = '', children }: { titulo: string; className?: string; children: ReactNode }) {
  return (
    <section aria-label={titulo} className={`flex min-w-0 flex-col gap-3.5 ${className}`}>
      <h2 className="m-0 text-xl font-bold">{titulo}</h2>
      {children}
    </section>
  )
}

function Cuerpo({ nav, enTablero = false }: { nav: Nav; enTablero?: boolean }) {
  const estado = useEstado()
  const pg = useMemo(() => porcentajePorGrupo(estado), [estado])
  const pm = useMemo(() => porcentajePorMusculo(estado), [estado])
  const total = useMemo(() => porcentajeTotal(estado), [estado])
  const obj = useMemo(() => siguienteObjetivo(estado), [estado])
  const [sel, setSel] = useState<GrupoId | null>(null)
  const [compartiendo, setCompartiendo] = useState(false)
  const bodyRef = useRef<HTMLDivElement>(null)
  const aviso = useMemo(() => avisoSobrecarga(estado), [estado])
  const ultimas = estado.historial.slice(0, 4)
  const compartir = async () => {
    const svg = bodyRef.current?.querySelector('svg')
    if (!svg) return
    setCompartiendo(true)
    try {
      await compartirImagen(await imagenProgreso(svg, pg, total))
    } finally {
      setCompartiendo(false)
    }
  }
  const toggle = (g: GrupoId) => setSel((s) => (s === g ? null : g))
  const on = useModulos()
  const [vistaElegida, setVista] = useState<'progreso' | 'semana' | 'movilidad'>('progreso')
  const vista = (vistaElegida === 'semana' && !on('balance')) || (vistaElegida === 'movilidad' && !on('movilidad')) ? 'progreso' : vistaElegida
  const mov = vista === 'movilidad'
  const pgMov = useMemo(() => porcentajePorGrupo(estado, movilidad), [estado])
  const pctMov = useMemo(() => porcentajeMovilidad(estado), [estado])
  const vol = useMemo(() => volumenSemanal(estado), [estado])
  const semana = vista === 'semana'
  const totalSeries = useMemo(() => estado.historial.filter((r) => Date.now() - new Date(r.fecha).getTime() < 7 * 86400000).length, [estado])
  const pctSemana = useMemo(() => Object.fromEntries(GRUPOS.map((g) => [g.id, seriesAPct(vol[g.id])])) as Record<GrupoId, number>, [vol])
  const descuidados = GRUPOS.filter((g) => vol[g.id] < SERIES_OBJETIVO.min)
  const sugerida = (g: GrupoId) => catalogo.skills.find((sk) => avanceSkill(sk, estado) < 1 && sk.primarios.some((m) => grupoDe(m) === g))

  return (
    <>
      {aviso && (
        <div className="flex flex-col gap-0.5 rounded-2xl border border-red-400/30 bg-red-400/10 px-3.5 py-3">
          <span className="text-xs font-semibold text-red-300">AVISO · {aviso.titulo.toUpperCase()}</span>
          <span className="text-[13px] text-fg">{aviso.texto}</span>
        </div>
      )}
      {(on('balance') || on('movilidad')) && <div className="flex gap-1.5" role="tablist" aria-label="Vista del cuerpo">
        {(
          [
            ['progreso', 'Desbloqueado'],
            ['semana', 'Volumen'],
            ['movilidad', 'Movilidad'],
          ] as const
        ).filter(([id]) => (id === 'semana' ? on('balance') : id === 'movilidad' ? on('movilidad') : true)).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={vista === id}
            onClick={() => setVista(id)}
            className={`h-8 rounded-full px-3 text-[13px] ${vista === id ? 'bg-accent font-semibold text-accent-ink' : 'bg-card text-muted'}`}
          >
            {label}
          </button>
        ))}
      </div>}
      <Card className="flex items-center gap-2 rounded-[20px] p-3.5">
        <div ref={bodyRef}>
          <Body pct={semana ? pctSemana : mov ? pgMov : pg} width={170} seleccionado={sel} onSelect={toggle} />
        </div>
        {semana ? (
          <div className="flex flex-1 flex-col items-center gap-1.5 text-center">
            <span className="text-[44px] leading-none font-bold">{totalSeries}</span>
            <span className="text-[13px] text-muted">
              series en
              <br />
              los últimos 7 días
            </span>
            <span className="mt-1 text-[11px] text-muted">Más color = más series. Pleno a partir de {SERIES_OBJETIVO.max}.</span>
          </div>
        ) : (
        <div className="flex flex-1 flex-col items-center gap-2.5">
          <Ring pct={mov ? pctMov : total} />
          <span className="text-center text-[13px] text-muted">
            {mov ? 'de movilidad' : 'del cuerpo'}
            <br />
            {mov ? 'conseguida' : 'desbloqueado'}
          </span>
          {!mov && <button onClick={compartir} disabled={compartiendo} className="h-8 rounded-full bg-card-2 px-3 text-xs font-semibold text-fg disabled:opacity-50">
            {compartiendo ? 'Generando…' : 'Compartir'}
          </button>}
        </div>
        )}
      </Card>

      <div className="grid grid-cols-3 gap-2">
        {GRUPOS.map((g) => (
          <button
            key={g.id}
            onClick={() => toggle(g.id)}
            aria-pressed={sel === g.id}
            className={`flex flex-col gap-0.5 rounded-[14px] px-3 py-2.5 text-left transition-colors ${sel === g.id ? 'bg-card-2 ring-1 ring-accent' : 'bg-card'}`}
          >
            <span className="text-xs text-muted">{g.nombre}</span>
            {semana ? (
              <span className="flex items-baseline gap-1">
                <span className="text-lg font-bold">{vol[g.id]}</span>
                <span className={`text-[11px] ${vol[g.id] < SERIES_OBJETIVO.min ? 'text-red-300' : vol[g.id] > SERIES_OBJETIVO.max ? 'text-accent-soft' : 'text-muted'}`}>
                  {vol[g.id] < SERIES_OBJETIVO.min ? 'poco' : vol[g.id] > SERIES_OBJETIVO.max ? 'mucho' : 'series'}
                </span>
              </span>
            ) : (
              <span className="text-lg font-bold">{(mov ? pgMov : pg)[g.id]}%</span>
            )}
          </button>
        ))}
      </div>

      {semana && (
        <Card className="anim-fade flex flex-col gap-2 p-3.5">
          <span className="text-xs font-semibold tracking-wide text-muted uppercase">
            {descuidados.length ? 'Descuidados esta semana' : 'Volumen equilibrado'}
          </span>
          {descuidados.length === 0 && <span className="text-[13px]">Todos los grupos tienen al menos {SERIES_OBJETIVO.min} series esta semana. ¡Bien repartido!</span>}
          {descuidados.map((g) => {
            const sk = sugerida(g.id)
            return (
              <div key={g.id} className="flex items-center justify-between gap-2 text-[13px]">
                <span>
                  <b>{g.nombre}</b> <span className="text-muted">· {vol[g.id]} series</span>
                </span>
                {sk && (
                  <button onClick={() => nav.abrirSkill(sk.id)} className="truncate text-accent">
                    Prueba {sk.nombre}
                  </button>
                )}
              </div>
            )
          })}
          <span className="text-[11px] text-muted">
            Cada registro cuenta como una serie: 1 para los grupos principales de la skill y 0,5 para los secundarios. Referencia orientativa: {SERIES_OBJETIVO.min}-{SERIES_OBJETIVO.max} series por grupo y semana.
          </span>
        </Card>
      )}

      {sel && !semana && (
        <Card className="anim-fade flex flex-col gap-2.5 p-3.5">
          <span className="text-xs font-semibold tracking-wide text-muted uppercase">Músculos · {GRUPOS.find((g) => g.id === sel)?.nombre}</span>
          {catalogo.musculos[sel].filter((m) => pm[m] !== undefined).map((m) => (
            <div key={m} className="flex flex-col gap-1">
              <div className="flex justify-between text-[13px]">
                <span>{MUSCULO_NOMBRE[m] ?? m}</span>
                <span className="font-semibold">{pm[m]}%</span>
              </div>
              <Bar pct={pm[m]} />
            </div>
          ))}
        </Card>
      )}

      {on('logros') && <TarjetaRango estado={estado} />}
      {on('balance') && <TarjetaBalance estado={estado} onAbrir={nav.abrirSkill} />}

      {on('cercanas') && <TarjetaCercanas estado={estado} onAbrir={nav.abrirSkill} />}

      {obj && (
        <div className="flex items-center gap-3 rounded-2xl bg-goal px-3.5 py-3">
          <button onClick={() => nav.abrirSkill(obj.skill.id)} className="flex flex-1 flex-col gap-0.5 text-left">
            <span className="text-xs font-semibold text-accent-soft">SIGUIENTE OBJETIVO</span>
            <span className="text-[15px] font-semibold">
              {obj.skill.progresiones[obj.nivel]} · {obj.meta} {unidad(obj, obj.meta)}
            </span>
            <span className="text-xs text-goal-fg">
              {obj.skill.nombre} · suma a {obj.grupos.map((g) => GRUPOS.find((x) => x.id === g)!.nombre.toLowerCase()).join(', ')}
            </span>
          </button>
          <button
            onClick={() => nav.registrar(obj.skill.id, obj.nivel)}
            className="h-9 rounded-full bg-accent px-3.5 text-[13px] font-semibold text-accent-ink"
          >
            Empezar
          </button>
        </div>
      )}

      {/* en el tablero ya está el historial al lado */}
      {!enTablero && (
      <>
      <SectionTitle>Últimas marcas</SectionTitle>
      <Card className="flex flex-col">
        {ultimas.length === 0 && <p className="m-0 p-4 text-sm text-muted">Todavía no registraste nada. Toca + para empezar.</p>}
        {ultimas.map((r, i) => {
          const s = getSkill(r.skillId)
          if (!s) return null
          return (
            <button
              key={r.id}
              onClick={() => nav.abrirSkill(s.id)}
              className={`flex items-center gap-3 px-3.5 py-2.5 text-left ${i < ultimas.length - 1 ? 'border-b border-card-2' : ''}`}
            >
              <span className="flex flex-1 flex-col">
                <span className="text-sm">{s.nombre}</span>
                <span className="text-xs text-muted">{s.progresiones[r.nivel]}</span>
              </span>
              <span className="text-sm font-semibold">
                {r.valor} {unidad({ metrica: metricaNivel(s, r.nivel) }, r.valor)}
              </span>
            </button>
          )
        })}
      </Card>
      </>
      )}
    </>
  )
}

function MisSkills({ nav }: { nav: Nav }) {
  const estado = useEstado()
  const mias = catalogo.skills.filter((s) => estado.marcas[s.id]).sort((a, b) => avanceSkill(b, estado) - avanceSkill(a, estado))
  const tiers = resumenTiers(estado)
  const on = useModulos()
  return (
    <>
    {on('test') && <div className="grid grid-cols-4 gap-2">
      {TIERS.map((t, i) => (
        <div key={t} className="flex flex-col items-center gap-0.5 rounded-[14px] bg-card px-1 py-2.5">
          <span className="text-lg font-bold">{tiers[i]}</span>
          <span className="text-[11px] text-muted">{t}</span>
        </div>
      ))}
    </div>}
    <Card className="flex flex-col">
      {mias.length === 0 && <p className="m-0 p-4 text-sm text-muted">Aún no desbloqueaste skills.</p>}
      {mias.map((s, i) => {
        const m = estado.marcas[s.id]
        const pct = Math.round(avanceSkill(s, estado) * 100)
        return (
          <button key={s.id} onClick={() => nav.abrirSkill(s.id)} className={`flex flex-col gap-2 px-3.5 py-3 text-left ${i < mias.length - 1 ? 'border-b border-card-2' : ''}`}>
            <div className="flex items-center gap-2">
              <span className="flex-1 text-[15px] font-medium">{s.nombre}</span>
              {listoParaAvanzar(s, estado) && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-ink">SUBE DE NIVEL</span>}
              {m.valor > 0 && (
                <span className="text-sm font-semibold">
                  {m.valor} {unidad({ metrica: metricaNivel(s, m.nivel) }, m.valor)}
                </span>
              )}
              <IconChevron className="text-muted" />
            </div>
            <div className="flex items-center gap-2">
              <Bar pct={pct} className="flex-1" />
              <span className="w-24 truncate text-right text-xs text-muted">{s.progresiones[m.nivel]}</span>
            </div>
            {(() => {
              const c = comparar(s, estado)
              return on('test') && c && c.tier >= 0 ? <span className="text-xs font-semibold text-accent-soft">{TIERS[c.tier]}</span> : null
            })()}
          </button>
        )
      })}
    </Card>
    </>
  )
}

/** Días que enseña el historial en el tablero antes de pedir ver todo. */
const DIAS_TABLERO = 4

function Historial({ nav, enTablero = false }: { nav: Nav; enTablero?: boolean }) {
  const estado = useEstado()
  const [notaDia, setNotaDia] = useState<string | null>(null)
  const on = useModulos()
  const grupos = new Map<string, typeof estado.historial>()
  for (const r of estado.historial) {
    const k = diaDe(r.fecha)
    if (!grupos.has(k)) grupos.set(k, [])
    grupos.get(k)!.push(r)
  }
  const [todo, setTodo] = useState(false)
  const dias = [...grupos.entries()]
  const recortado = enTablero && !todo && dias.length > DIAS_TABLERO
  const racha = rachaDias(estado)
  const semanas = rachaSemanas(estado)
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-0.5 rounded-[14px] bg-card px-3 py-2.5">
          <span className="text-lg font-bold">{racha} {racha === 1 ? 'día' : 'días'}</span>
          <span className="text-xs text-muted">de racha</span>
        </div>
        <div className="flex flex-col gap-0.5 rounded-[14px] bg-card px-3 py-2.5">
          <span className="text-lg font-bold">{semanas} {semanas === 1 ? 'semana' : 'semanas'}</span>
          <span className="text-xs text-muted">seguidas con 2+ entrenos</span>
        </div>
      </div>
      <Calendario estado={estado} onDia={setNotaDia} />
      {estado.historial.length === 0 && <p className="text-sm text-muted">Sin registros todavía.</p>}
      {(recortado ? dias.slice(0, DIAS_TABLERO) : dias).map(([dia, rs]) => {
        const nota = estado.notas?.[dia]
        return (
        <div key={dia} className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-muted uppercase">{fechaCorta(rs[0].fecha)}</span>
            {(nota || on('notas')) && <button onClick={() => setNotaDia(dia)} className="h-7 text-xs text-accent">
              {nota ? 'Editar notas' : 'Añadir notas'}
            </button>}
          </div>
          {nota && (
            <div className="flex flex-wrap items-center gap-1.5 px-1 text-xs text-muted">
              {nota.rpe && <span className="rounded-full bg-card-2 px-2 py-0.5 text-fg">RPE {nota.rpe}</span>}
              {nota.molestias.map((z) => (
                <span key={z} className="rounded-full bg-red-400/15 px-2 py-0.5 text-red-300">
                  {ZONAS.find((x) => x.id === z)?.nombre}
                </span>
              ))}
              {nota.texto && <span className="w-full">{nota.texto}</span>}
            </div>
          )}
          <Card className="flex flex-col">
            {rs.map((r, i) => {
              const s = getSkill(r.skillId)
              if (!s) return null
              return (
                <div key={r.id} className={`flex items-center gap-3 py-2.5 pr-2 pl-3.5 ${i < rs.length - 1 ? 'border-b border-card-2' : ''}`}>
                  <button onClick={() => nav.abrirSkill(s.id)} className="flex flex-1 flex-col text-left">
                    <span className="text-sm">{s.nombre}</span>
                    <span className="text-xs text-muted">{s.progresiones[r.nivel]}</span>
                  </button>
                  <span className="text-sm font-semibold">
                    {r.valor} {unidad({ metrica: metricaNivel(s, r.nivel) }, r.valor)}
                  </span>
                  <button aria-label="Borrar registro" onClick={() => confirm('¿Borrar este registro?') && borrarRegistro(r.id)} className="flex h-9 w-9 items-center justify-center text-muted">
                    <IconTrash />
                  </button>
                </div>
              )
            })}
          </Card>
        </div>
        )
      })}
      {recortado && (
        <button onClick={() => setTodo(true)} className="h-10 rounded-xl bg-card text-[13px] font-semibold text-accent">
          Ver los {dias.length} días
        </button>
      )}
      {notaDia && <NotaSheet dia={notaDia} onClose={() => setNotaDia(null)} />}
    </div>
  )
}

function Logros({ nav }: { nav: Nav }) {
  const estado = useEstado()
  const r = useMemo(() => resumenSemanal(estado), [estado])
  const conseguidos = estado.logros ?? {}
  const skills = LOGROS.filter((l) => l.tipo === 'skill')
  const hitos = LOGROS.filter((l) => l.tipo === 'hito')
  const n = (lista: typeof LOGROS) => lista.filter((l) => conseguidos[l.id]).length
  const grid = (lista: typeof LOGROS) => (
    <div className="grid grid-cols-3 gap-2 lg:grid-cols-[repeat(auto-fill,minmax(100px,1fr))]">
      {lista.map((l) => {
        const ok = !!conseguidos[l.id]
        const p = l.progreso(estado)
        const Tag = l.skillId ? 'button' : 'div'
        return (
          <Tag
            key={l.id}
            {...(l.skillId ? { onClick: () => nav.abrirSkill(l.skillId!), 'aria-label': `${l.titulo}: ver skill` } : {})}
            className={`flex flex-col items-center gap-1 rounded-2xl p-2.5 text-center ${l.skillId ? 'active:scale-[0.97] transition-transform' : ''} ${ok ? 'bg-black ring-1 ring-[#D4AF37]/40' : 'bg-card'}`}
          >
            <Badge sigla={l.sigla} conseguido={ok} progreso={p} />
            <span className={`text-[12px] leading-tight font-semibold ${ok ? 'text-[#E8C766]' : 'text-muted'}`}>{l.titulo}</span>
            <span className="text-[10px] leading-tight text-muted">{ok ? new Date(conseguidos[l.id]).toLocaleDateString('es', { day: 'numeric', month: 'short' }) : `${Math.round(p * 100)}%`}</span>
          </Tag>
        )
      })}
    </div>
  )
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-2.5 rounded-2xl bg-black p-3.5 ring-1 ring-[#D4AF37]/30">
        <span className="text-xs font-semibold tracking-wide text-[#E8C766]">RESUMEN DE LA SEMANA</span>
        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            [r.dias, 'días'],
            [r.registros, 'registros'],
            [r.records, 'récords'],
            [r.nivelesNuevos, 'niveles'],
          ].map(([v, l]) => (
            <div key={l as string} className="flex flex-col">
              <span className="text-xl font-bold text-[#F5E3A1]">{v}</span>
              <span className="text-[11px] text-muted">{l}</span>
            </div>
          ))}
        </div>
      </div>
      <SectionTitle derecha={<span className="text-sm text-muted">{n(skills)}/{skills.length}</span>}>Skills</SectionTitle>
      {grid(skills)}
      <SectionTitle derecha={<span className="text-sm text-muted">{n(hitos)}/{hitos.length}</span>}>Hitos</SectionTitle>
      {grid(hitos)}
    </div>
  )
}
