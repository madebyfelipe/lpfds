import { codingText, experienceEntries, skillLabels } from './logs.pt.js'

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
