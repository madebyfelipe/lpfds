// Acrescenta a src/design.json e src/design.pt.json os campos do case completo do site antigo (lpfds):
// displayName, hero, aboutImage, aboutImageFit, presentation e website. Nada é inventado:
// campo ausente no lpfds fica ausente aqui e a seção correspondente não aparece.
// Rodar: node scripts/case-data.mjs <pasta-lpfds>   (depois: python scripts/case-images.py <pasta-lpfds>)
// As imagens que já existem em `gallery` (mesma ordem de scripts/design-data.mjs) são reaproveitadas;
// só as capturas full-page do site e as pranchas viram arquivos novos (ver case-images.py).
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const root = process.argv[2]
const { projects } = await import(pathToFileURL(`${root}/lib/portfolio.ts`))
const { textosEn } = await import(pathToFileURL(`${root}/lib/portfolio-texto.ts`))
const design = JSON.parse(readFileSync('src/design.json', 'utf8'))
const pt = JSON.parse(readFileSync('src/design.pt.json', 'utf8'))
const jobs = []
const CASE_KEYS = ['displayName', 'hero', 'aboutImage', 'aboutImageFit', 'presentation', 'website']

for (const d of design) {
  const p = projects.find((x) => x.slug === d.slug)
  if (!p) throw new Error(`sem projeto antigo: ${d.slug}`)
  const en = textosEn[p.slug]
  const pres = p.presentation
  // mesma lista e ordem de scripts/design-data.mjs: índice i da lista antiga = d.gallery[i]
  const imgs = [...new Set([
    p.images.hero ?? p.images.cover, p.aboutImage, p.images.detail, ...(p.images.series ?? []),
    ...(pres?.src ? [pres.src] : pres?.images ?? []), ...(p.gallery ?? []), ...(p.website?.pages.map((x) => x.src) ?? []),
  ].filter(Boolean))]
  if (imgs.length !== d.gallery.length) throw new Error(`galeria diferente: ${d.slug}`)
  const current = (src) => d.gallery[imgs.indexOf(src)].src
  for (const key of CASE_KEYS) delete d[key]
  for (const key of ['displayName', 'website']) delete pt[d.slug][key]

  d.displayName = p.displayName
  pt[d.slug].displayName = p.displayName
  if (p.images.hero) d.hero = current(p.images.hero)
  if (p.aboutImage) d.aboutImage = current(p.aboutImage)
  if (p.aboutImageFit) d.aboutImageFit = p.aboutImageFit
  // peças da faixa "Galeria" do case antigo (gallery ?? [detail, ...series]): o grid da Apresentação usa quando não lista as suas
  const pieces = p.gallery ?? (p.images.detail && p.images.series ? [p.images.detail, ...p.images.series] : [])
  if (pres?.src) {
    const out = `/assets/design/${d.slug}/board.webp`
    jobs.push({ from: pres.src, to: out })
    d.presentation = { src: out }
  } else if (pres) {
    d.presentation = { layout: pres.layout, images: (pres.images ?? pieces).map(current) }
  }
  if (p.website) {
    d.website = {
      url: p.website.url, intro: en.website.intro,
      pages: p.website.pages.map((page, i) => {
        const out = `/assets/design/${d.slug}/site-${String(i + 1).padStart(2, '0')}.webp`
        jobs.push({ from: page.src, to: out })
        return { label: en.website.pages[i].label, path: page.path, description: en.website.pages[i].description, src: out }
      }),
    }
    pt[d.slug].website = {
      intro: p.website.intro,
      pages: p.website.pages.map(({ label, description }) => ({ label, description })),
    }
  }
}
writeFileSync('src/design.json', JSON.stringify(design, null, 1))
writeFileSync('src/design.pt.json', JSON.stringify(pt, null, 2) + '\n')
writeFileSync('scripts/case-images.json', JSON.stringify(jobs, null, 1) + '\n')
console.log(design.length, 'projetos,', jobs.length, 'imagens novas para scripts/case-images.py')
