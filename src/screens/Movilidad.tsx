import { useState } from 'react'
import type { Nav } from '../App'
import AnguloCam from '../components/AnguloCam'
import { IconChevron } from '../components/Icons'
import Ring, { Bar } from '../components/Ring'
import RutinaGuiada from '../components/RutinaGuiada'
import { Card, SectionTitle, fechaCorta } from '../components/ui'
import { minutosRutina, RUTINAS_MOV, TESTS_ROM, ZONAS_MOV, type RutinaMov, type TestRom } from '../data/movilidad'
import { movilidad } from '../lib/catalogo'
import { rachaMovilidad } from '../lib/logros'
import { avanceSkill, movilidadPorZona, porcentajeMovilidad } from '../lib/progreso'
import { borrarRom, diaDe, registrarRom, useEstado } from '../lib/store'
import type { Estado, MedicionRom } from '../lib/types'

/** Rutina diaria de 5 min: rota según el día para no repetir siempre la misma zona. */
export function rutinaDiaria(hoy = new Date()): RutinaMov {
  const cortas = RUTINAS_MOV.filter((r) => minutosRutina(r) <= 6)
  return cortas[Math.floor(hoy.getTime() / 86400000) % cortas.length]
}

export function TarjetaMovilidadDiaria({ estado, onEmpezar }: { estado: Estado; onEmpezar: (r: RutinaMov) => void }) {
  const r = rutinaDiaria()
  const hoy = estado.movilidad?.[diaDe(new Date())]?.minutos ?? 0
  const racha = rachaMovilidad(estado)
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-goal px-3.5 py-3">
      <div className="flex flex-1 flex-col gap-0.5">
        <span className="text-xs font-semibold text-accent-soft">MOVILIDAD DE HOY · {hoy >= 5 ? 'HECHA' : '5 MIN'}</span>
        <span className="text-sm">
          {hoy > 0 ? `${hoy} min hoy` : `${r.nombre}, guiada con voz`}
          {racha > 0 ? ` · racha ${racha} ${racha === 1 ? 'día' : 'días'}` : ''}
        </span>
        <span className="text-xs text-muted">Cuenta para tu racha de entrenamiento.</span>
      </div>
      <button onClick={() => onEmpezar(r)} className="h-9 rounded-full bg-accent px-3.5 text-[13px] font-semibold text-accent-ink">
        {hoy >= 5 ? 'Otra vez' : 'Empezar'}
      </button>
    </div>
  )
}

export default function Movilidad({ nav }: { nav: Nav }) {
  const estado = useEstado()
  const [guiada, setGuiada] = useState<RutinaMov | null>(null)
  const [cam, setCam] = useState<TestRom | null>(null)
  const pct = porcentajeMovilidad(estado)
  const zonas = movilidadPorZona(estado)

  return (
    <>
      <Card className="flex items-center gap-4 p-4">
        <div className="relative flex items-center justify-center">
          <Ring pct={pct} size={84} />
          <span className="absolute text-lg font-bold">{pct}%</span>
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          {ZONAS_MOV.map((z) => (
            <div key={z.id} className="flex items-center gap-2 text-xs">
              <span className="w-24 text-muted">{z.nombre}</span>
              <Bar pct={zonas[z.id] ?? 0} className="flex-1" />
              <span className="w-8 text-right tabular-nums">{zonas[z.id] ?? 0}%</span>
            </div>
          ))}
        </div>
      </Card>

      <TarjetaMovilidadDiaria estado={estado} onEmpezar={setGuiada} />

      <SectionTitle>Rutinas guiadas</SectionTitle>
      <div className="grid grid-cols-2 gap-2">
        {RUTINAS_MOV.map((r) => (
          <button key={r.id} onClick={() => setGuiada(r)} className="flex flex-col gap-0.5 rounded-2xl bg-card px-3.5 py-3 text-left">
            <span className="text-[15px] font-medium">{r.nombre}</span>
            <span className="text-xs text-muted">
              {minutosRutina(r)} min · {r.pasos.length} ejercicios
            </span>
          </button>
        ))}
      </div>

      <SectionTitle>Skills de movilidad</SectionTitle>
      <div className="flex flex-col gap-2">
        {movilidad.map((s) => {
          const a = avanceSkill(s, estado)
          const m = estado.marcas[s.id]
          return (
            <button key={s.id} onClick={() => nav.abrirSkill(s.id)} className="flex flex-col gap-2 rounded-2xl bg-card px-3.5 py-3 text-left">
              <div className="flex items-center gap-2">
                <span className="flex-1 text-[15px] font-medium">{s.nombre}</span>
                <span className="text-xs text-muted">{m ? s.progresiones[m.nivel] : 'Sin empezar'}</span>
                <IconChevron className="text-muted" />
              </div>
              <Bar pct={Math.round(a * 100)} />
            </button>
          )
        })}
      </div>

      <SectionTitle>Tests de rango de movimiento</SectionTitle>
      <p className="-mt-2 m-0 text-[13px] text-muted">Mídete cada 2-4 semanas para ver cómo evolucionas.</p>
      {TESTS_ROM.map((t) => (
        <TestCard key={t.id} test={t} medidas={(estado.rom ?? []).filter((r) => r.test === t.id)} onCamara={() => setCam(t)} />
      ))}

      {guiada && <RutinaGuiada rutina={guiada} onClose={() => setGuiada(null)} />}
      {cam && <AnguloCam test={cam} onClose={() => setCam(null)} />}
    </>
  )
}

