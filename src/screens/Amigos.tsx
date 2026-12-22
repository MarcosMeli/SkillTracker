import { useCallback, useEffect, useState } from 'react'
import type { Nav } from '../App'
import { IconAtras } from '../components/Icons'
import { Bar } from '../components/Ring'
import Sheet from '../components/Sheet'
import { Card, SectionTitle, Segmented, fechaCorta } from '../components/ui'
import { catalogo, getSkill, GRUPOS, metricaNivel, unidad } from '../lib/catalogo'
import { guiaDe } from '../data/guias'
import {
  agregarAmigo,
  avanceReto,
  cambiarEstadoReto,
  crearReto,
  dejarDeCompartir,
  listarAmigos,
  listarRetos,
  miPerfil,
  publicarPerfil,
  quitarAmigo,
  ranking,
  resumenDe,
  type CriterioRanking,
  type Perfil,
  type Reto,
} from '../lib/amigos'
import { useEstado } from '../lib/store'
import { useSync, usuarioId } from '../lib/sync'

export default function Amigos({ nav, onBack }: { nav: Nav; onBack: () => void }) {
  const sync = useSync()
  const estado = useEstado()
  const [yo, setYo] = useState<Perfil | null | undefined>(undefined)
  const [amigos, setAmigos] = useState<Perfil[]>([])
  const [sinPerfil, setSinPerfil] = useState(0)
  const [retos, setRetos] = useState<Reto[]>([])
  const [error, setError] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [nombre, setNombre] = useState('')
  const [codigo, setCodigo] = useState('')
  const [abierto, setAbierto] = useState<string | null>(null)
  const [retar, setRetar] = useState<Perfil | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const conectado = sync.disponible && !!sync.email

  const cargar = useCallback(async () => {
    try {
      setError(null)
      const p = await miPerfil()
      setYo(p)
      if (p) setNombre(p.nombre)
      const a = await listarAmigos()
      setAmigos(a.perfiles)
      setSinPerfil(a.sinPerfil.length)
      setRetos(await listarRetos())
    } catch (e) {
      setYo(null)
      setError((e as Error).message)
    }
  }, [])

  useEffect(() => {
    if (conectado) cargar()
  }, [conectado, cargar])

  const accion = async (f: () => Promise<unknown>, ok?: string) => {
    setOcupado(true)
    setMsg(null)
    try {
      await f()
      if (ok) setMsg(ok)
      await cargar()
    } catch (e) {
      setMsg((e as Error).message)
    } finally {
      setOcupado(false)
    }
  }

  const compartirCodigo = async () => {
    if (!yo) return
    const texto = `Sígueme en SkillTracker: en Perfil › Amigos añade el código ${yo.codigo}`
    if (navigator.share) await navigator.share({ text: texto, url: window.location.origin + window.location.pathname }).catch(() => undefined)
    else {
      await navigator.clipboard?.writeText(yo.codigo)
      setMsg('Código copiado.')
    }
  }

  const yoId = usuarioId()
  const miResumen = resumenDe(estado)
  const nombreDe = (id: string) => (id === yoId ? 'Tú' : (amigos.find((a) => a.user_id === id)?.nombre ?? 'Amigo'))
  const marcaDe = (id: string, skillId: string) => (id === yoId ? miResumen.marcas[skillId] : amigos.find((a) => a.user_id === id)?.resumen.marcas[skillId])

  return (
    <div className="screen pt-safe flex flex-col gap-3.5 px-4 pb-6 lg:mx-auto lg:max-w-[1760px] lg:px-8">
      <div className="flex items-center gap-2">
        <button onClick={onBack} aria-label="Volver" className="-ml-2 flex h-10 w-10 items-center justify-center text-accent">
          <IconAtras />
        </button>
        <h1 className="m-0 text-[28px] font-bold tracking-[-0.4px]">Amigos</h1>
      </div>
      <p className="m-0 -mt-2 text-[13px] text-muted">Sigue el progreso de tu compañero de entreno y retaos a llegar a una skill antes de una fecha.</p>

      {!conectado ? (
        <Card className="flex flex-col gap-3 p-3.5">
          <span className="text-sm">Para usar amigos tienes que entrar con tu email (así tus datos se guardan en la nube y tus amigos pueden ver tu resumen).</span>
          <button onClick={() => nav.irA('perfil')} className="h-11 rounded-xl bg-accent text-sm font-semibold text-accent-ink">
            Ir a Perfil › Sincronización
          </button>
        </Card>
      ) : error ? (
        <Card className="flex flex-col gap-2 p-3.5">
          <span className="text-sm text-red-300">{error}</span>
          <button onClick={cargar} className="h-10 rounded-xl bg-card-2 text-sm font-semibold">
            Reintentar
          </button>
        </Card>
      ) : yo === undefined ? (
        <span className="text-sm text-muted">Cargando…</span>
      ) : (
        <>
          <SectionTitle>Tu perfil de amigo</SectionTitle>
          <Card className="flex flex-col gap-3 p-3.5">
            {yo ? (
              <div className="flex items-center gap-3">
                <div className="flex flex-1 flex-col">
                  <span className="text-xs text-muted">Tu código</span>
                  <span className="text-[26px] font-bold tracking-[3px] text-accent">{yo.codigo}</span>
                </div>
                <button onClick={compartirCodigo} className="h-10 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink">
                  Compartir
                </button>
              </div>
            ) : (
              <span className="text-[13px] text-muted">Elige cómo te verán tus amigos y activa tu código. Solo quien tenga tu código puede seguirte.</span>
            )}
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (nombre.trim()) accion(() => publicarPerfil(nombre), yo ? 'Perfil actualizado.' : 'Listo: comparte tu código con tu compañero.')
              }}
            >
              <input
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Tu nombre o apodo"
                maxLength={40}
                aria-label="Nombre visible"
                className="h-11 min-w-0 flex-1 rounded-xl bg-card-2 px-3 text-[15px] text-fg outline-none focus:ring-2 focus:ring-accent"
              />
              <button disabled={ocupado || !nombre.trim()} className="h-11 rounded-xl bg-card-2 px-3.5 text-sm font-semibold disabled:opacity-40">
                {yo ? 'Guardar' : 'Activar'}
              </button>
            </form>
            <span className="text-[11px] text-muted">
              Tus amigos ven: % por grupo, nivel de cada skill, racha, nº de logros, series y kg movidos de la semana y tus últimos registros. No ven notas, molestias, tu peso ni tu email.
            </span>
            {yo && (
              <button
                onClick={() => confirm('Tus amigos dejarán de ver tu progreso. ¿Seguro?') && accion(dejarDeCompartir, 'Has dejado de compartir tu progreso.')}
                className="self-start text-xs text-red-400"
              >
                Dejar de compartir
              </button>
            )}
          </Card>

          <SectionTitle>Añadir amigo</SectionTitle>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (codigo.trim()) accion(() => agregarAmigo(codigo), 'Amigo añadido.').then(() => setCodigo(''))
            }}
          >
            <input
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.toUpperCase())}
              placeholder="Código de 6 letras"
              maxLength={6}
              aria-label="Código del amigo"
              className="h-11 min-w-0 flex-1 rounded-xl bg-card px-3 text-[15px] tracking-[2px] text-fg uppercase outline-none focus:ring-2 focus:ring-accent"
            />
            <button disabled={ocupado || codigo.trim().length < 6} className="h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink disabled:opacity-40">
              Añadir
            </button>
          </form>
          {msg && <p className="m-0 text-sm text-accent-soft">{msg}</p>}

          {retos.length > 0 && (
            <>
              <SectionTitle>Retos</SectionTitle>
              {retos
                .filter((r) => r.estado !== 'rechazado')
                .map((r) => {
                  const s = getSkill(r.skill_id)
                  if (!s) return null
                  const u = unidad({ metrica: metricaNivel(s, r.nivel) }, r.meta)
                  const recibido = r.para === yoId
                  const vencido = r.hasta && r.hasta < new Date().toISOString().slice(0, 10)
                  return (
                    <Card key={r.id} className={`flex flex-col gap-2.5 p-3.5 ${r.estado === 'cerrado' ? 'opacity-60' : ''}`}>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-semibold text-accent-soft">
                          {recibido ? `${nombreDe(r.de).toUpperCase()} TE RETA` : `RETASTE A ${nombreDe(r.para).toUpperCase()}`}
                          {r.estado === 'pendiente' ? ' · PENDIENTE' : r.estado === 'cerrado' ? ' · CERRADO' : ''}
                        </span>
                        <span className="text-[15px] font-semibold">
                          {s.progresiones[r.nivel]} · {r.meta} {u}
                        </span>
                        <span className="text-xs text-muted">
                          {s.nombre}
                          {r.hasta && ` · hasta ${fechaCorta(r.hasta + 'T12:00')}${vencido ? ' (vencido)' : ''}`}
                          {r.mensaje && ` · “${r.mensaje}”`}
                        </span>
                      </div>
                      {[r.de, r.para].map((id) => {
                        const a = avanceReto(r, marcaDe(id, r.skill_id))
                        return (
                          <div key={id} className="flex flex-col gap-1">
                            <div className="flex justify-between text-[13px]">
                              <span>{nombreDe(id)}</span>
                              <span className="font-semibold">{a >= 1 ? '¡Conseguido!' : `${Math.round(a * 100)}%`}</span>
                            </div>
                            <Bar pct={Math.round(a * 100)} />
                          </div>
                        )
                      })}
                      {recibido && r.estado === 'pendiente' ? (
                        <div className="flex gap-2">
                          <button onClick={() => accion(() => cambiarEstadoReto(r.id, 'rechazado'))} className="h-10 flex-1 rounded-xl bg-card-2 text-sm">
                            Rechazar
                          </button>
                          <button onClick={() => accion(() => cambiarEstadoReto(r.id, 'aceptado'), '¡Reto aceptado!')} className="h-10 flex-[2] rounded-xl bg-accent text-sm font-semibold text-accent-ink">
                            Aceptar reto
                          </button>
                        </div>
                      ) : r.estado !== 'cerrado' ? (
                        <div className="flex gap-2">
                          <button onClick={() => nav.abrirSkill(s.id)} className="h-9 flex-1 rounded-xl bg-card-2 text-[13px] font-semibold">
                            Ver skill
                          </button>
                          <button onClick={() => accion(() => cambiarEstadoReto(r.id, 'cerrado'))} className="h-9 flex-1 rounded-xl bg-card-2 text-[13px] text-muted">
                            Cerrar reto
                          </button>
                        </div>
                      ) : null}
                    </Card>
                  )
                })}
            </>
          )}

          {amigos.length > 0 && yoId && <Ranking yoId={yoId} miResumen={miResumen} amigos={amigos} nav={nav} />}

          <SectionTitle derecha={<button onClick={cargar} className="text-sm text-accent">Actualizar</button>}>Tus amigos</SectionTitle>
          {amigos.length === 0 && (
            <span className="text-[13px] text-muted">
              {sinPerfil > 0 ? `${sinPerfil} amigo(s) aún no activaron su perfil.` : 'Todavía no sigues a nadie. Pide a tu compañero su código o compártele el tuyo.'}
            </span>
          )}
          {amigos.map((a) => {
            const r = a.resumen
            const ab = abierto === a.user_id
            return (
              <Card key={a.user_id} className="flex flex-col gap-3 p-3.5">
                <button onClick={() => setAbierto(ab ? null : a.user_id)} className="flex items-center gap-3 text-left" aria-expanded={ab}>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-card-2 text-base font-semibold">{a.nombre.slice(0, 1).toUpperCase()}</span>
                  <span className="flex flex-1 flex-col">
                    <span className="text-[15px] font-semibold">{a.nombre}</span>
                    <span className="text-xs text-muted">
                      Racha {r.racha ?? 0} d · {r.semana?.dias ?? 0} días esta semana · {r.logros ?? 0} logros · act. {fechaCorta(a.updated_at)}
                    </span>
                  </span>
                  <span className="flex flex-col items-end">
                    <span className="text-lg font-bold">{r.total ?? 0}%</span>
                    <span className={`text-[11px] ${(r.total ?? 0) > miResumen.total ? 'text-accent-soft' : 'text-muted'}`}>tú {miResumen.total}%</span>
                  </span>
                </button>
                {ab && (
                  <div className="anim-fade flex flex-col gap-3">
                    <div className="grid grid-cols-3 gap-2">
                      {GRUPOS.map((g) => (
                        <div key={g.id} className="flex flex-col gap-0.5 rounded-xl bg-card-2 px-2.5 py-2">
                          <span className="text-[11px] text-muted">{g.nombre}</span>
                          <span className="text-sm font-bold">
                            {r.grupos?.[g.id] ?? 0}% <span className="text-[11px] font-normal text-muted">/ {miResumen.grupos[g.id]}%</span>
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-col">
                      <div className="flex justify-between pb-1 text-[11px] text-muted uppercase">
                        <span>Skill</span>
                        <span>
                          {a.nombre} · tú
                        </span>
                      </div>
                      {catalogo.skills
                        .filter((s) => r.marcas?.[s.id] || miResumen.marcas[s.id])
                        .map((s) => {
                          const el = r.marcas?.[s.id]
                          const tu = miResumen.marcas[s.id]
                          const nivelTxt = (m?: { nivel: number }) => (m ? `${m.nivel + 1}/${s.progresiones.length}` : '—')
                          return (
                            <button key={s.id} onClick={() => nav.abrirSkill(s.id)} className="flex items-center justify-between border-t border-card-2 py-2 text-left text-[13px]">
                              <span>{s.nombre}</span>
                              <span className="tabular-nums">
                                <b className={el && (!tu || el.nivel > tu.nivel) ? 'text-accent-soft' : ''}>{nivelTxt(el)}</b>
                                <span className="text-muted"> · {nivelTxt(tu)}</span>
                              </span>
                            </button>
                          )
                        })}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => confirm(`¿Dejar de seguir a ${a.nombre}?`) && accion(() => quitarAmigo(a.user_id))}
                        className="h-10 flex-1 rounded-xl bg-card-2 text-[13px] text-muted"
                      >
                        Quitar
                      </button>
                      <button onClick={() => setRetar(a)} className="h-10 flex-[2] rounded-xl bg-accent text-sm font-semibold text-accent-ink">
                        Retar
                      </button>
                    </div>
                  </div>
                )}
              </Card>
            )
          })}
        </>
      )}
      {retar && (
        <RetoSheet
          amigo={retar}
          onClose={() => setRetar(null)}
          onCrear={(r) =>
            accion(() => crearReto({ ...r, para: retar.user_id }), `Reto enviado a ${retar.nombre}.`).then(() => setRetar(null))
          }
        />
      )}
    </div>
  )
}

