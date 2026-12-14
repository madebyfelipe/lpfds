import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Intro from './Intro.jsx'
import Glitch from './Glitch.jsx'
import Player from './Player.jsx'
import SectionIcon from './SectionIcon.jsx'
import { ComingSoon, MediaPanel, Strip, WhitePage } from './Pages.jsx'
import { DESIGN, NAME, SECTIONS, projectText } from './data'
import { pageMeta, SITE_URL } from './seo.js'
import { LanguageContext, LanguageSwitch, readLanguage, translate } from './language.jsx'
import { decodeText } from './decodeText.js'
import { onIntent, prefetchProjectModule, ProjectPage } from './project-route.js'
import { lazyRoute } from './route-loader.js'
import { ensureRadio } from './radio-client.js'

const Scene = lazy(() => import('./Scene.jsx'))
const Planets = lazy(() => import('./Planets.jsx')) // home B
const HOME_B = new URLSearchParams(location.search).get('home') !== 'a' // ?home=b; o go() mantém a query
const [LogPage, prefetchLog] = lazyRoute(() => import('./LogPage.jsx'))
const logIntent = onIntent(prefetchLog)
const [DesignView] = lazyRoute(() => import('./DesignView.jsx'))
const DESIGN_VIEW = 'design-view' // ASCII Design selection; does not replace /design
const [NotFound] = lazyRoute(() => import('./NotFound.jsx'))
const NOT_FOUND = 'not-found' // rota interna: qualquer caminho que não existe (a URL digitada fica)
const [RadioPage, prefetchRadioPage] = lazyRoute(() => import('./RadioPage.jsx'))
const prefetchRadio = () => { prefetchRadioPage(); ensureRadio().catch(() => {}) }
const radioIntent = onIntent(prefetchRadio)
const sectionIntent = (s) => (s.type === 'log' ? logIntent : s.type === 'radio' ? radioIntent : undefined)
// pré-carrega o chunk da seção (hover/foco/toque num planeta da home B)
const prefetchSection = (id) => {
  const s = SECTIONS.find((x) => x.id === id)
  if (s?.type === 'log') prefetchLog()
  else if (s?.type === 'radio') prefetchRadio()
}

const EXTRA = [{ id: 'about', label: 'About' }, { id: 'contact', label: 'Contact' }]
const PAGES = EXTRA.map((page) => page.id)
const MOBILE_NAV = '(aspect-ratio <= 1), (max-width: 1120px), (max-height: 500px) and (pointer: coarse)' // abaixo disso as seções ficam < 13px com About/Contact no header
const pathRoute = () => {
  const p = location.pathname.replace(/^\/|\/$/g, '')
  if (!p) return ''
  const ok = SECTIONS.some((s) => s.id === p) || PAGES.includes(p) || p === DESIGN_VIEW || DESIGN.some((d) => `design/${d.project.slug}` === p)
  return ok ? p : NOT_FOUND
}
const projectOf = (r) => DESIGN.find((d) => `design/${d.project.slug}` === r)
const titleOf = (r) => projectOf(r)?.title ?? (r === DESIGN_VIEW ? 'Design' : r === NOT_FOUND ? 'Page not found' : undefined) ?? [...SECTIONS, ...EXTRA].find((s) => s.id === r)?.label ?? NAME

