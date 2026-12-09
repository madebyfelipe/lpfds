import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// A rádio não envia CORS: /radio/* passa pelo próprio servidor (mesma origem), para o player
// ler /api/now e o visualizador ler o áudio. Em produção é preciso o mesmo rewrite no host.
const radio = {
  target: 'https://radio.madebyfelipe.agency',
  changeOrigin: true,
  rewrite: (p) => p.replace(/^\/radio/, ''),
}
export default defineConfig({ plugins: [react()], server: { host: '127.0.0.1', proxy: { '/radio': radio } } })
