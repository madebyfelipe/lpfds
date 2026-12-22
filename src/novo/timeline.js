import { LOGS } from '../logs.js'
// Início e fim em ano decimal, na mesma ordem das entradas de logs.js (as datas são as de lá).
const SPAN = [[2026.42], [2026.08, 2026.42], [2025.92, 2026.42], [2019], [2024.58, 2025.92], [2024.08, 2024.58], [2023.5, 2024.08], [2018, 2020], [2024, 2025]]
const ICON = ['v4-oliveira', 'know-how-experience', '', '', 'ivoei']
// de baixo para cima: o mais antigo abre a escada
const ORDER = [7, 3, 6, 8, 5, 4, 2, 1, 0]
const FROM = 2018, TO = 2027.4

export function timeline(root, lang, T, still) {
  const d = new Date(), now = d.getFullYear() + (d.getMonth() + d.getDate() / 31) / 12
  const rows = ORDER.map((i, row) => {
    const e = LOGS[lang].experience.entries[i], [role, ...where] = e.head.split(', '), [a, b = now] = SPAN[i]
    return { role, where: where.join(', '), short: where.join(', ').replace(/ \(.*/, ''), meta: e.meta, text: e.text[0] ?? '', a, b, row, icon: ICON[i], left: b - a < 1.2 && b > 2025.5, live: !SPAN[i][1] }
  })
  const years = Array.from({ length: Math.ceil(TO - FROM) }, (_, i) => FROM + i)
  root.innerHTML = `
  <div class="tl__pan" tabindex="0" role="group" aria-label="${T.xp}"><div class="tl__plot" style="--span:${TO - FROM};--rows:${rows.length}">
    ${years.map((y) => `<i class="tl__year" style="--x:${y - FROM}"><b>${y}</b></i>`).join('')}
    <i class="tl__now" style="--x:${now - FROM}"><b>${T.now2}</b></i>
    ${rows.map((r, i) => `<button type="button" class="tl__bar${r.left ? ' is-left' : ''}${r.live ? ' is-live' : ''}${r.b - r.a < 1.6 ? ' is-short' : ''}" data-i="${i}" style="--x:${r.a - FROM};--w:${r.b - r.a};--row:${r.row}"><span class="tl__fill"></span><span class="tl__label">${r.icon ? `<img src="/assets/design/${r.icon}/cover-128.webp" alt="" width="34" height="34" loading="lazy">` : `<em>${r.short[0]}</em>`}<span><strong>${r.short}</strong><small>${r.role}</small></span></span></button>`).join('')}
  </div></div>
  <div class="tl__open" aria-live="polite"></div>
  <ol class="tl__lista">${rows.toSorted((p, q) => q.live - p.live || q.b - p.b || q.a - p.a).map((r) => `<li${r.live ? ' class="is-live"' : ''}>${r.icon ? `<img src="/assets/design/${r.icon}/cover-128.webp" alt="" width="44" height="44" loading="lazy">` : `<em aria-hidden="true">${r.short[0]}</em>`}<div><p class="tl__quando">${r.meta}</p><strong>${r.role}</strong><p>${r.where}</p>${r.text ? `<p class="tl__txt">${r.text}</p>` : ''}</div></li>`).join('')}</ol>`
  const pan = root.querySelector('.tl__pan'), out = root.querySelector('.tl__open'), bars = [...root.querySelectorAll('.tl__bar')]
  const show = (i) => {
    bars.forEach((b, k) => b.setAttribute('aria-pressed', k === i))
    const r = rows[i]
    out.innerHTML = `<p><strong>${r.role}</strong><br>${r.where}</p><p>${r.text || (lang === 'pt' ? 'Formação' : 'Education')}</p><p>${r.meta}</p>`
    if (!still) out.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' })
  }
  // arrastar com o mouse, com embalo; no toque a rolagem nativa já faz isso
  let drag = null, v = 0, raf = 0, moved = false
  const glide = () => { v *= 0.94; pan.scrollLeft -= v; raf = Math.abs(v) > 0.4 ? requestAnimationFrame(glide) : 0 }
  pan.addEventListener('pointerdown', (e) => { moved = false; if (e.pointerType !== 'mouse' || e.button) return; cancelAnimationFrame(raf); raf = 0; drag = e.clientX; v = 0 })
  addEventListener('pointermove', (e) => { if (drag === null) return; const dx = e.clientX - drag; if (!moved && Math.abs(dx) < 4) return; moved = true; pan.classList.add('is-drag'); pan.scrollLeft -= dx; v = v * 0.4 + dx * 0.6; drag = e.clientX })
  addEventListener('pointerup', () => { if (drag === null) return; drag = null; pan.classList.remove('is-drag'); if (moved && !still) glide() })
  pan.addEventListener('dragstart', (e) => e.preventDefault())
  pan.addEventListener('wheel', () => { cancelAnimationFrame(raf); raf = 0 }, { passive: true })
  root.addEventListener('click', (e) => { const b = e.target.closest('.tl__bar'); if (b && !moved) show(+b.dataset.i) })
  show(rows.length - 1)
  // entra varrendo de 2018 até hoje, e cada barra cresce quando a vez dela chega
  const end = () => pan.scrollWidth - pan.clientWidth
  if (still) { root.classList.add('is-on'); pan.scrollLeft = end(); return }
  let sweep = 0
  const stop = () => { cancelAnimationFrame(sweep); sweep = 0 }
  for (const t of ['pointerdown', 'wheel', 'keydown', 'touchstart']) pan.addEventListener(t, stop, { passive: true })
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return
    io.disconnect(); root.classList.add('is-on')
    let t0 = 0
    const step = (t) => { t0 ||= t; const p = Math.min(1, (t - t0) / 1900), k = p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2; pan.scrollLeft = end() * k; sweep = p < 1 ? requestAnimationFrame(step) : 0 }
    sweep = requestAnimationFrame(step)
  }, { threshold: 0.35 }).observe(root)
}
