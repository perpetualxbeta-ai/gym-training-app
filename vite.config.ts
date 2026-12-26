import basicSsl from '@vitejs/plugin-basic-ssl'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => ({
  // Relative URLs, so the build works at a domain root or in a subfolder (e.g. GitHub Pages).
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    // `npm run dev:https`: a self-signed certificate, needed for Wake Lock over Wi-Fi.
    mode === 'https' && basicSsl(),
    VitePWA({
      // 'prompt', not 'autoUpdate': an automatic reload could end a workout midway.
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: 'gym-timer',
        name: 'Gym Timer',
        short_name: 'Gym Timer',
        description: 'HIIT, Tabata and circuit timer with voice coaching. Works offline.',
        lang: 'en',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#0F172A',
        theme_color: '#0F172A',
        categories: ['fitness', 'health'],
        // Puts the app in Android's share sheet, so YouTube can share a video to it.
        share_target: {
          action: './',
          method: 'GET',
          params: { title: 'title', text: 'text', url: 'url' },
        },
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
}))
