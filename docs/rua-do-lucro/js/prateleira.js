/* PRATELEIRA.JS — loja de jogador funciona como loja de verdade: pega o produto na prateleira, enche o carrinho e paga no caixa.
   Vale para qualquer empresa que venda coisa de levar. Mais prateleiras construídas = mais produtos diferentes. */
const Prateleira = {
  FRIO:new Set(['agua','refri','leite','queijo','ovos','carne','peixe','suco','cerveja','iogurte','manteiga','energetico']),
  /* quais produtos ficam em cada setor da loja: 3 por setor, sem repetir */
  setores(e) { const itens = Dono.itens(e.t); if (!itens.length) return []; const fr = itens.filter(k => this.FRIO.has(k)), sec = itens.filter(k => !this.FRIO.has(k)), out = []; for (let s=0;s<10;s++) { const k = e.b[OBRA_EST[s]] && TIPOS[e.t].est[s][1]; if (!k || !Dono.PEGA.has(k)) continue; const l = [], a = k === 'geladeira' ? [fr,sec] : [sec,fr]; while (l.length < 3 && (a[0].length || a[1].length)) l.push((a[0].length ? a[0] : a[1]).shift()); if (l.length) out.push([s,l]); } return out; },
  mult: e => e.eu ? CUSTO_DONO : 1, preco: (e, id) => Math.max(1, Math.round(ITENS[id].pr*Prateleira.mult(e))),
  pega(e, id) { const c = Compras.c; if (c && c.lj !== e.l && Compras.n()) return aviso('Pague primeiro o que você pegou na outra loja', 'ruim'); if (!c || c.lj !== e.l) Compras.c = {l:{}, g:c?.g, d:c?.d, lj:e.l, m:this.mult(e)}; Compras.por(id); },
  usos(add, emp) { const p = Jogo.p; for (const e of Object.values(emp)) { const L = LOTES[e.l]; if (!e.b[0] || e.venda || Math.abs(p.x-L.x) > 27 || Math.abs(p.z-L.z) > 27) continue; const q = (x,z) => noLote(e.l,x,z), st = {ps:e.ps}, meu = Compras.c?.lj === e.l && Compras.n();
      for (const [s,l] of this.setores(e)) l.forEach((id,i) => add(...q(...pontoE(st,s,(i-(l.length-1)/2)*1.05,1.15)), .85, `Pegar ${ITENS[id].n}: ${grana(this.preco(e,id))}`, () => this.pega(e,id), 'cesta', -.6));
      if (e.t === 'mercado' && e.b[1]) add(...q(-7,8.4), 1.7, 'Pegar um carrinho', () => { if (!Compras.c || Compras.c.lj !== e.l) { if (Compras.n()) return aviso('Pague primeiro o que você pegou na outra loja', 'ruim'); Compras.larga(); Compras.c = {l:{}, lj:e.l, m:this.mult(e)}; } Compras.pegar(); }, 'cesta', -.4);
      if (meu) for (const z of [7.3,10.4]) add(...q(0,z), 2.6, `Pagar no caixa: ${grana(Compras.total())}`, () => Compras.passar(), 'ficha', -2); } },
  /* o dono recebe o que foi pago, mesmo se estiver fora (o bot gerente guarda) */
  vendeu(lote, total) { const e = Rede.empresas()[lote]; if (!e || e.eu) return; soma('vip'); if (e.bot) return; if (e.fora) Rede.compraFora(e.uid); else Rede.enviar(e.uid, 'vip', total); },
  /* saiu da loja sem pagar: devolve */
  quadro() { const c = Compras.c; if (c?.lj == null) return; const L = LOTES[c.lj], p = Jogo.p; if (!Interior.a && Math.abs(p.x-L.x) < 27 && Math.abs(p.z-L.z) < 27) return; const n = Compras.n(); Compras.larga(); if (n) { Som.alerta(); aviso('Você saiu sem pagar: as compras voltaram para a prateleira', 'ruim'); } }
};
