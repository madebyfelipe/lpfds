// Landing pages: um palco só. A página da vez corre de cima a baixo no monitor da frente, na tinta dela; as outras esperam atrás.
// No celular o palco vira a fila de sempre, e quem está no meio da tela é a página da vez.
import { $, $$, T, cai, cor, still } from './base.js'
import { arte } from './encarte.js'
import { monitor } from './prateleira.js'

const VEZ = 9000
// quem rola uma página para, lê e continua: três paradas até o fim
const LEITURA = [[0, 0], [0.09, 0], [0.31, 0.34], [0.39, 0.34], [0.6, 0.68], [0.68, 0.68], [0.92, 1], [1, 1]]

export const vitrine = (lps) => `<section class="shelf vitrine" id="paginas" style="${cor(lps[0].slug)}">
  <div class="capa__art vitrine__foto" ${arte('paginas')}><canvas class="capa__fundo" aria-hidden="true"></canvas></div>
  <header>${cai(T.pages)}<p>${T.pagesText}</p></header>
  <ol class="vitrine__lista">${lps.map((d) => `<li><a href="/design/${d.slug}"><strong>${d.client}</strong><span><span>${d.tagline}</span></span><i aria-hidden="true"></i></a></li>`).join('')}</ol>
  <div class="vitrine__palco">${lps.map(monitor).join('')}</div>
  <p class="vitrine__ctl"><button class="botao" type="button">${T.stop}</button></p>
</section>`

// o item mais perto do meio de uma fila que rola de lado
export function meio(fila, itens, fn) {
  let raf = 0, at = -1
  const ve = () => { raf = 0; const c = fila.scrollLeft + fila.clientWidth / 2; let m = 0, d = 1e9; itens.forEach((e, i) => { const k = Math.abs(e.offsetLeft + e.offsetWidth / 2 - c); if (k < d) { d = k; m = i } }); if (m !== at) fn(at = m) }
  fila.addEventListener('scroll', () => { raf ||= requestAnimationFrame(ve) }, { passive: true }); ve()
}

export function ligaVitrine() {
  const s = $('.vitrine'); if (!s) return
  const palco = $('.vitrine__palco', s), nomes = $$('.vitrine__lista a', s), mons = $$('.monitor', palco), b = $('.vitrine__ctl button', s), largo = matchMedia('(min-width: 901px)'), n = mons.length
  let at = -1, visto = false, roda = !still, presa = false, vez = []
  // no palco os nomes já são os links; o monitor continua clicável, sem repetir a parada do teclado
  const foco = () => mons.forEach((m) => (largo.matches ? (m.tabIndex = -1, m.setAttribute('aria-hidden', 'true')) : (m.removeAttribute('tabindex'), m.removeAttribute('aria-hidden')))); foco()
  const paginas = [], pega = (i) => (paginas[i] ??= (async () => {
    const tela = $('.monitor__tela', mons[i]), img = new Image(); img.className = 'monitor__pagina'; img.alt = ''; img.src = tela.dataset.site
    await img.decode(); tela.append(img); img.animate([{ opacity: 0 }, { opacity: 1 }], 300); return img
  })().catch(() => { paginas[i] = null }))
  const toca = () => vez.forEach((a) => (visto && roda ? a.play() : a.pause()))
  const poe = async (i) => {
    at = i; vez.forEach((a) => a.pause()); const velhas = vez; vez = []
    s.style.cssText = mons[i].getAttribute('style')
    mons.forEach((m, k) => { m.dataset.lugar = (k - i + n) % n }); nomes.forEach((a, k) => a.classList.toggle('on', k === i))
    setTimeout(() => velhas.forEach((a) => a.cancel()), 700)
    if (still || !visto) return
    const img = await pega(i); if (at !== i || !img) return
    const anda = $('.monitor__tela', mons[i]), fim = anda.clientHeight - img.offsetHeight
    vez = [img.animate(LEITURA.map(([offset, y]) => ({ offset, transform: `translateY(${fim * y}px)`, easing: 'cubic-bezier(.6,0,.2,1)' })), { duration: VEZ, fill: 'both' })]
    if (largo.matches) vez.push($('i', nomes[i]).animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], { duration: VEZ, easing: 'steps(28)', fill: 'both' }))
    vez[0].onfinish = () => { if (at !== i) return; if (largo.matches && !presa) poe((i + 1) % n); else vez.forEach((a) => a.play()) }
    toca(); if (largo.matches) pega((i + 1) % n)
  }
  poe(0)
  if (!still) new IntersectionObserver(([e]) => { visto = e.isIntersecting; if (visto && !vez.length) poe(at); else toca() }, { threshold: 0.3 }).observe(palco)
  nomes.forEach((a, i) => { for (const k of ['pointerenter', 'focus']) a.addEventListener(k, (e) => { if (e.pointerType === 'touch') return; presa = true; if (i !== at) poe(i) }) })
  const lista = $('.vitrine__lista', s); lista.addEventListener('pointerleave', () => { presa = false }); lista.addEventListener('focusout', () => { presa = false })
  mons.forEach((m, i) => m.addEventListener('click', (e) => { if (largo.matches && i !== at) { e.preventDefault(); poe(i) } })) // o de trás vem para a frente
  if (still) b.parentElement.remove(); else b.addEventListener('click', () => { roda = !roda; b.textContent = roda ? T.stop : T.play; toca() })
  let fila = false; const celular = () => { foco(); if (!largo.matches && !fila) { fila = true; meio(palco, mons, (i) => { if (!largo.matches && i !== at) poe(i) }) } }
  celular(); largo.addEventListener('change', celular)
}
