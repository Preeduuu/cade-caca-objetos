// HISTÓRIA EM GRUPO: até 3 pessoas, e ninguém sai vivo.
// Ato 1: filmar em paz. Ato 2: ela solta, e quem morre vira isca. Ato 3: a porta abre para dentro, e ela leva um por um.
// O dono da sala sorteia a ordem das mortes e avisa os outros. Os sustos são de cada celular.
import { Partida } from './partida.js';
import { Historia } from './historia.js';
import { pensaVitima } from './robos.js';
import { um, entre } from './sustos.js';
import { VITIMA } from './config.js';
const pai = Partida.prototype, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), $ = (i) => document.getElementById(i);

export const TRES = {
  id: 'tres', grupo: true, mapa: 'casarao', titulo: 'A fita dos três', quem: '2 ou 3 amigos', ano: '2026', chuva: true, hora: 11160, sexo: 'f',
  cartaz: 'Entraram ao vivo num casarão do Centro Histórico para procurar a Lívia Nogueira. O canal ainda aparece como transmitindo.', rabisco: 'entraram três. a imagem mostra quatro',
  abertura: 'Vocês vieram achar a fita da Lívia. A transmissão já começou.',
  finais: ['O vídeo subiu sozinho às 3h33. Quem conta, conta sempre um a mais.', 'O canal continua ao vivo. Tem uma pessoa gravando.', 'A polícia achou os celulares lado a lado, com a bateria em 100%.'],
};

