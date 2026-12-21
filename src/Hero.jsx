import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AsciiGL, Heat, loadImage, themeColors } from './ascii-gl.js'
import { DESIGN, projectText } from './data'
import { projectIntent } from './project-route.js'
import { useLanguage } from './language.jsx'

// Hero: o nome é uma janela em ASCII para o trabalho. O cursor (ou o dedo) derrete os caracteres
// e mostra o projeto real por baixo; parado, a lente passeia sozinha.
const SHOW = ['liz-helena', 'estruturart', 'dazz', 'v4-oliveira', 'grupo-carnevali', 'rei-das-barras'].map((slug) => DESIGN.find((d) => d.project.slug === slug))
const FOCUS = { estruturart: 40, 'liz-helena': 50, dazz: 46, 'v4-oliveira': 40 }
const HOLD = 5200, SWAP = 1300
const FONT = '900 100px "Neue Haas Grotesk Display Pro", "Helvetica Neue", Arial, sans-serif'
const CAP = 0.715 // altura da caixa alta em em

// linhas do nome: duas na horizontal, quatro empilhadas em escada no retrato (a quebra da abertura original)
function layout(W, H, top, foot) {
  const portrait = W / H <= 1
  const pad = Math.max(20, Math.min(40, W * 0.026))
  const g = document.createElement('canvas').getContext('2d')
  g.font = FONT
  g.letterSpacing = '-4px'
  const rows = portrait ? ['FEL', 'IPE', 'SIL', 'VA'] : ['FELIPE', 'SILVA']
  const widths = rows.map((r) => g.measureText(r).width / 100)
  const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = g.measureText('F') // linha de base do texto = a da máscara
  const room = W - pad * 2
  const gap = 0.07
  const text = portrait ? foot + 48 : Math.max(190, H * 0.23) // reserva para o texto embaixo
  const size = Math.min(room / (Math.max(...widths) * (portrait ? 1.16 : 1)), (H - top - text) / (rows.length * CAP + (rows.length - 1) * gap))
  const shift = portrait ? [0, 1, 0.35, 1] : [0, 1]
  return {
    size, lift: (size * (up - down)) / 200, floor: (H - (top + size * (rows.length * CAP + (rows.length - 1) * gap)) - 8) / H,
    rows: rows.map((text, i) => ({ text, x: pad + (room - widths[i] * size) * shift[i], y: top + size * (CAP * (i + 1) + gap * i) })),
  }
}

