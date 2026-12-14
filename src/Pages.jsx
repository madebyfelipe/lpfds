import { attachDetents } from './scroll-detents.js'
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ABOUT, ABOUT_TITLES, EMAIL, MEDIA, PHONE, SOCIAL, SECTIONS, mediaNote, projectText } from './data'
import { drawItem, itemAspect } from './art'
import { projectPosition } from './design-focus'
import SectionIcon from './SectionIcon.jsx'
import Glitch from './Glitch.jsx'
import DesignFrame from './DesignFrame.jsx'
import { coverSource, STRIP_SIZES, WIDE_SIZES } from './design-images.js'
import { mediaThumbnail } from './media-thumbnail.js'
import { projectIntent } from './project-route.js'
import { translate, useLanguage } from './language.jsx'

// ---------- coming soon ----------
// Wordmark quicando nas bordas da área de conteúdo, como o descanso de tela dos DVD players:
// troca de cor a cada batida e comemora quando acerta um canto em cheio.
const SOON_COLORS = 6
// disco achatado em ASCII com "fs" vazado no centro (espírito do logo do DVD, sem copiar a marca)
const SOON_DISC = [' .:-=+*+=-:. ', ':=*++ fs ++*=:', "  '-=+*=-'   "].join('\n')
export function ComingSoon({ open }) {
  const { t } = useLanguage()
  const box = useRef(null)
  const mark = useRef(null)
  const [hue, setHue] = useState(0)
  const [corners, setCorners] = useState(0)
  const [flash, setFlash] = useState(0)
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const m = matchMedia('(prefers-reduced-motion: reduce)')
    const f = () => setReduced(m.matches)
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [])
  const still = reduced || paused
  useEffect(() => {
    const el = box.current, wm = mark.current
    if (!open || !el || !wm) return
    if (still) { wm.style.transform = ''; delete wm.dataset.moving; return }
    let W = 0, H = 0, w = 0, h = 0, top = 0, x = 0, y = 0, raf = 0, last = 0, visible = true, started = false
    const speed = () => (innerWidth < 700 ? 70 : 90) // px/s, linear como o original
    let vx = 1, vy = 1
    const measure = () => {
      W = el.clientWidth; H = el.clientHeight; w = wm.offsetWidth; h = wm.offsetHeight
      top = el.querySelector('.soon-hud')?.offsetHeight ?? 0 // a faixa do contador/pausa fica fora do quique
      if (!started) { x = Math.random() * Math.max(0, W - w); y = top + Math.random() * Math.max(0, H - h - top); vx = Math.random() < 0.5 ? -1 : 1; vy = Math.random() < 0.5 ? -1 : 1; started = true }
      x = Math.min(Math.max(0, x), Math.max(0, W - w)); y = Math.min(Math.max(top, y), Math.max(top, H - h))
      wm.style.transform = `translate3d(${x}px, ${y}px, 0)`
    }
    // canto em cheio: faíscas * em mono que se afastam e somem (sem flash de tela)
    const burst = (cx, cy) => {
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2, sp = document.createElement('span')
        sp.className = 'soon-spark'; sp.textContent = '*'
        sp.style.left = `${cx}px`; sp.style.top = `${cy}px`
        sp.style.setProperty('--dx', `${Math.cos(a) * 24}px`); sp.style.setProperty('--dy', `${Math.sin(a) * 24}px`)
        el.append(sp); setTimeout(() => sp.remove(), 450)
      }
    }
    wm.dataset.moving = ''
    measure()
    const step = (now) => {
      raf = requestAnimationFrame(step)
      if (!visible || document.hidden) { last = 0; return }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0
      last = now
      const v = speed()
      x += vx * v * dt; y += vy * v * dt
      let hitX = false, hitY = false
      if (x <= 0) { x = 0; vx = 1; hitX = true } else if (x >= W - w) { x = Math.max(0, W - w); vx = -1; hitX = true }
      if (y <= top) { y = top; vy = 1; hitY = true } else if (y >= H - h) { y = Math.max(top, H - h); vy = -1; hitY = true }
      if (hitX || hitY) setHue((c) => (c + 1) % SOON_COLORS)
      if (hitX && hitY) { setCorners((c) => c + 1); setFlash((f) => f + 1); burst(x + (vx < 0 ? w : 0), y + (vy < 0 ? h : 0)) }
      wm.style.transform = `translate3d(${x}px, ${y}px, 0)`
    }
    raf = requestAnimationFrame(step)
    const ro = new ResizeObserver(measure)
    ro.observe(el); ro.observe(wm)
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    io.observe(el)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); delete wm.dataset.moving }
  }, [open, still])
  useEffect(() => { if (!open) { setCorners(0); setPaused(false) } }, [open])
  const text = t('Coming soon')
  const [first, ...rest] = text.toUpperCase().split(' ')
  return (
    <div ref={box} className={`coming-soon${open ? ' coming-soon--open' : ''}`} aria-hidden={!open} inert={!open || undefined}>
      <h2 className="sr-only">{text}</h2>
      <div ref={mark} className="soon-mark" data-hue={hue} aria-hidden="true"
        onClick={still ? () => setHue((c) => (c + 1) % SOON_COLORS) : undefined}>
        <span key={flash} className={`soon-mark__body${flash ? ' soon-mark__body--flash' : ''}`}>
          <span className="soon-mark__word">{first}</span>
          {rest.length > 0 && <span className="soon-mark__word soon-mark__word--small">{rest.join(' ')}</span>}
          <span className="soon-mark__disc">{SOON_DISC}</span>
        </span>
      </div>
      <div className="soon-hud">
        {corners > 0 && <span key={corners} className="soon-hud__corners" role="status">{t('corners: {n}', { n: String(corners).padStart(3, '0') })}</span>}
        {!reduced && (
          <button type="button" className="soon-hud__pause" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>
            <span aria-hidden="true">[ {paused ? 'play' : 'pause'} ]</span>
            <span className="sr-only">{paused ? t('Resume animation') : t('Pause animation')}</span>
          </button>
        )}
      </div>
    </div>
  )
}

