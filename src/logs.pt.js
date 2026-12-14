export const experienceEntries = [
  ['Web Designer / Designer Digital, V4 Company (Remoto)', 'Jun 2026 – Atual', 'Sites institucionais e landing pages de alta conversão para várias contas de clientes, com formulários personalizados, integrações e automações de marketing.'],
  ['Diretor de Operações Criativas, Know How Experience (Contrato)', 'Fev 2026 – Jun 2026', 'Liderei a produção criativa e de conteúdo de um evento de grande porte, passando por design, audiovisual, redação e materiais de patrocínio.'],
  ['Designer de Performance e Motion, Contu Comunicação (Remoto)', 'Dez 2025 – Jun 2026', 'Criativos em vídeo e motion graphics para mídia paga e campanhas de crescimento.'],
  ['Diretor de Arte / Designer Digital Freelancer, Autônomo (Remoto)', '2019 – Atual', 'Identidades visuais, key visuals, campanhas, sites e landing pages feitos com WordPress e Elementor para clientes diretos.'],
  ['Diretor de Arte, iVoei (Remoto)', 'Ago 2024 – Dez 2025', 'Criei a identidade visual e o manual de marca da empresa, além de campanhas e vídeos de treinamento corporativo.'],
  ['Diretor de Arte, NucleoTCM', 'Fev 2024 – Ago 2024', 'Campanhas de publicidade digital e key visuals desdobrados em diferentes canais.'],
  ['Designer Gráfico e Motion Designer, Agência 2IN1', 'Jul 2023 – Fev 2024', 'Criativos estáticos e animados, tipografia cinética e edição de vídeo para Instagram, LinkedIn e TikTok.'],
  ['Técnico em Informática para Internet, ETEC Fernando Prestes', '2018 – 2020'],
  ['Bacharelado em Marketing, Anhanguera', '2024, incompleto'],
].map(([head, meta, ...text]) => ({ head, meta, text }))

export const skillLabels = {
  'ML & AI': 'ML e IA',
  Coding: 'Programação',
  'Art Direction & Branding': 'Direção de arte e branding',
  'Brand identities': 'Identidades visuais',
  'Brand guidelines': 'Manuais de marca',
  Campaigns: 'Campanhas',
  'Web Design & Digital Solutions': 'Web design e soluções digitais',
  'Forms & integrations': 'Formulários e integrações',
  Automations: 'Automações',
  Growth: 'Crescimento',
  'SEO and AEO': 'SEO e AEO',
  'Audiovisual & Motion': 'Audiovisual e motion',
  Tools: 'Ferramentas',
  Languages: 'Idiomas',
  'English (fluent, C2)': 'Inglês (fluente, C2)',
  'Portuguese (native)': 'Português (nativo)',
}

export const codingText = {
  Harness: [
    'Uma estrutura de agentes para vendas e manutenção de sites. Um só ponto de entrada, com prioridade pra voz.',
    'É só abrir o chat ou mandar um áudio. Uma triagem que fica sempre ativa escolhe o agente, o modelo e o fluxo de trabalho, e roda tudo. A prospecção e as campanhas rodam no OpenBot, com o Claude sem interface numa VPS. Depois que a campanha é aprovada, a rotina faz o envio e retorna com o resultado.',
    'O áudio é transcrito na própria VPS com Whisper small (transformers.js + ONNX Runtime), sem um provedor extra. O modelo carrega no primeiro áudio e sai da memória após dez minutos de inatividade, porque a VPS tem pouca memória livre.',
  ],
  'Health Score': [
    'Painel de saúde de clientes com ROI, CTR, relacionamento e transcrições de reuniões via Google.',
    'Um painel pra acompanhar a saúde da carteira de clientes de uma unidade de agência. Cada conta recebe uma pontuação com base em desempenho e relacionamento. Uma rotina diária recalcula o número e guarda o histórico, pra dar pra perceber quem está se afastando antes da renovação.',
    'O cálculo da pontuação é coberto por 20 testes que rodam sem banco de dados.',
  ],
  'black berry': [
    'Aprovação de conteúdo em tempo real para agências de social media.',
    'Um SaaS pra pequenas agências de social media, com três áreas: aprovação de conteúdo, que é o diferencial, gestão de tarefas e CRM de pós-venda com acompanhamento da saúde da carteira.',
    'Eventos de aprovação, presença e mensagens passam pelo Ably em tempo real. O servidor emite os tokens canal por canal, sem usar curingas.',
  ],
  'black berry Inbox': [
    'Comunicação de equipe com chamadas, vídeo e compartilhamento de tela.',
    'Conversas individuais e em grupo com chamadas no LiveKit, incluindo áudio, câmera e compartilhamento de tela via TURN. O chat mostra em tempo real quem está na chamada. As chamadas recebidas tocam até alguém atender e todas ficam no histórico.',
    'Sem um provedor de mídia, os controles continuam visíveis, mas ficam desativados com uma explicação. A sala, o cronômetro e o histórico continuam funcionando.',
  ],
  "Designer's Belt": [
    'Um canivete para designers no Windows: dez ferramentas pequenas a um atalho de distância.',
    'App nativo para Windows, em desenvolvimento, que resolve os pequenos atritos do dia de um designer. Um ícone na bandeja e alguns atalhos abrem ferramentas flutuantes: descobrir a fonte de qualquer trecho da tela, capturar uma cor em qualquer lugar em HEX, RGB, HSL ou OKLCH, ver a prévia de um arquivo com Espaço, buscar seus assets com Ctrl+Espaço, converter imagens em lote, conferir a cobertura de glifos de uma fonte e corrigir o alinhamento óptico de um conjunto de ícones SVG.',
    'Tudo fica no Bunker, um índice local de arquivos, fontes, cores, logos e brand kits que funciona offline e foi pensado para arrastar direto para o Photoshop, o Illustrator e o Figma. Uma camada de nuvem opcional traz um CDN de assets e o FixedLink, um endereço fixo cujo arquivo você troca sem quebrar o link. A regra é velocidade: o processo principal roda sem timers e mediu cerca de 30 MB de memória em repouso.',
  ],
}
