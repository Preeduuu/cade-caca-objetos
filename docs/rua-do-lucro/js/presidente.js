/* PRESIDENTE.JS — eleição, mandato, cofre público e política do mandato. Vale para todos que jogam no mesmo mundo.
   Cada mandato dura 3 dias do jogo (48 minutos). Durante um mandato as pessoas se candidatam e votam para o próximo.
   Tudo fica nas linhas compartilhadas de Rede.W. Ninguém escreve na linha do outro, por isso dois toques ao mesmo tempo não se atropelam:
     cd:<mandato>:<pessoa> candidatura [nome, votos dos moradores]   vt:<mandato>:<pessoa> voto   do:<mandato>:<pessoa> doação ao cofre
     in:<mandato> interino [pessoa, nome]   gp:<mandato> gasto em obras   po:<mandato> política escolhida */
const POLITICAS = {
  comercio:['Comércio forte','Empresas da cidade lucram 5% a mais','predio'], turismo:['Viagem barata','Passagens 20% mais baratas','aviao'],
  emprego:['Mais emprego','Turnos pagam 10% a mais','maleta'], obras:['Mutirão','Obras públicas custam 15% menos','casa']};
const Presidente = { DUR:3*960*1000, BASE:15000,
  m() { return Math.floor(agoraMs()/this.DUR); }, falta() { return (this.DUR-agoraMs()%this.DUR)/1000; },
  linhas(p) { const o = []; for (const k in Rede.W) if (k.startsWith(p)) o.push([k.slice(p.length), Rede.W[k][1], Rede.W[k][0]]); return o; },
  candidatos(m) { const v = {}; for (const [, c] of this.linhas(`vt:${m}:`)) v[c] = (v[c]||0)+1; return this.linhas(`cd:${m}:`).filter(([,d]) => Array.isArray(d)).map(([uid,d,t]) => ({uid, n:Moderacao.limpa(d[0]).slice(0,16)||'Jogador', mor:lim(Math.floor(+d[1]||0),0,20), v:v[uid]||0, t})).map(c => ({...c, tot:c.mor+c.v*10})).sort((a,b) => b.tot-a.tot || a.t-b.t); },
  /* quem manda agora: o mais votado ou, se ninguém concorreu, o interino */
  atual(m = this.m()) { const c = this.candidatos(m)[0]; if (c) return {...c, eleito:1}; const i = Rede.W['in:'+m]?.[1]; return Array.isArray(i) ? {uid:String(i[0]), n:Moderacao.limpa(i[1]).slice(0,16)||'Jogador'} : null; },
  sou() { return this.atual()?.uid === Rede.uid; },
  politica() { const k = Rede.W['po:'+this.m()]?.[1]; return POLITICAS[k] && this.atual() ? k : null; }, tem(k) { return !!S && this.politica() === k; },
  /* cofre: verba do mandato, impostos da Cidade Nova e doações, menos o que já foi gasto */
  cofre() { const m = this.m(), d = this.linhas(`do:${m}:`).reduce((a,[,v]) => a+lim(+v||0,0,1e7),0); return Math.round(this.BASE+Nova.conta().imp+d-(+Rede.W['gp:'+m]?.[1]||0)); },
  gasta(v) { const k = 'gp:'+this.m(); Rede.por(k, Math.round((+Rede.W[k]?.[1]||0)+v)); },
  limpa() { const m = this.m(); for (const k in Rede.W) { const q = /^(cd|vt|do|in|gp|po):(\d+)/.exec(k); if (q && +q[2] < m) delete Rede.W[k]; } },
  t:0, quadro(dt) { if ((this.t += dt) < 5) return; this.t = 0; this.limpa(); const a = this.atual(), id = a ? this.m()+a.uid : null; if (this.ult === undefined) { this.ult = id; return; } if (id && id !== this.ult) { const eu = a.uid === Rede.uid; aviso(eu ? 'Você é o presidente! Abra a Prefeitura para construir' : `${a.n} é quem governa a cidade agora`, eu ? 'bom' : ''); if (eu) { Som.festa(4); if (a.eleito) soma('eleito'); } } this.ult = id;
    /* salário: pago uma vez por dia do jogo, só para quem está governando */ if (a?.uid === Rede.uid) { const d = Math.floor(agoraMs()/960000); if (S.st.diaPres !== d) { if (S.st.diaPres) { const v = 200+Nova.conta().sat*6; ganhar(v,{x:Jogo.p.x,y:2.2,z:Jogo.p.z}); aviso('Salário de presidente: '+grana(v),'bom'); } S.st.diaPres = d; } } },
  tela() { UI.mostra(() => { const a = this.atual(), m = this.m(), c = Nova.conta(), eu = a?.uid === Rede.uid, prox = this.candidatos(m+1), sou = prox.some(p => p.uid === Rede.uid), voto = Rede.W[`vt:${m+1}:${Rede.uid}`]?.[1], f = Math.ceil(this.falta()/60), pol = this.politica();
      UI.abrir('Presidência', `<div class="destaque"><b>${a ? (a.eleito ? 'Presidente: ' : 'Interino: ')+esc(a.n)+(eu ? ' (você)' : '') : 'A cidade está sem presidente'}</b><p>O mandato termina em ${f} min. Cofre público: ${grana(this.cofre())}.</p></div>
      ${eu ? btn('nvEdita','',ic('mapa')+' Construir a Cidade Nova','grande forte')+btn('nvIlha','',ic('planta')+' Obras públicas na ilha','grande') : a ? '' : btn('prInter','','Assumir como interino','grande forte')}${Interior.a?.viagem === 'nova' ? '' : btn('nvVisita','','Visitar a Cidade Nova (grátis)','grande')}
      <div class="fichaN"><span><b>${c.mor}</b>moradores</span><span><b>${c.sat}%</b>satisfação</span><span><b>${grana(c.imp)}</b>impostos</span></div>${c.pede ? `<p class="nota">Os moradores pedem: ${c.pede}.</p>` : ''}
      <h3>Política do mandato</h3><div class="lista">${Object.entries(POLITICAS).map(([k,[n,d,i]]) => `<div class="it"><div><b>${ic(i)} ${n}</b><small>${d}</small></div>${pol === k ? `<span class="tem">${ic('ok')}</span>` : eu && !pol ? btn('prPol',k,'Escolher') : ''}</div>`).join('')}</div>
      <h3>Próxima eleição</h3><p class="nota">Cada voto de jogador vale 10 e os moradores também votam.</p><div class="lista">${prox.map(p => `<div class="it"><div><b>${esc(p.n)}</b><small>${p.tot} pontos, ${p.v} ${p.v === 1 ? 'voto' : 'votos'} de jogadores</small></div>${voto === p.uid ? `<span class="tem">${ic('ok')}</span>` : btn('prVota',p.uid,'Votar')}</div>`).join('') || '<p class="nota">Ninguém se candidatou ainda.</p>'}</div>${sou ? '' : btn('prCand','',`Me candidatar: ${grana(300)}`,'grande',S.din < 300)}
      <h3>Ajudar o cofre</h3><div class="dupla">${[200,1000].map(v => btn('prDoa',v,'Doar '+grana(v),'',S.din < v)).join('')}</div>`); }); }
};
Object.assign(Acao, {
  pres() { Presidente.tela(); },
  prInter() { const m = Presidente.m(); if (Presidente.atual()) return Presidente.tela(); Rede.por('in:'+m, [Rede.uid, S.nome]); Presidente.ult = m+Rede.uid; Som.festa(3); aviso('Você governa até a próxima eleição','bom'); UI.refaz(); },
  prCand() { const m = Presidente.m()+1, k = `cd:${m}:${Rede.uid}`; if (Rede.W[k] || !pagar(300)) return; Rede.por(k, [S.nome, 4+Math.min(16, Math.floor(Math.log10(Math.max(1,patrimonio()))*2.4))]); Rede.por(`vt:${m}:${Rede.uid}`, Rede.uid); Som.festa(2); aviso('Candidatura registrada. Peça votos!','bom'); Rede.salvar(true); UI.refaz(); },
  prVota(uid) { Rede.por(`vt:${Presidente.m()+1}:${Rede.uid}`, uid); Som.clique(); vibra(20); UI.refaz(); },
  prPol(k) { if (!Presidente.sou() || Presidente.politica() || !POLITICAS[k]) return; Rede.por('po:'+Presidente.m(), k); Som.festa(2); aviso(POLITICAS[k][1],'bom'); UI.refaz(); },
  prDoa(v) { v = +v; if (!pagar(v)) return; const k = `do:${Presidente.m()}:${Rede.uid}`; Rede.por(k, (+Rede.W[k]?.[1]||0)+v); Som.caixa(); Vida.muda({feliz:1}); aviso('Obrigado! O dinheiro já está no cofre','bom'); Rede.salvar(true); UI.refaz(); },
  nvVisita() { if (Interior.a?.viagem === 'nova' || Interior.ocupado) return; UI.fechar(); Viagem.vai('nova','barco'); },
  nvEdita() { if (!Presidente.sou()) return Presidente.tela(); UI.fechar(); Interior.a?.viagem === 'nova' ? Editor.abre() : (Nova.edita = 1, Viagem.vai('nova','barco')); }
});
