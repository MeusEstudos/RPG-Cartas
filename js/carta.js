/* --------------------------------------------------------------------------
   Renderização das cartas. Toda carta do jogador tem um retrato reservado
   para a foto de quem joga.
   -------------------------------------------------------------------------- */
import { rotulosAtributos } from './dados/rotulos.js';
import { dominios } from './dados/conceitos.js';

export const esc = (t = '') =>
  String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const silhueta = `<svg viewBox="0 0 64 48" aria-hidden="true" class="silhueta"><circle cx="32" cy="18" r="9" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M14 46c2-10 9.5-15 18-15s16 5 18 15" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`;

export function retrato(foto, nome, { classe = '' } = {}) {
  if (foto)
    return `<span class="retrato ${classe}"><img src="${foto}" alt="Foto de ${esc(nome || 'quem joga')}" loading="lazy" decoding="async"><span class="retrato__luz" aria-hidden="true"></span></span>`;
  return `<span class="retrato retrato--vazio ${classe}" title="Espaço reservado para a sua foto">${silhueta}<small>sua foto aqui</small></span>`;
}

export function barras(attr) {
  return Object.entries(attr)
    .map(
      ([k, v]) => `<span class="atributo"><span>${esc(rotulosAtributos[k] || k)}</span><span class="atributo__barra" role="img" aria-label="${v} de 5">${Array.from({ length: 5 }, (_, i) => `<i${i < v ? ' class="on"' : ''}></i>`).join('')}</span></span>`
    )
    .join('');
}

export const chipsDominio = (tags, cls = '') =>
  tags.map((t) => `<span class="chip chip--dom ${cls}" title="${esc(dominios[t]?.texto || '')}">${esc(dominios[t]?.nome || t)}</span>`).join('');

/**
 * modo: 'completa' (coleção/detalhe) | 'mao' (batalha) | 'mini' (recompensas, listas)
 */
export function htmlCarta(c, { foto = '', nome = '', modo = 'completa', previsao = null, custo = c.custo, travada = false, attrs = '' } = {}) {
  const tipo = c.tipo === 'linguagem' ? 'linguagem' : 'prática';
  const badge = previsao?.av ? `<span class="eficacia eficacia--${previsao.av.rotulo}">${{ ideal: 'ideal ×2', neutro: 'neutro', inadequado: 'fraco ×½' }[previsao.av.rotulo]}</span>` : '';
  const numeros = previsao
    ? `<span class="cartaj__prev">${previsao.dano ? `<span title="Impacto previsto">✦ ${previsao.dano}</span>` : ''}${previsao.bloqueio ? `<span title="Cobertura prevista">◈ ${previsao.bloqueio}</span>` : ''}${previsao.sinergia ? '<span class="sinergia" title="Sinergia ativa">∞</span>' : ''}</span>`
    : '';
  const custoMudou = custo !== c.custo ? ' cartaj__custo--mudou' : '';
  const cab = `
    <span class="cartaj__topo">
      <span class="cartaj__custo${custoMudou}" title="Custo: ${custo} de CPU"><b>${custo}</b><small>cpu</small></span>
      <span class="cartaj__tipo">${tipo}</span>
      <span class="cartaj__sigilo" aria-hidden="true">${esc(c.simbolo)}</span>
    </span>`;
  const ret = `<span class="cartaj__retrato">${retrato(foto, nome)}<span class="cartaj__selo" aria-hidden="true">${esc(c.simbolo)}</span></span>`;
  const id = `<span class="cartaj__nome">${esc(c.nome)}</span><span class="cartaj__classe">${esc(c.classe)}</span>`;

  if (modo === 'mini')
    return `<span class="cartaj cartaj--mini" style="--cor:${c.cor}" ${attrs}>${cab}${ret}${id}</span>`;

  if (modo === 'mao')
    return `<span class="cartaj cartaj--mao${travada ? ' cartaj--travada' : ''}" style="--cor:${c.cor}" ${attrs}>
      ${cab}${ret}${id}
      <span class="cartaj__acao"><b>${esc(c.acao.nome)}</b>${esc(c.acao.texto)}</span>
      ${badge}${numeros}
      ${travada ? '<span class="cartaj__trava">⊗ deadlock</span>' : ''}
    </span>`;

  return `<article class="cartaj cartaj--completa" style="--cor:${c.cor}" ${attrs}>
    ${cab}${ret}${id}
    <span class="cartaj__atributos">${barras(c.atributos)}</span>
    <span class="cartaj__acao"><b>Ação · ${esc(c.acao.nome)}</b>${esc(c.acao.texto)}</span>
    ${c.efeito.sinergia ? `<span class="cartaj__bloco cartaj__bloco--sin"><b>Sinergia</b>${esc(c.efeito.sinergia.texto)}</span>` : ''}
    <span class="cartaj__bloco cartaj__bloco--fraq"><b>Fraqueza · ${esc(c.fraqueza.nome)}</b>${esc(c.fraqueza.texto)}</span>
    <span class="cartaj__resumo">${esc(c.resumo)}</span>
    <span class="cartaj__tags">${chipsDominio(c.tags)}</span>
    ${badge}${numeros}
  </article>`;
}

/** Ficha educativa completa (painel ao lado da carta no detalhe). */
export function htmlFicha(c) {
  return `
    <div class="ficha">
      <p class="rotulo">${c.tipo === 'linguagem' ? 'linguagem de programação' : 'ferramenta ou prática'}</p>
      <h2 class="ficha__titulo">${esc(c.nome)}</h2>
      <p class="ficha__pers">${esc(c.personalidade)}</p>
      <dl class="ficha__dados">
        <div><dt>Paradigma</dt><dd>${esc(c.paradigma)}</dd></div>
        <div><dt>Casos reais</dt><dd>${esc(c.casos)}</dd></div>
      </dl>
      <div class="ficha__colunas">
        <div><h3>Pontos fortes</h3><ul>${c.forcas.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
        <div><h3>Limitações</h3><ul class="ficha__limites">${c.limites.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>
      </div>
      <h3>Na prática</h3>
      <pre class="codigo"><code>${esc(c.codigo)}</code></pre>
      <h3>Brilha em</h3>
      <ul class="ficha__dominios">${c.tags.map((t) => `<li><span class="chip chip--dom">${esc(dominios[t].nome)}</span> ${esc(c.porque[t] || '')}</li>`).join('')}</ul>
      ${(c.fracoEm || []).length ? `<h3>Sofre em</h3><ul class="ficha__dominios ficha__dominios--fraco">${c.fracoEm.map((t) => `<li><span class="chip chip--dom chip--fraco">${esc(dominios[t].nome)}</span> ${esc(c.porqueNao[t] || '')}</li>`).join('')}</ul>` : ''}
    </div>`;
}
