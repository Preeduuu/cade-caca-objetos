// Guarda tudo neste aparelho. Se o navegador não deixar, o jogo segue sem salvar.
import { PADRAO } from './loja.js';
const CHAVE = 'lavou-ta-novo', VERSAO = 2;
const novo = () => ({ versao: VERSAO, dinheiro: 0, lavados: 0, recordes: {}, tem: [], usa: { ...PADRAO }, album: [], desafio: '', sensor: false });
export function abrir() {
  try {
    const d = { ...novo(), versao: 1, ...JSON.parse(localStorage.getItem(CHAVE)) };
    if (d.versao < VERSAO) { d.recordes = {}; d.versao = VERSAO; }     // o carro ganhou a parte de baixo: tempo antigo não compara
    return d;
  } catch { return novo(); }
}
export function gravar(dados) { try { localStorage.setItem(CHAVE, JSON.stringify(dados)); } catch { /* sem espaço ou bloqueado */ } }