function RetoSheet({
  amigo,
  onClose,
  onCrear,
}: {
  amigo: Perfil
  onClose: () => void
  onCrear: (r: { skill_id: string; nivel: number; meta: number; hasta: string | null; mensaje: string | null }) => void
}) {
  const [skillId, setSkillId] = useState(catalogo.skills[0].id)
  const s = getSkill(skillId)!
  const base = Math.max(0, Math.min(s.progresiones.length - 1, (amigo.resumen.marcas?.[skillId]?.nivel ?? 0) + 1))
  const [nivel, setNivel] = useState(base)
  const [meta, setMeta] = useState(guiaDe(skillId, base)?.meta ?? s.objetivo)
  const enDosSemanas = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  const [hasta, setHasta] = useState(enDosSemanas)
  const [mensaje, setMensaje] = useState('')
  const cambiarSkill = (id: string) => {
    const sk = getSkill(id)!
    const n = Math.max(0, Math.min(sk.progresiones.length - 1, (amigo.resumen.marcas?.[id]?.nivel ?? 0) + 1))
    setSkillId(id)
    setNivel(n)
    setMeta(guiaDe(id, n)?.meta ?? sk.objetivo)
  }
  const campo = 'h-11 w-full rounded-xl bg-card-2 px-3 text-[15px] text-fg outline-none focus:ring-2 focus:ring-accent'
  return (
    <Sheet titulo={`Retar a ${amigo.nombre}`} onClose={onClose}>
      <label className="flex flex-col gap-1 text-xs text-muted">
        Skill
        <select value={skillId} onChange={(e) => cambiarSkill(e.target.value)} className={campo}>
          {catalogo.skills.map((x) => (
            <option key={x.id} value={x.id}>
              {x.nombre}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs text-muted">
        Progresión
        <select
          value={nivel}
          onChange={(e) => {
            const n = Number(e.target.value)
            setNivel(n)
            setMeta(guiaDe(skillId, n)?.meta ?? s.objetivo)
          }}
          className={campo}
        >
          {s.progresiones.map((p, i) => (
            <option key={p} value={i}>
              {i + 1}. {p}
            </option>
          ))}
        </select>
      </label>
      <div className="flex gap-2">
        <label className="flex flex-1 flex-col gap-1 text-xs text-muted">
          Meta ({unidad({ metrica: metricaNivel(s, nivel) }, meta)})
          <input type="number" min={1} value={meta} onChange={(e) => setMeta(Math.max(1, Number(e.target.value)))} className={campo} />
        </label>
        <label className="flex flex-1 flex-col gap-1 text-xs text-muted">
          Antes del
          <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className={campo} />
        </label>
      </div>
      <input value={mensaje} onChange={(e) => setMensaje(e.target.value)} maxLength={140} placeholder="Mensaje (opcional)" aria-label="Mensaje" className={campo} />
      <button
        onClick={() => onCrear({ skill_id: skillId, nivel, meta, hasta: hasta || null, mensaje: mensaje.trim() || null })}
        className="mb-4 h-12 rounded-2xl bg-accent text-[15px] font-semibold text-accent-ink"
      >
        Enviar reto
      </button>
    </Sheet>
  )
}

const MEDALLA = ['🥇', '🥈', '🥉']

function Ranking({ yoId, miResumen, amigos, nav }: { yoId: string; miResumen: ReturnType<typeof resumenDe>; amigos: Perfil[]; nav: Nav }) {
  const [criterio, setCriterio] = useState<CriterioRanking>('skill')
  // por defecto, la skill que más gente tiene en común
  const comunes = catalogo.skills
    .map((s) => ({ s, n: [miResumen, ...amigos.map((a) => a.resumen)].filter((r) => r?.marcas?.[s.id]).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
  const [skillId, setSkillId] = useState(comunes[0]?.s.id ?? catalogo.skills[0].id)
  const filas = ranking({ id: yoId, resumen: miResumen }, amigos, criterio, skillId)
  const s = getSkill(skillId)!
  const sinKg = criterio === 'volumen' && amigos.some((a) => a.resumen?.semana && a.resumen.semana.kg === undefined)
  return (
    <>
      <SectionTitle>Ranking</SectionTitle>
      <Segmented
        opciones={[
          { id: 'skill', label: 'Skill' },
          { id: 'racha', label: 'Racha' },
          { id: 'volumen', label: 'Semana' },
          { id: 'total', label: '% total' },
        ]}
        valor={criterio}
        onChange={setCriterio}
      />
      {criterio === 'skill' && (
        <select
          value={skillId}
          onChange={(e) => setSkillId(e.target.value)}
          aria-label="Skill del ranking"
          className="h-11 rounded-xl bg-card px-3 text-[15px] text-fg outline-none focus:ring-2 focus:ring-accent"
        >
          {comunes.map(({ s: sk, n }) => (
            <option key={sk.id} value={sk.id}>
              {sk.nombre} ({n})
            </option>
          ))}
        </select>
      )}
      <Card className="flex flex-col">
        {filas.length === 0 && <span className="px-3.5 py-3 text-[13px] text-muted">Nadie tiene marcas en esta skill todavía.</span>}
        {filas.map((f, i) => {
          let valor = f.valor
          let detalle = f.detalle
          if (criterio === 'skill') {
            const [nivel, v] = f.orden
            valor = v ? `${v} ${unidad({ metrica: metricaNivel(s, nivel) }, v)}` : `nivel ${nivel + 1}`
            detalle = s.progresiones[nivel]
          }
          return (
            <div key={f.id} className={`flex items-center gap-3 px-3.5 py-2.5 ${i < filas.length - 1 ? 'border-b border-card-2' : ''} ${f.yo ? 'bg-accent/10' : ''}`}>
              <span className="w-7 text-center text-lg tabular-nums">{MEDALLA[i] ?? <span className="text-sm text-muted">{i + 1}</span>}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className={`truncate text-[15px] ${f.yo ? 'font-bold' : 'font-semibold'}`}>{f.nombre}</span>
                {detalle && <span className="truncate text-xs text-muted">{detalle}</span>}
              </span>
              <span className="text-[15px] font-bold tabular-nums">{valor}</span>
            </div>
          )
        })}
      </Card>
      {criterio === 'skill' && filas.length > 1 && (
        <button onClick={() => nav.abrirSkill(skillId)} className="-mt-1 self-start text-xs text-accent">
          Ver {s.nombre} →
        </button>
      )}
      <span className="-mt-1 text-[11px] text-muted">
        {criterio === 'skill'
          ? 'Ordena por progresión alcanzada y, a igual progresión, por tu mejor marca.'
          : criterio === 'racha'
            ? 'Días seguidos entrenando (y semanas seguidas con 2+ días).'
            : criterio === 'volumen'
              ? `Series de los últimos 7 días y kg movidos estimados.${sinKg ? ' Los kg de tus amigos aparecen cuando actualicen la app y guarden su peso.' : ''}`
              : '% total del cuerpo desbloqueado.'}
      </span>
    </>
  )
}
