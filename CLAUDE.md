# Portfólio do Felipe (madebyfelipe.com.br)
Leia PRODUCT.md antes de mexer. O site antigo em React está em `src/archive/site-react` (só consulta, não entra no build).

Estética: anúncio da Sony/PlayStation da virada do século. Nada de low poly, cartoon ou caixa cinza de sistema antigo. A marca é "Felipe"; "Made by Felipe" é só o domínio.

Estrutura (`src/novo`, JavaScript puro e WebGL2): `main.js` escolhe a página pelo endereço; `base.js` tem textos PT/EN, faixa com o nome em pé, menu (fixo, some ao descer e volta ao subir; no celular é o botão Menu) e fechamento; `scene.js` é a pintura com o CD; `encarte.js` diz a foto, o tratamento, o desenho e as cores de cada capa (e faz o selo e o código de barras); `capa.js` imprime a foto (retícula, pixel, xerox, fita, dobras) com os aparelhos translúcidos na frente; `props.js` os objetos de vidro; `draw.js` as telas que se desenham (`caixas.json`); `projetos.js` as caixas dos produtos; `prateleira.js` monitores e caixas de CD; `som.js` a música de fundo (`public/assets/som/jungle.mp3`, original, sintetizada para o site; começa desligada); `abertura.js` o CD entrando no aparelho (uma vez por visita, sempre dá para pular, repete pelo rodapé); `seletor.js` a lista de projetos da home, por tipo, com prévia; `estrutura.css` o visual do menu, dos botões, da lista, do Sobre e da abertura; `home.js`, `sobre.js` (/about: ficha, o que eu uso, trajetória), `acervo.js` (/design), `projeto.js` (/design/slug), `paginas.js` (trajetória, código, contato, 404). Produtos em `work.js`, cores em `cores.js`, clientes em `src/design.json` e `src/design.pt.json`.

Michelangelo só na abertura da home e nas mãos do fechamento. O resto usa as fotos `public/assets/novo/f-*.webp`: gente em situação estranha, flash duro, uma ideia por projeto. Nunca usar marca, símbolo ou personagem da Sony.

Linguagem: cada página é uma caixa de jogo (faixa com o nome em pé, ou deitada em cima, imagem, papel com o texto). Só Neue Haas Grotesk.

Usabilidade: a abertura da home diz quem é, o que faz e tem uma ação principal e uma secundária, sem carrossel. Área de toque de 44 px ou mais. A lista de projetos mostra nome e tipo, funciona com setas e Enter, e a cor de cada linha é a do projeto. O visual escuro de "sistema de console" foi testado e descartado pelo Felipe; não trazer de volta.

Movimento: tudo reage no meio do caminho; nada espera a animação acabar; o que está fora da tela para; `prefers-reduced-motion` mostra tudo parado.

Regras: sem dado inventado; faltou = TODO oculto na tela. Prévia em porta 3400+, em segundo plano; parar só o PID próprio; nunca pkill/killall/pgrep por nome. Validar em 1440x900, 390x844 e 390x664 (celular com as barras do navegador) com capturas antes de dizer que terminou.
