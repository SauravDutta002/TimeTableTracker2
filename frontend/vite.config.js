import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/logo-16.png', 'icons/logo-32.png', 'icons/logo-apple-180.png'],
      manifest: {
        name: 'Timetable Tracker',
        short_name: 'Timetable',
        description: 'Track your class schedule and your friends’ schedules, see who is free, and find time to meet.',
        theme_color: '#1553C0',
        background_color: '#F1F5FD',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        icons: [
          { src: 'icons/logo-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/logo-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/logo-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        importScripts: ['push-sw.js'],
        // Old theme art, no longer shown: don't make phones download it
        globIgnores: ['ghibli-bg.jpg', 'mascot.png', 'noface_banner.png', 'totoro_*.png'],
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
      },
    }),
  ],
})
