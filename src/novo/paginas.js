// Páginas curtas: sobre, trajetória, código, contato e o endereço que não existe.
import { ABOUT, EMAIL, PHONE, SOCIAL } from '../data.js'
import { LOGS } from '../logs.js'
import { $$, $, L, T, cai, fim, mount, palavras, pt, still, topo } from './base.js'
import { capas } from './capa.js'
import { arte, barras } from './encarte.js'
import { ligar, work } from './projetos.js'
import { timeline } from './timeline.js'
import { WORK } from './work.js'

const foto = (id, fim = id) => `<div class="capa__art" ${arte(id)}><canvas class="capa__fundo" aria-hidden="true"></canvas>${barras(fim)}</div>`
const imprime = () => capas($$('.title .capa__art[data-arte]'), still)
// a contracapa: o que eu uso, sem repetir ferramenta (tudo já estava em logs.js)
const FAIXAS = [
  ['Design', 'Design', 'Figma, Photoshop, Illustrator, InDesign, pen.dev'],
  ['Código', 'Code', 'Next.js, React, TypeScript, Tailwind, GSAP, Three.js, Postgres, Prisma'],
  ['Sites e automação', 'Sites and automation', 'WordPress, Elementor, n8n'],
  ['Vídeo e motion', 'Video and motion', 'After Effects, Premiere Pro'],
  ['Marca', 'Brand', 'Identidade visual, manual de marca, key visual, campanha', 'Visual identity, brand guidelines, key visuals, campaigns'],
  ['Performance', 'Performance', 'Meta Ads, Google Ads, TikTok Ads, Microsoft Clarity, SEO, AEO'],
  ['IA', 'AI', 'Claude, Codex, Antigravity, DeepSeek, Kimi, Whisper, Hermes, GrokBot'],
  ['Idiomas', 'Languages', 'Português (nativo), inglês (fluente, C2)', 'Portuguese (native), English (fluent, C2)'],
]
const contra = `<section class="contra"><span class="kana" aria-hidden="true"></span><div class="contra__miolo">${cai(T.skills)}<ol>${FAIXAS.map(([p, e, i, ie]) => `<li class="sobe"><strong>${pt ? p : e}</strong><span>${pt ? i : (ie ?? i)}</span></li>`).join('')}</ol><div class="contra__pe">${barras('felipe-silva')}<p class="desk__do"><a href="/experience">${T.xp}</a><a href="/assets/cv/${T.cvFile}.pdf" download>${T.cv}</a></p></div></div></section>`
const cv = `<a href="/assets/cv/${T.cvFile}.pdf" download>${T.cv}</a>`

export const sobre = () => {
  document.title = `${T.about} | Felipe Silva`
  // TODO(Felipe): foto dele com flash direto para a capa; até lá ficam os objetos no tapete
  const [abre, ...blocos] = ABOUT[L]
  mount(`${topo(T.about, `${foto('sobre', 'about')}<h1 class="sr">${T.about}</h1>`, `<div class="desk__me"><p class="desk__hi">${T.sobreHi}</p></div><p class="desk__do"><a href="mailto:${EMAIL}">${T.mail}</a>${cv}</p>`, 'title--foto')}
<main><section class="encarte"><div class="livreto">
  <div class="pag pag--um"><span class="kana" aria-hidden="true"></span><img src="/assets/marca/f.webp" width="1200" height="706" alt="">${palavras(abre, 'p', 'pag__frase')}</div>
  <div class="pag pag--dois">${blocos.map((p, i) => `<article><span class="recorte recorte--${i}" aria-hidden="true"></span><div><h2>${T.blocos[i]}</h2><p>${p}</p></div></article>`).join('')}</div>
</div></section>${contra}</main>${fim}`)
  imprime()
}
export const trajetoria = () => {
  document.title = `${T.xp} | Felipe Silva`
  mount(`${topo(T.xp, `<div class="tempo"><h1 class="sr">${T.xp}</h1><div class="tl"></div></div>`, `<div class="desk__me"><p class="desk__hi">${T.xpText}</p><p class="desk__now so-desk">${T.hint}</p></div><p class="desk__do">${cv}<a href="/about">${T.about}</a></p>`, 'title--tempo')}
${fim}`)
  timeline($('.tl'), L, T, still)
}
export const codigo = () => {
  document.title = `${T.code2} | Felipe Silva`
  const de = (id) => WORK.find((w) => w.id === id), log = (h) => LOGS[L].coding.entries.find((e) => e.head === h), inbox = log('black berry Inbox')
  const cada = [['black-berry', 'black berry'], ['health-score', 'Health Score'], ['designers-belt', 'Designer\'s Belt']].map(([id, h]) => { const e = log(h); return { ...de(id), text: { [L]: e.text[0] }, stack: e.tags.join(', ') } })
  mount(`${topo(T.code2, `${foto('codigo', 'coding')}<h1 class="sr">${T.code2}</h1>`, `<div class="desk__me"><p class="desk__hi">${T.codeText}</p></div><p class="desk__do"><a href="https://github.com/madebyfelipe" target="_blank" rel="noopener">GitHub</a></p>`, 'title--foto')}
<main><section id="produtos">${cada.map(work).join('')}</section>
<section class="fala fala--junto"><h2 class="fala__frase">Black Berry Inbox</h2><div class="fala__txt"><p class="fala__abre">${inbox.meta}</p>${inbox.text.map((p) => `<p>${p}</p>`).join('')}<p>${inbox.tags.join(', ')}</p></div></section></main>${fim}`)
  imprime(); ligar()
}
export const contato = () => {
  document.title = `${T.contact} | Felipe Silva`
  mount(topo(T.contact, `${foto('contato', 'contact')}<h1 class="sr">${T.contact}</h1>`, `<div class="desk__me"><p class="desk__hi">${T.write}</p><p><a class="end__mail" href="mailto:${EMAIL}">${EMAIL}</a></p></div><p class="desk__do desk__do--fim"><a href="${PHONE.href}">${PHONE.label}</a>${SOCIAL.map((s) => `<a href="${s.href}" target="_blank" rel="me noopener">${s.label}</a>`).join('')}${cv}</p>`, 'title--foto'))
  imprime()
}
export const perdida = () => {
  document.title = `${T.lost} | Felipe Silva`
  mount(topo(pt ? 'Erro 404' : 'Error 404', foto('perdida', '404'), `<div class="desk__me"><h1 class="desk__hi">${T.lost}</h1><p class="desk__now">${T.lostText}</p></div><p class="desk__do"><a href="/">${T.back}</a><a href="/design">${T.all}</a></p>`, 'title--foto'))
  imprime()
}
