// Abertura: o CD cai no aparelho, a tampa fecha, o disco gira e a câmera entra pelo furo até o site.
// Toca uma vez por visita, só na home; qualquer toque ou tecla pula. Sai do caminho em 4,6 s mesmo em aparelho lento.
import { T, pt, still } from './base.js'
import { label } from './scene.js'

const FIM = 4.6, CLARO = 3.0
const VS = '#version 300 es\nin vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }'
const FS = `#version 300 es
precision highp float; out vec4 o;
uniform vec2 uRes; uniform float uLid, uSpin, uGlow, uFlash, uTime; uniform vec3 uCam, uAlvo, uPos; uniform vec2 uTilt; uniform sampler2D uInk;
float hash(vec2 v){ vec3 q = fract(vec3(v.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float rbox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float cyl(vec3 p, float r, float h, float k){ vec2 d = abs(vec2(length(p.xz), p.y)) - vec2(r, h) + k; return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - k; }
float smax(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return max(a, b) + h * h * k * .25; }
float corpo(vec3 p){
  vec3 q = p - vec3(0., -.46, .16);
  float d = rbox(q, vec3(2.45, .46, 2.02), .17);
  d = max(d, -max(abs(p.y + .34) - .014, -(d + .035)));                                   // emenda das duas metades
  d = smax(d, -cyl(p, 1.62, .045, .02), .02);                                             // rebaixo da tampa
  d = smax(d, -cyl(p, 1.31, .22, .03), .03);                                              // poço do disco
  if (p.x > 1.5) d = max(d, -max(max(abs(fract(p.z * 7.) - .5) / 7. - .028, abs(p.x - 2.08) - .2), abs(p.z + .75) - .62) + .0);
  d = smax(d, -rbox(vec3(abs(p.x) - .78, p.y + .56, p.z - 2.2), vec3(.52, .15, .16), .05), .03);           // duas portas na frente
  d = max(d, -max(max(abs(p.y + .56) - .1, abs(p.z - 2.1) - .12), abs(abs(abs(p.x) - 1.92) - .1) - .035));
  d = min(d, cyl(p - vec3(0., -.13, 0.), .165, .09, .03));                                // eixo
  d = min(d, cyl(p - vec3(2.03, .01, 1.42), .2, .055, .03)); d = min(d, cyl(p - vec3(-2.03, .01, 1.42), .2, .055, .03));
  return d;
}
vec3 estudio(vec3 d){ // o que os plásticos e o metal refletem: duas caixas de luz e um fundo azul
  vec3 c = mix(vec3(.004, .010, .022), vec3(.02, .07, .15), smoothstep(-.3, .9, d.y));
  c += vec3(1., .97, .92) * 1.5 * smoothstep(.05, .0, abs(d.y - .72) - .10) * smoothstep(.5, .42, abs(d.x + .22));
  c += vec3(.25, .62, 1.) * 1.1 * smoothstep(.06, 0., abs(d.x - .82) - .06) * smoothstep(-.2, .2, d.y);
  return c + vec3(1., .42, .12) * .5 * smoothstep(.10, 0., abs(d.x + .9) - .02) * smoothstep(-.1, .2, d.y);
}
vec3 faixa(vec3 x){ return max(1. - x * x, 0.); }
vec3 arco(vec3 rad, vec3 L){ float u = abs(dot(rad, L)) * 2.7; vec3 c = vec3(0.); for (int n = 1; n < 5; n++) c += faixa(4. * (2. * u / float(n) - 1. - vec3(.75, .5, .25))); return c; }
void main(){
  vec2 uv = (gl_FragCoord.xy * 2. - uRes) / min(uRes.x, uRes.y * 1.25);
  vec3 f = normalize(uAlvo - uCam), r = normalize(cross(f, mix(vec3(0., 1., 0.), vec3(0., 0., -1.), smoothstep(.72, .97, -f.y)))), u = cross(r, f), D = normalize(f * 1.9 + r * uv.x + u * uv.y);
  vec3 c = vec3(.001, .003, .006); float T = 1e3;
  float tb = (-1.02 - uCam.y) / D.y;                                                       // mesa preta, com a luz azul caindo
  if (tb > 0.) { vec3 p = uCam + D * tb; float s = smoothstep(.0, 1.6, rbox(vec3(p.x, 0., p.z - .16), vec3(2.45, 1., 2.02), .3)); c = vec3(.012, .04, .075) * exp(-dot(p.xz, p.xz) * .035) * s + c; T = tb; }
  float t = max((.35 - uCam.y) / D.y, 0.), d = 1.;                                         // nada do aparelho passa dessa altura
  if (uCam.y < .35) t = 0.;
  for (int i = 0; i < 72 && t < T; i++) { d = corpo(uCam + D * t); if (d < .0012 * t) break; t += d * .92; }
  if (d < .003 * t && t < T) {
    vec3 p = uCam + D * t; vec2 e = vec2(.002, 0.); T = t;
    vec3 n = normalize(vec3(corpo(p + e.xyy) - corpo(p - e.xyy), corpo(p + e.yxy) - corpo(p - e.yxy), corpo(p + e.yyx) - corpo(p - e.yyx)));
    vec3 L = normalize(vec3(-.45, .9, .25)); float ao = clamp(corpo(p + n * .12) / .12, 0., 1.) * .7 + .3, ra = length(p.xz);
    float sd = 1. - .62 * smoothstep(1.5 + uPos.y * .3, .9 - uPos.y * .1, length(p.xz - uPos.xz - vec2(.45, -.25) * uPos.y)) / (1. + uPos.y * .7);
    vec3 cor = ra < 1.33 && p.y < -.03 ? vec3(.035, .04, .05) : vec3(.50, .52, .55);
    if (length(p.xz - vec2(2.03, 1.42)) < .17 && p.y > .02) cor = vec3(.75, .05, .09);
    if (p.z > 2.01 && abs(p.y + .56) < .145 && abs(abs(p.x) - .78) < .515) cor = vec3(.02, .024, .03);
    bool led = length(p.xz - vec2(-2.03, .98)) < .045 && p.y > -.02; if (led) cor = vec3(.02);
    c = cor * (max(dot(n, L), 0.) * 1.0 + .10 + .14 * max(n.y, 0.)) * ao * sd;
    c += estudio(reflect(D, n)) * (.05 + .5 * pow(1. - max(dot(-D, n), 0.), 4.)) * ao;
    c += (hash(floor(p.xz * 420.) + floor(p.y * 300.)) - .5) * .022;                        // plástico granulado
    if (led) c += mix(vec3(.5, .05, .04), vec3(.1, 1.4, .5), step(.01, uGlow)) * 1.6;
    c += vec3(.25, .65, 1.) * uGlow * .5 * exp(-max(ra - 1.2, 0.) * 2.6) * ao;
  }
  // o disco: um plano só, então cruza direto
  vec2 ct = cos(uTilt), st = sin(uTilt); vec3 N = normalize(vec3(st.y, ct.x * ct.y, st.x)), A = normalize(cross(N, vec3(0., 0., 1.))), B = cross(A, N);
  float cs = cos(uSpin), sn = sin(uSpin); vec3 X = A * cs + B * sn, Y = B * cs - A * sn;
  float td = dot(uPos - uCam, N) / dot(D, N);
  if (td > 0. && td < T) {
    vec3 h = uCam + D * td - uPos; vec2 q = vec2(dot(h, X), dot(h, Y)) / 1.2; float ra = length(q), w = fwidth(ra) * 1.2, m = smoothstep(1. + w, 1. - w, ra) * smoothstep(.125 - w, .125 + w, ra);
    if (m > 0.) {
      vec3 rad = normalize(X * q.x + Y * q.y), n = N * sign(dot(N, -D)), L1 = normalize(vec3(-.45, .9, .25)), L2 = normalize(vec3(.8, .4, .5)), R = reflect(D, n);
      vec3 k = vec3(.42, .46, .54) * (.35 + .5 * max(R.y, 0.)) + (arco(rad, L1 - D) * .42 + arco(rad, L2 - D) * .3) * (1. - .45 * uGlow) + estudio(R) * .55;
      if (dot(N, -D) > 0.) { vec4 i = texture(uInk, q * .5 + .5); k = mix(k, i.rgb / max(i.a, .01) * .9 + .02, i.a * (1. - smoothstep(9., 30., uGlow * 30.) * .55)); }
      float miolo = smoothstep(.355 + w, .355 - w, ra); k = mix(k, c * .7 + .16 + estudio(R) * .3, miolo * .85);
      k += .4 * (smoothstep(.014 + w, 0., abs(ra - .355)) + smoothstep(.012 + w, 0., abs(ra - .99)));
      k += vec3(.35, .75, 1.) * uGlow * (1.5 * exp(-ra * 5.) + .7 * pow(max(cos(atan(q.y, q.x) - uTime * 3.), 0.), 40.) * smoothstep(1., .2, ra));  // feixe do leitor
      c = mix(c, k, m); if (m > .5) T = td;
    }
  }
  // a tampa fumê, na dobradiça de trás
  vec3 H = vec3(0., .02, -1.58), V = vec3(0., sin(uLid), cos(uLid)), P = vec3(0., cos(uLid), -sin(uLid)), C = H + V * 1.58;
  float tl = dot(C - uCam, P) / dot(D, P);
  if (tl > 0. && tl < T + .02) {
    vec3 h = uCam + D * tl - C; vec2 q = vec2(h.x, dot(h, V)); float ra = length(q), w = fwidth(ra) * 1.2, m = smoothstep(1.56 + w, 1.56 - w, ra);
    if (m > 0.) {
      vec3 n = normalize(P * sign(dot(P, -D)) + normalize(h + 1e-4) * .10 * smoothstep(.9, 1.56, ra)); float fr = .06 + .8 * pow(1. - abs(dot(D, n)), 4.);
      vec3 k = c * vec3(.42, .58, .82) + vec3(.004, .014, .035) + estudio(reflect(D, n)) * (fr + .10);
      k = mix(k, vec3(.40, .42, .46) * (.4 + .6 * max(n.y, 0.)) + estudio(reflect(D, n)) * .3, smoothstep(1.36 - w, 1.36 + w, ra));      // aro de plástico
      k += .35 * smoothstep(.02 + w, 0., abs(ra - 1.36)) + .25 * smoothstep(.016 + w, 0., abs(ra - 1.54));
      c = mix(c, k, m);
    }
  }
  vec3 q = normalize(uPos + vec3(0., .02, 0.) - uCam); float g = max(dot(q, D), 0.);          // a luz que sobe pelo furo
  c += vec3(.35, .72, 1.) * uGlow * (.9 * pow(g, 90.) + .35 * pow(g, 14.)) + vec3(1.) * uGlow * 1.2 * pow(g, 900.);
  c = 1. - exp(-c * 1.75); c = pow(c, vec3(.82));
  c += (hash(gl_FragCoord.xy + fract(uTime) * 91.) - .5) * .05; c *= 1. - .05 * step(.5, fract(gl_FragCoord.y / 3.));
  o = vec4(mix(c, vec3(.955, .975, .99), uFlash), 1.);
}`

