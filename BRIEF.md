# Brief: portfólio do Felipe, clone 1:1 de altayacar.com

Referência: https://altayacar.com/ (abrir no navegador, estudar cada seção, cada animação, hover, transição e a versão mobile 390x844). Clonar um a um: layout, ritmo, tipografia, animações, hovers, menu, "go back", rodapé. Desktop e mobile idênticos em comportamento à referência. Conteúdo é do Felipe.

Skills obrigatórias: ui-ux-pro-max, apple-design, impeccable, unslop-ui, design.how aplicáveis. Referência manda sobre qualquer estilo genérico.

## Mapa de seções (original -> Felipe)
- Experience: mesma estrutura do original (lista de experiências com cargo, empresa, período). Preencher com currículo/LinkedIn/GitHub do Felipe. Não inventar empresa, data ou número: o que faltar vira placeholder marcado TODO.
- ML & AI: projetos de IA do Felipe (agentes, automações, Claude/Opus, STT, pipelines). Pegar do GitHub dele.
- Coding: dashboard de saúde do cliente (ROI, CTR, relacionamento, transcrição de reunião via Google); plataforma de aprovação de conteúdo com camada de aprovação em tempo real; plataforma de comunicação com vídeo e telefonia; escolher no GitHub os repositórios mais fortes para o posicionamento.
- Front-end / Figma / paint.dev: ferramentas e entregas de interface (currículo + portfólio).
- Languages: mesmo formato do original: Português, Inglês etc.
- Research: REMOVER.
- Design: projetos do portfólio dele (usar a estrutura de galeria de pôsteres do original).
- DJ Mixes: REMOVER. Jam Sessions: REMOVER.
- Home Brewery: manter a seção, estado "coming soon".
- Games & Culture (no lugar da seção de jogos/cultura): jogos que ele faz, desenvolvimento com Claude Opus, psique etc. Pode ficar "coming soon" onde faltar material.
- Coffee -> Energy Drinks: mesma mecânica de ranking do café. Lista (todos os Monsters que ele já tomou) virá do Felipe: deixar dados em um arquivo JSON fácil de preencher, com 3 itens de exemplo marcados TODO.
- Favorites: "coming soon".
- About: mesma animação do original, com texto que o Felipe vai escrever (placeholder TODO). Embaixo, o player estilo plaquinha igual ao do original (conferir como funciona; sem áudio real se não houver faixa).

## Regras
- Copiar estrutura e comportamento, não os textos, fotos ou pôsteres do Altay. Nenhum conteúdo dele fica no ar.
- Nada de depoimento, número ou claim inventado.
- Stack: a do original se der pra descobrir (ver fontes/bundle no navegador); senão Next.js + CSS/Framer Motion.
- Prévia em porta 3400+, em segundo plano; parar só o PID que você iniciou. Nunca pkill/killall/pgrep por nome.
- Antes de dizer que terminou: capturas em 1440x900 e 390x844 de cada seção, lado a lado com a referência.
- Criar CLAUDE.md do projeto com estas regras.

## Energy Drinks
Dados em energy-drinks.json (copiado para a raiz do projeto). Lata embaixo, como nos viewers das outras mídias. Mostrar ranking e uma seção de piores. Manter os TODO visíveis só no código, nunca na tela: item com nome TODO fica oculto até o Felipe confirmar.

## Albums (no lugar de DJ Mixes)
Dados em albums.json (copiar para a raiz do projeto). Transformar a seção DJ Mixes em lista de álbuns que o Felipe vem ouvindo, mesma mecânica visual do original. Conferir ano/faixas no que o Opus souber; o que for incerto fica TODO. Sem ranking: a seção é só 'álbuns que venho ouvindo'.

## About (texto final do Felipe)
Texto em about.md, usar exatamente como está (inglês). Sem TODO nessa seção.

## Progresso visível (pedido do Felipe)
- Logo no começo, crie o projeto mínimo e suba o servidor de prévia na porta 3400, em segundo plano, com hot reload. Deixe rodando até o fim e não derrube.
- A cada seção concluída, a prévia em http://localhost:3400 já deve mostrar a mudança. Escreva uma linha em PROGRESSO.md (data/hora, o que mudou, em português) a cada etapa.
- Ao terminar, deixe o servidor no ar e informe a porta.

