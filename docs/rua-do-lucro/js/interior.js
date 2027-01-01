/* INTERIOR.JS — o lado de dentro de cada porta da cidade.
   Cada lugar fica montado longe da rua (x acima de 1000) só enquanto alguém está nele: assim cabe tudo no celular.
   Para criar um lugar novo: 1) uma linha em PORTAS; 2) uma função em SALAS com o mesmo nome. */

/* ---------- móveis que só existem do lado de dentro (a frente é o -z, como em MOVEL) ---------- */
Object.assign(MOVEL, {
  sofa(m,c) { m.cx(0,.12,0,2.2,.32,.95,c,'reboco'); m.cx(0,.44,.36,2.2,.5,.24,c,'reboco'); for (const x of [-1.05,1.05]) m.cx(x,.12,0,.24,.56,.95,c,'reboco'); for (const x of [-.48,.48]) m.cx(x,.44,-.08,.9,.12,.7,'#ffffff','reboco'); for (const x of [-1,1]) for (const z of [-.38,.38]) m.cx(x,0,z,.08,.12,.08,'#3a2a1c'); },
  tv(m) { m.cx(0,0,0,1.9,.45,.45,'#6b4d33','madeira'); m.cx(0,.45,.02,.5,.06,.25,'#15181c'); m.cx(0,.55,.03,1.7,.98,.07,'#101317'); m.cx(0,.59,-.01,1.6,.88,.01,'#5fb7e8','brilho'); m.cx(-.35,.72,-.02,.6,.3,.01,'#ffd21f','brilho'); },
  estante(m) { m.cx(0,0,.1,1.8,2.1,.06,'#6b4d33','madeira'); for (const x of [-.88,.88]) m.cx(x,0,-.05,.05,2.1,.36,'#6b4d33','madeira'); const r = semente('livros'), k = ['#b3302a','#1746a8','#2f7d4f','#d9a21b','#5b3a8a','#f4efe2','#22262b']; for (let y=0;y<5;y++) { m.cx(0,.04+y*.41,-.05,1.76,.04,.34,'#8a6544','madeira'); let x = -.82; while (x < .78 && y < 5) { const w = .04+r()*.05, h = .22+r()*.1; m.cx(x+w/2,.08+y*.41,-.04,w,Math.min(h,.32),.24,k[r()*7|0]); x += w+.006; } } },
  chuveiro(m) { m.cx(0,0,0,1.1,.08,1.1,'#f4f5f6','granito'); m.cx(0,.08,.53,1.1,2.1,.04,'#dfeef2','piso'); m.cx(.53,.08,0,.03,2,1.06,'#bfe3ee','vidro'); m.cx(-.53,.08,0,.03,2,1.06,'#bfe3ee','vidro'); m.cil(0,1.2,.48,.02,.9,'#c9ced2','metal'); m.cx(0,2.05,.32,.05,.04,.34,'#c9ced2','metal'); m.cil(0,2,.16,.12,.05,'#c9ced2','metal'); },
  balcao(m,c) { m.cx(0,0,0,3.6,1,.7,c,'pintura'); m.cx(0,1,0,3.8,.07,.86,'#d8d2c4','granito'); m.cx(0,.08,-.36,3.4,.08,.03,'#ffffff'); m.cx(1.2,1.07,.05,.5,.36,.06,'#15181c'); m.cx(1.2,1.1,.01,.44,.28,.01,'#7ee0ff','brilho'); },
  caixa(m,c) { m.cx(0,0,0,3.4,.85,.8,c,'pintura'); m.cx(-.3,.85,0,2.6,.05,.62,'#1b1f24'); m.cx(1.35,.85,0,.7,.07,.8,'#d8dde1','metal'); m.cx(1.3,.92,.12,.44,.3,.3,'#e9edf0'); m.cx(1.3,1.22,.12,.4,.28,.05,'#15181c'); m.cx(1.3,1.25,.09,.34,.22,.01,'#a6ffb8','brilho'); m.cil(1.62,0,.3,.03,2.3,'#aab2ba','metal'); m.cx(1.62,2.2,.3,.6,.3,.1,c,'brilho'); },
  mesa1(m,c) { m.cil(0,.72,0,.62,.06,'#8a6544','madeira'); m.cil(0,0,0,.06,.72,'#2a2e33','metal'); m.cil(0,0,0,.3,.04,'#2a2e33','metal'); m.cil(.2,.78,.1,.03,.13,'#c21f27'); for (const s of [-1,1]) { m.cx(0,.42,s*.95,.46,.06,.46,c); m.cx(0,.45,s*1.16,.46,.52,.05,c); for (const x of [-.19,.19]) for (const z of [-.19,.19]) m.cx(x,0,s*.95+z,.04,.42,.04,'#2a2e33'); } },
  bancoIgreja(m) { m.cx(0,.42,0,3.6,.06,.45,'#7a5232','madeira'); m.cx(0,.45,.24,3.6,.55,.05,'#7a5232','madeira'); for (const x of [-1.7,0,1.7]) m.cx(x,0,0,.07,.95,.5,'#5b3a22','madeira'); },
  telao(m) { m.cx(0,.8,0,15,6,.2,'#101317'); m.cx(0,1,-.12,14.6,5.6,.02,'#dfe9f4','brilho'); m.cx(-3,1,-.14,8,2.6,.01,'#2f9e58','brilho'); m.cx(3.5,1,-.14,7.6,1.6,.01,'#1746a8','brilho'); m.cil(3.4,4.4,-.1,.01,.01,'#fff'); m.f('esf',4,5,-.12,1.4,1.4,.04,'#ffd21f','brilho'); },
  poltrona(m,c) { m.cx(0,.1,0,.62,.34,.6,c,'reboco'); m.cx(0,.44,.26,.62,.66,.12,c,'reboco'); for (const x of [-.34,.34]) m.cx(x,.1,0,.08,.56,.56,'#1d1f23'); },
  criado(m) { m.cx(0,0,0,.5,.5,.45,'#6b4d33','madeira'); m.cx(0,.28,-.23,.4,.03,.02,'#d9a21b'); },
  mesaJantar(m,c) { m.cx(0,.7,0,2,.07,1,'#8a6544','madeira'); for (const x of [-.9,.9]) for (const z of [-.4,.4]) m.cx(x,0,z,.08,.7,.08,'#6b4d33','madeira'); for (const x of [-.5,.5]) for (const z of [-.8,.8]) { m.cx(x,.42,z,.44,.06,.44,c); m.cx(x,.46,z+Math.sign(z)*.2,.44,.5,.05,c); m.cx(x,0,z,.36,.42,.36,'#5b3a22'); } },
  armarioCozinha(m,c) { m.cx(0,0,.02,1.6,.86,.6,c,'pintura'); m.cx(0,.86,.02,1.66,.05,.66,'#2b3037','granito'); for (const x of [-.4,.4]) m.cx(x,.6,-.29,.2,.03,.02,'#d8dde1','metal'); m.cx(0,1.5,.16,1.6,.7,.34,c,'pintura'); },
  luminoso(m,c) { m.cx(0,2.2,.1,2.6,.6,.1,c,'brilho'); },
});
/* quanto cada móvel ocupa no chão [largura, fundura]: é o que barra o jogador */
const TAM = {sofa:[2.3,1], tv:[1.9,.5], estante:[1.8,.45], chuveiro:[.01,.01], balcao:[3.7,.8], caixa:[3.4,.85], mesa1:[1.2,1.2], bancoIgreja:[3.6,.55], telao:[15,.4], poltrona:[.75,.65], criado:[.5,.45], mesaJantar:[2,1.1], armarioCozinha:[1.65,.65], pc:[2.7,1.1], prateleira:[3.1,.8], geladeira:[3.1,.85], fogao:[2.8,1], painel:[3.2,.5], arcade:[2.9,1.1], rack:[2.9,.9], esteira:[2.6,2], banco:[.6,1.7], halteres:[3,.7], ringue:[3.4,3], maca:[2.4,1], capsula:[2.5,2.5], arara:[2.9,1.2], manequim:[3.2,.7], cama:[2.1,2.5], cofre:[1.6,1.4], gerador:[3.2,1.5], trafo:[2.2,1.5], bancada:[3,1.1], forno:[2.6,1.7], lavar:[3.6,.8], cafe:[3.2,2.2], oficina:[3,1.2], estoque:[3,1.6], piscina:[3.7,2.7], mesa:[3,2.6]};

