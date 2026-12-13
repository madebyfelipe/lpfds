import { useEffect, useRef, useState } from 'react'
import { NAME } from './data'
import { CONTACT_AT, makeHands } from './intro-hands'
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
// Caos do cursor: raio com queda na probabilidade de troca (borda pontilhada, nada se desloca).
const CHAOS_R = 80
const CHAOS_CORE = 30
const CHAOS_ACCENT = 0.08
const CHAOS_HOLD = 0.25 // re-decodificação depois que o raio passa
const CHAOS_JITTER = 0.12
const CHAOS_IDLE = 1.5 // ponteiro parado: o caos encolhe
const CHAOS_SHRINK = 0.6
// textura do caos: só glifos pesados ou vazio, para contrastar com o nome
const NOISE_SOLID = '#@%8  '
const HEAVY = '#@%8'
const DENSE_FIELD = '@#%&8WM'
const SETTLE_RAMP = '@#%=+-:.'
const MAX_SPARKS_DESKTOP = 2400
const MAX_SPARKS_MOBILE = 900
// Escada de linhas, como no original (deslocamento em em por linha).
const LINES = [['FEL', 0], ['IPE', 0.9], ['SIL', 0.35], ['VA', 1.4]]
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'

// Marcos da sequência em segundos após o primeiro clique/Enter.
// O clique espalha o caos: onda a partir do ponto, campo denso, e o ruído assenta nas mãos.
const T_WAVE_END = 0.35
const T_DENSE_END = 0.70
const T_SETTLE_END = 1.80
const SETTLE_STEP = 0.35 // tempo de cada célula descer a rampa até sumir
const T_SKIP_SHOW = 0.60
const T_QUOTE_START = CONTACT_AT + 0.16
const T_QUOTE_DECODE_END = 4.87
const T_ATTR_DECODE_START = 4.47
const T_ATTR_DECODE_END = 4.97
const T_QUOTE_HOLD_END = 7.40
const T_DISSOLVE_END = 7.78