## CORREÇÕES do Felipe (09/12, valem mais que o resto do brief)
- Games & Culture: NÃO é uma seção de projetos de código. É uma LISTA igual à de Albums e Energy Drinks (mesma mecânica, item com imagem/nota), em estado "coming soon". Mostre o título, o "coming soon" e a estrutura da lista pronta, sem itens inventados.
- Design = o portfólio de design do Felipe, que está no repositório lpfds (madebyfelipe/lpfds). Cópia local no notebook: C:\Users\Felipe\lpfds-bk. Pegue os projetos e imagens de public\portfolio\* e os textos de lib\portfolio.ts e lib\portfolio-texto.ts. Copie as imagens que usar para public\assets\design\. Use a estrutura de galeria do original com esses projetos.
- Imagens já baixadas em public\assets\albums (capas) e public\assets\cans (latas PNG transparentes), com MANIFEST.md. Use nas listas de Albums e Energy Drinks (lata embaixo). Latas Rehab: só mostrar depois que o Felipe confirmar o sabor.
- O servidor de prévia já está rodando na porta 3400; não suba outro.

## Experience e Header (pedido do Felipe, 09/12)
- Experience: use o conteúdo de experience.md (do currículo). Mesma estrutura de lista do original. Não acrescente nada que não esteja lá. Languages e ferramentas também estão nesse arquivo.
- Header: faça uma VARIANTE do header/navegação (onde hoje aparece "design" e os outros tópicos) mais próxima do site lpfds atual (madebyfelipe.com.br; código local em C:\Users\Felipe\lpfds-bk, veja components\ e app\ do header, tipografia, cores, espaçamento). Mantenha a versão clone original e entregue a variante alternável por ?header=lpfds na URL, funcionando em desktop e mobile (menu mobile incluso). Registre no PROGRESSO.md.

