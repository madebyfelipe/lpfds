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
const usa = `<section class="uso">${cai(T.skills)}<dl>${LOGS[L].experience.skills.map((s) => `<div class="sobe"><dt>${s.name}</dt><dd>${s.items.join(', ')}</dd></div>`).join('')}</dl></section>`
const cv = `<a href="/assets/cv/${T.cvFile}.pdf" download>${T.cv}</a>`

export const sobre = () => {
  document.title = `${T.about} | Felipe Silva`
  const [abre, ...resto] = ABOUT[L]
  mount(`${topo(T.about, `${foto('sobre', 'about')}<h1 class="sr">${T.about}</h1>`, `<div class="desk__me"><p class="desk__hi">${T.hi}</p></div><p class="desk__do"><a href="mailto:${EMAIL}">${T.mail}</a>${cv}<a href="/experience">${T.xp}</a></p>`, 'title--foto')}
<main><section class="fala">${palavras(abre, 'p', 'fala__frase')}<div class="fala__txt">${resto.map((p) => `<p>${p}</p>`).join('')}</div></section>${usa}</main>${fim}`)
  imprime()
}
export const trajetoria = () => {
  document.title = `${T.xp} | Felipe Silva`
  mount(`${topo(T.xp, `<div class="tempo"><h1 class="sr">${T.xp}</h1><div class="tl"></div></div>`, `<div class="desk__me"><p class="desk__hi">${T.xpText}</p><p class="desk__now">${T.hint}</p></div><p class="desk__do">${cv}<a href="/about">${T.about}</a></p>`, 'title--tempo')}
<main>${usa}</main>${fim}`)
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
