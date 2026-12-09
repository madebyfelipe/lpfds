import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { MEDIA } from './data'
import { drawItem, itemAspect } from './art'

// Anel de itens em volta de uma esfera brilhante (home). Ao abrir uma seção o anel
// cresce, desce e some; ao voltar, refaz o caminho. Retrato: casca esférica.
const MIN_CARDS = 44

export default function Scene({ open, onPick }) {
  const host = useRef(null)
  const openRef = useRef(open)
  const pickRef = useRef(onPick)
  openRef.current = open
  pickRef.current = onPick

  useEffect(() => {
    const el = host.current
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(2, devicePixelRatio))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    el.appendChild(renderer.domElement)
    // esfera e halo em ASCII: camada 2D por cima do WebGL, presa à posição 3D da esfera
    const ascii = document.createElement('canvas')
    ascii.style.cssText = 'position:absolute;inset:0;pointer-events:none'
    el.appendChild(ascii)
    const ag = ascii.getContext('2d')
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
    const group = new THREE.Group()
    scene.add(group)

    // esfera + halo
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.32, 48, 32), new THREE.MeshStandardMaterial({ color: '#f4f2ee', roughness: 0.55, emissive: '#3a3a3a' }))
    sphere.material.visible = false // só marca a posição; o desenho é o ASCII
    scene.add(sphere)
    scene.add(new THREE.AmbientLight('#ffffff', 0.55))
    const key = new THREE.DirectionalLight('#ffffff', 2.2)
    key.position.set(-2, 3, 4)
    scene.add(key)
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55 }))
    halo.scale.set(2.2, 2.2, 1)
    halo.material.visible = false
    scene.add(halo)

    // cartas
    const items = []
    while (items.length < MIN_CARDS) items.push(...MEDIA)
    const textures = new Map()
    const loader = new THREE.TextureLoader()
    const imageLoader = new THREE.ImageLoader()
    const cards = items.map((item, i) => {
      if (!textures.has(item.id)) {
        const fallback = item.fallbackImage ? () => imageLoader.load(item.fallbackImage, (image) => {
          t.image = image
          t.needsUpdate = true
        }) : undefined
        const t = item.image ? loader.load(item.image, undefined, undefined, fallback) : new THREE.CanvasTexture(drawItem(item, 256))
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 4
        textures.set(item.id, t)
      }
      const tex = textures.get(item.id)
      const aspect = itemAspect(item)
      const size = item.kind === 'can' ? 0.6 : 0.72 // lado médio; a proporção vem do item
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(size * Math.sqrt(aspect), size / Math.sqrt(aspect)),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false }),
      )
      mesh.userData = { item, i, jitter: [Math.random(), Math.random(), Math.random()] }
      group.add(mesh)
      return mesh
    })

    let portrait = false
    const layout = () => {
      const w = el.clientWidth, h = el.clientHeight
      renderer.setSize(w, h)
      const dpr = Math.min(2, devicePixelRatio || 1)
      ascii.width = w * dpr; ascii.height = h * dpr; ascii.style.width = `${w}px`; ascii.style.height = `${h}px`
      ag.setTransform(dpr, 0, 0, dpr, 0, 0)
      camera.aspect = w / h
      portrait = w / h <= 1
      if (portrait) camera.position.set(0, 0, 12.5)
      else camera.position.set(0, 3.1, 10.2)
      camera.lookAt(0, portrait ? 0 : 0.15, 0)
      camera.updateProjectionMatrix()
      const n = cards.length
      cards.forEach((m, i) => {
        const [a, b, c] = m.userData.jitter
        if (portrait) {
          // casca esférica (espiral de Fibonacci) com raio variando
          const y = 1 - (2 * (i + 0.5)) / n
          const r = Math.sqrt(1 - y * y)
          const th = i * 2.399963
          const R = 3.4 + c * 1.6
          m.position.set(Math.cos(th) * r * R * 0.62, y * R * 1.05, Math.sin(th) * r * R * 0.62)
        } else {
          const th = (i / n) * Math.PI * 2 + (a - 0.5) * 0.08
          const R = 3.9 + (c - 0.5) * 0.5
          m.position.set(Math.cos(th) * R, (b - 0.5) * 0.7, Math.sin(th) * R)
        }
        m.lookAt(m.position.x * 2, m.position.y, m.position.z * 2) // de frente para fora
      })
    }
    layout()

    // estado animado
    const st = { k: openRef.current ? 1 : 0, spin: 0, vel: 0.06, drag: null, hover: null, last: performance.now() }
    const ray = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    const hit = (e) => {
      const r = el.getBoundingClientRect()
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      return ray.intersectObjects(cards, false)[0]?.object ?? null
    }
    const down = (e) => { if (openRef.current) return; st.drag = { x: e.clientX, moved: 0, t: performance.now() } }
    const move = (e) => {
      if (openRef.current) return
      if (st.drag) {
        const dx = e.clientX - st.drag.x
        st.drag.x = e.clientX
        st.drag.moved += Math.abs(dx)
        st.vel = (dx / el.clientWidth) * 6 / Math.max(0.016, (performance.now() - st.drag.t) / 1000)
        st.drag.t = performance.now()
        st.spin += (dx / el.clientWidth) * 4
      }
      if (e.pointerType !== 'touch') {
        st.hover = hit(e)
        el.style.cursor = st.hover ? 'pointer' : st.drag ? 'grabbing' : 'grab'
      }
    }
    const up = (e) => {
      if (!st.drag) return
      const clicked = st.drag.moved < 6
      st.drag = null
      if (clicked) {
        const m = hit(e)
        if (m) pickRef.current?.(m.userData.item)
      }
    }
    el.addEventListener('pointerdown', down)
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const RAMP = ' .:-=+*#%@'
    const v = new THREE.Vector3(), edge = new THREE.Vector3()
    const drawOrb = (t, alpha) => {
      const w = el.clientWidth, h = el.clientHeight
      ag.clearRect(0, 0, w, h)
      if (alpha < 0.02) return
      v.copy(sphere.position).project(camera)
      edge.copy(sphere.position).addScaledVector(camera.up, 0.32 * sphere.scale.x).project(camera)
      const cx = (v.x + 1) / 2 * w, cy = (1 - v.y) / 2 * h
      const r = Math.abs(edge.y - v.y) / 2 * h
      const ch = portrait ? 8 : 7, cw = ch * 0.6
      ag.font = `${ch}px ui-monospace, Menlo, Consolas, monospace`
      ag.textBaseline = 'middle'; ag.textAlign = 'center'
      const R = r * 2.8
      const spin = reduced ? 0 : t * 0.6
      for (let y = -R; y <= R; y += ch) for (let x = -R; x <= R; x += cw) {
        const d = Math.hypot(x, y)
        if (d > R) continue
        const hsh = Math.abs(Math.sin((x * 12.9898 + y * 78.233) * 0.0137) * 43758.5453) % 1
        let c, a
        if (d <= r) {
          // esfera: luz lambert de cima/esquerda + faixas de longitude girando
          const nx = x / r, ny = y / r, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))
          const lit = Math.max(0, -0.45 * nx - 0.55 * ny + 0.7 * nz)
          const lon = Math.atan2(nx, nz) + spin
          const band = 0.85 + 0.15 * Math.sin(lon * 5)
          c = RAMP[Math.max(1, Math.round((0.25 + 0.75 * lit * band) * (RAMP.length - 1)))]
          a = 1
        } else {
          // halo: caracteres esparsos que somem com a distância e cintilam
          const fall = (1 - (d - r) / (R - r)) ** 2
          if (hsh > fall * 0.9) continue
          c = RAMP[1 + Math.floor(hsh * 3)]
          a = fall * (0.5 + 0.5 * Math.sin(t * 2 + hsh * 20))
        }
        ag.globalAlpha = a * alpha
        ag.fillStyle = '#f4f2ee'
        ag.fillText(c, cx + x, cy + y)
      }
      ag.globalAlpha = 1
    }
    let raf, visible = true
    const tick = (now) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - st.last) / 1000)
      st.last = now
      const target = openRef.current ? 1 : 0
      st.k = reduced ? target : st.k + (target - st.k) * (1 - Math.exp(-dt * 3.2))
      if (!st.drag) {
        st.vel += (0.06 - st.vel) * (1 - Math.exp(-dt * 1.5))
        if (!reduced) st.spin += st.vel * dt
      }
      group.rotation.y = st.spin
      const k = st.k
      // saída: cresce, desce e apaga
      group.scale.setScalar(1 + k * 0.7)
      group.position.y = -k * (portrait ? 4 : 3.2)
      sphere.position.y = halo.position.y = -k * (portrait ? 3 : 2.3)
      const fade = Math.max(0, 1 - k * 1.25)
      cards.forEach((m) => {
        m.material.opacity = fade * (m === st.hover ? 1 : 0.95)
        m.scale.setScalar((portrait ? 0.62 : 1) * (m === st.hover ? 1.12 : 1))
      })
      sphere.visible = halo.visible = k < 0.98
      sphere.scale.setScalar(1 - k * 0.6)
      halo.material.opacity = 0.55 * (1 - k)
      group.visible = fade > 0.001
      const nextVisible = group.visible || sphere.visible
      if (visible || nextVisible) {
        renderer.render(scene, camera)
        drawOrb(now / 1000, 1 - k)
      }
      visible = nextVisible
    }
    raf = requestAnimationFrame(tick)
    const ro = new ResizeObserver(layout)
    ro.observe(el)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      el.removeEventListener('pointerdown', down)
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      textures.forEach((t) => t.dispose())
      renderer.dispose()
      el.innerHTML = ''
    }
  }, [])

  return <div ref={host} className="scene-canvas" style={{ pointerEvents: open ? 'none' : 'auto' }} />
}

function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, 'rgba(255,255,255,0.9)')
  r.addColorStop(0.25, 'rgba(255,255,255,0.25)')
  r.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}
