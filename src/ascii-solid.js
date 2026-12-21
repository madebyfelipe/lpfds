// Modelos 3D em ASCII, sem biblioteca: cada célula da grade dispara um raio contra um volume (SDF),
// a luz vira densidade de caractere. Cada modelo é um programa próprio e pequeno (compila rápido no celular);
// na troca, os caracteres de um viajam até o lugar do outro.
import { glyphAtlas, link } from './ascii-gl.js'

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`

const HEAD = `#version 300 es
precision highp float;
uniform vec2 uGrid; uniform float uAspect, uTime; uniform mat3 uRot;
out vec4 o;
float box(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float cyl(vec3 p, float h, float r){ vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h); return min(max(d.x, d.y), 0.) + length(max(d, 0.)); }
float cap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)) - r; }
float tor(vec3 p, float R, float r){ return length(vec2(length(p.xy) - R, p.z)) - r; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float hash(vec2 v){ return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
// x = distância, y = brilho próprio (<0 = apagado), z = acento
vec3 mn(vec3 a, vec3 b){ return a.x < b.x ? a : b; }

`

const SHAPES = {
  laptop: `vec3 map(vec3 p){
  p.y += .1;
  vec3 r = vec3(box(p - vec3(0., -.62, .28), vec3(1.05, .05, .68), .04), 0., 1.);
  float key = step(abs(p.x), .88) * step(abs(p.z - .12), .34);
  if (key > .5 && p.y > -.6) { vec2 k = abs(fract(vec2(p.x * 6.5, p.z * 6.)) - .5); r.y = max(k.x, k.y) > .36 ? -.85 : .1; }
  vec3 q = p - vec3(0., -.56, -.38); q.yz = rot(-.22) * q.yz; q.y -= .64;
  float s = box(q, vec3(1.02, .66, .04), .04);
  float e = 0., a = 0.;
  if (q.z > .0 && abs(q.x) < .93 && abs(q.y) < .57) {
    e = -.8;
    // código sendo digitado linha a linha
    float ln = floor((.5 - q.y) * 8.), typed = mod(uTime * 1.7, 11.);
    float w = .35 + hash(vec2(ln, floor(uTime * 1.7 / 11.))) * 1.05, ind = mod(ln, 3.) * .13;
    float x = q.x + .82 - ind, prog = clamp(typed - ln, 0., 1.);
    if (abs(fract((.5 - q.y) * 8.) - .5) < .3 && x > 0. && x < w * prog) { e = 1.; a = step(.7, hash(vec2(ln, 3.))); }
  }
  return mn(r, vec3(s, e, a));
}`,
  mic: `vec3 map(vec3 p){
  p.xy = rot(.32) * p.xy; p.y -= .1;
  vec3 h = vec3(length(p - vec3(0., .55, 0.)) - .47, 0., 0.);
  float m = max(abs(fract(atan(p.z, p.x) * 3.2) - .5), abs(fract(p.y * 7.) - .5)); h.y = m > .38 ? -.55 : .15;
  vec3 ring = vec3(cyl(p - vec3(0., .16, 0.), .06, .44) - .02, .35, 1.);
  float y = clamp((p.y + .95) / 1.1, 0., 1.);
  vec3 b = vec3((length(p.xz) - mix(.19, .35, y)) * .9, 0., 0.); b.x = max(b.x, abs(p.y + .42) - .55);
  vec3 sw = vec3(box(p - vec3(0., -.25, .3), vec3(.06, .13, .06), .03), .8, 1.);
  // ondas de voz
  vec3 r = mn(mn(h, ring), mn(b, sw));
  for (int i = 0; i < 2; i++) { float k = fract(uTime * .45 + float(i) * .5); r = mn(r, vec3(tor((p - vec3(0., .55, 0.)).xzy, .56 + k * .55, .022 * (1. - k)), .9, 1.)); }
  return r;
}`,
  bars: `vec3 map(vec3 p){
  vec3 r = vec3(box(p - vec3(0., -.82, 0.), vec3(1.15, .05, .5), .03), -.3, 0.);
  for (int i = 0; i < 5; i++) {
    float f = float(i), beat = exp(-6. * fract(uTime * .55 - f * .09)), h = .22 + f * .15 + .05 * sin(uTime * 1.3 + f * 2.) + beat * .16;
    r = mn(r, vec3(box(p - vec3(-.88 + f * .44, -.77 + h, 0.), vec3(.15, h, .24), .03), 0., f > 3.5 ? 1. : 0.));
  }
  return r;
}`,
  berry: `vec3 map(vec3 p){
  p *= 1.02; float d = 9., id = 0.;
  for (int i = 0; i < 26; i++) {
    float f = float(i) + .5, y = 1. - f / 13., rr = sqrt(max(0., 1. - y * y)), a = f * 2.39996;
    vec3 c = vec3(cos(a) * rr * .62, y * .74 - .1, sin(a) * rr * .62) * (1. - .16 * max(0., -y));
    float e = length(p - c) - (.255 + .012 * sin(uTime * 2.4 + f));
    if (e < d) { d = e; id = f; }
  }
  vec3 r = vec3(d, 0., 1.);
  for (int i = 0; i < 5; i++) { float a = float(i) * 1.2566; r = mn(r, vec3(cap(p, vec3(0., .78, 0.), vec3(cos(a) * .42, .86, sin(a) * .42), .07), .1, 0.)); }
  return mn(r, vec3(cap(p, vec3(0., .75, 0.), vec3(.1, 1.12, 0.), .05), .1, 0.));
}`,
  mail: `vec3 map(vec3 p){
  float s = box(p, vec3(1.08, .7, .1), .06), e = 0., a = 0.;
  if (p.z > .06) { float v = abs(p.y - (.0 + abs(p.x) * .58 - .06)); if (v < .035 && p.y < .62) e = -.9; else if (p.y > abs(p.x) * .58 - .06) e = .12; else e = -.15; }
  float n = .5 + .5 * sin(uTime * 2.6);
  vec3 r = vec3(s, e, a);
  return mn(r, vec3(length(p - vec3(.98, .68, .16)) - .24 - n * .03, .35, 1.));
}`,
  knife: `vec3 map(vec3 p){
  p.xy = rot(-.1) * p.xy; p *= 1.36; p.y += .72;
  vec3 r = vec3(box(p, vec3(1.08, .25, .24), .22), 0., 1.);
  if (p.z > .12 && min(max(abs(p.x) - .17, abs(p.y) - .05), max(abs(p.y) - .15, abs(p.x) - .055)) < 0.) { r.y = 1.; r.z = 0.; }
  // lâmina, chave, serra e lâmina curta abrem em leque, uma depois da outra
  for (int i = 0; i < 4; i++) {
    float f = float(i), open = .5 + .5 * sin(uTime * .8 - f * .7), L = i == 0 ? 1.4 : i == 3 ? 1.05 : 1.2;
    float ang = (i == 0 ? .62 : i == 1 ? 1.3 : i == 2 ? 1.86 : 2.5) + (f < 1.5 ? -1. : 1.) * (1. - open) * .3;
    vec3 q = p - vec3(.84 - f * .56, .12, -.1 + mod(f, 2.) * .18); q.xy = rot(ang) * q.xy;
    float t = q.x / L, w = i == 1 ? .085 + .05 * smoothstep(.8, .9, t) : .17 * (1. - smoothstep(.6, 1.02, t) * .9);
    if (i == 2) w = .13 + .035 * abs(fract(q.x * 7.) - .5) * 2.;
    r = mn(r, vec3(box(q - vec3(L * .5, 0., 0.), vec3(L * .5, w, .045), .02) * .8, i == 0 || i == 3 ? .3 + .5 * step(.02, q.y) : .25, 0.));
  }
  r.x /= 1.36; return r;
}`,
  bag: `vec3 map(vec3 p){
  p.y += .12;
  float s = box(p, vec3(1.08, .68, .3), .1), e = 0.;
  if (abs(p.y - .14) < .03) e = -.9;
  vec3 r = vec3(s, e, 0.);
  vec3 q = p - vec3(0., .74, 0.); r = mn(r, vec3(max(box(q, vec3(.36, .24, .07), .06), -box(q, vec3(.25, .13, .2), .03)), 0., 0.));
  return mn(r, vec3(box(p - vec3(0., .14, .3), vec3(.14, .12, .06), .03), .35, 1.));
}`,
  radio: `vec3 map(vec3 p){
  p.y += .22; float e = 0., a = 0., s = box(p, vec3(1.1, .64, .28), .12);
  vec2 c = p.xy - vec2(-.5, -.04); float d = length(c);
  if (p.z > .2) {
    if (d < .42) { e = fract(d * 9. - uTime * 1.1) < .45 ? -.8 : .2; if (d < .11) { e = .8; a = 1.; } }
    else if (abs(p.x - .5) < .38 && abs(p.y - .24) < .13) { e = -.8; if (abs(p.x - .5 - .3 * sin(uTime * .8)) < .035) { e = 1.; a = 1.; } }
    else if (abs(p.x - .5) < .38 && p.y < -.02 && p.y > -.4) { float k = floor((p.x - .12) * 9.); float h = .08 + .3 * abs(sin(uTime * (2. + mod(k * 1.7, 2.)) + k * 1.9)); e = fract((p.x - .12) * 9.) < .6 && p.y + .4 < h ? .8 : -.7; }
  }
  vec3 r = vec3(s, e, a);
  r = mn(r, vec3(cap(p, vec3(.75, .6, -.1), vec3(1.05, 1.42, -.1), .035), .2, 0.));
  return mn(r, vec3(length(p - vec3(1.05, 1.42, -.1)) - .08, .6, 1.));
}`,
  pen: `vec3 map(vec3 p){
  p.xy = rot(.62) * p.xy; p.y += .05;
  float y = clamp((p.y + 1.15) / .85, 0., 1.), w = .42 * sqrt(y);
  float n = max(box(p - vec3(0., -.72, 0.), vec3(.46, .44, .12), .02), (abs(p.x) - w) * .8);
  float e = p.z > .05 && ((abs(p.x) < .025 && p.y < -.62) || length(p.xy - vec2(0., -.58)) < .09) ? -.95 : .1;
  vec3 r = vec3(n, e, 1.);
  r = mn(r, vec3(cyl(p - vec3(0., -.2, 0.), .08, .33) - .03, .3, 0.));
  r = mn(r, vec3(cyl(p - vec3(0., .5, 0.), .6, .25) - .03, 0., 0.));
  return r;
}`,
}

const TAIL = `
void main(){
  vec2 uv = (gl_FragCoord.xy / uGrid * 2. - 1.) * (uAspect > 1. ? vec2(uAspect, 1.) : vec2(1., 1. / uAspect));
  vec3 ro = vec3(0., .55, 4.6), rd = normalize(vec3(uv * 1.52, -4.6)); rd.yz = rot(.12) * rd.yz;
  mat3 R = uRot; vec3 O = ro * R, D = rd * R;
  float t = 2.6, hit = 0.; vec3 m = vec3(0.);
  for (int i = 0; i < 56; i++) { m = map(O + D * t); if (m.x < .006) { hit = 1.; break; } t += m.x * .85; if (t > 7.4) break; }
  float lum = 0., acc = 0., on = 0.;
  if (hit > .5) {
    vec3 p = O + D * t;
    vec3 n = vec3(0.);
    for (int i = min(0, int(uTime * 0.)); i < 4; i++) { vec3 k = .5773 * (2. * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.); n += k * map(p + k * .012).x; }
    n = normalize(n);
    vec3 L = normalize(vec3(-.55, .8, .75)) * R, V = -D;
    float dif = max(0., dot(n, L)), rim = pow(1. - max(0., dot(n, V)), 2.5), spec = pow(max(0., dot(reflect(-L, n), V)), 24.);
    lum = .2 + .68 * dif + .3 * rim + .5 * spec; lum = m.y < 0. ? lum * (1. + m.y) : mix(lum, 1., m.y); acc = m.z; on = 1.;
  } else {
    // chão de pontos em perspectiva
    float k = (-1.18 - ro.y) / rd.y; vec3 g = ro + rd * k;
    if (k > 0. && k < 12.) { float r = length(g.xz); vec2 c = abs(fract(g.xz * 2.6 + vec2(0., uTime * .25)) - .5); if (min(c.x, c.y) < .1) { on = 1.; lum = .16 * smoothstep(3.1, .7, r); acc = smoothstep(.09, .0, abs(r - mod(uTime * .9, 4.))) ; lum += acc * .3 * smoothstep(3.1, .7, r); } }
  }
  o = vec4(clamp(lum, 0., 1.), acc, on, hit);
}`

const PRINT = `#version 300 es
precision highp float;
uniform vec2 uRes, uCell, uGrid; uniform float uTime, uForm, uMix, uInvert; uniform vec3 uInk, uAccent; uniform sampler2D uSceneA, uSceneB, uAtlas;
out vec4 o;
float hash(vec2 v){ return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 id = floor(gl_FragCoord.xy / uCell), g = fract(gl_FragCoord.xy / uCell);
  float n = hash(id), storm = sin(uMix * 3.1416);
  // montando: cada célula chega de um ponto deslocado, da poeira para o lugar
  float f = clamp(uForm * 1.7 - n * .7, 0., 1.); f = 1. - pow(1. - f, 3.);
  // trocando: o modelo antigo se torce e se espalha, o novo faz o caminho inverso
  float u = clamp(uMix * 1.6 - n * .6, 0., 1.); bool B = u > .5; float away = B ? 1. - u : u; away = away * 2.; away *= away;
  vec2 q = id - uGrid * .5; float tw = away * (B ? -1.1 : 1.1) * (.6 + n * .8), cs = cos(tw), sn = sin(tw), ar = uRes.x / uRes.y * uGrid.y / uGrid.x;
  q = vec2(cs * q.x - sn * q.y / ar, sn * q.x * ar + cs * q.y) * (1. + away * (n - .35) * .9) + uGrid * .5;
  vec2 from = q + (vec2(hash(id + 7.), hash(id + 13.)) - .5) * uGrid * .9 * (1. - f);
  ivec2 at = ivec2(clamp(from, vec2(0.), uGrid - 1.));
  vec4 s = B ? texelFetch(uSceneB, at, 0) : texelFetch(uSceneA, at, 0);
  if (s.b < .5) { o = vec4(0.); return; }
  float lum = s.r, k = floor(clamp(lum, 0., 1.) * 9. + .5), row = 0.;
  if (s.a > .5) k = max(k, 1.);
  if (k > 7.5) { row = 1.; k = floor(hash(id + floor(uTime * 2. + n * 9.)) * 10.); }
  if (storm > .02 && n < storm * .7 && s.a > .5) { row = 1.; k = floor(hash(id + floor(uTime * 18.)) * 10.); }
  float ink = texture(uAtlas, vec2((k + g.x) / 10., (1. - row + g.y) / 2.)).r;
  float power = (s.a > .5 ? .34 + .66 * lum : lum * 1.6) * (.35 + .65 * f);
  vec3 c = mix(uInk, uAccent, max(s.g, step(.93, n + storm * .4) * storm));
  float a = ink * clamp(mix(power, power * 1.15, uInvert), 0., 1.);
  o = vec4(c * a, a);
}`

export const MODELS = Object.keys(SHAPES)

export class AsciiSolid {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'low-power' })
    if (!gl) throw new Error('webgl2')
    this.canvas = canvas; this.gl = gl
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    this.scenes = {}
    this.print = link(gl, VERT, PRINT, ['uRes', 'uCell', 'uGrid', 'uTime', 'uForm', 'uMix', 'uInvert', 'uInk', 'uAccent', 'uSceneA', 'uSceneB', 'uAtlas'])
    this.layers = [0, 1].map(() => ({ tex: gl.createTexture(), fbo: gl.createFramebuffer() }))
  }

  // compila o modelo na primeira vez (dá para chamar antes, com a máquina ociosa)
  model(name) { return this.scenes[name] ??= link(this.gl, VERT, HEAD + SHAPES[name] + TAIL, ['uGrid', 'uAspect', 'uTime', 'uRot']) }

  size(w, h, cell) {
    const { gl, canvas } = this
    if (this.w === w && this.h === h && this.cell === cell) return
    Object.assign(this, { w, h, cell, cw: Math.max(3, Math.round(cell * 0.62)) })
    canvas.width = w; canvas.height = h
    this.cols = Math.ceil(w / this.cw); this.rows = Math.ceil(h / cell)
    for (const { tex, fbo } of this.layers) {
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.cols, this.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST)
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
    }
    this.atlas = glyphAtlas(gl, cell, this.atlas)
  }

  scene(name, layer, rot, time) {
    const { gl } = this, s = this.model(name)
    gl.bindFramebuffer(gl.FRAMEBUFFER, layer.fbo)
    gl.viewport(0, 0, this.cols, this.rows)
    gl.useProgram(s.program)
    gl.uniform2f(s.uGrid, this.cols, this.rows); gl.uniform1f(s.uAspect, this.w / this.h); gl.uniform1f(s.uTime, time)
    gl.uniformMatrix3fv(s.uRot, false, rot)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  draw({ a, b, mix, yaw, pitch, form, time, colors }) {
    const { gl, print: q, layers } = this
    if (gl.isContextLost() || !this.w) return
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch)
    const rot = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy] // giro em Y e depois em X, coluna a coluna
    if (mix < 1) this.scene(a, layers[0], rot, time)
    if (mix > 0) this.scene(b, layers[1], rot, time)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, this.w, this.h)
    gl.useProgram(q.program)
    gl.uniform2f(q.uRes, this.w, this.h); gl.uniform2f(q.uCell, this.cw, this.cell); gl.uniform2f(q.uGrid, this.cols, this.rows)
    gl.uniform1f(q.uTime, time); gl.uniform1f(q.uForm, form); gl.uniform1f(q.uMix, mix); gl.uniform1f(q.uInvert, colors.invert)
    gl.uniform3fv(q.uInk, colors.ink); gl.uniform3fv(q.uAccent, colors.accent)
    ;[['uSceneA', layers[0].tex], ['uSceneB', layers[1].tex], ['uAtlas', this.atlas]].forEach(([n, tex], i) => {
      gl.uniform1i(q[n], i); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex)
    })
    gl.activeTexture(gl.TEXTURE0)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  dispose() { this.gl.getExtension('WEBGL_lose_context')?.loseContext() }
}

