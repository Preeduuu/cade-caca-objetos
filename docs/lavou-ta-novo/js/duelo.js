// A disputa ao vivo. Regras apenas: quem chama e quem mostra é o main.js.
//   'corrida' = ganha quem terminar o mesmo carro primeiro
//   'tempo'   = ganha quem lavar mais carros em 3 minutos
import { conectar, novoCodigo } from './rede.js';
export const DURACAO = 180;
const numero = (v, max) => (Number.isFinite(v) ? Math.max(0, Math.min(max, v)) : 0);

export class Duelo {
  constructor(aoMudar) { this.aoMudar = aoMudar; this.limpar(); }
  limpar() { clearTimeout(this.sumiu); this.linha = null; this.outro = null; this.dono = false; this.eu = { nome: 'Jogador', modo: 'corrida', pronto: false, n: 0, semente: 0, feito: 0, carros: 0, fim: 0 }; }

  async abrir(nome, modo) { return this.#entrar(novoCodigo(), nome, true, modo); }
  async entrar(codigo, nome) { return this.#entrar(codigo, nome, false, 'corrida'); }
  async #entrar(codigo, nome, dono, modo) {
    this.sair(); const linha = await conectar(codigo);
    this.linha = linha; this.dono = dono; Object.assign(this.eu, { nome: (nome || 'Jogador').slice(0, 14), modo });
    linha.aoMudar((d) => this.#ouvir(d)); this.publicar(); return codigo.toUpperCase();
  }

  // o que vem do outro celular nunca é usado sem conferir
  #ouvir(d) {
    // internet que pisca não derruba ninguém: espera 6 segundos antes de dar o outro como fora
    clearTimeout(this.sumiu);
    if (!d && this.outro) { this.sumiu = setTimeout(() => { this.outro = null; this.aoMudar(); }, 5000); return; }
    this.outro = d && typeof d === 'object' ? {
      nome: String(d.nome ?? 'Amigo').slice(0, 14), modo: d.modo === 'tempo' ? 'tempo' : 'corrida', pronto: !!d.pronto, n: numero(d.n, 1e6), semente: numero(d.semente, 1e9),
      feito: numero(d.feito, 1), carros: Math.floor(numero(d.carros, 999)), fim: numero(d.fim, 1e5) } : null;
    this.aoMudar();
  }
  publicar(novo) { Object.assign(this.eu, novo); if (novo?.fim) this.quando = performance.now(); this.linha?.enviar({ ...this.eu }); }
  get modo() { return this.dono ? this.eu.modo : this.outro?.modo ?? 'corrida'; }
  // o dono dá a largada quando os dois estão prontos; o outro percebe pelo número da rodada
  largada() {
    if (!this.outro) return null;
    if (this.dono && this.eu.pronto && this.outro.pronto) { this.publicar({ n: this.eu.n + 1, semente: 1 + Math.floor(Math.random() * 1e8), pronto: false, feito: 0, carros: 0, fim: 0 }); return this.eu.semente; }
    if (!this.dono && this.outro.n > this.eu.n) { this.publicar({ n: this.outro.n, semente: this.outro.semente, pronto: false, feito: 0, carros: 0, fim: 0 }); return this.outro.semente; }
    return null;
  }
  // Quem ganhou? 1 = eu, -1 = o outro, 0 = empate, null = ainda não acabou
  placar(tempo) {
    const o = this.outro, eu = this.eu; if (!o || o.n !== eu.n) return null;
    if (this.modo === 'tempo') return tempo < DURACAO ? null : Math.sign(eu.carros + eu.feito - (o.carros + o.feito));
    if (eu.fim && o.fim) return Math.sign(o.fim - eu.fim);
    // terminei: espera um instante, o aviso do outro pode estar no caminho
    if (eu.fim) return performance.now() - this.quando > 800 ? 1 : null;
    return o.fim ? -1 : null;
  }
  sair() { this.linha?.sair(); this.limpar(); }
}
