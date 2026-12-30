// Tudo que o jogador acumula: moedas, nível, álbum, missões do dia, sequência, compras e recordes.
import { guarda, sorteador } from './util.js';
import { ITENS } from './itens.js';

const BRINQ = ['urso', 'pato', 'dado', 'peao', 'ampulheta', 'game'], corte = ITENS.findIndex(i => i[0] === 'urso'), bichoI = ITENS.findIndex(i => i[0] === 'gato');
export const NOME = Object.fromEntries(ITENS);
export const CONJUNTOS = [
  { id: 'comida', nome: 'Comes e bebes', premio: 400, itens: ITENS.slice(0, corte).map(i => i[0]) },
  { id: 'brinq', nome: 'Brincadeira', premio: 150, itens: BRINQ },
  { id: 'coisas', nome: 'Tesouros e tralhas', premio: 400, itens: ITENS.slice(corte + 6, bichoI).map(i => i[0]) },
  { id: 'bichos', nome: 'Bichos e criaturas', premio: 250, itens: ITENS.slice(bichoI).map(i => i[0]) },
];
export const DE = {}; CONJUNTOS.forEach(c => c.itens.forEach(i => DE[i] = c.id));

export const LIGAS = [[0, 'Bronze', '#c98a55'], [150, 'Prata', '#9fb0bd'], [400, 'Ouro', '#f0b323'], [800, 'Platina', '#3fc2b4'], [1400, 'Diamante', '#4a9df0'], [2200, 'Lenda', '#c257d6']];
export const liga = t => LIGAS.filter(l => t >= l[0]).pop();

export const LOJA = [
  { t: 'Mapas', l: [{ id: 'm:casarao', nome: 'Casarão', preco: 300 }, { id: 'm:castelo', nome: 'Reino do Castelo', preco: 500 }, { id: 'm:assombrado', nome: 'Cemitério Assombrado', preco: 800 }, { id: 'm:marte', nome: 'Colônia em Marte', preco: 1200 }] },
  { t: 'Ajuda', l: [{ id: 'd:3', nome: '3 dicas', preco: 60 }, { id: 'd:10', nome: '10 dicas', preco: 170 }] },
  { t: 'Efeito ao achar', l: [{ id: 'e:confete', nome: 'Confete', preco: 0 }, { id: 'e:moedas', nome: 'Chuva de moedas', preco: 200 }, { id: 'e:coracoes', nome: 'Corações', preco: 350 }, { id: 'e:estrelas', nome: 'Estrelas', preco: 550 }, { id: 'e:fogos', nome: 'Fogos', preco: 1000 }] },
  { t: 'Moldura do perfil', l: [{ id: 'f:simples', nome: 'Simples', preco: 0 }, { id: 'f:mar', nome: 'Mar', preco: 150 }, { id: 'f:sol', nome: 'Pôr do sol', preco: 300 }, { id: 'f:reggae', nome: 'Reggae', preco: 500 }, { id: 'f:ouro', nome: 'Ouro', preco: 1200 }] },
];
const PRESENTES = [20, 30, 40, 60, 80, 110, 200];
const POOL = [
  ['achar', 25, 'Ache 25 objetos', 50], ['achar', 45, 'Ache 45 objetos', 80], ['comida', 10, 'Ache 10 comes e bebes', 50], ['coisas', 10, 'Ache 10 tesouros e tralhas', 50], ['bichos', 4, 'Ache 4 bichos ou criaturas', 60],
  ['combo', 4, 'Faça um combo de 4', 40], ['combo', 7, 'Faça um combo de 7', 80], ['partida', 3, 'Termine 3 partidas', 60], ['semfim', 15, 'Ache 15 numa corrida Sem fim', 70], ['dia', 1, 'Complete o desafio do dia', 60], ['limpa', 1, 'Vença uma missão sem dica', 50], ['duelo', 1, 'Jogue um duelo', 50], ['caos', 1, 'Jogue uma partida no Caos', 60],
];
export const hoje = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const numDia = s => { const [a, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(a, m - 1, d) / 864e5); };
export const xpDo = n => 120 + (n - 1) * 45; // quanto falta para sair do nível n

const NOVO = () => ({ v: 1, nome: '', avatar: 'pato', moedas: 60, xp: 0, nivel: 1, xpNivel: 0, trofeus: 0, dicas: 3, tem: ['m:vila', 'm:praia', 'm:fazenda', 'e:confete', 'f:simples'], efeito: 'confete', moldura: 'simples', album: {}, conj: [], dia: '', seq: 0, melhorSeq: 0, missoes: null, estrelas: {}, tempos: {}, semfim: 0, desafio: null, duelos: 0, vitorias: 0, achados: 0 });

