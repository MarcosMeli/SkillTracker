import { useState } from 'react'
import type { Nav } from '../App'
import { guiaDe, RR_URL, urlVideo } from '../data/guias'
import { IconAtras, IconCheck, IconChevron, IconLock } from '../components/Icons'
import Ring, { Bar } from '../components/Ring'
import Evolucion from '../components/Evolucion'
import { Card, SectionTitle, fechaCorta } from '../components/ui'
import { esMovilidad, getSkill, GRUPOS, grupoDe, metricaNivel, MUSCULO_NOMBRE, unidad } from '../lib/catalogo'
import { avanceSkill, listoParaAvanzar, mejorEnNivel } from '../lib/progreso'
import { fijarNivel, useEstado } from '../lib/store'
import { comparar, TIERS } from '../lib/estandares'
import { fuerzaRelativa } from '../lib/fuerza'
import { soportaPose } from '../lib/pose'
import { soportaReps } from '../lib/reps'
import { REQUISITOS_MOVILIDAD } from '../data/movilidad'
import { cargaNivel, type Carga } from '../lib/carga'
import { pesoActual } from '../lib/store'
import { AgarreSkill, ErroresComunes } from '../components/Tecnica'
import { SalidasSeguras } from '../components/Mejoras'
import { senalDe } from '../data/senales'
import { decir } from '../lib/voz'
import { BandasSkill } from '../components/Bandas'
import { bandaPorId } from '../lib/bandas'
import { resumenVelocidad } from '../lib/velocidad'
import { useModulos } from '../components/Modulos'
import QueFalta from '../components/QueFalta'
import { etiquetaCalidad } from '../lib/calidad'
import { etiquetaModo } from '../lib/intervalos'
import { adaptacion, NOMBRE_ZONA } from '../lib/lesiones'

