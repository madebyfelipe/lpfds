// O que toda página divide: idioma, faixa branca com o nome em pé, menu, estante, fechamento e as entradas na rolagem.
import { designIndex, designIndexPt } from 'virtual:design-index'
import { CORES } from './cores.js'
import { stream } from './draw.js'
import { start } from './scene.js'
import { WORK } from './work.js'
import './novo.css'

const asked = new URLSearchParams(location.search).get('lang')
if (asked) try { localStorage.setItem('language', asked) } catch { /* sem armazenamento, vale só nesta página */ }
const saved = (() => { try { return localStorage.getItem('language') } catch { return null } })()
export const pt = !/^en/i.test(asked ?? saved ?? navigator.language), L = pt ? 'pt' : 'en'
document.documentElement.lang = pt ? 'pt-BR' : 'en'
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches
export const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)]
export const T = pt ? {
  nav: [['Produtos', '/#produtos'], ['Projetos', '/design'], ['Trajetória', '/experience'], ['Sobre', '/about'], ['Contato', '/contact']],
  hi: 'Sou o Felipe, designer de landing pages e produtos digitais que também escreve o próprio código.',
  now: 'Hoje faço sites e páginas de conversão na V4 Company, depois de anos em criativo de performance, marca e campanha.',
  cv: 'Baixar currículo', mail: 'Me escreve', saves: 'Projetos', open: 'Ver', cvFile: 'Felipe_Silva_Curriculo_PT', other: ['English', 'EN', 'en'],
  disc: ['Web design', 'Performance', 'CRO'],
  code: 'Ver no GitHub', site: 'Abrir o site', pages: 'Landing pages', pagesText: 'Páginas feitas para clientes, do layout à publicação.', brand: 'Marca e campanha', brandText: 'De onde eu vim: sete anos de direção de arte.',
  xp: 'Trajetória', now2: 'hoje', hint: 'Arraste para andar no tempo e clique num trabalho para ler.', stop: 'Pausar', play: 'Continuar', kase: 'Ver o projeto inteiro', end: 'Vamos fazer alguma coisa juntos?', all: 'Tudo que já fiz', about: 'Sobre mim',
  design: 'Projetos', code2: 'Código', xpText: 'Onde trabalhei e o que uso no dia a dia.', skills: 'O que eu uso', live: 'O site inteiro', liveText: 'Role dentro da janela.', visit: 'Abrir o site no ar', scope: 'O que eu fiz', gallery: 'Peças', next: 'Próximo projeto', board: 'A apresentação', close: 'Fechar', prev: 'Anterior', nextImg: 'Próxima', image: 'Imagem', home: 'Início', contact: 'Contato', write: 'Para falar de vaga ou projeto, o caminho mais curto é o e-mail.', lost: 'Erro de leitura', lostText: 'Procurei no disco inteiro e esta página não apareceu, talvez o endereço tenha mudado.', back: 'Voltar ao início', codeText: 'Produtos que desenhei e programei.', case: 'Ver as telas',
} : {
  nav: [['Products', '/#produtos'], ['Projects', '/design'], ['Timeline', '/experience'], ['About', '/about'], ['Contact', '/contact']],
  hi: "I'm Felipe, a designer of landing pages and digital products who also writes the code.",
  now: 'Today I make websites and conversion pages at V4 Company, after years in performance creative, brand and campaigns.',
  cv: 'Download résumé', mail: 'Write to me', saves: 'Projects', open: 'View', cvFile: 'Felipe_Silva_Resume_EN', other: ['Português', 'PT', 'pt'],
  disc: ['Web design', 'Performance', 'CRO'],
  code: 'See it on GitHub', site: 'Open the site', pages: 'Landing pages', pagesText: 'Pages made for clients, from layout to launch.', brand: 'Brand and campaign', brandText: 'Where I come from: seven years of art direction.',
  xp: 'Timeline', now2: 'now', hint: 'Drag to move through time and click a job to read about it.', stop: 'Pause', play: 'Resume', kase: 'See the full project', end: 'Shall we make something together?', all: 'Everything I have made', about: 'About me',
  design: 'Projects', code2: 'Code', xpText: 'Where I have worked and what I use every day.', skills: 'What I use', live: 'The whole site', liveText: 'Scroll inside the window.', visit: 'Open the live site', scope: 'What I did', gallery: 'Pieces', next: 'Next project', board: 'The presentation', close: 'Close', prev: 'Previous', nextImg: 'Next', image: 'Image', home: 'Home', contact: 'Contact', write: 'For a role or a project, e-mail is the quickest way to reach me.', lost: 'Read error', lostText: 'I went through the whole disc and could not find this page, so the address may have changed.', back: 'Back to the start', codeText: 'Products I designed and coded.', case: 'See the screens',
}
export const N = '/assets/novo/'
export const design = designIndex.map((d) => ({ ...d, ...(pt ? designIndexPt[d.slug] : {}), page: d.category === 'Landing page' }))
export const small = (d, w) => d.image.replace(/\.jpg$/, `-${Math.min(w, d.w)}.webp`) // capa menor que o pedido: vai a maior que existe
export const nome = (w) => (pt ? w.name : (w.en ?? w.name))
export const rest = design.filter((d) => !['lotus', 'sdr-de-ia'].includes(d.slug)), lotus = design.find((d) => d.slug === 'lotus')
export const cai = (t) => { let i = 0; return `<h2 class="cai" aria-label="${t}">${t.split(' ').map((w) => `<i aria-hidden="true">${[...w].map((c) => `<b style="--i:${i++}">${c}</b>`).join('')}</i>`).join(' ')}</h2>` }
// ordem da estante: primeiro os produtos, depois as páginas, por fim marca e campanha
export const items = [
  ...WORK.map((w) => ({ name: nome(w), kind: w.kind[L], href: `/#${w.id}`, disc: `${N}capa-${w.capa}.webp` })),
  { name: 'Lotus', kind: pt ? 'Marca' : 'Brand', href: '/#lotus', disc: `${N}capa-lotus.webp` },
  ...rest.toSorted((a, b) => b.page - a.page).map((d) => ({ name: d.client, kind: d.category, href: `/design/${d.slug}`, disc: small(d, 256) })),
]
export const cor = (slug) => { const [floor, ink] = CORES[slug] ?? ['#d6d6da', '#17171c']; return `--floor:${floor};--ink:${ink}` }
// ---------- moldura ----------
const here = location.pathname.replace(/\/$/, '')
const other = () => { const u = new URL(location.href); u.searchParams.set('lang', T.other[2]); return u.pathname + u.search + u.hash }
export const nav = `<nav class="title__nav" aria-label="${pt ? 'Principal' : 'Main'}">${T.nav.map(([l, h]) => `<a href="${h}"${h === here ? ' aria-current="page"' : ''}>${l}</a>`).join('')}<a class="title__lang" href="${other()}" lang="${T.other[2]}" aria-label="${T.other[0]}">${T.other[1]}</a></nav>`
// a faixa da caixa: marca no alto, nome da página em pé, letra por letra
// nos projetos o alto da faixa leva o selo, e o nome é o título da seção
// a marca é o mesmo CD do favicon, girando devagar
const marca = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 3h8v2H7v2h4v2H7v4H4z"/><path fill="#e5203f" d="M9 10h3v3H9z"/></svg>'
export const lombo = (name, { tag = 'span', selo } = {}) => `<div class="lombo" style="--n:${(name.length * 0.54 + 0.2).toFixed(2)}">${selo ?? `<a href="/" aria-label="Felipe Silva, ${T.home}">${marca}</a>`}<${tag} class="lombo__nome"${tag === 'span' ? ' aria-hidden="true"' : ` aria-label="${name}"`}>${[...name].map((c, i) => `<i aria-hidden="true" style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</i>`).join('')}</${tag}></div>`
export const topo = (name, art, desk, cls = '') => `<header class="title ${cls}" id="topo">${lombo(name)}${art}${nav}${desk ? `<div class="desk">${desk}</div>` : ''}</header>`
export const fim = `<footer class="end" id="contato">
  <div class="end__hands" aria-hidden="true"></div>
  <div class="end__text">${cai(T.end)}<p><a class="end__mail" href="mailto:alo@madebyfelipe.com.br">alo@madebyfelipe.com.br</a></p>
  <p class="end__links"><a href="/assets/cv/${T.cvFile}.pdf" download>${T.cv}</a><a href="https://www.linkedin.com/in/madebyfelipe/" target="_blank" rel="noopener">LinkedIn</a><a href="https://github.com/madebyfelipe" target="_blank" rel="noopener">GitHub</a><a href="https://www.behance.net/madebyfelipe" target="_blank" rel="noopener">Behance</a><a href="/about">${T.about}</a><a href="/coding">${T.code2}</a><a href="/design">${T.all}</a></p></div>
</footer>`
export const estante = () => `<section class="card" aria-label="${T.saves}"><p class="card__now"><strong></strong><span></span><a>${T.open}</a></p>
  <div class="lombadas">${items.map((d, i) => `<button type="button" data-i="${i}" aria-label="${d.name}, ${d.kind}"><img src="${d.disc}" alt="" decoding="async" fetchpriority="low" draggable="false"></button>`).join('')}</div></section>`
