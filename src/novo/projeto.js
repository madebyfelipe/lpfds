// /design/<slug>: a caixa do projeto por fora (pintura nas cores dele, tela, disco) e por dentro (texto, site inteiro, peças).
import { fullProject, fullText } from '../project-full.js'
import { $, $$, L, T, cor, design, fim, lombo, mount, nav, palavras, small, still } from './base.js'
import { capas } from './capa.js'
import { CORES } from './cores.js'
import { corre } from './prateleira.js'

const ARTES = ['eva,.31,.27', 'deus,.24,.34', 'adao,.23,.24', 'anjo,.42,.30', 'mao,.35,.42', 'manto,.24,.30']
const mix = (h, to, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - k) + to * k).toString(16).padStart(2, '0')).join('')}`
const tons = (slug) => { const f = CORES[slug]?.[0] ?? '#7a7a88'; return [mix(f, 6, 0.88), f, mix(f, 255, 0.84)].join() }
const paras = (t) => (t ?? '').split(/\n\s*\n/).filter(Boolean).map((p) => `<p>${p}</p>`).join('')
const dom = (u) => u.replace(/^https?:\/\//, '').replace(/\/$/, '')
const webp = (g) => (g.w >= 768 ? g.src.replace(/\.jpg$/, '-768.webp') : g.src)

export default function projeto(slug) {
  const p = fullProject(slug), t = { ...p, ...fullText(slug, L) }, i = design.findIndex((d) => d.slug === slug), next = design[(i + 1) % design.length], site = p.website?.pages[0]
  document.title = `${p.client} | Felipe Silva`
  const peças = p.gallery.filter((g) => g.h / g.w < 2.5)
  // a moldura do aparelho segue o formato da maior parte das peças
  const formato = (g) => (g.w / g.h > 1.25 ? 1.6 : g.w / g.h > 0.9 ? 1 : g.w / g.h > 0.68 ? 0.8 : 0.5625)
  const conta = {}; peças.forEach((g) => { conta[formato(g)] = (conta[formato(g)] ?? 0) + 1 })
  const ar = site ? 1.6 : +Object.entries(conta).sort((a, b) => b[1] - a[1])[0][0]
  const slides = site ? [] : peças.filter((g) => formato(g) === ar).slice(0, 6)
  const prancha = p.presentation?.src ? p.presentation : null
  const links = p.url ? `<a href="https://${dom(p.url)}" target="_blank" rel="noopener">${T.visit}</a>` : ''

  mount(`
<header class="capa capa--projeto" style="${cor(slug)}">
  ${lombo(p.client)}
  <div class="capa__art" data-arte="${ARTES[i % ARTES.length]}" data-tons="${tons(slug)}">
    <canvas class="capa__fundo" aria-hidden="true"></canvas>
    <div class="capa__palco"><div class="tela tela--${ar === 1.6 ? 'larga' : ar === 1 ? 'quadrada' : 'alta'}" style="--ar:${ar}"><div class="tela__win"><img src="${site ? small(p, 1024) : webp(slides[0])}" alt="" decoding="async"></div></div></div>
    <button class="giro disco" type="button" aria-label="${p.client}"><img src="${small(p, 384)}" alt=""></button>
  </div>
  ${nav}
  <div class="desk"><div class="desk__me"><h1 class="desk__hi">${p.client}</h1><p class="desk__do">${links}<a href="/design">${T.all}</a></p></div><div class="desk__txt"><p>${t.tagline}</p></div>
  ${t.scope?.length ? `<ul class="desk__lista" aria-label="${T.scope}">${t.scope.map((s) => `<li>${s}</li>`).join('')}</ul>` : ''}</div>
