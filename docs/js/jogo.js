// Cola tudo: telas, toque, regras de cada modo, recompensas e duelo.
import { carregaPacote } from './modelos.js';
import { Motor, Visao } from './motor.js';
import { MAPAS } from './mapas.js';
import { ITENS } from './itens.js';
import { sorteador, limita, tempo, guarda } from './util.js';
import { Progresso, NOME, CONJUNTOS, LOJA, LIGAS, liga, hoje, numDia, xpDo } from './progresso.js';
import { Rede, Duelo } from './rede.js';
import { Galera, MAX } from './galera.js';
import { Falas } from './falas.js';
import { app } from './instala.js';
import { cfg, acorda, troca, trocaTrilha, som, vibra, musica, abafar, somNoMapa, estadoSom } from './som.js';

const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FOTO_IC = { moeda: 'moeda', trofeu: 'diamante', dia: 'despertador' }; // no lugar de ícone de linha, os próprios objetos do jogo
const ic = (n, c = '') => FOTO_IC[n] ? `<img class="${c || 'moeda'}" alt="" src="${foto(FOTO_IC[n])}">` : `<svg class="${c}"><use href="#i-${n}"/></svg>`, moeda = n => `<span class="preco">${ic('moeda', 'moeda')}${n}</span>`;
const plural = (n, a, b) => n + ' ' + (n === 1 ? a : b);
const prog = new Progresso(), rede = new Rede(); let motor, P = null, duelo = null, mapaI = 0; const IDS = Object.keys(MAPAS);
const NIVEIS = [{ nome: 'Tranquilo', n: 8, txt: '8 objetos, tudo parado' }, { nome: 'Esperto', n: 12, txt: '12 objetos, gente andando' }, { nome: 'Olho de águia', n: 16, txt: '16 objetos que mudam de lugar' }, { nome: 'Caos', n: 12, txt: 'Tudo foge do dedo. 2:30 no relógio' }];
const CAOS_TEMPO = 150;
const META3 = [8, 9, 11, 7.5], META2 = [15, 17, 20, 10]; // segundos por objeto para 3 e 2 estrelas

// Mapas especiais baixam as próprias peças só quando alguém abre. Devolve false se a internet falhou.
async function garante(id) { if (!MAPAS[id].pacote) return true; const t = setTimeout(() => aviso('Baixando ' + MAPAS[id].nome + '…'), 250); try { await carregaPacote(id); return true; } catch { aviso('Não consegui baixar esse mapa. Confira a internet'); return false; } finally { clearTimeout(t); } }

/* ================= Falas: os moradores percebem que estão sendo vigiados ================= */
let falas = null, cutuco = -1e9;
function areaFala() { // onde pode aparecer balão, quantos por vez e de quanto em quanto tempo. No jogo é bem mais raro.
  const v = motor.visoes[0]; if (P) return { x0: 0, x1: innerWidth, y0: 66, y1: innerHeight - v.margem, max: 1, jogo: true, pausa: 9, entre: [18, 32], guarda: P.modo === 'galera' ? [alvoG()].filter(Boolean) : P.modo === 'semfim' ? P.jog[0].janela : P.jog[0].missao };
  const l = $('logo').getBoundingClientRect(), b = document.querySelector('.base').getBoundingClientRect(), lado = b.width < innerWidth * .8; return { x0: lado ? b.right : 0, x1: innerWidth, y0: lado ? 66 : l.bottom - 6, y1: lado ? innerHeight : b.top, max: lado ? 2 : 1, pausa: 1.2, entre: [4, 8], guarda: [] };
}
function cutuca(x, y) { // no menu, todo mundo foge do dedo (ou do mouse, só de chegar perto)
  if (P || !motor || !$('folha').hidden || $('menu').hidden) return; const n = performance.now(), v = motor.visoes[0]; if (n - cutuco < 130 || x < v.x || y > v.y + v.h) return; cutuco = n; const p = v.chao(x, y); motor.vida.corram(...p, 2.6); falas.diz('dedo', areaFala(), p, 4);
}

