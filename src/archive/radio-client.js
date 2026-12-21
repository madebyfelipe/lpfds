import { useSyncExternalStore } from 'react'

// Rádio ao vivo: um só cliente oficial (radio-client.js do servidor do Felipe) para o site todo.
// O <script> entra sob demanda (idle depois da primeira pintura, intenção de abrir a aba ou clique
// no play), uma única vez. O cliente cria o <audio> com `new Audio()`: o construtor é envolvido só
// durante o Radio.connect para guardar esse elemento (visualizador real via AnalyserNode e Media
// Session). Só existe esse áudio no site.
export const RADIO_BASE = 'https://radio.madebyfelipe.agency'
const VOLUME_KEY = 'radio-volume'
const INITIAL = { name: '', now: null, listeners: 0, history: [], commentsOpen: true, playing: false, loading: false, offline: false, volume: 0.8, muted: false }

export const readVolume = () => {
  try {
    const v = parseFloat(localStorage.getItem(VOLUME_KEY))
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.8
  } catch { return 0.8 }
}

let snap = {
  ready: false, // cliente conectado
  failed: false, // script não carregou
  polled: false, // /api/now já respondeu ao menos uma vez
  state: { ...INITIAL, volume: readVolume() },
  comments: [],
  meta: { total: 0, hasMore: false },
  commentsLoaded: false,
  commentsError: false,
  streamError: false, // o <audio> falhou (stream fora do ar ou bloqueado)
}
const subs = new Set()
const set = (patch) => { snap = { ...snap, ...patch }; subs.forEach((f) => f()) }
const subscribe = (f) => { subs.add(f); return () => subs.delete(f) }
const getSnap = () => snap
export const useRadio = () => useSyncExternalStore(subscribe, getSnap, getSnap)

let radio = null
let audio = null
let connecting = null

function loadScript() {
  if (window.Radio?.connect) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = `${RADIO_BASE}/radio-client.js`
    s.async = true
    s.onload = () => (window.Radio?.connect ? resolve() : reject(new Error('radio-client')))
    s.onerror = () => { s.remove(); reject(new Error('radio-client')) }
    document.head.append(s)
  })
}

export function ensureRadio() {
  if (connecting) return connecting
  set({ failed: false })
  connecting = loadScript().then(() => {
    const Native = window.Audio
    let made = null
    function CapturedAudio(...args) { made = new Native(...args); return made }
    CapturedAudio.prototype = Native.prototype
    window.Audio = CapturedAudio
    try { radio = window.Radio.connect({ base: RADIO_BASE }) } finally { window.Audio = Native }
    audio = made
    if (audio) {
      audio.crossOrigin = 'anonymous' // o stream manda CORS aberto: o AnalyserNode lê o som de verdade
      audio.className = 'radio-audio'
      audio.hidden = true
      document.body.append(audio)
      wire(audio)
    }
    radio.on('state', (st) => set({ state: st, polled: snap.polled || !!st.name }))
    radio.on('comments', (list) => set({ comments: list, commentsLoaded: true, commentsError: false }))
    radio.on('meta', (meta) => set({ meta, commentsLoaded: true, commentsError: false }))
    radio.setVolume(readVolume())
    set({ ready: true })
    return radio
  }, (error) => {
    connecting = null
    set({ failed: true })
    throw error
  })
  return connecting
}

// carrega o cliente sem disputar a primeira pintura
export function warmRadio() {
  const go = () => ensureRadio().catch(() => {})
  if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 2500 })
  else setTimeout(go, 1200)
}