export class Grupo extends Historia {
  constructor(o) { super(o); this.cap = this.cfg.cap ?? 0; this.duro = !!this.cfg.duro; this.cfg.nivel = this.duro ? 2 : 1; this.nProx = null; }
  async monta(a) {
    this.cfg.nProvas = 8; this.cfg.armarios = 7; await pai.monta.call(this, a); const m = this.monstro; m.fora = true; m.x = m.z = -40; this.vantagem = 1e9; this.total = this.vitimas().length;
    if (this.cap) for (const p of this.provas.slice(0, 3)) p.feita = true; await this.preparaSustos(this.vitimas().filter((v) => v !== this.mim).map((v) => v.av)); return this;
  }
  inicia() { super.inicia(); }
  /* ---- regras: as da partida normal voltam a valer ---- */
  emite(y, d) { pai.emite.call(this, y, d); } publica(dt) { pai.publica.call(this, dt); } recebe() { pai.recebe.call(this); } filma(dt) { if (this.ordem) { this.hud.mira(null); return; } pai.filma.call(this, dt); } acao() { pai.acao.call(this); }
  jogaVitima(dt) { if (this.caida) return; const e = this.mim; if (this.segurado > 0) { this.segurado -= dt; const { x, z } = e; pai.jogaVitima.call(this, dt); if (e.esc < 0) { e.x = x; e.z = z; } } else pai.jogaVitima.call(this, dt); }
  passouPorta() { return false; }
  abreSaida() { if (this.ordem) return; const antes = this.saidaAberta; super.abreSaida(); if (!antes) { const s = this.saida.s; if (this.mim.est < 2) this.marca(s[0], s[1], 'Saída'); } }
  aplica(e, de) {
    if (e.y === 'golpe' && this.duro) { const g = this.gente[e.alvo]; if (g && g.est === 0 && this.meu(g.k)) g.est = 1; } // hardcore: um golpe só
    if (e.y === 'prova' && this.ordem) return; pai.aplica.call(this, e, de);
  }
  outro(e) {
    const s = this.som, G = this.gente; switch (e.y) {
      case 'fecha': { // alguém chegou na porta. Ela abre para dentro
        if (this.ordem) return; this.ordem = e.l; const p = this.saida; p.aberta = false; this.saidaAberta = false; this.clarao.visible = false; this.mapa.refaz(); this.mapa.empurra(this.mim, VITIMA.raio); this.vantagem = 1e9; const m = this.monstro; m.caca = false; m.fora = true; m.x = m.z = m.ax = m.az = -40; this.marca(); s.toca('porta_fecha', { v: 1 }); s.toca('tranca', { v: 1 }); s.toca('impacto1', { v: .9 }); this.motor.tremor = 1.2; this.motor.u.falha.value = 1.6; this.vibra(300); break; }
      case 'leva': { const g = G[e.k]; if (!g || g.est >= 2) return; this.motor.u.falha.value = 1.5; if (this.meu(g.k)) this.muda(g, 2); setTimeout(() => { if (!this.acabou) this.aoVivo(e.r); }, 2600); break; }
      case 'solta': if (!this.solto) this.soltaEla([e.x, e.z]); break;
      case 'grita': { const g = G[e.k], d = g ? dist(g, this.mim) : 99; if (this.mim.est < 2 && d < 9) { this.motor.u.falha.value = 1.1; s.toca(um(['sussurro', 'gemido', 'riso']), { pos: g, v: 1 }); this.vibra(60); } break; }
      case 'segura': { if (e.a === this.eu) { this.segurado = 1.6; this.motor.tremor = .6; this.vibra([80, 40, 200]); s.toca('gemido', { v: .8 }); this.hud.aviso(`${G[e.k]?.n ?? 'Alguém'} te segurou`); } break; }
      default: super.outro?.(e);
    }
  }
  arbitra(dt) { // só no celular do dono da sala
    const vivos = this.vivas(); for (const g of vivos) if (g.bot) for (const p of this.pilhas) if (p.tem && g.bat < 60 && dist(p, g) < .8) this.emite('pilha', { i: p.i, k: g.k });
    if (!this.ordem) {
      if (!vivos.length) { this.jaE = (this.jaE ?? 0) + dt; if (this.jaE > 6.5) this.emite('fim', { r: 'cedo' }); return; }
      if (this.saidaAberta) { const [x, z] = this.saida.s; if (vivos.some((g) => g.esc < 0 && Math.hypot(g.x - x, g.z - z) < 1.7)) { const l = vivos.map((g) => g.k); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } this.emite('fecha', { l }); } }
      return;
    }
    if (vivos.length) { this.nProx = (this.nProx ?? entre(15, 24)) - dt; if (this.nProx < 0) { const k = this.ordem.find((q) => this.gente[q]?.est < 2) ?? vivos[0].k; this.nProx = vivos.length === 2 ? entre(14, 26) : entre(9, 17); this.emite('leva', { k, r: vivos.length }); } }
    else { this.jaE = (this.jaE ?? 0) + dt; if (this.jaE > 9) this.emite('fim', { r: 'cartao' }); }
  }
  /* ---- morrer ---- */
  muda(g, est) {
    if (est !== 2) { super.muda(g, est); return; } if (g.est === 2) return; g.est = 2; const eu = g === this.mim, q = g.boneco.sexo === 'female' ? 'ela' : 'ele'; if (g.esc >= 0) { const a = this.armarios[g.esc]; if (a) { a.quem = null; [g.x, g.z] = this.frente(a); } g.esc = -1; } g.lant = 0; g.grav = false; g.rota = null; g.mortoEm = this.t; this.mata(g);
    if (eu) { this.dor = 0; this.marca(); this.hud.mira(null); this.hud.acao(null); $('hud').classList.add('largada'); this.espera(3.4).then(async () => { this.soltaMorte(); $('hud').classList.add('largada'); this.motor.u.falha.value = 2; this.caida = { t: 1, x: g.x, z: g.z, g: g.giro }; await this.espera(.8); this.som.toca('pano', { v: .8 }); await this.espera(3); if (!this.ordem && this.vivas().length) this.viraIsca(); }).catch(() => {}); }
  }
  viraIsca() { // ninguém avisa os outros que você morreu. Você continua andando, mas agora trabalha para ela
    this.caida = null; $('hud').classList.remove('largada'); this.isca = true; this.energia = 60; this.hud.c = {}; this.hud.modo('fantasma'); this.app_ ??= $('app'); this.app_.classList.add('isca'); $('g-susto').innerHTML = '<b>Sussurrar</b><span>quem estiver perto ouve</span>'; $('g-puxa').innerHTML = '<b>Segurar</b><span>um amigo, uma vez só</span>'; $('g-derruba').innerHTML = '<b>Derrubar</b><span>chama ela para cá</span>'; this.hud.aviso('Você morreu. Eles não sabem.', 4.5); this.espera(5).then(() => this.hud.aviso('Chama eles. Ela está esperando.', 4.5)).catch(() => {});
  }
  jogaFantasma(dt) {
    const e = this.mim; if (!this.isca) return; const c = this.controles.le(dt), s = Math.sin(e.giro = c.giro), k = Math.cos(e.giro); e.incl = c.incl; e.x += (c.x * k + c.y * s) * 1.75 * dt; e.z += (-c.x * s + c.y * k) * 1.75 * dt; this.mapa.empurra(e, VITIMA.raio); this.energia = Math.min(100, this.energia + dt * 5); let p = null, m = 99; for (const v of this.vivas()) { const d = dist(v, e); if (d < m) { m = d; p = v; } } this.perto_ = p; this.pertoD = m; this.hud.fantasma(this.energia, m < 9, !this.puxou && m < 2.6);
  }
  assombra(q) {
    const e = this.mim; if (!this.isca || this.ordem) return; if (q === 'derruba' && this.energia >= 34) { this.energia -= 34; this.emite('derruba', { x: Math.round(e.x * 10) / 10, z: Math.round(e.z * 10) / 10, q: Math.floor(Math.random() * 4) }); }
    if (q === 'susto' && this.energia >= 48 && this.pertoD < 9) { this.energia -= 48; this.emite('grita', { k: e.k }); } if (q === 'puxa' && !this.puxou && this.pertoD < 2.6) { this.puxou = true; this.emite('segura', { k: e.k, a: this.perto_.k }); }
  }
  /* ---- robôs: no começo andam com você; mortos, ficam parados te olhando ---- */
  pensaV(g, dt) { const e = this.mim; if (!this.solto || this.ordem) { const a = !this.mim.bot && this.mim.est < 2 ? e : this.vivas().find((v) => !v.bot) ?? e; if ((g.q2 = (g.q2 ?? 0) - dt) < 0) { g.q2 = .7; g.rota = dist(g, a) > 2.2 + (g.av % 3) * .7 ? this.mapa.caminho(g.x, g.z, a.x, a.z) : null; } this.segue(g, dt, 1.6); g.bat = Math.max(60, g.bat); g.grav = false; g.corre = false; if (!g.rota?.length) g.giro = Math.atan2(-(a.x - g.x), -(a.z - g.z)) + Math.sin(this.t * .4 + g.av) * 1.4; return; } pensaVitima(this, g, dt); }
  pensaMorto(g, dt) { if (this.ordem || this.t - g.mortoEm < 14) return; let p = null, m = 99; for (const v of this.vivas()) { const d = dist(v, g); if (d < m) { m = d; p = v; } } if (!p) return; if ((g.q2 = (g.q2 ?? 0) - dt) < 0) { g.q2 = 1; g.rota = m > 4.5 ? this.mapa.caminho(g.x, g.z, p.x, p.z) : null; } this.segue(g, dt, 1.3); if (!g.rota?.length) g.giro = Math.atan2(-(p.x - g.x), -(p.z - g.z)); if ((g.fala = (g.fala ?? 6) - dt) < 0) { g.fala = entre(22, 45); this.emite('msg', { k: g.k, i: um([0, 3, 3, 5]) }); } }
  anima(g, dt) { super.anima(g, dt); } // a visibilidade das iscas é tratada em Partida.anima (mostraMorto)
  mostraMorto(g) { return !this.ordem && this.t - (g.mortoEm ?? this.t) > 13; }
  passo(dt) { super.passo(dt); }
  solta() { $('app').classList.remove('isca'); super.solta(); }

  /* ---- a história ---- */
  aoVivo(n) { this.som.toca('aviso2', { v: .5 }); this.hud.mensagem('AO VIVO', `${n} ${n === 1 ? 'pessoa' : 'pessoas'} gravando`); }
  recadoSolto() { const o = this.vitimas().filter((v) => v !== this.mim), a = um(o)?.n ?? 'ele'; const l = [['bia_slz', `quem é essa atrás d${this.mim.boneco.sexo === 'female' ? 'a' : 'o'} ${this.mim.n}`], ['joaomts', `esse não é ${a} não`], ['bia_slz', 'apaga isso gente sério'], ['joaomts', `${a} tá parado faz 5 min`], ['nildo.ma', 'conta de novo'], ['nildo.ma', 'olha pro teto'], ['bia_slz', 'a imagem de vcs tá atrasada. isso já aconteceu'], ['usuário apagado', 'vira']]; this.som.toca('aviso2', { v: .5 }); this.vibra(40); this.hud.mensagem(...um(l)); }
  // um celular só decide a hora e o lugar. Se cada um sorteasse, ela caçaria um jogador que ainda não a enxerga
  async esperaSoltar() { let pediu = 0; await this.ate(() => { if (!this.solto && this.dono() && !pediu) { pediu = 1; const [x, z] = this.ondeSolta(); this.emite('solta', { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 }); } return this.solto; }); }
  ondeSolta() { const vs = this.vivas(); let b = this.mapa.d.nasceM, f = 0; for (let k = 0; k < 60; k++) { const p = this.mapa.sorteiaLivre(Math.random), d = Math.min(...vs.map((v) => Math.hypot(v.x - p[0], v.z - p[1]))); if (d > f) { f = d; b = p; } } return b; }
  soltaEla(b) { this.solto = true; const m = this.monstro; [m.x, m.z] = b; m.ax = b[0]; m.az = b[1]; m.rota = null; m.fora = false; m.px = m.x; m.pz = m.z; this.vantagem = this.t + (this.duro ? 3 : 7); }
}

