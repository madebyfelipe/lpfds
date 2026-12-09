// Arte desenhada em canvas: estojo de CD (álbuns) e lata (energéticos).
// Nada de foto, capa oficial ou logo de marca: só forma, cor e o nome do item.

const cache = new Map()
const FONT = '"Archivo Variable", "Helvetica Neue", Arial, sans-serif'

// cor da lata por nome (aproximação visual; não é dado exibido como fato)
const CAN_COLORS = {
  'Pipeline Punch': ['#f06a8f', '#b8264e'],
  Mangoloco: ['#f7b733', '#d9531e'],
  'Ultra Black': ['#2a2a2e', '#0b0b0d'],
  'Aussie Style Lemonade': ['#5aa2e6', '#1f4f9a'],
  'Ultra White': ['#f4f4f2', '#bdbdb8'],
  'Ultra Fiesta': ['#7fd3e6', '#2d8fb0'],
  'Ultra Violet': ['#9a6ad6', '#4b2a86'],
  'Pacific Punch': ['#f36b3f', '#b3261e'],
}

function hue(str) {
  let h = 0
  for (const c of str) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h % 360
}

function fitText(ctx, text, maxW, size, weight = 700, stretch = false) {
  let s = size
  if ('fontStretch' in ctx) ctx.fontStretch = stretch ? 'condensed' : 'normal'
  do {
    ctx.font = `${weight} ${s}px ${FONT}`
    if (ctx.measureText(text).width <= maxW) break
    s -= 1
  } while (s > 6)
  return s
}