export default function Hero({ active, light, onOpen, onWork, resume }) {
  const { t, lang } = useLanguage()
  const root = useRef(null), canvas = useRef(null), stats = useRef(null)
  const activeRef = useRef(active)
  activeRef.current = active
  const [shown, setShown] = useState(0)
  const [box, setBox] = useState(null)
  const [ready, setReady] = useState(false)

  useLayoutEffect(() => {
    const el = root.current
    const fit = () => setBox(layout(el.clientWidth, el.clientHeight, el.clientWidth / el.clientHeight <= 1 ? 92 : 96, el.querySelector('.hero__foot').offsetHeight))
    fit()
    document.fonts.load(FONT, 'FELIPSVA').then(fit)
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const boxRef = useRef(box)
  boxRef.current = box
  const api = useRef(null)
  useEffect(() => { api.current?.mask() }, [box])
  useEffect(() => { api.current?.theme() }, [light])
  useEffect(() => { if (active) api.current?.kick() }, [active])

  useEffect(() => {
    const el = root.current, c = canvas.current
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    let r
    try { r = new AsciiGL(c) } catch { return } // sem WebGL2 fica o nome em texto
    const heat = new Heat(104, 64)
    const tex = []
    let colors = themeColors(el), raf = 0, last = 0, time = 0, dead = false, visible = true
    let cur = 0, next = -1, swap = 0, held = 0, W = 0, H = 0, dpr = 1, idle = 10, enter = 0
    let beat = 0, pace = 0, laps = 0, slow = r.software, wait = 0 // ritmo medido: máquina sem GPU cai para poucos quadros por segundo
    const mask = () => {
      const b = boxRef.current
      if (!b) return
      dpr = slow ? 1 : Math.min(1.5, devicePixelRatio || 1)
      W = Math.round(el.clientWidth * dpr); H = Math.round(el.clientHeight * dpr)
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
      const m = document.createElement('canvas'), k = 0.5
      m.width = Math.ceil(el.clientWidth * k); m.height = Math.ceil(el.clientHeight * k)
      const g = m.getContext('2d')
      g.fillStyle = '#000'; g.fillRect(0, 0, m.width, m.height)
      g.fillStyle = '#fff'
      g.font = FONT.replace('100px', `${b.size * k}px`)
      g.letterSpacing = `${b.size * k * -0.04}px`
      for (const row of b.rows) g.fillText(row.text, row.x * k, row.y * k)
      r.mask(m)
      kick()
    }
    const get = (i) => (tex[i] ??= loadImage(SHOW[i].image.replace(/\.jpg$/, `-${Math.min(1024, SHOW[i].project.w)}.webp`)).then((img) => (dead ? null : r.texture(img))))
    const loaded = {}
    const want = (i) => get(i).then((x) => { if (x) loaded[i] = x; kick() }, () => {})
    const frame = (now) => {
      raf = 0
      if (beat && laps < 8 && !slow) {
        pace += now - beat
        if (++laps === 8) slow = pace / 8 > 42
      }
      beat = now
      // sem ninguém mexendo, 30 quadros bastam
      if (last && idle > 2.4 && now - last < 30) return kick()
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      last = now
      if (!loaded[cur] || !boxRef.current) return
      time += dt; idle += dt
      enter = reduced ? 1 : Math.min(1, enter + dt / 1.1)
      if (!reduced) {
        // lente sozinha: percorre o nome até alguém mexer o cursor
        if (idle > 2.4) {
          const a = time * 0.62
          heat.stamp(0.5 + 0.4 * Math.sin(a), 0.36 + 0.2 * Math.sin(a * 1.7 + 0.8), W / H <= 1 ? 0.2 : 0.115, W / H, 0.95)
        }
        heat.cool(dt, 0.95)
        held += dt * 1000
        if (next < 0 && held > HOLD) {
          const n = (cur + 1) % SHOW.length
          if (loaded[n]) { next = n; swap = 0; setShown(n) } else want(n)
        }
        if (next >= 0) {
          swap += (dt * 1000) / SWAP
          if (swap >= 1) { cur = next; next = -1; swap = 0; held = 0; want((cur + 1) % SHOW.length) }
        }
      }
      const cell = Math.round((W / H <= 1 ? 7 : 10) * dpr)
      const b = next >= 0 ? next : cur
      r.draw({
        w: W, h: H, cell, a: loaded[cur], b: loaded[b], mix: swap, focusA: FOCUS[SHOW[cur].project.slug], focusB: FOCUS[SHOW[b].project.slug],
        heat, time: reduced ? 0 : time, masked: true, floor: boxRef.current.floor, colors,
      })
      if (!('ready' in c.dataset)) { c.dataset.ready = ''; setReady(true); want(1) }
      if (reduced) return
      if (slow && idle > 2.4 && next < 0) wait = setTimeout(kick, 450)
      else kick()
    }
    const kick = () => { clearTimeout(wait); if (!raf && !dead && visible && activeRef.current && !document.hidden) raf = requestAnimationFrame(frame) }
    const move = (e) => {
      const q = el.getBoundingClientRect()
      idle = 0
      if (slow) kick()
      heat.stamp((e.clientX - q.left) / q.width, (e.clientY - q.top) / q.height, W / H <= 1 ? 0.22 : 0.12, q.width / q.height, 1)
      if (reduced) { heat.cool(0, 0); kick() }
    }
    const leave = () => { heat.last = null }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = beat = 0; kick() })
    io.observe(el)
    const onVisible = () => { last = beat = 0; kick() }
    document.addEventListener('visibilitychange', onVisible)
    el.addEventListener('pointermove', move, { passive: true })
    el.addEventListener('pointerdown', move, { passive: true })
    el.addEventListener('pointerleave', leave)
    api.current = { mask, kick: () => { last = beat = 0; kick() }, theme: () => { colors = themeColors(el); kick() } }
    document.fonts.load(FONT, 'FELIPSVA').then(mask)
    mask(); want(0)
    return () => {
      dead = true; clearTimeout(wait); cancelAnimationFrame(raf); io.disconnect(); api.current = null
      document.removeEventListener('visibilitychange', onVisible)
      el.removeEventListener('pointermove', move); el.removeEventListener('pointerdown', move); el.removeEventListener('pointerleave', leave)
    }
  }, [])

  const item = SHOW[shown]
  const href = `/design/${item.project.slug}${location.search}`
  return (
    <section ref={root} className="hero" data-ready={ready || undefined} aria-label={t('Introduction')}>
      <canvas ref={canvas} className="hero__canvas" aria-hidden="true" />
      <p className="hero__name" aria-hidden="true">
        {box?.rows.map((row) => <span key={row.text} style={{ fontSize: `${box.size}px`, left: `${row.x}px`, top: `${row.y - box.lift}px` }}>{row.text}</span>)}
      </p>
      <div className="hero__foot">
        <p className="hero__role">{t('Creative director and art director focused on web solutions, based in Brazil.')}</p>
        <div className="hero__actions">
          <button type="button" className="btn btn--solid" onClick={onWork}>{t('See the work')}</button>
          <a className="btn" href={resume} download>{t('Download résumé')}</a>
        </div>
        <a className="hero__now" href={href} {...projectIntent(item)} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); onOpen(item) }}>
          <span className="hero__now-label">{t('Behind the name')}</span>
          <span className="hero__now-title" key={item.id}>{item.title}<span aria-hidden="true"> ↗</span></span>
          <span className="hero__now-label">{projectText(item.project, lang).category}</span>
        </a>
      </div>
    </section>
  )
}
