import { catalogo, GRUPOS } from './catalogo'
import { avanceSkill, porcentajePorGrupo, porcentajeTotal } from './progreso'
import { rachaDias, rachaSemanas } from './sesiones'
import type { Estado } from './types'

export interface Logro {
  id: string
  titulo: string
  detalle: string
  /** texto corto dentro del badge */
  sigla: string
  tipo: 'skill' | 'hito'
  /** 0..1 para mostrar el progreso de los que faltan */
  progreso: (e: Estado) => number
  /** skill a la que lleva al tocarlo */
  skillId?: string
}

const sigla = (nombre: string) =>
  nombre
    .replace(/\(.*\)/, '')
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('')

const nivelesTotales = (e: Estado) => Object.values(e.marcas).reduce((a, m) => a + m.nivel + 1, 0)
const mejorReps = (e: Estado, skillId: string, minNivel: number) =>
  Math.max(0, ...e.historial.filter((r) => r.skillId === skillId && r.nivel >= minNivel).map((r) => r.valor))

const hito = (id: string, titulo: string, detalle: string, s: string, progreso: (e: Estado) => number, skillId?: string): Logro => ({
  id, titulo, detalle, sigla: s, tipo: 'hito', progreso, skillId,
})
const ratio = (v: number, meta: number) => Math.min(1, v / meta)

export const LOGROS: Logro[] = [
  // Un badge por skill completa
  ...catalogo.skills.map<Logro>((s) => ({
    id: `skill:${s.id}`,
    titulo: s.nombre,
    detalle: `Completa todas las progresiones: ${s.progresiones[s.progresiones.length - 1]}`,
    sigla: sigla(s.nombre),
    tipo: 'skill',
    progreso: (e) => avanceSkill(s, e),
    skillId: s.id,
  })),
  hito('registros-1', 'Primer registro', 'Registra tu primera marca', '1', (e) => ratio(e.historial.length, 1)),
  hito('registros-50', '50 registros', 'Registra 50 marcas', '50', (e) => ratio(e.historial.length, 50)),
  hito('registros-200', '200 registros', 'Registra 200 marcas', '200', (e) => ratio(e.historial.length, 200)),
  hito('racha-3', 'Racha de 3 días', 'Entrena 3 días seguidos', '3D', (e) => ratio(rachaDias(e), 3)),
  hito('racha-7', 'Racha de 7 días', 'Entrena 7 días seguidos', '7D', (e) => ratio(rachaDias(e), 7)),
  hito('semanas-4', 'Un mes constante', '4 semanas seguidas con 2+ entrenos', '4S', (e) => ratio(rachaSemanas(e), 4)),
  hito('semanas-12', 'Tres meses constante', '12 semanas seguidas con 2+ entrenos', '12S', (e) => ratio(rachaSemanas(e), 12)),
  hito('test-1', 'Primer test', 'Haz tu primer test de nivel', 'T', (e) => (e.historial.some((r) => r.test) ? 1 : 0)),
  hito('pullups-10', '10 dominadas', '10 pull-ups estrictas seguidas', '10', (e) => ratio(mejorReps(e, 'dominadas-prono', 3), 10), 'dominadas-prono'),
  hito('pullups-20', '20 dominadas', '20 pull-ups estrictas seguidas', '20', (e) => ratio(mejorReps(e, 'dominadas-prono', 3), 20), 'dominadas-prono'),
  hito('pushups-30', '30 flexiones', '30 flexiones seguidas', '30', (e) => ratio(mejorReps(e, 'flexiones', 1), 30), 'flexiones'),
  hito('niveles-10', '10 progresiones', 'Desbloquea 10 progresiones', 'x10', (e) => ratio(nivelesTotales(e), 10)),
  hito('niveles-40', '40 progresiones', 'Desbloquea 40 progresiones', 'x40', (e) => ratio(nivelesTotales(e), 40)),
  hito('cuerpo-25', '25 % del cuerpo', 'Llega al 25 % del cuerpo desbloqueado', '25%', (e) => ratio(porcentajeTotal(e), 25)),
  hito('cuerpo-50', '50 % del cuerpo', 'Llega al 50 % del cuerpo desbloqueado', '50%', (e) => ratio(porcentajeTotal(e), 50)),
  hito('cuerpo-100', 'Cuerpo completo', 'Desbloquea el 100 % del cuerpo', '100', (e) => ratio(porcentajeTotal(e), 100)),
  ...GRUPOS.map((g) =>
    hito(`grupo:${g.id}`, `${g.nombre} al 100 %`, `Completa todas las skills que trabajan ${g.nombre.toLowerCase()}`, g.nombre.slice(0, 2).toUpperCase(), (e) =>
      porcentajePorGrupo(e)[g.id] / 100,
    ),
  ),
]

export function logrosConseguidos(e: Estado): string[] {
  return LOGROS.filter((l) => l.progreso(e) >= 1).map((l) => l.id)
}

export function getLogro(id: string) {
  return LOGROS.find((l) => l.id === id)
}