// ---------- viewer de mídia (Albums, Energy Drinks) ----------
export function MediaPanel({ section, item, onSelect, onOpen, light, paused }) {
  const { lang, t } = useLanguage()
  const [previous, setPrevious] = useState(null)
  const [fadeBottom, setFadeBottom] = useState(false)
  const details = useRef(null)
  useEffect(() => { if (section) setPrevious({ section, item }) }, [section, item])
  const shown = section ? { section, item } : previous
  useLayoutEffect(() => {
    const el = details.current
    if (!el) return
    el.scrollTop = 0
    const update = () => setFadeBottom(el.scrollHeight - el.clientHeight - el.scrollTop > 2)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    el.addEventListener('scroll', update, { passive: true })
    return () => { observer.disconnect(); el.removeEventListener('scroll', update) }
  }, [shown?.section?.id, shown?.item?.id, lang])
  if (!shown) return null
  const group = shown.section
  const current = shown.item
  const subtitle = current?.project ? projectText(current.project, lang).category : current?.subtitle
  const note = current && mediaNote(current, lang)
  const projectHref = current?.project ? `/design/${current.project.slug}${location.search}` : null
  const intent = projectIntent(current)
  const openProject = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    onOpen(current)
  }
  const selectRanked = (next) => {
    onSelect(next)
    details.current.focus({ preventScroll: true })
  }
  return (
    <section className={`media-panel media-panel--${group.id}${section ? ' media-panel--open' : ''}`} aria-label={t(group.label)} inert={!section}>
      <SectionIcon id={paused ? null : group.id} open={!!section} light={light} />
      {current ? (
        <>
          <div className="item-details" ref={details} tabIndex={0} data-fade-bottom={fadeBottom || undefined} aria-label={t('{title} details', { title: current.title })}>
            <div className="item-details__item" key={current.id}>
              {current.project && (() => {
                const n = group.items.indexOf(current) + 1, total = group.items.length
                return (
                  <p className="item-details__eyebrow">
                    <span aria-label={t('Project {n} of {total}', { n, total })}>{String(n).padStart(2, '0')} / {String(total).padStart(2, '0')}</span>
                    {subtitle && <span>{subtitle}</span>}
                  </p>
                )
              })()}
              <h2>{current.rank ? <span className="item-details__rank">#{current.rank}</span> : null}{current.title}</h2>
              {!current.project && (subtitle || current.worst) && <p className="item-details__meta">{subtitle || t('Among the worst')}</p>}
              {note && <p className="item-details__summary">{note}</p>}
              {projectHref && <a className="project-link" href={projectHref} {...intent} onClick={openProject}>{t('Open project')}<span className="project-link__arrow" aria-hidden="true">↗</span></a>}
            </div>
            {group.chapter.length > 0 && <div className="item-details__chapter">
              {group.chapter.map((p) => <p key={p}>{t(p)}</p>)}
              {group.id === 'energy-drinks' && (
                <div className="boards">
                  <div className="boards__col">
                    <Board rows={group.items.filter((i) => !i.worst)} item={current} onSelect={selectRanked} />
                  </div>
                  <div className="boards__col">
                    <h3>{t('The worst')}</h3>
                    <Board rows={group.items.filter((i) => i.worst)} item={current} onSelect={selectRanked} />
                  </div>
                </div>
              )}
            </div>}
          </div>
          {/* mesma moldura quadrada nas três seções: Design e Energy Drinks seguem o grid das Albums */}
          <div className="item-view">
            {projectHref ? (
              <div className="crop-marks" style={{ '--art-ratio': current.aspect }}>
                {/* moldura na proporção real do print; os + nos cantos são marcas de corte */}
                {['tl', 'tr', 'bl', 'br'].map((c) => <span key={c} className={`crop-marks__mark crop-marks__mark--${c}`} aria-hidden="true">+</span>)}
                <DesignFrame as="a" className="design-frame design-frame--wide" href={projectHref} {...intent} onClick={openProject} aria-label={t('Open {title}', { title: current.title })} tabIndex={-1}>
                  <Art key={current.id} item={current} size={900} light={light} />
                </DesignFrame>
              </div>
            ) : (
              <DesignFrame key={current.id} className="media-frame media-frame--object" objectMotion
                reflectionImage={current.image?.startsWith('/assets/cans/') ? current.image : undefined}>
                <Art item={current} size={900} light={light} />
              </DesignFrame>
            )}
          </div>
        </>
      ) : <ComingSoon open={!!section} />}
    </section>
  )
}