/* ---------- PORTAS: tudo que dá para entrar ----------
   id = função em SALAS; abre = [hora que abre, hora que fecha]; sem "abre" fica aberto direto */
const PORTAS = [];
const porta = (id, n, x, z, r, extra = {}) => PORTAS.push({id, n, x, z, r, k:PORTAS.length, ...extra});
function criarPortas() {
  const HOR = {concessionaria:[7,21], prefeitura:[6,22], corretora:[7,21], roupas:[7,22]};
  for (const k of ORDEM_PUBL) { const [x,z] = PUBL[k], norte = z < 0, r = norte ? 0 : Math.PI; porta(k, TIPOS[k]?.nome || 'Prefeitura', x, k === 'posto' ? 25.6 : z, r, {ics:TIPOS[k]?.ics || 'dado', abre:HOR[k]}); }
  const torre = [[-132,'aurora','Residencial Aurora','casa'],[-64,'faculdade','Faculdade Gonçalves Dias','livro'],[-22,'banco','Banco do Cais','cofre'],[24,'imobiliaria','Casa & Negócio Imóveis','casa'],[65,'mirante','Edifício Mirante','casa'],[119,'cinema','Cine Praia Grande','filme']];
  for (const [x,id,n,ics] of torre) porta(id, n, x, 56.6, 0, {ics, predio:id === 'aurora' || id === 'mirante' ? id : null, abre:id === 'banco' || id === 'imobiliaria' ? [7,21] : null});
  [-100,-82,-46,46,84,102,136].forEach((x,i) => porta('predio', 'Prédio ' + ['Babaçu','Buriti','Juçara','Cupuaçu','Murici','Bacuri','Carnaúba'][i], x, 55.4, 0, {ics:'casa', predio:'ap'+i}));
  CASAS_RUA.forEach((_, i) => porta('casaRua', 'Casa ' + (i*2+11), -186, zCasa(i), Math.PI/2, {ics:'casa', predio:'cs'+i}));
  porta('igreja', 'Igreja de São Pedro', -181.6, 20, Math.PI/2, {ics:'sino'}); porta('museu', 'Museu da Cidade', -185.4, 46, Math.PI/2, {ics:'trofeu'});
  porta('porto', 'Galpão do Porto', 193.6, -52, -Math.PI/2, {ics:'caixa'}); porta('farol', 'Farol da Barra', 150, 100.6, 0, {ics:'olho'});
}
/* em qual porta fica a casa de cada nível (0 = sem casa) */
const MINHA_PORTA = [null, 'aurora', 'aurora', 'cs2', 'cs5', 'mirante'];
const portaDaCasa = () => PORTAS.find(p => p.predio && p.predio === MINHA_PORTA[S.casa]);
const aberta = p => { if (!p.abre) return true; const h = hora(); return h >= p.abre[0] && h < p.abre[1]; };

