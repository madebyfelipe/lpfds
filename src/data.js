// Conteúdo do site. Regra: nada inventado. O que falta fica com `todo` e NUNCA aparece na tela
// (filtrado por `visible`). Fontes: about.md e o GitHub
// público do Felipe (github.com/madebyfelipe: perfil e READMEs dos repositórios).
import aboutMd from '../about.md?raw'
import aboutPtMd from '../about.pt.md?raw'
// índice leve (card, rota, SEO); o case completo fica em project-full.js, só no chunk da página de projeto
import { designIndex as designJson, designIndexPt as designPt } from 'virtual:design-index'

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

// ---------- Media (viewer + strip + anel da home) ----------
// Projetos de design: portfólio do Felipe (repo madebyfelipe/lpfds), gerado por scripts/design-data.mjs
const design = designJson.map((p) => ({
  id: `design-${p.slug}`,
  section: 'design',
  kind: 'image',
  image: p.image,
  aspect: p.w / p.h,
  title: p.title ?? p.client,
  subtitle: p.category,
  note: `${p.tagline} ${p.execution}`.trim(), // frase curta + Execução do case (texto do site antigo)
  project: p, // página própria em /design/<slug>
}))
export const DESIGN = design

export const projectText = (project, lang) => lang === 'pt' ? designPt[project.slug] : project
