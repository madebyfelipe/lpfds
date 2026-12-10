import { useEffect, useRef, useState } from 'react'
import { NAME } from './data'
import { HAND_ALPHABET, HAND_DENSITY, HAND_GAP, HAND_HEIGHT, HAND_STEP } from './intro-hands-data'
import { readLanguage, useLanguage } from './language.jsx'
import './intro.css'

const RAMP = ' .:-=+*#%@'
const DUST = '.:+*'
const MONO = 'ui-monospace, Menlo, Consolas, monospace'
const LINES = [['FEL', 0], ['IPE', 0.9], ['SIL', 0.35], ['VA', 1.4]]
const FORM_END = 2.88
const REACH_START = 2.32
const SPARK_AT = 4.08
const QUOTE_AT = 4.24
const QUOTE_HOLD_AT = 4.97
const DISSOLVE_AT = 7.4
const ENTER_AT = 7.78
const BLAST_S = 2.2
const REDUCED_FADE_AT = 4.7
const REDUCED_END_AT = 5

const QUOTES = {
  pt: {
    lang: 'pt-BR',
    text: '“Eu vos digo: é preciso ter ainda caos dentro de si, para poder dar à luz uma estrela dançante. Eu vos digo: tendes ainda caos dentro de vós.”',
    attr: 'Friedrich Nietzsche, Assim falou Zaratustra, Prólogo, §5.',
    skip: 'PULAR',
    skipAria: 'Pular introdução',
  },
  en: {
    lang: 'en',
    text: '“I tell you: one must still have chaos within oneself to give birth to a dancing star. I tell you: you still have chaos within you.”',
    attr: 'Friedrich Nietzsche, Thus Spoke Zarathustra, Prologue, §5.',
    skip: 'SKIP',
    skipAria: 'Skip intro',
  },
}

const clamp01 = (n) => Math.max(0, Math.min(1, n))
const smooth = (n) => {
  const t = clamp01(n)
  return t * t * (3 - 2 * t)
}
const hash = (n) => ((Math.imul(n ^ (n >>> 16), 0x45d9f3b) >>> 0) % 8191) / 8191

// Supersample the baked relief so a small glyph still picks up narrow fingertips.
function makeHandGrid(cols, rows, compact, light) {
  const span = compact ? 770 : 1570
  const left = HAND_GAP[0] - span / 2
  const samples = [0.25, 0.75]
  const minimumLevel = compact ? 4 : 3
  const hands = [[], []]
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const edge = Math.min(x + 0.5, cols - x - 0.5) / cols
      const fade = smooth((edge - 0.02) / (compact ? 0.21 : 0.16))
      if (!fade) continue
      let coverage = 0
      let shade = 0
      for (const dy of samples) {
        const row = HAND_DENSITY[Math.floor((y + dy) / rows * HAND_HEIGHT / HAND_STEP)]
        for (const dx of samples) {
          const sourceX = Math.floor((left + (x + dx) / cols * span) / HAND_STEP)
          const value = HAND_ALPHABET.indexOf(row.charAt(sourceX) || ' ')
          if (value < 0) continue
          const alpha = (value >>> 3) / 7
          coverage += alpha
          shade += ((value & 7) / 7) * alpha
        }
      }
      if (coverage < 0.24) continue
      const tone = shade / coverage
      const i = x + y * cols
      const grain = hash(i * 283 + 13)
      const relief = (light ? 1 - tone : tone) + (grain - 0.5) * 0.27
      const hand = x + 0.5 < cols / 2 ? 0 : 1
      hands[hand].push({
        x, y, grain,
        level: minimumLevel + (RAMP.length - 1 - minimumLevel) * clamp01(relief),
        alpha: fade * Math.min(1, coverage / 2.75),
        delay: 0.11 + hash(i * 397 + 23) * 1.18,
        driftX: (hash(i * 487 + 11) - 0.5) * 0.26,
        driftY: (hash(i * 593 + 31) - 0.5) * 0.66,
      })
    }
  }
  return hands
}