export class Progresso {
  constructor() { this.d = { ...NOVO(), ...guarda.le('jogador', {}) }; this.ouvintes = []; this.ajusta(); this.preparaDia(); }
  ajusta() { // mapas que viraram grátis: libera e devolve as moedas de quem tinha comprado
    for (const m of ['m:vila', 'm:praia', 'm:fazenda']) { if (!this.d.tem.includes(m)) this.d.tem.push(m); else if (m === 'm:praia' && !this.d.tem.includes('m:fazenda')) { this.d.moedas += 300; this.d.devolvido = 300; } }
  }
  aoMudar(f) { this.ouvintes.push(f); }
  salva() { this.d.em = Date.now(); guarda.grava('jogador', this.d); this.ouvintes.forEach(f => f(this.d)); }
  tem(id) { return this.d.tem.includes(id); }

  preparaDia() {
    const h = hoje(); if (this.d.missoes?.dia === h) return;
    const r = sorteador(numDia(h) * 7919), usados = new Set(), l = []; for (const m of r.mistura(POOL)) { if (usados.has(m[0])) continue; usados.add(m[0]); l.push({ q: m[0], alvo: m[1], txt: m[2], premio: m[3], n: 0, pago: false }); if (l.length === 3) break; }
    this.d.missoes = { dia: h, l };
  }
  presente() { // devolve o presente de hoje, se ainda não pegou
    const h = hoje(); if (this.d.dia === h) return null; const seguiu = this.d.dia && numDia(h) - numDia(this.d.dia) === 1, seq = seguiu ? this.d.seq + 1 : 1; return { seq, lista: PRESENTES, i: (seq - 1) % 7, valor: PRESENTES[(seq - 1) % 7] };
  }
  pegaPresente() { const p = this.presente(); if (!p) return 0; this.d.dia = hoje(); this.d.seq = p.seq; this.d.melhorSeq = Math.max(this.d.melhorSeq, p.seq); this.d.moedas += p.valor; if (p.i === 6) this.d.dicas += 3; this.salva(); return p.valor; }

  evento(q, n = 1, absoluto = false) { this.preparaDia(); for (const m of this.d.missoes.l) if (m.q === q) m.n = Math.min(m.alvo, absoluto ? Math.max(m.n, n) : m.n + n); }
  cobraMissao(i) { const m = this.d.missoes.l[i]; if (!m || m.pago || m.n < m.alvo) return 0; m.pago = true; this.d.moedas += m.premio; this.salva(); return m.premio; }
  achou(id) { const a = this.d.album; const novo = !a[id]; a[id] = (a[id] || 0) + 1; this.d.achados++; this.evento('achar'); this.evento(DE[id]); return novo; }
  conjuntoPronto(c) { return c.itens.every(i => this.d.album[i]) && !this.d.conj.includes(c.id); }
  cobraConjunto(id) { const c = CONJUNTOS.find(c => c.id === id); if (!c || !this.conjuntoPronto(c)) return 0; this.d.conj.push(id); this.d.moedas += c.premio; this.salva(); return c.premio; }
  pendencias() { return { missoes: this.d.missoes.l.filter(m => m.n >= m.alvo && !m.pago).length, album: CONJUNTOS.filter(c => this.conjuntoPronto(c)).length }; }

  ganha(moedas, xp) { // devolve quantos níveis subiu
    const d = this.d; d.moedas += moedas; d.xp += xp; d.xpNivel += xp; let subiu = 0; while (d.xpNivel >= xpDo(d.nivel)) { d.xpNivel -= xpDo(d.nivel); d.nivel++; subiu++; d.moedas += 50; d.dicas++; } this.salva(); return subiu;
  }
  compra(id) {
    const it = LOJA.flatMap(s => s.l).find(i => i.id === id); if (!it) return 'nada'; const [t, v] = id.split(':');
    if (t !== 'd' && this.tem(id)) { if (t === 'e') this.d.efeito = v; if (t === 'f') this.d.moldura = v; this.salva(); return 'usa'; }
    if (this.d.moedas < it.preco) return 'falta'; this.d.moedas -= it.preco;
    if (t === 'd') this.d.dicas += +v; else { this.d.tem.push(id); if (t === 'e') this.d.efeito = v; if (t === 'f') this.d.moldura = v; } this.salva(); return 'comprou';
  }
  proximoDesejo() { // a compra mais perto do bolso: vira a barrinha "falta pouco"
    const l = LOJA.flatMap(s => s.l).filter(i => i.preco && !i.id.startsWith('d:') && !this.tem(i.id)).sort((a, b) => a.preco - b.preco); return l.find(i => i.preco > this.d.moedas) || l[0] || null;
  }
}
