/* MUNDO.JS — tudo que é cenário 3D: materiais, céu, prédios, ruas, árvores e carros.
   A ideia central é a classe Malha: junta milhares de pecinhas num só objeto, por isso roda no celular. */
const T = THREE;
const V3 = (x, y, z) => new T.Vector3(x, y, z);
const Q = {alto: true};
let farol, cena, cam, ren, sol, ceu, ambiente, mar;
const COLS = []; /* paredes invisíveis: {x1,x2,z1,z2,h,g} — g é o grupo (lote) */
const colisor = (x, z, w, d, h = 5, g = '') => COLS.push({x1:x-w/2, x2:x+w/2, z1:z-d/2, z2:z+d/2, h, g});

/* ---------- texturas desenhadas em código ---------- */
function tela(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function textura(c, rep = true, srgb = true) { const t = new T.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
function ruido(g, w, h, n, a, b, alfa, tam = 2) { const r = semente(n + a); for (let i = 0; i < n; i++) { g.fillStyle = r() < .5 ? a : b; g.globalAlpha = alfa * r(); g.fillRect(r() * w, r() * h, 1 + r() * tam, 1 + r() * tam); } g.globalAlpha = 1; }
const MAT = {};
function criarMateriais() {
  const std = o => new T.MeshStandardMaterial(Object.assign({vertexColors:true, roughness:.85, metalness:0}, o));
  const tx = {};
  tx.reboco = textura(tela(256,256,(g,w,h)=>{ g.fillStyle='#fff'; g.fillRect(0,0,w,h); ruido(g,w,h,7000,'#cfcac2','#fff',.35,3); }));
  tx.tijolo = textura(tela(256,256,(g,w,h)=>{ g.fillStyle='#b9afa4'; g.fillRect(0,0,w,h); const r = semente('tj'); for (let y=0;y<16;y++) for (let x=-1;x<8;x++) { const s = 205 + r()*50|0; g.fillStyle=`rgb(${s},${s-14},${s-20})`; g.fillRect(x*32+(y%2)*16+1, y*16+1, 30, 14); } ruido(g,w,h,3000,'#776','#fff',.25); }));
  tx.piso = textura(tela(256,256,(g,w,h)=>{ g.fillStyle='#b9bcc0'; g.fillRect(0,0,w,h); for (let y=0;y<4;y++) for (let x=0;x<4;x++) { const s = 236+((x*7+y*5)%3)*8; g.fillStyle=`rgb(${s},${s},${s})`; g.fillRect(x*64+1,y*64+1,62,62); } ruido(g,w,h,1500,'#999','#fff',.15); }));
  tx.madeira = textura(tela(256,256,(g,w,h)=>{ const r = semente('md'); for (let x=0;x<8;x++) { const s = 200+r()*50|0; g.fillStyle=`rgb(${s},${s-12},${s-26})`; g.fillRect(x*32,0,31,h); g.strokeStyle='rgba(80,50,20,.18)'; for (let k=0;k<6;k++) { g.beginPath(); const a=x*32+r()*30; g.moveTo(a,0); g.bezierCurveTo(a+4,h*.3,a-4,h*.6,a,h); g.stroke(); } } }));
  tx.asfalto = textura(tela(512,512,(g,w,h)=>{ g.fillStyle='#d6d6d8'; g.fillRect(0,0,w,h); ruido(g,w,h,26000,'#8c8c90','#ffffff',.5,2); g.strokeStyle='rgba(70,70,74,.35)'; const r=semente('ras'); for(let i=0;i<7;i++){ g.beginPath(); let x=r()*w,y=r()*h; g.moveTo(x,y); for(let k=0;k<7;k++){x+=r()*50-25;y+=r()*50-10;g.lineTo(x,y);} g.stroke(); } }));
  tx.grama = textura(tela(512,512,(g,w,h)=>{ g.fillStyle='#d8d8d0'; g.fillRect(0,0,w,h); ruido(g,w,h,30000,'#8fa07a','#ffffee',.6,3); }));
  const arq = (n) => { const t = q => { const x = new T.TextureLoader().load(`tex/${n}_${q}.webp`); x.wrapS = x.wrapT = T.RepeatWrapping; x.anisotropy = 4; if (q === 'd') x.colorSpace = T.SRGBColorSpace; return x; }; return {map:t('d'), normalMap:t('n')}; };
  const janela = (cols, lin, arg) => { const d = 512, f = (emi) => tela(d, d, g => { const r = semente('jan' + cols + lin); g.fillStyle = emi ? '#000' : '#fff'; g.fillRect(0,0,d,d); if (!emi) ruido(g,d,d,5000,'#cfcac2','#fff',.3,3); const cw=d/cols, ch=d/lin;
      for (let y=0;y<lin;y++) for (let x=0;x<cols;x++) { const X=x*cw+cw*arg, Y=y*ch+ch*.2, W=cw*(1-2*arg), H=ch*.62, luz=r();
        if (emi) { g.fillStyle = luz < .42 ? `hsl(${34+r()*14},85%,${46+r()*22}%)` : '#05070a'; g.fillRect(X,Y,W,H); }
        else { g.fillStyle='#6b7178'; g.fillRect(X-4,Y-4,W+8,H+10); const gr=g.createLinearGradient(X,Y,X+W*.4,Y+H); gr.addColorStop(0,'#40586b'); gr.addColorStop(.5,'#8fb0c4'); gr.addColorStop(1,'#2d4150'); g.fillStyle=gr; g.fillRect(X,Y,W,H); g.fillStyle='rgba(255,255,255,.35)'; g.fillRect(X+W/2-1,Y,3,H); r(); } } });
    return {map:textura(f(0)), emissiveMap:textura(f(1))}; };
  MAT.liso = std({}); MAT.reboco = std(arq('reboco2')); MAT.tijolo = std(arq('tijolo')); MAT.piso = std({map:tx.piso, roughness:.35}); MAT.madeira = std({...arq('tabua'), roughness:.6}); MAT.cimento = std(arq('cimento')); MAT.pedra = std(arq('pedra')); MAT.granito = std({...arq('granilite'), roughness:.25});
  MAT.asfalto = std({map:tx.asfalto, roughness:.95}); MAT.grama = std({...arq('grama'), roughness:1}); MAT.metal = std({roughness:.28, metalness:.75}); MAT.pintura = std({roughness:.22, metalness:.35});
  MAT.vidro = new T.MeshStandardMaterial({vertexColors:true, roughness:.06, metalness:.25, transparent:true, opacity:.38, depthWrite:false});
  MAT.espelho = std({roughness:.08, metalness:.85});
  MAT.brilho = new T.MeshBasicMaterial({vertexColors:true}); MAT.folha = std({roughness:1, side:T.DoubleSide});
  const a = janela(4,4,.2), b = janela(6,4,.08), c = janela(3,4,.12);
  /* materiais limpos, só para o lado de dentro */
  MAT.lajota = std({map:tx.piso, roughness:.38}); MAT.taco = std({map:tx.madeira, roughness:.5}); MAT.parede = std({roughness:.95}); MAT.teto = new T.MeshBasicMaterial({vertexColors:true}); MAT.marmore = std({roughness:.22, map:textura(tela(512,512,(g,w,h) => { g.fillStyle='#fbfaf7'; g.fillRect(0,0,w,h); const r = semente('marmore'); for (let i=0;i<26;i++) { g.strokeStyle = `rgba(120,112,100,${.05+r()*.13})`; g.lineWidth = .6+r()*2.4; g.beginPath(); let x=r()*w, y=r()*h; g.moveTo(x,y); for (let k=0;k<6;k++) { x += r()*130-40; y += r()*130-40; g.lineTo(x,y); } g.stroke(); } g.strokeStyle='rgba(120,112,100,.35)'; g.lineWidth=2; for (const k of [0,256]) { g.strokeRect(k,0,256,256); g.strokeRect(k,256,256,256); } }))});
  MAT.fachA = std({...a, emissive:0xffffff, emissiveIntensity:0}); MAT.fachB = std({...b, emissive:0xffffff, emissiveIntensity:0, roughness:.4, metalness:.3}); MAT.fachC = std({...c, emissive:0xffffff, emissiveIntensity:0});
}

/* ---------- MALHA: junta peças ---------- */
const GEO = {};
function geos() {
  GEO.cil = new T.CylinderGeometry(.5,.5,1,14); GEO.cone = new T.CylinderGeometry(0,.5,1,12); GEO.esf = new T.SphereGeometry(.5,14,10); GEO.tronco = new T.CylinderGeometry(.35,.5,1,8);
  GEO.mini = new T.IcosahedronGeometry(.5,0); GEO.anel = new T.TorusGeometry(.5,.09,8,20);
  const co = new T.IcosahedronGeometry(.5,2), p = co.attributes.position, r = semente('copa'), m = {};
  for (let i=0;i<p.count;i++) { const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(2)).join(); const s = m[k] ??= .78+r()*.42; p.setXYZ(i,p.getX(i)*s,p.getY(i)*s*.9,p.getZ(i)*s); } co.computeVertexNormals(); GEO.copa = co;
}
const _c = new T.Color(), _m = new T.Matrix4(), _n = new T.Matrix3(), _v = new T.Vector3(), _e = new T.Euler(), _q = new T.Quaternion(), _s = new T.Vector3();
class Malha {
  constructor(tag = '') { this.tag = tag; this.g = {}; this.pilha = [new T.Matrix4()]; }
  em(x, y, z, ry = 0) { this.pilha.push(this.pilha.at(-1).clone().multiply(new T.Matrix4().makeRotationY(ry).setPosition(x, y, z))); return this; }
  sai() { this.pilha.pop(); return this; }
  _b(m) { return this.g[m] ??= {p:[], n:[], c:[], u:[]}; }
  _põe(geo, mat, cor, M, uv) { const b = this._b(mat), P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, I = geo.index; _m.multiplyMatrices(this.pilha.at(-1), M); _n.getNormalMatrix(_m); _c.set(cor);
    const n = I ? I.count : P.count; for (let i = 0; i < n; i++) { const k = I ? I.getX(i) : i; _v.fromBufferAttribute(P, k).applyMatrix4(_m); b.p.push(_v.x,_v.y,_v.z); _v.fromBufferAttribute(N, k).applyMatrix3(_n).normalize(); b.n.push(_v.x,_v.y,_v.z); b.c.push(_c.r,_c.g,_c.b); b.u.push(U ? U.getX(k)*(uv||1) : 0, U ? U.getY(k)*(uv||1) : 0); } return this; }
  /* caixa: x,z no centro, y na base; o desenho da textura acompanha o tamanho em metros */
  cx(x, y, z, w, h, d, cor, mat = 'liso', esc = .25, ry = 0) { const b = this._b(mat); _q.setFromEuler(_e.set(0, ry, 0)); _m.multiplyMatrices(this.pilha.at(-1), new T.Matrix4().compose(_v.set(x, y + h/2, z), _q, _s.set(1,1,1))); _n.getNormalMatrix(_m); _c.set(cor); const W=w/2,H=h/2,D=d/2;
    const F = [[[W,-H,D],[W,-H,-D],[W,H,-D],[W,H,D],[1,0,0],d,h],[[-W,-H,-D],[-W,-H,D],[-W,H,D],[-W,H,-D],[-1,0,0],d,h],[[-W,H,D],[W,H,D],[W,H,-D],[-W,H,-D],[0,1,0],w,d],[[-W,-H,D],[W,-H,D],[W,H,D],[-W,H,D],[0,0,1],w,h],[[W,-H,-D],[-W,-H,-D],[-W,H,-D],[W,H,-D],[0,0,-1],w,h]];
    const fach = mat.startsWith('fach');
    for (const f of F) { const nn = new T.Vector3(...f[4]).applyMatrix3(_n), a = f[5]*esc, e = f[6]*esc, topo = f[4][1] && fach, uv = topo ? [[0,0],[0,0],[0,0],[0,0]] : [[0,0],[a,0],[a,e],[0,e]]; for (const k of [0,1,2,0,2,3]) { _v.set(...f[k]).applyMatrix4(_m); b.p.push(_v.x,_v.y,_v.z); b.n.push(nn.x,nn.y,nn.z); b.c.push(_c.r,_c.g,_c.b); b.u.push(...uv[k]); } } return this; }
  f(tipo, x, y, z, w, h, d, cor, mat = 'liso', rx = 0, ry = 0, rz = 0) { return this._põe(GEO[tipo], mat, cor, new T.Matrix4().compose(V3(x,y,z), new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)), V3(w,h,d))); }
  /* objeto pronto da pasta obj */
  obj(n, x, y, z, ry = 0, e = 1, cor) { if (!this.tag && y > 0 && y < .05 && this.pilha.length === 1) y = Math.max(y, chao(x,z)); Obj.por(n, new T.Matrix4().multiplyMatrices(this.pilha.at(-1), new T.Matrix4().compose(V3(x,y,z), new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)), V3(e,e,e))), this.tag, cor); return this; }
  cil(x, y, z, r, h, cor, mat) { return this.f('cil', x, y+h/2, z, r*2, h, r*2, cor, mat); }
  fim(sombra = true) { const G = new T.Group(); for (const k in this.g) { const b = this.g[k], q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(b.p,3)); q.setAttribute('normal', new T.Float32BufferAttribute(b.n,3)); q.setAttribute('color', new T.Float32BufferAttribute(b.c,3)); q.setAttribute('uv', new T.Float32BufferAttribute(b.u,2));
      const m = new T.Mesh(q, MAT[k]); m.castShadow = sombra && k !== 'vidro' && k !== 'brilho'; m.receiveShadow = k !== 'brilho'; m.userData.meu = true; G.add(m); } return G; }
}
const limpar = g => { g.traverse(o => { if (o.userData.meu) o.geometry.dispose(); if (o.userData.placa) { o.material.map.dispose(); o.material.dispose(); o.geometry.dispose(); } }); g.removeFromParent(); };
/* placa com texto */
function placa(txt, w, h, fundo = '#14202b', letra = '#ffffff', luz = true) { const c = tela(512, Math.round(512*h/w), (g, W, H) => { g.fillStyle = fundo; g.fillRect(0,0,W,H); let t = H*.62; g.font = `700 ${t}px Outfit, Arial`; const m = g.measureText(txt).width; if (m > W*.9) t *= W*.9/m; g.font = `700 ${t}px Outfit, Arial`; g.fillStyle = letra; g.textAlign='center'; g.textBaseline='middle'; g.fillText(txt, W/2, H/2+t*.04); });
  const mt = luz ? new T.MeshBasicMaterial({map:textura(c,false)}) : new T.MeshStandardMaterial({map:textura(c,false)}); const m = new T.Mesh(new T.PlaneGeometry(w,h), mt); m.userData.placa = true; return m; }

