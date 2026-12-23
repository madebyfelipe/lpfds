// Vídeo: uma parede de TVs. O aparelho grande sintoniza um canal por vez, com chuvisco na troca, e a luz dele cai na parede.
// Em /video: os anúncios na parede, os reels num arco que se arrasta e o resto num mosaico. Nada do YouTube carrega antes do clique.
import { $, $$, L, T, aba, cai, fim, mount, still, topo } from './base.js'
import { capas } from './capa.js'
import { arte, barras } from './encarte.js'
import { PLAYLIST, VIDEOS, assiste } from './videos.js'
import { meio } from './vitrine.js'

const DIR = '/assets/video/', VEZ = 5400
const dados = (v) => `href="${assiste(v)}" target="_blank" rel="noopener" data-v="${VIDEOS.indexOf(v)}" aria-label="${T.assistir} ${v.nome[L]}, ${v.tipo[L]}, ${v.tempo}"`
export const fita = (v) => `<a class="fita" ${dados(v)} style="--ar:${v.ar}"><span class="monitor__vidro"><span class="fita__tela"><img src="${DIR}${v.id}.webp" loading="lazy" decoding="async" alt=""><i class="fita__quadros"></i><i class="fita__play"></i></span></span><strong>${v.nome[L]}</strong><span>${v.tipo[L]}<b>${v.tempo}</b></span></a>`
const canal = (v, i) => `<li style="--i:${i}"><a class="canal" ${dados(v)}><span class="monitor__vidro"><span class="fita__tela"><img src="${DIR}${v.id}.webp" loading="lazy" decoding="async" alt=""></span></span></a></li>`
// `cab` é o título da parede; quem abre a página (home ou /video) diz o que vai nele
export const tv = (lista, cab, cls = '', fora = '') => `<section class="shelf shelf--video tv ${cls}" id="video"><header>${cab}</header>
  <a class="fita tv__mestra" ${dados(lista[0])} style="--ar:${lista[0].ar}"><span class="monitor__vidro"><span class="fita__tela"><i class="fita__quadros"></i><canvas aria-hidden="true"></canvas><i class="fita__play"></i></span></span></a>
  <div class="tv__ficha"><p class="tv__nome"><strong></strong><span></span></p><p class="desk__do"><a class="tv__assiste" ${dados(lista[0])}>${T.assistir}</a>${still ? '' : `<button class="botao" type="button">${T.stop}</button>`}${cls ? '' : `<a href="/video">${T.todosVideos}</a>`}</p></div>
  <ol class="tv__canais" aria-label="${T.canais}">${lista.map(canal).join('')}${fora}</ol>
</section>`
// canal fora do ar: leva para a playlist
const foraDoAr = `<li style="--i:9"><a class="canal canal--fora" href="${PLAYLIST}" target="_blank" rel="noopener"><span class="monitor__vidro"><span class="fita__tela"><b>${T.canal}</b></span></span></a></li>`
const NA_HOME = ['icL8stnrm_E', 'BKuwg8UVlYM', 'jVapSKo16Xs', 'YschL3JsQWs', 'Oh-c3jmC2zg', 'ymOkW5FVwUE', 'vhEMQGFo3d4', 'Yzn9SQHUGac', 'ZWuZAlmrP14']
export const naHome = () => tv(NA_HOME.map((id) => VIDEOS.find((v) => v.id === id)), `${cai(T.video)}<p>${T.videoText}</p>`)

const imagem = new Map(), quadros = (v) => { if (!imagem.has(v.id)) { const i = new Image(); i.src = `${DIR}${v.id}-g.webp`; imagem.set(v.id, i.decode().then(() => i, () => null)) } return imagem.get(v.id) }
const corre = async (f, sim) => { f.quer = sim; if (sim) { const i = await quadros(VIDEOS[f.dataset.v]); if (!i) return; $('.fita__quadros', f).style.backgroundImage = `url(${i.src})` } f.classList.toggle('corre', f.quer) }