function Board({ rows, item, onSelect }) {
  return (
    <ol className="leaderboard">
      {rows.map((r, i) => (
        <li key={r.id}>
          <button type="button" className="leaderboard__row" aria-current={item.id === r.id} onClick={() => onSelect(r)}>
            <span className="log-block leaderboard__marker" aria-hidden="true" />
            {/* os piores viram um ranking invertido (−1, −2…), sem o × que parecia botão de fechar */}
            <span className="leaderboard__rank" aria-hidden={!r.rank || undefined}>{r.rank ?? `−${i + 1}`}</span>
            <span className="leaderboard__name">{r.title}</span>
          </button>
        </li>
      ))}
    </ol>
  )
}

// imagem real quando existe; senão a arte gerada (ASCII) em canvas
export const Art = memo(function Art({ item, size, light }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    if (item.image) return
    const src = drawItem(item, size, light)
    const c = ref.current
    c.width = src.width; c.height = src.height
    c.getContext('2d').drawImage(src, 0, 0)
  }, [item, size, light])
  const height = item.project?.h ?? (item.kind === 'cd' ? 1600 : 1000)
  const source = item.project && coverSource(item, size === 200 ? STRIP_SIZES : WIDE_SIZES)
  return item.image
    ? <img src={source?.src ?? (size === 200 ? mediaThumbnail(item) : item.image)} srcSet={source?.srcSet} sizes={source?.sizes}
        alt={item.title} draggable="false" width={item.project?.w ?? Math.round(itemAspect(item) * height)} height={height}
        loading={item.project && size === 200 ? 'lazy' : undefined} decoding="async"
        style={item.project && { objectPosition: projectPosition(item.project.slug, item.image, item.project.w, height) }}
        onError={item.fallbackImage ? (e) => {
          if (e.currentTarget.getAttribute('src') !== item.fallbackImage) e.currentTarget.src = item.fallbackImage
        } : undefined} />
    : <canvas ref={ref} role="img" aria-label={item.title} />
})

