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
  jobTitle: ['Landing page designer', 'Digital product designer'],
  jobTitlePt: ['Designer de landing pages', 'Designer de produtos digitais'],
  description: 'Designer of landing pages and digital products who also writes the code, based in Brazil. Seven years across art direction, branding, campaigns and the web.',
  descriptionPt: 'Designer de landing pages e produtos digitais que também escreve o código, no Brasil. Sete anos entre direção de arte, marca, campanha e web.',
  email: 'alo@madebyfelipe.com.br',
  sameAs: [
    'https://www.linkedin.com/in/madebyfelipe/',
    'https://www.behance.net/madebyfelipe',
    'https://www.instagram.com/madebyfelipe.com.br',
    'https://github.com/madebyfelipe',
  ],
  knowsAbout: ['Creative direction', 'Art direction', 'Web design', 'Landing pages', 'Websites', 'Brand identity', 'Key visuals', 'Digital campaigns', 'UI/UX', 'Motion graphics', 'React', 'Next.js', 'Three.js', 'SEO', 'AEO', 'AI agents'],
  languages: ['en', 'pt-BR'],
}

// título que o Felipe escolheu para o Google e para o link compartilhado
export const HOME_TITLE = `${NAME}, Web & Product Designer, Performance e CRO`
const TAG = 'Web & Product Designer', TAG_PT = TAG

// rotas indexáveis (fora: contact, que só repete os contatos)
const PAGES = {
  '': {
    en: [HOME_TITLE, `${NAME} designs landing pages and digital products, and writes the code. Websites and conversion pages, based in Brazil.`],
    pt: [HOME_TITLE, `${NAME} desenha landing pages e produtos digitais, e escreve o código. Sites e páginas de conversão, no Brasil.`],
  },
  about: {
    en: [`About ${NAME} — ${TAG}`, 'Designer of landing pages and digital products who also writes the code. Seven years across art direction, branding, campaigns and the web.'],
    pt: [`Sobre ${NAME} — ${TAG_PT}`, 'Designer de landing pages e produtos digitais que também escreve o código. Sete anos entre direção de arte, marca, campanha e web.'],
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
    en: [`Coding projects — ${NAME}`, `Software and AI projects by ${NAME}: Health Score, black berry, black berry Inbox and Designer's Belt.`],
    pt: [`Projetos de código — ${NAME}`, `Projetos de software e IA de ${NAME}: Health Score, black berry, black berry Inbox e Designer's Belt.`],
  },
  design: {
    en: [`Design: websites, landing pages and brands — ${NAME}`, `Landing pages, websites, brand identities and content by ${NAME} for ${DESIGN.slice(0, 2).map((d) => d.title).join(', ')}, PrismaPay and more.`],
    pt: [`Design: sites, landing pages e marcas — ${NAME}`, `Landing pages, sites, identidades visuais e conteúdo de ${NAME} para ${DESIGN.slice(0, 2).map((d) => d.title).join(', ')}, PrismaPay e outros.`],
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
    const kind = lang === 'pt' ? { 'Landing page': 'Landing page', Brand: 'Marca', Content: 'Conteúdo' }[p.category] ?? p.category : p.category
    return {
      title: `${p.client} — ${kind} ${lang === 'pt' ? 'por' : 'by'} ${NAME}`,
      description: fit([txt.tagline, lang === 'pt' ? `Case de ${NAME}, designer de landing pages e produtos digitais.` : `Case study by ${NAME}, designer of landing pages and digital products.`]),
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
