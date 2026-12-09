import { useEffect, useRef, useState } from 'react'
import { SECTIONS } from './data'
import { useLanguage } from './language.jsx'
import { coreRadius, metrics, OMEGA, place } from './planets-layout.js'

// Home B (?home=b): sistema planetário em ASCII. Uma esfera no centro e um planeta por seção
// da home (os mesmos de SECTIONS), cada um com <a href> real por cima do canvas: hover, foco
// por teclado e clique abrem a seção. Sem movimento (prefers-reduced-motion) fica parado,
// ainda ASCII e clicável. O laço pausa com a aba oculta ou com uma seção aberta.
const RAMP = ' .:-=+*#%@'
// 9 planetas: as seções da home + About e Contact (que saem dos cantos na B)
const BODIES = [...SECTIONS, { id: 'about', label: 'About' }, { id: 'contact', label: 'Contact' }]

export default function Planets({ open, onGo, light }) {
  const { t } = useLanguage()
  const cv = useRef(null)
  const links = useRef([])
  const [hover, setHover] = useState(-1)
  const hoverRef = useRef(-1)
  hoverRef.current = hover
  const openRef = useRef(open)
  openRef.current = open

  useEffect(() => {
    const canvas = cv.current
    const g = canvas.getContext('2d') // sem canvas: só os links, em posição fixa
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    let W = 0, H = 0, m = null, ch = 9, cw = 5.4, raf = 0, last = performance.now(), time = 0
    let fg = '#ece7dc', accent = '#2ee98a', red = '#ff2a4f'
    const colors = () => {
      const cs = getComputedStyle(canvas)
      fg = cs.getPropertyValue('--fg').trim() || fg
      accent = cs.getPropertyValue('--accent').trim() || accent
      red = cs.getPropertyValue('--glitch-red').trim() || red // vermelho do site nos dois temas
    }
    const size = () => {
      const dpr = Math.min(1.5, devicePixelRatio || 1) // DPR limitado: ASCII não precisa de mais
      W = canvas.clientWidth; H = canvas.clientHeight
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
      g?.setTransform(dpr, 0, 0, dpr, 0, 0)
      m = metrics(W, H)
      ch = m.ch; cw = ch * 0.6
      colors()
    }
    // esfera ASCII: luz de cima/esquerda + faixas de longitude girando
    const sphere = (x0, y0, r, spin, color, alpha, halo) => {
      if (!g || r < 2) return
      g.fillStyle = color
      const R = halo ? r * 1.7 : r
      for (let y = -R; y <= R; y += ch) for (let x = -R; x <= R; x += cw) {
        const d = Math.hypot(x, y)
        if (d > R) continue
        if (d > r) { // halo esparso só no centro
          const h = Math.abs(Math.sin((x * 12.9898 + y * 78.233) * 0.0137) * 43758.5453) % 1
          const fall = (1 - (d - r) / (R - r)) ** 2
          if (h > fall * 0.8) continue
          g.globalAlpha = alpha * fall * 0.6
          g.fillText(RAMP[1 + Math.floor(h * 3)], x0 + x, y0 + y)
          continue
        }
        const nx = x / r, ny = y / r, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))
        const lit = Math.max(0, -0.45 * nx - 0.55 * ny + 0.7 * nz)
        const band = 0.82 + 0.18 * Math.sin((Math.atan2(nx, nz) + spin) * 5)
        g.globalAlpha = alpha
        g.fillText(RAMP[Math.max(1, Math.round((0.22 + 0.78 * lit * band) * (RAMP.length - 1)))], x0 + x, y0 + y)
      }
      g.globalAlpha = 1
    }
    const draw = (now) => {
      // com um planeta em hover/foco as órbitas quase param: alvo fácil de clicar
      time += (Math.min(50, now - last) / 1000) * (hoverRef.current >= 0 ? 0.1 : 1)
      last = now
      const ps = place(m, reduced ? 0.35 : time * OMEGA, BODIES.length)
      const { cx, cy, unit } = m
      if (g) {
        g.clearRect(0, 0, W, H)
        g.font = `${ch}px ui-monospace, Menlo, Consolas, monospace`
        g.textAlign = 'center'; g.textBaseline = 'middle'
        // órbitas pontilhadas em ASCII
        g.fillStyle = fg
        for (const orbit of new Set(ps.map((p) => p.orbit))) {
          const rx = unit * orbit, ry = rx * m.tilt, n = Math.max(24, Math.round(Math.max(rx, ry) / 8))
          g.globalAlpha = ps.some((p) => p.orbit === orbit && p.i === hoverRef.current) ? 0.6 : 0.3
          for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; g.fillText('.', cx + Math.cos(a) * rx, cy + Math.sin(a) * ry) }
        }
        g.globalAlpha = 1
        const back = ps.filter((p) => p.depth <= 0), front = ps.filter((p) => p.depth > 0)
        const body = (p) => sphere(p.x, p.y, p.r * (hoverRef.current === p.i ? 1.2 : 1), time * p.spin, hoverRef.current === p.i ? accent : fg, 0.55 + 0.45 * (p.depth + 1) / 2)
        back.forEach(body)
        sphere(cx, cy, coreRadius(m), time * 0.4, red, 1, true) // globo central vermelho
        front.forEach(body)
      }
      // links reais acompanham os planetas
      for (const p of ps) {
        const a = links.current[p.i]
        if (!a) continue
        a.style.transform = `translate(${p.x}px, ${p.y}px)`
        a.style.setProperty('--r', `${Math.max(12, p.r)}px`)
        a.dataset.label = p.side ?? (p.above ? 'above' : 'below')
        a.style.zIndex = p.depth > 0 ? 3 : 1
      }
    }
    const loop = (now) => {
      raf = 0
      draw(now)
      if (!reduced && !document.hidden && !openRef.current) raf = requestAnimationFrame(loop)
    }
    const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop) } }
    const onResize = () => { size(); kick() }
    size(); kick()
    addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', kick)
    const theme = new MutationObserver(() => { colors(); kick() })
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    canvas._kick = kick
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', kick)
      theme.disconnect()
    }
  }, [])
  // retoma o laço ao voltar para a home e redesenha o destaque parado (movimento reduzido)
  useEffect(() => { cv.current?._kick?.() }, [open, hover, light])

  return (
    <div className={`planets${open ? ' planets--hidden' : ''}`} inert={open}>
      <canvas ref={cv} className="planets__canvas" aria-hidden="true" />
      <nav className="planets__nav" aria-label={t('Main')}>
        {BODIES.map((s, i) => (
          <a key={s.id} ref={(el) => { links.current[i] = el }} className={`planet${hover === i ? ' planet--hover' : ''}`}
            href={`/${s.id}${location.search}`}
            onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(-1)} onFocus={() => setHover(i)} onBlur={() => setHover(-1)}
            onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); onGo(s.id) }}>
            <span className="planet__label">{t(s.label)}</span>
          </a>
        ))}
      </nav>
    </div>
  )
}
