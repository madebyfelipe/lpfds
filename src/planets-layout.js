// Geometria da home B, separada do desenho para poder ser conferida em código
// (scripts/check-planets.mjs). Os planetas giram juntos (mesma velocidade angular): com
// velocidades diferentes eles acabam se alinhando e se sobrepondo; a variedade fica no
// tamanho, no raio da órbita e no giro próprio de cada esfera.
// Dois anéis: externo com 6 planetas (a cada 60°) e interno com 4 (30°, 90°, 150° e 270°),
// encaixados nos vãos do externo (o 10º corpo é a Rádio). [tamanho relativo, raio da órbita (0..1), giro próprio, fase]
const D = Math.PI / 180
export const BODIES = [
  [0.12, 1, 0.9, 0], [0.105, 0.55, 1.2, 30 * D], [0.13, 1, 0.7, 60 * D], [0.1, 0.55, 1.15, 90 * D], [0.11, 1, 1.0, 120 * D],
  [0.1, 0.55, 1.4, 150 * D], [0.125, 1, 0.8, 180 * D], [0.105, 1, 1.1, 240 * D], [0.11, 0.55, 0.95, 270 * D], [0.1, 1, 1.3, 300 * D],
]
export const OMEGA = 0.07 // rad/s do sistema inteiro
export const LABEL_H = 22

// retrato largo (tablet, acima de 820px; abaixo disso vale a coluna empilhada): anel mais largo para caber 10
const portraitUnit = (W) => Math.min(W * 0.15, Math.max(60, W * 0.11))
export function metrics(W, H) {
  const portrait = W / H <= 1
  return portrait
    // celular: um anel vertical só (9 planetas a cada 40°), rótulos ao lado, para fora do anel
    ? { portrait, unit: portraitUnit(W), tilt: Math.min(5.6, (H * 0.39) / portraitUnit(W)), grow: 2.3, cx: W / 2, cy: H * 0.46, ch: 6, core: 32 }
    : { portrait, unit: Math.min(W * 0.4, H * 0.78), tilt: 0.44, grow: 0.66, cx: W / 2, cy: H * 0.47, ch: 9, core: Math.min(W * 0.4, H * 0.78) * 0.13 }
}

export function place(m, a0, n = BODIES.length) {
  return Array.from({ length: n }, (_, i) => {
    const [rel, ring, spin, ringPhase] = BODIES[i % BODIES.length]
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

// Celular (retrato até 820px): coluna vertical empilhada, sem órbita nem translação.
// [escala relativa, giro interno (rad/s), fase inicial, faixas de longitude, inclinação axial (rad)]
export const MOBILE_STACK_MAX_W = 820
export const isMobileStack = (W, H) => W <= MOBILE_STACK_MAX_W && W <= H
export const STACK_PLANETS = [
  [0.98, 0.30, 0.2, 5, -0.22], // Experience
  [0.94, 0.36, 1.1, 4,  0.26], // Coding
  [1.00, 0.26, 2.0, 6, -0.15], // Design
  [0.95, 0.32, 2.9, 5,  0.20], // Albums
  [0.99, 0.28, 3.8, 4, -0.28], // Games & Culture
  [0.94, 0.35, 4.7, 6,  0.18], // Energy Drinks
  [0.97, 0.33, 5.1, 3, -0.24], // Radio
  [0.96, 0.29, 5.5, 5, -0.18], // Favorites
]

export function stackMetrics(W) {
  // Cada planeta ocupa ~40-44% da largura da tela (~146-185px em 360-430px)
  const baseD = Math.round(Math.max(152, Math.min(240, W * 0.43)))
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
