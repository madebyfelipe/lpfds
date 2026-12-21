import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import AsciiImage, { animate } from './ascii-image.jsx'
import { AsciiGL, loadImage, themeColors } from './ascii-gl.js'
import { DESIGN, EMAIL, PHONE, SOCIAL, projectText } from './data'
import { coverSource } from './design-images.js'
import Flight from './Flight.jsx'
import Hero from './Hero.jsx'
import Rise from './Rise.jsx'
import { LOGS } from './logs.js'
import { projectIntent } from './project-route.js'
import { onVitals, readVitals, startVitals } from './vitals.js'
import { useLanguage } from './language.jsx'
import './landing.css'
import './motion.css'

const SectionIcon = lazy(() => import('./SectionIcon.jsx'))
const Planets = lazy(() => import('./Planets.jsx'))
startVitals()

const modified = (e) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey
const bySlug = (slug) => DESIGN.find((d) => d.project.slug === slug)
// [projeto, largura na grade]; a ordem alterna site e marca, e a grade é editorial: cada linha tem um peso
const FEATURED = [['estruturart', 'wide'], ['liz-helena', 'left'], ['v4-oliveira', 'right'], ['dazz', 'tall'], ['grupo-carnevali', 'beside'], ['monte', 'wide'], ['doce-afeto', 'low'], ['dog-cole', 'end'], ['lotus', 'left'], ['prismapay', 'right']].map(([slug, slot]) => ({ item: bySlug(slug), slot }))
const FEATURED_SIZES = { wide: '(max-width: 760px) 100vw, 94vw' }

// link interno: respeita Ctrl/Cmd+clique e a query (?lang, ?theme)
function Go({ to, onGo, children, ...rest }) {
  return <a href={`/${to}${location.search}`} {...rest} onClick={(e) => { if (modified(e)) return; e.preventDefault(); onGo(to) }}>{children}</a>
}

export default function Landing({ open, route, light, onGo, onCase, onSection, onIntent, onIntro, onOrbit }) {
  const { t, lang } = useLanguage()
  const root = useRef(null), work = useRef(null)
  const resume = `/assets/cv/${lang === 'pt' ? 'Felipe_Silva_Curriculo_PT' : 'Felipe_Silva_Resume_EN'}.pdf`
  // o cabeçalho ganha fundo quando a página sai do topo
  useEffect(() => {
    const el = root.current
    const home = el.closest('.home')
    const closing = el.querySelector('.closing')
    const onScroll = () => {
      home.toggleAttribute('data-scrolled', el.scrollTop > 40)
      home.toggleAttribute('data-closing', el.scrollTop > closing.offsetTop - 40)
    }
    onScroll()
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => { el.removeEventListener('scroll', onScroll); home.removeAttribute('data-scrolled'); home.removeAttribute('data-closing') }
  }, [])
  const toWork = () => work.current.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  return (
    <div ref={root} className={`landing${open ? '' : ' landing--away'}`} inert={!open} tabIndex={-1}>
      <Hero active={open} light={light} onWork={toWork} resume={resume} />
      <Flight active={open} light={light} onCase={onCase} />
      <Work innerRef={work} light={light} onCase={onCase} />
      <Index light={light} onCase={onCase} />
      <Systems open={open} light={light} onGo={onGo} />
      <Track onGo={onGo} resume={resume} />
      <Orbit root={root} open={open} route={route} light={light} onGo={onSection} onIntent={onIntent} onOrbit={onOrbit} />
      <Closing onIntro={onIntro} resume={resume} open={open} />
    </div>
  )
}

// ---------- trabalho em destaque ----------
function Work({ innerRef, light, onCase }) {
  const { t, lang } = useLanguage()
  return (
    <section ref={innerRef} className="work" aria-labelledby="work-title">
      <Rise id="work-title" className="display" text={t('Selected work')} />
      <div className="work__grid">
        {FEATURED.map(({ item, slot }) => {
          const text = projectText(item.project, lang)
          return (
            <article key={item.id} className={`work__item work__item--${slot}`}>
              <a className="work__link" href={`/design/${item.project.slug}${location.search}`} data-case={item.project.slug} {...projectIntent(item)}
                onClick={(e) => { if (modified(e)) return; e.preventDefault(); onCase(item, e.currentTarget.querySelector('.ascii-image')) }}>
                <AsciiImage light={light} focus={slot === 'wide' ? 34 : 50} {...coverSource(item, FEATURED_SIZES[slot] ?? '(max-width: 760px) 100vw, 56vw')}
                  width={item.project.w} height={item.project.h} loading="lazy" alt="" />
                <span className="work__caption">
                  <span className="work__client">{item.title}</span>
                  <span className="work__kind">{text.category}</span>
                  <span className="work__tagline">{text.tagline}</span>
                </span>
              </a>
            </article>
          )
        })}
      </div>
    </section>
  )
}

