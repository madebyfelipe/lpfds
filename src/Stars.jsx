import { useEffect, useRef } from 'react'

// Campo de estrelas em caracteres: maioria pontos, alguns glifos e poucos coloridos.
// Cintilam devagar e seguem o ponteiro com paralaxe leve.
const CHARS = '..........::::-=+*#%@' // só ASCII (sem ponto redondo)
const DARK_COLORS = ['#ece7dc', '#1ef2ff', '#ff2a4f', '#3ddc84', '#ffc94a']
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
      for (const s of stars) {
        const a = reduced ? 0.5 : 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * s.sp + s.tw))
        g.globalAlpha = a * s.z
        g.fillStyle = colors.current[s.col]
        g.font = `${Math.round(7 + s.z * 6)}px ui-monospace, Menlo, Consolas, monospace`
        g.fillText(s.ch, s.x - px * 12 * s.z, s.y - py * 12 * s.z)
      }
      g.globalAlpha = 1
    }
    build()
    raf = requestAnimationFrame(draw)
    addEventListener('resize', build)
    addEventListener('pointermove', move)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', build); removeEventListener('pointermove', move) }
  }, [])
  return <canvas ref={ref} className="stars-canvas" aria-hidden="true" />
}
