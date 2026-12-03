// Ilustrações do método PSIQUE. A 1ª peça (posicionamento) é SVG de linha em
// `currentColor` — inverte com o tema. As peças de identidade e comunicação são
// os mapas que o Felipe subiu (`public/institucional/mapas/`), em duas variantes
// (preto p/ superfície clara, branco p/ escura); o CSS mostra a certa por
// superfície+tema. Sem estado — server components.

// Chevron reutilizado entre as três peças do fluxo (vira ↓ no mobile via CSS).
function FlowArrow() {
  return (
    <span className="inst-flow__arrow" aria-hidden="true">
      <svg viewBox="0 0 32 16" width="32" height="16">
        <line x1="0" y1="8" x2="28" y2="8" />
        <polyline points="20,2 30,8 20,14" />
      </svg>
    </span>
  );
}

// Mapa (imagem) em duas variantes, uma escondida por CSS conforme a superfície.
// `--light` (mostrada em superfície clara) usa a arte `_branco`; `--dark`
// (superfície escura) usa a `_preto` — foi o que o Felipe pediu ao ver ao vivo.
function MapaImg({
  base,
  alt,
  width,
  height
}: {
  base: string;
  alt: string;
  width: number;
  height: number;
}) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="inst-flow__img inst-flow__img--light"
        src={`/institucional/mapas/${base}_branco.png`}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="inst-flow__img inst-flow__img--dark"
        src={`/institucional/mapas/${base}_preto.png`}
        alt=""
        aria-hidden="true"
        width={width}
        height={height}
        loading="lazy"
      />
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Versão em inglês dos dois mapas (identidade e pontos de contato). As artes em
// PNG têm o texto em português gravado, então o inglês redesenha a mesma
// geometria em SVG, nas duas superfícies (clara e escura), com o mesmo CSS de
// troca por tema das imagens (`.inst-flow__img--light` / `--dark`).
// ─────────────────────────────────────────────────────────────────────────
type Bolha = { cx: number; cy: number; r: number; linhas: string[]; size?: number; core?: boolean };

const BOLHAS_CONTATO: Bolha[] = [
  { cx: 515, cy: 105, r: 105, linhas: ["Spaces"] },
  { cx: 248, cy: 262, r: 120, linhas: ["Public", "relations"] },
  { cx: 600, cy: 285, r: 125, linhas: ["Presentations"] },
  { cx: 177, cy: 468, r: 105, linhas: ["Social", "media"] },
  { cx: 98, cy: 648, r: 93, linhas: ["Ads"] },
  { cx: 430, cy: 692, r: 90, linhas: ["Advertising"] },
  { cx: 590, cy: 610, r: 105, linhas: ["Packaging"] },
  { cx: 652, cy: 452, r: 92, linhas: ["Emails"] },
  { cx: 257, cy: 675, r: 102, linhas: ["Stationery"] },
  { cx: 600, cy: 740, r: 84, linhas: ["Proposals"] },
  { cx: 417, cy: 238, r: 77, linhas: ["Website"] },
  { cx: 222, cy: 568, r: 60, linhas: ["POS"] },
  { cx: 405, cy: 460, r: 170, linhas: ["Touchpoints"], core: true }
];

const BOLHAS_IDENTIDADE: Bolha[] = [
  { cx: 460, cy: 268, r: 263, linhas: ["Visual", "identity"], size: 108 },
  { cx: 460, cy: 677, r: 263, linhas: ["Brand", "voice"], size: 108 }
];

