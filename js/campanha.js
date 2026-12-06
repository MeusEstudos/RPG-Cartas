// Motor da campanha: resolução por consequência, fichas de hot-swap, moedas e patentes.
import { cartaPorId, TAM_SQUAD, POR_FRENTE } from './dados/cartas.js'
import { frentes, LIMIAR_PADRAO } from './dados/frentes.js'

// Regras numéricas. A estabilidade começa em 100 e cada deploy aplica, nesta ordem:
// requisitos descobertos (−peso), armadilhas (−dano), cartas ociosas, redundância e sinergias.
export const FICHAS_INICIAIS = 3 // fichas de hot-swap da campanha inteira
export const PENALIDADE_NEUTRA = 3 // carta que não resolve nem atrapalha a frente
export const BONUS_REDUNDANCIA = 5 // duas ou mais cartas cobrindo o mesmo requisito
export const BONUS_SINERGIA = 3 // por par de cartas com sinergia em campo
export const TETO_SINERGIA = 9 // limite do bônus de sinergia por deploy

// Estado salvo em localStorage (dados().campanha). `batalha` guarda a frente em andamento:
// formação, fase (escalando | executando | falha | vitoria), tentativas, trocas e resultado.
export function novaCampanha (nome) {
  return {
    versao: 2, nome: nome || 'Operador(a)', squad: [], fase: 'draft',
    frente: 1, fichas: FICHAS_INICIAIS, moedas: 0, usadas: [],
    historico: [], desbloqueios: [], tabernas: [], fim: null,
    iniciada: new Date().toISOString(), concluida: null,
  }
}

export const limiar = f => f.limiar ?? LIMIAR_PADRAO

/**
 * Executa a formação em produção. Devolve estabilidade final, se sobreviveu,
 * o estado de cada slot e um log técnico narrado pelo Mestre.
 */
export function resolver (frente, formacao) {
  const ids = formacao.filter(Boolean)
  const log = []
  const slots = Object.fromEntries(ids.map(id => [id, { status: 'neutro', motivos: [] }]))
  let est = 100

  for (const g of frente.grupos) {
    const presentes = ids.filter(id => g.cartas.includes(id))
    if (presentes.length) {
      log.push({ tipo: 'ok', grupo: g.nome, texto: g.ok, cartas: presentes })
      presentes.forEach(id => { slots[id].status = 'forte'; slots[id].motivos.push(g.nome) })
      if (presentes.length > 1) {
        est += BONUS_REDUNDANCIA
        log.push({ tipo: 'info', bonus: BONUS_REDUNDANCIA, texto: `redundância em "${g.nome}": ${presentes.map(nomeDe).join(' + ')} cobrem a mesma frente (+${BONUS_REDUNDANCIA})` })
      }
    } else {
      est -= g.peso
      log.push({ tipo: 'erro', grupo: g.nome, titulo: `Requisito descoberto: ${g.nome}`, texto: g.falha, dano: g.peso })
    }
  }

  for (const a of frente.armadilhas) {
    if (a.seNao && ids.some(id => a.seNao.includes(id))) continue
    for (const id of ids.filter(i => a.cartas.includes(i))) {
      est -= a.dano
      slots[id].status = 'falha'
      slots[id].motivos.push(a.titulo)
      log.push({ tipo: 'erro', titulo: a.titulo, texto: a.texto.replaceAll('{carta}', nomeDe(id)), dano: a.dano, cartas: [id] })
    }
  }

  for (const id of ids) {
    if (slots[id].status !== 'neutro') continue
    est -= PENALIDADE_NEUTRA
    const c = cartaPorId(id)
    log.push({ tipo: 'aviso', titulo: 'Posto ocioso', texto: `${c.nome} brilha em: ${minuscula(c.vence)} Aqui, porém, não ataca o gargalo desta frente.`, dano: PENALIDADE_NEUTRA, cartas: [id] })
  }

  const pares = sinergias(ids)
  if (pares.length) {
    const bonus = Math.min(TETO_SINERGIA, pares.length * BONUS_SINERGIA)
    est += bonus
    log.push({ tipo: 'info', bonus, texto: `sinergia detectada: ${pares.map(([a, b]) => `${nomeDe(a)} ⇄ ${nomeDe(b)}`).join(', ')} (+${bonus})` })
  }

  est = Math.max(0, Math.min(100, est))
  return { estabilidade: est, venceu: est >= limiar(frente), log, slots, sinergias: pares }
}

export function sinergias (ids) {
  const pares = []
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = cartaPorId(ids[i]); const b = cartaPorId(ids[j])
      if (a.sin.includes(b.id) || b.sin.includes(a.id)) pares.push([a.id, b.id])
    }
  }
  return pares
}

