import { useCallback, useEffect, useRef, useState } from 'react'
import { SECTIONS } from './data'
import { useLanguage } from './language.jsx'

const ALBUMS = SECTIONS.find((s) => s.id === 'albums').items
const COLS = 20
const RADIO = 'https://radio.madebyfelipe.agency'
const RADIO_NAME = 'Rádio Made by Felipe'

function setMediaMetadata(title, artist = RADIO_NAME) {
  if ('mediaSession' in navigator && typeof MediaMetadata === 'function') {
    navigator.mediaSession.metadata = title ? new MediaMetadata({ title, artist }) : null
  }
}

export default function Player() {
  const { t } = useLanguage()
  const cv = useRef(null)
  const [on, setOn] = useState(false)
  const [idx, setIdx] = useState(0)
  const [msg, setMsg] = useState(null)
  const [pressed, setPressed] = useState(null)
  const au = useRef(null)
  const [radio, setRadio] = useState('idle') // idle | loading | live | error
  const [vol, setVol] = useState(0.8)
  const [track, setTrack] = useState(null)
  const active = radio === 'loading' || radio === 'live'
  const inRadio = radio !== 'idle'
  const status = radio === 'loading' ? t('Loading…') : radio === 'error' ? t('Radio off air') : t('Live')

  useEffect(() => {
    const c = cv.current
    const g = c.getContext('2d')
    c.width = 190; c.height = 60
    let raf, t0 = performance.now()
    const draw = (now) => {
      raf = requestAnimationFrame(draw)
      g.fillStyle = on ? '#9fbf2a' : '#151816'
      g.fillRect(0, 0, 190, 60)
      if (!on) return
      const a = ALBUMS[idx]
      const line1 = msg ?? (inRadio ? RADIO_NAME.toUpperCase() : a.title.toUpperCase())
      const line2 = msg ? '' : inRadio
        ? (radio === 'live' && track ? `${status} · ${track}` : status).toUpperCase()
        : a.subtitle.toUpperCase()
      g.fillStyle = 'rgba(20,32,8,0.12)'
      for (let x = 0; x < COLS; x++) for (let y = 0; y < 2; y++) g.fillRect(6 + x * 9, 10 + y * 22, 8, 16)
      g.fillStyle = '#16210a'
      g.font = '15px ui-monospace, Menlo, Consolas, monospace'
      g.textBaseline = 'top'
      const t = (now - t0) / 1000
      const row = (s, y) => {
        const txt = s.length > COLS ? (s + '   ·   ' + s).slice(Math.floor(t * 4) % (s.length + 7)).slice(0, COLS) : s
        ;[...txt].forEach((ch, i) => g.fillText(ch, 7 + i * 9, y))
      }
      row(line1, 11)
      row(line2, 33)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [on, idx, msg, radio, track, status, inRadio])

  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(null), 1600)
    return () => clearTimeout(t)
  }, [msg])

  const press = (name, fn) => () => {
    setPressed(name)
    setTimeout(() => setPressed(null), 120)
    fn()
  }
  useEffect(() => { if (au.current) au.current.volume = vol }, [vol])

  const stopRadio = useCallback((next = 'idle') => {
    const a = au.current
    if (a) { a.pause(); a.removeAttribute('src'); a.load() }
    setRadio(next); setTrack(null); setMsg(null)
    setMediaMetadata(null)
  }, [])
  const startRadio = useCallback(() => {
    const a = au.current
    if (!a || a.hasAttribute('src')) return
    setOn(true); setRadio('loading'); setMsg(null)
    const src = `${RADIO}/stream?${Date.now()}`
    a.src = src
    setMediaMetadata(RADIO_NAME, '')
    a.play().catch(() => { if (a.getAttribute('src') === src) stopRadio('error') })
  }, [stopRadio])
  const toggleRadio = () => (active ? stopRadio() : startRadio())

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

  // faixa atual: /api/now da radio nao envia CORS; tenta e, se falhar, fica so "ao vivo"
  useEffect(() => {
    if (!active) return
    const request = new AbortController()
    let timer
    const tick = async () => {
      try {
        const response = await fetch(`${RADIO}/api/now`, { cache: 'no-store', signal: request.signal })
        if (!response.ok) return
        const d = await response.json()
        if (request.signal.aborted || !au.current?.hasAttribute('src')) return
        const title = typeof d.now?.title === 'string' ? d.now.title : null
        setTrack(title)
        setMediaMetadata(title || RADIO_NAME, title ? RADIO_NAME : '')
        timer = setTimeout(tick, 8000)
      } catch { /* sem CORS */ }
    }
    tick()
    return () => { request.abort(); clearTimeout(timer) }
  }, [active])

  const nudge = (d) => {
    if (!inRadio) return step(d)
    const v = Math.min(1, Math.max(0, Math.round((vol + d * 0.1) * 10) / 10))
    setVol(v); setMsg(`VOL ${Math.round(v * 100)}%`)
  }
  const step = (d) => { if (!on) setOn(true); setIdx((i) => (i + d + ALBUMS.length) % ALBUMS.length) }

  return (
    <div className={`board${on ? ' is-on' : ''}`} data-radio={radio} role="group" aria-label={t('Radio player')}>
      <svg viewBox="0 0 2347 555" aria-hidden="true">
        <defs>
          <linearGradient id="pcb" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1f7a3a" />
            <stop offset="1" stopColor="#14592a" />
          </linearGradient>
          <radialGradient id="cap" cx="0.4" cy="0.35" r="0.7">
            <stop offset="0" stopColor="#5a5a5a" />
            <stop offset="1" stopColor="#151515" />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="2347" height="555" rx="10" fill="url(#pcb)" />
        <rect x="6" y="6" width="2335" height="543" rx="8" fill="none" stroke="#2e9a50" strokeWidth="4" opacity="0.6" />
        {[[40, 40], [2307, 40], [40, 515], [2307, 515]].map(([x, y]) => (
          <g key={`${x}${y}`}><circle cx={x} cy={y} r="26" fill="#d9b45a" /><circle cx={x} cy={y} r="13" fill="#0b2614" /></g>
        ))}
        {Array.from({ length: 16 }, (_, i) => (
          <g key={i}><rect x="80" y={80 + i * 25} width="22" height="22" fill="#d9b45a" /><circle cx="91" cy={91 + i * 25} r="6" fill="#0b2614" /></g>
        ))}
        {Array.from({ length: 16 }, (_, i) => <rect key={i} x="108" y={88 + i * 25} width="98" height="5" fill="#2e9a50" opacity="0.5" />)}
        <rect x="190" y="20" width="1520" height="515" rx="12" fill="#101211" stroke="#2c2f2d" strokeWidth="6" />
        <rect x="1720" y="150" width="40" height="250" fill="#0c0c0c" />
        <path d="M1780 270 H1890 M1950 120 V200 M1950 380 V460" stroke="#2e9a50" strokeWidth="6" opacity="0.6" fill="none" />
        <circle className="board__live" cx="1880" cy="86" r="27" />
        <text x="2110" y="52" fill="#cfe8d4" fontSize="42" fontFamily="monospace" textAnchor="middle">{inRadio ? 'VOL −' : t('Prev').toUpperCase()}</text>
        <text x="2110" y="535" fill="#cfe8d4" fontSize="42" fontFamily="monospace" textAnchor="middle">{inRadio ? 'VOL +' : t('Next').toUpperCase()}</text>
        <text x="1900" y="171" fill="#cfe8d4" fontSize="42" fontFamily="monospace" textAnchor="middle">{t(active ? 'Pause' : 'Play').toUpperCase()}</text>
        {[[1930, 270, 'play'], [2140, 135, 'prev'], [2140, 435, 'next']].map(([x, y, n]) => (
          <g key={n}>
            <rect x={x - 60} y={y - 60} width="120" height="120" rx="10" fill="#c9c9c9" stroke="#8a8a8a" strokeWidth="4" />
            <circle className={`board__cap${pressed === n ? ' is-pressed' : ''}`} cx={x} cy={y} r="38" fill="url(#cap)" />
          </g>
        ))}
      </svg>
      <canvas ref={cv} className="board__display" aria-hidden="true" />
      <span className="sr-only" role="status">{radio === 'idle' ? '' : [RADIO_NAME, status, radio === 'live' && track].filter(Boolean).join(' · ')}</span>
      <button type="button" className="board__power" aria-label={t('Power')} aria-pressed={on} onClick={() => { if (on) stopRadio(); setOn((v) => !v) }} />
      <button type="button" className="board__btn board__btn--play" aria-label={t(active ? 'Pause radio' : 'Play radio')} aria-pressed={active} onClick={press('play', toggleRadio)} />
      <button type="button" className="board__btn board__btn--prev" aria-label={t(inRadio ? 'Volume down' : 'Previous album')} onClick={press('prev', () => nudge(-1))} />
      <button type="button" className="board__btn board__btn--next" aria-label={t(inRadio ? 'Volume up' : 'Next album')} onClick={press('next', () => nudge(1))} />
      <audio ref={au} preload="none" onPlaying={() => setRadio('live')} onWaiting={() => setRadio((r) => (r === 'live' ? 'loading' : r))}
        onPause={(e) => { if (e.currentTarget.hasAttribute('src') && e.currentTarget.paused) stopRadio() }}
        onEnded={() => stopRadio('error')} onError={(e) => { if (e.currentTarget.hasAttribute('src') && e.currentTarget.error) stopRadio('error') }} />
    </div>
  )
}