/* ---------- SALA: ferramenta para montar um ambiente ---------- */
class Sala {
  constructor(id, w, d, tema = {}) { this.id = id; this.w = w; this.d = d; this.h = tema.h || 4.4; this.tema = tema; this.cor = tema.cor || '#2f74d0'; this.usos = []; this.gente = []; this.vagas = []; this.extras = []; this.upd = []; this.pts = {}; }
  em(cx, cz) { this.cx = cx; this.cz = cz; this.m = new Malha('I'); this.m.em(cx, 0, cz); this.t = new Malha('I'); this.t.em(cx, 0, cz); /* t = paredes e teto: não fazem sombra */ this.casca(); return this; }
  casca() { const {w, d, h, m, t, tema} = this, par = tema.parede || '#f3ede0', faixa = tema.rodape || '#8d8578', mp = {madeira:'taco', granito:'marmore', piso:'lajota', reboco:'reboco'}[tema.matPiso || 'piso'];
    t.cx(0,-.1,0,w+.6,.1,d+.6,tema.piso || '#e2ddd2',mp,mp === 'taco' ? .5 : .32);
    t.cx(0,0,-d/2-.15,w+.6,h,.3,par,'parede'); t.cx(0,0,d/2+.15,w+.6,h,.3,par,'parede'); for (const s of [-1,1]) t.cx(s*(w/2+.15),0,0,.3,h,d,par,'parede');
    /* meia-parede colorida, friso e roda-teto */ for (const [x,z,a,b] of [[0,-d/2+.02,w,.04],[0,d/2-.02,w,.04],[-w/2+.02,0,.04,d],[w/2-.02,0,.04,d]]) { t.cx(x,0,z,a,.95,b,faixa,'parede'); t.cx(x,.95,z,a+(a < b ? .05 : 0),.07,b+(a < b ? 0 : .05),'#ffffff','parede'); t.cx(x,0,z,a+(a < b ? .04 : 0),.14,b+(a < b ? 0 : .04),'#3a332b','parede'); t.cx(x,h-.16,z,a+(a < b ? .1 : 0),.16,b+(a < b ? 0 : .1),'#ffffff','parede'); }
    this.enfeita();
    this.col(0,-d/2-.4,w+2,.8,6); this.col(0,d/2+.4,w+2,.8,6); this.col(-w/2-.4,0,.8,d+2,6); this.col(w/2+.4,0,.8,d+2,6);
    const chapa = (x,z,a,b,y,cor,mat) => t._põe(new T.PlaneGeometry(a,b).rotateX(Math.PI/2), mat, cor, new T.Matrix4().makeTranslation(x,y,z)); chapa(0,0,w,d,h,tema.teto || '#dcd8ce','teto'); for (let x=-w/2+3;x<w/2-1;x+=6) for (let z=-d/2+3;z<d/2-1;z+=5) chapa(x,z,2,.5,h-.02,'#fffaf0','brilho');
    /* porta de saída */ if (!tema.semPorta) { m.cx(0,0,d/2-.02,2.6,2.7,.08,'#22303a','espelho'); m.cx(0,2.7,d/2-.05,2.8,.14,.12,'#3a3f45','metal'); for (const x of [-1.38,1.38]) m.cx(x,0,d/2-.05,.12,2.8,.12,'#3a3f45','metal'); m.cx(0,2.95,d/2-.06,1.1,.3,.06,'#0b7d3f','brilho'); m.cx(0,.005,d/2-1,2.4,.02,1.2,'#5b4636'); this.uso(0, d/2-1, 1.9, 'Sair', () => Interior.sair(), 'porta'); } }
  /* quadros, plantas e ar-condicionado nas laterais, para nenhuma parede ficar pelada */
  enfeita() { if (this.tema.semEnfeite) return; const {w, d, m, t} = this, r = semente('sala'+this.id), arte = ['#e3262e','#1746a8','#f0b429','#2f9e58','#d94f8a','#7a4bd6','#13a59a','#e2762b']; for (const s of [-1,1]) { const x = s*(w/2-.05); for (let z=-d/2+2.4;z<d/2-2;z+=4.6) { const a = 1+r()*.7, c = arte[r()*8|0], c2 = arte[r()*8|0]; t.cx(x,1.55,z,.06,1.05,a,'#2a2420','parede'); t.cx(x-s*.02,1.61,z,.06,.93,a-.12,'#fffdf6','parede'); t.cx(x-s*.03,1.61,z-a*.12,.06,.5+r()*.3,a*.3,c,'parede'); t.cx(x-s*.035,1.61,z+a*.16,.06,.25+r()*.3,a*.36,c2,'parede'); } if (d > 9) m.obj('wall_air_conditioner', s*(w/2-.16), this.h-.95, 1.2, -s*Math.PI/2, 1.15); }
    if (w > 11) for (const s of [-1,1]) { m.obj('potted_lucky_bamboo', s*(w/2-.55), 0, d/2-.6, r()*6, 2.1); if (w > 20) m.obj('potted_lucky_bamboo', s*2.1, 0, d/2-.5, r()*6, 1.7); } }
  P(x, z) { return [this.cx+x, this.cz+z]; }
  col(x, z, w, d, h = 1.2) { colisor(this.cx+x, this.cz+z, w, d, h, 'I'); return this; }
  /* móvel com a frente virada para +z; giro em quartos de volta */
  movel(k, x, z, giro = 0, cor = this.cor, y = 0) { this.m.em(x, y, z, Math.PI + giro*Math.PI/2); MOVEL[k](this.m, cor); this.m.sai(); const t = TAM[k] || [1.5,1]; if (t[0] > .1) giro % 2 ? this.col(x,z,t[1],t[0]) : this.col(x,z,t[0],t[1]); return this; }
  ob(n, x, y, z, ry = 0, e = 1, cor) { this.m.obj(n, x, y, z, ry, e, cor); return this; }
  uso(x, z, r, t, f, i = 'alvo') { this.usos.push({x:this.cx+x, z:this.cz+z, r, t, f, i}); return this; }
  placa(t, x, y, z, w, h, ry = 0, f = this.cor, c = '#ffffff') { const p = placa(t,w,h,f,c), [X,Z] = this.P(x,z); p.position.set(X,y,Z); p.rotation.y = ry; this.extras.push(p); return this; }
  /* lugar de funcionário: primeiro entram os moradores que trabalham aqui */
  vaga(x, z, r = 0, a = 'trab', pts) { this.vagas.push({x, z, r, a, pts}); return this; }
  embora(g) { if (!g || g.saindo) return; g.pts = null; g.manual = 1; g.saindo = 1; g.carrega = 0; if (!this.gente.includes(g)) this.gente.push(g); }
  /* entra pela porta e anda até o lugar dela */
  chega(o, espera = 0) { const g = this.pessoa({x:(Math.random()-.5)*1.2, z:this.d/2-1.1, ...o, a:''}), [X,Z] = this.P(o.x,o.z); g.x = this.cx+(Math.random()-.5)*1.2; g.z = this.cz+this.d/2-1.1; g.r = Math.PI; g.manual = 1; g.vem = {x:X, z:Z, a:o.a||'', r:o.r||0, t:espera}; return g; }
  pessoa(o) { const [x,z] = this.P(o.x, o.z), p = {y:0, r:0, a:'', look:lookNovo(), f:Math.random(), esc:.97+Math.random()*.05, ...o, x, z}; if (o.pts) { p.pts = o.pts.map(q => { const [X,Z] = this.P(q[0],q[1]); return {x:X, z:Z, r:q[2], a:q[3] || '', t:q[4] ?? 2+Math.random()*4}; }); p.k = sorteio(p.pts.length); const q = p.pts[p.k]; p.x = q.x; p.z = q.z; p.esp = Math.random()*4; } this.gente.push(p); return p; }
  tapete(x, z, w, d, c = '#7d1f2b', b = '#e2c48a') { this.m.cx(x,.004,z,w,.014,d,b); this.m.cx(x,.012,z,w-.3,.014,d-.3,c); return this; }
  janela(x, y, z, w, h, lado = 0) { const m = this.m; if (lado) m.cx(x,y,z,.06,h,w,'#a9d3e6','espelho'); else m.cx(x,y,z,w,h,.06,'#a9d3e6','espelho'); return this; }
}

