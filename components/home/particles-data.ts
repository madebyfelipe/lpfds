/** Poeira da cena: contagens, caixa em que os pontos circulam e quantos são vermelhos. */
export const PARTICLES = {
  desktop: 320,
  mobile: 120,
  /** 1 a cada N pontos é vermelho: ênfase mínima. */
  redEvery: 40,
  boxMin: [-6, 0, -3] as [number, number, number],
  boxSize: [12, 6.5, 6.5] as [number, number, number]
};

/** Posições e sementes determinísticas (mesmo campo a cada visita). aSeed.w = 1 marca o ponto vermelho. */
export function particleSeeds(count: number) {
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    positions.set([
      PARTICLES.boxMin[0] + random() * PARTICLES.boxSize[0],
      PARTICLES.boxMin[1] + random() * PARTICLES.boxSize[1],
      PARTICLES.boxMin[2] + random() * PARTICLES.boxSize[2]
    ], i * 3);
    seeds.set([random(), random(), random(), i % PARTICLES.redEvery === 7 ? 1 : 0], i * 4);
  }
  return { positions, seeds };
}
