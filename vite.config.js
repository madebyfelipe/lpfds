import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// A rádio manda CORS aberto: o player usa o cliente oficial direto em https://radio.madebyfelipe.agency
// (sem proxy /radio).
export default defineConfig({ plugins: [react()], server: { host: '127.0.0.1' } })
