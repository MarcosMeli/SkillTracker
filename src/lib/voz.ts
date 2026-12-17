/** Voz y pitidos para el modo manos libres. */
let ctx: AudioContext | null = null
export function pitido(freq = 880, ms = 180) {
  try {
    ctx ??= new AudioContext()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    g.gain.value = 0.25
    o.frequency.value = freq
    o.connect(g).connect(ctx.destination)
    o.start()
    o.stop(ctx.currentTime + ms / 1000)
  } catch {
    /* sin audio */
  }
}

let vozEs: SpeechSynthesisVoice | undefined
export function decir(texto: string) {
  const s = window.speechSynthesis
  if (!s) return
  vozEs ??= s.getVoices().find((v) => v.lang.startsWith('es'))
  const u = new SpeechSynthesisUtterance(texto)
  u.lang = vozEs?.lang ?? 'es-ES'
  if (vozEs) u.voice = vozEs
  u.rate = 1.1
  s.cancel()
  s.speak(u)
}

/** Mantiene la pantalla encendida mientras dura el hold. */
export async function mantenerPantalla(): Promise<() => void> {
  try {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
    const lock = await nav.wakeLock?.request('screen')
    return () => void lock?.release()
  } catch {
    return () => {}
  }
}