## Partículas (pedido do Felipe, 09/12)
As partículas/modelos que você gerou (nuvem de partículas, formas, art.js, tela de abertura e About) devem ser renderizadas em ASCII: cada partícula vira um caractere (monoespaçado, densidade por caractere, ex.: . : - = + * # @), mantendo o mesmo movimento, rotação e interação da referência. Funciona também no mobile, com contagem menor para manter fluidez.

## Experience: voltar a seção de tools (pedido do Felipe, 09/12)
A página Experience precisa manter a seção de tools/skills que o original tem (a que você tinha feito antes, com os grupos ML & AI, Coding, Front-end/Figma/paint.dev, Languages etc.). Restaure e complemente com o currículo: Art Direction & Branding, Web Design & Digital Solutions (WordPress/Elementor, HTML5/CSS3, Figma, formulários e integrações, automações), Performance & Growth (Meta Ads, Google Ads, TikTok Ads, CTR, CVR, ROAS, CPM), Audiovisual & Motion (After Effects, Premiere Pro). Ferramentas: Photoshop, Illustrator, InDesign, After Effects, Premiere Pro, Figma, WordPress/Elementor. Languages: English (fluent, C2), Portuguese (native). A lista de cargos (experience.md) continua. Nada que não esteja no currículo, no GitHub ou no que o Felipe disse.

## Páginas individuais de cada projeto de Design (pedido do Felipe, 09/12)
Cada projeto do portfólio de design precisa de uma página própria (rota por projeto, ex.: /design/<slug>), no estilo da aba About: mesma página branca com giro de face, mesma tipografia e animação de entrada. Conteúdo vem do lpfds (C:\Users\Felipe\lpfds-bk): imagens de public\portfolio\<projeto>\ (cover, apresentação, detalhes, páginas, séries, posts) e textos de lib\portfolio.ts e lib\portfolio-texto.ts. Cada página: título, resumo, galeria das imagens do projeto, botão de voltar e navegação para o projeto anterior/seguinte. Clique no item da lista Design abre a página. Desktop e mobile. Não invente texto: use o que existir no lpfds; o que faltar fica oculto.

## ASCII nos modelos de partículas (reforço, Felipe 09/12, com print)
Os modelos de partículas das seções (o computador/monitor com tela e linhas de texto, base verde, e todos os outros: latas, discos, formas) hoje são desenhados com pontos redondos. Troque cada ponto por um caractere ASCII monoespaçado (. : - = + * # % @), escolhido por densidade/profundidade, mantendo as cores (branco, verde) e o movimento. Os pontos redondos não podem aparecer em nenhum modelo. Vale em desktop e mobile. Registre no PROGRESSO.md quando terminar.

## Experience: layout cortado e conteúdo dos grupos (Felipe 09/12, com print)
LAYOUT: no print da página Experience os grupos estão cortados na borda direita (ART DIRECTION & BRANDING, GROWTH, META/GOOGLE/TIKTOK ADS) e se sobrepõem (WORDPRESS/ELEMENTOR em cima de GROWTH, AFTER EFFECTS em cima de TOOLS). Corrija: nenhum texto pode ser cortado nem sobreposto em nenhuma largura (1440, 1024, 390). Calcule as posições pela largura real de cada bloco, com margem das bordas, e recoloque os grupos sem colisão (colisão entre blocos checada em código, não só no olho). No mobile, empilhe ou reduza.
CONTEÚDO:
- ML & AI: Claude, Gemini (o Felipe falou "JEV", confirmar), Codex, Agy (Antigravity), DeepSeek, Kimi, Whisper, Hermes, GrokBot. Remova os itens antigos desse grupo.
- Growth (o grupo "Performance & Growth"): Meta Ads, Google Ads, TikTok Ads, Microsoft Clarity, SEO e AEO, n8n. Tire CTR/CVR/ROAS/CPM daí.
- Front-end & Design: renomear para UI/UX. Dentro dele, troque HTML5/CSS3 por React e Tailwind CSS.
- Web Design & Digital Solutions: troque HTML5/CSS3 por React e Tailwind CSS também.

## Rodada final (Felipe 09/12)
1) About: botão "Download résumé" (sob o texto, junto da plaquinha, mesmo estilo). Abre um MODAL perguntando o formato: PDF ou DOCX. Arquivos em cv\Felipe_Silva_Resume.pdf e cv\Felipe_Silva_Resume.docx (copiar para public\assets\cv\). Modal acessível: foco preso, Esc fecha, clique fora fecha, funciona no mobile. Download direto com atributo download.
2) Copy longa: use copy-longa.json (em inglês, parágrafo) no viewer de Albums e de Energy Drinks no lugar das notas curtas. Itens sem texto continuam como estão. Rehab segue oculto até confirmar o sabor.
3) Header: nova referência do Felipe (print): barra escura, nome em caixa alta, fonte condensada bold à esquerda (estilo "LEANDRO PUCA"), links simples em fonte limpa regular alinhados à direita (ex.: Work, Products, Process), sem pílula, sem decoração. Aplique essa referência à variante ?header=lpfds (substitui o visual atual da variante), com os nossos links e o nome FELIPE SILVA. Mobile vira botão Menu com painel. O clone original segue sem o parâmetro.
4) ML & AI: Gemini fica oculto/removido (Agy já é o Antigravity). Se o Felipe mandar o nome do "JEV", entra. Por ora, sem TODO visível.

## Correções finais (Felipe 09/12, com prints)
5) TEXTO CORTADO no viewer de Albums e Energy Drinks: o texto da descrição passa por baixo da faixa de itens (embaixo) e fica cortado ("sabor forte; este não tem" cortado). Corrija: a área de texto deve ter altura calculada até o topo da faixa, com rolagem interna se for longo (copy longa), sem nada escondido sob a faixa, em 1440x900, 1024 e 390x844. Teste em código (altura do texto x espaço disponível) e com captura.
6) COPY ainda aparece curta e em português (ex.: "Enjoativo. A Fanta Uva..."). Troque TUDO pelo copy-longa.json (inglês, parágrafo) em todos os itens de Albums e Energy Drinks. Nenhuma nota antiga em português pode sobrar na tela. Título do item + parágrafo.
7) Modelo do Monster (lata/ícone da seção Energy Drinks na home, o modelo de partículas do print do Felipe: forma vertical em verde e branco): refaça como o LOGO DO MONSTER em ASCII, as três garras verticais (a marca "M" de garras), em verde #2ee98a com gradiente para branco embaixo, feito de caracteres ASCII por densidade, com o mesmo giro e movimento. Silhueta bem reconhecível como a marca das garras.
Depois de tudo: conferir de novo 1440x900 e 390x844 e anotar no PROGRESSO.md.

