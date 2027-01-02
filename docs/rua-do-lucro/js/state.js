/* STATE.JS — S guarda TUDO do jogador: relógio do jogo, versão do save, conferência dos dados,
   contas de dinheiro, produção, bolsa e o bot gerente. */

/* ---------- RELÓGIO ÚNICO ----------
   Dia e noite, lua, bolsa, eventos, prazos e pagamentos usam SEMPRE agoraMs(), nunca a hora do aparelho.
   - anda por performance.now(): mexer no relógio do celular com o jogo aberto não muda nada;
   - a diferença para o servidor chega pelo Firebase (.info/serverTimeOffset);
   - diferença pequena é corrigida aos poucos (no máximo metade do tempo real), sem salto e sem voltar atrás;
   - não existe botão nem função para acelerar ou pular o tempo. */
const Relogio = { base:Date.now()-performance.now(), alvo:null, ult:performance.now(), fonte:'aparelho', dif:0, parede:null,
  agora() { const p = performance.now();
    if (this.alvo !== null) { const d = this.alvo-this.base; if (Math.abs(d) < 1) { this.base = this.alvo; this.alvo = null; } else { const passo = Math.max(0, p-this.ult)*.5; this.base += Math.max(-passo, Math.min(passo, d)); } }
    this.ult = p; return this.base+p; },
  /* chamado quando o servidor informa a diferença entre a hora dele e a do aparelho */
  sincroniza(dif) { if (!Number.isFinite(dif)) return; this.dif = Math.round(dif); this.fonte = 'servidor'; const novo = Date.now()+dif-performance.now(), d = novo-this.base; if (!Jogo.ini || Math.abs(d) > 300000) { this.base = novo; this.alvo = null; } else this.alvo = novo; },
  /* alguns celulares congelam performance.now() com a tela apagada: ao voltar, repõe só o que faltou, para a frente */
  dorme() { this.parede = [Date.now(), performance.now()]; },
  acorda() { if (!this.parede) return; const [a,p] = this.parede; this.parede = null; const falta = (Date.now()-a)-(performance.now()-p); if (falta > 2000) { if (this.alvo !== null) this.alvo += falta; this.base += falta; } }
};
const agoraMs = () => Relogio.agora();
document.addEventListener('visibilitychange', () => document.hidden ? Relogio.dorme() : Relogio.acorda());

let S = null;
const novoSave = () => ({v:1, nome:'', look:lookCriado(), closet:[], din:20, nec:{fome:62,sede:70,energia:88,higiene:85,diversao:65}, xp:0, combo:0, alvara:0,
  lote:-1, tipo:null, b:Array(30).fill(0), est:Array(10).fill(1), crew:{}, slots:Array.from({length:10},()=>[]), estoque:100, caixa:0, estrelas:0, fichas:1, pity:0, giros:0, auto:1,
  carros:[], carro:-1, tanque:0, tanques:{}, danos:{}, seguro:{}, det:{pts:0, mul:[], susp:0}, pol:[0,0], casa:0, carteira:{}, fac:null, rep:0, passo:0, st:{}, dia:null, mochila:{}, mao:null, deco:[], ps:null, buff:{}, visto:{}, pos:[0,30,0], ts:0, vida:null, casaM:null, frio:{}, casaT:0, criado:agoraMs(), esquema:ESQUEMA, recebidos:{}, envios:[], filR:1, cel:{m:0, rec:{}}, metas:{c:{}, al:{}, g:{}}});

/* ---------- VERSÃO DO SAVE ----------
   Cada número é um passo que transforma o save da versão anterior. Save antigo nunca é descartado:
   passa pelos passos que faltam e depois pela conferência, que troca valor estragado por valor seguro. */
