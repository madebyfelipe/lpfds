import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import Glitch from './Glitch.jsx'
import Player from './Player.jsx'
import Wipe from './Wipe.jsx'
import Landing from './Landing.jsx'
import { DESIGN, NAME, NAV_LIFE, NAV_WORK, SECTIONS, projectText } from './data'
import { pageMeta, SITE_URL } from './seo.js'
import { LanguageContext, LanguageSwitch, readLanguage, translate } from './language.jsx'
import { decodeText } from './decodeText.js'
import { onIntent, prefetchProjectModule, ProjectPage } from './project-route.js'
import { lazyRoute } from './route-loader.js'
import { ensureRadio } from './radio-client.js'

const Intro = lazy(() => import('./Intro.jsx')) // abertura completa: só quando pedem (?intro ou o botão no fim da home)
const Sections = lazy(() => import('./Sections.jsx'))
const WANTS_INTRO = new URLSearchParams(location.search).has('intro')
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
const MOBILE_NAV = '(aspect-ratio <= 1), (max-width: 1000px), (max-height: 500px) and (pointer: coarse)'
// celular e telas baixas: página rola inteira, volta no cabeçalho, player só quando toca
const COMPACT = '(aspect-ratio <= 1), (max-width: 760px), (max-height: 500px) and (pointer: coarse)'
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
  const [intro, setIntro] = useState(() => WANTS_INTRO && !pathRoute())
  const [route, setRoute] = useState(pathRoute)
  const project = projectOf(route)
  const notFound = route === NOT_FOUND
  const [visited, setVisited] = useState(false) // o chunk das seções entra na primeira visita a uma delas
  const [hasLanding, setHasLanding] = useState(() => !route)
  const [orbit, setOrbit] = useState(false)
  const origin = useRef(null) // de onde o case foi aberto: 'Voltar' devolve ao mesmo lugar
  const [items, setItems] = useState({}) // item escolhido por seção de mídia
  const [menuOpen, setMenuOpen] = useState(false)
  const [radioSeen, setRadioSeen] = useState(() => pathRoute() === 'radio')
  const portrait = useMediaQuery('(aspect-ratio <= 1)')
  const compact = useMediaQuery(COMPACT)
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

  const flying = useRef(null) // capa voando (View Transition): outra navegação corta o voo na hora
  const go = useCallback((r, push = true) => {
    if (flying.current && !flying.current.updating) flying.current.vt.skipTransition()
    setRoute(r)
    setMenuOpen(false)
    if (push && pathRoute() !== r) history.pushState({ from: pathRoute(), search: location.search }, '', `/${r}${location.search}`)
  }, [])
  // Voltar: se a tela anterior já é o destino, usa o histórico (senão o voltar do aparelho reabriria a seção)
  const leave = useCallback((to) => {
    const s = history.state
    if (s?.from !== to || s.search !== location.search) return go(to)
    go(to, false)
    history.back()
  }, [go])
  const fly = useCallback((update) => {
    flying.current?.vt.skipTransition()
    const mine = flying.current = { updating: true }
    mine.vt = document.startViewTransition(() => { update(); mine.updating = false })
    mine.vt.ready.catch(() => {})
    mine.vt.finished.finally(() => { if (flying.current === mine) flying.current = null })
    return mine.vt
  }, [])
  // abre um case com a capa voando da home até a página (View Transitions; sem suporte, troca direta)
  const openCase = useCallback(async (it, el) => {
    const r = `design/${it.project.slug}`
    origin.current = pathRoute()
    await prefetchProjectModule()
    if (!el || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return go(r)
    el.style.viewTransitionName = 'case-hero'
    fly(() => { el.style.viewTransitionName = ''; flushSync(() => go(r)) })
  }, [go, fly])
  // volta para onde o case foi aberto; na home, a capa refaz o caminho até o lugar dela
  const closeCase = useCallback((slug) => {
    const to = origin.current === '' ? '' : 'design'
    if (to || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return leave(to)
    let el
    const vt = fly(() => {
      flushSync(() => leave(to))
      el = document.querySelector(`[data-case="${slug}"] .ascii-image`)
      const box = el?.getBoundingClientRect()
      if (!box || box.bottom < 0 || box.top > innerHeight) el = null
      if (el) el.style.viewTransitionName = 'case-hero'
    })
    vt.finished.finally(() => { if (el) el.style.viewTransitionName = '' })
  }, [leave, fly])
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
      else if (route.startsWith('design/')) closeCase(route.slice(7))
      else if (route) leave('')
    }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [route, leave, closeCase, showMenu, closeMenu])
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
    if (!route) setHasLanding(true)
    else if (!project && !notFound) setVisited(true)
    if (route === 'design' || designView) prefetchProjectModule()
  }, [project, route, designView, notFound])

  useLayoutEffect(() => {
    const url = new URL(location.href)
    if (url.searchParams.has('header')) {
      url.searchParams.delete('header')
      history.replaceState(history.state, '', url)
    }
  }, [])

  // altura real do cabeçalho para o CSS
  useLayoutEffect(() => {
    const fit = () => homeRef.current?.style.setProperty('--header-height', `${Math.ceil(headerRef.current.getBoundingClientRect().height)}px`)
    const observer = new ResizeObserver(fit)
    observer.observe(headerRef.current, { box: 'border-box' })
    fit()
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en'
    if (lastLanguage.current === lang) return
    lastLanguage.current = lang
    return decodeText(homeRef.current)
  }, [lang, route])

  useLayoutEffect(() => {
    if (!intro) contentRef.current?.focus({ preventScroll: true })
  }, [route, intro])
  const openProject = useCallback((it) => { origin.current = 'design'; go(`design/${it.project.slug}`) }, [go])
  const endIntro = useCallback(() => setIntro(false), [])
  const playIntro = useCallback(() => setIntro(true), [])
  const onHome = !route
  return (
    <LanguageContext.Provider value={{ lang, t, changeLanguage }}><div
      ref={homeRef}
      className={`home${white ? ' home--white' : ''}${project ? ' home--project' : ''}${mobileNav ? ' home--mobile-nav' : ''}${compact ? ' home--compact' : ''}${onHome ? ' home--landing' : ''}${route === 'contact' ? ' home--contact' : ''}${notFound ? ' home--not-found' : ''}`}
    >
      <main ref={contentRef} className="site-content" tabIndex={-1} inert={intro}>
        <header ref={headerRef} className="menu-line tag-bar" data-menu-open={showMenu || undefined}>
          {mobileNav && route
            ? <button type="button" className="header-back" onClick={() => (project ? closeCase(project.project.slug) : leave(''))}><span aria-hidden="true">←</span> {t('Go back')}</button>
            : <Tag href="/" label={NAME} className="tag-bar__home" onClick={() => go('')} />}
          <nav ref={menuRef} className="menu-line__text" aria-label={t('Main')}>
            {[...NAV_WORK, ...EXTRA].map((s) => <Tag key={s.id} href={`/${s.id}`} label={t(s.label)} current={currentSection === s.id}
              {...sectionIntent(s)} onClick={() => go(route === s.id ? '' : s.id)} />)}
          </nav>
          {!mobileNav && <nav className="header-life" aria-label={t('Also in orbit')}>
            {NAV_LIFE.map((s) => <Tag key={s.id} href={`/${s.id}`} label={t(s.label)} current={route === s.id}
              {...sectionIntent(s)} onClick={() => go(route === s.id ? '' : s.id)} />)}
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

        <div className="section-menu-shade" data-open={showMenu || undefined} aria-hidden="true" />
        <nav id="section-menu" ref={panelRef} className="section-menu" data-open={showMenu || undefined} inert={!showMenu} aria-label={t('Main menu')}>
          <ul>
            {[{ id: '', label: 'Home' }, ...NAV_WORK, ...EXTRA].map((s, i) => <li key={s.id} style={{ '--order': i }}>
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
            {NAV_LIFE.map((p, i) => <li key={p.id} style={{ '--order': 6 + i }}>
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
          {hasLanding && <Landing open={onHome && !intro} route={route} light={light} onGo={go} onCase={openCase} onSection={go}
            onIntent={prefetchSection} onIntro={playIntro} onOrbit={setOrbit} />}
          {visited && <Suspense fallback={null}>
            <Sections section={section} route={route} white={white} project={project} designView={designView} media={media} item={item}
              light={light} portrait={portrait} compact={compact} radioSeen={radioSeen} leave={leave} select={select} openProject={openProject}
              LogPage={LogPage} DesignView={DesignView} RadioPage={RadioPage} />
          </Suspense>}
          {project && <div className="white-page white-page--open white-page--project">
            <Suspense fallback={null}>
              <ProjectPage key={project.id} item={project} onBack={() => closeCase(project.project.slug)} onGo={go} />
            </Suspense>
          </div>}

          {notFound && <Suspense fallback={null}><NotFound onGo={go} /></Suspense>}

          <footer className="menu-line footer-bar" data-docked={!onHome || orbit || undefined} aria-label={t('Radio player')}>
            <Player onOpen={() => go('radio')} current={route === 'radio'} />
          </footer>
        </div>
      </main>

      <Wipe route={route} light={light} skip={() => !!flying.current || !!homeRef.current?.dataset.zoom} />
      {intro && <Suspense fallback={null}><Intro onDone={endIntro} enterLabel={t('Enter')} enterSiteLabel={t('Enter the site')} light={light} /></Suspense>}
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
