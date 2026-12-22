// A faixa do site: começa desligada, só baixa quando alguém liga, e segue tocando de uma página para outra.
import { pt, still } from './base.js'
const VOLTA = 45.17646258503402, BORDA = 0.25 // o mp3 sobra dos dois lados, então a emenda do loop nunca encosta no silêncio do arquivo
const b = document.createElement('button')
b.className = 'som'; b.type = 'button'
b.innerHTML = `<i aria-hidden="true"><s></s><s></s><s></s><s></s></i><span>${pt ? 'Som' : 'Sound'}</span>`
b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', pt ? 'Música de fundo' : 'Background music')
let ctx, vol, olho, carga, zero = 0, ligado = false
const riscos = [...b.querySelectorAll('s')], guarda = (v) => { try { v ? sessionStorage.setItem('som', v) : sessionStorage.removeItem('som') } catch { /* sem armazenamento, só não lembra */ } }
const onde = () => (((ctx.currentTime - zero) % VOLTA) + VOLTA) % VOLTA
const prepara = (de) => (carga ??= (async () => {
  ctx = new (window.AudioContext ?? window.webkitAudioContext)()
  const som = await fetch('/assets/som/jungle.mp3').then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer() }).then((a) => ctx.decodeAudioData(a))
  const s = ctx.createBufferSource(); s.buffer = som; s.loop = true; s.loopStart = BORDA; s.loopEnd = BORDA + VOLTA
  vol = ctx.createGain(); vol.gain.value = 0; olho = ctx.createAnalyser(); olho.fftSize = 512; olho.smoothingTimeConstant = 0.6
  s.connect(olho); olho.connect(vol); vol.connect(ctx.destination)
  const p = de ? (de.pos + (Date.now() - de.hora) / 1000) % VOLTA : 0
  s.start(0, BORDA + p); zero = ctx.currentTime - p
})())
const pinta = () => {
  if (!ligado) return riscos.forEach((r) => { r.style.scale = '' })
  const f = new Uint8Array(olho.frequencyBinCount); olho.getByteFrequencyData(f)
  ;[[0, 2], [3, 8], [14, 36], [60, 130]].forEach(([a, z], k) => { let m = 0; for (let i = a; i <= z; i++) m = Math.max(m, f[i]); riscos[k].style.scale = `1 ${Math.max(0.14, (m / 255) ** 2.2).toFixed(2)}` })
  if (!still && !document.hidden) requestAnimationFrame(pinta)
}
const liga = async (de) => {
  ligado = true; b.setAttribute('aria-pressed', 'true')
  try {
    const p = prepara(de); ctx.resume(); await p // o resume precisa sair dentro do toque
    if (!ligado) return
    ctx.resume(); vol.gain.cancelScheduledValues(0); vol.gain.setTargetAtTime(0.42, ctx.currentTime, 0.5); pinta()
  } catch { carga = null; ligado = false; b.setAttribute('aria-pressed', 'false') }
}
const desliga = () => {
  ligado = false; b.setAttribute('aria-pressed', 'false'); guarda('')
  if (vol) { vol.gain.cancelScheduledValues(0); vol.gain.setTargetAtTime(0, ctx.currentTime, 0.08); setTimeout(() => ligado || ctx.suspend(), 500) }
}
b.onclick = () => (ligado ? desliga() : liga())
document.addEventListener('visibilitychange', () => { if (!ligado || !ctx) return; if (document.hidden) ctx.suspend(); else { ctx.resume(); pinta() } })
addEventListener('pagehide', () => { if (ligado && vol) guarda(JSON.stringify({ pos: onde(), hora: Date.now() })) })
export function som() {
  // mora no menu; com a música ligada e o menu fora da tela, vira etiqueta no canto
  const menu = document.querySelector('.title__nav'), lugar = document.createElement('span')
  lugar.className = 'som__lugar'; lugar.append(b); menu.querySelector('.title__lang').before(lugar)
  new IntersectionObserver(([e]) => b.classList.toggle('som--solto', !e.isIntersecting)).observe(menu)
  let de; try { de = JSON.parse(sessionStorage.getItem('som')) } catch { /* idem */ }
  if (!de) return
  liga(de) // veio de outra página com o som ligado; se o navegador segurar, solta no primeiro toque
  const solta = (e) => { ['pointerdown', 'keydown'].forEach((k) => removeEventListener(k, solta, true)); if (ligado && !b.contains(e.target)) ctx?.resume() }
  ;['pointerdown', 'keydown'].forEach((k) => addEventListener(k, solta, true))
}
