import { HAND_LUMA, HAND_TONES } from './intro-hands-data'

export const CONTACT_AT = 4.08
const ENTER_FROM_CORNER = 0.78
const HAND_FONT = 'ui-monospace, Menlo, Consolas, monospace'
const ROUNDED_GLYPHS = ['.', '.:', ':o', '-:o', '=oo', '+oo', 'ooO', 'Oo0', 'O08', '08&', '8@&', '@#8', '@#%']
const SOURCE_TIP = [599, 174]
const SOURCE_ANGLE = -0.185
const SOURCE_COS = Math.cos(SOURCE_ANGLE)
const SOURCE_SIN = Math.sin(SOURCE_ANGLE)
const clamp = (value) => Math.max(0, Math.min(1, value))
const smooth = (value) => {
  const t = clamp(value)
  return t * t * (3 - 2 * t)
}
const noise = (i) => ((Math.imul(i ^ (i >>> 16), 0x45d9f3b) >>> 0) % 8191) / 8191

const tones = HAND_LUMA.map((row) => Uint8Array.from(row, (char) => HAND_TONES.indexOf(char)))
const cols = tones[0].length
const rows = tones.length

function sourceTone(x, y, side) {
  if ((x - SOURCE_TIP[0]) * side < 0 || x < 0 || x >= 1200 || y < 0 || y >= 400) return 0
  return tones[Math.floor(y * rows / 400)][Math.floor(x * cols / 1200)]
}

