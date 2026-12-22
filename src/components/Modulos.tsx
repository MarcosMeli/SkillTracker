import { guardarModulos, useEstado } from '../lib/store'
import { enNivel, MODULOS, moduloActivo, NIVELES, nivelApp, nivelSugerido, type ModuloId } from '../lib/modulos'
import { diasEntrenados } from '../lib/sesiones'
import type { NivelApp } from '../lib/types'
import { Card } from './ui'

/** Devuelve una función para saber si un módulo está encendido. */
export function useModulos(): (id: ModuloId) => boolean {
  const estado = useEstado()
  return (id) => moduloActivo(estado, id)
}

export function SelectorNivel({ valor, onChange }: { valor: NivelApp; onChange: (n: NivelApp) => void }) {
  return (
    <div role="radiogroup" aria-label="Nivel de la app" className="flex flex-col gap-1.5">
      {NIVELES.map((n) => (
        <button
          key={n.id}
          role="radio"
          aria-checked={valor === n.id}
          onClick={() => onChange(n.id)}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-left ${valor === n.id ? 'bg-goal ring-1 ring-accent' : 'bg-card-2'}`}
        >
          <span className={`h-4 w-4 shrink-0 rounded-full border-2 ${valor === n.id ? 'border-accent bg-accent' : 'border-muted'}`} />
          <span className="flex flex-col">
            <span className="text-sm font-semibold">{n.nombre}</span>
            <span className="text-xs text-muted">{n.desc}</span>
          </span>
        </button>
      ))}
    </div>
  )
}

/** Perfil › Funciones: nivel y, debajo, cada módulo por separado. */
export default function AjustesModulos() {
  const estado = useEstado()
  const nivel = nivelApp(estado)
  const cambios = estado.modulos?.cambios ?? {}
  const nCambios = Object.keys(cambios).length
  const alternar = (id: ModuloId) => {
    const quiero = !moduloActivo(estado, id)
    const { [id]: _, ...resto } = cambios
    // solo se guarda lo que se aparta del nivel
    guardarModulos({ nivel, cambios: quiero === enNivel(id, nivel) ? resto : { ...resto, [id]: quiero } })
  }
  const encendidos = MODULOS.filter((m) => moduloActivo(estado, m.id)).length
  return (
    <Card className="flex flex-col gap-3 p-3.5">
      <SelectorNivel valor={nivel} onChange={(n) => guardarModulos({ nivel: n })} />
      {nCambios > 0 && (
        <div className="flex items-center justify-between gap-2 text-[13px]">
          <span className="text-muted">Personalizado: {nCambios} {nCambios === 1 ? 'cambio' : 'cambios'}</span>
          <button onClick={() => guardarModulos({ nivel })} className="h-9 text-accent">
            Volver al nivel
          </button>
        </div>
      )}
      <details>
        <summary className="cursor-pointer py-2 text-sm font-semibold">
          Elegir función por función <span className="font-normal text-muted">· {encendidos} de {MODULOS.length}</span>
        </summary>
        {(['Entrenar', 'Skills y técnica', 'Progreso', 'Perfil'] as const).map((g) => (
          <div key={g} className="flex flex-col pt-3">
            <span className="text-xs font-semibold text-muted">{g}</span>
            {MODULOS.filter((m) => m.grupo === g).map((m) => {
              const on = moduloActivo(estado, m.id)
              return (
                <button key={m.id} role="switch" aria-checked={on} onClick={() => alternar(m.id)} className="flex min-h-12 items-center gap-3 border-b border-card-2 py-2 text-left last:border-0">
                  <span className="flex flex-1 flex-col">
                    <span className="text-sm">{m.nombre}</span>
                    <span className="text-xs text-muted">{m.desc}</span>
                  </span>
                  <span className={`flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors ${on ? 'bg-accent' : 'bg-chip'}`}>
                    <span className={`h-5 w-5 rounded-full bg-white transition-transform ${on ? 'translate-x-4' : ''}`} />
                  </span>
                </button>
              )
            })}
          </div>
        ))}
      </details>
      <span className="text-xs text-muted">Apagar algo solo lo oculta. Tus datos siguen guardados y vuelven al encenderlo.</span>
    </Card>
  )
}

/** Propone pasar al siguiente nivel cuando ya llevas unos cuantos entrenos. */
export function TarjetaSubirNivel() {
  const estado = useEstado()
  const dias = diasEntrenados(estado).size
  const sig = nivelSugerido(estado, dias)
  if (!sig) return null
  const n = NIVELES.find((x) => x.id === sig)!
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-goal px-3.5 py-3">
      <span className="text-[15px] font-semibold">¿Pasas a {n.nombre}?</span>
      <span className="text-[13px]">Ya llevas {dias} días entrenando. {n.desc}</span>
      <div className="flex gap-2">
        <button onClick={() => guardarModulos({ ...estado.modulos, nivel: nivelApp(estado), descartado: sig })} className="h-9 flex-1 rounded-full bg-card-2 text-[13px]">
          Ahora no
        </button>
        <button onClick={() => guardarModulos({ nivel: sig, cambios: estado.modulos?.cambios })} className="h-9 flex-[2] rounded-full bg-accent text-[13px] font-semibold text-accent-ink">
          Activar {n.nombre}
        </button>
      </div>
    </div>
  )
}
