import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Intro from './Intro.jsx'
import Scene from './Scene.jsx'
import Stars from './Stars.jsx'
import Glitch from './Glitch.jsx'
import Player from './Player.jsx'
import LpfdsNav from './LpfdsNav.jsx'
import SectionIcon from './SectionIcon.jsx'
import { ComingSoon, LogPage, MediaPanel, Strip, WhitePage } from './Pages.jsx'
import { DESIGN, LOGS, NAME, SECTIONS } from './data'
import { LanguageContext, LanguageSwitch, readLanguage, translate, useLanguage } from './language.jsx'
import { decodeText } from './decodeText.js'

const EXTRA = [{ id: 'about', label: 'About' }, { id: 'contact', label: 'Contact' }]
const PAGES = EXTRA.map((page) => page.id)
const LP = new URLSearchParams(location.search).get('header') !== 'clone'
const pathRoute = () => {
  const p = location.pathname.replace(/^\/|\/$/g, '')
  const ok = SECTIONS.some((s) => s.id === p) || PAGES.includes(p) || DESIGN.some((d) => `design/${d.project.slug}` === p)
  return ok ? p : ''
}
const projectOf = (r) => DESIGN.find((d) => `design/${d.project.slug}` === r)
const titleOf = (r) => projectOf(r)?.title ?? [...SECTIONS, ...EXTRA].find((s) => s.id === r)?.label ?? NAME

