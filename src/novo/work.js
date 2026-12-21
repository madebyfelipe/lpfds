// Produtos do Felipe com telas capturadas dos próprios apps, rodando com dados de demonstração.
// Cada `shots` é [arquivo, legenda]; `cel` é tela de celular.
const S = (pt, en) => ({ pt, en })
export const WORK = [
  {
    id: 'black-berry', name: 'Black Berry', capa: 'bb', kind: S('Produto SaaS', 'SaaS product'),
    line: S('O cliente aprova o mês inteiro de posts pelo celular, arrastando.', 'Clients approve a whole month of posts from their phone, by swiping.'),
    text: S('Um SaaS para agências pequenas de social media. O cliente abre um link, sem senha, e aprova ou pede ajuste peça por peça. A decisão chega em tempo real para a equipe, que cuida de tarefas, fluxo e carteira no mesmo lugar. Desenhei o produto e escrevi o código.', 'A SaaS for small social media agencies. The client opens a link, no password, and approves or asks for changes piece by piece. The decision reaches the team in real time, and tasks, workflow and accounts live in the same place. I designed the product and wrote the code.'),
    cel: ['bb-cel', S('Aprovação do cliente: direita aprova, esquerda pede ajuste', 'Client approval: right approves, left asks for changes')],
    shots: [['bb-ficha', S('Ficha do cliente com contrato, serviços e saúde da conta', 'Client page with contract, services and account health')], ['bb-fluxos', S('Fluxo de produção: quem faz, em quanto tempo e para onde vai', 'Production flow: who does it, how long it takes, where it goes next')], ['bb-lote', S('Lote do mês com o status de cada peça', 'Monthly batch with the status of each piece')]],
    stack: 'Next.js, React, TypeScript, Postgres, Ably', link: 'https://github.com/madebyfelipe/blackberry-dashboard',
  },
  {
    id: 'sdr-de-ia', name: 'SDR de IA', en: 'AI SDR', kase: 'sdr-de-ia', capa: 'oli', kind: S('Oliveira & Co', 'Oliveira & Co'),
    line: S('Nenhum lead espera cinco minutos.', 'No lead waits five minutes.'),
    text: S('O produto da Oliveira & Co que responde todo lead em segundos, qualifica a conversa e entrega o contato pronto para o CRM. A página precisava vender um software que o visitante ainda não conhece, então ela mostra o produto funcionando antes de falar de plano.', 'Oliveira & Co’s product answers every lead within seconds, qualifies the conversation and hands the contact over ready for the CRM. The page had to sell software visitors have never seen, so it shows the product working before talking about plans.'),
    chat: S('A conversa que a própria página demonstra', 'The conversation the page itself demonstrates'),
    shots: [['oli-conversa', S('A conversa vira ficha no CRM', 'The conversation becomes a CRM record')], ['oli-agenda', S('Qualificação, agenda e retomada', 'Qualification, booking and follow-up')], ['oli-compara', S('Comparativo com o atendimento humano', 'Comparison with a human rep')]],
    stack: S('Landing page, direção de arte, copy de oferta', 'Landing page, art direction, offer copy'), link: 'https://ai.v4oliveira.com.br',
  },
  {
    id: 'health-score', name: 'Health Score', capa: 'hs', kind: S('Dashboard da V4 Oliveira', 'Dashboard for V4 Oliveira'),
    line: S('Mostra quem está se afastando antes da renovação.', 'Shows who is drifting away before the renewal.'),
    text: S('Um painel para acompanhar a saúde da carteira de uma unidade de agência. Cada conta recebe uma nota de 0 a 100 com base em desempenho e relacionamento. Uma rotina diária recalcula o número e guarda o histórico, e o cálculo é coberto por 20 testes.', 'A dashboard for the health of an agency unit’s client portfolio. Each account gets a 0 to 100 score from performance and relationship. A daily job recomputes it and keeps the history, and the calculation is covered by 20 tests.'),
    cel: ['hs-cel', S('A ficha da conta no celular', 'The account page on mobile')],
    shots: [['hs-cliente', S('A nota da conta e onde ela se perde', 'The account score and where it drops')], ['hs-carteira', S('A carteira ordenada por risco', 'The portfolio sorted by risk')], ['hs-modelo', S('O modelo aberto: peso de cada dimensão', 'The open model: the weight of each dimension')]],
    stack: 'Next.js, TypeScript, Postgres',
  },
  {
    id: 'sonar', name: 'Sonar', capa: 'sonar', kind: S('Landing page', 'Landing page'),
    line: S('A demonstração do produto roda dentro da própria página.', 'The product demo runs inside the page itself.'),
    text: S('Landing page para um agente de IA que conversa com o visitante e qualifica o lead. O campo de conversa acompanha a rolagem inteira, então dá para testar o produto em qualquer ponto da leitura. Depois vêm a história do funil, os planos e a comparação com formulário, chatbot e link de agenda.', 'Landing page for an AI agent that talks to visitors and qualifies leads. The chat field follows the whole scroll, so the product can be tried at any point of the read. Then come the funnel story, the plans and a comparison with forms, chatbots and booking links.'),
    cel: ['sonar-cel', S('A mesma demonstração no celular', 'The same demo on mobile')],
    shots: [['sonar-topo', S('Abertura com conversa e diagnóstico ao vivo', 'Opening with a live chat and diagnosis')], ['sonar-funil', S('Relógio interativo: o que acontece enquanto a equipe dorme', 'Interactive clock: what happens while the team sleeps')], ['sonar-compara', S('Comparação direta para quem já tem outra solução', 'Side-by-side comparison for people who already have a solution')]],
    stack: 'HTML, CSS, JavaScript', link: 'https://github.com/madebyfelipe/sonarLP',
  },
  {
    id: 'designers-belt', name: 'Designer’s Belt', capa: 'belt', kind: S('App para Windows e site', 'Windows app and site'),
    line: S('As ferramentas pequenas do designer a um atalho de distância.', 'The small tools designers need, one shortcut away.'),
    text: S('Um app nativo, em desenvolvimento, que descobre a fonte de qualquer trecho da tela, captura cor, converte imagem e guarda a biblioteca de cada cliente. O site explica tudo com a interface em movimento, e o gato da marca acompanha o cursor.', 'A native app, in development, that finds the font in any region of the screen, picks colors, converts images and keeps a library per client. The site explains it with the interface in motion, and the brand’s cat follows the cursor.'),
    cel: ['belt-cel', S('Site no celular', 'Site on mobile')],
    shots: [['belt-app', S('Do acervo direto para a tela de trabalho', 'From the library straight to the canvas')], ['belt-topo', S('Abertura do site', 'Site opening')], ['belt-bunker', S('Uma biblioteca de cor, fonte e imagem por cliente', 'One library of colors, fonts and images per client')]],
    stack: 'C#, .NET, WinUI 3, Cloudflare Workers', link: 'https://designerbelt-site.vercel.app/',
  },
]