/* ================= Avisos e folhas (janelas) ================= */
let tAviso; function aviso(t) { const a = $('aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('on'), 2600); }
let aoFechar = null, foco = null;
function folha(html, liga, o = {}) { if ($('folha').hidden) foco = document.activeElement; const c = $('cartao'); c.className = 'cartao ' + (o.classe || ''); c.innerHTML = /colunas|fim/.test(o.classe) ? `<div class="miolo">${html}</div>` : html; c.style.animation = 'none'; c.offsetWidth; c.style.animation = ''; c.scrollTop = 0; $('folha').hidden = false; $('folha').classList.toggle('opaca', !!o.opaca); aoFechar = o.fecha === undefined ? fecha : o.fecha; const x = c.querySelector('[data-x]'); if (x) x.onclick = () => { som('toque'); aoFechar?.(); }; liga?.(c); (x || c.querySelector('button'))?.focus({ preventScroll: true }); }
function fecha() { $('folha').hidden = true; $('folha').classList.remove('opaca'); aoFechar = null; foco?.focus?.({ preventScroll: true }); }
$('folha').addEventListener('pointerdown', e => { if (e.target === $('folha')) aoFechar?.(); }); addEventListener('keydown', e => { if (e.key === 'Escape') $('folha').hidden ? P?.pausa?.() : aoFechar?.(); });
addEventListener('keydown', e => { // teclado no PC: setas ou WASD andam pelo mapa, + e - aproximam
  if (!motor || !P || !$('folha').hidden || e.ctrlKey || e.metaKey || e.altKey) return; const v = motor.visoes[0], k = e.key.toLowerCase(), m = { arrowleft: [1, 0], a: [1, 0], arrowright: [-1, 0], d: [-1, 0], arrowup: [0, 1], w: [0, 1], arrowdown: [0, -1], s: [0, -1] }[k];
  if (m) { v.arrasta(m[0] * 70, m[1] * 70); e.preventDefault(); } else if (k === '+' || k === '=') v.aproxima(1.15, innerWidth / 2, innerHeight / 2); else if (k === '-') v.aproxima(1 / 1.15, innerWidth / 2, innerHeight / 2);
});
const cab = t => `<div class="cab"><h2>${t}</h2><button class="redondo" data-x aria-label="Fechar">${ic('x')}</button></div>`;
const rot = i => NOME[i].split(' ').some(p => p.length > 9) ? `<b class="longo">${NOME[i]}</b>` : NOME[i]; // nome comprido usa letra menor
const foto = id => { try { return motor.foto(NOME[id] ? id : 'pato'); } catch { return ''; } };
const avatar = (id, mold) => `<span class="av ${/^(mar|sol|reggae|ouro)$/.test(mold) ? mold : ''}"><img alt="" src="${foto(id)}"></span>`;

/* ================= Botão voltar do celular ================= */
// O navegador sai da página quando alguém aperta voltar. Aqui fica sempre um "degrau" a mais guardado: o voltar gasta o degrau, o jogo volta uma tela e guarda outro.
let degrau = false, saindo = 0;
function guardaDegrau() { if (degrau) return; try { history.pushState({ cade: 1 }, ''); degrau = true; } catch {} }
for (const q of ['pointerup', 'click']) addEventListener(q, () => { if (Date.now() - saindo > 2500) guardaDegrau(); }, true); // o navegador só aceita depois de um toque
addEventListener('popstate', () => {
  degrau = false; if (!motor) return; som('toque');
  if (!$('folha').hidden) { const b = $('cx') || ($('mn') && !$('mn').closest('[hidden]') ? $('mn') : null); if (aoFechar) aoFechar(); else if (b) b.click(); } // janela aberta: fecha
  else if (P) { if (P.corre && !P.acabou) P.pausa(); else if (!P.aoVivo && !P.acabou) menu(); } // no meio da partida: pausa
  else { saindo = Date.now(); aviso('Aperte voltar de novo para sair'); setTimeout(guardaDegrau, 2600); return; }
  guardaDegrau();
});

/* ================= Menu ================= */
function pinta() {
  const d = prog.d; $('mAv').innerHTML = avatar(d.avatar, d.moldura); $('mNivel').textContent = 'Nível ' + d.nivel; $('mMoedas').textContent = d.moedas; document.querySelectorAll('#menu [data-f]').forEach(i => { if (!i.src) i.src = foto(i.dataset.f); });
  const p = prog.pendencias(); for (const [k, n] of [['pMissoes', p.missoes], ['pAlbum', p.album]]) { $(k).hidden = !n; $(k).textContent = n; }
  const id = IDS[mapaI], m = MAPAS[id]; $('mpNome').textContent = m.nome; $('bJogar').innerHTML = prog.tem('m:' + id) ? 'Jogar' : 'Abrir por ' + m.preco + ic('moeda', 'moeda');
}
prog.aoMudar(d => { if (!$('menu').hidden) pinta(); rede.grava(d); });
function menu() {
  encerra(); fecha(); $('jogo').hidden = true; $('jogo').innerHTML = ''; $('menu').hidden = false; mostraMapa(mapaI); espia(); if (prog.d.devolvido) { aviso('A Praia agora é grátis: devolvi suas 300 moedas'); prog.d.devolvido = 0; prog.salva(); } const pr = prog.presente(); if (pr && prog.d.achados > 0) setTimeout(() => { if (!$('menu').hidden && $('folha').hidden) presente(); }, 500);
}
// Até no menu tem alguém escondido: um objeto espia atrás do letreiro e paga 5 moedas por dia a quem perceber.
function espia() { const b = $('espia'), pagou = prog.d.espia === hoje(); b.className = ''; b.innerHTML = `<img alt="" src="${foto(ITENS[(Math.random() * ITENS.length) | 0][0])}">`; b.onclick = () => { b.className = 'foi'; som('achou', 3); if (!pagou && prog.d.espia !== hoje()) { prog.d.espia = hoje(); prog.d.moedas += 5; prog.salva(); aviso('Achou o penetra do dia! +5 moedas'); } setTimeout(espia, 900); }; }
let pedido = 0; async function mostraMapa(i) { mapaI = (i + IDS.length) % IDS.length; pinta(); const n = ++pedido; if (MAPAS[IDS[mapaI]].pacote) { if (!await garante(IDS[mapaI])) return; if (n !== pedido || P || $('menu').hidden) return; } musica(IDS[mapaI]); const v = new Visao(); motor.visoes = [v]; motor.mapa(IDS[mapaI]); v.lim = motor.lim; motor.limpaItens(); motor.vida.monta(6, 1); arruma(); v.zoom = v.min * (v.w < 600 ? 1.9 : 1.3); v.passeia = true; pinta(); }
$('mAnt').onclick = () => { som('toque'); mostraMapa(mapaI - 1); }; $('mProx').onclick = () => { som('toque'); mostraMapa(mapaI + 1); };
$('bJogar').onclick = () => { som('toque'); const id = IDS[mapaI]; prog.tem('m:' + id) ? escolheNivel(id) : compra('m:' + id); };
$('bDuelo').onclick = () => { som('toque'); telaDuelo(); }; $('bGalera').onclick = () => { som('toque'); prog.d.nome ? lobbyG() : perfil(lobbyG); };
$('nLoja').onclick = $('bMoeda').onclick = () => { som('toque'); loja(); }; $('nAlbum').onclick = () => { som('toque'); album(); }; $('nMissoes').onclick = () => { som('toque'); missoes(); }; $('nRank').onclick = () => { som('toque'); ranking(); }; $('bPerfil').onclick = () => { som('toque'); perfil(); }; $('bAjustes').onclick = () => { som('toque'); ajustes(); };
const exige = () => { const id = IDS[mapaI]; if (prog.tem('m:' + id)) return true; aviso('Abra este mapa primeiro'); return false; };

function escolheNivel(id) {
  folha(cab(MAPAS[id].nome) + '<div class="pilha" style="margin-top:0">' + NIVEIS.map((n, i) => { const k = id + i, e = prog.d.estrelas[k] || 0, t = prog.d.tempos[k]; return `<button class="nivel ${i === 3 ? 'caos' : ''}" data-n="${i}"><span><b>${n.nome}</b><small>${n.txt}${t ? '. Recorde ' + tempo(t) : ''}</small></span><i class="est">${[1, 2, 3].map(q => ic('estrela', q <= e ? 'on' : '')).join('')}</i></button>`; }).join('') + `<div class="mais2"><button class="nivel" id="bSemfim"><b>Sem fim</b><small>Recorde: ${prog.d.semfim}</small></button><button class="nivel" id="bDia"><b>Desafio do dia</b><small>${prog.d.desafio?.dia === hoje() ? 'Feito em ' + tempo(prog.d.desafio.t) : 'Uma chance'}</small></button></div></div>`, c => { $('bSemfim').onclick = () => { som('toque'); semfimInfo(); }; $('bDia').onclick = () => { som('toque'); diaInfo(); }; c.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { som('toque'); comeca({ modo: 'missao', mapa: id, nivel: +b.dataset.n }); }); });
}
function semfimInfo() { folha(cab('Sem fim') + `<p>Você começa com 60 segundos. Cada objeto achado devolve tempo, mas devolve cada vez menos. Até onde você vai?</p><div class="num"><div><b>${prog.d.semfim}</b>seu recorde</div><div><b>+6s</b>por objeto</div><div><b>−2s</b>por erro</div></div><div class="pilha"><button class="bt verde" id="vai">Correr em ${esc(MAPAS[IDS[mapaI]].nome)}</button></div>`, () => $('vai').onclick = () => comeca({ modo: 'semfim', mapa: IDS[mapaI], nivel: 0 })); }
const mapaDoDia = () => IDS[numDia(hoje()) % IDS.length];
function diaInfo() { const f = prog.d.desafio?.dia === hoje(); folha(cab('Desafio do dia') + `<p>Todo mundo procura os mesmos 12 objetos, nos mesmos lugares, em ${esc(MAPAS[mapaDoDia()].nome)}. Sem dica. Só o seu primeiro tempo entra no ranking.</p>${f ? `<div class="num"><div style="grid-column:span 3"><b>${tempo(prog.d.desafio.t)}</b>seu tempo de hoje</div></div>` : ''}<div class="pilha"><button class="bt amarelo" id="vai">${f ? 'Jogar de novo, sem valer' : 'Valendo!'}</button><button class="bt" id="rk">Ver ranking de hoje</button></div>`, () => { $('vai').onclick = () => comeca({ modo: 'dia', mapa: mapaDoDia(), nivel: 1 }); $('rk').onclick = () => ranking('dia'); }); }

function presente() { const p = prog.presente(); if (!p) return; folha(`<div class="centro"><h2>Presente do dia</h2><p class="sub">${p.seq > 1 ? p.seq + ' dias seguidos!' : 'Volte amanhã e o prêmio aumenta'}</p></div><div class="pres">${p.lista.map((v, i) => `<div class="${i < p.i ? 'foi' : i === p.i ? 'hj' : ''}">Dia ${i + 1}<b>${v}</b>${i === 6 ? 'e 3 dicas' : 'moedas'}</div>`).join('')}</div><button class="bt amarelo" id="pg">Pegar ${p.valor} moedas</button>`, () => $('pg').onclick = () => { som('moeda'); prog.pegaPresente(); fecha(); }, { fecha: null }); }

function missoes() {
  const d = prog.d; folha(cab('Missões de hoje') + d.missoes.l.map((m, i) => `<div class="linha"><span>${m.txt}<i class="barra"><i style="width:${m.n / m.alvo * 100}%"></i></i><small>${m.n} de ${m.alvo}</small></span>${m.pago ? `<b class="amostra" style="color:var(--ve)">${ic('ok')}</b>` : `<button class="bt peq ${m.n >= m.alvo ? 'amarelo' : ''}" data-m="${i}" ${m.n < m.alvo ? 'disabled' : ''}>${moeda(m.premio)}</button>`}</div>`).join('') + `<h3>Sequência</h3><p class="sub">${plural(d.seq, 'dia seguido', 'dias seguidos')}. Sua maior foi de ${plural(d.melhorSeq, 'dia', 'dias')}. À meia-noite chegam missões novas.</p>`, c => c.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { if (prog.cobraMissao(+b.dataset.m)) { som('moeda'); missoes(); } }));
}
function album() {
  const a = prog.d.album, total = Object.keys(a).length; folha(cab('Álbum') + `<p class="sub">${total} de ${ITENS.length} descobertos. Com 5 achados a figurinha fica prata, com 15 vira ouro.</p>` + CONJUNTOS.map(c => { const n = c.itens.filter(i => a[i]).length, ok = prog.conjuntoPronto(c), pg = prog.d.conj.includes(c.id); return `<h3>${c.nome}</h3><div class="linha" style="padding-top:0"><span><i class="barra" style="margin:0"><i style="width:${n / c.itens.length * 100}%"></i></i><small>${n} de ${c.itens.length}</small></span>${pg ? '' : `<button class="bt peq ${ok ? 'amarelo' : ''}" data-c="${c.id}" ${ok ? '' : 'disabled'}>${moeda(c.premio)}</button>`}</div><div class="grade">${c.itens.map(i => { const q = a[i] || 0; return `<div class="sel ${!q ? 'falta' : q >= 15 ? 'ourado' : q >= 5 ? 'prata' : ''}"><img alt="" loading="lazy" src="${foto(i)}">${q ? rot(i) : '???'}${q ? `<small>×${q}</small>` : ''}</div>`; }).join('')}</div>`; }).join(''), c => c.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { if (prog.cobraConjunto(b.dataset.c)) { som('nivel'); album(); } }), { classe: 'larga' });
}
const AMOSTRA = { 'e:confete': ['#ff5a3c', 'confete'], 'e:moedas': ['#ffc82e', 'moeda'], 'e:coracoes': ['#ff4f7a', 'coracao'], 'e:estrelas': ['#e8a31c', 'estrela'], 'e:fogos': ['#c257d6', 'fogo'] };
function amostra(id) { const [t, v] = id.split(':'); if (t === 'm') return `<span class="amostra map" style="background:${MAPAS[v].luz.fundo}">${foto2(v)}</span>`; if (t === 'd') return `<span class="amostra">${ic('dica')}</span>`; if (t === 'f') return avatar(prog.d.avatar, v); const [c, k] = AMOSTRA[id]; if (k === 'coracao') return `<span class="amostra" style="color:${c}"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 21C5 15.500 2.500 12 2.500 8.500A4.800 4.800 0 0112 6.500a4.800 4.800 0 019.500 2C21.500 12 19 15.500 12 21z"/></svg></span>`; if (k === 'confete') return `<span class="amostra"><svg viewBox="0 0 24 24"><path stroke="#ff5a3c" stroke-width="4" d="M5 5l3 3"/><path stroke="#12a594" stroke-width="4" d="M15 7l4-2"/><path stroke="#ffc82e" stroke-width="4" d="M7 18l4-1"/><path stroke="#2f7fd6" stroke-width="4" d="M16 15l2 4"/></svg></span>`; return `<span class="amostra" style="color:${c}">${ic(k)}</span>`; }
const foto2 = v => `<img alt="" style="width:36px;height:36px;object-fit:contain" src="${foto({ casarao: 'chaleira', castelo: 'espada', assombrado: 'fantasma', marte: 'foguete' }[v])}">`;
function loja(aviso2) {
  const d = prog.d; folha(cab('Loja') + `<div class="linha" style="padding-top:0"><span class="preco" style="flex:1;font-size:20px">${ic('moeda', 'moeda')}${d.moedas} moedas</span><span class="preco" style="flex:none">${ic('dica')}${plural(d.dicas, 'dica', 'dicas')}</span></div>` + LOJA.map(s => `<h3>${s.t}</h3>` + s.l.map(i => { const tem = prog.tem(i.id), t = i.id[0], v = i.id.slice(2), uso = (t === 'e' && d.efeito === v) || (t === 'f' && d.moldura === v); return `<div class="linha">${amostra(i.id)}<span>${i.nome}</span>${tem && t === 'm' ? `<small>Aberto</small>` : `<button class="bt peq ${uso ? 'verde' : !tem && d.moedas >= i.preco ? 'amarelo' : ''}" data-i="${i.id}">${uso ? 'Em uso' : tem ? 'Usar' : moeda(i.preco)}</button>`}</div>`; }).join('')).join(''), c => { c.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const y = c.scrollTop; compra(b.dataset.i, () => { loja(); $('cartao').scrollTop = y; }); }); }, { classe: 'larga colunas' });
}
function compra(id, dep) { const r = prog.compra(id), it = LOJA.flatMap(s => s.l).find(i => i.id === id); if (r === 'falta') { som('erro'); aviso(`Faltam ${it.preco - prog.d.moedas} moedas. Jogue uma partida ou feche uma missão`); return; } som(r === 'comprou' ? 'compra' : 'toque'); if (r === 'comprou') { vibra(30); aviso(it.nome + ' é seu!'); } dep ? dep() : pinta(); }

