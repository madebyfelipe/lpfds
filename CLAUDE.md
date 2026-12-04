# Made by Felipe — site novo (branch `novo-site`)

Site refeito do zero em 04/12/2026. O site antigo está intacto na branch
`backup/site-antigo-2026-12-04` (GitHub). Nesta branch ficou só o **material de
portfólio**: `lib/portfolio.ts`, `lib/portfolio-texto.ts`, `lib/image-size.ts`,
`public/portfolio/**`, `components/portfolio/**`, `app/portfolio/**`,
`app/en/portfolio/**`, logos e fontes em `public/`. O resto foi descartado.

## Antes de escrever qualquer coisa
1. Leia `/opt/data/harness/skills/impeccable/SKILL.md` e
   `/opt/data/harness/skills/apple-design/SKILL.md` e aplique.
2. Leia `/opt/data/harness/site.md` (design system) e `como-o-felipe-trabalha.md`
   (seção "Quando for fazer um site").

## Regras que não se quebram
- **Paleta fechada, quatro cores:** cream `#f6f6f6`, black `#151515`, red `#bc0319`
  (+ `#8f0313` hover/pressed) e rampa de cinzas. Não invente a quinta cor.
  Vermelho só como ênfase. Tokens em CSS custom properties; nunca valor cru.
  Tema escuro troca cream/black.
- Raio 2px (nada de pílula), tipografia grande, rótulos em caixa alta com tracking.
- Sem preço, sem depoimento, sem número inventado, sem promessa de resultado.
- Texto: só o que já existe no portfólio. O que faltar fica como `TODO(copy)`
  visível em comentário e com texto neutro; o Felipe aprova a copy.
- Imagens reais do portfólio. Nada de imagem gerada por IA no portfólio.
- Contato: usar os links já presentes no código antigo do portfólio/rodapé
  (`git show backup/site-antigo-2026-12-04:components/institucional/InstFooter.tsx`);
  agenda: https://cal.com/madebyfelipe/15min
- Acessibilidade: `prefers-reduced-motion` desliga câmera e animações; navegação
  por teclado; todo item 3D tem equivalente em HTML (links reais, não só canvas).
- Sem fallback pior que a experiência: se WebGL falhar, mostrar a mesma navegação
  em HTML/CSS com a imagem estática da cena.

## Referência de experiência: lula.gg
Home = cena 3D única com menu de itens grandes ao lado (cada item leva a uma
seção). Objetos 3D empilhados formando a cena, câmera reage ao mouse. Reproduzir
**a mecânica** (hub 3D + menu + seções), não o visual nem o conteúdo: objetos,
logo e textos são nossos.

## Stack
Next.js 16 + React 19, `three` (já em package.json). Use `@react-three/fiber` e
`@react-three/drei` se ajudar (instale). Modelos `.glb` em `public/models/`,
comprimidos e leves (alvo < 1,5 MB cada; total < 8 MB). Carregar o canvas só
depois da primeira pintura.

## Branch / deploy
Trabalhar só nesta branch (`novo-site`). Não mexer em `beta`. Não fazer push.
Verifique com `npm run build` e capturas de tela em 1440x900 e 390x844.
