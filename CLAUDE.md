# Portfólio do Felipe (madebyfelipe.com.br)
Leia PRODUCT.md antes de mexer. O site nasceu como clone de altayacar.com (BRIEF.md) e desde 12/2026 tem estrutura própria.

Estrutura: `src/Landing.jsx` (home em rolagem) + `src/Hero.jsx` (mãos da Criação de Adão em ASCII, motor em `src/intro-hands.js`) + `src/Flight.jsx` (voo em WebGL pelas capas, logo depois das mãos) + `src/ascii-solid.js` (modelos 3D em ASCII, um programa por modelo) + `src/ascii-gl.js` (motor das capas) + `src/ascii-image.jsx`; seções internas em `src/Sections.jsx`; cases em `src/ProjectPage.jsx`. No celular (`.home--compact`) cada seção é uma página que rola inteira, com Voltar no cabeçalho, e Design vira lista (`src/DesignList.jsx`). Albums e Energy Drinks estão arquivadas em `src/archive/media.js`; a rádio (página, player e cliente) também está em `src/archive`. Projetos em `src/design.json` e `src/design.pt.json`, imagens em `public/assets/design`.

Linguagem: rótulo em caixa normal, `.display` para título, `.btn` para ação, fio `--line` entre itens. Papel (`--paper`) segue o tema; Contact é a tela vermelha do fechamento da home.

Movimento: `src/motion.css`, `src/Rise.jsx` (título que rola letra a letra), `src/Wipe.jsx` (troca de página). Tudo que abre e fecha usa transição, nunca keyframe, para inverter no meio; nada espera a animação acabar; `prefers-reduced-motion` tira voo e rolagens.

Regras: sem dado inventado; faltou = TODO oculto na tela. Prévia em porta 3400+, em segundo plano; parar só o PID próprio; nunca pkill/killall/pgrep por nome. Validar em 1440x900, 390x844 e 390x664 (celular com as barras do navegador) com capturas antes de dizer que terminou. `node scripts/check-planets.mjs` depois de mexer nos planetas.
