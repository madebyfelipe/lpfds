/**
 * Hub da home: cada seção do menu tem um ou mais objetos da pilha 3D.
 * Hover/foco no item acende o objeto; hover no objeto acende o item.
 *
 * Blog e Serviços ainda não têm conteúdo no site novo: ficam no menu
 * desligados (sem link) e os objetos deles não respondem.
 * TODO(copy): rótulo "em breve" e os nomes das seções aguardam o Felipe.
 */

export type SectionId = "portfolio" | "sobre" | "contato" | "blog" | "servicos";

export type HubSection = {
  id: SectionId;
  label: string;
  href?: string;
};

export const SECTIONS: ReadonlyArray<HubSection> = [
  { id: "portfolio", label: "Portfólio", href: "#portfolio" },
  { id: "sobre", label: "Sobre", href: "#sobre" },
  { id: "contato", label: "Contato", href: "#contato" },
  { id: "blog", label: "Blog" },
  { id: "servicos", label: "Serviços" }
];

export type HubObject = {
  id: string;
  /** Nome do objeto, mostrado como rótulo e no fallback sem WebGL. */
  name: string;
  section: SectionId;
  model: string;
  /** Maior dimensão do objeto na cena (unidades do mundo). */
  size: number;
  /** Base do objeto (y = altura da superfície onde ele se apoia). */
  position: [number, number, number];
  rotationY: number;
  /** Inclinação (x, z) antes de apoiar na base: o objeto encosta ou tomba. */
  tilt?: [number, number];
  /**
   * Textura fora da paleta (azul do rack, verde da máquina): 1 = cinza puro.
   * `gain` clareia ou escurece depois de tirar a cor.
   */
  gray?: number;
  gain?: number;
  /** < 1 achata as manchas da textura em direção a um cinza médio. */
  contrast?: number;
  /** Suaviza as normais de malha facetada. */
  smooth?: boolean;
};

// Pilha subindo para a direita: máquina de escrever baixa à esquerda, CRT com
// o gravador de rolo em cima no meio, rack alto à direita; teclado e
// controle soltos no chão, na frente. Cada modelo é normalizado pela maior
// dimensão. CRT tem altura ≈ size (1,9 de 1,9 × 1,83 × 1,7).
export const OBJECTS: ReadonlyArray<HubObject> = [
  { id: "crt", name: "Monitor CRT", section: "portfolio", model: "/models/crt.glb", size: 1.35, position: [-0.3, 0, -0.15], rotationY: 0.18 },
  { id: "reel", name: "Gravador de rolo", section: "blog", model: "/models/reel-to-reel.glb", size: 1.4, position: [-0.28, 1.31, -0.32], rotationY: 0.06, tilt: [-0.07, 0.03], gray: 1, gain: 0.75, contrast: 0.22, smooth: true },
  { id: "rack", name: "Rack", section: "sobre", model: "/models/rack.glb", size: 2.75, position: [1.42, 0, -0.75], rotationY: -0.4, gray: 1, gain: 0.85 },
  { id: "typewriter", name: "Máquina de escrever", section: "contato", model: "/models/typewriter.glb", size: 1.2, position: [-1.85, 0, 0.45], rotationY: 0.5, gray: 1, gain: 1.5, contrast: 0.22, smooth: true },
  { id: "teclado", name: "Teclado", section: "portfolio", model: "/models/teclado.glb", size: 1.45, position: [-0.15, 0, 1.15], rotationY: -0.12 },
  { id: "controle", name: "Controle", section: "servicos", model: "/models/controle.glb", size: 0.62, position: [1.15, 0, 1.15], rotationY: -0.6, tilt: [-1.3, 0] }
];

export function sectionOf(id: SectionId): HubSection {
  return SECTIONS.find((s) => s.id === id)!;
}

export function objectsOf(id: SectionId): HubObject[] {
  return OBJECTS.filter((o) => o.section === id);
}
