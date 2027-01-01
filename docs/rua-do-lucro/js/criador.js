/* CRIADOR.JS — tela de criar o personagem (abas, controles e câmera) e regras do visual: roupas que servem, idade e herdeiro. */
const PALCO = [9, 17]; /* onde a pessoa fica enquanto é criada */
const Criador = {
  aba:'geral', giro:0, zoom:0, volta:null,
  ABAS:[['geral','Geral'],['corpo','Corpo'],['rosto','Rosto'],['olhos','Olhos'],['nariz','Nariz'],['boca','Boca'],['cabelo','Cabelo'],['roupa','Roupa']],
  e() { return Corpo.le(S.look.c); },
  muda(m) { S.look.c = Corpo.muda(S.look.c, m); },
  sexo(c = S.look.c) { return Corpo.le(c).sexo < 0 ? 0 : 1; },
  /* a pessoa pronta que aparece enquanto o corpo criado carrega (ou se o aparelho não conseguir montar) */
  reserva(m) { const l = CIVIS.filter(p => /Female/.test(p) === !m); return l[sorteio(l.length)]; },
  novo(sexo, fixo) { const c = Corpo.sorteia(sexo, {idade:this.anos(), ...fixo}); S.look = {...S.look, c, p:this.reserva(this.sexo(c)), ct:null, cp:null, cs:null}; },
  anos: () => lim((S.vida?.idade || 18)-18, 0, 63),
  /* o rosto envelhece junto com a vida do personagem */
  idade() { if (S?.look.c && this.e().idade !== this.anos()) this.muda({idade:this.anos()}); },

  /* ---------- abrir e fechar ---------- */
  abre() { const p = Jogo.p; UI.fechar(); if (Jogo.dirigindo || Onibus.eu || Turno.t || Jogo.preso) return aviso('Termine o que está fazendo primeiro', 'ruim'); if (Jogo.assento) Assentos.levanta(); this.volta = {x:p.x, z:p.z, r:p.r, ch:p.ch, look:{...S.look}, pago:!!S.look.c}; if (!S.look.c) this.novo(/Female/.test(S.look.p) ? -1 : 1); this.aba = 'geral'; Jogo.criando = true; p.x = PALCO[0]; p.z = PALCO[1]; p.ch = undefined; p.it = null; p.a = ''; $('hud').hidden = true; document.body.classList.remove('jogando'); telaCriar(); this.rede = setInterval(() => { const v = this.volta; if (v && Rede.on) Rede.mandar([v.x, v.ch||0, v.z, v.r, 0, 0, -1, -1]); }, 4000); },
  fecha(ok) { const v = this.volta, p = Jogo.p; if (!v) return; if (ok && v.pago && S.look.c !== v.look.c) { if (!pagar(this.PRECO)) return; Som.caixa(); } if (!ok) S.look = v.look; clearInterval(this.rede); this.volta = null; Object.assign(p, {x:v.x, z:v.z, r:v.r, ch:v.ch}); this.sai(); $('hud').hidden = false; document.body.classList.add('jogando'); Jogo.dr = 0; Rede.salvar(true); },
  PRECO:150,
  /* solta o corpo de edição só depois que o definitivo estiver pronto, para o personagem não piscar */
  sai() { Jogo.criando = false; $('criar').className = ''; const c = S.look.c; if (!c) return Corpo.fecha(); const d = Corpo.de(c, true); espera(() => d.ok || d.erro, 12000).then(() => Jogo.criando || Corpo.fecha()); },

  /* ---------- câmera e giro ---------- */
  quadro(dt, t) { const p = Jogo.p, face = !['geral','corpo','roupa'].includes(this.aba) && S.look.c, cab = Corpo.vivo?.ok ? Corpo.vivo.J[5][1] : 1.55; this.zoom += ((face ? 1 : 0)-this.zoom)*Math.min(1, dt*6); const k = this.zoom, y0 = chao(p.x,p.z); p.v = 0; p.y = y0; p.look = S.look; p.foco = 1; if (!this.pega) this.giro *= 1-Math.min(1, dt*(performance.now()-(this.solto||0) > 4000 ? 1.5 : 0));  const dz = mist(2.75,.78,k), y = mist(1.25, cab+.09, k), a = mist(.93, cab+.05, k), o = dz*Math.tan(cam.fov*Math.PI/360)*cam.aspect*Math.min(.6, $('criar').offsetWidth/Tela.w); p.r = this.giro+Math.atan2(o, dz)+Math.sin(t*.6)*mist(.2,.1,k); cam.position.set(p.x+o, y0+y, p.z+dz); cam.lookAt(p.x+o, y0+a, p.z); },
  /* luz de estúdio: vem da frente, para nenhum prédio fazer sombra no rosto */
  luz(p) { sol.target.position.set(p.x, 0, p.z); sol.position.set(p.x+22, 62, p.z+58); sol.color.set('#fff4e4'); sol.intensity = 3.3; ambiente.intensity = 2.5; ambiente.color.set('#eaf1fa'); },
  toques() { const cv = $('tela'); cv.addEventListener('pointerdown', e => { if (Jogo.criando) this.pega = {id:e.pointerId, x:Tela.ponto(e).x}; }); addEventListener('pointermove', e => { const g = this.pega; if (!g || g.id !== e.pointerId) return; const x = Tela.ponto(e).x; this.giro += (x-g.x)*.011; g.x = x; }); for (const n of ['pointerup','pointercancel']) addEventListener(n, () => { if (this.pega) { this.pega = null; this.solto = performance.now(); this.giro = Math.atan2(Math.sin(this.giro), Math.cos(this.giro)); } });
    document.addEventListener('input', e => { const k = e.target.dataset?.aj; if (k) this.muda({[k]:+e.target.value/30}); }); },

  /* ---------- pedaços da tela ---------- */
  barra(k) { const [, n] = AJUSTES[AJ[k]], v = this.e()[k], so = SO_MAIS.has(k); return `<label class="aj"><span>${n}</span><input type="range" data-aj="${k}" min="${so?0:-30}" max="30" step="1" value="${Math.round(v*30)}" aria-label="${n}"></label>`; },
  barras(g, so) { return AJUSTES.filter(a => a[2] === g && (!so || so.includes(a[0]))).map(a => this.barra(a[0])).join(''); },
  bolas(k, cores, n) { const v = this.e()[k]; return `<h3>${n}</h3><div class="cores">${cores.map((c,i) => btn('cria', `${k}:${i}`, '', v === i ? 'on' : '').replace('<button', `<button aria-label="${n} ${i+1}" style="background:${c}"`)).join('')}</div>`; },
  fotos(k, l, n, pasta) { const v = this.e()[k]; return `<h3>${n}</h3><div class="modelos ${pasta === 'r_' ? 'altos' : ''}">${l.map(([i, a, t]) => btn('cria', `${k}:${i}`, `${a ? `<img src="corpo/${pasta}${a}_p.webp" alt="" loading="lazy">` : ''}<span>${t}</span>`, v === i ? 'on' : '')).join('')}</div>`; },
  cor(k, n) { const l = S.look; return `<h3>${n}</h3><div class="ops">${btn('visual', k+':', 'Original', l[k] ? '' : 'on')}${CORES.map((x,i) => btn('visual', `${k}:${x}`, '', l[k] === x ? 'on' : '').replace('<button', `<button aria-label="${n} ${i+1}" style="background:${x}"`)).join('')}</div>`; },
  tela() { const l = S.look, c = l.c, m = c ? this.sexo() : -1, primeiro = q => (a, b) => (b[2] === q || b[2] === 2)-(a[2] === q || a[2] === 2), lista = (L, f) => L.map((x,i) => [i, x[0], x[1], x]).filter(x => f(x[3], x[0])).sort((a,b) => primeiro(m)(a[3], b[3])); const f = this.aba;
    if (f === 'geral') return `<input id="nome" maxlength="14" placeholder="Nome do personagem" autocomplete="off" ${this.volta ? 'hidden' : ''}><div class="dupla">${btn('criaSexo',-1,'Mulher', m === 0 ? 'on' : '')}${btn('criaSexo',1,'Homem', m === 1 ? 'on' : '')}</div>${c ? this.bolas('pele', TONS.map(t => t[2]), 'Cor da pele')+btn('sorteia','','Sortear outra pessoa','grande') : ''}<h3>Ou use uma pessoa pronta</h3><div class="caras">${CIVIS.map((p,i) => `<button data-f="visual" data-a="p:${p}" class="${!c && l.p === p ? 'on' : ''}" aria-label="Pessoa pronta ${i+1}">${retrato({p})}</button>`).join('')}</div>`;
    if (f === 'corpo') return this.barras('corpo');
    if (f === 'rosto') return this.bolas('pele', TONS.map(t => t[2]), 'Cor da pele')+this.barras('rosto');
    if (f === 'olhos') return this.bolas('olho', COR_OLHO.map(o => o[1]), 'Cor dos olhos')+this.barras('olhos')+this.fotos('sob', Array.from({length:12}, (_,i) => [i, 'eyebrow'+String(i+1).padStart(3,'0'), i+1]), 'Sobrancelha', 's_')+`<h3>Cílios</h3><div class="ops">${[0,1,2,3].map(i => btn('cria', 'cil:'+i, 'Tipo '+(i+1), this.e().cil === i ? 'on' : '')).join('')}</div>`;
    if (f === 'cabelo') return this.bolas('corCab', COR_CABELO, 'Cor do cabelo')+this.fotos('cab', lista(CABELOS, x => x[2] !== 9), 'Corte', 'h_');
    if (f === 'roupa') return (c ? this.fotos('roupa', lista(CONJUNTOS, (x,i) => !x[3] || S.closet.includes('r'+i) || this.e().roupa === i), 'Roupa', 'r_')+this.fotos('pe', CALCADOS.map((x,i) => [i,...x]), 'Calçado', 't_') : '')+this.cor('ct','Tingir a parte de cima')+this.cor('cp','Tingir a parte de baixo')+this.cor('cs','Tingir o calçado')+'<p class="nota">Terno, vestido de festa, óculos, chapéu e coroa se compram na loja de roupas.</p>';
    return this.barras(f); },

  /* ---------- loja e guarda-roupa ---------- */
  serve: r => S.look.c ? !r.c.p : r.c.roupa === undefined,
  usa: r => { const [k, v] = Object.entries(r.c)[0]; return k === 'roupa' ? !!S.look.c && Criador.e().roupa === v : k === 'p' ? !S.look.c && S.look.p === v : S.look[k] === v; },
  peca(r) { const u = this.usa(r), t = S.closet.includes(r.id); return `<button data-f="veste" data-a="${r.id}" class="${u?'on':''}">${r.img ? `<img class="ret" src="${r.img}" alt="" loading="lazy">` : r.foto ? retrato({p:r.foto}) : r.cor ? `<i style="background:${r.cor}"></i>` : ''}${r.n ? `<span>${r.n}</span>` : ''}<small>${u ? 'usando' : t ? 'vestir' : grana(r.pr)}</small></button>`; },
  espelho() { return `<div class="destaque"><b>Espelho</b><p>${S.look.c ? 'Mude rosto, corpo, cabelo e tudo mais.' : 'Troque a pessoa pronta por um personagem feito por você.'}</p>${btn('espelho','',S.look.c ? `Mudar aparência por ${grana(this.PRECO)}` : 'Criar meu personagem, grátis','grande forte')}</div>`; }
};
CONJUNTOS.forEach(([a, n, , pr], i) => ROUPAS.push({id:'r'+i, n, pr:pr || 60, g:'Conjuntos', c:{roupa:i}, img:`corpo/r_${a}_p.webp`}));

