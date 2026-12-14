import { useLayoutEffect, useRef, useState } from 'react'
import { visible } from './data'
import { useLanguage } from './language.jsx'
import { codingText, experienceEntries, skillLabels } from './logs.pt'

// ---------- Experience (experience.md, do currículo; nada além do que está lá) ----------
const job = (head, meta, line) => ({ head, meta, text: [line] })
const EXPERIENCE = {
  entries: [
    job('Web Designer / Digital Designer, V4 Company (Remote)', 'Jun 2026 – Present', 'Corporate websites and high-converting landing pages for multiple client accounts: custom forms, integrations and marketing automations.'),
    job('Creative Operations Director, Know How Experience (Contract)', 'Feb 2026 – Jun 2026', 'Led creative and content production for a large-scale event, across design, audiovisual, copywriting and sponsorship materials.'),
    job('Performance & Motion Designer, Contu Comunicação (Remote)', 'Dec 2025 – Jun 2026', 'Video ad creatives and motion graphics for paid media and growth campaigns.'),
    job('Art Director / Freelance Digital Designer, Independent Practice (Remote)', '2019 – Present', 'Brand identities, key visuals, campaigns, and websites and landing pages built in WordPress and Elementor, for direct clients.'),
    job('Art Director, iVoei (Remote)', 'Aug 2024 – Dec 2025', "Created the company's visual identity and brand guidelines; campaigns and corporate training videos."),
    job('Art Director, NucleoTCM', 'Feb 2024 – Aug 2024', 'Digital ad campaigns and key visuals rolled out across channels.'),
    job('Graphic & Motion Designer, Agência 2IN1', 'Jul 2023 – Feb 2024', 'Static and animated creatives, kinetic typography and video editing for Instagram, LinkedIn and TikTok.'),
    { head: 'Technical Degree in Internet Computing, ETEC Fernando Prestes', meta: '2018 – 2020', text: [] },
    { head: "Bachelor's studies in Marketing, Anhanguera", meta: '2024, incomplete', text: [] },
  ],
  // grupos: GitHub (ML & AI, Coding), brief e currículo (o resto). Nada além disso.
  skills: [
    // Gemini/"JEV" fora até o Felipe mandar o nome (Agy já é o Antigravity)
    { name: 'ML & AI', items: ['Claude', 'Codex', 'Agy (Antigravity)', 'DeepSeek', 'Kimi', 'Whisper', 'Hermes', 'GrokBot'] },
    { name: 'Coding', items: ['Next.js', 'React', 'TypeScript', 'Tailwind', 'GSAP', 'Three.js', 'Postgres (Neon)', 'Prisma'] },
    { name: 'UI/UX', items: ['Figma', 'pen.dev', 'React', 'Tailwind CSS'] }, // brief: "paint.dev"; ver PROGRESSO
    { name: 'Art Direction & Branding', items: ['Brand identities', 'Brand guidelines', 'Key visuals', 'Campaigns'] },
    { name: 'Web Design & Digital Solutions', items: ['WordPress/Elementor', 'React', 'Tailwind CSS', 'Figma', 'Forms & integrations', 'Automations'] },
    { name: 'Growth', items: ['Meta Ads', 'Google Ads', 'TikTok Ads', 'Microsoft Clarity', 'SEO and AEO', 'n8n'] },
    { name: 'Audiovisual & Motion', items: ['After Effects', 'Premiere Pro'] },
    { name: 'Tools', items: ['Photoshop', 'Illustrator', 'InDesign', 'After Effects', 'Premiere Pro', 'Figma', 'WordPress/Elementor'] },
    { name: 'Languages', items: ['English (fluent, C2)', 'Portuguese (native)'] },
  ],
}