// ---------- visualizador ----------
let ctx = null
let analyser = null
let wired = false
function primeAudio() {
  if (!audio || !('AudioContext' in window)) return
  try {
    if (!ctx) ctx = new AudioContext()
    ctx.resume?.()
  } catch { ctx = null }
}
function connectAnalyser() {
  if (wired || !ctx || !audio) return
  wired = true
  try {
    const node = ctx.createAnalyser()
    node.fftSize = 64
    node.smoothingTimeConstant = 0.72
    ctx.createMediaElementSource(audio).connect(node).connect(ctx.destination)
    analyser = node
  } catch { analyser = null }
}
let silent = 0
const bins = new Uint8Array(32)
// níveis 0..1 por coluna; null = sem leitura real (o player cai para a animação ociosa)
export function readLevels(cols) {
  if (!analyser || !snap.state.playing) return null
  analyser.getByteFrequencyData(bins)
  let sum = 0
  for (const b of bins) sum += b
  silent = sum === 0 ? silent + 1 : 0
  if (silent > 90) return null // stream sem CORS lê zeros: não finge espectro
  return Array.from({ length: cols }, (_, i) => bins[Math.min(31, Math.floor((i / cols) * 22))] / 255)
}

function wire(el) {
  el.addEventListener('playing', () => { set({ streamError: false }); connectAnalyser() })
  el.addEventListener('error', () => { if (el.getAttribute('src')) set({ streamError: true }) })
  el.addEventListener('ended', () => { if (el.getAttribute('src')) { radio?.pause(); set({ streamError: true }) } })
  // pausa vinda de fora (fone desconectado, controle do sistema): o cliente volta a "parado"
  el.addEventListener('pause', () => { if (el.getAttribute('src') && (snap.state.playing || snap.state.loading)) radio?.pause() })
}

// ---------- ações ----------
const active = () => snap.state.playing || snap.state.loading
export const radioActions = {
  async play() {
    const r = await ensureRadio()
    if (active()) return
    primeAudio()
    set({ streamError: false })
    return r.play()
  },
  pause() { radio?.pause() },
  async toggle() {
    if (active()) return radio.pause()
    return radioActions.play()
  },
  setVolume(v) {
    const value = Math.round(Math.min(1, Math.max(0, v)) * 100) / 100
    try { localStorage.setItem(VOLUME_KEY, String(value)) } catch { /* modo privado */ }
    if (radio) {
      radio.setVolume(value)
      if (snap.state.muted && value > 0) radio.mute()
    } else set({ state: { ...snap.state, volume: value } })
  },
  mute() { radio?.mute() },
  async like() { return (await ensureRadio()).like() },
  async send(comment) { return (await ensureRadio()).send(comment) },
  async loadMore() { return (await ensureRadio()).loadMore() },
  async reloadComments() {
    try { return await (await ensureRadio()).loadComments(true) } catch (error) {
      if (!snap.commentsLoaded) set({ commentsError: true })
      throw error
    }
  },
}

export const radioAudio = () => audio

// ---------- textos ----------
// Mensagens da API (em PT no servidor) viram chaves traduzíveis
export function radioError(error, kind = 'send') {
  const m = String(error?.message ?? '')
  if (/fechado/i.test(m)) return 'The wall is closed.'
  if (/calma/i.test(m)) return 'Too many messages. Wait a minute and try again.'
  if (/muitas/i.test(m)) return 'Too many likes. Try again later.'
  if (/escreva/i.test(m)) return 'Write at least 2 characters.'
  if (/faixa/i.test(m)) return 'Track not found.'
  return kind === 'like' ? 'Could not like. Try again.' : 'Could not send. Check your connection and try again.'
}

export const clock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const mm = Math.floor((s % 3600) / 60)
  return h ? `${h}:${String(mm).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${mm}:${String(s % 60).padStart(2, '0')}`
}

export function ago(at, lang, now = Date.now()) {
  const s = Math.max(0, (now - at) / 1000)
  if (s < 60) return lang === 'pt' ? 'agora há pouco' : 'just now'
  const rtf = new Intl.RelativeTimeFormat(lang === 'pt' ? 'pt-BR' : 'en', { numeric: 'always', style: 'short' })
  if (s < 3600) return rtf.format(-Math.floor(s / 60), 'minute')
  if (s < 86400) return rtf.format(-Math.floor(s / 3600), 'hour')
  return rtf.format(-Math.floor(s / 86400), 'day')
}