const usePortrait = () => {
  const q = '(aspect-ratio <= 1)'
  const [p, setP] = useState(() => matchMedia(q).matches)
  useEffect(() => {
    const m = matchMedia(q)
    const f = () => setP(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  return p
}

export default function App() {
  const [lang, setLang] = useState(readLanguage)
  const [intro, setIntro] = useState(true)
  const [route, setRoute] = useState(pathRoute)
  const [items, setItems] = useState({}) // item escolhido por seção de mídia
  const [carousel, setCarousel] = useState(false)
  const portrait = usePortrait()
  const homeRef = useRef(null)
  const menuRef = useRef(null)
  const contentRef = useRef(null)
  const menuButtonRef = useRef(null)
  const lastLanguage = useRef(lang)
  const t = useCallback((key, values) => translate(lang, key, values), [lang])
  const changeLanguage = (code) => {
    if (lang === code) return
    try { localStorage.setItem('language', code) } catch { /* storage indisponível */ }
    const url = new URL(location.href)
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', code)
      history.replaceState(history.state, '', url)
    }
    setLang(code)
  }

  const go = useCallback((r, push = true) => {
    setRoute(r)
    setCarousel(false)
    if (push && pathRoute() !== r) history.pushState(null, '', `/${r}${location.search}`)
  }, [])
  useEffect(() => {
    const f = () => { setRoute(pathRoute()); setLang(readLanguage()) }
    addEventListener('popstate', f)
    return () => removeEventListener('popstate', f)
  }, [])
  useEffect(() => {
    const f = (e) => e.key === 'Escape' && !e.defaultPrevented && route && !document.querySelector('.mnav[data-open], dialog[open]') && go('')
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [route, go])

  const section = SECTIONS.find((s) => s.id === route)
  const media = section?.type === 'media' ? section : null
  const item = media ? items[media.id] ?? media.items[0] : null
  const select = useCallback((it) => {
    setItems((m) => ({ ...m, [it.section]: it }))
    go(it.section)
  }, [go])

  const white = PAGES.includes(route) || !!projectOf(route)
  const sectionOpen = !!section
  const title = t(titleOf(route))
  useEffect(() => { document.title = route ? `${title} — ${NAME}` : NAME }, [route, title])

  // tamanho do menu: a fila de itens ocupa a largura toda (como no original)
  useLayoutEffect(() => {
    const fit = () => {
      const el = menuRef.current
      if (!el) return
      const c = document.createElement('canvas').getContext('2d')
      const style = getComputedStyle(el)
      c.font = `300 100px ${style.getPropertyValue('--sans')}`
      const controls = !LP ? el.querySelector('.language-switch')?.offsetWidth ?? 0 : 0
      const avail = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - controls
      const sum = SECTIONS.reduce((a, s) => a + c.measureText(t(s.label).toUpperCase()).width / 100, 0) + 0.6 * SECTIONS.length
      const size = Math.max(1, Math.min(avail / sum, innerHeight * 0.045))
      document.documentElement.style.setProperty('--menu-size', `${size}px`)
      if (!LP) el.style.fontSize = `${size}px`
      homeRef.current.style.setProperty('--header-height', `${Math.ceil(el.getBoundingClientRect().height)}px`)
    }
    const observer = new ResizeObserver(fit)
    observer.observe(menuRef.current, { box: 'border-box' })
    document.fonts.ready.then(fit)
    fit()
    addEventListener('resize', fit)
    return () => { observer.disconnect(); removeEventListener('resize', fit) }
  }, [t])

  useLayoutEffect(() => {
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en'
    if (lastLanguage.current === lang) return
    lastLanguage.current = lang
    return decodeText(homeRef.current)
  }, [lang, route])

  const mobileHome = !LP && portrait && !route
  const showCarousel = portrait && carousel && !LP
  const closeCarousel = () => {
    setCarousel(false)
    requestAnimationFrame(() => menuButtonRef.current?.focus())
  }
  useEffect(() => {
    if (!intro) contentRef.current?.focus({ preventScroll: true })
  }, [route, intro])
  const endIntro = useCallback(() => setIntro(false), [])
  return (
    <LanguageContext.Provider value={{ lang, t, changeLanguage }}><div
      ref={homeRef}
      className={`home${LP ? ' home--lpfds' : ''}${white ? ' home--white' : ''}${mobileHome ? ' home--mobile-home' : ''}`}
    >
      <main ref={contentRef} className="site-content" tabIndex={-1} inert={intro || showCarousel}>
        {LP ? (
          <LpfdsNav ref={menuRef} route={route} extra={EXTRA} isCurrent={(id) => route === id || (id === 'design' && !!projectOf(route))} onGo={go} />
        ) : (
          <nav ref={menuRef} className="menu-line tag-bar" aria-label={t('Main')} inert={mobileHome}>
            <h1 className="menu-title" aria-label={title}>
              <Glitch text={title} spread always />
            </h1>
            <span className="menu-line__text">
              {SECTIONS.map((s) => <Tag key={s.id} href={`/${s.id}`} label={t(s.label)} current={route === s.id || (s.id === 'design' && !!projectOf(route))} onClick={() => go(route === s.id ? '' : s.id)} />)}
              <LanguageSwitch />
            </span>
          </nav>
        )}

        {LP && <h1 className="sr-only">{title}</h1>}
        <Stars />
        <Scene open={sectionOpen || white} onPick={select} />

        <SectionIcon id={media ? null : section?.id} open={sectionOpen && !media} className={route === 'experience' ? 'section-icon--compact' : ''} />
        {SECTIONS.filter((s) => s.type === 'log').map((s) => (
          <LogPage key={s.id} id={s.id} label={t(s.label)} data={LOGS[lang][s.id]} open={route === s.id} portrait={portrait} />
        ))}
        <ComingSoon open={section?.type === 'soon'} />
        <MediaPanel section={media} item={item} onSelect={select} onOpen={(it) => go(`design/${it.project.slug}`)} />
        <Strip route={route} item={item} onSelect={(it) => (it.project && it.id === item?.id ? go(`design/${it.project.slug}`) : select(it))} hidden={!sectionOpen || (portrait && section?.type === 'log')} />

        <WhitePage route={route} onBack={() => go(projectOf(route) ? 'design' : '')} onGo={go} portrait={portrait} />

        {!LP && (<>
        <nav className={`mobile-menu${mobileHome ? ' mobile-menu--shown' : ''}`} aria-label={t('Main')} inert={!mobileHome}>
          <h1 className="menu-title mobile-menu__title" aria-label={NAME}><Glitch text={NAME} spread always /></h1>
          <ul className="mobile-menu__items">
            {[...SECTIONS, ...EXTRA].map((s) => (
              <li key={s.id}>
                <a className="mobile-menu__item" href={`/${s.id}${location.search}`} onClick={(e) => { e.preventDefault(); go(s.id) }}>{t(s.label)}</a>
              </li>
            ))}
            <li><LanguageSwitch /></li>
          </ul>
        </nav>
        <button ref={menuButtonRef} type="button" className={`mobile-menu-button${!mobileHome ? ' mobile-menu-button--shown' : ''}`} aria-haspopup="dialog" onClick={() => setCarousel(true)}>{t('Menu')}</button>
        </>)}

        <nav className="menu-line footer-bar" aria-label={t('Site')}>
          <span className="menu-line__text">
            <Tag href="/about" label={t('About')} current={route === 'about'} onClick={() => go(route === 'about' ? '' : 'about')} />
            <span className="footer-player"><Player /></span>
            <Tag href="/contact" label={t('Contact')} current={route === 'contact'} onClick={() => go(route === 'contact' ? '' : 'contact')} />
          </span>
        </nav>
      </main>

      {!LP && <Carousel open={showCarousel} route={route} onClose={closeCarousel} onGo={(next) => next === route ? closeCarousel() : go(next)} />}
      {intro && <Intro onDone={endIntro} enterLabel={t('Enter')} enterSiteLabel={t('Enter the site')} />}
    </div></LanguageContext.Provider>
  )
}

function Tag({ href, label, current, onClick }) {
  const ref = useRef(null)
  return (
    <a ref={ref} className="tag" href={`${href}${location.search}`} aria-label={label} aria-current={current ? 'page' : undefined} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); onClick() }}>
      <Glitch text={label} hoverRef={ref} />
    </a>
  )
}

