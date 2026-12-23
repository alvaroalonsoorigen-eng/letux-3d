import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [react()],
  // Sin recarga en caliente: una escena 3D a medio recargar repite errores y satura el ordenador.
  server: { hmr: false, forwardConsole: false, watch: { ignored: ['**/data/**', '**/versiones/**'] } },
  build: { chunkSizeWarningLimit: 1500 },
})
