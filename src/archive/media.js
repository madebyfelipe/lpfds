// Seções arquivadas a pedido do Felipe (12/2026): Albums e Energy Drinks. Nada importa este arquivo, então não pesa no site.
// Para voltar: importar ALBUMS/CANS em src/data.js (SECTIONS), repor os textos em src/seo.js, scripts/seo-build.mjs,
// src/planets-layout.js (COUNT e STACK_PLANETS) e tirar os redirects do vercel.json. Capas e latas seguem em public/assets.
import drinks from '../../energy-drinks.json'
import copy from '../../copy-longa.json'
import albumsJson from '../../albums.json'

const hasTodo = (v) => typeof v === 'string' && v.includes('TODO')

// capas em public/assets/albums (ver MANIFEST.md), na ordem de albums.json
const ALBUM_IMG = ['metallica-kill-em-all', 'metallica-and-justice-for-all', 'metallica-black-album', 'nirvana-nevermind', 'nirvana-in-utero', 'eminem-the-eminem-show', 'eminem-the-slim-shady-lp', '2pac-all-eyez-on-me']
const albums = albumsJson.albums.map((a, i) => ({
  id: `album-${i}`,
  image: `/assets/mockups/${ALBUM_IMG[i]}.png`,
  fallbackImage: `/assets/albums/${ALBUM_IMG[i]}.jpg`,
  section: 'albums',
  kind: 'cd',
  title: a.album,
  subtitle: `${a.artista}, ${a.ano}`,
  artist: a.artista,
  note: copy.albums[a.album],
  // citacao tem TODO: não vai para a tela até o Felipe conferir a letra oficial
  quote: hasTodo(a.citacao) ? null : a.citacao,
}))

// latas em public/assets/cans (PNG transparente). Sem imagem, cai na lata gerada em ASCII (art.js).
const CAN_IMG = { 'Pipeline Punch': 'pipeline-punch', 'Aussie Style Lemonade': 'aussie-style-lemonade', Mangoloco: 'mangoloco', 'Ultra Black': 'ultra-black', 'Ultra White': 'ultra-white', 'Ultra Fiesta': 'ultra-fiesta-mango', 'Ultra Violet': 'ultra-violet', 'Pacific Punch': 'pacific-punch' }
const cans = [
  ...drinks.ranking.map((d) => ({ ...d, worst: false })),
  ...drinks.piores.map((d) => ({ ...d, worst: true })),
]
  .filter((d) => !hasTodo(d.nome)) // "Monster Rehab (chá) - TODO" fica oculto até confirmar
  .map((d, i) => ({
    id: `can-${i}`,
    section: 'energy-drinks',
    kind: 'can',
    title: d.nome,
    rank: d.pos ?? null,
    worst: d.worst,
    note: copy.energy_drinks[d.nome],
    image: CAN_IMG[d.nome] ? `/assets/cans/${CAN_IMG[d.nome]}.png` : null,
  }))

export const ARCHIVED = [
  { id: 'albums', label: 'Albums', type: 'media', chapter: ["Albums I've been listening to."], items: albums },
  { id: 'energy-drinks', label: 'Energy Drinks', type: 'media', chapter: ['Ranking of the Monsters I tried.'], items: cans },
]