// Carrossel do celular: disco 3D com todos os destinos; arrastar gira, tocar escolhe.
function Carousel({ open, route, onClose, onGo }) {
  const { t } = useLanguage()
  const all = [{ id: '', label: 'Home' }, ...SECTIONS, ...EXTRA]
  const n = all.length
  const step = 360 / n
  const [rot, setRot] = useState(0)
  const drag = useRef(null)
  const dialog = useRef(null)
  const [dragging, setDragging] = useState(false)
  const move = (amount) => setRot((current) => current + amount * step)
  useLayoutEffect(() => {
    if (!open) { dialog.current.close(); return }
    setRot(-Math.max(0, all.findIndex((a) => a.id === route || (a.id === 'design' && route.startsWith('design/')))) * step)
    dialog.current.showModal()
  }, [open, route]) // eslint-disable-line react-hooks/exhaustive-deps
  const endDrag = () => {
    if (drag.current?.moved) setRot((current) => Math.round(current / step) * step)
    drag.current = null
    setDragging(false)
  }
  const R = 21 // em
  return (
    <dialog className="menu-carousel" ref={dialog} aria-label={t('Main menu')} onCancel={(e) => { e.preventDefault(); onClose() }} onClick={(e) => { if (e.target === dialog.current) onClose() }} onKeyDown={(e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); move(e.key === 'ArrowLeft' ? 1 : -1) }
    }}>
      <div className="menu-carousel__frame">
        <button type="button" className="menu-carousel__arrow menu-carousel__arrow--prev" aria-label={t('Previous section')} onClick={() => move(1)} />
        <button type="button" className="menu-carousel__arrow menu-carousel__arrow--next" aria-label={t('Next section')} onClick={() => move(-1)} />
        <div
        className="menu-carousel__disk"
        onPointerDown={(e) => { drag.current = { x: e.clientX, r: rot, moved: false } }}
        onPointerMove={(e) => {
          if (!drag.current) return
          const dx = e.clientX - drag.current.x
          if (Math.abs(dx) <= 6 && !drag.current.moved) return
          if (!drag.current.moved) e.currentTarget.setPointerCapture(e.pointerId)
          drag.current.moved = true
          setDragging(true)
          setRot(drag.current.r + dx * 0.5)
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {all.map((a, i) => {
          const ang = ((i * step + rot) % 360 + 540) % 360 - 180
          const rad = (ang * Math.PI) / 180
          const center = Math.abs(ang) < step / 2
          return (
            <button
              key={a.id || 'home'}
              type="button"
              className="menu-carousel__item"
              tabIndex={center && !dragging ? 0 : -1}
              aria-hidden={!center || undefined}
              style={{
                transform: `translate(-50%, -50%) translateX(${Math.sin(rad) * R}em) translateZ(${(Math.cos(rad) - 1) * R}em) rotateY(${ang}deg)`,
                opacity: Math.abs(ang) > 50 ? 0 : 1 - Math.abs(ang) / 44,
                pointerEvents: !center || dragging ? 'none' : 'auto',
                transition: dragging ? 'none' : undefined,
              }}
              onClick={() => onGo(a.id)}
            >
              {t(a.label)}
            </button>
          )
        })}
      </div>
        <LanguageSwitch />
      </div>
    </dialog>
  )
}