function ligaTv(s) {
  const mestra = $('.tv__mestra', s), tela = $('.fita__tela', mestra), q = $('.fita__quadros', mestra), cv = $('canvas', mestra), g = cv.getContext('2d'), canais = $$('.canal[data-v]', s), nome = $('.tv__nome strong', s), tipo = $('.tv__nome span', s), assisteJa = $('.tv__assiste', s), b = $('.tv__ficha button', s)
  const toque = matchMedia('(hover: none)').matches
  let at = -1, visto = false, roda = !still, presa = false, timer = 0, t0 = 0, falta = VEZ, ruido = 0
  // chuvisco em blocos, com a faixa que desce; dura o que a imagem levar para chegar, no mínimo uns quadros
  cv.width = 54; cv.height = 96
  const chia = () => { const d = g.createImageData(54, 96), y0 = Math.random() * 96; for (let i = 0; i < 54 * 96; i++) { const y = (i / 54) | 0, v = Math.random() * (Math.abs(y - y0) < 9 ? 255 : 150); d.data.set([v, v, v * 1.08, 255], i * 4) } g.putImageData(d, 0, 0) }
  const luz = (i) => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 1, 1); const [r, gg, bb] = x.getImageData(0, 0, 1, 1).data; s.style.setProperty('--luz-tv', `rgb(${r} ${gg} ${bb})`) }
  const sintoniza = async (i) => {
    const v = VIDEOS[canais[i].dataset.v]; at = i; canais.forEach((c, k) => c.classList.toggle('on', k === i))
    for (const a of [mestra, assisteJa]) { a.href = assiste(v); a.dataset.v = canais[i].dataset.v; a.setAttribute('aria-label', canais[i].getAttribute('aria-label')) }
    nome.textContent = v.nome[L]; tipo.textContent = `${v.tipo[L]}, ${v.tempo}`
    if (still) { const im = await quadros(v); if (im && at === i) { q.style.backgroundImage = `url(${im.src})`; luz(im) } return }
    clearInterval(ruido); chia(); ruido = setInterval(chia, 45); mestra.classList.add('chia'); mestra.classList.remove('corre')
    const [im] = await Promise.all([quadros(v), new Promise((ok) => setTimeout(ok, 210))]); if (at !== i) return
    clearInterval(ruido); mestra.classList.remove('chia'); if (im) { q.style.backgroundImage = `url(${im.src})`; luz(im); mestra.classList.add('corre') }
    quadros(VIDEOS[canais[(i + 1) % canais.length].dataset.v])
  }
  const arma = () => { clearTimeout(timer); s.classList.toggle('parada', !(roda && visto && !presa)); if (roda && visto && !presa) { t0 = performance.now(); timer = setTimeout(() => { falta = VEZ; sintoniza((at + 1) % canais.length); arma() }, falta) } }
  const para = () => { clearTimeout(timer); falta = Math.max(500, falta - (performance.now() - t0)); s.classList.add('parada') }
  s.style.setProperty('--vez', `${VEZ}ms`)
  if (still) { s.classList.add('ligada'); sintoniza(0) }
  else new IntersectionObserver(([e]) => { if (e.isIntersecting === visto) return; visto = e.isIntersecting; if (visto) { s.classList.add('ligada'); if (at < 0) sintoniza(0); arma() } else para() }, { threshold: 0.3 }).observe(tela)
  canais.forEach((c, i) => {
    const vai = () => { if (i !== at) { falta = VEZ; sintoniza(i) } }
    if (toque) c.addEventListener('click', (e) => { if (i === at) return; e.preventDefault(); e.stopPropagation(); vai(); arma() }) // no toque, o primeiro sintoniza e o segundo assiste
    else { c.addEventListener('pointerenter', () => { presa = true; vai(); arma() }); c.addEventListener('focus', () => { presa = true; vai(); arma() }) }
  })
  const fila = $('.tv__canais', s), solta = () => { if (presa) { presa = false; falta = VEZ; arma() } }
  fila.addEventListener('pointerleave', solta); fila.addEventListener('focusout', solta)
  b?.addEventListener('click', () => { roda = !roda; b.textContent = roda ? T.stop : T.play; if (roda) arma(); else para() })
}

// reels num arco: cada aparelho gira conforme a distância do meio, e o do meio toca. O mouse arrasta com embalo.
function ligaArco(s) {
  const fila = $('.arco__fila', s), itens = $$('.fita', fila); let raf = 0, visto = false, at = 0
  const dobra = () => { raf = 0; const c = fila.scrollLeft + fila.clientWidth / 2; itens.forEach((e) => { const d = Math.max(-3, Math.min(3, (e.offsetLeft + e.offsetWidth / 2 - c) / e.offsetWidth)); e.style.setProperty('--d', d.toFixed(3)); e.style.zIndex = 9 - Math.round(Math.abs(d) * 2) }) }
  fila.addEventListener('scroll', () => { raf ||= requestAnimationFrame(dobra) }, { passive: true }); new ResizeObserver(dobra).observe(fila)
  const toca = () => itens.forEach((f, i) => { f.classList.toggle('on', i === at); if (!still) corre(f, visto && i === at) })
  const vai = (i, behavior = still ? 'auto' : 'smooth') => { const e = itens[Math.max(0, Math.min(itens.length - 1, i))]; fila.scrollTo({ left: e.offsetLeft + e.offsetWidth / 2 - fila.clientWidth / 2, behavior }) }
  vai(2, 'instant'); dobra(); meio(fila, itens, (i) => { at = i; toca() })
  new IntersectionObserver(([e]) => { visto = e.isIntersecting; toca() }, { threshold: 0.3 }).observe(fila)
  $$('.setas button', s).forEach((b) => b.addEventListener('click', () => vai(at + +b.dataset.anda)))
  let x0 = null, v = 0, ux = 0, ut = 0, andou = false
  fila.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button) return; x0 = ux = e.clientX; ut = e.timeStamp; v = 0; andou = false })
  addEventListener('pointermove', (e) => { if (x0 === null) return; if (!andou && Math.abs(e.clientX - x0) < 6) return; andou = true; fila.classList.add('puxa'); fila.scrollLeft -= e.clientX - ux; v = 0.7 * v + 0.3 * ((ux - e.clientX) / Math.max(1, e.timeStamp - ut)); ux = e.clientX; ut = e.timeStamp })
  addEventListener('pointerup', () => { if (x0 === null) return; x0 = null; if (!andou) return; const c = fila.scrollLeft + fila.clientWidth / 2 + v * 260; let m = 0; itens.forEach((e, i) => { if (Math.abs(e.offsetLeft + e.offsetWidth / 2 - c) < Math.abs(itens[m].offsetLeft + itens[m].offsetWidth / 2 - c)) m = i }); vai(m); setTimeout(() => fila.classList.remove('puxa'), 520) })
  fila.addEventListener('dragstart', (e) => e.preventDefault())
  // clicar num aparelho do lado traz ele para o meio; no do meio, assiste
  itens.forEach((f, i) => { f.addEventListener('click', (e) => { if (andou || i !== at) { e.preventDefault(); e.stopPropagation(); if (!andou) vai(i) } andou = false }); f.addEventListener('focus', () => f.matches(':focus-visible') && vai(i)) })
}

