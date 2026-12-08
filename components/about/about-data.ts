/**
 * /sobre — dados e contas puras (testadas em tests/about.test.mjs).
 * Mecânica do "about me" do lula.gg: o objeto 3D segue o cursor da janela
 * inteira, flutua sozinho e gira com arrasto; no celular, gira devagar.
 */

/** Giro máximo pelo cursor (lula: 0,3π e 0,2π; um pouco menos para a foto não sumir de lado). */
export const FOLLOW = { yaw: 0.24 * Math.PI, pitch: 0.12 * Math.PI } as const;
/** Giro automático no celular, em rad/s (uma volta a cada ~2 min). */
export const AUTO_SPIN = 0.052;

/** Cursor em NDC (-1..1, y para cima) → rotação do objeto. */
export function followRotation(x: number, y: number) {
  const clamp = (n: number) => Math.max(-1, Math.min(1, n));
  return { y: clamp(x) * FOLLOW.yaw, x: -clamp(y) * FOLLOW.pitch };
}

/** Recorte "cover" de uma imagem num plano: repeat/offset da textura, centralizado. */
export function coverCrop(imageAspect: number, planeAspect: number) {
  if (imageAspect > planeAspect) {
    const repeat = planeAspect / imageAspect;
    return { repeat: [repeat, 1] as const, offset: [(1 - repeat) / 2, 0] as const };
  }
  const repeat = imageAspect / planeAspect;
  return { repeat: [1, repeat] as const, offset: [0, (1 - repeat) / 2] as const };
}

/**
 * Texto da página. Só o que já existe no site: a frase do "Sobre" da home, a
 * cidade e as categorias reais do portfólio. TODO(copy): o Felipe escreve/aprova
 * o texto definitivo; o terceiro parágrafo é neutro até lá.
 */
export function aboutCopy(categories: readonly string[]) {
  const list = new Intl.ListFormat("pt-BR", { style: "long", type: "conjunction" }).format(categories.map((c) => c.toLowerCase()));
  return [
    "Made by Felipe é o estúdio de design e direção de arte de Felipe, em Sorocaba (SP), Brasil.",
    `No portfólio: ${list}.`,
    "Mais sobre o Felipe em breve."
  ];
}