function makeNameGrid(W, H, cw, ch) {
  const mask = document.createElement('canvas')
  mask.width = Math.ceil(W / cw)
  mask.height = Math.ceil(H / ch)
  const ctx = mask.getContext('2d', { willReadFrequently: true })
  const aspect = cw / ch
  ctx.font = '900 100px "Archivo Variable", sans-serif'
  const widths = LINES.map(([part, offset]) => ctx.measureText(part).width / 100 + offset)
  const em = Math.min(W / ch * 0.86 / Math.max(...widths), mask.height * 0.92 / (LINES.length * 0.8))
  const x = (mask.width * aspect - Math.max(...widths) * em) / 2
  const y = (mask.height - LINES.length * 0.8 * em) / 2
  ctx.scale(1 / aspect, 1)
  ctx.font = `900 ${em}px "Archivo Variable", sans-serif`
  ctx.textBaseline = 'top'
  LINES.forEach(([part, offset], i) => ctx.fillText(part, x + offset * em, y + (i * 0.8 - 0.1) * em))
  const pixels = ctx.getImageData(0, 0, mask.width, mask.height).data
  return Array.from({ length: mask.height }, (_, row) => {
    let text = ''
    for (let col = 0; col < mask.width; col++) {
      text += RAMP[Math.round(pixels[(row * mask.width + col) * 4 + 3] / 255 * (RAMP.length - 1))]
    }
    return text
  })
}

