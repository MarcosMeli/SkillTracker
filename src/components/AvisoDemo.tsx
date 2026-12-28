import { borrarDatosEjemplo, conservarDatosEjemplo } from '../lib/store'
import { syncDisponible } from '../lib/sync'

/**
 * Cartel de datos de prueba: se ve mientras los datos sean de ejemplo (primera instalación sin cuenta).
 * "Empezar a usar" lleva a iniciar sesión en Supabase; también se pueden borrar los datos de ejemplo.
 */
export default function AvisoDemo({ onEmpezar, onBorrado, grande = false }: { onEmpezar: () => void; onBorrado?: () => void; grande?: boolean }) {
  return (
    <div role="status" className={`flex flex-col gap-3 rounded-2xl border border-amber-400/40 bg-amber-400/10 ${grande ? 'p-5' : 'p-3.5'}`}>
      <div className="flex flex-col gap-1">
        <span className="text-[13px] font-bold tracking-wide text-amber-300">DATOS DE PRUEBA</span>
        <p className="m-0 text-sm leading-relaxed text-fg">
          Lo que ves ahora son datos de ejemplo, no son tuyos. {syncDisponible ? 'Inicia sesión para cargar tus datos reales' : 'Bórralos para empezar de cero'}.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {syncDisponible && (
          <button onClick={onEmpezar} className="h-11 flex-1 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-ink">
            Empezar a usar
          </button>
        )}
        <button
          onClick={() => {
            if (!grande && !confirm('Se borran los datos de ejemplo y empiezas de cero. ¿Seguro?')) return
            borrarDatosEjemplo()
            onBorrado?.()
          }}
          className="h-11 flex-1 rounded-xl bg-card-2 px-4 text-sm font-semibold"
        >
          Borrar datos de ejemplo
        </button>
      </div>
      {!grande && (
        <button onClick={conservarDatosEjemplo} className="self-start text-xs text-muted underline">
          Entendido, ocultar aviso
        </button>
      )}
    </div>
  )
}