let abaR = 'semfim'; async function ranking(aba) {
  abaR = aba || abaR; const d = prog.d, l = liga(d.trofeus), px = LIGAS[LIGAS.indexOf(l) + 1]; const meu = { semfim: d.semfim, trofeus: d.trofeus, dia: d.desafio?.dia === hoje() ? d.desafio.t : 0 }[abaR], fmt = v => abaR === 'dia' ? tempo(v) : v;
  folha(cab('Ranking') + `<div class="abas" role="tablist">${[['semfim', 'Sem fim'], ['dia', 'Hoje'], ['trofeus', 'Duelo']].map(a => `<button role="tab" class="${a[0] === abaR ? 'on' : ''}" data-a="${a[0]}">${a[1]}</button>`).join('')}</div>${abaR === 'trofeus' ? `<div class="liga" style="background:${l[2]}">${ic('trofeu')}<span><b>Liga ${l[1]}</b>${px ? `faltam ${px[0] - d.trofeus} troféus para ${px[1]}` : 'o topo do jogo'}</span><b>${d.trofeus}</b></div>` : ''}<div id="rl"><div class="gira"></div></div>`, c => c.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { som('toque'); ranking(b.dataset.a); }));
  const alvo = $('rl'), qual = abaR; let r = await rede.ranking(abaR, hoje()); if (!alvo.isConnected || qual !== abaR) return; const eu = { id: rede.id || 'eu', eu: 1, nome: d.nome || 'Você', avatar: d.avatar, moldura: d.moldura, nivel: d.nivel, v: meu };
  const fora = r === null; r = (r || []).filter(x => x.id !== rede.id).map(x => ({ ...x, v: abaR === 'dia' ? x.diaT : x[abaR] })); if (meu) r.push(eu); r.sort((a, b) => abaR === 'dia' ? a.v - b.v : b.v - a.v);
  alvo.innerHTML = (r.length ? r.map((x, i) => `<div class="linha ${x.eu ? 'eu' : ''}"><b class="pos">${i + 1}</b>${avatar(x.avatar, x.moldura)}<span>${esc(String(x.nome).slice(0, 14))}<small>nível ${x.nivel | 0}</small></span><b class="val">${fmt(+x.v || 0)}</b></div>`).join('') : `<p class="centro sub" style="padding:18px 0">${{ semfim: 'Ninguém correu ainda. Abra o placar!', dia: 'Ninguém fez o desafio de hoje ainda.', trofeus: 'Vença um duelo online para entrar aqui.' }[abaR]}</p>`) + (fora ? '<p class="sub centro" style="margin-top:10px">Sem conexão com o ranking: aqui aparece só o seu resultado.</p>' : rede.falhou ? '<p class="sub centro" style="margin-top:10px">Não consegui enviar seu resultado agora. Tento de novo na próxima partida.</p>' : '');
}
function perfil(dep) {
  const d = prog.d, livres = ITENS.map(i => i[0]).filter(i => i === 'pato' || (d.album[i] || 0) >= 3), trava = $('cartao').querySelector('#nome')?.value;
  folha(cab('Perfil') + `<div class="meta xp" style="margin:0 0 14px"><div><span>Nível ${d.nivel}</span><span>${d.xpNivel} de ${xpDo(d.nivel)}</span></div><i class="barra"><i style="width:${d.xpNivel / xpDo(d.nivel) * 100}%"></i></i></div><label class="sub" for="nome">Seu nome no ranking</label><input id="nome" maxlength="14" autocomplete="off" placeholder="Como quer aparecer?" value="${esc(trava ?? d.nome)}"><div class="num"><div><b>${d.achados}</b>achados</div><div><b>${d.vitorias}</b>duelos vencidos</div><div><b>${d.semfim}</b>recorde sem fim</div></div><h3>Avatar</h3><p class="sub" style="margin-bottom:8px">Ache o mesmo objeto 3 vezes para liberar o avatar dele.</p><div class="grade">${livres.map(i => `<button class="sel ${i === d.avatar ? 'uso' : ''}" data-v="${i}"><img alt="" src="${foto(i)}">${rot(i)}</button>`).join('')}</div><div class="pilha"><button class="bt amarelo" id="ok">Salvar</button></div>`, c => { const s = () => { d.nome = $('nome').value.trim().slice(0, 14); }; c.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { som('toque'); d.avatar = b.dataset.v; c.querySelectorAll('.sel').forEach(x => x.classList.toggle('uso', x === b)); }); $('nome').onkeydown = e => { if (e.key === 'Enter') $('ok').click(); }; $('ok').onclick = () => { s(); prog.salva(); som('toque'); fecha(); dep?.(); }; }, { fecha: () => { d.nome = $('nome').value.trim().slice(0, 14); prog.salva(); fecha(); dep?.(); } });
}
// Cor de destaque: [nome, cor, sombra do botão, cor do texto em cima, fundo clarinho]. O resto da interface não muda.
const CORES = { amarelo: ['Amarelo', '#ffc233', '#e39a00', '#1d2440', '#fff3d2'], laranja: ['Laranja', '#ff9238', '#d96c12', '#1d2440', '#ffe9d6'], rosa: ['Rosa', '#d6337c', '#a81f5c', '#ffffff', '#fbe0ec'], roxo: ['Roxo', '#7a4bd0', '#5a31a6', '#ffffff', '#ebe3fa'], azul: ['Azul', '#3565d8', '#2248a6', '#ffffff', '#e0e8fb'], verde: ['Verde', '#17865a', '#0d633f', '#ffffff', '#dcf3e8'] };
function pintaCor(k) { const c = CORES[k] || CORES.amarelo, e = document.documentElement.style; ['--am', '--am2', '--amT', '--amC'].forEach((v, i) => e.setProperty(v, c[i + 1])); }
let corAtual = guarda.le('cor', 'amarelo'); if (!CORES[corAtual]) corAtual = 'amarelo'; pintaCor(corAtual);
async function baixaApp() { // botão Baixar o app
  som('toque'); const r = await app.instala(); if (r === 'sim') return aviso('Pronto! O Cadê? vai aparecer junto dos seus aplicativos'); if (r === 'nao') return;
  const passos = app.iphone() ? ['Abra esta página no Safari', 'Toque em Compartilhar (o quadrado com a seta para cima)', 'Escolha Adicionar à Tela de Início'] : ['Abra esta página no Chrome ou no Edge', 'Toque no menu do navegador (os três pontinhos)', 'Escolha Instalar app ou Adicionar à tela inicial'];
  folha(cab('Baixar o app') + passos.map((p, i) => `<div class="linha"><b class="pos">${i + 1}</b><span>${p}</span></div>`).join('') + '<p class="sub" style="margin-top:12px">Depois ele abre em tela cheia, como qualquer aplicativo.</p>');
}
function ajustes() { folha(cab('Ajustes') + `${app.aberto() ? '' : '<button class="bt amarelo" id="aApp" style="margin-bottom:18px">Baixar o app</button>'}<h3 style="margin-top:0">Cor do jogo</h3><div class="cores">${Object.entries(CORES).map(([k, c]) => `<button data-cor="${k}" class="${k === corAtual ? 'on' : ''}" style="background-color:${c[1]}" aria-label="${c[0]}" aria-pressed="${k === corAtual}"></button>`).join('')}</div><div class="pilha"><button class="bt ${cfg.som ? 'verde' : ''}" id="aS">Sons: ${cfg.som ? 'ligados' : 'desligados'}</button><button class="bt ${cfg.musica ? 'verde' : ''}" id="aM">Música: ${cfg.musica ? 'ligada' : 'desligada'}</button><button class="bt" id="aT">Trilha: ${cfg.trilha === 'nova' ? 'gravada' : 'original'}</button><button class="bt ${falas.liga ? 'verde' : ''}" id="aF">Falas dos moradores: ${falas.liga ? 'ligadas' : 'desligadas'}</button></div><h3>Créditos</h3><p class="sub">Modelos 3D de Kay Lousberg (KayKit), Isa Lousberg (Tiny Treats), Kenney e Quaternius, todos em domínio público (CC0).</p><p class="sub" style="margin-top:6px">Trilha gravada: músicas em domínio público do FreePD. Trilha original: composta para o jogo e tocada com o banco GeneralUser GS, de S. Christian Collins. Efeitos: Kenney, OpenGameArt e Freesound (CC0).</p>`, () => { $('aS').onclick = () => { troca('som'); som('toque'); ajustes(); }; $('aM').onclick = () => { troca('musica'); ajustes(); }; $('cartao').querySelectorAll('[data-cor]').forEach(b => b.onclick = () => { corAtual = b.dataset.cor; guarda.grava('cor', corAtual); pintaCor(corAtual); som('toque'); $('cartao').querySelectorAll('[data-cor]').forEach(q => { q.classList.toggle('on', q === b); q.setAttribute('aria-pressed', q === b); }); }); if ($('aApp')) $('aApp').onclick = baixaApp; $('aF').onclick = () => { falas.troca(); som('toque'); ajustes(); }; $('aT').onclick = () => { som('toque'); trocaTrilha(); ajustes(); }; }); }

/* ================= Partida ================= */
class Partida {
  constructor(o) { Object.assign(this, { t: 0, corre: false, acabou: false, pausada: false, dicaUsada: false }, o); this.jog = []; }
  caos() { return this.nivel === 3; }
  get aoVivo() { return this.modo === 'online' || this.modo === 'galera'; } // com outras pessoas o relógio não para
  ajuda() { return (this.modo === 'missao' && !this.caos()) || this.modo === 'semfim'; }
  montaTela() {
    const J = $('jogo'); J.innerHTML = ''; J.className = this.caos() ? 'caos' : ''; J.hidden = false; $('menu').hidden = true; motor.visoes = this.jog.map(j => j.v);
    this.jog.forEach((j, i) => {
      const e = document.createElement('div'); e.className = 'lado'; j.el = e;
      const rival = this.modo === 'online' ? `<div class="rival">${avatar(this.rival.avatar, this.rival.moldura)}<span>${esc(this.rival.nome)}<br><b class="rv">0/${j.missao.length}</b></span></div>` : '';
      e.innerHTML = `<div class="hud"><button class="redondo pa" aria-label="Pausar">${ic('pausa')}</button><div class="placa rel">${ic('relogio')}<span>0:00</span></div>${rival}<div class="esp"></div>${this.modo === 'galera' ? '<div class="placarG"></div>' : ''}${this.ajuda() ? `<button class="redondo dica" aria-label="Usar dica">${ic('dica')}<i></i></button>` : ''}</div><div class="combo"><span></span><u></u></div><div class="bandeja${this.modo === 'galera' ? ' unico' : ''}"></div>`;
      J.append(e); j.band = e.querySelector('.bandeja'); j.rel = e.querySelector('.rel'); j.comboEl = e.querySelector('.combo'); e.querySelector('.pa').onclick = () => this.pausa(); j.band.addEventListener('wheel', w => { j.band.scrollLeft += w.deltaY || w.deltaX; }, { passive: true }); /* roda do mouse corre a bandeja */ const b = e.querySelector('.dica'); if (b) { b.onclick = () => this.dica(j); j.bDica = b.querySelector('i'); }
      if (this.modo === 'semfim') while (j.janela.length < 4 && j.fila.length) j.janela.push(j.fila.shift());
      for (const it of this.modo === 'semfim' ? j.janela : j.missao) j.band.append(this.ficha(it)); 
    });
    this.mostraDicas(); arruma();
  }
  ficha(it) { const f = document.createElement('div'); f.className = 'ficha'; f.dataset.i = it.id; f.innerHTML = `<img alt="" src="${foto(it.id)}"><span>${rot(it.id)}</span>`; return f; }
  mostraDicas() { const j = this.jog[0]; if (j.bDica) j.bDica.textContent = prog.d.dicas; }
  camera(j) { const v = j.v; v.lim = motor.lim; v.cu = 0; v.cv = 0; arruma(); v.zoom = v.min; v.prende(); v.vai([1.5, 0, 1.5], limita(v.min * 2.1, 34, 58)); }
  async larga() { for (const n of [3, 2, 1]) { conta(n); som('conta'); await espera(720); if (P !== this) return; } conta('Já!'); som('vai'); this.corre = true; this.ini = performance.now(); setTimeout(() => { if (P === this) conta(''); }, 650); if (!guarda.le('aprendeu', 0)) { const d = document.createElement('div'); d.className = 'dica1'; d.textContent = matchMedia('(hover:hover) and (pointer:fine)').matches ? 'Arraste para andar, use a roda do mouse para aproximar e clique no objeto quando achar' : 'Arraste para andar, use dois dedos para aproximar e toque no objeto quando achar'; this.jog[0].comboEl.after(d); setTimeout(() => d.style.opacity = 0, 6500); setTimeout(() => d.remove(), 7000); guarda.grava('aprendeu', 1); } }

