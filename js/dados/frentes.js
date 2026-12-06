// As 6 Frentes de Batalha. Cada frente define grupos de requisitos (o que o problema exige),
// armadilhas (o que piora o sistema) e textos do Mestre. Nada disso é mostrado antes do deploy.
//
// Estrutura de uma frente:
//   pos         posição do marcador no mapa, em % [x, y] da imagem assets/tabuleiro.jpg
//   cenario / fala / metricas   briefing mostrado no mapa e no console
//   grupos      requisitos: se nenhuma carta de `cartas` for escalada, a estabilidade perde `peso`
//               (ok = log quando coberto, falha = explicação do Mestre quando descoberto)
//   armadilhas  cada carta listada em `cartas` tira `dano`; com `seNao`, só vale se nenhuma
//               daquelas cartas estiver em campo. {carta} no texto vira o nome da carta.
//   limiar      estabilidade mínima própria (senão vale LIMIAR_PADRAO)
//   aprende / importa           Mapa de Aprendizado exibido ao vencer
//
// Ao mudar pesos, danos ou limiares, rode ferramentas/verificar-balanceamento.mjs.

export const LIMIAR_PADRAO = 40

export const frentes = [
  {
    id: 1, codigo: 'F01', nome: 'O MVP nas Primeiras 48 Horas', sub: 'Validação e Caos de Escopo',
    pos: [10.8, 45.6], cor: 'var(--neon-cyan)', icone: '◇',
    cenario: 'Uma startup precisa lançar a primeira versão funcional de um produto até segunda-feira para validar a ideia com investidores. O cliente muda de ideia a cada hora e ainda não há arquitetura definida.',
    fala: 'O relógio corre. Os stakeholders pedem funcionalidades contraditórias e vocês ainda não têm uma única tela no ar. Quem você escala para tirar o produto do papel sem travar o time?',
    metricas: ['prazo: 48h00m', 'usuários: 0', 'escopo: instável', 'arquitetura: indefinida'],
    grupos: [
      { id: 'processo', nome: 'Prioridades e dor real', cartas: ['scrum', 'ux'], peso: 35,
        ok: 'backlog priorizado; entrevistas com 5 usuários confirmaram a dor principal',
        falha: 'Sem Scrum nem UX / Requisitos, o time codou o que cada stakeholder gritou mais alto. Metade das telas resolve problemas que ninguém tem, e a demo mostra funcionalidades contraditórias.' },
      { id: 'interface', nome: 'Interface rápida', cartas: ['javascript', 'react', 'vue', 'svelte', 'flutter'], peso: 30,
        ok: 'tela de cadastro e fluxo principal publicados em 6h',
        falha: 'Ninguém da formação constrói interface com velocidade. Os investidores abriram o link e viram uma página em branco com um JSON cru.' },
      { id: 'backend', nome: 'Backend ágil', cartas: ['python', 'ruby', 'nodejs'], peso: 35,
        ok: 'API de cadastro e pagamentos fake respondendo em 120ms',
        falha: 'Não havia uma linguagem de backend produtiva no time. O botão "Criar conta" não salva nada: não existe servidor para recebê-lo.' },
    ],
    armadilhas: [
      { cartas: ['assembly', 'c', 'zig', 'cobol'], dano: 35, titulo: 'Paralisia de Baixo Nível',
        texto: '{carta} gastou as 48 horas gerenciando ponteiros, buffers e o compilador. Ferramentas de baixo nível dão controle total, mas cobram tempo que um MVP não tem: nem o botão de login ficou pronto.' },
      { cartas: ['angular', 'kubernetes'], dano: 25, titulo: 'Over-Engineering',
        texto: '{carta} montou uma estrutura corporativa completa para zero usuários. Módulos, orquestração e padrões rígidos fazem sentido em escala, não antes de saber se alguém quer o produto.' },
    ],
    aprende: 'Que velocidade de entrega, clareza de requisitos e organização de prioridades valem mais do que arquitetura sofisticada no início de um produto. Escalar ferramentas de baixo nível ou infraestruturas pesadas cedo demais consome todo o tempo antes que exista qualquer tela funcional.',
    importa: 'A maioria dos produtos digitais fracassa não por falta de capacidade técnica, mas por construir perfeitamente algo que ninguém precisa ou por estourar o orçamento antes de validar a ideia com usuários reais.',
  },
  {
    id: 2, codigo: 'F02', nome: 'A Black Friday e o Colapso de Concorrência', sub: 'Tráfego Extremo',
    pos: [27.5, 52.9], cor: 'var(--neon-amber)', icone: '⛁',
    cenario: 'O produto viralizou. Às 00h00, 800 mil usuários acessam o checkout simultaneamente. As requisições empilham, a latência explode e os servidores começam a cair em efeito dominó.',
    fala: 'O radar está vermelho. Milhares de conexões simultâneas estão estrangulando a fila de pedidos e os servidores estão reiniciando por falta de memória. Qual equipe segura essa enxurrada?',
    metricas: ['conexões: 800.000', 'p99: 9.400ms', 'fila: 212k pedidos', 'OOM kills: 37'],
    grupos: [
      { id: 'concorrencia', nome: 'Concorrência e I/O assíncrono', cartas: ['go', 'elixir', 'nodejs'], peso: 40,
        ok: 'workers concorrentes drenando a fila: 18k req/s sem bloquear',
        falha: 'Nenhuma carta lida bem com milhares de conexões simultâneas. Cada requisição espera a anterior terminar, a fila cresce mais rápido do que é consumida e os timeouts viram cascata.' },
      { id: 'escala', nome: 'Escalonamento elástico', cartas: ['kubernetes', 'aws'], peso: 35,
        ok: 'autoscaling subiu de 4 para 60 réplicas em 3 minutos',
        falha: 'Sem orquestração nem nuvem elástica, o número de servidores ficou fixo. Quando um cai por falta de memória, a carga dele vai para os outros, que caem em seguida: efeito dominó.' },
      { id: 'api', nome: 'Contrato de API eficiente', cartas: ['api', 'graphql'], peso: 25,
        ok: 'endpoints de checkout enxutos, com cache e paginação',
        falha: 'O frontend faz dezenas de chamadas desorganizadas por página. Sem um contrato de API claro, cada clique multiplica o tráfego interno.' },
    ],
    armadilhas: [
      { cartas: ['python', 'ruby'], dano: 25, seNao: ['go', 'elixir', 'nodejs'], titulo: 'Gargalo Síncrono',
        texto: '{carta} sozinho em modo síncrono esbarrou no limite de execução paralela (o GIL, no caso do Python). As threads disputam um único núcleo e o throughput despenca justo no pico.' },
      { cartas: ['html', 'css'], dano: 20, titulo: 'Vitrine Linda, Servidor Morto',
        texto: '{carta} deixou a vitrine impecável, mas o problema é no servidor. Marcação e estilo não processam nem um pedido a mais por segundo.' },
      { cartas: ['sql'], dano: 20, seNao: ['kubernetes', 'aws'], titulo: 'Escritas Travadas',
        texto: 'SQL sem escalabilidade de infraestrutura nem cache travou nas escritas simultâneas: milhares de transações disputando os mesmos locks de linha do estoque.' },
    ],
    aprende: 'Que uma interface bonita não sustenta milhares de acessos simultâneos. A diferença entre código síncrono bloqueante e arquiteturas concorrentes/assíncronas, além da necessidade de APIs bem definidas e escalonamento elástico em nuvem.',
    importa: 'Em picos reais de demanda (e-commerce, venda de ingressos, serviços públicos), cada minuto de servidor fora do ar significa perda financeira direta, abandono de clientes e danos severos à reputação da empresa.',
  },
  {
    id: 3, codigo: 'F03', nome: 'O Núcleo Bancário e a Compensação Financeira', sub: 'Integridade Absoluta',
    pos: [36.8, 27.8], cor: 'var(--neon-cyan)', icone: '⌂',
    cenario: 'A empresa agora opera pagamentos e transferências interbancárias. Bilhões de centavos trafegam diariamente; um único erro de arredondamento ou transação duplicada gera prejuízo milionário e processo regulatório.',
    fala: 'Aqui não existe "depois a gente corrige". Cada centavo precisa bater, cada transação deve ser atômica e auditável. Quem assume o cofre central?',
    metricas: ['volume: R$ 4,2 bi/dia', 'tolerância a erro: 0,00', 'auditoria: Banco Central', 'transações: 9,1M/dia'],
    grupos: [
      { id: 'robustez', nome: 'Robustez transacional', cartas: ['java', 'cobol'], peso: 30,
        ok: 'lote de compensação processado com precisão decimal, sem perda',
        falha: 'Nenhuma plataforma madura de processamento financeiro no time. O lote noturno de compensação rodou com tipos improvisados e parou no meio, deixando metade das transferências em limbo.' },
      { id: 'acid', nome: 'Integridade ACID', cartas: ['sql'], peso: 30,
        ok: 'BEGIN … COMMIT: débito e crédito atômicos em todas as transferências',
        falha: 'Sem SQL, débito e crédito foram gravados separadamente. Uma queda no meio deixou dinheiro saindo de uma conta sem chegar na outra: sem atomicidade, o livro-razão não fecha.' },
      { id: 'tipagem', nome: 'Tipagem rigorosa', cartas: ['typescript', 'haskell'], peso: 25,
        ok: 'compilador barrou 14 conversões perigosas antes do deploy',
        falha: 'Sem tipagem estrita, um valor em texto "100.5" foi somado a um número em centavos. O erro passou silencioso até aparecer no extrato do cliente.' },
      { id: 'modelagem', nome: 'Modelagem das regras', cartas: ['uml'], peso: 15,
        ok: 'diagramas de estados alinharam estorno, chargeback e liquidação',
        falha: 'Ninguém modelou as regras antes de codar. Estorno e chargeback foram implementados com entendimentos diferentes por dois times.' },
    ],
    armadilhas: [
      { cartas: ['javascript'], dano: 30, titulo: 'Imprecisão de Ponto Flutuante',
        texto: 'JavaScript puro calcula com ponto flutuante binário: 0.1 + 0.2 = 0.30000000000000004. Em bilhões de operações, esses resíduos viram milhares de reais sem dono, e sem tipagem em tempo de execução ninguém percebe.' },
      { cartas: ['mongo'], dano: 30, titulo: 'Saldos Inconsistentes',
        texto: 'Mongo guardou o livro-razão como documentos flexíveis, sem modelagem relacional estrita. Saldos e lançamentos divergiram, e cruzar contas, clientes e transações virou um quebra-cabeça.' },
      { cartas: ['unity', 'svelte'], dano: 25, titulo: 'Cofre Desprotegido',
        texto: '{carta} é ferramenta de interface e renderização. Ocupou um posto do núcleo financeiro sem nenhuma garantia transacional: o cofre ficou desguarnecido.' },
    ],
    aprende: 'Que flexibilidade excessiva vira risco quando se lida com dinheiro e regras críticas. O valor da tipagem estrita, das transações atômicas (ACID), da modelagem prévia e de linguagens maduras que impedem inconsistências silenciosas.',
    importa: 'Sistemas financeiros, fiscais e contábeis não admitem "aproximações" ou perda de registros; uma falha de concorrência ou arredondamento gera prejuízos milionários e sanções regulatórias graves.',
  },
  {
    id: 4, codigo: 'F04', nome: 'O Dispositivo Médico e o Simulador Cirúrgico', sub: 'Hardware & Latência Zero',
    pos: [59.5, 21.8], cor: 'var(--neon-cyan)', icone: '✚',
    cenario: 'Uma nova divisão cria um monitor cardíaco embarcado com apenas 128 KB de RAM e um simulador 3D de treino cirúrgico em tempo real. Qualquer pausa de milissegundos coloca vidas em risco.',
    fala: 'O hardware é minúsculo e o tempo de resposta precisa ser determinístico. Se o sistema parar por 50 milissegundos para limpar memória, o alarme falha. Escolha com precisão cirúrgica.',
    metricas: ['RAM: 128 KB', 'latência máx.: 1ms', 'rede: offline', 'render 3D: 90 fps'],
    grupos: [
      { id: 'silicio', nome: 'Controle direto do silício', cartas: ['c', 'zig', 'assembly'], peso: 50,
        ok: 'firmware de 41 KB, memória alocada estaticamente, resposta em 0,3ms',
        falha: 'Ninguém no time programa perto do hardware. O firmware não coube nos 128 KB e o tempo de resposta do alarme ficou imprevisível.' },
      { id: 'scripts', nome: 'Scripts ultraleves embutidos', cartas: ['lua'], peso: 20,
        ok: 'roteiros de calibração em Lua embutidos sem recompilar o firmware',
        falha: 'Sem uma linguagem de script embutível, cada ajuste de calibração exige recompilar e regravar o firmware inteiro.' },
      { id: 'motor3d', nome: 'Motor 3D do simulador', cartas: ['unity'], peso: 30,
        ok: 'simulador cirúrgico estável a 90 fps com física de tecidos',
        falha: 'O simulador de treino ficou sem motor gráfico. Os residentes treinam olhando planilhas em vez de anatomia em 3D.' },
    ],
    armadilhas: [
      { cartas: ['java', 'python', 'nodejs', 'elixir'], dano: 35, titulo: 'Colapso de Memória / GC Pause',
        texto: '{carta} depende de uma máquina virtual ou runtime com garbage collector. Ou o runtime não coube no chip, ou o coletor congelou a execução por dezenas de milissegundos no exato momento em que o alarme deveria disparar.' },
      { cartas: ['aws', 'docker', 'kubernetes', 'terraform'], dano: 25, titulo: 'Sem Nuvem no Silício',
        texto: '{carta} pressupõe servidores e rede. O monitor cardíaco opera offline, direto no silício: não há onde rodar containers nem nuvem para chamar.' },
    ],
    aprende: 'Que toda abstração cobra um preço em memória e processamento. Quando o hardware é restrito e a resposta precisa ocorrer em milissegundos exatos, é indispensável programar próximo ao silício, gerenciar memória manualmente e evitar pausas imprevisíveis de execução.',
    importa: 'Equipamentos hospitalares, sistemas automotivos, aviação e sensores industriais operam no mundo físico, onde um atraso de frações de segundo pode comprometer a segurança humana.',
  },
  {
    id: 5, codigo: 'F05', nome: 'O Ataque Zero-Day na Madrugada', sub: 'Incidente Crítico e Vazamento',
    pos: [76.6, 39.7], cor: 'var(--neon-orange)', icone: '⚠',
    cenario: 'Sábado, 03h14 da manhã. Um atacante explora uma brecha de injeção, tenta extrair dados sensíveis protegidos pela LGPD e o servidor Linux principal está sob ataque de negação de serviço. Ninguém sabe qual atualização abriu a falha.',
    fala: 'Sirenes na sala de guerra. Dados de clientes estão na mira de invasores e o sistema está sangrando em produção. Você precisa enxergar o ataque, reverter o estrago e blindar a rede antes do amanhecer.',
    metricas: ['hora: 03:14', 'origem: desconhecida', 'dados em risco: 2,3M CPFs', 'tráfego: 40x o normal'],
    grupos: [
      { id: 'observ', nome: 'Enxergar o ataque', cartas: ['observabilidade'], peso: 25,
        ok: 'trace distribuído apontou a rota /busca?q= com payload de injeção',
        falha: 'Sem Observabilidade, o time ficou às cegas: logs espalhados, nenhum rastreio. Quarenta minutos se perderam só para descobrir por onde o atacante entrava.' },
      { id: 'git', nome: 'Achar o commit e reverter', cartas: ['git'], peso: 25,
        ok: 'git bisect achou o commit a3f9c1e; rollback publicado em 4 minutos',
        falha: 'Sem Git, ninguém sabe qual atualização abriu a brecha nem consegue voltar a uma versão segura. A falha continua em produção enquanto se procura no escuro.' },
      { id: 'defesa', nome: 'Bloquear e proteger dados', cartas: ['cybersec', 'seguranca'], peso: 30,
        ok: 'WAF bloqueou o padrão de injeção; dados sensíveis já estavam criptografados',
        falha: 'Ninguém especializado em defesa ou proteção de dados. O invasor seguiu extraindo registros, e a empresa terá de notificar a ANPD sobre um vazamento sob a LGPD.' },
      { id: 'contencao', nome: 'Contenção no servidor', cartas: ['linux', 'bash'], peso: 20,
        ok: 'iptables + script de quarentena isolaram o host comprometido',
        falha: 'Sem domínio do Linux nem do terminal, ninguém conseguiu isolar o servidor atacado: a negação de serviço continuou derrubando tudo.' },
    ],
    armadilhas: [
      { cartas: ['terraform', 'kubernetes'], dano: 25, seNao: ['cybersec', 'seguranca'], titulo: 'Vulnerabilidade Clonada',
        texto: '{carta} subiu servidores novos a partir da mesma imagem, sem corrigir a brecha. Resultado: a vulnerabilidade foi replicada em dezenas de máquinas, multiplicando a superfície de ataque.' },
      { cartas: ['swift', 'kotlin', 'r'], dano: 15, titulo: 'Fora da Sala de Guerra',
        texto: '{carta} não contém invasões de rede nem audita histórico de alterações. Ocupou um posto crítico durante o incidente sem ferramenta para agir.' },
    ],
    aprende: 'Que é impossível defender o que não se monitora e impossível reverter o que não foi versionado. A integração entre telemetria em tempo real, rastreamento de histórico de código, domínio do sistema operacional e proteção legal de dados.',
    importa: 'Falhas humanas e ataques cibernéticos são inevitáveis em qualquer operação conectada; a maturidade de um time se mede pela rapidez com que detecta a invasão, isola o servidor e protege dados sensíveis sob leis como a LGPD.',
  },
  {
    id: 6, codigo: 'F06', nome: 'O Ecossistema Inteligente e Entrega Contínua', sub: 'Chefe Final',
    pos: [51.2, 43], cor: 'var(--neon-purple)', icone: '★', chefe: true,
    cenario: 'Para vencer o mercado global, a plataforma precisa cruzar petabytes de dados com Inteligência Artificial, registrar contratos imutáveis e manter dezenas de deploys diários sem jamais quebrar o que já funciona.',
    fala: 'Todas as frentes convergem agora. Dados massivos, contratos auditáveis e entregas contínuas sem margem para regressão. Mostre que sua engenharia sobrevive ao mundo real.',
    metricas: ['dados: 3,8 PB', 'deploys/dia: 40', 'contratos: imutáveis', 'regressões toleradas: 0'],
    grupos: [
      { id: 'dados', nome: 'Análise preditiva', cartas: ['ai', 'julia', 'r', 'python'], peso: 25,
        ok: 'modelo preditivo de demanda treinado: erro médio de 3,1%',
        falha: 'Sem ferramentas científicas, os petabytes ficaram parados. Os modelos matemáticos pesados não rodam e a evolução do produto trava.' },
      { id: 'contratos', nome: 'Contratos imutáveis', cartas: ['solidity'], peso: 15,
        ok: 'contratos inteligentes registrados e auditáveis publicamente',
        falha: 'Sem Solidity, os contratos ficaram num banco editável. Parceiros desconfiam de registros que qualquer administrador pode alterar.' },
      { id: 'qualidade', nome: 'Qualidade e aprendizado', cartas: ['qa', 'codereview'], peso: 30,
        ok: '2.300 testes verdes e revisão em pares a cada merge',
        falha: 'Sem QA / Testes nem Code Review, cada atualização virou roleta-russa: uma regressão no deploy das 14h derrubou funcionalidades construídas nas fases anteriores.' },
      { id: 'entrega', nome: 'Entrega automatizada', cartas: ['cicd', 'docker', 'terraform'], peso: 30,
        ok: 'pipeline: build → testes → container → deploy canário em 9 minutos',
        falha: 'Sem automação de entrega, os 40 deploys diários são feitos à mão, com passos esquecidos e ambientes diferentes. A infraestrutura não acompanha o produto.' },
    ],
    armadilhas: [],
    limiar: 45,
    aprende: 'Que tecnologias avançadas, como Inteligência Artificial, computação científica e contratos imutáveis, só geram valor contínuo quando apoiadas por testes automatizados, esteiras de entrega e revisão colaborativa de código.',
    importa: 'Empresas modernas atualizam seus sistemas dezenas de vezes ao dia; sem automação de qualidade e cultura de aprendizado pós-incidente, cada nova funcionalidade corre o risco de derrubar tudo o que foi construído anteriormente.',
  },
]

export const frentePorId = id => frentes.find(f => f.id === id)
