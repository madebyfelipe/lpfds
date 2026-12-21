import { useLayoutEffect, useRef } from 'react'
import { DESIGN, projectText } from './data'
import { projectPosition } from './design-focus'
import { coverSource } from './design-images.js'
import { projectIntent } from './project-route.js'
import Rise from './Rise.jsx'
import { useLanguage } from './language.jsx'

const SIZES = '(max-width: 600px) calc(100vw - 40px), 46vw'
let place = 0 // onde a lista estava quando um case foi aberto

// Design no celular: todos os projetos em lista. Um toque abre o case; voltar devolve ao mesmo ponto.
export default function DesignList({ onOpen }) {
  const { t, lang } = useLanguage()
  const root = useRef(null)
  useLayoutEffect(() => { root.current.scrollTop = place; place = 0 }, [])
  const open = (item) => (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    place = root.current.scrollTop
    onOpen(item)
  }
  return (
    <section ref={root} className="design-list" aria-label={t('Design')} tabIndex={0}>
      <Rise className="display" text={t('Design')} />
      <p className="design-list__count">{t('All {n} projects', { n: DESIGN.length })}</p>
      <ol>
        {DESIGN.map((item, i) => {
          const p = item.project
          return (
            <li key={item.id}>
              <a href={`/design/${p.slug}${location.search}`} {...projectIntent(item)} onClick={open(item)}>
                <img {...coverSource(item, SIZES)} width={p.w} height={p.h} alt="" loading={i > 1 ? 'lazy' : 'eager'} decoding="async" draggable="false"
                  style={{ objectPosition: projectPosition(p.slug, item.image, p.w, p.h) }} />
                <span className="work__client">{item.title}</span>
                <span className="work__kind">{projectText(p, lang).category}</span>
              </a>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
