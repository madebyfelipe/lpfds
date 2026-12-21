import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { deathEggCell, planetTexture, PLANET_STYLES } from './planet-textures.js'
import { LIVE_SECTIONS as SECTIONS } from './data'
import { useLanguage } from './language.jsx'
import { coreRadius, isMobileStack, metrics, OMEGA, place, stackMetrics } from './planets-layout.js'

// Home B: planetas ASCII em órbita no desktop e em coluna no celular.
const RAMP = ' .:-=+*#%@'
const BODIES = [...SECTIONS, { id: 'about', label: 'About' }, { id: 'contact', label: 'Contact' }]

// esfera ASCII: luz de cima/esquerda + faixas de longitude girando
export function drawSphere(g, x0, y0, r, spin, color, alpha, ch, cw, { halo = false, haloMul = 1.7, bands = 5, tilt = 0, symmetric = false, dense = 0, dust = 0, model, viewport } = {}) {
  if (!g || r < 2) return
  const previousFont = g.font
  const deathEgg = model === 'death-egg'
  if (deathEgg && !viewport) {
    ch = Math.min(ch, r / 7)
    cw = ch * 0.6
    g.font = `${ch}px ui-monospace, Menlo, Consolas, monospace`
  }
  const lamp = deathEgg ? (g.canvas._eggLamp || color) : color
  g.fillStyle = color
  const globe = model === 'rings' ? r * 0.72 : r
  const R = halo ? r * haloMul : r
  const ct = tilt ? Math.cos(tilt) : 1
  const st = tilt ? Math.sin(tilt) : 0
  const yMax = symmetric ? Math.floor(R / ch) * ch : R
  const xMax = symmetric ? Math.floor(R / cw) * cw : R
  // No close, desenhe só a parte da grade que pode aparecer na tela.
  const j0 = viewport ? Math.max(0, Math.ceil((yMax - y0 - ch) / ch)) : 0
  const i0 = viewport ? Math.max(0, Math.ceil((xMax - x0 - cw) / cw)) : 0
  const j1 = viewport ? Math.min(yMax, viewport.h - y0 + ch) : yMax
  const i1 = viewport ? Math.min(xMax, viewport.w - x0 + cw) : xMax
  for (let y = j0 * ch - yMax; y <= j1 + 0.01; y += ch) for (let x = i0 * cw - xMax; x <= i1 + 0.01; x += cw) {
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
    // zoom: no fim a esfera se desfaz em poeira ASCII (caracteres somem em ordem pseudoaleatória)
    if (dust > 0 && (Math.abs(Math.sin((x / cw * 12.9898 + y / ch * 78.233) * 1.37) * 43758.5453) % 1) < dust) continue
    if (model === 'rings') {
      const ringY = (y + x * 0.22) / (r * 0.29)
      const ringX = x / r
      const orbit = Math.hypot(ringX, ringY)
      if (orbit > 0.76 && orbit < 1.03 && (d > globe || ringY > 0)) {
        g.globalAlpha = alpha * (orbit > 0.89 ? 0.78 : 0.50)
        g.fillText(orbit > 0.89 ? '=' : ':', x0 + x, y0 + y)
        continue
      }
      if (d > globe) continue
    }
    const nx = x / globe, ny = y / globe, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))
    if (deathEgg) {
      const cell = deathEggCell(nx, ny, nz, spin, ch / r * 0.4)
      g.fillStyle = cell.light ? lamp : color
      g.globalAlpha = alpha * cell.opacity
      g.fillText(cell.glyph, x0 + x, y0 + y)
      continue
    }
    const lit = Math.max(0, -0.45 * nx - 0.55 * ny + 0.7 * nz)
    const rx = tilt ? nx * ct - ny * st : nx
    const longitude = Math.atan2(rx, nz) + spin
    const latitude = nx * st + ny * ct
    const band = model ? planetTexture(model, longitude, latitude) : 0.82 + 0.18 * Math.sin(longitude * bands)
    const level = Math.min(1, 0.13 + (0.32 + 0.65 * lit) * band + dense * 0.12 * nz) // dense: mais denso conforme a câmera entra
    g.globalAlpha = alpha
    g.fillText(RAMP[Math.max(1, Math.round(level * (RAMP.length - 1)))], x0 + x, y0 + y)
  }
  if (deathEgg && !viewport) g.font = previousFont
  g.globalAlpha = 1
}

