import { useEffect, useRef } from 'react'
import { NAME } from './data'

const RAMP = ' .:-=+*#%@'
const DENSE = '@#%&$8*+=WM0B'
const NOISE = '@#%&$8*+=WM0B.:-~'
const STAR = '.:-~\'`'
const RESOLVE = [0.35, 2.95]
const BLAST_S = 2.2
const FADE_S = 0.7
const REPEL = 110
const MAX_SPARKS = 2400
// Escada de linhas, como no original (deslocamento em em por linha).
const LINES = [['FEL', 0], ['IPE', 0.9], ['SIL', 0.35], ['VA', 1.4]]
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'

export default function Intro({ onDone, enterLabel, enterSiteLabel, light }) {
  const cv = useRef(null)
  const go = useRef(null)
  const enter = useRef(() => {})

  useEffect(() => {
    const canvas = cv.current
    const ctx = canvas.getContext('2d')
    const style = getComputedStyle(canvas)
    const paper = style.getPropertyValue('--bg').trim()
    const ink = style.getPropertyValue('--fg').trim()
    const spark = light ? style.getPropertyValue('--accent').trim() : ink
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let W, H, cw, ch, cols, rows, grid, bg, when, seed, raf, t0, blast = null, ptr = null, alive = true
    let band = { next: 3.75, until: 0 }

    const build = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      W = innerWidth; H = innerHeight
      canvas.width = W * dpr; canvas.height = H * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ch = Math.max(7, Math.round(Math.min(W, H * 1.2) / 105))
      ctx.font = `${ch}px ${MONO}`
      cw = ctx.measureText('M').width
      cols = Math.ceil(W / cw); rows = Math.ceil(H / ch)
      // máscara do nome na resolução da grade
      const m = document.createElement('canvas')
      m.width = cols; m.height = rows
      const g = m.getContext('2d', { willReadFrequently: true })
      if ('fontStretch' in g) g.fontStretch = 'expanded'
      g.font = `900 100px "Archivo Variable", sans-serif`
      const aspect = cw / ch // célula não é quadrada: a máscara é desenhada esticada
      const widths = LINES.map(([t, o]) => g.measureText(t).width / 100 + o)
      const em = Math.min((cols * aspect * 0.86) / Math.max(...widths), (rows * 0.94) / (LINES.length * 0.8))
      const totalW = Math.max(...widths) * em
      const x0 = (cols * aspect - totalW) / 2
      const y0 = (rows - LINES.length * 0.8 * em) / 2
      g.save(); g.scale(1 / aspect, 1)
      g.font = `900 ${em}px "Archivo Variable", sans-serif`
      g.fillStyle = '#fff'; g.textBaseline = 'top'
      LINES.forEach(([t, o], i) => g.fillText(t, x0 + o * em, y0 + i * 0.8 * em - em * 0.1))
      g.restore()
      const px = g.getImageData(0, 0, cols, rows).data
      grid = []; bg = []; when = new Float32Array(cols * rows); seed = new Float32Array(cols * rows)
      const waves = Array.from({ length: 4 }, () => [Math.random() * 0.12 + 0.03, Math.random() * 0.12 + 0.03, Math.random() * 6.28, Math.random() * 6.28])
      for (let y = 0; y < rows; y++) {
        let line = '', back = ''
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x
          const v = Math.round((px[i * 4 + 3] / 255) * (RAMP.length - 1))
          line += v === RAMP.length - 1 ? DENSE[((Math.imul(x + 1, 73856093) ^ Math.imul(y + 1, 19349663)) >>> 0) % DENSE.length] : RAMP[v]
          back += Math.random() < 0.045 ? STAR[Math.floor(Math.random() * STAR.length)] : ' '
          let n = 0
          for (const [a, b, c, d] of waves) n += Math.sin(x * a * 0.5 + c) * Math.cos(y * b + d)
          const k = (n / waves.length + 1) / 2
          when[i] = RESOLVE[0] + (RESOLVE[1] - RESOLVE[0]) * Math.min(1, Math.max(0, k * 0.8 + Math.random() * 0.2))
          seed[i] = Math.random()
        }
        grid.push(line); bg.push(back)
      }
    }

    const cell = (i, y, x, t) => {
      const final = grid[y][x] === ' ' ? bg[y][x] : grid[y][x]
      if (reduced || t >= when[i]) return final
      const k = Math.floor(t * 16 + seed[i] * 16)
      const h = ((i * 2654435761 + k * 977) >>> 0) % 1000
      return h < 550 ? NOISE[(h * 7) % NOISE.length] : ' '
    }

    const draw = (now) => {
      raf = requestAnimationFrame(draw)
      const t = (now - t0) / 1000
      if (blast) return drawBlast(now)
      ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = ink; ctx.font = `${ch}px ${MONO}`; ctx.textBaseline = 'top'
      // faixa de glitch depois que o nome assenta
      if (t >= RESOLVE[1] && t >= band.next && !reduced) {
        const n = 2 + Math.floor(Math.random() * 5)
        band = { from: Math.floor(Math.random() * (rows - n)), to: 0, c0: Math.floor(Math.random() * cols * 0.6), shift: (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 4)), until: t + 0.12 + Math.random() * 0.25, next: t + 2 + Math.random() * 3 }
        band.to = band.from + n; band.c1 = band.c0 + Math.floor(cols * (0.15 + Math.random() * 0.35))
      }
      const banding = t < band.until
      const near = []
      for (let y = 0; y < rows; y++) {
        let s = ''
        const inBand = banding && y >= band.from && y < band.to
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x
          if (inBand && x >= band.c0 && x < band.c1) {
            const sx = x - band.shift
            const c = sx >= 0 && sx < cols ? grid[y][sx] : ' '
            s += c === ' ' ? bg[y][x] : DENSE[(i + Math.floor(t * 30)) % DENSE.length]
            continue
          }
          const c = cell(i, y, x, t)
          if (ptr && c !== ' ') {
            const dx = x * cw + cw / 2 - ptr.x, dy = y * ch + ch / 2 - ptr.y
            const d = Math.hypot(dx, dy)
            if (d < REPEL) { near.push([c, x * cw, y * ch, dx, dy, d]); s += ' '; continue }
          }
          s += c
        }
        ctx.fillText(s, 0, y * ch)
      }
      // empurrão em volta do cursor
      for (const [c, x, y, dx, dy, d] of near) {
        const f = ((REPEL - d) / REPEL) ** 1.5 * REPEL * 0.6
        const ux = d > 0.5 ? dx / d : 1, uy = d > 0.5 ? dy / d : 0
        ctx.fillText(c, x + ux * f, y + uy * f)
      }
    }

    const drawBlast = (now) => {
      const r = (now - blast.at) / 1000
      if (r >= BLAST_S) { cancelAnimationFrame(raf); alive && onDone(); return }
      ctx.clearRect(0, 0, W, H)
      const k = Math.max(0, 1 - r / FADE_S)
      if (k > 0) { ctx.globalAlpha = k; ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H) }
      const ease = (1 - Math.exp(-1.6 * r)) / 1.6
      const p = r / BLAST_S
      ctx.globalAlpha = Math.max(0, (0.25 + 0.75 * Math.exp(-6 * p)) * Math.min(1, (1 - p) / 0.35))
      ctx.fillStyle = spark; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      for (const sz of [0.5, 0.8, 1.2, 1.8]) {
        ctx.font = `${Math.round(ch * 1.1 * sz)}px ${MONO}`
        for (const s of blast.sparks) {
          const g = 1 + (s.grow - 1) * Math.min(1, p * 1.6)
          const pick = [0.5, 0.8, 1.2, 1.8].reduce((a, b) => (Math.abs(b - g) < Math.abs(a - g) ? b : a))
          if (pick === sz) ctx.fillText(s.ch, s.x + s.vx * ease, s.y + s.vy * ease)
        }
      }
      ctx.globalAlpha = 1; ctx.textAlign = 'left'; ctx.textBaseline = 'top'
    }

    enter.current = (ex, ey) => {
      if (blast) return
      dispatchEvent(new Event('intro-enter')) // a cena começa o voo dos cards junto com a explosão
      if (reduced) { onDone(); return }
      const t = (performance.now() - t0) / 1000
      const diag = Math.hypot(W, H)
      const name = [], back = []
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const c = cell(y * cols + x, y, x, Math.max(t, RESOLVE[1]))
        if (c === ' ') continue
        const px = x * cw + cw / 2, py = y * ch + ch / 2
        const dx = px - ex, dy = py - ey, d = Math.hypot(dx, dy) || 1
        const a = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.5
        const v = (0.12 + 0.5 * (1 - d / diag) ** 2 + Math.random() * 0.18) * diag
        const s = { ch: c, x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, grow: Math.random() < 0.3 ? 1 + Math.random() * 1.6 : 0.4 + Math.random() * 0.5 }
        ;(grid[y][x] === ' ' ? back : name).push(s)
      }
      const sparks = name.length > MAX_SPARKS ? name.sort(() => Math.random() - 0.5).slice(0, MAX_SPARKS) : name.concat(back.sort(() => Math.random() - 0.5).slice(0, MAX_SPARKS - name.length))
      blast = { at: performance.now(), sparks }
      if (go.current) go.current.style.opacity = '0'
      canvas.parentElement.classList.add('name-intro--entering')
    }

    const onMove = (e) => {
      ptr = { x: e.clientX, y: e.clientY }
      if (go.current && !blast && e.pointerType !== 'touch') {
        const halfW = go.current.offsetWidth / 2 + 4, halfH = go.current.offsetHeight / 2 + 4
        const x = Math.max(halfW, Math.min(e.clientX, innerWidth - halfW))
        const y = Math.max(halfH, Math.min(e.clientY, innerHeight - halfH))
        go.current.classList.add('name-intro__go--following')
        go.current.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`
        go.current.style.opacity = '1'
      }
    }
    const onLeave = () => { ptr = null; if (go.current) go.current.style.opacity = '0' }
    const onResize = () => build()

    document.fonts.load('900 100px "Archivo Variable"').finally(() => {
      if (!alive) return
      build(); t0 = performance.now(); raf = requestAnimationFrame(draw)
    })
    addEventListener('resize', onResize)
    addEventListener('pointermove', onMove)
    document.addEventListener('pointerleave', onLeave)
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      removeEventListener('resize', onResize)
      removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [onDone, light])

  return (
    <div
      className="name-intro"
      role="button"
      tabIndex={0}
      aria-label={`${NAME}. ${enterSiteLabel}`}
      ref={(e) => e?.focus()}
      onClick={(e) => enter.current(e.clientX, e.clientY)}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && enter.current(innerWidth / 2, innerHeight / 2)}
    >
      <canvas ref={cv} className="name-intro__canvas" />
      <span ref={go} className="name-intro__go">{enterLabel}</span>
    </div>
  )
}