  toque(j, x, y) {
    if (!this.corre || this.pausada || this.acabou || j.gelo > 0) return; const ativos = this.modo === 'galera' ? [alvoG()] : this.modo === 'semfim' ? j.janela : j.missao, meu = i => ativos.includes(i), it = motor.toca(j.v, x, y, meu);
    if (it && meu(it)) return this.modo === 'galera' ? tocouG(j, it, x, y) : this.achou(j, it, x, y);
    if (this.caos()) { const p = j.v.chao(x, y); if (this.modo === 'online') { let foi = 0; for (const i of motor.itens) if (!i.achado && Math.hypot(i.x - p[0], i.z - p[1]) < 1.8) { const d = motor.vida.destino(i, ...p); if (d) { motor.vida.manda(i, ...d); this.ordena(i, ...d); foi++; } } if (foi) this.publica(); } else { motor.vida.corram(...p, 5); motor.vida.assusta(...p, 3); } } else if (this.modo === 'missao' && this.nivel === 2) motor.vida.espanta(...j.v.chao(x, y), j.missao, { gente: 3, raio: 2.4, max: 3 }); marca(x, y); som('erro'); if (Math.random() < .3) falas.diz('errou', areaFala(), j.v.chao(x, y), 3); if (it) texto(j, x, y, this.modo === 'galera' ? 'Não é esse' : this.modo === 'online' ? 'Esse é do rival' : 'Fora da lista'); else if (this.caos() && this.modo === 'missao') texto(j, x, y, '−5s'); this.erro(j);
  }
  erro(j) { j.combo = 0; this.pintaCombo(j); const a = performance.now(); j.erros = j.erros.filter(t => a - t < 3000); j.erros.push(a); if (this.modo === 'semfim') this.resta -= 2; else if (this.caos() && this.modo === 'missao') this.resta -= 5; if (j.erros.length >= 4) { j.erros = []; j.gelo = 3; const g = document.createElement('div'); g.className = 'gelo'; g.textContent = 'Calma aí!'; j.el.append(g); j.geloEl = g; } }
  achou(j, it, x, y) {
    j.combo = this.t - j.ult < 9 ? j.combo + 1 : 1; j.ult = this.t; j.maior = Math.max(j.maior, j.combo); const pts = 100 * Math.min(j.combo, 8); j.pontos += pts; j.n++; motor.comemora(it, prog.d.efeito); // Espalha a turma em volta. Tranquilo: nada se mexe. Esperto e desafio do dia: só as pessoas correm. Dali para cima, os objetos vizinhos também fogem.
    if (this.modo === 'online') { this.meus.push(motor.itens.indexOf(it)); for (const [i, x, z] of motor.vida.espanta(it.x, it.z, motor.itens)) this.ordena(i, x, z); }
    else motor.vida.espanta(it.x, it.z, motor.vida.ritmo < 2 ? [] : this.modo === 'semfim' ? j.janela : j.missao); som('achou', j.combo); vibra(22); this.pintaCombo(j); if (Math.random() < .28) setTimeout(() => { if (P === this && this.corre) falas.diz('achou', areaFala(), [it.x, it.z], 3.5); }, 500);
    if (prog.achou(it.id)) { this.novos.push(it.id); setTimeout(() => som('novo'), 330); } prog.evento('combo', j.combo, true);
    const f = [...j.band.children].find(f => f.dataset.i === it.id && !f.classList.contains('ok')); if (f) { f.classList.add('ok', 'pula'); }
    if (this.modo === 'semfim') {
      const g = j.n <= 15 ? 6 : j.n <= 35 ? 5 : j.n <= 60 ? 4 : 3; this.resta = Math.min(90, this.resta + g); texto(j, x, y, '+' + g + 's'); prog.evento('semfim', j.n, true); j.janela = j.janela.filter(i => i !== it);
      setTimeout(() => f?.remove(), 420); if (j.fila.length) { const nv = j.fila.shift(); j.janela.push(nv); const e = this.ficha(nv); e.classList.add('nova'); j.band.append(e); }
      else if (!j.janela.length) setTimeout(() => { if (P === this && !this.acabou) this.leva(); }, 750);
      return;
    }
    texto(j, x, y, j.combo > 1 ? '×' + j.combo : NOME[it.id]); if (f) setTimeout(() => { j.band.append(f); f.classList.remove('pula'); if (j.band.scrollLeft < 80) j.band.scrollLeft = 0; }, 650);
    if (this.modo === 'online') this.publica();
    if (j.n >= j.missao.length) this.completou(j);
  }
  // ---- mundo compartilhado do duelo: cada celular publica o que achou e para onde mandou cada objeto ----
  ordena(i, x, z) { i.seq = (i.seq || 0) + 1; this.ordens[motor.itens.indexOf(i)] = [i.seq, x, z]; }
  publica() { duelo?.meuPlacar({ n: this.jog[0].n, f: this.meus, mv: Object.entries(this.ordens).map(([k, o]) => [+k, ...o]) }); }
  recebe(p) { // o que o rival fez aparece aqui também
    const j = this.jog[0], e = j.el.querySelector('.rv'); if (e) e.textContent = limita(p.n | 0, 0, j.missao.length) + '/' + j.missao.length;
    for (const k of Array.isArray(p.f) ? p.f : []) { const it = motor.itens[k]; if (!it || it.achado || j.missao.includes(it)) continue; motor.comemora(it, prog.d.efeito); motor.vida.espanta(it.x, it.z, []); const [x, y] = j.v.tela(it.c); if (x > 0 && y > 60 && x < innerWidth && y < innerHeight - 110) texto(j, x, y, this.rival.nome); }
    for (const o of Array.isArray(p.mv) ? p.mv : []) { const it = motor.itens[o[0]], s = o[1] | 0; if (!it || it.achado || !isFinite(o[2]) || !isFinite(o[3])) continue; if (s > (it.seq || 0) || (s === it.seq && !duelo?.dono && this.vindo[o[0]] !== s)) { it.seq = s; this.vindo[o[0]] = s; motor.vida.manda(it, +o[2], +o[3]); } }
  }
  mexeOnline(dt) { // Caos no duelo: quem criou a sala decide os passeios, para os dois verem igual
    if (!this.caos() || !duelo?.dono || (this.prox = (this.prox || 0) - dt) > 0) return; this.prox = .7; const l = motor.itens.filter(i => !i.achado && !motor.vida.bichos.some(b => b.i === i)).sort(() => Math.random() - .5).slice(0, 5); let foi = 0;
    for (const i of l) { const a = Math.random() * 6.28, d = motor.vida.destino(i, i.x + Math.sin(a), i.z + Math.cos(a)); if (d) { motor.vida.manda(i, ...d); this.ordena(i, ...d); foi++; } } if (foi) this.publica();
  }
  pintaCombo(j) { j.comboEl.classList.toggle('on', j.combo > 1); if (j.combo > 1) j.comboEl.firstElementChild.textContent = 'Combo ×' + j.combo; }
  leva() { // nova leva de objetos no modo Sem fim
    const j = this.jog[0]; this.onda++; if (this.onda === 2) anima(2); const L = motor.sorteia(22, (Math.random() * 1e9) | 0, Math.min(2, this.onda - 1)); motor.poeItens(L); j.fila = motor.itens.slice(); j.janela = []; j.band.innerHTML = ''; while (j.janela.length < 4 && j.fila.length) { const n = j.fila.shift(); j.janela.push(n); const e = this.ficha(n); e.classList.add('nova'); j.band.append(e); } if (this.onda > 1) aviso('Objetos novos no mapa!');
  }
  dica(j) {
    if (!this.corre || this.acabou || this.pausada) return; if (prog.d.dicas < 1) { som('erro'); aviso('Suas dicas acabaram. Tem mais na loja'); return; } const alvo = (this.modo === 'semfim' ? j.janela : j.missao).find(i => !i.achado); if (!alvo) return;
    prog.d.dicas--; prog.salva(); this.dicaUsada = true; this.mostraDicas(); som('dica'); const r = Math.random() * 6.28; motor.anel(alvo.x + Math.cos(r) * .35, alvo.z + Math.sin(r) * .35, alvo.y, 1.15, 4.5, '#ffc82e'); j.v.vai(alvo.c, Math.max(j.v.zoom, 62)); j.band.querySelector(`[data-i="${alvo.id}"]:not(.ok)`)?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }
  quadro(dt) {
    if (this.pausada && !this.aoVivo) return; if (!this.corre || this.acabou) return; if (this.modo === 'online') { this.t = (performance.now() - this.ini) / 1000; this.mexeOnline(dt); } else this.t += dt; if (this.modo === 'galera') this.resta = Math.max(0, restaG()) / 1000;
    for (const j of this.jog) { if (j.gelo > 0) { j.gelo -= dt; if (j.gelo <= 0) j.geloEl?.remove(); } if (j.combo > 1) { const k = 1 - (this.t - j.ult) / 9; if (k <= 0) { j.combo = 0; this.pintaCombo(j); } else j.comboEl.lastElementChild.style.transform = `scaleX(${k})`; } }
    if (this.caos() && (this.estouro = (this.estouro ?? 5) - dt) < 0) { // de tempos em tempos a multidão na sua tela dispara
      this.estouro = 7 + Math.random() * 4; const j = this.jog[0], p = j.v.chao(innerWidth / 2, innerHeight / 2); motor.vida.corram(...p, 7); if (this.modo !== 'online') motor.vida.assusta(...p, 7); texto(j, innerWidth / 2, innerHeight * .4, 'Corre!'); som('corre');
    }
    let s; if (this.resta !== undefined) { this.resta -= dt; const r = Math.max(0, this.resta); s = tempo(Math.ceil(r) * 1000); const c = r < 10; this.jog[0].rel.classList.toggle('curta', c); this.jog[0].rel.classList.toggle('pulsa', c); if (c && Math.ceil(r) !== this.tic) { this.tic = Math.ceil(r); som('pressa'); } if (r <= 0 && this.modo === 'galera') { this.jog[0].rel.lastElementChild.textContent = '0:00'; return; } if (r <= 0) return this.modo === 'semfim' ? this.fimSemfim() : this.perdeuCaos(); } else s = tempo(this.t * 1000);
    if (s !== this.txt) { this.txt = s; for (const j of this.jog) j.rel.lastElementChild.textContent = s; }
  }
  pausa() {
    if (this.acabou || !this.corre) return; if (this.pausada) return; som('toque'); this.pausada = true; if (!this.aoVivo) abafar(true); const on = this.aoVivo, gl = this.modo === 'galera';
    folha(`<div class="centro"><h2>${gl ? 'Sair da galera?' : on ? 'Sair do duelo?' : 'Pausado'}</h2><p class="sub" style="margin-top:6px">${gl ? 'O relógio continua correndo. Se sair, seus pontos ficam para trás.' : on ? 'O relógio continua correndo. Se sair agora, conta como derrota.' : 'O mapa fica escondido enquanto o relógio está parado.'}</p></div><div class="pilha"><button class="bt amarelo" id="cn">Continuar</button><button class="bt" id="sm">${cfg.som ? 'Desligar' : 'Ligar'} sons</button><button class="bt" id="mu">${cfg.musica ? 'Desligar' : 'Ligar'} música</button><button class="bt coral" id="sr">Sair</button></div>`, () => { $('cn').onclick = () => { fecha(); this.pausada = false; abafar(false); }; $('sm').onclick = e => { troca('som'); e.target.textContent = (cfg.som ? 'Desligar' : 'Ligar') + ' sons'; }; $('mu').onclick = e => { troca('musica'); e.target.textContent = (cfg.musica ? 'Desligar' : 'Ligar') + ' música'; }; $('sr').onclick = () => { if (gl) saiG(); else if (on) placarDuelo(false); menu(); }; }, { opaca: !on, fecha: () => { fecha(); this.pausada = false; abafar(false); } });
  }
  completou(j) {
    if (this.modo === 'online') { this.corre = false; j.v.vai([0, 0, 0], j.v.min); aviso('Tudo achado! Conferindo os tempos…'); duelo.acabei(Math.round(this.t * 1000)); return; }
    this.acabou = true; this.corre = false; som('vitoria'); vibra([40, 40, 80]); for (let i = 0; i < 4; i++) setTimeout(() => P === this && motor.confete([(Math.random() - .5) * 8, 2, (Math.random() - .5) * 8], 20), i * 160); this.jog.forEach(q => q.v.vai([0, 0, 0], q.v.min));
    setTimeout(() => { if (P !== this) return; this.fimMissao(j); }, 1300);
  }
  fimMissao(j) {
    const ms = Math.round(this.t * 1000), n = j.missao.length, d = prog.d, cada = this.t / n, est = cada <= META3[this.nivel] ? 3 : cada <= META2[this.nivel] ? 2 : 1, k = this.mapa + this.nivel; let rec = false, extra = 0, tit = ['Achou tudo!', 'Mandou bem!', 'Olho de águia!'][est - 1], linha = '';
    prog.evento('partida'); if (!this.dicaUsada && this.modo === 'missao') prog.evento('limpa');
    if (this.modo === 'dia') { if (d.desafio?.dia !== hoje()) { d.desafio = { dia: hoje(), t: ms }; extra = 80; prog.evento('dia'); linha = 'Tempo registrado no ranking de hoje'; } else linha = 'Valeu como treino: o primeiro tempo é o que conta'; }
    else { const v = d.tempos[k]; if (!v || ms < v) { rec = !!v; d.tempos[k] = ms; } if (est > (d.estrelas[k] || 0)) { extra = (est - (d.estrelas[k] || 0)) * 20; d.estrelas[k] = est; } }
    if (this.caos()) { prog.evento('caos'); extra += 50; tit = ['Sobreviveu ao caos!', 'Domou o caos!', 'O caos tem medo de você!'][est - 1]; }
    const m = 10 + n * 2 + est * 6 + this.nivel * 8 + Math.min(j.maior, 8) * 2 + extra; this.premia(m, 20 + n * 5 + est * 8, { tit: rec ? 'Novo recorde!' : tit, est, linha, num: [[tempo(ms), 'tempo'], ['×' + j.maior, 'maior combo'], [j.pontos, 'pontos']], dep: this.modo === 'dia' ? [['Ver ranking de hoje', 'amarelo', () => { menu(); ranking('dia'); }]] : this.nivel < 3 && est > 1 ? [['Encarar ' + NIVEIS[this.nivel + 1].nome, 'amarelo', () => comeca({ modo: 'missao', mapa: this.mapa, nivel: this.nivel + 1 })], ['Jogar de novo', '', () => comeca(this.op)]] : [['Jogar de novo', 'amarelo', () => comeca(this.op)]] });
  }
  fimSemfim() {
    this.acabou = true; this.corre = false; const j = this.jog[0], n = j.n, d = prog.d, antes = d.semfim, rec = n > antes; if (rec) d.semfim = n; som(rec ? 'vitoria' : 'derrota'); prog.evento('partida'); const falta = antes - n;
    setTimeout(() => { if (P === this) this.premia(5 + n * 2 + (rec ? 25 : 0), 10 + n * 5, { tit: rec ? 'Novo recorde!' : 'Tempo esgotado', linha: rec ? '' : falta === 0 ? 'Empatou com seu recorde' : `Faltaram ${falta + 1} para bater seu recorde`, num: [[n, 'achados'], [Math.max(antes, n), 'recorde'], ['×' + j.maior, 'maior combo']], dep: [['Mais uma', 'amarelo', () => comeca(this.op)], ['Ver ranking', '', () => { menu(); ranking('semfim'); }]] }); }, 500);
  }
  perdeuCaos() { this.acabou = true; this.corre = false; const j = this.jog[0]; som('derrota'); vibra(80); prog.evento('partida'); prog.evento('caos'); setTimeout(() => { if (P === this) this.premia(6 + j.n * 2, 8 + j.n * 5, { tit: 'O caos venceu', linha: j.missao.length - j.n === 1 ? 'Faltou só um!' : `Faltaram ${j.missao.length - j.n}`, num: [[j.n + '/' + j.missao.length, 'achados'], ['×' + j.maior, 'maior combo'], [j.pontos, 'pontos']], dep: [['Tentar de novo', 'coral', () => comeca(this.op)]] }); }, 700); }
  premia(moedas, xp, o) {
    const niv = prog.d.nivel, subiu = prog.ganha(moedas, xp), d = prog.d, ds = prog.proximoDesejo(), pend = prog.pendencias();
    folha(`<div class="centro">${o.est ? `<div class="estG">${[1, 2, 3].map(q => `<svg class="${q <= o.est ? 'on' : ''}" style="animation-delay:${q * .18}s"><use href="#i-estrela"/></svg>`).join('')}</div>` : ''}<h2>${o.tit}</h2>${o.linha ? `<p class="sub" style="margin-top:4px">${o.linha}</p>` : ''}</div><div class="num">${o.num.map(x => `<div><b>${x[0]}</b>${x[1]}</div>`).join('')}</div>${o.extra || ''}
    <div class="linha" style="border:0;padding-bottom:0"><span class="preco" style="font-size:27px">${ic('moeda', 'moeda')}<b id="ct" >+0</b></span><span class="sub" style="flex:none">${d.moedas} no bolso</span></div>
    ${this.novos?.length ? `<h3>${plural(this.novos.length, 'figurinha nova', 'figurinhas novas')}</h3><div class="grade q4">${this.novos.slice(-4).map(i => `<div class="sel"><img alt="" src="${foto(i)}">${rot(i)}</div>`).join('')}</div>` : ''}
    <div class="meta xp"><div><span>${subiu ? `Subiu para o nível ${d.nivel}! +${subiu * 50} moedas e ${plural(subiu, 'dica', 'dicas')}` : 'Nível ' + niv}</span><span style="flex:none">+${xp} XP</span></div><i class="barra"><i style="width:${d.xpNivel / xpDo(d.nivel) * 100}%"></i></i></div>
    ${ds ? `<div class="meta"><div><span>${{ m: 'Mapa ', e: 'Efeito ', f: 'Moldura ' }[ds.id[0]]}${ds.nome}</span><span>${d.moedas >= ds.preco ? 'já dá para comprar!' : 'faltam ' + (ds.preco - d.moedas)}</span></div><i class="barra"><i style="width:${Math.min(100, d.moedas / ds.preco * 100)}%"></i></i></div>` : ''}
    <div class="pilha"><button class="bt ${o.dep[0][1]}" data-b="0">${o.dep[0][0]}</button>${pend.missoes ? `<button class="bt verde" id="ms">Pegar ${plural(pend.missoes, 'prêmio de missão', 'prêmios de missão')}</button>` : ''}<div class="${o.dep[1] ? 'duo' : ''}">${o.dep[1] ? `<button class="bt" data-b="1">${o.dep[1][0]}</button>` : ''}<button class="bt" id="mn">Menu</button></div></div>`,
      c => { c.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { som('toque'); o.dep[b.dataset.b][2](); }); $('mn').onclick = () => { som('toque'); menu(); }; if ($('ms')) $('ms').onclick = () => { menu(); missoes(); }; const t0 = performance.now(), el = $('ct'); let u = 0; (function f() { if (!el.isConnected) return; const k = Math.min(1, (performance.now() - t0 - 350) / 700), v = Math.round(moedas * Math.max(0, k)); el.textContent = '+' + v; if (v - u > moedas / 7) { u = v; som('moeda'); } if (k < 1) requestAnimationFrame(f); else if (subiu) som('nivel'); })(); }, { fecha: null, classe: 'fim' });
  }
}
const espera = ms => new Promise(r => setTimeout(r, ms));
function conta(t) { const c = $('conta'); c.hidden = t === ''; c.innerHTML = t === '' ? '' : `<b>${t}</b>`; }
function marca(x, y) { const m = document.createElement('div'); m.className = 'marca'; m.innerHTML = ic('x'); m.style.cssText = `left:${x}px;top:${y}px`; document.body.append(m); setTimeout(() => m.remove(), 560); }
function texto(j, x, y, t) { const m = document.createElement('div'); m.className = 'pontos'; m.textContent = t; m.style.cssText = `left:${limita(x, 50, innerWidth - 50)}px;top:${y}px`; document.body.append(m); setTimeout(() => m.remove(), 950); }
const jogador = missao => ({ v: new Visao(), missao, janela: [], fila: [], n: 0, combo: 0, maior: 0, ult: -99, pontos: 0, erros: [], gelo: 0 });
function encerra() { P = null; falas?.limpa(); abafar(false); conta(''); motor?.limpaItens(); }

