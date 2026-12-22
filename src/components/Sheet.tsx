import type { ReactNode } from 'react'
import { IconX } from './Icons'

export default function Sheet({ titulo, onClose, children }: { titulo: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center lg:items-center" role="dialog" aria-modal="true" aria-label={titulo}>
      <button aria-label="Cerrar" className="anim-fade absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="anim-sheet pb-safe relative flex max-h-[90%] w-full max-w-[520px] flex-col gap-4 overflow-y-auto rounded-t-3xl bg-card px-4 pt-3 lg:max-w-[640px] lg:rounded-3xl lg:px-6 lg:pb-6">
        <div className="mx-auto h-1 w-10 shrink-0 rounded-full bg-chip" />
        <div className="flex items-center justify-between">
          <h2 className="m-0 text-xl font-bold">{titulo}</h2>
          <button aria-label="Cerrar" onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full bg-card-2 text-muted">
            <IconX width={18} height={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