const noGl = () => document.documentElement.classList.add('no-gl')

export function mount(html) { document.getElementById('root').innerHTML = html; alive() }

// ---------- estante de CDs: lombadas, a escolhida abre a capa e entra no disco da cena ----------
export function ligaEstante(first = 0) {
  const slots = $$('.lombadas button')
  let at = -1, mine = true, scene = null // `mine`: o disco na cena é o do Felipe
  const go = (i) => { location.href = items[i].href }
  const pick = (i, byHand) => {
    if (byHand) { mine = false; scene?.insert(items[i].disc) }
    if (i === at) return
    slots[at]?.removeAttribute('aria-pressed'); at = i; slots[i].setAttribute('aria-pressed', 'true')
    const d = items[i]
    $('.card__now strong').textContent = d.name; $('.card__now span').textContent = d.kind
    const a = $('.card__now a'); a.href = d.href; a.setAttribute('aria-label', `${T.open} ${d.name}`)
  }
  const rack = $('.lombadas'); let before = -1, slid = false
  const under = (e) => { const r = rack.getBoundingClientRect(); return Math.max(0, Math.min(items.length - 1, Math.floor(((e.clientX - r.left) / r.width) * items.length))) }
  slots.forEach((b, i) => {
    b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && pick(i, true))
    b.addEventListener('focus', () => b.matches(':focus-visible') && pick(i, true))
    b.addEventListener('click', (e) => { if (e.pointerType !== 'touch' || (before === at && !slid)) go(at) })
  })
  // no toque, o dedo corre pela estante; tocar de novo na capa aberta entra no projeto
  rack.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; before = slots[at].contains(e.target) ? at : -1; slid = false; if (before < 0) pick(under(e), true) })
  rack.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') return; const i = under(e); if (Math.abs(e.movementX) > 0 && i !== at) { slid = true; pick(i, true) } })
  // saiu da estante, volta o disco da casa
  $('.card').addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { mine = true; scene?.insert() } })
  pick(first)
  return { open: () => (mine ? $('#produtos')?.scrollIntoView() : go(at)), ligar(s) { scene = s; if (!mine) s?.insert(items[at].disc) } }
}
// a pintura com o disco; `onDisc` é o clique nele
export const cena = (opts) => start($('.title__scene'), { lines: T.disc, ...opts }).then((s) => s ?? (noGl(), null), (e) => { console.error(e); noGl(); return null })

