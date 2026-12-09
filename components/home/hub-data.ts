/** TODO(copy): rótulos existentes mantidos até a revisão da copy. */
export type SectionId = "portfolio" | "sobre" | "contato" | "servicos" | "blog";
export type HubSection = { id: SectionId; label: string; href?: string };
export const SECTIONS: ReadonlyArray<HubSection> = [
  { id: "portfolio", label: "Portfólio", href: "#portfolio" },
  { id: "sobre", label: "Sobre", href: "#sobre" },
  { id: "contato", label: "Contato", href: "#contato" },
  { id: "servicos", label: "Serviços", href: "#servicos" },
  { id: "blog", label: "Blog" }
];
export type Vec3 = [number, number, number];
export type HubObject = {
  id: string;
  section: SectionId;
  kind: "crt" | "flat" | "rack" | "console" | "tower" | "keyboard";
  model?: string;
  size: number;
  position: Vec3;
  rotation: Vec3;
  dark?: boolean;
};
// TODO(visual): conferir apoios, inclinações e silhueta em 1440×900 e 390×844.
export const OBJECTS: ReadonlyArray<HubObject> = [
  { id: "display", section: "portfolio", kind: "flat", size: 2.65, position: [-2.12, 0, -0.05], rotation: [-0.16, 0.16, 0.19] },
  { id: "crt-base", section: "portfolio", kind: "crt", model: "/models/gato-crt.glb", size: 1.15, position: [-0.12, 0, -0.38], rotation: [0, -0.03, 0.03], dark: true },
  { id: "crt-middle", section: "portfolio", kind: "crt", model: "/models/gato-crt-cable.glb", size: 1.4, position: [-0.12, 1.02, -0.5], rotation: [-0.04, 0.04, -0.035], dark: true },
  { id: "crt-top", section: "sobre", kind: "crt", model: "/models/gato-crt-stickers.glb", size: 1.04, position: [-0.05, 2.32, -0.55], rotation: [-0.12, -0.27, -0.14], dark: true },
  { id: "crt-left", section: "contato", kind: "crt", model: "/models/gato-crt.glb", size: 0.94, position: [-0.94, 0, 0.65], rotation: [0.06, 0.13, -0.06] },
  { id: "crt-front", section: "contato", kind: "crt", model: "/models/gato-crt-cable.glb", size: 1.03, position: [0.12, 0, 0.96], rotation: [0.04, -0.4, -0.12], dark: true },
  { id: "crt-beige", section: "servicos", kind: "crt", model: "/models/crt.glb", size: 1.15, position: [1.2, 0, -0.16], rotation: [-0.04, -0.14, 0.025] },
  { id: "crt-right", section: "servicos", kind: "crt", model: "/models/gato-crt-stickers.glb", size: 1.13, position: [1.13, 1.05, -0.1], rotation: [-0.08, -0.24, 0.12], dark: true },
  { id: "crt-small", section: "portfolio", kind: "crt", model: "/models/gato-crt.glb", size: 0.78, position: [1.83, 0, 0.92], rotation: [0, -0.08, 0] },
  { id: "tower", section: "servicos", kind: "tower", model: "/models/gato-tower.glb", size: 1.65, position: [0.83, 0, -1.08], rotation: [0, -0.16, 0], dark: true },
  { id: "rack", section: "sobre", kind: "rack", size: 4.1, position: [2.6, 0, -0.92], rotation: [0, -0.2, 0], dark: true },
  { id: "console", section: "servicos", kind: "console", model: "/models/console.glb", size: 0.64, position: [2.85, 0, 1.0], rotation: [0, -0.24, 0], dark: true },
  { id: "keyboard", section: "contato", kind: "keyboard", model: "/models/gato-keyboard.glb", size: 0.82, position: [1.38, 0, 1.52], rotation: [0, -0.08, 0], dark: true }
];
export const PALETTE = {
  fog: "#eef0f8", white: "#ffffff", blue: "#4a7ad8", lightBlue: "#8fb4f0",
  ink: "#1d3a8a", dark: "#1a1a1a", stone: "#a7afc1"
} as const;
// Cabos soltos com origens e arcos individuais, terminando atrás dos aparelhos.
export const CABLES = Array.from({ length: 32 }, (_, i) => {
  const bundle = i % 4;
  const strand = Math.floor(i / 4);
  const offset = strand * 0.055;
  const spread = Math.sin(i * 2.399) * 2.4;
  const depth = Math.cos(i * 1.73);
  const endX = [-0.75, 0.18, 1.2, 2.65][bundle] + offset;
  const endY = [0.35, 2.5, 1.5, 0.45][bundle];
  return {
    color: i % 9 === 0 ? PALETTE.dark : i % 11 === 0 ? PALETTE.white : i % 3 === 0 ? PALETTE.lightBlue : PALETTE.blue,
    radius: 0.006 + (i % 4) * 0.002,
    points: [
      [-3.8 + i * 0.27, 11 + (i % 7) * 0.31, -2.8 + depth * 0.9],
      [endX + spread, 7.1 + (i % 5) * 0.22, -2 + depth * 1.2],
      [endX + spread * 0.8 - 0.6, 4.8 + strand * 0.025, -1.8 + depth * 0.8],
      [endX - 0.55 + spread * 0.3, endY + 0.9, -1.22 + depth * 0.2],
      [endX, endY, -0.85]
    ] as Vec3[]
  };
});
export function sectionOf(id: SectionId): HubSection {
  return SECTIONS.find((section) => section.id === id)!;
}
