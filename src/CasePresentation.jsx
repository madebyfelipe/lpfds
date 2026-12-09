import { useEffect, useId, useRef, useState } from 'react'
import { largeSource } from './design-images.js'
import { useLanguage } from './language.jsx'

const GRID_SIZES = {
  'grid-4': '(max-width: 700px) 45vw, 270px',
  'grid-1': '(max-width: 1120px) 92vw, 1040px',
}

// Apresentação do case: prancha única (imagem montada) ou grid das peças. Nasce recolhida quando passa da
// altura do quadro; o botão expande. Peça do grid abre o lightbox da galeria na mesma imagem.
export default function CasePresentation({ presentation, gallery, client, onOpen }) {
  const { t } = useLanguage()
  const id = useId()
  const [open, setOpen] = useState(false)
  const [tall, setTall] = useState(false)
  const root = useRef(null)
  const frame = useRef(null)

  useEffect(() => {
    if (open) return
    const el = frame.current
    const measure = () => setTall(el.scrollHeight > el.clientHeight + 1)
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    if (el.firstElementChild) observer.observe(el.firstElementChild)
    measure()
    return () => observer.disconnect()
  }, [open])

  const toggle = () => {
    setOpen(!open)
    if (open) requestAnimationFrame(() => root.current?.scrollIntoView({
      block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    }))
  }
  // Tab até uma peça escondida pelo recorte: abre o quadro em vez de focar algo invisível.
  const reveal = ({ currentTarget }) => {
    if (open || !tall) return
    if (currentTarget.offsetTop + currentTarget.offsetHeight > frame.current.clientHeight) setOpen(true)
  }

  const collapsed = tall && !open
  return (
    <div ref={root} className={`case-board${collapsed ? ' case-board--collapsed' : ''}`}>
      <div ref={frame} id={`${id}-frame`} className={`case-board__frame${open ? ' case-board__frame--open' : ''}`}>
        {presentation.src ? (
          <img className="case-board__image" src={presentation.src} width={presentation.w} height={presentation.h}
            loading="lazy" decoding="async" draggable="false" alt={t('{title} full presentation', { title: client })} />
        ) : (
          <div className={`case-board__grid case-board__grid--${presentation.layout}`}>
            {presentation.images.map((src, n) => {
              const index = gallery.findIndex((image) => image.src === src)
              const image = gallery[index]
              const label = t('{title}, piece {n}', { title: client, n: n + 1 })
              return (
                <button key={src} type="button" className="case-board__item" aria-haspopup="dialog" onFocus={reveal}
                  aria-label={t('Open image {index} of {total}: {title}', { index: index + 1, total: gallery.length, title: label })}
                  onClick={(event) => onOpen(index, event.currentTarget)}>
                  <img {...largeSource(image, GRID_SIZES[presentation.layout])} width={image.w} height={image.h}
                    loading="lazy" decoding="async" draggable="false" alt="" />
                </button>
              )
            })}
          </div>
        )}
        {collapsed && <span className="case-board__fade" aria-hidden="true" />}
      </div>
      {tall && (
        <button type="button" className="case-board__toggle" aria-expanded={open} aria-controls={`${id}-frame`} onClick={toggle}>
          <span aria-hidden="true">{open ? '[ − ]' : '[ + ]'}</span>
          {open ? t('Collapse the presentation') : t('View the full presentation')}
        </button>
      )}
    </div>
  )
}
