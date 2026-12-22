// Uma página por endereço; cada uma carrega só o que usa.
import { designIndex } from 'virtual:design-index'

const rota = location.pathname.replace(/(\.html)?\/?$/, '').replace(/^\/index$/, '').slice(1), curtas = () => import('./paginas.js')
const paginas = {
  '': () => import('./home.js'),
  design: () => import('./acervo.js'),
  about: () => curtas().then((p) => p.sobre()),
  experience: () => curtas().then((p) => p.trajetoria()),
  coding: () => curtas().then((p) => p.codigo()),
  video: () => import('./video.js').then((p) => p.pagina()),
  contact: () => curtas().then((p) => p.contato()),
}
const slug = rota.match(/^design\/([\w-]+)$/)?.[1]
const pagina = slug && designIndex.some((d) => d.slug === slug) ? import('./projeto.js').then((p) => p.default(slug)) : (paginas[rota] ?? (() => curtas().then((p) => p.perdida())))()
pagina.then(() => import('./som.js')).then((s) => s.som()) // depois da página: o botão entra no menu dela
