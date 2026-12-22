import { useSyncExternalStore } from 'react'

const mq = window.matchMedia('(min-width: 1024px)')
const suscribir = (cb: () => void) => {
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}

/** true en pantallas anchas (mismo corte que `lg:` de Tailwind), para mostrar contenido distinto y no solo otro estilo. */
export function useDesktop() {
  return useSyncExternalStore(suscribir, () => mq.matches)
}