export function drawCD(item, size = 512) {
  const key = `cd:${item.id}:${size}`
  if (cache.has(key)) return cache.get(key)
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')
  const u = size / 100
  const h = hue(item.title)

  // estojo transparente
  g.fillStyle = 'rgba(210,220,230,0.10)'
  g.strokeStyle = 'rgba(235,240,245,0.85)'
  g.lineWidth = 1.2 * u
  roundRect(g, 3 * u, 3 * u, 94 * u, 94 * u, 3 * u)
  g.fill(); g.stroke()
  g.strokeStyle = 'rgba(235,240,245,0.35)'
  g.lineWidth = 0.6 * u
  roundRect(g, 6 * u, 6 * u, 88 * u, 88 * u, 2 * u)
  g.stroke()
  // dobradiça
  g.fillStyle = 'rgba(235,240,245,0.5)'
  g.fillRect(4 * u, 30 * u, 3 * u, 40 * u)

  // disco
  const cx = 52 * u, cy = 50 * u, r = 40 * u
  const grd = g.createConicGradient(0.6, cx, cy)
  for (let i = 0; i <= 12; i++) {
    const l = 55 + 30 * Math.abs(Math.sin(i * 1.3))
    grd.addColorStop(i / 12, `hsl(${(h + i * 25) % 360} 25% ${l}%)`)
  }
  g.fillStyle = grd
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill()
  g.strokeStyle = 'rgba(0,0,0,0.18)'
  g.lineWidth = 0.25 * u
  for (let rr = 16 * u; rr < r; rr += 1.6 * u) { g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.stroke() }
  g.fillStyle = '#0c0c0c'
  g.beginPath(); g.arc(cx, cy, 14 * u, 0, Math.PI * 2); g.fill()
  g.fillStyle = 'rgba(220,225,230,0.9)'
  g.beginPath(); g.arc(cx, cy, 5 * u, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#000'
  g.beginPath(); g.arc(cx, cy, 2.2 * u, 0, Math.PI * 2); g.fill()

  // rótulo no estojo
  g.fillStyle = 'rgba(245,245,240,0.95)'
  g.textBaseline = 'alphabetic'
  const t = item.title.toUpperCase()
  fitText(g, t, 84 * u, 7 * u, 800, true)
  g.fillText(t, 9 * u, 88 * u)
  fitText(g, item.artist.toUpperCase(), 84 * u, 4 * u, 500, false)
  g.fillText(item.artist.toUpperCase(), 9 * u, 15 * u)

  cache.set(key, c)
  return c
}

export function drawCan(item, w = 280, hgt = 512) {
  const key = `can:${item.id}:${w}`
  if (cache.has(key)) return cache.get(key)
  const c = document.createElement('canvas')
  c.width = w; c.height = hgt
  const g = c.getContext('2d')
  const [base, dark] = CAN_COLORS[item.title] ?? [`hsl(${hue(item.title)} 60% 55%)`, `hsl(${hue(item.title)} 60% 25%)`]
  const x0 = w * 0.06, x1 = w * 0.94, cw = x1 - x0, ry = cw * 0.09
  const top = hgt * 0.06, bot = hgt * 0.95

  // corpo com sombreamento cilíndrico
  const body = g.createLinearGradient(x0, 0, x1, 0)
  body.addColorStop(0, dark); body.addColorStop(0.22, base); body.addColorStop(0.38, '#ffffff99')
  body.addColorStop(0.45, base); body.addColorStop(0.85, dark); body.addColorStop(1, '#000')
  g.fillStyle = body
  g.beginPath()
  g.moveTo(x0, top + ry * 2)
  g.lineTo(x0, bot - ry)
  g.ellipse((x0 + x1) / 2, bot - ry, cw / 2, ry, 0, Math.PI, 0, true)
  g.lineTo(x1, top + ry * 2)
  g.closePath(); g.fill()
  g.fillStyle = body
  g.fillRect(x0, top + ry, cw, ry * 2)
  // ombro e tampa de alumínio
  const metal = g.createLinearGradient(x0, 0, x1, 0)
  metal.addColorStop(0, '#6d6d70'); metal.addColorStop(0.35, '#f2f2f2'); metal.addColorStop(0.7, '#9a9a9e'); metal.addColorStop(1, '#3b3b3e')
  g.fillStyle = metal
  g.beginPath(); g.ellipse((x0 + x1) / 2, top + ry, cw / 2, ry, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#2b2b2d'
  g.beginPath(); g.ellipse((x0 + x1) / 2, top + ry, cw * 0.42, ry * 0.75, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = metal
  g.fillRect(x0, bot - ry * 1.4, cw, ry * 0.5)

  // nome na vertical, como numa lata
  g.save()
  g.translate(w * 0.52, (top + bot) / 2 + ry)
  g.rotate(-Math.PI / 2)
  const light = ['Ultra White'].includes(item.title)
  g.fillStyle = light ? '#111' : '#f5f2ea'
  g.textAlign = 'center'; g.textBaseline = 'middle'
  const t = item.title.toUpperCase()
  fitText(g, t, (bot - top) * 0.78, cw * 0.34, 900, true)
  g.fillText(t, 0, 0)
  g.restore()
  cache.set(key, c)
  return c
}

// Arte gerada sai em ASCII: cada célula vira um caractere (densidade pela luz, cor da célula).
export const drawItem = (item, size = 512, light = false) => {
  const key = `ascii:${item.id}:${size}:${light}`
  if (!cache.has(key)) cache.set(key, asciify(item.kind === 'cd' ? drawCD(item, size) : drawCan(item, Math.round(size * 0.55), size), light))
  return cache.get(key)
}

// proporção largura/altura do item (imagens reais ou arte gerada)
export const itemAspect = (item) => item.aspect ?? (item.kind === 'can' ? (item.image ? 148 / 370 : 0.55) : 1)

const RAMP = ' .:-=+*#%@'
export function asciify(src, light = false) {
  const cell = Math.max(5, Math.round(src.height / 70))
  const cols = Math.ceil(src.width / (cell * 0.6)), rows = Math.ceil(src.height / cell)
  const small = document.createElement('canvas')
  small.width = cols; small.height = rows
  const sg = small.getContext('2d', { willReadFrequently: true })
  sg.drawImage(src, 0, 0, cols, rows)
  const px = sg.getImageData(0, 0, cols, rows).data
  const out = document.createElement('canvas')
  out.width = src.width; out.height = src.height
  const g = out.getContext('2d')
  g.font = `700 ${cell}px ui-monospace, Menlo, Consolas, monospace`
  g.textBaseline = 'top'
  const cw = src.width / cols
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = (y * cols + x) * 4
    if (px[i + 3] < 60) continue
    const [r, gg, b] = [px[i], px[i + 1], px[i + 2]]
    const lum = (0.3 * r + 0.59 * gg + 0.11 * b) / 255
    const ch = RAMP[Math.max(1, Math.round((0.35 + lum * 0.65) * (RAMP.length - 1)))]
    g.fillStyle = light
      ? `rgb(${Math.round(33 + 155 * lum)}, ${Math.round(27 - 24 * lum)}, 25)`
      : `rgb(${Math.min(255, r * 1.25)},${Math.min(255, gg * 1.25)},${Math.min(255, b * 1.25)})`
    g.fillText(ch, x * cw, y * cell)
  }
  return out
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}
