// Pós-build de SEO/AEO (roda depois do `vite build`, ver package.json).
// Gera, a partir dos mesmos dados do app (nada inventado):
//   dist/<rota>.html   HTML estático por rota: title, description, canonical, Open Graph,
//                      JSON-LD e o conteúdo em texto (EN + PT) para bots que não rodam JS.
//                      O React substitui esse bloco ao montar (createRoot limpa o #root).
//   dist/404.html      página 404 de verdade (noindex)
//   dist/robots.txt, sitemap.xml, llms.txt, llms-full.txt, <rota>.md (markdown por página)
import { createServer } from 'vite'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DIST = join(ROOT, 'dist')

const vite = await createServer({ root: ROOT, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const load = (p) => vite.ssrLoadModule(p)
const data = await load('/src/data.js')
const seo = await load('/src/seo.js')
const { LOGS } = await load('/src/logs.js')
const { translate } = await load('/src/language.jsx')
const { fullProject, fullText } = await load('/src/project-full.js')
await vite.close()

const { ABOUT, SECTIONS, NAME, mediaNote } = data
// data.js traz só o índice leve; aqui entra o case completo
const DESIGN = data.DESIGN.map((d) => ({ ...d, project: fullProject(d.project.slug) }))
const projectText = (p, lang) => fullText(p.slug, lang)
const { SITE_URL, OG_IMAGE, PERSON, pageMeta, INDEXABLE, ALL_ROUTES } = seo
const TODAY = new Date().toISOString().slice(0, 10)
const abs = (p) => (p.startsWith('http') ? p : `${SITE_URL}${p}`)
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const visible = data.visible
const tr = (s) => translate('pt', s)
const section = (id) => SECTIONS.find((s) => s.id === id)
const routeOfProject = (p) => `design/${p.slug}`
const NAV = INDEXABLE.filter((r) => !r.startsWith('design/'))
const LABEL = { '': 'Home', about: 'About', experience: 'Experience', coding: 'Coding', design: 'Design', albums: 'Albums', 'energy-drinks': 'Energy Drinks', radio: 'Radio' }

// ---------- conteúdo por rota, num formato neutro: vira HTML e markdown ----------
// bloco: { h2 } | { h3 } | { p } | { ul: [texto] } | { ol: [texto] } | { links: [[texto, href]] } | { lang, blocks }
function content(route) {
  const B = []
  const project = DESIGN.find((d) => routeOfProject(d.project) === route)?.project
  if (route === '' || route === 'about') {
    B.push({ p: `${PERSON.jobTitle.join(' and ')} focused on web solutions, based in Brazil.` })
    ABOUT.en.forEach((p) => B.push({ p }))
    B.push({ lang: 'pt-BR', blocks: [{ h2: route ? 'Sobre' : 'Sobre o Felipe' }, ...ABOUT.pt.map((p) => ({ p }))] })
    B.push({ h2: 'Contact' }, { links: [[PERSON.email, `mailto:${PERSON.email}`], ...PERSON.sameAs.map((u) => [u.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, ''), u])] })
    B.push({ h2: 'Résumé' }, { links: [['Résumé (EN, PDF)', '/assets/cv/Felipe_Silva_Resume_EN.pdf'], ['Currículo (PT, PDF)', '/assets/cv/Felipe_Silva_Curriculo_PT.pdf']] })
    if (route === '') {
      B.push({ h2: 'Selected work' }, { ul: DESIGN.map((d) => `[${d.title}](/${routeOfProject(d.project)}): ${d.project.category}. ${d.project.tagline}`) })
    }
  } else if (route === 'experience') {
    const ex = LOGS.en.experience
    B.push({ h2: 'Work history' })
    ex.entries.forEach((e) => { B.push({ h3: e.head }, { p: e.meta }); e.text.forEach((p) => B.push({ p })) })
    B.push({ h2: 'Skills' })
    ex.skills.forEach((s) => B.push({ h3: s.name }, { ul: s.items }))
    const pt = LOGS.pt.experience
    B.push({ lang: 'pt-BR', blocks: [{ h2: 'Experiência' }, ...pt.entries.flatMap((e) => [{ h3: e.head }, { p: e.meta }, ...e.text.map((p) => ({ p }))])] })
  } else if (route === 'coding') {
    LOGS.en.coding.entries.forEach((e) => {
      B.push({ h2: e.head }, { p: e.meta })
      e.text.forEach((p) => B.push({ p }))
      if (e.tags?.length) B.push({ p: `Stack: ${e.tags.join(', ')}` })
      if (e.links?.length) B.push({ links: e.links })
    })
  } else if (route === 'design') {
    DESIGN.forEach((d) => B.push({ h2: d.title }, { p: `${d.project.category}. ${d.project.tagline}` }, { links: [[`Case: ${d.title}`, `/${routeOfProject(d.project)}`]] }))
  } else if (project) {
    const pt = projectText(project, 'pt')
    B.push({ p: `${project.category}. ${project.tagline}` })
    if (project.statement) B.push({ p: project.statement })
    if (Array.isArray(project.scope) && project.scope.length) B.push({ h2: 'Scope' }, { ul: project.scope })
    if (project.execution) B.push({ h2: 'Execution' }, { p: project.execution })
    if (project.about) B.push({ h2: 'About the project' }, ...project.about.split(/\n\s*\n/).map((p) => ({ p })))
    if (project.presentationText) B.push({ p: project.presentationText })
    if (project.url) B.push({ links: [[`Live site: ${project.url}`, `https://${project.url}`]] })
    B.push({ p: `Credits: ${PERSON.jobTitle.join(' and ')}: ${NAME}.` })
    if (pt) B.push({ lang: 'pt-BR', blocks: [{ p: pt.tagline }, ...(pt.execution ? [{ p: pt.execution }] : []), ...(pt.about ?? '').split(/\n\s*\n/).filter(Boolean).map((p) => ({ p }))] })
    B.push({ links: [['All design work', '/design']] })
  } else if (route === 'albums' || route === 'energy-drinks') {
    const s = section(route)
    s.chapter.forEach((p) => B.push({ p }))
    const items = s.items.filter(visible)
    B.push({ [route === 'albums' ? 'ul' : 'ol']: items.map((it) => `**${it.title}**${it.subtitle ? ` (${it.subtitle})` : ''}: ${it.note ?? ''}`.trim()) })
    B.push({ lang: 'pt-BR', blocks: [...s.chapter.map((p) => ({ p: tr(p) })), { [route === 'albums' ? 'ul' : 'ol']: items.map((it) => `**${it.title}**: ${mediaNote(it, 'pt') ?? ''}`) }] })
  } else if (route === 'radio') {
    B.push({ p: 'Made by Felipe Radio, on air.' }, { p: pageMeta('radio').description }, { lang: 'pt-BR', blocks: [{ p: pageMeta('radio', 'pt').description }] })
  }
  return B
}

// ---------- render HTML / markdown ----------
const inlineHtml = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
function toHtml(blocks) {
  return blocks.map((b) => {
    if (b.lang) return `<section lang="${b.lang}">${toHtml(b.blocks)}</section>`
    if (b.h2) return `<h2>${esc(b.h2)}</h2>`
    if (b.h3) return `<h3>${esc(b.h3)}</h3>`
    if (b.p) return `<p>${inlineHtml(b.p)}</p>`
    if (b.ul || b.ol) { const t = b.ul ? 'ul' : 'ol'; return `<${t}>${(b.ul ?? b.ol).map((x) => `<li>${inlineHtml(x)}</li>`).join('')}</${t}>` }
    if (b.links) return `<ul>${b.links.map(([t, h]) => `<li><a href="${esc(h)}"${h.startsWith('http') ? ' rel="me noopener"' : ''}>${esc(t)}</a></li>`).join('')}</ul>`
    return ''
  }).join('\n')
}
const mdLink = (h) => (h.startsWith('/') ? abs(h) : h)
function toMd(blocks) {
  return blocks.map((b) => {
    if (b.lang) return `---\n\n_(${b.lang})_\n\n${toMd(b.blocks)}`
    if (b.h2) return `## ${b.h2}`
    if (b.h3) return `### ${b.h3}`
    if (b.p) return b.p.replace(/\]\((\/[^)]*)\)/g, (_, h) => `](${abs(h)})`)
    if (b.ul) return b.ul.map((x) => `- ${x.replace(/\]\((\/[^)]*)\)/g, (_, h) => `](${abs(h)})`)}`).join('\n')
    if (b.ol) return b.ol.map((x, i) => `${i + 1}. ${x}`).join('\n')
    if (b.links) return b.links.map(([t, h]) => `- [${t}](${mdLink(h)})`).join('\n')
    return ''
  }).filter(Boolean).join('\n\n')
}