// ---------- entrar no mundo (zoom da câmera) ----------
const ZOOM_DESKTOP = 1100
const ZOOM_MOBILE = 880
const easeInOut = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2)
const clamp01 = (u) => Math.min(1, Math.max(0, u))
const invEase = (k) => { let a = 0, b = 1; for (let n = 0; n < 20; n++) { const m = (a + b) / 2; if (easeInOut(m) < k) a = m; else b = m } return (a + b) / 2 }
const modified = (e) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0
// só há voo de volta se os planetas estiverem na tela (na home com rolagem eles podem estar longe)
const onScreen = (el) => { const r = el?.getBoundingClientRect(); return !!r && r.bottom > innerHeight * 0.35 && r.top < innerHeight * 0.65 }
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
// progresso eased do zoom: 0 = planeta na órbita, 1 = câmera dentro dele
const zoomProgress = (z, now) => {
  const u = clamp01((now - z.t0) / z.dur)
  return { u, e: easeInOut(z.dir > 0 ? u : 1 - u) }
}
// planeta da câmera: vai ao centro e cresce até estourar a tela; caracteres maiores e mais densos; no fim vira poeira
function drawZoomTarget(g, W, H, from, e, ch0, color, spin, opts = {}) {
  const Rmax = Math.hypot(W, H) * 0.92
  const R = from.r * (Rmax / from.r) ** e
  const x = from.x + (W / 2 - from.x) * e
  const y = from.y + (H / 2 - from.y) * e
  const ch = Math.min(25, ch0 * (R / from.r) ** 0.46)
  const dust = 0.72 * clamp01((e - 0.92) / 0.08)
  g.save()
  g.globalAlpha = 0.82 * clamp01((e - 0.22) / 0.62)
  g.fillStyle = opts.bg
  g.fillRect(0, 0, W, H)
  g.restore()
  g.save()
  g.beginPath()
  g.rect(0, 0, W, H)
  g.clip()
  g.font = `${ch}px ui-monospace, Menlo, Consolas, monospace`
  drawSphere(g, x, y, R, spin, color, 1 - dust * dust * 0.45, ch, ch * 0.6, { ...opts, dense: e, dust, viewport: { w: W, h: H } })
  g.restore()
}
// sinaliza a fase para o CSS (.home[data-zoom]) e para o campo de estrelas (warp)
const setPhase = (el, phase) => {
  const home = el?.closest('.home')
  if (!home) return
  if (phase) home.dataset.zoom = phase
  else delete home.dataset.zoom
}
const warp = (x, y, dur, dir) => dispatchEvent(new CustomEvent('planet-warp', { detail: { x, y, dur, dir } }))
// fim do zoom de entrada: revela a seção (fade + escala 1.04 → 1) e leva o foco ao título
function reveal(el) {
  setPhase(el, 'reveal')
  requestAnimationFrame(() => {
    if (el.closest('.home')?.dataset.zoom === 'reveal') document.getElementById('page-title')?.focus({ preventScroll: true })
  })
  clearTimeout(el._revealTimer)
  el._revealTimer = setTimeout(() => { if (el.closest('.home')?.dataset.zoom === 'reveal') setPhase(el, null) }, 600)
}

