// As telas de um produto: rodízio com a barra em blocos, desenho na frente de quem olha e, no celular, uma câmera que passeia pela tela.
import { $, $$, L, N, T, still } from './base.js'
import { screen } from './draw.js'

export const VEZ = 7200
export const INK = { bb: '#b79bff', oli: '#ff5c7d', hs: '#e50914', sonar: '#8fbf00', belt: '#ff7a35' }

// `dono` recebe as classes de estado; `area` diz quando está na tela; escolher uma aba para o rodízio
export function reveza({ dono, area, win, tabs, files, ink, troca }) {
  const paint = screen(win, ink); dono.style.setProperty('--vez', `${VEZ}ms`)
  let n = -1, auto = !still, left = VEZ, t0 = 0, timer = 0, on = false
  const show = (i) => { n = i; tabs.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); troca?.(i); paint(files[i], still) }
  const arm = () => { clearTimeout(timer); if (auto && on) { t0 = performance.now(); timer = setTimeout(() => { left = VEZ; show((n + 1) % files.length); arm() }, left) } }
  tabs.forEach((b, i) => b.addEventListener('click', () => { auto = false; dono.classList.remove('is-auto'); clearTimeout(timer); show(i) }))
  if (still) { show(0); return () => n }
  dono.classList.add('is-auto', 'is-off')
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting === on) return
    on = e.isIntersecting; dono.classList.toggle('is-off', !on)
    if (on) { if (n < 0) setTimeout(() => show(0), 320); arm() } else { clearTimeout(timer); left = Math.max(600, left - (performance.now() - t0)) }
  }, { threshold: 0.35 }).observe(area)
  return () => Math.max(0, n)
}

// quem não tem roteiro próprio (`telas`) usa as telas e legendas da caixa da home
export const lista = (w) => w.telas ?? w.shots.map(([f, leg]) => [f, null, leg, null, [28, 34, 78, 58]])
export const telas = (w) => `<section class="telas" id="telas"><header><h2>${T.telas}</h2>${w.telas ? `<p>${T.telasDemo}</p>` : ''}</header>
  <div class="telas__corpo"><ol class="telas__lista abas">${lista(w).map(([, et, t, d], i) => `<li><button type="button" aria-pressed="${!i}">${et ? `<i>${et[L]}</i>` : ''}<strong>${t[L]}</strong>${d ? `<span><span>${d[L]}</span></span>` : ''}</button></li>`).join('')}</ol>
  <div class="telas__aparelho${w.cel ? ' com-cel' : ''}"><button type="button" class="monitor__vidro" aria-label="${T.amplia}"><span class="telas__janela"><span class="tela__win"><img alt=""><canvas aria-hidden="true"></canvas></span></span></button>${w.cel ? `<div class="telas__cel"><img class="espera" src="${N}${w.cel[0]}-720.webp" width="720" height="1558" loading="lazy" decoding="async" alt="${w.cel[1][L]}"></div>` : ''}</div></div>
</section>`

export function ligaTelas(w, abre) {
  const s = $('.telas'); if (!s) return
  const itens = lista(w), win = $('.tela__win', s), janela = $('.telas__janela', s), img = $('img', win); let anda = null
  // no celular a tela inteira ficaria ilegível: ela entra ampliada e a câmera vai do primeiro ao segundo ponto
  const camera = (i) => {
    anda?.cancel(); anda = null
    const [W, H, w2, h2] = [janela.clientWidth, janela.clientHeight, win.offsetWidth, win.offsetHeight]; if (w2 <= W + 2) return
    const [a, b, c, d] = itens[i][4], em = (x, y) => `translate(${-Math.min(w2 - W, Math.max(0, (x / 100) * w2 - W / 2))}px, ${-Math.min(h2 - H, Math.max(0, (y / 100) * h2 - H / 2))}px)`
    anda = win.animate(still ? [{ transform: em(a, b) }, { transform: em(a, b) }] : [{ transform: em(a, b) }, { transform: em(a, b), offset: 0.38 }, { transform: em(c, d), offset: 0.92 }, { transform: em(c, d) }], { duration: still ? 1 : VEZ, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' })
  }
  const qual = reveza({ dono: s, area: $('.telas__aparelho', s), win, tabs: $$('.telas__lista button', s), files: itens.map((t) => t[0]), ink: INK[w.capa], troca: (i) => { img.alt = `${itens[i][2][L]}. ${itens[i][3]?.[L] ?? ''}`.trim(); camera(i) } })
  $('.monitor__vidro', s).addEventListener('click', () => abre(qual()))
}
