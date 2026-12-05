/* --------------------------------------------------------------------------
   Domínios técnicos (tags), estados (buffs/debuffs) e textos de apoio.
   Tudo aqui alimenta o Diário de Aprendizado.
   -------------------------------------------------------------------------- */

// Domínios técnicos: o "idioma" que liga cartas e ameaças.
export const dominios = {
  front: {
    nome: 'Interface web',
    texto: 'Tudo o que roda no navegador: DOM, eventos de clique, renderização e acessibilidade. Só JavaScript (e linguagens que compilam para ele, como TypeScript, ou WebAssembly) executa nativamente ali.',
  },
  async: {
    nome: 'Assíncrono e I/O',
    texto: 'Programas que passam a maior parte do tempo esperando rede, disco ou banco. Modelos como event loop, async/await e filas evitam que uma espera bloqueie todo o resto.',
  },
  concorrencia: {
    nome: 'Concorrência',
    texto: 'Fazer muitas coisas ao mesmo tempo com segurança: threads, goroutines, atores e transações. O desafio real é coordenar acesso a dados compartilhados sem corromper nada.',
  },
  desempenho: {
    nome: 'Desempenho',
    texto: 'Uso eficiente de CPU e memória. Linguagens compiladas para código nativo e técnicas como cache e profiling reduzem latência e custo de infraestrutura.',
  },
  memoria: {
    nome: 'Segurança de memória',
    texto: 'Evitar vazamentos, ponteiros soltos e estouros de buffer. Cerca de 70% das falhas graves de segurança em grandes bases C/C++ vêm de erros de memória, segundo Microsoft e Google.',
  },
  tipos: {
    nome: 'Tipagem estática',
    texto: 'O compilador verifica tipos antes de o código rodar. Erros como "undefined is not a function" são pegos no editor, não em produção.',
  },
  dados: {
    nome: 'Dados e ML',
    texto: 'Limpeza, análise e modelagem de dados. Ecossistemas como pandas, NumPy, PyTorch e SQL dominam ciência de dados e aprendizado de máquina.',
  },
  automacao: {
    nome: 'Automação',
    texto: 'Scripts que eliminam trabalho repetitivo: renomear arquivos, gerar relatórios, orquestrar deploys. Velocidade de escrita importa mais que velocidade de execução.',
  },
  backend: {
    nome: 'Back-end e APIs',
    texto: 'Servidores, regras de negócio e APIs que conversam com bancos e outros serviços. Robustez, observabilidade e escalabilidade são as virtudes aqui.',
  },
  sql: {
    nome: 'Banco de dados',
    texto: 'Modelagem relacional, índices, transações e consultas. Um índice certo pode transformar uma consulta de 30 segundos em 3 milissegundos.',
  },
  infra: {
    nome: 'Infraestrutura',
    texto: 'Contêineres, pipelines, balanceadores e monitoramento. É o que leva o código da máquina de quem programa até milhões de pessoas.',
  },
  qualidade: {
    nome: 'Testes e qualidade',
    texto: 'Testes automatizados, revisão de código e refatoração. Qualidade não é luxo: é o que permite mudar o sistema rápido sem quebrá-lo.',
  },
  seguranca: {
    nome: 'Segurança',
    texto: 'Validação de entrada, consultas parametrizadas, gestão de dependências e menor privilégio. A maioria dos ataques explora descuidos simples e conhecidos.',
  },
  legado: {
    nome: 'Corporativo e legado',
    texto: 'Sistemas grandes, antigos e críticos (bancos, ERPs, governo). Compatibilidade, estabilidade e interoperabilidade valem mais que novidade.',
  },
  mobile: {
    nome: 'Mobile',
    texto: 'Apps nativos para Android e iOS, com restrições de bateria, memória e conectividade intermitente.',
  },
  prototipo: {
    nome: 'Prototipagem rápida',
    texto: 'Validar uma ideia em horas, não semanas. Linguagens dinâmicas e frameworks com "baterias inclusas" brilham aqui.',
  },
};