/* quem trabalha aqui veste a roupa do lugar: [mulher, homem] */
const FARDA = {clinica:['Medical_Female_02','Medical_Male_04'], academia:['Sports_Female_02','Sports_Male_04'], banco:['Business_Female_02','Business_Male_01'], hotel:['Business_Female_01','Business_Male_05'], concessionaria:['Business_Female_02','Business_Male_05'], corretora:['Business_Female_01','Business_Male_01'], imobiliaria:['Business_Female_02','Business_Male_01'], usina:['Construction_Female_01','Construction_Male_03'], porto:['Construction_Female_01','Construction_Male_03']};
const fardado = (id, m, cor) => { const f = FARDA[id], h = m ? !m.mulher : Math.random() < .5; return f ? {p:f[+h], ct:null, cp:null, cs:null, ac:0} : m ? m.look : {...lookNovo(), ct:cor}; };

/* ---------- entrar, sair e o que acontece lá dentro ---------- */
const Interior = {a:null, ocupado:false,
  porta(p) { if (this.ocupado) return; if (!aberta(p)) { Som.erro(); return aviso(`${p.n} está fechado. Abre às ${p.abre[0]}h`, 'ruim'); }
    if (p.predio && p.id === 'casaRua') { if (MINHA_PORTA[S.casa] === p.predio) return this.entrar('minhaCasa', p); const m = MORADORES.find(q => q.casa === p.predio); if (!m) { Som.erro(); return aviso('Casa vazia e trancada. Dá para comprar na Casa & Negócio Imóveis'); } return this.visitar(m, p); }
    this.entrar(p.id, p); },
  visitar(m, p) { const a = Vida.rel(m).a; if (a < 35) { Som.erro(); return aviso(`Trancado. ${m.n} só abre para quem conhece melhor (amizade ${a} de 35)`, 'ruim'); } if (!Cidadaos.emCasa(m)) { Som.erro(); return aviso(`Ninguém atende. ${m.n} está fora: ${Cidadaos.ondeEsta(m)}`); } this.entrar('visita', p, m); },
  async entrar(id, p, dono) { if (this.ocupado) return; this.ocupado = true; if (Jogo.dirigindo) Acao.sair(); Som.toca('porta',.7); $('sono').className = 'on rapido'; await new Promise(r => setTimeout(r, 260)); this.desmonta(); const s = this.a = SALAS[id](dono), n = id === 'suite' ? 800 + [...Rede.uid].reduce((a,c) => (a*31+c.charCodeAt(0))%89, 3) : id === 'minhaCasa' ? 900 + [...Rede.uid].reduce((a,c) => (a*31+c.charCodeAt(0))%97, 7) : dono ? 700+dono.id : p.k; s.porta = p; s.dono = dono; s.em(1500 + n%12*90, Math.floor(n/12)*90); s.monta(s); AMBIENTE[id]?.(s);
    /* funcionários e clientes */ const aqui = Cidadaos.lista.filter(c => c.dentro === id && !dono); s.vagas.forEach(v => { const i = aqui.findIndex(c => c.m.trab === id), c = i >= 0 ? aqui.splice(i,1)[0] : null; s.pessoa({...v, look:fardado(id, c?.m, s.cor), mor:c?.m, trabalha:1}); }); if (s.fregueses) aqui.slice(0,4).forEach(c => s.pessoa({x:0, z:0, pts:s.fregueses, look:c.m.look, mor:c.m})); for (let i=aqui.length;i<(s.extrasGente||0);i++) s.pessoa({x:0, z:0, pts:s.fregueses});
    s.g = [s.m.fim(), s.t.fim(false), ...s.extras]; s.g.forEach(g => cena.add(g)); await prazo(Obj.montar(), 4000).catch(() => {}); const q = Jogo.p; q.x = s.cx; q.z = s.cz + s.d/2 - (s.d > 12 ? 3.4 : 2.4); if (id === 'suite') { q.x = s.cx+3.6; q.z = s.cz+3.5; } q.r = q.dir = Math.PI; q.ch = q.alt = q.vs = 0; Jogo.yaw = 0; Jogo.pit = .22; Jogo.dr = 0; Jogo.gps = null; Obj.mover(q.x, q.z); $('sono').className = 'rapido'; this.ocupado = false; aviso(s.nome || p.n); if (s.chegou) s.chegou(); this.mostraVaga(); interagir(); },
  /* veio pelo app de Empregos: a seta aponta o balcão onde se pega o turno */
  mostraVaga() { const k = Jogo.vaga, s = this.a; if (!k || !s || s.id !== (ONDE_VAGA[k] || k)) return; Jogo.vaga = null; const u = s.usos.find(u => typeof u.t === 'string' && u.t.startsWith('Trabalhar') && (ONDE_VAGA[k] ? u.t.includes(k) : !/pizzaria|cozinha/.test(u.t))); if (u) Jogo.gps = {x:u.x, z:u.z, n:Vida.cargo(k).n, dentro:1}; },
  desmonta() { const s = this.a; if (!s) return; if (Jogo.gps?.dentro) Jogo.gps = null; s.g?.forEach(g => { limpar(g); }); Obj.tirar('I'); Obj.montar(); for (let k = COLS.length-1; k >= 0; k--) if (COLS[k].g === 'I') COLS.splice(k,1); COLS.suja = 1; this.a = null; },
  async sair(p) { const s = this.a; if (!s || this.ocupado) return; if (Compras.n() && !p) return Compras.barra(); Turno.larga(); this.ocupado = true; Som.toca('porta',.7); $('sono').className = 'on rapido'; await new Promise(r => setTimeout(r, 240)); const d = p || s.porta; this.desmonta(); const q = Jogo.p; q.x = d.x + Math.sin(d.r)*1.2; q.z = d.z + Math.cos(d.r)*1.2; q.r = q.dir = d.r; q.ch = undefined; q.alt = 0; q.vs = 0; q.a = ''; Jogo.yaw = d.r; Jogo.dr = 0; Obj.mover(q.x, q.z); if (Jogo.carroNovo) { Jogo.carroNovo = false; Acao.chamaCarro(); } $('sono').className = 'rapido'; this.ocupado = false; interagir(); },
  quadro(dt, lista) { const s = this.a; if (!s) return; for (let i=s.gente.length-1;i>=0;i--) { const g = s.gente[i]; if (Gente.presa(g)) { g.dtv = dt; lista.push(g); continue; } if (g.saindo) { const [ex,ez] = s.saida(); if (this.anda(g, s.cx+ex, s.cz+ez, 1.7, dt)) { s.gente.splice(i,1); continue; } } else if (g.vem) { const v = g.vem; if ((v.t -= dt) > 0) continue; if (this.anda(g, v.x, v.z, 1.9, dt)) { g.a = v.a; g.r = v.r; g.vem = null; g.chegou?.(); } } if (g.pts && !g.manual) { if (g.esp > 0) { g.esp -= dt; g.v = 0; const q = g.pts[g.k]; g.a = q.a; if (q.r !== undefined) g.r = gira(g.r, q.r, dt*7); } else { let q = g.pts[g.k]; if (!g.indo) { g.k = (g.k+1) % g.pts.length; q = g.pts[g.k]; g.indo = 1; } if (this.anda(g, q.x, q.z, 1.25, dt)) { g.indo = 0; g.esp = q.t; } } } g.dtv = dt; lista.push(g); } for (const f of s.upd) f(dt); },
  /* vai até o ponto contornando os móveis; devolve true quando chegou */
  anda(g, x, z, v, dt) { return Rota.anda(g, x, z, v, dt); } };

