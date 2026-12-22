// A caixa de cada produto, com as telas que se desenham, a conversa e as flores. Usada na home e em /coding.
import { $, $$, L, N, T, live, lombo, lotus, nome, pt, still } from './base.js'
import { capas } from './capa.js'
import { screen } from './draw.js'
import { arte, barras, deitada, selo } from './encarte.js'
import { LOGO } from './logo-lotus.js'
import { props } from './props.js'

// falas tiradas da demonstração da própria página do produto
const CHAT = [['', 'Oi! Vi o anúncio de vocês. Atendem clínicas?'], ['sdr', 'Atendemos sim! Quantos atendimentos vocês fazem por mês?'], ['', 'Uns 400, mais ou menos.'], ['sdr', 'Perfeito. Tenho horário amanhã às 14:30 com nosso consultor. Confirmo para você?'], ['ok', '<b>Demo com Marina, 14:30</b><span>Confirmado pelo WhatsApp</span>']]
const fone = (w) => w.chat ? `<div class="fone papo" lang="pt-BR"><div class="papo__topo">SDR AI</div><div class="papo__fala">${CHAT.map(([c, t]) => `<p class="${c}">${t}</p>`).join('')}</div></div>`
  : w.capa === 'bb' ? `<div class="fone"><img class="phone__under" src="${N}cel-1.webp" width="585" height="1266" alt="" loading="lazy"><img class="phone__piece" src="${N}peca-0.webp" width="537" height="878" alt="" loading="lazy"></div>`
  : `<div class="fone"><img class="espera" src="${N}${w.cel[0]}-720.webp" width="720" height="1558" loading="lazy" alt=""></div>`
// cada projeto é uma caixa: faixa com o nome, a foto impressa nas tintas dele e os aparelhos na frente
const meta = (w) => [w.kase && `<a href="/design/${w.kase}">${T.kase}</a>`, w.link && `<a href="${w.link}" target="_blank" rel="noopener">${w.link.includes('github') ? T.code : T.site}</a>`].filter(Boolean).join('')
export const work = (w) => `<span class="ancora" id="${w.id}"></span>
<article class="capa empilha capa--${w.capa}${deitada(w.id)}">
  ${lombo(nome(w), { tag: 'h2', selo: selo(pt ? 'Produto' : 'Product') })}
  <div class="capa__art" ${arte(w.id)}>
    <canvas class="capa__fundo" aria-hidden="true"></canvas>
    <div class="capa__palco"><div class="tela" data-shots="${w.shots.map((s) => s[0]).join()}" data-id="${w.capa}"><div class="tela__win"><img alt=""><canvas aria-hidden="true"></canvas></div></div></div>
    <canvas class="capa__frente" aria-hidden="true"></canvas>
    <div class="capa__palco">${fone(w)}</div>
    ${barras(w.id)}<canvas class="bicho" data-id="${w.capa}" aria-hidden="true"></canvas>
  </div>
  <div class="desk">
    <div class="desk__me"><p class="desk__hi">${w.line[L]}</p><p class="desk__do">${meta(w)}</p></div>
    <div class="desk__txt"><p>${w.text[L]}</p><p class="desk__stack">${w.stack[L] ?? w.stack}</p></div>
    <details class="desk__mais"><summary>${T.sobreProj}</summary><p>${w.text[L]}</p><p class="desk__stack">${w.stack[L] ?? w.stack}</p></details>
    <div class="abas" role="group" aria-label="${T.case}">${w.shots.map((s, i) => `<button type="button" aria-pressed="${!i}">${s[1][L]}</button>`).join('')}</div>
  </div>
</article>`
// logotipo da Lotus vetorizado a partir do arquivo da marca
export const FLOR = `<span class="ancora" id="lotus"></span><article class="capa empilha capa--lotus">${lombo('Lotus', { tag: 'h2', selo: selo(pt ? 'Marca' : 'Brand') })}
  <div class="capa__art flores">${[0, 1, 2, 3, 4, 5].map((i) => `<img src="${N}flor-${i}.webp" width="1600" height="900" alt="" loading="lazy" decoding="async"${i ? '' : ' class="on"'}>`).join('')}${LOGO}<canvas class="bicho" data-id="lotus" aria-hidden="true"></canvas></div>
  <div class="desk"><div class="desk__me"><p class="desk__hi">${pt ? 'Uma letra carrega a marca.' : 'One letter carries the brand.'}</p><p class="desk__do"><a href="/design/lotus">${T.kase}</a></p></div><div class="desk__txt"><p>${lotus.tagline}</p></div><div class="flores__ctl"><button type="button">${T.stop}</button></div></div></article>`

