// /about: a ficha do Felipe. Foto que se examina, dados, o que ele usa com a prova ao lado e o resumo da carreira.
import { ABOUT, EMAIL } from '../data.js'
import { LOGS } from '../logs.js'
import { $, $$, L, N, T, cai, design, fim, mount, nome, palavras, pt, still, topo } from './base.js'
import { SPAN } from './timeline.js'
import { WORK } from './work.js'

document.title = `${T.about} | Felipe Silva`
const D = (p, e) => (pt ? p : e), ex = LOGS[L].experience
// TODO retrato: o Felipe ainda não mandou foto; quando chegar, ela abre a ficha
const DADOS = [
  [D('Nome', 'Name'), 'Felipe Silva'],
  [D('Função', 'Role'), 'Web e Product Designer', 'Web and Product Designer'],
  [D('Agora', 'Now'), 'V4 Company, remoto, desde junho de 2026', 'V4 Company, remote, since June 2026'],
  [D('Base', 'Based in'), 'Brasil', 'Brazil'],
  [D('Experiência', 'Experience'), '7 anos, desde 2019', '7 years, since 2019'],
  [D('Idiomas', 'Languages'), 'Português nativo e inglês fluente (C2)', 'Native Portuguese and fluent English (C2)'],
  [D('Formação', 'Education'), 'Informática para Internet, ETEC Fernando Prestes', 'Internet Computing, ETEC Fernando Prestes'],
]
// objetos da foto: posição em % da imagem de 1280x720
const OBJETOS = [
  [50, 19, D('Controle', 'Controller'), D('Videogame é de onde vem o visual deste site, das capas de caixa aos menus.', 'Videogames are where the look of this site comes from, from the box covers to the menus.')],
  [45.5, 50, D('Tocador', 'Music player'), D('Música me acompanha no trabalho. A que toca no botão Som foi feita para este site.', 'Music goes with me through the work. The track behind the Sound button was made for this site.')],
  [73, 32, D('Discos', 'Discs'), D('Gosto de programar o que desenho. Este site é JavaScript puro e WebGL, sem biblioteca de interface nem modelo pronto.', 'I like to code what I design. This site is plain JavaScript and WebGL, with no interface library or template.')],
]
// ---------- o que ele usa, e onde dá para ver ----------
const produto = (id) => { const w = WORK.find((x) => x.id === id); return [nome(w), `/#${id}`] }, peca = (s) => { const d = design.find((x) => x.slug === s); return [d.client, `/design/${s}`] }, casa = (n) => [n, '/experience']
const PROVA = {
  'ML & AI': [], Coding: ['black-berry', 'health-score', 'designers-belt'].map(produto), 'UI/UX': ['black-berry', 'health-score'].map(produto),
  'Art Direction & Branding': ['lotus', 'ivoei', 'vikings-school', 'dazz'].map(peca), 'Web Design & Digital Solutions': ['prismapay', 'grupo-carnevali', 'arflam-engenharia', 'v4-oliveira'].map(peca),
  Growth: [casa('Contu Comunicação')], 'Audiovisual & Motion': [casa('Contu Comunicação'), casa('Agência 2IN1'), casa('iVoei')], Tools: [],
}
const usa = LOGS.en.experience.skills.map((s, i) => ({ id: s.name, nome: ex.skills[i].name, itens: ex.skills[i].items, prova: PROVA[s.name] })).filter((s) => s.prova)
// ---------- carreira em linhas ----------
const agora = new Date(), hoje = agora.getFullYear() + agora.getMonth() / 12
const dura = ([a, b = hoje]) => {
  const m = Math.max(1, Math.round((b - a) * 12)); if (Number.isInteger(a) && b === hoje) return D(`${Math.floor(b - a)} anos`, `${Math.floor(b - a)} years`)
  const y = Math.floor(m / 12), r = m % 12, A = y && D(`${y} ano${y > 1 ? 's' : ''}`, `${y} year${y > 1 ? 's' : ''}`), M = r && D(`${r} ${r > 1 ? 'meses' : 'mês'}`, `${r} month${r > 1 ? 's' : ''}`)
  return [A, M].filter(Boolean).join(D(' e ', ' and '))
}
const casas = ex.entries.slice(0, 7).map((e, i) => { const [papel, ...onde] = e.head.split(', '); return { papel, onde: onde.join(', '), quando: e.meta, texto: e.text[0], tempo: dura(SPAN[i]), vivo: !SPAN[i][1] } })
// a apresentação já está na ficha: aqui entra o jeito de trabalhar, e depois só a segunda frase do primeiro parágrafo
const [quem, abre] = ABOUT[L], anos = quem.slice(quem.indexOf('. ') + 2), [linha1, ...segue] = abre.split(/(?<=\.) /)

