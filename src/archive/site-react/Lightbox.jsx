import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLanguage } from './language.jsx'
import './lightbox.css'

const FIT = { scale: 1, x: 0, y: 0 }
const ZOOM = 2.5
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)'
const CHROME_OPACITY = '--lightbox-chrome-opacity'
const FULL_PHOTO = { transform: 'none', clipPath: 'inset(0% 0% 0% 0%)' }
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const wrap = (index, count) => (index + count) % count

function thumbnailFrame(trigger, photo) {
  const thumb = trigger.querySelector('img')
  const from = trigger.getBoundingClientRect()
  const width = from.width - 2 * trigger.clientLeft
  const height = from.height - 2 * trigger.clientTop
  const to = photo.getBoundingClientRect()
  if (!thumb || width <= 0 || height <= 0 || !to.width || !to.height) return null
  const [positionX, positionY] = getComputedStyle(thumb).objectPosition.split(' ').map(parseFloat)
  const scale = Math.max(width / to.width, height / to.height)
  const scaledWidth = to.width * scale, scaledHeight = to.height * scale
  const clipX = scaledWidth - width, clipY = scaledHeight - height
  const left = clipX * positionX / 100, top = clipY * positionY / 100
  const x = from.left + trigger.clientLeft + (scaledWidth - to.width) / 2 - to.left - left
  const y = from.top + trigger.clientTop + (scaledHeight - to.height) / 2 - to.top - top
  return {
    transform: `translate(${x}px, ${y}px) scale(${scale})`,
    clipPath: `inset(${100 * top / scaledHeight}% ${100 * (clipX - left) / scaledWidth}% ${100 * (clipY - top) / scaledHeight}% ${100 * left / scaledWidth}%)`,
  }
}

const ICONS = {
  previous: 'm14 5-7 7 7 7',
  next: 'm10 5 7 7-7 7',
  close: 'm6 6 12 12M18 6 6 18',
  enlarge: 'M5 12h14m-7-7v14',
  shrink: 'M5 12h14',
}

function Control({ icon, label, onClick, className = '' }) {
  return (
    <button type="button" className={`lightbox__control ${className}`} aria-label={label} onClick={onClick}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <path d={ICONS[icon]} />
      </svg>
    </button>
  )
}