TRES.roteiro = async (P) => {
  const n = P.total, falta = (k) => P.ate(() => P.feitas() >= k);
  if (!P.cap) {
    await P.espera(1.5); await P.zap('AO VIVO', `A transmissão começou. ${n} pessoas gravando.`); await P.zap('bia_slz', 'foi nessa casa que a lívia sumiu né'); await P.fala('Filmem o que estiver errado. São três coisas.', 3.4);
    await falta(1); await P.espera(1.2); P.som.toca('estatica', { v: .5 }); await P.fala('No meio da sujeira tem um pedaço de fita. É a voz da Lívia.', 3.6); await P.fala('“Se alguém achar isto: não vem em grupo.”', 3.4); await P.fala('“Ela gosta de contar.”', 2.8);
    await falta(2); await P.espera(entre(1, 4)); await P.zap('joaomts', `gente pq tem ${n + 1} na tela`); await P.zap('bia_slz', `são ${n} doido conta direito`); await P.espera(entre(1, 4)); await P.zap('bia_slz', 'espera'); if (P.sustos && !P.sustos.ativo && P.sustos.pode()) P.sustos.faz('sosia');
    await falta(3); await P.espera(entre(1.5, 5));
  } else { await P.espera(1.2); await P.fala('A fita voltou para antes dos gritos.', 3); }
  await P.esperaSoltar(); P.som.toca('grave', { v: 1 }); P.som.toca('porta_fecha', { pos: { x: 14, z: .4 }, v: 1, alcance: 40 }); P.motor.tremor = 1; P.apaga(.86); P.vibra(300); P.motor.u.falha.value = 1.4; P.som.toca('criatura1', { v: .8 }); await P.espera(1.2); P.aoVivo(n + 1); await P.fala('“Ela conta quem entrou. Só para quando a conta fecha.”', 4.2); P.hud.aviso(`Faltam ${P.meta - P.feitas()} provas para abrir uma porta`, 4);
  await falta(4); await P.espera(1.4); await P.fala('A gravação é um vídeo com a data de hoje.', 3.2); await P.fala('Ele termina às 3h33.', 3);
  await falta(5); await P.espera(1.4); await P.fala('Dá para ouvir as vozes de vocês no vídeo.', 3.2); await P.fala('Uma de cada vez. Depois, nenhuma.', 3.4);
  await P.ate(() => P.ordem); P.apaga(.62); await P.espera(2.6); await P.fala('A porta não dava para a rua. Dava para dentro.', 3.8); await P.fala('A conta não tinha fechado.', 3); P.aoVivo(n + 1); if (P.vivas().length > 1) await P.fala('Não larguem uns dos outros.', 3);
  await P.ate(() => P.vivas().length === 1 && P.mim.est < 2); if (n > 1) { await P.espera(3.2); P.apaga(.4); await P.fala('Só sobrou você.', 2.6); P.som.toca('respira', { v: .9, tom: .75 }); }
};
