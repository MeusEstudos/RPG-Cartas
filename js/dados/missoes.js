/* --------------------------------------------------------------------------
   Missões: problemas reais de engenharia. Cada ameaça é um "turno" do chefe:
   descreve a situação, pede certos domínios (favorece) e executa uma ação
   ao fim do turno. A lição explica o que resolve aquilo no mundo real.
   -------------------------------------------------------------------------- */

export const missoes = [
  {
    id: 'interface', nome: 'A Interface que Não Responde', chefe: 'Página Congelada', simbolo: '⌛',
    resumo: 'Um e-commerce recarrega a página inteira a cada clique. A taxa de abandono do carrinho disparou.',
    contexto: 'O time de produto mediu: cada segundo extra de carregamento derruba a conversão. O site precisa reagir aos cliques sem recarregar, validar formulários e carregar rápido no 4G.',
    severidade: 72, prazo: 8, fraquezas: ['front', 'async'], recompensa: ['sql', 'observabilidade'],
    ameacas: [
      {
        id: 'clique', titulo: 'Clique sem resposta',
        situacao: 'O botão "Adicionar ao carrinho" recarrega a página inteira. Ele precisa atualizar só o contador, na hora.',
        favorece: ['front', 'async'], acao: { dano: 5, texto: 'Clientes abandonam o carrinho' },
        licao: 'Atualizar parte da página sem recarregar é manipulação do DOM com requisições assíncronas (fetch). Isso é território de JavaScript e TypeScript.',
        conceito: { titulo: 'DOM e fetch', texto: 'O DOM é a árvore de elementos da página. Com fetch, o navegador busca dados em segundo plano e o JavaScript atualiza só o trecho necessário.' },
      },
      {
        id: 'formulario', titulo: 'Formulário aceita qualquer coisa',
        situacao: 'O CEP chega como texto, o preço como "R$ 10,00" e o back-end quebra ao somar.',
        favorece: ['tipos', 'qualidade'], acao: { dano: 4, jogador: { divida: 1 }, texto: 'Dados inválidos se espalham pelo sistema' },
        licao: 'Tipagem estática e testes pegam dados no formato errado antes de chegarem à produção. Validação no servidor continua obrigatória.',
        conceito: { titulo: 'Validação de entrada', texto: 'Nunca confie em dados vindos do cliente: valide formato, tipo e limites no servidor, mesmo que o front já valide.' },
      },
      {
        id: 'bundle', titulo: 'Bundle de 4 MB',
        situacao: 'A página baixa 4 MB de JavaScript antes de mostrar qualquer coisa. No 4G, são 9 segundos de tela branca.',
        favorece: ['desempenho', 'infra'], acao: { dano: 6, texto: 'Tela branca no celular' },
        licao: 'Divisão de código, cache e pipelines de build que minificam e comprimem reduzem o tempo até a primeira interação.',
        conceito: { titulo: 'Core Web Vitals', texto: 'Métricas do Google para experiência real: LCP (carregamento), INP (resposta a interações) e CLS (estabilidade visual).' },
      },
    ],
  },
  {
    id: 'blackfriday', nome: 'Black Friday: Pico de Tráfego', chefe: 'Avalanche de Requisições', simbolo: '⇶',
    resumo: 'Meia-noite da Black Friday. O tráfego multiplicou por 20 em cinco minutos.',
    contexto: 'O marketing disparou a campanha e 50 mil pessoas abriram o site ao mesmo tempo. Cada minuto fora do ar custa vendas e reputação.',
    severidade: 110, prazo: 9, fraquezas: ['concorrencia', 'infra'], recompensa: ['go', 'balanceador'],
    ameacas: [
      {
        id: 'conexoes', titulo: '50 mil conexões simultâneas',
        situacao: 'O servidor cria uma thread pesada por conexão e começa a recusar clientes.',
        favorece: ['concorrencia', 'async'], acao: { dano: 7, texto: 'Conexões recusadas' },
        licao: 'Modelos com threads leves (goroutines, threads virtuais, processos da BEAM) ou I/O não bloqueante atendem dezenas de milhares de conexões com pouca memória.',
        conceito: { titulo: 'Problema C10K', texto: 'Como atender 10 mil conexões simultâneas? A resposta moderna é I/O assíncrono e threads leves em vez de uma thread de sistema por cliente.' },
      },
      {
        id: 'catalogo', titulo: 'A mesma consulta, mil vezes por segundo',
        situacao: 'A página inicial consulta o banco para cada visitante, embora os produtos em destaque sejam os mesmos para todos.',
        favorece: ['desempenho', 'sql'], acao: { dano: 6, texto: 'Banco sobrecarregado' },
        licao: 'Dados lidos muito e alterados pouco pedem cache. Uma resposta pronta em memória poupa o banco de milhares de consultas idênticas.',
        conceito: { titulo: 'Taxa de acerto de cache', texto: 'Proporção de leituras atendidas pelo cache. Acima de 90%, o banco quase não sente o pico.' },
      },
      {
        id: 'servidor', titulo: 'Um servidor só',
        situacao: 'Toda a carga cai em uma única instância, com CPU em 100%.',
        favorece: ['infra', 'concorrencia'], acao: { dano: 8, texto: 'CPU em 100%' },
        licao: 'Escalar horizontalmente (mais instâncias atrás de um balanceador) divide a carga. Por isso aplicações sem estado local escalam melhor.',
        conceito: { titulo: 'Escala horizontal x vertical', texto: 'Vertical é uma máquina maior (tem teto). Horizontal é mais máquinas iguais (exige aplicação sem estado local).' },
      },
      {
        id: 'pagamentos', titulo: 'Pagamentos represados',
        situacao: 'O gateway de pagamento responde em 8 segundos e segura cada requisição aberta.',
        favorece: ['async', 'backend'], acao: { dano: 6, texto: 'Checkout travado' },
        licao: 'Desacoplar com filas: aceitar o pedido na hora, processar o pagamento de forma assíncrona e avisar o cliente depois.',
        conceito: { titulo: 'Back-pressure', texto: 'Quando o consumidor não acompanha o produtor, é preciso absorver (fila), limitar (rate limit) ou rejeitar com elegância.' },
      },
    ],
  },
  {
    id: 'banco', nome: 'Gargalo no Banco de Dados', chefe: 'Consulta N+1', simbolo: '⛁',
    resumo: 'A tela de pedidos leva 14 segundos para abrir. O banco está em 95% de CPU.',
    contexto: 'O sistema cresceu de mil para dois milhões de pedidos. O código que funcionava bem no início agora faz milhares de consultas por página.',
    severidade: 120, prazo: 9, fraquezas: ['sql', 'dados'], recompensa: ['bash', 'hotfix'],
    ameacas: [
      {
        id: 'nmais1', titulo: 'O problema N+1',
        situacao: 'Para listar 500 pedidos, o ORM faz 1 consulta para os pedidos e mais 500, uma por cliente.',
        favorece: ['sql', 'backend'], acao: { dano: 6, jogador: { divida: 1 }, texto: '501 consultas por página' },
        licao: 'Um JOIN ou carregamento antecipado (eager loading) busca tudo em uma ou duas consultas. Entender SQL evita armadilhas do ORM.',
        conceito: { titulo: 'N+1 consultas', texto: 'Antipadrão em que se faz 1 consulta para a lista e N consultas extras para cada item. Resolve-se com JOIN ou carregamento em lote.' },
      },
      {
        id: 'varredura', titulo: 'Varredura completa de 40 milhões de linhas',
        situacao: 'O filtro por cliente não tem índice. Cada busca lê a tabela inteira.',
        favorece: ['sql', 'dados'], acao: { dano: 8, texto: 'Full table scan' },
        licao: 'Índices transformam buscas lineares em logarítmicas. EXPLAIN ANALYZE mostra quando o banco está varrendo tudo.',
        conceito: { titulo: 'Índice (B-tree)', texto: 'Estrutura que mantém valores ordenados para achar linhas sem ler a tabela toda. Acelera leitura, mas custa espaço e torna a escrita um pouco mais lenta.' },
      },
      {
        id: 'repetidas', titulo: 'Leituras repetidas do catálogo',
        situacao: 'A lista de categorias é consultada 3 mil vezes por minuto e muda uma vez por semana.',
        favorece: ['desempenho', 'sql'], acao: { dano: 6, texto: 'Consultas desnecessárias' },
        licao: 'Dado quase estático deve vir do cache, com expiração ou invalidação quando mudar.',
        conceito: { titulo: 'Invalidação de cache', texto: 'Decidir quando um dado em cache deixa de valer. Estratégias: tempo de expiração (TTL), invalidação no momento da escrita ou versão na chave.' },
      },
      {
        id: 'pool', titulo: 'Pool de conexões esgotado',
        situacao: 'Requisições lentas seguram conexões e novas requisições esperam na fila até estourar o tempo limite.',
        favorece: ['backend', 'concorrencia'], acao: { dano: 7, texto: 'Timeouts em cascata' },
        licao: 'Um pool bem dimensionado, consultas curtas e trabalho pesado movido para filas mantêm as conexões circulando.',
        conceito: { titulo: 'Pool de conexões', texto: 'Conjunto de conexões reaproveitadas com o banco. Abrir conexão é caro; segurá-la demais bloqueia os outros.' },
      },
    ],
  },
  {
    id: 'vazamento', nome: 'Vazamento de Memória em Produção', chefe: 'Memória Fantasma', simbolo: '⌇',
    resumo: 'O serviço de imagens é reiniciado pelo sistema a cada 6 horas. Ninguém sabe por quê.',
    contexto: 'O consumo de RAM sobe devagar e constante até o kernel matar o processo (OOM). Durante o reinício, uploads falham.',
    severidade: 105, prazo: 9, fraquezas: ['memoria', 'desempenho'], recompensa: ['rust', 'fila'],
    inicio: { leak: 1 },
    ameacas: [
      {
        id: 'ram', titulo: 'RAM subindo 2% por hora',
        situacao: 'Os gráficos mostram uma rampa perfeita de memória que nunca desce, mesmo de madrugada.',
        favorece: ['memoria', 'desempenho'], acao: { dano: 3, jogador: { leak: 1 }, texto: 'O vazamento cresce' },
        licao: 'Antes de corrigir, meça: heap snapshots e profilers de memória mostram quais objetos se acumulam e quem os referencia.',
        conceito: { titulo: 'Heap snapshot', texto: 'Fotografia da memória em um instante. Comparar duas fotos revela objetos que se acumulam e nunca são liberados.' },
      },
      {
        id: 'ponteiro', titulo: 'Ponteiro solto (use-after-free)',
        situacao: 'Um módulo em C++ libera um buffer e outra parte do código continua escrevendo nele.',
        favorece: ['memoria', 'seguranca'], acao: { dano: 8, texto: 'Corrupção de memória' },
        licao: 'Linguagens com segurança de memória (Rust, ou linguagens com coletor de lixo) eliminam use-after-free por construção.',
        conceito: { titulo: 'Use-after-free', texto: 'Usar memória depois de liberá-la. Pode corromper dados ou permitir que um atacante execute código.' },
      },
      {
        id: 'gc', titulo: 'Pausas do coletor de lixo',
        situacao: 'Com o heap enorme, o coletor de lixo pausa o processo por 2 segundos a cada poucos minutos.',
        favorece: ['desempenho', 'memoria'], acao: { dano: 6, texto: 'Latência dispara' },
        licao: 'Reduzir alocações, ajustar o coletor ou usar linguagens sem GC (Rust, C++) em trechos críticos elimina as pausas longas.',
        conceito: { titulo: 'Coletor de lixo (GC)', texto: 'Libera automaticamente memória sem referências. Evita muitos erros, mas consome CPU e pode pausar a aplicação.' },
      },
      {
        id: 'oom', titulo: 'O OOM Killer se aproxima',
        situacao: 'Faltam 300 MB para o limite do contêiner. Sem visibilidade, ninguém sabe qual requisição dispara o pico.',
        favorece: ['infra', 'qualidade'], acao: { dano: 10, texto: 'Processo morto pelo sistema' },
        licao: 'Métricas por processo, limites de memória e alertas antecipados permitem agir antes da queda. Rollback ganha tempo.',
        conceito: { titulo: 'OOM Killer', texto: 'Mecanismo do Linux que mata processos quando a memória acaba. Em contêineres, o limite é definido pelo cgroup.' },
      },
    ],
  },
  {
    id: 'injecao', nome: 'Ataque de Injeção', chefe: 'Payload Malicioso', simbolo: '☣',
    resumo: 'O time de segurança detectou tentativas de invasão no formulário de login e nos comentários.',
    contexto: 'Um atacante está testando entradas maliciosas em todos os campos do site. Uma brecha pode vazar dados de milhares de clientes e gerar multa pela LGPD.',
    severidade: 125, prazo: 9, fraquezas: ['seguranca', 'tipos'], recompensa: ['parametrizadas', 'kotlin'],
    ameacas: [
      {
        id: 'sqli', titulo: "' OR 1=1 --",
        situacao: 'O login monta a consulta concatenando o texto digitado. O atacante entra sem senha.',
        favorece: ['seguranca', 'sql'], acao: { dano: 8, texto: 'Acesso indevido ao banco' },
        licao: 'Consultas parametrizadas separam comando e dado. Nunca concatene entrada de usuário em SQL.',
        conceito: { titulo: 'SQL Injection', texto: 'Ataque em que a entrada do usuário é interpretada como parte do comando SQL. Está há anos entre os riscos do OWASP Top 10.' },
      },
      {
        id: 'xss', titulo: 'Script nos comentários',
        situacao: 'Um comentário contém <script> e rouba a sessão de quem abre a página.',
        favorece: ['seguranca', 'front'], acao: { dano: 7, jogador: { divida: 1 }, texto: 'Sessões roubadas' },
        licao: 'Escapar a saída, usar APIs seguras do DOM (textContent em vez de innerHTML) e Content Security Policy bloqueiam XSS.',
        conceito: { titulo: 'XSS (Cross-Site Scripting)', texto: 'Injeção de scripts que rodam no navegador de outras pessoas. A defesa é tratar todo conteúdo de usuário como texto, nunca como HTML.' },
      },
      {
        id: 'cve', titulo: 'Dependência com CVE crítica',
        situacao: 'Uma biblioteca de log usada em 40 serviços tem uma vulnerabilidade pública de execução remota.',
        favorece: ['qualidade', 'infra'], acao: { dano: 7, texto: 'Brecha conhecida exposta' },
        licao: 'Varredura de dependências no pipeline, inventário de software (SBOM) e deploy rápido permitem corrigir em horas, não meses.',
        conceito: { titulo: 'CVE', texto: 'Identificador público de vulnerabilidades conhecidas. Casos como o Log4Shell (2021) mostraram o risco de dependências espalhadas.' },
      },
      {
        id: 'parser', titulo: 'Payload malformado',
        situacao: 'Um JSON de 2 GB com campos inesperados derruba o parser e expõe memória do processo.',
        favorece: ['tipos', 'memoria'], acao: { dano: 9, texto: 'Serviço derrubado' },
        licao: 'Validar esquema e tamanho na entrada, com tipos fortes e linguagens seguras em memória, impede que dados hostis virem falha.',
        conceito: { titulo: 'Validação de esquema', texto: 'Verificar a estrutura e os limites de dados recebidos (JSON Schema, Zod, Pydantic) antes de processá-los.' },
      },
    ],
  },
  {
    id: 'dados', nome: 'Pipeline de Dados Travado', chefe: 'Modelo Sem Rumo', simbolo: '∿',
    resumo: 'O modelo de recomendação está há três semanas sem atualizar e as vendas sugeridas caíram 18%.',
    contexto: 'Os dados chegam sujos, o treino leva uma eternidade e o modelo só roda no notebook de uma pessoa. A diretoria quer o modelo atualizado em produção.',
    severidade: 125, prazo: 9, fraquezas: ['dados', 'automacao'], recompensa: ['c', 'cicd'],
    ameacas: [
      {
        id: 'sujos', titulo: 'Dados sujos e duplicados',
        situacao: 'Datas em três formatos, clientes duplicados e preços negativos chegam do sistema legado.',
        favorece: ['dados', 'automacao'], acao: { dano: 7, jogador: { divida: 1 }, texto: 'Lixo entra, lixo sai' },
        licao: 'Limpeza e validação de dados são a maior parte do trabalho em ML. Python com pandas e SQL automatizam esse tratamento.',
        conceito: { titulo: 'Garbage in, garbage out', texto: 'Um modelo nunca é melhor que os dados com que foi treinado. Qualidade de dados vem antes do algoritmo.' },
      },
      {
        id: 'treino', titulo: 'Treino de 30 horas',
        situacao: 'O treino roda em laços Python puros, linha por linha.',
        favorece: ['desempenho', 'dados'], acao: { dano: 8, texto: 'Ciclo de experimentos parado' },
        licao: 'Operações vetorizadas (NumPy, PyTorch) delegam o trabalho pesado a código C/C++ e GPU. O Python orquestra, o nativo calcula.',
        conceito: { titulo: 'Vetorização', texto: 'Aplicar uma operação a um vetor inteiro de uma vez, em código nativo otimizado, em vez de iterar elemento por elemento no interpretador.' },
      },
      {
        id: 'api', titulo: 'Modelo precisa virar API',
        situacao: 'O app precisa de recomendações em menos de 100 ms, mas o modelo só existe num arquivo .pkl.',
        favorece: ['backend', 'async'], acao: { dano: 7, texto: 'Recomendações indisponíveis' },
        licao: 'Servir o modelo por uma API (FastAPI, por exemplo) com cache e processamento assíncrono leva o ML ao usuário.',
        conceito: { titulo: 'MLOps', texto: 'Práticas para versionar, implantar e monitorar modelos em produção, como DevOps aplicado a aprendizado de máquina.' },
      },
      {
        id: 'notebook', titulo: 'Notebook que só roda na ordem certa',
        situacao: 'As células do notebook foram executadas fora de ordem; ninguém consegue reproduzir o resultado.',
        favorece: ['qualidade', 'automacao'], acao: { dano: 6, texto: 'Resultado irreprodutível' },
        licao: 'Transformar o notebook em pipeline versionado, com testes e execução automática, garante reprodutibilidade.',
        conceito: { titulo: 'Reprodutibilidade', texto: 'Qualquer pessoa deve obter o mesmo resultado com o mesmo código e dados. Exige versionar código, dados, dependências e sementes aleatórias.' },
      },
    ],
  },
  {
    id: 'legado', nome: 'O Monólito de 15 Anos', chefe: 'Monólito Legado', simbolo: '▦',
    resumo: 'O sistema central da seguradora tem 2 milhões de linhas, zero testes e quem o escreveu já saiu.',
    contexto: 'Cada mudança simples leva semanas e quebra algo inesperado. A empresa precisa lançar um produto novo sem parar o que funciona.',
    severidade: 140, prazo: 10, fraquezas: ['legado', 'qualidade'], recompensa: ['refatoracao'],
    inicio: { divida: 2 },
    ameacas: [
      {
        id: 'semtestes', titulo: 'Código sem testes',
        situacao: 'Ninguém sabe o que vai quebrar ao mudar a função de cálculo de prêmio.',
        favorece: ['qualidade'], acao: { dano: 4, jogador: { divida: 2 }, texto: 'Medo de mexer' },
        licao: 'Antes de alterar código legado, escreva testes de caracterização que registram o comportamento atual. Eles viram sua rede de segurança.',
        conceito: { titulo: 'Testes de caracterização', texto: 'Testes que documentam o que o sistema faz hoje (certo ou errado), para que mudanças futuras não alterem comportamentos sem querer.' },
      },
      {
        id: 'funcao', titulo: 'Regra de negócio em 3 mil linhas',
        situacao: 'Uma única função decide preço, desconto e imposto com 40 níveis de if aninhado.',
        favorece: ['legado', 'tipos'], acao: { dano: 7, texto: 'Complexidade fora de controle' },
        licao: 'Linguagens tipadas do ecossistema corporativo (Java, C#, Kotlin) e refatoração incremental quebram o monstro em partes testáveis.',
        conceito: { titulo: 'Complexidade ciclomática', texto: 'Número de caminhos independentes em um trecho de código. Valores altos indicam código difícil de entender e testar.' },
      },
      {
        id: 'integracao', titulo: 'Integração com o ERP antigo',
        situacao: 'O produto novo precisa conversar com um ERP que só expõe uma biblioteca para a JVM.',
        favorece: ['legado', 'backend'], acao: { dano: 8, texto: 'Integração bloqueada' },
        licao: 'Interoperabilidade é o superpoder do legado: Java e Kotlin conversam nativamente com bibliotecas JVM de décadas atrás.',
        conceito: { titulo: 'Padrão Strangler Fig', texto: 'Modernizar um sistema legado substituindo partes aos poucos, com o novo crescendo ao redor do antigo até ele poder ser desligado.' },
      },
      {
        id: 'deploymanual', titulo: 'Deploy manual de 4 horas',
        situacao: 'Publicar exige um roteiro de 60 passos executados à mão, de madrugada.',
        favorece: ['infra', 'automacao'], acao: { dano: 6, jogador: { deadlock: 1 }, texto: 'Time travado no deploy' },
        licao: 'Automatizar o deploy em um pipeline torna cada publicação pequena, rápida e repetível.',
        conceito: { titulo: 'Lead time de mudança', texto: 'Tempo entre o commit e a produção. É uma das quatro métricas DORA de desempenho de entrega de software.' },
      },
    ],
  },
  {
    id: 'race', nome: 'Race Condition no Checkout', chefe: 'Duplo Clique Fantasma', simbolo: '⇄',
    resumo: 'O mesmo último item em estoque foi vendido para três pessoas. Alguns clientes foram cobrados duas vezes.',
    contexto: 'O bug acontece uma vez a cada mil pedidos e nunca no ambiente de testes. O suporte está recebendo reclamações e o financeiro quer respostas.',
    severidade: 135, prazo: 9, fraquezas: ['concorrencia', 'qualidade'], recompensa: ['elixir', 'docker'],
    inicio: { race: 1 },
    ameacas: [
      {
        id: 'estoque', titulo: 'Dois pedidos, um item',
        situacao: 'Duas requisições leem "estoque = 1" ao mesmo tempo e as duas confirmam a venda.',
        favorece: ['concorrencia', 'sql'], acao: { dano: 5, jogador: { race: 2 }, texto: 'Venda duplicada' },
        licao: 'Transações com o nível de isolamento certo, travas (SELECT ... FOR UPDATE) ou atualização condicional garantem atomicidade.',
        conceito: { titulo: 'Atomicidade (ACID)', texto: 'Uma transação acontece por inteiro ou não acontece. Ler, verificar e atualizar precisa ser uma operação indivisível.' },
      },
      {
        id: 'deadlockcena', titulo: 'Deadlock entre serviços',
        situacao: 'O serviço de pedidos trava o estoque e espera o pagamento; o pagamento trava o pedido e espera o estoque.',
        favorece: ['concorrencia', 'async'], acao: { dano: 6, jogador: { deadlock: 1 }, texto: 'Tudo parado' },
        licao: 'Adquirir recursos sempre na mesma ordem, usar timeouts ou modelos de troca de mensagens (atores, channels) evita impasses.',
        conceito: { titulo: 'Deadlock', texto: 'Impasse em que cada parte espera um recurso que a outra segura. Quatro condições de Coffman precisam ocorrer juntas; quebrar uma basta.' },
      },
      {
        id: 'duplicada', titulo: 'Cobrança em dobro',
        situacao: 'A fila reentregou a mensagem de pagamento após um timeout e o cliente foi cobrado duas vezes.',
        favorece: ['async', 'qualidade'], acao: { dano: 7, texto: 'Clientes cobrados duas vezes' },
        licao: 'Consumidores idempotentes (com chave de idempotência) podem receber a mesma mensagem várias vezes sem efeito duplicado.',
        conceito: { titulo: 'Idempotência', texto: 'Uma operação idempotente produz o mesmo resultado se executada uma ou várias vezes. Essencial em sistemas distribuídos, onde reentregas acontecem.' },
      },
      {
        id: 'flaky', titulo: 'Teste que falha 1 vez em 10',
        situacao: 'O teste de checkout às vezes passa, às vezes falha. O time começou a ignorá-lo.',
        favorece: ['qualidade', 'tipos'], acao: { dano: 6, jogador: { race: 1 }, texto: 'Sinal ignorado' },
        licao: 'Teste intermitente é sintoma, não ruído: geralmente esconde uma condição de corrida real. Isole, reproduza e corrija.',
        conceito: { titulo: 'Teste flaky', texto: 'Teste que passa ou falha sem mudança no código. Costuma indicar dependência de tempo, ordem ou estado compartilhado.' },
      },
    ],
  },
  {
    id: 'sexta', nome: 'Deploy na Sexta às 18h', chefe: 'Prazo Implacável', simbolo: '⏱',
    resumo: 'O contrato exige a funcionalidade no ar até segunda. São 18h de sexta e o pipeline está vermelho.',
    contexto: 'Prazo curto, pressão alta e uma migração de banco no meio. Cada decisão precisa equilibrar velocidade e segurança.',
    severidade: 115, prazo: 7, fraquezas: ['infra', 'qualidade'], recompensa: [],
    ameacas: [
      {
        id: 'build', titulo: 'Build quebrado',
        situacao: 'O pipeline falha em um teste que ninguém rodou localmente.',
        favorece: ['infra', 'qualidade'], acao: { dano: 7, texto: 'Pipeline vermelho' },
        licao: 'CI que roda testes a cada commit pega a quebra cedo, quando ela é pequena e barata de corrigir.',
        conceito: { titulo: 'Integração contínua', texto: 'Integrar código ao ramo principal várias vezes ao dia, sempre com build e testes automáticos.' },
      },
      {
        id: 'maquina', titulo: '"Na minha máquina funciona"',
        situacao: 'Em produção, a versão do runtime é outra e uma biblioteca nativa não existe.',
        favorece: ['infra'], acao: { dano: 8, texto: 'Ambiente divergente' },
        licao: 'Contêineres empacotam aplicação e dependências: o que roda no notebook roda igual em produção.',
        conceito: { titulo: 'Paridade de ambientes', texto: 'Desenvolvimento, teste e produção devem ser o mais parecidos possível (fator X do Twelve-Factor App).' },
      },
      {
        id: 'migracao', titulo: 'Migração irreversível',
        situacao: 'A migração apaga uma coluna que a versão anterior ainda usa. Se precisar voltar, não dá.',
        favorece: ['sql', 'qualidade'], acao: { dano: 9, texto: 'Sem caminho de volta' },
        licao: 'Migrações em etapas (expandir e depois contrair), testadas e compatíveis com a versão anterior, mantêm o rollback possível.',
        conceito: { titulo: 'Expand and contract', texto: 'Mudar esquemas em fases: adicionar o novo, migrar o uso, só depois remover o antigo. Permite deploy e rollback sem quebra.' },
      },
      {
        id: 'erro500', titulo: 'Erro 500 em 3% das requisições',
        situacao: 'O deploy subiu e uma parte dos usuários recebe erro. Não há logs úteis.',
        favorece: ['infra', 'qualidade'], acao: { dano: 10, texto: 'Clientes afetados' },
        licao: 'Observabilidade mostra quem e onde; deploy canário limita o impacto; rollback estanca enquanto se investiga.',
        conceito: { titulo: 'Deploy canário', texto: 'Liberar a versão nova para uma pequena fração do tráfego primeiro, observando métricas antes de ampliar.' },
      },
    ],
  },
  {
    id: 'sev1', nome: 'Incidente Sev-1 em Cascata', chefe: 'A Grande Queda', simbolo: '✷',
    resumo: 'Tudo ao mesmo tempo: tráfego, banco, memória e segurança. O incidente mais grave do ano.',
    contexto: 'Um serviço caiu e levou os outros junto. A sala de guerra está aberta. Só quem domina todas as frentes resolve.',
    severidade: 180, prazo: 13, fraquezas: [], recompensa: [], final: true,
    ameacas: [
      { ref: ['blackfriday', 'conexoes'], dano: 9 },
      { ref: ['banco', 'varredura'], dano: 9 },
      { ref: ['vazamento', 'ram'], dano: 5 },
      { ref: ['injecao', 'sqli'], dano: 10 },
      { ref: ['race', 'estoque'], dano: 7 },
      { ref: ['sexta', 'erro500'], dano: 12 },
      { ref: ['legado', 'semtestes'], dano: 6 },
    ],
  },
];

