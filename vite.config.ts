import { execFileSync } from 'node:child_process'
import basicSsl from '@vitejs/plugin-basic-ssl'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

/** Git's answer, or null in a copy of the folder without git. */
function git(...args: string[]): string | null {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return null
  }
}

// A shallow clone has only the latest commits, so its count would be too low.
const commits = git('rev-parse', '--is-shallow-repository') === 'false' ? git('rev-list', '--count', 'HEAD') : null

/** Shown at the bottom of the Import, sync screen. See src/lib/version.ts. */
const build = {
  number: commits === null ? null : Number(commits),
  commit: git('rev-parse', '--short', 'HEAD'),
  builtAt: new Date().toISOString(),
}

export default defineConfig(({ mode }) => ({
  define: { __BUILD__: JSON.stringify(build) },
  // Relative URLs, so the build works at a domain root or in a subfolder (e.g. GitHub Pages).
  base: './',
  plugins: [
    react(),
    {
      name: 'print-version',
      apply: 'build',
      buildStart() {
        console.log(`Building version ${build.number ?? '(unnumbered)'} from ${build.commit ?? 'a folder without git'}`)
      },
    },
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
