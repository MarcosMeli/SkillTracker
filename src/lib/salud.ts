import { getSkill } from './catalogo'
import { diaDe } from './store'
import type { Estado } from './types'

export interface Sesion {
  dia: string
  inicio: Date
  fin: Date
  minutos: number
  series: number
  skills: string[]
}

/**
 * Reconstruye las sesiones a partir del historial: un día = una sesión, desde 5 min antes
 * del primer registro (calentamiento) hasta 2 min después del último, mínimo 15 min.
 */
export function sesiones(e: Estado): Sesion[] {
  const porDia = new Map<string, typeof e.historial>()
  for (const r of e.historial) {
    const d = diaDe(r.fecha)
    porDia.set(d, [...(porDia.get(d) ?? []), r])
  }
  const out: Sesion[] = []
  for (const [dia, rs] of porDia) {
    const ts = rs.map((r) => new Date(r.fecha).getTime())
    const inicio = new Date(Math.min(...ts) - 5 * 60000)
    let fin = new Date(Math.max(...ts) + 2 * 60000)
    if (fin.getTime() - inicio.getTime() < 15 * 60000) fin = new Date(inicio.getTime() + 15 * 60000)
    // si dura más de 3 h son registros sueltos del día: se limita a 90 min
    if (fin.getTime() - inicio.getTime() > 3 * 3600000) fin = new Date(inicio.getTime() + 90 * 60000)
    const skills = [...new Set(rs.map((r) => getSkill(r.skillId)?.nombre ?? r.skillId))]
    out.push({ dia, inicio, fin, minutos: Math.round((fin.getTime() - inicio.getTime()) / 60000), series: rs.length, skills })
  }
  return out.sort((a, b) => b.dia.localeCompare(a.dia))
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export function csv(ss: Sesion[]): string {
  const q = (s: string) => `"${s.replace(/"/g, '""')}"`
  const filas = ss.map((s) => [s.dia, s.inicio.toISOString(), s.fin.toISOString(), s.minutos, s.series, q(s.skills.join(', '))].join(','))
  return ['fecha,inicio,fin,minutos,series,skills', ...filas].join('\n')
}

/** TCX (Garmin Training Center) sin GPS: lo aceptan Strava y otras apps para subir entrenos a mano. */
export function tcx(ss: Sesion[]): string {
  const acts = ss
    .map(
      (s) => `  <Activity Sport="Other">
   <Id>${s.inicio.toISOString()}</Id>
   <Lap StartTime="${s.inicio.toISOString()}">
    <TotalTimeSeconds>${s.minutos * 60}</TotalTimeSeconds>
    <DistanceMeters>0</DistanceMeters>
    <Calories>0</Calories>
    <Intensity>Active</Intensity>
    <TriggerMethod>Manual</TriggerMethod>
    <Track>
     <Trackpoint><Time>${s.inicio.toISOString()}</Time></Trackpoint>
     <Trackpoint><Time>${s.fin.toISOString()}</Time></Trackpoint>
    </Track>
   </Lap>
   <Notes>${esc(`Calistenia: ${s.series} series · ${s.skills.join(', ')}`)}</Notes>
  </Activity>`,
    )
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2">
 <Activities>
${acts}
 </Activities>
</TrainingCenterDatabase>
`
}

export const NOMBRE_ATAJO = 'Calistenia a Salud'

/** Abre el atajo de iOS que registra el entreno en Salud, pasándole los minutos. */
export function urlAtajo(s: Sesion): string {
  return `shortcuts://run-shortcut?name=${encodeURIComponent(NOMBRE_ATAJO)}&input=text&text=${s.minutos}`
}

export function descargar(nombre: string, contenido: string, tipo: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([contenido], { type: tipo }))
  a.download = nombre
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