mount(`
${topo(T.about, `<div class="ficha__foto"><img src="${N}f-tapete.webp" width="1280" height="720" alt="${D('Carrinho preto, controle transparente, tocador de música, CDs e um chaveiro de estrela sobre um tapete', 'Black toy car, translucent controller, music player, CDs and a star keychain on a carpet')}" fetchpriority="high">
  ${OBJETOS.map(([x, y, n], i) => `<button type="button" class="ponto" data-i="${i}" data-x="${x}" data-y="${y}" aria-pressed="false" aria-controls="exame"><i aria-hidden="true"></i><span>${n}</span></button>`).join('')}
  <p class="exame" id="exame" aria-live="polite">${D('Escolha um objeto para examinar.', 'Pick an object to examine.')}</p></div>`,
  `<h1 class="ficha__frase">${T.hi}</h1><dl>${DADOS.map(([a, p, e = p], i) => `<div style="--i:${i}"><dt>${a}</dt><dd>${D(p, e)}</dd></div>`).join('')}</dl><p class="acoes"><a class="tecla" href="mailto:${EMAIL}">${T.mail}</a><a class="tecla tecla--vaz" href="/assets/cv/${T.cvFile}.pdf" download>${T.cv}</a></p>`, 'title--ficha')}
<main>
  <section class="fala">${palavras(linha1, 'p', 'fala__frase')}<div class="fala__txt"><p>${segue.join(' ')}</p><p>${anos}</p></div></section>
  <section class="arsenal" aria-labelledby="ars-t"><h2 id="ars-t">${T.skills}</h2>
    <div class="arsenal__corpo"><div class="arsenal__abas" role="tablist" aria-orientation="vertical" aria-labelledby="ars-t">${usa.map((s, i) => `<button type="button" role="tab" id="ars-${i}" aria-controls="ars-p" aria-selected="${!i}" tabindex="${i ? -1 : 0}"><span>${s.nome}</span><small>${s.itens.length}</small></button>`).join('')}</div>
    <div class="arsenal__painel" id="ars-p" role="tabpanel" aria-labelledby="ars-0"></div></div></section>
  <section class="carreira" aria-labelledby="car-t">${cai(T.xp).replace('<h2 ', '<h2 id="car-t" ')}<ol>${casas.map((c, i) => `<li class="sobe${c.vivo ? ' vivo' : ''}" style="--i:${i}"><p class="carreira__tempo">${c.tempo}</p><div><h3>${c.papel}</h3><p>${c.onde}</p></div><p>${c.texto}</p><p class="carreira__quando">${c.quando}</p></li>`).join('')}</ol><p class="acoes"><a class="tecla" href="/experience">${D('Abrir a linha do tempo', 'Open the timeline')}</a></p></section>
</main>
${fim}`)

// os pontos ficam em cima do objeto certo em qualquer corte da foto
const foto = $('.ficha__foto'), pontos = $$('.ponto'), exame = $('#exame')
const mira = () => {
  const w = foto.clientWidth, h = foto.clientHeight, k = Math.max(w / 1280, h / 720), [fx, fy] = getComputedStyle($('img', foto)).objectPosition.split(' ').map((v) => parseFloat(v) / 100)
  pontos.forEach((p) => { const x = (w - 1280 * k) * fx + 12.8 * k * p.dataset.x, y = (h - 720 * k) * fy + 7.2 * k * p.dataset.y; p.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; p.classList.toggle('ponto--esq', x > w * 0.62) })
}
new ResizeObserver(mira).observe(foto); mira()
pontos.forEach((p, i) => p.addEventListener('click', () => {
  pontos.forEach((q) => q.setAttribute('aria-pressed', q === p)); exame.innerHTML = `<strong>${OBJETOS[i][2]}</strong> ${OBJETOS[i][3]}`
  if (!still) exame.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0)' }], { duration: 320, easing: 'steps(10)' })
}))

const abas = $$('.arsenal [role=tab]'), painel = $('#ars-p')
const abreGrupo = (i) => {
  const s = usa[i]; abas.forEach((b, k) => { b.setAttribute('aria-selected', k === i); b.tabIndex = k === i ? 0 : -1 }); painel.setAttribute('aria-labelledby', `ars-${i}`)
  painel.innerHTML = `<ul>${s.itens.map((x, k) => `<li style="--i:${k}">${x}</li>`).join('')}</ul>${s.prova.length ? `<p class="arsenal__prova"><span>${D('Onde usei', 'Where I used it')}</span>${s.prova.map(([n, h]) => `<a href="${h}">${n}</a>`).join('')}</p>` : ''}`
}
abas.forEach((b, i) => {
  b.addEventListener('click', () => abreGrupo(i))
  b.addEventListener('keydown', (e) => { const p = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!p) return; e.preventDefault(); const n = (i + p + abas.length) % abas.length; abreGrupo(n); abas[n].focus() })
})
abreGrupo(0)
