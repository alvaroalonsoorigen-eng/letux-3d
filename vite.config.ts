import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  // Cada compilación lleva su marca: así el navegador no mezcla piezas guardadas de una versión anterior.
  define: { 'import.meta.env.MARCA': JSON.stringify('?m=' + Date.now().toString(36)) },
  plugins: [react()],
  // Sin recarga en caliente: una escena 3D a medio recargar repite errores y satura el ordenador.
  server: { hmr: false, forwardConsole: false, watch: { ignored: ['**/data/**', '**/versiones/**'] } },
  build: { chunkSizeWarningLimit: 1500 },
})
