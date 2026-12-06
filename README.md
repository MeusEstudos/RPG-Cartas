![Protocolo Produção: Arquitetos do Caos — cartas de Python, JavaScript, TypeScript e Java sobre o mapa neon da megacidade](assets/thumbnail.jpg)

# Protocolo Produção: Arquitetos do Caos

[![License: CC BY-NC-SA 4.0](https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc-sa/4.0/)

RPG de cartas **cyberpunk, educativo e single-player** sobre engenharia de software real. Você monta um *Squad de Engenharia* com 12 das 48 cartas (linguagens, frameworks, infraestrutura e práticas de equipe) e, guiado por um **Mestre narrador**, precisa manter o sistema no ar ao longo de **6 Frentes de Batalha**, do MVP de 48 horas ao ecossistema global.

É um **PWA 100% offline**: funciona no celular e no computador, pode ser instalado como app e não precisa de servidor, conta ou internet depois do primeiro acesso.

- **Jogar:** https://meusestudos.github.io/RPG-LP-Cartas/
- **Repositório:** https://github.com/MeusEstudos/RPG-LP-Cartas

© 2026 [Marina Micas Jardim](https://www.linkedin.com/in/marinamicas/). Licenciado sob [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/): uso não comercial, com créditos e mesma licença nas adaptações (detalhes em [Licença](#licença)).

> **Nota:** este jogo foi desenvolvido com o apoio de inteligência artificial, a partir da especificação de Marina Micas Jardim (conceito, regras, roteiro das frentes, catálogo das cartas e direção de arte).

---

## Sumário

1. [Regras da campanha](#regras-da-campanha)
2. [Telas do jogo](#telas-do-jogo)
3. [Onde os dados ficam (privacidade)](#onde-os-dados-ficam-privacidade)
4. [Instalar como app](#instalar-como-app)
5. [Rodar localmente](#rodar-localmente)
6. [Estrutura dos arquivos](#estrutura-dos-arquivos)
7. [Como o jogo funciona por dentro](#como-o-jogo-funciona-por-dentro)
8. [Manutenção manual: receitas](#manutenção-manual-receitas)
9. [Compartilhamento (thumbnail e meta tags)](#compartilhamento-thumbnail-e-meta-tags)
10. [Publicação no GitHub Pages](#publicação-no-github-pages)
11. [Licença](#licença)

---

## Regras da campanha

- **Draft único:** escolha 12 das 48 cartas antes de começar. O squad não muda depois.
- **6 frentes em sequência, 4 cartas por frente.** Cartas podem repetir entre frentes, mas todas as 12 precisam entrar em campo pelo menos uma vez. O jogo bloqueia uma formação que tornaria isso impossível (sobrariam cartas nunca escaladas para vagas de menos).
- **Névoa de Produção:** nenhuma previsão antes do deploy. Você lê o cenário, consulta o **Guia Técnico de Campo** (botão **i** em cada carta: papel real, quando vence, quando perde, sinergias) e decide.
- **Resolução por consequência:** o Mestre executa o sistema em produção num console de logs. Requisitos não cobertos, armadilhas (por exemplo, pausa do garbage collector no hardware médico ou ponto flutuante no núcleo bancário) e cartas ociosas derrubam a estabilidade; sinergias e redundância ajudam. Abaixo do mínimo da frente ocorre **Degradação Crítica**, com explicação técnica de cada falha.
- **Hot-Swap:** 3 fichas para a campanha inteira. Cada ficha troca 1 carta em campo por outra da reserva do squad e reexecuta o deploy. Falhar sem fichas é **Downtime Total** (fim de jogo).
- **Moedas de Conhecimento:** 10 por frente vencida, +5 por eficiência (estabilidade ≥ 80%), +5 sem hot-swap na frente, +2 por carta estreando e +10 de cobertura total no fim. São gastas na Cyber-Taberna.
- **Patente final** pelas fichas restantes: 3 = Arquiteto(a) Principal, 1–2 = Engenheiro(a) de Guerra, 0 = Sobrevivente das Trincheiras.

O balanceamento é verificado com um solucionador ([ferramentas/verificar-balanceamento.mjs](ferramentas/verificar-balanceamento.mjs)): squads planejados (duas necessidades principais de cada frente) sempre têm caminho de vitória; squads aleatórios quase nunca.

## Telas do jogo

| Tela | Rota | O que faz |
| :--- | :--- | :--- |
| Início | `#/inicio` | Nome e foto do operador, iniciar/continuar campanha, aviso de privacidade |
| Draft | `#/draft` | Escolha das 12 cartas, filtro por deck, prévia dos cenários das 6 frentes |
| Mapa | `#/mapa` | Tabuleiro com os marcadores das frentes, briefing e status do squad |
| Frente | `#/frente` | Mesa inclinada com 4 postos, bandeja do squad, console do Mestre, deploy, hot-swap e relatório |
| Taberna | `#/taberna` | Cyber-Taberna (Taverna 404 depois da F2, Bar do Ponto e Vírgula depois da F4) e loja |
| Guia de Campo | `#/guia` | As 48 cartas com o Guia Técnico e as lendas desbloqueadas |
| Arquivo | `#/arquivo` | Mapa de Aprendizado, log da campanha, registros do Mestre, seus dados e campanhas concluídas |
| Epílogo | `#/epilogo` | Encerramento, patente e números da campanha |
| Certificado | `#/certificado` | Certificado ilustrativo com download em PNG e impressão/PDF |
| Downtime | `#/downtime` | Fim de jogo com o post-mortem do Mestre |

## Onde os dados ficam (privacidade)

O jogo não tem servidor, conta nem login: **tudo o que você cadastra fica só no seu aparelho, no navegador que você usa**, e nada é enviado pela internet.

| O quê | Onde | Chave |
| :--- | :--- | :--- |
| Nome do operador, campanha (squad, frente, fichas, histórico), moedas, desbloqueios e tema | `localStorage` | `rpg-cartas:v2` |
| Foto do operador (já recortada em 600×450) | `IndexedDB` (banco `rpg-cartas`, loja `midia`); se indisponível, `localStorage` | `foto` / `rpg-cartas:foto` |
| Arquivos do jogo para uso offline (nenhum dado pessoal) | Cache do service worker | `rpg-cartas-v7` |

O certificado em PNG só é salvo onde você escolher ao baixar.

**Como apagar:** no app, botão do operador (canto superior direito) → "Remover foto" e "Apagar todo o progresso", ou a seção *Seus dados* no Arquivo. Também dá para limpar os dados do site nas configurações do navegador. Os dados não acompanham você para outro navegador ou aparelho, e o modo anônimo descarta tudo ao fechar.

No app, essa explicação aparece na tela inicial, no botão do operador ("Onde meus dados ficam"), no "Como jogar" e no Arquivo.

## Instalar como app

- **Android / Chrome / Edge:** menu do navegador → "Instalar app".
- **iPhone / iPad (Safari):** Compartilhar → "Adicionar à Tela de Início".
- **Computador (Chrome / Edge):** ícone de instalar na barra de endereço.

## Rodar localmente

Não há build nem dependências para jogar. Sirva a pasta com qualquer servidor estático (o service worker não funciona via `file://`):

```bash
python3 -m http.server 8000
# abra http://localhost:8000/
```

Para testar o modo offline: abra uma vez, depois desligue a rede (DevTools → Network → Offline) e recarregue.

> Durante o desenvolvimento, o service worker pode servir arquivos antigos do cache. Use DevTools → Application → Service Workers → "Update on reload", ou aumente a `VERSAO` no `sw.js`.

## Estrutura dos arquivos

```
index.html              página única: meta tags de compartilhamento, ícones, HUD, rodapé
manifest.json           manifesto do PWA (nome, cores, ícones, atalhos; caminhos relativos)
sw.js                   service worker: lista ARQUIVOS e VERSAO do cache offline
favicon.ico             favicon 16/32/48 px
css/estilo.css          toda a interface (variáveis --neon-cyan, --neon-purple, --neon-amber, --bg-dark)
js/app.js               telas, rotas (#/...), HUD, modais, fluxo da batalha, loja, certificado HTML
js/campanha.js          motor: resolução do deploy, regra das 12 cartas, moedas, patentes, avaliação
js/certificado.js       certificado em PNG (canvas 2000×1414)
js/armazem.js           persistência: localStorage (estado) e IndexedDB (foto)
js/foto.js              recorte da foto do operador (arrastar, pinça, zoom)
js/dados/cartas.js      as 48 cartas (Guia Técnico de Campo), decks e as 4 lendas
js/dados/frentes.js     as 6 frentes: cenários, requisitos, armadilhas, Mapa de Aprendizado
js/dados/taverna.js     Cyber-Taberna: falas por carta, respostas do Mestre e itens da loja
assets/personagens/     52 retratos (48 cartas + C#, C++, PHP, Rust), 400 px de largura
assets/tabuleiro.jpg    mapa da megacidade (fundo e mapa da campanha)
assets/icones/          favicon.svg (fonte dos ícones), PNGs de favicon e ícones do PWA
assets/thumbnail.jpg    imagem de compartilhamento 1200×630
assets/selos/           selo local da licença (usado no rodapé, funciona offline)
fontes/                 Rajdhani, Space Grotesk e JetBrains Mono (woff2 locais, licença OFL)
ferramentas/            scripts de manutenção (não são carregados pelo jogo)
```

## Como o jogo funciona por dentro

**Fluxo:** `app.js` lê a rota do `location.hash`, desenha a tela correspondente dentro de `<main id="palco">` e salva qualquer mudança com `atualizar()` de `armazem.js`. Todo o estado fica em `dados()`; a campanha em andamento em `dados().campanha` (criada por `novaCampanha()` em `campanha.js`).

**Resolução de um deploy** (`resolver(frente, formacao)` em `campanha.js`). A estabilidade começa em 100 e, nesta ordem:

1. cada grupo de requisitos da frente sem nenhuma carta escalada tira o seu `peso`;
2. cada carta que cai numa armadilha tira o `dano` da armadilha (se a armadilha tiver `seNao`, só vale quando nenhuma daquelas cartas está em campo);
3. cada carta que não resolve nem atrapalha (ociosa) tira `PENALIDADE_NEUTRA` (3);
4. cada grupo coberto por duas ou mais cartas soma `BONUS_REDUNDANCIA` (5);
5. cada par com sinergia (campo `sin` das cartas) soma `BONUS_SINERGIA` (3), até `TETO_SINERGIA` (9).

O resultado é limitado a 0–100 e vence se for maior ou igual ao limiar da frente (`LIMIAR_PADRAO` = 40; a frente 6 usa 45). O log devolvido é o que o console do Mestre exibe.

**Regra das 12 cartas:** `validarCobertura()` impede uma formação se, depois dela, sobrarem mais cartas nunca escaladas do que vagas nas frentes restantes (4 por frente).

**Batalha salva:** `campanha.batalha` guarda a formação, a fase (`escalando`, `executando`, `falha`, `vitoria`), tentativas, trocas e o resultado. Recarregar a página no meio do deploy aplica o resultado já calculado.

## Manutenção manual: receitas

**Mudar textos de uma carta:** edite o objeto em `js/dados/cartas.js` (campos documentados no topo do arquivo). Os atributos `st` são só visuais.

**Adicionar uma carta:**
1. inclua o objeto em `cartas` (`js/dados/cartas.js`) com um `id` novo;
2. salve o retrato em `assets/personagens/<id>.jpg` (cerca de 400×560 px, JPG);
3. adicione `./assets/personagens/<id>.jpg` à lista `ARQUIVOS` do `sw.js` e aumente a `VERSAO`;
4. opcional: coloque o `id` em grupos ou armadilhas de `js/dados/frentes.js` e uma fala em `falas` de `js/dados/taverna.js`;
5. rode `node ferramentas/verificar-balanceamento.mjs`.

**Ajustar a dificuldade:** mude `peso`, `dano` ou `limiar` em `js/dados/frentes.js`, ou as constantes no topo de `js/campanha.js`, e rode o verificador. Referência atual: 300/300 squads planejados vencíveis e cerca de 1% dos aleatórios.

**Editar uma frente:** tudo está em `js/dados/frentes.js` (estrutura documentada no topo do arquivo). `pos` é a posição do marcador em porcentagem da imagem `assets/tabuleiro.jpg` (o mapa mantém a proporção 16:9).

**Taberna e loja:** `js/dados/taverna.js`. Itens `registro` aparecem no Arquivo depois de comprados; `lenda` aponta para uma entrada de `lendas` em `cartas.js`; `visual` aplica uma classe no `<body>` (`tema-ambar`, `tema-roxo`, definidas no início do `estilo.css`).

**Cores e fontes:** variáveis em `:root` no início do `css/estilo.css`. As fontes são arquivos locais em `fontes/` declarados com `@font-face`. O bloco "Contraste e legibilidade", no fim do CSS, reforça a leitura dos textos sobre o mapa.

**Rodapé:** fica no fim do `index.html` (`<footer class="rodape">`, com o selo da licença em `assets/selos/`, autoria e link da licença), estilizado em `.rodape` no `estilo.css`.

**Regenerar os retratos** a partir das 12 artes originais (não ficam no repositório): `python3 ferramentas/recortar-retratos.py <pasta-com-1.jpg-a-12.jpg>`. Confira `folha.jpg` antes de publicar.

**Regenerar favicon e ícones:** edite `assets/icones/favicon.svg` e rode `node ferramentas/gerar-icones.cjs` e depois `python3 ferramentas/gerar-ico.py`.

**Regenerar o thumbnail:** sirva a pasta (`python3 -m http.server 8000`) e rode `node ferramentas/gerar-thumbnail.cjs http://localhost:8000/`.

As ferramentas em Node precisam de Node 18+ e Playwright com Chromium (`npm i -D playwright && npx playwright install chromium`); as em Python, de Pillow (`pip install pillow`).

**Sempre que publicar uma mudança:** aumente `VERSAO` no `sw.js` (por exemplo, `rpg-cartas-v7` → `rpg-cartas-v8`) para que quem já instalou receba a versão nova.

## Compartilhamento (thumbnail e meta tags)

As meta tags Open Graph e Twitter ficam no `<head>` do `index.html` e apontam para `assets/thumbnail.jpg` (1200×630, proporção 1,91:1, cerca de 130 KB). Para o preview funcionar no WhatsApp, LinkedIn e afins:

- as URLs de `og:url`, `og:image`, `twitter:image` e `canonical` precisam ser **absolutas** e apontar para o endereço publicado (hoje `https://meusestudos.github.io/RPG-LP-Cartas/`). **Se o repositório for renomeado, atualize essas URLs**, senão a imagem dá 404 e nenhum preview aparece;
- a imagem deve ser JPG ou PNG com menos de 300 KB;
- ao trocar a imagem, aumente o `?v=` nas URLs, porque as redes guardam o preview em cache. O WhatsApp pode levar horas para atualizar um link já compartilhado; enviar `https://meusestudos.github.io/RPG-LP-Cartas/?1` força uma leitura nova;
- validadores úteis: [opengraph.xyz](https://www.opengraph.xyz/) e o [Post Inspector do LinkedIn](https://www.linkedin.com/post-inspector/).

## Publicação no GitHub Pages

O site é estático e roda no GitHub Pages a partir da raiz da branch `main` (Settings → Pages → Deploy from a branch → `main` / `/ (root)`). Todos os caminhos internos são relativos, então funciona em qualquer subpasta. Depois de um push, o Pages leva cerca de 1 minuto para atualizar.

## Licença

[![License: CC BY-NC-SA 4.0](https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc-sa/4.0/)

Copyright © 2026 Marina Micas Jardim | marinamicas

Este projeto está licenciado sob a Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0).

O que você pode e deve fazer:

- ✅ **Compartilhar e adaptar:** você pode copiar, redistribuir e criar modificações a partir deste código.
- 📌 **Dar os devidos créditos:** é obrigatório atribuir a autoria original a Marina Micas Jardim | marinamicas, indicar se foram feitas alterações e incluir um link para este repositório original: https://github.com/MeusEstudos/RPG-LP-Cartas.
- 🚫 **Uso não comercial:** você não pode usar este material ou suas modificações para fins comerciais.
- 🔄 **Compartilha igual (ShareAlike):** se você modificar ou criar algo baseado neste código, deverá distribuir a sua contribuição sob esta mesma licença.

Para mais detalhes, consulte o arquivo [LICENSE](./LICENSE) ou acesse o [texto oficial da licença](https://creativecommons.org/licenses/by-nc-sa/4.0/legalcode).

Exceção: as fontes Rajdhani, Space Grotesk e JetBrains Mono são de seus autores e seguem a SIL Open Font License (arquivos `fontes/OFL-*.txt`).

Desenvolvido com o apoio de inteligência artificial, a partir da especificação da autora.
