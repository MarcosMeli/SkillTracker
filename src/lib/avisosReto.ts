import { getSkill } from './catalogo'
import { calcularReto, estadoReto, lunesDe, repsDeLaSemana } from './reto'
import type { Estado } from './types'

export interface AvisoReto {
  /** cuándo toca */
  cuando: Date
  tipo: 'inicio' | 'balance'
}

/** Hora de los avisos: lunes 10:00 (arranca el reto) y domingo 20:00 (cómo fue). */
export const HORA_INICIO = 10
export const HORA_BALANCE = 20

/** Próximo aviso del reto después de `desde`. */
export function proximoAviso(desde = new Date()): AvisoReto {
  const candidatos: AvisoReto[] = []
  for (let i = 0; i <= 7; i++) {
    const d = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate() + i)
    if (d.getDay() === 1) candidatos.push({ cuando: new Date(d.getFullYear(), d.getMonth(), d.getDate(), HORA_INICIO), tipo: 'inicio' })
    if (d.getDay() === 0) candidatos.push({ cuando: new Date(d.getFullYear(), d.getMonth(), d.getDate(), HORA_BALANCE), tipo: 'balance' })
  }
  return candidatos.filter((c) => c.cuando.getTime() > desde.getTime()).sort((a, b) => a.cuando.getTime() - b.cuando.getTime())[0]
}

/** Título y texto del aviso con los datos del momento en que salta. */
export function textoAviso(e: Estado, a: AvisoReto): { titulo: string; texto: string } {
  if (a.tipo === 'inicio') {
    const r = e.retos?.[lunesDe(a.cuando)] ?? calcularReto(e)
    const s = r && getSkill(r.skillId)
    return s && r
      ? { titulo: 'Empieza el reto de la semana', texto: `${r.meta} reps de ${s.nombre.toLowerCase()} hasta el domingo. Reparte como quieras: ¡a por ello!` }
      : { titulo: 'Empieza el reto de la semana', texto: 'Abre la app para ver tu reto.' }
  }
  const sem = lunesDe(a.cuando)
  const st = estadoReto(e, a.cuando)
  const s = st && getSkill(st.reto.skillId)
  if (!st || !s) return { titulo: 'Cierra tu semana', texto: `Esta semana no tuviste reto. El lunes arranca uno nuevo.` }
  const hecho = repsDeLaSemana(e, st.reto.skillId, sem)
  return st.cumplido
    ? { titulo: '¡Reto cumplido!', texto: `${hecho}/${st.reto.meta} reps de ${s.nombre.toLowerCase()}. ${st.racha > 0 ? `${st.racha + 1} semanas seguidas.` : 'Primera semana cumplida.'}` }
    : { titulo: 'Así cerró tu reto', texto: `${hecho}/${st.reto.meta} reps de ${s.nombre.toLowerCase()}. Te faltan ${st.reto.meta - hecho}: aún hay tiempo esta noche.` }
}

const BYDAY = { inicio: 'MO', balance: 'SU' }

/** Calendario con los dos avisos semanales: funciona aunque la app esté cerrada. */
export function icsAvisosReto(url: string, desde = new Date()): string {
  const stamp = desde.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  const evento = (tipo: 'inicio' | 'balance', resumen: string, desc: string) => {
    const hora = tipo === 'inicio' ? HORA_INICIO : HORA_BALANCE
    let d = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate())
    while (d.getDay() !== (tipo === 'inicio' ? 1 : 0)) d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)
    const p = (n: number) => String(n).padStart(2, '0')
    const f = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`
    return [
      'BEGIN:VEVENT',
      `UID:skilltracker-reto-${tipo}@skilltracker`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${f}T${p(hora)}0000`,
      `DTEND:${f}T${p(hora)}1500`,
      `RRULE:FREQ=WEEKLY;BYDAY=${BYDAY[tipo]}`,
      `SUMMARY:${resumen}`,
      `DESCRIPTION:${desc} ${url}`,
      `URL:${url}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${resumen}`,
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
    ]
  }
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SkillTracker//ES',
    ...evento('inicio', 'Empieza el reto semanal', 'Abre SkillTracker para ver tu reto de la semana:'),
    ...evento('balance', 'Cierra el reto semanal', 'Mira cómo fue tu reto en SkillTracker:'),
    'END:VCALENDAR',
  ].join('\r\n')
}

/** Los dos próximos avisos (uno de cada tipo) con su texto, para dejarlos listos en el servidor. */
export function avisosListos(e: Estado, desde = new Date()): { inicio: { titulo: string; texto: string }; balance: { titulo: string; texto: string } } {
  const proximo = (tipo: AvisoReto['tipo']): AvisoReto => {
    let d = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate(), tipo === 'inicio' ? HORA_INICIO : HORA_BALANCE)
    while (d.getDay() !== (tipo === 'inicio' ? 1 : 0) || d.getTime() <= desde.getTime()) d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, d.getHours())
    return { cuando: d, tipo }
  }
  return { inicio: textoAviso(e, proximo('inicio')), balance: textoAviso(e, proximo('balance')) }
}
