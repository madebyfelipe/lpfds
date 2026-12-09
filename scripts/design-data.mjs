// Gera src/design.json + lista de imagens a partir do portfólio do Felipe (lpfds).
// Rodar: node scripts/design-data.mjs <pasta-lpfds>   (depois: python scripts/design-images.py <pasta-lpfds>)
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const root = process.argv[2]
const { projects } = await import(pathToFileURL(`${root}/lib/portfolio.ts`))
const { textosEn, categoriaEn } = await import(pathToFileURL(`${root}/lib/portfolio-texto.ts`))
const portuguese = ({ category, tagline, statement, scope, execution, about, presentation }) => ({
  category, tagline, statement, scope, execution,
  about: about ?? null, presentationText: presentation?.text ?? null,
})
if (process.argv.includes('--pt-only')) {
  writeFileSync('src/design.pt.json', JSON.stringify(Object.fromEntries(projects.map((p) => [p.slug, portuguese(p)])), null, 2) + '\n')
  process.exit(0)
}
const out = projects.map((p) => {
  const en = textosEn[p.slug]
  if (!en) throw new Error(`sem texto em inglês: ${p.slug}`)
  const pres = p.presentation
  const imgs = [
    p.images.hero ?? p.images.cover, p.aboutImage, p.images.detail, ...(p.images.series ?? []),
    ...(pres?.src ? [pres.src] : pres?.images ?? []), ...(p.gallery ?? []), ...(p.website?.pages.map((x) => x.src) ?? []),
  ].filter(Boolean)
  return {
    slug: p.slug, client: p.client, category: categoriaEn[p.category] ?? p.category,
    tagline: en.tagline, statement: en.statement, scope: en.scope, execution: en.execution,
    about: en.about ?? null, presentationText: en.presentationText ?? null, url: p.website?.url ?? null,
    src: p.images.thumb ?? p.images.cover, gallery: [...new Set(imgs)],
  }
})
writeFileSync('src/design.json', JSON.stringify(out, null, 1))
writeFileSync('src/design.pt.json', JSON.stringify(Object.fromEntries(projects.map((p) => [p.slug, portuguese(p)])), null, 2) + '\n')
console.log(out.length, 'projetos,', out.reduce((a, p) => a + p.gallery.length, 0), 'imagens')