</header>
<main style="${cor(slug)}">
  <section class="fala">${t.statement ? palavras(t.statement, 'h2', 'fala__frase') : ''}<div class="fala__txt">${t.execution ? `<p class="fala__abre">${t.execution}</p>` : ''}${paras(t.about)}</div></section>
  ${site ? `<section class="inteiro"><header><h2>${T.live}</h2><p>${t.website?.intro ?? p.website.intro}</p></header>${p.website.pages.map((g, k) => `<figure class="janela"><div class="monitor__vidro"><div class="janela__rola" tabindex="0" role="region" aria-label="${g.label}"><img src="${g.src}" width="${g.w}" height="${g.h}" loading="lazy" decoding="async" alt="${t.website?.pages?.[k]?.description ?? g.description}"></div></div>${p.website.pages.length > 1 ? `<figcaption>${t.website?.pages?.[k]?.label ?? g.label}</figcaption>` : ''}</figure>`).join('')}</section>` : ''}
  ${prancha ? `<section class="prancha"><h2 class="sr">${T.board}</h2><img src="${prancha.src}" width="${prancha.w ?? ''}" height="${prancha.h ?? ''}" loading="lazy" decoding="async" alt="${T.board}, ${p.client}"></section>` : ''}
  <section class="pecas"><h2 class="sr">${T.gallery}</h2>${peças.map((g, k) => `<button type="button" data-k="${k}" style="--r:${(g.w / g.h).toFixed(3)}" aria-label="${T.image} ${k + 1}, ${p.client}"><img class="espera" src="${webp(g)}" loading="lazy" decoding="async" alt=""></button>`).join('')}<i></i></section>
  <a class="proximo" href="/design/${next.slug}" style="${cor(next.slug)}"><span class="disco"><img src="${small(next, 384)}" loading="lazy" alt=""></span><span class="proximo__txt">${T.next}<strong>${next.client}</strong></span></a>
</main>
<dialog class="lupa" aria-label="${T.gallery}"><img alt=""><p><button type="button" data-v="-1">${T.prev}</button><span></span><button type="button" data-v="1">${T.nextImg}</button><button type="button" data-v="0">${T.close}</button></p></dialog>
${fim}`)

  capas($$('.capa__art[data-arte]'), still)
  // dentro do aparelho: a página correndo, ou as peças trocando em blocos
  const win = $('.tela__win'), img = $('img', win)
  if (site && !still) { const longa = new Image(); longa.className = 'monitor__pagina'; longa.alt = ''; longa.src = site.src; longa.decode().then(() => { win.append(longa); const a = corre(win, longa); new IntersectionObserver(([e]) => (e.isIntersecting ? a.play() : a.pause())).observe(win) }, () => {}) }
  if (slides.length > 1 && !still) {
    let n = 0, on = true; const cv = document.createElement('canvas'); cv.className = 'fluxo'
    new IntersectionObserver(([e]) => { on = e.isIntersecting }).observe(win)
    setInterval(async () => {
      if (!on || document.hidden) return
      const prox = new Image(); prox.src = webp(slides[(n = (n + 1) % slides.length)]); try { await prox.decode() } catch { return }
      win.append(cv); const W = (cv.width = win.clientWidth), H = (cv.height = win.clientHeight), g = cv.getContext('2d'), r = Math.max(W / prox.naturalWidth, H / prox.naturalHeight), w = W / r, h = H / r
      for (const q of [6, 12, 26, 60]) { const c = document.createElement('canvas'); c.width = q; c.height = Math.round(q * H / W); c.getContext('2d').drawImage(prox, (prox.naturalWidth - w) / 2, (prox.naturalHeight - h) / 2, w, h, 0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, W, H); await new Promise((ok) => setTimeout(ok, 95)) }
      img.src = prox.src; cv.remove()
    }, 3200)
  }
  // o disco gira sozinho; um empurrão acelera
  const giro = $('.giro')
  if (!still) { const a = $('img', giro).animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 9000, iterations: Infinity }); giro.addEventListener('click', () => { a.playbackRate = 14; const cai = setInterval(() => { a.playbackRate = Math.max(1, a.playbackRate * 0.9); if (a.playbackRate === 1) clearInterval(cai) }, 90) }) }

  const lupa = $('.lupa'), grande = $('img', lupa); let k = 0
  const abre = (n) => { k = (n + peças.length) % peças.length; grande.src = peças[k].src; grande.alt = `${p.client}, ${T.image.toLowerCase()} ${k + 1}`; $('span', lupa).textContent = `${k + 1} / ${peças.length}` }
  $$('.pecas button').forEach((b) => b.addEventListener('click', () => { abre(+b.dataset.k); lupa.showModal() }))
  lupa.addEventListener('click', (e) => { const v = e.target.dataset?.v; if (v === '0' || e.target === lupa) lupa.close(); else if (v) abre(k + +v) })
  lupa.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') abre(k + 1); if (e.key === 'ArrowLeft') abre(k - 1) })
}