/** Regra das 12 cartas: depois desta frente, as cartas nunca escaladas precisam caber nas vagas restantes. */
export function validarCobertura (estado, formacao) {
  const usadas = new Set([...estado.usadas, ...formacao])
  const faltam = estado.squad.filter(id => !usadas.has(id))
  const vagas = (frentes.length - estado.frente) * POR_FRENTE
  return { ok: faltam.length <= vagas, faltam, vagas }
}

export function registrarUso (estado, ids) {
  const novas = ids.filter(id => !estado.usadas.includes(id))
  estado.usadas.push(...novas)
  return novas
}

/** Moedas de Conhecimento ao vencer uma frente. */
export function calcularMoedas ({ estabilidade, trocas, novas }) {
  const itens = [['Frente estabilizada', 10]]
  if (estabilidade >= 80) itens.push(['Eficiência (estabilidade ≥ 80%)', 5])
  if (trocas === 0) itens.push(['Sem hot-swap nesta frente', 5])
  if (novas > 0) itens.push([`Cobertura do squad (${novas} carta${novas > 1 ? 's' : ''} estreando)`, novas * 2])
  return { itens, total: itens.reduce((s, [, v]) => s + v, 0) }
}

export const BONUS_COBERTURA_FINAL = 10

export function patente (fichas) {
  if (fichas >= 3) return { nome: 'Arquiteto(a) Principal', lema: 'Zero Downtime', texto: 'Você leu cada cenário com precisão antes mesmo de ir para produção, equilibrando código, infraestrutura, segurança e processos humanos sem precisar refatorar sob fogo.' }
  if (fichas >= 1) return { nome: 'Engenheiro(a) de Guerra', lema: 'Resiliência sob Fogo', texto: 'Você sentiu o peso de escolhas inadequadas em produção, diagnosticou os gargalos reais e executou trocas cirúrgicas a tempo de salvar a operação.' }
  return { nome: 'Sobrevivente das Trincheiras', lema: 'Lição Aprendida na Dor', texto: 'O sistema sobreviveu por margem mínima após crises severas de arquitetura; cada falha enfrentada ensinou por que nenhum projeto se sustenta apenas com código isolado.' }
}

/** Habilidades inatas e pontos a melhorar, deduzidos do histórico da campanha. */
export function avaliacao (estado) {
  const fortes = []; const melhorar = []
  const hist = estado.historico
  const primeira = hist.filter(h => h.tentativas === 1 && h.venceu)
  const nomesF = id => frentes.find(f => f.id === id).sub
  const porFrente = id => hist.filter(h => h.frente === id)
  const venceuDePrimeira = id => primeira.some(h => h.frente === id)
  const tema = {
    1: ['Visão de produto e priorização', 'Validar a ideia antes de escolher arquitetura pesada'],
    2: ['Arquitetura concorrente e escalável', 'Diferença entre I/O bloqueante e concorrência real'],
    3: ['Rigor com integridade de dados', 'Transações ACID e tipagem em domínios financeiros'],
    4: ['Pensamento de baixo nível e latência', 'Custo de memória das abstrações e do garbage collector'],
    5: ['Resposta a incidentes sob pressão', 'Observabilidade, versionamento e defesa em conjunto'],
    6: ['Cultura de qualidade e entrega contínua', 'Testes e revisão antes de acelerar deploys'],
  }
  for (const f of frentes) {
    if (!porFrente(f.id).length) continue
    if (venceuDePrimeira(f.id)) fortes.push(tema[f.id][0])
    else melhorar.push(`${tema[f.id][1]} (${nomesF(f.id)})`)
  }
  const media = hist.length ? Math.round(hist.filter(h => h.venceu).reduce((s, h) => s + h.estabilidade, 0) / Math.max(1, hist.filter(h => h.venceu).length)) : 0
  if (estado.squad.length && estado.usadas.length === estado.squad.length) fortes.push('Uso consciente de todo o squad')
  if (media >= 85) fortes.push('Formações enxutas, quase sem desperdício')
  if (!fortes.length) fortes.push('Persistência: chegou até o fim mesmo sob fogo')
  if (!melhorar.length) melhorar.push('Explorar formações alternativas: cada frente tem mais de uma solução vencedora')
  return { fortes, melhorar, media }
}

export function squadValido (squad) { return squad.length === TAM_SQUAD }

const nomeDe = id => cartaPorId(id)?.nome ?? id
const minuscula = s => s.charAt(0).toLowerCase() + s.slice(1)
