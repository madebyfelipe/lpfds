import { useState } from 'react'
import { visible } from './data'
import { useLanguage } from './language.jsx'
import { LOGS } from './logs.js'

// "Cargo, Empresa (Remoto)" → cargo e empresa em linhas próprias
const splitRole = (head) => {
  const i = head.indexOf(', ')
  return i < 0 ? [head, ''] : [head.slice(0, i), head.slice(i + 2)]
}

export default function LogPage({ id, label, portrait }) {
  const { lang } = useLanguage()
  const data = LOGS[lang][id]
  return (
    <section className={`log-page log-page--${id} log-page--open`} aria-label={label} tabIndex={0}>
      <h2 className="display log-page__title" aria-hidden="true">{label}</h2>
      {id === 'coding' ? <Coding id={id} entries={data.entries.filter(visible)} portrait={portrait} /> : <Experience entries={data.entries.filter(visible)} skills={data.skills ?? []} />}
    </section>
  )
}

function Experience({ entries, skills }) {
  const { t } = useLanguage()
  return (
    <>
      <ol className="career">
        {entries.map((e) => {
          const [role, place] = splitRole(e.head)
          return <li key={e.head}><h3>{role}</h3><p>{place}</p><span className="career__when">{e.meta}</span></li>
        })}
      </ol>
      <h2 className="log-page__subtitle">{t('What I work with')}</h2>
      <dl className="toolset">
        {skills.map((s) => {
          const items = s.items.filter((it) => !it.startsWith('TODO'))
          return items.length > 0 && <div key={s.name}><dt>{s.name}</dt><dd>{items.join(', ')}</dd></div>
        })}
      </dl>
    </>
  )
}

// Coding abre o primeiro projeto no desktop: mostra de cara o que a expansão revela
function Coding({ id, entries, portrait }) {
  const [openIdx, setOpenIdx] = useState(portrait ? -1 : 0)
  const [closing, setClosing] = useState(-1)
  const toggle = (i) => {
    if (openIdx >= 0) {
      setClosing(openIdx)
      setTimeout(() => setClosing(-1), 360)
    }
    setOpenIdx(openIdx === i ? -1 : i)
  }
  return (
    <ol className="log-entries">
      {entries.map((e, i) => (
        <li key={e.head} className={`log-entry${openIdx === i ? ' log-entry--open' : ''}${closing === i ? ' log-entry--closing' : ''}`}>
          <button type="button" className="log-entry__head" aria-expanded={openIdx === i} aria-controls={`${id}-entry-${i}`} onClick={() => toggle(i)}>
            <span className="log-entry__text">
              <span className="log-entry__name">{e.head}</span>
              {e.meta && <span className="log-entry__meta">{e.meta}</span>}
              {e.tags?.length > 0 && openIdx !== i && (
                <span className="log-entry__stack" aria-hidden="true">
                  {e.tags.slice(0, 3).join(' / ')}{e.tags.length > 3 && ` / +${e.tags.length - 3}`}
                </span>
              )}
            </span>
            <span className="log-entry__toggle" aria-hidden="true">{openIdx === i ? '−' : '+'}</span>
          </button>
          <div className="log-entry__details" id={`${id}-entry-${i}`}>
            <div className="log-entry__print">
              <div className="log-entry__text-block">
                {e.text.map((p) => <p key={p}>{p}</p>)}
                {e.tags?.length > 0 && <ul className="log-tags">{e.tags.map((x) => <li key={x}>{x}</li>)}</ul>}
                {e.links?.length > 0 && (
                  <ul className="log-links">
                    {e.links.map(([l, href]) => <li key={href}><a href={href} target="_blank" rel="noreferrer" tabIndex={openIdx === i ? 0 : -1}>{l}</a></li>)}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </li>
      ))}
    </ol>
  )
}
