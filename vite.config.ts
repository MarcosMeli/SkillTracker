import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'

// Sirve los binarios de MediaPipe (detección de pose) desde nuestro propio dominio:
// sin CDN externo y el vídeo nunca sale del dispositivo.
const MP_DIR = resolve(__dirname, 'node_modules/@mediapipe/tasks-vision/wasm')
const MP_FILES = ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']
function mediapipeWasm(): Plugin {
  return {
    name: 'mediapipe-wasm',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const f = MP_FILES.find((x) => req.url?.endsWith('/mediapipe/' + x))
        if (!f) return next()
        res.setHeader('Content-Type', f.endsWith('.wasm') ? 'application/wasm' : 'text/javascript')
        res.end(readFileSync(resolve(MP_DIR, f)))
      })
    },
    generateBundle() {
      for (const f of MP_FILES) this.emitFile({ type: 'asset', fileName: 'mediapipe/' + f, source: readFileSync(resolve(MP_DIR, f)) })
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
        globIgnores: ['**/mediapipe/**', '**/pose-*.js'],
        runtimeCaching: [
          {
            // binarios y modelo de pose: se descargan la primera vez que usas la cámara y quedan en caché
            urlPattern: ({ url }) => url.pathname.includes('/mediapipe/') || url.hostname === 'storage.googleapis.com',
            handler: 'CacheFirst',
            options: { cacheName: 'pose', expiration: { maxEntries: 10 } },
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
