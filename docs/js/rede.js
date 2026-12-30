// Parte online: ranking, lista de salas e duelo ao vivo. Quem fala com o servidor é a Nuvem (nuvem.js).
// Sem internet, o estado vira 'fora' e os modos solo seguem normais.
import { Nuvem } from './nuvem.js';

export class Rede {
  constructor() { this.nuvem = this.sala = this.id = null; this.estado = 'ligando'; }
  async liga() {
    const n = new Nuvem();
    try {
      await n.liga(ok => { this.sala = ok ? { join: nome => n.entra(nome) } : null; this.estado = ok ? 'ok' : this.estado === 'ligando' ? 'ligando' : 'fora'; }, () => this.aoLobby?.());
      this.nuvem = n; this.id = n.id; setTimeout(() => { if (this.estado === 'ligando') this.estado = 'fora'; }, 12000);
    } catch (e) { console.warn('Sem servidor:', e?.message); this.estado = 'fora'; addEventListener('online', () => { this.estado = 'ligando'; this.liga(); }, { once: true }); }
  }
  pronta(ms = 20000) { return new Promise(r => { const t0 = Date.now(), f = () => this.estado !== 'ligando' || Date.now() - t0 > ms ? r(this.estado === 'ok') : setTimeout(f, 200); f(); }); }

  /* ---- ranking ---- */
  grava(d) { // no máximo um envio a cada 4 s, e só quando algo que aparece no ranking mudou
    if (!this.nuvem) return; this.fila = d; if (this.rel) return;
    this.rel = setTimeout(async () => {
      this.rel = null; const x = this.fila, r = { nome: (x.nome || 'Sem nome').slice(0, 14), avatar: x.avatar, moldura: x.moldura, nivel: x.nivel, semfim: x.semfim, trofeus: x.trofeus, achados: x.achados, dia: x.desafio?.dia || '', diaT: x.desafio?.t || 0 }, k = JSON.stringify(r); if (k === this.ultimo) return;
      try { await this.nuvem.gravaRanking(r); this.ultimo = k; this.falhou = false; } catch { this.falhou = true; }
    }, 4000);
  }
  async ranking(aba, dia) {
    if (!this.nuvem) return null;
    try {
      const l = (await this.nuvem.leRanking(aba, dia)).filter(x => typeof x.nome === 'string');
      return aba === 'dia' ? l.filter(x => x.diaT > 0).sort((a, b) => a.diaT - b.diaT).slice(0, 50) : l.filter(x => x[aba] > 0);
    } catch { return null; }
  }

  /* ---- salas abertas ---- */
  abertas(g = 0) { if (!this.sala) return []; const v = new Set(); return this.nuvem.lista.filter(a => /^[a-z0-9]{4,8}$/.test(a.c || '') && +!!a.g === g && !v.has(a.c) && v.add(a.c)); }
  anuncia(a) { this.nuvem?.anuncia(a); }
}