// Liga a vida do mapa. No Caos chega mais gente, tudo acelera e os objetos saem andando.
function anima(ritmo, online = false) { musica(motor.atual, ritmo === 3 ? 1.12 : 1); const caos = ritmo === 3; motor.vida.monta([0, 6, 16, 45][ritmo], ritmo); if (caos && !online) motor.vida.solta(motor.itens); }
async function comeca(op) {
  acorda(); if (!await garante(op.mapa)) return; pedido++; encerra(); fecha(); P = new Partida(op); P.op = op; P.novos = []; motor.mapa(op.mapa); motor.usaEfeito(prog.d.efeito);
  if (op.modo === 'semfim') { P.resta = 60; P.onda = 0; const j = jogador([]); P.jog = [j]; P.montaTela(); P.leva(); }
  else { const s = op.modo === 'dia' ? numDia(hoje()) * 104729 : (Math.random() * 1e9) | 0; motor.poeItens(motor.sorteia(op.modo === 'dia' ? 12 : NIVEIS[op.nivel].n, s, op.nivel)); P.jog = [jogador(motor.itens.slice())]; if (op.nivel === 3) P.resta = CAOS_TEMPO; P.montaTela(); }
  anima(op.modo === 'semfim' ? 1 : op.nivel); P.camera(P.jog[0]); P.larga();
}

/* ================= Convite por link ================= */
const SEM_REDE = '<p>Não consegui falar com o servidor. Confira a internet e tente de novo.</p><p class="sub" style="margin-top:8px">Os modos solo funcionam normalmente.</p>', CONVIDA = '<button class="bt" data-convida>Convidar pelo link</button>';
async function convida(tipo, cod) { // com sala aberta o link já cai dentro dela; sem sala, abre o jogo
  const url = location.origin + location.pathname + (cod ? '?' + tipo + '=' + cod : ''), text = cod ? (tipo === 'duelo' ? 'Te desafio no Cadê? Entra aí:' : 'Entra na minha sala do Cadê?:') : 'Bora jogar Cadê?';
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: 'Cadê? Caça-objetos', text, url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); aviso('Link copiado! Mande para quem vai jogar'); } catch { prompt('Copie o link:', url); }
}
$('cartao').addEventListener('click', e => { if (!e.target.closest('[data-convida]')) return; som('toque'); if (gal && !gal.jogo) convida('galera', gal.cod); else if (duelo?.dono && !duelo.rival) convida('duelo', duelo.codigo); else convida(); });
async function convidado() { // quem chegou por um link de convite vai direto para a sala
  const q = new URLSearchParams(location.search), g = q.get('galera'), d = q.get('duelo'), cod = g || d; if (!cod) return; history.replaceState(null, '', location.pathname); if (!/^[a-z0-9]{4,8}$/.test(cod)) return;
  const vai = async () => { folha('<div class="centro"><h2>Entrando na sala</h2><div class="gira"></div></div>', null, { fecha: null }); if (!await rede.pronta()) { folha(cab('Convite') + SEM_REDE); return; } padrao(); g ? abreG(cod, false) : abre(cod, false); };
  prog.d.nome ? vai() : perfil(vai);
}