function telaCriar(foco) { const nome = $('nome')?.value ?? S.nome, c = $('criar'), s = foco ? 0 : c.querySelector('.corpo')?.scrollTop || 0, ab = c.querySelector('.abas')?.scrollLeft || 0, v = Criador.volta; if (!S.look.c && !['geral','roupa'].includes(Criador.aba)) Criador.aba = 'geral'; carregarPessoa(S.look.p); c.className = 'aberto'; c.innerHTML = `<header><h2>${v ? 'Espelho' : 'Quem é você?'}</h2>${v ? btn('espelhoSai','','Cancelar') : ''}${v ? btn('espelhoOk','',v.pago ? `Pronto, ${grana(Criador.PRECO)}` : 'Pronto') : btn('pronto','','Ir para a rua')}</header><nav class="abas">${Criador.ABAS.map(([k,n]) => btn('criaAba', k, n, Criador.aba === k ? 'on' : '')).join('')}</nav><div class="corpo">${Criador.tela()}</div>`; if ($('nome')) $('nome').value = nome; else S.nome = nome; c.querySelector('.corpo').scrollTop = s; const n = c.querySelector('.abas'), q = n.querySelector('.on'); n.scrollLeft = ab; if (foco) n.scrollLeft = q.offsetLeft-n.clientWidth/2+q.offsetWidth/2; }
Object.assign(Acao, {
  criaAba(k) { if (!S.look.c && !['geral','roupa'].includes(k)) Criador.novo(/Female/.test(S.look.p) ? -1 : 1); if ($('nome')) S.nome = $('nome').value; Criador.aba = k; Criador.giro = 0; telaCriar(true); },
  cria(a) { const [k, v] = a.split(':'); Criador.muda({[k]:+v}); telaCriar(); },
  criaSexo(s) { s = +s; if (!S.look.c) Criador.novo(s); else if (Criador.sexo() !== (s > 0 ? 1 : 0)) { const n = Corpo.le(Corpo.sorteia(s)); Criador.muda({sexo:n.sexo, cab:n.cab, roupa:n.roupa, pe:n.pe, ombro:0, peito:0, cintura:0, quadril:0, vtorso:0}); S.look.p = Criador.reserva(s > 0); } telaCriar(); },
  visual(a) { const [k, v] = a.split(':'); if (k === 'p') S.look = {...S.look, c:null, ct:null, cp:null, cs:null, p:v}; else S.look[k] = v || null; telaCriar(); },
  sorteia() { Criador.novo(S.look.c ? Criador.sexo() ? 1 : -1 : undefined); telaCriar(); },
  pronto() { const n = ($('nome')?.value ?? S.nome).trim(); if (n.length < 2) { Criador.aba = 'geral'; telaCriar(true); $('nome').focus(); return aviso('Escreva o nome do personagem', 'ruim'); } S.nome = n.slice(0,14); comecar(true); },
  espelho() { Criador.abre(); }, espelhoOk() { Criador.fecha(true); }, espelhoSai() { Criador.fecha(false); },
  veste(id) { const r = ROUPAS.find(x => x.id === id), [k, v] = Object.entries(r.c)[0]; if (!S.closet.includes(id)) { if (!pagar(r.pr)) return; S.closet.push(id); vendaVip(); Som.moeda(); } const usa = Criador.usa(r); if (k === 'roupa') Criador.muda({roupa:usa ? CONJUNTOS.findIndex(x => !x[3] && x[2] === Criador.sexo()) : v}); else if (usa) S.look[k] = k === 'p' ? S.base || CIVIS[0] : k === 'ac' ? 0 : null; else { if (k === 'p') { S.base ??= S.look.p; S.look.ct = S.look.cp = S.look.cs = null; } S.look[k] = v; } UI.refaz(); }
});