export function ligaFitas() {
  if (!$('.fita')) return
  $$('.tv').forEach(ligaTv); $$('.arco').forEach(ligaArco)
  const soltas = $$('.mosaico .fita')
  if (!still) {
    if (matchMedia('(hover: none)').matches) { const io = new IntersectionObserver((es) => es.forEach((e) => corre(e.target, e.isIntersecting)), { rootMargin: '-20% 0px -20% 0px', threshold: 0.5 }); soltas.forEach((f) => io.observe(f)) }
    else soltas.forEach((f) => { for (const [k, s] of [['pointerenter', true], ['focus', true], ['pointerleave', false], ['blur', false]]) f.addEventListener(k, () => corre(f, s)) })
  }
  // ---------- player ----------
  document.body.insertAdjacentHTML('beforeend', `<dialog class="player" aria-label="${T.video}"><div class="monitor__vidro"><div class="player__tela"></div></div><p><strong></strong><span></span></p><p class="player__ctl"><button type="button" class="botao" data-v="-1">${T.prev}</button><button type="button" class="botao" data-v="1">${T.nextImg}</button><a class="botao" target="_blank" rel="noopener">YouTube</a><button type="button" class="botao botao--cor" data-v="0" autofocus>${T.close}</button></p></dialog>`)
  const d = $('.player'), tela = $('.player__tela', d); let n = 0
  const abre = (i) => {
    n = (i + VIDEOS.length) % VIDEOS.length; const v = VIDEOS[n], f = document.createElement('iframe')
    d.style.setProperty('--ar', v.ar); f.title = `${v.nome[L]}, ${v.tipo[L]}`; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin'
    f.src = `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&playsinline=1&hl=${L}`; tela.replaceChildren(f)
    $('strong', d).textContent = v.nome[L]; $('span', d).textContent = `${v.tipo[L]}, ${v.tempo}`; $('a', d).href = assiste(v)
  }
  document.addEventListener('click', (e) => {
    const f = e.target.closest('a[data-v]'); if (!f || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return
    e.preventDefault(); abre(+f.dataset.v); d.showModal(); dispatchEvent(new CustomEvent('video', { detail: true })) // a música do site para
  })
  d.addEventListener('click', (e) => { const v = e.target.dataset?.v; if (v === '0' || e.target === d) d.close(); else if (v) abre(n + +v) })
  d.addEventListener('close', () => { tela.replaceChildren(); dispatchEvent(new CustomEvent('video', { detail: false })) })
}

export const pagina = () => {
  aba(T.video)
  const [anuncios, reels, resto] = [0, 1, 2].map((i) => VIDEOS.filter((v) => v.grupo === i))
  const setas = `<p class="setas"><button type="button" data-anda="-1" aria-label="${T.prev}"></button><button type="button" data-anda="1" aria-label="${T.nextImg}"></button></p>`
  mount(`${topo(T.video, `<div class="capa__art" ${arte('video')}><canvas class="capa__fundo" aria-hidden="true"></canvas>${barras('video')}</div><h1 class="sr">${T.video}</h1>`, `<div class="desk__me"><p class="desk__hi">${T.videoText}</p></div><p class="desk__do"><a href="#pecas">${T.assistir}</a><a href="${PLAYLIST}" target="_blank" rel="noopener">${T.canal}</a></p>`, 'title--foto')}
<main id="pecas">${tv(anuncios, cai(T.grupos[0]), 'tv--pagina', foraDoAr)}
<section class="shelf shelf--video shelf--v1 arco"><header>${cai(T.grupos[1])}${setas}</header><div class="arco__fila">${reels.map(fita).join('')}</div></section>
<section class="shelf shelf--video shelf--v2 mosaico"><header>${cai(T.grupos[2])}</header><div class="mosaico__grade">${resto.map(fita).join('')}</div></section></main>${fim}`)
  capas($$('.title .capa__art[data-arte]'), still); ligaFitas()
}
