/* ASSINA.JS — débito automático: mensalidades que o banco cobra sozinho. Sai primeiro da poupança e, se faltar, do dinheiro na mão.
   Um "mês" aqui são 2 dias da cidade jogando (32 minutos). Parado, ninguém cobra nada. */
const MES = DIA*2;
const PLANOS_A = {academia:{n:'Academia', d:'Treino, ioga e chuveiro liberados o tempo todo', pr:() => Math.round(servico('academia')*1.6)}, filmes:{n:'Maré Filmes', d:'Todos os filmes na sua TV, sem pagar cada sessão', pr:() => 18}};
const Assina = {
  l() { return Vida.v().ass ??= {}; }, tem(k) { return !!this.l()[k]; }, passe() { return this.tem('academia') || bufAtivo('passe'); },
  /* tira do banco (poupança) e completa com o que está na mão */
  debita(v) { const o = Vida.v(); if (o.poup+S.din < v) return false; const b = Math.min(o.poup, v); o.poup -= b; S.din -= v-b; return true; },
  liga(k) { const p = PLANOS_A[k], v = p.pr(); if (this.tem(k)) return; if (!this.debita(v)) { aviso('Faltam '+grana(v-S.din-Vida.v().poup), 'ruim'); return Som.erro(); } this.l()[k] = {f:MES, v}; Som.caixa(); aviso(`${p.n}: mensalidade de ${grana(v)} no débito automático`, 'bom'); soma('assinou'); UI.refaz(); },
  tira(k) { delete this.l()[k]; aviso(`${PLANOS_A[k].n}: assinatura cancelada`); UI.refaz(); },
  passa(dt) { for (const k in this.l()) { const a = this.l()[k]; if (!PLANOS_A[k]) { delete this.l()[k]; continue; } if ((a.f -= dt) > 0) continue; a.v = PLANOS_A[k].pr(); if (this.debita(a.v)) { a.f = MES; aviso(`Débito automático: ${PLANOS_A[k].n}, ${grana(a.v)}`); } else { delete this.l()[k]; aviso(`${PLANOS_A[k].n}: sem saldo para a mensalidade de ${grana(a.v)}. Assinatura cancelada`, 'ruim'); Som.erro(); } } },
  linha(k) { const p = PLANOS_A[k], a = this.l()[k]; return `<div class="it"><div><b>${p.n}</b><small>${p.d}. ${a ? `Próxima cobrança em ${Math.max(1,Math.ceil(a.f/60))} min` : `${grana(p.pr())} por mês (32 min de jogo)`}</small></div>${a ? btn('assTira',k,'Cancelar') : btn('assLiga',k,`Assinar ${grana(p.pr())}`,'comprar')}</div>`; },
  lista() { return `<h3>Débito automático</h3><p class="nota">Cobra da poupança primeiro. Se ela acabar, usa o dinheiro da mão.</p><div class="lista">${Object.keys(PLANOS_A).map(k => this.linha(k)).join('')}</div>`; },
  academia() { const d = servico('academia'); UI.mostra(() => UI.abrir('Recepção da academia', `<h3>Mensalidade</h3><div class="lista">${this.linha('academia')}</div>${this.tem('academia') ? '' : `<h3>Só por hoje</h3><div class="lista"><div class="it"><div><b>Diária</b><small>Vale 15 minutos</small></div>${btn('assDia','',bufAtivo('passe') ? 'Liberada' : `Pagar ${grana(d)}`,'',bufAtivo('passe') || S.din < d)}</div></div>`}`)); }
};
Object.assign(Acao, { assLiga(k) { Assina.liga(k); }, assTira(k) { Assina.tira(k); }, assDia() { if (!pagar(servico('academia'))) return; Som.caixa(); S.buff.passe = Date.now()+900000; S.buff.folego = Date.now()+300000; aviso('Passe liberado por 15 minutos', 'bom'); UI.refaz(); }, gestos() { UI.gestos(); } });
