import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { DESIGN, mediaNote, projectText } from './data'
import DesignFrame from './DesignFrame.jsx'
import { Art, Strip } from './Pages.jsx'
import { drawSphere } from './Planets.jsx'
import { projectIntent } from './project-route.js'
import { useLanguage } from './language.jsx'
import './DesignView.css'

// Design view (/design-view): same panel as the Design section, but the model on the left is an
// ASCII world drawn by the home planets renderer, 14 reliefs, repeated in order when there are more projects.
const MODELS = ['jovian', 'rocky', 'basalt', 'storm', 'ice', 'continents', 'clouds', 'lunar', 'rings', 'grid', 'spiral', 'dunes', 'cells', 'stripes']
const styleOf = (i) => ({ model: MODELS[i % MODELS.length], tilt: (((i * 5) % 9) - 4) * 0.07 })
const EXIT = 360, ENTER = 560 // ms: the old world dissolves into dust, the new one condenses from it
const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2)
const modified = (e) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey

function AsciiModel({ index, light }) {
  const ref = useRef(null)
  const api = useRef(null)
  useEffect(() => {
    const c = ref.current
    const g = c.getContext('2d')
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let W = 0, H = 0, dpr = 1, raf = 0, last = performance.now(), time = 0
    let fg = '#ece7dc', accent = '#ff5269'
    // trans: { from, to, t0 }; from = -1 means "nothing to dissolve" (first entrance)
    let shown = index, trans = motion.matches ? null : { from: -1, to: index, t0: performance.now() - EXIT }
    const colors = () => {
      const cs = getComputedStyle(c)
      fg = cs.getPropertyValue('--fg').trim() || fg
      accent = cs.getPropertyValue('--accent').trim() || accent
    }
    const size = () => {
      dpr = Math.min(1.5, devicePixelRatio || 1) // same DPR cap as the home: ASCII does not need more
      W = c.clientWidth; H = c.clientHeight
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr)
    }
    const draw = (now) => {
      if (!motion.matches) time += Math.min(50, now - last) / 1000
      last = now
      if (!g) return
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, W, H)
      const r0 = Math.min(W, H) * 0.4
      if (r0 < 8) return
      const ch = r0 > 90 ? 9 : 7
      g.font = `${ch}px ui-monospace, Menlo, Consolas, monospace`
      g.textAlign = 'center'; g.textBaseline = 'middle'
      let i = shown, r = r0, dust = 0, dense = 0, color = fg
      if (trans) {
        const t = now - trans.t0
        if (t < EXIT) { // like the home zoom: grows, gets denser, breaks into dust
          const e = ease(t / EXIT)
          i = trans.from; r = r0 * (1 + 0.3 * e); dust = 0.97 * e; dense = e; color = accent
        } else if (t < EXIT + ENTER) { // reverse: dust condenses back into a world
          const e = ease((t - EXIT) / ENTER)
          i = trans.to; r = r0 * (0.7 + 0.3 * e); dust = 0.97 * (1 - e); dense = 1 - e; color = accent
        } else { shown = trans.to; i = shown; trans = null }
      }
      if (i < 0) return
      drawSphere(g, W / 2, H / 2, r, time * 0.35 + i * 0.9, color, 1 - dust * dust * 0.45, ch, ch * 0.6, { ...styleOf(i), dust, dense, symmetric: true })
      g.globalAlpha = 1
    }
    const loop = (now) => {
      raf = 0
      draw(now)
      if ((trans || !motion.matches) && !document.hidden) raf = requestAnimationFrame(loop)
    }
    const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop) } }
    api.current = {
      go(next) {
        if (next === (trans ? trans.to : shown)) return
        const now = performance.now()
        if (motion.matches) { shown = next; trans = null }
        else if (trans && now - trans.t0 < EXIT) trans.to = next // still dissolving: just swap the target
        else if (trans) { // mid-condense: dissolve it from the same dust level (ease is symmetric)
          const u = (now - trans.t0 - EXIT) / ENTER
          trans = { from: trans.to, to: next, t0: now - EXIT * (1 - u) }
        } else trans = { from: shown, to: next, t0: now }
        kick()
      },
      refresh() { colors(); kick() },
    }
    const resize = new ResizeObserver(() => { size(); kick() })
    resize.observe(c)
    const onMotion = () => { trans = null; kick() }
    document.addEventListener('visibilitychange', kick)
    motion.addEventListener('change', onMotion)
    colors(); size(); kick()
    return () => {
      cancelAnimationFrame(raf)
      resize.disconnect()
      document.removeEventListener('visibilitychange', kick)
      motion.removeEventListener('change', onMotion)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- index goes through api.go
  useEffect(() => { api.current?.go(index) }, [index])
  useEffect(() => { api.current?.refresh() }, [light])
  return <canvas ref={ref} className="design-view__model" aria-hidden="true" />
}

export default function DesignView({ onOpen, light }) {
  const { lang, t } = useLanguage()
  const [index, setIndex] = useState(0)
  const [fadeBottom, setFadeBottom] = useState(false)
  const details = useRef(null)
  const current = useRef(0)
  current.current = index
  const item = DESIGN[index]
  const href = `/design/${item.project.slug}${location.search}`
  const intent = projectIntent(item)
  const open = (e) => {
    if (modified(e)) return
    e.preventDefault()
    onOpen(item)
  }
  // same rule as the Design strip: clicking the current thumbnail opens the project
  const select = (it) => {
    const n = DESIGN.indexOf(it)
    if (n === index) onOpen(it)
    else setIndex(n)
  }

  useEffect(() => {
    const key = (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]') || e.target.closest?.('input, textarea')) return
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        setIndex((n) => (n + (e.key === 'ArrowRight' ? 1 : -1) + DESIGN.length) % DESIGN.length)
      } else if (e.key === 'Enter' && !e.target.closest?.('a, button')) { // focused links/buttons keep their own Enter
        e.preventDefault()
        onOpen(DESIGN[current.current])
      }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [onOpen])

  useLayoutEffect(() => {
    const el = details.current
    el.scrollTop = 0
    const update = () => setFadeBottom(el.scrollHeight - el.clientHeight - el.scrollTop > 2)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    el.addEventListener('scroll', update, { passive: true })
    return () => { observer.disconnect(); el.removeEventListener('scroll', update) }
  }, [index, lang])

  const note = mediaNote(item, lang)
  return (
    <>
      <section className="media-panel media-panel--design media-panel--open design-view" aria-label={t('Design')}>
        <AsciiModel index={index} light={light} />
        <div className="item-details" ref={details} tabIndex={0} data-fade-bottom={fadeBottom || undefined} aria-label={t('{title} details', { title: item.title })} aria-live="polite">
          <div className="item-details__item" key={item.id}>
            <h2>{item.title}</h2>
            <p className="item-details__meta">{projectText(item.project, lang).category}</p>
            {note && <p className="item-details__summary">{note}</p>}
            <a className="project-link" href={href} {...intent} onClick={open}>{t('Open project')}</a>
          </div>
        </div>
        <div className="item-view">
          <DesignFrame as="a" className="media-frame design-frame" href={href} {...intent} onClick={open} aria-label={t('Open {title}', { title: item.title })} tabIndex={-1}>
            <Art key={item.id} item={item} size={900} light={light} />
          </DesignFrame>
        </div>
      </section>
      <Strip route="design" item={item} onSelect={select} hidden={false} light={light} />
    </>
  )
}
