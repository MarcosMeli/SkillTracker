/** ¿Toca avisar ahora en la zona horaria del usuario? Lunes 10:00 (arranca el reto) y domingo 20:00 (cómo fue). */
export function avisoToca(ahora: Date, tz: string): 'inicio' | 'balance' | null {
  try {
    const partes = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(ahora)
    const dia = partes.find((p) => p.type === 'weekday')?.value
    const hora = Number(partes.find((p) => p.type === 'hour')?.value)
    if (dia === 'Mon' && hora === 10) return 'inicio'
    if (dia === 'Sun' && hora === 20) return 'balance'
  } catch {
    /* zona horaria no válida */
  }
  return null
}
