import { useEffect, useRef } from 'react'

// Ícone da seção em pontos, girando devagar no eixo vertical (falso 3D).
const N = 56
const RAMP = '.:-=+*#%@'
const SHAPES = {
  experience: (g) => { // maleta
    rr(g, 6, 18, 44, 30, 4); g.fill()
    g.lineWidth = 4; rr(g, 19, 10, 18, 10, 3); g.stroke()
    g.clearRect(6, 30, 44, 2)
  },
  coding: (g) => { // notebook
    rr(g, 10, 10, 36, 26, 2); g.fill()
    g.clearRect(13, 13, 30, 20)
    g.fillRect(16, 17, 14, 2); g.fillRect(19, 21, 18, 2); g.fillRect(16, 25, 10, 2)
    g.beginPath(); g.moveTo(10, 38); g.lineTo(46, 38); g.lineTo(52, 46); g.lineTo(4, 46); g.closePath(); g.fill()
  },
  design: (g) => { // pena
    g.beginPath(); g.moveTo(28, 6); g.lineTo(44, 30); g.lineTo(28, 50); g.lineTo(12, 30); g.closePath(); g.fill()
    g.clearRect(27, 22, 2, 22); g.beginPath(); g.arc(28, 22, 3, 0, 7); g.fill()
  },
  albums: (g) => { // disco
    g.beginPath(); g.arc(28, 28, 22, 0, 7); g.fill()
    g.globalCompositeOperation = 'destination-out'
    g.beginPath(); g.arc(28, 28, 5, 0, 7); g.fill()
    g.lineWidth = 1; for (let r = 9; r < 21; r += 4) { g.beginPath(); g.arc(28, 28, r, 0.3, 1.4); g.stroke() }
    g.globalCompositeOperation = 'source-over'
  },
  'home-brewery': (g) => { // garrafa
    rr(g, 24, 4, 8, 6, 1); g.fill()
    g.beginPath(); g.moveTo(24, 10); g.lineTo(32, 10); g.lineTo(33, 20); g.quadraticCurveTo(40, 24, 40, 32); g.lineTo(40, 50); g.lineTo(16, 50); g.lineTo(16, 32); g.quadraticCurveTo(16, 24, 23, 20); g.closePath(); g.fill()
    g.clearRect(18, 32, 20, 10)
  },
  games: (g) => { // controle
    rr(g, 6, 18, 44, 22, 11); g.fill()
    g.clearRect(14, 27, 10, 3); g.clearRect(17.5, 23.5, 3, 10)
    g.globalCompositeOperation = 'destination-out'
    for (const [x, y] of [[38, 25], [43, 30], [38, 34]]) { g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill() }
    g.globalCompositeOperation = 'source-over'
  },
  'energy-drinks': (g) => { // três arranhões de garra (motivo próprio), rasgados e afinando para baixo
    const claw = (x0, top, bot, w, lean) => {
      const L = [], R = []
      for (let i = 0; i <= 12; i++) {
        const t = i / 12, y = top + (bot - top) * t
        const half = (w / 2) * (1 - t * 0.85) * (1 + (i % 2 ? 0.28 : -0.12)) // borda serrilhada
        const cx = x0 + lean * t * t
        L.push([cx - half, y]); R.push([cx + half * (i % 3 ? 1 : 0.7), y])
      }
      g.beginPath(); g.moveTo(...L[0])
      for (const p of L) g.lineTo(...p)
      for (const p of R.reverse()) g.lineTo(...p)
      g.closePath(); g.fill()
    }
    claw(15, 6, 46, 8, -3); claw(28, 4, 52, 9, 0); claw(41, 6, 46, 8, 3)
  },
  favorites: (g) => { // estrela
    g.beginPath()
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 9 : 22, a = -Math.PI / 2 + (i * Math.PI) / 5; g.lineTo(28 + r * Math.cos(a), 29 + r * Math.sin(a)) }
    g.closePath(); g.fill()
  },
}
const PALETTE = {
  experience: ['#ece7dc', '#ece7dc'], coding: ['#ece7dc', '#3ddc84'], design: ['#ffc94a', '#4a7dff'],
  albums: ['#ece7dc', '#1ef2ff'], 'home-brewery': ['#ffc94a', '#ece7dc'], games: ['#ff2a4f', '#ece7dc'],
  'energy-drinks': ['#2ee98a', '#ffffff'], favorites: ['#ffc94a', '#ff2a4f'],
}

