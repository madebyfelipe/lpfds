import { useEffect, useRef } from 'react'

// Glitch do menu: no hover (ou sempre, no título) troca letras por glifos e desloca
// camadas vermelha/ciano em rajadas curtas. Troca de texto = scramble out + resolve.
const GLYPHS = '█▓▒░▚▞▌▐■□#%&@$*/\\<>[]{}=+_01'
const FRAME = [30, 90]
const BURST = [140, 360]
const PAUSE = { hover: [250, 900], always: [1200, 3500] }
export const OUT_MS = 260
export const IN_MS = 520
export const STEP = 40
const rnd = ([a, b]) => a + Math.random() * (b - a)
const glyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const clip = () => {
  const t = Math.random() * 85, h = 8 + Math.random() * 40
  return `inset(${t}% 0 ${Math.max(0, 100 - t - h)}% 0)`
}

export default function Glitch({ text, spread = false, always = false, hoverRef }) {
  const root = useRef(null)
  const state = useRef({ chars: [...text], active: false, timer: 0, until: 0, busy: false })

  useEffect(() => {
    const el = root.current
    const main = el.querySelector('.glitch__main')
    const layers = [...el.querySelectorAll('.glitch__layer')]
    const s = state.current
    const render = (chars) => {
      const html = spread ? chars.map((c) => `<span>${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('') : esc(chars.join(''))
      main.innerHTML = html
    }
    const renderLayers = () => layers.forEach((l) => (spread ? (l.innerHTML = main.innerHTML) : (l.textContent = s.chars.join(''))))
    const reset = () => {
      render(s.chars)
      layers.forEach((l) => (l.style.cssText = ''))
      main.style.cssText = ''
    }
    const frame = (p = 0.12, amp = 1, mainP = 0.4) => {
      render(s.chars.map((c) => (c !== ' ' && Math.random() < p ? glyph() : c)))
      renderLayers()
      layers.forEach((l, i) => {
        l.style.opacity = '1'
        l.style.clipPath = Math.random() < 0.5 ? 'none' : clip()
        l.style.transform = `translateX(${(i ? 1 : -1) * amp * (0.02 + Math.random() * 0.06)}em)`
      })
      if (Math.random() < mainP) {
        main.style.clipPath = Math.random() < 0.25 ? 'none' : clip()
        main.style.transform = `translateX(${(Math.random() - 0.5) * 0.16 * amp}em)`
      } else main.style.cssText = ''
    }
    const loop = () => {
      const now = performance.now()
      if (now < s.until) { frame(); s.timer = setTimeout(loop, rnd(FRAME)); return }
      reset()
      const wait = rnd(PAUSE[always ? 'always' : 'hover'])
      s.until = now + wait + rnd(BURST)
      s.timer = setTimeout(loop, wait)
    }
    const start = () => {
      if (s.active || reduced()) return
      s.active = true
      s.until = performance.now() + rnd(BURST)
      loop()
    }
    const stop = () => { s.active = false; clearTimeout(s.timer); reset() }
    s.start = start; s.stop = stop
    s.setText = (next) => {
      const chars = [...next]
      if (chars.join('') === s.chars.join('')) return
      if (reduced()) { s.chars = chars; reset(); return }
      clearTimeout(s.timer)
      const t0 = performance.now()
      const out = () => {
        const r = (performance.now() - t0) / OUT_MS
        if (r < 1) { frame(0.25 + 0.75 * r, 1 + 2 * r, 0.8); s.timer = setTimeout(out, STEP); return }
        s.chars = chars
        const t1 = performance.now()
        const order = chars.map((_, i) => (0.6 * i) / Math.max(1, chars.length - 1) + 0.4 * Math.random())
        const inn = () => {
          const e = (performance.now() - t1) / IN_MS
          if (e < 1) {
            frame(0, 3 - 2 * e, 0.6)
            render(chars.map((c, i) => (c !== ' ' && e < order[i] ? glyph() : c)))
            s.timer = setTimeout(inn, STEP)
            return
          }
          reset()
          if (always) { s.until = 0; s.timer = setTimeout(loop, rnd(PAUSE.always)) }
          else if (s.active) loop()
        }
        inn()
      }
      out()
    }
    reset()
    if (always) document.fonts.ready.then(() => start())
    const host = hoverRef?.current ?? el
    if (!always) {
      host.addEventListener('pointerenter', start)
      host.addEventListener('pointerleave', stop)
      host.addEventListener('focus', start)
      host.addEventListener('blur', stop)
    }
    return () => {
      clearTimeout(s.timer)
      host.removeEventListener('pointerenter', start)
      host.removeEventListener('pointerleave', stop)
      host.removeEventListener('focus', start)
      host.removeEventListener('blur', stop)
    }
  }, [spread, always, hoverRef])

  useEffect(() => { state.current.setText?.(text) }, [text])

  return (
    <span ref={root} className={`glitch${spread ? ' glitch--spread' : ''}`} aria-hidden="true">
      {!spread && <span className="glitch__size">{text}</span>}
      <span className="glitch__main" />
      <span className="glitch__layer glitch__layer--red" />
      <span className="glitch__layer glitch__layer--cyan" />
    </span>
  )
}

const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
