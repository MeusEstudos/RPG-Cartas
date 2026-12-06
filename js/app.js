/* ==========================================================================
   Protocolo Produção: Arquitetos do Caos — aplicação (telas e fluxo)
   ========================================================================== */
import { cartas, cartaPorId, imgCarta, decks, lendas, STATS, STATS_NOME, TAM_SQUAD, POR_FRENTE } from './dados/cartas.js'
import { frentes, frentePorId } from './dados/frentes.js'
import { tabernas, falas, respostasMestre, loja } from './dados/taverna.js'
import {
  novaCampanha, resolver, validarCobertura, registrarUso, calcularMoedas, patente, avaliacao,
  limiar, BONUS_COBERTURA_FINAL,
} from './campanha.js'
import { dados, atualizar, salvar, zerarTudo, lerFoto, salvarFoto, apagarFoto } from './armazem.js'
import { recortarFoto } from './foto.js'
import { baixarPNG } from './certificado.js'

const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
const palco = $('#palco')
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const espera = ms => new Promise(r => setTimeout(r, ms))
const reduzMov = matchMedia('(prefers-reduced-motion: reduce)').matches
let foto = ''
let filtroDeck = 0

const camp = () => dados().campanha
const emCampanha = () => camp() && camp().squad.length === TAM_SQUAD && !camp().fim
function mudarCamp (fn) { atualizar(d => fn(d.campanha)) }
function iniciarNova (nome) {
  frenteVista = null; troca = null
  atualizar(x => { if (nome !== undefined) x.perfil.nome = nome; x.campanha = novaCampanha(x.perfil.nome) })
  ir('draft')
}

/* ---------------- Avisos ---------------- */
function avisar (texto, ms = 3200) {
  const el = document.createElement('div')
  el.className = 'aviso'; el.textContent = texto
  $('#avisos').append(el)
  setTimeout(() => el.remove(), ms)
}

/* ---------------- Modal ---------------- */
function abrirModal (html, { classe = '', aoFechar } = {}) {
  const dlg = document.createElement('dialog')
  dlg.className = `modal ${classe}`
  dlg.innerHTML = `<button class="modal__x" type="button" aria-label="Fechar">×</button><div class="modal__corpo">${html}</div>`
  document.body.append(dlg)
  dlg.showModal()
  const fechar = () => dlg.close()
  dlg.querySelector('.modal__x').onclick = fechar
  dlg.addEventListener('click', e => { if (e.target === dlg) fechar() })
  dlg.addEventListener('close', () => { dlg.remove(); aoFechar?.() })
  return { dlg, fechar }
}

