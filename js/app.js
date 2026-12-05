/* --------------------------------------------------------------------------
   RPG das Linguagens de Programação · aplicação
   Telas: início, perfil, missões, cartas (deck), diário e batalha.
   -------------------------------------------------------------------------- */
import { cartas, cartaPorId, TAMANHO_DECK } from './dados/cartas.js';
import { missoes, missaoPorId, dificuldades } from './dados/missoes.js';
import { dominios, estados as defEstados, extras } from './dados/conceitos.js';
import { Batalha } from './motor.js';
import * as arm from './armazem.js';
import { recortarFoto } from './foto.js';
import { htmlCarta, htmlFicha, retrato, chipsDominio, esc } from './carta.js';
import { iniciarCampo } from './campo.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const movimentoReduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const largo = () => matchMedia('(min-width: 980px)').matches;
const espera = (ms) => new Promise((r) => setTimeout(r, movimentoReduzido ? Math.min(ms, 60) : ms));

const app = { foto: '', batalha: null, sel: null, feed: [], ocupado: false, pararCampo: null, instalar: null, rota: '' };
const palco = $('#palco');
const D = () => arm.dados();
const nomeJogador = () => D().perfil.nome || 'Você';

/* ======================================================================
   Utilidades de interface
   ====================================================================== */
function toast(texto, tipo = '') {
  const el = document.createElement('div');
  el.className = `toast ${tipo}`;
  el.setAttribute('role', 'status');
  el.innerHTML = texto;
  $('#toasts').append(el);
  setTimeout(() => el.classList.add('saindo'), 3600);
  setTimeout(() => el.remove(), 4200);
}

function abrirModal(html, { classe = '', aoFechar } = {}) {
  const dlg = document.createElement('dialog');
  dlg.className = `modal ${classe}`;
  dlg.innerHTML = `<button class="modal__x" type="button" data-fechar aria-label="Fechar">×</button><div class="modal__corpo">${html}</div>`;
  document.body.append(dlg);
  dlg.showModal();
  const fechar = () => { if (dlg.open) dlg.close(); };
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg || e.target.closest('[data-fechar]')) fechar();
  });
  dlg.addEventListener('close', () => { dlg.remove(); aoFechar?.(); }, { once: true });
  dlg.fechar = fechar;
  return dlg;
}

function confirmar(titulo, texto, rotuloOk = 'Confirmar') {
  return new Promise((ok) => {
    let resp = false;
    const dlg = abrirModal(
      `<h2 class="modal__titulo">${titulo}</h2><p class="modal__texto">${texto}</p>
       <div class="modal__acoes"><button class="botao botao--linha" data-fechar>Cancelar</button><button class="botao botao--perigo" data-ok>${rotuloOk}</button></div>`,
      { classe: 'modal--pequeno', aoFechar: () => ok(resp) }
    );
    $('[data-ok]', dlg).onclick = () => { resp = true; dlg.fechar(); };
  });
}

function cabecalho(num, titulo, intro = '') {
  return `<header class="secao__cab"><span class="secao__num">${num}</span><h1 class="secao__titulo">${titulo}</h1>${intro ? `<p class="secao__intro">${intro}</p>` : ''}</header>`;
}

function digitar(el) {
  const alvo = el.dataset.digitar;
  if (movimentoReduzido) return void (el.textContent = alvo);
  let i = 0;
  const passo = () => {
    el.textContent = alvo.slice(0, ++i);
    if (i < alvo.length) setTimeout(passo, 55 + Math.random() * 50);
  };
  setTimeout(passo, 500);
}

function revelar() {
  const els = $$('.revelar:not(.visivel)', palco);
  if (!('IntersectionObserver' in window) || movimentoReduzido) return els.forEach((e) => e.classList.add('visivel'));
  const io = new IntersectionObserver((ens) => ens.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('visivel'); io.unobserve(en.target); } }), { threshold: 0.08 });
  els.forEach((e) => io.observe(e));
}

/* ======================================================================
   Navegação
   ====================================================================== */
const rotas = { inicio: telaInicio, perfil: telaPerfil, missoes: telaMissoes, cartas: telaCartas, diario: telaDiario, batalha: telaBatalha };

function ir(rota) {
  if (location.hash !== '#/' + rota) location.hash = '#/' + rota;
  else render();
}

