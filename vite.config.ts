import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      workbox: { cleanupOutdatedCaches: true, skipWaiting: true, clientsClaim: true },
      manifest: {
        name: 'Projekte Energieberatung',
        short_name: 'Projekte',
        lang: 'de',
        start_url: '.',
        display: 'standalone',
        background_color: '#f6f7f9',
        theme_color: '#1f5f8b',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
    }),
  ],
  test: { environment: 'node' },
} as any);