// ---------- faixa de itens ----------

export function Strip({ route, item, onSelect, hidden, light }) {
  const { t } = useLanguage()
  const track = useRef(null)
  const scrollbar = useRef(null)
  // só os itens da seção aberta; ao fechar, mantém os da última para o fade de saída
  const last = useRef(null)
  if (MEDIA.some((m) => m.section === route)) last.current = route
  const list = MEDIA.filter((m) => m.section === last.current)
  const empty = !list.length || !MEDIA.some((m) => m.section === route)
  useLayoutEffect(() => {
    const el = scrollbar.current
    const kids = track.current.children
    const idx = item ? list.findIndex((m) => m.id === item.id) : -1
    const center = (behavior) => {
      if (hidden || !kids.length) return
      const k = kids[Math.max(0, idx)]
      el.scrollTo({ left: k.offsetLeft + k.offsetWidth / 2 - el.clientWidth / 2, behavior })
    }
    center('auto')
    const fit = () => center('instant')
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    return () => observer.disconnect()
  }, [route, item, hidden])
  // sem barra visível: roda vertical e arrasto com mouse também rolam a faixa (toque, trackpad e teclado são nativos)
  useEffect(() => {
    const el = scrollbar.current
    let drag = null, settleTimer = 0
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const detachDetents = attachDetents(el, '.strip__item', 'x')
    const manual = () => {
      if (motion.matches) return
      el.dataset.manualScroll = ''
      clearTimeout(settleTimer)
      settleTimer = setTimeout(() => { delete el.dataset.manualScroll }, 105)
    }
    const wheel = (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || el.scrollWidth <= el.clientWidth) return
      e.preventDefault()
      manual()
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientWidth : 1
      el.scrollBy({ left: e.deltaY * unit * (motion.matches ? 1 : 0.76), behavior: 'instant' })
    }
    const down = (e) => { drag = e.pointerType === 'mouse' && e.button === 0 ? { x: e.clientX, left: el.scrollLeft } : null }
    const move = (e) => {
      if (!drag || !(e.buttons & 1)) { drag = null; return }
      const dx = e.clientX - drag.x
      if (!el.hasPointerCapture(e.pointerId)) {
        if (Math.abs(dx) < 5) return
        el.setPointerCapture(e.pointerId) // o clique cai na faixa, não na miniatura onde o arrasto começou
      }
      manual()
      el.scrollTo({ left: drag.left - dx * (motion.matches ? 1 : 0.82), behavior: 'instant' })
    }
    const up = () => { drag = null }
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    return () => {
      clearTimeout(settleTimer)
      delete el.dataset.manualScroll
      detachDetents()
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    }
  }, [])
  const off = hidden || empty
  return (
    <div ref={scrollbar} className={`strip${off ? ' strip--hidden' : ''}`} inert={off} role="group" aria-label={t('Browse items')}>
      <div ref={track} className="strip__track">
        {list.map((m) => (
          <button key={m.id} type="button" className="strip__item" data-id={m.id} data-section={m.section} aria-label={m.title} aria-current={item?.id === m.id}
            {...projectIntent(m)} onClick={() => onSelect(m)}>
            <Art item={m} size={200} light={light} />
          </button>
        ))}
      </div>
    </div>
  )
}