function TestCard({ test, medidas, onCamara }: { test: TestRom; medidas: MedicionRom[]; onCamara: () => void }) {
  const [abierto, setAbierto] = useState(false)
  const [valor, setValor] = useState('')
  const ult = medidas[0]
  const bueno = (v: number) => (test.mejor === 'mayor' ? v >= test.ref[1] : v <= test.ref[1])
  const justo = (v: number) => (test.mejor === 'mayor' ? v >= test.ref[0] : v <= test.ref[0])
  const etiqueta = (v: number) => (bueno(v) ? 'Bien' : justo(v) ? 'Justo' : 'A mejorar')
  const guardar = () => {
    const v = Number(valor.replace(',', '.'))
    if (!Number.isFinite(v) || valor.trim() === '') return
    registrarRom(test.id, v)
    setValor('')
  }
  return (
    <Card className="flex flex-col gap-2 p-3.5">
      <button onClick={() => setAbierto(!abierto)} className="flex items-center gap-2 text-left">
        <span className="flex flex-1 flex-col">
          <span className="text-[15px] font-medium">{test.nombre}</span>
          <span className="text-xs text-muted">
            {ult ? `${ult.valor} ${test.unidad} · ${etiqueta(ult.valor)} · ${fechaCorta(ult.fecha)}` : 'Sin medir'}
            {medidas.length > 1 && ` · ${tendencia(test, medidas)}`}
          </span>
        </span>
        <IconChevron className={`text-muted transition-transform ${abierto ? 'rotate-90' : ''}`} />
      </button>
      {medidas.length > 1 && <Grafica test={test} medidas={medidas} />}
      {abierto && (
        <>
          <p className="m-0 text-[13px] text-muted">{test.como}</p>
          <span className="text-xs text-muted">
            Referencia: justo {test.ref[0]} {test.unidad}, bien {test.mejor === 'mayor' ? '≥' : '≤'} {test.ref[1]} {test.unidad}
          </span>
          <div className="flex gap-2">
            <input
              inputMode="decimal"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              placeholder={`Valor en ${test.unidad}`}
              aria-label={`Valor de ${test.nombre}`}
              className="h-11 min-w-0 flex-1 rounded-xl bg-card-2 px-3 text-sm"
            />
            <button onClick={guardar} className="h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink">
              Guardar
            </button>
          </div>
          {test.camara && (
            <button onClick={onCamara} className="h-11 rounded-xl bg-card-2 text-sm font-semibold">
              Medir con la cámara
            </button>
          )}
          {medidas.slice(0, 5).map((m) => (
            <div key={m.id} className="flex items-center gap-2 text-xs text-muted">
              <span className="flex-1">
                {fechaCorta(m.fecha)} · {m.valor} {test.unidad}
                {m.camara ? ' · cámara' : ''}
              </span>
              <button onClick={() => borrarRom(m.id)} className="h-8 px-2 underline">
                Borrar
              </button>
            </div>
          ))}
        </>
      )}
    </Card>
  )
}

function tendencia(test: TestRom, medidas: MedicionRom[]): string {
  const d = Math.round((medidas[0].valor - medidas[medidas.length - 1].valor) * 10) / 10
  if (d === 0) return 'sin cambios'
  const mejora = test.mejor === 'mayor' ? d > 0 : d < 0
  return `${d > 0 ? '+' : ''}${d} ${test.unidad} ${mejora ? 'mejor' : 'peor'} que al principio`
}

/** Línea simple con la evolución (de más antigua a más reciente). */
function Grafica({ test, medidas }: { test: TestRom; medidas: MedicionRom[] }) {
  const pts = [...medidas].reverse().slice(-12)
  const vals = pts.map((m) => m.valor)
  const min = Math.min(...vals, test.ref[0], test.ref[1])
  const max = Math.max(...vals, test.ref[0], test.ref[1])
  const W = 300
  const H = 64
  const x = (i: number) => 8 + (i * (W - 16)) / Math.max(1, pts.length - 1)
  const y = (v: number) => H - 8 - ((v - min) / Math.max(1, max - min)) * (H - 16)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-16 w-full" role="img" aria-label={`Evolución de ${test.nombre}`}>
      <line x1={0} x2={W} y1={y(test.ref[1])} y2={y(test.ref[1])} stroke="currentColor" className="text-accent/40" strokeDasharray="4 4" />
      <polyline fill="none" stroke="currentColor" className="text-accent" strokeWidth={2} points={pts.map((m, i) => `${x(i)},${y(m.valor)}`).join(' ')} />
      {pts.map((m, i) => (
        <circle key={m.id} cx={x(i)} cy={y(m.valor)} r={3} className="fill-accent" />
      ))}
    </svg>
  )
}
