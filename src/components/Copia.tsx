import { useState } from 'react'
import { anotarCopia, crearCopia, diasSinCopia, leerCopia, type CopiaLeida } from '../lib/backup'
import { fusionar } from '../lib/merge'
import { getEstado, reemplazarEstado } from '../lib/store'

/** Exportar e importar todos los datos en un archivo. Dos filas para la tarjeta "Datos" de Perfil. */
export default function CopiaSeguridad() {
  const [leida, setLeida] = useState<CopiaLeida | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const [dias, setDias] = useState(diasSinCopia)

  const exportar = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([crearCopia(getEstado())], { type: 'application/json' }))
    a.download = `skilltracker-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    anotarCopia()
    setDias(0)
    setMsg('Copia descargada. Guárdala en un sitio seguro (Drive, correo…).')
  }
  const elegir = (f: File | undefined) => {
    if (!f) return
    setMsg(null)
    setLeida(null)
    f.text()
      .then((t) => setLeida(leerCopia(t)))
      .catch((e: Error) => setMsg(e.message))
  }
  const juntar = () => {
    if (!leida) return
    const antes = getEstado().historial.length
    const { estado } = fusionar(getEstado(), leida.estado)
    reemplazarEstado(estado)
    const n = estado.historial.length - antes
    setMsg(n > 0 ? `Listo: se añadieron ${n} registros.` : 'Listo: los registros de la copia ya estaban.')
    setLeida(null)
  }
  const reemplazar = () => {
    if (!leida || !confirm('Se borran los datos actuales y quedan solo los de la copia. ¿Seguro?')) return
    reemplazarEstado(leida.estado)
    setMsg('Datos restaurados desde la copia.')
    setLeida(null)
  }

  return (
    <>
      <button onClick={exportar} className="flex flex-col border-b border-card-2 px-3.5 py-3 text-left text-sm">
        Exportar todos los datos
        <span className={`text-xs ${dias === null || dias > 30 ? 'text-accent-soft' : 'text-muted'}`}>
          {dias === null ? 'Aún no hiciste ninguna copia en este dispositivo' : dias === 0 ? 'Última copia: hoy' : `Última copia: hace ${dias} ${dias === 1 ? 'día' : 'días'}`}
        </span>
      </button>
      <label className="cursor-pointer border-b border-card-2 px-3.5 py-3 text-sm focus-within:ring-2 focus-within:ring-accent">
        Importar una copia
        <input
          type="file"
          accept=".json,application/json"
          className="sr-only"
          onChange={(e) => {
            elegir(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </label>
      {leida && (
        <div className="anim-fade flex flex-col gap-2.5 border-b border-card-2 bg-goal px-3.5 py-3">
          <span className="text-sm">
            Copia del <b>{new Date(leida.fecha).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' })}</b>: {leida.registros} registros en {leida.dias} días y {leida.skills} skills.
          </span>
          <button onClick={juntar} className="h-11 rounded-xl bg-accent text-sm font-semibold text-accent-ink">
            Juntar con lo que tengo
          </button>
          <div className="flex gap-2">
            <button onClick={reemplazar} className="h-10 flex-1 rounded-xl bg-card-2 text-[13px] text-red-400">
              Reemplazar todo
            </button>
            <button onClick={() => setLeida(null)} className="h-10 flex-1 rounded-xl bg-card-2 text-[13px]">
              Cancelar
            </button>
          </div>
        </div>
      )}
      {msg && (
        <p role="status" className="m-0 border-b border-card-2 px-3.5 py-3 text-[13px] text-accent-soft">
          {msg}
        </p>
      )}
    </>
  )
}