// ---------- página branca: About (face esquerda) e Contact (face direita) ----------
export function WhitePage({ route, onBack, portrait }) {
  const { lang, t } = useLanguage()
  const open = route === 'about' || route === 'contact'
  const [face, setFace] = useState(route === 'contact' ? 'contact' : 'about')
  useLayoutEffect(() => { if (open) setFace(route) }, [route, open])
  const cls = (f, side) => `white-page__face${face === f ? '' : ` white-page__face--${side}`}`
  const live = (f) => !(open && face === f) || undefined
  return (
    <div className={`white-page${open ? ' white-page--open' : ''}`} aria-hidden={!open}>
      <div className={cls('about', 'left')} inert={live('about')} aria-hidden={live('about')}>
        <div className="about-page">
          <section className="about-page__text" tabIndex={0} aria-label={t('About Felipe')}>
            <div className="about-page__copy">
              {ABOUT[lang].map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </section>
          <div className="about-page__actions">
            <Resume />
            <button type="button" className="page-back" onClick={onBack}>{t('Go back')}</button>
          </div>
        </div>
        {!portrait && <AboutTitles active={open && face === 'about'} />}
      </div>
      <div className={cls('contact', 'right')} inert={live('contact')} aria-hidden={live('contact')}>
        <div className="contact-page">
          <div className="contact-page__group">
            <p className="contact-page__label" id="contact-email">{t('Email')}</p>
            <ContactEmail />
          </div>
          <div className="contact-page__group contact-page__group--phone">
            <p className="contact-page__label" id="contact-phone">{t('Phone')}</p>
            <a className="contact-page__phone" href={PHONE.href} aria-describedby="contact-phone">{PHONE.label}</a>
          </div>
          <ul className="contact-page__social" aria-label={t('Social profiles')}>
            {SOCIAL.map((s) => <li key={s.label}>
              <a href={s.href} target="_blank" rel="noopener noreferrer">
                {s.label}<span className="contact-page__arrow" aria-hidden="true">↗</span>
                <span className="sr-only"> {t('(opens in new tab)')}</span>
              </a>
            </li>)}
          </ul>
          <p className="contact-page__radio">
            {t('On air now: {name}.', { name: t('Made by Felipe Radio') })}{' '}
            <button type="button" onClick={() => dispatchEvent(new Event('radio-toggle'))}>{t('Listen live')}</button>
          </p>
          <button type="button" className="page-back" onClick={onBack}>{t('Go back')}</button>
        </div>
      </div>
    </div>
  )
}

// E-mail principal: link mailto com o glitch do site + botão de copiar (feedback por 1,8s;
// se o clipboard falhar, seleciona o endereço para o Ctrl+C manual).
function ContactEmail() {
  const { t } = useLanguage()
  const link = useRef(null)
  const [copied, setCopied] = useState(false) // false | 'copied' | 'selected'
  useEffect(() => {
    if (!copied) return
    const id = setTimeout(() => setCopied(false), copied === 'selected' ? 4000 : 1800)
    return () => clearTimeout(id)
  }, [copied])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopied('copied')
    } catch {
      const range = document.createRange()
      range.selectNodeContents(link.current)
      getSelection().removeAllRanges()
      getSelection().addRange(range)
      setCopied('selected')
    }
  }
  return (
    <>
      <a ref={link} className="contact-page__email" href={`mailto:${EMAIL}`} aria-describedby="contact-email">
        <Glitch text={EMAIL} hoverRef={link} />
      </a>
      <button type="button" className="page-back contact-page__copy" data-copied={copied || undefined} onClick={copy}>
        <span className="contact-page__copy-sizer" aria-hidden="true">{t('Copy email')}</span>
        <span className="contact-page__copy-label">{copied === 'copied' ? t('Copied') : copied ? t('Selected, press Ctrl+C') : t('Copy email')}</span>
      </button>
      <span className="sr-only" role="status" aria-live="polite">{copied === 'copied' ? t('Email copied') : copied ? t('Email selected, press Ctrl+C to copy') : ''}</span>
    </>
  )
}

