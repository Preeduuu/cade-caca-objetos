/* ESTADO.JS — S guarda TUDO do jogador. Aqui ficam as contas de dinheiro, produção, bolsa e o bot gerente. */
let S = null;
const novoSave = () => ({v:1, nome:'', look:lookCriado(), closet:[], din:20, nec:{fome:62,sede:70,energia:88,higiene:85,diversao:65}, xp:0, combo:0, alvara:0,
  lote:-1, tipo:null, b:Array(30).fill(0), est:Array(10).fill(1), crew:{}, slots:Array.from({length:10},()=>[]), estoque:100, caixa:0, estrelas:0, fichas:1, pity:0, giros:0, auto:1,
  carros:[], carro:-1, tanque:0, casa:0, carteira:{}, fac:null, rep:0, passo:0, st:{}, dia:null, mochila:{}, mao:null, deco:[], ps:null, buff:{}, visto:{}, pos:[0,30,0], ts:0, vida:null, casaM:null, frio:{}, casaT:0, criado:Date.now()});
const mig = s => Object.assign(novoSave(), s);
const custoObra = i => Math.round(OBRAS[i].custo * Math.pow(ESCADA, S.estrelas) * (Vida.tem('engenharia') ? .85 : 1));
const multNivel = n => (1 + .25*(n-1)) * Math.pow(2, [10,25,50,75,100].filter(x => n >= x).length);
const vagasEst = n => 1 + [10,25,50].filter(x => n >= x).length;
const custoNivel = e => Math.round(Math.max(20, OBRAS[OBRA_EST[e]].custo) * .3 * Math.pow(1.19, S.est[e]-1) * Math.pow(ESCADA, S.estrelas));
const bufAtivo = k => (S.buff[k] || 0) > Date.now();
const forca = (id, st = S) => FUNC[id].m * (1 + .25*(st.crew[id] || 0)) * ({pontual:1.1, preguica:.8, veloz:1.2, noturno:eNoite()?1.5:1, diurno:eNoite()?1:1.25}[FUNC[id].t] || 1);
/* evento da cidade: calculado pelo relógio, então todo mundo vê o mesmo, sem precisar combinar */
const evento = () => { const j = Math.floor(Date.now()/300000), r = semente('ev'+j)(), d = Date.now()%300000; return d < 90000 ? {...EVENTOS[Math.floor(r*EVENTOS.length)], id:j, falta:90-d/1000} : null; };
const meusBairros = () => S.fac ? BAIRROS.filter((_, i) => Rede.W['b:'+i]?.[1] === S.fac).length : 0;

/* PRODUÇÃO por segundo. Usada para o jogador, para o bot gerente e para mostrar a empresa aos outros */
function producao(st = S, puro = false) {
  if (!st.tipo || !st.b[0]) return {liq:0, sal:0, est:[], gente:0};
  const ids = st.slots.flat(), lid = ids.filter(i => FUNC[i].t === 'lider').length, car = ids.filter(i => FUNC[i].t === 'carisma').length; let m = TIPOS[st.tipo].bonus * Math.pow(3, st.estrelas) * (1+.02*lid) * (1+.03*car) * (1+CASA_BON[st.casa]);
  OBRAS.forEach((o, i) => { if (st.b[i] && o.m) m *= o.m; }); if (!st.b[OBRA_K.copa]) m *= .92; m *= bonusDeco(st); if (st.vida?.dipl.includes('administracao')) m *= 1.1;
  if (!puro) { const n = st.nec, h = (n.fome+n.sede+n.energia+n.higiene+n.diversao)/500; m *= .8 + h*.35; if (bufAtivo('propaganda')) m *= 1.25; if (bufAtivo('energia')) m *= 1.15; m *= 1+.05*meusBairros(); const e = evento(); if (e && !(e.luz && st.b[OBRA_K.solar])) m *= e.m; if (st.estoque <= 0) m *= .25; if ((st.buff.sabotado||0) > Date.now()) m *= st.b[OBRA_K.epi] ? .8 : .5; if ((st.buff.ajuda||0) > Date.now()) m *= 1.2; }
  let liq = 0, sal = 0; const est = []; for (let e = 0; e < 10; e++) { if (!st.b[OBRA_EST[e]]) { est.push(0); continue; } let w = 0, s = 0; for (const id of st.slots[e]) { const f = forca(id, st); w += f; s += FUNC[id].t === 'economico' ? 0 : f*RAR[FUNC[id].r].sal; } if (!w && e < 2) w = .35; const p = BASE_EST[e]*multNivel(st.est[e])*m; est.push((w-s)*p); liq += (w-s)*p; sal += s*p; }
  return {liq, sal, est, gente:ids.length}; }
const gastoEstoque = () => { let g = .2; for (const i of S.slots.flat()) g *= FUNC[i].t === 'cuidadoso' ? .97 : FUNC[i].t === 'bagunca' ? 1.03 : 1; return g * (S.b[OBRA_K.estoque] ? .5 : 1); };
const custoEstoque = () => Math.max(8, producao(S, true).liq * 45 * (100-S.estoque)/100) * (evento()?.est || 1);
function ganhar(v, onde) { S.din += v; soma('ganho', v); FX.dinheiro(v); if (onde) flutua('+' + grana(v), onde, 'g'); }
function pagar(v) { if (S.din < v) { aviso('Faltam ' + grana(v - S.din), 'ruim'); Som.erro(); return false; } S.din -= v; return true; }
function soma(k, n = 1) { S.st[k] = (S.st[k] || 0) + n; Eu.conta(k, n); Festa.conta(k, n); Vivo.conta(k, n); const d = S.dia; if (d) for (const q of d.q) if (q.k === k && !q.ok) { q.n += n; if (q.n >= q.meta) { q.n = q.meta; q.ok = 1; const pr = premioDia(); S.din += pr; S.fichas += 2; aviso(`Missão do dia feita: ${grana(pr)} e 2 fichas`, 'bom'); Som.festa(2); } } }
const premioDia = () => Math.max(120, producao(S, true).liq * 240);
function missoesDoDia() { const hoje = new Date().toLocaleDateString('sv'); if (S.dia?.d === hoje) return; const l = DIARIAS.filter(q => S.tipo || q[0] === 'bicos' || q[0] === 'vip').sort(() => Math.random()-.5).slice(0,3); S.dia = {d:hoje, q:l.map(q => { const meta = q[2][Math.min(2, Math.floor(Math.random()*2)+(S.estrelas>1?1:0))]; return {k:q[0], t:q[1].replace('{}', meta), meta, n:0}; })}; }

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
  if (seg < 90) return null; if (!S.tipo || !S.b[0]) { Grupo.ausente(seg); return null; } const total = Math.min(seg, 12*3600), rel = {seg, ganho:0, feitos:[], est:0}; let reserva = 0; const passos = 48, dt = total/passos;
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
const preco = (k, t = Date.now()/1000) => { const p = PAPEIS.find(x => x[0] === k); if (p) return p[2]*Math.exp(onda(k,t)*p[3]*1.3); const e = Object.values(Rede.empresas()).find(e => 'E'+e.l === k); if (!e) return 0; return 5*Math.pow(1+Math.log10(1+(e.r||0)),2)*Math.exp(onda(k,t)*.35); };
const patrimonio = () => { let v = S.din + S.caixa; for (const k in S.carteira) v += S.carteira[k].q*preco(k); if (S.tipo) { OBRAS.forEach((_, i) => { if (S.b[i]) v += custoObra(i)*.7; }); } S.carros.forEach(c => v += CARROS[c].pr*.6); return v + Grupo.valor() + CASAS[S.casa].pr*.8; };
