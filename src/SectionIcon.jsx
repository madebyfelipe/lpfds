import { useEffect, useRef } from 'react'
import { themeColors } from './ascii-gl.js'
import { AsciiSolid, MODELS } from './ascii-solid.js'

const OF = { experience: 'bag', coding: 'laptop', design: 'pen', radio: 'radio' }

// Modelo 3D em ASCII. Troca de modelo no meio de outra troca volta de onde está (nada recomeça do zero),
// e dá para girar com o dedo ou o mouse: ao soltar, ele segue com a velocidade do gesto.
export default function SectionIcon({ id, open, light, className = '' }) {
  const ref = useRef(null), api = useRef(null)
  const model = OF[id] ?? id
  const known = MODELS.includes(model)
  const want = useRef({})
  want.current = { model, open }
  useEffect(() => { api.current?.kick() }, [model, open])
  useEffect(() => {
    if (!known) return
    const c = ref.current
    let r
    try { r = new AsciiSolid(c) } catch { return }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const colors = themeColors(c)
    let raf = 0, last = 0, time = 2, form = reduced ? 1 : 0, visible = true
    let a = want.current.model, b = a, mix = 0
    let spin = 0, speed = 0, pitch = 0, drag = null, slow = 0
    const size = () => {
      const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr)
      if (w && h) r.size(w, h, Math.max(6, Math.round(Math.max(5.6, Math.min(9.5, Math.min(c.clientWidth, c.clientHeight) / 44)) * dpr)))
    }
    const frame = (now) => {
      raf = 0
      if (!reduced && last && now - last < 28 + slow) return kick()
      const dt = last ? Math.min(0.06, (now - last) / 1000) : 0
      last = now; time += dt
      const { model: next, open: on } = want.current
      if (reduced) { a = b = next; mix = 0; form = on ? 1 : 0 } else {
        form += ((on ? 1 : 0) - form) * (1 - Math.exp(-dt * (on ? 2.6 : 9)))
        if (MODELS.includes(next)) {
          if (mix === 0 && next !== a) b = next
          const to = next === a ? 0 : next === b ? 1 : mix > 0.5 ? 1 : 0 // terceiro modelo: termina o lado mais perto e segue
          if (a !== b) mix = Math.max(0, Math.min(1, mix + Math.sign(to - mix) * dt * 1.9))
          if (mix >= 1 && a !== b) { a = b; mix = 0 }
          if (mix <= 0) b = a
        }
        if (!drag) { spin += speed * dt; speed *= Math.exp(-dt * 1.6); pitch *= Math.exp(-dt * 2.4) }
      }
      const yaw = reduced ? -0.5 : Math.sin(time * 0.55) * 0.62 - 0.12 + spin
      const e = mix * mix * (3 - 2 * mix)
      r.draw({ a, b, mix: e, yaw, pitch: pitch + (reduced ? 0 : Math.sin(time * 0.8) * 0.05), form, time, colors })
      const cost = performance.now() - now
      if (cost > 60) slow = Math.min(120, slow + 30)
      if (reduced || (!on && form < 0.01)) return
      kick()
    }
    const kick = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame) }
    const wake = () => { last = 0; kick() }
    const down = (e) => { if (e.pointerType === 'mouse' && e.button) return; drag = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; speed = 0; c.setPointerCapture(e.pointerId) }
    const move = (e) => {
      if (drag?.id !== e.pointerId) return
      const now = performance.now(), dx = (e.clientX - drag.x) * 0.012, gap = Math.max(8, now - drag.t) / 1000
      spin += dx; pitch = Math.max(-0.7, Math.min(0.7, pitch + (e.clientY - drag.y) * 0.006))
      speed = speed * 0.4 + (dx / gap) * 0.6
      drag = { ...drag, x: e.clientX, y: e.clientY, t: now }
      if (reduced) { speed = 0; kick() }
    }
    const up = () => { if (drag && performance.now() - drag.t > 90) speed = 0; drag = null }
    const ro = new ResizeObserver(() => { size(); kick() })
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake() })
    ro.observe(c); io.observe(c)
    document.addEventListener('visibilitychange', wake)
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move)
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up)
    api.current = { kick }
    size(); kick()
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); api.current = null
      document.removeEventListener('visibilitychange', wake)
      c.removeEventListener('pointerdown', down); c.removeEventListener('pointermove', move)
      c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up)
      r.dispose()
    }
  }, [known, light])
  // canvas novo a cada tema: o contexto antigo já foi solto
  return <canvas key={`${known}-${light}`} ref={ref} className={`section-icon${open ? ' section-icon--open' : ''} ${className}`} aria-hidden="true" />
}