function render() {
  let rota = (location.hash.match(/^#\/(\w+)/) || [])[1] || 'inicio';
  if (!rotas[rota]) rota = 'inicio';
  if (rota === 'batalha' && !app.batalha) rota = 'missoes';
  if (app.rota === 'batalha' && rota !== 'batalha' && app.batalha && !app.batalha.fim) {
    // saiu da batalha pelo menu: a missão é abandonada
    app.batalha = null;
  }
  app.pararCampo?.();
  app.pararCampo = null;
  app.rota = rota;
  document.documentElement.dataset.tela = rota;
  $$('[data-rota]').forEach((a) => a.classList.toggle('ativo', a.dataset.rota === rota || (rota === 'batalha' && a.dataset.rota === 'missoes')));
  palco.innerHTML = '';
  rotas[rota]();
  palco.focus({ preventScroll: true });
  scrollTo(0, 0);
  revelar();
}

addEventListener('hashchange', render);

/* ======================================================================
   Início
   ====================================================================== */
function telaInicio() {
  const d = D();
  const vitorias = Object.values(d.missoes).filter((m) => m.vitorias).length;
  const veterano = d.config.onboarding;
  palco.innerHTML = `
    <section class="abertura" aria-labelledby="titulo-jogo">
      <canvas class="abertura__campo" aria-hidden="true"></canvas>
      <div class="abertura__texto">
        <div class="rpg__terminal" aria-hidden="true"><span class="rpg__prompt">&gt;</span> <span data-digitar="carregar_universo('linguagens')"></span><span class="cursor-texto">▌</span></div>
        <p class="rotulo"><span class="selo">Arte &amp; Tecnologia · experiência</span></p>
        <h1 id="titulo-jogo" class="abertura__titulo">
          <span class="palavra palavra--arte">rpg das</span>
          <span class="palavra palavra--tec">linguagens</span>
          <span class="sr">de programação</span>
        </h1>
        <p class="abertura__lema"><span>Aprender.</span> <span>Entender.</span> <span>Resolver.</span></p>
        <p class="abertura__conceito">Um universo em que as linguagens de programação são personagens. Cada uma tem personalidade, habilidades, forças e fraquezas inspiradas nas suas características técnicas e nos seus usos reais. As batalhas são problemas de verdade do mundo da programação, e só avança quem aprende, entende o código e resolve o desafio.</p>
        <div class="abertura__acoes">
          <button class="botao botao--cheio" data-acao="jogar">${veterano ? 'Continuar a jornada' : 'Começar a jornada'} <span class="seta" aria-hidden="true">→</span></button>
          <button class="botao botao--linha" data-acao="tutorial">Como jogar</button>
          <button class="botao botao--linha" data-acao="instalar" ${app.instalar ? '' : 'hidden'}>Instalar app</button>
        </div>
        ${veterano ? `<p class="abertura__status">${esc(nomeJogador())} · ${vitorias} de ${missoes.length} missões resolvidas · ${d.diario.length} conceitos no diário</p>` : ''}
      </div>
    </section>
    <section class="secao secao--home">
      <ul class="rpg__mecanicas">
        <li class="revelar" style="--i:0"><strong>Personagens fiéis</strong>Cada carta representa a linguagem como ela é, com suas virtudes e manias, e traz o seu retrato.</li>
        <li class="revelar" style="--i:1"><strong>Batalhas reais</strong>Os chefes são bugs, gargalos e incidentes que pessoas desenvolvedoras enfrentam de verdade.</li>
        <li class="revelar" style="--i:2"><strong>Aprender para avançar</strong>Toda jogada explica por que funcionou ou falhou no mundo real, e vai para o seu diário.</li>
        <li class="revelar" style="--i:3"><strong>Estratégia</strong>Escolher a linguagem certa para cada situação é o que vence o turno.</li>
      </ul>
      <div class="elenco revelar">
        <p class="rpg__instrucao">seu elenco inicial · com o seu rosto</p>
        <div class="elenco__trilho">${d.colecao.filter((id) => cartaPorId[id].tipo === 'linguagem').slice(0, 7).map((id) => htmlCarta(cartaPorId[id], { foto: app.foto, nome: nomeJogador(), modo: 'mini', attrs: `data-detalhe="${id}" role="button" tabindex="0"` })).join('')}</div>
      </div>
    </section>`;
  digitar($('[data-digitar]', palco));
  app.pararCampo = iniciarCampo($('.abertura__campo', palco), { reduzido: movimentoReduzido });
  $('[data-acao=jogar]', palco).onclick = () => (d.config.onboarding ? ir('missoes') : ir('perfil'));
  $('[data-acao=tutorial]', palco).onclick = () => abrirTutorial();
  $('[data-acao=instalar]', palco).onclick = instalarApp;
  ligarDetalhes(palco);
}

/* ======================================================================
   Perfil
   ====================================================================== */
function telaPerfil() {
  const d = D();
  const primeira = !d.config.onboarding;
  const exemplo = cartaPorId.python;
  palco.innerHTML = `
    <section class="secao secao--tela">
      ${cabecalho(primeira ? 'início' : '01', primeira ? 'Quem joga?' : 'Perfil', primeira ? 'Seu nome e sua foto vão estampar todas as cartas do seu deck. Tudo fica salvo só neste aparelho.' : 'Seu nome, sua foto e suas preferências. Tudo fica salvo só neste aparelho, e funciona sem internet.')}
      <div class="perfil">
        <form class="perfil__form" autocomplete="off">
          <label class="campo">
            <span class="campo__rotulo">Nome que aparece nas cartas</span>
            <input name="nome" maxlength="28" value="${esc(d.perfil.nome)}" placeholder="Como quer ser chamada(o)?" required>
          </label>
          <div class="campo">
            <span class="campo__rotulo">Foto do retrato</span>
            <div class="perfil__foto">
              ${retrato(app.foto, d.perfil.nome, { classe: 'perfil__retrato' })}
              <div class="perfil__fotoacoes">
                <label class="botao botao--linha botao--arquivo">Escolher foto<input type="file" accept="image/*" name="foto" hidden></label>
                ${app.foto ? '<button type="button" class="botao botao--mini botao--linha" data-acao="remover-foto">Remover foto</button>' : ''}
                <small>JPG, PNG ou WEBP. Você enquadra antes de salvar.</small>
              </div>
            </div>
          </div>
          <fieldset class="campo">
            <legend class="campo__rotulo">Dificuldade padrão</legend>
            <div class="opcoes-dif">
              ${Object.entries(dificuldades).map(([k, v]) => `<label class="opcao"><input type="radio" name="dif" value="${k}" ${d.config.dificuldade === k ? 'checked' : ''}><span><b>${v.nome}</b>${v.texto}</span></label>`).join('')}
            </div>
          </fieldset>
          <div class="perfil__acoes">
            <button class="botao botao--cheio" type="submit">${primeira ? 'Salvar e começar' : 'Salvar perfil'} <span class="seta" aria-hidden="true">→</span></button>
            ${primeira ? '' : '<button type="button" class="botao botao--linha" data-acao="tutorial">Rever tutorial</button>'}
          </div>
        </form>
        <aside class="perfil__previa">
          <p class="rotulo">prévia da sua carta</p>
          <div class="perfil__carta">${htmlCarta(exemplo, { foto: app.foto, nome: d.perfil.nome })}</div>
        </aside>
      </div>
      ${primeira ? '' : `
      <div class="perfil__extra">
        <div class="perfil__numeros">
          <div><b>${Object.values(d.missoes).filter((m) => m.vitorias).length}/${missoes.length}</b><span>missões resolvidas</span></div>
          <div><b>${d.colecao.length}/${cartas.length}</b><span>cartas na coleção</span></div>
          <div><b>${d.diario.length}</b><span>conceitos no diário</span></div>
          <div><b>${d.historico.length}</b><span>partidas registradas</span></div>
        </div>
        <div class="perfil__perigo">
          <button type="button" class="botao botao--linha" data-acao="instalar" ${app.instalar ? '' : 'hidden'}>Instalar app</button>
          <button type="button" class="botao botao--linha botao--perigo-linha" data-acao="zerar">Zerar progresso</button>
        </div>
      </div>`}
    </section>`;

  const form = $('form', palco);
  const atualizarPrevia = () => {
    $('.perfil__carta', palco).innerHTML = htmlCarta(exemplo, { foto: app.foto, nome: form.nome.value });
  };
  form.nome.addEventListener('input', atualizarPrevia);
  form.foto.addEventListener('change', async () => {
    const arq = form.foto.files[0];
    form.foto.value = '';
    if (!arq) return;
    try {
      const url = await recortarFoto(arq);
      if (!url) return;
      app.foto = url;
      await arm.salvarFoto(url);
      const nome = form.nome.value;
      arm.atualizar((s) => { if (nome.trim()) s.perfil.nome = nome.trim(); });
      telaPerfil();
      toast('Foto salva. Ela já aparece em todas as suas cartas.', 'ok');
    } catch {
      toast('Não foi possível abrir essa imagem. Tente outro arquivo.', 'erro');
    }
  });
  $('[data-acao=remover-foto]', palco)?.addEventListener('click', async () => {
    app.foto = '';
    await arm.apagarFoto();
    telaPerfil();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const nome = form.nome.value.trim();
    if (!nome) return form.nome.focus();
    arm.atualizar((s) => {
      s.perfil.nome = nome;
      s.config.dificuldade = form.dif.value;
      s.config.onboarding = true;
    });
    atualizarCabecalho();
    if (primeira) {
      ir('missoes');
      abrirTutorial();
    } else toast('Perfil salvo.', 'ok');
  });
  $('[data-acao=tutorial]', palco)?.addEventListener('click', () => abrirTutorial());
  $('[data-acao=instalar]', palco)?.addEventListener('click', instalarApp);
  $('[data-acao=zerar]', palco)?.addEventListener('click', async () => {
    if (await confirmar('Zerar progresso?', 'Missões, coleção, deck, diário e histórico voltam ao início. Seu nome e sua foto são mantidos. Isso não pode ser desfeito.', 'Zerar tudo')) {
      arm.zerarProgresso();
      toast('Progresso zerado. Uma nova jornada começa.');
      telaPerfil();
    }
  });
}

/* ======================================================================
   Tutorial
   ====================================================================== */
const passosTutorial = [
  { t: 'Um universo de linguagens', x: 'Cada carta é uma linguagem de programação ou uma prática de engenharia, com o <b>seu retrato</b>. Os chefes são problemas reais: picos de tráfego, vazamentos de memória, ataques de injeção, sistemas legados.' },
  { t: 'Leia a situação do turno', x: 'A cada turno, a ameaça mostra uma <b>situação real</b> e o que vai fazer ao fim do turno: dano à estabilidade e efeitos como <i>Dívida Técnica</i> ou <i>Race Condition</i>.' },
  { t: 'Escolha a ferramenta certa', x: 'Cada carta é forte em alguns <b>domínios</b> (concorrência, tipagem, banco de dados...). Se o domínio é o que a situação pede, a jogada é <b>ideal: impacto ×2</b>. Se é uma fraqueza da carta, rende <b>metade</b>. Acertar a fraqueza do chefe dá +25%.' },
  { t: 'Recursos', x: '<b>CPU</b> paga as cartas (começa em 3 e chega a 5). <b>Cobertura</b> absorve dano no turno. <b>Estabilidade</b> é a vida do seu sistema. E há o <b>prazo do sprint</b>: resolva antes que os turnos acabem.' },
  { t: 'Aprenda em cada jogada', x: 'Toda jogada explica <b>por que funcionou ou falhou no mundo real</b>. Conceitos, situações e linguagens vão para o seu <b>Diário</b>. No fim de cada missão, um resumo mostra o que você aprendeu.' },
  { t: 'Atalhos no computador', x: '<kbd>1</kbd>–<kbd>8</kbd> selecionam cartas, <kbd>Enter</kbd> joga a selecionada, <kbd>E</kbd> encerra o turno, <kbd>D</kbd> abre os detalhes e <kbd>Esc</kbd> cancela. No celular, toque na carta e toque em <b>Jogar</b> (ou toque duas vezes).' },
];

function abrirTutorial() {
  let i = 0;
  const dlg = abrirModal('<div class="tutorial"></div>', {
    classe: 'modal--tutorial',
    aoFechar: () => arm.atualizar((s) => (s.config.tutorialVisto = true)),
  });
  const caixa = $('.tutorial', dlg);
  const desenhar = () => {
    const p = passosTutorial[i];
    caixa.innerHTML = `
      <p class="rotulo">como jogar · ${String(i + 1).padStart(2, '0')}/${String(passosTutorial.length).padStart(2, '0')}</p>
      <h2 class="modal__titulo">${p.t}</h2>
      <p class="modal__texto">${p.x}</p>
      <div class="tutorial__pontos" aria-hidden="true">${passosTutorial.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
      <div class="modal__acoes">
        <button class="botao botao--linha" data-ant ${i === 0 ? 'disabled' : ''}>Voltar</button>
        <button class="botao botao--cheio" data-prox>${i === passosTutorial.length - 1 ? 'Entendi, vamos jogar' : 'Próximo'} <span class="seta" aria-hidden="true">→</span></button>
      </div>`;
    $('[data-ant]', caixa).onclick = () => { i--; desenhar(); };
    $('[data-prox]', caixa).onclick = () => { if (i === passosTutorial.length - 1) dlg.fechar(); else { i++; desenhar(); } };
  };
  desenhar();
}

/* ======================================================================
   Missões
   ====================================================================== */
const missaoLiberada = (idx) => idx === 0 || (D().missoes[missoes[idx - 1].id]?.vitorias || 0) > 0;
const estrelas = (n, total = 3) => `<span class="estrelas" aria-label="${n} de ${total} estrelas">${Array.from({ length: total }, (_, k) => `<i class="${k < n ? 'on' : ''}">★</i>`).join('')}</span>`;

function telaMissoes() {
  const d = D();
  palco.innerHTML = `
    <section class="secao secao--tela">
      ${cabecalho('02', 'Missões', 'Problemas reais de engenharia, do primeiro clique ao incidente mais grave do ano. Cada vitória libera novas cartas.')}
      <ol class="missoes">
        ${missoes.map((m, i) => {
          const livre = missaoLiberada(i);
          const reg = d.missoes[m.id];
          return `<li class="missao revelar ${livre ? '' : 'missao--trancada'} ${reg?.vitorias ? 'missao--feita' : ''} ${m.final ? 'missao--final' : ''}" style="--i:${i % 4}">
            <button type="button" class="missao__miolo" data-missao="${m.id}" ${livre ? '' : 'disabled aria-disabled="true"'}>
              <span class="missao__num">${String(i + 1).padStart(2, '0')}</span>
              <span class="missao__sigilo" aria-hidden="true">${livre ? esc(m.simbolo) : '?'}</span>
              <span class="missao__texto">
                <span class="missao__nome">${esc(m.nome)}</span>
                <span class="missao__resumo">${livre ? esc(m.resumo) : 'Resolva a missão anterior para liberar.'}</span>
                ${livre ? `<span class="missao__meta"><span>chefe · ${esc(m.chefe)}</span><span>prazo · ${m.prazo} turnos</span>${reg ? estrelas(reg.estrelas) : ''}</span>` : ''}
              </span>
              <span class="seta" aria-hidden="true">${livre ? '→' : '⌁'}</span>
            </button>
          </li>`;
        }).join('')}
      </ol>
    </section>`;
  $$('[data-missao]', palco).forEach((b) => (b.onclick = () => abrirBriefing(b.dataset.missao)));
}

function abrirBriefing(id) {
  const m = missaoPorId[id];
  const d = D();
  const idx = missoes.indexOf(m);
  const dlg = abrirModal(`
    <p class="rotulo">missão ${String(idx + 1).padStart(2, '0')} · briefing</p>
    <h2 class="modal__titulo">${esc(m.nome)}</h2>
    <p class="briefing__contexto">${esc(m.contexto)}</p>
    <div class="briefing__grade">
      <div><span class="briefing__k">chefe</span><span class="briefing__v">${esc(m.simbolo)} ${esc(m.chefe)}</span></div>
      <div><span class="briefing__k">severidade</span><span class="briefing__v">${m.severidade}</span></div>
      <div><span class="briefing__k">prazo do sprint</span><span class="briefing__v">${m.prazo} turnos</span></div>
    </div>
    ${m.fraquezas.length ? `<p class="briefing__k">pontos fracos do chefe (+25%)</p><p class="chips">${chipsDominio(m.fraquezas)}</p>` : '<p class="briefing__k">pontos fracos</p><p class="modal__texto">Nenhum. Este incidente mistura todas as frentes.</p>'}
    <p class="briefing__k">situações que você vai enfrentar</p>
    <ol class="briefing__situacoes">${m.ameacas.map((a) => `<li>${esc(a.titulo)}</li>`).join('')}</ol>
    ${m.recompensa.length ? `<p class="briefing__k">recompensa</p><div class="briefing__recompensa">${m.recompensa.map((rid) => htmlCarta(cartaPorId[rid], { foto: app.foto, nome: nomeJogador(), modo: 'mini' })).join('')}</div>` : ''}
    <fieldset class="campo">
      <legend class="briefing__k">dificuldade</legend>
      <div class="opcoes-dif opcoes-dif--linha">
        ${Object.entries(dificuldades).map(([k, v]) => `<label class="opcao opcao--compacta"><input type="radio" name="dif-briefing" value="${k}" ${d.config.dificuldade === k ? 'checked' : ''}><span><b>${v.nome}</b></span></label>`).join('')}
      </div>
      <p class="modal__texto modal__texto--mini" data-dif-texto>${dificuldades[d.config.dificuldade].texto}</p>
    </fieldset>
    <p class="briefing__k">seu deck (${d.deck.length})</p>
    <p class="briefing__deck">${d.deck.map((cid) => `<span class="chip" style="--cor:${cartaPorId[cid].cor}">${esc(cartaPorId[cid].nome)}</span>`).join('')}</p>
    <div class="modal__acoes">
      <button class="botao botao--linha" data-acao="deck">Ajustar deck</button>
      <button class="botao botao--cheio" data-acao="iniciar">Iniciar batalha <span class="seta" aria-hidden="true">→</span></button>
    </div>`, { classe: 'modal--briefing' });
  $$('input[name=dif-briefing]', dlg).forEach((r) => r.addEventListener('change', () => ($('[data-dif-texto]', dlg).textContent = dificuldades[r.value].texto)));
  $('[data-acao=deck]', dlg).onclick = () => { dlg.fechar(); ir('cartas'); };
  $('[data-acao=iniciar]', dlg).onclick = () => {
    const dif = $('input[name=dif-briefing]:checked', dlg).value;
    arm.atualizar((s) => (s.config.dificuldade = dif));
    dlg.fechar();
    iniciarBatalha(id, dif);
  };
}

/* ======================================================================
   Cartas e deck
   ====================================================================== */
let filtroCartas = 'todas';

function telaCartas() {
  const d = D();
  const ondeDesbloqueia = (id) => missoes.find((m) => m.recompensa.includes(id));
  const lista = cartas.filter((c) => filtroCartas === 'todas' || (filtroCartas === 'linguagem' ? c.tipo === 'linguagem' : c.tipo !== 'linguagem'));
  palco.innerHTML = `
    <section class="secao secao--tela">
      ${cabecalho('03', 'Cartas', `Monte um deck com exatamente ${TAMANHO_DECK} cartas. Misture linguagens e práticas para cobrir diferentes problemas. Toque numa carta para estudar sua ficha completa.`)}
      <div class="deck">
        <div class="deck__cab">
          <p class="rotulo">seu deck · <b class="deck__conta ${d.deck.length === TAMANHO_DECK ? 'ok' : ''}">${d.deck.length}/${TAMANHO_DECK}</b></p>
          <p class="deck__cobertura">${resumoCobertura(d.deck)}</p>
        </div>
        <div class="deck__trilho">
          ${d.deck.map((id) => `<div class="deck__slot">${htmlCarta(cartaPorId[id], { foto: app.foto, nome: nomeJogador(), modo: 'mini', attrs: `data-detalhe="${id}" role="button" tabindex="0"` })}<button class="deck__tirar" data-tirar="${id}" aria-label="Tirar ${esc(cartaPorId[id].nome)} do deck">−</button></div>`).join('')}
          ${Array.from({ length: Math.max(0, TAMANHO_DECK - d.deck.length) }, () => '<div class="deck__slot deck__slot--vazio"><span>vazio</span></div>').join('')}
        </div>
      </div>
      <div class="filtros" role="tablist" aria-label="Filtrar cartas">
        ${[['todas', 'Todas'], ['linguagem', 'Linguagens'], ['pratica', 'Práticas']].map(([k, r]) => `<button role="tab" aria-selected="${filtroCartas === k}" class="filtro ${filtroCartas === k ? 'ativo' : ''}" data-filtro="${k}">${r}</button>`).join('')}
        <span class="filtros__conta">${d.colecao.length} de ${cartas.length} desbloqueadas</span>
      </div>
      <div class="colecao">
        ${lista.map((c, i) => {
          if (!d.colecao.includes(c.id)) {
            const m = ondeDesbloqueia(c.id);
            return `<div class="colecao__item colecao__item--trancado revelar" style="--i:${i % 4}"><div class="cartaj cartaj--trancada" style="--cor:#5a5f72"><span class="cartaj__sigilo">?</span><span class="cartaj__nome">${esc(c.nome)}</span><span class="cartaj__classe">bloqueada</span><span class="cartaj__resumo">Vença a missão “${esc(m?.nome || '')}” para liberar.</span></div></div>`;
          }
          const noDeck = d.deck.includes(c.id);
          return `<div class="colecao__item revelar ${noDeck ? 'no-deck' : ''}" style="--i:${i % 4}">
            ${htmlCarta(c, { foto: app.foto, nome: nomeJogador(), attrs: `data-detalhe="${c.id}" role="button" tabindex="0" aria-label="Ver ficha de ${esc(c.nome)}"` })}
            <button class="botao botao--mini ${noDeck ? 'botao--cheio' : 'botao--linha'}" data-alternar="${c.id}">${noDeck ? '✓ No deck' : '+ Adicionar ao deck'}</button>
          </div>`;
        }).join('')}
      </div>
    </section>`;
  $$('[data-filtro]', palco).forEach((b) => (b.onclick = () => { filtroCartas = b.dataset.filtro; telaCartas(); revelar(); }));
  $$('[data-tirar]', palco).forEach((b) => (b.onclick = () => alternarDeck(b.dataset.tirar)));
  $$('[data-alternar]', palco).forEach((b) => (b.onclick = () => alternarDeck(b.dataset.alternar)));
  ligarDetalhes(palco);
}

function resumoCobertura(deck) {
  const conta = {};
  deck.forEach((id) => cartaPorId[id].tags.forEach((t) => (conta[t] = (conta[t] || 0) + 1)));
  const top = Object.entries(conta).sort((a, b) => b[1] - a[1]);
  const faltam = Object.keys(dominios).filter((t) => !conta[t] && t !== 'mobile');
  return `Cobre: ${top.slice(0, 6).map(([t, n]) => `${dominios[t].nome} ×${n}`).join(' · ')}${faltam.length ? `<br><span class="deck__falta">Sem cobertura: ${faltam.map((t) => dominios[t].nome).join(', ')}</span>` : ''}`;
}

function alternarDeck(id) {
  const d = D();
  if (d.deck.includes(id)) {
    arm.atualizar((s) => (s.deck = s.deck.filter((x) => x !== id)));
  } else {
    if (d.deck.length >= TAMANHO_DECK) return toast(`O deck já tem ${TAMANHO_DECK} cartas. Tire uma antes de adicionar outra.`, 'erro');
    arm.atualizar((s) => s.deck.push(id));
  }
  const y = scrollY;
  telaCartas();
  $$('.revelar', palco).forEach((e) => e.classList.add('visivel'));
  scrollTo(0, y);
}

function ligarDetalhes(raiz) {
  $$('[data-detalhe]', raiz).forEach((el) => {
    const abrir = () => abrirDetalhe(el.dataset.detalhe);
    el.addEventListener('click', abrir);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(); } });
  });
}

