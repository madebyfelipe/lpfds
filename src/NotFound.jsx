import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { DESIGN, SECTIONS } from './data'
import { useLanguage } from './language.jsx'
import Glitch from './Glitch.jsx'
import { createGlyphField } from './not-found-glyphs.js'
import './not-found.css'

// 404 em terminal: digita `make <rota>`, a compilação falha, o erro vira um "404" de glifos que
// cai e se empilha na base da janela. Depois `make help` lista os alvos (botões e prompt digitável).
const TARGETS = [
  { id: 'home', route: '', desc: 'back to start' },
  { id: 'design', route: 'design', desc: 'see projects' },
  { id: 'contact', route: 'contact', desc: 'get in touch' },
  { id: 'clean', desc: 'clear the screen' },
  { id: 'all', desc: 'run it again' },
]
const ALIASES = { exit: '', 'cd ~': '', 'cd': '', inicio: '', 'início': '', contato: 'contact', projetos: 'design', sobre: 'about' }
const HELP_WORDS = ['help', 'ls', 'make', '?']
const ROUTES = [...SECTIONS.map((s) => s.id), 'about', 'contact', 'design-view']
const TYPE_MS = 28 // ±8ms de variação
const HELP_MS = 22
const motionOff = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const shortPath = (p) => (p.length > 32 ? `${p.slice(0, 31)}…` : p)
const currentPath = () => {
  let p = location.pathname
  try { p = decodeURIComponent(p) } catch { /* mantém cru */ }
  p = p.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\/+$/, '')
  return shortPath(p || '/')
}

let uid = 0
const line = (kind, text) => ({ id: ++uid, kind, text })