export function makeHands(host, W, H, dpr, light, columnGlyphs) {
  const compact = W <= 640
  const gapX = W * 0.5
  const gapY = H * 0.48
  const cellW = compact ? 4.25 : 6
  const cellH = compact ? 4.75 : 6.5
  const fontSize = compact ? 6.6 : 8.7
  const across = Math.min(1.38, Math.max(0.47, (compact ? W : Math.min(W, H * 1.7)) / (compact ? 625 : 1130)))
  const ink = light ? '#211b21' : '#f5f5f5'
  const red = light ? '#d80f2a' : '#ff2a4f'

  const hands = [-1, 1].map((side, handIndex) => {
    const depth = side < 0 ? H - gapY : gapY
    const length = Math.hypot(W / 2, depth)
    const along = length / 500
    const ux = side * W / (2 * length)
    const uy = -side * depth / length
    const sample = (u, v) => {
      const s = u * side / along
      const t = v / across
      return sourceTone(SOURCE_TIP[0] + s * SOURCE_COS - t * SOURCE_SIN,
        SOURCE_TIP[1] + s * SOURCE_SIN + t * SOURCE_COS, side)
    }
    const [left, top, right, bottom] = side < 0 ? [0, 125, 599, 365] : [599, 0, 1200, 280]
    const bounds = [[left, top], [left, bottom], [right, top], [right, bottom]].map(([x, y]) => {
      const dx = x - SOURCE_TIP[0], dy = y - SOURCE_TIP[1]
      const u = (dx * SOURCE_COS + dy * SOURCE_SIN) * along * side
      const v = (-dx * SOURCE_SIN + dy * SOURCE_COS) * across
      return [gapX + u * ux - v * uy * side, gapY + u * uy + v * ux * side]
    })
    const x0 = Math.floor(Math.max(-24, Math.min(...bounds.map(([x]) => x))) / cellW) * cellW
    const y0 = Math.floor(Math.max(-24, Math.min(...bounds.map(([, y]) => y))) / cellH) * cellH
    const x1 = Math.min(W + 24, Math.max(...bounds.map(([x]) => x)))
    const y1 = Math.min(H + 24, Math.max(...bounds.map(([, y]) => y)))
    const makeLayer = (left, top, width, height, color) => {
      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil(width * dpr)
      canvas.height = Math.ceil(height * dpr)
      canvas.style.left = `${left - x0}px`
      canvas.style.top = `${top - y0}px`
      canvas.style.width = `${canvas.width / dpr}px`
      canvas.style.height = `${canvas.height / dpr}px`
      const context = canvas.getContext('2d')
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.font = `500 ${fontSize}px ${HAND_FONT}`
      context.textAlign = 'center'
      context.textBaseline = 'middle'
      context.fillStyle = color
      return context
    }
    const mono = makeLayer(x0, y0, x1 - x0, y1 - y0, ink)
    const bandWidth = length * 0.105
    const bands = Array.from({ length: 13 }, () => [])

    for (let y = y0 + cellH / 2; y < y1; y += cellH) {
      for (let x = x0 + cellW / 2; x < x1; x += cellW) {
        const dx = x - gapX, dy = y - gapY
        const u = dx * ux + dy * uy
        const v = (dy * ux - dx * uy) * side
        const first = sample(u, v)
        const other = sample(u + cellW * 0.25, v - cellH * 0.25)
        const tone = ((first & 31) * 0.73 + (other & 31) * 0.27) / 31
        if (tone < 0.052) continue
        const grain = noise(Math.round(x * 307 + y * 109))
        const density = Math.round(clamp(tone + (grain - 0.5) * 0.1) * (ROUNDED_GLYPHS.length - 1))
        const options = ROUNDED_GLYPHS[density]
        const char = options[Math.floor(grain * options.length)]
        const alpha = 0.13 + 0.87 * tone ** 0.66
        mono.globalAlpha = alpha
        if (first & 32 && grain > 0.70) mono.fillStyle = red
        mono.fillText(char, x - x0, y - y0)
        mono.fillStyle = ink
        const band = Math.max(0, Math.min(bands.length - 1, Math.round(u / bandWidth)))
        bands[band].push({ x, y, char, alpha: Math.min(1, alpha + 0.17) })
      }
    }

    const streams = Array.from({ length: compact ? 39 : 72 }, (_, i) => {
      const seed = (i + 1) * 31 + handIndex * 879
      return {
        head: noise(seed * 7) * length * 1.27,
        speed: (0.24 + noise(seed * 13) * 0.48) * length,
        lane: (noise(seed * 17) - 0.47) * 320 * across,
        seed,
      }
    })
    const wrapper = document.createElement('div')
    wrapper.className = 'name-intro__hand'
    wrapper.style.left = `${x0}px`
    wrapper.style.top = `${y0}px`
    wrapper.style.width = `${mono.canvas.width / dpr}px`
    wrapper.style.height = `${mono.canvas.height / dpr}px`
    wrapper.append(mono.canvas)
    // Keep each band tight so the moving red pulse only composites a few small textures.
    const pulses = bands.flatMap((cells, band) => {
      if (!cells.length) return []
      const xs = cells.map(({ x }) => x)
      const ys = cells.map(({ y }) => y)
      const left = Math.min(...xs) - cellW, top = Math.min(...ys) - cellH
      const pulse = makeLayer(left, top, Math.max(...xs) - left + cellW, Math.max(...ys) - top + cellH, red)
      for (const { x, y, char, alpha } of cells) {
        pulse.globalAlpha = alpha
        pulse.fillText(char, x - left, y - top)
      }
      pulse.canvas.style.opacity = '0'
      pulse.canvas.className = 'name-intro__hand-pulse'
      wrapper.append(pulse.canvas)
      return [{ canvas: pulse.canvas, distance: band * bandWidth, opacity: 0 }]
    })
    return { ux, uy, side, length, x0, y0, base: mono.canvas, wrapper, pulses, streams, sample }
  })

  const overlay = document.createElement('canvas')
  overlay.className = 'name-intro__hand-effects'
  const effectScale = compact ? 1 : 0.8
  overlay.width = Math.round(W * effectScale)
  overlay.height = Math.round(H * effectScale)
  overlay.style.width = `${W}px`
  overlay.style.height = `${H}px`
  const ctx = overlay.getContext('2d')
  ctx.setTransform(effectScale, 0, 0, effectScale, 0, 0)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  host.style.visibility = 'hidden'
  host.style.transformOrigin = `${gapX}px ${gapY}px`
  host.replaceChildren(...hands.map(({ wrapper }) => wrapper), overlay)

  const radius = Math.min(H, W) * 0.18
  const halo = ctx.createRadialGradient(gapX, gapY, 0, gapX, gapY, radius)
  halo.addColorStop(0, red)
  halo.addColorStop(0.24, `${red}7d`)
  halo.addColorStop(1, `${red}00`)
  const burst = Array.from({ length: compact ? 125 : 200 }, (_, i) => {
    const angle = i * 2.399963
    const speed = (0.37 + 0.18 * noise(i * 661 + 6)) * Math.hypot(W, H)
    const seed = noise(i * 483 + 7)
    return { i, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, seed, scale: 1 + Math.floor(seed * 4) * 0.4 }
  }).sort((a, b) => a.scale - b.scale)

  let stampSize = 0
  const stamp = (char, x, y, color, opacity, scale = 1) => {
    if (opacity <= 0.015 || x < -30 || y < -30 || x > W + 30 || y > H + 30) return
    const size = Math.round(fontSize * scale)
    if (size !== stampSize) {
      ctx.font = `600 ${size}px ${HAND_FONT}`
      stampSize = size
    }
    ctx.globalAlpha = opacity
    ctx.fillStyle = color
    ctx.fillText(char, x, y)
  }

  return (time, fade, reduced, target) => {
    if (time < ENTER_FROM_CORNER) return
    const t = time - ENTER_FROM_CORNER
    const later = time - CONTACT_AT
    const close = clamp((time - 2.44) / (CONTACT_AT - 2.44)) ** 2.2
    const entrance = 1 - smooth(t / 2.05)
    const breath = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.4)
    const zoom = reduced ? 1 : 1.008 + 0.024 * smooth(t / 4.2) + 0.008 * Math.sin(t * 0.93)
    const panX = reduced ? 0 : 3.2 * Math.sin(t * 1.1)
    const panY = reduced ? 0 : 2.7 * Math.sin(t * 1.43)
    const tick = Math.floor(time * 22)
    const sparkActive = !reduced && later >= 0 && later < 1.6

    if (target) {
      target.save()
      target.translate(gapX + panX, gapY + panY)
      target.scale(zoom, zoom)
      target.translate(-gapX, -gapY)
      target.globalAlpha = (0.9 + 0.10 * breath) * fade
    } else {
      host.style.visibility = 'visible'
      host.style.opacity = fade
      host.style.transform = `translate3d(${panX}px, ${panY}px, 0) scale(${zoom})`
      ctx.clearRect(0, 0, W, H)
    }

    for (const hand of hands) {
      const { ux, uy, side, length, x0, y0, base, wrapper, pulses, streams, sample } = hand
      const tremble = reduced ? 0 : Math.sin(t * 32 + side * 1.5) * Math.sin(close * Math.PI)
      const slide = reduced ? 0 : length * (1.04 * entrance + 0.082 * (1 - close)) + tremble * 1.9
      const recoil = sparkActive ? Math.sin(later * 25) * Math.exp(-later * 8) * 5.5 : 0
      const dx = (slide + recoil) * ux - tremble * uy
      const dy = (slide + recoil) * uy + tremble * ux
      if (target) {
        target.drawImage(base, x0 + dx, y0 + dy, base.width / dpr, base.height / dpr)
        continue
      }
      wrapper.style.opacity = 0.9 + 0.10 * breath
      wrapper.style.transform = `translate3d(${dx}px, ${dy}px, 0)`
      if (reduced) continue

      for (const { head, speed, lane, seed } of streams) {
        const travel = t * speed - head
        const span = length * 1.27
        const u0 = span - ((travel % span + span) % span)
        for (let j = 0; j < 3; j++) {
          const u = u0 + j * cellW * 1.45
          const v = lane + Math.sin(u / length * 5 + seed) * across * 12
          const tone = sample(u, v) & 31
          if (tone < 3) continue
          const x = gapX + dx + ux * u - uy * side * v
          const y = gapY + dy + uy * u + ux * side * v
          if (x < 0 || y < 0 || x > W || y > H) continue
          const flicker = noise(seed + j * 23 + tick * 79)
          const char = ROUNDED_GLYPHS[Math.min(12, 3 + (tone >> 2))][0]
          const alpha = (0.24 + flicker * 0.48) * (1 - j * 0.22) * (later < 0 ? 1 : 0.55)
          stamp(char, x, y, seed % 5 === 1 ? red : ink, alpha)
        }
      }

      const crest = later * length * 1.4
      const pulseFade = sparkActive && later < 1.02 ? 1 - smooth((later - 0.68) / 0.34) : 0
      for (const pulse of pulses) {
        const opacity = smooth(1 - Math.abs(pulse.distance - crest) / (length * 0.25)) * pulseFade
        if (opacity === pulse.opacity) continue
        pulse.opacity = opacity
        pulse.canvas.style.opacity = opacity
      }
    }

    if (target) {
      target.restore()
      return
    }
    if (sparkActive) {
      const flash = Math.exp(-later * 11)
      ctx.globalAlpha = flash * 0.61 + Math.exp(-later * 3.7) * 0.22
      ctx.fillStyle = halo
      ctx.fillRect(gapX - radius, gapY - radius, radius * 2, radius * 2)
      ctx.globalAlpha = flash * 0.09
      ctx.fillStyle = red
      ctx.fillRect(-8, -8, W + 16, H + 16)
      for (const { i, vx, vy, seed, scale } of burst) {
        const age = later - (i % 4 === 0 ? seed * 0.24 : 0)
        if (age < 0) continue
        const travel = age + 0.012
        const alpha = (0.52 + seed * 0.46) * (1 - smooth((age - 0.22) / 1.12))
        const char = columnGlyphs[(i + (tick >> 1)) % columnGlyphs.length]
        stamp(char, gapX + vx * travel, gapY + vy * travel, red, alpha, scale)
      }
      const core = Math.exp(-later * 3.3)
      stamp('+', gapX, gapY, red, core, 4.7 + flash * 3.8)
      for (let i = 0; i < 4; i++) {
        const spread = (8 + later * 79) * (compact ? 0.68 : 1)
        const x = gapX + (i & 1 ? -spread : spread)
        const y = gapY + (i & 2 ? -spread : spread)
        stamp(i === 0 || i === 3 ? '\\' : '/', x, y, red, core * 0.9, 1.4 + flash)
      }
      stamp('+', gapX, gapY, ink, Math.exp(-later * 4.2), 2.2 + flash * 1.5)
    }
  }
}