const prende = (v) => Math.max(0, Math.min(1, v)), faixa = (t, a, b) => { const x = prende((t - a) / (b - a)); return x * x * (3 - 2 * x) }, mistura = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k)

// clique da tampa, motor e acorde, sintetizados na hora: só existe quando alguém pede para rever
function toca() {
  const X = window.AudioContext ?? window.webkitAudioContext; if (!X) return () => {}
  const x = new X(), t = x.currentTime + 0.05, out = x.createGain(); out.gain.value = 0.5; out.connect(x.destination)
  const ruido = x.createBuffer(1, x.sampleRate * 2, x.sampleRate), d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const chia = (em, dur, f0, f1, vol) => { const s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(); s.buffer = ruido; s.loop = true; f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(f0, t + em); f.frequency.exponentialRampToValueAtTime(f1, t + em + dur); g.gain.setValueAtTime(0, t + em); g.gain.linearRampToValueAtTime(vol, t + em + dur * 0.15); g.gain.exponentialRampToValueAtTime(0.001, t + em + dur); s.connect(f).connect(g).connect(out); s.start(t + em); s.stop(t + em + dur) }
  const nota = (em, dur, hz, vol, tipo = 'triangle', sobe = 0.02) => { const o = x.createOscillator(), g = x.createGain(); o.type = tipo; o.frequency.setValueAtTime(hz, t + em); g.gain.setValueAtTime(0, t + em); g.gain.linearRampToValueAtTime(vol, t + em + sobe); g.gain.exponentialRampToValueAtTime(0.001, t + em + dur); o.connect(g).connect(out); o.start(t + em); o.stop(t + em + dur); return o }
  chia(1.02, 0.07, 2400, 1400, 0.7); nota(1.02, 0.12, 190, 0.5); chia(1.68, 0.09, 900, 420, 1); nota(1.68, 0.2, 92, 0.8, 'sine', 0.004)
  chia(1.8, 1.5, 260, 2600, 0.22); nota(1.8, 1.4, 58, 0.16, 'sawtooth', 0.6).frequency.exponentialRampToValueAtTime(210, t + 3.1)
  ;[73.42, 146.83, 220, 277.18, 369.99, 554.37].forEach((h, i) => nota(2.75 + i * 0.03, 3.4, h, 0.15, i % 2 ? 'sine' : 'triangle', 0.5))
  return () => { out.gain.setTargetAtTime(0, x.currentTime, 0.12); setTimeout(() => x.close(), 700) }
}

