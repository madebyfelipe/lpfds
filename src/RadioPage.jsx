import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import SectionIcon from './SectionIcon.jsx'
import { useLanguage } from './language.jsx'
import { ago, clock, radioActions, radioError, useRadio } from './radio-client.js'

// Aba Rádio: mesma grade das seções de mídia (ícone | detalhes | quadro), com o mural no lugar
// do quadro. Tudo vem do servidor da rádio pelo cliente oficial; comentário é texto puro (React escapa).
const MAX = 280

function useNow(ms = 1000, on = true) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!on) return
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms, on])
  return now
}

export default function RadioPage({ open, light, portrait }) {
  const { lang, t } = useLanguage()
  const radio = useRadio()
  const { state: st, polled } = radio
  const now = useNow(1000, open)
  const details = useRef(null)
  const [fadeBottom, setFadeBottom] = useState(false)
  const [likeError, setLikeError] = useState('')
  const status = st.playing ? 'live' : st.loading ? 'loading' : (st.offline || radio.streamError || radio.failed) ? 'error' : 'idle'
  const active = status === 'live' || status === 'loading'

  useEffect(() => {
    if (!open) return
    radioActions.reloadComments().catch(() => {})
    // mural fresco enquanto a aba está aberta (sem desfazer o "carregar mais")
    const id = setInterval(() => { if (!radioHasMoreLoaded()) radioActions.reloadComments().catch(() => {}) }, 30000)
    return () => clearInterval(id)
  }, [open])

  useLayoutEffect(() => {
    const el = details.current
    if (!el) return
    const update = () => setFadeBottom(el.scrollHeight - el.clientHeight - el.scrollTop > 2)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    el.addEventListener('scroll', update, { passive: true })
    return () => { observer.disconnect(); el.removeEventListener('scroll', update) }
  }, [portrait, lang, radio.comments.length])

  const like = async () => {
    setLikeError('')
    try { await radioActions.like() } catch (error) { setLikeError(t(radioError(error, 'like'))) }
  }
  const startedAt = polled && Number.isFinite(st.now?.startedAt) ? st.now.startedAt : null
  const likes = st.now?.likes ?? 0
  const volume = st.muted ? 0 : st.volume
  const statusText = t({ idle: 'Live', loading: 'Tuning in…', live: 'Live', error: 'Off air' }[status])
  const wall = <Wall radio={radio} now={now} />

  return (
    <section className={`media-panel media-panel--radio radio-page${open ? ' media-panel--open' : ''}`} data-radio={status}
      aria-label={t('Radio')} inert={!open}>
      <SectionIcon id={open ? 'radio' : null} open={open} light={light} />
      <div className="item-details radio-page__main" ref={details} tabIndex={0} data-fade-bottom={fadeBottom || undefined}
        aria-label={t('Now playing')}>
        <p className="radio-page__kicker">
          <span className="radio-page__live"><span className="radio__dot" aria-hidden="true" />{statusText}</span>
          {polled && !st.offline && <span>{t('{n} listening', { n: st.listeners })}</span>}
          {startedAt && !st.offline && <span><span className="sr-only">{t('Elapsed')} </span>{clock(now - startedAt)}</span>}
        </p>
        <h2 className="radio-page__track" aria-live="polite">{polled ? st.now?.title || t('Nothing on air right now') : radio.failed ? t('Off air') : t('Tuning in…')}</h2>
        <p className="item-details__meta">{(polled && st.name) || t('Made by Felipe Radio')}</p>

        <div className="radio-page__controls">
          <button type="button" className="radio-page__play" aria-label={t(active ? 'Pause radio' : 'Play radio')} onClick={() => radioActions.toggle()}>
            <span className="radio-page__icon" aria-hidden="true" />
            <span className="radio-page__play-text">{t(status === 'loading' ? 'Tuning in…' : active ? 'Pause' : status === 'error' ? 'Try again' : 'Listen live')}</span>
          </button>
          <button type="button" className="radio-page__like" aria-pressed={!!st.now?.liked} disabled={!st.now} onClick={like}
            aria-label={t(st.now?.liked ? 'Unlike this track ({n} likes)' : 'Like this track ({n} likes)', { n: likes })}>
            <span aria-hidden="true">{st.now?.liked ? '♥' : '♡'} {likes}</span>
          </button>
          <button type="button" className="radio-page__mute" aria-pressed={!!st.muted} aria-label={t(st.muted ? 'Unmute' : 'Mute')} onClick={() => radioActions.mute()}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M3 7.5h3l4-3.5v12l-4-3.5H3z" />
              {st.muted ? <path d="m13 7.5 5 5m0-5-5 5" /> : <path d="M13 7a4 4 0 0 1 0 6M15.2 5a7 7 0 0 1 0 10" />}
            </svg>
          </button>
          <input className="radio-page__volume radio__volume" type="range" min="0" max="1" step="0.1" value={volume} style={{ '--vol': `${volume * 100}%` }}
            aria-label={t('Volume')} aria-valuetext={`${Math.round(volume * 100)}%`} onChange={(e) => radioActions.setVolume(e.currentTarget.valueAsNumber)} />
        </div>
        {likeError && <p className="radio-page__error" role="alert">{likeError}</p>}

        <div className="radio-page__block">
          <h3>{t('Played a moment ago')}</h3>
          {polled && st.history?.length ? (
            <ol className="radio-history">
              {st.history.map((h, i) => (
                <li key={`${h.startedAt}-${i}`}>
                  <span className="radio-history__title">{h.title}</span>
                  {Number.isFinite(h.startedAt) && <time dateTime={new Date(h.startedAt).toISOString()}>{ago(h.startedAt, lang, now)}</time>}
                </li>
              ))}
            </ol>
          ) : <p className="radio-page__quiet">{t('The list fills up as tracks play.')}</p>}
        </div>

        <div className="radio-page__block radio-page__about">
          <p>{t('Made by Felipe Radio, on air.')}</p>
          <p>{t('One live stream, the same for everyone: whoever tunes in hears the same track at the same moment. Like the track that is playing and leave a note on the wall.')}</p>
        </div>
        {portrait && wall}
      </div>
      {!portrait && <div className="radio-wall radio-page__wall">{wall}</div>}
    </section>
  )
}

