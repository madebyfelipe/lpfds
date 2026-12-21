// "A Criação de Adão" (Michelangelo, domínio público) como capa de anúncio dos anos 2000: as duas figuras em camadas
// sobre o reboco, revelação fria, grão, e o CD do Felipe na ponta dos dedos. WebGL2 direto, um triângulo só.
const TIP = { adao: [1330, 319], deus: [8, 716] } // ponta do dedo em pixels de cada recorte
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`
const FS = `#version 300 es
precision highp float; out vec4 o;
uniform sampler2D uBack, uAdao, uDeus, uInk;
uniform vec2 uRes, uLook, uTipA, uTipG, uC, uSzA, uSzG, uOffA, uOffG; uniform float uKA, uKG, uR, uTime, uDpr, uBlock, uPrint, uIn; uniform mat3 uM;
float hash(vec2 v){ vec3 q = fract(vec3(v.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 grade(vec3 c){ // sombras marinhas, meio-tom cobalto, luz estourada; um resto da cor original segura a pele
  float l = dot(c, vec3(.36, .52, .12)); l = clamp((l - .05) * 1.22, 0., 1.); l = mix(l, l * l * (3. - 2. * l), .7);
  vec3 g = mix(vec3(.015, .03, .13), vec3(.05, .20, .66), smoothstep(0., .34, l));
  g = mix(g, vec3(.36, .66, .95), smoothstep(.3, .64, l)); g = mix(g, vec3(.95, .985, 1.), smoothstep(.6, .93, l));
  return mix(g, clamp(c * 1.16 - .02, 0., 1.), .2);
}
vec4 layer(sampler2D t, vec2 px, vec2 at, vec2 tip, vec2 sz, float k, float lod){
  vec2 u = ((px - at) / k + tip) / sz; if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) return vec4(0.);
  return lod > 0. ? textureLod(t, u, lod) : texture(t, u);
}
vec3 picture(vec2 px){ // px com origem no alto, à esquerda
  float a = uRes.x / uRes.y; vec2 b = px / uRes - .5; b.x *= min(1., a / 2.06); b.y *= min(1., 2.06 / a);
  vec3 c = grade(textureLod(uBack, b * .9 + .5 + uLook * vec2(-.012, .012), 0.).rgb);
  vec2 A = uTipA + uOffA, G = uTipG + uOffG, s = vec2(-34., 46.) * uKG;
  float sh = max(layer(uDeus, px + s * -1., G, vec2(${TIP.deus}), uSzG, uKG, 5.).a, layer(uAdao, px + s * -.7, A, vec2(${TIP.adao}), uSzA, uKA, 5.).a);
  c = mix(c, c * vec3(.30, .46, .82), sh * .42);
  vec4 g = layer(uDeus, px, G, vec2(${TIP.deus}), uSzG, uKG, 0.), d = layer(uAdao, px, A, vec2(${TIP.adao}), uSzA, uKA, 0.);
  c = mix(c, grade(g.rgb / max(g.a, .01)), g.a); c = mix(c, grade(d.rgb / max(d.a, .01)), d.a);
  return c;
}
vec3 band(vec3 x){ return max(1. - x * x, 0.); }
vec3 rainbow(vec3 rad, vec3 L){ // difração: o sulco do disco separa a luz ao longo do raio
  float u = abs(dot(rad, L)) * 2.7; vec3 c = vec3(0.);
  for (int n = 1; n < 6; n++) { float y = 2. * u / float(n) - 1.; c += band(4. * (y - vec3(.75, .5, .25))); }
  return c;
}
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 q = uBlock > 1. ? (floor(px / uBlock) + .5) * uBlock : px;
  vec3 c = picture(q);
  vec3 U = uM[0], V = uM[1], N = uM[2], E = vec3(0., 0., 4.6);
  // o disco faz sombra e devolve um leque de cor na pintura
  vec2 e = (px - uC) / uR; e.y = -e.y; float far = length(e);
  c *= 1. - .5 * uIn * smoothstep(1.35, .8, length(e + vec2(.10, .16)));
  { float an = atan(e.y, e.x), f = an * 3. + N.x * 9. + far * 1.6; vec3 fan = .5 + .5 * cos(f + vec3(0., 2.1, 4.2));
    c += fan * fan * uIn * .42 * smoothstep(2.6, 1., far) * pow(abs(cos(an - .7 - N.x * 2.)), 14.); }
  vec3 D = normalize(vec3(e, 0.) - E); float w = fwidth(far) * 1.2;
  for (int i = 0; i < 2; i++) { // face de trás primeiro: a espessura do policarbonato
    float t = (dot(N, N) * (i == 0 ? -.03 : 0.) * sign(N.z) - dot(E, N)) / dot(D, N); vec3 h = E + D * t; vec2 d = vec2(dot(h, U), dot(h, V)); float r = length(d);
    float in1 = smoothstep(1. + w, 1. - w, r) * smoothstep(.125 - w, .125 + w, r) * uIn; if (in1 <= 0.) continue;
    if (i == 0) { c = mix(c, vec3(.55, .74, .95), in1 * .8); continue; }
    bool face = N.z > 0.; vec3 n = N * sign(N.z), rad = normalize(U * d.x + V * d.y), tan_ = cross(n, rad);
    vec3 L1 = normalize(vec3(-.55, .75, .62)), L2 = normalize(vec3(.8, -.25, .5)), L3 = normalize(vec3(.1, .95, -.1));
    vec3 H1 = normalize(L1 - D), H2 = normalize(L2 - D), R = reflect(D, n);
    float a1 = pow(max(1. - pow(dot(rad, H1), 2.), 0.), 90.), a2 = pow(max(1. - pow(dot(rad, H2), 2.), 0.), 60.);
    vec3 sil = mix(vec3(.30, .36, .47), vec3(.86, .90, .96), smoothstep(-.7, .9, R.y + .35 * sin(atan(d.y, d.x) * 2. + 1.)));
    vec3 irid = rainbow(rad, L1 - D) * .5 + rainbow(rad, L2 - D) * .34 + rainbow(rad, L3 - D) * .2;
    vec3 disc = sil * (face ? .84 : .6) + irid * (face ? .34 : .62) + a1 * .55 + a2 * .3;
    if (face) { // serigrafia por cima do metal
      vec4 ink = texture(uInk, vec2(d.x, -d.y) * .5 + .5); float k = ink.a * mix(1., .94, uPrint);
      vec3 lit = ink.rgb / max(ink.a, .01) * (.9 + .16 * R.y) + irid * .05 + a1 * .16;
      disc = mix(disc, lit, k);
    }
    // miolo e borda são plástico transparente
    vec3 clear = picture(px + rad.xy * vec2(1., -1.) * uR * .12) * .82 + .16 + a1 * .4;
    float hub = smoothstep(.355 + w, .355 - w, r), rim = smoothstep(.972 - w, .972 + w, r);
    disc = mix(disc, clear, max(hub * .86, rim * .8));
    float ln = smoothstep(.012 + w, .0, abs(r - .355)) + smoothstep(.010 + w, .0, abs(r - .255)) * .7 + smoothstep(.014 + w, .0, abs(r - .135)) + smoothstep(.007 + w, 0., abs(r - .994));
    disc += ln * .3 * (.4 + .9 * abs(dot(rad, normalize(vec3(-.6, .8, 0.)))));
    disc += pow(max(dot(R, L1), 0.), 60.) * .7;
    c = mix(c, disc, in1);
  }
  // papel e tubo: grão e linha de varredura bem de leve
  float g = hash(floor(px / uDpr * 1.4) + floor(uTime * 12.) * 17.) - .5; c += g * .085 * (1. - .4 * dot(c, vec3(.33)));
  c *= 1. - .045 * step(.5, fract(px.y / uDpr / 3.));
  o = vec4(c, 1.);
}`

const mul = (a, b) => { const o = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2]; return o }
const rx = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c] }
const ry = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c] }
const rz = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1] }
const image = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i }

// ---------- a serigrafia do CD do Felipe ----------
const label = (lines) => {
  const n = 1024, c = document.createElement('canvas'), g = c.getContext('2d'), ink = '#0a0c16'; c.width = c.height = n
  g.translate(n / 2, n / 2); g.fillStyle = ink
  g.font = '700 192px Haas, Helvetica, Arial, sans-serif'; g.letterSpacing = '-8px'; g.textAlign = 'center'; g.fillText('Felipe', -4, -214)
  g.letterSpacing = '0px'; g.textAlign = 'left'; g.font = '500 33px Haas, Helvetica, Arial, sans-serif'; lines.forEach((l, i) => g.fillText(l, -196, 262 + i * 39))
  const edge = Math.max(...lines.map((l) => g.measureText(l).width)) - 196 + 18
  g.fillStyle = '#ea2f4c'; g.fillRect(edge, 236, 92, 92)
  g.fillStyle = ink; g.font = '500 25px Haas, Helvetica, Arial, sans-serif'; g.textAlign = 'center' // letra miúda em volta, como na borda de todo disco
  const ring = [...`Felipe Silva   ${lines.join('   ')}   `.repeat(2)], wide = ring.map((l) => g.measureText(l).width), all = wide.reduce((a, b) => a + b, 0)
  let at = 0; ring.forEach((l, i) => { g.save(); g.rotate(((at + wide[i] / 2) / all) * Math.PI * 2 - 1.2); g.fillText(l, 0, -464); g.restore(); at += wide[i] })
  return c
}

export async function start(canvas, { lines, onDisc }) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false })
  if (!gl) return null
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const p = gl.createProgram()
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x) }
  gl.linkProgram(p); gl.useProgram(p)
  const u = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k))) })
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic')
  const texture = (src, unit) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    if (aniso) gl.texParameteri(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8)
    return t
  }
  const N = '/assets/novo/'
  const [back, adao, deus] = await Promise.all([image(`${N}fundo.webp`), image(`${N}adao.webp`), image(`${N}deus.webp`), document.fonts.load('700 100px Haas').catch(() => {}), document.fonts.load('500 100px Haas').catch(() => {})])
  texture(back, 0); texture(adao, 1); texture(deus, 2)
  const mine = { t: texture(label(lines), 3), print: 0 }
  gl.uniform1i(u.uBack, 0); gl.uniform1i(u.uAdao, 1); gl.uniform1i(u.uDeus, 2); gl.uniform1i(u.uInk, 3)
  gl.uniform2f(u.uSzA, adao.naturalWidth, adao.naturalHeight); gl.uniform2f(u.uSzG, deus.naturalWidth, deus.naturalHeight)

  // enquadramento: na horizontal os dois rostos cabem; no retrato a diagonal deixa Deus em cima e Adão embaixo
  let W = 0, H = 0, dpr = 1, f = null
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return
    dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (w * h))); W = canvas.width = Math.round(w * dpr); H = canvas.height = Math.round(h * dpr)
    if (w > h * 1.3) { const r = Math.min(h * 0.285, w * 0.15), k = Math.max(w / 2720, h / 1340), c = [w * 0.555, h * 0.665]; f = { r, k, c, a: [c[0] - r * 0.93, c[1] + 4], g: [c[0] + r * 0.93, c[1] - 6] } }
    else { const r = Math.min(w * 0.3, h * 0.24), k = Math.min(w / 1240, h / 1250), c = [w * 0.44, h * 0.56]; f = { r, k, c, a: [c[0] + r * 0.1, c[1] + r * 0.97], g: [c[0] - r * 0.02, c[1] - r * 0.98] } }
  }
  const look = { x: 0, y: 0, tx: 0, ty: 0 }, cache = new Map()
  let now_ = mine, next = null, spin = still ? 0 : -5, goal = 0, idle = 0, drag = null, v = 0, raf = 0, last = 0, time = 0, born = 0, shown = true, open = 0
  const frame = (now) => {
    raf = 0; const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now; born ||= now
    if (!still) time += dt
    const ease = (k) => 1 - Math.exp(-dt * k)
    look.x += (look.tx - look.x) * ease(4); look.y += (look.ty - look.y) * ease(4); open = still ? 1 : open + (1 - open) * ease(2.6)
    // o disco balança de frente; de tempos em tempos dá uma volta e mostra o lado gravado
    if (!drag) {
      if (Math.abs(v) > 1.5) { spin += v * dt; v *= Math.exp(-dt * 1.6); goal = Math.round(spin / 6.2832) * 6.2832 }
      else { idle += dt; if (idle > 6 && !still && !next) { idle = 0; goal += 6.2832 } const was = spin; spin += (goal - spin) * ease(next ? 7 : 2.4); if (still) spin = goal; if (next && (still || Math.floor(was / Math.PI - 0.5) !== Math.floor(spin / Math.PI - 0.5))) { now_ = next; next = null } }
    }
    const ink = now_; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, ink.t); gl.uniform1f(u.uPrint, ink.print)
    const s = dpr, away = (1 - open) * f.r * 2.2, bob = Math.sin(time * 1.1) * f.r * 0.014
    gl.viewport(0, 0, W, H); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uTime, time); gl.uniform2f(u.uLook, look.x, look.y)
    gl.uniform1f(u.uKA, f.k * s); gl.uniform1f(u.uKG, f.k * s); gl.uniform1f(u.uR, f.r * s * (0.6 + 0.4 * open)); gl.uniform1f(u.uIn, Math.min(1, open * 1.6))
    gl.uniform2f(u.uC, (f.c[0] + look.x * 16) * s, (f.c[1] - look.y * 12 + bob) * s)
    gl.uniform2f(u.uTipA, f.a[0] * s, f.a[1] * s); gl.uniform2f(u.uTipG, f.g[0] * s, f.g[1] * s)
    gl.uniform2f(u.uOffA, (look.x * 9 - away) * s, (-look.y * 7 - bob * 0.6) * s); gl.uniform2f(u.uOffG, (look.x * 7 + away) * s, (-look.y * 5 + bob * 0.5) * s)
    const age = (now - born) / 1000; gl.uniform1f(u.uBlock, still ? 1 : [48, 32, 24, 16, 12, 8, 5, 3][Math.floor(age / 0.09)] * s || 1) // chega em blocos, como lida do disco
    gl.uniformMatrix3fv(u.uM, false, mul(mul(rx(-look.y * 0.5 - 0.10 + Math.sin(time * 0.7) * 0.09), ry(spin + look.x * 0.7 + (still ? -0.2 : Math.sin(time * 0.55) * 0.3))), rz(-0.14)))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (!still || Math.abs(look.tx - look.x) > 0.002) kick()
  }
  const kick = () => { if (!raf && f && shown && !document.hidden) raf = requestAnimationFrame(frame) }
  const wake = () => { last = 0; kick() }
  const on = (e) => { const b = canvas.getBoundingClientRect(); return Math.hypot(e.clientX - b.left - f.c[0], e.clientY - b.top - f.c[1]) < f.r }
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { look.tx = e.clientX / innerWidth - 0.5; look.ty = 0.5 - e.clientY / innerHeight }
    if (drag) { const d = (e.clientX - drag.x) * 0.012; spin += d; v = d / 0.016; drag.x = e.clientX; if (Math.abs(e.clientX - drag.x0) > 6) drag.far = 1 } else if (e.target === canvas) canvas.classList.toggle('on-disc', on(e))
    kick()
  }, { passive: true })
  canvas.addEventListener('pointerdown', (e) => { if (on(e)) { e.preventDefault(); drag = { x: e.clientX, x0: e.clientX, far: 0 }; v = 0; canvas.setPointerCapture(e.pointerId) } })
  canvas.addEventListener('pointerup', () => { if (drag && !drag.far) onDisc(); if (drag) v = Math.max(-18, Math.min(18, v)); drag = null })
  canvas.addEventListener('pointercancel', () => { drag = null })
  new ResizeObserver(() => { size(); wake() }).observe(canvas)
  new IntersectionObserver(([e]) => { shown = e.isIntersecting; wake() }).observe(canvas)
  document.addEventListener('visibilitychange', wake)
  size(); kick()
  let asked = 0
  return {
    async insert(src) { // sem endereço, volta o disco do Felipe; trocar no meio da troca só muda o destino
      const me = ++asked; let to = src ? cache.get(src) : mine
      if (!to) {
        const img = await image(src).catch(() => null); if (!img) return
        const c = document.createElement('canvas'), s = Math.min(img.naturalWidth, img.naturalHeight); c.width = c.height = 512
        c.getContext('2d').drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 512, 512)
        cache.set(src, to = { t: texture(c, 3), print: 1 })
      }
      if (me !== asked) return
      if (to === now_) { next = null; return }
      if (!next) goal = Math.round(goal / 6.2832) * 6.2832 + 6.2832
      next = to; idle = 0; kick()
    },
  }
}
