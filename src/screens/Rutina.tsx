import { useEffect, useMemo, useRef, useState } from 'react'
import type { Nav } from '../App'
import { IconCheck } from '../components/Icons'
import NotaSheet from '../components/NotaSheet'
import TestSheet from '../components/TestSheet'
import { Card, Header, Screen, SectionTitle, Segmented } from '../components/ui'
import { unidad } from '../lib/catalogo'
import { alternativas, aplicarCambios, fuerzaDe, reemplazarBloque, rutinaDelDia, type Bloque } from '../lib/rutina'
import { descartarDeload, diasEntrenados, rachaDias, rachaSemanas, sugerirDeload } from '../lib/sesiones'
import { soportaPose } from '../lib/pose'
import { diaDe, getEstado, guardarDeload, registrar, useEstado } from '../lib/store'
import { DIAS_ENTRE_TESTS } from '../lib/tests'
import Fuerza from './Fuerza'
import HoldTimer from '../components/HoldTimer'
import { calentamientoPara } from '../data/calentamiento'
import { lesionesActivas, REHAB } from '../lib/lesiones'
import { descansoInteligente, esfuerzoEstimado, ESFUERZOS, type Esfuerzo } from '../lib/descanso'
import { nivelApp } from '../lib/modulos'
import { TarjetaSubirNivel, useModulos } from '../components/Modulos'
import TempoPlayer from '../components/TempoPlayer'
import TarjetaSorpresa from '../components/Sorpresa'
import CongelarRacha from '../components/Congelar'
import { AvisoBalance } from '../components/Balance'
import Tendones from './Tendones'
import { BajarSheet, ClusterSheet, ofertaBajada, TarjetaReto } from '../components/Mejoras'
import { clusters, holdsAMedida } from '../lib/entreno'
import { mejorEnNivel } from '../lib/progreso'
import { senalDe } from '../data/senales'
import { decir } from '../lib/voz'
import { TarjetaGtg } from '../components/Gtg'
import { TarjetaFlows } from '../components/Flows'
import { TarjetaIntervalos } from '../components/Intervalos'
import TarjetaOxido from '../components/TarjetaOxido'
import Movilidad, { TarjetaMovilidadDiaria } from './Movilidad'
import RutinaGuiada from '../components/RutinaGuiada'
import { COMO_EJ, ENFRIAMIENTO, type PasoRutina, type RutinaMov } from '../data/movilidad'
import { gruposDeSkill } from '../lib/catalogo'
import type { Skill } from '../lib/types'

type Seg = 'hoy' | 'fuerza' | 'movilidad' | 'tendones'

export default function Rutina({ nav }: { nav: Nav }) {
  const on = useModulos()
  const [segElegido, setSeg] = useState<Seg>('hoy')
  const opciones = (
    [
      { id: 'hoy', label: 'Hoy' },
      { id: 'fuerza', label: 'Fuerza' },
      { id: 'movilidad', label: 'Movilidad' },
      { id: 'tendones', label: 'Tendones' },
    ] as { id: Seg; label: string }[]
  ).filter((o) => o.id === 'hoy' || on(o.id))
  const seg = opciones.some((o) => o.id === segElegido) ? segElegido : 'hoy'
  return (
    <Screen>
      <Header titulo="Entrenar" />
      {opciones.length > 1 && <Segmented opciones={opciones} valor={seg} onChange={setSeg} />}
      {seg === 'hoy' ? <Hoy nav={nav} /> : seg === 'fuerza' ? <Fuerza nav={nav} embebido /> : seg === 'movilidad' ? <Movilidad nav={nav} /> : <Tendones nav={nav} />}
    </Screen>
  )
}

const KEY = () => `skilltracker:series:${diaDe(new Date())}`

const KEY_CAMBIOS = () => KEY() + ':cambios'
const leerCambios = (): Record<string, string> => JSON.parse(localStorage.getItem(KEY_CAMBIOS()) ?? '{}')
/** Rutina del día con los ejercicios que cambiaste hoy. */
const rutinaConCambios = () => aplicarCambios(getEstado(), rutinaDelDia(getEstado()), leerCambios())

/** Descanso en marcha: `extra` son los segundos añadidos a mano. */
interface DescansoActivo {
  inicio: number
  base: number
  esfuerzo: Esfuerzo
  extra: number
  /** señal clave de la siguiente serie, para decirla al acabar el descanso */
  senal?: string
}

