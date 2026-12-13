import { useEffect, useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { MEDIA } from './data'
import { drawItem, itemAspect } from './art'
import { mediaThumbnail } from './media-thumbnail.js'

// Anel de itens em volta de uma esfera brilhante (home). Ao abrir uma seção o anel
// cresce, desce e some; ao voltar, refaz o caminho. Retrato: casca esférica.
const MIN_CARDS = 44

export default function Scene({ open, paused, onPick, light }) {
  const host = useRef(null)
  const openRef = useRef(open)
  const pickRef = useRef(onPick)
  const lightRef = useRef(light)
  const pausedRef = useRef(paused)
  const syncLoop = useRef(null)
  openRef.current = open
  pickRef.current = onPick
  lightRef.current = light
  pausedRef.current = paused
  useLayoutEffect(() => { syncLoop.current?.() }, [open, paused, light])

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
    let lightPalette = lightRef.current
    const loader = new THREE.TextureLoader()
    const imageLoader = new THREE.ImageLoader()
    const cards = items.map((item, i) => {
      if (!textures.has(item.id)) {
        const fallback = item.fallbackImage ? () => imageLoader.load(item.fallbackImage, (image) => {
          t.image = image
          t.needsUpdate = true
        }) : undefined
        const source = mediaThumbnail(item)
        const t = source ? loader.load(source, undefined, undefined, fallback) : new THREE.CanvasTexture(drawItem(item, 256, lightPalette))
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
      mesh.userData = { item, i, mi: MEDIA.indexOf(item), jitter: [Math.random(), Math.random(), Math.random()] }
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
        m.userData.slot = m.position.clone(); m.userData.slotQ = m.quaternion.clone()
        m.userData.gh = m.geometry.parameters.height
      })
    }
    layout()

    // estado animado
    const st = { k: openRef.current ? 1 : 0, spin: 0, vel: 0.06, drag: null, hover: null, last: performance.now(),
      target: openRef.current ? 1 : 0, phase: openRef.current ? 'strip' : document.querySelector('.name-intro') ? 'wait' : 'ring', t0: 0, end: 0 }
    const ray = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    const hit = (e) => {
      const r = el.getBoundingClientRect()
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      if (st.phase !== 'ring') return null // card em voo não recebe clique
      return ray.intersectObjects(cards, false)[0]?.object ?? null
    }
    // No toque, cada posição do anel tem um encaixe; mouse mantém o giro livre.
    const detent = Math.PI * 2 / MEDIA.length
    const down = (e) => {
      if (openRef.current || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return
      st.detentTarget = null
      st.drag = { x: e.clientX, moved: 0, t: performance.now(), spin: st.spin, travel: 0,
        detented: portrait && e.pointerType === 'touch' && !reduced }
    }
    const move = (e) => {
      if (openRef.current) return
      if (st.drag) {
        const dx = e.clientX - st.drag.x
        st.drag.x = e.clientX
        st.drag.moved += Math.abs(dx)
        st.vel = (dx / el.clientWidth) * 6 / Math.max(0.016, (performance.now() - st.drag.t) / 1000)
        st.drag.t = performance.now()
        if (st.drag.detented) {
          st.drag.travel += (dx / el.clientWidth) * 3.2
          const spin = st.drag.spin + st.drag.travel
          st.spin = spin - 0.52 * detent / (2 * Math.PI) * Math.sin(spin * 2 * Math.PI / detent)
        } else st.spin += (dx / el.clientWidth) * 4
      }
      if (e.pointerType !== 'touch') {
        st.hover = hit(e)
        el.style.cursor = st.hover ? 'var(--cursor-pointer, pointer)' : st.drag ? 'grabbing' : 'grab'
      }
    }
    const up = (e) => {
      if (!st.drag) return
      const clicked = st.drag.moved < 6
      if (!clicked && st.drag.detented) {
        st.detentTarget = Math.round(st.spin / detent) * detent
        st.vel = 0
      }
      st.drag = null
      if (clicked) {
        const m = hit(e)
        if (m) pickRef.current?.(m.userData.item)
      }
    }
    const cancelDrag = () => { st.drag = null }
    el.addEventListener('pointercancel', cancelDrag)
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
        ag.fillStyle = lightPalette ? (d <= r ? '#39282d' : '#bc0319') : '#f4f2ee'
        ag.fillText(c, cx + x, cy + y)
      }
      ag.globalAlpha = 1
    }
    // ---------- voo dos cards (medido no original quadro a quadro) ----------
    // abrir seção: anel cresce e inclina (0–0,75 s), cards soltam em 0,55 s e voam em arco até a
    // miniatura deles na faixa (0,6 s cada, escalonados 0,3 s da esquerda p/ direita).
    // voltar: cards saem da faixa (0,3–0,65 s, esquerda primeiro), voam 0,7 s até o anel,
    // que ainda está grande e inclinado e assenta entre 0,65 s e 1,3 s.
    const DETACH = 0.55, OUT_D = 0.6, OUT_SPREAD = 0.3, IN_D = 0.7, SETTLE = [0.65, 1.3]
    const easeIO = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2)
    const c01 = (x) => Math.min(1, Math.max(0, x))
    const D = 7 // plano (distância da câmera) onde a faixa é projetada no 3D
    const tmp = new THREE.Vector3(), mid = new THREE.Vector3(), gq = new THREE.Quaternion(), wq = new THREE.Quaternion()
    // miniatura pelo id: a faixa só mostra a seção aberta, os outros cards saem de cena
    const stripRect = (m) => document.querySelector(`.strip__item[data-id="${m.userData.item.id}"]`)?.getBoundingClientRect()
    const screenToWorld = (x, y, out) => {
      const r = el.getBoundingClientRect()
      ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      return out.copy(ray.ray.origin).addScaledVector(ray.ray.direction, D)
    }
    const pxToWorld = (px) => (px / el.clientHeight) * 2 * D * Math.tan((camera.fov * Math.PI) / 360)
    const camQ = () => camera.quaternion
    const start = (phase, now) => {
      st.phase = reduced ? (phase === 'out' ? 'strip' : 'ring') : phase
      st.t0 = now
      if (st.phase !== 'in') return
      // ponto de partida: miniatura na faixa (voltando de uma seção) ou abaixo da tela (entrada)
      const W = el.clientWidth, H = el.clientHeight, fromStrip = !!document.querySelector('.strip__item')
      let last = 0
      cards.forEach((m, i) => {
        const ud = m.userData
        const r = fromStrip && st.came === 'strip' ? stripRect(m) : null
        const x = r ? r.left + r.width / 2 : ((i + 0.5) / cards.length) * W
        const y = r ? r.top + r.height / 2 : H + 90
        const hpx = r ? r.height : 90
        ud.from = screenToWorld(x, y, ud.from ?? new THREE.Vector3()).clone()
        ud.fromQ = camQ().clone()
        ud.fromS = pxToWorld(hpx) / ud.gh
        ud.s = 0.3 + 0.35 * c01(x / W)
        ud.d = IN_D
        last = Math.max(last, ud.s + ud.d)
      })
      st.end = Math.max(last, SETTLE[1])
    }
    // posição/orientação/escala em coordenadas de mundo -> locais do grupo
    const place = (m, world, q, s) => {
      m.position.copy(group.worldToLocal(tmp.copy(world)))
      group.getWorldQuaternion(gq)
      m.quaternion.copy(gq.invert().multiply(q))
      m.scale.setScalar(s / group.scale.x)
    }
    const bezier = (p0, p2, lift, e, out) => {
      mid.copy(p0).lerp(p2, 0.5).add(lift)
      const u = 1 - e
      return out.copy(p0).multiplyScalar(u * u).addScaledVector(mid, 2 * u * e).addScaledVector(p2, e * e)
    }
    const LIFT_OUT = new THREE.Vector3(0.6, 1.2, 1.4), LIFT_IN = new THREE.Vector3(0.8, 1.8, 1.2)
    const onIntro = () => { if (st.phase === 'wait') start('in', performance.now()) }
    addEventListener('intro-enter', onIntro)

    let raf, visible = true
    const tick = (now) => {
      if (lightPalette !== lightRef.current) {
        lightPalette = lightRef.current
        for (const item of MEDIA) {
          if (item.image) continue
          const texture = textures.get(item.id)
          texture.image = drawItem(item, 256, lightPalette)
          texture.needsUpdate = true
        }
      }
      const dt = Math.min(0.05, (now - st.last) / 1000)
      st.last = now
      const target = openRef.current ? 1 : 0
      if (target !== st.target) {
        st.came = st.phase === 'strip' || st.phase === 'out' ? 'strip' : 'ring'
        st.target = target
        if (target) start('out', now)
        else if (st.phase !== 'ring') start('in', now)
      }
      if (st.phase === 'wait' && !document.querySelector('.name-intro')) start('in', now) // intro sumiu sem avisar
      if (!st.drag) {
        st.vel += (0.06 - st.vel) * (1 - Math.exp(-dt * 1.5))
        if (st.detentTarget != null) st.spin += (st.detentTarget - st.spin) * (1 - Math.exp(-dt * 19))
        else if (!reduced) st.spin += st.vel * dt
      }
      group.rotation.y = st.spin
      const T = (now - st.t0) / 1000
      // pose do anel: 0 = normal, 1 = grande, inclinado e mais baixo
      const p = st.phase === 'out' ? easeIO(c01(T / 0.75))
        : st.phase === 'strip' ? 1
        : st.phase === 'in' ? 1 - easeIO(c01((T - SETTLE[0]) / (SETTLE[1] - SETTLE[0])))
        : 0
      st.k = p
      group.scale.setScalar(1 + p * (portrait ? 0.6 : 0.9))
      group.rotation.x = p * 0.35
      group.position.y = -p * 1.2
      group.updateMatrixWorld(true)
      sphere.position.y = halo.position.y = -p * (portrait ? 3 : 2.3)
      sphere.scale.setScalar(1 - p * 0.6)
      const bs = portrait ? 0.62 : 1
      const gs = group.scale.x
      if (st.phase === 'out' && T > DETACH && !st.detached) {
        // soltar: guarda de onde cada card parte e quando
        st.detached = true
        const W = el.clientWidth
        cards.forEach((m) => {
          const ud = m.userData, r = stripRect(m)
          m.updateMatrixWorld()
          ud.from = m.getWorldPosition(new THREE.Vector3()); ud.fromQ = m.getWorldQuaternion(new THREE.Quaternion()); ud.fromS = bs * gs
          ud.s = DETACH + OUT_SPREAD * c01(r ? (r.left + r.width / 2) / W : 1)
        })
      }
      if (st.phase !== 'out') st.detached = false
      if (st.phase === 'out' && T > DETACH + OUT_SPREAD + OUT_D + 0.05) st.phase = 'strip'
      if (st.phase === 'in' && T > st.end) st.phase = 'ring'
      cards.forEach((m) => {
        const ud = m.userData
        if (st.phase === 'ring' || (st.phase === 'out' && !st.detached)) {
          m.position.copy(ud.slot); m.quaternion.copy(ud.slotQ)
          m.scale.setScalar(bs * (m === st.hover ? 1.12 : 1))
          m.material.opacity = m === st.hover ? 1 : 0.95
          return
        }
        if (st.phase === 'wait' || st.phase === 'strip') { m.material.opacity = 0; return }
        const dup = portrait && ud.i >= MEDIA.length // celular: só os únicos voam, as cópias só somem/aparecem
        if (dup) {
          if (st.phase === 'out') m.material.opacity = 0.95 * (1 - c01((T - DETACH) / 0.2))
          else { m.position.copy(ud.slot); m.quaternion.copy(ud.slotQ); m.scale.setScalar(bs); m.material.opacity = 0.95 * c01((T - SETTLE[0]) / 0.4) }
          return
        }
        if (st.phase === 'out') {
          const r = stripRect(m)
          const to = r ? screenToWorld(r.left + r.width / 2, r.top + r.height / 2, new THREE.Vector3()) : screenToWorld(el.clientWidth * 1.2, el.clientHeight * 0.85, new THREE.Vector3())
          const toS = pxToWorld(r ? r.height : 80) / ud.gh
          const e = easeIO(c01((T - ud.s) / OUT_D))
          place(m, bezier(ud.from, to, LIFT_OUT, e, new THREE.Vector3()), wq.copy(ud.fromQ).slerp(camQ(), e), ud.fromS + (toS - ud.fromS) * e)
          m.material.opacity = 0.95 * (e < 0.85 ? 1 : 1 - (e - 0.85) / 0.15) // some ao pousar: a faixa real assume
          return
        }
        // 'in': da faixa (ou de baixo da tela) até a vaga no anel
        const to = group.localToWorld(tmp.copy(ud.slot)).clone()
        group.getWorldQuaternion(gq)
        const toQ = gq.clone().multiply(ud.slotQ)
        const e = easeIO(c01((T - ud.s) / ud.d))
        place(m, bezier(ud.from, to, LIFT_IN, e, new THREE.Vector3()), wq.copy(ud.fromQ).slerp(toQ, e), ud.fromS + (bs * gs - ud.fromS) * e)
        m.material.opacity = st.came === 'strip' ? 0.95 : 0.95 * c01(e / 0.15)
      })
      group.visible = st.phase !== 'strip' && st.phase !== 'wait'
      sphere.visible = halo.visible = !portrait && p < 0.98
      const nextVisible = group.visible || sphere.visible
      if (visible || nextVisible) {
        renderer.render(scene, camera)
        drawOrb(now / 1000, st.phase === 'wait' ? 0 : 1 - p)
      }
      visible = nextVisible
      if (st.phase !== 'strip') raf = requestAnimationFrame(tick)
    }
    syncLoop.current = () => {
      cancelAnimationFrame(raf)
      if (pausedRef.current) {
        st.phase = 'strip'
        st.target = 1
        st.drag = st.hover = null
      } else {
        raf = requestAnimationFrame(tick)
      }
    }
    syncLoop.current()
    const ro = new ResizeObserver(layout)
    ro.observe(el)
    return () => {
      cancelAnimationFrame(raf)
      syncLoop.current = null
      ro.disconnect()
      el.removeEventListener('pointercancel', cancelDrag)
      el.removeEventListener('pointerdown', down)
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('intro-enter', onIntro)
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