function DesktopPlanets({ open, idle, route, onGo, onIntent, light }) {
  const { t } = useLanguage()
  const cv = useRef(null)
  const links = useRef([])
  const [hover, setHover] = useState(-1)
  const hoverRef = useRef(-1)
  hoverRef.current = hover
  const openRef = useRef(open)
  openRef.current = open
  const idleRef = useRef(idle)
  idleRef.current = idle
  const rootRef = useRef(null)
  const zoomRef = useRef(null) // { i, dir, t0, dur, from }
  const lastPs = useRef([])
  const [zooming, setZooming] = useState(false)

  useEffect(() => {
    const canvas = cv.current
    const g = canvas.getContext('2d') // sem canvas: só os links, em posição fixa
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    let waitingForIntro = !!document.querySelector('.name-intro:not(.name-intro--entering)')
    let W = 0, H = 0, m = null, ch = 9, cw = 5.4, raf = 0, last = performance.now(), time = 0
    let fg = '#ece7dc', accent = '#ff5269', red = '#ff2a4f', bg = '#000000'
    const colors = () => {
      const cs = getComputedStyle(canvas)
      fg = cs.getPropertyValue('--fg').trim() || fg
      accent = cs.getPropertyValue('--accent').trim() || accent
      canvas._eggLamp = accent
      bg = cs.getPropertyValue('--bg').trim() || bg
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
      const z = zoomRef.current
      // com um planeta em hover/foco as órbitas quase param: alvo fácil de clicar; no zoom o sistema para
      time += (Math.min(50, now - last) / 1000) * (z ? 0 : hoverRef.current >= 0 ? 0.1 : 1)
      last = now
      const ps = place(m, reduced ? 0.35 : time * OMEGA, BODIES.length)
      lastPs.current = ps
      const { cx, cy, unit } = m
      if (g && z) {
        const { u, e } = zoomProgress(z, now)
        const from = ps[z.i]
        g.clearRect(0, 0, W, H)
        g.font = `${ch}px ui-monospace, Menlo, Consolas, monospace`
        g.textAlign = 'center'; g.textBaseline = 'middle'
        // o resto do sistema se afasta (escala menor + parallax oposto ao alvo) e escurece
        const s = 1 - 0.45 * e, fade = (1 - e) ** 1.6
        const shift = (p) => ({ x: cx + (p.x - cx) * s - (from.x - cx) * e * 0.5, y: cy + (p.y - cy) * s - (from.y - cy) * e * 0.5 })
        if (fade > 0.01) {
          g.fillStyle = fg
          for (const orbit of new Set(ps.map((p) => p.orbit))) {
            const rx = unit * orbit * s, ry = rx * m.tilt, n = Math.max(24, Math.round(Math.max(rx, ry) / 8))
            const c = shift({ x: cx, y: cy })
            g.globalAlpha = 0.3 * fade
            for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; g.fillText('.', c.x + Math.cos(a) * rx, c.y + Math.sin(a) * ry) }
          }
          for (const p of ps) {
            if (p.i === z.i) continue
            const q = shift(p)
            drawSphere(g, q.x, q.y, p.r * s, time * p.spin, fg, (0.55 + 0.45 * (p.depth + 1) / 2) * fade, ch, cw, PLANET_STYLES[BODIES[p.i].id])
          }
          const c = shift({ x: cx, y: cy })
          drawSphere(g, c.x, c.y, coreRadius(m) * s, time * 0.4, red, fade, ch, cw, { halo: true })
        }
        drawZoomTarget(g, W, H, from, e, ch, accent, time * from.spin, { ...PLANET_STYLES[BODIES[z.i].id], bg })
        g.globalAlpha = 1
        if (u >= 1) finishZoom()
        return
      }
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
        const body = (p) => drawSphere(g, p.x, p.y, p.r * (hoverRef.current === p.i ? 1.2 : 1), time * p.spin, hoverRef.current === p.i ? accent : fg, 0.55 + 0.45 * (p.depth + 1) / 2, ch, cw, PLANET_STYLES[BODIES[p.i].id])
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
    const finishZoom = () => {
      const z = zoomRef.current
      zoomRef.current = null
      setZooming(false)
      if (z.dir > 0 && z.id) { onGo(z.id); reveal(canvas) }
      else setPhase(canvas, null)
    }
    canvas._finishZoom = () => { if (zoomRef.current) finishZoom() }
    const loop = (now) => {
      raf = 0
      draw(now)
      if (zoomRef.current || (!reduced && !document.hidden && !openRef.current && !idleRef.current)) raf = requestAnimationFrame(loop)
    }
    const kick = () => {
      if (!raf && !waitingForIntro) { last = performance.now(); raf = requestAnimationFrame(loop) }
    }
    const onIntro = () => { waitingForIntro = false; kick() }
    const onResize = () => { size(); kick() }
    size(); kick()
    addEventListener('resize', onResize)
    addEventListener('intro-enter', onIntro)
    document.addEventListener('visibilitychange', kick)
    const theme = new MutationObserver(() => { colors(); kick() })
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    canvas._kick = kick
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('resize', onResize)
      removeEventListener('intro-enter', onIntro)
      document.removeEventListener('visibilitychange', kick)
      theme.disconnect()
    }
  }, [])
  // retoma o laço ao voltar para a home e redesenha o destaque parado (movimento reduzido)
  useEffect(() => { cv.current?._kick?.() }, [open, idle, hover, light])

  // voltar: a página se fecha e a câmera sai do planeta da seção, que volta à órbita
  const prevRoute = useRef(route)
  useLayoutEffect(() => {
    const was = prevRoute.current
    prevRoute.current = route
    const z = zoomRef.current
    const now = performance.now()
    if (!open && was) {
      const i = BODIES.findIndex((b) => b.id === was.split('/')[0])
      if (i < 0 || reducedMotion() || !onScreen(cv.current)) { if (z) cv.current?._finishZoom?.(); setPhase(cv.current, null); return }
      // cancelado no meio do zoom de entrada: volta do ponto em que estava
      const k = z ? zoomProgress(z, now).e : 1
      zoomRef.current = { i, dir: -1, t0: now - (1 - invEase(k)) * ZOOM_DESKTOP * 0.85, dur: ZOOM_DESKTOP * 0.85 }
      setZooming(true)
      setPhase(cv.current, 'out')
      const p = lastPs.current[i]
      if (p) warp(p.x, p.y, ZOOM_DESKTOP * 0.85, -1)
      cv.current?._kick?.()
    } else if (open && z && z.dir > 0 && route.split('/')[0] !== BODIES[z.i].id) {
      cv.current?._finishZoom?.() // navegou para outra seção durante o zoom: vai direto
    }
  }, [open, route])

  useEffect(() => {
    const cancel = (event) => {
      const z = zoomRef.current
      if (event.key !== 'Escape' || openRef.current || z?.dir !== 1) return
      event.preventDefault()
      const now = performance.now()
      const dur = ZOOM_DESKTOP * 0.85
      zoomRef.current = { ...z, dir: -1, dur, t0: now - (1 - invEase(zoomProgress(z, now).e)) * dur }
      setPhase(cv.current, 'out')
    }
    addEventListener('keydown', cancel, true)
    return () => removeEventListener('keydown', cancel, true)
  }, [])

  const enter = (e, i, id) => {
    if (modified(e)) return // Ctrl/Cmd+clique: nova aba, sem animação
    e.preventDefault()
    if (zoomRef.current) return // clique duplo: ignora
    const p = lastPs.current[i]
    if (!reducedMotion() && p) {
      onIntent?.(id)
      zoomRef.current = { i, id, dir: 1, t0: performance.now(), dur: ZOOM_DESKTOP }
      setZooming(true)
      setPhase(cv.current, 'in')
      warp(p.x, p.y, ZOOM_DESKTOP, 1)
      cv.current?._kick?.()
    } else onGo(id)
  }

  return (
    <div ref={rootRef} className={`planets${open ? ' planets--hidden' : ''}${zooming ? ' planets--zoom' : ''}`} inert={open}>
      <canvas ref={cv} className="planets__canvas" aria-hidden="true" />
      <nav className="planets__nav" aria-label={t('Main')}>
        {BODIES.map((s, i) => (
          <a key={s.id} ref={(el) => { links.current[i] = el }} className={`planet${hover === i ? ' planet--hover' : ''}`}
            href={`/${s.id}${location.search}`}
            onPointerEnter={() => { setHover(i); onIntent?.(s.id) }} onPointerLeave={() => setHover(-1)}
            onFocus={() => { setHover(i); onIntent?.(s.id) }} onBlur={() => setHover(-1)}
            onPointerDown={(e) => { if (e.pointerType === 'touch') onIntent?.(s.id) }}
            onClick={(e) => enter(e, i, s.id)}>
            <span className="planet__label">{t(s.label)}</span>
          </a>
        ))}
      </nav>
    </div>
  )
}

