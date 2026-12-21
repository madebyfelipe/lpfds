import { designIndex, designIndexPt } from 'virtual:design-index'
import { screen, stream } from './draw.js'
import { LOGO } from './logo-lotus.js'
import { props } from './props.js'
import { start } from './scene.js'
import { timeline } from './timeline.js'
import { WORK } from './work.js'
import './novo.css'

const pt = !/^en/i.test(new URLSearchParams(location.search).get('lang') ?? localStorage.getItem('language') ?? navigator.language)
const L = pt ? 'pt' : 'en'
document.documentElement.lang = pt ? 'pt-BR' : 'en'
const T = pt ? {
  nav: [['Produtos', '#produtos'], ['Landing pages', '#paginas'], ['Trajetória', '#experiencia'], ['Contato', '#contato']],
  hi: 'Oi, eu sou o Felipe. Desenho landing pages e produtos digitais, e escrevo o código.',
  now: 'Hoje faço sites e páginas de conversão na V4 Company. Antes disso, criativo de performance, marca e campanha.',
  cv: 'Baixar currículo', mail: 'Me escreve', saves: 'Projetos', open: 'Ver', cvFile: 'Felipe_Silva_Curriculo_PT', other: ['English', 'EN', 'en'],
  disc: ['Landing pages', 'Produtos digitais', 'Performance e CRO'],
  code: 'Ver no GitHub', site: 'Abrir o site', pages: 'Landing pages', pagesText: 'Páginas feitas para clientes, do layout à publicação.', brand: 'Marca e campanha', brandText: 'De onde eu vim: sete anos de direção de arte.',
  xp: 'Trajetória', now2: 'hoje', hint: 'Arraste para andar no tempo. Clique num trabalho para ler.', stop: 'Pausar', play: 'Continuar', kase: 'Ver o projeto inteiro', end: 'Vamos fazer alguma coisa juntos?', all: 'Tudo que já fiz', about: 'Sobre mim',
} : {
  nav: [['Products', '#produtos'], ['Landing pages', '#paginas'], ['Timeline', '#experiencia'], ['Contact', '#contato']],
  hi: "Hi, I'm Felipe. I design landing pages and digital products, and I write the code.",
  now: 'Today I make websites and conversion pages at V4 Company. Before that, performance creative, brand and campaigns.',
  cv: 'Download résumé', mail: 'Write to me', saves: 'Projects', open: 'View', cvFile: 'Felipe_Silva_Resume_EN', other: ['Português', 'PT', 'pt'],
  disc: ['Landing pages', 'Digital products', 'Performance and CRO'],
  code: 'See it on GitHub', site: 'Open the site', pages: 'Landing pages', pagesText: 'Pages made for clients, from layout to launch.', brand: 'Brand and campaign', brandText: 'Where I come from: seven years of art direction.',
  xp: 'Timeline', now2: 'now', hint: 'Drag to move through time. Click a job to read about it.', stop: 'Pause', play: 'Resume', kase: 'See the full project', end: 'Shall we make something together?', all: 'Everything I have made', about: 'About me',
}
const N = '/assets/novo/'
const design = designIndex.map((d) => ({ ...d, ...(pt ? designIndexPt[d.slug] : {}), page: d.category === 'Landing page' }))
const small = (d, w) => d.image.replace(/\.jpg$/, `-${w}.webp`)
const nome = (w) => (pt ? w.name : (w.en ?? w.name)), rest = design.filter((d) => !['lotus', 'sdr-de-ia'].includes(d.slug)), lotus = design.find((d) => d.slug === 'lotus')
const cai = (t) => { let i = 0; return `<h2 class="cai" aria-label="${t}">${t.split(' ').map((w) => `<i aria-hidden="true">${[...w].map((c) => `<b style="--i:${i++}">${c}</b>`).join('')}</i>`).join(' ')}</h2>` }
// ordem da estante: primeiro os produtos, depois as páginas, por fim marca e campanha
const items = [
  ...WORK.map((w) => ({ name: nome(w), kind: w.kind[L], href: `#${w.id}`, disc: `${N}capa-${w.capa}.webp` })),
  { name: 'Lotus', kind: pt ? 'Marca' : 'Brand', href: '#lotus', disc: `${N}capa-lotus.webp` },
  ...rest.toSorted((a, b) => b.page - a.page).map((d) => ({ name: d.client, kind: d.category, href: `/design/${d.slug}`, disc: small(d, 256) })),
]