/* ================= Duelo ================= */
// Divide 2n objetos em duas missões equilibradas: ordena pela facilidade e reparte A B B A.
function reparte(n, nivel = 1) { const L = motor.sorteia(n * 2, (Math.random() * 1e9) | 0, nivel); if (L.length % 2) L.pop(); const o = L.map((x, i) => i).sort((a, b) => L[b].vis - L[a].vis), A = [], B = []; o.forEach((i, k) => ([0, 3].includes(k % 4) ? A : B).push(i)); while (A.length > B.length) A.pop(); while (B.length > A.length) B.pop(); return { L, A, B }; }
let dN = 8, dMapa = null, dCaos = false; const seusMapas = () => IDS.filter(i => prog.tem('m:' + i));
const padrao = () => { if (!prog.tem('m:' + dMapa)) dMapa = prog.tem('m:' + IDS[mapaI]) ? IDS[mapaI] : 'vila'; };
function telaDuelo() { padrao(); prog.d.nome ? lobby() : perfil(lobby); }
function telaSala() { // regras escolhidas por quem quer montar a própria sala
  padrao(); const ab = (n, l, v) => `<div class="abas ${l.length > 4 ? 'muitas' : ''}">${l.map(([k, t]) => `<button data-${n}="${k}" class="${String(k) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  folha(cab('Sua sala') + `<h3 style="margin-top:0">Mapa</h3>${ab('dm', seusMapas().map(i => [i, { vila: 'Vila', praia: 'Praia', fazenda: 'Fazenda', casarao: 'Casarão', castelo: 'Castelo', assombrado: 'Cemitério', marte: 'Marte' }[i]]), dMapa)}<h3>Objetos para cada um</h3>${ab('dn', [5, 8, 12].map(n => [n, n]), dN)}<h3>Ritmo</h3>${ab('dc', [[0, 'Normal'], [1, 'Caos']], +dCaos)}<div class="pilha"><button class="bt coral" id="cr">Criar e esperar</button></div>`, c => { c.querySelectorAll('.abas button').forEach(b => b.onclick = () => { som('toque'); const q = b.dataset; if (q.dm) dMapa = q.dm; if (q.dn) dN = +q.dn; if (q.dc) dCaos = q.dc === '1'; telaSala(); }); $('cr').onclick = () => { som('toque'); abre(novoCodigo(), true); }; }, { fecha: lobby });
}
const novoCodigo = () => Math.random().toString(36).slice(2, 7).padEnd(5, '0');
// Jogar agora: entra em quem já está esperando; se não há ninguém, espera numa sala rápida.
let falhas = new Set(); function jogarAgora() { padrao(); const a = rede.abertas().find(a => !falhas.has(a.c)); if (a) abre(a.c, false, true); else abre(novoCodigo(), true, true); }
const EU = () => ({ nome: prog.d.nome || 'Jogador', avatar: prog.d.avatar, moldura: prog.d.moldura, trofeus: prog.d.trofeus });
function lobby() {
  rede.aoLobby = null; if (rede.estado === 'ligando') { folha(cab('Duelo online') + '<div class="gira"></div><p class="centro sub">Conectando…</p>', null, { fecha: sai }); const t = setInterval(() => { if (!$('cartao').querySelector('.gira')) return clearInterval(t); if (rede.estado !== 'ligando') { clearInterval(t); lobby(); } }, 400); return; }
  if (rede.estado === 'fora') { folha(cab('Duelo online') + SEM_REDE); return; }
  falhas = new Set(); folha(cab('1 contra 1') + `<p class="sub" style="margin-bottom:12px">Cada um no seu celular, cada um com a sua missão, no mesmo mapa. Quem achar tudo primeiro ganha.</p><button class="bt coral grande" id="ja">Jogar agora</button><div id="sl"></div><div class="pilha"><button class="bt" id="cr">Montar sala com minhas regras</button>${CONVIDA}</div>`, () => { $('ja').onclick = () => { som('toque'); jogarAgora(); }; $('cr').onclick = () => { som('toque'); rede.aoLobby = null; telaSala(); }; }, { fecha: sai });
  const pinta = () => { const el = $('sl'); if (!el) { rede.aoLobby = null; return; } const l = rede.abertas(); el.innerHTML = l.length ? '<h3>Esperando rival</h3>' + l.map((a, i) => `<div class="linha">${avatar(a.avatar, a.moldura)}<span>${esc(String(a.nome || 'Rival').slice(0, 14))}<small>${esc(MAPAS[a.m]?.nome || '')}, ${a.n | 0} objetos${a.k ? ', Caos' : ''}</small></span><button class="bt peq amarelo" data-s="${i}">Enfrentar</button></div>`).join('') : ''; el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { som('toque'); abre(l[b.dataset.s].c, false); }); };
  rede.aoLobby = pinta; pinta();
  function sai() { rede.aoLobby = null; fecha(); }
}
function abre(cod, dono, auto = false) {
  rede.aoLobby = null; duelo?.sai(); const meu = duelo = new Duelo(rede, cod, dono, EU(), {
    mapa: dMapa, n: auto ? 8 : dN, caos: !auto && dCaos, auto,
    chegou(r) { som('vai'); vibra(40); folha(`<div class="vs"><div>${avatar(prog.d.avatar, prog.d.moldura)}${esc(prog.d.nome)}</div><em>vs</em><div>${avatar(r.avatar, r.moldura)}${esc(r.nome)}</div></div><p class="centro sub">Sorteando os objetos…</p>`, null, { fecha: null, opaca: true }); if (dono) setTimeout(() => duelo === meu && novoOnline(), 1300); },
    preparar(j) { prepara(j, 'b'); }, valendo() { if (!P || P.modo !== 'online') return; fecha(); prog.d.pendente = true; prog.salva(); P.larga(); },
    placar(p) { if (P?.modo === 'online' && !P.acabou) P.recebe(p); },
    fim(g) { fimOnline(g, false); }, querRevanche() { if (this.quero) novoOnline(); else { this.outro = true; aviso(meu.rival.nome + ' quer revanche!'); } },
    caiu(m) { if (duelo !== meu) return; if (auto && (m === 'cheia' || m === 'sumiu') && falhas.size < 5) { falhas.add(cod); meu.sai(); duelo = null; return jogarAgora(); } if (m === 'saiu' && P?.modo === 'online' && !P.acabou && prog.d.pendente) { fimOnline(true, true); meu.sai(); duelo = null; return; } const na = P?.modo === 'online' && P.acabou; meu.sai(); duelo = null; if (na) { aviso('A outra pessoa saiu'); const b = $('rv'); if (b) b.disabled = true; return; } if (P?.modo === 'online') { prog.d.pendente = false; prog.salva(); } menu(); aviso({ cheia: 'Essa sala já está cheia', sumiu: 'Essa sala fechou', saiu: 'A outra pessoa saiu', conexao: 'A conexão caiu' }[m] || 'O duelo foi encerrado'); },
  });
  folha(`<div class="centro"><h2>${dono ? 'Esperando rival' : 'Entrando na sala'}</h2><div class="gira"></div><p class="sub">${dono ? (auto ? 'Assim que alguém tocar em Jogar agora, a partida começa sozinha.' : 'Sua sala já aparece para quem abrir o 1 contra 1.') : 'Só um instante.'}</p></div><div class="pilha">${dono ? CONVIDA : ''}<button class="bt" id="cx">Cancelar</button></div>`, () => $('cx').onclick = canc, { fecha: null });
  function canc() { som('toque'); meu.sai(); if (duelo === meu) duelo = null; lobby(); }
  // Dois tocaram em Jogar agora juntos e cada um abriu uma sala? Quem tem o código maior vai para a do outro.
  if (dono && auto) rede.aoLobby = () => { if (duelo !== meu || meu.rival) { rede.aoLobby = null; return; } const o = rede.abertas().filter(a => !falhas.has(a.c) && (!a.auto || a.c < cod))[0]; if (o) { rede.aoLobby = null; meu.sai(); duelo = null; abre(o.c, false, true); } }, setTimeout(() => rede.aoLobby?.(), 1600);
  meu.entra().catch(e => { if (duelo !== meu) return; meu.sai(); duelo = null; menu(); aviso('Não consegui abrir a sala. Tente de novo'); });
}
async function novoOnline() { const du = duelo; du.ev.quero = du.ev.outro = false; if (!await garante(du.ev.mapa) || duelo !== du) return; motor.mapa(duelo.ev.mapa); const { L, A, B } = reparte(duelo.ev.n, duelo.ev.caos ? 3 : 1), num = Object.fromEntries(ITENS.map((x, i) => [x[0], i])), j = { id: Math.random().toString(36).slice(2, 8), m: duelo.ev.mapa, k: +duelo.ev.caos, L: L.map(o => [num[o.id], o.x, o.y, o.z, o.rot]), a: A, b: B }; duelo.novoJogo(j); prepara(j, 'a'); }
async function prepara(j, lado) {
  const du = duelo; if (!MAPAS[j.m] || !Array.isArray(j.L) || !await garante(j.m) || duelo !== du) return; pedido++; encerra(); acorda(); P = new Partida({ modo: 'online', mapa: j.m, nivel: j.k ? 3 : 1, rival: duelo.rival }); P.novos = []; P.meus = []; P.ordens = {}; P.vindo = {}; motor.mapa(j.m); motor.usaEfeito(prog.d.efeito); motor.poeItens(j.L.filter(o => ITENS[o[0]]).map(o => ({ id: ITENS[o[0]][0], x: +o[1], y: +o[2], z: +o[3], rot: +o[4] }))); P.jog = [jogador(j[lado].map(i => motor.itens[i]).filter(Boolean))]; P.montaTela(); anima(j.k ? 3 : 2, true); P.camera(P.jog[0]);
  setTimeout(() => duelo?.estouPronto(), 250);
}
function placarDuelo(g) { const d = prog.d; if (!d.pendente) return 0; d.pendente = false; const v = g ? 30 : -Math.min(15, d.trofeus); d.trofeus += v; d.duelos++; if (g) d.vitorias++; prog.evento('duelo'); prog.evento('partida'); prog.salva(); duelo?.sai && !P?.acabou && !g && (duelo.sai(), duelo = null); return v; }
function fimOnline(g, fugiu) {
  if (!P || P.modo !== 'online' || P.acabou) return; P.acabou = true; P.corre = false; const p = P, la = liga(prog.d.trofeus)[1], v = placarDuelo(g), lb = liga(prog.d.trofeus)[1], j = p.jog[0]; if (duelo) duelo.eu = EU(); som(g ? 'vitoria' : 'derrota'); vibra(g ? [40, 40, 90] : 60); if (g) motor.confete([0, 2, 0], 40); if (!$('folha').hidden) fecha();
  setTimeout(() => { if (P !== p) return; p.premia(g ? 40 : 12, g ? 60 : 25, { tit: g ? 'Você venceu!' : 'Não foi dessa vez', linha: fugiu ? 'A outra pessoa saiu da partida' : la !== lb && g ? 'Você subiu para a liga ' + lb + '!' : esc(p.rival.nome) + (g ? ' ficou para trás' : ' achou tudo primeiro'), num: [[(v >= 0 ? '+' : '−') + Math.abs(v), 'troféus'], [prog.d.trofeus, 'total'], [j.n + '/' + j.missao.length, 'achados']], dep: duelo ? [['<span id="rv0">Revanche</span>', 'coral', () => { const ev = duelo?.ev; if (!ev) return aviso('A outra pessoa saiu'); const b = $('rv0').parentElement; b.disabled = true; $('rv0').textContent = 'Esperando a outra pessoa…'; if (duelo.dono) { if (ev.outro) novoOnline(); else { ev.quero = true; } } else duelo.revanche(); }]] : [['Procurar outro duelo', 'coral', () => { menu(); lobby(); }]] }); const b = $('rv0')?.parentElement; if (b) b.id = 'rv'; $('mn').onclick = () => { duelo?.sai(); duelo = null; menu(); }; }, 900);
}

