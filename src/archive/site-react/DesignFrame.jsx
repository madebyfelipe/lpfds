import { useEffect, useRef } from 'react'
import './DesignFrame.css'

const designMotion = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'
const clamp = (value) => Math.max(-1, Math.min(1, value))

export default function DesignFrame({ as: Element = 'div', children, onClick, objectMotion = false, reflectionImage, ...props }) {
  const node = useRef(null)
  const frame = useRef(null)
  const idle = useRef(null)
  const media = useRef(null)
  const motionOn = () => (media.current ??= matchMedia(designMotion)).matches

  const clear = (target) => {
    cancelAnimationFrame(frame.current)
    clearTimeout(idle.current)
    for (const name of ['--art-tilt', '--art-reflection', '--art-shadow', '--gx', '--gy', '--gi', '--gr', '--sx']) target.style.removeProperty(name)
    delete target.dataset.tilt
    delete target.dataset.idle
  }

  useEffect(() => () => {
    cancelAnimationFrame(frame.current)
    clearTimeout(idle.current)
  }, [])

  // Objeto (álbum, lata): o ponteiro vale na tela inteira, não só em cima da arte.
  // A inclinação e o brilho de plástico seguem o mouse a partir do centro da peça.
  useEffect(() => {
    const target = node.current
    if (!objectMotion || !target) return
    const run = ({ clientX, clientY, pointerType }) => {
      if (pointerType !== 'mouse' || !motionOn()) return
      cancelAnimationFrame(frame.current)
      frame.current = requestAnimationFrame(() => {
        const { left, top, width, height } = target.getBoundingClientRect()
        if (!width || !height) return
        const x = clamp((clientX - (left + width / 2)) / (innerWidth / 2))
        const y = clamp((clientY - (top + height / 2)) / (innerHeight / 2))
        const reach = Math.min(1, Math.hypot(x, y))
        target.style.setProperty('--art-tilt', `perspective(900px) translate(${-3 * x}px, ${-3 * y}px) rotateX(${-11 * y}deg) rotateY(${11 * x}deg)`)
        target.style.setProperty('--gx', `${50 + 54 * x}%`)
        target.style.setProperty('--gy', `${50 + 54 * y}%`)
        target.style.setProperty('--sx', String(Math.round(34 * x)))
        target.style.setProperty('--gr', `${Math.round(20 * x)}deg`)
        target.style.setProperty('--gi', String(0.62 + 0.38 * (1 - reach * 0.55)))
        target.style.setProperty('--art-shadow', `translate(${14 * x}px, ${8 * y}px)`)
        target.dataset.tilt = ''
        delete target.dataset.idle
        clearTimeout(idle.current)
        idle.current = setTimeout(() => { target.dataset.idle = '' }, 220)
      })
    }
    const leave = () => clear(target)
    addEventListener('pointermove', run, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    addEventListener('blur', leave)
    return () => {
      removeEventListener('pointermove', run)
      document.documentElement.removeEventListener('pointerleave', leave)
      removeEventListener('blur', leave)
      clear(target)
    }
  }, [objectMotion])

  const move = ({ currentTarget, clientX, clientY, pointerType }) => {
    if (objectMotion || pointerType !== 'mouse' || !motionOn()) return
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const { left, top, width, height } = currentTarget.getBoundingClientRect()
      if (!width || !height) return
      const x = clamp(2 * (clientX - left) / width - 1)
      const y = clamp(2 * (clientY - top) / height - 1)
      const drift = Math.min(4, width * 0.02)
      currentTarget.style.setProperty('--art-tilt', `perspective(800px) translate(${-drift * x}px, ${-drift * y}px) rotateX(${-5.5 * y}deg) rotateY(${5.5 * x}deg) scale(1.09)`)
      currentTarget.dataset.tilt = ''
    })
  }
  const reset = ({ currentTarget }) => { if (!objectMotion) clear(currentTarget) }
  return (
    <Element {...props} ref={node} onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset}
      onClick={onClick && ((event) => { reset(event); onClick(event) })}>
      <span className="design-frame__surface">
        {children}
        {objectMotion && (
          <span className={`media-frame__reflection${reflectionImage ? ' media-frame__reflection--cutout' : ''}`}
            style={reflectionImage ? { '--art-mask': `url("${reflectionImage}")` } : undefined} aria-hidden="true" />
        )}
      </span>
    </Element>
  )
}