// ---------- o que aparece na rolagem ----------
const inIo = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); inIo.unobserve(e.target) } }), { threshold: 0.25 })
const alive = () => {
  $$('.cai, .sobe, .palavras, .lombo').forEach((e) => (still ? e.classList.add('in') : inIo.observe(e)))
  const imIo = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { imIo.unobserve(e.target); stream(e.target.firstElementChild, still) } }), { threshold: 0.15 })
  $$('img.espera').forEach((i) => (still ? i.classList.add('lida') : imIo.observe(i.parentElement)))
  if ($('.end__hands')) fechamento()
}
// liga e desliga conforme entra e sai da tela
export const live = (el, fn, ms) => { if (still) return; let t = 0; new IntersectionObserver(([e]) => { clearInterval(t); if (e.isIntersecting) t = setInterval(() => document.hidden || fn(), ms) }, { threshold: 0.3 }).observe(el) }
// texto grande que acende palavra por palavra
export const palavras = (t, tag = 'p', cls = '') => `<${tag} class="palavras ${cls}">${t.split(' ').map((w, i) => `<span style="--i:${i}">${w}</span>`).join(' ')}</${tag}>`

// ---------- mãos em ASCII no fechamento: montam só perto da tela ----------
function fechamento() {
  const box = $('.end__hands')
  let play = null, run = 0, raf = 0, last = 0, seen = false, width = 0
  const build = async () => {
    const { makeHands, CONTACT_AT } = await import('../intro-hands.js')
    const W = box.clientWidth; if (W === width) return
    width = W; box.replaceChildren(); play = makeHands(box, W, box.clientHeight, Math.min(1.5, devicePixelRatio || 1), false)
    if (still) play(CONTACT_AT, 1, true); else tick()
  }
  const tick = () => { if (!raf && play && seen && !still && !document.hidden) raf = requestAnimationFrame(frame) }
  const frame = (now) => {
    raf = 0
    if (now - last >= 30) { run += last ? Math.min(0.06, (now - last) / 1000) : 0; last = now; play(1.6 + run, 1, false) }
    tick()
  }
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = 0; if (seen) { if (!play) build(); tick() } }, { rootMargin: '120px' }).observe(box)
  new ResizeObserver(() => { if (play) build() }).observe(box)
  document.addEventListener('visibilitychange', () => { last = 0; tick() })
}
