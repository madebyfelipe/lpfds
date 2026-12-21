// A capa de cada projeto: um detalhe da pintura em duas tintas, e na frente os aparelhos de policarbonato transparente
// com a tela do projeto dentro. O vidro é traçado no mesmo espaço em que o CSS inclina a tela, então os dois andam juntos.
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`
const FS = `#version 300 es
precision highp float; out vec4 o;
uniform sampler2D uImg; uniform vec2 uCv, uOrg, uArea, uLook, uFoco, uAlvo, uHalf, uSo, uBox; uniform vec3 uTom[3], uC; uniform vec4 uCast[2]; uniform vec2 uCastR[2]; uniform mat3 uM;
uniform float uS, uTime, uBlock, uZoom, uUp, uFrente, uBz, uR, uD, uScrR, uTem, uIn;
float hash(vec2 v){ vec3 q = fract(vec3(v.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 spec(float t){ return clamp(vec3(1.5) - abs(fract(t + vec3(0., .66, .33)) * 6. - 3.) + .5, 0., 1.); }
float rr(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
vec3 tom(float l){ l = l * l * (3. - 2. * l); return l < .5 ? mix(uTom[0], uTom[1], l * 2.) : mix(uTom[1], uTom[2], l * 2. - 1.); }
vec2 onde(vec2 px){ // o foco da pintura cai sempre no mesmo ponto da caixa
  float k = max(uArea.x, uArea.y * 1.667) * uZoom; vec2 sz = vec2(k, k / 1.667), at = uAlvo * uArea - uFoco * sz;
  at = clamp(at, uArea - sz, vec2(0.)); return (px - at) / sz;
}
vec3 pintura(vec2 px, float lod){
  vec2 u = onde(px); float h = textureLod(uImg, u, 5.).r; u += (h - .5) * uLook * vec2(-.022, .026) + vec2(0., uUp * (.05 + h * .05));
  float l = textureLod(uImg, u, lod).r; vec3 c = tom(l);
  float faixa = dot(px / uArea.y, vec2(.80, .60)) - uTime * .07 - uLook.x * .5; float f = fract(faixa * .55); // luz que o disco joga na parede
  float m = smoothstep(.0, .10, f) * smoothstep(.34, .16, f); c = mix(c, 1. - (1. - c) * (1. - spec(f * 4.2) * .8), m * (.12 + l * .42)); return c;
}
vec3 studio(vec3 d){ d.y = -d.y; float y = d.y; vec3 c = mix(vec3(.05, .07, .13), vec3(.42, .50, .62), smoothstep(-.9, .0, y)); c = mix(c, vec3(.10, .13, .22), smoothstep(-.02, .06, y)); c = mix(c, vec3(.78, .88, 1.), smoothstep(.12, .95, y));
  c += 1.5 * smoothstep(.10, .0, abs(d.x + .55) - .17) * smoothstep(-.25, .1, y); c += .8 * smoothstep(.06, .0, abs(d.x - .72) - .06) * smoothstep(-.6, -.2, y); return c; }
float vidro(vec3 p){ float e = uBz * .72; vec2 w = vec2(rr(p.xy - uSo, uBox, uR), abs(p.z) - uBz) + e; return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - e; }
float cromo(vec3 p){ // moldura da tela e quatro parafusos dentro do plástico
  float a = abs(rr(p.xy, uHalf + 5., uScrR + 5.)) - 2.4; vec2 w = vec2(a, abs(p.z - uBz * .35) - uBz * .3); float d = max(w.x, w.y);
  vec2 q = abs(p.xy - uSo) - uBox + uR * .52; float g = max(length(q) - uR * .17, abs(p.z) - uBz * .5); return min(d, g); }
vec3 nv(vec3 p){ vec2 e = vec2(.35, -.35); return normalize(e.xyy * vidro(p + e.xyy) + e.yyx * vidro(p + e.yyx) + e.yxy * vidro(p + e.yxy) + e.xxx * vidro(p + e.xxx)); }
vec3 nq(vec3 p){ vec2 e = vec2(.35, -.35); return normalize(e.xyy * cromo(p + e.xyy) + e.yyx * cromo(p + e.yyx) + e.yxy * cromo(p + e.yxy) + e.xxx * cromo(p + e.xxx)); }
void main(){
  vec2 px = uOrg + vec2(gl_FragCoord.x, uCv.y - gl_FragCoord.y) / uS, q0 = uBlock > 1. ? (floor(px / uBlock) + .5) * uBlock : px;
  vec4 c = vec4(0.);
  if (uFrente < .5) c = vec4(pintura(q0, uBlock > 1. ? 3. : 0.), 1.);
  // sombra dos aparelhos na parede, com a luz colorida que atravessa o plástico
  for (int i = 0; i < 2; i++) { if (float(i) < uFrente || uCast[i].z < 1.) continue; float b = i == 0 ? 1. : .5; vec2 v = px - uCast[i].xy; float d = rr(v - vec2(-34., 58.) * b, uCast[i].zw, uCastR[i].x);
    float s = smoothstep(80. * b, -70. * b, d) * .66 * uCastR[i].y, k = exp(-abs(d + 26. * b) / (13. * b)) * .30 * uCastR[i].y; if (uFrente < .5) c.rgb = c.rgb * (1. - s) + uTom[0] * s * .5 + mix(uTom[1], uTom[2], .5) * k * .7; else c = vec4(uTom[0] * .3 * s, s); }
  if (uTem > .5) {
    vec3 ro = vec3(uArea * .5, uD), rd = normalize(vec3(px, 0.) - ro); vec3 a = (ro - uC) * uM, d = rd * uM; // para dentro do aparelho
    vec3 h = vec3(uBox, uBz) + 1., so = vec3(uSo, 0.), t1 = (-h - a + so) / d, t2 = (h - a + so) / d, lo = min(t1, t2), hi = max(t1, t2); float t = max(max(lo.x, lo.y), lo.z), tf = min(min(hi.x, hi.y), hi.z);
    if (t < tf) {
      float s = 1.; for (int i = 0; i < 26; i++) { s = vidro(a + d * t); if (s < .12 || t > tf) break; t += s; }
      float cover = smoothstep(1.1, 0., s);
      if (cover > 0. && t < tf + 1.) {
        vec3 p = a + d * t, n = nv(p), r = reflect(d, n), col; float al = 1.;
        if (d.z < 0. && p.z > uBz - 1.5 && rr(p.xy, uHalf - 1., uScrR) < 0.) col = vec3(.02);
        else {
          float fr = .05 + .95 * pow(1. - max(dot(-d, n), 0.), 4.); vec3 f = refract(d, n, 1. / 1.36); float l = 1.; int oque = 0;
          for (int i = 0; i < 26; i++) { vec3 q = p + f * l; float g = -vidro(q), m = cromo(q); if (m < .3) { oque = 1; break; } if (rr(q.xy, uHalf + 2., uScrR) < 0. && q.z < uBz * .6) { oque = 2; break; } if (g < .2 && l > 3.) break; l += max(min(max(g, .8), m), .8); }
          vec3 q = p + f * l; vec3 tinta = mix(uTom[1], uTom[2], .62);
          if (oque == 1) col = studio(uM * reflect(f, nq(q))) * vec3(.95, .98, 1.04) + .1;
          else if (oque == 2) col = uTom[0] * .35 + .03;
          else { vec3 m = nv(q), g = refract(f, -m, 1.36); if (dot(g, g) < .1) g = reflect(f, -m); vec3 w = uC + uM * q, e = uM * g; vec2 off = clamp(e.xy / max(abs(e.z), .28), -2.4, 2.4) * 120.;
            if (uFrente < .5) col = vec3(pintura(w.xy + off * .86, 0.).r, pintura(w.xy + off, 0.).g, pintura(w.xy + off * 1.16, 0.).b); else { col = tinta; al = .42; }
            col += .5 * pow(max(dot(uM * -m, normalize(vec3(.3, -.8, .4))), 0.), 3.); }
          vec3 ab = exp(-(1. - tinta) * (l / uBz * .34 + .08)); if (oque != 1) col = col * ab + .07;
          float borda = pow(1. - abs(n.z), 1.4); col += spec(dot(p.xy, vec2(.0042, .0031)) + uLook.x * .6 + n.x * .35) * borda * .20 + borda * .10; // arco-íris na quina
          vec3 R = uM * r; col = mix(col, studio(R), fr); col += pow(max(dot(R, normalize(vec3(-.42, -.62, .66))), 0.), 60.) * .9; al = max(al, min(1., fr + borda * .5 + float(oque)));
        }
        c = mix(c, vec4(col * al, al + (1. - al) * c.a) + vec4(c.rgb * (1. - al), 0.), cover);
      }
    }
  }
  float g = hash(floor(px * 1.4) + floor(uTime * 12.) * 17.) - .5; c.rgb += g * .085 * c.a * (1. - .4 * dot(c.rgb, vec3(.33))); c.rgb *= 1. - .045 * step(.5, fract(px.y / 3.));
  o = clamp(c, 0., 1.);
}`
const D = 1500
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
// mesma conta do CSS rotateX() rotateY(), em colunas
const mat = (a, b) => { const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)]; return [cb, sa * sb, -ca * sb, 0, ca, sa, sb, -sa * cb, ca * cb] }

// `list`: elementos .capa__art com data-arte (arquivo, foco x, foco y) e data-tons (escuro, meio, claro)
export function capas(list, still) {
  if (!list.length) return
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { antialias: false, alpha: true, preserveDrawingBuffer: true })
  const p = gl?.createProgram()
  if (gl) {
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)) }
    gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  } else document.documentElement.classList.add('no-gl')
  const u = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k))) })
  const tex = new Map()
  const load = (nome) => { // uma textura por detalhe, carregada só quando a capa chega perto
    if (!gl || tex.has(nome)) return
    tex.set(nome, null); const i = new Image()
    i.onload = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v); tex.set(nome, t); kick() }
    i.src = `/assets/novo/p-${nome}.webp`
  }
  const items = list.map((el) => {
    const [arte, fx, fy] = el.dataset.arte.split(','), capa = el.closest('.capa')
    return { el, capa, arte, foco: [+fx, +fy], tons: el.dataset.tons.split(',').flatMap(hex), fundo: el.querySelector('.capa__fundo'), frente: el.querySelector('.capa__frente'), look: [0, 0], to: [0, 0], on: false, born: 0, k: 0, v: 0, go: false,
      pecas: [['.tela__win', 0.042, 15, 1], ['.fone', 0.055, 8, 0]].map(([s, a, b, queixo]) => { const e = el.querySelector(s); return e && { e, a, b, queixo } }) }
  })
  const medir = (o) => {
    const w = o.el.clientWidth, h = o.el.clientHeight, retrato = w < h * 1.15; o.w = w; o.h = h; o.retrato = retrato
    o.s = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.7e6 / (w * h)))
    for (const c of o.pecas) if (c) {
      let x = 0, y = 0; for (let e = c.e; e && e !== o.el; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop }
      const cw = c.e.offsetWidth, ch = c.e.offsetHeight, rim = Math.max(c.b, cw * c.a), q = c.queixo ? rim * 0.5 : 0
      Object.assign(c, { x: x + cw / 2, y: y + ch / 2, w: cw, h: ch, rim, half: [cw / 2, ch / 2], so: [0, q], box: [cw / 2 + rim, ch / 2 + rim + q], bz: rim * (c.queixo ? 0.75 : 0.8), r: c.queixo ? rim * 1.6 : cw * 0.15 + rim, sr: c.queixo ? 6 : cw * 0.13 })
      c.e.style.borderRadius = `${c.sr}px`
    }
    o.capa.style.setProperty('--h', `${o.capa.offsetHeight}px`)
  }
  const paint = (o, now) => {
    if (!o.w) medir(o)
    const t = now / 1000, next = o.capa.nextElementSibling?.getBoundingClientRect(), topo = o.capa.getBoundingClientRect(), vh = innerHeight
    const some = still || !next || !o.capa.matches('.empilha') ? 0 : Math.max(0, Math.min(1, 1 - next.top / vh)), sobe = still ? 0 : Math.max(-1, Math.min(1, topo.top / vh))
    const at = o.pecas.map((c, i) => {
      if (!c) return null
      const s = still ? 0 : 1, k = 1 - Math.min(1, Math.max(0, o.k - i * 0.0)), base = i ? [0.03, 0.30] : [0.05, -0.23]
      const a = base[0] - o.look[1] * 0.22 + s * Math.sin(t * 0.8 + i * 2) * 0.022 + some * 0.5, b = base[1] * (o.retrato ? 0.8 : 1) + o.look[0] * 0.34 + s * Math.sin(t * 0.6 + i * 1.7) * 0.05 + (i ? 1.5 : -1.3) * k
      const x = o.look[0] * (i ? 20 : 9) + (i ? 220 : 120) * k, y = -o.look[1] * (i ? 13 : 6) + s * Math.sin(t * 0.9 + i * 1.3) * 5 + sobe * (i ? 90 : 40) + 90 * k, z = (i ? 40 : -20) - some * 420 - 500 * k
      c.e.style.transform = `translate3d(${x}px,${y}px,${z}px) rotateX(${a}rad) rotateY(${b}rad) translateZ(${c.bz}px)`; c.e.style.setProperty('--luz', `${(b * 130 + 50).toFixed(1)}%`)
      return { m: mat(a, b), c: [c.x + x, c.y + y, z], b }
    })
    if (!gl || !tex.get(o.arte)) return
    const age = o.born ? (now - o.born) / 1000 : 0
    gl.bindTexture(gl.TEXTURE_2D, tex.get(o.arte)); gl.uniform2f(u.uArea, o.w, o.h); gl.uniform2fv(u.uLook, o.look); gl.uniform2fv(u.uFoco, o.foco); gl.uniform2fv(u.uAlvo, o.retrato ? [0.46, 0.2] : [0.25, 0.36]); gl.uniform3fv(u.uTom, o.tons)
    gl.uniform1f(u.uTime, still ? 3 : t % 600); gl.uniform1f(u.uZoom, 1.06); gl.uniform1f(u.uUp, sobe); gl.uniform1f(u.uD, D)
    gl.uniform1f(u.uBlock, still ? 1 : [56, 40, 28, 20, 14, 10, 7, 4][Math.floor(age / 0.09)] ?? 1)
    gl.uniform4fv(u.uCast, o.pecas.flatMap((c, i) => (c ? [at[i].c[0], at[i].c[1] + c.so[1], c.box[0] * Math.cos(at[i].b) * (1 + at[i].c[2] / D), c.box[1] * (1 + at[i].c[2] / D)] : [0, 0, 0, 0]))); gl.uniform2fv(u.uCastR, o.pecas.flatMap((c) => (c ? [c.r, Math.min(1, o.k)] : [0, 0])))
    const passo = (alvo, c, i, frente) => {
      let x = 0, y = 0, w = o.w, h = o.h
      if (frente) { const m = 90; x = Math.floor(c.x - c.box[0] - m); y = Math.floor(c.y - c.box[1] - m); w = Math.ceil(c.box[0] * 2 + m * 2); h = Math.ceil(c.box[1] * 2 + m * 2) }
      const W = Math.round(w * o.s), H = Math.round(h * o.s)
      if (alvo.width !== W || alvo.height !== H) { alvo.width = W; alvo.height = H; alvo.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px` }
      if (cv.width < W || cv.height < H) { cv.width = Math.max(cv.width, W); cv.height = Math.max(cv.height, H) }
      gl.viewport(0, 0, W, H); gl.uniform2f(u.uCv, W, H); gl.uniform2f(u.uOrg, x, y); gl.uniform1f(u.uS, o.s); gl.uniform1f(u.uFrente, frente ? 1 : 0); gl.uniform1f(u.uTem, c ? 1 : 0)
      if (c) { gl.uniform3fv(u.uC, at[i].c); gl.uniformMatrix3fv(u.uM, false, at[i].m); gl.uniform2fv(u.uHalf, c.half); gl.uniform2fv(u.uSo, c.so); gl.uniform2fv(u.uBox, c.box); gl.uniform1f(u.uBz, c.bz); gl.uniform1f(u.uR, c.r); gl.uniform1f(u.uScrR, c.sr) }
      gl.scissor(0, 0, W, H); gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3)
      const g = (alvo.g ??= alvo.getContext('2d')); g.clearRect(0, 0, W, H); g.drawImage(cv, 0, cv.height - H, W, H, 0, 0, W, H)
    }
    passo(o.fundo, o.pecas[0], 0, false); if (o.pecas[1] && o.frente) passo(o.frente, o.pecas[1], 1, true)
  }
  let raf = 0, last = 0
  const frame = (now) => {
    raf = 0
    if (now - last > 30) { const dt = Math.min(0.06, (now - last) / 1000); last = now
      for (const o of items) if (o.on) {
        if (tex.get(o.arte)) o.born ||= now
        if (o.go) { o.v += ((1 - o.k) * 46 - o.v * 9.5) * dt; o.k += o.v * dt } // mola: chega girando e assenta
        o.look[0] += (o.to[0] - o.look[0]) * 0.14; o.look[1] += (o.to[1] - o.look[1]) * 0.14; paint(o, now)
      } }
    kick()
  }
  const kick = () => { if (still) return items.forEach((o) => { if (o.on) { o.k = 1; paint(o, 3000) } }); if (!raf && !document.hidden && items.some((o) => o.on)) raf = requestAnimationFrame(frame) }
  const io = new IntersectionObserver((es) => { for (const e of es) items.find((x) => x.el === e.target).on = e.isIntersecting; kick() })
  const perto = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { perto.unobserve(e.target); load(items.find((x) => x.el === e.target).arte) } }), { rootMargin: '120% 0px' })
  const chega = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { chega.unobserve(e.target); items.find((x) => x.el === e.target).go = true } }), { threshold: 0.3 })
  const ro = new ResizeObserver((es) => { for (const e of es) medir(items.find((x) => x.el === e.target)); kick() })
  items.forEach((o) => {
    medir(o); io.observe(o.el); perto.observe(o.el); chega.observe(o.el); ro.observe(o.el)
    o.el.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const b = o.el.getBoundingClientRect(); o.to = [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2] }, { passive: true })
    o.el.addEventListener('pointerleave', () => { o.to = [0, 0] })
  })
  if (still) addEventListener('scroll', () => items.some((o) => o.on && !o.born && tex.get(o.arte)) && kick(), { passive: true })
  document.addEventListener('visibilitychange', () => { last = 0; kick() })
}
