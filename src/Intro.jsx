import { useEffect, useRef, useState } from 'react'
import { NAME } from './data'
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
const GAP = [667, 405]

// Hand-drawn contours and relief planes after Michelangelo's The Creation of Adam.
const HANDS = [
  [
    // Fingers behind the relaxed palm.
    ['M 452 348 C 480 343 510 351 524 380 C 529 400 517 426 503 445 C 495 454 490 476 480 488 C 470 496 460 488 463 476 C 466 453 475 437 478 423 C 478 406 465 388 452 378 Z', [466, 392, 503, 410, 165, 49]],
    ['M 482 344 C 513 334 550 346 565 372 C 576 390 568 418 569 435 C 574 451 584 471 575 482 C 568 492 556 484 553 470 C 550 454 539 449 535 432 C 530 410 531 397 520 386 L 487 377 Z', [532, 393, 566, 419, 190, 61]],
    ['M 512 335 C 542 333 572 341 584 367 C 593 386 590 411 598 435 C 600 448 609 460 612 471 C 616 483 604 487 594 482 C 580 475 578 458 573 444 C 560 425 555 411 554 395 L 523 375 Z', [548, 375, 596, 434, 207, 65]],
    // Forearm, palm, thumb and the extended index share one outer contour.
    ['M 0 353 C 92 346 114 310 178 292 C 208 274 224 252 265 254 C 316 251 354 274 402 274 C 457 276 490 273 512 310 C 549 322 586 324 611 352 C 633 371 644 390 657 410 C 669 425 648 430 635 421 C 614 410 600 375 579 372 C 548 372 522 364 502 354 C 484 351 461 352 445 365 C 463 384 466 401 493 418 C 511 430 530 449 524 469 C 519 484 499 485 484 473 C 460 453 439 446 415 432 C 392 418 374 417 351 414 C 320 409 305 393 291 375 C 245 389 222 417 186 451 C 122 507 53 533 0 584 Z', [316, 260, 359, 430, 247, 74]],
    ['M 115 330 C 178 302 212 278 254 270 C 301 261 307 303 339 325 C 370 350 395 342 420 323 C 447 304 466 303 498 310 C 533 319 585 329 606 352 C 572 345 546 349 515 339 C 475 320 451 333 427 356 C 401 389 370 402 336 382 C 307 365 290 335 258 334 C 211 335 186 384 143 391 Z', [290, 280, 306, 367, 251, 145], 0.54],
    ['M 445 376 C 460 394 465 405 487 418 C 506 430 519 446 519 458 C 510 452 500 453 489 449 C 469 440 441 425 419 408 C 429 410 442 397 445 376 Z', [467, 403, 457, 443, 221, 106], 0.65],
    ['M 611 368 C 629 382 640 403 653 414 C 646 423 638 417 630 408 C 622 396 615 379 611 368 Z', [625, 391, 643, 417, 230, 153], 0.69],
  ],
  [
    // Curled little, ring and middle fingers beneath the thumb.
    ['M 914 424 C 948 422 975 443 971 475 C 969 494 952 504 953 524 C 957 550 950 564 936 564 C 919 564 911 544 915 525 C 911 505 926 486 925 475 L 902 466 Z', [927, 475, 956, 533, 175, 81]],
    ['M 869 429 C 892 425 923 440 928 462 C 926 480 912 496 901 508 C 889 521 897 544 882 565 C 872 581 853 573 854 559 C 852 535 857 516 863 500 C 867 483 864 468 853 461 Z', [873, 470, 899, 518, 195, 80]],
    ['M 838 437 C 860 432 881 447 878 471 C 865 491 853 504 855 523 C 858 542 863 567 848 575 C 833 582 824 567 824 553 C 815 526 819 505 824 488 L 815 469 Z', [832, 477, 864, 530, 205, 90]],
    // Forearm, palm and long index. The thumb crosses the folded fingers.
    ['M 1400 209 C 1319 229 1276 258 1205 265 C 1150 265 1121 279 1081 286 C 1046 289 1028 304 994 307 C 960 308 937 323 909 334 C 882 344 854 349 834 356 C 810 361 793 356 774 358 C 752 363 735 367 714 376 C 700 382 679 383 676 396 C 671 412 693 413 708 410 C 734 406 753 398 776 397 C 801 400 821 401 837 401 C 848 404 856 414 866 419 C 853 432 830 441 809 457 C 795 467 802 485 820 489 C 839 493 858 481 874 472 L 915 445 C 928 450 939 462 955 472 C 978 485 1004 479 1024 468 C 1057 456 1062 437 1092 423 C 1111 415 1134 420 1175 428 C 1250 443 1329 425 1400 436 Z', [919, 329, 963, 477, 246, 72]],
    ['M 896 365 C 918 327 960 319 992 320 C 1029 318 1064 297 1106 293 C 1170 287 1221 279 1280 258 L 1291 310 C 1223 330 1150 327 1100 349 C 1040 361 1023 390 974 400 C 945 404 920 385 896 365 Z', [1008, 321, 1047, 386, 251, 148], 0.61],
    ['M 678 397 C 697 391 720 382 748 377 C 773 369 790 374 816 375 C 826 375 832 372 842 370 C 828 386 840 395 850 403 C 826 405 802 396 776 397 C 740 400 707 413 685 409 Z', [762, 371, 766, 404, 232, 102], 0.63],
    ['M 862 369 C 876 374 875 388 896 395 C 909 398 918 395 930 390 C 926 410 905 410 891 416 C 876 427 856 438 841 449 C 825 455 821 466 805 467 C 821 448 852 432 866 417 C 854 400 846 383 862 369 Z', [881, 396, 905, 423, 112, 202], 0.53],
    ['M 915 445 C 931 453 939 466 957 475 C 945 490 928 483 911 473 C 900 466 890 467 879 473 C 893 460 903 453 915 445 Z', [913, 458, 928, 480, 196, 87], 0.81],
    ['M 805 466 C 816 463 829 457 843 453 C 847 459 847 466 842 473 C 828 484 814 486 805 474 Z', [817, 461, 834, 477, 229, 137], 0.73],
  ],
]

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