// devolve quando o branco cobre a tela: a página pode começar a pintura por baixo
export function abertura({ som = false } = {}) {
  if (still) return Promise.resolve()
  const caixa = document.createElement('div'); caixa.className = 'abre'; caixa.setAttribute('role', 'dialog'); caixa.setAttribute('aria-label', pt ? 'Abertura' : 'Intro')
  caixa.innerHTML = `<canvas aria-hidden="true"></canvas><p class="abre__nome" aria-hidden="true">${[...'Felipe'].map((c, i) => `<i style="--i:${i}">${c}</i>`).join('')}<b></b></p><button type="button">${T.pula}</button>`
  const cv = caixa.firstChild, gl = cv.getContext('webgl2', { antialias: false, alpha: false })
  if (!gl) return Promise.resolve()
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x) }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p) || [...gl.getAttachedShaders(p)].map((s) => gl.getShaderInfoLog(s)).join('')); return Promise.resolve() }
  gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const u = (n) => gl.getUniformLocation(p, n), L = Object.fromEntries(['uRes', 'uLid', 'uSpin', 'uGlow', 'uFlash', 'uTime', 'uCam', 'uAlvo', 'uPos', 'uTilt', 'uInk'].map((n) => [n, u(n)]))
  const volta = document.activeElement
  document.body.append(caixa); document.documentElement.classList.add('abrindo'); const botao = caixa.querySelector('button'); botao.focus({ preventScroll: true })
  const cala = som ? toca() : null
  let escala = 1, lento = 0, ultimo = 0, t0 = 0, fim = false, claro = null, frames = 0
  const pronto = new Promise((r) => { claro = r })
  const tinta = () => { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, label(T.disc)); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR) }
  const sai = () => {
    if (fim) return; fim = true; claro(); cala?.()
    removeEventListener('keydown', tecla, true); document.documentElement.classList.remove('abrindo')
    caixa.classList.add('sai'); volta?.focus?.({ preventScroll: true })
    const tira = () => { gl.getExtension('WEBGL_lose_context')?.loseContext(); caixa.remove() }
    caixa.addEventListener('animationend', (e) => e.target === caixa && tira()); setTimeout(tira, 900)
  }
  const tecla = (e) => { if (!['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) { e.preventDefault(); sai() } }
  caixa.addEventListener('click', sai); addEventListener('keydown', tecla, true)
  const quadro = (agora) => {
    if (fim) return
    t0 ||= agora; const t = (agora - t0) / 1000
    if (ultimo && frames++ > 2) { lento = agora - ultimo > 34 ? lento + 1 : 0; if (lento > 3 && escala > 0.4) { escala *= 0.75; lento = 0 } } ultimo = agora
    if (t > CLARO) { claro(); caixa.classList.add('nome') }
    if (t > FIM) return sai()
    if (t < CLARO + 0.35) {
      const w = innerWidth, h = innerHeight, s = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.1e6 / (w * h))) * escala, W = Math.round(w * s), H = Math.round(h * s); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H }
      const cai = prende(t / 1.05), queda = cai * cai, firme = faixa(t, 0.55, 1.05), alto = faixa(t, 1.25, 2.5), dentro = faixa(t, 2.35, 3.1) ** 2, retrato = h > w ? 0.94 : 1
      const pos = [0.5 * (1 - queda), -0.06 + 3.3 * (1 - queda) + Math.abs(Math.sin(Math.min(1, prende((t - 1.05) / 0.16)) * Math.PI)) * 0.05, 1.7 * (1 - queda)]
      let cam = mistura([1.1 * (1 - faixa(t, 0, 1.4) * 0.6), 4.2, 6.6], [0, 6.9, 0.7], alto).map((v) => v * retrato); cam = mistura(cam, [0, 0.1, 0.02], dentro)
      const giro = t < 1.05 ? -2.1 + t * 2 : t < 1.7 ? 0 : (t - 1.7) ** 2 * 9, treme = t > 1.68 && t < 1.8 ? Math.sin(t * 160) * 0.02 : 0
      gl.viewport(0, 0, W, H); gl.uniform2f(L.uRes, W, H); gl.uniform1f(L.uTime, t); gl.uniform1i(L.uInk, 0)
      gl.uniform1f(L.uLid, 1.78 * (1 - Math.min(1, prende((t - 1.22) / 0.46) ** 2.4))); gl.uniform1f(L.uSpin, giro); gl.uniform1f(L.uGlow, faixa(t, 1.9, 2.9) * 1.25); gl.uniform1f(L.uFlash, faixa(t, 2.72, 3.08))
      gl.uniform3f(L.uCam, cam[0], cam[1] + treme, cam[2]); gl.uniform3f(L.uAlvo, 0, -0.1 + 0.5 * (1 - firme) - dentro, 0.12 * (1 - alto)); gl.uniform3fv(L.uPos, pos); gl.uniform2f(L.uTilt, 0.95 * (1 - firme), -0.7 * (1 - firme))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    requestAnimationFrame(quadro)
  }
  Promise.race([document.fonts.load('700 100px Haas'), new Promise((r) => setTimeout(r, 500))]).catch(() => {}).then(() => { tinta(); requestAnimationFrame(quadro) })
  setTimeout(sai, 9000) // aba parada ou GL travado: nunca prende ninguém
  return pronto
}
const visto = () => { try { if (sessionStorage.getItem('abriu')) return true; sessionStorage.setItem('abriu', '1') } catch { return true } return false }
export const abreUmaVez = () => (location.hash || visto() ? Promise.resolve() : abertura())