/* ---------- o que cada objeto de casa faz ---------- */
const usou = k => { const t = Jogo['u_'+k] || 0, n = performance.now(); if (n < t) { aviso('Espere um pouco para repetir isso'); return false; } Jogo['u_'+k] = n + 20000; soma('u_'+k); return true; };
const USOS = {
  cama:['Dormir', 'cama', () => Acao.dormir()], sofa:['Descansar no sofá', 'cama', () => usou('sofa') && Vida.faz('senta', 3, {energia:10, diversao:6})], tv:['Ver TV', 'filme', () => usou('tv') && Vida.faz('senta', 6, {diversao:22}, {feliz:1})], geladeira:['Abrir a geladeira', 'garfo', () => Cozinha.geladeira()], fogao:['Cozinhar', 'garfo', () => Cozinha.abre()],
  banho:['Tomar banho', 'banho', () => usou('banho') && Vida.faz('banho', 5, {higiene:100}, {apar:1})], vaso:['Usar o banheiro', 'banho', () => Banheiro.abre()], pia:['Lavar o rosto', 'gota', () => usou('pia') && Vida.faz('pia', 2, {higiene:14})], estante:['Ler um livro', 'livro', () => usou('livro') && Vida.faz('zap', 4, {diversao:4}, {intel:2})], piano:['Tocar piano', 'jogo', () => usou('piano') && (Itens.notas(), Vida.faz('piano', 4, {diversao:16}, {intel:1, feliz:2}))],
  pc:['Usar o computador', 'cel', () => UI.bolsa()], armario:['Trocar de roupa', 'camisa', () => UI.closet()], lareira:['Se aquecer na lareira', 'raio', () => usou('lareira') && Vida.faz('', 3, {energia:8, diversao:8})], fliperama:['Jogar fliperama', 'jogo', () => usou('flip') && Vida.faz('trab', 3, {diversao:26})], mesa:['Sentar à mesa', 'garfo', () => Itens.comer() || (usou('mesa') && Vida.faz('senta', 2, {energia:4}))],
  cao:['Fazer carinho', 'saude', () => usou('cao') && (Som.toca('cao',.8), Vida.faz('carinho', 2, {diversao:12}, {feliz:2}))], peso:['Malhar em casa', 'halter', () => usou('peso') && Vida.faz('halter', 5, {energia:-8, higiene:-8}, {forma:2, saude:1})], telescopio:['Olhar as estrelas', 'olho', () => usou('tele') && Vida.faz('zap', 3, {diversao:14}, {intel:1})], pintura:['Pintar um quadro', 'camisa', () => usou('pint') && Vida.faz('pinta', 4, {diversao:12}, {feliz:2, intel:1})], lavar:['Lavar as roupas', 'banho', () => usou('lava') && Vida.faz('trab', 3, {higiene:30})], cofre:['Abrir o cofre', 'cofre', () => UI.banco()] };
const usoCasa = (s, k, x, z, r = 1.7) => { const u = USOS[k]; s.uso(x, z, r, u[0], k === 'banho' ? () => { Jogo.em = {x:s.cx+x, z:s.cz+z, r:0}; u[2](); Jogo.em = null; } : u[2], u[1]); s.usos.at(-1).k = k; };