// falas tiradas da demonstração da própria página do produto
const CHAT = [['', 'Oi! Vi o anúncio de vocês. Atendem clínicas?'], ['sdr', 'Atendemos sim! Quantos atendimentos vocês fazem por mês?'], ['', 'Uns 400, mais ou menos.'], ['sdr', 'Perfeito. Tenho horário amanhã às 14:30 com nosso consultor. Confirmo para você?'], ['ok', '<b>Demo com Marina, 14:30</b><span>Confirmado pelo WhatsApp</span>']]
const fone = (w) => w.chat ? `<div class="fone papo" lang="pt-BR"><div class="papo__topo">SDR AI</div><div class="papo__fala">${CHAT.map(([c, t]) => `<p class="${c}">${t}</p>`).join('')}</div></div>`
  : w.capa === 'bb' ? `<div class="fone"><img class="phone__under" src="${N}cel-1.webp" width="585" height="1266" alt="" loading="lazy"><img class="phone__piece" src="${N}peca-0.webp" width="537" height="878" alt="" loading="lazy"></div>`
  : `<div class="fone"><img class="espera" src="${N}${w.cel[0]}-720.webp" width="720" height="1558" loading="lazy" alt=""></div>`
const head = (id, title, line, text, meta) => `<header class="work__head">${cai(title)}<canvas class="bicho" data-id="${id}" aria-hidden="true"></canvas><div><p class="work__line">${line}</p><p>${text}</p><p class="work__meta">${meta}</p></div></header>`
const work = (w) => `
<article class="work work--${w.capa}" id="${w.id}">
  ${head(w.capa, nome(w), w.line[L], w.text[L], `${w.stack[L] ?? w.stack}${w.link ? `<br><a href="${w.link}" target="_blank" rel="noopener">${w.link.includes('github') ? T.code : T.site}</a>` : ''}`)}
  <div class="work__stage">
    <div class="tela" data-shots="${w.shots.map((s) => s[0]).join()}"><div class="tela__win"><img alt=""><canvas aria-hidden="true"></canvas></div><div class="tela__abas">${w.shots.map((s, i) => `<button type="button" aria-pressed="${!i}">${s[1][L]}</button>`).join('')}</div></div>
    <figure class="work__cel">${fone(w)}<figcaption>${(w.chat ?? w.cel[1])[L]}</figcaption></figure>
  </div>
</article>`
// logotipo da Lotus vetorizado a partir do arquivo da marca
const FLOR = `<article class="work work--lotus" id="lotus">${head('lotus', 'Lotus', pt ? 'Uma letra carrega a marca.' : 'One letter carries the brand.', lotus.tagline, `<a href="/design/lotus">${T.kase}</a>`)}
  <div class="flores">${[0, 1, 2, 3, 4, 5].map((i) => `<img src="${N}flor-${i}.webp" width="1600" height="900" alt="" loading="lazy" decoding="async"${i ? '' : ' class="on"'}>`).join('')}${LOGO}<button type="button">${T.stop}</button></div></article>`
const tile = (d, w) => `<a href="/design/${d.slug}"><span><img class="espera" src="${small(d, w)}" loading="lazy" decoding="async" alt=""></span><strong>${d.client}</strong>${d.page ? '' : `<small>${d.category}</small>`}</a>`

