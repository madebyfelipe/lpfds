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
  /** Inclinação em x (deitar o objeto) antes de apoiar na base. */
  tiltX?: number;
};

// Pilha: CRT no centro com a caixa de som em cima, gabinete atrás à direita
// com os CDs em cima, teclado na frente e o controle deitado no chão.
// Unidades do mundo; cada modelo é normalizado pela maior dimensão.
// Alturas de apoio: CRT 1,70 de altura (size 1,7 × 1,0); gabinete 2,3.
export const OBJECTS: ReadonlyArray<HubObject> = [
  { id: "crt", name: "Monitor CRT", section: "portfolio", model: "/models/crt.glb", size: 1.7, position: [-0.45, 0, 0.05], rotationY: 0.22 },
  { id: "caixa-som", name: "Caixa de som", section: "contato", model: "/models/caixa-som.glb", size: 0.95, position: [-0.55, 1.62, -0.2], rotationY: 0.6 },
  { id: "tower", name: "Gabinete", section: "sobre", model: "/models/tower.glb", size: 2.3, position: [1.3, 0, -0.6], rotationY: -0.28 },
  { id: "cds", name: "CDs", section: "blog", model: "/models/cds.glb", size: 0.82, position: [1.32, 2.3, -0.5], rotationY: 0.35 },
  { id: "teclado", name: "Teclado", section: "contato", model: "/models/teclado.glb", size: 1.85, position: [0.05, 0, 1.4], rotationY: -0.16 },
  { id: "controle", name: "Controle", section: "servicos", model: "/models/controle.glb", size: 0.8, position: [1.7, 0, 1.2], rotationY: -0.5, tiltX: -1.3 }
];

export function sectionOf(id: SectionId): HubSection {
  return SECTIONS.find((s) => s.id === id)!;
}

export function objectsOf(id: SectionId): HubObject[] {
  return OBJECTS.filter((o) => o.section === id);
}