const ESQUEMA = 3;
const MIGRA = {
  3(s) { /* quem já jogava fica com um aparelho que abre tudo o que o celular antigo abria */ s.cel = s.cel && typeof s.cel === 'object' ? s.cel : {m:s.nome ? 2 : 0, rec:{}}; },
  2(s) { s.recebidos = s.recebidos || {}; s.envios = Array.isArray(s.envios) ? s.envios : []; /* quem já tinha filial antes da conta v16c continua podendo receber a devolução; save novo não */ s.filR = s.estrelas ? s.filR || 0 : 1;
    /* horta: a planta era ligada à posição do móvel na lista; some a que aponta para um móvel que não é canteiro */ const h = s.vida?.horta; if (h && Array.isArray(s.casaM)) for (const k in h) if (!s.casaM[k]) delete h[k]; }
};
const num = (v, d, a = -Infinity, b = Infinity) => { const x = typeof v === 'number' ? v : d; return Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : d; };
function sanea(s) {
  const n = novoSave(), TETO = 1e18; for (const k in n) if (typeof n[k] === 'number') s[k] = num(s[k], n[k]); else if (Array.isArray(n[k]) && !Array.isArray(s[k])) s[k] = n[k]; else if (n[k] && typeof n[k] === 'object' && !Array.isArray(n[k]) && (!s[k] || typeof s[k] !== 'object')) s[k] = n[k];
  const emp = e => { if (!TIPOS[e.tipo]) e.tipo = null; e.lote = e.lote|0; if (e.tipo === null || e.lote < 0 || e.lote >= LOTES.length) { if (e.tipo === null) e.lote = -1; else e.lote = lim(e.lote,0,LOTES.length-1); } e.b = Array.from({length:30}, (_, i) => e.b?.[i] ? 1 : 0); e.est = Array.from({length:10}, (_, i) => Math.round(num(e.est?.[i],1,1,100))); e.slots = Array.from({length:10}, (_, i) => (Array.isArray(e.slots?.[i]) ? e.slots[i] : []).filter(f => FUNC[f])); e.estoque = num(e.estoque,100,0,100); e.caixa = num(e.caixa,0,0,TETO); e.deco = (Array.isArray(e.deco) ? e.deco : []).filter(m => Array.isArray(m) && DECO[m[0]]).map(m => m.map((v, i) => num(v, i ? 0 : m[0]))); return e; };
  emp(s); if (Array.isArray(s.grupo)) s.grupo = s.grupo.filter(e => e && TIPOS[e.tipo] && LOTES[e.lote]).map(emp); else delete s.grupo;
  { /* uma pessoa só ocupa uma vaga, e só quem é da equipe */ const ja = new Set(); for (const e of [s, ...(s.grupo||[])]) e.slots = e.slots.map((l, i) => l.filter(f => f in (s.crew||{}) && !ja.has(f) && e.b[OBRA_EST[i]] && ja.add(f)).slice(0, vagasEst(e.est[i]))); }
  s.din = num(s.din,0,0,TETO); s.xp = num(s.xp,0,0,1e9); s.estrelas = Math.round(num(s.estrelas,0,0,60)); s.fichas = Math.round(num(s.fichas,0,0,1e7)); s.tanque = num(s.tanque,0,0,1e4); s.casa = Math.round(num(s.casa,0,0,CASAS.length-1));
  for (const k in n.nec) s.nec[k] = num(s.nec[k], n.nec[k], 0, 100); for (const k in s.crew) if (!FUNC[k]) delete s.crew[k]; else s.crew[k] = num(s.crew[k],0,0,10);
  s.carros = [...new Set(s.carros)].filter(i => CARROS[i]); if (!s.carros.includes(s.carro)) s.carro = s.carros[0] ?? -1; for (const [k,a,b] of [['tanques',0,1e4],['danos',0,100],['seguro',0,Infinity]]) for (const i in s[k]) if (!CARROS[i]) delete s[k][i]; else s[k][i] = num(s[k][i],0,a,b); s.pol = s.risco === 'crime' && Array.isArray(s.pol) ? [num(s.pol[0],0,0,5), num(s.pol[1],0,0,1e15)] : [0,0]; if (s.emprest) { /* arma emprestada na viagem: se a página fechou no meio, ela volta para o dono */ delete s.mochila?.laser; if (s.mao === 'laser') s.mao = null; delete s.emprest; } s.det.mul = (Array.isArray(s.det.mul) ? s.det.mul : []).filter(m => m && m.v > 0 && Number.isFinite(m.v)).slice(-20); for (const k in s.carteira) { const c = s.carteira[k]; if (!c || !(c.q > 0) || !Number.isFinite(c.q)) delete s.carteira[k]; else c.m = num(c.m,0,0); }
  for (const k in s.mochila) if (!ITENS[k] || !(s.mochila[k] > 0)) delete s.mochila[k]; if (s.mao && !ITENS[s.mao]) s.mao = null; if (Array.isArray(s.casaM)) { for (const m of s.casaM) if (Array.isArray(m)) for (let i=1;i<4;i++) m[i] = num(m[i],0); s.casaM = s.casaM.filter(m => Array.isArray(m) && DECO[m[0]]); } else s.casaM = null;
  s.pos = [0,1,2].map(i => num(s.pos?.[i], n.pos[i], -2000, 2000)); s.ts = Math.min(num(s.ts,0,0), agoraMs()+60000); s.criado = Math.min(s.criado, agoraMs());
  for (const k in s.st) s.st[k] = num(s.st[k],0,0); if (s.dia && (!Array.isArray(s.dia.q) || !s.dia.d)) s.dia = null;
  const v = s.vida; if (v) { const nv = Vida.novo(); for (const k in nv) if (typeof nv[k] === 'number') v[k] = num(v[k], nv[k], 0); else if (v[k] === undefined || Array.isArray(nv[k]) && !Array.isArray(v[k]) || nv[k] && typeof nv[k] === 'object' && !v[k]) v[k] = nv[k]; for (const k in nv.at) v.at[k] = num(v.at[k], nv.at[k], 0, 100); v.idade = Math.floor(num(v.idade,18,0,130)); v.filhos = v.filhos.filter(f => f && typeof f.n === 'string'); for (const f of v.filhos) f.id = Math.floor(num(f.id,0,0,120)); v.dipl = v.dipl.filter(k => CURSOS[k]); if (v.curso && !CURSOS[v.curso.k]) v.curso = null; }
  s.recebidos = s.recebidos && typeof s.recebidos === 'object' ? s.recebidos : {}; s.envios = Array.isArray(s.envios) ? s.envios : []; return s; }
