// Prateleiras: landing pages em monitores translúcidos que correm a página inteira, marca em caixas de CD que abrem.
import { $, $$, cor, small, still } from './base.js'

export const monitor = (d) => `<a class="monitor" href="/design/${d.slug}" style="${cor(d.slug)}"><span class="monitor__vidro"><span class="monitor__tela" data-site="/assets/design/${d.slug}/site-01.webp"><img class="espera" src="${small(d, 768)}" loading="lazy" decoding="async" alt=""></span></span><strong>${d.client}</strong><span>${d.tagline}</span></a>`
export const caixinha = (d) => `<a class="cd" href="/design/${d.slug}" style="${cor(d.slug)}"><span class="cd__caixa"><span class="cd__fundo"></span><span class="cd__disco disco"><img src="${small(d, 384)}" loading="lazy" decoding="async" alt=""></span><span class="cd__capa"><img src="${small(d, 384)}" loading="lazy" decoding="async" alt=""></span></span><strong>${d.client}</strong><span>${d.category}</span></a>`

// a página corre de cima a baixo enquanto o cursor está nela; parar no meio volta do ponto em que estava
export function corre(tela, img) {
  const range = () => img.offsetHeight - tela.clientHeight
  const a = img.animate([{ transform: 'none' }, { transform: `translateY(${-range()}px)` }], { duration: Math.max(6000, range() * 5.2), easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'both', direction: 'alternate', iterations: Infinity }); a.pause()
  new ResizeObserver(() => a.effect.setKeyframes([{ transform: 'none' }, { transform: `translateY(${-range()}px)` }])).observe(tela)
  return a
}
export function ligaPrateleiras() {
  if (still) return
  const toque = matchMedia('(hover: none)').matches
  $$('.monitor').forEach((m) => {
    const tela = $('.monitor__tela', m); let a = null, quer = false
    const liga = async () => {
      quer = true
      if (a) { a.playbackRate = 1; a.play(); return }
      if (tela.dataset.pediu) return; tela.dataset.pediu = 1
      const img = new Image(); img.className = 'monitor__pagina'; img.alt = ''; img.src = tela.dataset.site
      try { await img.decode() } catch { return }
      tela.append(img); img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); a = corre(tela, img); if (quer) a.play()
    }
    const solta = () => { quer = false; a?.pause() }
    if (toque) new IntersectionObserver(([e]) => (e.isIntersecting ? liga() : solta()), { rootMargin: '-25% 0px -25% 0px', threshold: 0.4 }).observe(m)
    else { m.addEventListener('pointerenter', liga); m.addEventListener('pointerleave', solta); m.addEventListener('focus', liga); m.addEventListener('blur', solta) }
  })
  // no toque não há cursor: a caixa no meio da tela é a que abre
  if (toque) { const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('abre', e.isIntersecting)), { rootMargin: '-42% 0px -42% 0px' }); $$('.cd').forEach((c) => io.observe(c)) }
}
