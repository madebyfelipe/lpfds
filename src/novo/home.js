// Home: a abertura, a pintura, o menu de projetos, os produtos, as páginas, a marca e a trajetória.
import { abreUmaVez } from './abertura.js'
import { $, $$, L, T, cai, cena, fim, mount, rest, still, topo } from './base.js'
import { capas } from './capa.js'
import { arte } from './encarte.js'
import { caixinha, ligaPrateleiras, monitor } from './prateleira.js'
import { FLOR, ligar, work } from './projetos.js'
import { ligaSeletor, seletor } from './seletor.js'
import { timeline } from './timeline.js'
import { WORK } from './work.js'

const claro = abreUmaVez()
mount(`
${topo('Felipe Silva', '<canvas class="title__scene" aria-hidden="true"></canvas>', `<div class="desk__me"><h1 class="desk__hi">${T.hi}</h1><p class="desk__now">${T.now}</p></div><p class="acoes"><a class="tecla" href="#projetos">${T.vejo}</a><a class="tecla tecla--vaz" href="/contact">${T.fala}</a></p>`, 'title--home')}
<main>
  ${seletor()}
  <section id="produtos">${WORK.map(work).join('')}${FLOR}</section>
  <section class="shelf shelf--pages" id="paginas"><header class="shelf__foto"><div class="capa__art" ${arte('paginas')}><canvas class="capa__fundo" aria-hidden="true"></canvas></div>${cai(T.pages)}<p>${T.pagesText}</p></header><div>${rest.filter((d) => d.page).map(monitor).join('')}</div></section>
  <section class="shelf shelf--brand"><header>${cai(T.brand)}<p>${T.brandText}</p></header><div>${rest.filter((d) => !d.page).map(caixinha).join('')}</div></section>
  <section class="xp" id="experiencia">${cai(T.xp)}<div class="tl"></div><p class="tl__hint">${T.hint}</p></section>
</main>
${fim}`)
claro.then(() => cena({ onDisc: () => $('#projetos').scrollIntoView() })) // a pintura espera a abertura soltar a placa de vídeo
ligaSeletor()
ligar()
ligaPrateleiras()
capas($$('.shelf .capa__art'), still)
timeline($('.tl'), L, T, still)
if (location.hash) $(location.hash)?.scrollIntoView()
