import type { ReactNode } from 'react'

export function Header({ titulo, derecha }: { titulo: string; derecha?: ReactNode }) {
  return (
    <div className="screen-span flex items-center justify-between">
      <h1 className="m-0 text-[28px] font-bold tracking-[-0.4px]">{titulo}</h1>
      {derecha}
    </div>
  )
}

export function Segmented<T extends string>({ opciones, valor, onChange }: { opciones: { id: T; label: string }[]; valor: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="screen-span flex rounded-[10px] bg-card p-[3px] lg:max-w-md">
      {opciones.map((o) => (
        <button
          key={o.id}
          role="tab"
          aria-selected={valor === o.id}
          onClick={() => onChange(o.id)}
          className={`h-8 flex-1 rounded-lg text-[13px] transition-colors ${valor === o.id ? 'bg-chip font-semibold text-fg' : 'text-muted'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-card ${className}`}>{children}</div>
}

export function SectionTitle({ children, derecha }: { children: ReactNode; derecha?: ReactNode }) {
  return (
    <div className="screen-titulo flex items-baseline justify-between">
      <h2 className="m-0 text-[17px] font-semibold">{children}</h2>
      {derecha}
    </div>
  )
}

export function Screen({ children }: { children: ReactNode }) {
  return <div className="screen pt-safe flex flex-col gap-3.5 px-4 pb-6 lg:mx-auto lg:max-w-[1760px] lg:px-8">{children}</div>
}

export function fechaCorta(iso: string) {
  const d = new Date(iso)
  const hoy = new Date()
  const diff = Math.floor((hoy.setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 86400000)
  if (diff === 0) return 'Hoy'
  if (diff === 1) return 'Ayer'
  return d.toLocaleDateString('es', { day: 'numeric', month: 'short' })
}
