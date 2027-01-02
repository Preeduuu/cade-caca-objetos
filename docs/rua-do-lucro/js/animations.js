/* ANIMATIONS.JS — o que aparece no corpo durante cada ação: a ferramenta na mão (vassoura, regador, panela, livro...),
   a roupa de banho e o mosaico que cobre o corpo inteiro no chuveiro e no vaso.
   Ferramenta nova: uma linha em FERR e, se for de um gesto novo, uma em GESTO_FERR. Numa ação, escreva 'trab:panela'. */

/* ---------- FERRAMENTAS: peças desenhadas em código. g = giro na mão; duas = segurada com as duas mãos até o chão ---------- */
const FERR = {
  vassoura:{n:'Vassoura', duas:1, faz(m) { m.cil(0,.2,0,.016,1.25,'#c9a26b','madeira'); m.cil(0,1.38,0,.02,.08,'#c21f27','pintura'); m.cx(0,.14,0,.34,.08,.07,'#c21f27','pintura'); for (let i=0;i<7;i++) m.cx(-.147+i*.049,0,0,.043,.16,.06,i%2 ? '#e8c46a' : '#d9b04a','tinta'); }},
  rodo:{n:'Rodo', duas:1, faz(m) { m.cil(0,.06,0,.015,1.32,'#aab2ba','metal'); m.cx(0,.02,0,.42,.05,.04,'#1746a8','pintura'); m.cx(0,0,0,.42,.03,.015,'#1d1f23'); }},
  enxada:{n:'Enxada', duas:1, faz(m) { m.cil(0,.05,0,.017,1.3,'#a87a48','madeira'); m.cx(0,0,.09,.16,.018,.2,'#6b7178','metal'); m.cx(0,.01,0,.05,.07,.05,'#4a4f55','metal'); }},
  regador:{n:'Regador', g:[0,0,-1.57], dy:-.14, faz(m) { m.cil(0,-.1,0,.1,.2,'#2f9e58','pintura'); m.f('anel',0,.12,-.02,.2,.2,.3,'#22733f','pintura',0,Math.PI/2); m.f('cil',0,.02,.2,.03,.3,.03,'#2f9e58','pintura',1.05); m.f('cil',0,.1,.34,.08,.03,.08,'#dfe3e6','metal',1.05); }},
  esponja:{n:'Esponja', g:[0,0,-1.57], faz(m) { m.cx(0,-.03,.03,.13,.045,.09,'#ffd21f','tinta'); m.cx(0,.015,.03,.13,.018,.09,'#2f9e58','tinta'); }},
  pano:{n:'Pano', g:[0,0,-1.57], faz(m) { m.cx(0,-.03,.04,.2,.03,.17,'#bfe0f5','tinta'); m.cx(.05,0,.06,.12,.03,.12,'#dff0fa','tinta'); }},
  panela:{n:'Frigideira', g:[0,0,-1.57], faz(m) { m.f('cil',0,0,.1,.026,.24,.026,'#1d1f23','liso',Math.PI/2); m.cil(0,-.02,.34,.14,.045,'#33383e','metal'); m.cil(0,.022,.34,.12,.006,'#15181c'); m.f('esf',0,.035,.34,.15,.03,.15,'#f6f4ec','tinta'); m.f('mini',0,.055,.34,.06,.04,.06,'#f0b429','tinta'); }},
  espatula:{n:'Espátula', g:[0,0,-1.57], faz(m) { m.f('cil',0,0,.08,.022,.24,.022,'#1d1f23','liso',Math.PI/2); m.cx(0,-.005,.25,.085,.008,.13,'#c9ced2','metal'); }},
  chave:{n:'Chave inglesa', g:[0,0,-1.57], faz(m) { m.cx(0,-.01,.08,.035,.018,.26,'#aab2ba','metal'); m.cx(-.025,-.01,.23,.022,.02,.07,'#aab2ba','metal'); m.cx(.025,-.01,.23,.022,.02,.07,'#aab2ba','metal'); }},
  martelo:{n:'Martelo', g:[0,0,-1.57], faz(m) { m.f('cil',0,0,.1,.03,.3,.03,'#c08a4e','madeira',Math.PI/2); m.cx(0,-.03,.25,.05,.14,.05,'#5a6068','metal'); }},
  pincel:{n:'Pincel', g:[0,0,-1.57], faz(m) { m.f('cil',0,0,.06,.014,.22,.014,'#c9a26b','madeira',Math.PI/2); m.f('cil',0,0,.18,.018,.04,.018,'#c9ced2','metal',Math.PI/2); m.f('esfM',0,0,.215,.022,.022,.05,'#2f74d0','tinta'); }},
  livro:{n:'Livro', g:[0,0,-1.57], dy:.06, faz(m) { for (const s of [-1,1]) { m.cx(s*.075,-.01,.05,.15,.016,.2,'#8f2a35','pintura'); m.cx(s*.072,.006,.05,.138,.02,.186,'#fbf7ee'); for (let i=0;i<5;i++) m.cx(s*.072,.027,-.02+i*.032,.1,.002,.008,'#8b8f94'); } }},
  celular:{n:'Celular', g:[0,0,-1.57], faz(m) { m.cx(0,-.01,.05,.075,.012,.155,'#15181c','pintura'); m.cx(0,.003,.05,.066,.003,.14,'#7ee0ff','brilho'); }},
  copo:{n:'Copo', g:[0,0,-1.57], faz(m) { m.f('tronco',0,.01,.03,.07,.13,.07,'#dff0fa','vidro',Math.PI); m.cil(0,-.045,.03,.028,.085,'#e2762b'); }},
  coco:{n:'Coco gelado', g:[0,0,-1.57], faz(m) { m.f('esf',0,.02,.05,.2,.2,.2,'#6fae3a','tinta'); m.cil(0,.11,.05,.05,.012,'#fbf7ee'); m.cil(.02,.11,.05,.006,.13,'#e3262e'); }},
  lanche:{n:'Lanche', g:[0,0,-1.57], faz(m) { m.f('esf',0,.03,.05,.14,.08,.14,'#d9963f','tinta'); m.cil(0,0,.05,.07,.018,'#6fae3a'); m.cil(0,-.02,.05,.066,.022,'#6b3a22'); m.cil(0,-.045,.05,.066,.025,'#d9a55b'); }},
  fruta:{n:'Fruta', g:[0,0,-1.57], faz(m) { m.f('esf',0,.02,.04,.1,.1,.1,'#d9432f','tinta'); m.cil(0,.065,.04,.006,.03,'#6b4d33'); }},
  sacola:{n:'Saco de recicláveis', g:[0,0,-1.57], dy:-.16, faz(m) { m.f('esf',0,-.1,.02,.3,.34,.26,'#1746a8','tinta'); m.f('cone',0,.1,.02,.1,.12,.1,'#123a8a','tinta'); m.cx(0,.03,.02,.07,.03,.07,'#ffd21f'); }},
  mamadeira:{n:'Mamadeira', g:[0,0,-1.57], faz(m) { m.cil(0,-.07,.03,.032,.12,'#fbfbf7','tinta'); m.cil(0,.05,.03,.034,.025,'#2f9fd0','pintura'); m.f('esfM',0,.09,.03,.025,.045,.025,'#e8b06a','tinta'); }},
  caneta:{n:'Caneta', g:[0,0,-1.57], faz(m) { m.f('cil',0,0,.05,.012,.15,.012,'#1746a8','pintura',Math.PI/2); m.f('cone',0,0,.135,.012,.025,.012,'#1d1f23','liso',Math.PI/2); }},
  carta:{n:'Cartas', g:[0,0,-1.57], faz(m) { m.cx(0,-.01,.06,.16,.012,.11,'#fbf7ee'); m.cx(.01,.004,.07,.15,.008,.1,'#f0e6cf'); m.cx(.05,.013,.095,.03,.003,.035,'#c21f27'); }},
  halter:{n:'Halter', g:[0,0,-1.57], par:1, faz(m) { m.f('cil',0,-.02,.03,.028,.2,.028,'#aab2ba','metal',Math.PI/2); for (const s of [-.06,.12]) m.f('cil',0,-.02,s,.11,.05,.11,'#1d1f23','liso',Math.PI/2); }},
  anilha:{n:'Barra de supino', g:[0,0,0], barra:1, faz(m) { m.f('cil',0,0,0,.03,1.7,.03,'#c9ced2','metal',0,0,Math.PI/2); for (const s of [-1,1]) { m.f('cil',s*.68,0,0,.36,.05,.36,'#1d1f23','liso',0,0,Math.PI/2); m.f('cil',s*.74,0,0,.28,.05,.28,'#c21f27','pintura',0,0,Math.PI/2); } }},
  vara:{n:'Vara de pescar', g:[.55,0,-1.57], faz(m) { m.f('cil',0,0,.08,.03,.3,.03,'#1d1f23','liso',Math.PI/2); m.f('cil',0,0,.85,.014,1.35,.014,'#a87a48','madeira',Math.PI/2); m.f('cil',0,-.05,.16,.06,.03,.06,'#c9ced2','metal',0,0,Math.PI/2); }}
};
/* gesto -> ferramenta que aparece sozinha, para você, os outros jogadores e os moradores */
const GESTO_FERR = {varre:'vassoura', rega:'regador', martela:'martelo', pinta:'pincel', zap:'celular', bebe:'copo', cata:'sacola', pesca:'vara', halter:'halter', supino:'anilha'};
/* gestos em que a mão fica vazia ou já segura outra coisa */
const MAO_VAZIA = new Set(['banho','vaso','xixi','dorme','nada','senta','caixa','moto','pulo','barra','flexao','abdominal','yoga','pedala','piano','abraca','carinho','pia','reza','joga','soco','bola','danca','danca2']);
for (const k in FERR) { const f = FERR[k], id = 'f_'+k; ITENS[id] = {n:f.n, g:f.g, dy:f.dy, dx:f.dx, duas:f.duas||f.barra||f.par, barra:f.barra, par:f.par, faz:f.faz, ferr:1, pr:0, onde:[]}; ITEM_ID.push(id); }

