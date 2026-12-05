export type AboutId = "quem" | "processo" | "ferramentas" | "contato";
type Vec3 = [number, number, number];

// TODO(copy): textos provisórios sobre design e direção de arte, aguardando revisão do Felipe.
export const STATIONS: ReadonlyArray<{
  id: AboutId; label: string; body: string; device: string; model: string;
  position: Vec3; rotation: Vec3; size: number;
}> = [
  { id: "quem", label: "Quem sou", device: "CRT", model: "/models/gato-crt.glb",
    body: "Sou Felipe. Design e direção de arte são meu jeito de dar forma às ideias. Procuro clareza, personalidade e intenção em cada escolha.",
    position: [-2.15, 1.05, 0.25], rotation: [0, 0.22, -0.06], size: 1.35 },
  { id: "processo", label: "Como trabalho", device: "Teclado", model: "/models/gato-keyboard.glb",
    body: "Começo pela conversa e pela pesquisa. Exploro caminhos visuais, construo uma direção e refino os detalhes junto com quem participa do projeto.",
    position: [-1.7, 0.12, 1.65], rotation: [0.3, 0.15, 0], size: 1.65 },
  { id: "ferramentas", label: "Ferramentas", device: "Console", model: "/models/console.glb",
    body: "Referências, esboços e experimentação ajudam a encontrar uma linguagem. A ferramenta acompanha a ideia: composição, tipografia, imagem e movimento.",
    position: [1.75, 0.38, 1.2], rotation: [0.18, -0.3, 0], size: 1.05 },
  { id: "contato", label: "Contato", device: "Painel plano", model: "panel",
    body: "Vamos conversar sobre design e direção de arte. Me conte o que você quer criar e o que essa ideia precisa comunicar.",
    position: [2.05, 1.75, -0.35], rotation: [0, -0.2, 0.08], size: 1.55 }
];

/** Uma entrada vindo de baixo e uma saída recuando para o rack da home. */
export function cameraPose(elapsed: number, exit: number, mobile: boolean, reduced: boolean) {
  const intro = reduced ? 0 : Math.pow(1 - Math.min(1, Math.max(0, elapsed) / 1.6), 3);
  const retreat = reduced ? 0 : 1 - Math.pow(1 - Math.min(1, Math.max(0, exit)), 3);
  return { y: (mobile ? 2.35 : 3.1) - intro * 1.7, z: (mobile ? 7.5 : 12.5) + intro * 2.5 + retreat * 7 };
}

export function dragRotation(current: number, deltaX: number) {
  return Math.max(-0.8, Math.min(0.8, current + deltaX * 0.008));
}