let hasMoreLoaded = false
const radioHasMoreLoaded = () => hasMoreLoaded

function Wall({ radio, now }) {
  const { lang, t } = useLanguage()
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [more, setMore] = useState(false)
  const honeypot = useRef(null)
  const closed = radio.polled && radio.state.commentsOpen === false
  const trimmed = text.trim()

  const submit = async (e) => {
    e.preventDefault()
    if (sending || closed) return
    if (trimmed.length < 2) { setError(t('Write at least 2 characters.')); return }
    setSending(true); setError(''); setSent(false)
    try {
      // `website` é a isca anti-robô: campo escondido, sempre vazio para pessoas
      await radioActions.send({ name: name.trim(), text: trimmed, website: honeypot.current?.value ?? '' })
      hasMoreLoaded = false
      setText(''); setSent(true)
    } catch (err) { setError(t(radioError(err))) }
    finally { setSending(false) }
  }
  const loadMore = async () => {
    setMore(true)
    try { await radioActions.loadMore(); hasMoreLoaded = true } catch { setError(t('Could not load more comments.')) }
    finally { setMore(false) }
  }
  useEffect(() => {
    if (!sent) return
    const id = setTimeout(() => setSent(false), 4000)
    return () => clearTimeout(id)
  }, [sent])

  return (
    <div className="radio-wall__inner">
      <h3 id="radio-wall-title">{t('Wall')}{radio.commentsLoaded && radio.meta.total > 0 && <span className="radio-wall__total"> {radio.meta.total}</span>}</h3>
      {closed && <p className="radio-wall__closed" role="status">{t('The wall is closed for now.')}</p>}
      <form className="radio-form" onSubmit={submit} aria-labelledby="radio-wall-title" noValidate>
        <fieldset disabled={closed || sending}>
          <label className="radio-form__field">
            <span>{t('Name (optional)')}</span>
            <input name="name" value={name} maxLength={30} autoComplete="nickname" onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="radio-form__field">
            <span>{t('Message')}</span>
            <textarea name="text" value={text} maxLength={MAX} rows={3} required aria-describedby="radio-form-count"
              onChange={(e) => { setText(e.target.value); setError('') }} />
          </label>
          <div className="radio-form__hp" aria-hidden="true">
            <label>Website<input ref={honeypot} name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" /></label>
          </div>
          <div className="radio-form__row">
            <span id="radio-form-count" className={`radio-form__count${text.length >= MAX ? ' radio-form__count--full' : ''}`}
              aria-label={t('{n} of {max} characters', { n: text.length, max: MAX })}>{text.length}/{MAX}</span>
            <button type="submit" className="radio-form__send">{t(sending ? 'Sending…' : 'Send')}</button>
          </div>
        </fieldset>
        <p className="radio-form__status" role="status" aria-live="polite">
          {error ? <span className="radio-form__error">{error}</span> : sent ? t('Sent. Thanks!') : ''}
        </p>
      </form>

      {!radio.commentsLoaded ? (
        radio.commentsError
          ? <p className="radio-page__quiet">{t('Could not load the wall.')} <button type="button" className="radio-wall__retry" onClick={() => radioActions.reloadComments().catch(() => {})}>{t('Try again')}</button></p>
          : <p className="radio-page__quiet">{t('Loading the wall…')}</p>
      ) : radio.comments.length === 0 ? (
        <p className="radio-wall__empty">{t('Be the first to comment.')}</p>
      ) : (
        <ol className="radio-comments">
          {radio.comments.map((c) => (
            <li key={c.id} className="radio-comment">
              <p className="radio-comment__head">
                <span className="radio-comment__name">{c.name || t('Anonymous')}</span>
                {Number.isFinite(c.at) && <time dateTime={new Date(c.at).toISOString()}>{ago(c.at, lang, now)}</time>}
              </p>
              <p className="radio-comment__text">{c.text}</p>
              {c.track && <p className="radio-comment__track">{t('while {track} was playing', { track: c.track })}</p>}
            </li>
          ))}
        </ol>
      )}
      {radio.commentsLoaded && radio.meta.hasMore && (
        <button type="button" className="radio-wall__more" onClick={loadMore} disabled={more}>{t(more ? 'Loading…' : 'Load more')}</button>
      )}
    </div>
  )
}
