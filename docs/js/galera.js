// Galera: até 10 pessoas, 3 minutos, todo mundo atrás do mesmo objeto.
// Uma pessoa apita (é quem abriu a sala). Ela sorteia o mapa, decide quem achou primeiro e publica o placar.
// Se ela sair ou o celular dela travar, a próxima da fila assume com o placar que já estava valendo.
export const MAX = 10, DURA = 180000, PULA = 30000; // PULA: ninguém achou em 30 s, vai para o próximo
const junta = e => ({ nome: String(e?.nome || 'Jogador').slice(0, 14), avatar: String(e?.avatar || 'pato').slice(0, 20), moldura: String(e?.moldura || 'simples').slice(0, 12) });
const inteiro = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v) || 0));

export class Galera {
  constructor(rede, cod, dono, eu, ev) { Object.assign(this, { rede, cod, dono, ev, id: Math.random().toString(36).slice(2, 7), eu, ent: 0, jogo: null, est: null, ordem: 0, morto: false, cand: {}, sumidos: {}, nomes: {}, mapa: ev.mapa, sinal: {}, bate: 0, pulso: performance.now() }); }
  async entra() {
    this.r = await this.rede.sala.join('galera-' + this.cod); if (this.morto) { this.r.leave(); return; }
    if (this.dono) this.ent = 1; await this.r.presence({ eu: { id: this.id, ...this.eu }, ...(this.ent ? { ent: 1, m: this.mapa } : {}) });
    this.off = this.r.onPeers(() => this.olha(), () => this.cai('conexao')); this.tic = setInterval(() => this.pulsa(), 500);
    if (!this.dono) this.espera = setTimeout(() => { if (!this.ent) this.cai('sumiu'); }, 8000);
  }
  poe(x) { this.r?.presence(x).catch(() => {}); }
  cai(m) { if (!this.morto) this.ev.caiu(m); }
  gente() { // em ordem de chegada; o primeiro manda na sala
    const v = new Set(); return this.r.peers().filter(p => p.presence?.eu?.id && p.presence.ent > 0).map(p => ({ id: String(p.presence.eu.id).slice(0, 8), ent: +p.presence.ent, sou: p.sameTab, x: p.presence, ...junta(p.presence.eu) })).sort((a, b) => a.ent - b.ent || (a.id < b.id ? -1 : 1)).filter(p => !v.has(p.id) && v.add(p.id)).filter(p => p.sou || this.vivo(p.id, p.x.v | 0)).slice(0, MAX);
  }
  // Celular que travou ou perdeu a internet às vezes continua na lista: sem sinal novo por 13 s, sai da conta.
  vivo(id, v) { const t = performance.now(), s = this.sinal[id] ||= { v, t }; if (s.v !== v) { s.v = v; s.t = t; } return t - s.t < 13000; }
  manda() { return this.gente()[0]?.id === this.id; }
  apito() { return this.est ? this.est.ch === this.id : this.jogo?.ch === this.id; }
  olha() {
    if (this.morto || !this.r) return; let G = this.gente();
    if (!this.ent) { if (!G.length) return; if (G.length >= MAX) return this.cai('cheia'); clearTimeout(this.espera); this.ent = Math.max(...G.map(p => p.ent)) + 1; this.ordem = Math.max(0, ...G.map(p => p.x.jogo?.o | 0)); this.poe({ ent: this.ent }); return; } // quem chega no meio espera a próxima
    if (!G.some(p => p.id === this.id)) { if (G.length >= MAX) this.cai('cheia'); return; }
    for (const p of G) this.nomes[p.id] = p; this.anuncia(G);
    const n = G.map(p => p.x.jogo).filter(j => j && (j.o | 0) > this.ordem && Array.isArray(j.L)).sort((a, b) => b.o - a.o)[0];
    if (n) { this.jogo = n; this.ordem = n.o; this.est = null; this.cand = {}; this.ultimo = performance.now(); this.poe({ ach: null, est: null, ...(n.ch === this.id ? {} : { jogo: null }) }); this.ev.preparar(n); }
    if (!this.jogo) return this.ev.turma(G); const id = this.jogo.id;
    const e = G.map(p => p.x.est).filter(e => e && e.id === id).sort((a, b) => b.n - a.n || (a.ch < b.ch ? -1 : 1))[0]; if (e && (!this.est || e.n > this.est.n)) this.recebe(e);
    if (this.apito()) { if (!this.est) this.tentaComecar(G); else for (const p of G) { const a = p.x.ach; if (!p.sou && a?.id === id && a.k === this.est.k) this.candidata(p.id, inteiro(a.t, 0, 1e6)); } }
    this.ev.turma(G);
  }
  recebe(e) { const antes = this.est; this.est = e; this.ultimo = performance.now(); if (!antes || antes.k !== e.k) { this.desde = performance.now(); this.cand = {}; } this.ev.estado(e, antes); }
  publica(x) { const e = { ...this.est, ...x, ch: this.id, n: this.est.n + 1, r: Math.max(0, Math.round(this.ev.resta())) }; this.poe({ est: e }); this.recebe(e); }
  comeca(m, L) { this.poe({ jogo: { id: Math.random().toString(36).slice(2, 8), ch: this.id, o: this.ordem + 1, m, L }, est: null, ach: null }); this.inicio = performance.now(); this.olha(); }
  estouPronto() { this.poe({ pronto: this.jogo.id }); this.eupronto = this.jogo.id; this.olha(); }
  tentaComecar(G) { // espera todo mundo carregar o mapa, no máximo 12 s
    if (this.eupronto !== this.jogo.id || this.est) return; if (G.some(p => !p.sou && p.x.pronto !== this.jogo.id) && performance.now() - (this.inicio || 0) < 12000) return;
    const e = { id: this.jogo.id, ch: this.id, n: 1, k: 0, p: {}, r: DURA, w: '' }; this.poe({ est: e }); this.recebe(e);
  }
  achei(k, t) { if (!this.est || k !== this.est.k) return; t = Math.round(t); this.poe({ ach: { id: this.jogo.id, k, t } }); if (this.apito()) this.candidata(this.id, t); }
  candidata(id, t) { // dá um respiro de 250 ms: vale quem reagiu mais rápido na própria tela, não quem tem a internet melhor
    if (this.est.f || this.cand[id] !== undefined) return; this.cand[id] = t; if (this.julga) return; const k = this.est.k, j = this.jogo.id;
    this.julga = setTimeout(() => { this.julga = null; if (this.morto || !this.apito() || this.est?.id !== j || this.est.k !== k || this.est.f) return; const w = Object.entries(this.cand).sort((a, b) => a[1] - b[1])[0][0]; this.publica({ k: k + 1, w, p: { ...this.est.p, [w]: (this.est.p[w] | 0) + 1 } }); }, 250);
  }
  pulsa() {
    if (this.morto || !this.r) return; const agora = performance.now(), sono = agora - this.pulso; this.pulso = agora;
    if (sono > 3500) { for (const k in this.sinal) this.sinal[k].t = agora; this.ultimo = agora; this.poe({ v: ++this.bate }); return; } // este celular é que estava dormindo: espera notícia dos outros antes de decidir
    if (agora - (this.bateu || 0) > 4000) { this.bateu = agora; this.poe({ v: ++this.bate }); if (this.ent && !this.jogo) this.olha(); } if (!this.ent || !this.jogo) return;
    if (!this.est) { if (this.apito()) return this.tentaComecar(this.gente()); const G = this.gente(); if (!G.some(p => p.id === this.jogo.ch) || agora - this.ultimo > 20000) { this.jogo = null; this.cai('apito'); } return; } if (this.est.f) return;
    if (this.apito()) { if (this.ev.resta() <= 0) return this.publica({ f: 1 }); if (agora - this.desde > PULA) return this.publica({ k: this.est.k + 1, w: '' }); if (agora - this.ultimo > 1900) this.publica({}); return; }
    const G = this.gente().filter(p => p.id !== this.est.ch), vez = G.findIndex(p => p.id === this.id), tem = this.gente().some(p => p.id === this.est.ch); // quem apitava sumiu?
    if (vez >= 0 && agora - this.ultimo > (tem ? 6500 : 3500) + vez * 1500) this.publica({ n: this.est.n + 5 });
  }
  placar() { const p = this.est?.p || {}, l = {}; for (const g of this.gente()) l[g.id] = g; for (const id of Object.keys(p).slice(0, 14)) l[id] ||= { ...(this.nomes[id] || { id, nome: 'Saiu', avatar: 'pato', moldura: 'simples' }), foi: true }; return Object.values(l).map(g => ({ ...g, eu: g.id === this.id, pts: inteiro(p[g.id], 0, 999) })).sort((a, b) => b.pts - a.pts || a.ent - b.ent); }
  escolhe(m) { this.mapa = m; this.poe({ m }); this.olha(); }
  volta() { this.jogo = null; this.est = null; this.poe({ jogo: null, est: null, ach: null, pronto: null }); this.olha(); } // de novo na sala de espera
  anuncia(G) { const a = G[0]?.id === this.id && !this.jogo && G.length < MAX ? { g: 1, c: this.cod, nome: this.eu.nome, avatar: this.eu.avatar, moldura: this.eu.moldura, m: this.mapa, q: G.length } : null, s = JSON.stringify(a); if (s !== this._an) { this._an = s; if (a || this.anunciei) this.rede.anuncia(a); this.anunciei = !!a; } }
  sai() { if (this.morto) return; this.morto = true; clearTimeout(this.espera); clearTimeout(this.julga); clearInterval(this.tic); this.off?.(); if (this.anunciei) this.rede.anuncia(null); this.r?.leave?.().catch?.(() => {}); }
}