export function ligar() {
capas($$('.capa .capa__art[data-arte]'), still)
$$('.desk__mais').forEach((d) => d.addEventListener('toggle', () => { const c = d.closest('.capa'); c.style.setProperty('--h', `${c.offsetHeight}px`) }))
props($$('.bicho').map((canvas) => ({ canvas, id: canvas.dataset.id })), still)
// ---------- telas que se desenham e se revezam ----------
const VEZ = 7200
const INK = { bb: '#b79bff', oli: '#ff5c7d', hs: '#e50914', sonar: '#8fbf00', belt: '#ff7a35' }
document.querySelectorAll('.tela').forEach((el) => {
  const capa = el.closest('.capa'), files = el.dataset.shots.split(','), tabs = $$('.abas button', capa), id = el.dataset.id
  const paint = screen(el.querySelector('.tela__win'), INK[id]); capa.style.setProperty('--vez', `${VEZ}ms`)
  let n = -1, auto = !still, left = VEZ, t0 = 0, timer = 0, on = false
  const show = (i) => { n = i; tabs.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); paint(files[i], still) }
  const arm = () => { clearTimeout(timer); if (auto && on) { t0 = performance.now(); timer = setTimeout(() => { left = VEZ; show((n + 1) % files.length); arm() }, left) } }
  tabs.forEach((b, i) => b.addEventListener('click', () => { auto = false; capa.classList.remove('is-auto'); clearTimeout(timer); show(i) }))
  if (still) return show(0)
  capa.classList.add('is-auto', 'is-off')
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting === on) return
    on = e.isIntersecting; capa.classList.toggle('is-off', !on)
    if (on) { if (n < 0) { setTimeout(() => show(0), 320) } arm() } else { clearTimeout(timer); left = Math.max(600, left - (performance.now() - t0)) }
  }, { threshold: 0.35 }).observe(el.closest('.capa__art'))
})

// ---------- Black Berry: o gesto de aprovar, com as telas reais ----------
if ($('.phone__piece')) {
  const under = $('.phone__under'), piece = $('.phone__piece'); let n = 0
  live(under.parentElement, async () => {
    const to = (n + 1) % 4
    await piece.animate([{ transform: 'none' }, { transform: 'translateX(-6%) rotate(-2deg)', offset: 0.25, easing: 'cubic-bezier(.5,0,.8,.4)' }, { transform: 'translateX(150%) rotate(16deg)' }], { duration: 760, easing: 'ease-out', fill: 'forwards' }).finished.catch(() => {})
    n = to; piece.src = `${N}peca-${n}.webp`; await piece.decode().catch(() => {}); piece.getAnimations().forEach((a) => a.cancel())
    under.src = `${N}cel-${(n + 1) % 4}.webp`
  }, 2600)
}
// ---------- SDR: a conversa acontece ----------
if (!still && $('.papo__fala')) {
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
if ($('.flores')) {
  const f = $('.flores'), im = $$('img', f), sym = f.querySelector('g'), b = $('.flores__ctl button'); let n = 0, run = !still
  const beat = () => { const to = (n + 1) % im.length; if (!im[to].complete) return; im[n % im.length].classList.remove('on'); im[to].classList.add('on'); n = to; f.q = (f.q ?? 0) + 90; sym.style.transform = `rotate(${f.q}deg)` }
  live(f, () => run && beat(), 720)
  if (still) b.remove(); else b.addEventListener('click', () => { run = !run; b.textContent = run ? T.stop : T.play })
  im.forEach((i) => { i.loading = 'lazy' })
}
}
