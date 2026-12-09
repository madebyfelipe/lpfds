import { useEffect, useRef } from 'react'
import './DesignFrame.css'

const designMotion = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

export default function DesignFrame({ as: Element = 'div', children, onClick, objectMotion = false, reflectionImage, ...props }) {
  const frame = useRef(null)
  const idle = useRef(null)
  const media = useRef(null)
  useEffect(() => () => {
    cancelAnimationFrame(frame.current)
    clearTimeout(idle.current)
  }, [])

  const move = ({ currentTarget, clientX, clientY, pointerType }) => {
    if (pointerType !== 'mouse' || !(media.current ??= matchMedia(designMotion)).matches) return
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const { left, top, width, height } = currentTarget.getBoundingClientRect()
      if (!width || !height) return
      const x = Math.max(-1, Math.min(1, 2 * (clientX - left) / width - 1))
      const y = Math.max(-1, Math.min(1, 2 * (clientY - top) / height - 1))
      const drift = Math.min(4, width * 0.02)
      const tilt = `perspective(800px) translate(${-drift * x}px, ${-drift * y}px) rotateX(${-5.5 * y}deg) rotateY(${5.5 * x}deg)`
      currentTarget.style.setProperty('--art-tilt', objectMotion ? tilt : `${tilt} scale(1.09)`)
      currentTarget.dataset.tilt = ''
      if (objectMotion) {
        currentTarget.style.setProperty('--art-reflection', `translate(${-16 * x}%, ${-30 * y}%)`)
        currentTarget.style.setProperty('--art-shadow', `translate(${8 * x}px, ${5 * y}px)`)
        delete currentTarget.dataset.idle
        clearTimeout(idle.current)
        idle.current = setTimeout(() => { currentTarget.dataset.idle = '' }, 180)
      }
    })
  }
  const reset = ({ currentTarget }) => {
    cancelAnimationFrame(frame.current)
    clearTimeout(idle.current)
    currentTarget.style.removeProperty('--art-tilt')
    currentTarget.style.removeProperty('--art-reflection')
    currentTarget.style.removeProperty('--art-shadow')
    delete currentTarget.dataset.tilt
    delete currentTarget.dataset.idle
  }
  return (
    <Element {...props} onPointerEnter={objectMotion ? move : undefined} onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset}
      onClick={onClick && ((event) => { reset(event); onClick(event) })}>
      <span className="design-frame__surface">
        {children}
        {reflectionImage && (
          <span className="media-frame__reflection" style={{ '--art-mask': `url("${reflectionImage}")` }} aria-hidden="true" />
        )}
      </span>
    </Element>
  )
}
