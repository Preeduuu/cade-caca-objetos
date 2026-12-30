// Conversa com o Firebase: login anônimo, salas ao vivo, lista de salas abertas e ranking.
// O resto do jogo não conhece o Firebase: só usa a classe Nuvem e a Sala que ela devolve.
import { FIREBASE, VERSAO_SDK } from './config.js';
const CDN = 'https://www.gstatic.com/firebasejs/' + VERSAO_SDK + '/firebase-';
const QUEDA = 12000; // sem conexão por mais que isso, a sala é dada como perdida
const prazo = (p, ms) => { let t; return Promise.race([p, new Promise((_, nao) => { t = setTimeout(() => nao(new Error('demorou')), ms); })]).finally(() => clearTimeout(t)); };
const abre = s => { try { return JSON.parse(s); } catch { return undefined; } };

export class Nuvem {
  constructor() { this.id = null; this.ligada = false; this.anuncio = null; this.lista = []; this.salas = new Set(); }

  // aoLigar(true ou false) avisa quando a conexão sobe ou cai; aoLobby() avisa quando a lista de salas muda.
  async liga(aoLigar, aoLobby) {
    const [A, U, D] = await prazo(Promise.all(['app.js', 'auth.js', 'database.js'].map(m => import(CDN + m))), 20000);
    const app = A.getApps()[0] || A.initializeApp(FIREBASE); this.D = D;
    this.id = (await prazo(U.signInAnonymously(U.getAuth(app)), 15000)).user.uid; // o mesmo aparelho recebe sempre o mesmo id
    this.db = D.getDatabase(app); this.aba = D.push(D.ref(this.db, 'abertas')).key; // cada aba aberta é um jogador diferente
    D.onValue(D.ref(this.db, '.info/connected'), s => {
      this.ligada = s.val() === true; if (this.ligada) { this.publica(); for (const x of this.salas) x.volta(); } else for (const x of this.salas) x.caiu(); aoLigar(this.ligada);
    });
    D.onValue(D.query(D.ref(this.db, 'abertas'), D.limitToLast(60)), s => { const l = []; s.forEach(f => { const a = abre(f.val()?.d); if (f.key !== this.aba && a) l.push(a); }); this.lista = l; aoLobby(); }, () => {});
  }

  /* ---- lista de salas esperando gente ---- */
  anuncia(a) { this.anuncio = a; this.publica(); }
  publica() { // o servidor apaga o anúncio sozinho se este aparelho sumir
    if (!this.db || !this.ligada) return; const D = this.D, r = D.ref(this.db, 'abertas/' + this.aba); if (this.anuncio) { D.onDisconnect(r).remove().catch(() => {}); D.set(r, { u: this.id, d: JSON.stringify(this.anuncio) }).catch(() => {}); this.anunciou = true; } else if (this.anunciou) { this.anunciou = false; D.remove(r).catch(() => {}); }
  }
  async entra(nome) { if (!this.db) throw new Error('sem conexão'); const s = new Sala(this, nome); this.salas.add(s); return s; }

  /* ---- ranking ---- */
  gravaRanking(r) { return prazo(this.D.set(this.D.ref(this.db, 'ranking/' + this.id), r), 10000); }
  async leRanking(aba, dia) {
    const D = this.D, c = D.ref(this.db, 'ranking'), q = aba === 'dia' ? D.query(c, D.orderByChild('dia'), D.equalTo(dia), D.limitToFirst(200)) : D.query(c, D.orderByChild(aba), D.limitToLast(50));
    const s = await prazo(D.get(q), 10000), l = []; s.forEach(f => { l.push({ id: f.key, ...f.val() }); }); return l;
  }
}

/* Uma sala ao vivo. Cada pessoa tem o próprio estado (presence); todo mundo vê o estado de todos.
   Cada campo viaja como texto JSON, assim listas e objetos vazios chegam do outro lado iguaizinhos. */
class Sala {
  constructor(nuvem, nome) {
    const D = nuvem.D; Object.assign(this, { nuvem, nome, D, eu: null, outros: [], cache: new Map(), fim: false });
    this.pasta = D.ref(nuvem.db, 'salas/' + nome); this.meu = D.push(this.pasta); this.peer = this.meu.key;
    this.para = D.onValue(this.pasta, s => { this.le(s); this.avisa(); }, () => this.erro?.());
  }
  le(s) {
    const l = [], novo = new Map(); s.forEach(f => {
      if (f.key === this.peer) return; const p = {}; f.child('p').forEach(c => { const k = f.key + '/' + c.key, t = c.val(), v = this.cache.get(k), x = v?.t === t ? v : { t, v: abre(t) }; novo.set(k, x); p[c.key] = x.v; });
      l.push({ peer: f.key, sameTab: false, presence: p });
    }); this.cache = novo; this.outros = l;
  }
  // Avisa sempre depois, nunca no meio: quem publica algo termina a própria conta antes de olhar a sala de novo.
  avisa() { if (this.vai || this.fim) return; this.vai = setTimeout(() => { this.vai = null; if (!this.fim) this.ouve?.(); }, 0); }
  peers() { return this.eu ? [{ peer: this.peer, sameTab: true, presence: this.eu }, ...this.outros] : this.outros; }
  onPeers(ouve, erro) { this.ouve = ouve; this.erro = erro; this.avisa(); return () => { this.ouve = this.erro = null; }; }
  async presence(x) { // junta com o que já estava publicado
    if (this.fim) return; const primeira = !this.eu; this.eu = { ...this.eu, ...x }; this.avisa(); if (primeira) return prazo(this.poeTudo(), 10000);
    await this.D.update(this.D.child(this.meu, 'p'), Object.fromEntries(Object.entries(x).map(([k, v]) => [k, v == null ? null : JSON.stringify(v)])));
  }
  async poeTudo() {
    const p = {}; for (const [k, v] of Object.entries(this.eu)) if (v != null) p[k] = JSON.stringify(v);
    await Promise.all([this.D.onDisconnect(this.meu).remove(), this.D.set(this.meu, { u: this.nuvem.id, p })]); // se este aparelho sumir, o servidor tira ele da sala
  }
  caiu() { this.perdeu = true; if (!this.queda) this.queda = setTimeout(() => { if (!this.fim) this.erro?.(); }, QUEDA); }
  volta() { clearTimeout(this.queda); this.queda = null; if (this.eu && this.perdeu) this.poeTudo().catch(() => {}); this.perdeu = false; } // a internet voltou: entra de novo com o mesmo estado
  async leave() {
    if (this.fim) return; this.fim = true; clearTimeout(this.queda); clearTimeout(this.vai); this.para(); this.nuvem.salas.delete(this); if (!this.eu) return;
    try { await this.D.remove(this.meu); await this.D.onDisconnect(this.meu).cancel(); } catch {}
  }
}
