// Menu de projetos da home: grupos na horizontal, projetos na vertical, prévia ao lado. Todo item é um link comum.
import { $, $$, L, N, T, cor, design, nome, pt, small } from './base.js'
import { WORK } from './work.js'

const de = (d) => ({ slug: d.slug, nome: d.client, tipo: d.category, linha: d.tagline, href: `/design/${d.slug}`, foto: small(d, 768), mini: `/assets/design/${d.slug}/cover-128.webp` })
const marcas = design.filter((d) => !d.page)
const GRUPOS = [
  { id: 'produtos', nome: T.gProd, itens: WORK.map((w) => ({ slug: w.id, nome: nome(w), tipo: w.kind[L], linha: w.line[L], href: `#${w.id}`, foto: `${N}${w.shots[0][0]}-900.webp`, mini: `${N}capa-${w.capa}.webp` })) },
  { id: 'paginas', nome: T.pages, itens: design.filter((d) => d.page && d.slug !== 'sdr-de-ia').map(de) },
  { id: 'marca', nome: T.brand, itens: marcas.map(de) },
]
export const total = GRUPOS.reduce((s, g) => s + g.itens.length, 0)
const linha = (d, i) => `<li style="--i:${i}"><a href="${d.href}" data-i="${i}" style="${cor(d.slug)}"><img src="${d.mini}" width="56" height="56" alt="" loading="lazy" decoding="async"><strong>${d.nome}</strong><span>${d.tipo}</span></a></li>`
export const seletor = () => `<section class="seletor" id="projetos" aria-labelledby="sel-t">
  <header><h2 id="sel-t">${T.design}</h2><p>${T.selTexto(total)}</p></header>
  <div class="seletor__abas" role="tablist" aria-label="${T.selGrupos}">${GRUPOS.map((g, i) => `<button type="button" role="tab" id="aba-${g.id}" aria-controls="sel-lista" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${g.nome}<small>${g.itens.length}</small></button>`).join('')}</div>
  <div class="seletor__corpo"><ul id="sel-lista" role="tabpanel" aria-labelledby="aba-produtos"></ul>
    <div class="seletor__previa" aria-hidden="true"><div class="seletor__tela"><img alt=""></div><p class="seletor__linha"></p></div></div>
</section>`

export function ligaSeletor() {
  const raiz = $('.seletor'), abas = $$('[role=tab]', raiz), lista = $('#sel-lista'), tela = $('.seletor__tela', raiz), txt = $('.seletor__linha', raiz), previa = $('.seletor__previa', raiz)
  let g = 0, at = -1, pedido = 0; const lembra = GRUPOS.map(() => 0)
  const escolhe = async (i) => {
    const d = GRUPOS[g].itens[i]; if (i === at) return
    at = lembra[g] = i; $$('a', lista).forEach((a, k) => a.classList.toggle('on', k === i))
    previa.style.cssText = cor(d.slug); txt.textContent = d.linha
    const eu = ++pedido, im = new Image(); im.src = d.foto; im.alt = ''; await im.decode().catch(() => {}); if (eu !== pedido) return
    im.className = 'entra'; tela.append(im); while (tela.children.length > 2) tela.firstChild.remove()
  }
  const grupo = (i, lado = 1) => {
    g = i; at = -1; abas.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1 })
    lista.setAttribute('aria-labelledby', abas[i].id); lista.style.setProperty('--lado', lado); lista.classList.toggle('folgado', GRUPOS[i].itens.length < 7); lista.innerHTML = GRUPOS[i].itens.map(linha).join(''); escolhe(lembra[i])
  }
  abas.forEach((b, i) => {
    b.addEventListener('click', () => i !== g && grupo(i, Math.sign(i - g)))
    b.addEventListener('keydown', (e) => { const p = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (p) { e.preventDefault(); const n = (i + p + abas.length) % abas.length; grupo(n, p); abas[n].focus() } else if (e.key === 'ArrowDown') { e.preventDefault(); $$('a', lista)[at].focus() } })
  })
  const alvo = (e) => e.target.closest('a')
  lista.addEventListener('pointerover', (e) => { const a = alvo(e); if (a && e.pointerType === 'mouse') escolhe(+a.dataset.i) })
  lista.addEventListener('focusin', (e) => { const a = alvo(e); if (a) escolhe(+a.dataset.i) })
  lista.addEventListener('keydown', (e) => {
    const as = $$('a', lista), v = { ArrowDown: 1, ArrowUp: -1 }[e.key], h = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (v) { e.preventDefault(); const n = at + v; if (n < 0) abas[g].focus(); else as[Math.min(n, as.length - 1)].focus() }
    else if (h) { e.preventDefault(); const n = (g + h + abas.length) % abas.length; grupo(n, h); $$('a', lista)[at].focus() }
  })
  grupo(0)
}
