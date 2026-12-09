import { useEffect, useRef } from 'react'

const designMotion = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

export default function DesignFrame({ as: Element, children, onClick, ...props }) {
  const frame = useRef(null)
  const media = useRef(null)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const move = ({ currentTarget, clientX, clientY, pointerType }) => {
    if (pointerType !== 'mouse' || !(media.current ??= matchMedia(designMotion)).matches) return
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const { left, top, width, height } = currentTarget.getBoundingClientRect()
      if (!width || !height) return
      const x = Math.max(-1, Math.min(1, 2 * (clientX - left) / width - 1))
      const y = Math.max(-1, Math.min(1, 2 * (clientY - top) / height - 1))
      const drift = Math.min(4, width * 0.02)
      currentTarget.style.setProperty('--art-tilt', `perspective(800px) translate(${-drift * x}px, ${-drift * y}px) rotateX(${-5.5 * y}deg) rotateY(${5.5 * x}deg) scale(1.09)`)
      currentTarget.dataset.tilt = ''
    })
  }
  const reset = ({ currentTarget }) => {
    cancelAnimationFrame(frame.current)
    currentTarget.style.removeProperty('--art-tilt')
    delete currentTarget.dataset.tilt
  }
  return (
    <Element {...props} onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset}
      onClick={(event) => { reset(event); onClick(event) }}>
      <span className="design-frame__surface">{children}</span>
    </Element>
  )
}
