// Campo de glifos da 404: um "404" gigante em ASCII (a mesma rampa dos planetas) condensa da poeira,
// fica legível um instante e desmorona: cada glifo cai com gravidade e vira entulho na base do
// canvas (pilha por coluna que escorrega para os lados, como areia). O ponteiro varre o entulho e o
// clique explode. Sem dependências; o rAF dorme quando nada se move.

// dígitos próprios 5x7 ('#' = pixel aceso)
const DIGITS = {
  4: ['...##', '..###', '.##.#', '##..#', '#####', '....#', '....#'],
  0: ['.###.', '##.##', '#...#', '#...#', '#...#', '##.##', '.###.'],
}
const WORD = ['4', '0', '4']
const BASE_W = 5 * 3 + 2 * 2 // três dígitos + dois vãos
const BASE_H = 7
const DENSE = '#%@' // miolo dos traços
const EDGE = '+*' // borda dos traços
const RUBBLE = '.:-=' // entulho
const ENTER = 0.56 // s: condensa da poeira (mesma duração do DesignView)
const ENTER_SPREAD = 0.14 // s: atraso aleatório por glifo
const COLUMN_DELAY = 0.24 // s: atraso máximo por coluna ao soltar
const FLASH = 0.2 // s: glifo mexido fica em acento
const GRAVITY = 2400 // px/s²
const PILE = 0.18 // a pilha ocupa no máximo 18% da altura
const MAX_DT = 1 / 30

const rand = (a, b) => a + Math.random() * (b - a)
const pick = (s) => s[(Math.random() * s.length) | 0]
const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2)

// amostra a máscara base (19x7) numa grade de cols x rows
const lit = (c, r, cols, rows) => {
  if (c < 0 || r < 0 || c >= cols || r >= rows) return false
  const bx = Math.floor((c / cols) * BASE_W), by = Math.floor((r / rows) * BASE_H)
  const d = Math.floor(bx / 7), x = bx % 7
  return x < 5 && DIGITS[WORD[d]][by][x] === '#'
}