// ---------- JSON-LD ----------
const PERSON_ID = `${SITE_URL}/#person`
const SITE_ID = `${SITE_URL}/#website`
const personLd = {
  '@type': 'Person', '@id': PERSON_ID, name: NAME, alternateName: PERSON.alternateName,
  jobTitle: PERSON.jobTitle, description: PERSON.description, url: `${SITE_URL}/`,
  image: abs(OG_IMAGE), email: `mailto:${PERSON.email}`, sameAs: PERSON.sameAs,
  knowsAbout: PERSON.knowsAbout, knowsLanguage: ['English', 'Portuguese'],
  address: { '@type': 'PostalAddress', addressCountry: 'BR' }, nationality: { '@type': 'Country', name: 'Brazil' },
  hasOccupation: PERSON.jobTitle.map((name) => ({ '@type': 'Occupation', name, occupationLocation: { '@type': 'Country', name: 'Brazil' } })),
  alumniOf: { '@type': 'EducationalOrganization', name: 'ETEC Fernando Prestes' },
}
const websiteLd = { '@type': 'WebSite', '@id': SITE_ID, url: `${SITE_URL}/`, name: NAME, alternateName: PERSON.alternateName, description: PERSON.description, inLanguage: ['en', 'pt-BR'], publisher: { '@id': PERSON_ID }, author: { '@id': PERSON_ID } }

