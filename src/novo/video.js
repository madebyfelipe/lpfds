// Vídeo: cada peça num aparelho de plástico. O cursor (ou o meio da tela, no toque) corre os quadros; o clique abre o player.
// Nada do YouTube carrega antes do clique.
import { $, $$, L, T, cai, fim, mount, still, topo } from './base.js'
import { capas } from './capa.js'
import { arte, barras } from './encarte.js'
import { PLAYLIST, VIDEOS, assiste } from './videos.js'

const DIR = '/assets/video/'
export const fita = (v) => `<a class="fita" href="${assiste(v)}" target="_blank" rel="noopener" data-v="${VIDEOS.indexOf(v)}" style="--ar:${v.ar}" aria-label="${T.assistir} ${v.nome[L]}, ${v.tipo[L]}, ${v.tempo}"><span class="monitor__vidro"><span class="fita__tela"><img src="${DIR}${v.id}.webp" loading="lazy" decoding="async" alt=""><i class="fita__quadros"></i><i class="fita__play"></i></span></span><strong>${v.nome[L]}</strong><span>${v.tipo[L]}<b>${v.tempo}</b></span></a>`
const setas = `<p class="setas"><button type="button" data-anda="-1" aria-label="${T.prev}"></button><button type="button" data-anda="1" aria-label="${T.nextImg}"></button></p>`

export function ligaFitas() {
  const fitas = $$('.fita'); if (!fitas.length) return
  const corre = (f, sim) => { const q = $('.fita__quadros', f); if (sim) q.style.backgroundImage ||= `url(${DIR}${VIDEOS[f.dataset.v].id}-q.webp)`; f.classList.toggle('corre', sim) }
  if (!still) {
    if (matchMedia('(hover: none)').matches) { const io = new IntersectionObserver((es) => es.forEach((e) => corre(e.target, e.isIntersecting)), { rootMargin: '-20% -28% -20% -28%', threshold: 0.35 }); fitas.forEach((f) => io.observe(f)) }
    else fitas.forEach((f) => { for (const [k, s] of [['pointerenter', true], ['focus', true], ['pointerleave', false], ['blur', false]]) f.addEventListener(k, () => corre(f, s)) })
  }
  // ---------- player ----------
  document.body.insertAdjacentHTML('beforeend', `<dialog class="player" aria-label="${T.video}"><div class="monitor__vidro"><div class="player__tela"></div></div><p><strong></strong><span></span></p><p class="player__ctl"><button type="button" class="botao" data-v="-1">${T.prev}</button><button type="button" class="botao" data-v="1">${T.nextImg}</button><a class="botao" target="_blank" rel="noopener">YouTube</a><button type="button" class="botao botao--cor" data-v="0">${T.close}</button></p></dialog>`)
  const d = $('.player'), tela = $('.player__tela', d); let n = 0
  const abre = (i) => {
    n = (i + VIDEOS.length) % VIDEOS.length; const v = VIDEOS[n], f = document.createElement('iframe')
    d.style.setProperty('--ar', v.ar); f.title = `${v.nome[L]}, ${v.tipo[L]}`; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'
    f.src = `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&playsinline=1&hl=${L}`; tela.replaceChildren(f)
    $('strong', d).textContent = v.nome[L]; $('span', d).textContent = `${v.tipo[L]}, ${v.tempo}`; $('a', d).href = assiste(v)
  }
  document.addEventListener('click', (e) => {
    const f = e.target.closest('.fita'); if (!f || e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault(); abre(+f.dataset.v); d.showModal(); dispatchEvent(new CustomEvent('video', { detail: true })) // a música do site para
  })
  d.addEventListener('click', (e) => { const v = e.target.dataset?.v; if (v === '0' || e.target === d) d.close(); else if (v) abre(n + +v) })
  d.addEventListener('close', () => { tela.replaceChildren(); dispatchEvent(new CustomEvent('video', { detail: false })) })
  $$('.setas').forEach((s) => s.addEventListener('click', (e) => { const p = e.target.dataset.anda, t = s.closest('section').querySelector('.trilho'); if (p) t.scrollBy({ left: p * t.clientWidth * 0.8, behavior: still ? 'auto' : 'smooth' }) }))
}

export const pagina = () => {
  document.title = `${T.video} | Felipe Silva`
  mount(`${topo(T.video, `<div class="capa__art" ${arte('video')}><canvas class="capa__fundo" aria-hidden="true"></canvas>${barras('video')}</div><h1 class="sr">${T.video}</h1>`, `<div class="desk__me"><p class="desk__hi">${T.videoText}</p></div><p class="desk__do"><a href="#pecas">${T.assistir}</a><a href="${PLAYLIST}" target="_blank" rel="noopener">${T.canal}</a></p>`, 'title--foto')}
<main id="pecas">${T.grupos.map((g, i) => `<section class="shelf shelf--video shelf--v${i}"><header>${cai(g)}${setas}</header><div class="trilho">${VIDEOS.filter((v) => v.grupo === i).map(fita).join('')}</div></section>`).join('')}</main>${fim}`)
  capas($$('.title .capa__art[data-arte]'), still); ligaFitas()
}
