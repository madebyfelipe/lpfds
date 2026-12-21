// /design: a estante inteira. Cada lombada abre a capa do disco; no celular a pilha fica deitada.
import { $, $$, L, N, T, cor, design, fim, mount, nome, pt, small, still, topo } from './base.js'
import { chapa } from './encarte.js'
import { WORK } from './work.js'

const todos = [
  ...WORK.map((w) => ({ slug: w.id, nome: nome(w), linha: w.line[L], tipo: w.kind[L], href: w.kase ? `/design/${w.kase}` : `/#${w.id}`, capa: `${N}${w.shots[0][0]}-1800.webp`, mini: `${N}${w.shots[0][0]}-900.webp` })),
  ...design.filter((d) => d.slug !== 'sdr-de-ia').toSorted((a, b) => b.page - a.page).map((d) => ({ slug: d.slug, nome: d.client, linha: d.tagline, tipo: d.category, href: `/design/${d.slug}`, capa: small(d, 1024), mini: small(d, 768) })),
]
const foto = (c, i) => `<img class="estante__foto${c.cor ? ' cor' : ''}" src="${c.src}" style="object-position:${c.pos}" alt="" loading="${i < 6 ? 'eager' : 'lazy'}" decoding="async">`
document.title = `${T.design} | Felipe Silva`
mount(`
${topo(T.design, `<div class="estante"><h1 class="sr">${T.design}</h1>${todos.map((d, i) => `<a href="${d.href}" style="${cor(d.slug)};--i:${i}" data-i="${i}">${foto(chapa(d.slug), i)}<img class="estante__capa" src="${innerWidth < 900 ? d.mini : d.capa}" alt="" loading="${i < 6 ? 'eager' : 'lazy'}" decoding="async"><span>${d.nome}</span></a>`).join('')}</div>`, `<div class="estante__ficha"><p class="desk__hi"></p><p class="estante__linha"></p><a></a></div>`, 'title--estante')}
${fim}`)

const as = $$('.estante a'), ficha = $('.estante__ficha'); let at = -1, solto = true
const abre = (i) => {
  if (i === at) return
  as[at]?.classList.remove('aberta'); at = i; as[i].classList.add('aberta'); const d = todos[i]
  $('.desk__hi', ficha).textContent = d.nome; $('.estante__linha', ficha).textContent = d.linha; const a = $('a', ficha); a.href = d.href; a.textContent = T.kase
}
abre(0)
let tocou = -1
as.forEach((a, i) => {
  a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { solto = false; abre(i) } })
  a.addEventListener('focus', () => { if (a.matches(':focus-visible')) { solto = false; abre(i) } })
  a.addEventListener('pointerdown', (e) => { tocou = e.pointerType === 'mouse' || at === i ? -1 : i })
  a.addEventListener('click', (e) => { if (tocou === i) { e.preventDefault(); solto = false; abre(i); tocou = -1 } }) // no toque, o primeiro abre e o segundo entra
})
$('.estante').addEventListener('pointerleave', () => { solto = true })
if (!still) { requestAnimationFrame(() => requestAnimationFrame(() => $('.estante').classList.add('in'))); setInterval(() => { if (solto && !document.hidden && scrollY < innerHeight / 2 && matchMedia('(hover: hover)').matches) abre((at + 1) % todos.length) }, 2600) } else $('.estante').classList.add('in')
