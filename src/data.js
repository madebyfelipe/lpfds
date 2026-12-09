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
import { codingText, experienceEntries, skillLabels } from './logs.pt'

const hasTodo = (v) => typeof v === 'string' && v.includes('TODO')
export const visible = (x) => x && !x.todo && !Object.values(x).some(hasTodo)

export const NAME = 'Felipe Silva' // nome do perfil público do GitHub
// TODO: e-mail de contato. Enquanto vazio, a página Contact mostra só o "go back".
export const EMAIL = ''

export const ABOUT = {
  en: aboutMd.trim().split(/\n\s*\n/),
  pt: aboutPtMd.trim().split(/\n\s*\n/),
}

export const ABOUT_TITLES = ['Web designer', 'Digital designer', 'Art director', 'Motion designer', 'Creative'] // cargos do experience.md

// ---------- Experience (experience.md, do currículo; nada além do que está lá) ----------
const job = (head, meta, line) => ({ head, meta, text: [line] })
export const EXPERIENCE = {
  entries: [
    job('Web Designer / Digital Designer, V4 Company (Remote)', 'Jun 2026 – Present', 'Corporate websites and high-converting landing pages for multiple client accounts: custom forms, integrations and marketing automations.'),
    job('Creative Operations Director, Know How Experience (Contract)', 'Feb 2026 – Jun 2026', 'Led creative and content production for a large-scale event, across design, audiovisual, copywriting and sponsorship materials.'),
    job('Performance & Motion Designer, Contu Comunicação (Remote)', 'Dec 2025 – Jun 2026', 'Video ad creatives and motion graphics for paid media and growth campaigns.'),
    job('Art Director / Freelance Digital Designer, Independent Practice (Remote)', '2019 – Present', 'Brand identities, key visuals, campaigns, and websites and landing pages built in WordPress and Elementor, for direct clients.'),
    job('Art Director, iVoei (Remote)', 'Aug 2024 – Dec 2025', "Created the company's visual identity and brand guidelines; campaigns and corporate training videos."),
    job('Art Director, NucleoTCM', 'Feb 2024 – Aug 2024', 'Digital ad campaigns and key visuals rolled out across channels.'),
    job('Graphic & Motion Designer, Agência 2IN1', 'Jul 2023 – Feb 2024', 'Static and animated creatives, kinetic typography and video editing for Instagram, LinkedIn and TikTok.'),
    { head: 'Technical Degree in Internet Computing, ETEC Fernando Prestes', meta: '2018 – 2020', text: [] },
    { head: "Bachelor's studies in Marketing, Anhanguera", meta: '2024, incomplete', text: [] },
  ],
  // grupos: GitHub (ML & AI, Coding), brief e currículo (o resto). Nada além disso.
  skills: [
    // Gemini/"JEV" fora até o Felipe mandar o nome (Agy já é o Antigravity)
    { name: 'ML & AI', items: ['Claude', 'Codex', 'Agy (Antigravity)', 'DeepSeek', 'Kimi', 'Whisper', 'Hermes', 'GrokBot'] },
    { name: 'Coding', items: ['Next.js', 'React', 'TypeScript', 'Tailwind', 'GSAP', 'Three.js', 'Postgres (Neon)', 'Prisma'] },
    { name: 'UI/UX', items: ['Figma', 'pen.dev', 'React', 'Tailwind CSS'] }, // brief: "paint.dev"; ver PROGRESSO
    { name: 'Art Direction & Branding', items: ['Brand identities', 'Brand guidelines', 'Key visuals', 'Campaigns'] },
    { name: 'Web Design & Digital Solutions', items: ['WordPress/Elementor', 'React', 'Tailwind CSS', 'Figma', 'Forms & integrations', 'Automations'] },
    { name: 'Growth', items: ['Meta Ads', 'Google Ads', 'TikTok Ads', 'Microsoft Clarity', 'SEO and AEO', 'n8n'] },
    { name: 'Audiovisual & Motion', items: ['After Effects', 'Premiere Pro'] },
    { name: 'Tools', items: ['Photoshop', 'Illustrator', 'InDesign', 'After Effects', 'Premiere Pro', 'Figma', 'WordPress/Elementor'] },
    { name: 'Languages', items: ['English (fluent, C2)', 'Portuguese (native)'] },
  ],
}

