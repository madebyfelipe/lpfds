// Geometria da home B, separada do desenho para poder ser conferida em código
// (scripts/check-planets.mjs). Os planetas giram juntos (mesma velocidade angular): com
// velocidades diferentes eles acabam se alinhando e se sobrepondo; a variedade fica no
// tamanho, no raio da órbita e no giro próprio de cada esfera.
// Dois anéis: externo com 6 planetas (a cada 60°) e interno com 4 (30°, 90°, 150° e 270°),
// encaixados nos vãos do externo (o 10º corpo é a Rádio). [tamanho relativo, raio da órbita (0..1), giro próprio, fase]
// Dois anéis: ~60% dos corpos no externo, igualmente espaçados; os outros no interno, no meio dos vãos do externo.
// [tamanho relativo, raio da órbita (0..1), giro próprio, fase]
const SIZES = [0.13, 0.115, 0.12, 0.11, 0.125, 0.115, 0.12, 0.11, 0.115, 0.12]
const SPINS = [0.9, 1.2, 0.7, 1.15, 1, 1.4, 0.8, 1.1, 0.95, 1.3]
export function bodies(n) {
  const outer = Math.ceil(n * 0.6), inner = n - outer, gap = (Math.PI * 2) / outer
  const slots = [
    ...Array.from({ length: outer }, (_, i) => [1, i * gap]),
    ...Array.from({ length: inner }, (_, j) => [0.55, (Math.round((j * outer) / inner) + 0.5) * gap]),
  ].sort((a, b) => a[1] - b[1]) // na ordem do menu, dando a volta
  return slots.map(([ring, phase], i) => [SIZES[i % 10], ring, SPINS[i % 10], phase])
}
export const COUNT = 8 // corpos na home hoje (seções com conteúdo + About e Contact)
export const OMEGA = 0.07 // rad/s do sistema inteiro
export const LABEL_H = 22

// retrato largo (tablet, acima de 820px; abaixo disso vale a coluna empilhada): anel mais largo para caber 10
const portraitUnit = (W) => Math.min(W * 0.15, Math.max(60, W * 0.11))
export function metrics(W, H) {
  const portrait = W / H <= 1
  return portrait
    // celular: um anel vertical só (9 planetas a cada 40°), rótulos ao lado, para fora do anel
    ? { portrait, unit: portraitUnit(W), tilt: Math.min(5.6, (H * 0.39) / portraitUnit(W)), grow: 2.3, cx: W / 2, cy: H * 0.52, ch: 6, core: 32 }
    : { portrait, unit: Math.min(W * 0.41, H * 0.62), tilt: 0.42, grow: 0.66, cx: W / 2, cy: H * 0.555, ch: 9, core: Math.min(W * 0.41, H * 0.62) * 0.14 }
}

export function place(m, a0, n = COUNT) {
  const BODIES = bodies(n)
  return Array.from({ length: n }, (_, i) => {
    const [rel, ring, spin, ringPhase] = BODIES[i]
    const orbit = m.portrait ? 1 : ring
    const a = a0 + (m.portrait ? (i * Math.PI * 2) / n : ringPhase)
    const depth = Math.sin(a) // > 0: na frente do centro
    const scale = 0.88 + 0.12 * (depth + 1) / 2
    // rótulo do lado de fora: planetas atrás levam o rótulo em cima, os da frente embaixo
    const x = m.cx + Math.cos(a) * m.unit * orbit
    return { i, a, above: depth < 0, side: m.portrait ? (x >= m.cx ? 'right' : 'left') : null, x, y: m.cy + depth * m.unit * orbit * m.tilt, r: m.unit * rel * m.grow * scale, depth, orbit, spin }
  })
}

export const coreRadius = (m) => m.core

// Celular (retrato ou até 700 px): grade empilhada, sem órbita nem translação.
// [escala relativa, giro interno (rad/s), fase inicial, faixas de longitude, inclinação axial (rad)]
export const isMobileStack = (W, H) => W <= H || W <= 700
export const STACK_PLANETS = [
  [0.98, 0.30, 0.2, 5, -0.22], // Experience
  [0.94, 0.36, 1.1, 4,  0.26], // Coding
  [1.00, 0.26, 2.0, 6, -0.15], // Design
  [0.95, 0.32, 2.9, 5,  0.20], // Albums
  [0.94, 0.35, 4.7, 6,  0.18], // Energy Drinks
  [0.97, 0.33, 5.1, 3, -0.24], // Radio
]

export function stackMetrics(W) {
  // Cada planeta ocupa ~40-44% da largura da tela (~146-185px em 360-430px)
  const baseD = Math.round(Math.max(132, Math.min(240, W * 0.38)))
  const ch = W <= 370 ? 9 : 10
  return {
    baseD,
    ch,
    planets: STACK_PLANETS.map(([rel, spin, phase, bands, tilt], i) => {
      const d = Math.round(baseD * rel)
      const r = d / 2
      return { i, d, r, box: d + 14, spin, phase, bands, tilt }
    }),
  }
}
