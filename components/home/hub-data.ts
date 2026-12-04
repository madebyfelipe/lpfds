export type SectionId = "portfolio" | "sobre" | "contato" | "servicos" | "blog";
export type HubSection = { id: SectionId; label: string; href?: string };

export const SECTIONS: ReadonlyArray<HubSection> = [
  { id: "portfolio", label: "Portfólio", href: "#portfolio" },
  { id: "sobre", label: "Sobre", href: "#sobre" },
  { id: "contato", label: "Contato", href: "#contato" },
  { id: "servicos", label: "Serviços", href: "#servicos" },
  { id: "blog", label: "Blog" }
];