/* ---------- MÓVEIS E MÁQUINAS: cada estação usa um destes ---------- */
const MOVEL = {
  pc(m,c){ m.cx(0,0,0,2.6,.12,1.1,'#6b4d33','madeira'); m.cx(0,.82,0,2.6,.08,1.1,'#8a6544','madeira'); m.cx(-1.2,.1,0,.1,.75,1,'#2a2e33'); m.cx(1.2,.1,0,.1,.75,1,'#2a2e33'); m.obj('computer_monitor',-.5,.9,.15,Math.PI,1.5); m.obj('office_desk_chair',1.5,0,-.6,2.4); m.cx(.7,.9,.1,.5,.42,.5,'#22262b'); m.cx(0,.12,0,2.4,.6,.08,c); },
  arcade(m,c){ for(const x of[-.9,.9]){ m.cx(x,0,0,.95,1.1,.9,c,'pintura'); m.cx(x,1.1,.15,.95,.9,.6,'#15181c'); m.cx(x,1.2,-.16,.8,.6,.02,'#7ee0ff','brilho'); m.cx(x,2,.05,.95,.28,.75,c,'pintura'); m.cx(x,2.03,-.33,.85,.2,.02,'#ffe27a','brilho'); m.cx(x,1.05,-.45,.9,.08,.35,'#22262b'); m.f('esf',x-.2,1.2,-.45,.1,.1,.1,'#e33'); } },
  painel(m,c){ m.cx(0,.6,.3,3.2,1.9,.14,'#14181c'); m.cx(0,.68,.22,3.05,1.74,.02,'#123a55','brilho'); const r=semente(c); for(let i=0;i<9;i++) m.cx(-1.3+i*.32,.8,.2,.18,.3+r()*1.1,.02,i%3?'#38d6a0':'#ffb43a','brilho'); m.cx(-1.2,0,.3,.1,.6,.4,'#333'); m.cx(1.2,0,.3,.1,.6,.4,'#333'); },
  rack(m,c){ for(const x of[-1.05,-.35,.35,1.05])m.obj('data_center_server_rack',x,0,.1,Math.PI,1.05); m.cx(0,2.15,.1,3,.12,.9,c); },
  esteira(m,c){ for(const x of[-.9,.9]){ m.cx(x,.1,0,.85,.16,1.9,'#1b1f24'); m.cx(x,.26,0,.62,.02,1.7,'#3a4048'); m.cx(x-.4,.2,.8,.07,1.15,.07,'#aab2ba','metal'); m.cx(x+.4,.2,.8,.07,1.15,.07,'#aab2ba','metal'); m.cx(x,1.3,.8,.85,.32,.1,c); m.cx(x,1.36,.74,.5,.2,.02,'#7ee0ff','brilho'); } },
  capsula(m,c){ m.cil(0,0,.1,1.3,.25,'#2b3037','metal'); m.f('cil',0,1.35,.1,2.2,2.1,2.2,'#a7dcf0','vidro'); m.cil(0,2.35,.1,1.15,.25,c,'pintura'); m.f('anel',0,.35,.1,2.3,2.3,1.2,'#7ef5ff','brilho',Math.PI/2); m.cx(0,.25,.1,.8,.5,1.4,'#e9edf0'); m.f('anel',0,2.3,.1,2.2,2.2,1,'#7ef5ff','brilho',Math.PI/2); },
  maca(m,c){ m.cx(0,.55,0,2.3,.14,.95,'#dfe5e9'); m.cx(0,.69,0,2.2,.16,.88,'#ffffff'); m.cx(-.8,.85,0,.5,.14,.7,c); for(const x of[-1,1])for(const z of[-.35,.35])m.cx(x,0,z,.07,.55,.07,'#aab2ba','metal'); m.cil(1.5,0,.3,.05,2,'#aab2ba','metal'); m.f('esf',1.5,1.85,.3,.25,.4,.18,'#cfeffa','vidro'); m.cx(-1.7,0,.2,.6,.95,.6,'#e9edf0'); m.obj('potted_lucky_bamboo',-1.7,.95,.2,0,1.1); },
  geladeira(m,c){ m.obj('refrigerator',2,0,.2,Math.PI,1.2); m.cx(0,0,.2,3,2.3,.8,'#e9edf0'); m.cx(0,.25,-.22,2.8,1.75,.03,'#a7dcf0','vidro'); m.cx(0,2.02,-.22,2.9,.26,.04,c,'pintura'); const k=['#d33','#2f9e58','#f0b429','#2f74d0','#f4f5f6']; for(let y=0;y<4;y++)for(let x=0;x<11;x++)m.cil(-1.28+x*.256,.3+y*.43,-.06,.075,.3,k[(x+y*2)%5]); },
  oficina(m,c){ m.obj('wooden_workbench',-.7,0,0,Math.PI,1.25); m.obj('industrial_gas_cylinder',1,0,.2,0,1); m.obj('industrial_gas_cylinder',1.45,0,.2,1,1); m.cx(1.2,0,-.5,.9,.5,.5,c,'pintura'); },
  lavar(m,c){ for(const x of[-1.3,-.45,.45,1.3])m.obj('washing_machine',x,0,.1,Math.PI,1.25); m.cx(0,1.1,.1,3.6,.08,.85,'#dfe3e7'); m.cx(0,1.6,.4,3.6,.5,.12,c); },
  manequim(m,c){ m.cil(0,0,0,1.7,.15,'#f4f5f6','granito'); for(const x of[-1,0,1])m.obj('dress_form_mannequin',x,.15,x?.2:-.2,Math.PI,1.05); m.cx(0,0,.95,3.4,2.4,.1,c); },
  cafe(m,c){ for(const x of[-1,1]) m.obj('street_food_cart',x,0,0,Math.PI/2*(x>0?1:-1),.85); },
  estoque(m,c){ m.obj('wooden_pallet',-1,0,0,0,1.1); m.obj('wooden_pallet',.8,0,.1,.2,1.1); for(let k=0;k<4;k++)m.cx(-1.25+(k%2)*.55,.2+(k>>1)*.5,0,.5,.48,.7,'#c49a63','madeira'); m.obj('forklift',1.4,0,-.3,2.6,.62); },
  bancada(m,c){ m.cx(0,0,0,2.9,.85,1,c); m.cx(0,.85,0,3.05,.09,1.12,'#d8dde1','metal'); for(let i=0;i<4;i++){ m.cx(-1.05+i*.7,.94,.1,.5,.14,.5,'#8a6544','madeira'); m.f('esf',-1.05+i*.7,1.14,.1,.34,.22,.34,['#d9432f','#6fae3a','#f0a52b','#b5472f'][i]); } },
  bomba(m,c){ m.cx(0,0,0,2.4,.16,1.3,'#c9ced2'); m.cx(0,.16,0,1.1,1.75,.7,c,'pintura'); m.cx(0,1.2,-.36,.8,.45,.03,'#101418'); m.cx(0,1.27,-.38,.66,.28,.01,'#a6ffb8','brilho'); m.cx(0,1.91,0,1.25,.3,.8,'#ffffff'); for(const x of[-.62,.62]){ m.cx(x,.85,0,.12,.4,.2,'#16191d'); m.f('anel',x*1.25,.7,0,.5,.9,.6,'#16191d','liso',0,Math.PI/2); } },
  carro(m,c){ m.cil(0,0,0,2.5,.2,'#dfe3e7','metal'); m.f('anel',0,.2,0,5,5,1,'#ffffff','brilho',Math.PI/2); m.obj(['black_sedan_car','blue_suv','electric_pickup_truck'][Obj.q=((Obj.q||0)+1)%3],0,.2,0,2.4,.92); },
  prateleira(m,c){ m.cx(0,0,.1,3,2,.1,'#dfe3e7'); m.cx(0,2,0,3.05,.22,.75,c); const r=semente('pr'+c),k=['#d9432f','#2f74d0','#f0b429','#2f9e58','#f4f5f6','#e2762b','#7a4bd6']; for(let y=0;y<4;y++){ m.cx(0,.1+y*.48,-.18,3,.05,.65,'#eef1f3'); for(let x=0;x<9;x++)m.cx(-1.3+x*.325,.15+y*.48,-.2,.24,.2+r()*.14,.3,k[r()*7|0]); } m.cx(-1.5,0,-.1,.06,2,.7,'#b9c0c6','metal'); m.cx(1.5,0,-.1,.06,2,.7,'#b9c0c6','metal'); },
  mesa(m,c){ for(const x of[-1,1]){ m.cil(x,.72,0,.65,.07,'#8a6544','madeira'); m.cil(x,0,0,.07,.72,'#2a2e33','metal'); m.cil(x,.79,0,.18,.03,'#ffffff'); m.f('esf',x,.86,0,.22,.12,.22,'#d9832f'); for(const z of[-.85,.85]){ m.cx(x,.42,z,.45,.07,.45,c); m.cx(x,.45,z+Math.sign(z)*.2,.45,.55,.06,c); m.cx(x,0,z,.3,.42,.3,'#2a2e33'); } } },
  fogao(m,c){ m.cx(0,0,0,2.8,.9,1,'#c4cad0','metal'); m.cx(0,.12,-.51,2,.55,.02,'#16191d'); m.cx(0,.9,0,2.8,.05,1,'#1b1f24'); for(let i=0;i<4;i++){ m.f('anel',-1+i*.66,.97,0,.42,.42,.6,'#ff7a2a','brilho',Math.PI/2); } m.cil(-1,1,0,.24,.22,'#9aa3ab','metal'); m.cil(.32,1,0,.26,.1,'#33383e','metal'); m.cx(0,2.1,.15,2.8,.35,.9,c,'pintura'); m.cx(0,2.45,.25,.8,1,.5,'#b9c0c6','metal'); },
  forno(m,c){ m.cx(0,0,.1,2.6,.8,1.5,'#b98d6c','tijolo',.8); m.f('esf',0,.85,.1,2.5,2.1,1.6,'#c9764f','tijolo'); m.f('esf',0,1.08,-.55,1,.7,.5,'#1b0d06'); m.f('esf',0,1,-.62,.7,.3,.45,'#ff8b2a','brilho'); m.cil(0,1.6,.3,.22,1.6,'#5b4636'); m.cx(0,.8,-.75,1.4,.08,.35,c); },
  halteres(m,c){ for(const x of[-.8,0,.8])m.obj('hex_dumbbell',x,.02,-.7,x,1.6); for(let y=0;y<3;y++){ m.cx(0,.3+y*.5,0,2.8,.07,.45,'#30363d','metal'); for(let i=0;i<5;i++){ const x=-1.1+i*.55; m.f('cil',x,.45+y*.5,0,.05,.4,.05,'#c9ced2','metal',0,0,Math.PI/2); for(const s of[-.16,.16])m.f('cil',x+s,.45+y*.5,0,.24,.12,.24,i%2?c:'#1b1f24','liso',0,0,Math.PI/2); } } m.cx(-1.4,0,0,.08,1.6,.5,c); m.cx(1.4,0,0,.08,1.6,.5,c); },
  banco(m,c){ m.cx(0,.4,0,.5,.14,1.7,c); m.cx(0,0,-.6,.4,.4,.1,'#30363d'); m.cx(0,0,.6,.4,.4,.1,'#30363d'); for(const x of[-.65,.65])m.cx(x,0,.55,.09,1.3,.09,'#c9ced2','metal'); m.f('cil',0,1.32,.55,.06,2.4,.06,'#c9ced2','metal',0,0,Math.PI/2); for(const x of[-1,-.86,.86,1])m.f('cil',x,1.32,.55,.62,.1,.62,'#1b1f24','liso',0,0,Math.PI/2); },
  ringue(m,c){ m.cx(0,0,0,3.4,.35,3,'#30363d'); m.cx(0,.35,0,3.2,.06,2.8,'#e9edf0'); for(const x of[-1.6,1.6])for(const z of[-1.35,1.35])m.cil(x,.35,z,.09,1.4,c); for(let y=0;y<3;y++){ for(const z of[-1.35,1.35])m.cx(0,.8+y*.35,z,3.2,.05,.05,'#ffffff'); for(const x of[-1.6,1.6])m.cx(x,.8+y*.35,0,.05,.05,2.7,'#d9432f'); } },
  piscina(m,c){ m.cx(0,0,0,3.6,.45,2.6,'#e9edf0','piso'); m.cx(0,.4,0,3.2,.08,2.2,'#2bb6d9','espelho'); for(const x of[1.2,1.5])m.f('anel',x,.6,-1,.5,.8,.6,'#d8dde1','metal'); m.cx(0,.45,1.22,3.6,.05,.2,c); },
  arara(m,c){ for(const z of[-.4,.4]){ m.f('cil',0,1.7,z,.05,2.8,.05,'#c9ced2','metal',0,0,Math.PI/2); const r=semente('ar'+z+c),k=[c,'#f4f5f6','#1d1f23','#2f74d0','#e2a100','#2f9e58']; for(let i=0;i<11;i++)m.cx(-1.25+i*.25,.85+r()*.15,z,.1,.8,.5,k[r()*6|0]); } for(const x of[-1.4,1.4]){ m.cx(x,0,0,.06,1.7,.06,'#c9ced2','metal'); m.cx(x,0,0,.06,.06,1.1,'#c9ced2','metal'); m.cx(x,1.68,0,.06,.05,.85,'#c9ced2','metal'); } },
  cama(m,c){ m.cx(0,.12,0,2,.35,2.4,'#6b4d33','madeira'); m.cx(0,.47,0,1.9,.24,2.3,'#ffffff'); m.cx(0,.52,-.35,1.95,.24,1.6,c); m.cx(0,.1,1.2,2.1,1.2,.12,'#8a6544','madeira'); for(const x of[-.48,.48])m.cx(x,.7,.85,.75,.16,.45,'#f4f5f6'); m.cx(1.4,0,.95,.5,.55,.5,'#6b4d33','madeira'); m.f('cone',1.4,.95,.95,.45,.4,.45,'#ffe3a0','brilho'); },
  gerador(m,c){ m.cx(0,0,0,3.2,.25,1.5,'#30363d'); m.f('cil',-.3,1,0,1.4,2,1.4,c,'pintura',0,0,Math.PI/2); for(let i=0;i<5;i++)m.f('anel',-1.1+i*.4,1,0,1.5,1.5,1,'#30363d','metal',0,Math.PI/2); m.cx(1.2,.25,0,.8,1.3,1,'#e9edf0'); m.cx(1.2,1.1,-.51,.5,.3,.02,'#a6ffb8','brilho'); m.cil(-.9,1.6,.3,.14,1.3,'#5b6269','metal'); },
  solar(m,c){ for(const x of[-1,1]){ m._põe(new T.BoxGeometry(1.8,.08,1.9),'espelho','#173f78',new T.Matrix4().makeRotationX(-.5).setPosition(x,1.1,0)); m.cx(x,0,.3,.1,1.2,.1,'#aab2ba','metal'); for(let k=-1;k<2;k++)m._põe(new T.BoxGeometry(.03,.1,1.9),'metal','#dfe3e7',new T.Matrix4().makeRotationX(-.5).setPosition(x+k*.45,1.1,0)); } },
  trafo(m,c){ m.cx(0,0,0,2.2,.2,1.5,'#9aa3ab','reboco'); m.cx(0,.2,0,1.7,1.4,1,c,'pintura'); for(let i=0;i<7;i++){ m.cx(-.72+i*.24,.35,-.65,.08,1.1,.3,'#7d868e','metal'); m.cx(-.72+i*.24,.35,.65,.08,1.1,.3,'#7d868e','metal'); } for(const x of[-.5,0,.5]){ m.cil(x,1.6,0,.09,.7,'#a4502f'); for(let k=0;k<3;k++)m.cil(x,1.7+k*.2,0,.17,.07,'#a4502f'); m.f('esf',x,2.35,0,.16,.16,.16,'#e9edf0','metal'); } },
  eolica(m,c){ m.cil(0,0,0,.8,.25,'#9aa3ab','reboco'); m.f('tronco',0,3,0,.5,6,.5,'#ffffff'); m.f('esf',0,6,-.2,.6,.6,.9,c); for(let i=0;i<3;i++)m._põe(new T.BoxGeometry(.3,2.8,.08),'liso','#f4f5f6',new T.Matrix4().makeRotationZ(i*2.094).multiply(new T.Matrix4().makeTranslation(0,1.5,0)).premultiply(new T.Matrix4().makeTranslation(0,6,-.65))); },
  cofre(m,c){ m.obj('combination_safe',-.5,0,0,Math.PI,2.9); m.obj('wooden_pallet',1.35,0,0,0,.9); for(let i=0;i<18;i++)m.obj('stack_of_cash_banknotes',.98+(i%3)*.36,.17+Math.floor(i/6)*.11,(i%6>2?.22:-.2),0,1.9); },
};

