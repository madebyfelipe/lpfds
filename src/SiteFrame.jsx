import { useId, useRef, useState } from 'react'
import { useLanguage } from './language.jsx'

const pad = (n) => String(n).padStart(2, '0')

// "O site, ao vivo": janela de navegador com uma aba por página; a captura full-page rola dentro do viewport.
// Abas seguem o padrão ARIA (setas, Home/End). Sem barra de rolagem visível: a leitura de progresso fica na barra de endereço.
export default function SiteFrame({ url, client, pages }) {
  const { t } = useLanguage()
  const id = useId()
  const [active, setActive] = useState(0)
  const [progress, setProgress] = useState(0)
  const viewport = useRef(null)
  const tabs = useRef([])
  const page = pages[active]

  const open = (index, focus) => {
    setActive(index)
    setProgress(0)
    viewport.current?.scrollTo({ top: 0 })
    if (focus) tabs.current[index]?.focus()
  }
  const keys = (event) => {
    const last = pages.length - 1
    const to = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: last }[event.key]
    if (to === undefined) return
    event.preventDefault()
    open((to + pages.length) % pages.length, true)
  }
  const scrolled = ({ currentTarget: el }) => {
    const room = el.scrollHeight - el.clientHeight
    setProgress(room > 0 ? Math.min(1, el.scrollTop / room) : 0)
  }

  return (
    <div className="site-frame">
      <div className="site-frame__window">
        <div className="site-frame__chrome">
          <span className="site-frame__dots" aria-hidden="true"><i /><i /><i /></span>
          <div className="site-frame__tabs" role="tablist" aria-label={t('{title} site pages', { title: client })} onKeyDown={keys}>
            {pages.map((item, index) => (
              <button key={item.src} ref={(el) => { tabs.current[index] = el }} type="button" role="tab"
                id={`${id}-tab-${index}`} aria-controls={`${id}-panel`} aria-selected={index === active}
                tabIndex={index === active ? 0 : -1} className="site-frame__tab" onClick={() => open(index)}>
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="site-frame__address">
          <span className="site-frame__url"><span aria-hidden="true">https://</span>{url}<em>{page.path === '/' ? '' : page.path}</em></span>
          <span className="site-frame__progress" aria-hidden="true">{String(Math.round(progress * 100)).padStart(3, '0')}%</span>
        </div>
        <div className="site-frame__screen" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${active}`}>
          <div className="site-frame__viewport" ref={viewport} tabIndex={0} onScroll={scrolled}
            aria-label={t('{title}, {page} page. Scroll to go through the whole screen.', { title: client, page: page.label })}>
            <img key={page.src} className="site-frame__page" src={page.src} width={page.w} height={page.h}
              loading="lazy" decoding="async" draggable="false"
              alt={t('Full screenshot of the {page} page of the {title} site', { page: page.label, title: client })} />
          </div>
          <span className={`site-frame__hint${progress > 0 ? ' site-frame__hint--hidden' : ''}`} aria-hidden="true">
            {t('Scroll to browse the site')} ↓
          </span>
          <span className="site-frame__bar" style={{ '--progress': progress }} aria-hidden="true" />
        </div>
      </div>
      <ol className="site-frame__index">
        {pages.map((item, index) => (
          <li key={item.src}>
            {pages.length > 1 ? (
              <button type="button" className="site-frame__index-item" aria-pressed={index === active}
                aria-label={t('Open the {page} page in the window above', { page: item.label })} onClick={() => open(index)}>
                <IndexText index={index} item={item} />
              </button>
            ) : <div className="site-frame__index-item"><IndexText index={index} item={item} /></div>}
          </li>
        ))}
      </ol>
    </div>
  )
}

function IndexText({ index, item }) {
  return (
    <>
      <span className="site-frame__index-number" aria-hidden="true">{pad(index + 1)}</span>
      <span className="site-frame__index-label">{item.label}</span>
      <span className="site-frame__index-desc">{item.description}</span>
    </>
  )
}
