// Um objeto por projeto, na matéria dos anúncios da virada do século: plástico translúcido com cromo por dentro.
// Cada um é uma função de distância; a luz entra, perde cor pela espessura e reflete um estúdio. Um contexto WebGL só, copiado para cada seção.
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`
const HEAD = `#version 300 es
precision highp float; out vec4 o; uniform float uN, uTime; uniform vec2 uLook; uniform mat3 uCam; uniform vec3 uFloor, uTint;
#define T uTime
mat2 ro(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float ell(vec3 p, vec3 r){ float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.) / k1; }
float cap(vec3 p, vec3 a, vec3 b, float r){ vec3 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r; }
float tor(vec3 p, float R, float r){ return length(vec2(length(p.xz) - R, p.y)) - r; }
`
// glass(p) = casca translúcida; core(p) = metal
const MODELS = {
  bb: { tint: [0.42, 1.25, 0.14], glass: `
    float d = 9.; for (int i = 0; i < 5; i++) { float f = float(i), y = .62 - f * .33, R = (i == 0 ? .40 : i == 1 ? .62 : i == 2 ? .64 : i == 3 ? .50 : .20), n = (i == 0 ? 6. : i == 1 ? 8. : i == 2 ? 8. : i == 3 ? 7. : 3.);
      float a = atan(p.z, p.x) + f * .42 + T * .0, w = 6.28318 / n; a = mod(a + w * .5, w) - w * .5; float r = length(p.xz); vec3 q = vec3(cos(a) * r - R, p.y - y, sin(a) * r); d = smin(d, length(q) - .262, .05); }
    return d;`, core: `
    float a = atan(p.z, p.x), w = 6.28318 / 5.; a = mod(a, w) - w * .5; float r = length(p.xz); vec3 q = vec3(cos(a) * r, p.y - .92 - r * r * .16, sin(a) * r);
    float l = ell(q - vec3(.36, 0., 0.), vec3(.40, .05, .15)); return smin(l, cap(p, vec3(0., .85, 0.), vec3(.1, 1.36, 0.), .05), .1);`, cam: 'vec3(.34, T * .5, .18)' },
  oli: { tint: [0.42, 0.16, 0.08], glass: `
    p.xy *= ro(.22 + sin(T * 42.) * .05 * step(mod(T, 2.4), .9)); float bow = p.x * p.x * .22; vec3 q = p + vec3(0., bow - .28, 0.);
    float d = max(abs(q.x) - .98, length(vec2(q.y * 1.15, q.z)) - .2) ; d = smin(d, cap(q, vec3(-.95, 0., 0.), vec3(.95, 0., 0.), .2), .05);
    for (int s = -1; s < 2; s += 2) { vec3 e = q - vec3(float(s) * .94, -.2, 0.); vec2 c = vec2(length(e.xz) - .34, abs(e.y) - .16); d = smin(d, min(max(c.x, c.y), 0.) + length(max(c, 0.)) - .06, .22); }
    return d;`, core: `
    p.xy *= ro(.22 + sin(T * 42.) * .05 * step(mod(T, 2.4), .9)); float bow = p.x * p.x * .22; vec3 q = p + vec3(0., bow - .28, 0.);
    float d = 9.; for (int s = -1; s < 2; s += 2) { vec3 e = q - vec3(float(s) * .94, -.2, 0.); vec2 c = vec2(length(e.xz) - .22, abs(e.y) - .07); d = min(d, min(max(c.x, c.y), 0.) + length(max(c, 0.)) - .02); }
    float a = q.x * 26.; vec2 h = q.yz - .085 * vec2(cos(a), sin(a)); return min(d, max((length(h) - .035) * .45, abs(q.x) - .82));`, cam: 'vec3(-.22, sin(T * .7) * .38, 0.)' },
  hs: { tint: [0.0, 1.0, 0.72], glass: `
    float b = mod(T, 1.15); b = 1. + .07 * (exp(-b * 9.) + .6 * exp(-abs(b - .26) * 12.)); p /= b; p.y -= .06; vec3 q = p; q.x = sqrt(q.x * q.x + .012);
    q.y -= q.x * .55 - q.x * q.x * .12; return (length(vec3(q.x * .98, q.y * 1.06, q.z * (1.65 - q.y * .3))) - .92) * .55;`, core: `
    float b = mod(T, 1.15); float y = 0., x = p.x; float s = x + .1; y = .42 * exp(-pow((s - .02) * 13., 2.)) - .26 * exp(-pow((s - .17) * 13., 2.)) - .10 * exp(-pow((s + .16) * 13., 2.)) + .08 * exp(-pow((s - .45) * 9., 2.));
    return max((length(vec2(p.y - y - .05, p.z)) - .045) * .32, abs(x) - .66);`, cam: 'vec3(.10, sin(T * .8) * .75, -.08)' },
  sonar: { tint: [1.35, 0.5, 0.02], glass: 'return length(p) - .60;', core: `
    vec3 a = p, b = p, c = p; a.xy *= ro(.5); a.yz *= ro(T * .8); b.xy *= ro(-.6); b.yz *= ro(-T * .6 + 1.); c.yz *= ro(1.2 + sin(T * .5)); c.xy *= ro(T * .5);
    float s = length(p) - .16 - .05 * sin(T * 3.); float ring = mod(T * .5, 1.);
    return min(min(s, tor(c, .38, .022)), min(tor(a, .86, .042), tor(b, 1.08, .042)));`, cam: 'vec3(.35, T * .3, 0.)' },
  belt: { tint: [0.95, 0.9, 0.78], glass: `
    vec3 q = p; q.x = abs(q.x); float d = ell(p - vec3(0., -.14, 0.), vec3(.95, .80, .72)); vec3 a = vec3(.56, .34, 0.), t = vec3(.74, 1.02, -.04); float h = clamp(dot(q - a, t - a) / dot(t - a, t - a), 0., 1.);
    vec3 e = q - mix(a, t, h); e.z *= 1.7; float r = mix(.40, .05, h); return smin(d, (length(e) - r) * .62, .16);`, core: `
    vec3 q = p; q.x = abs(q.x); float bl = mod(T, 3.6) > 3.45 ? .15 : 1.; vec3 e = q - vec3(.36, -.06, .60); e.xy *= ro(-.28); float d = ell(e, vec3(.20, .115 * bl + .01, .10)); d = max(d, -ell(e - vec3(0., 0., .09), vec3(.035, .11, .08)));
    return min(d, ell(p - vec3(0., -.34, .60), vec3(.08, .05, .06)));`, cam: 'vec3(-uLook.y * .5 + .05, uLook.x * .8, sin(T * 1.1) * .05)' },
  lotus: { tint: [0.0, 0.95, 0.28], glass: `
    p /= 1.42; p.y += .30; float d = 9., op = .5 - .5 * cos(T * .7); for (int i = 0; i < 3; i++) { float f = float(i), n = 8. - f * 1.5; n = floor(n); float w = 6.28318 / n, a = atan(p.z, p.x) + f * .4; a = mod(a + w * .5, w) - w * .5; float r = length(p.xz);
      vec2 q = vec2(cos(a) * r, p.y); float t = mix(1.05, .52, op) + f * .24, z = sin(a) * r; q = ro(t) * q; q.y -= .16 * (q.x - .5) * (q.x - .5); vec3 e = vec3(q.x - .55 + f * .05, q.y, z); d = min(d, ell(e, vec3(.56 - f * .04, .075, .235))); }
    return d * .95;`, core: 'p /= 1.42; p.y += .16; return ell(p, vec3(.13, .16, .13)) * 1.2;', cam: 'vec3(.55, T * .3, 0.)' },
}
const TAIL = `
vec3 studio(vec3 d){ // duas caixas de luz e um horizonte: é o que faz o cromo parecer cromo
  float y = d.y; vec3 c = mix(vec3(.05, .07, .13), vec3(.42, .50, .62), smoothstep(-.9, .0, y)); c = mix(c, vec3(.10, .13, .22), smoothstep(-.02, .06, y)); c = mix(c, vec3(.78, .88, 1.), smoothstep(.12, .95, y));
  c += 1.5 * smoothstep(.10, .0, abs(d.x + .55) - .17) * smoothstep(-.25, .1, y); c += .8 * smoothstep(.06, .0, abs(d.x - .72) - .06) * smoothstep(-.6, -.2, y); return c;
}
vec3 ng(vec3 p){ vec2 e = vec2(.0025, -.0025); return normalize(e.xyy * glass(p + e.xyy) + e.yyx * glass(p + e.yyx) + e.yxy * glass(p + e.yxy) + e.xxx * glass(p + e.xxx)); }
vec3 nc(vec3 p){ vec2 e = vec2(.0025, -.0025); return normalize(e.xyy * core(p + e.xyy) + e.yyx * core(p + e.yyx) + e.yxy * core(p + e.yxy) + e.xxx * core(p + e.xxx)); }
vec3 chrome(vec3 p, vec3 d){ vec3 n = nc(p), r = reflect(d, n); return studio(r * uCam) * vec3(.93, .97, 1.05) + .12; }
void main(){
  vec2 s = (gl_FragCoord.xy / uN * 2. - 1.) * 1.52; vec3 ro_ = vec3(s * .72, 5.), rd = normalize(vec3(s, 0.) - ro_); 
  // câmera gira em volta do objeto
  mat3 M = uCam; vec3 p0 = ro_ * M, d = rd * M; 
  float t = 3.2, near = 9., tc = 9.; bool hit = false; int kind = 0;
  for (int i = 0; i < 72; i++) { vec3 p = p0 + d * t; float a = glass(p), b = core(p), m = min(a, b); if (m < near) near = m; if (m < .0016) { hit = true; kind = a < b ? 1 : 2; break; } t += m * .86; if (t > 7.) break; }
  if (!hit) { float a = smoothstep(3.2 / uN * 1.6, 0., near); o = vec4(uFloor * .5, 1.) * a * .35; return; }
  vec3 p = p0 + d * t, c;
  if (kind == 2) c = chrome(p, d);
  else {
    vec3 n = ng(p), r = reflect(d, n), f = refract(d, n, 1. / 1.28); float fr = .05 + .95 * pow(1. - max(dot(-d, n), 0.), 4.);
    float l = .02; bool metal = false; vec3 q = p;
    for (int i = 0; i < 40; i++) { q = p + f * l; float a = -glass(q), b = core(q); if (b < .002) { metal = true; break; } if (a < .0015 && l > .05) break; l += max(min(max(a, .004), b) * .9, .008); if (l > 3.) break; }
    vec3 back; if (metal) back = chrome(q, f); else { vec3 m = ng(q); vec3 g = reflect(f, -m); back = mix(uFloor, vec3(1.), .72) * (.62 + .5 * smoothstep(-.8, .9, dot(-m, vec3(0., 1., 0.) * M))) + .25 * studio(normalize(f - m * .35) * M) + .7 * pow(max(dot(-m, normalize(vec3(-.3, .8, -.4) * M)), 0.), 3.); }
    vec3 ab = exp(-uTint * (l * 1.75 + .22)); c = back * ab + (1. - ab) * .03;
    c += ab * .16 * pow(1. - max(dot(-d, n), 0.), 1.5); // o plástico acende na borda
    c = mix(c, studio(r * M), fr); c += pow(max(dot(r, normalize(vec3(-.5, .75, .6) * M)), 0.), 70.) * 1.1;
  }
  float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + T) * 43758.5453) - .5; c += g * .05;
  o = vec4(clamp(c, 0., 1.), 1.);
}`

export function props(list, still) { // list: [{ canvas, id }]
  const cv = document.createElement('canvas')
  const gl = cv.getContext('webgl2', { antialias: false, alpha: true, preserveDrawingBuffer: true }); if (!gl) return
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0)
  const build = (id) => {
    const m = MODELS[id], p = gl.createProgram(), fs = `${HEAD}float glass(vec3 p){${m.glass}}\nfloat core(vec3 p){${m.core}}\n${TAIL}`
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); if (import.meta.env.DEV && !gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(id, gl.getShaderInfoLog(x)) }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); return { p, u: Object.fromEntries(['uN', 'uTime', 'uLook', 'uCam', 'uFloor', 'uTint'].map((k) => [k, gl.getUniformLocation(p, k)])) }
  }
  const cam = Object.fromEntries(Object.entries(MODELS).map(([k, m]) => [k, new Function('T', 'uLook', `const sin = Math.sin, vec3 = (...a) => a; return ${m.cam}`)]))
  const items = list.map(({ canvas, id }) => ({ canvas, id, ctx: canvas.getContext('2d'), on: false, spin: 0, v: 0, look: [0, 0], n: 0 }))
  const rot = ([x, y, z]) => { // rz * rx * ry, em colunas
    const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)]
    const m = [[c, 0, d], [b * d, a, -b * c], [-a * d, b, a * c]], q = [[e, -f, 0], [f, e, 0], [0, 0, 1]].map((r) => [0, 1, 2].map((j) => r[0] * m[0][j] + r[1] * m[1][j] + r[2] * m[2][j]))
    return [0, 1, 2].flatMap((j) => q.map((r) => r[j]))
  }
  const paint = (o, t) => {
    const n = Math.min(440, Math.round(o.canvas.clientWidth * Math.min(2, devicePixelRatio || 1))); if (!n) return
    if (o.n !== n) { o.n = o.canvas.width = o.canvas.height = n; o.floor = getComputedStyle(o.canvas.closest('.work')).backgroundColor.match(/[\d.]+/g).slice(0, 3).map((x) => x / 255) }
    if (cv.width !== n) cv.width = cv.height = n
    const { p, u } = (o.prog ??= build(o.id)); gl.useProgram(p); gl.viewport(0, 0, n, n); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    const e = cam[o.id](t, { x: o.look[0], y: o.look[1] }); e[1] += o.spin
    gl.uniform1f(u.uN, n); gl.uniform1f(u.uTime, t); gl.uniform2fv(u.uLook, o.look); gl.uniformMatrix3fv(u.uCam, false, rot(e)); gl.uniform3fv(u.uFloor, o.floor); gl.uniform3fv(u.uTint, MODELS[o.id].tint)
    gl.drawArrays(gl.TRIANGLES, 0, 3); o.ctx.clearRect(0, 0, n, n); o.ctx.drawImage(cv, 0, 0)
  }
  let raf = 0, last = 0, ptr = null
  const frame = (now) => {
    raf = 0
    if (now - last > 31) { const dt = Math.min(0.1, (now - last) / 1000); last = now
      for (const o of items) if (o.on) {
        o.v *= Math.exp(-dt * 1.8); o.spin += o.v * dt; if (Math.abs(o.v) < 0.6) o.spin += (Math.round(o.spin / 6.2832) * 6.2832 - o.spin) * Math.min(1, dt * 3)
        if (ptr) { const b = o.canvas.getBoundingClientRect(), x = (ptr[0] - b.left - b.width / 2) / 420, y = (b.top + b.height / 2 - ptr[1]) / 420, l = Math.hypot(x, y) || 1, k = Math.min(1, l) / l; o.look[0] += (x * k - o.look[0]) * 0.25; o.look[1] += (y * k - o.look[1]) * 0.25 } else { o.look[0] = Math.sin(now / 900) * 0.8; o.look[1] = Math.sin(now / 1300) * 0.4 }
        paint(o, now / 1000)
      } }
    kick()
  }
  const kick = () => { if (!raf && !still && !document.hidden && items.some((o) => o.on)) raf = requestAnimationFrame(frame) }
  const io = new IntersectionObserver((es) => { for (const e of es) { const o = items.find((x) => x.canvas === e.target); o.on = e.isIntersecting; if (still && o.on) paint(o, 1.4) } kick() }, { rootMargin: '60px' })
  items.forEach((o) => { io.observe(o.canvas); o.canvas.addEventListener('pointerdown', () => { o.v = 16; kick() }) })
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') ptr = [e.clientX, e.clientY] }, { passive: true })
  document.addEventListener('visibilitychange', kick)
}
