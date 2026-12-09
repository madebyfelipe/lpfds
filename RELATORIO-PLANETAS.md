# Relatório: home B, sistema planetário em ASCII

## Como acessar
- Home B: `http://localhost:3400/?home=b` (funciona junto com os outros parâmetros, ex.: `?home=b&lang=pt`).
- O parâmetro é preservado ao navegar: abrir um planeta vai para `/design?home=b`, e voltar (botão, Esc ou "voltar" do navegador) leva de novo ao sistema planetário.
- Sem o parâmetro continua a home A (anel 3D), que é o padrão. Não havia seletor de visualização no site; a troca é só pelo parâmetro.

## O que foi feito
- **Home B** (`src/Planets.jsx`, carregado sob demanda): esfera ASCII no centro, girando e sombreada com rampa ` .:-=+*#%@`, com halo esparso; um planeta ASCII por seção que existe hoje na home (Experience, Coding, Design, Albums, Games & Culture, Energy Drinks, Favorites, os mesmos nomes do menu, em EN/PT). Órbitas pontilhadas em ASCII, tamanhos, raios e velocidades diferentes, profundidade (planeta atrás/na frente do centro, escala pela profundidade). A B mostra só os tópicos, não os itens.
- **Interação:** cada planeta é um `<a href="/secao">` real por cima do canvas. Hover e foco destacam o planeta e a órbita na cor do tema e deixam as órbitas a 10% da velocidade, para o alvo não fugir do cursor; clique ou Enter abre a seção; Ctrl/Cmd+clique abre em nova aba.
- **Faixa filtrada (A e B):** a faixa embaixo mostra só os itens da seção aberta (campo `section`): Design só Design (14), Albums só álbuns (8), Energy Drinks só latas. Seções sem itens de mídia (Experience, Coding) não mostram faixa; Games & Culture e Favorites seguem em coming soon. Navegar na faixa não leva a outra categoria. Na A, o voo dos cards passou a achar a miniatura pelo id (`data-id`), e os cards de outras seções saem de cena em vez de pousar.
- **Responsivo e acessível:** 1440x900, 1024x768 e 390x844 (no celular as órbitas ficam mais altas que largas e os caracteres menores, para nenhum rótulo sair da tela); tema claro (vermelho) e escuro (verde) pela variável do tema; `prefers-reduced-motion` = sistema parado, ainda ASCII e clicável; sem canvas, os links continuam posicionados e clicáveis.
- **Performance:** canvas 2D leve, DPR limitado a 1,5, `requestAnimationFrame` pausado com a aba oculta e enquanto uma seção está aberta. JS inicial (index) 341,01 -> 341,16 kB (+0,15 kB); Planets é um chunk lazy de 3,72 kB (1,99 kB gzip). Na B o Scene (552 kB) nem é baixado.

## Arquivos mudados
- `src/Planets.jsx` (novo): home B.
- `src/App.jsx`: import lazy de Planets e troca A/B por `?home=b` (duas linhas no topo e o ponto onde o Scene é montado).
- `src/Pages.jsx`: `Strip` filtra por seção, centraliza no item atual, marca `data-id`; removidos dois helpers que ficaram sem uso.
- `src/Scene.jsx`: uma linha (busca da miniatura pelo id).
- `src/styles.css`: bloco novo "home B" no fim.
- `PROGRESSO.md`, `RELATORIO-PLANETAS.md`, capturas em `shots/planetas/`.

## Capturas (abertas e conferidas)
- `d_home_b.png`, `d_home_b_hover_design.png` (1440x900, tema claro): esfera central grande no meio, sete planetas em órbitas elípticas com rótulos; no hover, Design fica vermelho com a órbita realçada.
- `d_home_b_dark_pt_reduced.png`, `d_home_b_focus_coding.png` (tema escuro, PT, movimento reduzido): rótulos em português, sistema parado; o foco por teclado em Programação mostra o anel verde e o planeta em verde.
- `d_design_b.png`, `m_design_b.png`: Design aberto com a faixa só de projetos de Design.
- `d_experience_b.png`, `m_experience_b.png`: Experience aberto, sem faixa (não há itens de mídia em Experience).
- `t_home_b.png` (1024x768) e `m_home_b.png`, `m_home_b_hover_design.png` (390x844): o sistema cabe na tela, nenhum rótulo cortado.
- `d_home_a_albums_faixa_filtrada.png`: home A intacta; em Albums a faixa só tem álbuns.

## O que não foi conferido
- Aparelho real (só emulação no Chromium/Playwright) e outros navegadores (Safari, Firefox).
- Medida de FPS/CPU em máquina fraca; o canvas é leve, mas não foi perfilado.
- Leitor de tela de verdade (os links têm o nome da seção e ficam no fluxo do teclado, mas não testei NVDA/VoiceOver).
- Navegador sem WebGL: a B não usa WebGL (é canvas 2D), então funciona; não forcei o caso de canvas 2D indisponível.
- Sem push nem deploy. Na produção, a B funciona sem nenhuma configuração extra.
