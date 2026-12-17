import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import type { Plugin } from 'vite'

// Sirve los binarios de MediaPipe (detección de pose) desde nuestro propio dominio:
// sin CDN externo y el vídeo nunca sale del dispositivo.
const MP_DIR = resolve(__dirname, 'node_modules/@mediapipe/tasks-vision/wasm')
const MP_FILES = ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']
// Modelo de pose (versión fija): se descarga al compilar y se sirve desde la app, para que el
// service worker lo precargue y la cámara funcione sin conexión desde el primer día.
const MODELO = 'pose_landmarker_lite.task'
const MODELO_URL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'
const MODELO_CACHE = resolve(__dirname, 'node_modules/.cache/' + MODELO)
async function modelo(): Promise<Buffer> {
  if (existsSync(MODELO_CACHE)) return readFileSync(MODELO_CACHE)
  const r = await fetch(MODELO_URL)
  if (!r.ok) throw new Error(`No se pudo descargar el modelo de pose (${r.status})`)
  const b = Buffer.from(await r.arrayBuffer())
  mkdirSync(dirname(MODELO_CACHE), { recursive: true })
  writeFileSync(MODELO_CACHE, b)
  return b
}
function mediapipeWasm(): Plugin {
  return {
    name: 'mediapipe-wasm',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.endsWith('/mediapipe/' + MODELO)) {
          modelo().then((b) => res.end(b), next)
          return
        }
        const f = MP_FILES.find((x) => req.url?.endsWith('/mediapipe/' + x))
        if (!f) return next()
        res.setHeader('Content-Type', f.endsWith('.wasm') ? 'application/wasm' : 'text/javascript')
        res.end(readFileSync(resolve(MP_DIR, f)))
      })
    },
    async generateBundle() {
      for (const f of MP_FILES) this.emitFile({ type: 'asset', fileName: 'mediapipe/' + f, source: readFileSync(resolve(MP_DIR, f)) })
      this.emitFile({ type: 'asset', fileName: 'mediapipe/' + MODELO, source: await modelo() })
    },
  }
}

// base './' funciona tanto en Vercel (raíz) como en GitHub Pages (/skilltracker/)
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    mediapipeWasm(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      workbox: {
        // el detector de pose (wasm ≈ 15 MB + modelo ≈ 6 MB) se precarga al instalar: la cámara funciona sin conexión
        globPatterns: ['**/*.{js,css,html,svg,png,wasm,task}'],
        maximumFileSizeToCacheInBytes: 20 * 1024 * 1024,
        // notificaciones locales (prueba de notificaciones desde Perfil)
        importScripts: ['sw-notificaciones.js'],
        runtimeCaching: [
          {
            // respaldo: si el modelo no venía en la compilación, se baja de Google la primera vez y queda en caché
            urlPattern: ({ url }) => url.hostname === 'storage.googleapis.com',
            handler: 'CacheFirst',
            options: { cacheName: 'pose', expiration: { maxEntries: 4 } },
          },
        ],
      },
      manifest: {
        name: 'SkillTracker · Calistenia',
        short_name: 'SkillTracker',
        description: 'Trackea tus skills y progresiones de calistenia',
        theme_color: '#0F1012',
        background_color: '#0F1012',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '.',
        shortcuts: [
          { name: 'Registrar serie', short_name: 'Registrar', url: './?accion=registrar', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
          { name: 'Cronómetro manos libres', short_name: 'Cronómetro', url: './?accion=hold', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
          { name: 'Rutina de hoy', short_name: 'Rutina', url: './?tab=rutina', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
        ],
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
})
