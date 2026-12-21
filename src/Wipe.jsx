import { useEffect, useLayoutEffect, useRef } from 'react'

const SET = '#%@&8$0=+*:.'
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) }
const tap = { x: 0.5, y: 0.5 }
addEventListener('pointerdown', (e) => { tap.x = e.clientX / innerWidth; tap.y = e.clientY / innerHeight }, { capture: true, passive: true })

// Troca de página: a tela nova já está lá embaixo, viva e clicável; uma camada de caracteres se abre a partir do toque.
// Navegar de novo no meio só recomeça a abertura do ponto novo, sem fila e sem espera.
export default function Wipe({ route, skip, light }) {
  const ref = useRef(null), first = useRef(true), stop = useRef(null)
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return }
    if (skip() || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    stop.current?.()
    const c = ref.current, g = c.getContext('2d'), W = innerWidth, H = innerHeight
    const cw = W < 760 ? 15 : 22, ch = Math.round(cw * 1.3), cols = Math.ceil(W / cw), rows = Math.ceil(H / ch), dpr = Math.min(1.5, devicePixelRatio || 1)
    c.width = W * dpr; c.height = H * dpr; g.scale(dpr, dpr)
    const cs = getComputedStyle(c), bg = cs.getPropertyValue('--bg').trim() || '#000', ink = cs.getPropertyValue('--fg').trim(), red = cs.getPropertyValue('--accent').trim()
    g.font = `600 ${Math.round(ch * 0.78)}px ui-monospace, Menlo, Consolas, monospace`
    g.textAlign = 'center'; g.textBaseline = 'middle'
    const ox = tap.x * W, oy = tap.y * H, far = Math.max(Math.hypot(ox, oy), Math.hypot(W - ox, oy), Math.hypot(ox, H - oy), Math.hypot(W - ox, H - oy))
    let raf = 0, t0 = 0
    c.dataset.on = ''
    const paint = (u) => {
      g.clearRect(0, 0, W, H)
      const front = u * 1.35, tick = Math.floor(u * 16)
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const i = y * cols + x, n = hash(i + 1), px = (x + 0.5) * cw, py = (y + 0.5) * ch
        const left = Math.hypot(px - ox, py - oy) / far + n * 0.3 - front // > 0: ainda coberta
        if (left < 0) continue
        g.fillStyle = bg; g.fillRect(x * cw, y * ch, cw + 0.5, ch + 0.5)
        if (left > 0.42) continue
        g.fillStyle = left < 0.09 ? red : ink; g.globalAlpha = 1 - left / 0.42
        g.fillText(SET[Math.min(11, Math.floor(hash(i + tick * 31) * 7 + left * 12))], px, py)
        g.globalAlpha = 1
      }
    }
    const end = () => { cancelAnimationFrame(raf); delete c.dataset.on; stop.current = null }
    const frame = (now) => { t0 ||= now; const u = (now - t0) / 520; if (u >= 1) return end(); paint(1 - (1 - u) ** 1.7); raf = requestAnimationFrame(frame) }
    paint(0); raf = requestAnimationFrame(frame)
    stop.current = end
  }, [route]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stop.current?.(), [])
  return <canvas ref={ref} className="wipe" aria-hidden="true" data-light={light || undefined} />
}
