// Case completo (galeria, textos longos, site): carregado só pela página de projeto e pelo build de SEO.
import en from './design.json'
import pt from './design.pt.json'

const BY_SLUG = Object.fromEntries(en.map((p) => [p.slug, p]))
export const fullProject = (slug) => BY_SLUG[slug]
export const fullText = (slug, lang) => (lang === 'pt' ? pt[slug] : BY_SLUG[slug])
