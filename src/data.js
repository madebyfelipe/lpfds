// Conteúdo do site. Regra: nada inventado. O que falta fica com `todo` e NUNCA aparece na tela
// (filtrado por `visible`). Fontes: about.md, albums.json, energy-drinks.json e o GitHub
// público do Felipe (github.com/madebyfelipe: perfil e READMEs dos repositórios).
import drinks from '../energy-drinks.json'
import copy from '../copy-longa.json' // textos longos em inglês que substituem as notas curtas
import copyPt from '../copy-longa.pt.json'
import albumsJson from '../albums.json'
import aboutMd from '../about.md?raw'
import aboutPtMd from '../about.pt.md?raw'
import designJson from './design.json'
import designPt from './design.pt.json'

const hasTodo = (v) => typeof v === 'string' && v.includes('TODO')
export const visible = (x) => x && !x.todo && !Object.values(x).some(hasTodo)

export const NAME = 'Felipe Silva' // nome do perfil público do GitHub
// contato: mesmas fontes do currículo (cv/) e do JSON-LD (src/seo.js)
export const EMAIL = 'alo@madebyfelipe.com.br'
export const PHONE = { label: '+55 15 99171-8747', href: 'tel:+5515991718747' }
export const SOCIAL = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/madebyfelipe/' },
  { label: 'Behance', href: 'https://www.behance.net/madebyfelipe' },
  { label: 'GitHub', href: 'https://github.com/madebyfelipe' },
  { label: 'Instagram', href: 'https://www.instagram.com/madebyfelipe.com.br' },
]

export const ABOUT = {
  en: aboutMd.trim().split(/\n\s*\n/),
  pt: aboutPtMd.trim().split(/\n\s*\n/),
}

export const ABOUT_TITLES = ['Creative director', 'Art director', 'Web solutions', 'Creative'] // posicionamento atual do Felipe

// ---------- Media (viewer + strip + anel da home) ----------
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

// Projetos de design: portfólio do Felipe (repo madebyfelipe/lpfds), gerado por scripts/design-data.mjs
const design = designJson.map((p) => ({
  id: `design-${p.slug}`,
  section: 'design',
  kind: 'image',
  image: p.image,
  aspect: p.w / p.h,
  title: p.client,
  subtitle: p.category,
  note: `${p.tagline} ${p.execution}`.trim(), // frase curta + Execução do case (texto do site antigo)
  project: p, // página própria em /design/<slug>
}))
export const DESIGN = design

// Games & Culture: mesmo formato dos outros itens de mídia. Ex. (não publicar sem o Felipe):
// { id: 'game-x', section: 'games', kind: 'image', image: '/assets/games/x.jpg', aspect: 1, title: '', subtitle: '', note: '' }
const GAMES = []

export const SECTIONS = [
  { id: 'experience', label: 'Experience', type: 'log' },
  { id: 'coding', label: 'Coding', type: 'log' },
  { id: 'design', label: 'Design', type: 'media', chapter: [], items: design },
  { id: 'albums', label: 'Albums', type: 'media', chapter: ["Albums I've been listening to."], items: albums },
  // Lista igual a Albums/Energy Drinks, ainda sem itens: o Felipe preenche GAMES. Vazia = coming soon.
  { id: 'games', label: 'Games & Culture', type: 'media', chapter: [], items: GAMES },
  { id: 'energy-drinks', label: 'Energy Drinks', type: 'media', chapter: ['Ranking of the Monsters I tried.'], items: cans },
  // Rádio ao vivo (servidor do Felipe): página própria em RadioPage.jsx, dados do cliente oficial
  { id: 'radio', label: 'Radio', type: 'radio' },
  { id: 'favorites', label: 'Favorites', type: 'soon' },
]

export const MEDIA = SECTIONS.filter((s) => s.type === 'media').flatMap((s) => s.items)
export const mediaNote = (item, lang) => {
  if (lang === 'en') return item.note
  if (item.project) { const t = designPt[item.project.slug]; return `${t.tagline} ${t.execution}`.trim() }
  return copyPt[item.section.replace('-', '_')]?.[item.title] ?? item.note
}

export const projectText = (project, lang) => lang === 'pt' ? designPt[project.slug] : project