export default function SkillDetalle({ id, nav, onBack }: { id: string; nav: Nav; onBack: () => void }) {
  const estado = useEstado()
  const on = useModulos()
  const s = getSkill(id)
  const m = s ? estado.marcas[s.id] : undefined
  const nivel = m?.nivel ?? -1
  const listo = s ? listoParaAvanzar(s, estado) : false
  const completa = !!s && nivel >= s.progresiones.length - 1
  // paso en el que trabajar: el actual, o el siguiente si ya cumple el criterio / no ha empezado
  const trabajo = !s ? 0 : nivel < 0 ? 0 : listo ? nivel + 1 : nivel
  const [abierto, setAbierto] = useState<number | null>(trabajo)
  if (!s) return null

  const pct = Math.round(avanceSkill(s, estado) * 100)
  const registros = estado.historial.filter((r) => r.skillId === s.id).slice(0, 8)
  const u = (n: number, v: number) => unidad({ metrica: metricaNivel(s, n) }, v)
  const gActual = nivel >= 0 ? guiaDe(s.id, nivel) : undefined
  const mejorActual = nivel >= 0 ? mejorEnNivel(s.id, nivel, estado) : 0

  const musculo = (mu: string, tipo: string) => (
    <span key={mu + tipo} className={`rounded-full px-2.5 py-1 text-xs ${tipo === 'p' ? 'bg-accent/20 text-accent-soft' : 'bg-card-2 text-muted'}`}>
      {MUSCULO_NOMBRE[mu] ?? mu}
    </span>
  )

  return (
    <div className="screen pt-safe flex flex-col gap-3.5 px-4 pb-6 lg:mx-auto lg:max-w-[1760px] lg:px-8">
      <button onClick={onBack} className="-ml-2 flex h-9 items-center gap-1 self-start text-[15px] text-accent">
        <IconAtras /> Volver
      </button>
      <Card className="flex items-center gap-4 rounded-[20px] p-4">
        <Ring pct={pct} size={84} />
        <div className="flex flex-1 flex-col gap-1">
          <h1 className="m-0 text-[22px] leading-tight font-bold">{s.nombre}</h1>
          <span className="text-[13px] text-muted">{nivel >= 0 ? `Nivel ${nivel + 1}/${s.progresiones.length} · ${s.progresiones[nivel]}` : 'Sin empezar'}</span>
          {mejorActual > 0 && (
            <span className="text-sm font-semibold">
              Mejor: {mejorActual} {u(nivel, mejorActual)}
            </span>
          )}
        </div>
      </Card>

      {(() => {
        const ad = adaptacion(estado, s.id)
        if (!ad.length) return null
        const a = ad[0]
        return (
          <div className="flex flex-col gap-1 rounded-2xl border border-red-400/40 bg-red-500/10 px-3.5 py-3">
            <span className="text-xs font-semibold text-red-300">CON TU LESIÓN DE {NOMBRE_ZONA[a.zona].toUpperCase()}</span>
            <span className="text-[13px]">
              {a.evitar ? <b>Mejor no entrenarla por ahora.</b> : <b>Entrena como mucho {s.progresiones[a.max!]}.</b>} {a.motivo}.
              {a.alternativa && ` Alternativa: ${a.alternativa}.`}
            </span>
          </div>
        )
      })()}

      {(() => {
        if (!on('movilidad')) return null
        const req = (REQUISITOS_MOVILIDAD[s.id] ?? []).filter((r) => Math.max(nivel, trabajo) >= r.desde && (estado.marcas[r.skillId]?.nivel ?? -1) < r.nivel)
        if (!req.length) return null
        return (
          <div className="flex flex-col gap-1.5 rounded-2xl border border-accent/40 bg-goal px-3.5 py-3">
            <span className="text-xs font-semibold text-accent-soft">MOVILIDAD QUE TE VA A HACER FALTA</span>
            {req.map((r) => {
              const ms = getSkill(r.skillId)!
              return (
                <button key={r.skillId + r.nivel} onClick={() => nav.abrirSkill(r.skillId)} className="flex flex-col text-left">
                  <span className="text-[13px]">
                    <b>{ms.nombre}</b>: llega a {ms.progresiones[r.nivel]}. {r.porque}.
                  </span>
                  <span className="text-xs text-accent underline">Ver {ms.nombre.toLowerCase()}</span>
                </button>
              )
            })}
          </div>
        )
      })()}

      {/* Estado del paso actual y aviso de subir de nivel */}
      {listo ? (
        <div className="anim-fade flex flex-col gap-2.5 rounded-2xl bg-accent p-4 text-accent-ink">
          <span className="text-xs font-bold tracking-wide">LISTO PARA EL SIGUIENTE PASO</span>
          <span className="text-[15px] leading-snug">
            Llegaste a {mejorActual} {u(nivel, mejorActual)} en <b>{s.progresiones[nivel]}</b>. Si lo sacas en {gActual!.series} series limpias, pasa a{' '}
            <b>{s.progresiones[nivel + 1]}</b>.
          </span>
          <button
            onClick={() => {
              fijarNivel(s.id, nivel + 1)
              setAbierto(nivel + 1)
            }}
            className="h-11 rounded-xl bg-accent-ink text-sm font-semibold text-accent"
          >
            Desbloquear {s.progresiones[nivel + 1]}
          </button>
        </div>
      ) : gActual && !completa ? (
        <Card className="flex flex-col gap-2 p-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold text-muted uppercase">Para pasar al siguiente paso</span>
            <span className="text-sm font-semibold">
              {mejorActual}/{gActual.meta} {u(nivel, gActual.meta)}
            </span>
          </div>
          <Bar pct={Math.min(100, Math.round((100 * mejorActual) / gActual.meta))} />
          <span className="text-[13px] text-muted">
            Consigue {gActual.series} series de {gActual.meta} {u(nivel, gActual.meta)} limpias en {s.progresiones[nivel]} para desbloquear {s.progresiones[nivel + 1]}.
          </span>
        </Card>
      ) : null}

      <button
        onClick={() => nav.registrar(s.id, Math.min(Math.max(nivel, 0), s.progresiones.length - 1))}
        className="h-12 rounded-2xl bg-card-2 text-[15px] font-semibold text-fg active:scale-[0.99]"
      >
        Registrar {metricaNivel(s, Math.max(nivel, 0)) === 'segundos' ? 'tiempo' : 'repeticiones'}
      </button>
      <div className="-mt-1 flex gap-2">
        {on('camara') && soportaPose(s.id) && metricaNivel(s, Math.min(trabajo, s.progresiones.length - 1)) === 'segundos' && (
          <button
            onClick={() => nav.hold(s.id, Math.min(trabajo, s.progresiones.length - 1), true)}
            className="flex h-11 flex-1 flex-col items-center justify-center rounded-2xl bg-card text-[13px] leading-tight font-semibold"
          >
            Medir con cámara
            <span className="text-[10px] font-normal text-muted">arranca y para solo</span>
          </button>
        )}
        {on('camara') && soportaReps(s.id, Math.min(trabajo, s.progresiones.length - 1)) && metricaNivel(s, Math.min(trabajo, s.progresiones.length - 1)) === 'reps' && (
          <button
            onClick={() => nav.reps(s.id, Math.min(trabajo, s.progresiones.length - 1))}
            className="flex h-11 flex-1 flex-col items-center justify-center rounded-2xl bg-card text-[13px] leading-tight font-semibold"
          >
            Contar reps con cámara
            <span className="text-[10px] font-normal text-muted">cuenta y avisa si son parciales</span>
          </button>
        )}
        {on('camara') && !esMovilidad(s) && <button
          onClick={() => nav.comparar(s.id, Math.min(trabajo, s.progresiones.length - 1))}
          className="flex h-11 flex-1 flex-col items-center justify-center rounded-2xl bg-card text-[13px] leading-tight font-semibold"
        >
          Comparar técnica
          <span className="text-[10px] font-normal text-muted">tu vídeo vs referencia</span>
        </button>}
      </div>

      {(() => {
        const c = comparar(s, estado)
        if (!c || !on('test')) return null
        const fr = on('kg') ? fuerzaRelativa(estado).find((f) => f.skillId === s.id) : undefined
        return (
          <>
            <SectionTitle>Tu nivel</SectionTitle>
            <Card className="flex flex-col gap-2.5 p-3.5">
              <div className="flex items-baseline justify-between">
                <span className="text-[17px] font-bold">{c.tier >= 0 ? TIERS[c.tier] : 'Aún sin nivel'}</span>
                {c.siguiente && <span className="text-xs text-muted">Siguiente: {TIERS[c.tier + 1]}</span>}
              </div>
              <div className="grid grid-cols-4 gap-1">
                {TIERS.map((t, i) => (
                  <div key={t} className="flex flex-col gap-1">
                    <span className={`h-2 rounded-full ${i <= c.tier ? 'bg-accent' : 'bg-track'}`} />
                    <span className={`text-[10px] ${i === c.tier ? 'font-semibold text-fg' : 'text-muted'}`}>{t}</span>
                  </div>
                ))}
              </div>
              {c.siguiente && <span className="text-[13px] text-muted">Para {TIERS[c.tier + 1].toLowerCase()}: {c.siguiente}.</span>}
              {fr && (
                <span className="text-[13px] text-muted">
                  Fuerza relativa: <b className="text-fg">×{fr.relativa.toFixed(2)}</b> tu peso (1RM estimado {fr.rm} kg, con {fr.base}).
                </span>
              )}
              <span className="text-[11px] text-muted">Estándares orientativos, no un baremo oficial.</span>
            </Card>
          </>
        )
      })()}

      <button onClick={() => nav.ficha(s.id)} className="flex items-center gap-3 rounded-2xl bg-card px-3.5 py-3 text-left">
        <span className="flex flex-1 flex-col">
          <span className="text-[15px] font-semibold">Enseñar esta skill</span>
          <span className="text-xs text-muted">Pásale a un amigo los pasos, cómo se hace cada uno y cuándo avanzar</span>
        </span>
        <IconChevron className="text-muted" />
      </button>

      {registros.length > 0 && (
        <>
          <SectionTitle>Evolución</SectionTitle>
          <Evolucion skill={s} estado={estado} />
        </>
      )}

      {on('bandas') && <BandasSkill estado={estado} skillId={s.id} />}

      <SectionTitle>Progresiones</SectionTitle>
      <div className="flex flex-col gap-2">
        {s.progresiones.map((p, i) => {
          const hecho = i <= nivel
          const actual = i === trabajo && !completa
          const g = guiaDe(s.id, i)
          const open = abierto === i
          return (
            <div key={p} className={`rounded-2xl bg-card ${actual ? 'ring-1 ring-accent' : ''}`}>
              <div className="flex items-center gap-3 py-1.5 pr-2 pl-2">
                <button
                  onClick={() => fijarNivel(s.id, i === nivel ? i - 1 : i)}
                  aria-label={hecho ? `Marcar ${p} como bloqueada` : `Marcar ${p} como desbloqueada`}
                  aria-pressed={hecho}
                  className="flex h-10 w-10 shrink-0 items-center justify-center"
                >
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                      hecho ? 'bg-accent text-accent-ink' : actual ? 'border-2 border-accent text-accent' : 'bg-card-2 text-muted'
                    }`}
                  >
                    {hecho ? <IconCheck /> : actual ? i + 1 : <IconLock />}
                  </span>
                </button>
                <button onClick={() => setAbierto(open ? null : i)} aria-expanded={open} className="flex min-h-11 flex-1 items-center gap-2 text-left">
                  <span className="flex flex-1 flex-col">
                    <span className={`text-sm ${hecho || actual ? '' : 'text-muted'}`}>{p}</span>
                    {g && (
                      <span className="text-xs text-muted">
                        Avanza con {g.series} × {g.meta} {u(i, g.meta)}
                        {on('kg') && cargaNivel(estado, s.id, i) && ` · ≈ ${cargaNivel(estado, s.id, i)!.kg} kg`}
                      </span>
                    )}
                  </span>
                  {actual && <span className="text-xs font-semibold text-accent-soft">{nivel < 0 ? 'Empieza aquí' : 'Trabaja esto'}</span>}
                  <IconChevron className={`text-muted transition-transform ${open ? 'rotate-90' : ''}`} />
                </button>
              </div>
              {open && g && (
                <div className="anim-fade flex flex-col gap-2.5 border-t border-card-2 px-3.5 pt-3 pb-3.5">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] font-semibold tracking-wide text-muted uppercase">Cómo se hace</span>
                    <p className="m-0 text-sm leading-relaxed">{g.como}</p>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] font-semibold tracking-wide text-muted uppercase">Por qué importa</span>
                    <p className="m-0 text-sm leading-relaxed">{g.porque}</p>
                  </div>
                  {(() => {
                    const c = cargaNivel(estado, s.id, i)
                    return c && on('kg') ? <CargaInfo c={c} /> : null
                  })()}
                  <div className="rounded-xl bg-goal px-3 py-2 text-[13px]">
                    <span className="font-semibold text-accent-soft">Cuándo avanzar: </span>
                    {g.series} series de {g.meta} {u(i, g.meta)} con buena técnica
                    {i < s.progresiones.length - 1 ? ` → ${s.progresiones[i + 1]}` : ' (skill completa)'}
                  </div>
                  <div className="flex gap-2">
                    <a href={urlVideo(g)} target="_blank" rel="noreferrer" className="flex h-10 flex-1 items-center justify-center rounded-xl bg-card-2 text-[13px] font-semibold text-fg no-underline">
                      Ver vídeos de técnica
                    </a>
                    <button onClick={() => nav.registrar(s.id, i)} className="h-10 flex-1 rounded-xl bg-card-2 text-[13px] font-semibold">
                      Registrar este paso
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
      {on('kg') && !pesoActual(estado) && (
        <button onClick={() => nav.irA('perfil')} className="-mt-1 self-start px-1 text-left text-xs text-accent">
          Guarda tu peso en Perfil para ver cuántos kg mueves en cada paso →
        </button>
      )}
      <p className="-mt-1 m-0 px-1 text-xs text-muted">
        Toca un paso para ver la guía; el círculo lo marca como desbloqueado. Criterios basados en la{' '}
        <a href={RR_URL} target="_blank" rel="noreferrer" className="text-accent">
          Recommended Routine de r/bodyweightfitness
        </a>
        .
      </p>

      {on('errores') && <ErroresComunes skillId={s.id} />}
      {on('salidas') && <SalidasSeguras skillId={s.id} />}
      {on('senales') && senalDe(s.id) && (
        <>
          <SectionTitle>Señal clave</SectionTitle>
          <button onClick={() => decir(senalDe(s.id)!)} className="flex w-full items-center gap-3 rounded-2xl bg-card px-3.5 py-3 text-left">
            <span className="flex-1 text-[15px] font-semibold">“{senalDe(s.id)}”</span>
            <span className="text-xs text-accent">Escuchar</span>
          </button>
        </>
      )}
      {on('agarres') && <AgarreSkill skillId={s.id} />}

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

      {!completa && on('faltan') && <QueFalta estado={estado} skillId={s.id} nav={nav} />}

      {on('fuerza') && s.fuerza.length > 0 && <SectionTitle>Fuerza para llegar</SectionTitle>}
      {on('fuerza') && s.fuerza.length > 0 && <Card className="flex flex-col">
        {s.fuerza.map((f, i) => (
          <a
            key={f}
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(f + ' calistenia')}`}
            target="_blank"
            rel="noreferrer"
            className={`flex items-center px-3.5 py-2.5 text-sm text-fg no-underline ${i < s.fuerza.length - 1 ? 'border-b border-card-2' : ''}`}
          >
            <span className="flex-1">{f}</span>
            <span className="text-xs text-muted">Vídeos</span>
          </a>
        ))}
      </Card>}

      {registros.length > 0 && (
        <>
          <SectionTitle>Registros</SectionTitle>
          <Card className="flex flex-col">
            {registros.map((r, i) => (
              <div key={r.id} className={`flex items-center gap-3 px-3.5 py-2.5 ${i < registros.length - 1 ? 'border-b border-card-2' : ''}`}>
                <span className="flex flex-1 flex-col">
                  <span className="text-sm">{s.progresiones[r.nivel]}</span>
                  <span className="text-xs text-muted">
                    {fechaCorta(r.fecha)}
                    {r.modo && ` · ${etiquetaModo(r.modo)}${r.total ? `, ${r.total} en total` : ''}`}
                    {r.calidad !== undefined && ` · calidad ${r.calidad} (${etiquetaCalidad(r.calidad).toLowerCase()})`}
                    {r.banda && ` · banda ${bandaPorId(r.banda)?.nombre.toLowerCase()}`}
                    {r.repDs && resumenVelocidad(r.repDs) && ` · ${resumenVelocidad(r.repDs)}`}
                  </span>
                </span>
                <span className="text-sm font-semibold">
                  {r.valor} {u(r.nivel, r.valor)}
                  {r.lastre ? <span className="text-accent-soft"> +{r.lastre} kg</span> : null}
                </span>
              </div>
            ))}
          </Card>
        </>
      )}
    </div>
  )
}

function CargaInfo({ c }: { c: Carga }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] font-semibold tracking-wide text-muted uppercase">Carga estimada</span>
      <p className="m-0 text-sm leading-relaxed">
        {c.verbo === 'mueves' ? 'Mueves' : 'Sostienes'} <b>≈ {c.kg} kg</b> ({Math.round(c.fraccion * 100)} % de tu peso)
        {c.verbo === 'mueves' ? ' en cada repetición' : ''}
        {c.porMagra ? `, ${c.porMagra.toFixed(2).replace('.', ',')} kg por kg de músculo y hueso` : ''}.
        {c.palanca && (
          <>
            {' '}
            El momento en el hombro ronda <b>{c.palanca.nm} N·m</b>: como sostener <b>{c.palanca.equivKg} kg</b> con el brazo estirado
            {c.palanca.alturaEstimada ? ' (con 175 cm; guarda tu altura para afinarlo)' : ''}.
          </>
        )}
      </p>
    </div>
  )
}
