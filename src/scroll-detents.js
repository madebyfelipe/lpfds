// Encaixe com "clique": em cada gesto só um item fica no centro. Ele recebe o destaque fixo
// (data-detent-current) e um pulso curto (data-detent-click) toda vez que troca, ainda durante a rolagem.
export function attachDetents(scroller, selector, axis) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const vertical = axis === 'y'
  let current, frame, clearPulse, scrolledOnce = false
  const centerOf = (rect) => (vertical ? rect.top + rect.height / 2 : rect.left + rect.width / 2)
  const measure = () => {
    frame = 0
    const box = scroller.getBoundingClientRect()
    if (!box.width || !box.height) return
    const middle = centerOf(box)
    let nearest, distance = Infinity
    for (const item of scroller.querySelectorAll(selector)) {
      const d = Math.abs(centerOf(item.getBoundingClientRect()) - middle)
      if (d < distance) { distance = d; nearest = item }
    }
    if (!nearest || nearest === current) return
    // histerese: o vizinho só assume depois de passar do meio do caminho entre os dois
    if (current?.isConnected) {
      const keep = Math.abs(centerOf(current.getBoundingClientRect()) - middle)
      if (keep - distance < 10) return
    }
    current?.removeAttribute('data-detent-current')
    current = nearest
    current.dataset.detentCurrent = ''
    if (!scrolledOnce || motion.matches) return
    current.removeAttribute('data-detent-click')
    void current.offsetWidth
    current.dataset.detentClick = ''
    clearTimeout(clearPulse)
    const pulsed = current
    clearPulse = setTimeout(() => pulsed.removeAttribute('data-detent-click'), 240)
    navigator.vibrate?.(6)
  }
  const onScroll = () => {
    scrolledOnce = true
    if (!frame) frame = requestAnimationFrame(measure)
  }
  const observer = new ResizeObserver(() => { if (!frame) frame = requestAnimationFrame(measure) })
  observer.observe(scroller)
  scroller.addEventListener('scroll', onScroll, { passive: true })
  frame = requestAnimationFrame(measure)
  return () => {
    cancelAnimationFrame(frame)
    clearTimeout(clearPulse)
    observer.disconnect()
    scroller.removeEventListener('scroll', onScroll)
    for (const item of scroller.querySelectorAll('[data-detent-current], [data-detent-click]')) {
      item.removeAttribute('data-detent-current')
      item.removeAttribute('data-detent-click')
    }
  }
}