function MobilePlanetsStack({ open, idle, route, onGo, onIntent, light }) {
  const { t } = useLanguage()
  const rootRef = useRef(null)
  const scrollRef = useRef(null)
  const canvases = useRef([])
  const [hover, setHover] = useState(-1)
  const hoverRef = useRef(-1)
  hoverRef.current = hover
  const openRef = useRef(open)
  openRef.current = open
  const idleRef = useRef(idle)
  idleRef.current = idle
  const zoomCv = useRef(null)
  const zoomRef = useRef(null) // { i, dir, t0, dur, from: {x, y, r} }
  const [zoomI, setZoomI] = useState(-1)
  const [zoomDir, setZoomDir] = useState(1)

  // limpa destaque de toque ao navegar para uma seção
  useEffect(() => { if (open) setHover(-1) }, [open])

  useEffect(() => {
    const root = rootRef.current
    const scroller = scrollRef.current
    const motionQuery = matchMedia('(prefers-reduced-motion: reduce)')
    let reduced = motionQuery.matches
    let waitingForIntro = !!document.querySelector('.name-intro:not(.name-intro--entering)')
    let m = null, dpr = 1, ch = 10, cw = 6, raf = 0, last = performance.now(), time = 0
    let fg = '#ece7dc', accent = '#ff5269'
    let fullPaint = true

    const colors = () => {
      const cs = getComputedStyle(root)
      fg = cs.getPropertyValue('--fg').trim() || fg
      accent = cs.getPropertyValue('--accent').trim() || accent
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
      if (el) el._eggLamp = accent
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
      const bounds = fullPaint ? null : { top: 0, bottom: innerHeight }
      const spinTime = reduced ? 0 : time

      for (const p of m.planets) {
        const el = canvases.current[p.i]
        if (!inView(el, bounds)) continue
        const active = hoverRef.current === p.i
        const c = p.box / 2
        const radius = p.r * (active && !reduced ? 1.04 : 1)
        paintOne(el, p.box, (g) => {
          drawSphere(g, c, c, radius, p.phase + spinTime * p.spin, active ? accent : fg, 1, ch, cw, {
            ...PLANET_STYLES[SECTIONS[p.i].id],
            symmetric: true,
          })
        })
      }
      fullPaint = false
    }

    const loop = (now) => {
      raf = 0
      draw(now)
      if (!reduced && !document.hidden && !openRef.current && !idleRef.current) raf = requestAnimationFrame(loop)
    }
    const kick = (paintAll = false) => {
      if (paintAll) fullPaint = true
      if (!raf && !waitingForIntro) { last = performance.now(); raf = requestAnimationFrame(loop) }
    }
    const onIntro = () => { waitingForIntro = false; kick(true) }
    const onResize = () => { size(); kick(true) }
    const onScroll = () => { if (!reduced) kick(false) }
    const onMotion = () => { reduced = motionQuery.matches; kick(true) }
    const onVisibility = () => { if (!document.hidden) kick(true) }

    size(); kick(true)
    addEventListener('resize', onResize)
    addEventListener('intro-enter', onIntro)
    scroller?.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    motionQuery.addEventListener('change', onMotion)
    const theme = new MutationObserver(() => { colors(); kick(true) })
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    root._kick = () => kick(true)

    return () => {
      cancelAnimationFrame(raf)
      removeEventListener('resize', onResize)
      removeEventListener('intro-enter', onIntro)
      scroller?.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', onVisibility)
      motionQuery.removeEventListener('change', onMotion)
      theme.disconnect()
    }
  }, [])

  useEffect(() => { rootRef.current?._kick?.() }, [open, idle, hover, light])

  // zoom curto numa camada por cima: o planeta tocado cresce e preenche a tela
  const runZoom = (z) => {
    const root = rootRef.current, c = zoomCv.current
    if (!root || !c) return
    zoomRef.current = z
    setZoomI(z.i)
    setZoomDir(z.dir)
    setPhase(root, z.dir > 0 ? 'in' : 'out')
    const dpr = Math.min(1.5, devicePixelRatio || 1)
    const W = innerWidth, H = innerHeight // a camada do zoom é fixa na tela
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr)
    const g = c.getContext('2d')
    const cs = getComputedStyle(root)
    const accent = cs.getPropertyValue('--accent').trim() || '#ff5269'
    const m = stackMetrics(innerWidth)
    const p = m.planets[z.i]
    c._eggLamp = accent
    const bg = cs.getPropertyValue('--bg').trim() || '#000000'
    warp(z.from.x, z.from.y, z.dur, z.dir)
    const frame = (now) => {
      if (zoomRef.current !== z) return
      const { u, e } = zoomProgress(z, now)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, W, H)
      g.textAlign = 'center'; g.textBaseline = 'middle'
      drawZoomTarget(g, W, H, z.from, e, m.ch, accent, p.phase, { ...PLANET_STYLES[SECTIONS[z.i].id], symmetric: true, bg })
      if (u < 1) { z.raf = requestAnimationFrame(frame); return }
      endZoom()
    }
    z.raf = requestAnimationFrame(frame)
  }
  const endZoom = () => {
    const z = zoomRef.current
    if (!z) return
    cancelAnimationFrame(z.raf)
    zoomRef.current = null
    setZoomI(-1)
    zoomCv.current?.getContext('2d')?.clearRect(0, 0, zoomCv.current.width, zoomCv.current.height)
    if (z.dir > 0 && z.id) { onGo(z.id); reveal(rootRef.current) }
    else setPhase(rootRef.current, null)
  }
  const fromCard = (i) => {
    const el = canvases.current[i], root = rootRef.current
    if (!el || !root) return null
    const a = el.getBoundingClientRect()
    const m = stackMetrics(innerWidth)
    return { x: a.left + a.width / 2, y: a.top + a.height / 2, r: m.planets[i].r }
  }
  const prevRoute = useRef(route)
  useLayoutEffect(() => {
    const was = prevRoute.current
    prevRoute.current = route
    const z = zoomRef.current
    if (!open && was) {
      const i = SECTIONS.findIndex((s) => s.id === was.split('/')[0])
      const from = i >= 0 && !reducedMotion() && onScreen(canvases.current[i]) ? fromCard(i) : null
      if (!from) { endZoom(); setPhase(rootRef.current, null); return }
      const now = performance.now()
      const k = z ? zoomProgress(z, now).e : 1
      if (z) cancelAnimationFrame(z.raf)
      runZoom({ i, dir: -1, t0: now - (1 - invEase(k)) * ZOOM_MOBILE, dur: ZOOM_MOBILE, from })
    } else if (open && z && z.dir > 0 && route.split('/')[0] !== SECTIONS[z.i].id) endZoom()
  }, [open, route]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (zoomRef.current) cancelAnimationFrame(zoomRef.current.raf) }, [])

  useEffect(() => {
    const cancel = (event) => {
      const z = zoomRef.current
      if (event.key !== 'Escape' || openRef.current || z?.dir !== 1) return
      event.preventDefault()
      const now = performance.now()
      cancelAnimationFrame(z.raf)
      runZoom({ ...z, dir: -1, t0: now - (1 - invEase(zoomProgress(z, now).e)) * z.dur })
    }
    addEventListener('keydown', cancel, true)
    return () => removeEventListener('keydown', cancel, true)
  }, []) // usa o zoom ativo da ref

  const enter = (e, i, id) => {
    if (modified(e)) return
    e.preventDefault()
    if (zoomRef.current) return
    const from = !reducedMotion() && fromCard(i)
    if (from) {
      onIntent?.(id)
      runZoom({ i, id, dir: 1, t0: performance.now(), dur: ZOOM_MOBILE, from })
    } else onGo(id)
  }

  return (
    <div ref={rootRef} className={`planets planets--stack${open ? ' planets--hidden' : ''}${zoomI >= 0 ? ` planets--zoom planets--zoom-${zoomDir > 0 ? 'in' : 'out'}` : ''}`} inert={open}>
      <canvas ref={zoomCv} className="planets__zoom" aria-hidden="true" />
      <div ref={scrollRef} className="planets__scroll">
        <nav className="planets__list" aria-label={t('Main')}>
          {SECTIONS.map((s, i) => (
            <a
              key={s.id}
              className={`planet-card${hover === i ? ' planet-card--active' : ''}${zoomI === i ? ' planet-card--target' : ''}`}
              href={`/${s.id}${location.search}`}
              onPointerEnter={() => { setHover(i); onIntent?.(s.id) }}
              onPointerLeave={() => setHover(-1)}
              onPointerDown={() => { setHover(i); onIntent?.(s.id) }}
              onPointerCancel={() => setHover(-1)}
              onFocus={() => { setHover(i); onIntent?.(s.id) }}
              onBlur={() => setHover(-1)}
              onClick={(e) => enter(e, i, s.id)}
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

export default function Planets({ open, idle = false, route = '', onGo, onIntent, light }) {
  const [mobileStack, setMobileStack] = useState(() => isMobileStack(innerWidth, innerHeight))

  useEffect(() => {
    const onResize = () => setMobileStack(isMobileStack(innerWidth, innerHeight))
    addEventListener('resize', onResize)
    return () => removeEventListener('resize', onResize)
  }, [])

  return mobileStack
    ? <MobilePlanetsStack open={open} idle={idle} route={route} onGo={onGo} onIntent={onIntent} light={light} />
    : <DesktopPlanets open={open} idle={idle} route={route} onGo={onGo} onIntent={onIntent} light={light} />
}