const mix = (a, b, u) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  if (!/^#[0-9a-f]{6}$/i.test(a) || !/^#[0-9a-f]{6}$/i.test(b)) return u < 0.5 ? a : b
  const x = p(a), y = p(b)
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * u)).join(',')})`
}

export function createGlyphField(canvas, { reduced = false } = {}) {
  const ctx = canvas.getContext('2d')
  let W = 0, H = 0, dpr = 1
  let fs = 9, cw = 5.4, ch = 10, cols = 1, maxRows = 1
  let glyphs = [] // { ch, x, y, sx, sy, tx, ty, vx, vy, rot, spin, state, t0, col, flash, fallAt }
  let stacks = [] // stacks[col] = glifos em repouso, de baixo para cima
  let raf = 0, last = 0, clock = 0
  let colors = { fg: '#ece7dc', muted: '#b6afa2', accent: '#ff5269' }
  let font = 'ui-monospace, monospace'
  let layout = null // último form(): { top }
  let narrow = false

  const readColors = () => {
    const cs = getComputedStyle(canvas)
    const v = (name, fallback) => cs.getPropertyValue(name).trim() || fallback
    colors = { fg: v('--fg', colors.fg), muted: v('--muted', colors.muted), accent: v('--accent', colors.accent) }
    font = v('--mono', font)
    if (!raf) draw()
  }

  const metrics = () => {
    narrow = W <= 600
    fs = narrow ? 7 : 9 // mesma regra de célula do DesignView
    ctx.font = `500 ${fs}px ${font}`
    cw = ctx.measureText('M').width || fs * 0.6
    ch = Math.round(fs * 1.1)
    cols = Math.max(1, Math.floor(W / cw))
    maxRows = Math.max(2, Math.floor(Math.min(H * PILE, 60) / ch)) // entulho mora sob os alvos, sem cobrir o prompt
  }

  const fresh = () => { stacks = Array.from({ length: cols }, () => []) }

  const resize = () => {
    dpr = Math.min(1.5, devicePixelRatio || 1)
    W = canvas.clientWidth; H = canvas.clientHeight
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
    const oldCols = cols
    metrics()
    if (layout && glyphs.some((g) => g.state === 'form')) { form(layout.top, { instant: true }); return }
    const resting = glyphs.filter((g) => g.state === 'rest').sort((a, b) => b.y - a.y)
    fresh()
    for (const g of resting) land(g, Math.min(cols - 1, Math.floor((g.col / oldCols) * cols)))
    for (const g of glyphs) if (g.state === 'fall') g.x = Math.min(g.x, W - cw)
    draw()
  }

  // repouso na coluna: escorrega para o vizinho enquanto o degrau for de 2+ linhas; pilha cheia = some
  const land = (g, col) => {
    for (let i = 0; i < cols; i++) {
      const h = stacks[col].length
      const l = col > 0 ? stacks[col - 1].length : Infinity
      const r = col < cols - 1 ? stacks[col + 1].length : Infinity
      if (Math.min(l, r) >= h - 1) break
      col = l === r ? col + (Math.random() < 0.5 ? -1 : 1) : l < r ? col - 1 : col + 1
    }
    const row = stacks[col].length
    g.vx = g.vy = g.spin = 0
    if (row >= maxRows) { g.state = 'fade'; g.t0 = clock; return }
    stacks[col].push(g)
    g.state = 'rest'; g.col = col
    g.x = col * cw; g.y = H - (row + 1) * ch
    g.rot = rand(-0.1, 0.1)
    g.ch = pick(RUBBLE)
  }

  // tira da pilha o glifo e tudo que estava em cima dele; todos voltam a cair
  const wake = (col, row) => {
    const freed = stacks[col].splice(row)
    for (const g of freed) { g.state = 'fall'; g.vx = 0; g.vy = 0; g.fallAt = clock; g.flash = clock }
    return freed
  }

  // monta o 404 a partir de `top` (px, dentro do canvas)
  function form(top, { instant = false } = {}) {
    layout = { top }
    metrics()
    const width = narrow ? W - 56 : Math.min(W * 0.72, 560)
    const gc = Math.max(BASE_W, Math.floor(width / cw))
    const gr = Math.max(BASE_H, Math.round(((gc * cw) * (BASE_H / BASE_W)) / ch))
    const left = Math.round((W - gc * cw) / 2)
    // sem movimento o 404 fica parado como marca d'água, centrado atrás do texto
    const y0 = reduced ? Math.round((H - gr * ch) / 2) : Math.max(0, Math.min(top, H - gr * ch - ch * 2))
    glyphs = []
    fresh()
    for (let r = 0; r < gr; r++) for (let c = 0; c < gc; c++) {
      if (!lit(c, r, gc, gr)) continue
      const edge = !lit(c - 1, r, gc, gr) || !lit(c + 1, r, gc, gr) || !lit(c, r - 1, gc, gr) || !lit(c, r + 1, gc, gr)
      const tx = left + c * cw, ty = y0 + r * ch
      glyphs.push({
        ch: pick(edge ? EDGE : DENSE), tx, ty, x: tx, y: ty,
        sx: tx + rand(-90, 90), sy: ty + rand(-70, 70), // poeira de onde condensa
        vx: 0, vy: 0, rot: 0, spin: 0, state: 'form', col: c, flash: -1,
        t0: instant || reduced ? -Infinity : clock + Math.random() * ENTER_SPREAD,
        fallAt: 0, row: r, rows: gr,
      })
    }
    wakeLoop()
  }

  // solta o 404: colunas começam a cair com atraso aleatório, de baixo para cima
  function release() {
    if (reduced) return
    const delay = new Map()
    for (const g of glyphs) {
      if (g.state !== 'form') continue
      if (!delay.has(g.col)) delay.set(g.col, Math.random() * COLUMN_DELAY)
      g.state = 'wait'
      g.x = g.tx; g.y = g.ty
      g.fallAt = clock + delay.get(g.col) + (1 - g.row / g.rows) * 0.12
      g.vx = 0; g.vy = 0; g.spin = rand(-1.5, 1.5)
    }
    wakeLoop()
  }

  // pula a animação: entulho já assentado (sem movimento, o 404 fica parado e legível)
  function settle() {
    if (reduced) { for (const g of glyphs) g.t0 = -Infinity; draw(); return }
    const pending = glyphs.filter((g) => g.state !== 'rest' && g.state !== 'fade').sort((a, b) => b.ty - a.ty)
    for (const g of pending) land(g, Math.min(cols - 1, Math.max(0, Math.floor((g.state === 'fall' ? g.x : g.tx) / cw))))
    glyphs = glyphs.filter((g) => g.state === 'rest')
    draw()
  }

  function clear() {
    glyphs = []; layout = null
    fresh()
    draw()
  }

  // varredura do ponteiro: px/py no canvas, dx/dy em px desde o último evento
  function brush(px, py, dx, dy, radius = 48) {
    if (reduced || !glyphs.length || Math.hypot(dx, dy) < 1.5) return
    let moved = false
    const c0 = Math.max(0, Math.floor((px - radius) / cw)), c1 = Math.min(cols - 1, Math.floor((px + radius) / cw))
    for (let c = c0; c <= c1; c++) {
      const s = stacks[c]
      for (let r = 0; r < s.length; r++) {
        if (Math.hypot(s[r].x + cw / 2 - px, s[r].y + ch / 2 - py) > radius) continue
        for (const f of wake(c, r)) {
          const k = 1 - Math.min(1, Math.hypot(f.x - px, f.y - py) / radius)
          f.vx = dx * 16 * k + rand(-30, 30)
          f.vy = -Math.min(560, Math.abs(dx) * 6 + Math.abs(dy) * 6 + 140) * (0.4 + k * 0.6)
          f.spin = rand(-4, 4)
        }
        moved = true
        break
      }
    }
    for (const g of glyphs) {
      if (g.state !== 'fall') continue
      const d = Math.hypot(g.x - px, g.y - py)
      if (d > radius) continue
      g.vx += dx * 8 * (1 - d / radius); g.vy += dy * 8 * (1 - d / radius)
      g.flash = clock; moved = true
    }
    if (moved) wakeLoop()
  }

  // clique: impulso radial (~900px/s no centro) num raio
  function blast(px, py, radius = 120) {
    if (reduced || !glyphs.length) return
    for (let c = 0; c < cols; c++) {
      const s = stacks[c]
      for (let r = 0; r < s.length; r++) {
        if (Math.hypot(s[r].x + cw / 2 - px, s[r].y + ch / 2 - py) > radius) continue
        wake(c, r)
        break
      }
    }
    for (const g of glyphs) {
      if (g.state === 'form' || g.state === 'wait') { if (Math.hypot(g.tx - px, g.ty - py) <= radius) { g.state = 'fall'; g.x = g.tx; g.y = g.ty } else continue }
      if (g.state !== 'fall') continue
      const ddx = g.x + cw / 2 - px, ddy = g.y + ch / 2 - py
      const d = Math.hypot(ddx, ddy)
      if (d > radius) continue
      const k = 1 - d / radius
      g.vx += (ddx / (d || 1)) * 900 * k + rand(-60, 60)
      g.vy += (ddy / (d || 1)) * 900 * k - rand(200, 420) * k
      g.spin = rand(-6, 6); g.flash = clock
    }
    wakeLoop()
  }

  function step(dt) {
    clock += dt
    let busy = false
    for (const g of glyphs) {
      if (g.state === 'form') { if (clock - g.t0 < ENTER) busy = true; continue }
      if (g.state === 'wait') { busy = true; if (clock < g.fallAt) continue; g.state = 'fall' }
      if (g.state === 'fade') { if (clock - g.t0 < 0.4) busy = true; continue }
      if (g.state !== 'fall') continue
      busy = true
      g.vy += GRAVITY * dt
      g.vx *= Math.pow(0.4, dt)
      g.x += g.vx * dt + rand(-0.5, 0.5); g.y += g.vy * dt // ±0.5px de deriva por frame
      g.rot += g.spin * dt
      if (g.x < 0) { g.x = 0; g.vx = Math.abs(g.vx) * 0.1 }
      if (g.x > W - cw) { g.x = W - cw; g.vx = -Math.abs(g.vx) * 0.1 }
      if (g.vy <= 0) continue
      const col = Math.min(cols - 1, Math.max(0, Math.floor((g.x + cw / 2) / cw)))
      if (g.y >= H - (stacks[col].length + 1) * ch) land(g, col)
    }
    if (glyphs.some((g) => g.state === 'fade' && clock - g.t0 >= 0.4)) glyphs = glyphs.filter((g) => g.state !== 'fade' || clock - g.t0 < 0.4)
    if (glyphs.some((g) => g.flash >= 0 && clock - g.flash < FLASH)) busy = true
    return busy
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    ctx.font = `500 ${fs}px ${font}`
    ctx.textBaseline = 'top'
    for (const g of glyphs) {
      let x = g.x, y = g.y, alpha = 1, color
      if (g.state === 'form') {
        const u = g.t0 === -Infinity ? 1 : Math.max(0, Math.min(1, (clock - g.t0) / ENTER))
        if (u <= 0) continue
        const e = ease(u)
        x = g.sx + (g.tx - g.sx) * e; y = g.sy + (g.ty - g.sy) * e
        alpha = reduced ? 0.14 : 0.9 * e
        color = reduced ? colors.muted : colors.fg
      } else if (g.state === 'wait') {
        x = g.tx; y = g.ty; alpha = 0.9; color = colors.fg
      } else if (g.state === 'rest') {
        alpha = 0.45; color = colors.muted
      } else if (g.state === 'fade') {
        alpha = 0.45 * Math.max(0, 1 - (clock - g.t0) / 0.4); color = colors.muted
      } else {
        // em queda: de --fg para --muted ao longo de ~0.6s
        const u = Math.min(1, (clock - g.fallAt) / 0.6)
        alpha = 0.9 - 0.45 * u; color = mix(colors.fg, colors.muted, u)
      }
      if (g.flash >= 0 && clock - g.flash < FLASH) { color = colors.accent; alpha = Math.max(alpha, 0.9) }
      ctx.globalAlpha = alpha
      ctx.fillStyle = color
      if (!g.rot || g.state === 'form' || g.state === 'wait') { ctx.fillText(g.ch, x, y); continue }
      ctx.save()
      ctx.translate(x + cw / 2, y + ch / 2)
      ctx.rotate(g.rot)
      ctx.fillText(g.ch, -cw / 2, -ch / 2)
      ctx.restore()
    }
    ctx.globalAlpha = 1
  }

  function frame(now) {
    const dt = Math.min(MAX_DT, (now - last) / 1000)
    last = now
    const busy = step(dt)
    draw()
    raf = busy ? requestAnimationFrame(frame) : 0
  }
  function wakeLoop() {
    if (raf) return
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  const mo = new MutationObserver(readColors)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  readColors()
  resize()

  return {
    form, release, settle, clear, brush, blast,
    get count() { return glyphs.length },
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); mo.disconnect() },
  }
}