// ---------- índice de todos os projetos, com a capa seguindo o cursor ----------
function Index({ light, onCase }) {
  const { t, lang } = useLanguage()
  const list = useRef(null), float = useRef(null)
  const api = useRef(null)
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const el = list.current, c = float.current
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const w = 420, h = 300
    let r
    try { r = new AsciiGL(c) } catch { return }
    const dpr = Math.min(1.5, devicePixelRatio || 1)
    c.width = w * dpr; c.height = h * dpr
    const cache = {}
    const colors = themeColors(el)
    let x = 0, y = 0, tx = 0, ty = 0, cur = null, prev = null, t0 = 0, stop = null, on = false, seen = false
    const step = (now) => {
      const k = reduced || !seen ? 1 : 0.16
      seen = true
      x += (tx - x) * k; y += (ty - y) * k
      c.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${reduced ? 0 : Math.max(-5, Math.min(5, (tx - x) * 0.05))}deg)`
      if (cur) {
        const u = reduced ? 1 : Math.min(1, (now - t0) / 520)
        r.draw({ w: c.width, h: c.height, cell: Math.round(11 * dpr), a: prev ?? cur, b: cur, mix: Math.min(1, u * 1.6), reveal: 0.12 + u * 0.98, time: now / 1000, colors })
        if (u >= 1) prev = cur
      }
      if (!on) { stop?.(); stop = null }
    }
    const place = (e) => {
      tx = Math.min(e.clientX + 28, innerWidth - w - 24)
      ty = Math.max(90, Math.min(e.clientY - h / 2, innerHeight - h - 24))
    }
    const over = async (e) => {
      const row = e.target.closest('[data-cover]')
      if (!row || e.pointerType !== 'mouse') return
      place(e)
      const src = row.dataset.cover
      const load = cache[src] ??= loadImage(src).then((img) => r.texture(img))
      el.dataset.hover = src
      try {
        const next = await load
        if (el.dataset.hover !== src || next === cur && on) return
        prev = on ? cur : next; cur = next; t0 = performance.now()
        if (!on) { on = true; seen = false }
        c.dataset.on = ''
        stop ??= animate(step)
      } catch { delete cache[src] }
    }
    const out = () => { on = false; delete el.dataset.hover; delete c.dataset.on }
    el.addEventListener('pointerover', over)
    el.addEventListener('pointermove', place, { passive: true })
    el.addEventListener('pointerleave', out)
    api.current = out
    return () => { stop?.(); el.removeEventListener('pointerover', over); el.removeEventListener('pointermove', place); el.removeEventListener('pointerleave', out); }
  }, [light])
  return (
    <section className="index" aria-labelledby="index-title">
      <h2 id="index-title" className="index__title">{t('All {n} projects', { n: DESIGN.length })}</h2>
      <ol ref={list} className="index__list">
        {DESIGN.map((item) => (
          <li key={item.id}>
            <a href={`/design/${item.project.slug}${location.search}`} data-cover={item.image.replace(/\.jpg$/, `-${Math.min(768, item.project.w)}.webp`)} {...projectIntent(item)}
              onClick={(e) => { if (modified(e)) return; e.preventDefault(); api.current?.(); onCase(item) }}>
              <span className="index__client">{item.title}</span>
              <span className="index__kind">{projectText(item.project, lang).category}</span>
              <span className="index__url">{item.project.url}</span>
            </a>
          </li>
        ))}
      </ol>
      <canvas ref={float} className="index__float" aria-hidden="true" />
    </section>
  )
}

// ---------- sistemas em código: um modelo 3D que vira o próximo conforme a leitura ----------
const SYSTEM_MODELS = ['mic', 'bars', 'berry', 'mail', 'knife'] // na ordem de LOGS.coding.entries
function Systems({ open, light, onGo }) {
  const { t, lang } = useLanguage()
  const ref = useRef(null), list = useRef(null)
  const near = useNear(ref)
  const [at, setAt] = useState(-1)
  useEffect(() => {
    const scroller = ref.current.parentElement
    const rows = [...list.current.children].slice(0, SYSTEM_MODELS.length)
    let on = -1
    const read = () => {
      const line = innerHeight * (innerWidth <= 760 || innerWidth <= innerHeight ? 0.66 : 0.56)
      let n = -1
      rows.forEach((row, i) => { if (row.getBoundingClientRect().top < line) n = i })
      if (n !== on) { on = n; setAt(n) }
    }
    if (near) { read(); scroller.addEventListener('scroll', read, { passive: true }) }
    return () => scroller.removeEventListener('scroll', read)
  }, [near])
  return (
    <section ref={ref} className="systems" aria-labelledby="systems-title">
      <div className="systems__side">
        <Rise id="systems-title" className="display" text={t('I also build the software')} />
      </div>
      <div className="systems__model">{near && <Suspense><SectionIcon id={SYSTEM_MODELS[at] ?? 'coding'} open={open} light={light} /></Suspense>}</div>
      <ul ref={list} className="systems__list">
        {LOGS[lang].coding.entries.map((e, i) => {
          const repo = e.links?.find(([name]) => name === 'GitHub')?.[1]
          return (
            <li key={e.head} data-on={i === at || undefined}>
              <h3>{e.head}</h3>
              <p>{e.meta}</p>
              <p className="systems__tags">{e.tags.join(' / ')}</p>
              {repo && <a className="project-link" href={repo} target="_blank" rel="noreferrer">GitHub<span aria-hidden="true"> ↗</span></a>}
            </li>
          )
        })}
        <li className="systems__more"><Go to="coding" onGo={onGo} className="btn">{t('How each one works')}</Go></li>
      </ul>
    </section>
  )
}

// monta conteúdo pesado só perto da tela
function useNear(ref, margin = '300px') {
  const [near, setNear] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: margin })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [ref, margin])
  return near
}

// ---------- experiência: linha do tempo em ASCII, com as datas de experience.md ----------
// [início, fim] em anos decimais, na ordem de LOGS.experience.entries; null = até hoje
const m = (year, month) => year + (month - 1) / 12
const SPANS = [[m(2026, 6), null], [m(2026, 2), m(2026, 7)], [m(2025, 12), m(2026, 7)], [2019, null], [m(2024, 8), m(2026, 1)], [m(2024, 2), m(2024, 9)], [m(2023, 7), m(2024, 3)]]
const FROM = 2019
function Track({ onGo, resume }) {
  const { t, lang } = useLanguage()
  const ref = useRef(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 0.2 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])
  const date = new Date(), now = m(date.getFullYear(), date.getMonth() + 1), end = Math.max(2027, Math.ceil(now))
  const years = Array.from({ length: end - FROM }, (_, i) => FROM + i)
  const pct = (v) => `${((v - FROM) / (end - FROM)) * 100}%`
  const jobs = LOGS[lang].experience.entries.slice(0, SPANS.length)
  return (
    <section ref={ref} className="track" data-seen={seen || undefined} aria-labelledby="track-title">
      <Rise id="track-title" className="display" text={t('Seven years of practice')} />
      <div className="track__chart">
        <div className="track__years" aria-hidden="true">{years.map((y) => <span key={y} style={{ left: pct(y) }}>{y}</span>)}</div>
        <ol className="track__jobs">
          {jobs.map((job, i) => {
            const cut = job.head.indexOf(', '), [a, b] = SPANS[i]
            return (
              <li key={job.head} style={{ '--i': i }}>
                <p className="track__job"><strong>{job.head.slice(0, cut)}</strong><span>{job.head.slice(cut + 2)}</span><time>{job.meta}</time></p>
                <span className="track__lane" aria-hidden="true">
                  <span className="track__bar" data-now={b === null || undefined} style={{ left: pct(a), right: `calc(100% - ${pct(b ?? now)})` }}><span>{(b === null ? '###>' : '====').repeat(60)}</span></span>
                </span>
              </li>
            )
          })}
        </ol>
      </div>
      <p className="track__links">
        <Go to="experience" onGo={onGo} className="btn">{t('Roles and tools in detail')}</Go>
        <a className="btn" href={resume} download>{t('Download résumé')}</a>
      </p>
    </section>
  )
}

// ---------- planetas: o universo pessoal, com o zoom de entrada nas seções ----------
function Orbit({ root, open, route, light, onGo, onIntent, onOrbit }) {
  const { t } = useLanguage()
  const ref = useRef(null)
  const near = useNear(ref, '600px')
  const [mounted, setMounted] = useState(false)
  const [inView, setInView] = useState(false)
  useEffect(() => { if (near) setMounted(true) }, [near])
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { root: root.current })
    // o player da rádio acompanha o capítulo dos planetas: entra quando ele ocupa o rodapé da tela
    // na grade do retrato basta cruzar a base; na órbita, só com a cena inteira na tela (senão cobre um planeta)
    const tall = innerWidth <= innerHeight
    const dock = new IntersectionObserver(([e]) => onOrbit(tall ? e.isIntersecting : e.intersectionRatio > 0.93),
      { root: root.current, threshold: tall ? 0 : [0, 0.93, 0.99], rootMargin: tall ? '-94% 0px -5% 0px' : '0px' })
    io.observe(ref.current); dock.observe(ref.current)
    return () => { io.disconnect(); dock.disconnect() }
  }, [root, onOrbit])
  // a câmera entra no planeta com a seção enquadrada
  const align = () => {
    const el = ref.current
    if (innerWidth > innerHeight) root.current.scrollTo({ top: el.offsetTop, behavior: 'smooth' })
  }
  return (
    <section ref={ref} className="orbit" aria-labelledby="orbit-title" onClickCapture={align}>
      <div className="orbit__head">
        <Rise id="orbit-title" className="display" text={t('Also in orbit')} />
        <p>{t('Every section of this site is a planet. One of them is my own live radio.')}</p>
      </div>
      {mounted && <Suspense fallback={null}>
        <Planets open={!open} idle={!inView} route={route} onGo={onGo} onIntent={onIntent} light={light} />
      </Suspense>}
    </section>
  )
}

// letras que se erguem perto do cursor ou do dedo
function Letters({ text }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current, host = el.closest('.closing')
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lift = (x, y) => {
      const boxes = [...el.children].map((c) => [c, c.offsetLeft + c.offsetWidth / 2]), b = el.getBoundingClientRect()
      const reach = Math.max(70, b.width * 0.13), dy = Math.max(0, 1 - Math.abs(y - (b.top + b.height / 2)) / (b.height * 1.6))
      for (const [c, at] of boxes) { const k = Math.max(0, 1 - Math.abs(x - b.left - (at - el.offsetLeft)) / reach) ** 2 * dy; c.style.transform = k ? `translateY(${-k * 0.3}em) rotate(${(x - b.left - (at - el.offsetLeft)) / reach * -9 * k}deg)` : '' }
    }
    const move = (e) => lift(e.clientX, e.clientY)
    const rest = () => { for (const c of el.children) c.style.transform = '' }
    host.addEventListener('pointermove', move, { passive: true }); host.addEventListener('pointerdown', move, { passive: true })
    for (const n of ['pointerleave', 'pointerup', 'pointercancel']) host.addEventListener(n, rest)
    return () => { host.removeEventListener('pointermove', move); host.removeEventListener('pointerdown', move); for (const n of ['pointerleave', 'pointerup', 'pointercancel']) host.removeEventListener(n, rest) }
  }, [])
  return <span ref={ref} className="letters" aria-hidden="true">{[...text].map((c, i) => <span key={i}>{c}</span>)}</span>
}

// ---------- contato + números medidos na visita ----------
function Closing({ onIntro, resume, open }) {
  const { t } = useLanguage()
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const id = setTimeout(() => setCopied(false), 1800)
    return () => clearTimeout(id)
  }, [copied])
  const copy = async () => { try { await navigator.clipboard.writeText(EMAIL); setCopied(true) } catch { location.href = `mailto:${EMAIL}` } }
  return (
    <footer className="closing" aria-labelledby="closing-title">
      <h2 id="closing-title" className="closing__title">{t('Hiring? Write to me.')}</h2>
      <a className="closing__email" aria-label={EMAIL} href={`mailto:${EMAIL}`}><Letters text={EMAIL} /></a>
      <div className="closing__row">
        <button type="button" className="btn" onClick={copy}><span aria-live="polite">{copied ? t('Copied') : t('Copy email')}</span></button>
        <a className="btn" href={resume} download>{t('Download résumé')}</a>
        <a className="btn" href={PHONE.href}>{PHONE.label}</a>
      </div>
      <ul className="closing__social" aria-label={t('Social profiles')}>
        {SOCIAL.map((s) => <li key={s.label}><a href={s.href} target="_blank" rel="noopener noreferrer">{s.label}<span aria-hidden="true"> ↗</span><span className="sr-only"> {t('(opens in new tab)')}</span></a></li>)}
      </ul>
      <Vitals open={open} />
      <button type="button" className="closing__intro" onClick={onIntro}>[ {t('Play the opening')} ]</button>
    </footer>
  )
}

function Vitals({ open }) {
  const { t, lang } = useLanguage()
  const ref = useRef(null)
  const near = useNear(ref)
  const [data, setData] = useState(null)
  useLayoutEffect(() => {
    if (!near || !open) return
    const read = () => setData(readVitals())
    read()
    return onVitals(read)
  }, [near, open])
  const n = (v, digits) => v.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en', { minimumFractionDigits: digits, maximumFractionDigits: digits })
  const rows = data ? [
    data.lcp && [`${n(data.lcp / 1000, 2)} s`, t('to the largest paint')],
    data.cls !== null && [n(data.cls, 3), t('layout shift')],
    data.js && [`${n(data.js / 1024, 0)} kB`, t('of JavaScript, all chunks so far')],
    ['0', t('3D libraries: every shape here is hand-written WebGL')],
  ].filter(Boolean) : []
  return (
    <div ref={ref} className="vitals">
      <p>{t('This visit, measured by your own browser')}</p>
      <dl>{rows.map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </div>
  )
}