export default function NotFound({ onGo }) {
  const { t } = useLanguage()
  const [lines, setLines] = useState([])
  const [help, setHelp] = useState(false)
  const [helpEcho, setHelpEcho] = useState('') // `$ make help` fica junto da lista, não no log
  const [busy, setBusy] = useState(true)
  const [value, setValue] = useState('')
  const [hint, setHint] = useState(false)
  const [announce, setAnnounce] = useState('')
  const reduced = useRef(motionOff()).current
  const path = useRef(currentPath()).current
  const bodyRef = useRef(null)
  const canvasRef = useRef(null)
  const logRef = useRef(null)
  const helpRef = useRef(null)
  const inputRef = useRef(null)
  const field = useRef(null)
  const run = useRef(0) // token: cada sequência nova cancela a anterior
  const history = useRef([])
  const histAt = useRef(-1)
  const pointer = useRef(null)
  const tRef = useRef(t)
  const helpShown = useRef(false)
  helpShown.current = help
  tRef.current = t

  useEffect(() => {
    field.current = createGlyphField(canvasRef.current, { reduced })
    return () => field.current.destroy()
  }, [reduced])

  // o log sempre mostra a última linha
  useLayoutEffect(() => {
    const el = logRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [lines, help])

  const push = (...ls) => setLines((prev) => [...prev, ...ls])
  const wait = (token, ms) => new Promise((resolve, reject) => setTimeout(() => (run.current === token ? resolve() : reject(token)), ms))

  // digita um comando caractere por caractere; sem movimento, imprime de uma vez
  const type = async (token, text, ms = TYPE_MS) => {
    const l = line('cmd', '')
    push(l)
    if (reduced) { setLines((prev) => prev.map((x) => (x.id === l.id ? { ...x, text } : x))); return }
    for (let i = 1; i <= text.length; i++) {
      await wait(token, ms + (ms === TYPE_MS ? Math.round(Math.random() * 16 - 8) : 0))
      setLines((prev) => prev.map((x) => (x.id === l.id ? { ...x, text: text.slice(0, i) } : x)))
    }
  }

  // topo do "404": logo abaixo da última linha do log
  const artTop = () => {
    const body = bodyRef.current, log = logRef.current
    if (!body || !log) return 0
    const b = body.getBoundingClientRect(), l = log.getBoundingClientRect()
    return Math.min(l.bottom, l.top + log.scrollHeight) - b.top + 12
  }

  const failLines = (target) => {
    const tr = tRef.current
    return [
      line('out', tr('› scanning routes: {s} sections, {p} projects', { s: SECTIONS.length, p: DESIGN.length })),
      line('out', tr('› resolving {path}', { path: target })),
      line('out', tr('› building page…')),
      line('err', tr("make: *** no rule to make target '{path}'. Stop.", { path: target })),
      line('human', tr("This page doesn't exist or has moved.")),
    ]
  }

  const fail = useCallback(async (target) => {
    const token = ++run.current
    const tr = tRef.current
    setBusy(true)
    field.current.clear()
    try {
      await wait(token, reduced ? 0 : 400) // depois da entrada da janela
      await type(token, `make ${target}`)
      const out = failLines(target)
      for (let i = 0; i < 3; i++) { await wait(token, reduced ? 0 : 90); push(out[i]) }
      await wait(token, reduced ? 0 : 90)
      push(out[3], out[4])
      setAnnounce(tr('Error: the page {path} does not exist.', { path: target }))
      await wait(token, 30) // deixa o log pintar antes de medir onde o 404 nasce
      field.current.form(artTop())
      if (!reduced) {
        await wait(token, 560 + 1400) // condensa + pausa de leitura (o pico)
        field.current.release()
        await wait(token, 400)
      }
      if (!helpShown.current) {
        if (reduced) setHelpEcho('make help')
        else for (let i = 1; i <= 9; i++) { await wait(token, HELP_MS); setHelpEcho('make help'.slice(0, i)) }
      }
      setHelp(true)
    } catch (stopped) {
      if (stopped !== token) return
    }
    if (run.current === token) setBusy(false)
  }, [reduced]) // eslint-disable-line react-hooks/exhaustive-deps

  // pula a sequência: estado final direto, com a pilha já no chão
  const skip = () => {
    const token = ++run.current
    const out = failLines(path)
    setLines([line('cmd', `make ${path}`), ...out])
    setHelpEcho('make help')
    setAnnounce(tRef.current('Error: the page {path} does not exist.', { path }))
    requestAnimationFrame(() => {
      if (run.current !== token) return
      if (!field.current.count) field.current.form(artTop())
      field.current.settle()
    })
    setHelp(true)
    setBusy(false)
    requestAnimationFrame(() => helpRef.current?.querySelector('button')?.focus({ preventScroll: true }))
  }

  useEffect(() => {
    fail(path)
    return () => { run.current++ }
  }, [fail, path])

  // dica no prompt só para quem fica parado 8s sem interagir
  useEffect(() => {
    if (hint || value) return
    const id = setTimeout(() => setHint(true), 8000)
    return () => clearTimeout(id)
  }, [hint, value, lines])

  const clean = () => {
    run.current++
    field.current.clear()
    setLines([])
    setBusy(false)
    setAnnounce(tRef.current('Screen cleared.'))
  }

  const exec = (raw) => {
    const typed = raw.trim()
    const cmd = typed.toLowerCase().replace(/\s+/g, ' ').replace(/^make\s+/, '').replace(/^\/+/, '').replace(/\/+$/, '')
    if (typed) { history.current.push(typed); histAt.current = -1 }
    setValue('')
    setHint(true)
    const echo = () => push(line('cmd', typed || 'make'))
    if (!cmd || HELP_WORDS.includes(cmd)) { echo(); setHelp(true); setAnnounce(tRef.current('Targets: home, design, contact, clean, all.')); return }
    if (cmd === 'clean') { clean(); inputRef.current?.focus({ preventScroll: true }); return }
    if (cmd === 'all') { setLines([]); fail(path); return }
    const target = TARGETS.find((x) => x.id === cmd)
    const route = target?.route ?? ALIASES[cmd] ?? (ROUTES.includes(cmd) ? cmd : null)
    if (route !== null && route !== undefined) { echo(); onGo(route); return }
    setLines([])
    fail(`/${typed.replace(/^make\s+/i, '').replace(/^\/+/, '').slice(0, 30) || '?'}`)
  }

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      if (value) setValue('')
      else onGo('')
    } else if (e.key === 'Tab' && !e.shiftKey && value.trim()) {
      const q = value.trim().toLowerCase().replace(/^make\s+/, '')
      const match = TARGETS.find((x) => x.id.startsWith(q))
      // completa uma vez; já completo, o Tab segue o fluxo normal de foco
      if (match && value.trim().toLowerCase() !== `make ${match.id}`) { e.preventDefault(); setValue(`make ${match.id}`) }
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const h = history.current
      if (!h.length) return
      e.preventDefault()
      let i = histAt.current === -1 ? h.length : histAt.current
      i = Math.max(0, Math.min(h.length, i + (e.key === 'ArrowUp' ? -1 : 1)))
      histAt.current = i === h.length ? -1 : i
      setValue(i === h.length ? '' : h[i])
    }
  }

  // como num terminal: tecla imprimível fora do input vai para o prompt (só com teclado físico)
  useEffect(() => {
    const f = (e) => {
      if (e.key.length !== 1 || e.key === ' ' || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return
      // só redireciona com o foco "solto" (body/main/terminal); controles mantêm suas teclas
      if (e.target.closest?.('input, textarea, select, [contenteditable], dialog, button, a, summary, [role="button"], [role="link"]')) return
      inputRef.current?.focus({ preventScroll: true })
    }
    addEventListener('keydown', f)
    return () => removeEventListener('keydown', f)
  }, [])

  const local = (e) => {
    const r = canvasRef.current.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }
  const onPointerMove = (e) => {
    if (e.pointerType !== 'mouse' && !pointer.current) return
    const [x, y] = local(e)
    const prev = pointer.current?.pos
    if (prev) field.current.brush(x, y, x - prev[0], y - prev[1], e.pointerType === 'mouse' ? 78 : 58)
    pointer.current = { ...pointer.current, pos: [x, y] }
  }
  const onPointerDown = (e) => {
    if (e.target.closest('button, input, a, label')) return
    if (e.pointerType === 'mouse') e.preventDefault() // mantém o foco no prompt
    const [x, y] = local(e)
    pointer.current = { pos: [x, y], down: true }
    field.current.blast(x, y, e.pointerType === 'mouse' ? 150 : 115)
  }
  const onPointerEnd = (e) => { if (e.pointerType !== 'mouse') pointer.current = null }

  return (
    <section className="nf" aria-labelledby="nf-title">
      <div className="nf__window">
        <div className="nf__bar">
          <h2 id="nf-title" className="nf__title">404 — {t('Page not found')}</h2>
          <a className="nf__close" href={`/${location.search}`} aria-label={t('Close and go home')}
            onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); onGo('') }}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 3 10 10m0-10L3 13" /></svg>
          </a>
        </div>
        <div ref={bodyRef} className="nf__body" onPointerMove={onPointerMove} onPointerDown={onPointerDown}
          onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd} onPointerLeave={(e) => { if (e.pointerType === 'mouse') pointer.current = null }}>
          <canvas ref={canvasRef} className="nf__glyphs" aria-hidden="true" />
          <div ref={logRef} className="nf__log" aria-hidden="true">
            {lines.map((l) => <p key={l.id} className={`nf__line nf__line--${l.kind}`}>
              {l.kind === 'cmd' && <span className="nf__ps1">$ </span>}{l.text}
            </p>)}
          </div>
          <p className="sr-only" role="status" aria-live="polite">{announce}</p>
          <div className="nf__foot">
            {helpEcho && <p className="nf__line nf__line--cmd nf__echo" aria-hidden="true"><span className="nf__ps1">$ </span>{helpEcho}</p>}
            {help && <ul ref={helpRef} className="nf__help" aria-label={t('Targets')}>
              {TARGETS.map((x, i) => <li key={x.id} style={{ '--order': i }}>
                <Target id={x.id} desc={t(x.desc)} onRun={() => exec(`make ${x.id}`)} />
              </li>)}
            </ul>}
            <form className="nf__prompt" onSubmit={(e) => { e.preventDefault(); exec(value) }}>
              <label htmlFor="nf-input" className="sr-only">{t('Command (type help)')}</label>
              <span className="nf__ps1" aria-hidden="true">$</span>
              <span className="nf__field"><input ref={inputRef} id="nf-input" className="nf__input" value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={onKeyDown}
                autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go" maxLength={60}
                placeholder={hint ? t('type help or tap a target') : ''} />
              {!value && <span className="nf__cursor log-block" aria-hidden="true" />}</span>
            </form>
            {busy && !reduced && <button type="button" className="nf__skip" onClick={skip}>{t('Skip animation')}</button>}
          </div>
        </div>
      </div>
    </section>
  )
}

// alvo do help: linha inteira é o botão; o glitch do nome dispara no hover da linha
function Target({ id, desc, onRun }) {
  const ref = useRef(null)
  return (
    <button ref={ref} type="button" className={`nf__target${id === 'home' ? ' nf__target--primary' : ''}`} onClick={onRun}>
      <span className="nf__cmd"><span className="nf__make">make </span><span className="nf__name"><Glitch text={id} hoverRef={ref} /></span></span>
      <span className="nf__desc">{desc}</span>
    </button>
  )
}
