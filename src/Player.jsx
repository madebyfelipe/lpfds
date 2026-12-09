import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLanguage } from './language.jsx'
import { clock, radioActions, radioError, readLevels, useRadio, warmRadio } from './radio-client.js'

// Mini player do rodapé: rádio real ao vivo via cliente oficial (src/radio-client.js).
// Tudo que aparece vem do servidor (nome, faixa, início, ouvintes, curtidas); antes da primeira
// resposta o player mostra só o nome da rádio e o play.
const RADIO_NAME = 'Rádio Made by Felipe'
const RAMP = ' .:-=+*#%@'
const NOISE = '.:-=+*#%@/\\|<>'
const SPIN = '|/-\\'
const VIZ_COLS = 12
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function setMediaMetadata(title, artist) {
  if ('mediaSession' in navigator && typeof MediaMetadata === 'function') {
    navigator.mediaSession.metadata = title ? new MediaMetadata({ title, artist }) : null
  }
}

export default function Player({ onOpen, current }) {
  const { t } = useLanguage()
  const radio = useRadio()
  const { state: st, polled } = radio
  const status = st.playing ? 'live' : st.loading ? 'loading' : (st.offline || radio.streamError || radio.failed) ? 'error' : 'idle'
  const active = status === 'live' || status === 'loading'
  const title = polled ? st.now?.title ?? '' : ''
  const name = (polled && st.name) || RADIO_NAME
  const vizEl = useRef(null), elapsedEl = useRef(null), spinEl = useRef(null), titleText = useRef(null)
  const titleBox = useRef(null)
  const [marquee, setMarquee] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => { warmRadio() }, [])

  // Media Session (tela de bloqueio / teclas de mídia)
  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const session = navigator.mediaSession
    const handlers = { play: () => radioActions.play(), pause: () => radioActions.pause(), stop: () => radioActions.pause() }
    for (const [action, fn] of Object.entries(handlers)) { try { session.setActionHandler(action, fn) } catch { /* ação sem suporte */ } }
    return () => {
      for (const action of Object.keys(handlers)) { try { session.setActionHandler(action, null) } catch { /* idem */ } }
      setMediaMetadata(null)
    }
  }, [])
  useEffect(() => {
    if (active) setMediaMetadata(title || name, title ? name : t('Live'))
    else setMediaMetadata(null)
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = st.playing ? 'playing' : active ? 'paused' : 'none'
  }, [active, st.playing, title, name, t])

  // teclas: espaço toca/pausa, ↑↓ volume, M mudo (fora de campos, botões e áreas com rolagem)
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target
      if (document.querySelector('.name-intro') || el.closest?.('input, textarea, select, [contenteditable], dialog[open]')) return
      if (e.key === ' ' && !el.closest?.('button, a, [role="button"]')) { e.preventDefault(); radioActions.toggle() }
      else if ((e.key === 'm' || e.key === 'M') && !e.shiftKey) radioActions.mute()
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        if (el !== document.body && !el.closest?.('.radio, main, .scene-canvas') || el.closest?.('.log-page, .item-details, .about-page, .project-page, .radio-wall, .planets__scroll')) return
        e.preventDefault()
        const v = radio.state.muted ? 0 : radio.state.volume
        radioActions.setVolume(v + (e.key === 'ArrowUp' ? 0.1 : -0.1))
      }
    }
    const toggle = () => radioActions.toggle()
    addEventListener('keydown', onKey)
    addEventListener('radio-toggle', toggle) // botão "ouvir" da página Contact
    return () => { removeEventListener('keydown', onKey); removeEventListener('radio-toggle', toggle) }
  }, [radio.state.muted, radio.state.volume])

  // título: estática ASCII que resolve letra a letra quando a faixa muda
  useEffect(() => {
    const el = titleText.current
    if (!el) return
    if (reduced() || !title) { el.textContent = title; return }
    let raf
    const t0 = performance.now()
    const noise = () => NOISE[Math.floor(Math.random() * NOISE.length)]
    const frame = (now) => {
      const done = (now - t0) / 650
      if (done >= 1) { el.textContent = title; return }
      el.textContent = [...title].map((c, i) => (c === ' ' || i / title.length < done ? c : noise())).join('')
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [title])

  // marquee só quando o título não cabe (e sem movimento reduzido)
  useLayoutEffect(() => {
    const box = titleBox.current
    if (!box) return
    const measure = () => {
      const el = titleText.current
      setMarquee(!!title && !reduced() && el.scrollWidth > box.clientWidth + 1)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    document.fonts?.ready.then(measure)
    return () => observer.disconnect()
  }, [title])

  // relógio, espectro e spinner sem re-render por quadro
  useEffect(() => {
    let raf
    const startedAt = polled && Number.isFinite(st.now?.startedAt) ? st.now.startedAt : null
    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      if (elapsedEl.current) elapsedEl.current.textContent = startedAt ? clock(Date.now() - startedAt) : ''
      if (spinEl.current) spinEl.current.textContent = status === 'loading' ? SPIN[Math.floor(now / 110) % 4] : ''
      const v = vizEl.current
      if (!v) return
      if (status !== 'live') { v.textContent = (status === 'error' ? '-' : '.').repeat(VIZ_COLS); return }
      let levels = reduced() ? null : readLevels(VIZ_COLS)
      // sem leitura real: varredura ociosa (não imita espectro)
      if (!levels) { const k = reduced() ? -1 : Math.floor(now / 140) % (VIZ_COLS + 4); v.textContent = Array.from({ length: VIZ_COLS }, (_, i) => (i === k ? ':' : '.')).join(''); return }
      v.textContent = levels.map((l) => RAMP[Math.max(1, Math.min(RAMP.length - 1, Math.round(l * 1.25 * (RAMP.length - 1))))]).join('')
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [status, polled, st.now?.startedAt])

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 3500)
    return () => clearTimeout(timer)
  }, [message])

  const like = async () => {
    try { await radioActions.like() } catch (error) { setMessage(t(radioError(error, 'like'))) }
  }
  const open = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    onOpen?.()
  }
  const statusText = t({ idle: 'Live', loading: 'Tuning in…', live: 'Live', error: 'Off air' }[status])
  const likes = st.now?.likes ?? 0
  const volume = st.muted ? 0 : st.volume
  const href = `/radio${location.search}`
  return (
    <div className="radio" data-radio={status} data-marquee={marquee || undefined} role="group" aria-label={t('Radio player')}>
      <button type="button" className="radio__play" aria-label={t(active ? 'Pause radio' : 'Play radio')} aria-keyshortcuts="Space"
        onClick={() => radioActions.toggle().catch(() => {})}>
        <span ref={spinEl} className="radio__spin" aria-hidden="true" />
      </button>
      <div className="radio__info">
        <span className="radio__head">
          <span className="radio__live" role="status"><span className="radio__dot" aria-hidden="true" />{statusText}</span>
          <a className="radio__name" href={href} aria-current={current ? 'page' : undefined} onClick={open}>{name}</a>
        </span>
        <a ref={titleBox} className="radio__title" href={href} title={title} onClick={open} tabIndex={title ? 0 : -1}
          aria-label={title ? t('Open the radio page: {title}', { title }) : t('Open the radio page')}>
          <span ref={titleText} className="radio__title-text" />
          {marquee && <span className="radio__marquee" aria-hidden="true"><span>{title}&nbsp;&nbsp;///&nbsp;&nbsp;</span><span>{title}&nbsp;&nbsp;///&nbsp;&nbsp;</span></span>}
        </a>
        <span className="radio__meta" aria-live="polite">
          {message ? <span className="radio__message">{message}</span> : <>
            <span ref={vizEl} className="radio__viz" aria-hidden="true">{'.'.repeat(VIZ_COLS)}</span>
            <span ref={elapsedEl} className="radio__elapsed" aria-label={t('Elapsed')} />
            {polled && !radio.state.offline && <span className="radio__listeners">{t('{n} listening', { n: st.listeners })}</span>}
          </>}
        </span>
      </div>
      <button type="button" className="radio__like" aria-pressed={!!st.now?.liked} disabled={!st.now}
        aria-label={t(st.now?.liked ? 'Unlike this track ({n} likes)' : 'Like this track ({n} likes)', { n: likes })} onClick={like}>
        <span aria-hidden="true">{st.now?.liked ? '♥' : '♡'}</span><span className="radio__count" aria-hidden="true">{likes}</span>
      </button>
      <button type="button" className="radio__mute" aria-pressed={!!st.muted} aria-label={t(st.muted ? 'Unmute' : 'Mute')} aria-keyshortcuts="M"
        onClick={() => radioActions.mute()}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M3 7.5h3l4-3.5v12l-4-3.5H3z" />
          {st.muted ? <path d="m13 7.5 5 5m0-5-5 5" /> : <path d="M13 7a4 4 0 0 1 0 6M15.2 5a7 7 0 0 1 0 10" />}
        </svg>
      </button>
      <input className="radio__volume" type="range" min="0" max="1" step="0.1" value={volume} style={{ '--vol': `${volume * 100}%` }}
        aria-label={t('Volume')} aria-valuetext={`${Math.round(volume * 100)}%`} onChange={(e) => radioActions.setVolume(e.currentTarget.valueAsNumber)} />
    </div>
  )
}