// Estados que afetam jogador(a) ou ameaça. tipo: 'buff' | 'debuff'
// alvo: 'jogador' | 'inimigo'
export const estados = {
  refatorado: {
    nome: 'Refatorado', alvo: 'jogador', tipo: 'buff', icone: '↺',
    efeito: '+2 de impacto em cada carta enquanto durar.',
    texto: 'Refatorar é melhorar a estrutura do código sem mudar o comportamento. Código limpo é mais fácil de estender: cada nova mudança custa menos.',
  },
  cache: {
    nome: 'Cache Hit', alvo: 'jogador', tipo: 'buff', icone: '⚡',
    efeito: 'A próxima carta custa 0 de CPU.',
    texto: 'Um cache guarda resultados já calculados perto de quem precisa. Quando o dado está lá (hit), a resposta é quase instantânea e o banco nem é consultado.',
  },
  tipado: {
    nome: 'Escudo de Tipos', alvo: 'jogador', tipo: 'buff', icone: '⊤',
    efeito: 'Anula o próximo efeito negativo recebido.',
    texto: 'Com tipagem estática, uma classe inteira de erros é barrada na compilação. É uma proteção que trabalha antes de o problema existir.',
  },
  escalado: {
    nome: 'Escalado', alvo: 'jogador', tipo: 'buff', icone: '⇉',
    efeito: 'Reduz em 30% o dano recebido.',
    texto: 'Escalar horizontalmente é adicionar mais instâncias atrás de um balanceador. A carga se divide e nenhuma máquina sozinha vira gargalo.',
  },
  observavel: {
    nome: 'Observável', alvo: 'jogador', tipo: 'buff', icone: '◉',
    efeito: 'Revela a próxima ameaça e a eficácia das cartas.',
    texto: 'Observabilidade é poder responder "o que está acontecendo?" usando logs, métricas e traces. Sem ela, você depura no escuro.',
  },
  divida: {
    nome: 'Dívida Técnica', alvo: 'jogador', tipo: 'debuff', icone: '₵',
    efeito: '-1 de impacto por acúmulo em cada carta. Não some sozinha.',
    texto: 'Atalhos tomados para entregar rápido viram juros: cada mudança futura fica mais lenta. Só revisão e refatoração pagam essa dívida.',
  },
  leak: {
    nome: 'Memory Leak', alvo: 'jogador', tipo: 'debuff', icone: '⌇',
    efeito: 'Perde estabilidade no início do turno, e o vazamento cresce.',
    texto: 'Memória alocada e nunca liberada se acumula até o processo ser derrubado pelo sistema (OOM). Vazamentos crescem devagar e explodem no pior momento.',
  },
  race: {
    nome: 'Race Condition', alvo: 'jogador', tipo: 'debuff', icone: '⇄',
    efeito: '35% de chance de cada carta falhar enquanto durar.',
    texto: 'Quando duas operações concorrentes acessam o mesmo dado sem coordenação, o resultado depende de quem chega primeiro. O bug aparece "às vezes", o que o torna traiçoeiro.',
  },
  deadlock: {
    nome: 'Deadlock', alvo: 'jogador', tipo: 'debuff', icone: '⊗',
    efeito: 'Uma carta da mão fica travada no próximo turno.',
    texto: 'Dois processos esperam um pelo outro para liberar um recurso e nenhum avança. A solução clássica é sempre adquirir travas na mesma ordem ou usar timeouts.',
  },
  diagnosticado: {
    nome: 'Diagnosticado', alvo: 'inimigo', tipo: 'debuff', icone: '⌕',
    efeito: 'Recebe +50% de impacto enquanto durar.',
    texto: 'Medir antes de otimizar: um profiler ou um EXPLAIN mostra exatamente onde está o gargalo, e a correção passa a atacar a causa e não o sintoma.',
  },
  mitigado: {
    nome: 'Mitigado', alvo: 'inimigo', tipo: 'debuff', icone: '▽',
    efeito: 'Causa 40% menos dano enquanto durar.',
    texto: 'Mitigar é reduzir o impacto enquanto a correção definitiva não chega: filas absorvem picos, circuit breakers isolam falhas.',
  },
  contido: {
    nome: 'Contido', alvo: 'inimigo', tipo: 'debuff', icone: '▣',
    efeito: 'A próxima ação da ameaça é anulada.',
    texto: 'Isolar um serviço em contêiner limita o estrago: o problema fica preso no seu próprio ambiente, com recursos e dependências controlados.',
  },
};

// Cobertura (bloqueio) não é um estado, mas entra no diário.
export const extras = {
  cobertura: {
    nome: 'Cobertura',
    texto: 'Absorve dano neste turno. Representa testes, validações e redes de segurança: quanto mais cobertura, menos um incidente chega ao usuário final.',
  },
  cpu: {
    nome: 'CPU',
    texto: 'Recurso por turno para jogar cartas. Começa em 3 e cresce com o sprint, até 5. Escolher bem onde gastar é metade da engenharia.',
  },
  sprint: {
    nome: 'Prazo do sprint',
    texto: 'Cada missão tem um limite de turnos. Estourar o prazo encerra a missão: no mundo real, a janela de manutenção fecha ou o cliente desiste.',
  },
  estabilidade: {
    nome: 'Estabilidade',
    texto: 'A saúde do seu sistema. Se chegar a zero, o incidente vira indisponibilidade total.',
  },
};
