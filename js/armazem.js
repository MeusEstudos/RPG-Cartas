/* --------------------------------------------------------------------------
   Armazenamento local (offline). Progresso em localStorage; a foto do
   jogador em IndexedDB (com localStorage como reserva).
   -------------------------------------------------------------------------- */
import { colecaoInicial, deckInicial, TAMANHO_DECK, cartaPorId } from './dados/cartas.js';

const CHAVE = 'rpg-cartas:v1';
const MAX_HISTORICO = 40;

const padrao = () => ({
  perfil: { nome: '', criado: Date.now() },
  config: { dificuldade: 'pleno', tutorialVisto: false, onboarding: false },
  colecao: [...colecaoInicial],
  deck: [...deckInicial],
  missoes: {}, // id -> { vitorias, derrotas, estrelas, melhorPrecisao }
  diario: [], // chaves de conceitos desbloqueados (ex.: 'estado:leak', 'ameaca:nmais1', 'carta:python')
  historico: [],
});

let estado = carregar();

function carregar() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return padrao();
    const d = JSON.parse(bruto);
    const p = padrao();
    const s = { ...p, ...d, perfil: { ...p.perfil, ...d.perfil }, config: { ...p.config, ...d.config } };
    s.colecao = (s.colecao || []).filter((id) => cartaPorId[id]);
    s.deck = (s.deck || []).filter((id) => s.colecao.includes(id));
    if (s.deck.length !== TAMANHO_DECK) s.deck = [...deckInicial];
    return s;
  } catch {
    return padrao();
  }
}

export function salvar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(estado));
  } catch (e) {
    console.warn('Não foi possível salvar o progresso', e);
  }
}

export const dados = () => estado;

export function atualizar(fn) {
  fn(estado);
  salvar();
}

export function desbloquearConceitos(chaves) {
  const novos = chaves.filter((k) => !estado.diario.includes(k));
  if (novos.length) {
    estado.diario.push(...novos);
    salvar();
  }
  return novos;
}

export function registrarPartida(resumo, recompensas = []) {
  const m = (estado.missoes[resumo.missao] ||= { vitorias: 0, derrotas: 0, estrelas: 0, melhorPrecisao: 0 });
  if (resumo.resultado === 'vitoria') {
    m.vitorias++;
    m.estrelas = Math.max(m.estrelas, resumo.estrelas);
    m.melhorPrecisao = Math.max(m.melhorPrecisao, resumo.precisao);
  } else m.derrotas++;
  const novasCartas = [];
  if (resumo.resultado === 'vitoria')
    for (const id of recompensas)
      if (!estado.colecao.includes(id)) {
        estado.colecao.push(id);
        novasCartas.push(id);
      }
  const novosConceitos = [
    ...resumo.conceitos,
    ...resumo.cartas.map((id) => 'carta:' + id),
    ...novasCartas.map((id) => 'carta:' + id),
  ].filter((k, i, a) => a.indexOf(k) === i && !estado.diario.includes(k));
  estado.diario.push(...novosConceitos);
  estado.historico.unshift({ ...resumo, novosConceitos: novosConceitos.length, novasCartas });
  estado.historico = estado.historico.slice(0, MAX_HISTORICO);
  salvar();
  return { novasCartas, novosConceitos };
}

export function zerarProgresso() {
  const nome = estado.perfil.nome;
  estado = padrao();
  estado.perfil.nome = nome;
  estado.config.onboarding = true;
  salvar();
}

/* ---------------- Foto do jogador ---------------- */
const DB = 'rpg-cartas';
const LOJA = 'midia';
const CHAVE_FOTO_LS = 'rpg-cartas:foto';

function abrirDB() {
  return new Promise((ok, falha) => {
    if (!('indexedDB' in self)) return falha(new Error('sem IndexedDB'));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(LOJA);
    req.onsuccess = () => ok(req.result);
    req.onerror = () => falha(req.error);
  });
}

async function op(modo, fn) {
  const db = await abrirDB();
  return new Promise((ok, falha) => {
    const tx = db.transaction(LOJA, modo);
    const req = fn(tx.objectStore(LOJA));
    tx.oncomplete = () => ok(req?.result);
    tx.onerror = () => falha(tx.error);
  });
}

export async function lerFoto() {
  try {
    const v = await op('readonly', (s) => s.get('foto'));
    if (v) return v;
  } catch {}
  return localStorage.getItem(CHAVE_FOTO_LS) || '';
}

export async function salvarFoto(dataUrl) {
  try {
    await op('readwrite', (s) => s.put(dataUrl, 'foto'));
    localStorage.removeItem(CHAVE_FOTO_LS);
  } catch {
    localStorage.setItem(CHAVE_FOTO_LS, dataUrl);
  }
}

export async function apagarFoto() {
  try { await op('readwrite', (s) => s.delete('foto')); } catch {}
  localStorage.removeItem(CHAVE_FOTO_LS);
}