// Marcos no modo de movimento reduzido (composição estática e leitura por 5 s).
const T_REDUCED_FADE_OUT = 4.70
const T_REDUCED_END = 5.00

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
const easeOutQuart = (t) => 1 - (1 - clamp01(t)) ** 4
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
  const handsRef = useRef(null)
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
    const root = rootRef.current
    const handsHost = handsRef.current
    const ctx = canvas.getContext('2d')
    const style = getComputedStyle(canvas)
    const paper = style.getPropertyValue('--bg').trim() || (light ? '#f5f2ed' : '#000')
    const ink = style.getPropertyValue('--fg').trim() || (light ? '#211b1b' : '#ece7dc')
    const accent = style.getPropertyValue('--accent').trim() || (light ? '#bc0319' : '#ff5269')
    const spark = light ? accent : ink
    const reduced = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    setReducedMode(reduced)

    let W = 0, H = 0, dpr = 1, cw = 8, ch = 12, cols = 0, rows = 0
    let grid = [], bg = [], when = new Float32Array(0), seed = new Float32Array(0), stir = new Float32Array(0)
    let still = 0 // instante do último movimento do ponteiro (segundos do laço)
    let lastT = 0
    let handScene
    let hiddenAt = null
    let raf = 0, t0 = 0, alive = true, ptr = null
    let band = { next: 3.75, until: 0 }
    let seq = null
    let blast = null // { at, sparks }
    let handoff = null

    // Camada fora da tela onde as mãos são desenhadas enquanto o ruído ainda as cobre.
    const buildHandoff = () => {
      const c = document.createElement('canvas')
      c.width = canvas.width
      c.height = canvas.height
      const g = c.getContext('2d')
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      handoff = { hands: g }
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
      stir = new Float32Array(cols * rows)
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
      if (seq) {
        handScene = makeHands(handsHost, W, H, dpr, light, COL_GLYPHS)
        if (handoff) buildHandoff()
        seq.staticDrawn = false
      }
    }

    const cell = (i, y, x, t) => {
      const final = grid[y][x] === ' ' ? bg[y][x] : grid[y][x]
      if (final !== ' ' && t < stir[i]) {
        const k = Math.floor(t * 16 + seed[i] * 16)
        return NOISE_SOLID[((i * 2654435761 + k * 977) >>> 0) % NOISE_SOLID.length]
      }
      if (reduced || t >= when[i]) return final
      const k = Math.floor(t * 16 + seed[i] * 16)
      const h = ((i * 2654435761 + k * 977) >>> 0) % 1000
      return h < 550 ? NOISE[(h * 7) % NOISE.length] : ' '
    }

    // Marca as células sob o ponteiro como ruído. A chance de troca cai do centro à borda.
    const stirChaos = (t) => {
      if (!ptr || reduced) return
      const idle = t - still - CHAOS_IDLE
      const R = CHAOS_R * (idle <= 0 ? 1 : 1 - easeOutQuart(idle / CHAOS_SHRINK))
      if (R < 2) return
      const tick = Math.floor(t * 20)
      const x0 = Math.max(0, Math.floor((ptr.x - R) / cw)), x1 = Math.min(cols - 1, Math.ceil((ptr.x + R) / cw))
      const y0 = Math.max(0, Math.floor((ptr.y - R) / ch)), y1 = Math.min(rows - 1, Math.ceil((ptr.y + R) / ch))
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const d = Math.hypot(x * cw + cw / 2 - ptr.x, y * ch + ch / 2 - ptr.y)
          if (d >= R) continue
          const i = y * cols + x
          if (hash(i * 31 + tick * 7919) < (1 - d / R) ** 1.4) {
            stir[i] = Math.max(stir[i], t + CHAOS_HOLD + seed[i] * CHAOS_JITTER)
          }
        }
      }
    }

    // Onda → campo denso → assentamento nas mãos. O nome nunca volta limpo.
    const drawChaos = (r) => {
      const { origin } = seq
      const t = (seq.at - t0) / 1000 + r // relógio do nome: o caos do hover segue fora da onda
      const tick = Math.floor(r * 16)
      const far = Math.max(
        Math.hypot(origin.x, origin.y), Math.hypot(W - origin.x, origin.y),
        Math.hypot(origin.x, H - origin.y), Math.hypot(W - origin.x, H - origin.y),
      )
      const front = 2 * ch
      const radius = (far + front) * (1 - (1 - clamp01(r / T_WAVE_END)) ** 2.2)
      const dense = r >= T_WAVE_END
      const settling = r >= T_DENSE_END
      const tx = W * 0.5, ty = H * 0.48 // ponto de toque das mãos
      const touchFar = Math.hypot(Math.max(tx, W - tx), Math.max(ty, H - ty))
      const span = T_SETTLE_END - T_DENSE_END - SETTLE_STEP

      ctx.globalAlpha = 1
      ctx.fillStyle = paper
      ctx.fillRect(0, 0, W, H)
      if (settling) {
        const g = handoff.hands
        g.clearRect(0, 0, W, H)
        handScene(r, 1, false, g)
        ctx.drawImage(g.canvas, 0, 0, W, H)
        ctx.fillStyle = paper
      }
      const names = [], noises = [], hots = []
      for (let y = 0; y < rows; y++) {
        let name = '', noise = '', hot = '', run = -1
        for (let x = 0; x <= cols; x++) {
          let a = ' ', b = ' ', c = ' ', covered = false
          if (x < cols) {
            const i = y * cols + x
            const h = hash(i * 131 + tick * 7)
            const pick = (set) => set[Math.floor(hash(i * 17 + tick * 3) * set.length)]
            if (settling) {
              // As células de fora somem primeiro; o ponto de toque, por último.
              const dt = Math.hypot(x * cw + cw / 2 - tx, y * ch + ch / 2 - ty) / touchFar
              const gone = T_DENSE_END + SETTLE_STEP + span * ((1 - dt) * 0.9 + seed[i] * 0.1)
              if (r < gone) {
                covered = true
                if (h < 0.85) {
                  const k = (r - (gone - SETTLE_STEP)) / SETTLE_STEP
                  b = k > 0 ? SETTLE_RAMP[Math.min(SETTLE_RAMP.length - 1, Math.floor(k * SETTLE_RAMP.length))] : pick(DENSE_FIELD)
                }
              }
            } else if (dense) {
              if (h < 0.85 * 0.04) c = pick(DENSE_FIELD)
              else if (h < 0.85) b = pick(DENSE_FIELD)
            } else {
              const d = Math.hypot(x * cw + cw / 2 - origin.x, y * ch + ch / 2 - origin.y)
              if (d < radius - front) { if (h < 0.6) b = pick(NOISE) }
              else if (d < radius) c = HEAVY[Math.floor(hash(i * 23 + tick) * HEAVY.length)]
              else a = cell(i, y, x, t)
            }
            name += a; noise += b; hot += c
          }
          // Enquanto assenta, o papel cobre as mãos onde o ruído ainda não saiu.
          if (covered && run < 0) run = x
          else if (!covered && run >= 0) {
            ctx.fillRect(run * cw, y * ch, (x - run) * cw, ch)
            run = -1
          }
        }
        names.push(name)
        noises.push(noise)
        hots.push(hot)
      }
      ctx.font = `${ch}px ${MONO}`
      ctx.textBaseline = 'top'
      for (const [lines, color, alpha] of [[names, ink, 1], [noises, ink, dense ? 0.9 : 0.7], [hots, accent, 1]]) {
        ctx.fillStyle = color
        ctx.globalAlpha = alpha
        for (let y = 0; y < rows; y++) ctx.fillText(lines[y], 0, y * ch)
      }
      ctx.globalAlpha = 1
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

    const startBlast = (ex, ey) => {
      if (blast) return
      seq = null
      handoff = null
      handScene = null
      handsHost.replaceChildren()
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
        if (!seq.staticDrawn) {
          ctx.fillStyle = paper
          ctx.fillRect(0, 0, W, H)
          handScene(CONTACT_AT, 1, true)
          seq.staticDrawn = true
        }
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

      if (r < T_SETTLE_END) return drawChaos(r)
      if (handoff || seq.dissolvingStarted) ctx.clearRect(0, 0, W, H)
      handoff = null

      const dissolve = clamp01((r - T_QUOTE_HOLD_END) / (T_DISSOLVE_END - T_QUOTE_HOLD_END))
      handScene(r, 1 - dissolve, false)

      if (r >= T_QUOTE_START) {
        if (!seq.quoteActivated) {
          seq.quoteActivated = true
          setQuoteLive(true)
          setQuoteVisible(true)
        }
        updateQuoteText(r)
      }

      if (r >= T_QUOTE_HOLD_END) {
        if (!seq.dissolvingStarted) {
          seq.dissolvingStarted = true
          setDissolving(true)
          spawnQuoteDust()
        }
        ctx.save()
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        for (const p of seq.dust) {
          p.x += p.vx * dt
          p.y += p.vy * dt
          ctx.font = `${p.size}px ${MONO}`
          ctx.fillStyle = p.accent ? accent : ink
          ctx.globalAlpha = Math.sin(dissolve * Math.PI) * 0.85
          ctx.fillText(p.ch, p.x, p.y)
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
      stirChaos(t)
      lastT = t
      const hot = []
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
          // ~8% do núcleo do caos sai no acento
          if (ptr && c !== ' ' && t < stir[i] && seed[i] < CHAOS_ACCENT
            && Math.hypot(x * cw + cw / 2 - ptr.x, y * ch + ch / 2 - ptr.y) < CHAOS_CORE) {
            hot.push([c, x * cw, y * ch])
            s += ' '
            continue
          }
          s += c
        }
        ctx.fillText(s, 0, y * ch)
      }
      ctx.fillStyle = accent
      for (const [c, x, y] of hot) ctx.fillText(c, x, y)
    }

    const ensureFrame = () => {
      if (!raf && !document.hidden) raf = requestAnimationFrame((now) => { t0 = now; draw(now) })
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
      handScene = makeHands(handsHost, W, H, dpr, light, COL_GLYPHS)
      if (reduced) {
        seq = { at: null, last: 0, reduced: true, skipShown: false, fadingOut: false, staticDrawn: false }
        setQuoteLive(true)
        setQuoteVisible(true)
        return
      }
      buildHandoff()
      seq = {
        origin: { x: ex, y: ey }, // a onda de caos parte daqui
        at: null,
        last: 0,
        reduced: false,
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
      still = lastT
      if (go.current && !blast && !seq && e.pointerType !== 'touch') {
        // rótulo ao lado do ponto quente, sem cobri-lo; vira para dentro perto das bordas
        const w = go.current.offsetWidth, h = go.current.offsetHeight
        const x = e.clientX + 20 + w + 4 > innerWidth ? e.clientX - 20 - w : e.clientX + 20
        const y = e.clientY + 16 + h + 4 > innerHeight ? e.clientY - 16 - h : e.clientY + 16
        go.current.classList.add('name-intro__go--following')
        go.current.style.transform = `translate(${Math.max(4, x)}px, ${Math.max(4, y)}px)`
        go.current.style.opacity = '1'
      }
    }
    // Teclado ou ponteiro fora: o rótulo volta ao lugar fixo (base da tela)
    const releaseLabel = () => {
      if (!go.current) return
      go.current.classList.remove('name-intro__go--following')
      go.current.style.transform = ''
    }
    const onLeave = () => { ptr = null; if (go.current) go.current.style.opacity = '0'; releaseLabel() }
    const onResize = () => build()
    const onWindowKeyDown = (e) => {
      if (e.key === 'Tab') releaseLabel()
      if (!seq || blast) return
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        e.stopPropagation()
        skipRef.current(W / 2, H / 2)
      }
    }

    const onVisibility = () => {
      if (document.hidden) {
        if (!raf) return
        cancelAnimationFrame(raf)
        raf = 0
        hiddenAt = performance.now()
        return
      }
      if (hiddenAt !== null) {
        const paused = performance.now() - hiddenAt
        t0 += paused
        if (seq?.at != null) {
          seq.at += paused
          seq.last += paused
        }
        if (blast?.at != null) blast.at += paused
        hiddenAt = null
        raf = requestAnimationFrame(draw)
      } else if (W && H) {
        ensureFrame()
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
    document.addEventListener('visibilitychange', onVisibility)
    addEventListener('keydown', onWindowKeyDown, true)
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      handsHost.replaceChildren()
      removeEventListener('resize', onResize)
      removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVisibility)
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
      <canvas ref={cv} className="name-intro__canvas" aria-hidden="true" />
      <div ref={handsRef} className="name-intro__hands" aria-hidden="true" />
      {stage === 'idle' && (
        <span ref={go} className="name-intro__go">
          <span className="name-intro__go-bracket">[</span> {enterLabel} <span className="name-intro__go-bracket">]</span>
        </span>
      )}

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
          aria-hidden={!showSkip}
          tabIndex={showSkip ? 0 : -1}
          onClick={handleSkipClick}
        >
          [ {quote.skip} ]
        </button>
      )}
    </div>
  )
}
