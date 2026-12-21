# Portfólio do Felipe (madebyfelipe.com.br)
Leia PRODUCT.md antes de mexer. O site nasceu como clone de altayacar.com (BRIEF.md) e desde 12/2026 tem estrutura própria.

Estrutura: `src/Landing.jsx` (home em rolagem) + `src/Hero.jsx` (nome em ASCII, WebGL2) + `src/ascii-gl.js` (motor) + `src/ascii-image.jsx`; seções internas em `src/Sections.jsx`; cases em `src/ProjectPage.jsx`. Projetos em `src/design.json` e `src/design.pt.json`, imagens em `public/assets/design`.

Linguagem: rótulo em caixa normal, `.display` para título, `.btn` para ação, fio `--line` entre itens. Papel (`--paper`) segue o tema; Contact é a tela vermelha do fechamento da home.

Regras: sem dado inventado; faltou = TODO oculto na tela. Prévia em porta 3400+, em segundo plano; parar só o PID próprio; nunca pkill/killall/pgrep por nome. Validar em 1440x900 e 390x844 com capturas antes de dizer que terminou. `node scripts/check-planets.mjs` depois de mexer nos planetas.