const criarCarro = (f, cor) => Obj.novo(f, cor);

/* ---------- árvores ---------- */
function arvore(m, x, z, s = 1, tipo = 1) { const r = semente(x * 31 + z); if (tipo) { m.obj(r() < .55 ? 'coconut_palm_tree' : 'date_palm_tree', x, 0, z, r()*6, s*(.85+r()*.3)); return; }
  m.f('tronco', x, 1.3*s, z, .5*s, 2.6*s, .5*s, '#6b4f38'); const c = ['#3f7a35','#4b8a3b','#5a9743','#356b31']; for (let i=0;i<6;i++) { const a=i*1.05+r(), d=i?.95*s:0; m.f('copa', x+Math.cos(a)*d, (3.2+r()*1.3)*s, z+Math.sin(a)*d, (2+r()*.8)*s, (1.8+r()*.6)*s, (2+r()*.8)*s, c[r()*4|0], 'folha', 0, r()*6); } }

/* ---------- CIDADE ---------- */
const LOTES = []; [-90,-210].forEach(z0 => { for (let i=0;i<5;i++) LOTES.push({x:-112+i*56, z:z0-34, r:0}); for (let i=0;i<5;i++) LOTES.push({x:-112+i*56, z:z0+34, r:Math.PI}); });
const LOTE_W = 46, LOTE_D = 46;
const noLote = (i, x, z) => { const l = LOTES[i], s = l.r ? -1 : 1; return [l.x + s*x, l.z + s*z]; };
/* altura do chão em cada lugar: calçada, rua, piso da loja */
const CHAO = []; const chaoRet = (x,z,w,d,h) => CHAO.push([x-w/2,x+w/2,z-d/2,z+d/2,h]);
function chao(x, z) { if (x > 1000) return 0; let h = -.1; for (const c of CHAO) if (c[4] > h && x > c[0] && x < c[1] && z > c[2] && z < c[3]) h = c[4]; if (x*x+(z-14)*(z-14) < 30 && h < .1) h = .1; for (let i = 0; i < LOTES.length; i++) { const l = LOTES[i], s = l.r ? -1 : 1, a = (x-l.x)*s, b = (z-l.z)*s; if (Math.abs(a) < 23 && Math.abs(b) < 23) { h = Math.max(h,.04); if (Lotes.v[i]?.e?.b[0] && Math.abs(a) < 21 && b > -19 && (b < 10 || Math.abs(a) < 4 && b < 20.5)) h = .1; break; } } return h; }
const PUBL = {}; /* prédios de serviço: posição da porta */
const ORDEM_PUBL = ['hotel','clinica','restaurante','mercado','roupas','academia','posto','concessionaria','prefeitura','corretora','estudio','usina'];
const PONTOS = {porto:[182,-52], casa:[-128,62], centro:[0,14], praia:[40,88]};
function ruas(m) {
  const via = (x, z, w, d) => { chaoRet(x,z,w,d,.02); m.cx(x, -.18, z, w, .2, d, '#4a4d52', 'asfalto', .09); };
  via(0,-90,336,14); via(0,0,336,14); via(0,70,336,14); via(0,-210,336,14); via(-161,-70,14,266); via(161,-70,14,266); via(0,35,12,56); via(182,-90,40,12);
  const fx = '#e9e4d2'; for (let x=-148;x<150;x+=8) for (const z of [-210,-90,0,70]) if (Math.abs(x) > 8 || z < -80) m.cx(x,.022,z,3.6,.012,.18,z?'#f0c542':fx); for (let z=-198;z<60;z+=8) for (const x of [-161,161]) if (Math.abs(z)>8 && Math.abs(z+90)>8) m.cx(x,.022,z,.18,.012,3.6,'#f0c542');
  for (const [x,z,v] of [[-151,0,1],[151,0,1],[-151,-90,1],[151,-90,1],[-151,-210,1],[151,-210,1],[0,-90,1],[0,-210,1],[9,0,1],[-9,0,1],[0,9,0],[0,61,0],[-151,70,1],[151,70,1]]) for (let k=-5;k<=5;k+=1.25) v ? m.cx(x,.026,z+k,2.6,.012,.6,'#f4f4f0') : m.cx(x+k,.026,z,.6,.012,2.6,'#f4f4f0');
  const cal = (x,z,w,d) => { chaoRet(x,z,w,d,.14); m.cx(x,-.1,z,w,.24,d,'#c9c6bf','piso',.5); };
  cal(0,-219,304,4); cal(0,-201,304,4); cal(-152,-150,4,98); cal(152,-150,4,98); cal(0,-99,304,4); cal(0,-81,304,4); cal(0,-9.5,304,5); cal(-79,9.5,146,5); cal(79,9.5,146,5); cal(-79,61,146,4); cal(79,61,146,4); cal(0,79.5,304,5); for (const s of [-1,1]) { cal(s*152,-45,4,68); cal(s*152,35,4,48); cal(s*8,35,4,46); cal(s*170,-70,4,264); }
}
function predioServico(m, k, x, z, r) { const t = TIPOS[k] || {cor:0xb08a4a, nome:'Prefeitura'}, c = '#' + t.cor.toString(16).padStart(6,'0'); m.em(x, 0, z, r);
  m.cx(0,-.05,0,34,.14,22,'#d8d5cd','piso',.5); chaoRet(x,z,34,22,.09); if (k === 'prefeitura') chaoRet(x,z+(r?-5:5),14,2,.4);
  if (k === 'posto') { m.cx(0,5,3,24,.7,11,'#f7f7f5'); m.cx(0,5.05,8.55,24.1,.6,.1,c,'brilho'); m.cx(0,4.95,3,22,.06,9,'#fff8e0','brilho'); for (const X of [-8,8]) { m.cx(X,0,3,.6,5,.6,'#e9edf0'); } for (const X of [-6,0,6]) { m.em(X,0,3); MOVEL.bomba(m,c); m.sai(); colisor(x+(r?-X:X), z+(r?-3:3), 2.2, 1.2, 2); } m.cx(0,0,-6.5,22,4,7,'#f1efe9','reboco'); m.cx(0,.3,-2.95,18,2.9,.1,'#8fb8cc','espelho'); m.cx(0,4,-6.5,22.6,.5,7.6,c); }
  else if (k === 'prefeitura') { m.cx(0,0,-3,28,.8,15,'#d9d2c4','reboco'); m.cx(0,.8,-5,25,8,10,'#efe6d2','fachC',.14); for (let i=0;i<6;i++) { m.cil(-10+i*4,.8,2.4,.5,6.6,'#f7f2e6','reboco'); } m.cx(0,7.4,.6,26,1,5,'#e6dcc6','reboco'); m._põe(new T.CylinderGeometry(.1,15,3.4,4,1),'reboco','#d9caa9',new T.Matrix4().makeRotationY(Math.PI/4).premultiply(new T.Matrix4().makeScale(1.22,1,.36)).setPosition(0,10.1,-2)); m.f('esf',0,11,-5,6,6,6,'#2f7f78','metal'); m.cil(0,13.5,-5,.12,4,'#e0b23a','metal'); m.cx(0,0,5,14,.4,2,'#d9d2c4'); }
  else if (k === 'usina') { m.cx(-5,0,-4,20,7,11,'#e3e6e4','tijolo',.5); m.cx(-5,7,-4,20.6,.6,11.6,c); m.cx(-5,.4,1.55,14,4.4,.12,'#8fb8cc','espelho'); for (const X of [9,13.5]) { m.f('tronco',X,6,-5,5,12,5,'#d5d9d6','reboco'); m.f('anel',X,11.6,-5,3.6,3.6,3,c,'liso',Math.PI/2); } for (const X of [8,13]) { m.em(X,0,3); MOVEL.trafo(m,c); m.sai(); } }
  else if (k === 'clinica') { m.obj('hospital_building',0,.05,-3,0,.56); m.cx(0,.05,8,5,.05,3.4,c); m.cx(0,3.3,7.6,6,.2,3,c); for (const X of [-2.8,2.8]) m.cil(X,.05,8.9,.09,3.3,'#e9edf0','metal'); }
  else { const alt = {hotel:22,corretora:26,estudio:13,clinica:12,roupas:8.5}[k] || 7, f = {hotel:'fachA',corretora:'fachB',estudio:'fachB',clinica:'fachC',roupas:'fachC'}[k];
    const cb = {hotel:'#e7d9c3',corretora:'#9fb6c8',estudio:'#7d7a9c',clinica:'#eef3f3',mercado:'#efece2',restaurante:'#b5654a',academia:'#50565e',roupas:'#f0dfe4',concessionaria:'#eceff1'}[k] || '#ddd';
    m.cx(0,0,-2.5,30,4.6,14,cb, k==='restaurante'?'tijolo':'reboco',.4); if (alt > 8) m.cx(0,4.6,-3,28,alt-4.6,12.6,cb,f,.075); else m.cx(0,4.6,-2.5,30.4,alt-4.6,14.4,cb,'reboco'); m.cx(0,alt,-3,(alt>8?28.6:31),.6,(alt>8?13.2:15),'#8d949a','reboco'); m.cx(6,alt+.6,-5,4,1.8,3,'#c4cad0','metal'); m.cx(-7,alt+.6,-3,2.4,1.2,2.4,'#aab2ba','metal');
    m.cx(0,.25,4.56,26,3.3,.12,'#7ea3b6','espelho'); for (let i=0;i<8;i++) m.cx(-13+i*3.71,.2,4.64,.14,3.4,.1,'#e9edf0','metal'); m.cx(0,.1,4.7,3.4,3.1,.1,'#223039','espelho'); m.cx(0,3.75,5.6,28,.18,2.2,c); for (let i=0;i<14;i++) m.cx(-13+i*2,3.3,6.68,1,.5,.06,i%2?'#ffffff':c); m.cx(0,3.7,5.6,27,.04,1.6,'#fff4d6','brilho');
    if (k === 'restaurante') for (const X of [-10,10]) { m.em(X,.1,8.2); MOVEL.mesa(m,c); m.sai(); } if (k === 'mercado') for (const X of [-9,9]) m.obj('market_stall',X,.1,7.9,0,1.2); if (k === 'concessionaria') { m.obj('blue_suv',-9.5,.1,8,.5); m.obj('off_road_4x4_vehicle',9.5,.1,8,-.5); m.obj('cafe_racer_motorcycle',5.4,.1,8,.3); } if (k === 'academia') { m.em(-10,.1,8); MOVEL.halteres(m,c); m.sai(); } }
  m.obj('wheeled_trash_bin',-15.6,.08,8.6,.3); m.obj('park_bench',15.2,.08,9.2,0);
  m.sai(); const s = r ? -1 : 1; if (k === 'posto') colisor(x, z-s*6.5, 22, 7, 5); else if (k === 'usina') { colisor(x-s*5, z-s*4, 20, 11, 8); colisor(x+s*11.5, z-s*5, 9, 5, 12); } else colisor(x, z-s*2.5, k==='clinica'?27:30, k==='clinica'?18:14.4, 9);
  const p = placa(t.nome, 13, 1.7, c); p.position.set(x, k==='posto'?4.75:k==='prefeitura'?7.9:k==='clinica'?4.4:5.6, z + s*(k==='prefeitura'?3.15:k==='posto'?-2.85:k==='clinica'?9.2:4.85)); if (k==='posto') p.position.set(x,5.35,z+s*8.62); p.rotation.y = r; cena.add(p);
  PUBL[k] = [x, z + s * (k==='posto'?6.4:k==='prefeitura'?6.8:7.2)]; }
