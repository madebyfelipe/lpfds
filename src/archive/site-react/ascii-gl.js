// Motor ASCII em WebGL2, sem dependências: uma chamada de desenho por quadro.
// Cada célula da grade lê a cor média da imagem naquele ponto e escolhe um caractere por densidade.
// Três estados por célula, conforme o "calor" (cursor, toque, rolagem):
//   frio = caractere na cor da tinta · morno = caractere na cor da imagem · quente = a imagem de verdade.

const RAMP = ' .:-=+*#%@'
const POOL = '#%@&8BMW$0' // caracteres densos que se alternam nas áreas claras
const COLS = 10

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes, uCell, uFitA, uFitB, uOffA, uOffB;
uniform float uLodA, uLodB, uMix, uReveal, uHeatSign, uTime, uInvert, uMasked, uFloor;
uniform vec3 uInk, uBg, uAccent;
uniform sampler2D uA, uB, uAtlas, uHeat, uMask;
out vec4 o;
float hash(vec2 v){ return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 id = floor(gl_FragCoord.xy / uCell);
  vec2 c = min((id + .5) * uCell / uRes, vec2(1.));
  float n = hash(id);
  // troca de imagem: varredura diagonal, célula por célula
  float side = step(n * .35 + (c.x + 1. - c.y) * .325, uMix * 1.001);
  vec3 cell = side < .5 ? textureLod(uA, (c - .5) * uFitA + .5 + uOffA, uLodA).rgb
                        : textureLod(uB, (c - .5) * uFitB + .5 + uOffB, uLodB).rgb;
  vec3 real = side < .5 ? texture(uA, (uv - .5) * uFitA + .5 + uOffA).rgb
                        : texture(uB, (uv - .5) * uFitB + .5 + uOffB).rgb;
  float lum = dot(cell, vec3(.299, .587, .114));
  lum = mix(lum, 1. - lum, uInvert);
  lum = smoothstep(.02, .95, lum);
  float mask = uMasked > .5 ? smoothstep(.35, .65, texture(uMask, c).r) : 1.;
  float base = uFloor > 0. ? smoothstep(uFloor * .55, uFloor, c.y) * (1. - .9 * smoothstep(.88, .95, c.y)) : 1.; // cabeçalho e texto: a cena apaga
  float level = uMasked > .5 ? mix(lum * .62, .74 + .26 * lum, mask) : .1 + .9 * lum;
  float power = uMasked > .5 ? mix(.26 * base, mix(.5 + .5 * lum, .68 + .32 * lum, uInvert), mask) : .42 + .58 * lum;

  float wave = uReveal * 1.75 - n * .35 - (1. - c.y) * .4;
  float heat = wave + uHeatSign * texture(uHeat, c).r * (uMasked > .5 ? mix(base, 1., mask) : 1.7);
  heat -= uMasked > .5 ? n * .22 : 0.;

  float k = floor(level * 9. + .5);
  float row = 0.;
  if (k > 6.5) { row = 1.; k = floor(hash(id + floor(uTime * 1.6 + n * 9.)) * 10.); }
  vec2 g = fract(gl_FragCoord.xy / uCell);
  float ink = texture(uAtlas, vec2((k + g.x) / 10., (1. - row + g.y) / 2.)).r;

  float warm = smoothstep(.12, .3, heat);
  float hot = smoothstep(.44, .47, heat);
  float rim = smoothstep(.36, .43, heat) * (1. - hot);
  vec3 tone = mix(uInk, mix(cell * 1.25 + .06, cell * .8, uInvert), warm);
  // dentro do nome, os caracteres puxam a cor do projeto onde ele é colorido
  float peak = max(cell.r, max(cell.g, cell.b));
  float sat = max(cell.r, max(cell.g, cell.b)) - min(cell.r, min(cell.g, cell.b));
  if (uMasked > .5) tone = mix(tone, mix(cell / max(.45, peak), pow(cell / max(.2, peak), vec3(1.9)) * min(peak, .74), uInvert), mask * smoothstep(.12, .42, sat) * .92);
  tone = mix(tone, uAccent, rim);
  vec3 ascii = mix(uBg, tone, ink * mix(power, 1., max(warm * mask, rim)));
  o = vec4(mix(ascii, real, hot), 1.);
}`

const U = ['uRes', 'uCell', 'uFitA', 'uFitB', 'uOffA', 'uOffB', 'uLodA', 'uLodB', 'uMix', 'uReveal', 'uHeatSign', 'uTime', 'uInvert', 'uMasked', 'uFloor', 'uInk', 'uBg', 'uAccent', 'uA', 'uB', 'uAtlas', 'uHeat', 'uMask']

// '#rrggbb' → [r, g, b] em 0..1
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.trim().slice(i, i + 2), 16) / 255)

export function themeColors(el) {
  const cs = getComputedStyle(el)
  const get = (name, fallback) => { const v = cs.getPropertyValue(name).trim(); return rgb(/^#[0-9a-f]{6}$/i.test(v) ? v : fallback) }
  const light = document.documentElement.dataset.theme === 'light'
  return { ink: get('--fg', '#ece7dc'), bg: light ? rgb('#f5f2ed') : [0, 0, 0], accent: get('--accent', '#ff5269'), invert: light ? 1 : 0 }
}

// Mapa de calor numa grade baixa, na CPU: carimba gaussianas ao longo do rastro e esfria com o tempo.
export class Heat {
  constructor(w = 96, h = 60) { this.w = w; this.h = h; this.v = new Float32Array(w * h); this.px = new Uint8Array(w * h); this.last = null; this.live = false }
  // x, y em 0..1 (y para baixo); radius relativo à largura
  stamp(x, y, radius, aspect, strength = 1) {
    const from = this.last ?? { x, y }
    const steps = Math.min(12, Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / (radius * 0.5))))
    for (let s = 1; s <= steps; s++) this.blob(from.x + (x - from.x) * (s / steps), from.y + (y - from.y) * (s / steps), radius, aspect, strength)
    this.last = { x, y }
    this.live = true
  }
  blob(x, y, r, aspect, strength) {
    const { w, h, v } = this, ry = r * aspect, Y = 1 - y
    for (let j = Math.max(0, Math.floor((Y - ry * 2) * h)); j <= Math.min(h - 1, Math.ceil((Y + ry * 2) * h)); j++) {
      for (let i = Math.max(0, Math.floor((x - r * 2) * w)); i <= Math.min(w - 1, Math.ceil((x + r * 2) * w)); i++) {
        const dx = ((i + 0.5) / w - x) / r, dy = ((j + 0.5) / h - Y) / ry
        const k = j * w + i
        v[k] = Math.max(v[k], strength * Math.exp(-(dx * dx + dy * dy) * 1.1))
      }
    }
  }
  cool(dt, rate = 1.1) {
    const f = Math.exp(-dt * rate)
    let max = 0
    for (let i = 0; i < this.v.length; i++) { const x = (this.v[i] *= f); if (x > max) max = x; this.px[i] = x * 255 }
    this.live = max > 0.02
  }
}

// caracteres do RAMP (linha 0) e do POOL (linha 1) numa textura só
export function glyphAtlas(gl, cell, tex = gl.createTexture()) {
  const cw = Math.max(4, Math.round(cell * 0.6)) * 2, ch = Math.round(cell) * 2
  const c = document.createElement('canvas')
  c.width = cw * COLS; c.height = ch * 2
  const g = c.getContext('2d')
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = `600 ${ch * 0.92}px ui-monospace, Menlo, Consolas, monospace`
  ;[RAMP, POOL].forEach((row, j) => [...row].forEach((x, i) => g.fillText(x, (i + 0.5) * cw, (j + 0.54) * ch)))
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return tex
}

export class AsciiGL {
  constructor(canvas = document.createElement('canvas')) {
    this.canvas = canvas
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power', preserveDrawingBuffer: false })
    if (!gl) throw new Error('webgl2')
    this.gl = gl
    const program = gl.createProgram()
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type)
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(program, s)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'ascii-gl')
    gl.useProgram(program)
    this.u = Object.fromEntries(U.map((name) => [name, gl.getUniformLocation(program, name)]))
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(program, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    this.heatTex = this.dataTexture(1, 1, new Uint8Array([0]))
    this.maskTex = this.dataTexture(1, 1, new Uint8Array([255]))
    this.atlasSize = 0
    for (const [i, name] of ['uA', 'uB', 'uAtlas', 'uHeat', 'uMask'].entries()) gl.uniform1i(this.u[name], i)
  }

  // WebGL emulado na CPU (máquina virtual, driver bloqueado): cada quadro trava a página
  get software() {
    const info = this.gl.getExtension('WEBGL_debug_renderer_info')
    return !!info && /swiftshader|llvmpipe|software|basic render/i.test(this.gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  }

  get lost() { return this.gl.isContextLost() }

  dataTexture(w, h, px, tex = this.gl.createTexture()) {
    const { gl } = this
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, px)
    this.params(gl.LINEAR)
    return tex
  }

  params(min) {
    const { gl } = this
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  }

  // imagem ou canvas → textura com mipmaps (o mip dá a cor média da célula de graça)
  texture(source, tex = this.gl.createTexture()) {
    const { gl } = this
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    gl.generateMipmap(gl.TEXTURE_2D)
    this.params(gl.LINEAR_MIPMAP_LINEAR)
    return { tex, w: source.naturalWidth || source.width, h: source.naturalHeight || source.height }
  }

  free(t) { if (t) this.gl.deleteTexture(t.tex) }

  atlas(cell) {
    if (this.atlasSize === cell) return
    this.atlasSize = cell
    this.atlasTex = glyphAtlas(this.gl, cell, this.atlasTex)
  }

  mask(source) {
    const { gl } = this
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    this.params(gl.LINEAR)
  }

  // object-fit: cover, com foco opcional (0..100, como object-position)
  fit(t, w, h, focus = 50) {
    const image = t.w / t.h, box = w / h
    const sx = image > box ? box / image : 1, sy = image > box ? 1 : image / box
    const f = focus / 100 - 0.5
    return { scale: [sx, sy], off: [(1 - sx) * f, -(1 - sy) * f] }
  }

  draw({ w, h, cell, a, b = a, mix = 0, focusA, focusB, reveal = 0, heat, heatSign = 1, time = 0, masked = false, floor = 0, colors }) {
    const { gl, u } = this
    if (this.lost || !a) return
    this.atlas(cell)
    const fa = this.fit(a, w, h, focusA), fb = this.fit(b, w, h, focusB)
    const cw = Math.max(4, Math.round(cell * 0.6))
    gl.viewport(0, 0, w, h)
    gl.uniform2f(u.uRes, w, h)
    gl.uniform2f(u.uCell, cw, cell)
    gl.uniform2fv(u.uFitA, fa.scale); gl.uniform2fv(u.uOffA, fa.off)
    gl.uniform2fv(u.uFitB, fb.scale); gl.uniform2fv(u.uOffB, fb.off)
    gl.uniform1f(u.uLodA, Math.log2(Math.max(1, (cell * a.h * fa.scale[1]) / h)))
    gl.uniform1f(u.uLodB, Math.log2(Math.max(1, (cell * b.h * fb.scale[1]) / h)))
    gl.uniform1f(u.uMix, mix)
    gl.uniform1f(u.uReveal, reveal)
    gl.uniform1f(u.uHeatSign, heatSign)
    gl.uniform1f(u.uTime, time)
    gl.uniform1f(u.uInvert, colors.invert)
    gl.uniform1f(u.uMasked, masked ? 1 : 0)
    gl.uniform1f(u.uFloor, floor)
    gl.uniform3fv(u.uInk, colors.ink); gl.uniform3fv(u.uBg, colors.bg); gl.uniform3fv(u.uAccent, colors.accent)
    if (heat) this.dataTexture(heat.w, heat.h, heat.px, this.heatTex)
    else this.dataTexture(1, 1, new Uint8Array([0]), this.heatTex)
    ;[a.tex, b.tex, this.atlasTex, this.heatTex, this.maskTex].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t) })
    gl.activeTexture(gl.TEXTURE0)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  dispose() { this.gl.getExtension('WEBGL_lose_context')?.loseContext() }
}

export const loadImage = (src) => new Promise((resolve, reject) => {
  const img = new Image()
  img.decoding = 'async'
  img.onload = () => img.decode().then(() => resolve(img), () => resolve(img))
  img.onerror = reject
  img.src = src
})

export function link(gl, vert, frag, names, attrs = ['p']) {
  const program = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type)
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(program, s)
  }
  attrs.forEach((name, i) => gl.bindAttribLocation(program, i, name))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) + gl.getAttachedShaders(program).map((s) => gl.getShaderInfoLog(s)).join('\n'))
  return { program, ...Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(program, n)])) }
}
