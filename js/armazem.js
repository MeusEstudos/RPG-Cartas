/* --------------------------------------------------------------------------
   Armazenamento local (offline). Campanha e preferências em localStorage;
   a foto do operador em IndexedDB (com localStorage como reserva).
   -------------------------------------------------------------------------- */
const CHAVE = 'rpg-cartas:v2';

const padrao = () => ({
  perfil: { nome: '' },
  config: { tutorialVisto: false, tema: '', som: true },
  campanha: null, // estado da campanha em andamento (ver campanha.js)
  desbloqueios: [], // itens da loja comprados (permanentes entre campanhas)
  moedasBanco: 0, // moedas acumuladas entre campanhas
  concluidas: [], // resumo de campanhas encerradas
});

let estado = carregar();

function carregar () {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (!bruto) return padrao();
    const d = JSON.parse(bruto);
    const p = padrao();
    return { ...p, ...d, perfil: { ...p.perfil, ...d.perfil }, config: { ...p.config, ...d.config } };
  } catch {
    return padrao();
  }
}

export function salvar () {
  try { localStorage.setItem(CHAVE, JSON.stringify(estado)) } catch (e) { console.warn('Não foi possível salvar', e) }
}

export const dados = () => estado

export function atualizar (fn) { fn(estado); salvar() }

export function zerarTudo () {
  const nome = estado.perfil.nome
  estado = padrao()
  estado.perfil.nome = nome
  salvar()
}

/* ---------------- Foto do operador (IndexedDB, com localStorage de reserva) ---------------- */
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
