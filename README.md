# RPG das Linguagens de Programação

Um RPG de cartas educativo, para adultos, em que **linguagens de programação são personagens** e **as batalhas são problemas reais de engenharia**: pico de tráfego na Black Friday, consulta N+1, vazamento de memória em produção, SQL injection, monólito legado, race condition no checkout, deploy na sexta às 18h.

É um PWA 100% offline, pensado primeiro para o celular e confortável no computador. A identidade visual e o universo vêm do portal [Arte & Tecnologia](https://arte-tecnologia.github.io/_/) (seção 05 · Experiências em desenvolvimento).

**Jogar:** https://meusestudos.github.io/RPG-Cartas/

![Thumbnail do jogo](assets/thumbnail.jpg)

## A proposta educativa

Toda jogada ensina alguma coisa:

- **Cada carta é uma linguagem ou prática real** (Python, JavaScript, TypeScript, Java, C#, C++, PHP, SQL, Go, Rust, Kotlin, C, Elixir, Bash, testes, cache, code review, profiler, CI/CD, Docker...). A ficha traz paradigma, pontos fortes, limitações, um trecho de código e casos reais de uso.
- **Cada turno é uma situação real.** A ameaça descreve o problema (por exemplo, "50 mil conexões simultâneas") e pede certos domínios técnicos (concorrência, I/O assíncrono, banco de dados, tipagem, segurança...).
- **Escolher a ferramenta certa vence.** Se a carta é forte no domínio pedido, a jogada é *ideal* (impacto ×2). Se é uma fraqueza dela, rende metade. Logo depois, o jogo explica **por que aquilo funcionou ou falhou no mundo real**.
- **Diário de aprendizado.** Conceitos (Dívida Técnica, Memory Leak, Race Condition, Cache Hit, idempotência, índices, deploy canário...), situações enfrentadas e linguagens ficam registrados para revisão.
- **Resumo pós-batalha** com precisão técnica, situações enfrentadas, lições e suas melhores decisões.

## Como jogar

1. Informe seu nome e, se quiser, envie uma foto. Ela é enquadrada em 4:3 e aparece no retrato de **todas as cartas do seu deck**. Fica salva só no aparelho (IndexedDB).
2. Escolha uma missão e a dificuldade (Júnior mostra dicas; Pleno e Sênior exigem que você leia a situação e decida).
3. A cada turno você tem **CPU** (3, crescendo até 5) para jogar cartas. **Cobertura** absorve o dano do turno, **Estabilidade** é a vida do sistema e o **prazo do sprint** limita os turnos.
4. Vença para liberar novas cartas e a próxima missão. São 10 missões, terminando no Incidente Sev-1 em cascata.

Atalhos no computador: `1`–`8` selecionam cartas, `Enter` joga, `E` encerra o turno, `D` abre a ficha, `Esc` cancela. No celular: toque na carta e em **Jogar** (ou toque duas vezes).

## Instalar como app (PWA)

- **Android / Chrome / Edge:** abra o site e toque em "Instalar app" (no jogo ou no menu do navegador).
- **iPhone / iPad (Safari):** Compartilhar → "Adicionar à Tela de Início".
- **Computador (Chrome/Edge):** ícone de instalar na barra de endereço.

Depois do primeiro acesso, tudo (HTML, CSS, JS, fontes, ícones, imagens) fica em cache pelo service worker e o jogo funciona sem internet. Progresso, deck, diário e histórico ficam no `localStorage`.

## Rodar localmente

Não há build nem dependências. Sirva a pasta com qualquer servidor estático (service workers não funcionam via `file://`):

```bash
python3 -m http.server 8080
# abra http://localhost:8080
```

## Publicação no GitHub Pages

O projeto usa apenas caminhos relativos (`./`), então funciona em `https://meusestudos.github.io/RPG-Cartas/`. Em **Settings → Pages**, escolha *Deploy from a branch*, branch `main`, pasta `/ (root)`.

Ao publicar uma nova versão, aumente `VERSAO` em `sw.js` para que os jogadores recebam os arquivos novos.

## Estrutura

```
index.html            página única, metatags Open Graph/Twitter
manifest.json         manifesto do PWA
sw.js                 service worker (cache offline)
favicon.ico
css/estilo.css        identidade visual Arte & Tecnologia + jogo
js/app.js             telas, navegação e interface da batalha
js/motor.js           motor de combate (lógica pura, sem DOM)
js/carta.js           renderização das cartas e fichas
js/foto.js            recorte da foto do jogador
js/armazem.js         progresso local e foto (IndexedDB)
js/campo.js           campo de partículas da abertura
js/dados/             cartas, missões, conceitos e rótulos
fontes/               Instrument Serif, Space Grotesk, JetBrains Mono (OFL)
assets/               ícones, favicon e thumbnail de compartilhamento
```

Para criar cartas ou missões, edite `js/dados/cartas.js` e `js/dados/missoes.js`; os comentários no topo de cada arquivo descrevem os campos.

## Créditos

Ideia, universo e identidade visual: **Marina Micas Jardim · Arte & Tecnologia**. Fontes sob SIL Open Font License (licenças em `fontes/`).