## ANIMAÇÕES QUE FALTAM (Felipe 09/12): rodada do Claude, depois das 05:30 BRT
O portfólio ainda tem poucas das animações do site original https://altayacar.com/. Estude o original com navegador de verdade (Playwright com Chrome do notebook, GPU, 1440x900 e 390x844; grave vídeo ou capture quadros em sequência) e liste TODAS as animações e microinterações: intro, transições entre seções, hover de cada item de menu, entrada e saída de cada seção, viewer e faixa de itens, anel 3D (velocidade, inércia, arrasto, snap), cursor e label que segue o mouse, partículas e estrelas reagindo ao mouse, página branca com giro de face, About, player, rolagem e easing. Compare com a nossa prévia (http://localhost:3400) e implemente o que falta ou está diferente, com os mesmos tempos e easing, em desktop e mobile, respeitando prefers-reduced-motion. Mantenha tudo em ASCII onde já estiver e o conteúdo do Felipe. Não quebre o que o Codex já ajustou (header antigo sem título espalhado, About/Contact embaixo, player minimalista, imagens 4:5, fonte Neue Haas). Registre cada animação adicionada no PROGRESSO.md e salve capturas antes/depois em shots\anim\. Não copie textos nem imagens do Altay.

### Animação prioritária (Felipe 09/12): cards da tela inicial voam até suas posições e depois voltam
No original (altayacar.com), na entrada da home os cards/objetos (aqui: as capas/mockups de álbum, as latas e os ícones das seções no anel 3D) VOAM de fora da tela (ou do centro, estude o ponto de origem exato) até as suas posições no anel, com curva, escala e rotação, em sequência escalonada. Ao sair da home (abrir uma seção) ou ao voltar, eles fazem o caminho inverso: voltam voando para fora/para o ponto de origem, e ao retornar à home voam de novo até as posições. Estude o original quadro a quadro (duração de cada card, delay do stagger, easing, trajetória, rotação, profundidade/escala, o que acontece com as estrelas e o texto durante o voo) e reproduza com os mesmos tempos. Funciona também no mobile (menos cards ou distância menor), respeita prefers-reduced-motion (sem voo, só aparece) e nunca bloqueia o clique: o card só fica clicável quando chegou. Faça isso ANTES das outras animações da lista.

## PLAYER / RÁDIO AO VIVO (Felipe 09/12): dar muito mais ênfase de que é uma RÁDIO REAL AO VIVO, e melhorar o player com algo marcante
Fato real, use só dados que a API devolve: stream https://radio.madebyfelipe.agency/stream e https://radio.madebyfelipe.agency/api/now (JSON: name, now.title, now.startedAt em ms, listeners, tracks). Atualize a cada ~10 s com try/catch (se o fetch falhar por CORS ou rede, mostre só "AO VIVO" sem inventar nada). Nunca invente número de ouvintes nem nome de faixa.
Ideias a avaliar e implementar o que ficar bonito e coerente com o site (ASCII, preto, verde/vermelho conforme o tema, Neue Haas, minimalista; o Codex fez o player minimalista, parta dele, não volte à placa PCB):
- Selo "AO VIVO / LIVE" bem visível com ponto pulsando (só pulsa quando toca), texto "RÁDIO MADE BY FELIPE · 24/7" só se a API confirmar que há faixas em loop; sem afirmar o que não dá pra verificar.
- "Tocando agora": título da faixa com marquee/digitação ASCII, tempo decorrido calculado de startedAt (sincronizado com o servidor, sem barra de progresso falsa de duração que não existe), contador de ouvintes ("N ouvindo agora").
- Visualizador de áudio real (WebAudio AnalyserNode, só quando tocando; cuidado com CORS: se o analyser não puder ler, caia para animação ASCII idle) como barras/ondas em caracteres ASCII, que respiram com o som.
- Presença na home: selo AO VIVO fixo e discreto no rodapé mesmo com o player fechado (estado de tocando visível), mini-equalizador, e tela do About/Contact mencionando a rádio em uma linha.
- Ao dar play, uma animação de "sintonizando" (estática ASCII que resolve no título), efeito de rádio. Teclas: espaço play/pause, setas volume. Media Session (título na tela de bloqueio). Persistir volume.
- Mobile 390x844: player compacto que não cobre a faixa de itens; reduced-motion respeitado; textos EN/PT; tema claro (vermelho) e escuro.
Nada de comparações do tipo "não é X, é Y" nos textos. Teste que o áudio toca e que a API é lida. Registre no PROGRESSO.md e salve capturas em shots\radio\.
