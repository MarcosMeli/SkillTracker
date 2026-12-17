import { useEffect } from 'react'
import { useEstado } from './store'

export interface Tema {
  id: string
  nombre: string
  acento: string
  suave: string
  tinta: string
  objetivo: string
  objetivoFg: string
  /** fondos propios (tema dorado: negro puro) */
  fondos?: { bg: string; card: string; card2: string; line: string; track: string; chip: string; bar: string }
}

export const TEMAS: Tema[] = [
  { id: 'naranja', nombre: 'Naranja', acento: '#FF8A33', suave: '#FFB073', tinta: '#1A0E05', objetivo: '#2A1A0E', objetivoFg: '#D4C3B5' },
  { id: 'azul', nombre: 'Azul', acento: '#3D9BFF', suave: '#8CC4FF', tinta: '#04121F', objetivo: '#0E1D2E', objetivoFg: '#B8CADD' },
  { id: 'verde', nombre: 'Verde', acento: '#34D17A', suave: '#86E6B0', tinta: '#03170B', objetivo: '#0E2418', objetivoFg: '#B5D4C2' },
  { id: 'violeta', nombre: 'Violeta', acento: '#A77BFF', suave: '#CBB2FF', tinta: '#140A26', objetivo: '#1E1530', objetivoFg: '#C9BEDD' },
  { id: 'rosa', nombre: 'Rosa', acento: '#FF5C93', suave: '#FF9DBE', tinta: '#22040F', objetivo: '#2C1019', objetivoFg: '#DDBFC9' },
  { id: 'rojo', nombre: 'Rojo', acento: '#FF4D4D', suave: '#FF9494', tinta: '#200404', objetivo: '#2C1010', objetivoFg: '#DDBFBF' },
  {
    id: 'dorado',
    nombre: 'Dorado',
    acento: '#D4AF37',
    suave: '#EBD58A',
    tinta: '#0A0804',
    objetivo: '#1F1A0B',
    objetivoFg: '#D8CDA8',
    fondos: { bg: '#000000', card: '#111111', card2: '#1E1C17', line: '#1A1915', track: '#2A2720', chip: '#3A362C', bar: '#070707' },
  },
]

export function getTema(id?: string): Tema {
  return TEMAS.find((t) => t.id === id) ?? TEMAS[0]
}

export function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const BASE_FONDOS = { bg: '#0F1012', card: '#1C1D21', card2: '#2A2B30', line: '#222328', track: '#2E2F35', chip: '#3A3B41', bar: '#141518' }

/** Aplica el tema guardado sobrescribiendo las variables CSS de Tailwind. */
export function aplicarTema(t: Tema) {
  const s = document.documentElement.style
  const f = t.fondos ?? BASE_FONDOS
  const vars: Record<string, string> = {
    '--color-accent': t.acento,
    '--color-accent-soft': t.suave,
    '--color-accent-ink': t.tinta,
    '--color-goal': t.objetivo,
    '--color-goal-fg': t.objetivoFg,
    '--color-bg': f.bg,
    '--color-card': f.card,
    '--color-card-2': f.card2,
    '--color-line': f.line,
    '--color-track': f.track,
    '--color-chip': f.chip,
    '--color-bar': f.bar,
  }
  for (const [k, v] of Object.entries(vars)) s.setProperty(k, v)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', f.bg)
}

export function useTema(): Tema {
  const e = useEstado()
  const t = getTema(e.tema)
  useEffect(() => aplicarTema(t), [t])
  return t
}