function Hoy({ nav }: { nav: Nav }) {
  const on = useModulos()
  const estado = useEstado()
  // la rutina se fija al abrir la pantalla para que no cambie mientras registras series
  const [rutina, setRutina] = useState(rutinaConCambios)
  const [sugerencia, setSugerencia] = useState(() => sugerirDeload(estado))
  const empezarDeload = () => {
    const desde = diaDe(new Date())
    const hasta = diaDe(new Date(Date.now() + 6 * 86400000))
    guardarDeload({ desde, hasta, motivo: sugerencia?.motivo ?? 'Elegida a mano' })
    setSugerencia(null)
    setRutina(rutinaConCambios())
  }
  const terminarDeload = () => {
    const d = getEstado().deload
    if (d) guardarDeload({ ...d, cancelado: true })
    setRutina(rutinaConCambios())
  }
  const [hechas, setHechas] = useState<Record<string, number>>(() => JSON.parse(localStorage.getItem(KEY()) ?? '{}'))
  const [descanso, setDescanso] = useState<DescansoActivo | null>(null)
  const [tempo, setTempo] = useState<(Bloque & { valor: number }) | null>(null)
  const [nota, setNota] = useState(false)
  const [bajada, setBajada] = useState<{ b: Bloque; hecho: number; oferta: NonNullable<ReturnType<typeof ofertaBajada>> } | null>(null)
  const [cluster, setCluster] = useState<{ b: Bloque; partes: number[]; pausa: number } | null>(null)
  const [test, setTest] = useState(false)
  const [hold, setHold] = useState<(Bloque & { camara?: boolean }) | null>(null)
  const [cal, setCal] = useState<Record<string, boolean>>(() => JSON.parse(localStorage.getItem(KEY() + ':cal') ?? '{}'))
  useEffect(() => localStorage.setItem(KEY() + ':cal', JSON.stringify(cal)), [cal])
  const calentamiento = useMemo(() => calentamientoPara(rutina.bloques.map((b) => b.skill.id)), [rutina])
  // en el nivel Nuevo se ven los primeros y el resto se despliega, para no empezar con una lista larga
  const [calTodo, setCalTodo] = useState(false)
  const calVisible = nivelApp(estado) === 'nuevo' && !calTodo ? calentamiento.slice(0, 5) : calentamiento
  const calHecho = calentamiento.filter((c) => cal[c.ej.nombre]).length
  const [guiada, setGuiada] = useState<RutinaMov | null>(null)
  const enfriamiento = useMemo(() => enfriamientoPara(rutina.bloques.map((b) => b.skill)), [rutina])

  useEffect(() => localStorage.setItem(KEY(), JSON.stringify(hechas)), [hechas])

  const racha = rachaDias(estado)
  const semanas = rachaSemanas(estado)
  const ultimoTest = estado.historial.find((r) => r.test)
  const diasDesdeTest = ultimoTest ? Math.floor((Date.now() - new Date(ultimoTest.fecha).getTime()) / 86400000) : null
  const tocaTest = diasDesdeTest === null || diasDesdeTest >= DIAS_ENTRE_TESTS
  const hoyEntrenado = diasEntrenados(estado).has(diaDe(new Date()))
  const totalSeries = rutina.bloques.reduce((a, b) => a + b.series, 0)
  const seriesHechas = rutina.bloques.reduce((a, b) => a + Math.min(b.series, hechas[b.skill.id] ?? 0), 0)

  const descansar = (b: Bloque, valor: number, sigSkill?: string) =>
    setDescanso({ inicio: Date.now(), base: b.descanso, esfuerzo: esfuerzoEstimado(valor, b.meta), extra: 0, senal: on('senales') && sigSkill ? senalDe(sigSkill) : undefined })
  /** skill de la próxima serie: la misma si quedan series, si no el siguiente bloque sin acabar */
  const siguiente = (b: Bloque, n: number) => (n < b.series ? b : rutina.bloques.find((x) => x !== b && (hechas[x.skill.id] ?? 0) < x.series))?.skill.id
  const cambiar = (b: Bloque) => {
    const nuevo = reemplazarBloque(estado, rutina.bloques, b, rutina.deload)
    if (!nuevo) return
    const original = b.original ?? b.skill.id
    const { [original]: _, ...resto } = leerCambios()
    localStorage.setItem(KEY_CAMBIOS(), JSON.stringify(nuevo.original ? { ...resto, [original]: nuevo.skill.id } : resto))
    const bloques = rutina.bloques.map((x) => (x === b ? nuevo : x))
    setRutina({ ...rutina, bloques, fuerza: fuerzaDe(bloques, rutina.deload) })
  }

  const serieHecha = (b: Bloque, valor: number) => {
    registrar(b.skill.id, b.nivel, valor)
    const n = (hechas[b.skill.id] ?? 0) + 1
    setHechas({ ...hechas, [b.skill.id]: n })
    if (n < b.series || seriesHechas + 1 < totalSeries) descansar(b, valor, siguiente(b, n))
    if (on('adaptar')) {
      const oferta = ofertaBajada(b.skill, b.nivel, valor, b.meta)
      if (oferta) setBajada({ b, hecho: valor, oferta })
    }
  }

  /** serie hecha en mini series: suma volumen pero no sube la marca */
  const serieCluster = (b: Bloque, total: number) => {
    registrar(b.skill.id, b.nivel, total, { cluster: true })
    const n = (hechas[b.skill.id] ?? 0) + 1
    setHechas({ ...hechas, [b.skill.id]: n })
    if (n < b.series || seriesHechas + 1 < totalSeries) descansar(b, total, siguiente(b, n))
    setCluster(null)
  }

  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        <Stat valor={racha} label={racha === 1 ? 'día seguido' : 'días seguidos'} />
        <Stat valor={semanas} label={semanas === 1 ? 'semana activa' : 'semanas activas'} />
        <Stat valor={`${seriesHechas}/${totalSeries}`} label="series hoy" />
      </div>
      {(on('congelar') || estado.congelados?.some((c) => !c.cancelada && c.hasta >= diaDe(new Date()))) && <CongelarRacha />}
      <TarjetaSubirNivel />
      {on('reto') && <TarjetaReto estado={estado} onRegistrar={nav.registrar} />}

      {rutina.lesion && (
        <div className="flex flex-col gap-1.5 rounded-2xl border border-red-400/40 bg-red-500/10 px-3.5 py-3">
          <span className="text-xs font-semibold text-red-300">RUTINA ADAPTADA · LESIÓN DE {rutina.lesion.zonas.join(' Y ').toUpperCase()}</span>
          <span className="text-[13px] text-fg">
            {rutina.lesion.quitadas.length ? `Fuera hoy: ${rutina.lesion.quitadas.join(', ')}. ` : ''}Las skills que cargan esa zona bajan a una progresión más suave. Para con cualquier dolor.
          </span>
          <span className="text-[12px] text-muted">
            Suma: {[...new Set(lesionesActivas(estado).flatMap((l) => REHAB[l.zona]))].slice(0, 4).join(' · ')}
          </span>
          <button onClick={() => nav.irA('perfil')} className="self-start text-xs text-muted underline">
            Ver o dar de alta en Perfil › Lesiones
          </button>
        </div>
      )}

      {rutina.deload && estado.deload && (
        <div className="flex flex-col gap-2 rounded-2xl border border-accent/40 bg-goal px-3.5 py-3">
          <span className="text-xs font-semibold text-accent-soft">SEMANA DE DESCARGA · HASTA EL {new Date(estado.deload.hasta + 'T12:00').toLocaleDateString('es', { weekday: 'long', day: 'numeric' }).toUpperCase()}</span>
          <span className="text-[13px] text-fg">
            Mitad de series, ~70% de la meta y sin subir de nivel. Técnica perfecta y nada al fallo: la semana que viene vuelves con más fuerza.
          </span>
          <button onClick={terminarDeload} className="self-start text-xs text-muted underline">
            Terminar la descarga antes
          </button>
        </div>
      )}

      {on('notas') && !rutina.deload && sugerencia && (
        <div className="flex flex-col gap-2 rounded-2xl bg-goal px-3.5 py-3">
          <span className="text-xs font-semibold text-accent-soft">¿SEMANA DE DESCARGA? · {sugerencia.motivo.toUpperCase()}</span>
          <span className="text-[13px] text-fg">{sugerencia.detalle} Durante 7 días la rutina baja a la mitad de series y ~70% de la meta.</span>
          <div className="flex gap-2">
            <button
              onClick={() => {
                descartarDeload()
                setSugerencia(null)
              }}
              className="h-9 flex-1 rounded-full bg-card-2 text-[13px]"
            >
              Ahora no
            </button>
            <button onClick={empezarDeload} className="h-9 flex-[2] rounded-full bg-accent text-[13px] font-semibold text-accent-ink">
              Empezar descarga
            </button>
          </div>
        </div>
      )}

      {on('test') && tocaTest && (
        <div className="flex items-center gap-3 rounded-2xl bg-goal px-3.5 py-3">
          <div className="flex flex-1 flex-col gap-0.5">
            <span className="text-xs font-semibold text-accent-soft">TEST DE NIVEL</span>
            <span className="text-sm">
              {diasDesdeTest === null ? 'Haz tu primer test para calibrar tu nivel.' : `Hace ${diasDesdeTest} días del último test.`}
            </span>
          </div>
          <button onClick={() => setTest(true)} className="h-9 rounded-full bg-accent px-3.5 text-[13px] font-semibold text-accent-ink">
            Hacer test
          </button>
        </div>
      )}

      {on('balance') && <AvisoBalance estado={estado} onAbrir={nav.abrirSkill} />}
      {on('sorpresa') && <TarjetaSorpresa estado={estado} onRegistrar={nav.registrar} />}
      {on('oxido') && <TarjetaOxido estado={estado} onRegistrar={nav.registrar} />}
      {on('gtg') && <TarjetaGtg estado={estado} onAbrir={nav.abrirSkill} />}
      {on('flows') && <TarjetaFlows estado={estado} />}
      {on('intervalos') && <TarjetaIntervalos estado={estado} />}
      {on('movilidad') && <TarjetaMovilidadDiaria estado={estado} onEmpezar={setGuiada} />}

      {on('calentamiento') && (
        <>
      <SectionTitle derecha={<span className="text-sm text-muted">{calHecho}/{calentamiento.length}</span>}>Calentamiento y movilidad</SectionTitle>
      <Card className="flex flex-col">
        {calVisible.map(({ ej }, i) => {
          const ok = !!cal[ej.nombre]
          return (
            <div key={ej.nombre} className={`flex items-center gap-3 py-1.5 pr-3 pl-1.5 ${i < calVisible.length - 1 ? 'border-b border-card-2' : ''}`}>
              <button
                onClick={() => setCal({ ...cal, [ej.nombre]: !ok })}
                aria-pressed={ok}
                aria-label={`Marcar ${ej.nombre}`}
                className="flex h-10 w-10 shrink-0 items-center justify-center"
              >
                <span className={`flex h-6 w-6 items-center justify-center rounded-full ${ok ? 'bg-accent text-accent-ink' : 'border-2 border-chip'}`}>{ok && <IconCheck width={12} height={12} />}</span>
              </button>
              <span className={`flex flex-1 flex-col ${ok ? 'opacity-50' : ''}`}>
                <span className="text-sm">{ej.nombre}</span>
                <span className="text-xs text-muted">{ej.dosis}</span>
              </span>
              <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(ej.buscar)}`} target="_blank" rel="noreferrer" className="text-xs text-accent">
                Vídeo
              </a>
            </div>
          )
        })}
        {calVisible.length < calentamiento.length && (
          <button onClick={() => setCalTodo(true)} className="h-11 border-t border-card-2 text-[13px] text-accent">
            Ver los {calentamiento.length}
          </button>
        )}
      </Card>
        </>
      )}

      <SectionTitle>Rutina de hoy</SectionTitle>
      <p className="-mt-2 m-0 text-[13px] text-muted">Generada a partir de tus objetivos. Toca "Serie hecha" al terminar cada serie y arranca un descanso según el esfuerzo.</p>
      {rutina.bloques.map((b) => (
        <BloqueCard key={`${b.skill.id}:${b.nivel}:${b.meta}`} b={b} hechas={hechas[b.skill.id] ?? 0} onSerie={(v) => serieHecha(b, v)} onAbrir={() => nav.abrirSkill(b.skill.id)} onHold={(camara) => setHold({ ...b, camara })} onTempo={(valor) => setTempo({ ...b, valor })} onCluster={(partes, pausa) => setCluster({ b, partes, pausa })} onCambiar={!on('cambiar') ? undefined : b.original || alternativas(estado, b.skill, rutina.bloques.map((x) => x.skill.id)).length ? () => cambiar(b) : undefined} />
      ))}

      {on('fuerza') && rutina.fuerza.length > 0 && (
        <>
          <SectionTitle>Fuerza complementaria</SectionTitle>
          <Card className="flex flex-col p-3.5 text-sm">
            <span className="text-[13px] text-muted">3 series de 8-12 reps de cada uno al final de la sesión:</span>
            <ul className="m-0 mt-2 flex flex-col gap-1.5 pl-5">
              {rutina.fuerza.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </Card>
        </>
      )}

      {on('calentamiento') && enfriamiento.pasos.length > 0 && (
        <>
          <SectionTitle derecha={<span className="text-sm text-muted">~{Math.round(enfriamiento.pasos.reduce((a, x) => a + x.seg * (x.lados ? 2 : 1), 0) / 60)} min</span>}>Enfriamiento</SectionTitle>
          <Card className="flex flex-col gap-2 p-3.5">
            <span className="text-[13px] text-muted">Según lo que entrenaste hoy:</span>
            <ul className="m-0 flex flex-col gap-1 pl-5 text-sm">
              {enfriamiento.pasos.map((x) => (
                <li key={x.nombre}>
                  {x.nombre} <span className="text-xs text-muted">· {x.seg} s{x.lados ? ' por lado' : ''}</span>{' '}
                  <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(COMO_EJ[x.nombre]?.buscar ?? x.nombre)}`} target="_blank" rel="noreferrer" className="text-xs text-accent">
                    Vídeo
                  </a>
                </li>
              ))}
            </ul>
            <button onClick={() => setGuiada(enfriamiento)} className="h-11 rounded-xl bg-card-2 text-sm font-semibold">
              Enfriamiento guiado
            </button>
          </Card>
        </>
      )}

      {on('notas') && (
      <button onClick={() => setNota(true)} className="h-12 rounded-2xl bg-card-2 text-[15px] font-semibold">
        {estado.notas?.[diaDe(new Date())] ? 'Editar notas de la sesión' : hoyEntrenado ? 'Terminar sesión y anotar sensaciones' : 'Anotar sensaciones'}
      </button>
      )}
      <div className="-mt-1 flex justify-center gap-4">
        {on('test') && <button onClick={() => setTest(true)} className="h-11 text-sm text-accent">
          Hacer un test de nivel
        </button>}
        {on('camara') && <button onClick={() => nav.comparar()} className="h-11 text-sm text-accent">
          Comparar técnica en vídeo
        </button>}
      </div>
      {on('notas') && !rutina.deload && !sugerencia && (
        <button onClick={empezarDeload} className="-mt-3 h-9 text-xs text-muted">
          Empezar una semana de descarga
        </button>
      )}

      {guiada && <RutinaGuiada rutina={guiada} onClose={() => setGuiada(null)} />}
      {descanso && (
        <Descanso
          key={descanso.inicio}
          inicio={descanso.inicio}
          total={descansoInteligente(descanso.base, descanso.esfuerzo) + descanso.extra}
          esfuerzo={descanso.esfuerzo}
          onEsfuerzo={(esfuerzo) => setDescanso({ ...descanso, esfuerzo })}
          onFin={() => setDescanso(null)}
          onMas={() => setDescanso({ ...descanso, extra: descanso.extra + 30 })}
          senal={descanso.senal}
        />
      )}
      {tempo && (
        <TempoPlayer
          skillId={tempo.skill.id}
          nivel={tempo.nivel}
          reps={tempo.valor}
          onClose={() => setTempo(null)}
          onGuardar={(n) => {
            serieHecha(tempo, n)
            setTempo(null)
          }}
        />
      )}
      {bajada && <BajarSheet bloque={bajada.b} hecho={bajada.hecho} oferta={bajada.oferta} onClose={() => setBajada(null)} />}
      {cluster && <ClusterSheet bloque={cluster.b} partes={cluster.partes} pausa={cluster.pausa} onFin={(t) => serieCluster(cluster.b, t)} onClose={() => setCluster(null)} />}
      {nota && <NotaSheet onClose={() => setNota(false)} />}
      {test && <TestSheet onClose={() => setTest(false)} />}
      {hold && (
        <HoldTimer
          skillId={hold.skill.id}
          nivel={hold.nivel}
          inicialCamara={hold.camara}
          onClose={() => {
            // si guardó, cuenta como serie hecha
            const ultimo = getEstado().historial[0]
            if (ultimo && ultimo.skillId === hold.skill.id && Date.now() - new Date(ultimo.fecha).getTime() < 3000) {
              const n = (hechas[hold.skill.id] ?? 0) + 1
              setHechas({ ...hechas, [hold.skill.id]: n })
              if (n < hold.series) descansar(hold, ultimo.valor)
            }
            setHold(null)
          }}
        />
      )}
    </>
  )
}