/* ---------------- Componentes ---------------- */
function htmlCarta (c, { mini = false, classes = '', tag = 'div', attrs = '', info = false, selo = '' } = {}) {
  const st = STATS.map((s, i) => `<span>${s}</span><i style="--v:${c.st[i]}%"></i><b>${c.st[i]}</b>`).join('')
  return `<${tag} class="carta ${mini ? 'carta--mini' : ''} ${classes}" style="--cor:${c.cor}" data-id="${c.id}" ${attrs}>
    ${info ? `<span class="carta__info-btn" role="button" tabindex="0" data-info="${c.id}" aria-label="Guia técnico de ${esc(c.nome)}">i</span>` : ''}
    <div class="carta__arte">
      <img src="${imgCarta(c.id)}" alt="" loading="lazy" decoding="async" width="400" height="500">
      ${info ? '' : `<span class="carta__num">#${String(c.num).padStart(2, '0')}</span>`}
      <span class="carta__deck">D${String(c.deck).padStart(2, '0')}</span>
    </div>
    <div class="carta__info">
      <div class="carta__nome">${esc(c.nome)}</div>
      <div class="carta__titulo">${esc(c.titulo)}</div>
      <div class="stats">${st}</div>
    </div>
    ${selo ? `<span class="carta__selo">${selo}</span>` : ''}
  </${tag}>`
}

function abrirGuia (id) {
  const c = cartaPorId(id)
  if (!c) return
  const chips = c.sin.map(s => { const o = cartaPorId(s); return `<button type="button" class="chip" data-guia="${o.id}"><img src="${imgCarta(o.id)}" alt="">${esc(o.nome)}</button>` }).join('')
  const stats = STATS.map((s, i) => `<span class="chip chip--texto">${STATS_NOME[s]}: <b>${c.st[i]}</b></span>`).join('')
  const { dlg } = abrirModal(`
    <div class="detalhe" style="--cor:${c.cor}">
      ${htmlCarta(c)}
      <div class="guia">
        <p class="rotulo">Guia Técnico de Campo · ${esc(decks[c.deck])}</p>
        <h3>${esc(c.nome)}</h3>
        <p class="guia__titulo">${esc(c.titulo)}</p>
        <div class="guia__bloco"><h4>Papel real no ecossistema</h4><p>${esc(c.papel)}</p></div>
        <div class="guia__bloco guia__bloco--vence"><h4>Quando vence (força)</h4><p>${esc(c.vence)}</p></div>
        <div class="guia__bloco guia__bloco--perde"><h4>Quando perde (armadilha real)</h4><p>${esc(c.perde)}</p></div>
        <div class="guia__bloco"><h4>Sinergia</h4><div class="chips">${chips}</div></div>
        <div class="chips" style="margin-top:10px">${stats}</div>
      </div>
    </div>`, { classe: 'modal--detalhe' })
  dlg.addEventListener('click', e => {
    const b = e.target.closest('[data-guia]')
    if (b) { dlg.close(); abrirGuia(b.dataset.guia) }
  })
}

// Delegação: botão "i" das cartas abre o guia sem acionar a carta
document.addEventListener('click', e => {
  const i = e.target.closest('[data-info]')
  if (i) { e.preventDefault(); e.stopPropagation(); abrirGuia(i.dataset.info) }
}, true)
document.addEventListener('keydown', e => {
  const i = e.target.closest?.('[data-info]')
  if (i && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); abrirGuia(i.dataset.info) }
}, true)

/* ---------------- HUD ---------------- */
function desenharHud () {
  const d = dados(); const c = camp()
  const moedas = `<span class="hud__item" title="Moedas de Conhecimento"><span class="moeda" aria-hidden="true"></span><b>${d.moedasBanco}</b><span class="sr">moedas</span></span>`
  if (c && c.squad.length === TAM_SQUAD) {
    const fichas = [0, 1, 2].map(i => `<span class="ficha ${i < c.fichas ? 'ficha--cheia' : ''}"></span>`).join('')
    $('#hud-status').innerHTML = `
      <span class="hud__item" title="Fichas de Hot-Swap"><span class="fichas" aria-hidden="true">${fichas}</span><span class="sr">${c.fichas} fichas de hot-swap</span></span>
      ${moedas}
      <span class="hud__item" title="Frente atual">F<b>${Math.min(c.frente, 6)}</b>/6</span>
      <span class="hud__item hud__item--opcional" title="Cartas do squad já escaladas">squad <b>${c.usadas.length}</b>/12</span>`
  } else $('#hud-status').innerHTML = moedas
  const op = $('#operador')
  op.innerHTML = foto ? `<img src="${foto}" alt="">` : esc((d.perfil.nome || 'OP').slice(0, 2).toUpperCase())
  document.body.className = d.config.tema || ''
}

$('#operador').onclick = () => {
  const d = dados()
  const temas = loja.filter(i => i.tipo === 'visual' && d.desbloqueios.includes(i.id))
  const { dlg, fechar } = abrirModal(`
    <p class="rotulo">identidade do operador</p>
    <h2 class="modal__titulo">Operador</h2>
    <label class="campo-nome"><span>Nome no certificado</span><input class="entrada" id="op-nome" maxlength="32" value="${esc(d.perfil.nome)}" autocomplete="name"></label>
    <div class="acoes">
      <label class="botao botao--fantasma botao--mini">Enviar foto<input type="file" accept="image/*" id="op-foto" hidden></label>
      ${foto ? '<button type="button" class="botao botao--fantasma botao--mini" id="op-tirar">Remover foto</button>' : ''}
    </div>
    ${temas.length ? `<p class="rotulo" style="margin-top:18px">tema do HUD</p><div class="acoes">
      <button type="button" class="botao botao--mini" data-tema="">Ciano padrão</button>
      ${temas.map(t => `<button type="button" class="botao botao--mini" data-tema="${t.classe}">${esc(t.titulo.replace('Tema do HUD: ', ''))}</button>`).join('')}</div>` : ''}
    <p class="rotulo" style="margin-top:22px">sistema</p>
    <div class="acoes">
      <button type="button" class="botao botao--fantasma botao--mini" id="op-ajuda">Como jogar</button>
      <button type="button" class="botao botao--fantasma botao--mini" id="op-dados">Onde meus dados ficam</button>
      <button type="button" class="botao botao--perigo botao--mini" id="op-zerar">Apagar todo o progresso</button>
    </div>
    <div class="modal__acoes"><button type="button" class="botao botao--cheio" id="op-ok">Salvar</button></div>`, { classe: 'modal--pequeno' })
  $('#op-ok', dlg).onclick = () => { atualizar(x => { x.perfil.nome = $('#op-nome', dlg).value.trim() }); fechar(); desenharHud(); rotear() }
  $('#op-foto', dlg).onchange = async e => { const f = e.target.files[0]; if (!f) return; fechar(); await trocarFoto(f) }
  const tirar = $('#op-tirar', dlg); if (tirar) tirar.onclick = async () => { await apagarFoto(); foto = ''; fechar(); desenharHud(); rotear() }
  $('#op-ajuda', dlg).onclick = () => { fechar(); comoJogar() }
  $('#op-dados', dlg).onclick = () => { fechar(); ondeDados() }
  $('#op-zerar', dlg).onclick = () => {
    if (!confirm('Apagar campanha, moedas e desbloqueios deste aparelho?')) return
    zerarTudo(); fechar(); location.hash = '#/inicio'; desenharHud(); rotear()
  }
  $$('[data-tema]', dlg).forEach(b => { b.onclick = () => { atualizar(x => { x.config.tema = b.dataset.tema }); desenharHud() } })
}

async function trocarFoto (arquivo) {
  try {
    const url = await recortarFoto(arquivo)
    if (url) { await salvarFoto(url); foto = url; desenharHud(); rotear(); avisar('Foto do operador atualizada.') }
  } catch { avisar('Não foi possível abrir essa imagem.') }
}

const HTML_DADOS = `
    <p class="modal__texto">Tudo o que você cadastra fica <b>somente neste aparelho, neste navegador</b>. O jogo não tem servidor, conta ou login, e nada é enviado pela internet.</p>
    <ul class="modal__texto" style="padding-left:1.2em;display:grid;gap:6px">
      <li><b>localStorage</b> (chave <code>rpg-cartas:v2</code>): nome do operador, campanha em andamento (squad, frente, fichas, histórico), moedas, desbloqueios e tema.</li>
      <li><b>IndexedDB</b> (banco <code>rpg-cartas</code>, loja <code>midia</code>): a foto do operador, já recortada. Se o IndexedDB não estiver disponível, ela vai para o localStorage (<code>rpg-cartas:foto</code>).</li>
      <li><b>Cache do service worker</b> (<code>rpg-cartas-v7</code>): só os arquivos do jogo, para funcionar offline. Nenhum dado seu.</li>
      <li>O certificado em PNG só é salvo onde você escolher ao baixar.</li>
    </ul>
    <p class="modal__texto"><b>Para apagar:</b> use "Remover foto" e "Apagar todo o progresso" no botão do operador (canto superior direito), ou limpe os dados do site nas configurações do navegador. Trocar de navegador ou aparelho não leva os dados junto, e o modo anônimo apaga tudo ao fechar.</p>`

function ondeDados () {
  abrirModal(`<p class="rotulo">privacidade</p><h2 class="modal__titulo">Onde seus dados ficam</h2>${HTML_DADOS}`, { classe: 'modal--pequeno' })
}

function comoJogar () {
  abrirModal(`
    <p class="rotulo">manual de campo</p>
    <h2 class="modal__titulo">Como jogar</h2>
    <ol class="modal__texto" style="padding-left:1.2em;display:grid;gap:8px">
      <li><b>Draft único:</b> escolha 12 das 48 cartas para o seu Squad de Engenharia. Não dá para trocar o squad depois.</li>
      <li><b>6 frentes em sequência:</b> em cada uma, escale 4 cartas. Ao longo da campanha, todas as 12 precisam entrar em campo pelo menos uma vez (cartas podem repetir entre frentes).</li>
      <li><b>Névoa de Produção:</b> o jogo nunca diz antes se a formação vai funcionar. Leia o cenário, consulte o Guia Técnico de Campo (botão <b>i</b>) e decida.</li>
      <li><b>Deploy:</b> o Mestre executa o sistema em produção e narra o que acontece. Abaixo de ${limiar(frentes[0])}% de estabilidade ocorre <b>Degradação Crítica</b>.</li>
      <li><b>Hot-Swap:</b> numa degradação, gaste 1 das 3 fichas da campanha para trocar uma carta em campo por outra da reserva do squad. Falhar sem fichas é <b>Downtime Total</b>.</li>
      <li><b>Moedas de Conhecimento:</b> ganhe por vencer, por eficiência, por não usar hot-swap e por estrear cartas. Gaste na Taberna com registros do Mestre, lendas e temas.</li>
      <li><b>Patente final:</b> depende das fichas que sobrarem. 3 fichas: Arquiteto(a) Principal.</li>
    </ol>
    <p class="modal__texto">Tudo fica salvo só neste aparelho (localStorage e IndexedDB do navegador) e funciona sem internet depois do primeiro acesso. <button type="button" class="botao botao--fantasma botao--mini" data-dados>Onde meus dados ficam</button></p>`, { classe: 'modal--pequeno' })
}

/* ---------------- Rotas ---------------- */
const rotas = { inicio, draft, mapa, frente: telaFrente, taberna, guia, arquivo, epilogo, certificado, downtime }

function rotear () {
  const nome = (location.hash.replace(/^#\/?/, '').split('?')[0]) || 'inicio'
  const fn = rotas[nome] || inicio
  const atual = rotas[nome] ? nome : 'inicio'
  document.body.dataset.tela = atual
  $$('[data-rota]').forEach(a => { if (a.dataset.rota === atual) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current') })
  desenharHud()
  fn()
  palco.focus({ preventScroll: true })
}
addEventListener('hashchange', () => { scrollTo(0, 0); rotear() })
const ir = r => { if (location.hash === '#/' + r) rotear(); else location.hash = '#/' + r }

/* ---------------- Início ---------------- */
function inicio () {
  const d = dados(); const c = camp()
  const vitrine = ['python', 'javascript', 'typescript', 'java'].map(id => htmlCarta(cartaPorId(id))).join('')
  let principal = '<button type="button" class="botao botao--cheio botao--grande" id="nova">Iniciar campanha</button>'
  if (c && !c.fim) {
    const onde = c.squad.length < TAM_SQUAD ? 'draft do squad' : `Frente ${c.frente} de 6`
    principal = `<button type="button" class="botao botao--cheio botao--grande" id="continuar">Continuar · ${onde}</button>
      <button type="button" class="botao botao--fantasma" id="nova">Nova campanha</button>`
  }
  palco.innerHTML = `
  <section class="tela inicio">
    <div>
      <p class="rotulo">RPG de cartas · campanha solo · offline</p>
      <h1 class="inicio__titulo"><span class="t1 glitch" data-texto="Protocolo Produção">Protocolo Produção</span><span class="t2">Arquitetos do Caos</span></h1>
      <p class="lead">Uma megacidade digital depende do seu squad de engenharia. Do MVP de 48 horas ao ecossistema global, cada frente é um problema real de produção, e cada linguagem só brilha no contexto certo.</p>
      <div class="inicio__regras">
        <div class="regra"><b>12</b><span>cartas no draft, de 48</span></div>
        <div class="regra"><b>6</b><span>frentes de batalha</span></div>
        <div class="regra"><b>3</b><span>fichas de hot-swap</span></div>
      </div>
      <label class="campo-nome"><span>Nome do operador</span><input class="entrada" id="nome" maxlength="32" placeholder="Como o Mestre deve te chamar?" value="${esc(d.perfil.nome)}" autocomplete="name"></label>
      <div class="acoes">${principal}</div>
      <div class="acoes" style="margin-top:12px">
        <button type="button" class="botao botao--fantasma botao--mini" id="ajuda">Como jogar</button>
        <a class="botao botao--fantasma botao--mini" href="#/guia">Guia de Campo</a>
        <label class="botao botao--fantasma botao--mini">${foto ? 'Trocar foto' : 'Foto do operador'}<input type="file" accept="image/*" id="foto" hidden></label>
      </div>
      <p class="nota-dados">🔒 Nome, foto e progresso ficam salvos só neste aparelho (localStorage e IndexedDB do navegador). Nada é enviado a servidores. <button type="button" class="link" data-dados>Saiba onde e como apagar</button></p>
    </div>
    <div class="vitrine" aria-hidden="true">${vitrine}</div>
  </section>`
  const nome = $('#nome')
  nome.onchange = () => { atualizar(x => { x.perfil.nome = nome.value.trim() }); desenharHud() }
  $('#ajuda').onclick = comoJogar
  $('#foto').onchange = e => e.target.files[0] && trocarFoto(e.target.files[0])
  $('#nova').onclick = () => {
    if (c && !c.fim && c.squad.length && !confirm('Começar uma nova campanha apaga a campanha em andamento. Continuar?')) return
    iniciarNova(nome.value.trim())
  }
  const cont = $('#continuar')
  if (cont) cont.onclick = () => ir(c.squad.length < TAM_SQUAD ? 'draft' : (c.batalha ? 'frente' : (c.tabernaPendente ? 'taberna' : 'mapa')))
}

/* ---------------- Draft ---------------- */
function draft () {
  const c = camp()
  if (!c || c.fim) return ir('inicio')
  if (c.fase !== 'draft') return ir('mapa')
  const sel = c.squad
  const filtros = [`<button type="button" class="filtro" data-deck="0" aria-pressed="${filtroDeck === 0}">Todos · 48</button>`,
    ...Object.entries(decks).map(([n, nome]) => `<button type="button" class="filtro" data-deck="${n}" aria-pressed="${filtroDeck === +n}" title="${esc(nome)}">D${n.padStart(2, '0')} · ${esc(nome.split(/[,e] /)[0].split(' ').slice(0, 3).join(' '))}</button>`)].join('')
  const lista = cartas.filter(x => !filtroDeck || x.deck === filtroDeck)
  palco.innerHTML = `
  <section class="tela tela--larga">
    <div class="draft__topo">
      <div>
        <p class="rotulo">fase 0 · draft único</p>
        <h1 class="titulo-tela">Monte seu <em>Squad</em> de Engenharia</h1>
        <p class="lead">Escolha 12 das 48 cartas. Você vai precisar escalar todas pelo menos uma vez ao longo das 6 frentes. Toque no <b>i</b> para abrir o Guia Técnico de Campo de cada carta.</p>
      </div>
      <div class="acoes">
        <button type="button" class="botao botao--fantasma botao--mini" id="ver-frentes">Ver as 6 frentes</button>
        <div class="contador" aria-live="polite"><span id="cont">${sel.length}</span><small> / 12</small></div>
      </div>
    </div>
    <div class="filtros" role="toolbar" aria-label="Filtrar por deck">${filtros}</div>
    <div class="grade-cartas">${lista.map(x => htmlCarta(x, { tag: 'button', attrs: `type="button" aria-pressed="${sel.includes(x.id)}"`, classes: `carta--interativa ${sel.includes(x.id) ? 'carta--escolhida' : ''}`, info: true, selo: sel.includes(x.id) ? '✓' : '' })).join('')}</div>
    <div class="painel draft__squad">
      <div class="draft__mini">${Array.from({ length: TAM_SQUAD }, (_, i) => sel[i] ? `<img src="${imgCarta(sel[i])}" alt="${esc(cartaPorId(sel[i]).nome)}" title="${esc(cartaPorId(sel[i]).nome)}">` : '<span class="vaga"></span>').join('')}</div>
      <button type="button" class="botao botao--cheio" id="confirmar" ${sel.length === TAM_SQUAD ? '' : 'disabled'}>Confirmar squad</button>
    </div>
  </section>`
  $$('.filtro').forEach(b => { b.onclick = () => { filtroDeck = +b.dataset.deck; draft() } })
  $('#ver-frentes').onclick = verFrentes
  $$('.grade-cartas .carta').forEach(b => {
    b.onclick = () => {
      const id = b.dataset.id
      mudarCamp(k => {
        const i = k.squad.indexOf(id)
        if (i >= 0) k.squad.splice(i, 1)
        else if (k.squad.length < TAM_SQUAD) k.squad.push(id)
        else avisar('Squad completo. Remova uma carta para trocar.')
      })
      const y = scrollY; draft(); scrollTo(0, y)
    }
  })
  $('#confirmar').onclick = () => {
    mudarCamp(k => { k.fase = 'mapa' })
    avisar('Squad registrado. O Mestre abriu o mapa da campanha.')
    ir('mapa')
  }
}

function verFrentes () {
  abrirModal(`<p class="rotulo">inteligência de campo</p><h2 class="modal__titulo">As 6 frentes</h2>
    <p class="modal__texto">Os cenários são públicos; as soluções, não. Planeje o squad pensando no que cada problema exige.</p>
    <div class="lista-aprendizado">${frentes.map(f => `<article><p class="rotulo">${f.codigo} · ${esc(f.sub)}</p><h3>${esc(f.nome)}</h3><p style="margin:0;color:var(--texto-2)">${esc(f.cenario)}</p></article>`).join('')}</div>`, { classe: 'modal--detalhe' })
}

/* ---------------- Mapa ---------------- */
let frenteVista = null
function mapa () {
  const c = camp()
  if (!c) { avisar('Inicie uma campanha para abrir o mapa.'); return ir('inicio') }
  if (c.fim === 'vitoria') return ir('epilogo')
  if (c.fim === 'downtime') return ir('downtime')
  if (c.fase === 'draft') return ir('draft')
  const atual = c.frente
  if (!frenteVista || frenteVista > 6) frenteVista = atual
  const alvos = frentes.map(f => {
    const est = f.id < atual ? 'vencida' : f.id === atual ? 'atual' : 'bloqueada'
    return `<button type="button" class="alvo alvo--${est}" style="left:${f.pos[0]}%;top:${f.pos[1]}%" data-f="${f.id}" aria-label="${f.codigo}: ${esc(f.nome)} (${est === 'vencida' ? 'estabilizada' : est === 'atual' ? 'frente atual' : 'bloqueada'})">
      <span class="alvo__selo">${f.codigo}${est === 'vencida' ? ' ✓' : est === 'bloqueada' ? ' ⌁' : ''}</span></button>`
  }).join('')
  const f = frentePorId(frenteVista)
  const estF = f.id < atual ? 'vencida' : f.id === atual ? 'atual' : 'bloqueada'
  const hist = c.historico.find(h => h.frente === f.id && h.venceu)
  let acao = ''
  if (estF === 'atual') acao = `<button type="button" class="botao botao--cheio botao--grande" id="entrar" style="width:100%">${c.batalha ? 'Voltar à frente' : 'Entrar na frente'}</button>`
  else if (estF === 'vencida') acao = `<p class="l-ok mono" style="margin:0 0 10px">✓ estabilizada com ${hist?.estabilidade ?? '—'}% · ${hist?.formacao.map(id => cartaPorId(id).nome).join(', ')}</p><button type="button" class="botao botao--fantasma" id="licao" style="width:100%">Ver Mapa de Aprendizado</button>`
  else acao = '<p class="trancado">⌁ setor bloqueado: estabilize as frentes anteriores primeiro.</p>'
  const faixa = c.squad.map(id => { const k = cartaPorId(id); return `<button type="button" class="retrato ${c.usadas.includes(id) ? '' : 'retrato--estreia'}" style="--cor:${k.cor}" data-id="${id}" title="${esc(k.nome)}${c.usadas.includes(id) ? '' : ' · nunca escalada'}"><img src="${imgCarta(id)}" alt=""><span>${esc(k.nome)}</span></button>` }).join('')
  palco.innerHTML = `
  <section class="tela tela--larga">
    <p class="rotulo">sala de comando · mapa tático</p>
    <h1 class="titulo-tela">Mapa da <em>Campanha</em></h1>
    <div class="mapa-layout">
      <div class="mapa-rolagem" id="rolagem"><div class="mapa">${alvos}</div></div>
      <aside class="mapa__lado">
        <div class="painel painel--canto briefing">
          <p class="rotulo">${f.codigo}${f.chefe ? ' · chefe final' : ''}</p>
          <h2>${esc(f.nome)}</h2>
          <p class="briefing__sub">${esc(f.sub)}</p>
          ${estF === 'bloqueada' ? '' : `<p style="color:var(--texto-2);font-size:15px">${esc(f.cenario)}</p><div class="metricas">${f.metricas.map(m => `<span>${esc(m)}</span>`).join('')}</div>`}
          ${acao}
        </div>
        <div class="painel">
          <div class="bandeja__topo"><h2>Seu squad</h2><span class="mono" style="font-size:12px;color:var(--texto-2)">${c.usadas.length}/12 já escaladas</span></div>
          <div class="progresso"><i style="width:${(c.usadas.length / 12) * 100}%"></i></div>
          <div class="squad-faixa" style="margin-top:10px">${faixa}</div>
          <p class="regra-squad">Frentes estabilizadas: ${atual - 1}/6 · moedas da campanha: ${c.moedas} · <span style="color:var(--neon-amber)">●</span> nunca escalada</p>
        </div>
      </aside>
    </div>
  </section>`
  $$('.alvo').forEach(b => { b.onclick = () => { frenteVista = +b.dataset.f; mapa() } })
  $$('.squad-faixa .retrato').forEach(b => { b.onclick = () => abrirGuia(b.dataset.id) })
  const ent = $('#entrar'); if (ent) ent.onclick = () => ir('frente')
  const li = $('#licao'); if (li) li.onclick = () => mostrarLicao(f)
  const rol = $('#rolagem')
  if (rol.scrollWidth > rol.clientWidth) rol.scrollLeft = rol.scrollWidth * f.pos[0] / 100 - rol.clientWidth / 2
}

function htmlLicao (f) {
  return `<div class="aprendizado"><div><h4>O que você aprende</h4><p>${esc(f.aprende)}</p></div><div><h4>Por que importa no mundo real</h4><p>${esc(f.importa)}</p></div></div>`
}
function mostrarLicao (f) {
  abrirModal(`<p class="rotulo">Mapa de Aprendizado · ${f.codigo}</p><h2 class="modal__titulo">${esc(f.nome)}</h2>${htmlLicao(f)}`, { classe: 'modal--detalhe' })
}

/* ---------------- Frente de batalha ---------------- */
let executando = false
let troca = null // { etapa: 'sair' | 'entrar', sai }

function garantirBatalha () {
  const c = camp()
  if (!c.batalha || (c.batalha.frente !== c.frente && c.batalha.fase !== 'vitoria')) {
    mudarCamp(k => { k.batalha = { frente: k.frente, formacao: [null, null, null, null], fase: 'escalando', tentativas: 0, trocas: 0, novas: [], resultado: null, mestreVisto: false } })
  }
  return camp().batalha
}

function telaFrente () {
  const c = camp()
  if (!c) return ir('inicio')
  if (c.fim === 'downtime') return ir('downtime')
  if (c.fim === 'vitoria' && c.batalha?.fase !== 'vitoria') return ir('epilogo')
  if (c.fase === 'draft') return ir('draft')
  if (!c.batalha && c.tabernaPendente) return ir('taberna')
  desenharHud()
  let b = garantirBatalha()
  if (b.fase === 'executando' && !executando) {
    // recarregou a página no meio da execução: aplica o resultado já calculado
    mudarCamp(k => { k.batalha.fase = k.batalha.resultado.venceu ? 'vitoria' : 'falha' })
    if (camp().batalha.fase === 'vitoria') concluirFrente()
    b = camp().batalha
  }
  const f = frentePorId(b.frente)
  const res = b.resultado
  const mostrar = res && (b.fase === 'falha' || b.fase === 'vitoria')
  const slots = b.formacao.map((id, i) => {
    let cls = ''; let selo = ''
    if (id && mostrar) {
      const s = res.slots[id]?.status
      cls = s ? `slot--${s}` : ''
      selo = s === 'forte' ? '<span class="slot__selo l-ok">✓ resolveu</span>' : s === 'falha' ? '<span class="slot__selo l-erro">✕ falhou</span>' : s === 'neutro' ? '<span class="slot__selo l-aviso">◌ ocioso</span>' : ''
    }
    if (troca?.etapa === 'entrar' && troca.sai === i) cls += ' slot--alvo-troca'
    return `<button type="button" class="slot ${cls}" data-slot="${i}" aria-label="Posto ${i + 1}${id ? ': ' + esc(cartaPorId(id).nome) : ' vazio'}">
      ${id ? htmlCarta(cartaPorId(id), { mini: true }) + selo : `POSTO<br>0${i + 1}`}</button>`
  }).join('')
  const emCampo = new Set(b.formacao.filter(Boolean))
  const bandeja = c.squad.map(id => htmlCarta(cartaPorId(id), {
    mini: true, tag: 'button', info: true,
    attrs: `type="button" ${emCampo.has(id) ? 'aria-disabled="true"' : ''}`,
    classes: `carta--interativa ${emCampo.has(id) ? 'carta--escalada' : ''} ${!c.usadas.includes(id) ? 'carta--estreia' : ''}`,
  })).join('')
  const cheia = b.formacao.every(Boolean)
  const cob = validarCobertura(c, b.formacao.filter(Boolean))
  const faltamNovas = c.squad.filter(id => !c.usadas.includes(id)).length
  const vagasDepois = (6 - c.frente) * POR_FRENTE
  let regra = `Cartas nunca escaladas: <b>${faltamNovas}</b> · vagas nas frentes seguintes: <b>${vagasDepois}</b>`
  let regraCls = ''
  if (cheia && !cob.ok) { regra = `⚠ Regra do squad: depois desta frente sobrariam ${cob.faltam.length} cartas nunca escaladas para só ${cob.vagas} vagas. Escale mais cartas estreantes.`; regraCls = 'regra-squad--alerta' }

  let painelBaixo = ''
  if (b.fase === 'escalando') {
    painelBaixo = `<div class="deploy">
      <button type="button" class="botao botao--cheio botao--grande" id="deploy" ${cheia && cob.ok ? '' : 'disabled'}>Deploy em produção</button>
      <button type="button" class="botao botao--fantasma" id="limpar">Limpar postos</button>
      <a class="botao botao--fantasma" href="#/mapa">Mapa</a></div>`
  } else if (b.fase === 'falha') painelBaixo = htmlFalha(c, b, f)
  else if (b.fase === 'vitoria') painelBaixo = htmlVitoria(c, b, f)

  palco.innerHTML = `
  <section class="tela tela--larga frente">
    <div class="frente__topo">
      <div>
        <p class="rotulo">${f.codigo} · ${esc(f.sub)}${f.chefe ? ' · chefe final' : ''}</p>
        <h1>${esc(f.nome)}</h1>
      </div>
      <div class="acoes mono" style="font-size:12px;color:var(--texto-2)">tentativa ${Math.max(1, b.tentativas + (b.fase === 'escalando' ? 1 : 0))} · hot-swaps nesta frente: ${b.trocas}</div>
    </div>
    <div class="frente__principal">
      <div class="painel mesa"><div class="mesa__plano">${slots}</div></div>
      ${troca ? `<p class="troca-ajuda" role="status">${troca.etapa === 'sair' ? '◆ Hot-Swap: toque na carta EM CAMPO que vai sair.' : '◆ Hot-Swap: agora toque na carta da RESERVA que entra.'} <button type="button" class="botao botao--fantasma botao--mini" id="cancelar-troca">cancelar</button></p>` : ''}
      <div id="baixo">${painelBaixo}</div>
      <div class="painel">
        <div class="bandeja__topo"><h2>${troca?.etapa === 'entrar' ? 'Reserva do squad' : 'Squad'}</h2><span class="mono" style="font-size:11px;color:var(--texto-2)">${b.fase === 'escalando' ? 'toque para escalar · i = guia' : 'i = guia técnico'}</span></div>
        <div class="bandeja">${bandeja}</div>
        ${b.fase === 'escalando' ? `<p class="regra-squad ${regraCls}">${regra}</p>` : ''}
      </div>
    </div>
    <aside class="painel console" aria-label="Console de produção">
      <div class="console__barra"><i></i><i></i><i></i><span>prod-console · ${f.codigo.toLowerCase()}</span></div>
      <div class="console__log" id="log" aria-live="polite"></div>
      <div class="estabilidade"><div class="estabilidade__topo"><span>estabilidade do sistema</span><b id="est-n">${mostrar ? res.estabilidade : 100}%</b></div>
        <div class="estabilidade__barra"><i id="est-b" style="--v:${mostrar ? res.estabilidade : 100}%;--c:${corEst(mostrar ? res.estabilidade : 100, f)}"></i></div></div>
    </aside>
  </section>`

  // Console: briefing do Mestre (com efeito de digitação só na primeira vez)
  const log = $('#log')
  linha(log, `$ ssh mestre@prod-${f.codigo.toLowerCase()} --operador "${dados().perfil.nome || 'anon'}"`, 'l-sis')
  f.metricas.forEach(m => linha(log, `[telemetria] ${m}`, 'l-sis'))
  if (!b.mestreVisto && !reduzMov) { digitar(log, f.fala); mudarCamp(k => { k.batalha.mestreVisto = true }) } else linha(log, f.fala, 'l-mestre')
  linha(log, f.cenario, 'l-sis')
  if (mostrar) reproduzirLog(log, res, f, false)

  $$('.slot').forEach(s => { s.onclick = () => clicarSlot(+s.dataset.slot) })
  $$('.bandeja .carta').forEach(el => { el.onclick = () => clicarBandeja(el.dataset.id) })
  const dep = $('#deploy'); if (dep) dep.onclick = () => deploy()
  const lim = $('#limpar'); if (lim) lim.onclick = () => { mudarCamp(k => { k.batalha.formacao = [null, null, null, null] }); telaFrente() }
  const ct = $('#cancelar-troca'); if (ct) ct.onclick = () => { troca = null; telaFrente() }
  ligarResultado(c, b, f)
}

function corEst (v, f) { return v >= limiar(f) + 20 ? 'var(--neon-green)' : v >= limiar(f) ? 'var(--neon-amber)' : 'var(--neon-red)' }

function linha (log, texto, cls = '') {
  const p = document.createElement('p'); p.className = cls; p.textContent = texto
  log.append(p); log.scrollTop = log.scrollHeight
  return p
}
async function digitar (log, texto) {
  const p = linha(log, '', 'l-mestre cursor')
  let pular = false
  const parar = () => { pular = true }
  log.addEventListener('click', parar, { once: true })
  for (let i = 0; i < texto.length; i++) {
    if (pular || !p.isConnected) break
    p.textContent = texto.slice(0, i + 1)
    if (i % 3 === 0) log.scrollTop = log.scrollHeight
    await espera(16)
  }
  p.textContent = texto; p.classList.remove('cursor')
}

function clicarSlot (i) {
  if (executando) return
  const b = camp().batalha
  if (troca) {
    if (troca.etapa === 'sair' && b.formacao[i]) { troca = { etapa: 'entrar', sai: i }; telaFrente() }
    return
  }
  if (b.fase !== 'escalando') return
  if (b.formacao[i]) { mudarCamp(k => { k.batalha.formacao[i] = null }); telaFrente() }
}

function clicarBandeja (id) {
  if (executando) return
  const b = camp().batalha
  if (troca) {
    if (troca.etapa !== 'entrar') { avisar('Primeiro toque na carta em campo que vai sair.'); return }
    if (b.formacao.includes(id)) { avisar('Essa carta já está em campo. Escolha uma da reserva.'); return }
    const sai = b.formacao[troca.sai]
    mudarCamp(k => { k.fichas--; k.batalha.trocas++; k.batalha.formacao[troca.sai] = id })
    linha($('#log'), `[hot-swap] ${cartaPorId(sai).nome} ⇄ ${cartaPorId(id).nome} · fichas restantes: ${camp().fichas}`, 'l-aviso')
    troca = null
    deploy()
    return
  }
  if (b.fase !== 'escalando') { abrirGuia(id); return }
  if (b.formacao.includes(id)) { mudarCamp(k => { k.batalha.formacao[k.batalha.formacao.indexOf(id)] = null }); telaFrente(); return }
  const vaga = b.formacao.indexOf(null)
  if (vaga < 0) { avisar('Os 4 postos estão ocupados. Toque num posto para liberar.'); return }
  mudarCamp(k => { k.batalha.formacao[vaga] = id })
  telaFrente()
}

async function deploy () {
  const c = camp(); const b = c.batalha; const f = frentePorId(c.frente)
  const ids = b.formacao.filter(Boolean)
  if (ids.length !== POR_FRENTE) return
  if (b.tentativas === 0 && !validarCobertura(c, ids).ok) { avisar('A regra do squad impede esta formação.'); return }
  const res = resolver(f, ids)
  mudarCamp(k => {
    const novas = registrarUso(k, ids)
    k.batalha.novas.push(...novas)
    k.batalha.tentativas++
    k.batalha.resultado = res
    k.batalha.fase = 'executando'
  })
  executando = true
  telaFrente()
  $('#baixo').innerHTML = ''
  $$('.slot').forEach(s => s.classList.remove('slot--forte', 'slot--falha', 'slot--neutro'))
  $('#est-n').textContent = '100%'; $('#est-b').style.setProperty('--v', '100%'); $('#est-b').style.setProperty('--c', 'var(--neon-green)')
  const log = $('#log')
  await reproduzirLog(log, res, f, true)
  executando = false
  mudarCamp(k => { k.batalha.fase = res.venceu ? 'vitoria' : 'falha' })
  if (res.venceu) concluirFrente()
  if (document.body.dataset.tela !== 'frente') return
  telaFrente()
  $('#baixo')?.scrollIntoView({ behavior: reduzMov ? 'auto' : 'smooth', block: 'nearest' })
}

async function reproduzirLog (log, res, f, animar) {
  const b = camp().batalha
  let passo = animar && !reduzMov ? 520 : 0
  linha(log, `$ deploy --frente ${f.codigo} --squad ${b.formacao.map(id => id).join(',')}`, 'l-sis')
  if (passo) { linha(log, '[build] empacotando artefatos… ok', 'l-sis'); await espera(passo); linha(log, '[rollout] tráfego real liberado. Observando produção…', 'l-sis'); await espera(passo) }
  let est = 100
  for (const e of res.log) {
    est += e.dano ? -e.dano : (e.bonus || 0)
    const v = Math.max(0, Math.min(100, est))
    if (e.tipo === 'ok') linha(log, `[ok] ${e.grupo}: ${e.texto}`, 'l-ok')
    else if (e.tipo === 'info') linha(log, `[+] ${e.texto}`, 'l-info')
    else if (e.tipo === 'aviso') linha(log, `[warn] ${e.titulo} (-${e.dano}) ${e.texto}`, 'l-aviso')
    else linha(log, `[CRIT] ${e.titulo} (-${e.dano})\n${e.texto}`, 'l-erro')
    if (passo && !log.isConnected) passo = 0
    if (passo) {
      $('#est-n').textContent = v + '%'
      const barra = $('#est-b'); barra.style.setProperty('--v', v + '%'); barra.style.setProperty('--c', corEst(v, f))
      for (const id of e.cartas || []) {
        const s = $$('.slot').find(x => x.querySelector(`.carta[data-id="${id}"]`))
        s?.classList.add(`slot--${res.slots[id].status}`)
      }
      await espera(e.tipo === 'erro' ? passo * 1.6 : passo)
    }
  }
  if (res.venceu) {
    linha(log, `[status] SISTEMA ESTÁVEL · estabilidade final ${res.estabilidade}% (mínimo ${limiar(f)}%)`, 'l-ok')
    linha(log, 'Produção respira. Vocês seguraram essa. O próximo setor já está acendendo no mapa.', 'l-mestre')
  } else {
    linha(log, `[status] DEGRADAÇÃO CRÍTICA · estabilidade ${res.estabilidade}% (mínimo ${limiar(f)}%)`, 'l-erro')
    linha(log, camp().fichas > 0 ? 'O sistema está caindo. Ainda dá tempo de uma Refatoração de Emergência.' : 'Sem fichas de hot-swap. Não há mais como conter a falha.', 'l-mestre')
  }
}

function htmlFalha (c, b, f) {
  const r = b.resultado
  const itens = r.log.filter(e => e.tipo === 'erro' || e.tipo === 'aviso').map(e => `<li class="${e.tipo === 'aviso' ? 'aviso' : ''}"><b>${esc(e.titulo)} · −${e.dano}</b>${esc(e.texto)}</li>`).join('')
  const temFicha = c.fichas > 0
  return `<div class="painel painel--canto resultado resultado--falha">
    <p class="rotulo rotulo--erro">relatório do Mestre</p>
    <h2 class="resultado__titulo">Degradação Crítica</h2>
    <p class="lead">Estabilidade ${r.estabilidade}%, abaixo do mínimo de ${limiar(f)}%. Eis o que aconteceu em produção:</p>
    <ul class="falhas">${itens}</ul>
    <div class="acoes">
      ${temFicha
        ? `<button type="button" class="botao botao--ambar botao--grande" id="hotswap">◆ Hot-Swap (${c.fichas} ficha${c.fichas > 1 ? 's' : ''})</button>
           <button type="button" class="botao botao--perigo" id="desistir">Aceitar o Downtime</button>`
        : '<button type="button" class="botao botao--perigo botao--grande" id="desistir">Downtime Total</button>'}
    </div>
  </div>`
}

function htmlVitoria (c, b, f) {
  const m = b.moedas || { itens: [], total: 0 }
  const prox = f.id === 6 ? 'Epílogo da campanha' : tabernas.some(t => t.apos === f.id) ? `Seguir para a ${tabernas.find(t => t.apos === f.id).nome}` : 'Voltar ao mapa'
  return `<div class="painel painel--canto resultado resultado--ok">
    <p class="rotulo">relatório do Mestre</p>
    <h2 class="resultado__titulo">Sistema estável</h2>
    <p class="lead">Estabilidade final ${b.resultado.estabilidade}%${b.trocas ? ` após ${b.trocas} hot-swap${b.trocas > 1 ? 's' : ''}` : ' sem nenhum hot-swap'}.</p>
    <ul class="moedas-lista">${m.itens.map(([t, v]) => `<li><span>${esc(t)}</span><b>+${v}</b></li>`).join('')}<li><span><b style="color:var(--texto)">Moedas de Conhecimento</b></span><b>+${m.total}</b></li></ul>
    <p class="rotulo" style="margin-top:16px">Mapa de Aprendizado · ${f.codigo}</p>
    ${htmlLicao(f)}
    <div class="acoes" style="margin-top:16px"><button type="button" class="botao botao--cheio botao--grande" id="seguir">${prox}</button></div>
  </div>`
}

function ligarResultado (c, b, f) {
  const hs = $('#hotswap')
  if (hs) hs.onclick = () => { troca = { etapa: 'sair' }; telaFrente(); $('.mesa').scrollIntoView({ behavior: 'smooth', block: 'center' }) }
  const des = $('#desistir')
  if (des) {
    des.onclick = () => {
      if (c.fichas > 0 && !confirm('Aceitar o Downtime encerra a campanha. Tem certeza?')) return
      mudarCamp(k => {
        k.historico.push({ frente: f.id, formacao: k.batalha.formacao, estabilidade: k.batalha.resultado.estabilidade, venceu: false, tentativas: k.batalha.tentativas, trocas: k.batalha.trocas })
        k.fim = 'downtime'; k.concluida = new Date().toISOString()
      })
      ir('downtime')
    }
  }
  const sg = $('#seguir')
  if (sg) {
    sg.onclick = () => {
      mudarCamp(k => { k.batalha = null })
      if (f.id === 6) ir('epilogo')
      else if (tabernas.some(t => t.apos === f.id)) { mudarCamp(k => { k.tabernaPendente = f.id }); ir('taberna') } else { frenteVista = f.id + 1; ir('mapa') }
    }
  }
}

function concluirFrente () {
  const c = camp(); const b = c.batalha; const f = frentePorId(c.frente)
  const m = calcularMoedas({ estabilidade: b.resultado.estabilidade, trocas: b.trocas, novas: b.novas.length })
  if (f.id === 6 && c.usadas.length === TAM_SQUAD) { m.itens.push(['Cobertura total do squad (12/12)', BONUS_COBERTURA_FINAL]); m.total += BONUS_COBERTURA_FINAL }
  atualizar(d => {
    const k = d.campanha
    k.batalha.moedas = m
    k.moedas += m.total
    d.moedasBanco += m.total
    k.historico.push({ frente: f.id, formacao: [...k.batalha.formacao], estabilidade: k.batalha.resultado.estabilidade, venceu: true, tentativas: k.batalha.tentativas, trocas: k.batalha.trocas })
    d.frentesVistas = [...new Set([...(d.frentesVistas || []), f.id])]
    k.frente++
    if (f.id === 6) {
      k.fim = 'vitoria'; k.concluida = new Date().toISOString()
      d.concluidas.unshift({ nome: k.nome, fichas: k.fichas, patente: patente(k.fichas).nome, moedas: k.moedas, data: k.concluida })
    }
  })
}

/* ---------------- Taberna ---------------- */
function taberna () {
  const c = camp(); const d = dados()
  const pend = c?.tabernaPendente
  const t = tabernas.find(x => x.apos === pend) || tabernas[0]
  const base = c?.squad?.length === TAM_SQUAD ? c.squad : cartas.map(x => x.id)
  const sorteio = [...base].sort((a, b) => hash(a + (pend || 'x')) - hash(b + (pend || 'x'))).slice(0, 4)
  const conversa = sorteio.map((id, i) => { const k = cartaPorId(id); return `<div class="fala" style="--cor:${k.cor};animation-delay:${i * 0.25}s"><img src="${imgCarta(id)}" alt=""><div><b>${esc(k.nome)}</b>${esc(falas[id])}</div></div>` }).join('')
  const mestre = respostasMestre[(pend || 0) % respostasMestre.length]
  const itens = loja.map(i => htmlItem(i, d)).join('')
  palco.innerHTML = `
  <section class="tela">
    <p class="rotulo rotulo--ambar">cyber-taberna · entre batalhas</p>
    <div class="painel painel--canto taberna__cena">
      <h1 class="taberna__placa">${esc(t.nome)}</h1>
      <p class="mono" style="color:var(--texto-2);font-size:13px">${esc(t.sub)}</p>
      <p class="lead" style="margin-top:12px">${esc(t.abertura)}</p>
      <div class="conversa">${conversa}<div class="fala fala--mestre" style="animation-delay:1s"><img src="./assets/icones/icon-192.png" alt=""><div><b>Mestre</b>${esc(mestre)}</div></div></div>
      <div class="acoes">${pend ? '<button type="button" class="botao botao--cheio botao--grande" id="voltar">Voltar à sala de comando</button>' : emCampanha() ? '<a class="botao botao--fantasma" href="#/mapa">Voltar ao mapa</a>' : ''}
        <button type="button" class="botao botao--fantasma" id="outra">Outra rodada de conversa</button></div>
    </div>
    <div class="secao">
      <div class="bandeja__topo"><h2>Balcão de Conhecimento</h2><span class="hud__item mono"><span class="moeda"></span><b>${d.moedasBanco}</b>&nbsp;moedas</span></div>
      <p class="lead" style="font-size:15px">Troque Moedas de Conhecimento por registros do Mestre (incidentes reais), lendas fora do baralho e temas visuais para o HUD.</p>
      <div class="loja">${itens}</div>
    </div>
  </section>`
  const v = $('#voltar')
  if (v) v.onclick = () => { mudarCamp(k => { frenteVista = k.frente; k.tabernaPendente = null }); ir('mapa') }
  $('#outra').onclick = () => {
    const ids = [...base].sort(() => Math.random() - 0.5).slice(0, 4)
    $('.conversa').innerHTML = ids.map((id, i) => { const k = cartaPorId(id); return `<div class="fala" style="--cor:${k.cor};animation-delay:${i * 0.2}s"><img src="${imgCarta(id)}" alt=""><div><b>${esc(k.nome)}</b>${esc(falas[id])}</div></div>` }).join('') +
      `<div class="fala fala--mestre" style="animation-delay:.9s"><img src="./assets/icones/icon-192.png" alt=""><div><b>Mestre</b>${esc(respostasMestre[Math.floor(Math.random() * respostasMestre.length)])}</div></div>`
  }
  ligarLoja()
}

function htmlItem (i, d) {
  const tem = d.desbloqueios.includes(i.id)
  const btn = tem ? '<span class="mono l-ok" style="font-size:12px">✓ desbloqueado</span>'
    : `<button type="button" class="botao botao--ambar botao--mini" data-comprar="${i.id}" ${d.moedasBanco >= i.preco ? '' : 'disabled'}><span class="moeda"></span> ${i.preco}</button>`
  if (i.tipo === 'lenda') {
    const l = lendas.find(x => x.id === i.carta)
    return `<article class="item item--lenda ${tem ? '' : 'item--bloqueado'}"><img src="${imgCarta(l.id)}" alt="">
      <div class="item__corpo"><span class="item__tipo">lenda fora do baralho</span><h3>${esc(l.nome)}</h3><p>${tem ? `<b style="color:${l.cor}">${esc(l.titulo)}.</b> ${esc(l.texto)}` : 'Uma carta lendária que não entra na campanha. Desbloqueie para ler a história.'}</p>${btn}</div></article>`
  }
  const tipo = i.tipo === 'registro' ? 'registro do Mestre' : 'visual'
  return `<article class="item"><span class="item__tipo">${tipo}</span><h3>${esc(i.titulo)}</h3><p>${tem || i.tipo === 'visual' ? esc(i.texto) : 'Arquivo criptografado. Desbloqueie para ler o relato do incidente e a lição técnica.'}</p>${btn}</article>`
}

function ligarLoja () {
  $$('[data-comprar]').forEach(b => {
    b.onclick = () => {
      const i = loja.find(x => x.id === b.dataset.comprar)
      if (dados().moedasBanco < i.preco) return
      atualizar(d => { d.moedasBanco -= i.preco; d.desbloqueios.push(i.id); if (i.tipo === 'visual') d.config.tema = i.classe })
      avisar(i.tipo === 'visual' ? 'Tema aplicado. Troque quando quiser no botão do operador.' : 'Desbloqueado!')
      const y = scrollY; rotear(); scrollTo(0, y)
    }
  })
}
const hash = s => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7)

/* ---------------- Guia de Campo ---------------- */
function guia () {
  const d = dados()
  const lista = cartas.filter(x => !filtroDeck || x.deck === filtroDeck)
  const filtros = [`<button type="button" class="filtro" data-deck="0" aria-pressed="${filtroDeck === 0}">Todos · 48</button>`,
    ...Object.entries(decks).map(([n, nome]) => `<button type="button" class="filtro" data-deck="${n}" aria-pressed="${filtroDeck === +n}">D${n.padStart(2, '0')} · ${esc(nome)}</button>`)].join('')
  const lendasHtml = lendas.filter(l => d.desbloqueios.includes('lenda-' + l.id))
  palco.innerHTML = `
  <section class="tela tela--larga">
    <p class="rotulo">base de conhecimento</p>
    <h1 class="titulo-tela">Guia Técnico <em>de Campo</em></h1>
    <p class="lead">As 48 cartas do protocolo: papel real no ecossistema, quando vencem, quando perdem e com quem fazem sinergia.</p>
    <div class="filtros" role="toolbar" aria-label="Filtrar por deck">${filtros}</div>
    <div class="grade-cartas">${lista.map(x => htmlCarta(x, { tag: 'button', attrs: 'type="button"', classes: 'carta--interativa' })).join('')}</div>
    ${lendasHtml.length ? `<div class="secao"><h2>Lendas desbloqueadas</h2><div class="loja">${lendasHtml.map(l => `<article class="item item--lenda"><img src="${imgCarta(l.id)}" alt=""><div class="item__corpo"><span class="item__tipo">lenda</span><h3>${esc(l.nome)}</h3><p><b style="color:${l.cor}">${esc(l.titulo)}.</b> ${esc(l.texto)}</p></div></article>`).join('')}</div></div>` : ''}
  </section>`
  $$('.filtro').forEach(b => { b.onclick = () => { filtroDeck = +b.dataset.deck; guia() } })
  $$('.grade-cartas .carta').forEach(b => { b.onclick = () => abrirGuia(b.dataset.id) })
}

/* ---------------- Arquivo ---------------- */
function arquivo () {
  const d = dados(); const c = camp()
  const vistas = new Set(d.frentesVistas || [])
  const regs = loja.filter(i => i.tipo === 'registro' && d.desbloqueios.includes(i.id))
  const hist = c?.historico?.length ? c.historico.map(h => `<li><span>${frentePorId(h.frente).codigo} · ${h.venceu ? '✓' : '✕'} ${h.estabilidade}% · ${h.formacao.map(id => cartaPorId(id).nome).join(', ')}</span><b>${h.trocas ? h.trocas + ' swap' : ''}</b></li>`).join('') : ''
  palco.innerHTML = `
  <section class="tela">
    <p class="rotulo">registros da sala de comando</p>
    <h1 class="titulo-tela">Arquivo</h1>
    <div class="secao"><h2>Mapa de Aprendizado</h2>
      <div class="lista-aprendizado">${frentes.map(f => vistas.has(f.id)
        ? `<article><p class="rotulo">${f.codigo} · ${esc(f.sub)}</p><h3>${esc(f.nome)}</h3>${htmlLicao(f)}</article>`
        : `<article><p class="rotulo">${f.codigo}</p><h3>${esc(f.nome)}</h3><p class="trancado">⌁ Estabilize esta frente para liberar a lição.</p></article>`).join('')}</div></div>
    ${hist ? `<div class="secao"><h2>Log da campanha atual</h2><div class="painel"><ul class="moedas-lista">${hist}</ul></div></div>` : ''}
    <div class="secao"><h2>Registros do Mestre</h2>
      ${regs.length ? `<div class="lista-aprendizado">${regs.map(r => `<article><p class="rotulo">incidente real</p><h3>${esc(r.titulo)}</h3><p style="margin:0">${esc(r.texto)}</p></article>`).join('')}</div>` : '<p class="trancado">Nenhum registro desbloqueado. Visite a Taberna com Moedas de Conhecimento.</p>'}</div>
    <div class="secao"><h2>Seus dados</h2><div class="painel">${HTML_DADOS}<div class="acoes"><button type="button" class="botao botao--perigo botao--mini" id="arq-zerar">Apagar todo o progresso</button></div></div></div>
    ${d.concluidas.length ? `<div class="secao"><h2>Campanhas concluídas</h2><div class="painel"><ul class="moedas-lista">${d.concluidas.map(x => `<li><span>${new Date(x.data).toLocaleDateString('pt-BR')} · ${esc(x.nome)} · ${esc(x.patente)}</span><b>${x.fichas} fichas</b></li>`).join('')}</ul></div>
      <div class="acoes" style="margin-top:12px"><a class="botao botao--fantasma" href="#/certificado">Ver último certificado</a></div></div>` : ''}
  </section>`
}

/* ---------------- Epílogo, certificado, downtime ---------------- */
document.addEventListener('click', async e => {
  if (e.target.closest('[data-dados]')) { e.preventDefault(); $$('dialog[open]').forEach(d => d.close()); ondeDados() }
  if (e.target.closest('#arq-zerar')) {
    if (!confirm('Apagar campanha, moedas, desbloqueios e a foto deste aparelho? Não dá para desfazer.')) return
    zerarTudo(); await apagarFoto(); foto = ''; avisar('Dados apagados deste aparelho.'); ir('inicio')
  }
})

function epilogo () {
  const c = camp()
  if (!c || c.fim !== 'vitoria') return ir(c ? 'mapa' : 'inicio')
  if (c.batalha) mudarCamp(k => { k.batalha = null })
  const p = patente(c.fichas)
  const av = avaliacao(c)
  palco.innerHTML = `
  <section class="tela epilogo">
    <p class="rotulo">epílogo da campanha</p>
    <h1 class="titulo-tela">O Estado de <em>Produção Global</em></h1>
    <p class="lead" style="margin:0 auto 12px">Os alarmes vermelhos do centro de comando dão lugar ao fluxo contínuo e estável da cidade digital. O protótipo improvisado de 48 horas virou uma plataforma global resiliente, auditável e inteligente.</p>
    <p class="lead" style="margin:0 auto">Engenharia de software não é uma disputa de "qual linguagem é melhor", mas uma arte de <b>compromissos técnicos (trade-offs)</b>: cada ferramenta brilha em um contexto e vira um gargalo mortal fora de propósito.</p>
    <div class="patente"><span>patente final</span><b>${esc(p.nome)}</b><span>${esc(p.lema)}</span></div>
    <p class="lead" style="margin:0 auto">${esc(p.texto)}</p>
    <div class="numeros">
      <div><b>${c.fichas}/3</b><span>fichas restantes</span></div>
      <div><b>${av.media}%</b><span>estabilidade média</span></div>
      <div><b>${c.usadas.length}/12</b><span>cartas em campo</span></div>
      <div><b>${c.moedas}</b><span>moedas ganhas</span></div>
    </div>
    <div class="acoes" style="justify-content:center">
      <a class="botao botao--cheio botao--grande" href="#/certificado">Emitir certificado</a>
      <a class="botao botao--fantasma" href="#/arquivo">Mapa de Aprendizado</a>
      <button type="button" class="botao botao--fantasma" id="nova">Nova campanha</button>
    </div>
  </section>`
  $('#nova').onclick = () => iniciarNova()
}

function dadosCertificado () {
  const d = dados(); const c = camp()
  if (!c || c.fim !== 'vitoria') return null
  const p = patente(c.fichas); const av = avaliacao(c)
  const conquistas = [
    '6 frentes estabilizadas em produção',
    `${c.fichas} de 3 fichas de hot-swap preservadas`,
    `Estabilidade média de ${av.media}%`,
    `${c.usadas.length} de 12 cartas do squad em campo`,
    `${c.moedas} Moedas de Conhecimento`,
  ]
  const n = c.concluida ? new Date(c.concluida) : new Date()
  return {
    nome: d.perfil.nome || c.nome || 'Operador(a)', foto, patente: p.nome, resumo: p.texto, conquistas, fortes: av.fortes, melhorar: av.melhorar,
    data: n.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }),
    id: 'PP-' + Math.abs(hash(c.iniciada + (d.perfil.nome || ''))).toString(36).toUpperCase().slice(0, 8),
  }
}

function certificado () {
  const x = dadosCertificado()
  if (!x) { avisar('Conclua uma campanha para emitir o certificado.'); return ir(camp() ? 'mapa' : 'inicio') }
  const lista = a => `<ul>${a.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`
  palco.innerHTML = `
  <section class="tela">
    <div class="acoes nao-imprimir" style="justify-content:space-between;margin-bottom:16px">
      <div><p class="rotulo">certificado ilustrativo</p><h1 class="titulo-tela" style="margin:0">Certificado</h1></div>
      <div class="acoes"><button type="button" class="botao botao--cheio" id="png">Baixar PNG</button><button type="button" class="botao" id="imprimir">Imprimir / PDF</button></div>
    </div>
    <article class="certificado" aria-label="Certificado">
      <div class="cert__topo"><span class="cert__marca"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#hexa"/></svg>PROTOCOLO // PRODUÇÃO</span><span class="cert__id">ID ${x.id} · ${esc(x.data)}</span></div>
      <div class="cert__centro">
        <div class="cert__rotulo">certificado ilustrativo</div>
        <div class="cert__titulo">Campanha concluída em produção</div>
        <div class="cert__nome">${x.foto ? `<img src="${x.foto}" alt="">` : ''}${esc(x.nome)}</div>
        <div class="cert__patente">Patente: ${esc(x.patente)}</div>
        <p class="cert__texto">${esc(x.resumo)}</p>
      </div>
      <div class="cert__colunas">
        <div><h4>Conquistas</h4>${lista(x.conquistas)}</div>
        <div><h4>Habilidades inatas</h4>${lista(x.fortes)}</div>
        <div><h4>Pontos a melhorar</h4>${lista(x.melhorar)}</div>
      </div>
      <div class="cert__rodape"><span>Arquitetos do Caos · RPG de Cartas</span><span class="cert__assinatura"><b>O MESTRE</b>narrador do protocolo</span><span>documento ilustrativo</span></div>
    </article>
  </section>`
  $('#imprimir').onclick = () => print()
  $('#png').onclick = async e => { e.target.disabled = true; try { await baixarPNG(x) } finally { e.target.disabled = false } }
}

function downtime () {
  const c = camp()
  if (!c || c.fim !== 'downtime') return ir(c ? 'mapa' : 'inicio')
  const ult = c.historico[c.historico.length - 1]
  const f = frentePorId(ult.frente)
  palco.innerHTML = `
  <section class="tela epilogo">
    <p class="rotulo rotulo--erro">incidente encerrado</p>
    <h1 class="titulo-tela" style="color:var(--neon-red);text-shadow:0 0 24px var(--neon-red)">Downtime Total</h1>
    <p class="lead" style="margin:0 auto 16px">O sistema caiu em <b>${esc(f.nome)}</b> com estabilidade de ${ult.estabilidade}%. Sem fichas de hot-swap para conter a falha, a operação foi desligada.</p>
    <p class="lead" style="margin:0 auto 16px">"Toda queda vira aprendizado se a gente fizer o post-mortem direito", diz o Mestre. "Releia o cenário, pense no que o problema exigia e monte um squad que cubra as frentes que vêm pela frente."</p>
    <div class="numeros"><div><b>${ult.frente - 1}/6</b><span>frentes estabilizadas</span></div><div><b>${c.usadas.length}/12</b><span>cartas em campo</span></div><div><b>${c.moedas}</b><span>moedas ganhas</span></div><div><b>${c.historico.reduce((s, h) => s + h.tentativas, 0)}</b><span>deploys</span></div></div>
    <div class="painel" style="text-align:left">${htmlLicao(f)}</div>
    <div class="acoes" style="justify-content:center;margin-top:18px">
      <button type="button" class="botao botao--cheio botao--grande" id="nova">Nova campanha</button>
      <a class="botao botao--fantasma" href="#/guia">Estudar o Guia de Campo</a>
    </div>
  </section>`
  $('#nova').onclick = () => iniciarNova()
}

/* ---------------- Inicialização ---------------- */
lerFoto().then(f => { foto = f || ''; desenharHud(); if (foto) rotear() })
rotear()

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(e => console.warn('SW', e)))
}