document.getElementById('app').innerHTML = `
<header class="title" id="topo">
  <p class="lombo" aria-hidden="true"><i>F<b></b></i><span>Felipe Silva</span></p>
  <canvas class="title__scene" aria-hidden="true"></canvas>
  <h1 class="sr">Felipe Silva</h1>
  <nav class="title__nav" aria-label="${pt ? 'Principal' : 'Main'}">${T.nav.map(([l, h]) => `<a href="${h}">${l}</a>`).join('')}<a class="title__lang" href="?lang=${T.other[2]}" lang="${T.other[2]}" aria-label="${T.other[0]}">${T.other[1]}</a></nav>
  <div class="desk">
    <div class="desk__me"><p class="desk__hi">${T.hi}</p><p class="desk__now">${T.now}</p><p class="desk__do"><a href="mailto:alo@madebyfelipe.com.br">${T.mail}</a><a href="/assets/cv/${T.cvFile}.pdf" download>${T.cv}</a></p></div>
    <section class="card" aria-label="${T.saves}">
      <p class="card__now"><strong></strong><span></span><a>${T.open}</a></p>
      <div class="lombadas">${items.map((d, i) => `<button type="button" data-i="${i}" aria-label="${d.name}, ${d.kind}"><img src="${d.disc}" alt="" decoding="async" fetchpriority="low" draggable="false"></button>`).join('')}</div>
    </section>
  </div>
</header>
<main>
  <section id="produtos">${WORK.map(work).join('')}${FLOR}</section>
  <section class="shelf shelf--pages" id="paginas"><header>${cai(T.pages)}<p>${T.pagesText}</p></header><div>${rest.filter((d) => d.page).map((d) => tile(d, 768)).join('')}</div></section>
  <section class="shelf shelf--brand"><header>${cai(T.brand)}<p>${T.brandText}</p></header><div>${rest.filter((d) => !d.page).map((d) => tile(d, 384)).join('')}</div></section>
  <section class="xp" id="experiencia">${cai(T.xp)}<div class="tl"></div><p class="tl__hint">${T.hint}</p></section>
</main>
<footer class="end" id="contato">
  <div class="end__hands" aria-hidden="true"></div>
  <div class="end__text">${cai(T.end)}<p><a class="end__mail" href="mailto:alo@madebyfelipe.com.br">alo@madebyfelipe.com.br</a></p>
  <p class="end__links"><a href="/assets/cv/${T.cvFile}.pdf" download>${T.cv}</a><a href="https://www.linkedin.com/in/madebyfelipe/" target="_blank" rel="noopener">LinkedIn</a><a href="https://github.com/madebyfelipe" target="_blank" rel="noopener">GitHub</a><a href="/about">${T.about}</a><a href="/design">${T.all}</a></p></div>
</footer>`

const $ = (s) => document.querySelector(s)
const still = matchMedia('(prefers-reduced-motion: reduce)').matches

// ---------- emenda entre cores: a mesma retícula 4x4 da cena, como máscara ----------
{
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], c = document.createElement('canvas'), h = 20
  c.width = 4; c.height = h; const g = c.getContext('2d')
  for (let y = 0; y < h; y++) for (let x = 0; x < 4; x++) if ((y + 0.5) / h > (B[(y & 3) * 4 + x] + 0.5) / 16) g.fillRect(x, y, 1, 1)
  document.documentElement.style.setProperty('--dither', `url(${c.toDataURL()})`)
}

// ---------- estante de CDs: lombadas, a escolhida abre a capa e entra no disco da cena ----------
const slots = [...document.querySelectorAll('.lombadas button')]
let scene = null, at = -1, mine = true // `mine`: o disco na cena é o do Felipe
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
pick(0)
const noGl = () => document.documentElement.classList.add('no-gl')
start($('.title__scene'), { lines: T.disc, onDisc: () => (mine ? $('#produtos').scrollIntoView() : go(at)) }).then((s) => {
  if (!s) return noGl()
  scene = s; if (!mine) s.insert(items[at].disc)
}, noGl)

// ---------- o que aparece na rolagem ----------
const inIo = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); inIo.unobserve(e.target) } }), { threshold: 0.25 })
document.querySelectorAll('.cai, .work__cel, .tela').forEach((e) => (still ? e.classList.add('in') : inIo.observe(e)))
const imIo = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { imIo.unobserve(e.target); stream(e.target.firstElementChild, still) } }), { threshold: 0.15 })
document.querySelectorAll('img.espera').forEach((i) => (still ? i.classList.add('lida') : imIo.observe(i.parentElement)))
// liga e desliga conforme entra e sai da tela
const live = (el, fn, ms) => { if (still) return; let t = 0; new IntersectionObserver(([e]) => { clearInterval(t); if (e.isIntersecting) t = setInterval(() => document.hidden || fn(), ms) }, { threshold: 0.3 }).observe(el) }
props([...document.querySelectorAll('.bicho')].map((canvas) => ({ canvas, id: canvas.dataset.id })), still)

