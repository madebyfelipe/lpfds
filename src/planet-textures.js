// Relevo procedural no espaço da esfera, sem imagens nem dependências.
// A paleta continua vindo do tema; formas e densidade dos glifos distinguem os mundos.
export const PLANET_STYLES = {
  experience: { model: 'rocky', tilt: 0.18 },
  coding: { model: 'basalt', tilt: -0.22 },
  design: { model: 'jovian', tilt: 0.12 },
  albums: { model: 'rings', tilt: -0.28 },
  games: { model: 'lava', tilt: 0.27 },
  'energy-drinks': { model: 'storm', tilt: -0.16 },
  radio: { model: 'ice', tilt: 0.23 },
  favorites: { model: 'clouds', tilt: -0.19 },
  about: { model: 'continents', tilt: 0.16 },
  contact: { model: 'lunar', tilt: -0.12 },
}

const pits = [[-0.58, -0.27, 0.22], [0.33, 0.33, 0.31], [0.77, -0.55, 0.14], [-1.12, 0.55, 0.18], [2.83, 0.12, 0.28], [1.32, 0.63, 0.17]]
function crater(lon, y) {
  let value = 0
  for (const [cx, cy, r] of pits) {
    const dx = Math.sin((lon - cx) / 2) * 2
    const d = (dx * dx + (y - cy) ** 2) / (r * r)
    if (d < 0.6) value -= 0.40 * (1 - d)
    else if (d < 1.15) value += 0.23 * (1 - Math.abs(d - 0.85) / 0.3)
  }
  return value
}

export function planetTexture(model, lon, y) {
  const wave = Math.sin(4 * lon + 3 * y) * Math.cos(7 * y - 2 * lon)
  const grain = Math.sin(17 * lon + 21 * y) * Math.sin(19 * y - 9 * lon)
  const clouds = Math.sin(2 * lon + 4 * y) + 0.5 * Math.sin(5 * lon - 7 * y)
  switch (model) {
    case 'jovian': {
      const jet = 0.072 * Math.sin(3 * lon + y * 4) + 0.04 * wave
      const belts = Math.sin(22 * (y + jet)) + 0.37 * Math.sin(45 * (y + jet))
      const dx = Math.sin((lon - 0.44) / 2) * 2 / 0.47
      const dy = (y - 0.29) / 0.18
      const storm = dx * dx + dy * dy
      if (storm < 1) return 0.35 + 0.45 * Math.sin(storm * 3.1) ** 2
      return 0.66 + 0.26 * belts
    }
    case 'rings': return 0.62 + 0.22 * Math.sin(y * 27 + wave)
    case 'lunar': return 0.77 + crater(lon + 0.92, y) + grain * 0.12
    case 'rocky': return 0.69 + crater(lon, y) + 0.20 * wave + 0.12 * grain
    case 'basalt': return 0.52 + 0.32 * Math.abs(clouds * 0.63) + 0.14 * grain
    case 'lava': return 0.40 + 0.60 * Math.max(0, 1 - 4.4 * Math.abs(Math.sin(5 * lon + 6 * y + wave * 2)))
    case 'storm': return 0.67 + 0.31 * Math.cos(y * 12 + cloudSwirl(lon, y))
    case 'ice': return Math.abs(y) > 0.68 + wave * 0.12 ? 0.98 : 0.45 + 0.20 * wave + 0.15 * grain
    case 'continents': return clouds + wave * 0.72 > 0.15 ? 0.86 + grain * 0.17 : 0.36
    case 'clouds': return 0.5 + 0.34 * Math.abs(Math.sin(9 * y + clouds * 1.5)) + grain * 0.12
    default: return 0.78
  }
}

function cloudSwirl(lon, y) {
  return 3 * Math.sin(lon * 2 + 5 * y) + 0.85 * Math.sin(lon * 7 - y * 8)
}
