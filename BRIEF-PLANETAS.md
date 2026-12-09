# VERSAO B DA HOME: SISTEMA PLANETARIO EM ASCII (pedido do Felipe, 09/12, mais forte que o resto do BRIEF)

Objetivo: criar uma versao B da visualizacao da home, SEM remover nem quebrar a versao atual (A).

## Home B
- Centro: uma esfera/bolinha feita de caracteres ASCII (modelo ASCII, rotacionando, sombreada com rampa de caracteres). O Felipe adorou o estilo ASCII: reaproveite o que ja existe (art.js, Stars.jsx, Scene.jsx) quando fizer sentido.
- Em volta, como sistema planetario (orbitas), um PLANETA por TOPICO, cada um tambem uma esfera ASCII (com rotulo): Experience, Coding, Design, Albums, Games, Culture, Energy Drinks, Favorites, etc. Descubra no codigo (src/data.js, App.jsx, Pages.jsx) todas as secoes que existem hoje na home e crie um planeta para cada uma, nomes iguais aos da home atual. Nao invente secao nem conteudo.
- Hoje a home mostra cada item individual (cada album, cada energetico...). Na B a home mostra so os planetas (topicos), nao os itens.
- Planetas com tamanho/velocidade/orbita diferentes, hover (destaque + rotulo), foco por teclado, clique abre a secao. Cada planeta tem <a href> real para a rota da secao.
- Acesso: rota/parametro isolado (ex.: /?home=b ou /b), para o Felipe alternar entre A e B. Padrao continua A. Se ja houver um seletor de visualizacao, acrescente a B nele.

## Ao abrir um planeta (clique em Experience, Design, etc.)
- Abre a pagina/visualizacao da secao como hoje. A FAIXA (strip) de itens na parte de baixo deve mostrar SOMENTE os itens daquela categoria (em Design, so itens de Design; em Experience, so Experience; em Albums so albuns...). Hoje a faixa mistura itens de outras secoes: corrija o filtro por `section` (campo ja existe nos itens). Isso vale para a faixa na versao B; se for seguro, vale tambem na A (diga o que fez).
- Navegar na faixa nao pode levar a item de outra categoria. Voltar leva ao sistema planetario.

## Regras
- Responsivo (1440x900, 1024, 390x844), tema claro/escuro e PT/EN ja existentes continuam funcionando. `prefers-reduced-motion` e sem WebGL: fallback estatico, mas ainda ASCII e clicavel.
- Performance e requisito: canvas/ASCII leve (DPR limitado, requestAnimationFrame pausado quando a aba esta oculta), sem aumentar muito o JS inicial; carregue a B por lazy import. Meça kB de JS antes/depois.
- Nao sobrescreva o que o Codex possa estar editando; edite pontual. Servidor de previa ja esta na porta 3400, nao suba outro.
- Sem dado inventado, sem imagem de IA. Nada de preco, depoimento ou numero inventado.
- Entrega: npm run build limpo, capturas reais 1440x900 e 390x844 da home B e de uma secao aberta (ex.: Design e Experience, mostrando a faixa filtrada) em shots\planetas\, abra as capturas e descreva o que viu. Escreva uma linha por etapa no PROGRESSO.md e um RELATORIO-PLANETAS.md com: arquivos mudados, como acessar a B, o que nao foi conferido. Nao faca push nem deploy.

## Ao final (pedido extra do Felipe)
- Confirme que o servidor da porta 3400 responde 200 e deixe-o ligado. Um script externo abrira o Chrome nele quando voce terminar; escreva no RELATORIO-PLANETAS.md a URL exata da versao B.
