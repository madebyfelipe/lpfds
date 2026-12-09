import { IN_MS, OUT_MS, STEP } from './Glitch.jsx'

const GLYPHS = '.:-=+*#%@'
const HIGHLIGHT = 'language-decode'

export function decodeText(home) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  if (motion.matches || !CSS.highlights) return

  const dialog = home.querySelector('.menu-carousel[open]')
  const scope = dialog ?? home.querySelector('.mnav[data-open]') ?? home
  const canvas = document.createElement('canvas')
  canvas.className = 'language-decode'
  canvas.setAttribute('aria-hidden', 'true')
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const dpr = Math.min(devicePixelRatio, 2)
  const width = innerWidth, height = innerHeight
  canvas.width = width * dpr; canvas.height = height * dpr
  ctx.scale(dpr, dpr)
  ctx.textBaseline = 'middle'

  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT)
  const records = []
  for (let node; (node = walker.nextNode());) {
    const el = node.parentElement
    if (!node.data.trim() || el.closest('[inert], .sr-only, .language-switch, .mnav__home, .glitch, .about-titles, svg, [aria-hidden="true"]:not(.coming-soon__line span)')) continue
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    let left = 0, top = 0, right = width, bottom = height
    for (let parent = el; parent && parent !== home; parent = parent.parentElement) {
      const style = getComputedStyle(parent)
      if (style.overflowX === 'visible' && style.overflowY === 'visible') continue
      const box = parent.getBoundingClientRect()
      if (style.overflowX !== 'visible') { left = Math.max(left, box.left); right = Math.min(right, box.right) }
      if (style.overflowY !== 'visible') { top = Math.max(top, box.top); bottom = Math.min(bottom, box.bottom) }
    }
    const range = new Range()
    range.selectNodeContents(node)
    const rows = [...range.getClientRects()].filter((r) => r.width && r.height && r.right > left && r.left < right && r.bottom > top && r.top < bottom)
    if (!rows.length) continue
    const style = getComputedStyle(el)
    const font = `${style.fontSize} monospace`
    ctx.font = font
    const cell = ctx.measureText('#').width
    records.push({ range, rows, left, top, right, bottom, font, cell, color: style.color,
      resolve: 0.55 * Math.min(1, rows[0].top / height) + 0.45 * Math.random() })
  }
  if (!records.length) return

  const highlight = new Highlight()
  CSS.highlights.set(HIGHLIGHT, highlight)
  ;(dialog ?? home).append(canvas)
  const start = performance.now()
  let timer
  const finish = () => {
    clearTimeout(timer)
    CSS.highlights.delete(HIGHLIGHT)
    canvas.remove()
    motion.removeEventListener('change', finish)
    removeEventListener('resize', finish)
    removeEventListener('scroll', finish, true)
  }
  const frame = () => {
    const elapsed = performance.now() - start
    if (elapsed >= OUT_MS + IN_MS || (scope !== home && !scope.matches('.mnav[data-open], .menu-carousel[open]'))) {
      finish()
      return
    }
    const progress = Math.max(0, (elapsed - OUT_MS) / IN_MS)
    const eased = 1 - (1 - progress) ** 3
    ctx.clearRect(0, 0, width, height)
    highlight.clear()
    for (const record of records) {
      if (eased > record.resolve) continue
      highlight.add(record.range)
      ctx.save()
      ctx.beginPath()
      ctx.rect(record.left, record.top, record.right - record.left, record.bottom - record.top)
      ctx.clip()
      ctx.fillStyle = record.color
      ctx.font = record.font
      for (const row of record.rows) {
        const count = Math.min(160, Math.max(1, Math.floor(row.width / record.cell)))
        let glyphs = ''
        for (let i = 0; i < count; i++) glyphs += GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
        ctx.fillText(glyphs, row.left, row.top + row.height / 2)
      }
      ctx.restore()
    }
    timer = setTimeout(frame, STEP)
  }
  motion.addEventListener('change', finish)
  addEventListener('resize', finish)
  addEventListener('scroll', finish, true)
  frame()
  return finish
}