let pocas; const luzes = [];
function criarCidade() { const m = new Malha();
  m.cx(0,-.6,-140,700,.5,480,'#76905a','grama',.12); m.cx(0,-.55,93,700,.5,26,'#e6d3a4','reboco',.1); m._põe(new T.BoxGeometry(700,.5,40),'reboco','#dcc692',new T.Matrix4().makeRotationX(.06).setPosition(0,-1.45,125)); ruas(m);
  ORDEM_PUBL.forEach((k,i)=>{ const n = i < 6; predioServico(m, k, n ? -125+i*50 : [-125,-78,-30,30,78,125][i-6], n ? -23.5 : 23.5, n ? 0 : Math.PI); });
  const r = semente('cidade');
  /* quarteirão residencial e prédios entre o Centro e a Orla */
  const cores = ['#e8d9c0','#d9b99a','#c9d3d8','#efe7dc','#c98f72','#a9bfc4','#e3c9a8'];
  for (const [x,e] of [[-100,1],[-82,1.12],[-46,1],[46,1.1],[84,1],[102,1.15],[136,1]]) { m.obj('brick_apartment_building',x,0,47,0,e); colisor(x,47,15.8*e,12.2*e,20); }
  for (const [x,w,h,f] of [[-132,20,21,'fachA'],[-64,17,34,'fachB'],[-22,18,24,'fachA'],[24,18,28,'fachC'],[65,17,40,'fachB'],[119,15,30,'fachC']]) { const c = cores[r()*7|0]; m.cx(x,0,48,w,3.4,13,'#b8b2a8','reboco'); m.cx(x,3.4,48,w-.6,h,12.4,c,f,.08); m.cx(x,3.4+h,48,w,.7,13,'#9aa0a5','reboco'); for (let y=6.5;y<h;y+=3.2) for (const X of [-w*.27,w*.27]) { m.cx(x+X,y,54.5,w*.3,.14,1.3,'#ece9e2'); m.cx(x+X,y+.14,55.1,w*.3,.8,.05,'#9fc3d2','vidro'); } m.cx(x+2,4.1+h,47,4,2,4,'#b9c0c6','reboco'); m.cx(x,.2,54.6,4,2.7,.1,'#26323b','espelho'); m.cx(x,3,55.4,5,.2,2,'#5b6269'); colisor(x,48,w,13,20); }
  const pr = placa('Residencial Aurora', 9, 1.1, '#5b4636'); pr.position.set(-128,3.9,54.75); cena.add(pr);
  /* linha do horizonte */
  for (let i=0;i<64;i++) { const lado = i % 3, x = lado===0 ? -232-r()*100 : lado===1 ? 222+r()*110 : -300+r()*600, z = lado===2 ? -330-r()*60 : -310+r()*350, w=14+r()*14, h=16+r()*(lado===2?70:48), f=['fachA','fachB','fachC'][r()*3|0]; m.cx(x,0,z,w,h,w*.8,cores[r()*7|0],f,.07); if (i%8===0) m.obj('glass_skyscraper_tower',x+24,0,z-8,r()*6,.3+r()*.14); if (i%8===4) m.obj('modern_office_skyscraper',x-20,0,z-6,r()*6,.3+r()*.12); if (r()<.4) m.cx(x,h,z,w*.6,6,w*.5,'#aab2ba','reboco'); }
  /* porto */
  m.cx(196,-.05,-42,48,.12,66,'#9aa0a5','reboco',.2); chaoRet(196,-42,48,66,.07); chaoRet(0,93,700,26,-.05); m.obj('industrial_metal_warehouse',206,0,-52,-Math.PI/2,.72); colisor(206,-52,22,29,9); m.obj('container_truck',184,0,-20,.2); colisor(184,-20,3.4,13,5); m.obj('forklift',188,.05,-62,-1.2); for (const [x,z] of [[186,-66],[188.5,-67],[186,-38]]) m.obj('wooden_pallet',x,.05,z,x,1.2); for (const z of [-60,-56,-48,-44]) m.obj('traffic_cone',179,.05,z); const ct=['#b5472f','#2f6f9f','#d9a02b','#3b7d4f']; for (let i=0;i<12;i++) { const x=196+(i%4)*7, z=-22+(i%3)*4, y=i>8?2.6:0; m.cx(x,y,z,6.2,2.5,2.5,ct[r()*4|0],'pintura'); for(let k=-2;k<3;k++) m.cx(x+k*1.2,y+.1,z+1.27,.1,2.3,.04,'#0002' && '#6d3527'); if(!y) colisor(x,z,6.2,2.5,3); }
  const pp = placa('Porto de Cargas', 11, 1.6, '#173247'); pp.position.set(194.6,8.2,-52); pp.rotation.y=-Math.PI/2; cena.add(pp);
  /* praça central e calçadão */
  m.cil(0,-.02,14,5.5,.12,'#d9cdb4','piso'); m.obj('stone_garden_fountain',0,.08,14,0,3); colisor(0,14,4,4,1.5);
  for (let x=-140;x<=140;x+=20) { arvore(m,x+4,85.5,1.05+r()*.3,1); if (Math.abs(x)>12) arvore(m,x,60,.75,1); }
  for (let i=0;i<5;i++) for (const z of [-99,-81]) { arvore(m,-140+i*56+(z===-99?0:0),z,.85); } for (const x of [-100,-50,50,100]) { arvore(m,x,-10,.8); } for (const x of [-101,-54,54,101]) arvore(m,x,10,.8);
  for (let i=0;i<70;i++) { const x=-300+r()*600, z=-276-r()*30; if (r()<.9) arvore(m,x,z,1.2+r()*.9,0); }
  for (const x of [-175,175]) for (let z=-262;z<-104;z+=13) arvore(m,x,z,1.1); for (let x=-135;x<=135;x+=15) arvore(m,x,-150,.85,0); for (const x of [-140,-84,-28,28,84,140]) for (const z of [-219,-201]) arvore(m,x,z,.85);
  /* postes, bancos, guarda-sóis */
  for (let x=-140;x<=140;x+=28) for (const [z,s] of [[-202.4,-1],[-217.6,1],[-82.4,-1],[-97.6,1],[-7.6,1],[62.6,1],[77.6,-1]]) { if (Math.abs(x)<9) continue; colisor(x,z,.3,.3,2.9); m.cil(x,0,z,.09,6,'#39424a','metal'); m.cx(x,5.95,z+s*.9,.14,.1,1.9,'#39424a','metal'); m.cx(x,5.86,z+s*1.7,.35,.08,.7,'#fff0c4','brilho'); luzes.push([x,z+s*2]); }
  { const tx = textura(tela(128,128,(g,w)=>{ const r=g.createRadialGradient(64,64,2,64,64,64); r.addColorStop(0,'#ffd48a'); r.addColorStop(.5,'#8a5f2a'); r.addColorStop(1,'#000'); g.fillStyle=r; g.fillRect(0,0,w,w); }),false); pocas = new T.InstancedMesh(new T.PlaneGeometry(19,19).rotateX(-Math.PI/2), new T.MeshBasicMaterial({map:tx, blending:T.AdditiveBlending, transparent:true, depthWrite:false, fog:false}), luzes.length); luzes.forEach(([x,z],i) => pocas.setMatrixAt(i, new T.Matrix4().makeTranslation(x,.09,z))); pocas.frustumCulled = false; cena.add(pocas); }
  for (let x=-120;x<=120;x+=24) { m.obj('park_bench',x,.02,81.6,Math.PI,1); m.obj('patio_umbrella',x+9,-.3,97,x,1.25,['#ff8a80','#ffe082','#80b4ff','#a5e6a0'][Math.abs(x/24)%4]); m.cx(x+11,.1,97,.8,.25,2,'#ffffff'); m.cx(x+7,.1,97,.8,.25,2,'#ffffff'); }
  for (const [,x,z,g] of PARADAS) { m.obj('bus_stop_shelter',x,.02,z,g,1); m.cil(x+(Math.abs(x)>165?0:2.4),0,z+(Math.abs(x)>165?2.4:0),.05,2.9,'#39424a','metal'); m.cx(x+(Math.abs(x)>165?0:2.4),2.5,z+(Math.abs(x)>165?2.4:0),.06,.62,.5,'#1746a8','brilho'); m.cx(x+(Math.abs(x)>165?0:2.4),2.66,z+(Math.abs(x)>165?2.4:0),.075,.26,.34,'#ffffff','brilho'); m.cx(x+(Math.abs(x)>165?0:2.4),2.56,z+(Math.abs(x)>165?2.4:0),.075,.06,.34,'#ffd21f','brilho'); }
  for (const [x,z] of [[-14,-11],[14,11],[-14,61],[14,79]]) m.obj('post_street_clock',x,.02,z,0,1); for (const [x,z] of [[-100,-18],[0,-24],[100,-18],[-53,30],[54,30]]) m.obj('green_metal_dumpster',x,0,z,x,1);
  for (const [x,z] of [[-30,82],[18,82],[96,82],[-9.500,18],[10,24]]) m.obj('street_food_cart',x,.02,z,x,1); for (let i=0;i<16;i++) m.obj('city_pigeon',-5+r()*10,.1,8+r()*13,r()*6,1); m.obj('golden_retriever_dog',4,.1,20,2.2); m.obj('german_shepherd_dog',-62,.02,82,1);
  m.obj('romanesque_church',-192,0,20,Math.PI/2,1); m.obj('town_clock_tower',-190,0,46,Math.PI/2,1); m.obj('red_lighthouse',150,-.6,106,0,1); for (let i=0;i<7;i++) { m.obj('family_house',-192,0,-140+i*20,Math.PI/2,1.1); } for (const [x,z,g] of [[-60,170,1],[40,200,2.4],[120,160,4],[-150,220,.4]]) m.obj('white_sailboat',x,-1.4,z,g,1.2);
  /* canteiros floridos na beira da calçada */
  const flores = ['#e0457b','#f4c430','#ffffff','#e2762b','#8a3fd1','#e3262e']; const canteiro = (x,z,w,d) => { m.cx(x,0,z,w,.42,d,'#d9d2c4','reboco'); m.cx(x,.42,z,w-.16,.06,d-.16,'#5b4030'); const n = Math.round(w*d*6); for (let i=0;i<n;i++) { const a = x+(r()-.5)*(w-.35), b = z+(r()-.5)*(d-.35), h = .1+r()*.14; m.f('mini',a,.52,b,.3,.26,.3,r()<.5?'#4b8a3b':'#3f7a35','folha',0,i); m.f('mini',a,.6+h,b,.16,.13,.16,flores[r()*6|0],'liso',0,i); } colisor(x,z,w,d,.6); };
  for (const x of [-140,-112,-88,-38,38,88,112,140]) for (const z of [-7.7,7.7]) if (!(z > 0 && (Math.abs(x) === 88 || x === -112 || x === -140))) canteiro(x,z,3.4,.8); for (const x of [-112,-70,-16,16,70,112]) for (const z of [-82.6,-97.4,-202.6,-217.4]) canteiro(x,z,3,.8); for (const s of [-1,1]) for (const z of [24,34,44]) canteiro(s*11.6,z,1.2,3.6);
  /* casas do oeste: caminho, jardim e caixa de correio */ for (let i=0;i<7;i++) { const z = -140+i*20; m.cx(-179.6,-.04,z,15,.1,1.8,'#d8cfbd','piso',.5); m.obj('rural_metal_mailbox',-174.4,0,z+1.7,Math.PI/2,1); canteiro(-183.6,z+3.2,1.1,2.6); canteiro(-183.6,z-3.2,1.1,2.6); arvore(m,-179,z+7,.7,i%2); }
  /* lazer na Orla */ m.obj('playground_slide',8,-.05,88,2.4,1.15); m.obj('charcoal_kettle_grill',-18,-.05,90,.4,1); m.obj('charcoal_kettle_grill',50,-.05,91,-.4,1); for (const x of [-72,24,112]) for (let k=0;k<3;k++) m.obj('roadster_bicycle',x+k*.8,.14,81.2,0,1);
  /* quiosques */ for (const x of [-52,64]) { m.cx(x,0,90,6,1.1,4,'#8a6544','madeira'); for(const a of[-2.8,2.8])for(const b of[-1.8,1.8])m.cil(x+a,0,90+b,.1,3,'#6b4d33'); m.f('cone',x,3.6,90,10,1.8,8,'#c9a96a','madeira'); colisor(x,90,6,4,2); }
  /* bandeiras dos bairros */ for (const b of BAIRROS) { m.cil(b[1],0,b[2],2.4,.18,'#e9edf0','piso'); m.cil(b[1],0,b[2],.1,8,'#c9ced2','metal'); }
  const g = m.fim(); g.traverse(o => { o.matrixAutoUpdate = false; }); cena.add(g); Obj.montar();
  /* mar */ const nt = textura(tela(256,256,(c,w,h)=>{ const im=c.createImageData(w,h), H=(x,y)=>{ let v=0; for (const [a,b,k] of [[1,2,1],[3,1,.6],[2,-3,.5],[5,4,.3],[-4,6,.25]]) v+=Math.sin((x*a+y*b)*Math.PI*2/256+a)*k; return v; }; for(let y=0;y<h;y++)for(let x=0;x<w;x++){ const i=(y*w+x)*4; im.data[i]=128+(H(x-1,y)-H(x+1,y))*220; im.data[i+1]=128+(H(x,y-1)-H(x,y+1))*220; im.data[i+2]=255; im.data[i+3]=255; } c.putImageData(im,0,0); }),true,false); nt.repeat.set(60,22);
  mar = new T.Mesh(new T.PlaneGeometry(1400,500), new T.MeshStandardMaterial({color:'#1f7f95',roughness:.12,metalness:.35,normalMap:nt,normalScale:new T.Vector2(.5,.5)})); mar.rotation.x=-Math.PI/2; mar.position.set(0,-1.15,356); cena.add(mar);
  /* limites */ colisor(0,-268,700,4,9); colisor(0,112,700,4,1); colisor(-206,-90,4,440,9); colisor(222,-90,4,440,9); colisor(180,-185,4,170,9); colisor(196,-100,50,4,9); colisor(200,-6,42,4,9); colisor(180,55,4,120,9);
}