// Resolve as ameaças que referenciam outras missões (missão final)
for (const m of missoes) {
  m.ameacas = m.ameacas.map((a) => {
    if (!a.ref) return a;
    const [mid, aid] = a.ref;
    const orig = missoes.find((x) => x.id === mid).ameacas.find((x) => x.id === aid);
    return { ...orig, acao: { ...orig.acao, dano: a.dano } };
  });
}

export const missaoPorId = Object.fromEntries(missoes.map((m) => [m.id, m]));

export const dificuldades = {
  junior: { nome: 'Júnior', texto: 'Mais estabilidade e dicas visíveis: a ameaça mostra os domínios que pede e as cartas indicam a eficácia.', vida: 50, hpBoss: 0.85, danoBoss: 0.85, prazo: 1, dicas: true },
  pleno: { nome: 'Pleno', texto: 'Equilíbrio real. A eficácia só aparece depois da jogada: leia a situação e decida.', vida: 40, hpBoss: 1, danoBoss: 1.15, prazo: 0, dicas: false },
  senior: { nome: 'Sênior', texto: 'Ameaças mais fortes, menos estabilidade e prazo mais curto. Nenhuma dica.', vida: 34, hpBoss: 1.15, danoBoss: 1.4, prazo: -1, dicas: false },
};