/* a única porta de entrada de um save: serve para o antigo, o da nuvem e o do aparelho */
function mig(s) { const de = Number(s.esquema) || 1; for (let v = de+1; v <= ESQUEMA; v++) { try { MIGRA[v]?.(s); } catch (e) { Diagnostico.anota('migração '+v, e); } } const r = Object.assign(novoSave(), s); r.esquema = Math.max(de, ESQUEMA); return sanea(r); }
const custoObra = i => Math.round(OBRAS[i].custo * Math.pow(ESCADA, S.estrelas) * (Vida.tem('engenharia') ? .85 : 1));
const multNivel = n => (1 + .25*(n-1)) * Math.pow(2, [10,25,50,75,100].filter(x => n >= x).length);
const vagasEst = n => 1 + [10,25,50].filter(x => n >= x).length;
const custoNivel = e => Math.round(Math.max(20, OBRAS[OBRA_EST[e]].custo) * .3 * Math.pow(1.19, S.est[e]-1) * Math.pow(ESCADA, S.estrelas));
const bufAtivo = k => (S.buff[k] || 0) > agoraMs();
const forca = (id, st = S) => FUNC[id].m * (1 + .25*(st.crew[id] || 0)) * ({pontual:1.1, preguica:.8, veloz:1.2, noturno:eNoite()?1.5:1, diurno:eNoite()?1:1.25}[FUNC[id].t] || 1);
/* evento da cidade: calculado pelo relógio, então todo mundo vê o mesmo, sem precisar combinar */
const evento = () => { const j = Math.floor(agoraMs()/300000), r = semente('ev'+j)(), d = agoraMs()%300000; return d < 90000 ? {...EVENTOS[Math.floor(r*EVENTOS.length)], id:j, falta:90-d/1000} : null; };
const meusBairros = () => S.fac ? BAIRROS.filter((_, i) => Rede.W['b:'+i]?.[1] === S.fac).length : 0;

/* PRODUÇÃO por segundo. Usada para o jogador, para o bot gerente e para mostrar a empresa aos outros */
function producao(st = S, puro = false) {
  if (!st.tipo || !st.b[0]) return {liq:0, sal:0, est:[], gente:0};
  const ids = st.slots.flat(), lid = ids.filter(i => FUNC[i].t === 'lider').length, car = ids.filter(i => FUNC[i].t === 'carisma').length; let m = TIPOS[st.tipo].bonus * Math.pow(3, st.estrelas) * (1+.02*lid) * (1+.03*car) * (1+CASA_BON[st.casa]);
  OBRAS.forEach((o, i) => { if (st.b[i] && o.m) m *= o.m; }); if (!st.b[OBRA_K.copa]) m *= .92; m *= bonusDeco(st); if (st.vida?.dipl.includes('administracao')) m *= 1.1;
  if (!puro) { const n = st.nec, h = (n.fome+n.sede+n.energia+n.higiene+n.diversao)/500; m *= .8 + h*.35; if (bufAtivo('propaganda')) m *= 1.25; if (bufAtivo('energia')) m *= 1.15; if (Presidente.tem('comercio')) m *= 1.05; m *= 1+.05*meusBairros(); const e = evento(); if (e && !(e.luz && st.b[OBRA_K.solar])) m *= e.m; if (st.estoque <= 0) m *= .25; if ((st.buff.sabotado||0) > agoraMs()) m *= st.b[OBRA_K.epi] ? .8 : .5; if ((st.buff.ajuda||0) > agoraMs()) m *= 1.2; }
  let liq = 0, sal = 0; const est = []; for (let e = 0; e < 10; e++) { if (!st.b[OBRA_EST[e]]) { est.push(0); continue; } let w = 0, s = 0; for (const id of st.slots[e]) { const f = forca(id, st); w += f; s += FUNC[id].t === 'economico' ? 0 : f*RAR[FUNC[id].r].sal; } if (!w && e < 2) w = .35; const p = BASE_EST[e]*multNivel(st.est[e])*m; est.push((w-s)*p); liq += (w-s)*p; sal += s*p; }
  return {liq, sal, est, gente:ids.length}; }
