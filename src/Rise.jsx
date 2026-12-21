import { useEffect, useRef } from 'react'

const GLYPHS = '#%@&$0=+*/'
// Título em que cada letra rola de um caractere até ela mesma, como um painel de aeroporto.
// Só transição: se a pessoa rola de volta no meio, as letras voltam de onde estão.
export default function Rise({ as: As = 'h2', text, className = '', ...rest }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) el.dataset.in = ''
      else if (e.boundingClientRect.top > 0) delete el.dataset.in // só rearma quando sai por baixo
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.2 })
    io.observe(el)
    return () => io.disconnect()
  }, [text])
  let i = 0
  const total = text.replace(/\s/g, '').length
  return (
    <As ref={ref} className={`rise ${className}`} {...rest} style={{ '--step': `${Math.min(34, 420 / total)}ms` }}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((word, w) => <span key={`${w}${word}`}>{w > 0 && ' '}<span className="rise__word">
          {[...word].map((ch, k) => { const n = i++; return <span key={k} className="rise__ch" style={{ '--i': n }} data-a={GLYPHS[(n * 7 + 3) % 10]} data-b={GLYPHS[(n * 3 + 1) % 10]}><span>{ch}</span></span> })}
        </span></span>)}
      </span>
    </As>
  )
}
