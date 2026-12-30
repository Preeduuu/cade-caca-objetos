// Os moradores sabem que tem alguém olhando. Este arquivo escolhe quem fala, o quê e quando, e desenha o balãozinho.
import { guarda, limita } from './util.js';

const FRASES = {
  olhar: ['Tem alguém ali fora…', 'Disfarça, ele tá olhando', 'Tô sentindo que tão vigiando a gente', 'Oi? Dá pra te ver daí', 'Finge que tá trabalhando', 'Tem um olho gigante lá em cima', 'Não olha agora. Eu disse NÃO OLHA', 'Quem é tu, hein?', 'Será que ele pisca?', 'Tão assistindo a gente de novo', 'Sorri, que tão vendo', 'Ele tá aí faz um tempão'],
  dedo: ['O DEDO MALIGNO!', 'Corre, é o dedo!', 'Ele voltou!', 'Lavou esse dedo?', 'Me erra!', 'Não me cutuca!', 'Marrapaz, de novo?', 'Égua, sai daí!', 'Salve-se quem puder!', 'Vai cutucar a tua avó!', 'Lá vem ele!', 'Socorro, uma unha!'],
  achou: ['Ei, isso era meu!', 'Eu vi! Foi o dedo!', 'Sumiu na minha frente!', 'Tava bem aqui…', 'Pega ladrão!', 'Leva, leva tudo', 'E ainda comemora?'],
  errou: ['Aqui não, piqueno', 'Não é comigo', 'Errou feio', 'Cutucou à toa', 'Isso é chão, amigo', 'Tá precisando de óculos?'],
  vila: ['Vou reclamar na prefeitura', 'Olha o trânsito, dedo!', 'Essa obra não acaba nunca'], praia: ['Ei, tapou meu sol!', 'Protetor pra dedo tem?', 'Isso é nuvem ou é mão?'], fazenda: ['Até a vaca percebeu', 'Esse dedo não é da roça', 'Vai espantar as galinhas'],
  casarao: ['Quem tirou o telhado?!', 'Bate antes de entrar!', 'Eu tava no banho!'], castelo: ['Às armas! É um dedo!', 'Nem o dragão é desse tamanho', 'Chamem o rei!'], assombrado: ['Até eu fiquei com medo', 'Céééérebro… não, dedo', 'Assombração é tu'], marte: ['Terráqueo detectado', 'Blip blop… dedo!', 'Viemos em paz. E tu?'],
  bicho: ['?!', '…', '!!!'],
};

export class Falas {
  constructor(motor, tela) { this.m = motor; this.el = tela; this.l = []; this.sacos = {}; this.liga = guarda.le('falas', true); this.prox = 3; this.calma = 0; this.t = 0; }
  troca() { this.liga = !this.liga; guarda.grava('falas', this.liga); if (!this.liga) this.limpa(); }
  limpa() { for (const f of this.l) f.el.remove(); this.l = []; this.calma = 0; this.prox = 2.5 + Math.random() * 2; }
  tira(q) { const k = q + (this.jogo ? '*' : ''), s = this.sacos[k]?.length ? this.sacos[k] : (this.sacos[k] = FRASES[q].filter(f => !this.jogo || f.length <= 22).sort(() => Math.random() - .5)); return s.pop() || '?!'; } // só repete depois de gastar todas
  frase(q, a) { if (a.bicho) return this.tira('bicho'); return this.tira(q === 'olhar' && Math.random() < .3 && FRASES[this.m.atual] ? this.m.atual : q); }

  // Cabe um balão em cima desta pessoa sem sair da área livre nem cobrir objeto que ainda falta achar?
  lugar(a, area) {
    const v = this.m.visoes[0], [x, y] = v.tela([a.x, a.y + .72 * a.e, a.z]); if (x < area.x0 + 46 || x > area.x1 - 46 || y < area.y0 + 44 || y > area.y1 - 6) return null;
    for (const i of area.guarda) { if (i.achado) continue; const [u, w] = v.tela(i.c), r = i.raio * v.zoom + 8; if (Math.abs(u - x) < 92 + r && w > y - 62 - r && w < y + r) return null; } return [x, y];
  }
  // q = assunto. p = lugar do mapa que chamou a atenção (o dedo); sem ele, fala qualquer um que esteja à vista.
  diz(q, area, p, longe = 3) {
    if (q === 'dedo') for (const f of this.l) if (!f.el.classList.contains('susto')) f.t = 0; // no susto, a conversa fiada acaba na hora
    if (!this.liga || this.l.filter(f => f.t > 0).length >= area.max || this.calma > 0) return false; const G = this.m.vida.gente, c = [];
    for (const a of G) { if (a.dentro || a.caido > 0 || this.l.some(f => f.a === a) || (a.bicho && Math.random() < .75)) continue; const d = p ? Math.hypot(a.x - p[0], a.z - p[1]) : Math.random() * longe; const L = d < longe && this.lugar(a, area); if (L && !this.l.some(f => { if (f.t <= 0) return false; const o = this.m.visoes[0].tela([f.a.x, f.a.y + .72 * f.a.e, f.a.z]); return Math.abs(o[0] - L[0]) < 180 && Math.abs(o[1] - L[1]) < 62; })) c.push([d, a]); /* um balão nunca nasce em cima do outro */ }
    if (!c.length) return false; c.sort((x, y) => x[0] - y[0]); this.jogo = !!area.jogo; const a = c[0][1], t = this.frase(q, a), el = document.createElement('div'); el.className = 'fala' + (q === 'dedo' ? ' susto' : '') + (this.jogo ? ' jogo' : ''); const b = document.createElement('span'); b.textContent = t; el.append(b); this.el.append(el);
    if (q === 'olhar' && !a.bicho && !(a.panico > 0) && this.m.vida.ritmo) { a.d = a.d0 = Math.PI / 4; a.conversa = 0; if (!(a.sentado > 0)) a.para = 2.2; } // para e encara quem está jogando
    this.l.push({ a, el, t: this.jogo ? .7 + t.length * .025 : 1.4 + t.length * .045 }); this.calma = area.pausa; return true;
  }
  passo(dt, area) {
    this.calma -= dt; if ((this.prox -= dt) < 0) { this.prox = area.entre[0] + Math.random() * (area.entre[1] - area.entre[0]); this.diz('olhar', area); }
    this.l = this.l.filter(f => { f.t -= dt; const p = f.t > 0 && this.m.vida.gente.includes(f.a) && this.lugar(f.a, area); if (!p) { f.el.classList.add('foi'); setTimeout(() => f.el.remove(), 160); return false; } f.el.style.transform = `translate(${Math.round(limita(p[0], area.x0 + 84, Math.max(area.x0 + 84, area.x1 - 84)))}px,${Math.round(p[1])}px)`; return true; });
  }
}