export default function Lightbox({ images, initialIndex, trigger, title, onClose }) {
  const { t } = useLanguage()
  const [slide, setSlide] = useState({ index: initialIndex, direction: 0 })
  const [zoom, setZoom] = useState(FIT)
  const [failed, setFailed] = useState(false)
  const dialog = useRef(null)
  const stage = useRef(null)
  const photo = useRef(null)
  const entry = useRef([])
  const closing = useRef(false)
  const gesture = useRef(null)
  const lastTap = useRef(null)
  const ignoreClick = useRef(false)
  const pointerType = useRef('')
  const image = images[slide.index]
  const multi = images.length > 1
  const zoomed = zoom.scale > 1

  useLayoutEffect(() => {
    const modal = dialog.current
    modal.showModal()
    const reduced = reducedMotion()
    const from = reduced ? null : thumbnailFrame(trigger, photo.current)
    const fade = from ? CHROME_OPACITY : 'opacity'
    entry.current = [modal.animate([{ [fade]: 0 }, { [fade]: 1 }], { duration: from ? 270 : 120 })]
    if (from) {
      trigger.dataset.lightboxOrigin = ''
      entry.current.push(photo.current.animate([from, FULL_PHOTO], {
        duration: 340, easing: EASE,
      }))
    }

    return () => {
      entry.current.forEach((animation) => animation.cancel())
      delete trigger.dataset.lightboxOrigin
      modal.close()
      if (trigger.isConnected && !trigger.closest('[inert]')) trigger.focus({ preventScroll: true })
    }
  }, [trigger])

  useEffect(() => {
    if (!multi) return
    const neighbors = new Set([-1, 1].map((step) => wrap(slide.index + step, images.length)))
    for (const index of neighbors) new Image().src = images[index].src
  }, [images, multi, slide.index])

  function move(direction) {
    if (!multi || closing.current) return
    lastTap.current = null
    setZoom(FIT)
    setFailed(false)
    setSlide(({ index }) => ({ index: wrap(index + direction, images.length), direction }))
  }

  async function close() {
    if (closing.current) return
    closing.current = true
    const modal = dialog.current
    const element = photo.current
    const style = getComputedStyle(modal)
    const opacity = style.opacity
    const chromeOpacity = style.getPropertyValue(CHROME_OPACITY)
    const photoStyle = getComputedStyle(element)
    const start = { transform: photoStyle.transform, clipPath: photoStyle.clipPath === 'none' ? FULL_PHOTO.clipPath : photoStyle.clipPath }
    entry.current.forEach((animation) => animation.cancel())
    const reduced = reducedMotion()
    const end = reduced || failed ? null : thumbnailFrame(trigger, element)
    const fade = end ? CHROME_OPACITY : 'opacity'
    const animations = [modal.animate([{ [fade]: end ? chromeOpacity : opacity }, { [fade]: 0 }], {
      duration: end ? 240 : 120, fill: 'forwards',
    })]
    if (end) {
      delete element.dataset.panning
      setZoom(FIT)
      animations.push(element.animate([start, end], {
        duration: 240, easing: 'cubic-bezier(.4, 0, .3, 1)', fill: 'forwards',
      }))
    }
    await Promise.allSettled(animations.map((animation) => animation.finished))
    if (modal.isConnected) onClose()
  }

  function keyDown(event) {
    if (event.key === 'Tab') {
      const controls = [...dialog.current.querySelectorAll('button:not(:disabled)')]
      const index = controls.indexOf(document.activeElement)
      event.preventDefault()
      controls[wrap(index + (event.shiftKey ? -1 : 1), controls.length)].focus()
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      move(event.key === 'ArrowLeft' ? -1 : 1)
    }
  }

  function toggleZoom(x, y) {
    if (closing.current || failed) return
    lastTap.current = null
    if (zoomed) {
      setZoom(FIT)
      return
    }
    const bounds = photo.current.getBoundingClientRect()
    setZoom(boundedZoom(x == null ? 0 : (bounds.left + bounds.width / 2 - x) * (ZOOM - 1),
      y == null ? 0 : (bounds.top + bounds.height / 2 - y) * (ZOOM - 1)))
  }

  function boundedZoom(x, y) {
    const maxX = Math.max(0, (photo.current.offsetWidth * ZOOM - stage.current.clientWidth) / 2)
    const maxY = Math.max(0, (photo.current.offsetHeight * ZOOM - stage.current.clientHeight) / 2)
    return { scale: ZOOM, x: Math.max(-maxX, Math.min(maxX, x)), y: Math.max(-maxY, Math.min(maxY, y)) }
  }

  function pointerDown(event) {
    if (!event.isPrimary || event.button !== 0 || closing.current) return
    ignoreClick.current = false
    pointerType.current = event.pointerType
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, zoom, moved: false }
    event.target.setPointerCapture(event.pointerId)
  }

  function pointerMove(event) {
    const start = gesture.current
    if (start?.id !== event.pointerId || closing.current) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (!start.moved && Math.hypot(dx, dy) < 8) return
    start.moved = true
    if (start.zoom.scale === ZOOM) {
      photo.current.dataset.panning = ''
      setZoom(boundedZoom(start.zoom.x + dx, start.zoom.y + dy))
    }
  }

  function pointerEnd(event) {
    const start = gesture.current
    if (start?.id !== event.pointerId) return
    gesture.current = null
    delete photo.current.dataset.panning
    if (event.type !== 'pointerup') return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    ignoreClick.current = start.moved || Math.hypot(dx, dy) >= 8
    if (!ignoreClick.current) return
    lastTap.current = null
    if (event.pointerType !== 'touch' || start.zoom.scale > 1) return
    if (dy > 64 && dy > Math.abs(dx) * 1.25) close()
    else if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.25) move(dx < 0 ? 1 : -1)
  }

  function clickStage(event) {
    if (ignoreClick.current) return
    if (!photo.current.contains(event.target)) {
      close()
      return
    }
    if (pointerType.current === 'touch') {
      const now = performance.now()
      const tap = lastTap.current
      if (!tap || now - tap.time > 320 || Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 28) {
        lastTap.current = { time: now, x: event.clientX, y: event.clientY }
        return
      }
    }
    toggleZoom(event.clientX, event.clientY)
  }

  return createPortal(
    <dialog ref={dialog} className="lightbox" role="dialog" aria-modal="true" aria-label={t('{title} image gallery', { title })}
      onCancel={(event) => { event.preventDefault(); close() }} onKeyDown={keyDown}
      onClick={(event) => { if (event.target === dialog.current) close() }}>
      <div className="lightbox__veil" aria-hidden="true" />
      <div className="lightbox__tools">
        <Control icon="close" label={t('Close gallery')} onClick={close} className="lightbox__close" />
        {!failed && <Control icon={zoomed ? 'shrink' : 'enlarge'} label={t(zoomed ? 'Zoom out' : 'Zoom in')} onClick={() => toggleZoom()} />}
      </div>
      {multi && <Control icon="previous" label={t('Previous image')} onClick={() => move(-1)} className="lightbox__prev" />}
      <div ref={stage} className="lightbox__stage" onClick={clickStage} onPointerDown={pointerDown}
        onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}>
        <div ref={photo} className="lightbox__photo" data-zoomed={zoomed} style={{ '--image-ratio': image.w / image.h }}>
          {failed ? <p role="status">{t('Image unavailable')}</p> : (
            <div key={image.src} className="lightbox__pan" style={{ transform: `translate(${zoom.x}px, ${zoom.y}px) scale(${zoom.scale})` }}>
              <img src={image.src} width={image.w} height={image.h} draggable={false}
                alt={image.alt || image.caption || title} onError={() => setFailed(true)} data-direction={slide.direction} />
            </div>
          )}
        </div>
      </div>
      {multi && <Control icon="next" label={t('Next image')} onClick={() => move(1)} className="lightbox__next" />}
      <div className="lightbox__caption" aria-live="polite" aria-atomic="true">
        {(image.caption || image.alt || title) && <span>{image.caption || image.alt || title}</span>}
        <span className="lightbox__count" aria-hidden="true">{slide.index + 1} / {images.length}</span>
        <span className="sr-only">{t('{index} of {total}', { index: slide.index + 1, total: images.length })}</span>
      </div>
    </dialog>, document.body,
  )
}
