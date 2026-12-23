# Portfólio do Felipe (madebyfelipe.com.br)
Endereço: desde 23/12/2026 tudo que chega em madebyfelipe.com.br vai para o site novo, madebyfelipe.agency (repositório portfoliobyfelipe), por uma regra de rota no projeto `lpfds` da Vercel. Este site continua visível em lpfds.vercel.app. Os currículos enviados trazem o .com.br: não tirar a regra nem o domínio.
Leia PRODUCT.md antes de mexer. O site antigo em React está em `src/archive/site-react` (só consulta, não entra no build).

Estética: anúncio da Sony/PlayStation da virada do século. Nada de low poly, cartoon ou caixa cinza de sistema antigo. A marca é "Felipe"; "Made by Felipe" é só o domínio.

Estrutura (`src/novo`, JavaScript puro e WebGL2): `main.js` escolhe a página pelo endereço; `base.js` tem textos PT/EN, faixa com o nome em pé, menu (some ao descer, volta ao subir; tela inteira no celular), as seis capas da abertura e fechamento; `scene.js` é a pintura com o CD; `encarte.js` diz a foto, o tratamento, o desenho e as cores de cada capa (e faz o selo e o código de barras); `capa.js` imprime a foto (retícula, pixel, xerox, fita, dobras) com os aparelhos translúcidos na frente; `props.js` os objetos de vidro; `draw.js` as telas que se desenham (`caixas.json`); `projetos.js` as caixas dos produtos; `prateleira.js` monitores e caixas de CD; `vitrine.js` as landing pages da home (um palco: nomes à esquerda, monitores em profundidade, a tinta da foto segue a página da vez; fila no celular); `telas.js` "O produto por dentro" na página do produto e o rodízio de telas que a home também usa (`telas` em `work.js`); `som.js` a música de fundo (`public/assets/som/jungle.mp3`, original, sintetizada para o site; começa desligada); `home.js`, `acervo.js` (/design), `projeto.js` (/design/slug), `paginas.js` (sobre, trajetória, código, contato, 404). `video.js` (parede de TVs na home e em /video, reels em arco, mosaico e o player; nada do YouTube carrega antes do clique) com a lista em `videos.js` e as imagens em `public/assets/video` (`<id>.webp` e `<id>-g.webp`, três quadros lado a lado). Produtos em `work.js` e, com `product: true`, também em `src/design.json` (cada um tem página em /design/<slug>); cores em `cores.js`, clientes em `src/design.json` e `src/design.pt.json`.

Michelangelo só na abertura da home e nas mãos do fechamento. O resto usa as fotos `public/assets/novo/f-*.webp`: gente em situação estranha, flash duro, uma ideia por projeto. Nunca usar marca, símbolo ou personagem da Sony.

Marca (`public/assets/marca`, kit do Felipe): selo フ cromado na faixa e no disco da pintura; F com anel no fechamento e no Sobre; フ simples no menu e no favicon; faixa vermelha フェリペ・シルバ só no Sobre. Cores: #0a0d14, #e61e3c, #cfe5fb, #f3f3f5. Botões são teclas de plástico (`.botao`, `.desk__do a`).

Menu do celular: tela inicial de console, branca, com seis canais (`public/assets/menu`, objetos de plástico translúcido) e a barra com relógio; azul #2fb9ee só ali. Nunca usar marca, ícone ou som da Nintendo.

Fundos: Marca e campanha é plástico gelo com gotas (`gotas.webp`); o tapete (`tapete.webp`) é só do Sobre e repete sem espelhar. Disco sempre com furo no centro, dos dois lados.

Celular: um aparelho por projeto, filas para o lado (`.trilho`), trajetória em lista.

Linguagem: cada página é uma caixa de jogo (faixa com o nome em pé, ou deitada em cima, imagem, papel com o texto). Só Neue Haas Grotesk.

Movimento: tudo reage no meio do caminho; nada espera a animação acabar; o que está fora da tela para; `prefers-reduced-motion` mostra tudo parado.

SEO: `src/seo.js` (títulos, pessoa, `UPDATED`: troque a data quando mudar conteúdo) e `scripts/seo-build.mjs` (HTML por rota, JSON-LD, sitemap, llms.txt, .md).

Texto: nunca dizer que o Felipe escreve código; ele desenha e constrói com IA. Frase curta, palavra comum, fato em vez de efeito. Proibido "não é X, é Y", "mais do que", trinca de adjetivos, travessão de efeito e slogan. PT e EN mudam juntos.

Regras: sem dado inventado; faltou = TODO oculto na tela. Prévia em porta 3400+, em segundo plano; parar só o PID próprio; nunca pkill/killall/pgrep por nome. Validar em 1440x900, 390x844 e 390x664 (celular com as barras do navegador) com capturas antes de dizer que terminou.
