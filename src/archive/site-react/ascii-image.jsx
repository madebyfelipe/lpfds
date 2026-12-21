import { useEffect, useRef } from 'react'
import { AsciiGL, Heat, themeColors } from './ascii-gl.js'

// Imagem que nasce em ASCII e vira a imagem real quando entra na tela. O <img> continua no DOM
// (nítido, acessível, funciona sem WebGL); o canvas por cima só existe enquanto há caractere para mostrar.
// Um único contexto WebGL atende todas: cada quadro é copiado para o canvas 2D da imagem.
let shared
const renderer = () => {
  if (shared?.lost) shared = undefined
  if (shared === undefined) { try { shared = new AsciiGL() } catch { shared = null } }
  return shared
}

const live = new Set()
let raf = 0, last = 0
const tick = (now) => {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  for (const step of live) step(now, dt)
  raf = live.size ? requestAnimationFrame(tick) : 0
}
export const animate = (step) => {
  live.add(step)
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) }
  return () => live.delete(step)
}

const REVEAL = 1500
const easeOut = (u) => 1 - (1 - u) ** 2.2

export default function AsciiImage({ className = '', focus = 50, cell = 11, light, ...img }) {
  const box = useRef(null), image = useRef(null), canvas = useRef(null)
  useEffect(() => {
    const el = box.current, pic = image.current, c = canvas.current
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const r = reduced ? null : renderer()
    if (!r) { el.dataset.ascii = 'off'; return }
    const g = c.getContext('2d')
    const heat = new Heat(48, 32)
    let tex = null, colors = themeColors(el), stop = null, t0 = 0, reveal = 0, started = false, visible = false, dead = false, W = 0, H = 0
    const size = () => {
      const dpr = Math.min(1.5, devicePixelRatio || 1)
      W = Math.round(el.clientWidth * dpr); H = Math.round(el.clientHeight * dpr)
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
      return dpr
    }
    let dpr = size()
    const paint = (now) => {
      if (r.lost || !W || !H) return
      if (r.canvas.width < W || r.canvas.height < H) { r.canvas.width = Math.max(r.canvas.width, W); r.canvas.height = Math.max(r.canvas.height, H) }
      r.draw({ w: W, h: H, cell: Math.round(cell * dpr), a: tex, focusA: focus, reveal, heat: heat.live ? heat : null, heatSign: -1, time: now / 1000, colors })
      g.drawImage(r.canvas, 0, r.canvas.height - H, W, H, 0, 0, W, H)
    }
    const step = (now, dt) => {
      if (!t0) t0 = now
      reveal = easeOut(Math.min(1, (now - t0) / REVEAL)) * 1.08
      if (heat.live) heat.cool(dt, 2.2)
      const done = reveal >= 1.08 && !heat.live
      paint(now)
      c.style.visibility = done ? 'hidden' : 'visible'
      if (done || !visible) { stop?.(); stop = null; heat.last = null }
    }
    const run = () => { if (!stop && tex && started && !dead) stop = animate(step) }
    const ready = async () => {
      try { await pic.decode() } catch { /* a imagem aparece quando chegar */ }
      if (dead || !pic.naturalWidth) return
      tex = r.texture(pic)
      size(); paint(performance.now())
      el.dataset.ascii = 'on'
      if (visible) { started = true; run() }
    }
    if (pic.complete && pic.naturalWidth) ready()
    else pic.addEventListener('load', ready, { once: true })
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && e.intersectionRatio >= 0.22) started = true
      if (visible) run()
    }, { threshold: [0, 0.22, 0.5] })
    io.observe(el)
    const ro = new ResizeObserver(() => { dpr = size(); if (tex && reveal < 1.08) paint(performance.now()) })
    ro.observe(el)
    // com a imagem revelada, o cursor devolve um rastro de ASCII
    const move = (e) => {
      if (e.pointerType !== 'mouse' || reveal < 1.08 || !tex) return
      const b = el.getBoundingClientRect()
      heat.stamp((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height, 0.1, b.width / b.height, 0.95)
      run()
    }
    const leave = () => { heat.last = null }
    el.addEventListener('pointermove', move, { passive: true })
    el.addEventListener('pointerleave', leave)
    return () => {
      dead = true; stop?.(); io.disconnect(); ro.disconnect()
      pic.removeEventListener('load', ready)
      el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave)
      if (tex && !r.lost) r.free(tex)
    }
  }, [img.src, light]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <span ref={box} className={`ascii-image ${className}`}>
      <img ref={image} draggable="false" decoding="async" {...img} style={{ objectPosition: `${focus}% ${focus}%` }} />
      <canvas ref={canvas} aria-hidden="true" />
    </span>
  )
}