export default function SectionIcon({ id, open, className = '' }) {
  const ref = useRef(null)
  useEffect(() => {
    if (!id || !SHAPES[id]) return
    const m = document.createElement('canvas')
    m.width = m.height = N
    const mg = m.getContext('2d', { willReadFrequently: true })
    mg.fillStyle = mg.strokeStyle = '#fff'
    SHAPES[id](mg)
    const px = mg.getImageData(0, 0, N, N).data
    const thin = matchMedia('(aspect-ratio <= 1)').matches // celular: menos partículas
    const dots = []
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (px[(y * N + x) * 4 + 3] > 120 && (!thin || (x + y) % 2 === 0)) dots.push([x - N / 2, y - N / 2, Math.random()])
    const c = ref.current, g = c.getContext('2d')
    const [c0, c1] = PALETTE[id]
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf
    const draw = (now) => {
      if (!reduced) raf = requestAnimationFrame(draw)
      const dpr = Math.min(2, devicePixelRatio || 1)
      const w = c.clientWidth, h = c.clientHeight
      const width = Math.round(w * dpr), height = Math.round(h * dpr)
      if (c.width !== width || c.height !== height) { c.width = width; c.height = height }
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, w, h)
      const s = Math.min(w, h) / N
      const t = now / 1000
      const yaw = reduced ? 0.4 : Math.sin(t * 0.6) * 0.9
      const cos = Math.cos(yaw), sin = Math.sin(yaw)
      g.font = `${Math.max(7, Math.round(s * (thin ? 1.9 : 1.15)))}px ui-monospace, Menlo, Consolas, monospace`
      g.textAlign = 'center'; g.textBaseline = 'middle'
      for (const [x, y, r] of dots) {
        const z = (r - 0.5) * 6 // espessura
        const X = x * cos + z * sin, Z = -x * sin + z * cos
        const p = 1 + Z / 90
        const flick = reduced ? 0.78 : 0.55 + 0.45 * Math.sin(t * 3 + r * 40)
        g.globalAlpha = flick
        const ty = (y + N / 2) / N
        g.fillStyle = id === 'energy-drinks' ? mix(c0, c1, Math.min(1, Math.max(0, (ty - 0.35) / 0.55))) : ty + r * 0.3 > 0.75 ? c1 : c0
        // cada partícula é um caractere: densidade pela profundidade (perto = denso)
        const k = Math.min(RAMP.length - 1, Math.max(0, Math.round(((Z + 4) / 8) * (RAMP.length - 1) * flick)))
        g.fillText(RAMP[k], w / 2 + X * s * p, h / 2 + y * s * p)
      }
      g.globalAlpha = 1
    }
    const observer = reduced ? new ResizeObserver(() => draw(0)) : null
    observer?.observe(c)
    if (!reduced) raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); observer?.disconnect() }
  }, [id])
  return <canvas ref={ref} className={`section-icon${open ? ' section-icon--open' : ''} ${className}`} aria-hidden="true" />
}

function rr(g, x, y, w, h, r) {
  g.beginPath(); g.roundRect(x, y, w, h, r)
}

// verde -> branco em degradê (energy-drinks)
function mix(a, b, t) {
  const h = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16)
  return `rgb(${[0, 1, 2].map((i) => Math.round(h(a, i) + (h(b, i) - h(a, i)) * t)).join(',')})`
}