const useMediaQuery = (q) => {
  const [p, setP] = useState(() => matchMedia(q).matches)
  useEffect(() => {
    const m = matchMedia(q)
    const f = () => setP(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [q])
  return p
}

export default function App() {
  const [lang, setLang] = useState(readLanguage)
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme)
  const [intro, setIntro] = useState(() => pathRoute() !== NOT_FOUND) // link quebrado vai direto à 404
  const [route, setRoute] = useState(pathRoute)
  const project = projectOf(route)
  const notFound = route === NOT_FOUND
  const [hasScene, setHasScene] = useState(() => !project && !notFound)
  const [items, setItems] = useState({}) // item escolhido por seção de mídia
  const [menuOpen, setMenuOpen] = useState(false)
  const [radioSeen, setRadioSeen] = useState(() => pathRoute() === 'radio')
  const portrait = useMediaQuery('(aspect-ratio <= 1)')
  const mobileNav = useMediaQuery(MOBILE_NAV)
  const showMenu = mobileNav && menuOpen
  const light = theme === 'light'
  const homeRef = useRef(null)
  const headerRef = useRef(null)
  const menuRef = useRef(null)
  const contentRef = useRef(null)
  const menuButtonRef = useRef(null)
  const panelRef = useRef(null)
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
  const changeTheme = () => {
    const next = light ? 'dark' : 'light'
    try { localStorage.setItem('theme', next) } catch { /* storage indisponível */ }
    const url = new URL(location.href)
    if (url.searchParams.has('theme')) {
      url.searchParams.set('theme', next)
      history.replaceState(history.state, '', url)
    }
    document.documentElement.dataset.theme = next
    document.querySelector('meta[name="theme-color"]').content = light ? '#000000' : '#f5f2ed'
    setTheme(next)
  }
  const closeMenu = useCallback(() => {
    setMenuOpen(false)
    menuButtonRef.current?.focus({ preventScroll: true })
  }, [])

  const go = useCallback((r, push = true) => {
    setRoute(r)
    setMenuOpen(false)
    if (push && pathRoute() !== r) history.pushState(null, '', `/${r}${location.search}`)
  }, [])
  useEffect(() => {
    const f = () => {
      setRoute(pathRoute())
      setLang(readLanguage())
      setTheme(document.documentElement.dataset.theme)
      setMenuOpen(false)
    }
    addEventListener('popstate', f)
    return () => removeEventListener('popstate', f)
  }, [])
  useEffect(() => {
    const f = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('dialog[open]') || e.target.closest?.('input, textarea')) return
      if (showMenu) { e.preventDefault(); closeMenu() }
      else if (route) go('')
    }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [route, go, showMenu, closeMenu])
  useEffect(() => {
    if (!mobileNav) setMenuOpen(false)
  }, [mobileNav])
  useLayoutEffect(() => {
    if (!showMenu) return
    prefetchLog()
    const panel = panelRef.current
    panel.scrollTop = 0
    panel.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' })
  }, [showMenu])
  useEffect(() => {
    if (!showMenu) return
    const outside = (e) => {
      if (!headerRef.current.contains(e.target) && !panelRef.current?.contains(e.target)) closeMenu()
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [showMenu, closeMenu])

  const section = SECTIONS.find((s) => s.id === route)
  const media = section?.type === 'media' ? section : null
  const item = media ? items[media.id] ?? media.items[0] : null
  const select = useCallback((it) => {
    setItems((m) => ({ ...m, [it.section]: it }))
    go(it.section)
  }, [go])

  useEffect(() => { if (route === 'radio') setRadioSeen(true) }, [route])

  const white = PAGES.includes(route) || !!project
  const designView = route === DESIGN_VIEW
  const sectionOpen = !!section || designView
  const currentSection = project ? 'design' : route
  const title = t(titleOf(route))
  // título, descrição e canonical por rota (mesma fonte do HTML estático: src/seo.js)
  useEffect(() => {
    const meta = notFound
      ? { ...pageMeta('', lang), title: `${t('Page not found')} — ${NAME}`, index: false }
      : pageMeta(route, lang, projectText)
    document.title = meta.title
    const set = (sel, attr, value) => document.head.querySelector(sel)?.setAttribute(attr, value)
    set('meta[name="description"]', 'content', meta.description)
    set('meta[property="og:title"]', 'content', meta.title)
    set('meta[property="og:description"]', 'content', meta.description)
    set('link[rel="canonical"]', 'href', `${SITE_URL}${meta.canonical === '/' ? '/' : meta.canonical}`)
    set('meta[property="og:url"]', 'content', `${SITE_URL}${meta.canonical === '/' ? '/' : meta.canonical}`)
    set('meta[name="robots"]', 'content', meta.index ? 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1' : 'noindex, follow')
  }, [route, lang]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!project && !notFound) setHasScene(true)
    if (route === 'design' || designView) prefetchProjectModule()
  }, [project, route, designView, notFound])

  useLayoutEffect(() => {
    const url = new URL(location.href)
    if (url.searchParams.has('header')) {
      url.searchParams.delete('header')
      history.replaceState(history.state, '', url)
    }
  }, [])

  // tamanho do menu: a fila de itens ocupa a largura toda (como no original)
  useLayoutEffect(() => {
    const fit = () => {
      const el = menuRef.current
      const header = headerRef.current
      if (!el || !header) return
      homeRef.current.style.setProperty('--header-height', `${Math.ceil(header.getBoundingClientRect().height)}px`)
      if (!el.clientWidth) return
      const c = document.createElement('canvas').getContext('2d')
      c.font = `300 100px ${getComputedStyle(el).getPropertyValue('--sans').trim()}`
      const sum = SECTIONS.reduce((a, s) => a + c.measureText(t(s.label).toUpperCase()).width / 100, 0) + 0.6 * SECTIONS.length
      const size = Math.min(el.clientWidth / sum, innerHeight * 0.045)
      homeRef.current.style.setProperty('--menu-size', `${size}px`)
    }
    let frame
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(fit)
    })
    observer.observe(headerRef.current, { box: 'border-box' })
    observer.observe(menuRef.current, { box: 'border-box' })
    document.fonts.ready.then(fit)
    fit()
    addEventListener('resize', fit)
    return () => { cancelAnimationFrame(frame); observer.disconnect(); removeEventListener('resize', fit) }
  }, [t])

  useLayoutEffect(() => {
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en'
    if (lastLanguage.current === lang) return
    lastLanguage.current = lang
    return decodeText(homeRef.current)
  }, [lang, route])

  useLayoutEffect(() => {
    if (!intro) contentRef.current?.focus({ preventScroll: true })
  }, [route, intro])
  const openProject = useCallback((it) => go(`design/${it.project.slug}`), [go])
  const endIntro = useCallback(() => setIntro(false), [])
  return (
    <LanguageContext.Provider value={{ lang, t, changeLanguage }}><div
      ref={homeRef}
      className={`home${white ? ' home--white' : ''}${project ? ' home--project' : ''}${mobileNav ? ' home--mobile-nav' : ''}${HOME_B && !route ? ' home--b-home' : ''}${notFound ? ' home--not-found' : ''}`}
    >
      <main ref={contentRef} className="site-content" tabIndex={-1} inert={intro}>
        <header ref={headerRef} className="menu-line tag-bar" data-menu-open={showMenu || undefined}>
          <Tag href="/" label={NAME} className="tag-bar__home" onClick={() => go('')} />
          <nav ref={menuRef} className="menu-line__text" aria-label={t('Main')}>
            {SECTIONS.map((s) => <Tag key={s.id} href={`/${s.id}`} label={t(s.label)} current={currentSection === s.id}
              {...sectionIntent(s)} onClick={() => go(route === s.id ? '' : s.id)} />)}
          </nav>
          {!mobileNav && <nav className="header-pages" aria-label={t('Site')}>
            {EXTRA.map((p) => <Tag key={p.id} href={`/${p.id}`} label={t(p.label)} current={route === p.id} onClick={() => go(route === p.id ? '' : p.id)} />)}
          </nav>}
          <div className="header-controls">
            {mobileNav && <button ref={menuButtonRef} type="button" className="mobile-menu-button" aria-controls="section-menu" aria-expanded={showMenu}
              aria-label={showMenu ? t('Close menu') : undefined} onClick={() => setMenuOpen(!showMenu)}>
              {showMenu ? <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 3 10 10m0-10L3 13" /></svg> : t('Menu')}
            </button>}
            <button type="button" className="theme-switch" aria-label={t('Light theme')} aria-pressed={light} onClick={changeTheme}>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                {light
                  ? <><circle cx="10" cy="10" r="3.2" /><path d="M10 1.5v2m0 13v2M1.5 10h2m13 0h2M4 4l1.4 1.4m9.2 9.2L16 16m0-12-1.4 1.4m-9.2 9.2L4 16" /></>
                  : <path d="M17.4 12A7.5 7.5 0 0 1 8 2.6 7.5 7.5 0 1 0 17.4 12Z" />}
              </svg>
            </button>
            <LanguageSwitch />
          </div>
        </header>

        {showMenu && <div className="section-menu-shade" aria-hidden="true" />}
        <nav id="section-menu" ref={panelRef} className="section-menu" hidden={!showMenu} aria-label={t('Main menu')}>
          <ul>
            {SECTIONS.map((s, i) => <li key={s.id} style={{ '--order': i }}>
              <a href={`/${s.id}${location.search}`} aria-current={currentSection === s.id ? 'page' : undefined}
                {...sectionIntent(s)}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                  e.preventDefault()
                  if (s.id === route) closeMenu()
                  else go(s.id)
                }}>{t(s.label)}</a>
            </li>)}
          </ul>
          <ul className="section-menu__pages">
            {EXTRA.map((p, i) => <li key={p.id} style={{ '--order': SECTIONS.length + i }}>
              <a href={`/${p.id}${location.search}`} aria-current={route === p.id ? 'page' : undefined}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
                  e.preventDefault()
                  if (p.id === route) closeMenu()
                  else go(p.id)
                }}>{t(p.label)}</a>
            </li>)}
          </ul>
        </nav>
        <div inert={showMenu}>
          <h1 className="sr-only" id="page-title" tabIndex={-1}>{title}</h1>
          {!notFound && (hasScene || !project) && <Suspense fallback={null}>
            {HOME_B
              ? <Planets open={sectionOpen || white} route={route} onGo={go} onIntent={prefetchSection} light={light} />
              : <Scene open={sectionOpen || white} paused={!!project} onPick={select} light={light} />}
          </Suspense>}

          <SectionIcon id={media || section?.type === 'radio' || section?.type === 'soon' ? null : section?.id} open={sectionOpen && !media} light={light} className={route === 'experience' ? 'section-icon--compact' : ''} />
          {section?.type === 'log' && <Suspense fallback={null}>
            <LogPage key={section.id} id={section.id} label={t(section.label)} portrait={portrait} />
          </Suspense>}
          {designView && <Suspense fallback={null}>
            <DesignView onOpen={openProject} light={light} />
          </Suspense>}
          <ComingSoon open={section?.type === 'soon'} />
          {radioSeen && <Suspense fallback={null}>
            <RadioPage open={section?.type === 'radio'} light={light} portrait={portrait} />
          </Suspense>}
          <MediaPanel section={media} item={item} onSelect={select} onOpen={(it) => go(`design/${it.project.slug}`)} light={light} paused={!!project} />
          {!notFound && (hasScene || !project) && <Strip route={route} item={item} onSelect={(it) => (it.project && it.id === item?.id ? go(`design/${it.project.slug}`) : select(it))} hidden={!sectionOpen || (portrait && section?.type === 'log')} light={light} />}

          <WhitePage route={route} onBack={() => go('')} portrait={portrait} />
          {project && <div className="white-page white-page--open white-page--project">
            <Suspense fallback={null}>
              <ProjectPage key={project.id} item={project} onBack={() => go('design')} onGo={go} />
            </Suspense>
          </div>}

          {notFound && <Suspense fallback={null}><NotFound onGo={go} /></Suspense>}

          <footer className="menu-line footer-bar" aria-label={t('Radio player')}>
            <Player onOpen={() => go('radio')} current={route === 'radio'} />
          </footer>
        </div>
      </main>

      {intro && <Intro onDone={endIntro} enterLabel={t('Enter')} enterSiteLabel={t('Enter the site')} light={light} />}
    </div></LanguageContext.Provider>
  )
}

function Tag({ href, label, current, onClick, className, ...intent }) {
  const ref = useRef(null)
  return (
    <a ref={ref} className={className ? `tag ${className}` : 'tag'} href={`${href}${location.search}`} aria-label={label} aria-current={current ? 'page' : undefined} {...intent} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); onClick() }}>
      <Glitch text={label} hoverRef={ref} />
    </a>
  )
}
