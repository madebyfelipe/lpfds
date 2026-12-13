// SEO/AEO: fonte única de títulos, descrições e dados da pessoa.
// Usado pelo app (document.title/meta na navegação) e por scripts/seo-build.mjs
// (HTML estático por rota, sitemap, robots, llms.txt). Nada inventado: tudo sai do
// about.md, do currículo (experience.md) e dos perfis públicos do Felipe.
import { DESIGN, NAME } from './data'

export const SITE_URL = 'https://www.madebyfelipe.com.br'
export const OG_IMAGE = '/og.png'

export const PERSON = {
  name: NAME,
  alternateName: 'Made by Felipe',
  jobTitle: ['Creative Director', 'Art Director'],
  jobTitlePt: ['Diretor criativo', 'Diretor de arte'],
  description: 'Creative director and art director focused on web solutions, based in Brazil. Seven years across design, branding, digital experiences and marketing.',
  descriptionPt: 'Diretor criativo e diretor de arte com foco em soluções web, no Brasil. Sete anos entre design, branding, experiências digitais e marketing.',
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

const TAG = 'Creative Director & Art Director'
const TAG_PT = 'Diretor criativo e diretor de arte'

// rotas indexáveis (fora: games/favorites ainda vazias, contact sem conteúdo, design-view duplica /design)
const PAGES = {
  '': {
    en: [`${NAME} — ${TAG} for the web`, `${NAME} is a creative director and art director focused on web solutions, based in Brazil. Websites, landing pages, brands and campaigns.`],
    pt: [`${NAME} — ${TAG_PT} para a web`, `${NAME} é diretor criativo e diretor de arte com foco em soluções web, no Brasil. Sites, landing pages, marcas e campanhas.`],
  },
  about: {
    en: [`About ${NAME} — ${TAG}`, 'Creative director and art director focused on web solutions. Seven years across design, branding, digital experiences and marketing.'],
    pt: [`Sobre ${NAME} — ${TAG_PT}`, 'Diretor criativo e diretor de arte com foco em soluções web. Sete anos entre design, branding, experiências digitais e marketing.'],
  },
  experience: {
    en: [`Experience — ${NAME}, ${TAG}`, `${NAME}'s work history and skills: V4 Company, Know How Experience, Contu Comunicação and freelance art direction since 2019.`],
    pt: [`Experiência — ${NAME}, ${TAG_PT}`, `Histórico e habilidades de ${NAME}: V4 Company, Know How Experience, Contu Comunicação e direção de arte freelancer desde 2019.`],
  },
  coding: {
    en: [`Coding projects — ${NAME}`, `Software and AI projects by ${NAME}: Harness, Health Score, black berry, black berry Inbox and the Designer's Belt website.`],
    pt: [`Projetos de código — ${NAME}`, `Projetos de software e IA de ${NAME}: Harness, Health Score, black berry, black berry Inbox e o site do Designer's Belt.`],
  },
  design: {
    en: [`Design: websites, landing pages and brands — ${NAME}`, `Landing pages, websites, brand identities and content by ${NAME} for ${DESIGN.slice(0, 2).map((d) => d.title).join(', ')}, PrismaPay and more.`],
    pt: [`Design: sites, landing pages e marcas — ${NAME}`, `Landing pages, sites, identidades visuais e conteúdo de ${NAME} para ${DESIGN.slice(0, 2).map((d) => d.title).join(', ')}, PrismaPay e outros.`],
  },
  albums: {
    en: [`Albums I've been listening to — ${NAME}`, `The albums ${NAME} has on repeat, from Metallica and Nirvana to Eminem and 2Pac, with a short note on each.`],
    pt: [`Álbuns que ando ouvindo — ${NAME}`, `Os álbuns que ${NAME} anda ouvindo, de Metallica e Nirvana a Eminem e 2Pac, com uma nota curta sobre cada um.`],
  },
  'energy-drinks': {
    en: [`Monster energy drink ranking — ${NAME}`, `Ranking of the Monster energy drinks ${NAME} has tried, from best to worst, with a short tasting note on each flavor.`],
    pt: [`Ranking de energéticos Monster — ${NAME}`, `Ranking dos energéticos Monster que ${NAME} já provou, do melhor ao pior, com uma nota curta sobre cada sabor.`],
  },
  radio: {
    en: [`Made by Felipe Radio — live stream`, 'One live stream, the same for everyone: whoever tunes in hears the same track at the same moment. Like the track that is playing and leave a note on the wall.'],
    pt: ['Rádio Made by Felipe — ao vivo', 'Transmissão ao vivo, igual para todo mundo: quem sintoniza ouve a mesma faixa no mesmo instante. Curta a faixa e deixe um recado no mural.'],
  },
}

const NOINDEX = { games: 'Games & Culture', favorites: 'Favorites', contact: 'Contact', 'design-view': 'Design' }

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
      description: fit([txt.tagline, lang === 'pt' ? `Case de ${NAME}, diretor criativo e diretor de arte.` : `Case study by ${NAME}, creative director and art director.`]),
      path, index: true, canonical: path,
    }
  }
  const page = PAGES[route]
  if (page) {
    const [title, description] = page[lang] ?? page.en
    return { title, description: clip(description), path, index: true, canonical: path }
  }
  const label = NOINDEX[route] ?? NAME
  return { title: `${label} — ${NAME}`, description: clip(PAGES[''].en[1]), path, index: false, canonical: route === 'design-view' ? '/design' : path }
}

export const INDEXABLE = [...Object.keys(PAGES), ...DESIGN.map((d) => `design/${d.project.slug}`)]
export const ALL_ROUTES = [...INDEXABLE, ...Object.keys(NOINDEX)]
