// Deixa o navegador encaixar por proximidade. Só marca o novo encaixe após o gesto parar.
export function attachDetents(scroller, selector, axis) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let settled, marked, idle, clearMark
  const measure = () => {
    const box = scroller.getBoundingClientRect()
    if (!box.width || !box.height || scroller.closest('[inert]')) return
    const x = axis === 'x'
    const edge = x ? box.left + box.width / 2 : box.top + (parseFloat(getComputedStyle(scroller).scrollPaddingTop) || 0)
    let nearest, distance = Infinity
    for (const item of scroller.querySelectorAll(selector)) {
      const rect = item.getBoundingClientRect()
      const d = Math.abs((x ? rect.left + rect.width / 2 : rect.top) - edge)
      if (d < distance) { distance = d; nearest = item }
    }
    if (!nearest || distance > 14 || nearest === settled) return
    settled = nearest
    if (motion.matches) return
    marked?.removeAttribute('data-detent-click')
    marked = nearest
    marked.dataset.detentClick = ''
    clearTimeout(clearMark)
    clearMark = setTimeout(() => marked?.removeAttribute('data-detent-click'), 235)
  }
  const onScroll = () => {
    clearTimeout(idle)
    idle = setTimeout(measure, 135)
  }
  scroller.addEventListener('scroll', onScroll, { passive: true })
  return () => {
    clearTimeout(idle)
    clearTimeout(clearMark)
    marked?.removeAttribute('data-detent-click')
    scroller.removeEventListener('scroll', onScroll)
  }
}
