import { useEffect, useRef, useState } from 'react'
import { SECTIONS } from './data'
import { useLanguage } from './language.jsx'
import { coreRadius, isMobileStack, metrics, OMEGA, place, stackMetrics } from './planets-layout.js'

// Home B: sistema planetário em ASCII.
// Desktop: esfera vermelha no centro e 9 planetas em órbita (7 seções + About/Contact).
// Celular retrato (até 820px): coluna vertical centralizada com a esfera central no topo
// e os 7 mundos grandes empilhados sem órbita (About/Contact seguem no rodapé).
const RAMP = ' .:-=+*#%@'
// 9 planetas no desktop: as seções da home + About e Contact (que saem dos cantos na B desktop)
const BODIES = [...SECTIONS, { id: 'about', label: 'About' }, { id: 'contact', label: 'Contact' }]

// esfera ASCII: luz de cima/esquerda + faixas de longitude girando
function drawSphere(g, x0, y0, r, spin, color, alpha, ch, cw, { halo = false, haloMul = 1.7, bands = 5, tilt = 0, symmetric = false } = {}) {
  if (!g || r < 2) return
  g.fillStyle = color
  const R = halo ? r * haloMul : r
  const ct = tilt ? Math.cos(tilt) : 1
  const st = tilt ? Math.sin(tilt) : 0
  const yMax = symmetric ? Math.floor(R / ch) * ch : R
  const xMax = symmetric ? Math.floor(R / cw) * cw : R
  for (let y = -yMax; y <= yMax + 0.01; y += ch) for (let x = -xMax; x <= xMax + 0.01; x += cw) {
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
    const rx = tilt ? nx * ct - ny * st : nx
    const band = 0.82 + 0.18 * Math.sin((Math.atan2(rx, nz) + spin) * bands)
    g.globalAlpha = alpha
    g.fillText(RAMP[Math.max(1, Math.round((0.22 + 0.78 * lit * band) * (RAMP.length - 1)))], x0 + x, y0 + y)
  }
  g.globalAlpha = 1
}