// ---------- Coding (inclui os projetos de ML & AI) ----------
const CODING = [
  {
    head: 'Harness',
    meta: 'An agent harness for sales and site maintenance. One door, voice first.',
    text: [
      'Open the chat or send audio: an always-on triage decides the agent, the model and the workflow, then runs it. Prospecting and campaigns run on OpenBot, Claude running headless on a VPS. Once a campaign is approved, the routine sends it and reports back.',
      'Audio is transcribed on the VPS itself with Whisper small (transformers.js + ONNX Runtime), no extra provider. The model loads on the first audio and is released after ten idle minutes, because the VPS has little free memory.',
    ],
    tags: ['Claude', 'TypeScript', 'Whisper', 'transformers.js', 'ONNX Runtime'],
    links: [['GitHub', 'https://github.com/madebyfelipe/Harness_by_Felipe']],
  },
  {
    head: 'Health Score',
    meta: 'Client health dashboard: ROI, CTR, relationship and meeting transcripts from Google.',
    text: [
      'A dashboard for the health of an agency unit’s client portfolio. Each account gets a score from performance and relationship; a daily job recomputes it and keeps the series, so you see who is drifting before it shows up in a renewal.',
      'The score engine is covered by 20 pure tests that need no database.',
    ],
    tags: ['Next.js', 'React', 'TypeScript', 'Postgres (Neon)', 'Vercel Cron'],
    links: [],
  },
  {
    head: 'black berry',
    meta: 'Content approval for social media agencies, with a real-time approval layer.',
    text: [
      'A SaaS for small social media agencies with three areas: content approval (the differentiator), task operations and post-sale CRM with portfolio health.',
      'Approval events, presence and messages travel in real time over Ably; tokens are issued by the server, channel by channel, with no wildcard.',
    ],
    tags: ['Next.js', 'React', 'TypeScript', 'Tailwind', 'Postgres', 'Ably'],
    links: [['GitHub', 'https://github.com/madebyfelipe/blackberry-dashboard']],
  },
  {
    head: 'black berry Inbox',
    meta: 'Team communication with calls, video and screen sharing.',
    text: [
      'Direct and group conversations with calls on LiveKit: audio, camera and screen sharing, with TURN. Who is in the call shows live in the thread, incoming calls ring until answered, and every call lands in the history.',
      'Without a media provider the controls stay visible but disabled, saying why; the room, the timer and the history keep working.',
    ],
    tags: ['LiveKit', 'Ably', 'Next.js', 'TypeScript'],
    links: [],
  },
  {
    head: "Designer's Belt",
    meta: 'A multitool for designers on Windows: ten small tools, one shortcut away.',
    text: [
      "A native Windows app, in development, that clears the small frictions of a designer's day. One tray icon and a few hotkeys open floating tools: find a font from any region of the screen, pick a color anywhere in HEX, RGB, HSL or OKLCH, preview a file with Space, search your assets with Ctrl+Space, batch-convert images, check a font's glyph coverage and fix the optical alignment of a set of SVG icons.",
      'Everything sits on the Bunker, a local index of files, fonts, colors, logos and brand kits that works offline and is meant to drag straight into Photoshop, Illustrator and Figma. An optional cloud layer adds an asset CDN and FixedLink, a stable address whose file you can swap without breaking the link. Speed is the rule: the host runs without timers and was measured at about 30 MB of memory at rest.',
    ],
    tags: ['C#', '.NET', 'WinUI 3', 'Cloudflare Workers'],
    links: [],
  },

]

export const LOGS = {
  en: { experience: EXPERIENCE, coding: { entries: CODING } },
  pt: {
    experience: {
      entries: experienceEntries,
      skills: EXPERIENCE.skills.map(({ name, items }) => ({
        name: skillLabels[name] ?? name, items: items.map((item) => skillLabels[item] ?? item),
      })),
    },
    coding: {
      entries: CODING.map((entry) => {
        const [meta, ...text] = codingText[entry.head]
        return { ...entry, meta, text }
      }),
    },
  },
}

const INDENT = [0, 10.5, 7.5, 11, 15.5, 4, 9]
// Grupos de skills espalhados como no original, mas pela medida real de cada bloco:
// cada um vai para a primeira posição (de uma lista de deslocamentos) que cabe na
// coluna e não colide com os já colocados. Retorna as posições e confere o resultado.
const GAP = 14
const JITTER = [0.02, 0.55, 0.3, 0.75, 0.12, 0.45, 0.65, 0.2, 0.85, 0.05]
export function packSkills(sizes, colW) {
  const placed = []
  sizes.forEach(([w, h], k) => {
    const room = Math.max(0, colW - w)
    let spot = null
    for (let y = 0; !spot && y < 20000; y += 6) {
      for (let j = 0; j < JITTER.length && !spot; j++) {
        const x = Math.round(room * JITTER[(j + k * 3) % JITTER.length])
        const r = { x, y, w, h }
        if (placed.every((o) => !hits(o, r))) spot = r
      }
    }
    placed.push(spot)
  })
  return placed
}
const hits = (a, b) => a.x < b.x + b.w + GAP && b.x < a.x + a.w + GAP && a.y < b.y + b.h + GAP && b.y < a.y + a.h + GAP
// autoteste: nada colide e nada passa da coluna
const check = (rs, colW) => rs.every((r, i) => r.x >= 0 && r.x + r.w <= Math.max(colW, r.w) && rs.every((o, j) => i === j || !hits(o, r)))
console.assert(check(packSkills([[200, 60], [180, 90], [220, 40], [150, 120]], 400), 400), 'packSkills colidiu')