function makeHandGrid(cols, rows, span) {
  const scale = 3
  const mask = document.createElement('canvas')
  mask.width = cols * scale
  mask.height = rows * scale
  const ctx = mask.getContext('2d', { willReadFrequently: true })
  const left = GAP[0] - span / 2
  ctx.scale(mask.width / span, mask.height / 420)
  ctx.translate(-left, -198)

  return HANDS.map((contours, hand) => {
    ctx.clearRect(left, 198, span, 420)
    ctx.save()
    for (const [outline, [x1, y1, x2, y2, light, shade], opacity] of contours) {
      const gradient = ctx.createLinearGradient(x1, y1, x2, y2)
      gradient.addColorStop(0, `rgb(${light} ${light} ${light})`)
      gradient.addColorStop(1, `rgb(${shade} ${shade} ${shade})`)
      const path = new Path2D(outline)
      ctx.globalAlpha = opacity ?? 1
      ctx.globalCompositeOperation = opacity ? 'source-atop' : 'source-over'
      ctx.fillStyle = gradient
      ctx.fill(path)
    }
    ctx.restore()

    // Sample the relief at the glyph grid, as with the planets' luminance ramp.
    const pixels = ctx.getImageData(0, 0, mask.width, mask.height).data
    const cells = []
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        let shade = 0, coverage = 0
        for (let dy = 0; dy < scale; dy++) {
          for (let dx = 0; dx < scale; dx++) {
            const i = ((y * scale + dy) * mask.width + x * scale + dx) * 4
            const alpha = pixels[i + 3] / 255
            shade += pixels[i] * alpha
            coverage += alpha
          }
        }
        if (coverage < 0.5) continue
        const i = x + y * cols + hand * 1031
        const grain = hash(i * 283 + 13)
        const edge = Math.min(x, cols - 1 - x) / cols
        cells.push({
          x, y,
          level: 2 + (RAMP.length - 3) * clamp01(shade / (255 * coverage) + (grain - 0.5) * 0.16),
          alpha: Math.min(1, coverage / 5) * smooth(edge / 0.10),
          grain,
          delay: 0.11 + hash(i * 397 + 23) * 1.18,
          driftX: (hash(i * 487 + 11) - 0.5) * 0.31,
          driftY: (hash(i * 593 + 31) - 0.5) * 0.78,
        })
      }
    }
    return cells
  })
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
    let art, hands, engravings, waveGrid, gapX, gapY, cellW, cellH, atlas, tile, handSize, handWeight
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
      dpr = Math.min(W <= 640 ? 2 : 2.5, devicePixelRatio || 1)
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
      handSize = Math.max(5, art.width / (W <= 640 ? 72 : 113))
      handWeight = W <= 640 ? 600 : 400
      ctx.font = `${handWeight} ${handSize}px ${MONO}`
      const cols = Math.max(1, Math.floor(art.width / ctx.measureText('M').width))
      const rows = Math.max(1, Math.floor(art.height / handSize))
      cellW = art.width / cols
      cellH = art.height / rows
      gapX = art.left + art.width / 2
      gapY = art.top + art.height * (GAP[1] - 198) / 420
      hands = makeHandGrid(cols, rows, W <= 640 ? 960 : 1190)
      engravings = hands.map((cells, hand) => makeEngraving(cells, hand, cols))
      waveGrid = []
      for (let y = 1; y < rows; y += 2) {
        for (let x = 1; x < cols; x += 2) {
          const seed = hash((x + y * cols) * 733 + 19)
          if (seed > 0.33) continue
          const px = art.left + (x + 0.5) * cellW
          const py = art.top + (y + 0.5) * cellH
          waveGrid.push([px, py, Math.hypot(px - gapX, py - gapY), seed])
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

    function glyph(level, x, y, color, alpha) {
      if (alpha <= 0.01) return
      const size = tile / dpr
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
      const wave = later * art.width * 0.46
      const waveWidth = Math.max(12, art.width * 0.045)
      const resonance = later < 0 ? 0 : Math.sin(Math.PI * smooth(later / 1.55))
      const breath = (1 + Math.sin(t * 1.8)) * 0.5
      const dissolve = smooth((t - DISSOLVE_AT) / (ENTER_AT - DISSOLVE_AT))
      ctx.save()
      ctx.beginPath()
      ctx.rect(art.left, art.top, art.width, art.height)
      ctx.clip()
      function drawLayer(layer, x, alpha) {
        ctx.globalAlpha = alpha * (1 - dissolve)
        ctx.drawImage(layer, x, art.top, layer.width / dpr, layer.height / dpr)
      }
      engravings.forEach((hand, h) => {
        const direction = h === 0 ? -1 : 1
        const shift = direction * art.width * 0.049 * reach
        const x = hand.x + shift
        if (t < FORM_END) {
          hand.groups.forEach((layer, i) => drawLayer(layer, x, smooth((t - 0.9 - i * 0.28) / 1.05)))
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
          const glow = resonance * 0.82
          drawLayer(hand.neutral, x, (1 - 0.24 * breath) * (1 - glow))
          drawLayer(hand.dense, x, 0.38 * breath * (1 - glow))
          if (glow > 0.01) drawLayer(hand.pulse, x, glow)
        }
      })

      if (later >= 0 && later < 1.38) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(gapX, gapY, wave + waveWidth, 0, Math.PI * 2)
        ctx.arc(gapX, gapY, Math.max(0, wave - waveWidth), 0, Math.PI * 2)
        ctx.clip('evenodd')
        engravings.forEach((hand) => drawLayer(hand.pulse, hand.x, 0.85 * (1 - later / 1.45)))
        ctx.restore()
        for (const [x, y, distance, seed] of waveGrid) {
          const crest = smooth(1 - Math.abs(distance - wave) / (waveWidth * (1 + seed * 2)))
          glyph(2 + Math.floor(seed * 18), x, y, seed < 0.19 ? 1 : 2, crest * (1 - smooth((later - 0.61) / 0.77)) * 0.86)
        }
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = red
        ctx.font = `${handWeight} ${handSize * (1.45 + 1.25 * Math.exp(-later * 7))}px ${MONO}`
        ctx.globalAlpha = 1 - smooth((later - 0.62) / 0.76)
        ctx.fillText(later < 0.19 ? '*' : '+', gapX, gapY)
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
      const step = Math.ceil((hands[0].length + hands[1].length) / max)
      blast = hands.flatMap((cells, h) => cells.filter((_, i) => i % step === 0).map((cell) => {
        const x = art.left + (cell.x + 0.5) * cellW + (h === 0 ? -1 : 1) * art.width * 0.049 * reach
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
