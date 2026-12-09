import { CABLES, type SectionId } from "./hub-data";

/** Fallback vetorial próprio, disponível no HTML antes do JavaScript/WebGL. */
export function Still({ active }: { active: SectionId | null }) {
  // TODO(visual): comparar este fallback com a cena após a calibração visual dos modelos.
  return <svg viewBox="0 0 1000 800" fill="none" focusable="false">
    <defs>
      <pattern id="still-grid" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M40 0H0v40" stroke="#8fb4f0" strokeWidth=".7" />
      </pattern>
      <symbol id="still-screen" viewBox="0 0 640 480" preserveAspectRatio="none">
        <path d="M0 0h640v480H0Z" fill="#f6f9ff" />
        <path d="M0 0h640v480H0Z" fill="url(#still-grid)" />
        <image href="/logo-mbf-oval.png" x="253" y="173" width="134" height="134" />
      </symbol>
      <linearGradient id="still-case" x2=".8" y2="1"><stop stopColor="#2b2b2b" /><stop offset="1" stopColor="#1a1a1a" /></linearGradient>
      <linearGradient id="still-side"><stop stopColor="#1a1a1a" /><stop offset="1" stopColor="#2b2b2b" /></linearGradient>
      <radialGradient id="still-shadow"><stop stopColor="#8fb4f0" stopOpacity=".32" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      <filter id="still-glow" x="-25%" y="-25%" width="150%" height="150%"><feDropShadow dx="0" dy="2" stdDeviation="8" floodColor="#4a7ad8" floodOpacity=".7" /></filter>
      <symbol id="still-monitor" viewBox="0 0 200 180">
        <path d="m155 12 39 24-8 128-30 10Z" fill="url(#still-side)" />
        <path d="M4 8 157 12l4 157L0 161Z" fill="url(#still-case)" stroke="#2b2b2b" strokeWidth="2" />
        <use href="#still-screen" x="15" y="27" width="130" height="111" preserveAspectRatio="none" />
        <path d="M51 163h55l14 15H36Z" fill="#2b2b2b" />
        <circle cx="140" cy="152" r="2" fill="#8fb4f0" />
      </symbol>
    </defs>
    <ellipse cx="535" cy="656" rx="480" ry="63" fill="url(#still-shadow)" />
    {CABLES.map((cable, i) => {
      const [origin, arc, bend, near, end] = cable.points;
      const x = (point: typeof origin) => 500 + point[0] * 85;
      const y = (point: typeof origin) => 640 - point[1] * 105;
      return <path key={i} d={`M${x(origin)} ${y(origin)}C${x(arc)} ${y(arc)} ${x(bend)} ${y(bend)} ${x(near)} ${y(near)}L${x(end)} ${y(end)}`}
        stroke={cable.color} strokeWidth={cable.radius * 130} />;
    })}
    <g data-lit={active === "sobre" ? "true" : undefined} className="still-group">
      <path d="m782 229 53-26 138 12v411l-31 19-160-22Z" fill="#1a1a1a" />
      <path d="m782 229 160 8v408l-160-22Z" fill="url(#still-case)" stroke="#2b2b2b" strokeWidth="3" />
      {Array.from({ length: 14 }, (_, i) => <g key={i} transform={`translate(797 ${248 + i * 26})`}>
        <path d="M0 0h130v20H0Z" fill="#1a1a1a" stroke="#2b2b2b" />
        <path d="M8 6h82M8 11h82" stroke="#080808" strokeWidth="1.5" />
        <circle cx="116" cy="9" r="1.2" fill={i % 4 === 0 ? "#d47a55" : "#73aa8c"} />
      </g>)}
      <use href="#still-monitor" x="425" y="296" width="155" height="151" transform="rotate(10 500 370)" />
    </g>
    <g data-lit={active === "portfolio" ? "true" : undefined} className="still-group">
      <g transform="rotate(-13 230 548)">
        <path d="M73 435h310v205H73Z" fill="url(#still-case)" stroke="#2b2b2b" strokeWidth="4" />
        <use href="#still-screen" x="91" y="455" width="272" height="163" preserveAspectRatio="none" />
      </g>
      <use href="#still-monitor" x="408" y="427" width="209" height="188" />
      <use href="#still-monitor" x="771" y="559" width="112" height="103" />
    </g>
    <g data-lit={active === "servicos" ? "true" : undefined} className="still-group">
      <use href="#still-monitor" x="609" y="476" width="155" height="144" transform="rotate(-8 680 545)" />
      <path d="m893 630 55 3 13 19-1 30-70-6v-34Z" fill="#1a1a1a" stroke="#2b2b2b" strokeWidth="2" />
      <circle cx="908" cy="658" r="6" stroke="#8fb4f0" /><circle cx="930" cy="660" r="6" stroke="#8fb4f0" />
    </g>
    <g data-lit={active === "contato" ? "true" : undefined} className="still-group">
      <use href="#still-monitor" x="345" y="548" width="125" height="114" transform="rotate(6 400 605)" />
      <use href="#still-monitor" x="472" y="564" width="132" height="119" transform="rotate(13 530 620)" />
      <path d="m625 671 116 4 21 14-134-4Z" fill="#2b2b2b" stroke="#8a9bb5" />
    </g>
    {Array.from({ length: 29 }, (_, i) => <path key={i}
      d={`m${72 + i * 11} ${638 + (i % 3) * 6} 4 -${5 + i % 7} 8 5-3 7Z`} fill={i % 2 ? "#a7afc1" : "#d4d9e4"} />)}
    {Array.from({ length: 35 }, (_, i) => <circle key={i} cx={(i * 137) % 990} cy={(i * 83) % 760} r={i % 3 + 1} fill="#fff" opacity=".75" />)}
  </svg>;
}