/* ---------- CÉU, SOL E HORA DO DIA ---------- */
let pmrem, cenaCeu, _ultEnv = -1;
function criarCeu() {
  const mt = new T.ShaderMaterial({side:T.BackSide, depthWrite:false, fog:false, uniforms:{uS:{value:V3(0,1,0)},uT:{value:0},uTopo:{value:new T.Color()},uBase:{value:new T.Color()},uSol:{value:new T.Color()},uNoite:{value:0}},
    vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader:`varying vec3 d;uniform vec3 uS,uTopo,uBase,uSol;uniform float uT,uNoite;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(uBase,uTopo,pow(y,.55));float s=max(dot(v,uS),0.);c+=uSol*(pow(s,6.)*.18+pow(s,60.)*.35+smoothstep(.9994,.9998,s)*6.);
      if(v.y>.02){vec2 p=v.xz/(v.y+.12);float k=smoothstep(.5,.82,fb(p*1.1+uT*.006));vec3 nu=mix(uBase*1.05,vec3(1.),.55*(1.-uNoite))*(1.-uNoite*.75);c=mix(c,nu,k*.75*smoothstep(.02,.2,v.y));c+=uNoite*step(.9975,h(floor(v.xz/(v.y+.3)*170.)))*(1.-k)*.8;}
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`});
  ceu = new T.Mesh(new T.SphereGeometry(10,32,16), mt); ceu.frustumCulled = false; ceu.renderOrder = -1; cena.add(ceu);
  sol = new T.DirectionalLight(0xffffff, 3); sol.castShadow = true; sol.shadow.mapSize.set(2048,2048); const c = sol.shadow.camera; c.left=c.bottom=-42; c.right=c.top=42; c.near=1; c.far=220; sol.shadow.bias=-.0004; sol.shadow.normalBias=.03; cena.add(sol, sol.target); farol = new T.SpotLight(0xffe9c0, 0, 46, .55, .6, 1.1); cena.add(farol, farol.target);
  ambiente = new T.HemisphereLight(0xcfe6ff, 0x8a7a5c, .7); cena.add(ambiente); cena.fog = new T.Fog(0xbfd6e4, 120, 420);
  pmrem = new T.PMREMGenerator(ren); cenaCeu = new T.Scene();
}
const DIA = 960; /* um dia do jogo = 16 minutos; 72% dele é dia claro */
const hora = () => { const t = (Date.now()/1000 % DIA)/DIA; return t < .72 ? 6 + t/.72*12 : (18 + (t-.72)/.28*12) % 24; };
const eNoite = () => { const h = hora(); return h < 5.7 || h > 18.3; };
const PAL = [[0,'#05091a','#0f1a33'],[5,'#0b1533','#2a3452'],[6.2,'#3f6aa5','#f2b28a'],[8,'#2f7cc9','#cfe3ee'],[12,'#2571c4','#c6dfee'],[16,'#2f78c2','#dbe3e2'],[17.6,'#4f6ba3','#ffb070'],[18.6,'#1c2650','#c86a5a'],[20,'#070d22','#18233f'],[24,'#05091a','#0f1a33']];
const _a = new T.Color(), _b2 = new T.Color();
function atualizarCeu(alvo, t, hf) { const h = hf ?? hora(); let i = 0; while (h > PAL[i+1][0]) i++; const f = (h-PAL[i][0])/(PAL[i+1][0]-PAL[i][0]), u = ceu.material.uniforms;
  u.uTopo.value.copy(_a.set(PAL[i][1])).lerp(_b2.set(PAL[i+1][1]), f); u.uBase.value.copy(_a.set(PAL[i][2])).lerp(_b2.set(PAL[i+1][2]), f); u.uT.value = t;
  const a = (h-6)/12*Math.PI, dia = lim(Math.sin(a)*4+.35, 0, 1), d = V3(Math.cos(a)*.85, Math.max(Math.sin(a), .08), .42).normalize(); u.uS.value.copy(h>5.5&&h<18.5 ? d : V3(0,-1,0)); u.uNoite.value = 1-dia;
  const lua = V3(-.4,.8,.45).normalize(), dir = dia > .02 ? d : lua, quente = lim(Math.sin(a)*2.2,0,1); u.uSol.value.set('#ff9a50').lerp(_a.set('#fff3dc'), quente);
  sol.color.copy(u.uSol.value); if (dia <= .02) sol.color.set('#8fa8e0'); sol.intensity = dia > .02 ? 3.1*dia : 1.3; pocas.material.opacity = lim((.55-dia)*1.3,0,.62); pocas.visible = dia < .55; const gx = Math.round(alvo.x/2)*2, gz = Math.round(alvo.z/2)*2; sol.target.position.set(gx,0,gz); sol.position.set(gx+dir.x*90, dir.y*90, gz+dir.z*90);
  ambiente.intensity = mist(1.7,.6,dia); ambiente.color.set('#7f95d6').lerp(_a.set('#d6e8fa'), dia); cena.fog.color.copy(u.uBase.value); const em = lim(1.25-dia*1.4,0,1.1); MAT.fachA.emissiveIntensity = MAT.fachB.emissiveIntensity = MAT.fachC.emissiveIntensity = em;
  if (Interior.a && Jogo.ini && !Jogo.criando) { const s = Interior.a; sol.color.set('#fff6e6'); sol.intensity = 1.7; sol.target.position.set(s.cx,0,s.cz); sol.position.set(s.cx+16, 60, s.cz+26); ambiente.intensity = 2.7; ambiente.color.set('#fffaf2'); pocas.visible = false; }
  mar.material.normalMap.offset.set(t*.012, t*.02); const fase = Math.floor(h*1.5); if (fase !== _ultEnv) { _ultEnv = fase; const v = ceu.parent; cenaCeu.add(ceu); const rt = pmrem.fromScene(cenaCeu, 0, .1, 50); v.add(ceu); if (cena.environment) cena.environment.dispose?.(); cena.environment = rt.texture; for (const k in MAT) if ('envMapIntensity' in MAT[k]) MAT[k].envMapIntensity = .55; } }
