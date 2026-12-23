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
  nav: [['Produtos', '/#produtos'], ['Projetos', '/design'], ['Vídeo', '/video'], ['Trajetória', '/experience'], ['Sobre', '/about'], ['Contato', '/contact']],
  hi: 'Sou o Felipe, product designer e web designer. Desenho a tela e uso IA para colocar no ar.',
  now: 'Hoje faço sites e landing pages na V4 Company. Também fiz um SDR de IA que atende no WhatsApp e um app para o cliente aprovar posts pelo celular.', fatos: 'Brasil, remoto, horário dos EUA ou da Europa. Inglês C2.',
  video: 'Vídeo', videoText: 'Anúncio, reels, institucional e treinamento, com edição e motion meus.', assistir: 'Assistir', canal: 'Playlist no YouTube', grupos: ['Anúncios', 'Reels', 'Institucional, 3D e aula'], todosVideos: 'Ver todos os vídeos', verProj: 'Ver projetos', verTodos: 'Ver todos', toda: 'Ver a trajetória inteira', sobreHi: 'Vim da direção de arte. Hoje desenho produto e site, e construo com IA.', blocos: ['O que eu faço', 'Como eu trabalho', 'Do que eu gosto'], menu: 'Menu', sobreProj: 'Sobre o projeto', cv: 'Baixar currículo', cvCurto: 'Currículo', mail: 'Me escreve', saves: 'Projetos', open: 'Ver', cvFile: 'Felipe_Silva_Curriculo_PT', other: ['English', 'EN', 'en'],
  disc: ['Web design', 'Performance', 'CRO'],
  code: 'Ver no GitHub', site: 'Abrir o site', pages: 'Landing pages', pagesText: 'Páginas de clientes que eu desenhei e coloquei no ar.', brand: 'Marca e campanha', brandText: 'De onde eu vim: direção de arte, desde 2019.',
  xp: 'Trajetória', now2: 'hoje', hint: 'Arraste para andar no tempo e clique num trabalho para ler.', stop: 'Pausar', play: 'Continuar', kase: 'Ver o projeto inteiro', end: 'Vamos fazer alguma coisa juntos?', all: 'Tudo que já fiz', about: 'Sobre mim',
  design: 'Projetos', code2: 'Produtos', xpText: 'Onde trabalhei e o que fiz em cada lugar.', skills: 'O que eu uso', live: 'O site inteiro', liveText: 'Role dentro da janela.', visit: 'Abrir o site no ar', scope: 'O que eu fiz', gallery: 'Peças', next: 'Próximo projeto', board: 'A apresentação', close: 'Fechar', prev: 'Anterior', nextImg: 'Próxima', image: 'Imagem', home: 'Início', contact: 'Contato', write: 'Para falar de vaga ou projeto, o caminho mais curto é o e-mail.', lost: 'Erro de leitura', lostText: 'Procurei no disco inteiro e esta página não apareceu, talvez o endereço tenha mudado.', back: 'Voltar ao início', codeText: 'Produtos que desenhei e construí com IA.', case: 'Ver as telas', telas: 'O produto por dentro', telasDemo: 'Telas da demonstração, com dados fictícios.', amplia: 'Ampliar a tela', canais: 'Escolher o vídeo',
} : {
  nav: [['Products', '/#produtos'], ['Projects', '/design'], ['Video', '/video'], ['Timeline', '/experience'], ['About', '/about'], ['Contact', '/contact']],
  hi: "I'm Felipe, a product and web designer. I design the screen and use AI to ship it.",
  now: 'I make websites and landing pages at V4 Company. I also made an AI sales rep that works on WhatsApp and an app for clients to approve posts from their phone.', fatos: 'Brazil, remote, US or EU hours. English C2.',
  video: 'Video', videoText: 'Ads, reels, brand films and training, edited and animated by me.', assistir: 'Watch', canal: 'YouTube playlist', grupos: ['Ads', 'Reels', 'Brand film, 3D and lessons'], todosVideos: 'See all videos', verProj: 'See projects', verTodos: 'See all', toda: 'See the full timeline', sobreHi: 'I come from art direction. Today I design products and websites, and build them with AI.', blocos: ['What I do', 'How I work', 'What I like'], menu: 'Menu', sobreProj: 'About the project', cv: 'Download résumé', cvCurto: 'Résumé', mail: 'Write to me', saves: 'Projects', open: 'View', cvFile: 'Felipe_Silva_Resume_EN', other: ['Português', 'PT', 'pt'],
  disc: ['Web design', 'Performance', 'CRO'],
  code: 'See it on GitHub', site: 'Open the site', pages: 'Landing pages', pagesText: 'Client pages I designed and put live.', brand: 'Brand and campaign', brandText: 'Where I come from: art direction, since 2019.',
  xp: 'Timeline', now2: 'now', hint: 'Drag to move through time and click a job to read about it.', stop: 'Pause', play: 'Resume', kase: 'See the full project', end: 'Shall we make something together?', all: 'Everything I have made', about: 'About me',
  design: 'Projects', code2: 'Products', xpText: 'Where I have worked and what I did there.', skills: 'What I use', live: 'The whole site', liveText: 'Scroll inside the window.', visit: 'Open the live site', scope: 'What I did', gallery: 'Pieces', next: 'Next project', board: 'The presentation', close: 'Close', prev: 'Previous', nextImg: 'Next', image: 'Image', home: 'Home', contact: 'Contact', write: 'For a role or a project, e-mail is the quickest way to reach me.', lost: 'Read error', lostText: 'I went through the whole disc and could not find this page, so the address may have changed.', back: 'Back to the start', codeText: 'Products I designed and built with AI.', case: 'See the screens', telas: 'Inside the product', telasDemo: 'Screens from the demo, with made-up data.', amplia: 'Enlarge the screen', canais: 'Pick a video',
}
export const N = '/assets/novo/'
export const design = designIndex.map((d) => ({ ...d, ...(pt ? designIndexPt[d.slug] : {}), page: d.category === 'Landing page' }))
export const small = (d, w) => d.image.replace(/\.jpg$/, `-${Math.min(w, d.w)}.webp`) // capa menor que o pedido: vai a maior que existe
export const nome = (w) => (pt ? w.name : (w.en ?? w.name))
export const titulo = (d) => { const w = WORK.find((x) => x.id === d.slug); return w ? nome(w) : d.client }
// o HTML já sai do build com o título em inglês; só o português (ou o servidor de desenvolvimento) troca
export const aba = (t) => { if (pt || document.title === 'Felipe') document.title = `${t} | Felipe Silva` }
export const rest = design.filter((d) => !d.product && d.slug !== 'lotus'), lotus = design.find((d) => d.slug === 'lotus')
export const cai = (t) => { let i = 0; return `<h2 class="cai" aria-label="${t}">${t.split(' ').map((w) => `<i aria-hidden="true">${[...w].map((c) => `<b style="--i:${i++}">${c}</b>`).join('')}</i>`).join(' ')}</h2>` }
// as seis da abertura: todas levam para uma página de projeto
const SEIS = ['sdr-de-ia', 'black-berry', 'health-score', 'v4-oliveira', 'prismapay', 'lotus']
export const items = SEIS.map((slug) => design.find((d) => d.slug === slug)).map((d) => ({ name: titulo(d), kind: d.category, href: `/design/${d.slug}`, disc: small(d, 384) }))
export const cor = (slug) => { const [floor, ink] = CORES[slug] ?? ['#d6d6da', '#17171c']; return `--floor:${floor};--ink:${ink}` }
// ---------- moldura ----------
const here = location.pathname.replace(/\/$/, '')
const other = () => { const u = new URL(location.href); u.searchParams.set('lang', T.other[2]); return u.pathname + u.search + u.hash }
const M = '/assets/marca/'
// no celular o menu é a tela inicial de um console: seis canais e a barra com o relógio
const CANAIS = ['produtos', 'projetos', 'video', 'trajetoria', 'sobre', 'contato']
const barra = `<div class="barra"><svg viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true"><path d="M-20 14H84C122 14 118 46 156 46H244C282 46 278 14 316 14H420V130H-20Z"/></svg><a href="mailto:alo@madebyfelipe.com.br"><i><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 8h24v17H4zM4.5 9l11.5 9.5L27.5 9"/></svg></i>${T.mail}</a><p class="hora" aria-hidden="true"><b></b><span></span></p><a href="/assets/cv/${T.cvFile}.pdf" download aria-label="${T.cv}"><i><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 5v15M9.5 14l6.5 6.5 6.5-6.5M6 26h20"/></svg></i>${T.cvCurto}</a></div>`
export const nav = `<nav class="title__nav" aria-label="${pt ? 'Principal' : 'Main'}"><a class="nav__marca" href="/" aria-label="Felipe Silva, ${T.home}"><img src="${M}fu-pequeno-preto.svg" width="32" height="32" alt=""></a><div class="nav__links" id="menu">${T.nav.map(([l, h], i) => `<a href="${h}" style="--i:${i}"${h === here ? ' aria-current="page"' : ''}><img src="/assets/menu/${CANAIS[i]}.webp" width="560" height="448" loading="lazy" decoding="async" alt=""><span>${l}</span></a>`).join('')}${barra}</div><a class="title__lang" href="${other()}" lang="${T.other[2]}" aria-label="${T.other[0]}">${T.other[1]}</a><button class="nav__abre botao" type="button" aria-expanded="false" aria-controls="menu">${T.menu}</button></nav>`
// o menu acompanha a página: some ao descer, volta ao subir; no celular abre a tela inteira
function ligaMenu() {
  const n = $('.title__nav'), topo = n.closest('header'), b = $('.nav__abre', n), raiz = document.documentElement; let y = scrollY, tique
  const hora = () => { const d = new Date(), l = pt ? 'pt-BR' : 'en-US'; $('.hora b', n).innerHTML = d.toLocaleTimeString(l, { hour: '2-digit', minute: '2-digit', hour12: false }).replace(':', '<i>:</i>'); $('.hora span', n).textContent = d.toLocaleDateString(l, { weekday: 'short', day: '2-digit', month: '2-digit' }).replace('.', '') }
  const abre = (sim) => { n.classList.toggle('aberto', sim); raiz.classList.toggle('menu-aberto', sim); b.setAttribute('aria-expanded', sim); b.textContent = sim ? T.close : T.menu; clearInterval(tique); if (sim) { hora(); tique = setInterval(hora, 5000) } }
  const ve = () => { const fora = topo.getBoundingClientRect().bottom < 60, d = scrollY - y; n.classList.toggle('solto', fora); if (!fora) n.classList.remove('some'); else if (Math.abs(d) > 6) n.classList.toggle('some', d > 0 && !n.classList.contains('aberto')); if (Math.abs(d) > 6) y = scrollY }
  addEventListener('scroll', ve, { passive: true }); ve()
  b.addEventListener('click', () => abre(!n.classList.contains('aberto')))
  n.addEventListener('click', (e) => e.target.closest('.nav__links a') && abre(false))
  n.addEventListener('focusin', () => n.classList.remove('some'))
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && n.classList.contains('aberto')) { abre(false); b.focus() } })
  matchMedia('(min-width: 901px)').addEventListener('change', () => abre(false))
}
// a faixa da caixa: marca no alto, nome da página em pé, letra por letra
// nos projetos o alto da faixa leva o selo, e o nome é o título da seção
// a marca é o selo フ cromado do kit
const marca = `<img src="${M}selo-320.webp" width="320" height="320" alt="">`
export const lombo = (name, { tag = 'span', selo } = {}) => `<div class="lombo" style="--n:${(name.length * 0.54 + 0.2).toFixed(2)}">${selo ?? `<a href="/" aria-label="Felipe Silva, ${T.home}">${marca}</a>`}<${tag} class="lombo__nome"${tag === 'span' ? ' aria-hidden="true"' : ` aria-label="${name}"`}>${[...name].map((c, i) => `<i aria-hidden="true" style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</i>`).join('')}</${tag}></div>`
export const topo = (name, art, desk, cls = '') => `<header class="title ${cls}" id="topo">${lombo(name)}${art}${nav}${desk ? `<div class="desk">${desk}</div>` : ''}</header>`
export const fim = `<footer class="end" id="contato">
  <div class="end__hands" aria-hidden="true"></div>
  <div class="end__text"><img class="end__marca" src="${M}f.webp" width="1200" height="706" loading="lazy" decoding="async" alt="">${cai(T.end)}<p><a class="end__mail" href="mailto:alo@madebyfelipe.com.br">alo@madebyfelipe.com.br</a></p>
  <p class="end__links"><a href="/assets/cv/${T.cvFile}.pdf" download>${T.cv}</a><a href="https://www.linkedin.com/in/madebyfelipe/" target="_blank" rel="noopener">LinkedIn</a><a href="https://github.com/madebyfelipe" target="_blank" rel="noopener">GitHub</a><a href="https://www.behance.net/madebyfelipe" target="_blank" rel="noopener">Behance</a><a href="/video">${T.video}</a><a href="/about">${T.about}</a><a href="/coding">${T.code2}</a><a href="/design">${T.all}</a></p></div>
</footer>`
export const estante = () => `<section class="card" aria-label="${T.saves}"><p class="card__now"><strong>${T.saves}</strong><a href="/design">${T.verTodos}</a></p>
  <div class="seis">${items.map((d, i) => `<a href="${d.href}" data-i="${i}"><img src="${d.disc}" alt="" decoding="async"><span>${d.name}</span></a>`).join('')}</div></section>`
const noGl = () => document.documentElement.classList.add('no-gl')

export function mount(html) { document.getElementById('root').innerHTML = html; alive(); if ($('.title__nav')) ligaMenu() }

// ---------- as seis capas da abertura: o cursor numa delas põe a capa no disco da cena ----------
export function ligaEstante() {
  let scene = null
  $$('.seis a').forEach((a, i) => { for (const k of ['pointerenter', 'focus']) a.addEventListener(k, (e) => e.pointerType !== 'touch' && scene?.insert(items[i].disc)) })
  $('.seis').addEventListener('pointerleave', () => scene?.insert())
  $('.seis').addEventListener('focusout', (e) => $('.seis').contains(e.relatedTarget) || scene?.insert())
  return { open: () => $('#produtos')?.scrollIntoView(), ligar(s) { scene = s } }
}
// a pintura com o disco; `onDisc` é o clique nele
export const cena = (opts) => start($('.title__scene'), { ...opts }).then((s) => s ?? (noGl(), null), (e) => { console.error(e); noGl(); return null })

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
