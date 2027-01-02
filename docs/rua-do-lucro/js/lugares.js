/* LUGARES.JS — cada coisa se resolve no seu lugar. Aqui ficam o mural de vagas das praças, a garagem na porta de casa e a lista "Onde fica".
   Serviço novo na lista: uma linha em ONDE = [o que você quer fazer, nome do lugar, ícone, onde] (id de PUBL ou de PORTAS, ou função que devolve [x, z]). */
const MURAIS = [[-11.6,54.2,Math.PI],[-24.5,-101.4,Math.PI],[-71.6,-309.5,Math.PI/2],[70,-304,Math.PI],[-172.6,62,Math.PI/2]];
const ONDE = [
  ['Arrumar emprego, bico ou clube','Mural de vagas','maleta',() => Lugares.mural()],
  ['Comprar ou trocar de casa','Imobiliária','casa','imobiliaria'],
  ['Guardar, sacar e pegar empréstimo','Banco','cofre','banco'],
  ['Abrir empresa, tirar documentos','Prefeitura','dado','prefeitura'],
  ['Multas, seguro e habilitação','Detran, na Prefeitura','carro','prefeitura'],
  ['Comprar carro','Concessionária','carro','concessionaria'],
  ['Trocar de carro','Garagem da sua casa ou Concessionária','carro',() => S.casa ? (c => [c.x,c.z])(portaDaCasa()) : PUBL.concessionaria],
  ['Investir em ações','Corretora','grafico','corretora'],
  ['Estudar e ganhar diploma','Faculdade','livro','faculdade'],
  ['Consulta, remédio e veterinário','Clínica','saude','clinica'],
  ['Fazer compras para casa','Supermercado','cesta','mercado'],
  ['Roupa, acessório e aliança','Loja de Roupas','camisa','roupas'],
  ['Achar um bicho para adotar','Praça do Centro','pata',() => [6,21]],
  ['Viajar de avião','Aeroporto','aviao',() => [AER.x,-306]],
  ['Viajar de barco','Píer da Orla','corre',() => [PIER.x,106]],
  ['Correr com os carros','Pórtico de largada','trofeu',() => Corrida.rota(PISTAS[0]).o[0]],
  ['Entrar em uma gangue','Bandeira do Centro','bandeira',() => [BAIRROS[0][1],BAIRROS[0][2]]]
];
const Lugares = {
  /* o quadro de madeira com os papéis presos */
  monta() { const r = semente('mural'), C = ['#fff6d8','#ffe08a','#bfe3ff','#ffc9c0','#d5f0c0','#ffffff']; for (const [x,z,g] of MURAIS) { const q = Quadras.em(x,z); q.em(x,0,z,g); for (const s of [-1,1]) { q.cx(s*1.45,0,0,.14,2.45,.14,'#6b4630','madeira'); q.cx(s*1.45,0,0,.3,.12,.3,'#8f8a80','cimento'); } q.cx(0,.85,0,2.8,1.35,.08,'#a9774a','madeira',.5); for (const y of [.8,2.18]) q.cx(0,y,0,2.96,.08,.14,'#6b4630','madeira'); q.cx(0,2.5,0,3.3,.07,.7,'#b5533c','telha'); for (let i=0;i<13;i++) { const X = -1.15+(i%5)*.56+(r()-.5)*.1, Y = .93+(i/5|0)*.41+(r()-.5)*.05, w = .34+r()*.1, h = .3+r()*.06; q.cx(X,Y,.046,w,h,.008,C[r()*6|0]); q.cx(X,Y+h-.1,.052,w*.7,.03,.004,'#3a3f45'); q.cx(X-w*.08,Y+h-.17,.052,w*.5,.02,.004,'#8a8f95'); q.f('esfM',X,Y+h-.03,.055,.035,.035,.03,['#e3262e','#2f74d0','#2f9e58'][i%3]); } q.sai(); const c = Math.abs(Math.sin(g)) > .5; colisor(x,z,c ? .3 : 3.1,c ? 3.1 : .3,2.4); plaquinha('Mural de vagas',x+Math.sin(g)*.08,2.36,z+Math.cos(g)*.08,g,1.9,.24,'#6b4630'); USOS_CIDADE.push([x+Math.sin(g)*1.3,z+Math.cos(g)*1.3,['Ver o mural de vagas','maleta',() => UI.empregos()],2.4]); } },
  mural() { const p = Interior.a?.porta || Jogo.p; const m = [...MURAIS].sort((a,b) => Math.hypot(a[0]-p.x,a[1]-p.z)-Math.hypot(b[0]-p.x,b[1]-p.z))[0]; return [m[0]+Math.sin(m[2])*1.3,m[1]+Math.cos(m[2])*1.3]; },
  abas: k => `<div class="abasE">${[['empregos','Empregos'],['servicos','Serviços'],['bicosT','Bicos'],['clubes','Clubes']].map(([a,n]) => btn(a,'',n,a === k ? 'on' : '')).join('')}</div>`,
  usos(add) { const p = Jogo.p; if (S.carros.length) { if (S.casa) { const c = portaDaCasa(), s = Math.sin(c.r||0), q = Math.cos(c.r||0); add(c.x+s*2.2+q*2.6,c.z+q*2.2-s*2.6,2.2,'Abrir a garagem',() => UI.garagem(),'carro',.4); } const [x,z] = PUBL.concessionaria; add(x+4.6,z+1.6*Math.sign(z),2.2,'Trocar de carro',() => UI.garagem(),'carro',.2); }
    const b = S.pet && Bichos.l.find(b => b.pet); if (b && Math.hypot(b.x-p.x,b.z-p.z) < 2.4) add(b.x,b.z,2.2,`Cuidar: ${Pet.nome()}`,() => UI.pet(),'pata',.6); },
  onde(o) { const v = o[3]; if (typeof v === 'function') return v(); if (PUBL[v]) return PUBL[v]; const p = PORTAS.find(q => q.id === v); return p ? [p.x,p.z] : [0,14]; }
};
Object.assign(UI, { lugares() { UI.mostra(() => { const p = Interior.a?.porta || Jogo.p; UI.abrir('Onde fica', `<p class="nota">Toque e siga a seta até o lugar.</p><div class="lista">${ONDE.map((o,i) => { const [x,z] = Lugares.onde(o); return `<button class="it jvLoja" data-f="vouLa" data-a="${i}">${ic(o[2])}<div><b>${o[0]}</b><small>${o[1]}, a ${Math.round(Math.hypot(x-p.x,z-p.z))} m</small></div><em>Ir</em></button>`; }).join('')}</div>`, 'celular'); }); } });
Object.assign(Acao, { grafico(k) { Desempenho.escolhe(k); UI.refaz(); }, lugares() { UI.lugares(); }, vouLa(i) { const o = ONDE[+i]; if (!o) return; const [x,z] = Lugares.onde(o); Jogo.gps = {x, z, n:o[1]}; UI.fechar(); aviso(`${o[1]} marcado. Siga a seta`, 'bom'); } });
