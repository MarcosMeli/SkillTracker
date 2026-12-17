import { getEstado } from './store'
import { getTema } from './tema'
import { colorPct } from '../components/Body'
import { GRUPOS } from './catalogo'
import type { GrupoId } from './types'

/** Genera un PNG 1080×1350 con el diagrama del cuerpo y los % para compartir. */
export async function imagenProgreso(svgBody: SVGSVGElement, pct: Record<GrupoId, number>, total: number): Promise<Blob> {
  const W = 1080
  const H = 1350
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  const tema = getTema(getEstado().tema)
  ctx.fillStyle = tema.fondos?.bg ?? '#0F1012'
  ctx.fillRect(0, 0, W, H)

  const font = (w: number, s: number) => `${w} ${s}px Inter, system-ui, sans-serif`
  ctx.fillStyle = '#F5F5F7'
  ctx.font = font(700, 64)
  ctx.fillText('Mi progreso en calistenia', 72, 130)
  ctx.fillStyle = '#A1A1AA'
  ctx.font = font(500, 34)
  ctx.fillText(new Date().toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }), 72, 184)

  // Diagrama
  const clone = svgBody.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('width', '560')
  clone.setAttribute('height', String(Math.round((560 * 222) / 210)))
  clone.querySelectorAll('[opacity]').forEach((n) => n.setAttribute('opacity', '1'))
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }))
  const img = new Image()
  await new Promise<void>((res, rej) => {
    img.onload = () => res()
    img.onerror = rej
    img.src = url
  })
  ctx.drawImage(img, 40, 240)
  URL.revokeObjectURL(url)

  // Anillo total
  const cx = 830
  const cy = 480
  const r = 150
  ctx.lineWidth = 34
  ctx.strokeStyle = tema.fondos?.track ?? '#2E2F35'
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = tema.acento
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * total) / 100)
  ctx.stroke()
  ctx.fillStyle = '#F5F5F7'
  ctx.font = font(800, 80)
  ctx.textAlign = 'center'
  ctx.fillText(`${total}%`, cx, cy + 28)
  ctx.fillStyle = '#A1A1AA'
  ctx.font = font(500, 30)
  ctx.fillText('del cuerpo', cx, cy + r + 70)
  ctx.textAlign = 'left'

  // Grid de grupos
  const top = 900
  const cw = (W - 72 * 2 - 24 * 2) / 3
  GRUPOS.forEach((g, i) => {
    const x = 72 + (i % 3) * (cw + 24)
    const y = top + Math.floor(i / 3) * 170
    ctx.fillStyle = tema.fondos?.card ?? '#1C1D21'
    ctx.beginPath()
    ctx.roundRect(x, y, cw, 146, 28)
    ctx.fill()
    ctx.fillStyle = colorPct(pct[g.id])
    ctx.beginPath()
    ctx.roundRect(x + 24, y + 24, 14, 14, 4)
    ctx.fill()
    ctx.fillStyle = '#A1A1AA'
    ctx.font = font(500, 30)
    ctx.fillText(g.nombre, x + 50, y + 42)
    ctx.fillStyle = '#F5F5F7'
    ctx.font = font(700, 56)
    ctx.fillText(`${pct[g.id]}%`, x + 24, y + 112)
  })
  ctx.fillStyle = '#6B6B73'
  ctx.font = font(500, 26)
  ctx.fillText('SkillTracker', 72, H - 50)

  return new Promise((res) => c.toBlob((b) => res(b!), 'image/png'))
}

/** Comparte con la hoja nativa si se puede; si no, descarga el PNG. */
export async function compartirImagen(blob: Blob) {
  const file = new File([blob], 'mi-progreso-calistenia.png', { type: 'image/png' })
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  if (nav.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Mi progreso en calistenia' })
      return 'compartido'
    } catch {
      return 'cancelado'
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  return 'descargado'
}
