import { forwardRef, useEffect, useRef, useState } from 'react'
import { NAME, SECTIONS } from './data'
import { LanguageSwitch, useLanguage } from './language.jsx'

const LpfdsNav = forwardRef(function LpfdsNav({ route, extra, isCurrent, onGo }, ref) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const button = useRef(null)
  const close = () => { setOpen(false); button.current?.focus() }
  useEffect(() => setOpen(false), [route])
  useEffect(() => {
    if (!open) return
    const f = (e) => { if (e.key === 'Escape') { e.preventDefault(); close() } }
    const desktop = matchMedia('(width > 1100px)')
    const resize = (e) => { if (e.matches) setOpen(false) }
    desktop.addEventListener('change', resize)
    addEventListener('keydown', f)
    return () => { removeEventListener('keydown', f); desktop.removeEventListener('change', resize) }
  }, [open])
  const link = (s, cls) => (
    <a
      className={cls}
      href={`/${s.id}${location.search}`}
      aria-current={isCurrent(s.id) ? 'page' : undefined}
      onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); onGo(route === s.id ? '' : s.id) }}
    >
      {t(s.label)}
    </a>
  )
  return (
    <header ref={ref} className="mnav" data-open={open || undefined}>
      <div className="mnav__contain">
        <a className="mnav__home" href={`/${location.search}`} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); setOpen(false); onGo('') }}>{NAME}</a>
        <nav className="mnav__links" aria-label={t('Main')}>
          <ul className="mnav__ul">{[...SECTIONS, ...extra].map((s) => <li key={s.id}>{link(s, 'mnav__link')}</li>)}</ul>
        </nav>
        <div className="mnav__cta">
          <LanguageSwitch />
          <button ref={button} type="button" className="mnav__menu-btn" aria-label={t(open ? 'Close menu' : 'Menu')} aria-expanded={open} aria-controls="mnav-menu" onClick={() => setOpen((v) => !v)}>
            <span className="mnav__menu-span" aria-hidden="true">{t('Menu')}</span>
            <span className="mnav__menu-span is-close" aria-hidden="true">{t('Close')}</span>
          </button>
        </div>
      </div>
      <button type="button" className="mnav__scrim" aria-label={t('Close menu')} tabIndex={-1} inert={!open} onClick={close} />
      <nav className="mnav__menu" id="mnav-menu" aria-label={t('Main')} inert={!open} onBlur={(e) => { if (!e.currentTarget.parentElement.contains(e.relatedTarget)) setOpen(false) }}>
        <LanguageSwitch />
        <ul className="mnav__menu-ul">
          {[...SECTIONS, ...extra].map((s) => <li key={s.id} className="mnav__menu-li">{link(s, 'mnav__menu-link')}</li>)}
        </ul>
      </nav>
    </header>
  )
})

export default LpfdsNav