export default function Intro({ onDone, enterLabel, enterSiteLabel, light }) {
  const langCtx = useLanguage()
  const quote = (langCtx?.lang ?? readLanguage()) === 'pt' ? QUOTES.pt : QUOTES.en
  const quoteRef = useRef(quote)
  quoteRef.current = quote

  const [stage, setStage] = useState('idle')
  const [quoteStage, setQuoteStage] = useState('hidden')
  const [showSkip, setShowSkip] = useState(false)

  const root = useRef(null)
  const canvasRef = useRef(null)
  const artRef = useRef(null)
  const figure = useRef(null)
  const go = useRef(null)
  const quoteVisual = useRef(null)
  const attrVisual = useRef(null)
  const advance = useRef(null)
  const refresh = useRef(null)

  useEffect(() => {
    root.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let reduced = motion.matches
    let W, H, dpr, paper, ink, accent, red
    let art, hands, engravings, waveGrid, gapX, gapY, reachDistance, cellW, cellH, atlas, tile, handSize, handWeight
    let sparkHalo
    let nameSize, nameCell, nameRows
    let phase = 'idle', elapsed = 0, last = null, raf = 0, active = true
    let blast = [], quoteDust = [], pointer = null
    let quotePhase = 'hidden', skipShown = false

    const setQuote = (next) => {
      if (next === quotePhase) return
      quotePhase = next
      setQuoteStage(next)
    }

    function resize() {
      const pastWidth = W
      const pastHeight = H
      W = canvas.clientWidth
      H = canvas.clientHeight
      if (!W || !H) return
      if (phase === 'blast' && pastWidth && pastHeight) {
        for (const spark of blast) {
          spark.x *= W / pastWidth
          spark.y *= H / pastHeight
          spark.vx *= W / pastWidth
          spark.vy *= H / pastHeight
        }
      }
      quoteDust = []
      const compact = W <= 640
      dpr = Math.min(compact ? 2 : 2.5, devicePixelRatio || 1)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
      const style = getComputedStyle(canvas)
      paper = style.getPropertyValue('--bg').trim()
      ink = style.getPropertyValue('--fg').trim()
      accent = style.getPropertyValue('--accent').trim()
      red = style.getPropertyValue('--intro-pulse').trim() || accent
      if (phase === 'idle') {
        nameSize = Math.max(7, Math.round(Math.min(W, H * 1.2) / 105))
        ctx.font = `${nameSize}px ${MONO}`
        nameCell = ctx.measureText('M').width
        nameRows = makeNameGrid(W, H, nameCell, nameSize)
      }
      art = artRef.current.getBoundingClientRect()
      handSize = Math.max(4.5, art.width / (compact ? 82 : 150))
      handWeight = compact ? 600 : 500
      ctx.font = `${handWeight} ${handSize}px ${MONO}`
      const cols = Math.max(1, Math.floor(art.width / ctx.measureText('M').width))
      const rows = Math.max(1, Math.floor(art.height / (handSize * (compact ? 0.78 : 0.90))))
      cellW = art.width / cols
      cellH = art.height / rows
      gapX = art.left + art.width / 2
      gapY = art.top + art.height * HAND_GAP[1] / HAND_HEIGHT
      reachDistance = Math.min(48, art.width * 0.038)
      hands = makeHandGrid(cols, rows, compact, light)
      engravings = hands.map((cells, hand) => makeEngraving(cells, hand, cols))
      const haloRadius = Math.max(42, art.width * 0.078)
      sparkHalo = ctx.createRadialGradient(gapX, gapY, 0, gapX, gapY, haloRadius)
      sparkHalo.addColorStop(0, red)
      sparkHalo.addColorStop(0.24, `${red}9e`)
      sparkHalo.addColorStop(1, `${red}00`)
      waveGrid = []
      for (let y = 1; y < rows; y += 3) {
        for (let x = 1; x < cols; x += 2) {
          const seed = hash((x + y * cols) * 733 + 19)
          if (seed > 0.52) continue
          const px = art.left + (x + hash(x * 31 + y * 71)) * cellW
          const py = art.top + (y + hash(y * 47 + x * 59)) * cellH
          const edge = Math.min(x / cols, 1 - x / cols, y / rows, 1 - y / rows)
          waveGrid.push([px, py, Math.hypot(px - gapX, py - gapY), seed, smooth(edge / 0.14)])
        }
      }

      // Rasterize each glyph once per theme/size. Animation only moves or blends tiles.
      tile = Math.ceil((handSize + 3) * dpr)
      atlas = document.createElement('canvas')
      atlas.width = tile * RAMP.length
      atlas.height = tile * 3
      const stamps = atlas.getContext('2d')
      stamps.font = `${handWeight} ${handSize * dpr}px ${MONO}`
      stamps.textAlign = 'center'
      stamps.textBaseline = 'middle'
      const colors = [ink, red, accent]
      colors.forEach((color, row) => {
        stamps.fillStyle = color
        for (let i = 1; i < RAMP.length; i++) {
          stamps.fillText(RAMP[i], (i + 0.5) * tile, (row + 0.5) * tile)
        }
      })
      paint()
    }

    // Cache completed glyphs in arrival groups, plus the two densities and the red pulse.
    function makeEngraving(cells, hand, cols) {
      const offset = hand === 0 ? 0 : Math.floor(cols / 2)
      const width = Math.ceil((Math.ceil(cols / 2) + 1) * cellW * dpr)
      const height = Math.ceil(art.height * dpr)
      const makeLayer = (color, density, group) => {
        const layer = document.createElement('canvas')
        layer.width = width
        layer.height = height
        const g = layer.getContext('2d')
        g.scale(dpr, dpr)
        g.font = `${handWeight} ${handSize}px ${MONO}`
        g.textBaseline = 'middle'
        g.textAlign = 'center'
        g.fillStyle = color
        for (const cell of cells) {
          if (group !== undefined && Math.floor((cell.delay - 0.11) / 0.4) !== group) continue
          const level = Math.min(RAMP.length - 1, Math.round(cell.level + density))
          g.globalAlpha = cell.alpha
          g.fillText(RAMP[level], (cell.x - offset + 0.5) * cellW, (cell.y + 0.5) * cellH)
        }
        return layer
      }
      return {
        x: art.left + offset * cellW,
        groups: [0, 1, 2].map((i) => makeLayer(ink, 0, i)),
        neutral: makeLayer(ink, 0),
        dense: makeLayer(ink, 0.55),
        pulse: makeLayer(red, 0.45),
      }
    }

    function glyph(level, x, y, color, alpha, scale = 1) {
      if (alpha <= 0.01) return
      const size = tile / dpr * scale
      ctx.globalAlpha = alpha
      ctx.drawImage(atlas, level * tile, color * tile, tile, tile, x - size / 2, y - size / 2, size, size)
    }

    function drawName() {
      ctx.fillStyle = ink
      ctx.font = `${nameSize}px ${MONO}`
      ctx.textAlign = 'left'
      ctx.textBaseline = 'top'
      const repel = 92
      nameRows.forEach((row, y) => {
        if (!pointer || reduced || Math.abs(y * nameSize - pointer.y) >= repel) {
          ctx.fillText(row, 0, y * nameSize)
          return
        }
        let line = ''
        for (let x = 0; x < row.length; x++) {
          const dx = x * nameCell + nameCell / 2 - pointer.x
          const dy = y * nameSize + nameSize / 2 - pointer.y
          if (row[x] === ' ' || Math.abs(dx) >= repel || Math.hypot(dx, dy) >= repel) {
            line += row[x]
            continue
          }
          const distance = Math.hypot(dx, dy) || 1
          const push = (1 - distance / repel) ** 2 * 38 / distance
          ctx.fillText(row[x], x * nameCell + dx * push, y * nameSize + dy * push)
          line += ' '
        }
        ctx.fillText(line, 0, y * nameSize)
      })
    }

    function drawHands(t) {
      const reach = 1 - smooth((t - REACH_START) / (SPARK_AT - REACH_START - 0.03))
      const later = t - SPARK_AT
      const resonance = smooth(later / 0.13) * (1 - smooth((later - 0.35) / 1.27))
      const breath = (1 + Math.sin(t * 1.8)) * 0.5
      const dissolve = smooth((t - DISSOLVE_AT) / (ENTER_AT - DISSOLVE_AT))
      ctx.save()
      function drawLayer(layer, x, alpha) {
        ctx.globalAlpha = alpha * (1 - dissolve)
        ctx.drawImage(layer, x, art.top, layer.width / dpr, layer.height / dpr)
      }
      engravings.forEach((hand, h) => {
        const direction = h === 0 ? -1 : 1
        const shift = direction * reachDistance * reach
        const x = hand.x + shift
        if (t < FORM_END) {
          hand.groups.forEach((layer, i) => drawLayer(layer, x, smooth((t - 0.57 - i * 0.26) / 0.98)))
          const cells = hands[h]
          for (let i = 0; i < cells.length; i += 4) {
            const cell = cells[i]
            const form = smooth((t - cell.delay) / 1.53)
            const drift = 1 - form
            const px = art.left + (cell.x + 0.5) * cellW + shift + cell.driftX * art.width * drift
            const py = art.top + (cell.y + 0.5) * cellH + cell.driftY * art.height * drift
            const alpha = (0.14 + 0.68 * Math.sin(Math.PI * form)) * drift * smooth((t + 0.3) / 0.7)
            glyph(1 + Math.floor(cell.grain * 6), px, py, 0, alpha)
          }
        } else {
          const glow = resonance * 0.85
          drawLayer(hand.neutral, x, (1 - 0.13 * breath) * (1 - glow))
          drawLayer(hand.dense, x, 0.30 * breath * (1 - glow))
          if (glow > 0.01) drawLayer(hand.pulse, x, glow)
        }
      })

      if (later >= 0 && later < 1.55) {
        const wave = later * art.height * 0.79
        const waveWidth = Math.max(14, art.width * 0.043)
        const waveFade = 1 - smooth((later - 0.70) / 0.85)
        for (const [x, y, distance, seed, edge] of waveGrid) {
          const crest = smooth(1 - Math.abs(distance - wave) / waveWidth)
          const wake = smooth(1 - Math.abs(distance - wave * 0.47) / (waveWidth * 0.60))
          const alpha = Math.max(crest, wake * 0.68) * edge * waveFade
          glyph(2 + Math.floor(seed * 13), x, y, 1, alpha, 1.35 + seed)
        }
        const core = 1 - smooth((later - 0.76) / 0.72)
        ctx.globalAlpha = core * (light ? 0.28 : 0.49)
        ctx.fillStyle = sparkHalo
        ctx.fillRect(art.left, art.top, art.width, art.height)
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = red
        const size = Math.max(34, handSize * 5.2) * (1 + 0.60 * Math.exp(-later * 5))
        ctx.font = `700 ${size}px ${MONO}`
        ctx.globalAlpha = core
        ctx.fillText('+', gapX, gapY)
        ctx.font = `700 ${size * 0.72}px ${MONO}`
        ctx.fillText('x', gapX, gapY)
      }
      ctx.restore()
    }

    function updateQuote(t) {
      const { text, attr } = quoteRef.current
      for (const [node, value, start, duration] of [
        [quoteVisual.current, text, QUOTE_AT, 0.63],
        [attrVisual.current, attr, QUOTE_AT + 0.23, 0.50],
      ]) {
        if (!node) continue
        const progress = clamp01((t - start) / duration)
        const length = Math.floor(progress * value.length)
        const tail = progress > 0 && progress < 1 ? DUST[Math.floor(t * 23) % DUST.length] : ''
        const content = value.slice(0, length) + tail
        if (node.textContent !== content) node.textContent = content
      }
    }

    function drawDust(t) {
      if (!quoteDust.length) {
        const rect = figure.current.getBoundingClientRect()
        const count = W <= 640 ? 66 : 135
        quoteDust = Array.from({ length: count }, (_, i) => [
          rect.left + hash(i * 79 + 7) * rect.width,
          rect.top + hash(i * 131 + 3) * rect.height,
          hash(i * 263 + 11),
        ])
      }
      const p = clamp01((t - DISSOLVE_AT) / (ENTER_AT - DISSOLVE_AT))
      quoteDust.forEach(([x, y, seed], i) => {
        glyph(1 + (i % 4), x + (seed - 0.5) * 110 * p, y - (12 + seed * 50) * p, i % 5 ? 0 : 2, Math.sin(p * Math.PI) * 0.78)
      })
    }

    function startBlast(ex = gapX, ey = gapY) {
      if (phase !== 'seq') return
      phase = 'blast'
      setStage('blast')
      setQuote('hidden')
      window.dispatchEvent(new Event('intro-enter'))
      if (reduced) {
        finish()
        return
      }

      const diag = Math.hypot(W, H)
      const reach = 1 - smooth((elapsed - REACH_START) / (SPARK_AT - REACH_START - 0.03))
      const max = W <= 640 ? 900 : 2400
      const step = Math.max(1, Math.ceil((hands[0].length + hands[1].length) / max))
      blast = hands.flatMap((cells, h) => cells.filter((cell, i) => cell.alpha > 0.2 && i % step === 0).map((cell) => {
        const x = art.left + (cell.x + 0.5) * cellW + (h === 0 ? -1 : 1) * reachDistance * reach
        const y = art.top + (cell.y + 0.5) * cellH
        const distance = Math.hypot(x - ex, y - ey)
        const angle = Math.atan2(y - ey, x - ex) + (cell.grain - 0.5) * 0.5
        const speed = (0.12 + 0.5 * (1 - distance / diag) ** 2 + cell.grain * 0.18) * diag
        return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, char: RAMP[Math.round(cell.level)], size: Math.floor(cell.grain * 4) }
      }))
      elapsed = 0
      last = null
      schedule()
    }

    function drawBlast(t) {
      const p = t / BLAST_S
      const paperAlpha = Math.max(0, 1 - t / 0.7)
      if (paperAlpha > 0) {
        ctx.globalAlpha = paperAlpha
        ctx.fillStyle = paper
        ctx.fillRect(0, 0, W, H)
      }
      const travel = (1 - Math.exp(-1.6 * t)) / 1.6
      ctx.globalAlpha = (0.25 + 0.75 * Math.exp(-6 * p)) * Math.min(1, (1 - p) / 0.35)
      ctx.fillStyle = accent
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (let i = 0; i < 4; i++) {
        ctx.font = `${Math.round(handSize * (0.8 + i * p * 0.32))}px ${MONO}`
        for (const spark of blast) {
          if (spark.size === i) ctx.fillText(spark.char, spark.x + spark.vx * travel, spark.y + spark.vy * travel)
        }
      }
    }

    function paint() {
      if (!atlas || !active) return
      ctx.globalAlpha = 1
      ctx.clearRect(0, 0, W, H)
      if (phase === 'idle') {
        drawName()
      } else if (phase === 'seq') {
        drawHands(reduced ? SPARK_AT - 0.01 : elapsed)
        if (!reduced && elapsed >= DISSOLVE_AT) drawDust(elapsed)
      } else {
        drawBlast(elapsed)
      }
      ctx.globalAlpha = 1
    }

    function schedule() {
      if (active && !raf && !document.hidden && phase !== 'idle') raf = requestAnimationFrame(frame)
    }

    function finish() {
      active = false
      cancelAnimationFrame(raf)
      onDone()
    }

    function frame(now) {
      raf = 0
      if (last !== null) elapsed += (now - last) / 1000
      last = now
      if (phase === 'seq') {
        if (!skipShown && elapsed >= 0.6) {
          skipShown = true
          setShowSkip(true)
        }
        if (elapsed >= (reduced ? REDUCED_END_AT : ENTER_AT)) return startBlast()
        if (elapsed >= (reduced ? REDUCED_FADE_AT : DISSOLVE_AT)) {
          setQuote('dissolve')
        } else if (reduced || elapsed >= QUOTE_HOLD_AT) {
          setQuote('hold')
        } else if (elapsed >= QUOTE_AT) {
          setQuote('decode')
          updateQuote(elapsed)
        }
      } else if (elapsed >= BLAST_S) {
        finish()
        return
      }
      if (!reduced || phase === 'blast') paint()
      schedule()
    }

    advance.current = (x, y) => {
      if (!active) return
      if (phase === 'seq') {
        startBlast(x, y)
      } else if (phase === 'idle') {
        phase = 'seq'
        setStage('seq')
        if (reduced) setQuote('hold')
        paint()
        schedule()
      }
    }
    refresh.current = resize

    const onVisibility = () => {
      cancelAnimationFrame(raf)
      raf = 0
      last = null
      schedule()
    }
    const onMotion = () => {
      reduced = motion.matches
      if (phase === 'seq') {
        elapsed = 0
        last = null
        setQuote(reduced ? 'hold' : 'hidden')
      }
      if (phase === 'blast' && reduced) finish()
      paint()
    }
    const onMove = (e) => {
      if (phase !== 'idle' || !go.current || e.pointerType === 'touch') return
      pointer = { x: e.clientX, y: e.clientY }
      const halfW = go.current.offsetWidth / 2 + 4
      const halfH = go.current.offsetHeight / 2 + 4
      const x = Math.max(halfW, Math.min(pointer.x, W - halfW))
      const y = Math.max(halfH, Math.min(pointer.y, H - halfH))
      go.current.classList.add('name-intro__go--following')
      go.current.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`
      paint()
    }
    const onLeave = () => {
      pointer = null
      if (phase !== 'idle' || !go.current) return
      go.current.classList.remove('name-intro__go--following')
      go.current.style.removeProperty('transform')
      paint()
    }
    const onSkipKey = (e) => {
      if (phase !== 'seq' || e.repeat || !['Escape', 'Enter', ' '].includes(e.key)) return
      if (e.target instanceof HTMLButtonElement && e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      startBlast()
    }

    resize()
    document.fonts.load('900 100px "Archivo Variable"').then(() => {
      if (active && phase === 'idle') resize()
    }, () => {})
    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('keydown', onSkipKey, true)
    document.addEventListener('pointerleave', onLeave)
    document.addEventListener('visibilitychange', onVisibility)
    motion.addEventListener('change', onMotion)
    return () => {
      active = false
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('keydown', onSkipKey, true)
      document.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVisibility)
      motion.removeEventListener('change', onMotion)
    }
  }, [onDone])

  useEffect(() => {
    refresh.current?.()
  }, [light, quote])

  const onClick = (e) => {
    advance.current?.(e.detail ? e.clientX : undefined, e.detail ? e.clientY : undefined)
  }
  const onKeyDown = (e) => {
    if (stage !== 'idle' || e.repeat || !['Enter', ' '].includes(e.key)) return
    e.preventDefault()
    advance.current?.()
  }
  const quoteHidden = quoteStage === 'hidden'
  const quoteClass = `name-intro__quote name-intro__quote--${quoteStage}`

  return (
    <div
      ref={root}
      className={`name-intro${stage === 'seq' ? ' name-intro--seq' : ''}${stage === 'blast' ? ' name-intro--entering' : ''}`}
      style={{ '--intro-pulse': light ? '#d80f2a' : '#ff2a4f' }}
      role={stage === 'idle' ? 'button' : 'region'}
      tabIndex={stage === 'blast' ? -1 : 0}
      aria-label={stage === 'idle' ? `${NAME}. ${enterSiteLabel}` : `${NAME}. ${quote.skipAria}`}
      onClick={onClick}
      onKeyDown={onKeyDown}
    >
      <canvas ref={canvasRef} className="name-intro__canvas" aria-hidden="true" />
      {stage === 'idle' && <span ref={go} className="name-intro__go">[ {enterLabel} ]</span>}

      <div className="name-intro__stage">
        <div ref={artRef} className="name-intro__art" />
        <figure ref={figure} className={quoteClass} aria-live="polite" aria-atomic="true" lang={quote.lang}>
          <blockquote className="name-intro__blockquote">
            <span className="name-intro__quote-final" aria-hidden={quoteHidden}>{quote.text}</span>
            <span ref={quoteVisual} className="name-intro__quote-visual" aria-hidden="true" />
          </blockquote>
          <figcaption className="name-intro__attr">
            <span className="name-intro__quote-final" aria-hidden={quoteHidden}>{quote.attr}</span>
            <span ref={attrVisual} className="name-intro__quote-visual" aria-hidden="true" />
          </figcaption>
        </figure>
      </div>

      {stage === 'seq' && (
        <button
          type="button"
          className={`name-intro__skip${showSkip ? ' name-intro__skip--visible' : ''}`}
          aria-label={quote.skipAria}
          aria-hidden={!showSkip}
          tabIndex={showSkip ? 0 : -1}
          onClick={(e) => {
            e.stopPropagation()
            onClick(e)
          }}
        >
          [ {quote.skip} ]
        </button>
      )}
    </div>
  )
}