const Ferramentas = {
  /* qual item desenhar na mão desta pessoa agora */
  de(p) { const a = p.a || ''; if (MAO_VAZIA.has(a)) return null; if (p.it && ITENS[p.it]) return p.it; if (a === 'zap' && p.lendo) return 'f_livro'; return GESTO_FERR[a] ? 'f_'+GESTO_FERR[a] : null; },
  /* o nome da ação pode trazer a ferramenta: 'trab:panela' */
  separa(anim) { const [a,f] = String(anim||'').split(':'); return [a, f && FERR[f] ? 'f_'+f : null]; },
  _a:new T.Vector3(), _b:new T.Vector3(), _d:new T.Vector3(), _x:new T.Vector3(), _z:new T.Vector3(), _m:new T.Matrix4(),
  /* cabo comprido: passa pelas duas mãos e a ponta encosta no chão, sem flutuar e sem furar o piso */
  /* meio da palma deste corpo, medido uma vez nos pontos da mão direita */
  palma(d) { if (d.h.palma) return d.h.palma; const g = d.perto.geometry.attributes, P = g.position, I = g.sIdx.array, c = [0,0,0], m = d.h.mao; let n = 0; for (let i=0;i<P.count;i++) if (I[i*4] === 13 && P.array) { c[0] += P.array[i*3]; c[1] += P.array[i*3+1]; c[2] += P.array[i*3+2]; n++; } return d.h.palma = n ? c.map((v,i) => m[i]+(v/n-m[i])*.8) : [m[0],m[1]-.07,m[2]+.02]; },
  duasMaos(k, p, MD, MO, mao, chaoY, d3) { const l = Mao.m[k]; if (!l) return; if (ITENS[k].par) { /* um em cada mão */ Mao.por(k, MD, mao); Mao.por(k, MO, [-mao[0]+.04,mao[1],mao[2]]); return; } const pb = ITENS[k].barra && d3 ? this.palma(d3) : [mao[0],mao[1]-.07,mao[2]+.02], A = this._a.set(...pb).applyMatrix4(MD), B = this._b.set(-pb[0],pb[1],pb[2]).applyMatrix4(MO), baixo = A.y < B.y ? A : B, alto = baixo === A ? B : A, d = this._d.copy(baixo).sub(alto); if (ITENS[k].barra) { /* barra apoiada nas duas palmas */ A.y += .034; B.y += .034; const x = this._x.copy(A).sub(B).normalize(), z = this._z.set(-x.z,0,x.x).normalize(), y = d.crossVectors(z,x); this._m.makeBasis(x,y,z).setPosition((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2); for (const q of l) if (q.count < q.instanceMatrix.count) { q.setMatrixAt(q.count++, this._m); q.instanceMatrix.needsUpdate = true; } return; } const sx = Math.sin(p.r||0), sz = Math.cos(p.r||0); if (d.length() < .12 || d.y/d.length() > -.55) { /* mãos lado a lado: o cabo desce para a frente */ d.set(sx*.42,-1,sz*.42); } d.normalize(); const e = lim((baixo.y-chaoY-.01)/Math.max(.35,-d.y), .1, 1.15), y = d.clone().negate(), z = this._z.set(sx,0,sz); z.addScaledVector(y,-z.dot(y)).normalize(); const x = this._x.crossVectors(y,z); this._m.makeBasis(x,y,z).setPosition(baixo.x+d.x*e, baixo.y+d.y*e, baixo.z+d.z*e); for (const q of l) if (q.count < 14) { q.setMatrixAt(q.count++, this._m); q.instanceMatrix.needsUpdate = true; } }
};

/* ---------- ROUPA DE BANHO: quem é adulto fica de sunga ou de biquíni debaixo do mosaico; criança continua vestida ---------- */
const DeBanho = {
  GESTOS:new Set(['banho','vaso','xixi']), m:new Map(),
  crianca: p => !!(p.crianca || p.filho || (p.esc && p.esc < .9)),
  mulher(L) { return L.c ? Corpo.le(L.c).sexo < 0 : /Female|Woman/.test(L.p||''); },
  look(p, L) { if (!this.GESTOS.has(p.a) || this.crianca(p)) return L; const k = (L.c||L.p)+'', f = this.mulher(L); let r = this.m.get(k); if (!r) { if (this.m.size > 40) this.m.clear(); this.m.set(k, r = {p:f ? 'Sports_Female_01' : 'Sports_Male_01', ct:f ? '#f4f5f6' : null, cp:'#f4f5f6', cs:null, ac:0}); } return r; }
};

/* ---------- MOSAICO: quadradinhos que não deixam ver nada, do cabelo ao pé ---------- */
const Mosaico = { l:[], t:0, L:12, A:22,
  ALT:{banho:[1.02,2.02,1.0], xixi:[1.02,2.02,1.0], vaso:[1.02,1.66,.86]},
  nova() { const c = tela(this.L,this.A,() => {}), tx = new T.CanvasTexture(c); tx.magFilter = tx.minFilter = T.NearestFilter; tx.generateMipmaps = false; tx.colorSpace = T.SRGBColorSpace; const m = new T.Sprite(new T.SpriteMaterial({map:tx, depthTest:true, depthWrite:false})); m.renderOrder = 6; cena.add(m); return {m, tx, g:c.getContext('2d')}; },
  /* cores da pessoa: cabelo, pele e roupa */
  cores(p) { const L = p.look || {}, e = L.c ? Corpo.le(L.c) : null, k = DeBanho.crianca(p); return {pele:e ? '#'+new T.Color(['#e3b592','#c98f6a','#8a5a3c','#5f3a26'][e.afr > .6 ? 3 : e.pele > 5 ? 2 : e.asi > .4 ? 0 : 1]).getHexString() : '#b9825e', cab:e && CABELOS[e.cab][0] ? Corpo.corCabelo(e) : '#3b2a20', roupa:k ? '#3f6f9f' : '#f4f5f6', vest:k, top:k || DeBanho.mulher(L)}; },
  /* pinta um boneco bem grosseiro e sacode as cores: dá para entender a cena e não dá para ver nada */
  pinta(o, p) { const g = o.g, W = this.L, H = this.A, c = this.cores(p), s = p.a === 'vaso', _ = T.MathUtils.randFloat, q = (x,y,cor) => { _c.set(cor); const k = _(-.07,.07); _c.r = lim(_c.r+k,0,1); _c.g = lim(_c.g+k,0,1); _c.b = lim(_c.b+k,0,1); g.fillStyle = '#'+_c.getHexString(); g.fillRect(x,y,1,1); };
    for (let y=0;y<H;y++) for (let x=0;x<W;x++) { const dx = Math.abs(x-5.5), v = y/H; let cor = ['#cfe3ea','#dcebf0','#c2d9e2'][Math.random()*3|0]; if (v < .1) { if (dx < 2) cor = c.cab; } else if (v < .2) { if (dx < 2) cor = dx > 1 && v < .15 ? c.cab : c.pele; } else if (v < (s ? .62 : .5)) { if (dx < 3.6) cor = c.pele; if (c.top && dx < 2.6 && (c.vest || v > .27 && v < .36)) cor = c.roupa; } else if (v < (s ? .76 : .62)) { if (dx < 2.8) cor = c.roupa; else if (dx < 3.6 && !s) cor = c.pele; } else if (dx < 2.9 && dx > .4) cor = c.vest ? c.roupa : c.pele; q(x,y,cor); } o.tx.needsUpdate = true; },
  quadro(lista, t) { let n = 0; const troca = t-this.t > .16; if (troca) this.t = t; for (const p of lista) { const q = this.ALT[p.a]; if (!q || n > 7 || !RDL.config.mosaico && !DeBanho.crianca(p)) continue; const novo = !this.l[n], o = this.l[n] ??= this.nova(); n++; const e = p.esc||1, dx = cam.position.x-p.x, dz = cam.position.z-p.z, d = Math.hypot(dx,dz)||1, k = Math.min(.5,d*.4); o.m.visible = true; o.m.position.set(p.x+dx/d*k, (p.a === 'vaso' ? (p.y||0)-.4*e+.02 : p.y||0)+q[2]*e, p.z+dz/d*k); o.m.scale.set(q[0]*e,q[1]*e,1); if (troca || novo || o.de !== p) { o.de = p; this.pinta(o,p); } } for (let i=n;i<this.l.length;i++) this.l[i].m.visible = false; Tarja.agua(lista, t); }
};
Tarja.quadro = (lista, t) => Mosaico.quadro(lista, t);