function iniciar3D(canvas) {
  ren = new T.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'}); ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = .82;
  cena = new T.Scene(); cam = new T.PerspectiveCamera(60, 1, .15, 900); criarMateriais(); geos(); criarCeu(); criarCidade(); ajustarTela(); addEventListener('resize', ajustarTela); }
function ajustarTela() { if (document.activeElement?.tagName === 'INPUT' && matchMedia('(pointer:coarse)').matches) return; Tela.medir(); const w = Tela.w, h = Tela.h; ren.setPixelRatio(Math.min(devicePixelRatio || 1, Q.alto ? 1.75 : 1)); ren.setSize(w, h, false); cam.aspect = w/h; cam.fov = w < h ? 72 : h < 520 ? 52 : 56; cam.updateProjectionMatrix(); if (sol.castShadow !== Q.alto) { sol.castShadow = Q.alto; for (const k in MAT) MAT[k].needsUpdate = true; } }

/* TELA: o jogo é sempre deitado. Se o celular está em pé, giramos tudo 90 graus. */
const Tela = {w:1, h:1, gira:false, medir() { const W = innerWidth, H = innerHeight, toque = matchMedia('(pointer:coarse)').matches; this.gira = toque && H > W; this.w = this.gira ? H : W; this.h = this.gira ? W : H; const a = $('app'), s = a.style; s.width = this.w+'px'; s.height = this.h+'px'; s.transform = this.gira ? `rotate(90deg) translateY(-${W}px)` : ''; s.setProperty('--vh', this.h/100+'px'); s.setProperty('--vw', this.w/100+'px'); a.classList.toggle('baixo', this.h < 540); a.classList.toggle('largo', this.w > 900 && this.h >= 540); },
  ponto(e) { return this.gira ? {x:e.clientY, y:innerWidth-e.clientX} : {x:e.clientX, y:e.clientY}; } };