// ---------- Coding (inclui os projetos de ML & AI) ----------
export const CODING = [
  {
    head: 'Harness',
    meta: 'An agent harness for sales and site maintenance. One door, voice first.',
    text: [
      'Open the chat or send audio: an always-on triage decides the agent, the model and the workflow, then runs it. Prospecting and campaigns run on OpenBot, Claude running headless on a VPS. Once a campaign is approved, the routine sends it and reports back.',
      'Audio is transcribed on the VPS itself with Whisper small (transformers.js + ONNX Runtime), no extra provider. The model loads on the first audio and is released after ten idle minutes, because the VPS has little free memory.',
    ],
    tags: ['Claude', 'TypeScript', 'Whisper', 'transformers.js', 'ONNX Runtime'],
    links: [['GitHub', 'https://github.com/madebyfelipe/Harness_by_Felipe']],
  },
  {
    head: 'Health Score',
    meta: 'Client health dashboard: ROI, CTR, relationship and meeting transcripts from Google.',
    text: [
      'A dashboard for the health of an agency unit’s client portfolio. Each account gets a score from performance and relationship; a daily job recomputes it and keeps the series, so you see who is drifting before it shows up in a renewal.',
      'The score engine is covered by 20 pure tests that need no database.',
    ],
    tags: ['Next.js', 'React', 'TypeScript', 'Postgres (Neon)', 'Vercel Cron'],
    links: [],
  },
  {
    head: 'black berry',
    meta: 'Content approval for social media agencies, with a real-time approval layer.',
    text: [
      'A SaaS for small social media agencies with three areas: content approval (the differentiator), task operations and post-sale CRM with portfolio health.',
      'Approval events, presence and messages travel in real time over Ably; tokens are issued by the server, channel by channel, with no wildcard.',
    ],
    tags: ['Next.js', 'React', 'TypeScript', 'Tailwind', 'Postgres', 'Ably'],
    links: [['GitHub', 'https://github.com/madebyfelipe/blackberry-dashboard']],
  },
  {
    head: 'black berry Inbox',
    meta: 'Team communication with calls, video and screen sharing.',
    text: [
      'Direct and group conversations with calls on LiveKit: audio, camera and screen sharing, with TURN. Who is in the call shows live in the thread, incoming calls ring until answered, and every call lands in the history.',
      'Without a media provider the controls stay visible but disabled, saying why; the room, the timer and the history keep working.',
    ],
    tags: ['LiveKit', 'Ably', 'Next.js', 'TypeScript'],
    links: [],
  },
  {
    head: 'Quickerest',
    meta: 'A lightweight Pinterest launcher built with Tauri 2.',
    text: [
      'Pinterest in its own window, on the operating system’s native web engine instead of a bundled browser. The Linux release binary is about 4.4 MB and the .deb package about 1.9 MB. The remote site gets no access to the Tauri API.',
    ],
    tags: ['Rust', 'Tauri 2'],
    links: [['GitHub', 'https://github.com/madebyfelipe/quickerest']],
  },
]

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
  note: p.tagline,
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
  { id: 'favorites', label: 'Favorites', type: 'soon' },
]

export const MEDIA = SECTIONS.filter((s) => s.type === 'media').flatMap((s) => s.items)
export const LOGS = {
  en: { experience: EXPERIENCE, coding: { entries: CODING } },
  pt: {
    experience: {
      entries: experienceEntries,
      skills: EXPERIENCE.skills.map(({ name, items }) => ({
        name: skillLabels[name] ?? name, items: items.map((item) => skillLabels[item] ?? item),
      })),
    },
    coding: {
      entries: CODING.map((entry) => {
        const [meta, ...text] = codingText[entry.head]
        return { ...entry, meta, text }
      }),
    },
  },
}

export const mediaNote = (item, lang) => {
  if (lang === 'en') return item.note
  if (item.project) return designPt[item.project.slug].tagline
  return copyPt[item.section.replace('-', '_')]?.[item.title] ?? item.note
}

export const projectText = (project, lang) => lang === 'pt' ? designPt[project.slug] : project
