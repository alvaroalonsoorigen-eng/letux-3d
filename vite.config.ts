import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'

const MARCA = '?m=' + Date.now().toString(36)
/** Todo lo que hace falta para entrar se pide a la vez desde la propia página, sin esperar a que llegue el programa. En el móvil ahorra más de un segundo. */
const adelanta = (): Plugin => ({
  name: 'adelanta', apply: 'build',
  transformIndexHtml: { order: 'post', handler: (_, { bundle }) => {
    const motor = Object.values(bundle ?? {}).find((f) => f.type === 'chunk' && f.name === 'Escena')?.fileName;
    const { inicio } = JSON.parse(readFileSync(new URL('./src/mundo/sello.json', import.meta.url), 'utf8')), trae = (href: string) => ({ tag: 'link', attrs: { rel: 'preload', as: 'fetch', crossorigin: '', href }, injectTo: 'head' as const });
    return [...(motor ? [{ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: '', href: './' + motor }, injectTo: 'head' as const }] : []), trae('./cocido/' + inicio), ...['ini/hoja', 'ini/orto', 'ini/lejos', '512/cielo'].map((n) => trae(`./mat/${n}.webp${MARCA}`))];
  } },
})

export default defineConfig({
  base: './',
  // Cada compilación lleva su marca: así el navegador no mezcla piezas guardadas de una versión anterior.
  define: { 'import.meta.env.MARCA': JSON.stringify(MARCA) },
  plugins: [react(), adelanta()],
  // Sin recarga en caliente: una escena 3D a medio recargar repite errores y satura el ordenador.
  server: { hmr: false, forwardConsole: false, watch: { ignored: ['**/data/**', '**/versiones/**'] } },
  build: { chunkSizeWarningLimit: 1500 },
})