const gastoEstoque = () => { let g = .2; for (const i of S.slots.flat()) g *= FUNC[i].t === 'cuidadoso' ? .97 : FUNC[i].t === 'bagunca' ? 1.03 : 1; return g * (S.b[OBRA_K.estoque] ? .5 : 1); };
const custoEstoque = () => Math.max(8, producao(S, true).liq * 45 * (100-S.estoque)/100) * (evento()?.est || 1);
function ganhar(v, onde) { S.din += v; soma('ganho', v); FX.dinheiro(v); if (onde) flutua('+' + grana(v), onde, 'g'); }
function pagar(v) { if (S.din < v) { aviso('Faltam ' + grana(v - S.din), 'ruim'); Som.erro(); return false; } S.din -= v; return true; }
function soma(k, n = 1) { S.st[k] = (S.st[k] || 0) + n; Eu.conta(k, n); Festa.conta(k, n); Vivo.conta(k, n); MetaCid.conta(k, n); const d = S.dia; if (d) for (const q of d.q) if (q.k === k && !q.ok) { q.n += n; if (q.n >= q.meta) { q.n = q.meta; q.ok = 1; const pr = premioDia(); S.din += pr; S.fichas += 2; aviso(`Missão do dia feita: ${grana(pr)} e 2 fichas`, 'bom'); Som.festa(2); } } }
const premioDia = () => Math.max(120, producao(S, true).liq * 240);
function missoesDoDia() { const hoje = new Date(agoraMs()).toLocaleDateString('sv'); if (S.dia?.d === hoje) return; const l = DIARIAS.filter(q => S.tipo || q[0] === 'bicos' || q[0] === 'vip').sort(() => Math.random()-.5).slice(0,3); S.dia = {d:hoje, q:l.map(q => { const meta = q[2][Math.min(2, Math.floor(Math.random()*2)+(S.estrelas>1?1:0))]; return {k:q[0], t:q[1].replace('{}', meta), meta, n:0}; })}; }

/* passagem do tempo */
function passar(dt) {
  const n = S.nec, q = dt/60; n.fome -= 5.2*q*Eu.gasto('fome'); n.sede -= 6.5*q; n.energia -= 3.2*q*Eu.gasto('energia'); n.higiene -= 3*q*Eu.gasto('higiene'); n.diversao -= 4*q*Eu.gasto('diversao'); for (const k in n) n[k] = lim(n[k], 0, 100);
  if (S.tipo && S.b[0]) { const p = producao(); if (S.estoque > 0 && p.gente) S.estoque = Math.max(0, S.estoque - gastoEstoque()*dt); S.caixa += p.liq*dt; Jogo.renda = p.liq;
    if (S.b[OBRA_K.gerente] && S.auto) { if (S.caixa > 0) { S.din += S.caixa; soma('ganho', S.caixa); S.caixa = 0; } if (S.estoque < 15) { const c = custoEstoque(); if (S.din >= c) { S.din -= c; S.estoque = 100; } } } }
  else Jogo.renda = 0;
  Jogo.renda += Grupo.passa(dt); Assina.passa(dt);
  const h = HIST[S.passo]; if (h && h.ok(S)) { S.din += h.pr; S.fichas += h.fi || 0; S.passo++; aviso(`${h.f}: feito! ${grana(h.pr)}${h.fi ? ' e ' + h.fi + ' fichas' : ''}`, 'bom'); Som.festa(3); if (S.passo === HIST.length) telaFinal(); UI.hud(); }
}

