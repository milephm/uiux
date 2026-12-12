import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}', 'photos/*-thumb.webp'],
        // The map's code (Leaflet and the vector renderer) stays out of the precache to keep it under 2 MB (NFR-05).
        // It is kept by the rule below the first time a map is shown or the offline map is saved.
        globIgnores: ['**/StallMap-*.{js,css}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        // Map tiles the visitor has looked at, so the map still shows them offline. Nothing is fetched ahead.
        runtimeCaching: [{
          urlPattern: ({ sameOrigin, url }) => sameOrigin && /^\/assets\/StallMap-[^/]+\.(js|css)$/.test(url.pathname),
          handler: 'CacheFirst',
          options: {
            cacheName: 'map-code',
            expiration: { maxEntries: 8 },
            cacheableResponse: { statuses: [200] },
          },
        }, {
          // A large photo is fetched when its page is opened, then kept on the phone.
          urlPattern: ({ sameOrigin, url }) => sameOrigin && /^\/photos\/.+-large\.webp$/.test(url.pathname),
          handler: 'CacheFirst',
          options: {
            cacheName: 'photos',
            expiration: { maxEntries: 200, maxAgeSeconds: 2592000 },
            cacheableResponse: { statuses: [200] },
          },
        }, {
          // A dish name or phrase the visitor has played, so it can be played again offline.
          urlPattern: ({ sameOrigin, url }) => sameOrigin && url.pathname === '/api/say',
          handler: 'CacheFirst',
          options: {
            cacheName: 'say',
            expiration: { maxEntries: 120, maxAgeSeconds: 2592000 },
            cacheableResponse: { statuses: [200] },
          },
        }, {
          // A photo uploaded in the back office (thumb or large). Its address never changes, so once seen it works offline.
          urlPattern: ({ sameOrigin, url }) => sameOrigin && /^\/api\/photos\/[a-f0-9]{32}$/.test(url.pathname),
          handler: 'CacheFirst',
          options: {
            cacheName: 'photos-uploaded',
            expiration: { maxEntries: 200, maxAgeSeconds: 2592000 },
            cacheableResponse: { statuses: [200] },
          },
        }, {
          // A photo the association pointed to on another site. Map tiles are images too: they have their own, larger cache below.
          urlPattern: ({ sameOrigin, request, url }) => !sameOrigin && request.destination === 'image' && url.hostname !== 'tile.openstreetmap.org',
          handler: 'CacheFirst',
          options: {
            cacheName: 'photos-remote',
            expiration: { maxEntries: 60, maxAgeSeconds: 2592000 },
            cacheableResponse: { statuses: [0, 200] },
          },
        }, {
          urlPattern: /^https:\/\/tile\.openstreetmap\.org\//,
          handler: 'CacheFirst',
          options: {
            cacheName: 'osm-tiles',
            expiration: { maxEntries: 400, maxAgeSeconds: 2592000 },
            cacheableResponse: { statuses: [200] },
          },
        }],
      },
      manifest: {
        name: 'StreetBite',
        short_name: 'StreetBite',
        description: 'Find and order Vietnamese street food, with your diet written in Vietnamese.',
        display: 'standalone',
        start_url: '/',
        theme_color: '#CE221B',
        background_color: '#FFFFFF',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test-setup.ts',
    globals: true,
    // The server tests run on a real local D1; with every file in parallel the slowest ones pass 5 s on a busy machine.
    testTimeout: 15_000,
    exclude: ['e2e/**', 'node_modules/**'],
  },
})
