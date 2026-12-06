/** Um mesmo destino HTML atende o menu, os objetos e o fallback. */
export type SectionId = "portfolio" | "sobre" | "contato" | "blog" | "servicos";
export type HubSection = { id: SectionId; label: string; href?: string };

export const SECTIONS: ReadonlyArray<HubSection> = [
  { id: "portfolio", label: "Portfólio", href: "/portfolio" },
  { id: "sobre", label: "Sobre", href: "/sobre" },
  { id: "contato", label: "Contato", href: "#contato" },
  // Destino pendente de resposta do Felipe; preserva o estado desativado existente.
  { id: "servicos", label: "Serviços" },
  { id: "blog", label: "Blog" }
];

export type Vec3 = [number, number, number];
export type HubObject = {
  id: string;
  name: string;
  section: SectionId;
  model: string;
  /** Maior dimensão antes da inclinação; position.y é a superfície de apoio. */
  size: number;
  position: Vec3;
  rotation: Vec3;
  stretch?: Vec3;
  gray?: boolean;
  gain?: number;
};

// TODO(visual): conferir os pontos de apoio e a oclusão em 1440×900 e 390×844 com os GLBs renderizados.
export const OBJECTS: ReadonlyArray<HubObject> = [
  { id: "wide", name: "Monitores", section: "portfolio", model: "panel", size: 3.05, position: [-2.65, 0, -0.12], rotation: [-0.12, 0.18, 0.2] },
  // Quatro na base, dois no meio, dois no topo; profundidades e eixos diferentes quebram a grade.
  { id: "base-left", name: "Monitores", section: "portfolio", model: "/models/gato-crt-stickers.glb", size: 1.12, position: [-1.13, 0, 0.72], rotation: [-0.08, 0.12, -0.08] },
  { id: "base-side", name: "Monitores", section: "portfolio", model: "/models/gato-crt.glb", size: 1.18, position: [-0.1, 0, 0.8], rotation: [0.04, -0.63, -0.19] },
  { id: "base-front", name: "Monitores", section: "portfolio", model: "/models/crt.glb", size: 1.24, position: [1.02, 0, 0.92], rotation: [-0.05, 0.08, 0.1] },
  { id: "base-right", name: "Monitores", section: "portfolio", model: "/models/gato-crt-cable.glb", size: 0.91, position: [2.03, 0, 0.56], rotation: [0, 0.08, -0.04] },
  { id: "middle-left", name: "Monitores", section: "portfolio", model: "/models/gato-crt-cable.glb", size: 1.48, position: [-0.73, 1.04, -0.3], rotation: [0.04, 0.12, 0.035] },
  { id: "middle-right", name: "Monitores", section: "portfolio", model: "/models/gato-crt-stickers.glb", size: 1.22, position: [0.72, 1.04, -0.06], rotation: [-0.08, -0.3, 0.18] },
  { id: "top-front", name: "Monitores", section: "portfolio", model: "/models/gato-crt.glb", size: 1.05, position: [-0.72, 2.52, -0.42], rotation: [-0.12, 0.32, -0.16] },
  { id: "top-side", name: "Monitores", section: "portfolio", model: "/models/gato-crt.glb", size: 0.86, position: [0.29, 2.32, -0.48], rotation: [0.05, -1.22, 0.17] },
  { id: "tower", name: "Monitores", section: "portfolio", model: "/models/gato-tower.glb", size: 2.02, position: [0.7, 0, -1.08], rotation: [0, -0.28, 0] },
  { id: "rack", name: "Rack", section: "sobre", model: "rack", size: 4.2, position: [3.08, 0, -0.9], rotation: [0, -0.22, 0] },
  { id: "keyboard", name: "Teclado", section: "contato", model: "/models/gato-keyboard.glb", size: 1.16, position: [-0.5, 0, 1.72], rotation: [0, -0.12, 0] },
  { id: "console", name: "Console", section: "servicos", model: "/models/console.glb", size: 0.72, position: [3.05, 0, 0.92], rotation: [0, -0.32, 0], gray: true, gain: 0.72 }
];

/** Aparelho em que a câmera entra quando a seção é escolhida pelo menu. */
export const ENTRY: Partial<Record<SectionId, string>> = {
  portfolio: "middle-left", sobre: "rack", contato: "keyboard", servicos: "console"
};

export type Cable ={ objectId: string; tone: "ink" | "gray" | "red"; radius: number; points: Vec3[] };
const ports: Vec3[] = [
  [-2.6, 0.75, -0.65], [-1.1, 0.45, 0.1], [-0.1, 0.55, 0.1], [1.02, 0.55, 0.18],
  [2.03, 0.4, 0.05], [-0.73, 1.75, -0.95], [0.72, 1.6, -0.6], [-0.72, 3.05, -0.9],
  [0.29, 2.7, -0.9], [3.1, 3.9, -1.2], [3.05, 0.18, 0.55], [-0.5, 0.06, 1.55]
];

export const CABLES: ReadonlyArray<Cable> = Array.from({ length: 32 }, (_, i) => {
  const end = ports[i % ports.length];
  const offset = Math.floor(i / ports.length) * 0.065;
  const floor = i >= 20;
  const sway = Math.sin(i * 2.399) * 0.65;
  return {
    objectId: ["wide", "base-left", "base-side", "base-front", "base-right", "middle-left", "middle-right", "top-front", "top-side", "rack", "console", "keyboard"][i % ports.length],
    tone: i === 3 ? "red" : i % 3 === 0 ? "gray" : "ink",
    radius: 0.005 + (i % 4) * 0.0015,
    points: [
      [-2.5 + i * 0.2, 10 + (i % 3), -2.5 - i * 0.027],
      [end[0] * 0.35 + 1.4 + sway, 6.2 + (i % 5) * 0.25, -2 - offset + sway * 0.3],
      [end[0] - 0.2 + sway, Math.max(3.8, end[1] + 0.8), end[2] - 0.7 - offset],
      [end[0] - 0.3 + offset, end[1] + 0.25, end[2] - 0.1],
      ...(floor ? [
        [end[0] - 0.4, 0.025, end[2] + 0.2] as Vec3,
        [end[0] + 0.1, 0.025, end[2] + 0.7] as Vec3
      ] : []),
      [end[0] + offset, floor ? 0.04 : end[1], end[2] + offset]
    ]
  };
});

export const RUBBLE = Array.from({ length: 24 }, (_, i) => ({
  position: [-4.12 + (i % 12) * 0.19, 0.04 + (i % 3) * 0.018, 0.6 + Math.floor(i / 12) * 0.28 + Math.sin(i * 2.3) * 0.14] as Vec3,
  rotation: [i * 0.9, i * 1.7, i * 0.4] as Vec3,
  size: 0.055 + (i % 4) * 0.026
}));

export function sectionOf(id: SectionId): HubSection {
  return SECTIONS.find((s) => s.id === id)!;
}

export function objectsOf(id: SectionId): HubObject[] {
  return OBJECTS.filter((o) => o.section === id);
}
