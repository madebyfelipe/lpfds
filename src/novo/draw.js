import BOX from './caixas.json'
// A tela se monta na frente de quem olha: o cursor traça cada caixa da interface e a textura
// carrega dentro dela, de blocos grandes até a nitidez, como o console lendo o disco.
const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = no; i.src = src })
const small = (img, w) => { const c = document.createElement('canvas'); c.width = w; c.height = Math.max(1, Math.round((w * img.naturalHeight) / img.naturalWidth)); c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, c.width, c.height); return c }
const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
const fit = (cv) => { const d = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h } return [w, h, d] }
const cursor = (g, x, y, s) => { // ponteiro de 11 x 16 pixels
  const M = ['#', '##', '#o#', '#oo#', '#ooo#', '#oooo#', '#ooooo#', '#oooooo#', '#ooooooo#', '#oooo#####', '#oo#oo#', '#o##oo#', '##  #oo#', '#   #oo#', '     ##']
  M.forEach((r, j) => [...r].forEach((c, i) => { if (c !== ' ') { g.fillStyle = c === '#' ? '#000' : '#fff'; g.fillRect(x + i * s, y + j * s, s, s) } }))
}

// `el` tem um <img> (a tela pronta) e um <canvas> por cima (o desenho)
export function screen(el, ink) {
  const img = el.querySelector('img'), cv = el.querySelector('canvas'), g = cv.getContext('2d')
  let run = 0, raf = 0
  return async (file, still) => {
    const mine = ++run, src = `/assets/novo/${file}-${innerWidth < 700 ? 900 : 1800}.webp`
    const im = await load(src).catch(() => null); if (!im || mine !== run) return
    if (still) { img.src = src; return }
    cancelAnimationFrame(raf)
    const [W, H, d] = fit(cv), lo = small(im, 40), mid = small(im, 150), px = mid.getContext('2d')
    const tone = (x, y, w, h) => { // a cor que mais aparece no trecho
      const c = px.getImageData(Math.round((x / 1000) * mid.width), Math.round((y / 1000) * mid.height), Math.max(1, Math.round((w / 1000) * mid.width)), Math.max(1, Math.round((h / 1000) * mid.height))).data, n = {}; let top = ''
      for (let i = 0; i < c.length; i += 4) { const k = `${c[i] >> 2 << 2},${c[i + 1] >> 2 << 2},${c[i + 2] >> 2 << 2}`; n[k] = (n[k] || 0) + 1; if (!top || n[k] > n[top]) top = k }
      return `rgb(${top})`
    }
    const R = BOX[file], holds = R.map((a, i) => a[2] * a[3] > 14000 && R.some((b, j) => i !== j && b[0] >= a[0] && b[1] >= a[1] && b[0] + b[2] <= a[0] + a[2] && b[1] + b[3] <= a[1] + a[3] && b[2] * b[3] < a[2] * a[3] * 0.8))
    const box = R.map(([x, y, w, h], i) => ({ x: (x / 1000) * W, y: (y / 1000) * H, w: (w / 1000) * W, h: (h / 1000) * H, hold: holds[i], tone: holds[i] ? tone(x, y, w, h) : '', at: 380 + (i / R.length) * 1750, was: -1 }))
    const cut = (from, b, m = 0) => { const x = Math.max(0, b.x - m), y = Math.max(0, b.y - m), w = Math.min(W - x, b.w + 2 * m), h = Math.min(H - y, b.h + 2 * m), kx = (from.naturalWidth || from.width) / W, ky = (from.naturalHeight || from.height) / H; g.drawImage(from, x * kx, y * ky, w * kx, h * ky, x, y, w, h) }
    const base = tone(0, 0, 1000, 1000), cell = 6 * d, cols = Math.ceil(W / cell), rows = Math.ceil(H / cell), END = 2560, line = Math.max(1, Math.round(1.5 * d))
    // linha de retícula que desce: `f(x, y)` pinta uma célula
const wipe = (k0, k1, f) => { const n = 18, a = k0 * (rows + n), b = k1 * (rows + n); for (let y = Math.max(0, Math.floor(a - n)); y < Math.min(rows, Math.ceil(b)); y++) for (let x = 0; x < cols; x++) { const v = y + (B[(y & 3) * 4 + (x & 3)] / 16) * n; if (v >= a && v < b) f(x * cell, y * cell) } }
    let t0 = 0, was = 0, tip = [W * 0.5, H * 0.5], over = null, sealed = false
    cv.style.visibility = 'visible'
    if (!img.src) { g.fillStyle = base; g.fillRect(0, 0, W, H) } else g.clearRect(0, 0, W, H)
    const step = (now) => {
      if (mine !== run) return
      t0 ||= now; const t = now - t0
      if (over) { g.putImageData(over, over.X, over.Y); over = null }
      if (was < 380) { g.fillStyle = base; wipe(Math.min(1, was / 380), Math.min(1, t / 380), (x, y) => g.fillRect(x, y, cell, cell)) }
      if (t >= 380 && !sealed) { sealed = true; g.fillStyle = base; g.fillRect(0, 0, W, H); img.src = src }
      let hand = null
      for (const b of box) {
        const k = t - b.at; if (k < 0 || b.was >= 3) continue
        const s = k < 200 ? 0 : k < 280 ? 1 : k < 380 ? 2 : 3
        if (!s) { // traça o contorno no sentido do relógio
          const p = Math.min(1, k / 180) * 2 * (b.w + b.h), q = [Math.min(b.w, p), Math.min(b.h, p - b.w), Math.min(b.w, p - b.w - b.h), Math.min(b.h, p - 2 * b.w - b.h)]
          g.fillStyle = ink; g.fillRect(b.x, b.y, q[0], line); if (q[1] > 0) g.fillRect(b.x + b.w - line, b.y, line, q[1]); if (q[2] > 0) g.fillRect(b.x + b.w - q[2], b.y + b.h - line, q[2], line); if (q[3] > 0) g.fillRect(b.x, b.y + b.h - q[3], line, q[3])
          hand = q[3] > 0 ? [b.x, b.y + b.h - q[3]] : q[2] > 0 ? [b.x + b.w - q[2], b.y + b.h] : q[1] > 0 ? [b.x + b.w, b.y + q[1]] : [b.x + q[0], b.y]
        } else if (s !== b.was) { g.imageSmoothingEnabled = s === 3; if (b.hold) { g.fillStyle = b.tone; if (s === 1) g.fillRect(b.x, b.y, b.w, b.h) } else cut([0, lo, mid, im][s], b, s === 3 ? 2 : 0) }
        b.was = s
      }
      if (t > END - 460) { g.imageSmoothingEnabled = true; const a = (v) => Math.min(1, Math.max(0, (v - END + 460) / 420)); wipe(a(was), a(t), (x, y) => cut(im, { x, y, w: cell, h: cell })) }
      if (hand && t < END - 460) { // o ponteiro persegue a ponta do traço
        tip = [tip[0] + (hand[0] - tip[0]) * 0.45, tip[1] + (hand[1] - tip[1]) * 0.45]
        const s = Math.max(1, Math.round(1.5 * d)), X = Math.max(0, Math.min(W - 1, Math.round(tip[0]))), Y = Math.max(0, Math.min(H - 1, Math.round(tip[1]))); over = g.getImageData(X, Y, 11 * s, 16 * s); over.X = X; over.Y = Y; cursor(g, X, Y, s)
      }
      was = t
      if (t < END) raf = requestAnimationFrame(step); else cv.style.visibility = 'hidden'
    }
    raf = requestAnimationFrame(step)
  }
}

// versão curta, para foto e celular: três passadas de resolução
export async function stream(img, still) {
  if (still) return
  const cv = document.createElement('canvas'); cv.className = 'fluxo'; img.after(cv)
  await img.decode().catch(() => {}); if (!img.naturalWidth) return cv.remove()
  const [W, H] = [cv.width, cv.height] = [cv.clientWidth, cv.clientHeight], g = cv.getContext('2d'), r = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = W / r, h = H / r
  const [ox, oy] = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100), left = (img.naturalWidth - w) * ox, top = (img.naturalHeight - h) * oy
  for (const n of [7, 14, 30, 70]) { const c = document.createElement('canvas'); c.width = n; c.height = Math.max(1, Math.round((n * H) / W)); c.getContext('2d').drawImage(img, left, top, w, h, 0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, W, H); img.classList.add('lida'); await new Promise((ok) => setTimeout(ok, 130)) }
  cv.remove()
}