function abrirDetalhe(id, extra = '') {
  const c = cartaPorId[id];
  arm.desbloquearConceitos(D().colecao.includes(id) ? ['carta:' + id] : []);
  return abrirModal(`<div class="detalhe"><div class="detalhe__carta">${htmlCarta(c, { foto: app.foto, nome: nomeJogador(), ...extra })}</div>${htmlFicha(c)}</div>`, { classe: 'modal--detalhe' });
}

/* ======================================================================
   Diário de aprendizado
   ====================================================================== */
let abaDiario = 'conceitos';

function todasAmeacas() {
  const vistas = new Set();
  const out = [];
  for (const m of missoes) for (const a of m.ameacas) if (!vistas.has(a.id)) { vistas.add(a.id); out.push({ ...a, missao: m }); }
  return out;
}

function telaDiario() {
  const d = D();
  const tem = (k) => d.diario.includes(k);
  const ameacas = todasAmeacas();
  const totalConceitos = Object.keys(defEstados).length + Object.keys(dominios).length + Object.keys(extras).length + ameacas.length + cartas.length;
  const bloqueado = (titulo = 'Ainda não descoberto') => `<li class="verbete verbete--trancado"><span class="verbete__titulo">${titulo}</span><span class="verbete__texto">Aparece quando você o encontrar em batalha.</span></li>`;
  const verbete = (titulo, texto, meta = '', cls = '') => `<li class="verbete ${cls}"><span class="verbete__titulo">${titulo}</span>${meta ? `<span class="verbete__meta">${meta}</span>` : ''}<span class="verbete__texto">${texto}</span></li>`;

  let corpo = '';
  if (abaDiario === 'conceitos') {
    corpo = `
      <h2 class="diario__sub">Recursos</h2>
      <ul class="verbetes">${Object.entries(extras).map(([k, v]) => (tem('extra:' + k) ? verbete(esc(v.nome), esc(v.texto)) : bloqueado())).join('')}</ul>
      <h2 class="diario__sub">Estados: buffs e debuffs</h2>
      <ul class="verbetes">${Object.entries(defEstados).map(([k, v]) => (tem('estado:' + k) ? verbete(`<span class="estado-ico estado-ico--${v.tipo}">${v.icone}</span> ${esc(v.nome)}`, `${esc(v.texto)}<em>No jogo: ${esc(v.efeito)}</em>`, v.tipo === 'buff' ? 'benefício' : 'problema') : bloqueado())).join('')}</ul>
      <h2 class="diario__sub">Domínios técnicos</h2>
      <ul class="verbetes">${Object.entries(dominios).map(([k, v]) => (tem('dominio:' + k) ? verbete(esc(v.nome), esc(v.texto)) : bloqueado())).join('')}</ul>`;
  } else if (abaDiario === 'situacoes') {
    corpo = missoes.filter((m) => !m.final).map((m) => `
      <h2 class="diario__sub">${esc(m.nome)}</h2>
      <ul class="verbetes">${m.ameacas.map((a) => (tem('ameaca:' + a.id)
        ? verbete(esc(a.conceito.titulo), `${esc(a.conceito.texto)}<em>Situação: ${esc(a.situacao)}</em><em>O que resolve: ${esc(a.licao)}</em>`, `${esc(a.titulo)} · pede ${a.favorece.map((t) => dominios[t].nome).join(', ')}`)
        : bloqueado())).join('')}</ul>`).join('');
  } else if (abaDiario === 'cartas') {
    corpo = `<ul class="verbetes verbetes--cartas">${cartas.map((c) => (d.colecao.includes(c.id)
      ? `<li class="verbete verbete--carta" style="--cor:${c.cor}"><button type="button" data-detalhe="${c.id}"><span class="verbete__sigilo">${esc(c.simbolo)}</span><span class="verbete__titulo">${esc(c.nome)}</span><span class="verbete__meta">${esc(c.classe)} · ${esc(c.paradigma)}</span><span class="verbete__texto">${esc(c.resumo)}</span></button></li>`
      : bloqueado(esc(c.nome)))).join('')}</ul>`;
  } else {
    corpo = d.historico.length
      ? `<div class="tabela-rolagem"><table class="historico"><thead><tr><th>Quando</th><th>Missão</th><th>Nível</th><th>Resultado</th><th>Precisão</th><th>Turnos</th></tr></thead><tbody>
        ${d.historico.map((h) => `<tr><td>${new Date(h.data).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</td><td>${esc(missaoPorId[h.missao]?.nome || h.missao)}</td><td>${esc(dificuldades[h.dificuldade]?.nome || '')}</td><td>${h.resultado === 'vitoria' ? `<span class="ok">vitória</span> ${estrelas(h.estrelas)}` : '<span class="falha">derrota</span>'}</td><td>${h.precisao}%</td><td>${h.turnos}/${h.prazo}</td></tr>`).join('')}
        </tbody></table></div>`
      : '<p class="vazio">Nenhuma partida ainda. Suas batalhas aparecem aqui, com precisão técnica e resultado.</p>';
  }

  palco.innerHTML = `
    <section class="secao secao--tela">
      ${cabecalho('04', 'Diário', `Tudo o que você aprendeu nas batalhas. <b>${d.diario.filter((k) => !k.startsWith('carta:')).length + d.colecao.length}</b> de ${totalConceitos} verbetes descobertos.`)}
      <div class="filtros" role="tablist" aria-label="Seções do diário">
        ${[['conceitos', 'Conceitos'], ['situacoes', 'Situações reais'], ['cartas', 'Linguagens e práticas'], ['historico', 'Histórico']].map(([k, r]) => `<button role="tab" aria-selected="${abaDiario === k}" class="filtro ${abaDiario === k ? 'ativo' : ''}" data-aba="${k}">${r}</button>`).join('')}
      </div>
      <div class="diario">${corpo}</div>
    </section>`;
  $$('[data-aba]', palco).forEach((b) => (b.onclick = () => { abaDiario = b.dataset.aba; telaDiario(); }));
  ligarDetalhes(palco);
}

/* ======================================================================
   Batalha
   ====================================================================== */
function iniciarBatalha(id, dif) {
  const d = D();
  if (d.deck.length !== TAMANHO_DECK) {
    toast(`Seu deck precisa ter ${TAMANHO_DECK} cartas.`, 'erro');
    return ir('cartas');
  }
  app.batalha = new Batalha({ missao: missaoPorId[id], deck: d.deck, dificuldade: dif });
  app.sel = null;
  app.feed = [{ rotulo: 'info', titulo: 'Sala de guerra aberta', texto: `${missaoPorId[id].contexto} Leia a situação do turno e escolha cartas cujos domínios resolvem esse problema.` }];
  app.batalha.drenarEventos();
  arm.desbloquearConceitos(['extra:cpu', 'extra:sprint', 'extra:estabilidade', 'ameaca:' + app.batalha.ameaca.id]);
  ir('batalha');
}

function telaBatalha() {
  const b = app.batalha;
  palco.innerHTML = `
    <section class="batalha" aria-label="Batalha: ${esc(b.missao.nome)}">
      <div class="batalha__inimigo painel" data-regiao="inimigo"></div>
      <div class="batalha__ameaca painel" data-regiao="ameaca"></div>
      <div class="batalha__feed painel" data-regiao="feed" aria-live="polite"></div>
      <div class="batalha__jogador painel" data-regiao="jogador"></div>
      <div class="batalha__inspetor" data-regiao="inspetor"></div>
      <div class="batalha__base">
        <div class="hud" data-regiao="hud" aria-hidden="true"></div>
        <div class="mao" data-regiao="mao" role="list" aria-label="Sua mão"></div>
        <div class="batalha__acoes">
          <button class="botao botao--linha botao--mini" data-acao="menu" aria-label="Opções da batalha">⋯</button>
          <span class="batalha__pilhas" data-regiao="pilhas"></span>
          <button class="botao botao--cheio botao--turno" data-acao="turno">Encerrar turno <kbd>E</kbd></button>
        </div>
      </div>
    </section>`;
  $('[data-acao=turno]', palco).onclick = encerrarTurno;
  $('[data-acao=menu]', palco).onclick = menuBatalha;
  atualizarBatalha();
}

const chipsEstados = (alvo) =>
  Object.entries(alvo.estados)
    .map(([k, q]) => {
      const e = defEstados[k];
      return `<button type="button" class="estado estado--${e.tipo}" data-estado="${k}" title="${esc(e.nome)}: ${esc(e.efeito)}"><span aria-hidden="true">${e.icone}</span>${esc(e.nome)}<b>${q}</b></button>`;
    })
    .join('');

function intencao(b, am) {
  const dano = Math.round(am.acao.dano * b.dif.danoBoss);
  const efs = Object.entries(am.acao.jogador || {}).map(([k, q]) => `+${q} ${defEstados[k].nome}`);
  return `<span class="intencao"><span class="intencao__dano">⚔ ${dano}</span>${efs.map((t) => `<span class="intencao__ef">${esc(t)}</span>`).join('')}</span>`;
}

function atualizarBatalha() {
  const b = app.batalha;
  if (!b) return;
  const j = b.jogador, ini = b.inimigo, am = b.ameaca;
  const reg = (n) => $(`[data-regiao=${n}]`, palco);

  const pctIni = (ini.vida / ini.vidaMax) * 100;
  reg('inimigo').innerHTML = `
    <div class="inimigo__cab">
      <span class="inimigo__sigilo" aria-hidden="true">${esc(b.missao.simbolo)}</span>
      <div class="inimigo__id"><p class="rotulo">chefe · ${esc(b.dif.nome)}</p><h2 class="inimigo__nome">${esc(ini.nome)}</h2></div>
      <div class="sprint" title="Prazo do sprint"><span>turno</span><b>${b.turno}<small>/${b.prazo}</small></b></div>
    </div>
    <div class="medidor medidor--sev" role="meter" aria-label="Severidade" aria-valuemin="0" aria-valuemax="${ini.vidaMax}" aria-valuenow="${ini.vida}">
      <span class="medidor__rot">severidade</span><span class="medidor__barra"><i style="width:${pctIni}%"></i></span><b>${ini.vida}/${ini.vidaMax}</b>
    </div>
    <div class="estados">${chipsEstados(ini)}${b.missao.fraquezas.length ? `<span class="fraq-chefe">fraco em ${b.missao.fraquezas.map((t) => dominios[t].nome).join(' · ')}</span>` : ''}</div>`;

  const dicas = b.mostraDicas();
  reg('ameaca').innerHTML = `
    <p class="ameaca__rot">⚠ situação do turno ${b.turno}</p>
    <h3 class="ameaca__titulo">${esc(am.titulo)}</h3>
    <p class="ameaca__texto">${esc(am.situacao)}</p>
    <div class="ameaca__rodape">
      <span class="ameaca__quando">ao encerrar o turno: <b>${esc(am.acao.texto)}</b></span>
      ${intencao(b, am)}
    </div>
    ${dicas ? `<p class="ameaca__pede"><span>pede</span>${chipsDominio(am.favorece, 'chip--pede')}</p>` : ''}
    ${b.est(j, 'observavel') > 0 ? `<p class="ameaca__proxima">◉ próxima: <b>${esc(b.proximaAmeaca.titulo)}</b> · pede ${b.proximaAmeaca.favorece.map((t) => dominios[t].nome).join(', ')}</p>` : ''}`;

  const pctJ = (j.vida / j.vidaMax) * 100;
  reg('jogador').innerHTML = `
    <div class="jogador__cab">
      ${retrato(app.foto, nomeJogador(), { classe: 'jogador__retrato' })}
      <div><p class="rotulo">seu sistema</p><p class="jogador__nome">${esc(nomeJogador())}</p></div>
      <div class="cobertura ${j.cobertura ? 'on' : ''}" title="Cobertura: absorve dano neste turno"><span aria-hidden="true">◈</span><b>${j.cobertura}</b><small>cobertura</small></div>
    </div>
    <div class="medidor medidor--vida ${pctJ < 35 ? 'critico' : ''}" role="meter" aria-label="Estabilidade" aria-valuemin="0" aria-valuemax="${j.vidaMax}" aria-valuenow="${j.vida}">
      <span class="medidor__rot">estabilidade</span><span class="medidor__barra"><i style="width:${pctJ}%"></i></span><b>${j.vida}/${j.vidaMax}</b>
    </div>
    <div class="cpu" aria-label="CPU: ${j.energia} de ${j.energiaMax}"><span class="medidor__rot">cpu</span>${Array.from({ length: Math.max(j.energiaMax, j.energia) }, (_, k) => `<i class="${k < j.energia ? 'on' : ''}"></i>`).join('')}<b>${j.energia}/${j.energiaMax}</b></div>
    <div class="estados">${chipsEstados(j) || '<span class="estados__vazio">sem estados ativos</span>'}</div>`;

  reg('feed').innerHTML = `
    <p class="rotulo">por que funcionou (ou não) no mundo real</p>
    <ol class="feed">${app.feed.slice(-12).reverse().map((f, k) => `
      <li class="feed__item feed__item--${f.rotulo} ${k === 0 ? 'novo' : ''}">
        ${f.carta ? `<span class="feed__sig" style="--cor:${cartaPorId[f.carta].cor}">${esc(cartaPorId[f.carta].simbolo)}</span>` : ''}
        <div><p class="feed__tit">${esc(f.titulo)}${f.numeros ? ` <span class="feed__num">${f.numeros}</span>` : ''}</p><p class="feed__txt">${esc(f.texto)}</p>${f.extra ? `<p class="feed__extra">${esc(f.extra)}</p>` : ''}</div>
      </li>`).join('')}</ol>`;

  reg('mao').innerHTML = b.mao.map((inst, k) => {
    const c = cartaPorId[inst.id];
    const prev = dicas ? b.prever(inst.id) : null;
    const pode = b.podeJogar(inst);
    return `<div class="mao__slot ${app.sel === inst.uid ? 'sel' : ''} ${pode ? '' : 'indisponivel'}" role="listitem" style="--k:${k}; --n:${b.mao.length}">
      <button type="button" class="mao__carta" data-uid="${inst.uid}" aria-pressed="${app.sel === inst.uid}" aria-label="${k + 1}. ${esc(c.nome)}, custo ${b.custoDe(inst)}. ${esc(c.acao.texto)}${pode ? '' : ' Indisponível.'}">
        ${htmlCarta(c, { foto: app.foto, nome: nomeJogador(), modo: 'mao', previsao: prev, custo: b.custoDe(inst), travada: inst.travada })}
        <span class="mao__tecla" aria-hidden="true">${k + 1}</span>
      </button>
    </div>`;
  }).join('') || '<p class="mao__vazia">Mão vazia. Encerre o turno para comprar novas cartas.</p>';
  reg('hud').innerHTML = `
    <span class="hud__item hud__vida ${pctJ < 35 ? 'critico' : ''}"><span class="medidor__barra"><i style="width:${pctJ}%"></i></span><b>${j.vida}</b></span>
    <span class="hud__item hud__cpu">${Array.from({ length: Math.max(j.energiaMax, j.energia) }, (_, k) => `<i class="${k < j.energia ? 'on' : ''}"></i>`).join('')}<b>${j.energia}</b></span>
    <span class="hud__item hud__cob ${j.cobertura ? 'on' : ''}">◈ <b>${j.cobertura}</b></span>
    ${Object.keys(j.estados).length ? `<span class="hud__item hud__est">${Object.entries(j.estados).map(([k, q]) => `<span class="${defEstados[k].tipo}">${defEstados[k].icone}${q}</span>`).join('')}</span>` : ''}`;
  reg('pilhas').innerHTML = `<span title="Pilha de compra">compra ${b.compra.length}</span><span title="Descarte">descarte ${b.descarte.length}</span>`;

  $$('.mao__carta', palco).forEach((el) => {
    el.onclick = () => selecionar(+el.dataset.uid, true);
    el.ondblclick = () => jogarCarta(+el.dataset.uid);
  });
  $$('[data-estado]', palco).forEach((el) => (el.onclick = () => {
    const e = defEstados[el.dataset.estado];
    abrirModal(`<p class="rotulo">${e.tipo === 'buff' ? 'benefício' : 'problema'}</p><h2 class="modal__titulo">${e.icone} ${esc(e.nome)}</h2><p class="modal__texto"><b>No jogo:</b> ${esc(e.efeito)}</p><p class="modal__texto">${esc(e.texto)}</p>`, { classe: 'modal--pequeno' });
  }));
  desenharInspetor();
  const btn = $('[data-acao=turno]', palco);
  if (btn) btn.disabled = app.ocupado || !!b.fim;
}

function desenharInspetor() {
  const b = app.batalha;
  const reg = $('[data-regiao=inspetor]', palco);
  const inst = b.mao.find((x) => x.uid === app.sel);
  if (!inst) {
    reg.classList.remove('aberto');
    reg.innerHTML = largo() ? `<div class="inspetor__vazio"><p class="rotulo">inspetor</p><p>Selecione uma carta para ver a ação completa, a fraqueza e o resumo técnico. Clique duas vezes ou pressione <kbd>Enter</kbd> para jogar.</p></div>` : '';
    return;
  }
  const c = cartaPorId[inst.id];
  const pode = b.podeJogar(inst);
  const prev = b.mostraDicas() ? b.prever(inst.id) : null;
  const motivo = inst.travada ? 'Travada por deadlock neste turno' : !pode ? `CPU insuficiente (precisa de ${b.custoDe(inst)})` : '';
  reg.classList.add('aberto');
  reg.innerHTML = `
    <div class="inspetor">
      <button class="inspetor__fechar" type="button" data-acao="fechar-insp" aria-label="Fechar">×</button>
      <div class="inspetor__carta">${htmlCarta(c, { foto: app.foto, nome: nomeJogador(), previsao: prev, custo: b.custoDe(inst) })}</div>
      <div class="inspetor__acoes">
        <button class="botao botao--linha botao--mini" data-acao="ficha">Ficha completa <kbd>D</kbd></button>
        <button class="botao botao--cheio" data-acao="jogar" ${pode ? '' : 'disabled'}>${pode ? `Jogar · ${b.custoDe(inst)} CPU` : esc(motivo)} ${pode ? '<kbd>Enter</kbd>' : ''}</button>
      </div>
    </div>`;
  $('[data-acao=jogar]', reg).onclick = () => jogarCarta(inst.uid);
  $('[data-acao=ficha]', reg).onclick = () => abrirDetalhe(inst.id);
  $('[data-acao=fechar-insp]', reg).onclick = () => { app.sel = null; atualizarBatalha(); };
}

function selecionar(uid, doClique = false) {
  if (app.ocupado || app.batalha?.fim) return;
  if (doClique && app.sel === uid && !largo()) return jogarCarta(uid); // segundo toque joga
  app.sel = app.sel === uid && doClique ? null : uid;
  atualizarBatalha();
}

function flutuar(regiao, texto, cls) {
  const alvo = $(`[data-regiao=${regiao}]`, palco);
  if (!alvo) return;
  const el = document.createElement('span');
  el.className = `flutuante ${cls}`;
  el.textContent = texto;
  el.style.left = 35 + Math.random() * 30 + '%';
  alvo.append(el);
  setTimeout(() => el.remove(), 1400);
}

function tremer(regiao) {
  const el = $(`[data-regiao=${regiao}]`, palco);
  if (!el || movimentoReduzido) return;
  el.classList.remove('tremer');
  void el.offsetWidth;
  el.classList.add('tremer');
}

function jogarCarta(uid) {
  const b = app.batalha;
  if (!b || app.ocupado || b.fim) return;
  const r = b.jogar(uid);
  if (!r) return;
  if (r.erro) return toast(r.erro, 'erro');
  app.sel = null;
  processarEventos();
}

async function encerrarTurno() {
  const b = app.batalha;
  if (!b || app.ocupado || b.fim) return;
  app.ocupado = true;
  app.sel = null;
  b.encerrarTurno();
  await processarEventos(true);
  app.ocupado = false;
  atualizarBatalha();
}

async function processarEventos(sequencial = false) {
  const b = app.batalha;
  const evs = b.drenarEventos();
  let fim = null;
  const novos = [];
  for (const ev of evs) {
    if (ev.tipo === 'jogada') {
      const c = cartaPorId[ev.carta];
      const nums = [ev.dano ? `✦ ${ev.dano}${ev.golpes > 1 ? ` (${ev.golpes}×)` : ''}` : '', ev.bloqueio ? `◈ ${ev.bloqueio}` : '', ev.cura ? `♥ ${ev.cura}` : ''].filter(Boolean).join(' · ');
      const extra = [ev.sinergia, ...(ev.extras || []), ev.risco].filter(Boolean).join(' · ');
      app.feed.push({ carta: ev.carta, rotulo: ev.rotulo, titulo: `${c.nome} · ${ev.titulo}`, texto: ev.texto, numeros: nums, extra });
      atualizarBatalha();
      if (ev.falhou) { flutuar('jogador', 'falhou', 'flutuante--falha'); continue; }
      if (ev.dano) { flutuar('inimigo', `-${ev.dano}`, `flutuante--dano flutuante--${ev.rotulo}`); tremer('inimigo'); }
      if (ev.bloqueio) flutuar('jogador', `+${ev.bloqueio} ◈`, 'flutuante--bloqueio');
      if (ev.cura) flutuar('jogador', `+${ev.cura} ♥`, 'flutuante--cura');
      if (ev.risco) flutuar('jogador', 'efeito colateral', 'flutuante--falha');
    } else if (ev.tipo === 'ameaca') {
      const am = ev.ameaca;
      let texto;
      if (ev.contido) texto = 'A ação foi anulada: o problema ficou isolado no contêiner.';
      else texto = `${am.acao.texto}: ${ev.dano} de dano${ev.absorvido ? ` (${ev.absorvido} absorvidos pela cobertura)` : ''}.${ev.aplicados.length ? ` Aplicou ${ev.aplicados.map((e) => defEstados[e].nome).join(', ')}.` : ''}${ev.bloqueados.length ? ` O Escudo de Tipos anulou ${ev.bloqueados.map((e) => defEstados[e].nome).join(', ')}.` : ''}`;
      app.feed.push({ rotulo: 'ameaca', titulo: `${b.inimigo.nome} agiu`, texto });
      novos.push(...ev.aplicados.map((e) => 'estado:' + e));
      atualizarBatalha();
      if (ev.dano) { flutuar('jogador', `-${ev.dano}`, 'flutuante--recebido'); tremer('jogador'); }
      if (sequencial) await espera(650);
    } else if (ev.tipo === 'leak') {
      app.feed.push({ rotulo: 'ameaca', titulo: 'Memory Leak', texto: `A memória vazada consumiu ${ev.valor} de estabilidade. Sem correção, o vazamento cresce a cada turno.` });
      atualizarBatalha();
      flutuar('jogador', `-${ev.valor} ⌇`, 'flutuante--recebido');
      if (sequencial) await espera(400);
    } else if (ev.tipo === 'deadlock') {
      toast(`Deadlock: ${cartaPorId[ev.carta].nome} ficou travada neste turno.`, 'erro');
    } else if (ev.tipo === 'turno') {
      novos.push('ameaca:' + ev.ameaca.id);
      app.feed.push({ rotulo: 'info', titulo: `Turno ${ev.turno} · ${ev.ameaca.titulo}`, texto: b.mostraDicas() ? `${ev.ameaca.situacao}` : `${ev.ameaca.situacao} Que domínio resolve isso?` });
    } else if (ev.tipo === 'fim') fim = ev;
  }
  arm.desbloquearConceitos(novos);
  atualizarBatalha();
  if (fim) {
    await espera(700);
    mostrarResultado();
  }
}

function menuBatalha() {
  const dlg = abrirModal(`
    <p class="rotulo">pausa</p>
    <h2 class="modal__titulo">${esc(app.batalha.missao.nome)}</h2>
    <p class="modal__texto">${esc(app.batalha.missao.contexto)}</p>
    <div class="modal__acoes modal__acoes--coluna">
      <button class="botao botao--cheio" data-fechar>Voltar à batalha</button>
      <button class="botao botao--linha" data-acao="tutorial">Como jogar</button>
      <button class="botao botao--linha botao--perigo-linha" data-acao="desistir">Abandonar missão</button>
    </div>`, { classe: 'modal--pequeno' });
  $('[data-acao=tutorial]', dlg).onclick = () => { dlg.fechar(); abrirTutorial(); };
  $('[data-acao=desistir]', dlg).onclick = () => {
    dlg.fechar();
    app.batalha.desistir();
    processarEventos();
  };
}

function textoConceito(k) {
  const [tipo, id] = k.split(':');
  if (tipo === 'estado') return [defEstados[id].nome, defEstados[id].texto];
  if (tipo === 'dominio') return [dominios[id].nome, dominios[id].texto];
  if (tipo === 'extra') return [extras[id].nome, extras[id].texto];
  if (tipo === 'ameaca') { const a = todasAmeacas().find((x) => x.id === id); return a ? [a.conceito.titulo, a.conceito.texto] : null; }
  if (tipo === 'carta') return [cartaPorId[id].nome, cartaPorId[id].resumo];
  return null;
}

function mostrarResultado() {
  const b = app.batalha;
  const r = b.resumo();
  const { novasCartas, novosConceitos } = arm.registrarPartida(r, b.missao.recompensa);
  const venceu = r.resultado === 'vitoria';
  // o que foi aprendido: situações enfrentadas + conceitos novos
  const situacoes = [...new Set(r.conceitos.filter((k) => k.startsWith('ameaca:')))].map((k) => todasAmeacas().find((a) => a.id === k.split(':')[1])).filter(Boolean);
  const outros = novosConceitos.filter((k) => !k.startsWith('ameaca:') && !k.startsWith('carta:')).map(textoConceito).filter(Boolean);
  const melhores = r.melhores.map((m) => `<li><b>${esc(cartaPorId[m.carta].nome)}</b> contra “${esc(todasAmeacas().find((a) => a.id === m.ameaca)?.titulo || '')}”: ${esc(cartaPorId[m.carta].porque[m.tag] || '')}</li>`).join('');
  const proxIdx = missoes.indexOf(b.missao) + 1;
  const temProxima = venceu && proxIdx < missoes.length;
  const dlg = abrirModal(`
    <div class="resultado resultado--${venceu ? 'vitoria' : 'derrota'}">
      <p class="rotulo">${esc(b.missao.nome)} · ${esc(b.dif.nome)}</p>
      <h2 class="resultado__titulo">${venceu ? 'Incidente <em>resolvido</em>' : 'Incidente <em>em aberto</em>'}</h2>
      <p class="modal__texto">${esc(r.motivo)}</p>
      ${venceu ? estrelas(r.estrelas) : ''}
      <dl class="resultado__numeros">
        <div><dt>precisão técnica</dt><dd>${r.precisao}%</dd></div>
        <div><dt>turnos</dt><dd>${r.turnos}/${r.prazo}</dd></div>
        <div><dt>estabilidade</dt><dd>${r.vidaPct}%</dd></div>
        <div><dt>jogadas ideais</dt><dd>${r.ideais}/${r.jogadas}</dd></div>
      </dl>
      ${venceu ? '<p class="resultado__dica">★ vitória · ★ precisão técnica de 60% ou mais · ★ estabilidade final de 50% ou mais</p>' : `<p class="resultado__dica">Dica: releia as situações abaixo e monte um deck que cubra os domínios que elas pedem: ${[...new Set(b.missao.ameacas.flatMap((a) => a.favorece))].map((t) => dominios[t].nome).join(', ')}.</p>`}
      ${novasCartas.length ? `<h3 class="resultado__sub">Novas cartas na coleção</h3><div class="briefing__recompensa">${novasCartas.map((id) => htmlCarta(cartaPorId[id], { foto: app.foto, nome: nomeJogador(), modo: 'mini' })).join('')}</div>` : ''}
      <h3 class="resultado__sub">O que você aprendeu nesta missão</h3>
      <ul class="aprendizado">
        ${situacoes.map((a) => `<li><b>${esc(a.conceito.titulo)}</b> ${esc(a.conceito.texto)} <span class="aprendizado__licao">${esc(a.licao)}</span></li>`).join('')}
        ${outros.map(([t, x]) => `<li><b>${esc(t)}</b> ${esc(x)}</li>`).join('')}
      </ul>
      ${melhores ? `<h3 class="resultado__sub">Suas melhores decisões</h3><ul class="aprendizado aprendizado--melhores">${melhores}</ul>` : ''}
      <p class="resultado__diario">${novosConceitos.length} novo(s) verbete(s) no diário.</p>
      <div class="modal__acoes">
        <button class="botao botao--linha" data-acao="diario">Abrir diário</button>
        <button class="botao botao--linha" data-acao="repetir">Jogar de novo</button>
        <button class="botao botao--cheio" data-acao="${temProxima ? 'proxima' : 'missoes'}">${temProxima ? 'Próxima missão' : 'Missões'} <span class="seta" aria-hidden="true">→</span></button>
      </div>
    </div>`, { classe: 'modal--resultado' });
  const missaoId = b.missao.id, dif = b.difId;
  const sair = (fn) => { dlg.fechar(); app.batalha = null; fn(); };
  $('[data-acao=diario]', dlg).onclick = () => sair(() => { abaDiario = 'situacoes'; ir('diario'); });
  $('[data-acao=repetir]', dlg).onclick = () => sair(() => iniciarBatalha(missaoId, dif));
  const prox = $('[data-acao=proxima]', dlg);
  if (prox) prox.onclick = () => sair(() => { ir('missoes'); abrirBriefing(missoes[proxIdx].id); });
  const ms = $('[data-acao=missoes]', dlg);
  if (ms) ms.onclick = () => sair(() => ir('missoes'));
  if (venceu && b.missao.final) toast('Você resolveu a Grande Queda. Engenharia de verdade.', 'ok');
}

/* Atalhos de teclado na batalha */
addEventListener('keydown', (e) => {
  if (app.rota !== 'batalha' || !app.batalha || document.querySelector('dialog[open]')) return;
  if (e.target.closest('input, textarea, select')) return;
  const b = app.batalha;
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= 8 && b.mao[n - 1]) { e.preventDefault(); selecionar(b.mao[n - 1].uid); }
  else if ((e.key === 'Enter' || e.key === ' ') && app.sel && !e.target.closest('button')) { e.preventDefault(); jogarCarta(app.sel); }
  else if (e.key === 'Enter' && app.sel && e.target.closest('.mao__carta')) { e.preventDefault(); jogarCarta(app.sel); }
  else if (e.key.toLowerCase() === 'e') { e.preventDefault(); encerrarTurno(); }
  else if (e.key.toLowerCase() === 'd' && app.sel) { const inst = b.mao.find((x) => x.uid === app.sel); if (inst) abrirDetalhe(inst.id); }
  else if (e.key === 'Escape' && app.sel) { app.sel = null; atualizarBatalha(); }
});