function MapaSvgEn({
  variante,
  bolhas,
  width,
  height,
  alt,
  size = 34,
  lente = false
}: {
  variante: "light" | "dark";
  bolhas: Bolha[];
  width: number;
  height: number;
  alt: string;
  size?: number;
  lente?: boolean;
}) {
  const claro = variante === "light";
  const fill = claro ? "#f6f6f6" : "#151515";
  const ink = claro ? "#151515" : "#f6f6f6";
  return (
    <svg
      className={`inst-flow__img inst-flow__img--${variante}`}
      viewBox={`0 0 ${width} ${height}`}
      role={claro ? "img" : undefined}
      aria-label={claro ? alt : undefined}
      aria-hidden={claro ? undefined : true}
      focusable="false"
    >
      {bolhas.map((b) => {
        const fs = b.size ?? size;
        const y0 = b.cy - ((b.linhas.length - 1) * fs * 0.5) / 1;
        return (
          <g key={b.linhas.join(" ")}>
            <circle
              cx={b.cx}
              cy={b.cy}
              r={b.r}
              fill={b.core ? "#bc0319" : fill}
              stroke={claro ? "#151515" : "#f6f6f6"}
              strokeWidth={b.core ? 0 : 3}
            />
            {b.linhas.map((l, i) => (
              <text
                key={l}
                x={b.cx}
                y={y0 + i * fs * 1.05 + fs * 0.35}
                style={{
                  fill: b.core ? "#ffffff" : ink,
                  fontSize: b.core ? 48 : fs,
                  fontWeight: 700,
                  letterSpacing: "-0.01em"
                }}
              >
                {l}
              </text>
            ))}
          </g>
        );
      })}
      {lente ? (
        <path
          d="M295 472.5A263 263 0 0 1 625 472.5A263 263 0 0 1 295 472.5Z"
          fill="#bc0319"
          stroke={claro ? "#151515" : "#f6f6f6"}
          strokeWidth={3}
        />
      ) : null}
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Diagrama 1 — Metodologia: Estratégia → Identidade → Comunicação.
// Hexágono do posicionamento (SVG) + os dois mapas (imagens) num flex: linha
// no desktop, coluna no mobile — sem scroll horizontal.
// ─────────────────────────────────────────────────────────────────────────
export function MetodologiaFlow({ locale = "pt" }: { locale?: "pt" | "en" } = {}) {
  const en = locale === "en";
  return (
    <div className="inst-flow">
      {/* Estratégia — o hexágono do posicionamento (P-S-I-Q-U-E) */}
      <figure className="inst-flow__fig inst-flow__fig--hex">
        <svg
          className="inst-flow__svg"
          viewBox="0 0 300 300"
          role="img"
          aria-label={
            en
              ? "Positioning built from six areas: Practice, Subject, Inner need, Quality, Universe and Ethos."
              : "Posicionamento a partir de seis áreas: Prática, Sujeito, Inquietação, Qualidade, Universo e Estória."
          }
        >
          <g className="inst-flow__ring">
            <circle cx="150" cy="50" r="44" />
            <circle cx="237" cy="100" r="44" />
            <circle cx="237" cy="200" r="44" />
            <circle cx="150" cy="250" r="44" />
            <circle cx="63" cy="200" r="44" />
            <circle cx="63" cy="100" r="44" />
          </g>
          <polygon
            className="inst-flow__dotted"
            points="150,50 237,100 237,200 150,250 63,200 63,100"
          />
          {en ? (
            <text className="inst-flow__core" x="150" y="155">
              Positioning
            </text>
          ) : (
            <>
              <text className="inst-flow__core" x="150" y="146">
                Posicio
              </text>
              <text className="inst-flow__core" x="150" y="164">
                namento
              </text>
            </>
          )}
          <text className="inst-flow__label" x="150" y="54">
            {en ? "Practice" : "Prática"}
          </text>
          <text className="inst-flow__label" x="237" y="104">
            {en ? "Subject" : "Sujeito"}
          </text>
          <text className="inst-flow__label inst-flow__label--sm" x="237" y="204">
            {en ? "Inner need" : "Inquietação"}
          </text>
          <text className="inst-flow__label" x="150" y="254">
            {en ? "Quality" : "Qualidade"}
          </text>
          <text className="inst-flow__label" x="63" y="204">
            {en ? "Universe" : "Universo"}
          </text>
          <text className="inst-flow__label" x="63" y="104">
            {en ? "Ethos" : "Estória"}
          </text>
        </svg>
        <figcaption className="inst-flow__cap">{en ? "Strategy" : "Estratégia"}</figcaption>
      </figure>

      <FlowArrow />

      {/* Identidade — os dois círculos encavalados (visual + verbal) */}
      <figure className="inst-flow__fig inst-flow__fig--venn">
        {en ? (
          <>
            <MapaSvgEn
              variante="light"
              bolhas={BOLHAS_IDENTIDADE}
              width={920}
              height={945}
              alt="Visual identity and brand voice, overlapping."
              size={108}
              lente
            />
            <MapaSvgEn variante="dark" bolhas={BOLHAS_IDENTIDADE} width={920} height={945} alt="" size={108} lente />
          </>
        ) : (
          <MapaImg
            base="id_verbal_visual"
            alt="Identidade visual e verbal, sobrepostas."
            width={920}
            height={945}
          />
        )}
        <figcaption className="inst-flow__cap">{en ? "Identity" : "Identidade"}</figcaption>
      </figure>

      <FlowArrow />

      {/* Comunicação — o buquê de pontos de contato encavalados */}
      <figure className="inst-flow__fig inst-flow__fig--bouquet">
        {en ? (
          <>
            <MapaSvgEn
              variante="light"
              bolhas={BOLHAS_CONTATO}
              width={760}
              height={822}
              alt="Touchpoints stacked around the brand: spaces, website, presentations, public relations, emails, social media, point of sale, ads, stationery, advertising, packaging and proposals."
              size={30}
            />
            <MapaSvgEn variante="dark" bolhas={BOLHAS_CONTATO} width={760} height={822} alt="" size={30} />
          </>
        ) : (
          <MapaImg
            base="mapa"
            alt="Pontos de contato acumulados em torno da marca: ambientes, site, apresentações, relações públicas, e-mails, social media, PDV, anúncios, papelaria, propaganda, embalagem e propostas."
            width={760}
            height={822}
          />
        )}
        <figcaption className="inst-flow__cap">{en ? "Communication" : "Comunicação"}</figcaption>
      </figure>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Diagrama 2 — Linha do tempo: oito passos, duas etapas, quatro fases.
// Some no mobile (a lista numerada `.inst-proc` logo abaixo carrega o mesmo).
// ─────────────────────────────────────────────────────────────────────────
const NODES = [
  "ENTREVISTA",
  "WORKSHOP",
  "PESQUISA",
  "DIAGNÓSTICO",
  "PLATAFORMA",
  "KEYWORD",
  "KEYVISUAL",
  "GUIA DA MARCA"
];
const NODE_X = [90, 240, 390, 540, 690, 840, 990, 1140];
const LINE_Y = 236;

const PHASES = [
  { from: 90, to: 240, desc: ["Diagnóstico"], tag: "COLETANDO" },
  {
    from: 390,
    to: 540,
    desc: ["Direção estratégica", "& criativa"],
    tag: "EXPLORANDO"
  },
  {
    from: 690,
    to: 840,
    desc: ["Posicionamento,", "verbal & visual"],
    tag: "CRIANDO"
  },
  { from: 990, to: 1140, desc: ["Guia da marca"], tag: "DEFININDO", accent: true }
];

export function LinhaTempo() {
  return (
    // Rola na horizontal quando falta espaço (tablet): tabIndex deixa a área
    // alcançável pelo teclado, exigência do WCAG para região rolável.
    <div
      className="inst-diagram inst-diagram--timeline"
      tabIndex={0}
      role="group"
      aria-label="Linha do tempo do método"
    >
      <svg
        className="inst-diagram__svg"
        viewBox="0 0 1240 500"
        role="img"
        aria-label="Linha do tempo do método: etapa de estratégia (entrevista, workshop, pesquisa, diagnóstico) e etapa de identidade (plataforma, keyword, keyvisual, guia da marca), agrupadas em quatro fases — coletando, explorando, criando e definindo."
      >
        <g className="inst-diagram__bracket">
          <path d="M90 108 V96 H540 V108" />
          <path d="M690 108 V96 H1140 V108" />
        </g>
        <text className="inst-diagram__etapa" x="315" y="78">
          Estratégia de marca
        </text>
        <text className="inst-diagram__etapa" x="915" y="78">
          Identidade de marca
        </text>

        {NODES.map((label, i) => (
          <text
            key={label}
            className="inst-diagram__step-label"
            x={NODE_X[i]}
            y="176"
          >
            {label}
          </text>
        ))}
        {NODE_X.slice(0, -1).map((x, i) => {
          const mid = (x + NODE_X[i + 1]) / 2;
          return (
            <polyline
              key={x}
              className="inst-diagram__chevron"
              points={`${mid - 5},192 ${mid + 3},198 ${mid - 5},204`}
            />
          );
        })}

        <line
          className="inst-diagram__axis"
          x1="90"
          y1={LINE_Y}
          x2="1140"
          y2={LINE_Y}
        />
        {NODE_X.map((x, i) => (
          <circle
            key={x}
            className={
              i === NODE_X.length - 1
                ? "inst-diagram__node inst-diagram__node--accent"
                : "inst-diagram__node"
            }
            cx={x}
            cy={LINE_Y}
            r={i === NODE_X.length - 1 ? 9 : 7}
          />
        ))}

        {[315, 615, 915].map((x) => (
          <line
            key={x}
            className="inst-diagram__divider"
            x1={x}
            y1="220"
            x2={x}
            y2="392"
          />
        ))}

        {PHASES.map((phase) => {
          const center = (phase.from + phase.to) / 2;
          return (
            <g key={phase.tag}>
              {phase.desc.map((line, li) => (
                <text
                  key={line}
                  className={
                    phase.accent
                      ? "inst-diagram__desc inst-diagram__desc--accent"
                      : "inst-diagram__desc"
                  }
                  x={center}
                  y={296 + li * 24}
                >
                  {line}
                </text>
              ))}
              <path
                className={
                  phase.accent
                    ? "inst-diagram__bracket inst-diagram__bracket--accent"
                    : "inst-diagram__bracket"
                }
                d={`M${phase.from} 396 V408 H${phase.to} V396`}
              />
              <text
                className={
                  phase.accent
                    ? "inst-diagram__phase inst-diagram__phase--accent"
                    : "inst-diagram__phase"
                }
                x={center}
                y="440"
              >
                {phase.tag}
              </text>
            </g>
          );
        })}

        <g className="inst-diagram__arrow inst-diagram__arrow--accent">
          <line x1="1140" y1="248" x2="1140" y2="278" />
          <polyline points="1131,268 1140,280 1149,268" />
        </g>
      </svg>
    </div>
  );
}
