/* --------------------------------------------------------------------------
   Motor de batalha: lógica pura, sem DOM. A interface lê o estado e drena
   a lista de eventos para animar e ensinar.
   -------------------------------------------------------------------------- */
import { cartaPorId } from './dados/cartas.js';
import { estados as defEstados } from './dados/conceitos.js';
import { dificuldades } from './dados/missoes.js';

export const TAM_MAO = 5;
const CPU_MAX = 5;
const LEAK_MAX = 4;
const CHANCE_RACE = 0.35;

const embaralhar = (arr, rng) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export class Batalha {
  constructor({ missao, deck, dificuldade = 'pleno', rng = Math.random }) {
    const dif = dificuldades[dificuldade] || dificuldades.pleno;
    this.missao = missao;
    this.dif = dif;
    this.difId = dificuldade;
    this.rng = rng;
    this.prazo = Math.max(4, missao.prazo + dif.prazo);
    this.jogador = { vida: dif.vida, vidaMax: dif.vida, cobertura: 0, energia: 0, energiaMax: 3, estados: {} };
    const hp = Math.round(missao.severidade * dif.hpBoss);
    this.inimigo = { nome: missao.chefe, vida: hp, vidaMax: hp, estados: {} };
    let uid = 0;
    this.compra = embaralhar(deck.map((id) => ({ uid: ++uid, id })), rng);
    this.mao = [];
    this.descarte = [];
    this.turno = 0;
    this.jogadasTurno = [];
    this.fim = null; // 'vitoria' | 'derrota'
    this.motivoFim = '';
    this.eventos = [];
    this.stats = { jogadas: 0, ideais: 0, inadequadas: 0, falhas: 0, dano: 0, recebido: 0, maiorGolpe: null, conceitos: new Set(), cartasUsadas: new Set(), melhores: [] };
    for (const [e, q] of Object.entries(missao.inicio || {})) this._aplicar(this.jogador, e, q, true);
    this.iniciarTurno();
  }

  /* ---------------- consultas ---------------- */
  get ameaca() {
    const a = this.missao.ameacas;
    return a[(this.turno - 1) % a.length];
  }
  get proximaAmeaca() {
    const a = this.missao.ameacas;
    return a[this.turno % a.length];
  }
  est(alvo, nome) {
    return alvo.estados[nome] || 0;
  }
  mostraDicas() {
    return this.dif.dicas || this.est(this.jogador, 'observavel') > 0;
  }
  custoDe(inst) {
    const c = cartaPorId[inst.id];
    if (this.est(this.jogador, 'cache') > 0 && c.custo > 0) return 0;
    return c.custo;
  }
  podeJogar(inst) {
    return !this.fim && !inst.travada && this.custoDe(inst) <= this.jogador.energia;
  }

  /** Avalia a eficácia de uma carta contra a ameaça do turno. */
  avaliar(id, ameaca = this.ameaca) {
    const c = cartaPorId[id];
    const tagIdeal = c.tags.find((t) => ameaca.favorece.includes(t));
    const tagFraca = (c.fracoEm || []).find((t) => ameaca.favorece.includes(t));
    let rotulo = 'neutro', mult = 1;
    if (tagIdeal && !tagFraca) { rotulo = 'ideal'; mult = 2; }
    else if (tagFraca && !tagIdeal) { rotulo = 'inadequado'; mult = 0.5; }
    const fraqBoss = c.tags.some((t) => this.missao.fraquezas.includes(t)) ? 1.25 : 1;
    return { rotulo, mult, tagIdeal, tagFraca, fraqBoss };
  }

  /** Prevê o impacto (para exibir na carta). */
  prever(id) {
    const c = cartaPorId[id];
    const ef = c.efeito;
    const av = this.avaliar(id);
    const sin = this._sinergiaAtiva(c);
    let dano = 0, bloqueio = 0;
    if (ef.dano) dano = this._danoPorGolpe(ef.dano + (sin?.dano || 0), av) * (ef.golpes || 1);
    if (ef.bloqueio) bloqueio = this._bloqueio(ef.bloqueio + (sin?.bloqueio || 0), av);
    return { dano, bloqueio, av, sinergia: !!sin };
  }

  /* ---------------- fluxo ---------------- */
  iniciarTurno() {
    this.turno++;
    const j = this.jogador;
    j.energiaMax = Math.min(CPU_MAX, 3 + Math.floor((this.turno - 1) / 2));
    j.energia = j.energiaMax;
    j.cobertura = 0;
    this.jogadasTurno = [];
    this.stats.conceitos.add('ameaca:' + this.ameaca.id);

    // Memory leak cresce e drena estabilidade
    const leak = this.est(j, 'leak');
    if (leak > 0) {
      j.vida = Math.max(0, j.vida - leak);
      this.stats.recebido += leak;
      this.eventos.push({ tipo: 'leak', valor: leak });
      j.estados.leak = Math.min(LEAK_MAX, leak + 1);
      if (j.vida <= 0) return this._encerrar('derrota', 'O vazamento de memória consumiu toda a estabilidade do sistema.');
    }

    this._comprar(TAM_MAO);

    // Deadlock trava uma carta da mão
    if (this.est(j, 'deadlock') > 0 && this.mao.length) {
      const alvo = this.mao[Math.floor(this.rng() * this.mao.length)];
      alvo.travada = true;
      this._reduzir(j, 'deadlock');
      this.eventos.push({ tipo: 'deadlock', carta: alvo.id });
    }
    this.eventos.push({ tipo: 'turno', turno: this.turno, ameaca: this.ameaca });
  }

  jogar(uid) {
    const idx = this.mao.findIndex((c) => c.uid === uid);
    if (idx < 0 || this.fim) return null;
    const inst = this.mao[idx];
    if (inst.travada) return { erro: 'Esta carta está travada por um deadlock neste turno.' };
    const custo = this.custoDe(inst);
    if (custo > this.jogador.energia) return { erro: 'CPU insuficiente para esta carta.' };

    const c = cartaPorId[inst.id];
    const j = this.jogador, ini = this.inimigo, ef = c.efeito;
    j.energia -= custo;
    if (c.custo > 0 && this.est(j, 'cache') > 0) this._reduzir(j, 'cache');
    this.mao.splice(idx, 1);
    this.descarte.push(inst);

    const sin = this._sinergiaAtiva(c);
    this.jogadasTurno.push(c.id);
    this.stats.cartasUsadas.add(c.id);
    this.stats.jogadas++;

    // Race condition: a jogada pode simplesmente não acontecer
    if (this.est(j, 'race') > 0 && this.rng() < CHANCE_RACE) {
      this.stats.falhas++;
      this.stats.conceitos.add('estado:race');
      const r = { carta: c.id, falhou: true, rotulo: 'falha', titulo: 'Race Condition!', texto: `${c.nome} foi executada fora de ordem e o efeito se perdeu. Em sistemas concorrentes, sem coordenação, o resultado depende de quem chega primeiro.` };
      this.eventos.push({ tipo: 'jogada', ...r });
      return r;
    }

    const av = this.avaliar(c.id);
    if (av.rotulo === 'ideal') this.stats.ideais++;
    if (av.rotulo === 'inadequado') this.stats.inadequadas++;
    if (av.tagIdeal) this.stats.conceitos.add('dominio:' + av.tagIdeal);
    if (av.tagFraca) this.stats.conceitos.add('dominio:' + av.tagFraca);

    const res = { carta: c.id, rotulo: av.rotulo, dano: 0, bloqueio: 0, cura: 0, extras: [] };

    if (ef.dano) {
      const porGolpe = this._danoPorGolpe(ef.dano + (sin?.dano || 0), av);
      const golpes = ef.golpes || 1;
      res.dano = porGolpe * golpes;
      res.golpes = golpes;
      ini.vida = Math.max(0, ini.vida - res.dano);
      this.stats.dano += res.dano;
      if (!this.stats.maiorGolpe || res.dano > this.stats.maiorGolpe.dano) this.stats.maiorGolpe = { carta: c.id, dano: res.dano };
    }
    if (ef.bloqueio) {
      res.bloqueio = this._bloqueio(ef.bloqueio + (sin?.bloqueio || 0), av);
      j.cobertura += res.bloqueio;
      this.stats.conceitos.add('extra:cobertura');
    }
    if (ef.cura) {
      const antes = j.vida;
      j.vida = Math.min(j.vidaMax, j.vida + ef.cura);
      res.cura = j.vida - antes;
    }
    if (ef.limpar) {
      for (const [e, q] of Object.entries(ef.limpar)) {
        if (!j.estados[e]) continue;
        j.estados[e] = q === 'tudo' ? 0 : Math.max(0, j.estados[e] - q);
        if (!j.estados[e]) delete j.estados[e];
        res.extras.push(`${defEstados[e].nome} ${q === 'tudo' ? 'removido' : 'reduzido'}`);
      }
    }
    for (const [e, q] of Object.entries(ef.jogador || {})) {
      this._aplicar(j, e, q);
      res.extras.push(`+${defEstados[e].nome}`);
    }
    for (const [e, q] of Object.entries(ef.inimigo || {})) {
      this._aplicar(ini, e, q);
      res.extras.push(`${defEstados[e].nome} na ameaça`);
    }
    const compra = (ef.comprar || 0) + (sin?.comprar || 0);
    if (compra) this._comprar(compra);
    if (ef.energia) j.energia += ef.energia;
    if (sin) res.sinergia = sin.texto;

    // Efeito colateral (fraqueza da linguagem)
    if (ef.risco && !ef.risco.evitarCom?.some((x) => this.jogadasTurno.includes(x)) && this.rng() < ef.risco.chance) {
      const aplicado = this._aplicar(j, ef.risco.estado, ef.risco.qtd);
      res.risco = aplicado ? ef.risco.texto : `${ef.risco.texto.split(':')[0]}: o Escudo de Tipos segurou o efeito colateral.`;
    }

    // Texto educativo
    if (av.rotulo === 'ideal') {
      res.titulo = 'Jogada ideal';
      res.texto = c.porque[av.tagIdeal] || this.ameaca.licao;
    } else if (av.rotulo === 'inadequado') {
      res.titulo = 'Ferramenta inadequada';
      res.texto = (c.porqueNao[av.tagFraca] || '') + ' ' + this.ameaca.licao;
    } else {
      res.titulo = 'Efeito parcial';
      res.texto = this.ameaca.licao;
    }
    if (av.rotulo === 'ideal') this.stats.melhores.push({ carta: c.id, ameaca: this.ameaca.id, tag: av.tagIdeal });

    this.eventos.push({ tipo: 'jogada', ...res });
    if (ini.vida <= 0) this._encerrar('vitoria', `${this.missao.chefe} foi resolvido.`);
    return res;
  }

  encerrarTurno() {
    if (this.fim) return;
    const j = this.jogador, ini = this.inimigo, am = this.ameaca;
    this.descarte.push(...this.mao.map((c) => ({ uid: c.uid, id: c.id })));
    this.mao = [];
    // estados do turno do jogador expiram antes da ação da ameaça
    for (const e of ['refatorado', 'observavel', 'race']) this._reduzir(j, e);

    const ev = { tipo: 'ameaca', ameaca: am, dano: 0, absorvido: 0, aplicados: [], bloqueados: [] };
    if (this.est(ini, 'contido') > 0) {
      this._reduzir(ini, 'contido');
      ev.contido = true;
    } else {
      let dano = am.acao.dano * this.dif.danoBoss;
      if (this.est(ini, 'mitigado') > 0) dano *= 0.6;
      if (this.est(j, 'escalado') > 0) dano *= 0.7;
      dano = Math.round(dano);
      const absorvido = Math.min(j.cobertura, dano);
      ev.dano = dano - absorvido;
      ev.absorvido = absorvido;
      j.vida = Math.max(0, j.vida - ev.dano);
      this.stats.recebido += ev.dano;
      for (const [e, q] of Object.entries(am.acao.jogador || {})) {
        if (this._aplicar(j, e, q)) ev.aplicados.push(e);
        else ev.bloqueados.push(e);
      }
    }
    for (const e of ['escalado']) this._reduzir(j, e);
    for (const e of ['diagnosticado', 'mitigado']) this._reduzir(ini, e);
    this.eventos.push(ev);

    if (j.vida <= 0) return this._encerrar('derrota', 'A estabilidade do sistema chegou a zero: indisponibilidade total.');
    if (this.turno >= this.prazo) return this._encerrar('derrota', 'O prazo do sprint estourou antes de o problema ser resolvido.');
    this.iniciarTurno();
  }

  desistir() {
    this._encerrar('derrota', 'Você recuou da missão.');
  }

  drenarEventos() {
    const e = this.eventos;
    this.eventos = [];
    return e;
  }

  resumo() {
    const s = this.stats;
    const precisao = s.jogadas ? Math.round((s.ideais / s.jogadas) * 100) : 0;
    const vidaPct = Math.round((this.jogador.vida / this.jogador.vidaMax) * 100);
    const estrelas = this.fim === 'vitoria' ? 1 + (precisao >= 60 ? 1 : 0) + (vidaPct >= 50 ? 1 : 0) : 0;
    return {
      missao: this.missao.id, resultado: this.fim, motivo: this.motivoFim, dificuldade: this.difId,
      turnos: this.turno, prazo: this.prazo, precisao, vidaPct, estrelas,
      jogadas: s.jogadas, ideais: s.ideais, inadequadas: s.inadequadas, falhas: s.falhas,
      dano: s.dano, recebido: s.recebido, maiorGolpe: s.maiorGolpe,
      conceitos: [...s.conceitos], cartas: [...s.cartasUsadas], melhores: s.melhores.slice(0, 5),
      data: Date.now(),
    };
  }

  /* ---------------- internos ---------------- */
  _sinergiaAtiva(c) {
    const s = c.efeito.sinergia;
    return s && s.com.some((x) => this.jogadasTurno.includes(x)) ? s : null;
  }
  _danoPorGolpe(base, av) {
    const j = this.jogador;
    let d = base + (this.est(j, 'refatorado') > 0 ? 2 : 0) - this.est(j, 'divida');
    d = Math.max(0, d) * av.mult * av.fraqBoss;
    if (this.est(this.inimigo, 'diagnosticado') > 0) d *= 1.5;
    return Math.round(d);
  }
  _bloqueio(base, av) {
    const m = av.rotulo === 'ideal' ? 1.5 : av.rotulo === 'inadequado' ? 0.5 : 1;
    return Math.round(base * m);
  }
  _comprar(n) {
    for (let i = 0; i < n; i++) {
      if (this.mao.length >= 8) break;
      if (!this.compra.length) {
        if (!this.descarte.length) break;
        this.compra = embaralhar(this.descarte, this.rng);
        this.descarte = [];
      }
      const c = this.compra.pop();
      delete c.travada;
      this.mao.push(c);
    }
  }
  /** Aplica um estado. Debuffs no jogador podem ser anulados pelo Escudo de Tipos. */
  _aplicar(alvo, nome, qtd, forcar = false) {
    const def = defEstados[nome];
    if (!forcar && alvo === this.jogador && def.tipo === 'debuff' && this.est(alvo, 'tipado') > 0) {
      this._reduzir(alvo, 'tipado');
      this.stats.conceitos.add('estado:tipado');
      return false;
    }
    alvo.estados[nome] = (alvo.estados[nome] || 0) + qtd;
    if (nome === 'leak') alvo.estados.leak = Math.min(LEAK_MAX + 2, alvo.estados.leak);
    this.stats.conceitos.add('estado:' + nome);
    return true;
  }
  _reduzir(alvo, nome) {
    if (!alvo.estados[nome]) return;
    alvo.estados[nome]--;
    if (alvo.estados[nome] <= 0) delete alvo.estados[nome];
  }
  _encerrar(res, motivo) {
    if (this.fim) return;
    this.fim = res;
    this.motivoFim = motivo;
    this.eventos.push({ tipo: 'fim', resultado: res, motivo });
  }
}