/* ================= Galera: todo mundo atrás do mesmo objeto ================= */
let gal = null, gMapa = null;
const restaG = () => gal?.fimEm ? gal.fimEm - performance.now() : 180000, alvoG = () => gal?.est && P?.modo === 'galera' ? motor.itens[gal.est.k % motor.itens.length] : null;
function saiG() { const g = gal; gal = null; g?.sai(); }
function lobbyG() {
  rede.aoLobby = null; if (rede.estado !== 'ok') { folha(cab('Galera') + (rede.estado === 'ligando' ? '<div class="gira"></div><p class="centro sub">Conectando…</p>' : SEM_REDE)); if (rede.estado === 'ligando') { const t = setInterval(() => { if (!$('cartao').querySelector('.gira') || $('folha').hidden) return clearInterval(t); if (rede.estado !== 'ligando') { clearInterval(t); lobbyG(); } }, 400); } return; }
  const sai = () => { rede.aoLobby = null; fecha(); };
  folha(cab('Galera') + `<p style="margin-bottom:12px">Até ${MAX} pessoas, 3 minutos. O mesmo objeto aparece para todo mundo: quem achar primeiro ganha 1 ponto e já vem o próximo.</p><button class="bt amarelo grande" id="ja">Entrar no jogo</button><div id="sl"></div><div class="pilha"><button class="bt" id="cr">Abrir uma sala nova</button>${CONVIDA}</div>`, () => { $('ja').onclick = () => { som('toque'); const a = rede.abertas(1).sort((a, b) => b.q - a.q)[0]; a ? abreG(a.c, false) : abreG(novoCodigo(), true, true); }; $('cr').onclick = () => { som('toque'); abreG(novoCodigo(), true); }; }, { fecha: sai });
  const lista = () => { const el = $('sl'); if (!el) { rede.aoLobby = null; return; } const l = rede.abertas(1); el.innerHTML = l.length ? '<h3>Salas esperando</h3>' + l.map((a, i) => `<div class="linha">${avatar(a.avatar, a.moldura)}<span>Sala de ${esc(String(a.nome || 'alguém').slice(0, 14))}<small>${esc(MAPAS[a.m]?.nome || '')}, ${a.q | 0} de ${MAX}</small></span><button class="bt peq amarelo" data-s="${i}">Entrar</button></div>`).join('') : ''; el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { som('toque'); abreG(l[b.dataset.s].c, false); }); };
  rede.aoLobby = lista; lista();
}
function abreG(cod, dono, auto = false) {
  rede.aoLobby = null; saiG(); if (!prog.tem('m:' + gMapa)) gMapa = prog.tem('m:' + IDS[mapaI]) ? IDS[mapaI] : 'vila';
  const g = gal = new Galera(rede, cod, dono, { nome: prog.d.nome || 'Jogador', avatar: prog.d.avatar, moldura: prog.d.moldura }, {
    mapa: gMapa, resta: restaG,
    turma(G) { if (gal !== g) return; if (P?.modo === 'galera') pintaG(); else if (!g.jogo) salaG(G); },
    preparar(j) { preparaG(j, g); }, estado(e, antes) { if (gal === g) estadoG(e, antes); },
    caiu(m) { if (gal !== g) return; if (m === 'apito') { if (P) menu(); g.volta(); aviso('Quem abriu a partida saiu. Dá para começar outra'); return; } if (auto && (m === 'cheia' || m === 'sumiu')) { saiG(); return abreG(novoCodigo(), true); } saiG(); menu(); aviso({ cheia: 'Essa sala já está cheia', sumiu: 'Essa sala fechou', conexao: 'A conexão caiu' }[m] || 'A partida foi encerrada'); },
  });
  folha(`<div class="centro"><h2>${dono ? 'Abrindo a sala' : 'Entrando na sala'}</h2><div class="gira"></div></div><div class="pilha"><button class="bt" id="cx">Cancelar</button></div>`, () => $('cx').onclick = () => { som('toque'); saiG(); lobbyG(); }, { fecha: null });
  // Dois tocaram em Entrar juntos e cada um abriu uma sala vazia? Quem tem o código maior vai para a do outro.
  if (dono && auto) rede.aoLobby = () => { if (gal !== g || g.jogo || !g.r || g.gente().length > 1) { rede.aoLobby = null; return; } const o = rede.abertas(1).filter(a => a.c !== cod && (a.q > 1 || a.c < cod))[0]; if (o) { rede.aoLobby = null; abreG(o.c, false, true); } }, setTimeout(() => gal === g && rede.aoLobby?.(), 1600);
  g.entra().catch(e => { if (gal !== g) return; saiG(); menu(); aviso('Não consegui abrir a sala. Tente de novo'); });
}
function salaG(G) { // sala de espera: a lista cresce sozinha conforme a turma chega
  if (P || !gal) return; const mando = G[0]?.id === gal.id, m = mando ? gal.mapa : String(G[0]?.x.m || 'vila'), k = JSON.stringify([G.map(p => [p.id, p.nome, p.avatar, p.moldura]), mando, m]); if (gal.vista === k && $('cartao').querySelector('.turma') && !$('folha').hidden) return; if (gal.vista && G.length > (gal.eram || 0)) som('novo'); gal.vista = k; gal.eram = G.length;
  const nomes = { vila: 'Vila', praia: 'Praia', fazenda: 'Fazenda', casarao: 'Casarão', castelo: 'Castelo', assombrado: 'Cemitério', marte: 'Marte' }, y = $('cartao').scrollTop;
  folha(cab(mando ? 'Sua sala' : 'Sala de ' + esc(G[0]?.nome || '')) + `<div class="turma">${Array.from({ length: MAX }, (_, i) => G[i] ? `<div class="${G[i].id === gal.id ? 'eu' : ''}">${avatar(G[i].avatar, G[i].moldura)}${esc(G[i].nome)}</div>` : '<div class="vaga"><span class="av"></span></div>').join('')}</div>${mando ? `<h3>Mapa</h3><div class="abas muitas">${seusMapas().map(i => `<button data-g="${i}" class="${i === m ? 'on' : ''}">${nomes[i]}</button>`).join('')}</div>` : `<p class="centro" style="margin-top:12px">Vai ser em ${esc(MAPAS[m]?.nome || 'algum lugar')}. ${esc(G[0]?.nome || '')} começa a partida.</p>`}<div class="pilha">${mando ? `<button class="bt amarelo grande" id="go" ${G.length < 2 ? 'disabled' : ''}>${G.length < 2 ? 'Esperando gente' : 'Começar com ' + G.length}</button>` : ''}${CONVIDA}</div>`, c => {
    c.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { som('toque'); gMapa = b.dataset.g; gal.escolhe(gMapa); });
    if ($('go')) $('go').onclick = async () => { const g = gal, b = $('go'); som('toque'); b.disabled = true; b.textContent = 'Sorteando…'; if (!await garante(m) || gal !== g || g.jogo) { b.disabled = false; return; } await espera(30); motor.mapa(m); const num = Object.fromEntries(ITENS.map((x, i) => [x[0], i])); g.comeca(m, motor.sorteia(40, (Math.random() * 1e9) | 0, 1).map(o => [num[o.id], o.x, o.y, o.z, o.rot])); };
  }, { fecha: () => { saiG(); lobbyG(); } }); $('cartao').scrollTop = y;
}
async function preparaG(j, g) {
  rede.aoLobby = null; if (!MAPAS[j.m] || !await garante(j.m) || gal !== g || g.jogo !== j) return; pedido++; encerra(); fecha(); acorda(); g.fimEm = 0; P = new Partida({ modo: 'galera', mapa: j.m, nivel: 1 }); P.novos = []; P.resta = 180; motor.mapa(j.m); motor.usaEfeito(prog.d.efeito);
  motor.poeItens(j.L.filter(o => Array.isArray(o) && ITENS[o[0]]).slice(0, 60).map(o => ({ id: ITENS[o[0]][0], x: +o[1], y: +o[2], z: +o[3], rot: +o[4] }))); P.jog = [jogador(motor.itens.slice())]; P.montaTela(); anima(1); P.camera(P.jog[0]); P.jog[0].band.innerHTML = '<p>Esperando a turma carregar o mapa…</p>'; pintaG(); arruma(); g.estouPronto();
}
function estadoG(e, antes) {
  if (P?.modo !== 'galera') return; const g = gal, j = P.jog[0], n = motor.itens.length;
  if (!antes) { const p = P; mostraAlvoG(true); p.larga().then(() => { if (P === p && !g.fimEm) { g.fimEm = performance.now() + 180000; g.desde = performance.now(); mostraAlvoG(); } }); return; }
  if (e.ch !== g.id) { const f = performance.now() + e.r; if (!g.fimEm || Math.abs(f - g.fimEm) > 700) g.fimEm = f; } // acerta o relógio pelo de quem apita
  if (e.k !== antes.k) {
    const it = motor.itens[antes.k % n], w = String(e.w || ''), nome = g.nomes[w]?.nome; g.toquei = -1;
    if (it) { motor.comemora(it, prog.d.efeito); motor.vida.espanta(it.x, it.z, []); }
    if (w === g.id) { j.n++; j.combo++; j.maior = Math.max(j.maior, j.combo); som('achou', j.combo); vibra(30); if (it && prog.achou(it.id)) P.novos.push(it.id); texto(j, innerWidth / 2, innerHeight * .42, 'Ponto seu!'); } else { j.combo = 0; som(w ? 'novo' : 'toque'); }
    P.recado = w === g.id ? 'Você achou: ' + NOME[it?.id] : nome ? nome + ' achou: ' + NOME[it?.id] : 'Ninguém achou: ' + NOME[it?.id];
    if (e.k % n === 0) setTimeout(() => { if (P?.modo === 'galera') { motor.poeItens(motor.itens.map(({ id, x, y, z, rot }) => ({ id, x, y, z, rot }))); P.jog[0].missao = motor.itens.slice(); } }, 800); // acabaram os objetos: a fila recomeça
    mostraAlvoG();
  }
  pintaG(); if (e.f) fimG();
}
function mostraAlvoG(escondido) { const j = P.jog[0], it = alvoG(); if (!it) return; j.band.innerHTML = escondido ? '<p>Prepare o olho…</p>' : `<img alt="" src="${foto(it.id)}"><span><b>${NOME[it.id]}</b><small>${esc(P.recado || 'Quem achar primeiro ganha o ponto')}</small></span>`; if (!escondido) { j.band.classList.remove('troca'); j.band.offsetWidth; j.band.classList.add('troca'); } }
function tocouG(j, it, x, y) { const g = gal, k = g.est.k; if (g.toquei === k || g.est.f) return; g.toquei = k; texto(j, x, y, 'Achei!'); vibra(20); g.achei(k, performance.now() - g.desde); setTimeout(() => { if (gal === g && g.est?.k === k) g.toquei = -1; }, 3000); }
function pintaG() { const el = P?.jog[0]?.el?.querySelector('.placarG'); if (!el || !gal) return; const l = gal.placar(), i = l.findIndex(p => p.eu), h = l.map((p, q) => `<div class="${p.eu ? 'eu' : ''} ${p.foi ? 'foi' : ''} ${q > 2 && !p.eu ? 'resto' : ''}">${avatar(p.avatar, p.moldura)}<span>${esc(p.nome)}</span><b>${p.pts}</b></div>`).join(''); if (el._h !== h) { el._h = h; el.innerHTML = h; } }
function fimG() {
  const p = P, g = gal; if (!p || p.acabou) return; p.acabou = true; p.corre = false; conta(''); if (!$('folha').hidden) fecha(); const l = g.placar(), i = l.findIndex(q => q.eu), eu = l[i] || { pts: 0 }, lugar = 1 + l.filter(q => q.pts > eu.pts).length, empate = l.filter(q => q.pts === eu.pts).length > 1, ganhou = lugar === 1 && eu.pts > 0;
  prog.evento('partida'); if (ganhou) prog.d.galera = (prog.d.galera | 0) + 1; som(ganhou ? 'vitoria' : 'derrota'); vibra(ganhou ? [40, 40, 90] : 60); if (ganhou) motor.confete([0, 2, 0], 40); p.jog[0].v.vai([0, 0, 0], p.jog[0].v.min);
  setTimeout(() => { if (P !== p) return; p.premia(10 + eu.pts * 4 + (ganhou ? 30 : lugar === 2 ? 15 : lugar === 3 ? 8 : 0), 15 + eu.pts * 6 + (ganhou ? 25 : 0), { tit: ganhou ? empate ? 'Empate no topo!' : 'Você venceu!' : 'Ficou em ' + lugar + 'º', num: [[eu.pts, 'pontos'], [lugar + 'º', 'lugar'], [l.length, 'pessoas']], extra: `<div class="final">${l.map(q => `<div class="linha ${q.eu ? 'eu' : ''}"><b class="pos">${1 + l.filter(z => z.pts > q.pts).length}</b>${avatar(q.avatar, q.moldura)}<span>${esc(q.nome)}</span><b class="val">${q.pts}</b></div>`).join('')}</div>`, dep: [['Voltar para a sala', 'amarelo', () => { encerra(); $('jogo').hidden = true; $('jogo').innerHTML = ''; $('menu').hidden = false; mostraMapa(mapaI); if (gal) { gal.vista = null; if (gal.jogo?.id === g.est?.id || gal.est?.f) gal.volta(); else salaG(gal.gente()); } else menu(); }]] }); const s = $('mn'), f = s?.onclick; if (s) s.onclick = () => { saiG(); f(); }; if ($('ms')) $('ms').onclick = () => { saiG(); menu(); missoes(); }; }, 1200);
}

