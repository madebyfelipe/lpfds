import { useEffect, useRef, useState } from 'react'
import { NAME } from './data'
import { readLanguage, useLanguage } from './language.jsx'
import './intro.css'

const RAMP = ' .:-=+*#%@'
const DENSE = '@#%&$8*+=WM0B'
const NOISE = '@#%&$8*+=WM0B.:-~'
const GLYPHS = '@#%&$*+=/<>[]01'
const COL_GLYPHS = '01.:-=+*#%@/|<>'
const STAR = '.:-~\'`'
const RESOLVE = [0.35, 2.95]
const BLAST_S = 2.2
const FADE_S = 0.7
const REPEL = 110
const MAX_SPARKS_DESKTOP = 2400
const MAX_SPARKS_MOBILE = 900
// Escada de linhas, como no original (deslocamento em em por linha).
const LINES = [['FEL', 0], ['IPE', 0.9], ['SIL', 0.35], ['VA', 1.4]]
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'

// Marcos da sequência estilo Watch Dogs / ctOS (segundos após o primeiro clique/Enter).
const T_INVADE_END = 0.70
const T_HUD_START = 0.50
const T_HUD_END = 1.80
const T_SKIP_SHOW = 0.60
const T_QUOTE_START = 1.80
const T_QUOTE_DECODE_END = 2.50
const T_ATTR_DECODE_START = 2.25
const T_ATTR_DECODE_END = 2.60
const T_QUOTE_HOLD_END = 4.60
const T_DISSOLVE_END = 4.98