/* ======================================================================
   Cabeçalho, PWA e inicialização
   ====================================================================== */
function atualizarCabecalho() {
  const el = $('[data-perfil-mini]');
  if (el) el.innerHTML = `${retrato(app.foto, nomeJogador(), { classe: 'topo__retrato' })}<span>${esc(D().perfil.nome || 'Perfil')}</span>`;
}

async function instalarApp() {
  if (!app.instalar) return toast('Use o menu do navegador e escolha “Instalar app” ou “Adicionar à tela inicial”.');
  app.instalar.prompt();
  await app.instalar.userChoice.catch(() => {});
  app.instalar = null;
  $$('[data-acao=instalar]').forEach((b) => (b.hidden = true));
}

addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  app.instalar = e;
  $$('[data-acao=instalar]').forEach((b) => (b.hidden = false));
});

function registrarSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    reg.addEventListener('updatefound', () => {
      const novo = reg.installing;
      novo?.addEventListener('statechange', () => {
        if (novo.state === 'installed') {
          if (navigator.serviceWorker.controller) toast('Nova versão disponível. Ela entra na próxima vez que você abrir o jogo.');
          else toast('Pronto para jogar offline. ✓', 'ok');
        }
      });
    });
  }).catch(() => {});
}

addEventListener('resize', () => { if (app.rota === 'batalha') desenharInspetor(); });

(async function iniciar() {
  document.documentElement.classList.add('js');
  app.foto = await arm.lerFoto();
  atualizarCabecalho();
  $('[data-ano]') && ($('[data-ano]').textContent = new Date().getFullYear());
  render();
  registrarSW();
})();
