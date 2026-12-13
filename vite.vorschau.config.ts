// Einzeldatei-Build (ohne Service Worker) als Vorschau zum Durchklicken.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  plugins: [react(), viteSingleFile()],
  define: { 'import.meta.env.VITE_VORSCHAU': JSON.stringify('1') },
  build: { outDir: 'dist-vorschau' },
});