// ---------- telas que se desenham e se revezam ----------
const VEZ = 7200
const INK = { bb: '#b79bff', oli: '#ff5c7d', hs: '#e50914', sonar: '#8fbf00', belt: '#ff7a35' }
document.querySelectorAll('.tela').forEach((el) => {
  const files = el.dataset.shots.split(','), tabs = [...el.querySelectorAll('button')], id = el.closest('.work').className.match(/work--(\w+)/)[1]
  const paint = screen(el.querySelector('.tela__win'), INK[id]); el.style.setProperty('--vez', `${VEZ}ms`)
  let n = -1, auto = !still, left = VEZ, t0 = 0, timer = 0, on = false
  const show = (i) => { n = i; tabs.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); paint(files[i], still) }
  const arm = () => { clearTimeout(timer); if (auto && on) { t0 = performance.now(); timer = setTimeout(() => { left = VEZ; show((n + 1) % files.length); arm() }, left) } }
  tabs.forEach((b, i) => b.addEventListener('click', () => { auto = false; el.classList.remove('is-auto'); clearTimeout(timer); show(i) }))
  if (still) return show(0)
  el.classList.add('is-auto', 'is-off')
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting === on) return
    on = e.isIntersecting; el.classList.toggle('is-off', !on)
    if (on) { if (n < 0) { setTimeout(() => show(0), 320) } arm() } else { clearTimeout(timer); left = Math.max(600, left - (performance.now() - t0)) }
  }, { threshold: 0.35 }).observe(el)
})

// ---------- Black Berry: o gesto de aprovar, com as telas reais ----------
{
  const under = $('.phone__under'), piece = $('.phone__piece'); let n = 0
  live(under.parentElement, async () => {
    const to = (n + 1) % 4
    await piece.animate([{ transform: 'none' }, { transform: 'translateX(-6%) rotate(-2deg)', offset: 0.25, easing: 'cubic-bezier(.5,0,.8,.4)' }, { transform: 'translateX(150%) rotate(16deg)' }], { duration: 760, easing: 'ease-out', fill: 'forwards' }).finished
    n = to; piece.src = `${N}peca-${n}.webp`; await piece.decode().catch(() => {}); piece.getAnimations().forEach((a) => a.cancel())
    under.src = `${N}cel-${(n + 1) % 4}.webp`
  }, 2600)
}
// ---------- SDR: a conversa acontece ----------
if (!still) {
  const box = $('.papo__fala'); let k = 0
  live(box, () => {
    const i = k % 9
    if (!i) box.replaceChildren()
    const [turn, kind] = [[0, 0], [1, 1], [1, 0], [2, 0], [3, 1], [3, 0], [4, 0], [-1], [-1]][i]
    box.querySelector('.digita')?.remove()
    if (turn >= 0) { const p = document.createElement('p'); p.className = kind ? 'digita sdr' : CHAT[turn][0]; p.innerHTML = kind ? '.' : CHAT[turn][1]; box.append(p) }
    k++
  }, 1150)
}
// ---------- Lotus: uma flor por batida, o símbolo gira um quarto de volta ----------
{
  const f = $('.flores'), im = [...f.querySelectorAll('img')], sym = f.querySelector('g'), b = f.querySelector('button'); let n = 0, run = !still
  const beat = () => { const to = (n + 1) % im.length; if (!im[to].complete) return; im[n % im.length].classList.remove('on'); im[to].classList.add('on'); n = to; f.q = (f.q ?? 0) + 90; sym.style.transform = `rotate(${f.q}deg)` }
  live(f, () => run && beat(), 720)
  if (still) b.remove(); else b.addEventListener('click', () => { run = !run; b.textContent = run ? T.stop : T.play })
  im.forEach((i) => { i.loading = 'lazy' })
}
timeline($('.tl'), L, T, still)

// ---------- mãos em ASCII no fechamento: montam só perto da tela ----------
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
