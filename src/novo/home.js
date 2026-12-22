// Home: a pintura, os produtos, as páginas, a marca e a trajetória.
import { $, $$, L, T, cai, cena, estante, fim, ligaEstante, mount, still, topo } from './base.js'
import { caixinha, ligaPrateleiras, monitor } from './prateleira.js'
import { FLOR, ligar, work } from './projetos.js'
import { rest } from './base.js'
import { capas } from './capa.js'
import { arte } from './encarte.js'
import { fita, ligaFitas } from './video.js'
import { VIDEOS } from './videos.js'
import { timeline } from './timeline.js'
import { WORK } from './work.js'

mount(`
${topo('Felipe Silva', '<canvas class="title__scene" aria-hidden="true"></canvas><h1 class="sr">Felipe Silva</h1>', `<div class="desk__me"><p class="desk__hi">${T.hi}</p><p class="desk__now">${T.now}</p><p class="desk__do"><a class="so-cel" href="#produtos">${T.verProj}</a><a class="so-desk" href="mailto:alo@madebyfelipe.com.br">${T.mail}</a><a href="/assets/cv/${T.cvFile}.pdf" download>${T.cv}</a></p></div>${estante()}`)}
<main>
  <section id="produtos">${WORK.map(work).join('')}${FLOR}</section>
  <section class="shelf shelf--pages" id="paginas"><header class="shelf__foto"><div class="capa__art" ${arte('paginas')}><canvas class="capa__fundo" aria-hidden="true"></canvas></div>${cai(T.pages)}<p>${T.pagesText}</p></header><div class="trilho">${rest.filter((d) => d.page).map(monitor).join('')}</div></section>
  <section class="shelf shelf--video shelf--v0" id="video"><header>${cai(T.video)}<div><p>${T.videoText}</p><p class="desk__do"><a href="/video">${T.todosVideos}</a></p></div></header><div class="trilho">${VIDEOS.slice(0, 6).map(fita).join('')}</div></section>
  <section class="shelf shelf--brand"><header>${cai(T.brand)}<p>${T.brandText}</p></header><div class="trilho">${rest.filter((d) => !d.page).map(caixinha).join('')}</div></section>
  <section class="xp" id="experiencia">${cai(T.xp)}<div class="tl"></div><p class="tl__hint">${T.hint}</p><p class="desk__do so-cel"><a href="/experience">${T.toda}</a></p></section>
</main>
${fim}`)
const rack = ligaEstante()
cena({ onDisc: rack.open }).then(rack.ligar)
ligar()
ligaPrateleiras()
ligaFitas()
capas($$('.shelf .capa__art'), still)
timeline($('.tl'), L, T, still)
if (location.hash) $(location.hash)?.scrollIntoView()
