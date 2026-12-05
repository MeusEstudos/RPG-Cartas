# Protocolo Produção: Arquitetos do Caos

RPG de cartas **cyberpunk, educativo e single-player** sobre engenharia de software real. Você monta um *Squad de Engenharia* com 12 das 48 cartas (linguagens, frameworks, infraestrutura e práticas) e, guiado por um **Mestre narrador**, precisa manter o sistema no ar ao longo de **6 Frentes de Batalha**: do MVP de 48 horas ao ecossistema global.

É um **PWA 100% offline**, que funciona no celular e no computador e pode ser instalado como app.

**Jogar:** https://meusestudos.github.io/RPG-Cartas/

![Thumbnail do jogo](assets/thumbnail.jpg)

## Regras da campanha

- **Draft único:** escolha 12 das 48 cartas. Ao longo das 6 frentes, todas as 12 precisam entrar em campo pelo menos uma vez (4 cartas por frente; cartas podem repetir entre frentes). O jogo bloqueia uma formação que tornaria isso impossível.
- **Névoa de Produção:** nenhuma previsão antes do deploy. Você lê o cenário, consulta o **Guia Técnico de Campo** (papel real, quando vence, quando perde, sinergias) e decide.
- **Resolução por consequência:** o Mestre executa o sistema em produção num console de logs. Requisitos não cobertos, armadilhas (por exemplo, GC pause no hardware médico, ponto flutuante no núcleo bancário) e cartas ociosas derrubam a estabilidade; sinergias e redundância ajudam. Abaixo do mínimo ocorre **Degradação Crítica**, explicada tecnicamente.
- **Hot-Swap:** 3 fichas para a campanha inteira. Cada uma troca 1 carta em campo por outra da reserva do squad e reexecuta o deploy. Falhar sem fichas é **Downtime Total**.
- **Moedas de Conhecimento:** por vencer, por eficiência (estabilidade ≥ 80%), por não usar hot-swap e por estrear cartas, mais bônus de cobertura total no fim. Na **Cyber-Taberna** (Taverna 404 e Bar do Ponto e Vírgula, depois das frentes 2 e 4) elas desbloqueiam registros do Mestre sobre incidentes reais, lendas fora do baralho (C#, C++, PHP, Rust) e temas do HUD.
- **Epílogo e patente** conforme as fichas restantes: Arquiteto(a) Principal (3), Engenheiro(a) de Guerra (1–2) ou Sobrevivente das Trincheiras (0).
- **Mapa de Aprendizado** de cada frente e **certificado ilustrativo** (conquistas, patente, habilidades inatas, pontos a melhorar) com download em PNG e impressão/PDF.

O balanceamento foi verificado com um solucionador: squads planejados cobrindo as duas necessidades principais de cada frente sempre têm um caminho de vitória; squads aleatórios quase nunca têm.

## Onde os dados ficam (privacidade)

O jogo não tem servidor, conta nem login: **tudo o que você cadastra fica só no seu aparelho, no navegador que você usa**, e nada é enviado pela internet.

| O quê | Onde | Chave |
| :--- | :--- | :--- |
| Nome do operador, campanha (squad, frente, fichas, histórico), moedas, desbloqueios e tema | `localStorage` | `rpg-cartas:v2` |
| Foto do operador (já recortada) | `IndexedDB` (banco `rpg-cartas`, loja `midia`); se indisponível, `localStorage` | `foto` / `rpg-cartas:foto` |
| Arquivos do jogo para uso offline (nenhum dado pessoal) | Cache do service worker | `rpg-cartas-v3` |

O certificado em PNG só é salvo onde você escolher ao baixar.

**Como apagar:** no app, use o botão do operador (canto superior direito) → "Remover foto" e "Apagar todo o progresso", ou a seção *Seus dados* no Arquivo. Também dá para limpar os dados do site nas configurações do navegador. Os dados não acompanham você para outro navegador ou aparelho, e o modo anônimo descarta tudo ao fechar.

No app, essa explicação aparece na tela inicial, no botão do operador ("Onde meus dados ficam"), no "Como jogar" e no Arquivo.

## Instalar como app

- **Android / Chrome / Edge:** menu do navegador → "Instalar app".
- **iPhone / iPad (Safari):** Compartilhar → "Adicionar à Tela de Início".
- **Computador (Chrome / Edge):** ícone de instalar na barra de endereço.

Depois do primeiro acesso, o service worker guarda tudo (HTML, CSS, JS, fontes, retratos, tabuleiro, ícones) e o jogo roda sem internet. Campanha, moedas e desbloqueios ficam no `localStorage`; a foto opcional do operador fica no IndexedDB.

## Rodar localmente

Sem build e sem dependências. Sirva a pasta com qualquer servidor estático (service workers não funcionam via `file://`):

```bash
python3 -m http.server 8000
# abra http://localhost:8000/
```

## Estrutura

```
index.html            página única, meta tags OG/Twitter, ícones
manifest.json         manifesto do PWA (caminhos relativos)
sw.js                 service worker (cache offline, versão rpg-cartas-v3)
css/estilo.css        interface cyberpunk (variáveis --neon-cyan, --neon-purple, --neon-amber, --bg-dark)
js/app.js             telas e fluxo (início, draft, mapa, frente, taberna, guia, arquivo, epílogo, certificado)
js/campanha.js        motor: resolução, cobertura do squad, moedas, patentes, avaliação
js/certificado.js     certificado em PNG (canvas)
js/armazem.js         persistência local
js/foto.js            recorte da foto do operador
js/dados/cartas.js    as 48 cartas e o Guia Técnico de Campo, mais as lendas
js/dados/frentes.js   as 6 frentes: cenários, requisitos, armadilhas, Mapa de Aprendizado
js/dados/taverna.js   falas da Cyber-Taberna e loja
assets/personagens/   retratos das cartas (recortados das artes 1–12)
assets/tabuleiro.jpg  mapa da megacidade
assets/icones/        favicon e ícones do PWA
assets/thumbnail.jpg  imagem de compartilhamento (1200×630)
fontes/               Rajdhani, Space Grotesk, JetBrains Mono (OFL, locais)
```

## Publicação

O site é estático e roda no GitHub Pages a partir da raiz da branch `main` (Settings → Pages → Deploy from a branch → `main` / `root`). Todos os caminhos são relativos, então funciona em `/RPG-Cartas/`.

## Licença

Código sob a licença MIT (ver `LICENSE`). Fontes sob a SIL Open Font License (arquivos `fontes/OFL-*.txt`).