function jsonLd(route, meta) {
  const url = abs(meta.canonical)
  const project = DESIGN.find((d) => routeOfProject(d.project) === route)?.project
  const type = route === '' || route === 'about' || route === 'experience' ? 'ProfilePage' : route === 'design' || route === 'coding' || route === 'albums' || route === 'energy-drinks' ? 'CollectionPage' : 'WebPage'
  const page = { '@type': type, '@id': `${url}#webpage`, url, name: meta.title, description: meta.description, isPartOf: { '@id': SITE_ID }, inLanguage: 'en', primaryImageOfPage: abs(project?.image ?? OG_IMAGE), dateModified: TODAY }
  if (type === 'ProfilePage') page.mainEntity = { '@id': PERSON_ID }; else page.author = { '@id': PERSON_ID }
  const crumbs = [{ name: NAME, url: `${SITE_URL}/` }]
  if (route.startsWith('design/')) crumbs.push({ name: 'Design', url: abs('/design') })
  if (route) crumbs.push({ name: project?.client ?? LABEL[route] ?? route, url })
  const graph = [personLd, websiteLd, page, { '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`, itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })) }]
  page.breadcrumb = { '@id': `${url}#breadcrumb` }

  if (project) {
    graph.push({
      '@type': 'CreativeWork', '@id': `${url}#work`, name: project.client, headline: project.tagline, description: project.about?.split(/\n/)[0] ?? project.tagline,
      genre: project.category, url, image: [project.image, ...(project.gallery ?? []).map((g) => g.src)].filter(Boolean).map(abs),
      creator: { '@id': PERSON_ID }, author: { '@id': PERSON_ID }, inLanguage: 'pt-BR',
      about: { '@type': 'Organization', name: project.client, ...(project.url ? { url: `https://${project.url}` } : {}) },
      ...(project.url ? { sameAs: `https://${project.url}` } : {}),
    })
    page.mainEntity = { '@id': `${url}#work` }
  } else if (route === 'design') {
    page.mainEntity = { '@type': 'ItemList', itemListElement: DESIGN.map((d, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/${routeOfProject(d.project)}`), name: d.title })) }
  } else if (route === 'coding') {
    page.mainEntity = { '@type': 'ItemList', itemListElement: LOGS.en.coding.entries.map((e, i) => ({
      '@type': 'ListItem', position: i + 1,
      item: { '@type': 'SoftwareSourceCode', name: e.head, description: e.meta, author: { '@id': PERSON_ID }, ...(e.tags?.length ? { programmingLanguage: e.tags } : {}), ...(e.links?.find(([t]) => t === 'GitHub') ? { codeRepository: e.links.find(([t]) => t === 'GitHub')[1] } : {}) },
    })) }
  } else if (route === 'albums') {
    page.mainEntity = { '@type': 'ItemList', itemListElement: section('albums').items.filter(visible).map((it, i) => ({
      '@type': 'ListItem', position: i + 1,
      item: { '@type': 'MusicAlbum', name: it.title, byArtist: { '@type': 'MusicGroup', name: it.artist }, image: abs(it.fallbackImage ?? it.image), review: { '@type': 'Review', author: { '@id': PERSON_ID }, reviewBody: it.note } },
    })) }
  } else if (route === 'energy-drinks') {
    page.mainEntity = { '@type': 'ItemList', itemListOrder: 'https://schema.org/ItemListOrderAscending', itemListElement: section('energy-drinks').items.filter(visible).map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.title, description: it.note })) }
  } else if (route === 'radio') {
    graph.push({ '@type': 'RadioStation', name: 'Made by Felipe Radio', url, founder: { '@id': PERSON_ID } })
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })
}

// ---------- head ----------
function head(route, meta) {
  const url = abs(meta.canonical)
  const project = DESIGN.find((d) => routeOfProject(d.project) === route)?.project
  const image = abs(project?.image ?? OG_IMAGE)
  const md = route ? `/${route}.md` : '/index.md'
  return [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    `<meta name="robots" content="${meta.index ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1' : 'noindex, follow'}" />`,
    `<meta name="author" content="${NAME}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<link rel="alternate" type="text/markdown" href="${md}" title="${esc(meta.title)} (markdown)" />`,
    `<link rel="alternate" type="text/plain" href="/llms.txt" title="llms.txt" />`,
    `<link rel="sitemap" type="application/xml" href="/sitemap.xml" />`,
    `<link rel="me" href="mailto:${PERSON.email}" />`,
    ...PERSON.sameAs.map((u) => `<link rel="me" href="${u}" />`),
    `<link rel="icon" href="/favicon.ico" sizes="any" />`,
    `<link rel="icon" href="/favicon-48.png" type="image/png" sizes="48x48" />`,
    `<link rel="apple-touch-icon" href="/apple-touch-icon.png" />`,
    `<link rel="manifest" href="/site.webmanifest" />`,
    `<meta property="og:type" content="${project ? 'article' : route === '' || route === 'about' ? 'profile' : 'website'}" />`,
    `<meta property="og:site_name" content="${NAME}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    ...(project ? [] : ['<meta property="og:image:width" content="1200" />', '<meta property="og:image:height" content="630" />']),
    `<meta property="og:image:alt" content="${esc(project ? `${project.client}: ${project.tagline}` : `${NAME}, ${PERSON.jobTitle.join(' & ')}`)}" />`,
    '<meta property="og:locale" content="en_US" />',
    '<meta property="og:locale:alternate" content="pt_BR" />',
    ...(route === '' || route === 'about' ? ['<meta property="profile:first_name" content="Felipe" />', '<meta property="profile:last_name" content="Silva" />'] : []),
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${esc(meta.title)}" />`,
    `<meta name="twitter:description" content="${esc(meta.description)}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    `<script type="application/ld+json">${jsonLd(route, meta).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ')
}

// ---------- página ----------
const template = readFileSync(join(DIST, 'index.html'), 'utf8')
if (!template.includes('<title>Felipe</title>') || !template.includes('<div id="root"></div>')) throw new Error('seo-build: index.html mudou; ajuste os marcadores <title> e #root')

function staticBody(route, meta) {
  const project = DESIGN.find((d) => routeOfProject(d.project) === route)?.project
  const h1 = route === '' ? `${NAME}, ${PERSON.jobTitle.join(' & ')}` : project ? project.client : (meta.title.split(' — ')[0])
  const nav = NAV.map((r) => `<a href="/${r}">${esc(LABEL[r])}</a>`).join(' · ')
  return `<div class="seo-static">
<header><p><a href="/">${NAME}</a>, ${PERSON.jobTitle.join(' & ')} for the web</p><nav aria-label="Site">${nav} · <a href="/llms.txt">llms.txt</a></nav></header>
<main><h1>${esc(h1)}</h1>
${toHtml(content(route))}
</main>
<footer><p>${NAME} · ${esc(PERSON.description)} · <a href="mailto:${PERSON.email}">${PERSON.email}</a></p></footer>
</div>`
}

function page(route) {
  const meta = pageMeta(route, 'en', projectText)
  return template
    .replace('<title>Felipe</title>', head(route, meta))
    .replace('<div id="root"></div>', `<div id="root">${staticBody(route, meta)}</div>`)
}

const write = (rel, body) => { const f = join(DIST, rel); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, body) }

for (const route of ALL_ROUTES) write(route ? `${route}.html` : 'index.html', page(route))
write('404.html', template.replace('<title>Felipe</title>', `<title>Page not found — ${NAME}</title>\n    <meta name="robots" content="noindex, follow" />`)
  .replace('<div id="root"></div>', `<div id="root"><div class="seo-static"><h1>Page not found</h1><p><a href="/">${NAME}, ${PERSON.jobTitle.join(' & ')}</a></p></div></div>`))

// ---------- markdown por página ----------
const mdPage = (route) => {
  const meta = pageMeta(route, 'en', projectText)
  return `# ${meta.title}\n\n> ${meta.description}\n\nURL: ${abs(meta.canonical)}\n\n${toMd(content(route))}\n`
}
for (const route of INDEXABLE) write(route ? `${route}.md` : 'index.md', mdPage(route))

// ---------- sitemap ----------
const imgs = (route) => {
  const p = DESIGN.find((d) => routeOfProject(d.project) === route)?.project
  if (p) return [p.image, ...(p.gallery ?? []).map((g) => g.src)].filter(Boolean)
  if (route === '' || route === 'about') return [OG_IMAGE]
  if (route === 'design') return DESIGN.map((d) => d.image)
  return []
}
const priority = (r) => (r === '' ? '1.0' : ['about', 'design', 'experience'].includes(r) ? '0.9' : r.startsWith('design/') ? '0.8' : '0.6')
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${INDEXABLE.map((r) => `  <url>
    <loc>${abs(r ? `/${r}` : '/')}</loc>
    <lastmod>${TODAY}</lastmod>
    <priority>${priority(r)}</priority>
${imgs(r).map((src) => `    <image:image><image:loc>${esc(abs(src))}</image:loc></image:image>`).join('\n')}
  </url>`).join('\n')}
</urlset>
`)

// ---------- robots.txt ----------
// Content-Signal (contentsignals.org): busca, respostas de IA e treino liberados (pedido do Felipe, 13/12/2026).
const BOTS = ['Googlebot', 'Google-Extended', 'Bingbot', 'Applebot', 'Applebot-Extended', 'DuckDuckBot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'anthropic-ai', 'PerplexityBot', 'Perplexity-User', 'Amazonbot', 'meta-externalagent', 'FacebookBot', 'CCBot', 'cohere-ai', 'MistralAI-User', 'YouBot', 'Bytespider', 'LinkedInBot', 'Twitterbot']
write('robots.txt', `# robots.txt — ${SITE_URL.replace(/^https?:\/\//, '')}
# ${NAME}, ${PERSON.jobTitle.join(' & ')} for the web.
# For agents and LLMs: /llms.txt (summary) · /llms-full.txt (everything) · every page also as markdown at <page>.md

User-agent: *
Allow: /
Content-Signal: search=yes, ai-input=yes, ai-train=yes

# Search engines and AI crawlers: explicitly welcome
${BOTS.map((b) => `User-agent: ${b}`).join('\n')}
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`)

// ---------- llms.txt / llms-full.txt ----------
const aboutShort = ABOUT.en[0]
const faq = [
  [`Who is ${NAME}?`, `${NAME} (Made by Felipe) is a creative director and art director focused on web solutions, based in Brazil. ${aboutShort.split('. ').slice(1).join('. ')}`],
  [`What does ${NAME} do?`, `Creative direction and art direction for the web: websites, high-converting landing pages, brand identities, key visuals, digital campaigns and motion. Also builds software and AI agents (React, Next.js, Claude).`],
  [`Which clients and projects has ${NAME} worked on?`, DESIGN.map((d) => `${d.title} (${d.project.category})`).join(', ') + '.'],
  [`Where is ${NAME} based, and in which languages?`, 'Brazil. English (fluent, C2) and Portuguese (native).'],
  [`How do I contact or hire ${NAME}?`, `Email ${PERSON.email}, or LinkedIn ${PERSON.sameAs[0]}.`],
]
const llmsLinks = INDEXABLE.map((r) => {
  const m = pageMeta(r, 'en', projectText)
  return `- [${m.title}](${abs(r ? `/${r}.md` : '/index.md')}): ${m.description}`
})
write('llms.txt', `# ${NAME}

> ${PERSON.description} Also known as "Made by Felipe". Bilingual site (English / Portuguese).

- Role: ${PERSON.jobTitle.join(' & ')} (focused on web solutions) / diretor criativo e diretor de arte (foco em soluções web)
- Location: Brazil
- Contact: ${PERSON.email}
- Profiles: ${PERSON.sameAs.join(' · ')}
- Résumé: ${abs('/assets/cv/Felipe_Silva_Resume_EN.pdf')} · Currículo: ${abs('/assets/cv/Felipe_Silva_Curriculo_PT.pdf')}
- Full content in one file: ${abs('/llms-full.txt')}

## Pages

${llmsLinks.filter((l) => !l.includes('/design/')).join('\n')}

## Design work (case studies)

${llmsLinks.filter((l) => l.includes('/design/')).join('\n')}

## Quick answers

${faq.map(([q, a]) => `### ${q}\n\n${a}`).join('\n\n')}
`)
write('llms-full.txt', `# ${NAME} — full site content\n\n> ${PERSON.description}\n\nContact: ${PERSON.email} · ${PERSON.sameAs.join(' · ')}\n\n${INDEXABLE.map((r) => mdPage(r).replace(/^# /, '## ').replace(/\n## /g, '\n### ').replace(/\n### (?!.*\n)/g, '\n#### ')).join('\n\n---\n\n')}\n`)

console.log(`seo-build: ${ALL_ROUTES.length} páginas, ${INDEXABLE.length} no sitemap, robots, llms.txt, llms-full.txt, markdown`)
