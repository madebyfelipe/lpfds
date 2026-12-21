import { useEffect, useRef } from 'react'
import { glyphAtlas, link, loadImage, themeColors } from './ascii-gl.js'
import { DESIGN, projectText } from './data'
import { projectPosition } from './design-focus'
import { useLanguage } from './language.jsx'

// A faísca das mãos abre em estrela e a câmera atravessa os projetos. De longe cada capa é caractere;
// perto, vira a imagem real. A rolagem é o acelerador: parar, voltar ou disparar muda o voo na hora.
const N = DESIGN.length
const GAP = 1.55, FIRST = 3.4, LAST = FIRST + (N - 1) * GAP
const place = (i, tall) => { const a = i * 2.39996 + 0.7; return [Math.cos(a) * (tall ? 0.5 : 1.28), Math.sin(a) * (tall ? 1.02 : 0.6), -(FIRST + i * GAP)] }

const CARD_V = `#version 300 es
in vec2 p; uniform vec3 uAt; uniform vec2 uHalf, uFov; uniform float uCam, uRoll, uTurn; uniform vec2 uLook;
out vec2 v; out float z;
void main(){
  v = p * .5 + .5; vec3 q = vec3(p * uHalf, 0.);
  float c = cos(uTurn), s = sin(uTurn); q = vec3(c * q.x, q.y, -s * q.x);
  q += uAt; q.z += uCam; q.xy -= uLook * -q.z * .22;
  float cr = cos(uRoll), sr = sin(uRoll); q.xy = mat2(cr, sr, -sr, cr) * q.xy;
  z = -q.z; gl_Position = vec4(q.xy * uFov, -q.z * .98, -q.z);
}`
const CARD_F = `#version 300 es
precision highp float; in vec2 v; in float z; uniform sampler2D uTex; uniform vec2 uFit, uOff; uniform float uHas; out vec4 o;
float hash(vec2 v){ return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec3 c = mix(vec3(.12), texture(uTex, (v - .5) * uFit + .5 + uOff).rgb, uHas);
  float near = smoothstep(4.9, 2.7, z), out1 = smoothstep(.4, .95, z);
  if (hash(floor(v * vec2(64., 40.))) > out1) discard; // passa pela câmera se desfazendo
  o = vec4(c, .25 + .75 * near * uHas);
}`
const FULL = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`
const PRINT = `#version 300 es
precision highp float;
uniform vec2 uRes, uCell; uniform float uTime, uCam, uSpeed, uOpen, uInvert, uLod, uFade; uniform vec3 uInk, uBg, uAccent; uniform sampler2D uScene, uAtlas; out vec4 o;
float hash(vec2 v){ return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
float seg(vec2 p, float a){ vec2 d = vec2(cos(a), sin(a)); float t = clamp(dot(p, d), -1., 1.); return length(p - d * t); }
void main(){
  vec2 id = floor(gl_FragCoord.xy / uCell), g = fract(gl_FragCoord.xy / uCell), at = (id + .5) * uCell, uv = gl_FragCoord.xy / uRes;
  float n = hash(id), k = 0., row = 0., power = 0.; vec3 tone = uInk;
  vec4 s = textureLod(uScene, at / uRes, uLod);
  vec2 q = (at - .5 * uRes) / min(uRes.x, uRes.y); float r = length(q) + 1e-4, an = atan(q.y, q.x);
  // poeira do túnel: riscos presos à profundidade, esticam com a velocidade
  float lane = floor(an * 34.), d = .34 / r + uCam * .5, len = .05 + min(.6, abs(uSpeed) * .16);
  float f = fract(d * .42 + hash(vec2(lane, 1.)) * 7.); float cell = floor(d * .42 + hash(vec2(lane, 1.)) * 7.);
  if (f < len && hash(vec2(lane, cell)) > .62) { k = 1. + floor(4. * smoothstep(.0, .7, r)); power = (.16 + .5 * smoothstep(.1, .8, r)) * (1. - f / len * .6); if (hash(vec2(cell, lane)) > .9) { tone = uAccent; power += .25; } }
  bool photo = false;
  if (s.a > .06) {
    float real = (s.a - .25) / .75, lum = dot(s.rgb, vec3(.299, .587, .114)); lum = mix(lum, 1. - lum, uInvert);
    k = floor((.12 + .88 * smoothstep(.02, .9, lum)) * 9. + .5); if (k > 6.5) { row = 1.; k = floor(hash(id + floor(uTime * 2. + n * 9.)) * 10.); }
    tone = mix(uInk, mix(s.rgb * 1.3 + .05, s.rgb * .8, uInvert), smoothstep(.0, .45, real)); power = .4 + .6 * lum;
    float edge = real * 1.35 - n * .55;
    photo = edge > .42; if (!photo && edge > .33) { tone = uAccent; power = 1.; }
  }
  // portal: a estrela do toque cresce até engolir a tela
  float R = uOpen * uOpen * 9. + .055; float st = min(seg(q / R, 1.5708), min(seg(q / R, .5236), seg(q / R, -.5236))) - .16;
  vec4 full = texture(uScene, uv);
  float ink = texture(uAtlas, vec2((k + g.x) / 10., (1. - row + g.y) / 2.)).r;
  vec3 c = photo && full.a > .06 ? full.rgb : mix(uBg, tone, ink * clamp(power, 0., 1.));
  float rim = st * R;
  if (rim > 0.) c = uBg;
  if (uOpen < .999 && rim > -.05 - uOpen * .12 && rim < .0) { float m = texture(uAtlas, vec2((floor(hash(id + floor(uTime * 12.)) * 10.) + g.x) / 10., g.y / 2.)).r; c = mix(uBg, uAccent, m); }
  if (uOpen < .05) { if (rim < 0.) c = uAccent; }
  o = vec4(mix(c, uBg, step(n, uFade * 1.05 - .02)), 1.);
}`

export default function Flight({ active, light, onCase }) {
  const { t, lang } = useLanguage()
  const root = useRef(null), canvas = useRef(null), label = useRef(null), api = useRef(null)
  const now = useRef({})
  now.current = { active, lang, onCase }
  useEffect(() => { api.current?.wake() }, [active, lang])
  useEffect(() => {
    const el = root.current, c = canvas.current, tag = label.current, scroller = el.parentElement
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const gl = c.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' })
    if (!gl) return
    el.dataset.on = ''
    const colors = themeColors(el)
    let card, print, atlas, scene, fbo, W = 0, H = 0, dpr = 1, cell = 0, raf = 0, last = 0, time = 0, cam = 0, speed = 0, visible = false, dead = false, shown = -1, current = 0, scale = 1, pace = 0, laps = 0
    const look = { x: 0, y: 0, tx: 0, ty: 0 }
    const tex = Array(N), asked = new Set()
    const quad = gl.createBuffer()
    const setup = () => {
      card = link(gl, CARD_V, CARD_F, ['uAt', 'uHalf', 'uFov', 'uCam', 'uRoll', 'uTurn', 'uLook', 'uTex', 'uFit', 'uOff', 'uHas'])
      print = link(gl, FULL, PRINT, ['uRes', 'uCell', 'uTime', 'uCam', 'uSpeed', 'uOpen', 'uInvert', 'uLod', 'uFade', 'uInk', 'uBg', 'uAccent', 'uScene', 'uAtlas'])
      gl.bindBuffer(gl.ARRAY_BUFFER, quad)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
      scene = gl.createTexture(); fbo = gl.createFramebuffer()
      size()
    }
    const size = () => {
      if (!scene) return
      dpr = Math.min(1.5, devicePixelRatio || 1) * scale
      const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr)
      if (!w || !h || (w === W && h === H)) return
      W = c.width = w; H = c.height = h
      cell = Math.max(6, Math.round((c.clientWidth <= 760 ? 9 : 12) * dpr))
      atlas = glyphAtlas(gl, cell, atlas)
      gl.bindTexture(gl.TEXTURE_2D, scene)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene, 0)
    }
    // só as capas que estão chegando
    const want = (i) => {
      if (i < 0 || i >= N || asked.has(i)) return
      asked.add(i)
      const d = DESIGN[i], w = Math.min(d.project.w, c.clientWidth > 760 ? 768 : 384)
      loadImage(d.image.replace(/\.jpg$/, `-${w}.webp`)).then((img) => {
        if (dead) return
        const x = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, x)
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
        gl.generateMipmap(gl.TEXTURE_2D)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        const a = img.naturalWidth / img.naturalHeight, [fx, fy] = (projectPosition(d.project.slug, d.image, d.project.w, d.project.h) ?? '50% 50%').split(' ').map((v) => (parseFloat(v) || 0) / 100 - 0.5)
        const sx = a > 1.6 ? 1.6 / a : 1, sy = a > 1.6 ? 1 : a / 1.6
        tex[i] = { x, fit: [sx, sy], off: [(1 - sx) * fx, -(1 - sy) * fy] }
      }, () => {})
    }
    const frame = (t0) => {
      raf = 0
      const dt = last ? Math.min(0.05, (t0 - last) / 1000) : 0.016
      // aparelho lento: baixa a resolução em vez de engasgar
      if (last && laps < 40) { pace += t0 - last; if (++laps === 40) { if (pace / 40 > 34 && scale > 0.5) { scale -= 0.25; size() } pace = laps = 0 } }
      last = t0; time += dt
      const p = Math.max(0, Math.min(1, (scroller.scrollTop - el.offsetTop) / (el.offsetHeight - c.clientHeight)))
      const tall = W < H, open = Math.min(1, p / 0.13)
      const to = Math.max(0, p - 0.07) / 0.93 * (LAST + 0.4), before = cam
      cam += (to - cam) * (1 - Math.exp(-dt * 9))
      speed += ((cam - before) / dt - speed) * (1 - Math.exp(-dt * 8))
      look.x += (look.tx - look.x) * (1 - Math.exp(-dt * 5)); look.y += (look.ty - look.y) * (1 - Math.exp(-dt * 5))
      const head = Math.max(0, Math.min(N - 1, Math.ceil((cam + 1.55 - FIRST) / GAP)))
      for (let i = head - 1; i < head + 7; i++) want(i)
      const wide = Math.min(0.35, Math.abs(speed) * 0.03), fy = (tall ? 1.05 : 1.5) - wide, fx = fy * (H / W)
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
      gl.viewport(0, 0, W, H)
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
      gl.useProgram(card.program)
      gl.uniform2f(card.uFov, fx, fy); gl.uniform1f(card.uCam, cam); gl.uniform2f(card.uLook, look.x, look.y)
      gl.uniform1f(card.uRoll, Math.sin(cam * 0.32) * 0.09 + Math.max(-0.16, Math.min(0.16, speed * 0.012)))
      gl.uniform1i(card.uTex, 0); gl.activeTexture(gl.TEXTURE0)
      for (let i = N - 1; i >= 0; i--) {
        const at = place(i, tall), z = -at[2] - cam
        if (z < 0.3 || z > 15) continue
        const half = tall ? 0.62 : 0.92, x = tex[i]
        gl.uniform3fv(card.uAt, at); gl.uniform2f(card.uHalf, half, half / 1.6)
        gl.uniform1f(card.uTurn, at[0] * (tall ? 0.35 : 0.3))
        gl.uniform1f(card.uHas, x ? 1 : 0); gl.uniform2fv(card.uFit, x?.fit ?? [1, 1]); gl.uniform2fv(card.uOff, x?.off ?? [0, 0])
        gl.bindTexture(gl.TEXTURE_2D, x?.x ?? null)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, W, H)
      gl.useProgram(print.program)
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, atlas)
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene); gl.generateMipmap(gl.TEXTURE_2D)
      gl.uniform1i(print.uScene, 0); gl.uniform1i(print.uAtlas, 1)
      gl.uniform2f(print.uRes, W, H); gl.uniform2f(print.uCell, Math.max(4, Math.round(cell * 0.6)), cell)
      gl.uniform1f(print.uTime, time); gl.uniform1f(print.uCam, cam); gl.uniform1f(print.uSpeed, speed); gl.uniform1f(print.uOpen, open)
      gl.uniform1f(print.uLod, Math.log2(cell * 0.8)); gl.uniform1f(print.uInvert, colors.invert); gl.uniform1f(print.uFade, Math.max(0, (p - 0.95) / 0.05))
      gl.uniform3fv(print.uInk, colors.ink); gl.uniform3fv(print.uBg, colors.bg); gl.uniform3fv(print.uAccent, colors.accent)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      const key = `${head}${now.current.lang}`
      if (shown !== key) {
        shown = key; current = head
        const d = DESIGN[head]
        tag.children[0].textContent = `${String(head + 1).padStart(2, '0')} / ${N}`
        tag.children[1].textContent = d.title
        tag.children[2].textContent = projectText(d.project, now.current.lang).category
      }
      tag.toggleAttribute('data-in', open > 0.75 && p < 0.955)
      kick()
    }
    const kick = () => { if (!raf && visible && !dead && now.current.active && print && !document.hidden) raf = requestAnimationFrame(frame) }
    const wake = () => { last = 0; kick() }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake() }, { rootMargin: '-1px 0px' }) // encostar na borda não conta
    // compila e busca as primeiras capas uma tela antes
    const early = new IntersectionObserver(([e]) => { if (!e.isIntersecting || print) return; early.disconnect(); try { setup() } catch { delete el.dataset.on; return } for (let i = 0; i < 5; i++) want(i); wake() }, { root: scroller, rootMargin: '60% 0px' })
    // nada de GPU nem de rede antes do primeiro gesto (ou de a home já abrir rolada)
    const HINTS = ['scroll', 'pointerdown', 'pointermove', 'touchstart', 'wheel', 'keydown']
    const boot = () => { for (const n of HINTS) removeEventListener(n, boot, true); early.observe(c) }
    for (const n of HINTS) addEventListener(n, boot, { capture: true, passive: true })
    if (scroller.scrollTop > 0) boot()
    io.observe(c)
    const ro = new ResizeObserver(() => { size(); wake() })
    ro.observe(c)
    const move = (e) => { if (e.pointerType !== 'mouse') return; look.tx = e.clientX / innerWidth - 0.5; look.ty = 0.5 - e.clientY / innerHeight }
    const tap = () => { const p = (scroller.scrollTop - el.offsetTop) / (el.offsetHeight - c.clientHeight); if (p > 0.08 && p < 0.96) now.current.onCase(DESIGN[current]) }
    el.addEventListener('pointermove', move, { passive: true }); c.addEventListener('click', tap); tag.addEventListener('click', tap)
    document.addEventListener('visibilitychange', wake)
    api.current = { wake }
    return () => {
      dead = true; for (const n of HINTS) removeEventListener(n, boot, true); cancelAnimationFrame(raf); io.disconnect(); early.disconnect(); ro.disconnect(); api.current = null
      el.removeEventListener('pointermove', move); c.removeEventListener('click', tap); tag.removeEventListener('click', tap)
      document.removeEventListener('visibilitychange', wake)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [light])
  // repete em imagem o que o índice já lista em texto: fora da leitura de tela e do Tab
  return (
    <section ref={root} className="flight" aria-hidden="true">
      <div className="flight__stage">
        <canvas key={String(light)} ref={canvas} />
        <div ref={label} className="flight__label"><span /><strong /><span /><em>{t('Open project')} ↗</em></div>
      </div>
    </section>
  )
}
