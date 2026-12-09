import { useCallback, useEffect, useRef, useState } from 'react'
import { useLanguage } from './language.jsx'

// Rádio ao vivo. Tudo que aparece vem de /api/now (nome, faixa, startedAt, ouvintes); se a API
// não responder, o player mostra só "ao vivo". /radio/* é o proxy de mesma origem (vite.config.js);
// sem ele, cai no endereço direto (o áudio toca, mas o visualizador não consegue ler o som).
const DIRECT = 'https://radio.madebyfelipe.agency'
const RADIO_NAME = 'Rádio Made by Felipe'
const POLL_MS = 10000
const RAMP = ' .:-=+*#%@'
const NOISE = '.:-=+*#%@/\\|<>'
const VIZ_COLS = 12
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function setMediaMetadata(title, artist = RADIO_NAME) {
  if ('mediaSession' in navigator && typeof MediaMetadata === 'function') {
    navigator.mediaSession.metadata = title ? new MediaMetadata({ title, artist }) : null
  }
}
const readVolume = () => {
  try { const v = parseFloat(localStorage.getItem('radio-volume')); return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.8 } catch { return 0.8 }
}
const clock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export default function Player() {
  const { t } = useLanguage()
  const au = useRef(null)
  const [radio, setRadio] = useState('idle')
  const [vol, setVol] = useState(readVolume)
  const [info, setInfo] = useState(null) // { name, title, startedAt, listeners, offset } da API
  const base = useRef(null) // '/radio' (proxy) ou DIRECT
  const titleEl = useRef(null), elapsedEl = useRef(null), vizEl = useRef(null)
  const audioCtx = useRef(null), analyser = useRef(null)
  const active = radio === 'loading' || radio === 'live'
  const status = t({ idle: 'Live', loading: 'Tuning in…', live: 'Live', error: 'Radio off air' }[radio])

  useEffect(() => {
    if (au.current) au.current.volume = vol
    try { localStorage.setItem('radio-volume', String(vol)) } catch { /* modo privado */ }
  }, [vol])

  const stopRadio = useCallback((next = 'idle') => {
    const a = au.current
    if (a) { a.pause(); a.removeAttribute('src'); a.load() }
    setRadio(next)
    if (next !== 'idle') setMediaMetadata(null)
  }, [])
  const startRadio = useCallback(() => {
    const a = au.current
    if (!a || a.hasAttribute('src')) return
    setRadio('loading')
    const src = `${base.current ?? '/radio'}/stream?${Date.now()}`
    a.src = src
    // visualizador real: só dá para ler o áudio quando ele vem da mesma origem (proxy)
    if (src.startsWith('/') && !audioCtx.current && 'AudioContext' in window) {
      try {
        const ctx = new AudioContext()
        const node = ctx.createAnalyser()
        node.fftSize = 64
        ctx.createMediaElementSource(a).connect(node).connect(ctx.destination)
        audioCtx.current = ctx; analyser.current = node
      } catch { /* segue sem visualizador real */ }
    }
    audioCtx.current?.resume()
    a.play().catch(() => { if (a.getAttribute('src') === src) stopRadio('error') })
  }, [stopRadio])
  const toggleRadio = useCallback(() => (au.current?.hasAttribute('src') ? stopRadio() : startRadio()), [startRadio, stopRadio])

  // Media Session (tela de bloqueio)
  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const session = navigator.mediaSession
    session.setActionHandler('play', startRadio)
    session.setActionHandler('pause', () => stopRadio())
    session.setActionHandler('stop', () => stopRadio())
    return () => {
      for (const action of ['play', 'pause', 'stop']) session.setActionHandler(action, null)
      setMediaMetadata(null)
    }
  }, [startRadio, stopRadio])
  useEffect(() => {
    if (active) setMediaMetadata(info?.title || info?.name || RADIO_NAME, info?.title ? info?.name || RADIO_NAME : '')
  }, [active, info])

  // teclas: espaço toca/pausa; setas ↑↓ volume (fora de campos e botões, que já usam essas teclas)
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target
      if (el.closest?.('input, textarea, select, [contenteditable], dialog[open]')) return
      if (e.key === ' ' && !el.closest?.('button, a, [role="button"]')) { e.preventDefault(); toggleRadio() }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        if (el !== document.body && !el.closest?.('.radio, main, .scene-canvas') || el.closest?.('.log-page, .item-details, .about-page, .project-page')) return // áreas com rolagem usam as setas
        e.preventDefault()
        setVol((v) => Math.round(Math.min(1, Math.max(0, v + (e.key === 'ArrowUp' ? 0.1 : -0.1))) * 10) / 10)
      }
    }
    addEventListener('keydown', onKey)
    addEventListener('radio-toggle', toggleRadio) // botão "ouvir" da página Contact
    return () => { removeEventListener('keydown', onKey); removeEventListener('radio-toggle', toggleRadio) }
  }, [toggleRadio])

  // /api/now a cada ~10 s: proxy primeiro, depois direto; erro = mostra só "ao vivo"
  useEffect(() => {
    const request = new AbortController()
    let timer
    const tryFetch = async (root) => {
      const response = await fetch(`${root}/api/now`, { cache: 'no-store', signal: request.signal })
      if (!response.ok || !response.headers.get('content-type')?.includes('json')) throw new Error('sem api')
      const date = Date.parse(response.headers.get('date') ?? '')
      return { d: await response.json(), offset: Number.isFinite(date) ? date - Date.now() : 0 }
    }
    const tick = async () => {
      let got = null
      for (const root of base.current ? [base.current] : ['/radio', DIRECT]) {
        try { got = await tryFetch(root); base.current = root; break } catch { if (request.signal.aborted) return }
      }
      if (!base.current) base.current = DIRECT // sem proxy: o áudio vai direto
      if (got) {
        const { d, offset } = got
        setInfo({
          name: typeof d.name === 'string' ? d.name : null,
          title: typeof d.now?.title === 'string' ? d.now.title : null,
          startedAt: Number.isFinite(d.now?.startedAt) ? d.now.startedAt : null,
          listeners: Number.isInteger(d.listeners) ? d.listeners : null,
          offset,
        })
      } else setInfo(null)
      timer = setTimeout(tick, POLL_MS)
    }
    tick()
    return () => { request.abort(); clearTimeout(timer) }
  }, [])

  // título: estática ASCII ao sintonizar, depois resolve letra a letra (também quando a faixa muda)
  useEffect(() => {
    const el = titleEl.current
    if (!el) return
    const target = info?.title ?? ''
    if (reduced() || (!target && radio !== 'loading')) { el.textContent = target; return }
    let raf, t0 = performance.now()
    const noise = () => NOISE[Math.floor(Math.random() * NOISE.length)]
    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      if (radio === 'loading') { el.textContent = Array.from({ length: Math.max(14, target.length) }, noise).join(''); t0 = now; return }
      const done = (now - t0) / 650 // resolve em 0,65 s, da esquerda para a direita
      if (done >= 1) { el.textContent = target; cancelAnimationFrame(raf); return }
      el.textContent = [...target].map((c, i) => (c === ' ' || i / target.length < done ? c : noise())).join('')
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [info?.title, radio])

  // tempo decorrido (relógio do servidor) + visualizador ASCII, sem re-render a cada quadro
  useEffect(() => {
    let raf, silent = 0
    const bins = new Uint8Array(32)
    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      if (elapsedEl.current) elapsedEl.current.textContent = info?.startedAt ? clock(Date.now() + info.offset - info.startedAt) : ''
      const v = vizEl.current
      if (!v) return
      if (radio !== 'live' || reduced()) { v.textContent = '.'.repeat(VIZ_COLS); return }
      let levels = null
      if (analyser.current) {
        analyser.current.getByteFrequencyData(bins)
        const sum = bins.reduce((a, b) => a + b, 0)
        silent = sum === 0 ? silent + 1 : 0
        if (silent < 90) levels = Array.from({ length: VIZ_COLS }, (_, i) => bins[Math.min(31, Math.floor((i / VIZ_COLS) * 24))] / 255)
      }
      // sem leitura do som (sem proxy/CORS): respiração ASCII parada, sem fingir espectro
      if (!levels) levels = Array.from({ length: VIZ_COLS }, (_, i) => 0.25 + 0.15 * Math.sin(now / 600 + i * 0.5))
      v.textContent = levels.map((l) => RAMP[Math.max(1, Math.min(RAMP.length - 1, Math.round(l * (RAMP.length - 1))))]).join('')
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [radio, info])

  const name = info?.name || t('Made by Felipe Radio')
  const listeners = info?.listeners != null ? t('{n} listening now', { n: info.listeners }) : null
  return (
    <div className="radio" data-radio={radio} role="group" aria-label={t('Radio player')}>
      <button type="button" className="radio__play" aria-label={t(active ? 'Pause radio' : 'Play radio')} aria-keyshortcuts="Space" onClick={toggleRadio} />
      <div className="radio__info">
        <span className="radio__head">
          <span className="radio__live" role="status"><span className="radio__dot" aria-hidden="true" />{status}</span>
          <span className="radio__name">{name}</span>
        </span>
        <span className="radio__title" aria-live="polite" aria-atomic="true" title={info?.title ?? ''}>
          <span ref={titleEl} />
        </span>
        <span className="radio__meta">
          <span ref={vizEl} className="radio__viz" aria-hidden="true">{'.'.repeat(VIZ_COLS)}</span>
          <span ref={elapsedEl} className="radio__elapsed" aria-label={t('Elapsed')} />
          {listeners && <span className="radio__listeners">{listeners}</span>}
        </span>
      </div>
      <input className="radio__volume" type="range" min="0" max="1" step="0.1" value={vol}
        aria-label={t('Volume')} aria-valuetext={`${Math.round(vol * 100)}%`} onChange={(e) => setVol(e.currentTarget.valueAsNumber)} />
      <audio ref={au} preload="none" onPlaying={() => setRadio('live')} onWaiting={() => setRadio((r) => (r === 'live' ? 'loading' : r))}
        onPause={(e) => { if (e.currentTarget.hasAttribute('src') && e.currentTarget.paused) stopRadio() }}
        onEnded={() => stopRadio('error')} onError={(e) => { if (e.currentTarget.hasAttribute('src') && e.currentTarget.error) stopRadio('error') }} />
    </div>
  )
}
