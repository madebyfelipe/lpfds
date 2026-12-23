// SEO/AEO: fonte única de títulos, descrições e dados da pessoa.
// Usado por scripts/seo-build.mjs
// (HTML estático por rota, sitemap, robots, llms.txt). Nada inventado: tudo sai do
// about.md, do currículo (experience.md) e dos perfis públicos do Felipe.
import { DESIGN, NAME } from './data'

export const SITE_URL = 'https://www.madebyfelipe.com.br'
export const OG_IMAGE = '/og-felipe.jpg?v=2'

export const PERSON = {
  name: NAME,
  alternateName: 'Felipe',
  jobTitle: ['Product designer', 'Web designer', 'Landing page designer'],
  jobTitlePt: ['Product designer', 'Web designer', 'Designer de landing pages'],
  description: 'Product and web designer in Brazil. Designs landing pages, websites and digital products, and builds them with AI tools such as Claude and Codex. Background in art direction, brand and campaigns since 2019.',
  descriptionPt: 'Product designer e web designer no Brasil. Desenha landing pages, sites e produtos digitais, e constrói com ferramentas de IA como Claude e Codex. Vem da direção de arte, marca e campanha, desde 2019.',
  email: 'alo@madebyfelipe.com.br',
  sameAs: [
    'https://www.linkedin.com/in/madebyfelipe/',
    'https://www.behance.net/madebyfelipe',
    'https://www.instagram.com/madebyfelipe.com.br',
    'https://github.com/madebyfelipe',
  ],
  knowsAbout: ['Creative direction', 'Art direction', 'Web design', 'Landing pages', 'Websites', 'Brand identity', 'Key visuals', 'Digital campaigns', 'Product design', 'UI/UX', 'Figma', 'Motion graphics', 'Video editing', 'SaaS dashboards', 'Building with AI tools', 'Claude', 'Codex', 'SEO', 'AEO', 'AI agents'],
  languages: ['en', 'pt-BR'],
}

// dia da última mudança de conteúdo (sitemap e dateModified). Troque quando mudar texto ou caso; data de build engana o Google
export const UPDATED = '2026-12-23'

// título que o Felipe escolheu para o Google e para o link compartilhado
export const HOME_TITLE = `${NAME}, Web & Product Designer, Performance e CRO`
const TAG = 'Web & Product Designer', TAG_PT = TAG

// rotas indexáveis (fora: contact, que só repete os contatos)
const PAGES = {
  '': {
    en: [HOME_TITLE, `${NAME} is a product and web designer in Brazil, working remotely. Landing pages, websites and digital products, designed by him and built with AI.`],
    pt: [HOME_TITLE, `${NAME} é product designer e web designer no Brasil, remoto. Landing pages, sites e produtos digitais, desenhados por ele e construídos com IA.`],
  },
  about: {
    en: [`About ${NAME} — ${TAG}`, 'Product and web designer who comes from art direction. What he does, how he works, the tools he uses and how to reach him.'],
    pt: [`Sobre ${NAME} — ${TAG_PT}`, 'Product designer e web designer que veio da direção de arte. O que faz, como trabalha, o que usa e como falar com ele.'],
  },
  experience: {
    en: [`Experience — ${NAME}, ${TAG}`, `${NAME}'s work history and skills: V4 Company, Know How Experience, Contu Comunicação and freelance art direction since 2019.`],
    pt: [`Experiência — ${NAME}, ${TAG_PT}`, `Histórico e habilidades de ${NAME}: V4 Company, Know How Experience, Contu Comunicação e direção de arte freelancer desde 2019.`],
  },
  video: {
    en: [`Video: ads, reels and motion — ${NAME}`, `Ads, reels, brand films and training videos edited and animated by ${NAME}, for Veladerm, Bar & Bar, iVoei and more.`],
    pt: [`Vídeo: anúncios, reels e motion — ${NAME}`, `Anúncios, reels, institucional e treinamento com edição e motion de ${NAME}, para Veladerm, Bar & Bar, iVoei e outros.`],
  },
  coding: {
    en: [`Products built with AI — ${NAME}`, `Software and AI projects by ${NAME}: Health Score, black berry, black berry Inbox and Designer's Belt.`],
    pt: [`Produtos construídos com IA — ${NAME}`, `Projetos de software e IA de ${NAME}: Health Score, black berry, black berry Inbox e Designer's Belt.`],
  },
  design: {
    en: [`Design: websites, landing pages and brands — ${NAME}`, `Landing pages, websites, brand identities and content by ${NAME} for ${DESIGN.filter((d) => !d.project.product).slice(0, 2).map((d) => d.title).join(', ')}, PrismaPay and more.`],
    pt: [`Design: sites, landing pages e marcas — ${NAME}`, `Landing pages, sites, identidades visuais e conteúdo de ${NAME} para ${DESIGN.filter((d) => !d.project.product).slice(0, 2).map((d) => d.title).join(', ')}, PrismaPay e outros.`],
  },
}

const NOINDEX = { contact: 'Contact' }

const clip = (s, n = 158) => (s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n - 1))}…`)
// junta frases inteiras enquanto couberem (a primeira sempre entra)
const fit = (parts, n = 158) => clip(parts.reduce((acc, x) => (!acc ? x : `${acc} ${x}`.length <= n ? `${acc} ${x}` : acc), ''), n)

// { title, description, path, index, canonical }
export function pageMeta(route, lang = 'en', projectText) {
  const path = route ? `/${route}` : '/'
  const project = DESIGN.find((d) => `design/${d.project.slug}` === route)
  if (project) {
    const p = project.project
    const txt = projectText ? projectText(p, lang) : p
    const kind = lang === 'pt' ? { 'Landing page': 'Landing page', Brand: 'Marca', Content: 'Conteúdo', 'Product and landing page': 'Produto e landing page', 'SaaS product': 'Produto SaaS' }[p.category] ?? p.category : p.category
    return {
      title: `${project.title} — ${kind} ${lang === 'pt' ? 'por' : 'by'} ${NAME}`,
      description: fit([txt.tagline, lang === 'pt' ? `Case de ${NAME}, product designer e web designer.` : `Case study by ${NAME}, product and web designer.`]),
      path, index: true, canonical: path,
    }
  }
  const page = PAGES[route]
  if (page) {
    const [title, description] = page[lang] ?? page.en
    return { title, description: clip(description), path, index: true, canonical: path }
  }
  const label = NOINDEX[route] ?? NAME
  return { title: `${label} — ${NAME}`, description: clip(PAGES[''].en[1]), path, index: false, canonical: path }
}

export const INDEXABLE = [...Object.keys(PAGES), ...DESIGN.map((d) => `design/${d.project.slug}`)]
export const ALL_ROUTES = [...INDEXABLE, ...Object.keys(NOINDEX)]
