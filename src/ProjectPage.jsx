import { useEffect, useRef, useState } from 'react'
import CasePresentation from './CasePresentation.jsx'
import { DESIGN, projectText } from './data'
import DesignFrame from './DesignFrame.jsx'
import { coverSource, gallerySource, largeSource } from './design-images.js'
import { projectPosition } from './design-focus'
import Lightbox from './Lightbox.jsx'
import { useLanguage } from './language.jsx'
import { projectIntent } from './project-route.js'
import SiteFrame from './SiteFrame.jsx'
import './project-case.css'

const pad = (n) => String(n).padStart(2, '0')

function Label({ id, children, count }) {
  return (
    <h3 className="case-label" id={id}>
      <span><span aria-hidden="true">[ </span>{children}<span aria-hidden="true"> ]</span></span>
      {count > 0 && <span className="case-label__count" aria-hidden="true">{pad(count)}</span>}
    </h3>
  )
}

// Página de um projeto de Design: o case completo do site antigo (lpfds), no estilo atual.
// Ordem: hero, tagline, galeria, statement, escopo/execução, sobre, o site ao vivo, apresentação, próximo projeto.
// Campo vazio não aparece; textos e imagens vêm de design.json / design.pt.json, nada inventado.
export default function ProjectPage({ item, onBack, onGo }) {
  const { lang, t } = useLanguage()
  const [lightbox, setLightbox] = useState(null)
  const [nearby, setNearby] = useState(() => new Set())
  const scroll = useRef(null)
  useEffect(() => {
    const root = scroll.current
    const observer = new IntersectionObserver((entries) => {
      const ready = entries.filter((entry) => entry.isIntersecting)
      if (!ready.length) return
      ready.forEach(({ target }) => observer.unobserve(target))
      setNearby((loaded) => new Set([...loaded, ...ready.map(({ target }) => target.dataset.image)]))
    }, { root, rootMargin: '160px 0px' })
    root.querySelectorAll('[data-image]').forEach((frame) => observer.observe(frame))
    return () => observer.disconnect()
  }, [])
  const p = item.project
  const text = projectText(p, lang)
  const i = DESIGN.indexOf(item)
  const prev = DESIGN[(i - 1 + DESIGN.length) % DESIGN.length], next = DESIGN[(i + 1) % DESIGN.length]
  const image = (src) => p.gallery.find((g) => g.src === src)
  const hero = p.hero ? largeSource(image(p.hero), '(max-width: 1120px) 100vw, 1080px') : coverSource(item, '(max-width: 1120px) 100vw, 1080px')
  const heroSize = p.hero ? image(p.hero) : p
  const about = p.aboutImage && image(p.aboutImage)
  const website = p.website && {
    ...p.website,
    intro: text.website?.intro ?? p.website.intro,
    pages: p.website.pages.map((page, n) => ({ ...page, ...text.website?.pages[n] })),
  }
  const openImage = (initialIndex, trigger) => setLightbox({ initialIndex, trigger })
  const go = (d) => (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    onGo(`design/${d.project.slug}`)
  }
  const link = (d, label) => (
    <a className="page-back" href={`/design/${d.project.slug}${location.search}`} {...projectIntent(d)} onClick={go(d)}>{label}</a>
  )
  return (
    <article className="project-page project-case">
      <div className="project-page__scroll" ref={scroll} tabIndex={0} role="region" aria-label={t('{title} case study', { title: p.client })}>
        {/* 1. Hero */}
        <header className="project-page__head case-head">
          <p className="case-head__row">
            <span className="project-page__meta">{text.category}</span>
            <span className="case-head__index">{t('{index} of {total}', { index: pad(i + 1), total: pad(DESIGN.length) })}</span>
          </p>
          {text.displayName && (
            <p className="case-head__display" aria-hidden="true">
              {text.displayName.split('\n').map((line) => <span key={line}>{line}</span>)}
            </p>
          )}
          <div className="case-head__line">
            <h2 className="project-page__title">{p.client}</h2>
            {p.url && <a className="project-link" href={`https://${p.url}`} target="_blank" rel="noreferrer">{p.url}<span aria-hidden="true"> ↗</span></a>}
          </div>
        </header>
        <div className="case-hero">
          <img {...hero} width={heroSize.w} height={heroSize.h} loading="eager" fetchPriority="high" decoding="async" draggable="false"
            alt={t('{title} project cover', { title: p.client })} />
        </div>

        {/* 2. Tagline */}
        <div className="project-page__text case-tagline"><p>{text.tagline}</p></div>

        {/* 3. Galeria: todas as imagens do projeto, abre o lightbox */}
        <section className="case-section case-gallery" aria-labelledby="case-gallery">
          <Label id="case-gallery" count={p.gallery.length}>{t('Gallery')}</Label>
          <div className="project-page__gallery">
            {p.gallery.map((g, index) => (
              <DesignFrame key={g.src} as="button" type="button" className="design-frame project-page__thumbnail" aria-haspopup="dialog"
                data-image={index > 0 ? g.src : undefined}
                aria-label={t('Open image {index} of {total}: {title}', {
                  index: index + 1, total: p.gallery.length, title: g.alt || g.caption || p.client,
                })}
                onClick={(event) => openImage(index, event.currentTarget)}>
                {(index === 0 || nearby.has(g.src)) && (
                  <img {...gallerySource(g)} width={g.w} height={g.h} loading={index === 0 ? 'eager' : 'lazy'}
                    fetchPriority={index === 0 ? 'high' : undefined} decoding="async" draggable="false"
                    style={{ objectPosition: projectPosition(p.slug, g.src, g.w, g.h) }} alt={g.alt || g.caption || p.client} />
                )}
              </DesignFrame>
            ))}
          </div>
        </section>

        {/* 4. Statement */}
        {text.statement && (
          <section className="case-statement case-reveal" aria-label={t('Statement')}>
            <p>{text.statement}<span className="case-statement__cursor" aria-hidden="true" /></p>
          </section>
        )}

        {/* 5. Escopo e Execução */}
        {(text.scope?.length > 0 || text.execution) && (
          <section className="case-section case-scope case-reveal" aria-label={t('Scope and execution')}>
            {text.scope?.length > 0 && (
              <div>
                <Label>{t('Scope')}</Label>
                <ul className="case-scope__list">{text.scope.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            )}
            {text.execution && (
              <div>
                <Label>{t('Execution')}</Label>
                <p className="case-scope__text">{text.execution}</p>
              </div>
            )}
          </section>
        )}

        {/* 6. Sobre o projeto */}
        {text.about && (
          <section className={`case-section case-about case-reveal${about ? ' case-about--media' : ''}`} aria-labelledby="case-about">
            {about && (
              <div className={`case-about__media${p.aboutImageFit === 'contain' ? ' case-about__media--contain' : ''}`}>
                <img {...largeSource(about, '(max-width: 760px) 92vw, 460px')} width={about.w} height={about.h}
                  loading="lazy" decoding="async" draggable="false" alt={t('Behind the scenes of {title}', { title: p.client })} />
              </div>
            )}
            <div className="case-about__text">
              <Label id="case-about">{t('About the project')}</Label>
              {text.about.split('\n\n').map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </div>
          </section>
        )}

        {/* 7. O site, ao vivo */}
        {website && (
          <section className="case-section case-site case-reveal" aria-labelledby="case-site">
            <div className="case-section__head">
              <Label id="case-site">{t('The live site')}</Label>
              {website.intro && <p className="case-section__intro">{website.intro}</p>}
            </div>
            <SiteFrame url={website.url} client={p.client} pages={website.pages} />
          </section>
        )}

        {/* 8. Apresentação */}
        {p.presentation && (
          <section className="case-section case-presentation case-reveal" aria-labelledby="case-presentation">
            <div className="case-section__head">
              <Label id="case-presentation">{t('Presentation')}</Label>
              <p className="case-section__intro">{text.presentationText ?? t('The full project, as delivered to the client.')}</p>
            </div>
            <CasePresentation presentation={p.presentation} gallery={p.gallery} client={p.client} onOpen={openImage} />
          </section>
        )}

        {/* 9. Próximo projeto */}
        <a className="case-next case-reveal" href={`/design/${next.project.slug}${location.search}`} {...projectIntent(next)} onClick={go(next)}
          aria-label={t('Next project: {title}', { title: next.title })}>
          <img {...coverSource(next, '(max-width: 1120px) 100vw, 1080px')} width={next.project.w} height={next.project.h}
            loading="lazy" decoding="async" draggable="false" alt="" />
          <span className="case-next__body" aria-hidden="true">
            <span className="case-next__kicker">[ {t('Next project')} ]</span>
            <span className="case-next__client">{next.title}</span>
            <span className="case-next__arrow">↗</span>
          </span>
        </a>
      </div>
      <nav className="project-page__nav" aria-label={t('Projects')}>
        {link(prev, `← ${prev.title}`)}
        <button type="button" className="page-back project-page__back" onClick={onBack}>{t('Go back')}</button>
        {link(next, `${next.title} →`)}
      </nav>
      {lightbox && <Lightbox {...lightbox} images={p.gallery} title={p.client} onClose={() => setLightbox(null)} />}
    </article>
  )
}