/* paredes giradas: cada objeto pronto (banco, carro parado, árvore...) ganha a sua sozinho */
const colisorGirado = (x, z, w, d, r, h, g) => COLS.push({x, z, a:w/2, b:d/2, s:Math.sin(r), k:Math.cos(r), h, g, gira:1, x1:x-Math.hypot(w,d)/2, x2:x+Math.hypot(w,d)/2, z1:z-Math.hypot(w,d)/2, z2:z+Math.hypot(w,d)/2});
function sairDoGirado(p, c, r) { const dx = p.x-c.x, dz = p.z-c.z, u = dx*c.k-dz*c.s, v = dx*c.s+dz*c.k, A = c.a+r, B = c.b+r; if (Math.abs(u) >= A || Math.abs(v) >= B) return; let nu = u, nv = v; if (A-Math.abs(u) < B-Math.abs(v)) nu = Math.sign(u||1)*A; else nv = Math.sign(v||1)*B; p.x = c.x+nu*c.k+nv*c.s; p.z = c.z-nu*c.s+nv*c.k; p.bateu = true; }
/* empurra um círculo para fora das paredes */
function colidir(p, r, y = 0) { for (const c of COLS) { if (y > c.h - .3 || p.x < c.x1-r || p.x > c.x2+r || p.z < c.z1-r || p.z > c.z2+r) continue; if (c.gira) { sairDoGirado(p, c, r); continue; } const x = lim(p.x, c.x1, c.x2), z = lim(p.z, c.z1, c.z2), dx = p.x-x, dz = p.z-z, d2 = dx*dx+dz*dz; if (d2 >= r*r) continue;
    if (d2 > 1e-6) { const d = Math.sqrt(d2); p.x = x+dx/d*r; p.z = z+dz/d*r; } else { const e = [p.x-c.x1, c.x2-p.x, p.z-c.z1, c.z2-p.z], i = e.indexOf(Math.min(...e)); if (i===0) p.x=c.x1-r; else if (i===1) p.x=c.x2+r; else if (i===2) p.z=c.z1-r; else p.z=c.z2+r; } p.bateu = true; } }
