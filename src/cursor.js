// Cursor do site: a estrela ASCII "*" que nasce no toque das mãos da intro.
// O ponto quente é o cursor nativo (CSS cursor: url(svg)), sem atraso. Só o rastro é decorativo.
// Vale apenas com mouse/trackpad; touch, alto contraste e o próprio SO ficam com o cursor do sistema.

const COLORS = {
  dark: { fg: '#ece7dc', halo: '#000', accent: '#ff5269' },
  light: { fg: '#211b1b', halo: '#fffcf8', accent: '#bc0319' },
}
const STAR = 'M12 6V18M6.8 9L17.2 15M6.8 15L17.2 9'
const STAR_SMALL = 'M16 6V18M10.8 9L21.2 15M10.8 15L21.2 9'
const BRACKETS = 'M5 5H2V19H5M27 5H30V19H27'
const HASH = 'M9.5 5V19M14.5 5V19M5 9.5H19M5 14.5H19'
const DOT = 'M12 16h0.01'
const COLON = 'M12 9h0.01M12 16h0.01'
const BUSY_DELAY = 400
const BUSY_STEP = 120
const TRAIL = ['.', ':', '.']
const TRAIL_GAP = 16
const TRAIL_LIFE = 180

// Cada traço vai duas vezes: largo na cor do fundo (halo de 1px) e fino na cor da tinta.
const svg = (w, parts, dotWidth) => {
  const body = parts.map(([d, color, halo, width = 2]) =>
    `<path d='${d}' stroke='${halo}' stroke-width='${width + 2}'/><path d='${d}' stroke='${color}' stroke-width='${width}'/>`).join('')
  return `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='24' viewBox='0 0 ${w} 24' fill='none' stroke-linecap='square'>${body}</svg>`,
  )}")`
}

const cursorsFor = ({ fg, halo, accent }) => {
  const star = svg(24, [[STAR, fg, halo]])
  return {
    default: `${star} 12 12, crosshair`,
    pointer: `${svg(32, [[BRACKETS, accent, halo], [STAR_SMALL, fg, halo]])} 16 12, pointer`,
    press: `${svg(24, [[HASH, accent, halo]])} 12 12, crosshair`,
    pressPointer: `${svg(24, [[HASH, accent, halo]])} 12 12, pointer`,
    busy: [DOT, COLON, STAR, HASH].map((d) => `${svg(24, [[d, fg, halo, d === DOT || d === COLON ? 2.5 : 2]])} 12 12, progress`),
  }
}

let busyCount = 0
let busyHooks = null

// Envolve um carregamento: a rampa . : * # só aparece se passar de 400ms.
export function trackBusy(promise) {
  if (!busyHooks) return promise
  busyCount++
  busyHooks.update()
  const done = () => { busyCount--; busyHooks?.update() }
  promise.then(done, done)
  return promise
}

export function initCursor() {
  const root = document.documentElement
  const fine = matchMedia('(hover: hover) and (pointer: fine)')
  const forced = matchMedia('(forced-colors: active)')
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  let sets = null
  let pressTimer = 0, busyTimer = 0, busyStep = 0, busyFrame = 0
  let active = false

  const trail = document.createElement('div')
  trail.className = 'cursor-trail'
  trail.setAttribute('aria-hidden', 'true')
  const dots = TRAIL.map((ch) => {
    const el = document.createElement('span')
    el.textContent = ch
    trail.append(el)
    return el
  })
  let next = 0, lastX = null, lastY = null, travel = 0

  const set = (base, pointer) => {
    root.style.setProperty('--cursor-default', base)
    root.style.setProperty('--cursor-pointer', pointer)
  }
  const rest = () => {
    if (!sets) return
    if (busyFrame) set(sets.busy[busyStep], sets.busy[busyStep])
    else set(sets.default, sets.pointer)
  }
  const apply = () => {
    active = fine.matches && !forced.matches
    if (!active) {
      sets = null
      root.style.removeProperty('--cursor-default')
      root.style.removeProperty('--cursor-pointer')
      trail.remove()
      return
    }
    sets = cursorsFor(root.dataset.theme === 'light' ? COLORS.light : COLORS.dark)
    rest()
    if (!trail.isConnected) document.body.append(trail)
  }

  busyHooks = {
    update() {
      clearTimeout(busyTimer)
      if (busyCount > 0 && !busyFrame) {
        busyTimer = setTimeout(() => {
          busyFrame = setInterval(() => {
            busyStep = (busyStep + 1) % 4
            rest()
          }, BUSY_STEP)
          rest()
        }, BUSY_DELAY)
      } else if (busyCount <= 0 && busyFrame) {
        clearInterval(busyFrame)
        busyFrame = 0
        busyStep = 0
        rest()
      }
    },
  }

  const onDown = (e) => {
    if (!sets || e.pointerType !== 'mouse') return
    set(sets.press, sets.pressPointer)
    clearTimeout(pressTimer)
    pressTimer = setTimeout(rest, 100)
  }

  const onMove = (e) => {
    if (!active || still.matches || e.pointerType !== 'mouse') return
    const x = e.clientX, y = e.clientY
    if (lastX !== null) travel += Math.hypot(x - lastX, y - lastY)
    lastX = x
    lastY = y
    if (travel < TRAIL_GAP) return
    travel = 0
    // sem rastro sobre campos de texto
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return
    const dot = dots[next]
    next = (next + 1) % dots.length
    dot.style.transform = `translate(${x}px, ${y}px)`
    dot.animate([{ opacity: 0.45 }, { opacity: 0 }], { duration: TRAIL_LIFE, easing: 'cubic-bezier(0.25, 1, 0.5, 1)' })
  }
  const onLeave = () => {
    lastX = lastY = null
    for (const dot of dots) dot.getAnimations().forEach((a) => a.cancel())
  }

  apply()
  new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ['data-theme'] })
  fine.addEventListener('change', apply)
  forced.addEventListener('change', apply)
  addEventListener('pointerdown', onDown, true)
  addEventListener('pointermove', onMove, { passive: true })
  document.addEventListener('pointerleave', onLeave)
  addEventListener('blur', onLeave)
}