/* BOT GERENTE: cuida da empresa quando ninguém está jogando. Escolhe sempre a melhoria que se paga mais rápido. */
function botGerente(seg) {
  seg = num(seg,0,0); if (seg < 90) return null; if (!S.tipo || !S.b[0]) { Grupo.ausente(seg); return null; } const total = Math.min(seg, 12*3600), rel = {seg, ganho:0, feitos:[], est:0}; let reserva = 0; const passos = 48, dt = total/passos;
  for (let i = 0; i < passos; i++) { const r = producao(S, true).liq * .4, g = r*dt; rel.ganho += g; reserva += g*.45; S.din += g*.55;
    for (let k = 0; k < 6; k++) { let best = null; for (let e = 0; e < 10; e++) if (S.b[OBRA_EST[e]] && S.slots[e].length && S.est[e] < 100) { const c = custoNivel(e), a = producao(S,true).liq; S.est[e]++; const roi = (producao(S,true).liq-a)/c; S.est[e]--; if (!best || roi > best.roi) best = {e, c, roi}; } if (!best || best.c > reserva) break; reserva -= best.c; S.est[best.e]++; const n = TIPOS[S.tipo].est[best.e][0]; rel.feitos[n] = (rel.feitos[n] || 0) + 1; } }
  S.din += reserva; S.estoque = Math.max(S.estoque, 60); rel.ganho += Grupo.ausente(seg); return rel; }

/* FUNCIONÁRIOS */
const custoGiro = () => Math.max(100*Math.pow(ESCADA, S.estrelas), producao(S, true).liq*18);
function sortearFunc(vip) { const sorte = 1 + .03*S.slots.flat().filter(i => FUNC[i].t === 'sortudo').length; const ev = evento()?.sorte || 1; let ch = RAR.map((r, i) => i < 2 ? r.ch : r.ch*sorte*ev); if (vip) ch = ch.map((c, i) => i < 1 ? 0 : i < 2 ? c*.4 : c*2); S.pity++; let r;
  if (S.pity >= 70) r = 4; else { let x = Math.random()*ch.reduce((a,b)=>a+b); r = 0; while (r < 6 && x > ch[r]) { x -= ch[r]; r++; } } if (r >= 4) S.pity = 0; const l = FUNC.filter(f => f.r === r); return l[sorteio(l.length)]; }
function contratar(f) { const novo = !(f.id in S.crew); if (novo) S.crew[f.id] = 0; else if (S.crew[f.id] < 10) S.crew[f.id]++; else { S.fichas += 1; } S.giros++; soma('giros'); return novo; }
function melhorEquipe() { const fora = Grupo.ocupados(), l = Object.keys(S.crew).map(Number).filter(i => !fora.has(i)).sort((a,b) => forca(b)*(1-RAR[FUNC[b].r].sal) - forca(a)*(1-RAR[FUNC[a].r].sal)); S.slots = Array.from({length:10},()=>[]); const vg = []; for (let e = 0; e < 10; e++) if (S.b[OBRA_EST[e]]) for (let j = 0; j < vagasEst(S.est[e]); j++) vg.push([e, BASE_EST[e]*multNivel(S.est[e])]); vg.sort((a,b) => b[1]-a[1]); vg.forEach(v => { if (l.length) S.slots[v[0]].push(l.shift()); }); }

/* BOLSA: preço calculado pelo relógio (onda + tremido), igual para todos */
const _rn = {}; const rn = (s, i) => { const k = s+i; if (!(k in _rn)) { if (Object.keys(_rn).length > 6000) for (const q in _rn) delete _rn[q]; _rn[k] = semente(k)()*2-1; } return _rn[k]; };
function onda(s, t) { let v = 0; for (const [p, a] of [[7200,1],[1500,.55],[300,.3],[60,.14],[12,.06]]) { const i = Math.floor(t/p), f = t/p-i, u = f*f*(3-2*f); v += (rn(s+p,i)*(1-u)+rn(s+p,i+1)*u)*a; } return v; }
const preco = (k, t = agoraMs()/1000) => { const p = PAPEIS.find(x => x[0] === k); if (p) return p[2]*Math.exp(onda(k,t)*p[3]*1.3); const e = Object.values(Rede.empresas()).find(e => 'E'+e.l === k); if (!e) return 0; return 5*Math.pow(1+Math.log10(1+(e.r||0)),2)*Math.exp(onda(k,t)*.35); };
const patrimonio = () => { let v = S.din + S.caixa; for (const k in S.carteira) v += S.carteira[k].q*preco(k); if (S.tipo) { OBRAS.forEach((_, i) => { if (S.b[i]) v += custoObra(i)*.7; }); } S.carros.forEach(c => v += CARROS[c].pr*.6); return v + Grupo.valor() + CASAS[S.casa].pr*.8 + (S.vida?.poup||0) - (S.vida?.div||0); };
