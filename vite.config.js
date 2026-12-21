import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Índice leve dos projetos: a home e o menu não precisam das galerias e dos textos longos (75 kB).
// Sai de src/design.json e src/design.pt.json, que seguem sendo a única fonte.
const designIndex = () => {
  const ID = 'virtual:design-index'
  const file = (name) => new URL(`./src/${name}`, import.meta.url)
  const read = (name) => JSON.parse(readFileSync(file(name), 'utf8'))
  return {
    name: 'design-index',
    resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
    load(id) {
      if (id !== `\0${ID}`) return
      for (const name of ['design.json', 'design.pt.json']) this.addWatchFile(fileURLToPath(file(name))) // projeto novo aparece sem reiniciar o servidor
      const en = read('design.json').map(({ slug, client, category, tagline, execution, url, image, w, h, gallery }) => ({
        slug, client, category, tagline, execution, url, image, w, h, first: { src: gallery[0].src, w: gallery[0].w },
      }))
      const pt = Object.fromEntries(Object.entries(read('design.pt.json')).map(([slug, { category, tagline, execution }]) => [slug, { category, tagline, execution }]))
      return `export const designIndex = ${JSON.stringify(en)}\nexport const designIndexPt = ${JSON.stringify(pt)}`
    },
  }
}

// A rádio manda CORS aberto: o player usa o cliente oficial direto em https://radio.madebyfelipe.agency
// (sem proxy /radio).
export default defineConfig({ plugins: [react(), designIndex()], server: { host: '127.0.0.1' }, build: { rollupOptions: { input: ['index.html', 'novo.html'] } } }) // novo.html: estudo da estética nova
