import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ABOUT, ABOUT_TITLES, DESIGN, EMAIL, MEDIA, SECTIONS, mediaNote, projectText, visible } from './data'
import { drawItem, itemAspect } from './art'
import SectionIcon from './SectionIcon.jsx'
import { translate, useLanguage } from './language.jsx'

const INDENT = [0, 10.5, 7.5, 11, 15.5, 4, 9]
// Grupos de skills espalhados como no original, mas pela medida real de cada bloco:
// cada um vai para a primeira posição (de uma lista de deslocamentos) que cabe na
// coluna e não colide com os já colocados. Retorna as posições e confere o resultado.
const GAP = 14
const JITTER = [0.02, 0.55, 0.3, 0.75, 0.12, 0.45, 0.65, 0.2, 0.85, 0.05]
export function packSkills(sizes, colW) {
  const placed = []
  sizes.forEach(([w, h], k) => {
    const room = Math.max(0, colW - w)
    let spot = null
    for (let y = 0; !spot && y < 20000; y += 6) {
      for (let j = 0; j < JITTER.length && !spot; j++) {
        const x = Math.round(room * JITTER[(j + k * 3) % JITTER.length])
        const r = { x, y, w, h }
        if (placed.every((o) => !hits(o, r))) spot = r
      }
    }
    placed.push(spot)
  })
  return placed
}
const hits = (a, b) => a.x < b.x + b.w + GAP && b.x < a.x + a.w + GAP && a.y < b.y + b.h + GAP && b.y < a.y + a.h + GAP
// autoteste: nada colide e nada passa da coluna
const check = (rs, colW) => rs.every((r, i) => r.x >= 0 && r.x + r.w <= Math.max(colW, r.w) && rs.every((o, j) => i === j || !hits(o, r)))
console.assert(check(packSkills([[200, 60], [180, 90], [220, 40], [150, 120]], 400), 400), 'packSkills colidiu')

const li0 = (lis) => lis[0] ?? document.body

