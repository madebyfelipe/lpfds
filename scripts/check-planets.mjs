// Confere a home B: numa volta inteira do sistema, nenhum planeta/rótulo encosta em outro,
// nenhum rótulo cobre o globo central e tudo fica dentro da tela útil.
// Rodar: node scripts/check-planets.mjs
import { metrics, place, coreRadius, LABEL_H } from '../src/planets-layout.js'

// largura dos rótulos: o maior entre EN e PT, em caixa alta, ~0,62 em por caractere
const LABELS = [
  ['Experience', 'Experiência'], ['Coding', 'Programação'], ['Design', 'Design'], ['Albums', 'Álbuns'],
  ['Games & Culture', 'Jogos e cultura'], ['Energy Drinks', 'Energéticos'], ['Radio', 'Rádio'], ['Favorites', 'Favoritos'],
  ['About', 'Sobre'], ['Contact', 'Contato'],
]
const GAP = 6
const VIEWS = [[1440, 900, 15, 70], [1024, 768, 15, 70], [834, 1194, 11, 100], [1024, 1366, 11, 100]] // W, H, fonte do rótulo, reserva do rodapé (celular até 820px usa a coluna empilhada, não o anel)
let fails = 0
const count = {}
const note = (key) => { fails++; count[key] = (count[key] ?? 0) + 1 }
for (const [W, H, font, footer] of VIEWS) {
  const m = metrics(W, H)
  const lw = LABELS.map((l) => Math.max(...l.map((s) => s.length)) * font * 0.62 + 10)
  let worst = Infinity
  for (let k = 0; k < 720; k++) {
    const ps = place(m, (k / 720) * Math.PI * 2)
    const boxes = ps.flatMap((p) => [
      { i: p.i, kind: 'planet', x0: p.x - p.r, x1: p.x + p.r, y0: p.y - p.r, y1: p.y + p.r },
      p.side // celular: rótulo ao lado do planeta, centrado na altura dele
        ? { i: p.i, kind: 'label', x0: p.side === 'right' ? p.x + p.r + 4 : p.x - p.r - 4 - lw[p.i], x1: p.side === 'right' ? p.x + p.r + 4 + lw[p.i] : p.x - p.r - 4, y0: p.y - LABEL_H / 2, y1: p.y + LABEL_H / 2 }
        : { i: p.i, kind: 'label', x0: p.x - lw[p.i] / 2, x1: p.x + lw[p.i] / 2, y0: p.above ? p.y - p.r - 2 - LABEL_H : p.y + p.r + 2, y1: p.above ? p.y - p.r - 2 : p.y + p.r + 2 + LABEL_H },
    ])
    const core = coreRadius(m)
    for (const b of boxes) {
      if (![b.x0, b.x1, b.y0, b.y1].every(Number.isFinite)) { note(`${W} posição inválida ${b.kind} ${b.i}`); break }
      if (b.x0 < 4 || b.x1 > W - 4 || b.y0 < 8 || b.y1 > H - footer) { note(`${W} fora da tela ${b.kind} ${b.i}`); break }
      // rótulo não cobre o globo central
      if (b.kind === 'label' && b.x0 < m.cx + core && b.x1 > m.cx - core && b.y0 < m.cy + core && b.y1 > m.cy - core) { note(`${W} rótulo no centro ${b.i}`); break }
    }
    for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) {
      const p = boxes[a], q = boxes[b]
      if (p.i === q.i) continue
      const dx = Math.max(p.x0 - q.x1, q.x0 - p.x1), dy = Math.max(p.y0 - q.y1, q.y0 - p.y1)
      const sep = Math.max(dx, dy)
      worst = Math.min(worst, sep)
      if (sep < GAP) note(`${W} colisão ${p.kind} ${p.i} x ${q.kind} ${q.i}`)
    }
  }
  console.log(`${W}x${H}: menor folga ${worst.toFixed(1)} px`)
}
for (const [key, n] of Object.entries(count)) console.log(n, key)
console.log(fails ? `FALHOU: ${fails} problemas` : 'ok: sem colisão nem corte numa volta inteira')
process.exit(fails ? 1 : 0)