// Currículo: botão abre um <dialog> modal (foco preso e Esc nativos; clique fora fecha).
function Resume() {
  const { lang, t } = useLanguage()
  const file = lang === 'pt' ? 'Felipe_Silva_Curriculo_PT' : 'Felipe_Silva_Resume_EN'
  const dlg = useRef(null)
  const close = () => dlg.current.close()
  // foco preso: Tab/Shift+Tab giram só entre os controles do modal
  const trap = (e) => {
    if (e.key !== 'Tab') return
    const f = [...dlg.current.querySelectorAll('a, button')]
    const i = f.indexOf(document.activeElement)
    e.preventDefault()
    f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus()
  }
  return (
    <>
      <button type="button" className="page-back resume-btn" aria-haspopup="dialog" onClick={() => dlg.current.showModal()}>{t('Download résumé')}</button>
      <dialog ref={dlg} className="resume-modal" aria-labelledby="resume-title" onClick={(e) => e.target === dlg.current && close()} onKeyDown={trap}>
        <div className="resume-modal__box">
          <p id="resume-title">{t('Which format?')}</p>
          <div className="resume-modal__options">
            {['PDF', 'DOCX'].map((format) => <a key={format} href={`/assets/cv/${file}.${format.toLowerCase()}`} download onClick={close}>{format}</a>)}
          </div>
          <button type="button" className="resume-modal__close" onClick={close}>{t('Cancel')}</button>
        </div>
      </dialog>
    </>
  )
}

// Palavras que se digitam e apagam nas laterais do About (mesmos tempos do original).
function AboutTitles({ active }) {
  const { t } = useLanguage()
  const [titles, setTitles] = useState([])
  const idRef = useRef(0)
  useEffect(() => {
    setTitles([])
    if (!active || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const options = ABOUT_TITLES.map((title) => t(title))
    let timer
    const spawn = () => {
      setTitles((cur) => {
        const next = place(cur, idRef.current++, options)
        return next ? [...cur, next] : cur
      })
      timer = setTimeout(spawn, 1100 + Math.random() * 1500)
    }
    timer = setTimeout(spawn, 1200)
    return () => clearTimeout(timer)
  }, [active, t])
  return (
    <div className="about-titles" aria-hidden="true">
      {titles.map((ti) => <AboutTitle key={ti.id} title={ti} onDone={() => setTitles((c) => c.filter((x) => x.id !== ti.id))} />)}
    </div>
  )
}

function place(cur, id, titles) {
  if (cur.length >= 3) return null
  const pool = titles.filter((t) => !cur.some((c) => c.text === t))
  const text = pool[Math.floor(Math.random() * pool.length)]
  const col = document.querySelector('.about-page__text')?.clientWidth ?? 300
  const fs = Math.min(18, Math.max(15, innerWidth * 0.0115))
  const w = text.length * fs * 0.72 + fs * 1.2, h = fs * 1.1
  const W = innerWidth, H = innerHeight
  const ranges = [[24, W / 2 - col / 2 - 40 - w], [W / 2 + col / 2 + 40, W - 24 - w]].filter(([a, b]) => b > a)
  for (let k = 0; k < 12 && ranges.length; k++) {
    const [a, b] = ranges[Math.floor(Math.random() * ranges.length)]
    const x = a + Math.random() * (b - a), y = H * (0.2 + Math.random() * 0.58)
    if (cur.every((c) => x + w + 16 < c.x || c.x + c.w + 16 < x || y + h + 12 < c.y || c.y + h + 12 < y)) return { id, text, x, y, w }
  }
  return null
}

function AboutTitle({ title, onDone }) {
  const [n, setN] = useState(0)
  const done = useRef(onDone)
  done.current = onDone
  useEffect(() => {
    const L = title.text.length
    let t
    const erase = (i) => { setN(i); t = setTimeout(() => (i > 0 ? erase(i - 1) : done.current()), i > 0 ? 35 : 400) }
    const type = (i) => { setN(i); t = setTimeout(() => (i < L ? type(i + 1) : erase(L - 1)), i < L ? 45 + Math.random() * 85 : 1600 + Math.random() * 1000) }
    t = setTimeout(() => type(1), 700)
    return () => clearTimeout(t)
  }, [title])
  return (
    <span className="about-title" style={{ left: title.x, top: title.y }}>
      <span>{title.text.toUpperCase().slice(0, n)}</span>
      <span className="log-block" />
    </span>
  )
}