/* ================= Toque: arrastar, pinça, toque e roda do mouse ================= */
const dedos = new Map(); const T = $('toque');
for (const q of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(q, acorda, true); // qualquer toque libera o som, inclusive nos botões do menu (o iPhone só aceita no soltar)
T.addEventListener('pointerdown', e => { if (e.isPrimary) dedos.clear(); /* primeiro dedo na tela: apaga dedo fantasma que o iPhone não avisou que saiu */ acorda(); if (!motor) return; cutuca(e.clientX, e.clientY); const j = P?.jog[0] || null, v = j ? j.v : motor.visoes[0]; v.passeia = false; v.vu = v.vv = 0; try { T.setPointerCapture(e.pointerId); } catch {} const irmao = [...dedos.values()].filter(d => d.v === v); irmao.forEach(d => d.anda = true); dedos.set(e.pointerId, { v, j, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), anda: irmao.length > 0, bt: e.button }); });
T.addEventListener('pointermove', e => {
  if (!P) cutuca(e.clientX, e.clientY);
  const d = dedos.get(e.pointerId); if (!d) return; const x = e.clientX, y = e.clientY, par = [...dedos.values()].find(o => o !== d && o.v === d.v); if (!d.anda && Math.hypot(x - d.x0, y - d.y0) > 9) { d.anda = true; d.x = x; d.y = y; }
  // No Caos, arrastar o dedo já assusta quem está embaixo dele.
  if (d.anda && P?.corre && P.caos() && performance.now() - (d.ts || 0) > 160) { d.ts = performance.now(); motor.vida.corram(...d.v.chao(x, y), 1.8); }
  if (par) { const a = Math.hypot(d.x - par.x, d.y - par.y), b = Math.hypot(x - par.x, y - par.y), mx = (x + par.x) / 2, my = (y + par.y) / 2; d.v.arrasta((x - d.x) / 2, (y - d.y) / 2); if (a > 12 && b > 12) d.v.aproxima(b / a, mx, my); d.x = x; d.y = y; d.vx = d.vy = 0; }
  else if (d.anda) { const n = performance.now(), dt = Math.max(4, n - (d.tm || n - 16)); d.tm = n; d.v.arrasta(x - d.x, y - d.y); d.vx = .7 * (d.vx || 0) + .3 * (x - d.x) / dt * 1000; d.vy = .7 * (d.vy || 0) + .3 * (y - d.y) / dt * 1000; d.x = x; d.y = y; }
});
const solta = (e, vale) => { const d = dedos.get(e.pointerId); if (!d) return; dedos.delete(e.pointerId); if (!vale) return; if (!d.anda && d.bt === 0) { if (d.j && P?.jog.includes(d.j)) P.toque(d.j, d.x0, d.y0); } else if (![...dedos.values()].some(o => o.v === d.v) && performance.now() - (d.tm || 0) < 60) { d.v.vu = d.vx || 0; d.v.vv = d.vy || 0; } };
T.addEventListener('pointerup', e => solta(e, true)); T.addEventListener('pointercancel', e => solta(e, false));
T.addEventListener('lostpointercapture', e => solta(e, false)); for (const n of ['touchend', 'touchcancel']) T.addEventListener(n, e => { if (!e.touches?.length) setTimeout(() => dedos.clear(), 0); }); addEventListener('blur', () => dedos.clear());
T.addEventListener('wheel', e => { e.preventDefault(); if (!motor) return; const v = motor.visoes[0]; v.passeia = false; v.aproxima(Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0016)), e.clientX, e.clientY); }, { passive: false });
// O Safari do iPhone ignora o "não dar zoom" da página: aqui o gesto dele é barrado na mão, e só o zoom do jogo funciona.
const barra = e => { if (e.cancelable) e.preventDefault(); };
for (const n of ['touchstart', 'touchmove']) T.addEventListener(n, barra, { passive: false });
document.addEventListener('touchmove', e => { if (e.touches?.length > 1) barra(e); }, { passive: false });
for (const n of ['contextmenu', 'dblclick', 'gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(n, barra, { passive: false });

/* ================= Tamanho da tela e laço principal ================= */
// Barulho do mapa: calcula a distância até o centro da tela. No menu fica mudo.
function barulho(n, x, z) { if (P ? !P.corre || P.pausada : performance.now() - cutuco > 1200 || !['grito', 'queda', 'pulo'].includes(n)) return; const v = motor.visoes[0], [sx, sy] = v.tela([x, 0, z]), dx = (sx - innerWidth / 2) / innerWidth, dy = (sy - innerHeight / 2) / innerHeight, d = Math.hypot(dx, dy); somNoMapa(n, limita(1.15 - d * 1.5, 0, 1) * limita(v.zoom / 60, .35, 1), dx * 1.4); }
function arruma() {
  if (!motor) return; const w = innerWidth, h = innerHeight; if (motor.W !== w || motor.H !== h) motor.tamanho(w, h); const V = motor.visoes;
  if (P) { V[0].margem = (P.jog[0]?.band?.offsetHeight || 88) + 16; V[0].ajusta(0, 0, w, h); }
  else { const b = document.querySelector('.base').getBoundingClientRect(); V[0].margem = 0; V[0].ajusta(0, 0, w, b.width < w * .8 || !b.height ? h : b.top + 30); } // no menu em pé, o mapa fica centrado só na parte que aparece
  if (P?.jog[0]?.el) P.jog[0].el.style.cssText = 'inset:0';
}
addEventListener('resize', arruma); document.addEventListener('visibilitychange', () => { if (document.hidden && P && !P.aoVivo) P.pausa(); ult = 0; });
let ult = 0; function laco(t) {
  requestAnimationFrame(laco); const dt = ult ? Math.min(.1, (t - ult) / 1000) : .016; ult = t; if (document.hidden) return; const v = motor.visoes[0];
  if (v.passeia && !P) { const k = t / 9000; v.cu += (Math.sin(k) * 5 - v.cu) * dt * .6; v.cv += (Math.cos(k * .8) * 2.5 - v.cv) * dt * .6; v.prende(); }
  P?.quadro(dt); if (P?.pausada && !P.aoVivo) return; motor.quadro(Math.min(dt, .05)); if ($('folha').hidden && (!P || (P.corre && !P.pausada))) falas.passo(dt, areaFala()); else if (falas.l.length) falas.limpa();
  if (!P && !v.passeia && !dedos.size && performance.now() - cutuco > 5000) v.passeia = true; // largou a tela: a câmera volta a passear
}

(async () => {
  try { await Promise.all([carregaPacote('base', k => { $('cargaI').style.width = k * 90 + '%'; }), document.fonts?.load?.('30px Baloo').catch(() => {})]); $('cargaT').textContent = 'Colocando cada coisa no lugar…'; await espera(30); motor = new Motor($('tela')); motor.tamanho(innerWidth, innerHeight); motor.vida.ouve = barulho; falas = new Falas(motor, $('falas')); if (prog.d.pendente) { placarDuelo(false); } menu(); motor.quadro(.016); $('cargaI').style.width = '100%'; requestAnimationFrame(laco); $('carga').classList.add('some'); setTimeout(() => $('carga').remove(), 600); }
  catch (e) { console.error(e); $('cargaT').textContent = /webgl|context/i.test(e.message) ? 'Este navegador não conseguiu abrir gráficos 3D. Tente pelo Chrome ou Safari atualizado.' : 'Não carregou. Confira a internet e abra de novo.'; return; }
  convidado(); await rede.liga(); if (prog.d.achados) rede.grava(prog.d);
})();
if (/localhost|127\.0\.0\.1/.test(location.hostname)) window.T_ = { som: estadoSom, musica, prog, rede, motor: () => motor, P: () => P, comeca, menu, abre, lobby, loja, album, ranking, missoes, duelo: () => duelo, falas: () => falas, gal: () => gal, alvoG }; // só para testes locais