const li0 = (lis) => lis[0] ?? document.body

// ---------- log (Experience, Coding) ----------
export default function LogPage({ id, label, portrait }) {
  const { lang } = useLanguage()
  const data = LOGS[lang][id]
  const coding = id === 'coding'
  // Coding abre o primeiro projeto no desktop: mostra de cara o que a expansão revela
  const [openIdx, setOpenIdx] = useState(coding && !portrait ? 0 : -1) // no celular a lista inteira vem primeiro
  const [closing, setClosing] = useState(-1)
  const toggle = (i) => {
    if (openIdx >= 0) {
      setClosing(openIdx)
      setTimeout(() => setClosing(-1), 360)
    }
    setOpenIdx(openIdx === i ? -1 : i)
  }
  const entries = data.entries.filter(visible)
  const skills = data.skills ?? []
  const skillsRef = useRef(null)
  useLayoutEffect(() => {
    const ul = skillsRef.current
    if (!ul) return
    const place = () => {
      if (!ul.isConnected) return
      const lis = [...ul.children]
      lis.forEach((li) => { li.style.left = li.style.top = ''; li.style.maxWidth = '' })
      if (getComputedStyle(li0(lis)).position !== 'absolute') { ul.style.minHeight = ''; return } // celular: empilhado pelo CSS
      const colW = ul.clientWidth
      lis.forEach((li) => (li.style.maxWidth = `${colW}px`))
      const rs = packSkills(lis.map((li) => [li.offsetWidth, li.offsetHeight]), colW)
      rs.forEach((r, i) => { lis[i].style.left = `${r.x}px`; lis[i].style.top = `${r.y}px` })
      ul.style.minHeight = `${Math.max(...rs.map((r) => r.y + r.h))}px`
      if (!check(rs, colW)) console.error('skills: colisão ou corte', rs)
    }
    place()
    document.fonts.ready.then(place)
    addEventListener('resize', place)
    return () => removeEventListener('resize', place)
  }, [portrait, skills])
  const delay = (i) => ({ animationDelay: `${Math.min(i * 0.025, 0.18)}s` })
  return (
    <section className={`log-page log-page--${id} log-page--open`} aria-label={label}>
      <div className={`log-page__body${skills.length ? '' : ' log-page__body--single'}`}>
        <ol className="log-entries">
          {entries.map((e, i) => (
            <li
              key={i}
              className={`log-entry${openIdx === i ? ' log-entry--open' : ''}${closing === i ? ' log-entry--closing' : ''}`}
              style={{ ...delay(i), marginLeft: portrait || coding ? 0 : `${INDENT[i % INDENT.length]}%` }}
            >
              {e.text.length === 0 ? (
                <div className="log-entry__head"><span className="log-block" /><span className="log-entry__text">{e.head}<span className="log-entry__meta">{e.meta}</span></span></div>
              ) : <button type="button" className="log-entry__head" aria-expanded={openIdx === i} aria-controls={`${id}-entry-${i}`} onClick={() => toggle(i)}>
                <span className="log-block" />
                <span className="log-entry__text">
                  <span>{e.head}</span>
                  {e.meta && <span className={`log-entry__meta${e.meta.length > 40 ? ' log-entry__meta--long' : ''}`}>{e.meta}</span>}
                  {coding && e.tags?.length > 0 && openIdx !== i && (
                    <span className="log-entry__stack" aria-hidden="true">
                      {e.tags.slice(0, 3).join(' / ')}{e.tags.length > 3 && ` / +${e.tags.length - 3}`}
                    </span>
                  )}
                </span>
                {coding && <span className="log-entry__toggle" aria-hidden="true">{openIdx === i ? '−' : '+'}</span>}
              </button>}
              <div className="log-entry__details" id={`${id}-entry-${i}`}>
                <div className="log-entry__print">
                  <div className="log-entry__text-block">
                    {e.text.map((p) => <p key={p}>{p}</p>)}
                    {e.tags?.length > 0 && <ul className="log-tags">{e.tags.map((t) => <li key={t}>{t}</li>)}</ul>}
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
        {skills.length > 0 && (
          <ul className="log-skills" ref={skillsRef}>
            {skills.map((s, k) => (
              <li key={k} className="log-skills__group" style={delay(entries.length + k)}>
                <span className="log-skills__line">
                  <span className="log-block log-block--small" />
                  <span className="log-skills__name">[{s.name}]</span>
                  <span>{s.items.filter((it) => !it.startsWith('TODO')).map((it) => <span key={it} className="log-skills__row">_ {it}</span>)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