/* Um duelo. O dono da sala sorteia tudo e dá o veredito; cada um publica o próprio placar. */
export class Duelo {
  constructor(rede, codigo, dono, eu, ev) { Object.assign(this, { rede, codigo, dono, eu, ev, rival: null, jogo: null, vistos: {}, morto: false }); }
  async entra() {
    this.r = await this.rede.sala.join('duelo-' + this.codigo); if (this.morto) { this.r.leave(); return; }
    await this.r.presence({ papel: this.dono ? 'd' : 'v', eu: this.eu }); this.off = this.r.onPeers(() => this.olha(), () => this.ev.caiu('conexao'));
    if (this.dono) this.rede.anuncia({ c: this.codigo, ...this.eu, m: this.ev.mapa, n: this.ev.n, k: +this.ev.caos, auto: +this.ev.auto });
    else this.espera = setTimeout(() => { if (!this.rival) this.ev.caiu('sumiu'); }, 9000);
  }
  poe(x) { this.r?.presence(x).catch(() => {}); }
  olha() {
    if (this.morto || !this.r) return; const P = this.r.peers(), eu = P.find(p => p.sameTab)?.peer; let rv;
    if (this.rival) rv = P.find(p => p.peer === this.rival.peer); else rv = P.find(p => !p.sameTab && p.presence?.papel === (this.dono ? 'v' : 'd') && p.presence.eu);
    if (!rv) { if (this.rival && !this.sumiu) this.sumiu = setTimeout(() => { if (!this.morto) this.ev.caiu('saiu'); }, 5000); return; }
    clearTimeout(this.sumiu); this.sumiu = null; const x = rv.presence;
    if (!this.rival) { if (!this.dono && x.par && x.par !== eu) return this.ev.caiu('cheia'); clearTimeout(this.espera); this.rival = { peer: rv.peer, ...limpa(x.eu) }; if (this.dono) { this.poe({ par: rv.peer }); this.rede.anuncia(null); } this.ev.chegou(this.rival); }
    if (!this.dono) {
      if (x.par && x.par !== eu) return this.ev.caiu('cheia');
      if (x.jogo && x.par === eu && x.jogo.id !== this.jogo?.id) { this.jogo = x.jogo; this.ev.preparar(x.jogo); }
      if (this.jogo && x.ini === this.jogo.id && this.vistos.ini !== x.ini) { this.vistos.ini = x.ini; this.ev.valendo(); }
    } else {
      if (this.jogo && this.pronto === this.jogo.id && x.pronto === this.jogo.id && this.vistos.ini !== this.jogo.id) { this.vistos.ini = this.jogo.id; this.poe({ ini: this.jogo.id }); this.ev.valendo(); }
      if (x.rev && this.jogo && x.rev === this.jogo.id && this.vistos.rev !== x.rev) { this.vistos.rev = x.rev; this.ev.querRevanche(); }
    }
    if (!this.jogo) return; const id = this.jogo.id;
    if (x.placar?.id === id) this.ev.placar(x.placar);
    if (this.dono) { if (x.fim?.id === id) this.julga('v', +x.fim.t); } else if (x.venc?.id === id && this.vistos.venc !== id) { this.vistos.venc = id; this.ev.fim(x.venc.q === 'v'); }
  }
  novoJogo(j) { this.jogo = j; this.tempos = {}; this.poe({ jogo: j, placar: null, fim: null, venc: null }); }
  estouPronto() { this.pronto = this.jogo.id; this.poe({ pronto: this.jogo.id }); if (this.dono) this.olha(); }
  meuPlacar(x) { this.poe({ placar: { id: this.jogo.id, ...x } }); }
  acabei(t) { this.poe({ fim: { id: this.jogo.id, t } }); if (this.dono) this.julga('d', t); }
  julga(q, t) { // espera um tiquinho: se os dois terminarem quase juntos, vale o tempo de cada um
    const id = this.jogo.id; if (this.tempos[q] === undefined) this.tempos[q] = t; if (this.vistos.julgou === id) return; this.vistos.julgou = id;
    setTimeout(() => { if (this.morto || this.jogo.id !== id) return; const { d = 1e12, v = 1e12 } = this.tempos, w = v < d ? 'v' : 'd'; this.poe({ venc: { id, q: w } }); this.ev.fim(w === 'd'); }, 500);
  }
  revanche() { this.poe({ rev: this.jogo.id }); }
  sai() { if (this.morto) return; this.morto = true; clearTimeout(this.espera); clearTimeout(this.sumiu); this.off?.(); if (this.dono) this.rede.anuncia(null); this.r?.leave?.().catch?.(() => {}); }
}
const limpa = e => ({ nome: String(e?.nome || 'Rival').slice(0, 14), avatar: String(e?.avatar || 'pato'), moldura: String(e?.moldura || 'simples'), trofeus: e?.trofeus | 0 });