function DesktopPlanets({ open, onGo, light }) {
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
        const body = (p) => drawSphere(g, p.x, p.y, p.r * (hoverRef.current === p.i ? 1.2 : 1), time * p.spin, hoverRef.current === p.i ? accent : fg, 0.55 + 0.45 * (p.depth + 1) / 2, ch, cw)
        back.forEach(body)
        drawSphere(g, cx, cy, coreRadius(m), time * 0.4, red, 1, ch, cw, { halo: true }) // globo central vermelho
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

function MobilePlanetsStack({ open, onGo, light }) {
  const { t } = useLanguage()
  const rootRef = useRef(null)
  const scrollRef = useRef(null)
  const heroRef = useRef(null)
  const canvases = useRef([])
  const [hover, setHover] = useState(-1)
  const hoverRef = useRef(-1)
  hoverRef.current = hover
  const openRef = useRef(open)
  openRef.current = open

  // limpa destaque de toque ao navegar para uma seção
  useEffect(() => { if (open) setHover(-1) }, [open])

  useEffect(() => {
    const root = rootRef.current
    const scroller = scrollRef.current
    const motionQuery = matchMedia('(prefers-reduced-motion: reduce)')
    let reduced = motionQuery.matches
    let m = null, dpr = 1, ch = 10, cw = 6, raf = 0, last = performance.now(), time = 0
    let fg = '#ece7dc', accent = '#2ee98a', red = '#ff2a4f'
    let fullPaint = true

    const colors = () => {
      const cs = getComputedStyle(root)
      fg = cs.getPropertyValue('--fg').trim() || fg
      accent = cs.getPropertyValue('--accent').trim() || accent
      red = cs.getPropertyValue('--glitch-red').trim() || red
    }

    const setupCanvas = (el, box) => {
      if (!el) return null
      el.style.width = `${box}px`
      el.style.height = `${box}px`
      el.width = Math.round(box * dpr)
      el.height = Math.round(box * dpr)
      const g = el.getContext('2d')
      g?.setTransform(dpr, 0, 0, dpr, 0, 0)
      return g
    }

    const size = () => {
      dpr = Math.min(1.5, devicePixelRatio || 1)
      m = stackMetrics(innerWidth)
      ch = m.ch
      cw = ch * 0.6
      setupCanvas(heroRef.current, m.heroBox)
      for (const p of m.planets) setupCanvas(canvases.current[p.i], p.box)
      colors()
      fullPaint = true
    }

    const inView = (el, bounds) => {
      if (!el || !bounds) return true
      const r = el.getBoundingClientRect()
      return r.bottom >= bounds.top - 120 && r.top <= bounds.bottom + 120
    }

    const paintOne = (el, box, fn) => {
      const g = el?.getContext('2d')
      if (!g) return
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, box, box)
      g.font = `${ch}px ui-monospace, Menlo, Consolas, monospace`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      fn(g)
    }

    const draw = (now) => {
      const dt = Math.min(50, now - last) / 1000
      last = now
      if (!reduced) time += dt
      const bounds = fullPaint ? null : scroller?.getBoundingClientRect()
      const spinTime = reduced ? 0 : time

      if (inView(heroRef.current, bounds)) {
        const c = m.heroBox / 2
        paintOne(heroRef.current, m.heroBox, (g) => {
          drawSphere(g, c, c, m.heroR, 0.35 + spinTime * 0.35, red, 1, ch, cw, { halo: true, haloMul: m.haloMul, symmetric: true })
        })
      }

      for (const p of m.planets) {
        const el = canvases.current[p.i]
        if (!inView(el, bounds)) continue
        const active = hoverRef.current === p.i
        const c = p.box / 2
        const radius = p.r * (active && !reduced ? 1.04 : 1)
        paintOne(el, p.box, (g) => {
          drawSphere(g, c, c, radius, p.phase + spinTime * p.spin, active ? accent : fg, 1, ch, cw, {
            bands: p.bands,
            tilt: p.tilt,
            symmetric: true,
          })
        })
      }
      fullPaint = false
    }

    const loop = (now) => {
      raf = 0
      draw(now)
      if (!reduced && !document.hidden && !openRef.current) raf = requestAnimationFrame(loop)
    }
    const kick = (paintAll = false) => {
      if (paintAll) fullPaint = true
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop) }
    }
    const onResize = () => { size(); kick(true) }
    const onScroll = () => { if (!reduced) kick(false) }
    const onMotion = () => { reduced = motionQuery.matches; kick(true) }
    const onVisibility = () => { if (!document.hidden) kick(true) }

    size(); kick(true)
    addEventListener('resize', onResize)
    scroller?.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    motionQuery.addEventListener('change', onMotion)
    const theme = new MutationObserver(() => { colors(); kick(true) })
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    root._kick = () => kick(true)

    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('resize', onResize)
      scroller?.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', onVisibility)
      motionQuery.removeEventListener('change', onMotion)
      theme.disconnect()
    }
  }, [])

  useEffect(() => { rootRef.current?._kick?.() }, [open, hover, light])

  return (
    <div ref={rootRef} className={`planets planets--stack${open ? ' planets--hidden' : ''}`} inert={open}>
      <div ref={scrollRef} className="planets__scroll">
        <div className="planets__hero" aria-hidden="true">
          <canvas ref={heroRef} className="planets__sphere" />
        </div>
        <nav className="planets__list" aria-label={t('Main')}>
          {SECTIONS.map((s, i) => (
            <a
              key={s.id}
              className={`planet-card${hover === i ? ' planet-card--active' : ''}`}
              href={`/${s.id}${location.search}`}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover(-1)}
              onPointerDown={() => setHover(i)}
              onPointerCancel={() => setHover(-1)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(-1)}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                e.preventDefault()
                onGo(s.id)
              }}
            >
              <canvas ref={(el) => { canvases.current[i] = el }} className="planet-card__canvas" aria-hidden="true" />
              <span className="planet-card__label">{t(s.label)}</span>
            </a>
          ))}
        </nav>
      </div>
    </div>
  )
}

export default function Planets({ open, onGo, light }) {
  const [mobileStack, setMobileStack] = useState(() => isMobileStack(innerWidth, innerHeight))

  useEffect(() => {
    const onResize = () => setMobileStack(isMobileStack(innerWidth, innerHeight))
    addEventListener('resize', onResize)
    return () => removeEventListener('resize', onResize)
  }, [])

  return mobileStack
    ? <MobilePlanetsStack open={open} onGo={onGo} light={light} />
    : <DesktopPlanets open={open} onGo={onGo} light={light} />
}