/** Enfriamiento: estiramientos de los grupos trabajados, sin repetir, máximo 7. */
export function enfriamientoPara(skills: Skill[]): RutinaMov {
  const grupos = [...new Set(skills.flatMap((s) => gruposDeSkill(s)))]
  const vistos = new Set<string>()
  const pasos: PasoRutina[] = []
  for (const g of grupos)
    for (const x of ENFRIAMIENTO[g] ?? [])
      if (!vistos.has(x.nombre)) {
        vistos.add(x.nombre)
        pasos.push(x)
      }
  return { id: 'enfriamiento', nombre: 'Enfriamiento', zona: 'todo', pasos: pasos.slice(0, 7) }
}

function Stat({ valor, label }: { valor: number | string; label: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-[14px] bg-card px-3 py-2.5">
      <span className="text-lg font-bold">{valor}</span>
      <span className="text-xs text-muted">{label}</span>
    </div>
  )
}

function BloqueCard({ b, hechas, onSerie, onAbrir, onHold, onTempo, onCluster, onCambiar }: { b: Bloque; hechas: number; onSerie: (v: number) => void; onAbrir: () => void; onHold: (camara?: boolean) => void; onTempo: (reps: number) => void; onCluster: (partes: number[], pausa: number) => void; onCambiar?: () => void }) {
  const on = useModulos()
  const estado = useEstado()
  const mejor = mejorEnNivel(b.skill.id, b.nivel, estado)
  const medida = on('adaptar') && b.metrica === 'segundos' ? holdsAMedida(mejor, b.meta) : null
  const cl = on('adaptar') && b.metrica === 'reps' ? clusters(mejor, b.meta) : null
  const [valor, setValor] = useState(medida ? Math.min(b.meta, medida.porSerie) : b.meta)
  const completo = hechas >= b.series
  const senal = on('senales') ? senalDe(b.skill.id) : undefined
  const paso = b.metrica === 'segundos' ? 5 : 1
  return (
    <Card className={`flex flex-col gap-3 p-3.5 ${completo ? 'opacity-70' : ''}`}>
      <div className="flex items-start gap-2">
      <button onClick={onAbrir} className="flex flex-1 flex-col gap-0.5 text-left">
        <span className="text-xs font-semibold text-accent-soft">{b.motivo.toUpperCase()}</span>
        <span className="text-[15px] font-semibold">{b.skill.progresiones[b.nivel]}</span>
        <span className="text-xs text-muted">
          {b.skill.nombre} · {b.series} × {b.meta} {unidad({ metrica: b.metrica }, b.meta)} · descanso {Math.round(b.descanso / 60 * 10) / 10} min
        </span>
      </button>
      {onCambiar && hechas === 0 && (
        <button onClick={onCambiar} aria-label={`Cambiar ${b.skill.nombre} por otro que trabaje lo mismo`} className="h-9 shrink-0 rounded-full bg-card-2 px-3 text-xs font-semibold">
          Cambiar
        </button>
      )}
      </div>
      {medida && medida.porSerie < b.meta && hechas < b.series && <span className="text-xs text-muted">{medida.texto}</span>}
      {senal && (
        <button onClick={() => decir(senal)} aria-label="Escuchar la señal clave" className="self-start text-left text-xs text-muted">
          🔊 “{senal}”
        </button>
      )}
      <div className="flex items-center gap-2">
        {Array.from({ length: b.series }, (_, i) => (
          <span key={i} className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${i < hechas ? 'bg-accent text-accent-ink' : 'bg-card-2 text-muted'}`}>
            {i < hechas ? <IconCheck width={14} height={14} /> : i + 1}
          </span>
        ))}
        <span className="flex-1" />
        {!completo && (
          <>
            <button aria-label="Menos" onClick={() => setValor((v) => Math.max(1, v - paso))} className="h-9 w-9 rounded-lg bg-card-2 text-lg">
              −
            </button>
            <span className="w-14 text-center text-sm font-semibold">
              {valor} {unidad({ metrica: b.metrica }, valor)}
            </span>
            <button aria-label="Más" onClick={() => setValor((v) => v + paso)} className="h-9 w-9 rounded-lg bg-card-2 text-lg">
              +
            </button>
          </>
        )}
      </div>
      {!completo ? (
        <div className="flex gap-2">
          {on('tempo') && b.metrica === 'reps' && (
            <button onClick={() => onTempo(valor)} className="h-11 flex-1 rounded-xl bg-card-2 text-sm font-semibold">
              Tempo
            </button>
          )}
          {b.metrica === 'segundos' && (
            <button onClick={() => onHold()} className="h-11 flex-1 rounded-xl bg-card-2 text-sm font-semibold">
              Manos libres
            </button>
          )}
          {on('camara') && b.metrica === 'segundos' && soportaPose(b.skill.id) && (
            <button onClick={() => onHold(true)} className="h-11 flex-1 rounded-xl bg-card-2 text-sm font-semibold">
              Cámara
            </button>
          )}
          {cl && (
            <button onClick={() => onCluster(cl.partes, cl.pausa)} className="h-11 flex-1 rounded-xl bg-card-2 text-sm font-semibold">
              Cluster
            </button>
          )}
          <button onClick={() => onSerie(valor)} className="h-11 flex-[2] rounded-xl bg-accent text-sm font-semibold text-accent-ink">
            Serie hecha ({hechas + 1}/{b.series})
          </button>
        </div>
      ) : (
        <span className="text-center text-sm font-semibold text-accent-soft">Bloque completado</span>
      )}
    </Card>
  )
}

function Descanso({ inicio, total, esfuerzo, onEsfuerzo, onFin, onMas, senal }: { senal?: string; inicio: number; total: number; esfuerzo: Esfuerzo; onEsfuerzo: (e: Esfuerzo) => void; onFin: () => void; onMas: () => void }) {
  const fin = inicio + total * 1000
  const [ahora, setAhora] = useState(Date.now())
  const avisado = useRef(false)
  const restante = Math.max(0, Math.ceil((fin - ahora) / 1000))
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), 250)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    if (restante > 0) avisado.current = false
    if (restante === 0 && !avisado.current) {
      avisado.current = true
      navigator.vibrate?.([200, 100, 200])
      if (senal) setTimeout(() => decir(senal), 500)
      try {
        const ctx = new AudioContext()
        const o = ctx.createOscillator()
        o.frequency.value = 880
        o.connect(ctx.destination)
        o.start()
        o.stop(ctx.currentTime + 0.25)
      } catch {
        /* sin audio */
      }
    }
  }, [restante])
  const pct = useMemo(() => 100 - (restante / total) * 100, [restante, total])
  const mm = Math.floor(restante / 60)
  const ss = String(restante % 60).padStart(2, '0')
  return (
    <div className="anim-sheet fixed inset-x-0 bottom-[84px] z-40 mx-auto lg:bottom-6 lg:left-[232px] w-[calc(100%-24px)] max-w-[496px] overflow-hidden rounded-2xl bg-card-2 shadow-2xl" role="timer" aria-live="polite">
      <div className="h-1 bg-track">
        <div className="h-full bg-accent transition-[width] duration-300" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex items-center gap-3 px-3.5 py-3">
        <div className="flex flex-1 flex-col">
          <span className="text-xs text-muted">{restante > 0 ? 'Descanso · ¿cómo fue la serie?' : '¡A por la siguiente serie!'}</span>
          <span className="text-2xl font-bold tabular-nums">
            {mm}:{ss}
          </span>
        </div>
        <button onClick={onMas} className="h-10 rounded-xl bg-card px-3 text-sm font-semibold">
          +30 s
        </button>
        <button onClick={onFin} className="h-10 rounded-xl bg-accent px-3.5 text-sm font-semibold text-accent-ink">
          {restante > 0 ? 'Saltar' : 'Listo'}
        </button>
      </div>
      <div className="flex items-center gap-1.5 px-3.5 pb-3" role="group" aria-label="¿Cómo fue la serie?">
        {ESFUERZOS.map((e) => (
          <button key={e.id} onClick={() => onEsfuerzo(e.id)} aria-pressed={e.id === esfuerzo} className={`h-9 flex-1 rounded-full text-xs ${e.id === esfuerzo ? 'bg-accent font-semibold text-accent-ink' : 'bg-card text-muted'}`}>
            {e.nombre}
          </button>
        ))}
      </div>
    </div>
  )
}
