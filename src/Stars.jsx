import { useEffect, useRef } from 'react'

// Campo de estrelas em caracteres: maioria pontos, alguns glifos e poucos coloridos.
// Cintilam devagar e seguem o ponteiro com paralaxe leve.
const CHARS = '..........::::-=+*#%@' // só ASCII (sem ponto redondo)
const DARK_COLORS = ['#ece7dc', '#1ef2ff', '#ff2a4f', '#e83550', '#ffc94a']
const LIGHT_COLORS = ['#443637', '#76545a', '#bc0319', '#65434b', '#50383d']

export default function Stars({ light }) {
  const ref = useRef(null)
  const colors = useRef(DARK_COLORS)
  colors.current = light ? LIGHT_COLORS : DARK_COLORS
  useEffect(() => {
    const c = ref.current
    const g = c.getContext('2d')
    let W, H, stars, raf
    let px = 0, py = 0, tx = 0, ty = 0
    let warp = null // zoom de entrar num planeta: estrelas passam em velocidade a partir dele
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const build = () => {
      const dpr = Math.min(2, devicePixelRatio || 1)
      W = innerWidth; H = innerHeight
      c.width = W * dpr; c.height = H * dpr
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      const n = Math.round((W * H) / (W / H <= 1 ? 2400 : 1500)) // menos no celular
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * W, y: Math.random() * H, z: 0.2 + Math.random() * 0.8,
        ch: CHARS[Math.floor(Math.random() * CHARS.length)],
        col: Math.random() < 0.12 ? 1 + Math.floor(Math.random() * 4) : 0,
        tw: Math.random() * 6.28, sp: 0.4 + Math.random() * 1.6,
      }))
    }
    const move = (e) => { tx = (e.clientX / W - 0.5) * 2; ty = (e.clientY / H - 0.5) * 2 }
    const draw = (now) => {
      raf = requestAnimationFrame(draw)
      px += (tx - px) * 0.04; py += (ty - py) * 0.04
      g.clearRect(0, 0, W, H)
      g.textBaseline = 'middle'; g.textAlign = 'center'
      const t = now / 1000
      let w = 0
      if (warp) {
        const u = (now - warp.t0) / warp.dur
        if (u >= 1 || u < 0) warp = null
        else w = Math.sin(Math.PI * u) // sobe e volta: no fim as estrelas estão no lugar
      }
      for (const s of stars) {
        const a = reduced ? 0.5 : 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * s.sp + s.tw))
        g.globalAlpha = a * s.z
        g.fillStyle = colors.current[s.col]
        g.font = `${Math.round(7 + s.z * 6)}px ui-monospace, Menlo, Consolas, monospace`
        let x = s.x - px * 12 * s.z, y = s.y - py * 12 * s.z
        if (w) {
          const dx = x - warp.x, dy = y - warp.y, k = w * (0.18 + 0.7 * s.z)
          x += dx * k; y += dy * k
          for (let j = 1; j <= 3; j++) { // rastro ASCII na direção da viagem
            g.globalAlpha = a * s.z * w * (1 - j * 0.28)
            g.fillText(j === 1 ? ':' : '.', x - dx * k * 0.22 * j, y - dy * k * 0.22 * j)
          }
          g.globalAlpha = a * s.z
        }
        g.fillText(s.ch, x, y)
      }
      g.globalAlpha = 1
    }
    const onWarp = (e) => { if (!reduced) warp = { ...e.detail, t0: performance.now() } }
    build()
    raf = requestAnimationFrame(draw)
    addEventListener('resize', build)
    addEventListener('pointermove', move)
    addEventListener('planet-warp', onWarp)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', build); removeEventListener('pointermove', move); removeEventListener('planet-warp', onWarp) }
  }, [])
  return <canvas ref={ref} className="stars-canvas" aria-hidden="true" />
}
