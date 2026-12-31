// Sala online. Cada jogador só escreve na PRÓPRIA linha e lê a dos outros.
//   Firebase: jogo de verdade, pela internet    Abas: duas abas do mesmo navegador, para testar (#teste)
//   Sozinho: sem rede, só com robôs
import { FIREBASE, VERSAO_SDK } from './config.js';
const LETRAS = 'abcdefghjkmnpqrstuvwxyz'; export const novoCodigo = () => Array.from({ length: 4 }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
export const limpaCodigo = (c) => c.toLowerCase().replace(/[^a-z]/g, '').slice(0, 4);
const dormir = (ms) => new Promise((r) => setTimeout(r, ms)), prazo = (p, ms) => Promise.race([p, dormir(ms).then(() => { throw new Error('sem-conexao'); })]);
const CDN = `https://www.gstatic.com/firebasejs/${VERSAO_SDK}/firebase-`; let banco = null;
async function ligaBanco() {
  if (banco) return banco; const [A, U, D] = await prazo(Promise.all(['app.js', 'auth.js', 'database.js'].map((m) => import(CDN + m))), 20000);
  const app = A.initializeApp(FIREBASE, 'nptg'), { user } = await prazo(U.signInAnonymously(U.getAuth(app)), 15000); return (banco = { D, db: D.getDatabase(app), uid: user.uid });
}
// Uma sala tem: eu (minha chave), linhas (chave -> campos), poe(campo, valor), sai()
class Base { constructor() { this.linhas = {}; this.meu = {}; } gente() { return Object.keys(this.linhas).sort((a, b) => (this.linhas[a].t ?? 9e15) - (this.linhas[b].t ?? 9e15) || (a < b ? -1 : 1)); } agora() { return Date.now() + (this.atraso ?? 0); } // hora do servidor: o relógio de cada celular pode estar errado
  dono() { return this.fixo && this.linhas[this.fixo] ? this.fixo : this.gente()[0]; } // durante a partida quem manda não muda, a não ser que saia de vez
  chegou(k, l) { clearTimeout(this.falta?.[k]); this.linhas[k] = l; this.mudou?.(); }
  sumiu(k) { // conexão de celular pisca: só considera que saiu depois de 15 segundos, ou se a pessoa avisou
    if (this.linhas[k]?.tchau) { delete this.linhas[k]; this.mudou?.(); return; } this.falta ??= {}; clearTimeout(this.falta[k]); this.falta[k] = setTimeout(() => { delete this.linhas[k]; this.mudou?.(); }, 15000); } }
class PeloFirebase extends Base {
  async entra(codigo) {
    const { D, db, uid } = await ligaBanco(); this.D = D; const sala = D.ref(db, `salas/galera-nptg${codigo}`), foto = await prazo(D.get(sala), 12000); if (foto.size >= 5) throw new Error('cheia');
    this.no = D.push(sala); this.eu = this.no.key; this.uid = uid;
    const le = (s) => { const l = {}; s.child('p').forEach((c) => { try { l[c.key] = JSON.parse(c.val()); } catch { /* ignora */ } }); return l; };
    foto.forEach((s) => { if (s.val()?.p?.t) this.linhas[s.key] = le(s); }); const novo = (s) => { if (s.key !== this.eu) this.chegou(s.key, le(s)); }; // a própria linha vem sempre daqui, nunca da rede
    this.off = [D.onValue(D.ref(db, '.info/serverTimeOffset'), (s) => { this.atraso = s.val() ?? 0; }), D.onChildAdded(sala, novo), D.onChildChanged(sala, novo), D.onChildRemoved(sala, (s) => { if (s.key !== this.eu) this.sumiu(s.key); }),
      D.onValue(D.ref(db, '.info/connected'), (s) => { this.ligado = s.val() === true; if (this.ligado && this.pronto && this.meu.t) { D.onDisconnect(this.no).remove(); this.tudo(); } })];
    for (let k = 0; k < 40 && this.atraso === undefined; k++) await dormir(50);
    this.pronto = true; return this;
  }
  texto(o) { return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)])); }
  tudo() { return this.D.set(this.no, { u: this.uid, p: this.texto(this.meu) }).catch(() => {}); }
  poe(o) { const novo = !Object.keys(this.meu).length; Object.assign(this.meu, o); this.linhas[this.eu] = { ...this.meu }; if (novo) { this.D.onDisconnect(this.no).remove(); return this.tudo(); } return this.D.update(this.D.child(this.no, 'p'), this.texto(o)).catch(() => {}); }
  sai() { this.saiu = true; this.off.forEach((f) => f()); for (const k in this.falta) clearTimeout(this.falta[k]); this.D.update(this.D.child(this.no, 'p'), { tchau: '1' }).catch(() => {}); this.D.remove(this.no).catch(() => {}); }
}
class PelasAbas extends Base {
  async entra(codigo) { this.eu = 'a' + Math.random().toString(36).slice(2, 9); const c = this.c = new BroadcastChannel('nptg-' + codigo); c.onmessage = ({ data: d }) => { if (d.oi) { c.postMessage({ k: this.eu, l: this.meu }); return; } if (d.tchau) delete this.linhas[d.k]; else this.linhas[d.k] = { ...this.linhas[d.k], ...d.l }; this.mudou?.(); }; c.postMessage({ oi: 1 }); await dormir(250); return this; }
  poe(o) { Object.assign(this.meu, o); this.linhas[this.eu] = { ...this.meu }; this.c.postMessage({ k: this.eu, l: o }); }
  sai() { this.c.postMessage({ tchau: 1, k: this.eu }); this.c.close(); }
}
export class Sozinho extends Base { constructor() { super(); this.eu = 'eu'; } poe(o) { Object.assign(this.meu, o); this.linhas.eu = this.meu; } sai() { /* nada para fechar */ } }
export async function entraSala(codigo) { return location.hash === '#teste' ? new PelasAbas().entra(codigo) : new PeloFirebase().entra(codigo); }
