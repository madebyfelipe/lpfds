import { useEffect, useRef, useState } from 'react'
import { NAME } from './data'
import { useLanguage } from './language.jsx'

// Hero: as mãos da Criação de Adão em ASCII (o mesmo motor da abertura). Elas se aproximam, se tocam e soltam a faísca;
// rolar a página afasta, voltar ao topo junta de novo, e segurar o dedo ou o mouse separa até soltar.
const START = 1.75 // segundos da cena em que a home entra: as mãos já aparecem no quadro
const APART = 2.5
const LOOP = 1 / 30

export default function Hero({ active, light, onWork, resume }) {
  const { t } = useLanguage()
  const root = useRef(null), host = useRef(null), foot = useRef(null), api = useRef(null)
  const activeRef = useRef(active)
  activeRef.current = active
  const clock = useRef(START)
  const [ready, setReady] = useState(false)
  useEffect(() => { if (active) api.current?.() }, [active])

  useEffect(() => {
    const el = root.current, box = host.current, scroller = el.parentElement
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    let scene = null, hands = null, raf = 0, last = 0, dead = false, visible = true, held = false, size = '', timer = 0
    const build = () => {
      if (!hands) return
      const W = el.clientWidth, tall = W <= 760 || W <= el.clientHeight
      // no retrato as mãos ocupam só a área acima do texto; na horizontal, a tela inteira
      const H = tall ? el.clientHeight - foot.current.offsetHeight - 36 : el.clientHeight
      if (!W || H < 80 || size === `${W}x${H}`) return
      size = `${W}x${H}`
      box.parentElement.style.height = box.style.height = `${H}px`
      scene = hands.makeHands(box, W, H, Math.min(W <= 640 ? 2 : 1.5, devicePixelRatio || 1), light)
      if (reduced) scene(hands.CONTACT_AT, 1, true)
      setReady(true)
      kick()
    }
    const frame = (now) => {
      raf = 0
      if (last && now - last < LOOP * 1000 - 4) return kick()
      const dt = last ? Math.min(0.06, (now - last) / 1000) : 0
      last = now
      const far = Math.min(1, scroller.scrollTop / el.clientHeight)
      const top = held ? APART : far > 0.04 ? hands.CONTACT_AT - 0.2 - far * 2.6 : Infinity
      const T = clock.current
      // recua com amortecimento; para a frente é sempre o tempo real da cena
      clock.current = T > top ? Math.max(top, Math.min(T, hands.CONTACT_AT) - Math.max(0.02, (Math.min(T, hands.CONTACT_AT) - top) * dt * 7)) : Math.min(top, T + dt)
      scene(clock.current, 1, false)
      kick()
    }
    const kick = () => { if (!raf && scene && !reduced && !dead && visible && activeRef.current && !document.hidden) raf = requestAnimationFrame(frame) }
    const wake = () => { last = 0; kick() }
    const down = (e) => { if (!e.target.closest('a, button')) held = true }
    const up = () => { held = false }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake() })
    io.observe(el)
    const ro = new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(build, scene ? 160 : 0) })
    ro.observe(el); ro.observe(foot.current)
    el.addEventListener('pointerdown', down, { passive: true })
    addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', up)
    document.addEventListener('visibilitychange', wake)
    api.current = wake
    import('./intro-hands.js').then((m) => { if (!dead) { hands = m; build() } }, () => {})
    return () => {
      dead = true; api.current = null; clearTimeout(timer); cancelAnimationFrame(raf); io.disconnect(); ro.disconnect()
      el.removeEventListener('pointerdown', down)
      removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('blur', up)
      document.removeEventListener('visibilitychange', wake)
      box.replaceChildren()
    }
  }, [light])

  return (
    <section ref={root} className="hero" data-ready={ready || undefined} aria-label={t('Introduction')}>
      <div className="hero__stage" aria-hidden="true"><div className="hero__fade"><div ref={host} className="hero__hands" /></div></div>
      <div ref={foot} className="hero__foot">
        <p className="hero__role"><strong>{NAME}</strong> {t('Creative director and art director focused on web solutions, based in Brazil.')}</p>
        <div className="hero__actions">
          <button type="button" className="btn btn--solid" onClick={onWork}>{t('See the work')}</button>
          <a className="btn" href={resume} download>{t('Download résumé')}</a>
        </div>
      </div>
    </section>
  )
}
