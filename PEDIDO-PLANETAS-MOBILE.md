# Pedido do Felipe (09/12) para a sessão dos planetas: MOBILE (substitui a versão anterior deste arquivo)
A home B (planetas) é a HOME PADRÃO e está no ar. No CELULAR (largura até ~820px, retrato), os planetas estão pequenos demais e girando em órbita, com rótulos soltos nas laterais (print do Felipe: planetas minúsculos espalhados pela tela).
O que ele quer no celular:
- Os mundinhos EMPILHADOS NO EIXO VERTICAL, um em cima do outro, em coluna única centralizada, sem órbita e SEM girar (nada de translação em volta do centro; só um leve balanço/rotação interna do próprio planeta ASCII se couber, e nenhum movimento com reduced-motion).
- GRANDES: cada planeta ASCII ocupa boa parte da largura (ex.: 40 a 55% da largura da tela, uns 120-180px), com o nome da seção grande e legível ao lado ou embaixo (fonte do site, 16px+), alvo de toque de 56px+ de altura.
- Ordem: Experience, Coding, Design, Albums, Games & Culture, Energy Drinks, Favorites (mais About e Contact no rodapé, como no resto do site). A esfera central vira o primeiro item (topo, maior, como "capa" do sistema) ou fica como fundo atrás da coluna; escolha o que ficar melhor.
- A coluna rola na vertical (sem barra de rolagem visível), com espaçamento confortável, e cabe em 360x640, 390x844 e 430x932 sem rótulo cortado.
- Mantém: links reais (<a>), foco/hover/toque destacam o planeta na cor do tema (vermelho no claro, verde no escuro), EN/PT, tema claro/escuro, aviso de reduced-motion. Desktop NÃO muda (continua com órbitas).
Depois de ajustar: rode scripts/check-planets.mjs e scripts/ui-audit.py, salve capturas mobile em shots\planetas\ e anote no PROGRESSO.md. Não mexa em Pages.jsx/styles.css fora do bloco "home B" (outro agente está em Design/Energy Drinks).
