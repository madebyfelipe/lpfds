// A arte de cada capa: foto, tratamento de impressão, desenho por cima, tintas; e o que vai impresso (selo e código de barras).
import { CORES } from './cores.js'

// arquivo: [foco x, foco y, zoom]
const FOTO = {
  olho: [.34, .39, 1.04], fio: [.31, .42, 1.06], franja: [.27, .52, 1.04], orelha: [.27, .27, 1.7], gato: [.42, .3, 1.04], carro: [.33, .6, 1.16], tigre: [.36, .42, 1.1], filma: [.25, .38, 1.08],
  loja: [.42, .45, 1.06], terno: [.38, .36, 1.06], cd: [.37, .34, 1.06], tubo: [.36, .36, 1.2], boca: [.24, .52, 1.04], tapete: [.44, .42, 1.06], cao: [.25, .42, 1.04], solda: [.22, .4, 1.16], copo: [.29, .4, 1.08], queda: [.34, .3, 1.06], doce: [.24, .48, 1.04],
}
const MODO = { limpo: 0, reticula: 1, pixel: 2, xerox: 3, fita: 4 }, GRAF = { nada: 0, aneis: 1, grade: 2, estrelas: 3, pulso: 4, cruzes: 5 }
// foto, tratamento, desenho, quanto fica da cor original (0 = só as tintas), caixa deitada (faixa em cima)
export const ARTE = {
  'black-berry': ['olho', 'fita', 'cruzes', .8], 'sdr-de-ia': ['fio', 'pixel', 'nada', 0, 1], 'health-score': ['franja', 'reticula', 'pulso', 0], sonar: ['orelha', 'xerox', 'aneis', 0, 1], 'designers-belt': ['gato', 'limpo', 'estrelas', 1],
  'v4-oliveira': ['carro', 'fita', 'nada', 0, 1], 'grupo-carnevali': ['solda', 'limpo', 'cruzes', .9], estruturart: ['orelha', 'reticula', 'aneis', 0, 1], 'arflam-engenharia': ['tubo', 'fita', 'grade', 0],
  prismapay: ['boca', 'reticula', 'nada', 0, 1], monte: ['loja', 'xerox', 'estrelas', 0], 'rei-das-barras': ['solda', 'reticula', 'grade', 0, 1], 'alves-nabuco': ['terno', 'xerox', 'nada', 0], 'dog-cole': ['cao', 'limpo', 'estrelas', 1, 1],
  'doce-afeto': ['doce', 'limpo', 'nada', 1], 'liz-helena': ['franja', 'xerox', 'estrelas', 0, 1], wisqueria: ['copo', 'fita', 'nada', .75], 'know-how-experience': ['filma', 'reticula', 'cruzes', 0, 1], 'fila-zero': ['olho', 'pixel', 'aneis', 0],
  'vikings-school': ['tigre', 'xerox', 'nada', 0, 1], ivoei: ['queda', 'limpo', 'cruzes', .85], lotus: ['tigre', 'fita', 'nada', .7], dazz: ['gato', 'pixel', 'estrelas', 0, 1],
  video: ['filma', 'fita', 'nada', 0], paginas: ['carro', 'fita', 'nada', 0], sobre: ['tapete', 'limpo', 'nada', 1], codigo: ['tubo', 'fita', 'grade', .55], contato: ['boca', 'limpo', 'nada', 1], perdida: ['cd', 'pixel', 'cruzes', .8],
}
const TONS = {
  video: '#1a0006,#e61e3c,#ffe9e4',
  'black-berry': '#12052e,#6a2ff0,#e9ff9c', 'sdr-de-ia': '#1d0008,#e21d48,#ffe9dc', 'health-score': '#03101c,#2aa9d8,#f7fffd', sonar: '#0a1408,#8ea800,#f6ffb4', 'designers-belt': '#060b2e,#ff6a24,#ffeec4',
  paginas: '#04050a,#55698f,#f4f8ff', sobre: '#17130c,#a08a63,#fff6e2', codigo: '#020a05,#1ea04a,#e6ffd8', contato: '#2a0a2c,#c86fb6,#ffe9fb', perdida: '#04121a,#3d9fb5,#f2ffff', lotus: '#020a05,#2f9a35,#e3ffd2',
}
const mix = (h, to, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - k) + to * k).toString(16).padStart(2, '0')).join('')}`
const tons = (slug) => { if (TONS[slug]) return TONS[slug]; const f = CORES[slug]?.[0] ?? '#7a7a88'; return [mix(f, 6, .9), f, mix(f, 255, .86)].join() }
export const deitada = (slug) => (ARTE[slug]?.[4] ? ' capa--ps2' : '')
export const arte = (slug) => { const [f, m, g, c] = ARTE[slug]; return `data-arte="${f},${FOTO[f]},${MODO[m]},${GRAF[g]},${c}" data-tons="${tons(slug)}" style="--foto:url(/assets/novo/f-${f}.webp)"` }

// o selo da caixa: a letra é o tipo de trabalho
export const selo = (tipo) => `<span class="selo" aria-hidden="true"><i>${tipo}</i><b>${tipo[0]}</b><i>Felipe</i></span>`
// código 39 de verdade: um leitor lê o endereço do projeto
const C39 = { 0: 'nnnwwnwnn', 1: 'wnnwnnnnw', 2: 'nnwwnnnnw', 3: 'wnwwnnnnn', 4: 'nnnwwnnnw', 5: 'wnnwwnnnn', 6: 'nnwwwnnnn', 7: 'nnnwnnwnw', 8: 'wnnwnnwnn', 9: 'nnwwnnwnn', A: 'wnnnnwnnw', B: 'nnwnnwnnw', C: 'wnwnnwnnn', D: 'nnnnwwnnw', E: 'wnnnwwnnn', F: 'nnwnwwnnn', G: 'nnnnnwwnw', H: 'wnnnnwwnn', I: 'nnwnnwwnn', J: 'nnnnwwwnn', K: 'wnnnnnnww', L: 'nnwnnnnww', M: 'wnwnnnnwn', N: 'nnnnwnnww', O: 'wnnnwnnwn', P: 'nnwnwnnwn', Q: 'nnnnnnwww', R: 'wnnnnnwwn', S: 'nnwnnnwwn', T: 'nnnnwnwwn', U: 'wwnnnnnnw', V: 'nwwnnnnnw', W: 'wwwnnnnnn', X: 'nwnnwnnnw', Y: 'wwnnwnnnn', Z: 'nwwnwnnnn', '-': 'nwnnnnwnw', '*': 'nwnnwnwnn' }
export const barras = (slug) => {
  let x = 0, d = ''
  for (const c of `*${slug.toUpperCase()}*`) { [...C39[c]].forEach((w, i) => { const l = w === 'w' ? 2.5 : 1; if (i % 2 === 0) d += `M${x} 0h${l}v40h${-l}z`; x += l }); x += 1 }
  return `<span class="barras" aria-hidden="true"><svg viewBox="0 0 ${x - 1} 40" preserveAspectRatio="none"><path d="${d}"/></svg><i>${slug}</i></span>`
}
// a mesma foto em CSS, para a estante: preto e a cor do projeto, ou a cor original
export const chapa = (slug) => { const [f, , , c] = ARTE[slug], [x, y] = FOTO[f]; return { src: `/assets/novo/f-${f}.webp`, pos: `${x * 100}% ${y * 100}%`, cor: c > .5 } }