// Marcos no modo de movimento reduzido (sem glitch/varredura; saída em até ~3 s).
const T_REDUCED_FADE_OUT = 2.35
const T_REDUCED_END = 2.65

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

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v)
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t))
const hash = (n) => {
  let x = (n | 0) ^ 0x9e3779b9
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

export default function Intro({ onDone, enterLabel, enterSiteLabel, light }) {
  const langCtx = useLanguage()
  const lang = langCtx?.lang ?? readLanguage()
  const quote = lang === 'pt' ? QUOTES.pt : QUOTES.en
  const quoteRef = useRef(quote)
  quoteRef.current = quote

  const [stage, setStage] = useState('idle') // 'idle' | 'seq' | 'blast'
  const [quoteLive, setQuoteLive] = useState(false)
  const [quoteVisible, setQuoteVisible] = useState(false)
  const [dissolving, setDissolving] = useState(false)
  const [showSkip, setShowSkip] = useState(false)
  const [reducedMode, setReducedMode] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  )

  const rootRef = useRef(null)
  const cv = useRef(null)
  const go = useRef(null)
  const quoteBoxRef = useRef(null)
  const qDoneRef = useRef(null)
  const qScrambleRef = useRef(null)
  const aDoneRef = useRef(null)
  const aScrambleRef = useRef(null)
  const enter = useRef(() => {})
  const skipRef = useRef(() => {})
  const stageRef = useRef('idle')
  stageRef.current = stage

  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const canvas = cv.current
    const ctx = canvas.getContext('2d')
    const style = getComputedStyle(canvas)
    const paper = style.getPropertyValue('--bg').trim() || (light ? '#f5f2ed' : '#000')
    const ink = style.getPropertyValue('--fg').trim() || (light ? '#211b1b' : '#ece7dc')
    const muted = style.getPropertyValue('--muted').trim() || (light ? '#564b49' : '#b6afa2')
    const accent = style.getPropertyValue('--accent').trim() || (light ? '#bc0319' : '#ff5269')
    const glitchRed = light ? '#d80f2a' : '#ff2a4f'
    const glitchCyan = light ? '#009eb3' : '#1ef2ff'
    const spark = light ? accent : ink
    const reduced = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    setReducedMode(reduced)

    let W = 0, H = 0, dpr = 1, cw = 8, ch = 12, cols = 0, rows = 0
    let grid = [], bg = [], when = new Float32Array(0), seed = new Float32Array(0)
    let nameBox = { x: 0, y: 0, w: 0, h: 0 }
    let raf = 0, t0 = 0, alive = true, ptr = null
    let band = { next: 3.75, until: 0 }
    let seq = null // { at, reduced, glitchTick, strips, colsData, targets, dust, quoteActivated, skipShown, dissolvingStarted }
    let blast = null // { at, sparks }
    let bufs = null // { main, red, cyan }

    const buildNameBuffers = () => {
      const make = (color) => {
        const c = document.createElement('canvas')
        c.width = Math.max(1, Math.round(W * dpr))
        c.height = Math.max(1, Math.round(H * dpr))
        const g = c.getContext('2d')
        g.setTransform(dpr, 0, 0, dpr, 0, 0)
        g.fillStyle = color
        g.font = `${ch}px ${MONO}`
        g.textBaseline = 'top'
        for (let y = 0; y < rows; y++) {
          if (grid[y] && grid[y].trim()) g.fillText(grid[y], 0, y * ch)
        }
        return c
      }
      bufs = { main: make(ink), red: make(glitchRed), cyan: make(glitchCyan) }
    }

    const getPrimaryBox = () => {
      const mobile = W <= 640
      const edge = mobile ? 14 : 24
      const pad = mobile ? 14 : 24
      const x = Math.max(edge + 8, nameBox.x - pad)
      const y = Math.max(edge + 26, nameBox.y - pad)
      const w = Math.min(W - (edge + 8) * 2, nameBox.w + pad * 2)
      const h = Math.min(H - (edge + 48) * 2, nameBox.h + pad * 2)
      return { edge, x, y, w, h }
    }

    const buildTargets = () => {
      const mobile = W <= 640
      const margin = mobile ? 26 : 44
      const boxS = mobile ? 30 : 44
      const p = getPrimaryBox()
      const bx0 = p.x, by0 = p.y, bx1 = p.x + p.w, by1 = p.y + p.h
      const clampX = (x) => Math.max(margin + boxS / 2, Math.min(W - margin - boxS / 2, x))
      const clampY = (y) => Math.max(margin + boxS / 2, Math.min(H - margin - 64 - boxS / 2, y))
      if (mobile) {
        return [
          { x: clampX(W * 0.22), y: clampY(Math.max(margin + 26, by0 * 0.48)), s: boxS, label: 'TRACE', at: 0.60, ax: bx0, ay: by0 },
          { x: clampX(W * 0.78), y: clampY(Math.min(H - 110, by1 + (H - by1) * 0.42)), s: boxS, label: 'DECRYPTING', at: 0.80, ax: bx1, ay: by1 },
        ]
      }
      return [
        { x: clampX(Math.min(W * 0.14, bx0 - 52)), y: clampY(H * 0.22), s: boxS, label: 'TRACE', at: 0.60, ax: bx0, ay: by0 },
        { x: clampX(Math.max(W * 0.86, bx1 + 52)), y: clampY(H * 0.28), s: boxS, label: 'SCANNING', at: 0.74, ax: bx1, ay: by0 },
        { x: clampX(Math.min(W * 0.16, bx0 - 44)), y: clampY(H * 0.76), s: boxS, label: 'DECRYPTING', at: 0.88, ax: bx0, ay: by1 },
      ]
    }

    const buildColumns = () => {
      const mobile = W <= 640
      const count = mobile ? 9 : 18
      return Array.from({ length: count }, (_, i) => ({
        x: ((i + 0.5) / count) * W + (hash(i * 19 + 3) - 0.5) * (W / count) * 0.65,
        y: hash(i * 31 + 7) * H,
        speed: (mobile ? 110 : 150) + hash(i * 47 + 11) * 180,
        len: 6 + Math.floor(hash(i * 59 + 13) * 6),
        seed: i * 97 + 17,
      }))
    }

    const build = () => {
      W = innerWidth
      H = innerHeight
      dpr = W <= 640 ? Math.min(1.5, window.devicePixelRatio || 1) : Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ch = Math.max(7, Math.round(Math.min(W, H * 1.2) / 105))
      ctx.font = `${ch}px ${MONO}`
      cw = ctx.measureText('M').width
      cols = Math.ceil(W / cw)
      rows = Math.ceil(H / ch)
      // máscara do nome na resolução da grade
      const m = document.createElement('canvas')
      m.width = cols
      m.height = rows
      const g = m.getContext('2d', { willReadFrequently: true })
      if ('fontStretch' in g) g.fontStretch = 'expanded'
      g.font = `900 100px "Archivo Variable", sans-serif`
      const aspect = cw / ch // célula não é quadrada: a máscara é desenhada esticada
      const widths = LINES.map(([t, o]) => g.measureText(t).width / 100 + o)
      const em = Math.min((cols * aspect * 0.86) / Math.max(...widths), (rows * 0.94) / (LINES.length * 0.8))
      const totalW = Math.max(...widths) * em
      const x0 = (cols * aspect - totalW) / 2
      const y0 = (rows - LINES.length * 0.8 * em) / 2
      g.save()
      g.scale(1 / aspect, 1)
      g.font = `900 ${em}px "Archivo Variable", sans-serif`
      g.fillStyle = '#fff'
      g.textBaseline = 'top'
      LINES.forEach(([t, o], i) => g.fillText(t, x0 + o * em, y0 + i * 0.8 * em - em * 0.1))
      g.restore()
      const px = g.getImageData(0, 0, cols, rows).data
      grid = []
      bg = []
      when = new Float32Array(cols * rows)
      seed = new Float32Array(cols * rows)
      let minX = cols, maxX = 0, minY = rows, maxY = 0
      const waves = Array.from({ length: 4 }, () => [
        Math.random() * 0.12 + 0.03,
        Math.random() * 0.12 + 0.03,
        Math.random() * 6.28,
        Math.random() * 6.28,
      ])
      for (let y = 0; y < rows; y++) {
        let line = '', back = ''
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x
          const v = Math.round((px[i * 4 + 3] / 255) * (RAMP.length - 1))
          const chOut = v === RAMP.length - 1
            ? DENSE[((Math.imul(x + 1, 73856093) ^ Math.imul(y + 1, 19349663)) >>> 0) % DENSE.length]
            : RAMP[v]
          if (chOut !== ' ') {
            if (x < minX) minX = x
            if (x > maxX) maxX = x
            if (y < minY) minY = y
            if (y > maxY) maxY = y
          }
          line += chOut
          back += Math.random() < 0.045 ? STAR[Math.floor(Math.random() * STAR.length)] : ' '
          let n = 0
          for (const [a, b, c, d] of waves) n += Math.sin(x * a * 0.5 + c) * Math.cos(y * b + d)
          const k = (n / waves.length + 1) / 2
          when[i] = RESOLVE[0] + (RESOLVE[1] - RESOLVE[0]) * Math.min(1, Math.max(0, k * 0.8 + Math.random() * 0.2))
          seed[i] = Math.random()
        }
        grid.push(line)
        bg.push(back)
      }
      if (maxX >= minX && maxY >= minY) {
        nameBox = {
          x: minX * cw,
          y: minY * ch,
          w: (maxX - minX + 1) * cw,
          h: (maxY - minY + 1) * ch,
        }
      } else {
        nameBox = { x: W * 0.15, y: H * 0.2, w: W * 0.7, h: H * 0.6 }
      }
      if (seq && !seq.reduced) {
        buildNameBuffers()
        seq.targets = buildTargets()
        seq.colsData = buildColumns()
      }
    }

    const cell = (i, y, x, t) => {
      const final = grid[y][x] === ' ' ? bg[y][x] : grid[y][x]
      if (reduced || t >= when[i]) return final
      const k = Math.floor(t * 16 + seed[i] * 16)
      const h = ((i * 2654435761 + k * 977) >>> 0) % 1000
      return h < 550 ? NOISE[(h * 7) % NOISE.length] : ' '
    }

    // HUD e interferência são compostos só de caracteres. O canvas só preenche a cor de fundo.
    const glyphLine = (x, y, x2, y2, glyph = '-', size = 10) => {
      const dx = x2 - x, dy = y2 - y
      const step = Math.abs(dx) >= Math.abs(dy) ? size * 0.62 : size * 0.88
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / step))
      ctx.save()
      ctx.font = `${size}px ${MONO}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      if (Math.abs(dy) < 0.1 && n > 1) {
        ctx.fillText(glyph.repeat(n), (x + x2) / 2, y)
      } else {
        for (let i = 0; i <= n; i++) ctx.fillText(glyph, x + dx * i / n, y + dy * i / n)
      }
      ctx.restore()
    }

    const drawScanlines = (alpha) => {
      ctx.save()
      ctx.globalAlpha *= alpha
      ctx.fillStyle = ink
      for (let y = 8; y < H; y += 14) glyphLine(0, y, W, y, '.', 9)
      ctx.restore()
    }

    const drawBrackets = (x, y, w, h, len, color, lw = 2) => {
      ctx.save()
      ctx.fillStyle = color
      const size = lw > 1 ? 12 : 10
      for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x+w, y, -1, 1], [x, y+h, 1, -1], [x+w, y+h, -1, -1]]) {
        glyphLine(cx + dx * 6, cy, cx + dx * len, cy, '-', size)
        glyphLine(cx, cy + dy * 6, cx, cy + dy * len, '|', size)
        glyphLine(cx, cy, cx, cy, '+', size)
      }
      ctx.restore()
    }

    const drawInvasionName = (r, nameAlpha, intensity) => {
      if (!bufs || nameAlpha <= 0.01) return
      const mobile = W <= 640
      const tick = Math.floor(r * 28)
      if (tick !== seq.glitchTick) {
        seq.glitchTick = tick
        const count = mobile ? 7 : 12
        seq.strips = Array.from({ length: count }, (_, idx) => {
          const h1 = hash(tick * 131 + idx * 17)
          const h2 = hash(tick * 257 + idx * 31)
          const h3 = hash(tick * 389 + idx * 53)
          return {
            y: Math.floor(h1 * H),
            h: Math.max(4, Math.floor((mobile ? 6 : 8) + h2 * (mobile ? 28 : 44))),
            dx: (h3 - 0.5) * 2 * (mobile ? 34 : 74) * intensity,
          }
        })
      }

      const shakeAmp = (mobile ? 4.5 : 8) * intensity
      const shakeX = (hash(tick * 71 + 1) - 0.5) * 2 * shakeAmp
      const shakeY = (hash(tick * 97 + 2) - 0.5) * 2 * shakeAmp * 0.65
      const rgbX = ((mobile ? 4.5 : 8) + hash(tick * 43 + 5) * (mobile ? 8 : 16)) * intensity
      const rgbY = (hash(tick * 61 + 9) - 0.5) * 4 * intensity

      ctx.save()
      ctx.translate(shakeX, shakeY)

      // Separação RGB (vermelho/ciano)
      ctx.globalCompositeOperation = light ? 'multiply' : 'screen'
      ctx.globalAlpha = nameAlpha * Math.min(0.88, 0.35 + 0.55 * intensity)
      ctx.drawImage(bufs.red, -rgbX, -rgbY, W, H)
      ctx.drawImage(bufs.cyan, rgbX, rgbY, W, H)
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = nameAlpha
      ctx.drawImage(bufs.main, 0, 0, W, H)

      // Faixas horizontais deslocadas
      if (intensity > 0.15) {
        for (const s of seq.strips) {
          const sy = Math.max(0, Math.min(H - 2, s.y))
          const sh = Math.min(s.h, H - sy)
          if (sh <= 1) continue
          ctx.globalAlpha = 1
          ctx.fillStyle = paper
          glyphLine(0, sy + sh / 2, W, sy + sh / 2, ':', Math.min(20, Math.max(8, sh)))
          const srcY = sy * dpr
          const srcH = sh * dpr
          ctx.globalCompositeOperation = light ? 'multiply' : 'screen'
          ctx.globalAlpha = nameAlpha * 0.8
          ctx.drawImage(bufs.red, 0, srcY, W * dpr, srcH, s.dx - rgbX * 0.85, sy, W, sh)
          ctx.drawImage(bufs.cyan, 0, srcY, W * dpr, srcH, s.dx + rgbX * 0.85, sy, W, sh)
          ctx.globalCompositeOperation = 'source-over'
          ctx.globalAlpha = nameAlpha
          ctx.drawImage(bufs.main, 0, srcY, W * dpr, srcH, s.dx, sy, W, sh)
        }

        // Cortes finos de interferência horizontal
        const barCount = mobile ? 3 : 5
        for (let b = 0; b < barCount; b++) {
          const by = hash(tick * 193 + b * 29) * H
          const bw = (0.18 + hash(tick * 211 + b * 41) * 0.55) * W
          const bx = hash(tick * 223 + b * 59) * (W - bw)
          ctx.globalAlpha = (0.28 + 0.45 * intensity) * nameAlpha
          ctx.fillStyle = b === 0 ? accent : b % 2 ? glitchRed : glitchCyan
          glyphLine(bx, by, bx + bw, by, b === 0 ? '=' : '-', 9)
        }
      }
      ctx.restore()

      // Rajadas de ruído ASCII durante a invasão
      if (intensity > 0.25) {
        const bursts = Math.round((mobile ? 36 : 75) * intensity)
        ctx.font = `${ch}px ${MONO}`
        ctx.textBaseline = 'top'
        for (let k = 0; k < bursts; k++) {
          const gx = hash(tick * 317 + k * 13) * W
          const gy = hash(tick * 353 + k * 23) * H
          const pick = k % 7
          ctx.fillStyle = pick === 0 ? glitchRed : pick === 1 ? glitchCyan : pick === 2 ? accent : ink
          ctx.globalAlpha = (0.2 + 0.5 * hash(tick * 401 + k * 7)) * intensity
          ctx.fillText(NOISE[(tick + k * 5) % NOISE.length], gx, gy)
        }
        ctx.globalAlpha = 1
      }
    }

    const drawHud = (r, dt) => {
      const hudT = r - T_HUD_START
      const fadeIn = clamp01(hudT / 0.14)
      const fadeOut = r > 1.66 ? clamp01((T_HUD_END - r) / 0.14) : 1
      const alpha = fadeIn * fadeOut
      if (alpha <= 0.01) return

      const mobile = W <= 640
      const step = Math.floor(r * 16)

      // 1) Colunas de dados ASCII caindo
      ctx.save()
      const colFont = mobile ? 10 : 12
      ctx.font = `${colFont}px ${MONO}`
      ctx.textBaseline = 'top'
      ctx.textAlign = 'center'
      for (const col of seq.colsData) {
        col.y = (col.y + col.speed * dt) % (H + col.len * colFont)
        for (let j = 0; j < col.len; j++) {
          const cy = col.y - j * (colFont + 2)
          if (cy < -colFont || cy > H + colFont) continue
          const fade = 1 - j / col.len
          ctx.fillStyle = j === 0 ? accent : muted
          ctx.globalAlpha = alpha * (j === 0 ? 0.62 : 0.12 + 0.22 * fade)
          const glyph = COL_GLYPHS[Math.floor(hash(col.seed + j * 11 + step) * COL_GLYPHS.length)]
          ctx.fillText(glyph, col.x, cy)
        }
      }
      ctx.restore()

      // 2) Linha de varredura horizontal + vertical
      const sweepY = ((hudT * 0.92) % 1) * H
      const trail = mobile ? 40 : 64
      ctx.save()
      ctx.fillStyle = accent
      for (let j = 3; j > 0; j--) {
        ctx.globalAlpha = alpha * (0.32 - j * 0.07)
        glyphLine(0, sweepY - j * trail / 4, W, sweepY - j * trail / 4, '.', 11)
      }
      ctx.globalAlpha = alpha * 0.72
      glyphLine(0, sweepY, W, sweepY, '=', 11)
      const sweepX = nameBox.x + ((hudT * 1.1) % 1) * nameBox.w
      const top = Math.max(20, nameBox.y - 24)
      ctx.globalAlpha = alpha * 0.26
      glyphLine(sweepX, top, sweepX, top + Math.min(H - 40, nameBox.h + 48), '|', 10)
      ctx.restore()

      // 3) Cantos de registro nas extremidades da tela
      ctx.save()
      ctx.globalAlpha = alpha * 0.34
      const edge = mobile ? 14 : 24
      drawBrackets(edge, edge, W - edge * 2, H - edge * 2, mobile ? 12 : 18, muted, 1)
      ctx.fillStyle = muted
      ctx.font = `500 ${mobile ? 10 : 11}px ${MONO}`
      ctx.textAlign = 'left'
      ctx.textBaseline = 'top'
      ctx.globalAlpha = alpha * 0.72
      ctx.fillText('TRACE', edge + 8, edge + 6)
      ctx.restore()

      // 4) Mira principal (cantos em L travando no nome FELIPE SILVA)
      const lock = easeOutExpo(clamp01(hudT / 0.30))
      const pBox = getPrimaryBox()
      const expand = (1 - lock) * (mobile ? 42 : 76)
      const rx = pBox.x - expand
      const ry = pBox.y - expand * 0.75
      const rw = pBox.w + expand * 2
      const rh = pBox.h + expand * 1.5

      ctx.save()
      ctx.globalAlpha = alpha * 0.24
      ctx.fillStyle = accent
      glyphLine(rx, ry, rx + rw, ry, '.', 10)
      glyphLine(rx, ry + rh, rx + rw, ry + rh, '.', 10)
      glyphLine(rx, ry, rx, ry + rh, ':', 10)
      glyphLine(rx + rw, ry, rx + rw, ry + rh, ':', 10)

      // Cantos em L principais
      ctx.globalAlpha = alpha * 0.95
      drawBrackets(rx, ry, rw, rh, mobile ? 18 : 28, accent, 2)

      // Mira central (+)
      const cx = rx + rw / 2
      const cy = ry + rh / 2
      ctx.globalAlpha = alpha * 0.55
      ctx.fillStyle = accent
      glyphLine(cx, cy, cx, cy, '+', 18)

      // Rótulo técnico neutro junto ao canto superior esquerdo (sem cruzar o traço em L)
      const statusText = r < 0.88 ? 'SCANNING' : r < 1.48 ? 'DECRYPTING' : 'ACCESS'
      const tagFont = mobile ? 10 : 12
      ctx.font = `600 ${tagFont}px ${MONO}`
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'left'
      const tagH = tagFont + 8
      const aboveFits = ry - tagH - 8 >= edge + 22
      const tagX = Math.max(edge, aboveFits ? rx : rx + 12)
      const tagY = aboveFits ? ry - tagH - 8 : ry + 10
      ctx.globalAlpha = alpha * 0.92
      ctx.fillStyle = accent
      ctx.fillText(`[ ${statusText} ]`, tagX, tagY + tagH / 2 + 0.5)

      // Barra de progresso 0% a 100% alinhada à esquerda da mira principal (longe do botão SKIP/PULAR)
      const prog = clamp01((r - 0.55) / 1.12)
      const pct = Math.round(prog * 100)
      const barW = Math.min(mobile ? 132 : 196, Math.max(84, rw - 64))
      const barH = 4
      const barX = Math.max(edge + 12, rx + 2)
      const barY = Math.min(H - edge - 68, ry + rh + 12)
      const units = mobile ? 10 : 16
      const loaded = Math.floor(prog * units)
      ctx.globalAlpha = alpha * 0.95
      ctx.font = `500 ${mobile ? 10 : 11}px ${MONO}`
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = accent
      ctx.fillText(`[${'#'.repeat(loaded)}${'.'.repeat(units - loaded)}] ${String(pct).padStart(3, '0')}%`, barX, barY + barH / 2)
      ctx.restore()

      // 5) Miras secundárias + linhas de ligação ctOS
      ctx.save()
      for (const tg of seq.targets) {
        if (r < tg.at) continue
        const k = easeOutExpo(clamp01((r - tg.at) / 0.22))
        const curS = tg.s * (1.45 - 0.45 * k)
        const tx = tg.x - curS / 2
        const ty = tg.y - curS / 2
        const ta = alpha * k

        // Linha angular estilo Watch Dogs ligando à mira principal
        ctx.globalAlpha = ta * 0.42
        ctx.fillStyle = accent
        const midX = (tg.x + tg.ax) / 2
        glyphLine(tg.x, tg.y, midX, tg.y, '-', 9)
        glyphLine(midX, tg.y, tg.ax, tg.ay, '.', 10)

        ctx.globalAlpha = ta * 0.85
        glyphLine(tg.x, tg.y, tg.x, tg.y, '#', 10)
        glyphLine(tg.ax, tg.ay, tg.ax, tg.ay, '#', 10)

        // Cantos em L da mira secundária
        drawBrackets(tx, ty, curS, curS, mobile ? 8 : 11, accent, 1.5)

        // Rótulo neutro técnico
        ctx.font = `500 ${mobile ? 9 : 10}px ${MONO}`
        ctx.textAlign = tg.x > W / 2 ? 'right' : 'left'
        ctx.textBaseline = 'bottom'
        ctx.fillStyle = ink
        ctx.globalAlpha = ta * 0.82
        ctx.fillText(r >= 1.50 ? 'ACCESS' : tg.label, tg.x > W / 2 ? tx + curS : tx, ty - 5)
      }
      ctx.restore()
    }

    const updateQuoteText = (r) => {
      const q = quoteRef.current
      const qEl = qDoneRef.current
      const qSc = qScrambleRef.current
      const aEl = aDoneRef.current
      const aSc = aScrambleRef.current
      if (!qEl || !qSc || !aEl || !aSc) return

      const tick = Math.floor(r * 24)
      if (r < T_QUOTE_HOLD_END) {
        // Fase 3: decodificação letra a letra + espera limpa para leitura
        const p = clamp01((r - T_QUOTE_START) / (T_QUOTE_DECODE_END - T_QUOTE_START))
        const count = Math.floor(p * q.text.length)
        if (count >= q.text.length) {
          if (qEl.textContent !== q.text) qEl.textContent = q.text
          if (qSc.textContent !== '') qSc.textContent = ''
        } else {
          // Pequeno glitch ocasional perto da fronteira enquanto decodifica
          let prefix = q.text.slice(0, count)
          if (count > 3 && hash(tick * 29 + count) < 0.35) {
            const gi = Math.max(1, count - 1 - Math.floor(hash(tick * 53) * 3))
            if (prefix[gi] !== ' ') {
              prefix = prefix.slice(0, gi) + GLYPHS[(tick + gi) % GLYPHS.length] + prefix.slice(gi + 1)
            }
          }
          qEl.textContent = prefix
          const rem = Math.min(5, q.text.length - count)
          let front = ''
          for (let j = 0; j < rem; j++) {
            front += GLYPHS[(tick * 3 + j * 7 + count) % GLYPHS.length]
          }
          qSc.textContent = front
        }

        const ap = clamp01((r - T_ATTR_DECODE_START) / (T_ATTR_DECODE_END - T_ATTR_DECODE_START))
        const aCount = Math.floor(ap * q.attr.length)
        if (aCount >= q.attr.length) {
          if (aEl.textContent !== q.attr) aEl.textContent = q.attr
          if (aSc.textContent !== '') aSc.textContent = ''
        } else if (ap > 0) {
          aEl.textContent = q.attr.slice(0, aCount)
          const rem = Math.min(3, q.attr.length - aCount)
          let front = ''
          for (let j = 0; j < rem; j++) front += GLYPHS[(tick * 5 + j * 11 + aCount) % GLYPHS.length]
          aSc.textContent = front
        } else {
          aEl.textContent = ''
          aSc.textContent = ''
        }
      } else {
        // Fase 4: corrupção progressiva em poeira ASCII
        const dp = clamp01((r - T_QUOTE_HOLD_END) / (T_DISSOLVE_END - T_QUOTE_HOLD_END))
        const corrupt = (str, salt) => {
          let out = ''
          for (let i = 0; i < str.length; i++) {
            if (str[i] === ' ') { out += ' '; continue }
            const h = hash(i * 41 + salt)
            if (h < dp * 0.72) out += ' '
            else if (h < dp * 1.15) out += DENSE[(tick + i * 3) % DENSE.length]
            else out += str[i]
          }
          return out
        }
        qEl.textContent = corrupt(q.text, 17)
        qSc.textContent = ''
        aEl.textContent = corrupt(q.attr, 79)
        aSc.textContent = ''
      }
    }

    const spawnQuoteDust = () => {
      const mobile = W <= 640
      const rect = quoteBoxRef.current?.getBoundingClientRect()
      const rx = rect && rect.width > 10 ? rect.left : W * 0.15
      const ry = rect && rect.height > 10 ? rect.top : H * 0.35
      const rw = rect && rect.width > 10 ? rect.width : W * 0.7
      const rh = rect && rect.height > 10 ? rect.height : H * 0.3
      const count = mobile ? 75 : 160
      seq.dust = Array.from({ length: count }, (_, i) => {
        const px = rx + hash(i * 19 + 1) * rw
        const py = ry + hash(i * 37 + 2) * rh
        const angle = Math.atan2(py - (ry + rh / 2), px - (rx + rw / 2)) + (hash(i * 53 + 3) - 0.5) * 1.4
        const spd = (mobile ? 55 : 95) + hash(i * 71 + 4) * (mobile ? 110 : 185)
        return {
          x: px,
          y: py,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - 24,
          ch: DENSE[i % DENSE.length],
          accent: i % 4 === 0,
          size: (mobile ? 10 : 12) + (i % 3) * 2,
        }
      })
    }

    const drawAmbientNoise = (r, intensity = 1) => {
      const mobile = W <= 640
      const count = mobile ? 22 : 44
      const tick = Math.floor(r * 10)
      ctx.save()
      ctx.font = `${mobile ? 10 : 11}px ${MONO}`
      ctx.textBaseline = 'top'
      for (let i = 0; i < count; i++) {
        const nx = hash(tick * 89 + i * 19) * W
        const ny = hash(tick * 107 + i * 31) * H
        ctx.fillStyle = i % 6 === 0 ? accent : muted
        ctx.globalAlpha = (light ? 0.09 : 0.12) * intensity
        ctx.fillText(STAR[(tick + i) % STAR.length], nx, ny)
      }
      ctx.restore()
      drawScanlines((light ? 0.024 : 0.042) * intensity)
    }

    const startBlast = (ex, ey) => {
      if (blast) return
      seq = null
      bufs = null
      setShowSkip(false)
      setQuoteVisible(false)
      setDissolving(false)
      dispatchEvent(new Event('intro-enter')) // a cena começa o voo dos cards junto com a explosão
      if (reduced) {
        alive && onDone()
        return
      }
      setStage('blast')
      const t = (performance.now() - t0) / 1000
      const diag = Math.hypot(W, H)
      const maxSparks = W <= 640 ? MAX_SPARKS_MOBILE : MAX_SPARKS_DESKTOP
      const name = [], back = []
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const c = cell(y * cols + x, y, x, Math.max(t, RESOLVE[1]))
          if (c === ' ') continue
          const px = x * cw + cw / 2, py = y * ch + ch / 2
          const dx = px - ex, dy = py - ey, d = Math.hypot(dx, dy) || 1
          const a = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.5
          const v = (0.12 + 0.5 * (1 - d / diag) ** 2 + Math.random() * 0.18) * diag
          const s = {
            ch: c, x: px, y: py,
            vx: Math.cos(a) * v, vy: Math.sin(a) * v,
            grow: Math.random() < 0.3 ? 1 + Math.random() * 1.6 : 0.4 + Math.random() * 0.5,
          }
          ;(grid[y][x] === ' ' ? back : name).push(s)
        }
      }
      const sparks = name.length > maxSparks
        ? name.sort(() => Math.random() - 0.5).slice(0, maxSparks)
        : name.concat(back.sort(() => Math.random() - 0.5).slice(0, maxSparks - name.length))
      blast = { at: null, sparks } // ancorado no primeiro quadro do rAF (mesma base de tempo do laço)
      if (go.current) go.current.style.opacity = '0'
      rootRef.current?.classList.add('name-intro--entering')
    }

    const drawSeq = (now) => {
      // Ancora no carimbo do rAF do primeiro quadro: performance.now() e o tempo do rAF
      // podem divergir (aba em segundo plano, relógio de testes), o que adiantava a sequência.
      if (seq.at == null) { seq.at = now; seq.last = now }
      const r = Math.max(0, (now - seq.at) / 1000)
      const dt = Math.min(0.05, (now - seq.last) / 1000)
      seq.last = now

      if (!seq.skipShown && r >= T_SKIP_SHOW) {
        seq.skipShown = true
        setShowSkip(true)
      }

      if (seq.reduced) {
        ctx.fillStyle = paper
        ctx.fillRect(0, 0, W, H)
        if (!seq.fadingOut && r >= T_REDUCED_FADE_OUT) {
          seq.fadingOut = true
          setQuoteVisible(false)
        }
        if (r >= T_REDUCED_END) {
          cancelAnimationFrame(raf)
          startBlast(W / 2, H / 2)
        }
        return
      }

      ctx.fillStyle = paper
      ctx.fillRect(0, 0, W, H)

      // 1) 0 a 0,7 s: invasão do nome ASCII (com cauda suave até ~1,65 s atrás do HUD)
      if (r < T_HUD_END) {
        const inv = r <= T_INVADE_END
          ? clamp01(r / 0.08) * (r < 0.55 ? 1 : 1 - (r - 0.55) / 0.35)
          : (r > 1.62 ? 0.55 : 0.14)
        const nameAlpha = r <= T_HUD_START
          ? 1
          : r < 0.78
            ? 1 - ((r - T_HUD_START) / 0.28) * 0.72
            : r < 1.50
              ? 0.28 - ((r - 0.78) / 0.72) * 0.18
              : Math.max(0, 0.10 * (1 - (r - 1.50) / 0.22))
        drawInvasionName(r, nameAlpha, clamp01(inv))
        drawScanlines(light ? 0.045 : 0.085)
      }

      // 2) 0,5 a 1,8 s: HUD estilo ctOS/hacker
      if (r >= T_HUD_START && r < T_HUD_END) {
        drawHud(r, dt)
      }

      // 3) 1,8 a 4,65 s: tela limpa com ruído leve e frase de Nietzsche decodificada
      if (r >= T_QUOTE_START) {
        if (!seq.quoteActivated) {
          seq.quoteActivated = true
          setQuoteLive(true)
          setQuoteVisible(true)
        }
        // Breve corte de transição na entrada da frase (1,80 - 1,88 s)
        if (r < T_QUOTE_START + 0.09) {
          ctx.save()
          ctx.globalAlpha = (1 - (r - T_QUOTE_START) / 0.09) * 0.65
          ctx.fillStyle = accent
          glyphLine(0, H * 0.49, W, H * 0.49, '=', 12)
          ctx.fillStyle = glitchCyan
          glyphLine(W * 0.1, H * 0.51, W * 0.9, H * 0.51, '-', 10)
          ctx.restore()
        }
        drawAmbientNoise(r, r < T_QUOTE_HOLD_END ? 1 : 1.4)
        updateQuoteText(r)
      }

      // 4) 4,65 a 4,98 s: corrupção/dissolução em poeira ASCII e corte para a home
      if (r >= T_QUOTE_HOLD_END) {
        if (!seq.dissolvingStarted) {
          seq.dissolvingStarted = true
          setDissolving(true)
          spawnQuoteDust()
        }
        const dp = clamp01((r - T_QUOTE_HOLD_END) / (T_DISSOLVE_END - T_QUOTE_HOLD_END))
        ctx.save()
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        for (const p of seq.dust) {
          p.x += p.vx * dt
          p.y += p.vy * dt
          ctx.font = `${p.size}px ${MONO}`
          ctx.fillStyle = p.accent ? accent : ink
          ctx.globalAlpha = Math.sin(dp * Math.PI) * 0.85
          ctx.fillText(p.ch, p.x, p.y)
        }
        // Breve rasgo horizontal antes do corte
        if (dp > 0.65) {
          ctx.globalAlpha = (dp - 0.65) * 1.4
          ctx.fillStyle = glitchRed
          glyphLine(0, H * 0.46, W, H * 0.46, '#', 12)
          ctx.fillStyle = glitchCyan
          glyphLine(0, H * 0.54, W, H * 0.54, ':', 12)
        }
        ctx.restore()
      }

      if (r >= T_DISSOLVE_END) {
        startBlast(W / 2, H / 2)
      }
    }

    const drawBlast = (now) => {
      if (blast.at == null) blast.at = now
      const r = Math.max(0, (now - blast.at) / 1000)
      if (r >= BLAST_S) {
        cancelAnimationFrame(raf)
        alive && onDone()
        return
      }
      ctx.clearRect(0, 0, W, H)
      const k = Math.max(0, 1 - r / FADE_S)
      if (k > 0) {
        ctx.globalAlpha = k
        ctx.fillStyle = paper
        ctx.fillRect(0, 0, W, H)
      }
      const ease = (1 - Math.exp(-1.6 * r)) / 1.6
      const p = r / BLAST_S
      ctx.globalAlpha = Math.max(0, (0.25 + 0.75 * Math.exp(-6 * p)) * Math.min(1, (1 - p) / 0.35))
      ctx.fillStyle = spark
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (const sz of [0.5, 0.8, 1.2, 1.8]) {
        ctx.font = `${Math.round(ch * 1.1 * sz)}px ${MONO}`
        for (const s of blast.sparks) {
          const g = 1 + (s.grow - 1) * Math.min(1, p * 1.6)
          const pick = [0.5, 0.8, 1.2, 1.8].reduce((a, b) => (Math.abs(b - g) < Math.abs(a - g) ? b : a))
          if (pick === sz) ctx.fillText(s.ch, s.x + s.vx * ease, s.y + s.vy * ease)
        }
      }
      ctx.globalAlpha = 1
      ctx.textAlign = 'left'
      ctx.textBaseline = 'top'
    }

    const draw = (now) => {
      raf = requestAnimationFrame(draw)
      if (blast) return drawBlast(now)
      if (seq) return drawSeq(now)
      const t = (now - t0) / 1000
      ctx.fillStyle = paper
      ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = ink
      ctx.font = `${ch}px ${MONO}`
      ctx.textBaseline = 'top'
      // faixa de glitch depois que o nome assenta
      if (t >= RESOLVE[1] && t >= band.next && !reduced) {
        const n = 2 + Math.floor(Math.random() * 5)
        band = {
          from: Math.floor(Math.random() * (rows - n)),
          to: 0,
          c0: Math.floor(Math.random() * cols * 0.6),
          shift: (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 4)),
          until: t + 0.12 + Math.random() * 0.25,
          next: t + 2 + Math.random() * 3,
        }
        band.to = band.from + n
        band.c1 = band.c0 + Math.floor(cols * (0.15 + Math.random() * 0.35))
      }
      const banding = t < band.until
      const near = []
      for (let y = 0; y < rows; y++) {
        let s = ''
        const inBand = banding && y >= band.from && y < band.to
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x
          if (inBand && x >= band.c0 && x < band.c1) {
            const sx = x - band.shift
            const c = sx >= 0 && sx < cols ? grid[y][sx] : ' '
            s += c === ' ' ? bg[y][x] : DENSE[(i + Math.floor(t * 30)) % DENSE.length]
            continue
          }
          const c = cell(i, y, x, t)
          if (ptr && c !== ' ') {
            const dx = x * cw + cw / 2 - ptr.x, dy = y * ch + ch / 2 - ptr.y
            const d = Math.hypot(dx, dy)
            if (d < REPEL) { near.push([c, x * cw, y * ch, dx, dy, d]); s += ' '; continue }
          }
          s += c
        }
        ctx.fillText(s, 0, y * ch)
      }
      // empurrão em volta do cursor
      for (const [c, x, y, dx, dy, d] of near) {
        const f = ((REPEL - d) / REPEL) ** 1.5 * REPEL * 0.6
        const ux = d > 0.5 ? dx / d : 1, uy = d > 0.5 ? dy / d : 0
        ctx.fillText(c, x + ux * f, y + uy * f)
      }
    }

    const ensureFrame = () => {
      if (!raf) raf = requestAnimationFrame((now) => { t0 = now; draw(now) })
    }

    enter.current = (ex, ey) => {
      if (blast) return
      if (seq) {
        startBlast(ex, ey)
        return
      }
      if (go.current) go.current.style.opacity = '0'
      if (!W || !H) build()
      ensureFrame()
      setStage('seq')
      if (reduced) {
        seq = { at: null, last: 0, reduced: true, skipShown: false, fadingOut: false }
        setQuoteLive(true)
        requestAnimationFrame(() => alive && seq && setQuoteVisible(true))
        return
      }
      buildNameBuffers()
      seq = {
        at: null,
        last: 0,
        reduced: false,
        glitchTick: -1,
        strips: [],
        colsData: buildColumns(),
        targets: buildTargets(),
        dust: [],
        quoteActivated: false,
        skipShown: false,
        dissolvingStarted: false,
      }
    }

    skipRef.current = (ex, ey) => {
      if (!seq || blast) return
      startBlast(ex ?? W / 2, ey ?? H / 2)
    }

    const onMove = (e) => {
      ptr = { x: e.clientX, y: e.clientY }
      if (go.current && !blast && !seq && e.pointerType !== 'touch') {
        const halfW = go.current.offsetWidth / 2 + 4, halfH = go.current.offsetHeight / 2 + 4
        const x = Math.max(halfW, Math.min(e.clientX, innerWidth - halfW))
        const y = Math.max(halfH, Math.min(e.clientY, innerHeight - halfH))
        go.current.classList.add('name-intro__go--following')
        go.current.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`
        go.current.style.opacity = '1'
      }
    }
    const onLeave = () => { ptr = null; if (go.current) go.current.style.opacity = '0' }
    const onResize = () => build()
    const onWindowKeyDown = (e) => {
      if (!seq || blast) return
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        e.stopPropagation()
        skipRef.current(W / 2, H / 2)
      }
    }

    document.fonts.load('900 100px "Archivo Variable"').finally(() => {
      if (!alive || blast) return
      build()
      ensureFrame()
    })
    addEventListener('resize', onResize)
    addEventListener('pointermove', onMove)
    document.addEventListener('pointerleave', onLeave)
    addEventListener('keydown', onWindowKeyDown, true)
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      removeEventListener('resize', onResize)
      removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      removeEventListener('keydown', onWindowKeyDown, true)
    }
  }, [onDone, light])

  const handleClick = (e) => {
    if (stageRef.current === 'blast') return
    enter.current(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2)
  }

  const handleKeyDown = (e) => {
    if (stageRef.current !== 'idle') return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      enter.current(innerWidth / 2, innerHeight / 2)
    }
  }

  const handleSkipClick = (e) => {
    e.stopPropagation()
    skipRef.current(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2)
  }

  const quoteClasses = [
    'name-intro__quote',
    reducedMode ? 'name-intro__quote--reduced' : 'name-intro__quote--animated',
    quoteVisible ? 'name-intro__quote--visible' : '',
    dissolving ? 'name-intro__quote--dissolve' : '',
  ].filter(Boolean).join(' ')

  return (
    <div
      ref={rootRef}
      className={`name-intro${stage === 'seq' ? ' name-intro--seq' : ''}${stage === 'blast' ? ' name-intro--entering' : ''}`}
      role={stage === 'idle' ? 'button' : 'region'}
      tabIndex={stage === 'blast' ? -1 : 0}
      aria-label={stage === 'idle' ? `${NAME}. ${enterSiteLabel}` : `${NAME}. ${quote.skipAria}`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <canvas ref={cv} className="name-intro__canvas" />
      {stage === 'idle' && <span ref={go} className="name-intro__go">[ {enterLabel} ]</span>}

      <div className="name-intro__stage">
        <figure ref={quoteBoxRef} className={quoteClasses} aria-live="polite" aria-atomic="true" lang={quote.lang}>
          {quoteLive && (
            <>
              <blockquote className="name-intro__blockquote">
                <span className="name-intro__quote-final">{quote.text}</span>
                {!reducedMode && (
                  <span className="name-intro__quote-visual" aria-hidden="true">
                    <span ref={qDoneRef} />
                    <span ref={qScrambleRef} className="name-intro__scramble" />
                    <span className="name-intro__cursor">_</span>
                  </span>
                )}
              </blockquote>
              <figcaption className="name-intro__attr">
                <span className="name-intro__attr-final">{quote.attr}</span>
                {!reducedMode && (
                  <span className="name-intro__attr-visual" aria-hidden="true">
                    <span ref={aDoneRef} />
                    <span ref={aScrambleRef} className="name-intro__scramble" />
                  </span>
                )}
              </figcaption>
            </>
          )}
        </figure>
      </div>

      {stage === 'seq' && (
        <button
          type="button"
          className={`name-intro__skip${showSkip ? ' name-intro__skip--visible' : ''}`}
          aria-label={quote.skipAria}
          tabIndex={showSkip ? 0 : -1}
          onClick={handleSkipClick}
        >
          [ {quote.skip} ]
        </button>
      )}
    </div>
  )
}
