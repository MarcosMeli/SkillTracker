import type { Recordatorio } from './types'

const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

/** Evento recurrente semanal para añadir al calendario del móvil (con aviso a la hora). */
export function icsRecordatorio(r: Recordatorio, url: string): string {
  const [hh, mm] = r.hora.split(':').map(Number)
  let d = new Date()
  for (let i = 0; i < 7; i++) {
    const x = new Date()
    x.setDate(x.getDate() + i)
    if (r.dias.includes(x.getDay())) {
      d = x
      break
    }
  }
  const p = (n: number) => String(n).padStart(2, '0')
  const local = (h: number, m: number) => `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T${p(h)}${p(m)}00`
  const fin = new Date(0, 0, 0, hh, mm + 60)
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SkillTracker//ES',
    'BEGIN:VEVENT',
    `UID:skilltracker-${stamp}@skilltracker`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${local(hh, mm)}`,
    `DTEND:${local(fin.getHours(), fin.getMinutes())}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${r.dias.map((x) => BYDAY[x]).join(',')}`,
    'SUMMARY:Entreno de calistenia',
    `DESCRIPTION:Abre tu rutina del día: ${url}`,
    `URL:${url}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Toca entrenar',
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
}
