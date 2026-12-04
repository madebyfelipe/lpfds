import { CABLES, type SectionId } from "./hub-data";

/** Fallback vetorial próprio, disponível no HTML antes do JavaScript/WebGL. */
export function Still({ active }: { active: SectionId | null }) {
  // TODO(visual): comparar este fallback com a cena após a calibração visual dos modelos.
  return <svg viewBox="0 0 1000 800" fill="none" focusable="false">
    <defs>
      <linearGradient id="still-case" x2=".8" y2="1"><stop stopColor="#344155" /><stop offset="1" stopColor="#101827" /></linearGradient>
      <linearGradient id="still-side"><stop stopColor="#1b2536" /><stop offset="1" stopColor="#45516a" /></linearGradient>
      <radialGradient id="still-shadow"><stop stopColor="#8fb4f0" stopOpacity=".32" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      <filter id="still-glow" x="-25%" y="-25%" width="150%" height="150%"><feDropShadow dx="0" dy="2" stdDeviation="8" floodColor="#4a7ad8" floodOpacity=".7" /></filter>
      <symbol id="still-monitor" viewBox="0 0 200 180">
        <path d="m155 12 39 24-8 128-30 10Z" fill="url(#still-side)" />
        <path d="M4 8 157 12l4 157L0 161Z" fill="url(#still-case)" stroke="#536077" strokeWidth="2" />
        <image href="/home/mbf-screen.svg" x="15" y="27" width="130" height="111" preserveAspectRatio="none" />
        <path d="M51 163h55l14 15H36Z" fill="#303c52" />
        <circle cx="140" cy="152" r="2" fill="#8fb4f0" />
      </symbol>
    </defs>
    <ellipse cx="535" cy="656" rx="480" ry="63" fill="url(#still-shadow)" />
    {CABLES.map((cable, i) => {
      const bundle = i % 4;
      const end = 300 + bundle * 170 + Math.floor(i / 4) * 4;
      return <path key={i} d={`M${580 + i * 8} -100C${590 + i * 7} 110 ${end - 160} 200 ${end - 75} 430S${end + 55} 535 ${end} 610`}
        stroke={cable.color} strokeWidth={cable.radius * 130} />;
    })}
    <g data-lit={active === "sobre" ? "true" : undefined} className="still-group">
      <path d="m782 229 53-26 138 12v411l-31 19-160-22Z" fill="#151e31" />
      <path d="m782 229 160 8v408l-160-22Z" fill="url(#still-case)" stroke="#44526c" strokeWidth="3" />
      {Array.from({ length: 14 }, (_, i) => <g key={i} transform={`translate(797 ${248 + i * 26})`}>
        <path d="M0 0h130v20H0Z" fill="#101827" stroke="#52617b" />
        <path d="M8 6h82M8 11h82" stroke="#718299" strokeWidth="1.5" />
        <circle cx="116" cy="9" r="2" fill="#8fb4f0" />
      </g>)}
      <use href="#still-monitor" x="425" y="296" width="155" height="151" transform="rotate(10 500 370)" />
    </g>
    <g data-lit={active === "portfolio" ? "true" : undefined} className="still-group">
      <g transform="rotate(-13 230 548)">
        <path d="M73 435h310v205H73Z" fill="url(#still-case)" stroke="#536077" strokeWidth="4" />
        <image href="/home/mbf-screen.svg" x="91" y="455" width="272" height="163" preserveAspectRatio="none" />
      </g>
      <use href="#still-monitor" x="408" y="427" width="209" height="188" />
      <use href="#still-monitor" x="771" y="559" width="112" height="103" />
    </g>
    <g data-lit={active === "servicos" ? "true" : undefined} className="still-group">
      <use href="#still-monitor" x="609" y="476" width="155" height="144" transform="rotate(-8 680 545)" />
      <path d="m893 630 55 3 13 19-1 30-70-6v-34Z" fill="#151e31" stroke="#52617b" strokeWidth="2" />
      <circle cx="908" cy="658" r="6" stroke="#8fb4f0" /><circle cx="930" cy="660" r="6" stroke="#8fb4f0" />
    </g>
    <g data-lit={active === "contato" ? "true" : undefined} className="still-group">
      <use href="#still-monitor" x="345" y="548" width="125" height="114" transform="rotate(6 400 605)" />
      <use href="#still-monitor" x="472" y="564" width="132" height="119" transform="rotate(13 530 620)" />
      <path d="m625 671 116 4 21 14-134-4Z" fill="#344155" stroke="#8a9bb5" />
    </g>
    {Array.from({ length: 29 }, (_, i) => <path key={i}
      d={`m${72 + i * 11} ${638 + (i % 3) * 6} 4 -${5 + i % 7} 8 5-3 7Z`} fill={i % 2 ? "#a7afc1" : "#d4d9e4"} />)}
    {Array.from({ length: 35 }, (_, i) => <circle key={i} cx={(i * 137) % 990} cy={(i * 83) % 760} r={i % 3 + 1} fill="#fff" opacity=".75" />)}
  </svg>;
}
