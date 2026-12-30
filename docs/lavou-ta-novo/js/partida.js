// As regras de uma lavagem: tempo, porcentagem, rival e pagamento. Não desenha nada.
import { PAGAMENTO, ESTRELAS } from './config.js';
const PASSO = 0.5;      // de quanto em quanto tempo anota o progresso

export class Partida {
  // rival = { nome, tempo, marcas } ou null. "marcas" é o progresso anotado a cada meio segundo.
  constructor(rival) { this.rival = rival; this.tempo = 0; this.feito = 0; this.marcas = []; this.partes = [0, 0, 0, 0, 0, 0, 0]; this.primeira = null; this.achados = []; this.espantou = false; this.espera = 0; this.comecou = this.acabou = false; }

  // o relógio só anda depois do primeiro jato. medir() devolve o progresso do carro
  passar(dt, trabalho, medir) {
    if (this.acabou) return null;
    if (trabalho > 0) this.comecou = true;
    if (!this.comecou) return null;
    this.tempo += dt;
    if ((this.espera -= dt) > 0) return null;
    this.espera = 0.1;                                  // mede 10 vezes por segundo
    const p = medir(); this.feito = p.total; this.partes = p.partes;
    while (this.marcas.length * PASSO <= this.tempo) this.marcas.push(Math.round(this.feito * 1000) / 1000);
    this.acabou = p.acabou; if (this.primeira === null && p.novas.length) this.primeira = p.novas[0];
    return p.novas;                                     // partes que ficaram prontas agora
  }

  progressoRival() {
    if (!this.rival) return 0;
    if (this.rival.vivo) return this.rival.vivo();       // disputa ao vivo
    return this.tempo >= this.rival.tempo ? 1 : this.rival.marcas[Math.floor(this.tempo / PASSO)] ?? 1;
  }

  resultado(turbos) {
    const estrelas = this.tempo <= ESTRELAS.tres ? 3 : this.tempo <= ESTRELAS.duas ? 2 : 1, P = PAGAMENTO;
    const conta = [['Lavagem', P.base], ['Gorjeta', P.gorjeta[estrelas - 1]], ['Achados', this.achados.length * P.achado], ['Espantou o pombo', this.espantou ? P.pombo : 0]].filter(([, v]) => v);
    return { tempo: this.tempo, marcas: this.marcas, estrelas, conta, pago: conta.reduce((s, [, v]) => s + v, 0), achados: this.achados.length, espantou: this.espantou, turbos, primeira: this.primeira, venceu: this.rival && !this.rival.vivo ? this.tempo < this.rival.tempo : null };
  }
}
export const relogio = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
