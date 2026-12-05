/**
 * Dados da Home Alternativa Y2K (Versão C — Quarto & Mesa 2002).
 *
 * Regras de conteúdo mantidas:
 * - Sem preço, sem depoimento, sem número inventado, sem imagem de IA.
 * - Textos institucionais provisórios marcados com TODO(copy).
 * - Projetos reais vêm de lib/portfolio.ts; contato real vem de lib/site.ts.
 */

export type OsWindowId = "portfolio" | "sobre" | "servicos" | "contato" | "amp";
export type CameraSpotId = "mesa" | "crt" | "cd" | "lava" | "torre" | "gadgets" | "nokia";

export type NavSection = {
  id: Exclude<OsWindowId, "amp">;
  label: string;
  href: string;
  spot: CameraSpotId;
  objectLabel: string;
  fileCode: string;
};

export const Y2K_SECTIONS: ReadonlyArray<NavSection> = [
  {
    id: "portfolio",
    label: "Portfólio",
    href: "#portfolio",
    spot: "crt",
    objectLabel: "Monitor CRT · Teclado",
    fileCode: "PORTFOLIO.EXE"
  },
  {
    id: "sobre",
    label: "Sobre",
    href: "#sobre",
    spot: "torre",
    objectLabel: "Torre Ice Blue",
    fileCode: "SOBRE.TXT"
  },
  {
    id: "servicos",
    label: "Serviços",
    href: "#servicos",
    spot: "gadgets",
    objectLabel: "Console · Game Boy",
    fileCode: "SERVICOS.SYS"
  },
  {
    id: "contato",
    label: "Contato",
    href: "#contato",
    spot: "nokia",
    objectLabel: "Celular 2002",
    fileCode: "CONTATO.COM"
  }
];

export type CameraPreset = {
  id: CameraSpotId;
  label: string;
  shortLabel: string;
  desktopPos: [number, number, number];
  desktopTarget: [number, number, number];
  mobilePos: [number, number, number];
  mobileTarget: [number, number, number];
};

export const CAMERA_PRESETS: Record<CameraSpotId, CameraPreset> = {
  mesa: {
    id: "mesa",
    label: "Mesa 2002",
    shortLabel: "Mesa",
    desktopPos: [0.16, 2.26, 6.26],
    desktopTarget: [0.0, 0.86, -0.05],
    mobilePos: [0.0, 1.84, 7.45],
    mobileTarget: [0.0, 0.94, 0.02]
  },
  crt: {
    id: "crt",
    label: "Tela OS",
    shortLabel: "Tela OS",
    desktopPos: [-0.04, 1.38, 2.74],
    desktopTarget: [-0.04, 1.24, -0.22],
    mobilePos: [-0.04, 1.38, 3.85],
    mobileTarget: [-0.04, 1.22, -0.22]
  },
  cd: {
    id: "cd",
    label: "CD Mix 2002",
    shortLabel: "CD Mix",
    desktopPos: [-2.12, 1.48, 2.42],
    desktopTarget: [-1.86, 0.16, 0.62],
    mobilePos: [-2.08, 1.82, 3.05],
    mobileTarget: [-1.86, 0.16, 0.62]
  },
  lava: {
    id: "lava",
    label: "Lava Lamp",
    shortLabel: "Lava",
    desktopPos: [-1.72, 1.48, 2.24],
    desktopTarget: [-2.06, 0.74, -0.58],
    mobilePos: [-1.72, 1.62, 2.86],
    mobileTarget: [-2.06, 0.74, -0.58]
  },
  torre: {
    id: "torre",
    label: "Torre Ice",
    shortLabel: "Torre",
    desktopPos: [2.04, 1.44, 2.42],
    desktopTarget: [1.86, 0.74, -0.52],
    mobilePos: [2.02, 1.56, 3.05],
    mobileTarget: [1.86, 0.74, -0.52]
  },
  gadgets: {
    id: "gadgets",
    label: "Console & GBC",
    shortLabel: "Gadgets",
    desktopPos: [1.74, 1.46, 2.66],
    desktopTarget: [1.66, 0.28, 0.64],
    mobilePos: [1.72, 1.8, 3.2],
    mobileTarget: [1.66, 0.28, 0.64]
  },
  nokia: {
    id: "nokia",
    label: "Celular 2002",
    shortLabel: "Contato",
    desktopPos: [-0.96, 1.36, 2.48],
    desktopTarget: [-1.18, 0.14, 1.12],
    mobilePos: [-0.96, 1.62, 3.02],
    mobileTarget: [-1.18, 0.14, 1.12]
  }
};

export const CAMERA_BAR_ORDER: ReadonlyArray<CameraSpotId> = ["mesa", "crt", "cd", "lava", "torre", "gadgets", "nokia"];

/**
 * Disciplinas apresentadas na janela Serviços e na seção #servicos.
 * Derivadas das categorias reais existentes em lib/portfolio.ts.
 * TODO(copy): descrições provisórias e neutras aguardando aprovação do Felipe.
 */
export const Y2K_SERVICES: ReadonlyArray<{
  id: string;
  title: string;
  category: string;
  summary: string;
}> = [
  {
    id: "marca",
    title: "Marca & Identidade",
    category: "Marca",
    // TODO(copy): texto neutro provisório; o Felipe aprova.
    summary: "Direção visual, sistemas de marca e apresentações completas de identidade."
  },
  {
    id: "sites",
    title: "Landing Pages & Sites",
    category: "Landing Page",
    // TODO(copy): texto neutro provisório; o Felipe aprova.
    summary: "Design e desenvolvimento de sites institucionais, páginas de lançamento e experiências interativas."
  },
  {
    id: "conteudo",
    title: "Conteúdo & Direção de Arte",
    category: "Conteúdo",
    // TODO(copy): texto neutro provisório; o Felipe aprova.
    summary: "Sistemas visuais e séries editoriais para presença consistente em canais digitais."
  },
  {
    id: "produto",
    title: "Produto Digital",
    category: "Produto digital",
    // TODO(copy): texto neutro provisório; o Felipe aprova.
    summary: "Interfaces e fluxos visuais desenhados com clareza estrutural e cuidado de acabamento."
  }
];

export type PortfolioPreview = {
  slug: string;
  client: string;
  category: string;
  tagline: string;
  cover: string;
  coverWidth: number;
  coverHeight: number;
};

/** Temas da Lava Lamp ao clicar. */
export const LAVA_PALETTES = [
  { name: "Aqua Gel", glass: "#24b4ff", waxA: "#0050e6", waxB: "#00b4ff", glow: "#009eff" },
  { name: "Cyber Violet", glass: "#8a6eff", waxA: "#5218f5", waxB: "#f022c0", glow: "#8548ff" },
  { name: "MBF Rubi", glass: "#ff4c70", waxA: "#b80424", waxB: "#ff2e54", glow: "#ff1e42" },
  { name: "Plasma Menta", glass: "#2ce8b5", waxA: "#009468", waxB: "#00d8f0", glow: "#08d8a2" }
] as const;
