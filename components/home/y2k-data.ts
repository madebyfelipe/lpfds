/**
 * Dados da Home Alternativa Y2K (Versão C — Mesa & Quarto 2002).
 *
 * Regras de conteúdo mantidas:
 * - Sem preço, sem depoimento, sem número inventado, sem imagem de IA.
 * - Textos institucionais provisórios marcados com TODO(copy).
 * - Projetos reais vêm de lib/portfolio.ts; contato real vem de lib/site.ts.
 */

export type OsWindowId = "portfolio" | "sobre" | "servicos" | "contato";
export type CameraSpotId = "mesa" | "crt" | "cd" | "lava" | "torre" | "gadgets" | "nokia";

export type NavSection = {
  id: OsWindowId;
  label: string;
  href: string;
  external?: boolean;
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
    desktopPos: [0.18, 2.38, 6.18],
    desktopTarget: [0.02, 0.78, -0.04],
    mobilePos: [0.0, 2.55, 7.85],
    mobileTarget: [0.0, 0.62, 0.12]
  },
  crt: {
    id: "crt",
    label: "Tela CRT OS",
    shortLabel: "Tela OS",
    desktopPos: [-0.05, 1.25, 2.68],
    desktopTarget: [-0.05, 1.18, -0.25],
    mobilePos: [-0.05, 1.26, 3.65],
    mobileTarget: [-0.05, 1.16, -0.25]
  },
  cd: {
    id: "cd",
    label: "CD Mix 2002",
    shortLabel: "CD Mix",
    desktopPos: [-2.18, 1.56, 2.48],
    desktopTarget: [-1.82, 0.16, 0.62],
    mobilePos: [-2.12, 1.85, 3.05],
    mobileTarget: [-1.82, 0.16, 0.62]
  },
  lava: {
    id: "lava",
    label: "Lava Lamp",
    shortLabel: "Lava",
    desktopPos: [-1.72, 1.44, 2.25],
    desktopTarget: [-2.04, 0.72, -0.62],
    mobilePos: [-1.72, 1.58, 2.8],
    mobileTarget: [-2.04, 0.72, -0.62]
  },
  torre: {
    id: "torre",
    label: "Torre Ice",
    shortLabel: "Torre",
    desktopPos: [2.08, 1.42, 2.38],
    desktopTarget: [1.88, 0.68, -0.55],
    mobilePos: [2.04, 1.55, 2.95],
    mobileTarget: [1.88, 0.68, -0.55]
  },
  gadgets: {
    id: "gadgets",
    label: "Console & GBC",
    shortLabel: "Gadgets",
    desktopPos: [1.78, 1.5, 2.68],
    desktopTarget: [1.62, 0.28, 0.62],
    mobilePos: [1.72, 1.82, 3.15],
    mobileTarget: [1.62, 0.28, 0.62]
  },
  nokia: {
    id: "nokia",
    label: "Celular 2002",
    shortLabel: "Contato",
    desktopPos: [-0.92, 1.38, 2.55],
    desktopTarget: [-1.14, 0.14, 1.12],
    mobilePos: [-0.92, 1.6, 3.0],
    mobileTarget: [-1.14, 0.14, 1.12]
  }
};

export const CAMERA_BAR_ORDER: ReadonlyArray<CameraSpotId> = ["mesa", "crt", "cd", "lava", "torre", "gadgets", "nokia"];

/**
 * Disciplinas apresentadas na janela Serviços e na seção #servicos.
 * Derivadas das categorias reais existentes em lib/portfolio.ts.
 * TODO(copy): descrições provisórias e neutras aguardando aprovação do Felipe.
 */
export const Y2K_SERVICES: ReadonlyArray<{
  code: string;
  title: string;
  category: string;
  summary: string;
}> = [
  {
    code: "01",
    title: "Marca & Identidade",
    category: "Marca",
    // TODO(copy): texto neutro provisório; o Felipe aprova.
    summary: "Direção visual, sistemas de marca e apresentações completas de identidade."
  },
  {
    code: "02",
    title: "Landing Pages & Sites",
    category: "Landing Page",
    // TODO(copy): texto neutro provisório; o Felipe aprova.
    summary: "Design e desenvolvimento de sites institucionais, páginas de lançamento e experiências interativas."
  },
  {
    code: "03",
    title: "Conteúdo & Direção de Arte",
    category: "Conteúdo",
    // TODO(copy): texto neutro provisório; o Felipe aprova.
    summary: "Sistemas visuais e séries editoriais para presença consistente em redes digitais."
  },
  {
    code: "04",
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
  { name: "Aqua Gel 2002", glass: "#7cd8ff", waxA: "#00c8ff", waxB: "#76f7ff", glow: "#26b9ff" },
  { name: "Cyber Violet", glass: "#b8a8ff", waxA: "#8d5cff", waxB: "#ff66d9", glow: "#9b74ff" },
  { name: "MBF Rubi", glass: "#ff8da1", waxA: "#e0142c", waxB: "#ff6b6b", glow: "#ff2e4c" },
  { name: "Plasma Menta", glass: "#8fffe0", waxA: "#00e6a8", waxB: "#72f5ff", glow: "#12e8b5" }
] as const;