// ---------- log (Experience, Coding, Games & Culture) ----------
export function LogPage({ id, label, data, open, portrait }) {
  const [openIdx, setOpenIdx] = useState(-1)
  const [closing, setClosing] = useState(-1)
  useEffect(() => { if (!open) { setOpenIdx(-1); setClosing(-1) } }, [open])
  const toggle = (i) => {
    if (openIdx >= 0) {
      setClosing(openIdx)
      setTimeout(() => setClosing(-1), 360)
    }
    setOpenIdx(openIdx === i ? -1 : i)
  }
  const entries = data.entries.filter(visible)
  const skills = data.skills ?? []
  const skillsRef = useRef(null)
  useLayoutEffect(() => {
    const ul = skillsRef.current
    if (!ul) return
    const place = () => {
      const lis = [...ul.children]
      lis.forEach((li) => { li.style.left = li.style.top = ''; li.style.maxWidth = '' })
      if (getComputedStyle(li0(lis)).position !== 'absolute') { ul.style.minHeight = ''; return } // celular: empilhado pelo CSS
      const colW = ul.clientWidth
      lis.forEach((li) => (li.style.maxWidth = `${colW}px`))
      const rs = packSkills(lis.map((li) => [li.offsetWidth, li.offsetHeight]), colW)
      rs.forEach((r, i) => { lis[i].style.left = `${r.x}px`; lis[i].style.top = `${r.y}px` })
      ul.style.minHeight = `${Math.max(...rs.map((r) => r.y + r.h))}px`
      if (!check(rs, colW)) console.error('skills: colisão ou corte', rs)
    }
    place()
    document.fonts.ready.then(place)
    addEventListener('resize', place)
    return () => removeEventListener('resize', place)
  }, [portrait, skills])
  const delay = (i) => ({ animationDelay: `${0.9 + i * 0.12}s` })
  return (
    <section className={`log-page log-page--${id}${open ? ' log-page--open' : ''}`} aria-label={label} inert={!open}>
      <div className={`log-page__body${skills.length ? '' : ' log-page__body--single'}`}>
        <ol className="log-entries">
          {entries.map((e, i) => (
            <li
              key={i}
              className={`log-entry${openIdx === i ? ' log-entry--open' : ''}${closing === i ? ' log-entry--closing' : ''}`}
              style={{ ...delay(i), marginLeft: portrait ? 0 : `${INDENT[i % INDENT.length]}%` }}
            >
              {e.text.length === 0 ? (
                <div className="log-entry__head"><span className="log-block" /><span className="log-entry__text">{e.head}<span className="log-entry__meta">{e.meta}</span></span></div>
              ) : <button type="button" className="log-entry__head" aria-expanded={openIdx === i} onClick={() => toggle(i)}>
                <span className="log-block" />
                <span className="log-entry__text">
                  <span>{e.head}</span>
                  {e.meta && <span className={`log-entry__meta${e.meta.length > 40 ? ' log-entry__meta--long' : ''}`}>{e.meta}</span>}
                </span>
              </button>}
              <div className="log-entry__details">
                <div className="log-entry__print">
                  <div className="log-entry__text-block">
                    {e.text.map((p) => <p key={p}>{p}</p>)}
                    {e.tags?.length > 0 && <ul className="log-tags">{e.tags.map((t) => <li key={t}>{t}</li>)}</ul>}
                    {e.links?.length > 0 && (
                      <ul className="log-links">
                        {e.links.map(([l, href]) => <li key={href}><a href={href} target="_blank" rel="noreferrer" tabIndex={openIdx === i ? 0 : -1}>{l}</a></li>)}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
        {skills.length > 0 && (
          <ul className="log-skills" ref={skillsRef}>
            {skills.map((s, k) => (
              <li key={k} className="log-skills__group" style={delay(entries.length + k)}>
                <span className="log-skills__line">
                  <span className="log-block log-block--small" />
                  <span className="log-skills__name">[{s.name}]</span>
                  <span>{s.items.filter((it) => !it.startsWith('TODO')).map((it) => <span key={it} className="log-skills__row">_ {it}</span>)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

// ---------- coming soon ----------
export function ComingSoon({ open }) {
  const { t } = useLanguage()
  const [n, setN] = useState(0)
  const text = t('Coming soon')
  useEffect(() => {
    if (!open) { setN(0); return }
    const max = Math.max('Coming soon'.length, translate('pt', 'Coming soon').length)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(max); return }
    let i = 0, timer
    const type = () => { i++; setN(i); if (i < max) timer = setTimeout(type, 70 + Math.random() * 90) }
    timer = setTimeout(type, 1300)
    return () => clearTimeout(timer)
  }, [open])
  return (
    <div className={`coming-soon${open ? ' coming-soon--open' : ''}`} aria-hidden={!open}>
      <span className="coming-soon__line" aria-label={text}>
        <span className="log-block" />
        <span aria-hidden="true">{text.slice(0, n)}</span>
      </span>
    </div>
  )
}

// ---------- viewer de mídia (Albums, Energy Drinks) ----------
export function MediaPanel({ section, item, onSelect, onOpen }) {
  const { lang, t } = useLanguage()
  const [previous, setPrevious] = useState(null)
  const details = useRef(null)
  useEffect(() => { if (section) setPrevious({ section, item }) }, [section, item])
  useLayoutEffect(() => { if (details.current) details.current.scrollTop = 0 }, [item])
  const shown = section ? { section, item } : previous
  if (!shown) return null
  const group = shown.section
  const current = shown.item
  const subtitle = current?.project ? projectText(current.project, lang).category : current?.subtitle
  const note = current && mediaNote(current, lang)
  const projectHref = current?.project ? `/design/${current.project.slug}${location.search}` : null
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
      <SectionIcon id={group.id} open={!!section} />
      {current ? (
        <>
          <div className="item-details" ref={details} tabIndex={0} aria-label={t('{title} details', { title: current.title })}>
            <div className="item-details__item" key={current.id}>
              <h2>{current.rank ? `#${current.rank} ` : ''}{current.title}</h2>
              {(subtitle || current.worst) && <p className="item-details__meta">{subtitle || t('Among the worst')}</p>}
              {note && <p className="item-details__summary">{note}</p>}
              {projectHref && <a className="project-link" href={projectHref} onClick={openProject}>{t('Open project')}</a>}
            </div>
            {group.chapter.length > 0 && <div className="item-details__chapter">
              {group.chapter.map((p) => <p key={p}>{t(p)}</p>)}
              {group.id === 'energy-drinks' && (
                <>
                  <Board rows={group.items.filter((i) => !i.worst)} item={current} onSelect={selectRanked} />
                  <h3>{t('The worst')}</h3>
                  <Board rows={group.items.filter((i) => i.worst)} item={current} onSelect={selectRanked} />
                </>
              )}
            </div>}
          </div>
          {projectHref ? (
            <a className="item-view" href={projectHref} onClick={openProject} aria-label={t('Open {title}', { title: current.title })} tabIndex={-1}>
              <Art key={current.id} item={current} size={900} />
            </a>
          ) : <div className="item-view"><Art key={current.id} item={current} size={900} /></div>}
        </>
      ) : <ComingSoon open={!!section} />}
    </section>
  )
}

function Board({ rows, item, onSelect }) {
  return (
    <ol className="leaderboard">
      {rows.map((r) => (
        <li key={r.id}>
          <button type="button" className="leaderboard__row" aria-current={item.id === r.id} onClick={() => onSelect(r)}>
            <span className="leaderboard__rank">{r.rank ?? '×'}</span>
            <span className="leaderboard__name">{r.title}</span>
          </button>
        </li>
      ))}
    </ol>
  )
}

// imagem real quando existe; senão a arte gerada (ASCII) em canvas
function Art({ item, size }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    if (item.image) return
    const src = drawItem(item, size)
    const c = ref.current
    c.width = src.width; c.height = src.height
    c.getContext('2d').drawImage(src, 0, 0)
  }, [item, size])
  return item.image
    ? <img src={item.image} alt={item.title} draggable="false" width={Math.round(itemAspect(item) * 1000)} height={1000}
        onError={item.fallbackImage ? (e) => {
          if (e.currentTarget.getAttribute('src') !== item.fallbackImage) e.currentTarget.src = item.fallbackImage
        } : undefined} />
    : <canvas ref={ref} role="img" aria-label={item.title} />
}

// ---------- faixa de itens ----------
const sectionOrder = SECTIONS.map((s) => s.id)
const mediaOrder = MEDIA.map((m) => sectionOrder.indexOf(m.section))

export function Strip({ route, item, onSelect, hidden }) {
  const { t } = useLanguage()
  const track = useRef(null)
  const scrollbar = useRef(null)
  useLayoutEffect(() => {
    const el = scrollbar.current
    const kids = track.current.children
    const idx = item ? MEDIA.findIndex((m) => m.id === item.id) : -1
    const si = sectionOrder.indexOf(route)
    const prev = mediaOrder.findLastIndex((k) => k < si), next = mediaOrder.findIndex((k) => k > si)
    const center = (behavior) => {
      if (hidden || !kids.length) return
      const W = el.clientWidth
      const pos = (i) => kids[i].offsetLeft + kids[i].offsetWidth / 2
      const x = idx >= 0 ? pos(idx)
        : prev >= 0 && next >= 0 ? (pos(prev) + pos(next)) / 2
        : next >= 0 ? pos(next) - W * 0.45 : pos(prev) + W * 0.45
      el.scrollTo({ left: x - W / 2, behavior })
    }
    center('auto')
    const fit = () => center('instant')
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    return () => observer.disconnect()
  }, [route, item, hidden])
  return (
    <div ref={scrollbar} className={`strip${hidden ? ' strip--hidden' : ''}`} inert={hidden} role="group" aria-label={t('Browse items')}>
      <div ref={track} className="strip__track">
        {MEDIA.map((m) => (
          <button key={m.id} type="button" className="strip__item" data-section={m.section} aria-label={m.title} aria-current={item?.id === m.id} onClick={() => onSelect(m)}>
            <Art item={m} size={200} />
          </button>
        ))}
      </div>
    </div>
  )
}

// ---------- página branca: About (face esquerda) e Contact (face direita) ----------
export function WhitePage({ route, onBack, onGo, portrait }) {
  const { lang, t } = useLanguage()
  const project = DESIGN.find((d) => `design/${d.project.slug}` === route)
  const now = project ? 'project' : route
  const open = now === 'about' || now === 'contact' || now === 'project'
  const [face, setFace] = useState(now === 'contact' ? 'contact' : 'about')
  const [shown, setShown] = useState(project)
  const [dir, setDir] = useState(1)
  useEffect(() => { if (open) setFace(now) }, [now, open])
  useEffect(() => {
    if (!project) return
    if (shown) setDir(DESIGN.indexOf(project) >= DESIGN.indexOf(shown) ? 1 : -1)
    setShown(project)
  }, [project]) // eslint-disable-line react-hooks/exhaustive-deps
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
          {EMAIL && <a className="contact-page__email" href={`mailto:${EMAIL}`}>{EMAIL}</a>}
          <button type="button" className="page-back" onClick={onBack}>{t('Go back')}</button>
        </div>
      </div>
      <div className={cls('project', 'right')} inert={live('project')} aria-hidden={live('project')}>
        {shown && <ProjectPage key={shown.id} item={shown} dir={dir} onBack={onBack} onGo={onGo} />}
      </div>
    </div>
  )
}

// Página de um projeto de Design: textos e imagens do lpfds; campo vazio não aparece.
function ProjectPage({ item, dir, onBack, onGo }) {
  const { lang, t } = useLanguage()
  const p = item.project
  const text = projectText(p, lang)
  const i = DESIGN.indexOf(item)
  const prev = DESIGN[(i - 1 + DESIGN.length) % DESIGN.length], next = DESIGN[(i + 1) % DESIGN.length]
  const link = (d, label) => (
    <a className="page-back" href={`/design/${d.project.slug}${location.search}`} onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      onGo(`design/${d.project.slug}`)
    }}>{label}</a>
  )
  return (
    <article className="project-page" style={{ '--dir': dir }}>
      <div className="project-page__scroll" tabIndex={0} role="region" aria-label={t('{title} case study', { title: p.client })}>
        <header className="project-page__head">
          <h2 className="project-page__title">{p.client}</h2>
          <p className="project-page__meta">{text.category}</p>
          {p.url && <a className="project-link" href={`https://${p.url}`} target="_blank" rel="noreferrer">{p.url}</a>}
        </header>
        <div className="project-page__text">
          <p>{text.tagline}</p>
          {text.statement && <p>{text.statement}</p>}
          {text.scope?.length > 0 && <ul className="project-page__scope">{text.scope.map((x) => <li key={x}>{x}</li>)}</ul>}
          {text.execution && <p>{text.execution}</p>}
          {text.about && <p>{text.about}</p>}
          {text.presentationText && <p>{text.presentationText}</p>}
        </div>
        <div className="project-page__gallery">
          {p.gallery.map((g, k) => (
            <img key={g.src} src={g.src} width={g.w} height={g.h} loading={k < 2 ? 'eager' : 'lazy'} decoding="async" alt={`${p.client}, ${t('{index} of {total}', { index: k + 1, total: p.gallery.length })}`} />
          ))}
        </div>
      </div>
      <nav className="project-page__nav" aria-label={t('Projects')}>
        {link(prev, `← ${prev.title}`)}
        <button type="button" className="page-back project-page__back" onClick={onBack}>{t('Go back')}</button>
        {link(next, `${next.title} →`)}
      </nav>
    </article>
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
