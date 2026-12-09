import { useEffect, useRef, useState } from 'react'
import { DESIGN, projectText } from './data'
import DesignFrame from './DesignFrame.jsx'
import { gallerySource } from './design-images.js'
import { projectPosition } from './design-focus'
import Lightbox from './Lightbox.jsx'
import { useLanguage } from './language.jsx'
import { projectIntent } from './project-route.js'

// Página de um projeto de Design: textos e imagens do lpfds; campo vazio não aparece.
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
  const link = (d, label) => (
    <a className="page-back" href={`/design/${d.project.slug}${location.search}`} {...projectIntent(d)} onClick={(e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      onGo(`design/${d.project.slug}`)
    }}>{label}</a>
  )
  return (
    <article className="project-page">
      <div className="project-page__scroll" ref={scroll} tabIndex={0} role="region" aria-label={t('{title} case study', { title: p.client })}>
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
          {p.gallery.map((image, index) => (
            <DesignFrame key={image.src} as="button" type="button" className="design-frame project-page__thumbnail" aria-haspopup="dialog"
              data-image={index > 0 ? image.src : undefined}
              aria-label={t('Open image {index} of {total}: {title}', {
                index: index + 1, total: p.gallery.length, title: image.alt || image.caption || p.client,
              })}
              onClick={(event) => setLightbox({ initialIndex: index, trigger: event.currentTarget })}>
              {(index === 0 || nearby.has(image.src)) && (
                <img {...gallerySource(image)} width={image.w} height={image.h} loading={index === 0 ? 'eager' : 'lazy'}
                  fetchPriority={index === 0 ? 'high' : undefined} decoding="async" draggable="false"
                  style={{ objectPosition: projectPosition(p.slug, image.src, image.w, image.h) }} alt={image.alt || image.caption || p.client} />
              )}
            </DesignFrame>
          ))}
        </div>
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
