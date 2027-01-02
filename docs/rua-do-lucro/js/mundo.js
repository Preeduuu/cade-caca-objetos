/* MUNDO.JS — tudo que é cenário 3D: materiais, céu, prédios, ruas, árvores e carros.
   A ideia central é a classe Malha: junta milhares de pecinhas num só objeto, por isso roda no celular. */
const T = THREE;
const V3 = (x, y, z) => new T.Vector3(x, y, z);
/* iPhone e iPad: o Safari fecha a página que passa do limite de memória, então lá tudo é carregado em versão menor */
const APPLE = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.platform||'') && navigator.maxTouchPoints > 1 || /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);
/* n = nível do gráfico: 0 bonito, 1 tela um pouco menor, 2 sem sombra, 3 cidade mais curta, 4 o mais leve de todos. Sozinho, o jogo desce e sobe de nível (Desempenho, em main.js) */
const Q = {n:0, alto:true, leve:/[?&]leve/.test(location.search) || APPLE && navigator.maxTouchPoints > 1 || (navigator.deviceMemory||8) <= 3};
/* caiu sozinho da última vez? volta no gráfico leve (main.js marca e desmarca "aberto") */
try { const t = +localStorage.getItem('rdl:aberto'); if (t && Date.now()-t < 20*6e4) { Q.caiu = true; Q.leve = true; Q.alto = false; Q.fixo = true; } } catch {}
/* depois que a placa de vídeo recebe os dados, a cópia do processador pode ir embora */
/* o que está atrás da câmera e longe não vai para a placa de vídeo (árvores e objetos). Refaz a lista quando o jogador vira */
const Vista = {x:0, z:0, y:9, s:0, c:0, todos:true, ve(x, z) { if (this.todos) return true; const a = x-this.x, b = z-this.z, d = Math.hypot(a,b); return d < 24 || -(a*this.s+b*this.c) > .22*d; },
  quadro(p, yaw, fixa) { const g = Math.abs(Math.atan2(Math.sin(yaw-this.y),Math.cos(yaw-this.y))); this.x = p.x; this.z = p.z; if (fixa) { if (!this.todos) { this.todos = true; Obj.cx = Arvores.cx = 1e9; } return; } if (g > .3 || this.todos) { this.todos = false; this.y = yaw; this.s = Math.sin(yaw); this.c = Math.cos(yaw); Obj.cx = Arvores.cx = 1e9; } } };
function solta() { this.array = null; }
let farol, cena, cam, ren, sol, ceu, ambiente, mar;
const COLS = []; /* paredes invisíveis: {x1,x2,z1,z2,h,g} — g é o grupo (lote) */
const colisor = (x, z, w, d, h = 5, g = '') => COLS.push({x1:x-w/2, x2:x+w/2, z1:z-d/2, z2:z+d/2, h, g});

/* ---------- texturas desenhadas em código ---------- */
function tela(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
const reduz = c => Q.leve && c.width > 512 ? tela(c.width/2, Math.round(c.height/2), (g,w,h) => g.drawImage(c,0,0,w,h)) : c;
function textura(c, rep = true, srgb = true) { c = reduz(c); const t = new T.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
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
  MAT.liso = std({}); MAT.reboco = std(arq('reboco2')); MAT.areia = std({map:tx.reboco, roughness:1}); MAT.tijolo = std(arq('tijolo')); MAT.piso = std({map:tx.piso, roughness:.35}); MAT.madeira = std({...arq('tabua'), roughness:.6}); MAT.cimento = std(arq('cimento')); MAT.pedra = std(arq('pedra')); MAT.granito = std({...arq('granilite'), roughness:.25});
  MAT.asfalto = std({map:tx.asfalto, roughness:.95}); MAT.grama = std({...arq('grama'), roughness:1}); MAT.metal = std({roughness:.28, metalness:.75}); MAT.pintura = std({roughness:.22, metalness:.35});
  MAT.vidro = new T.MeshStandardMaterial({vertexColors:true, roughness:.06, metalness:.25, transparent:true, opacity:.38, depthWrite:false});
  MAT.espelho = std({roughness:.08, metalness:.85});
  MAT.vidraca = std({roughness:.18, metalness:.2}); MAT.brilho = new T.MeshBasicMaterial({vertexColors:true}); MAT.folha = std({roughness:1, side:T.DoubleSide});
  const a = janela(4,4,.2), b = janela(6,4,.08), c = janela(3,4,.12);
  /* materiais limpos, só para o lado de dentro */
  MAT.lajota = std({map:tx.piso, roughness:.38}); MAT.taco = std({map:tx.madeira, roughness:.5}); MAT.parede = std({roughness:.95}); MAT.teto = new T.MeshBasicMaterial({vertexColors:true}); MAT.marmore = std({roughness:.22, map:textura(tela(512,512,(g,w,h) => { g.fillStyle='#fbfaf7'; g.fillRect(0,0,w,h); const r = semente('marmore'); for (let i=0;i<26;i++) { g.strokeStyle = `rgba(120,112,100,${.05+r()*.13})`; g.lineWidth = .6+r()*2.4; g.beginPath(); let x=r()*w, y=r()*h; g.moveTo(x,y); for (let k=0;k<6;k++) { x += r()*130-40; y += r()*130-40; g.lineTo(x,y); } g.stroke(); } g.strokeStyle='rgba(120,112,100,.35)'; g.lineWidth=2; for (const k of [0,256]) { g.strokeRect(k,0,256,256); g.strokeRect(k,256,256,256); } }))});
  MAT.fachA = std({...a, emissive:0xffffff, emissiveIntensity:0}); MAT.fachB = std({...b, emissive:0xffffff, emissiveIntensity:0, roughness:.4, metalness:.3}); MAT.fachC = std({...c, emissive:0xffffff, emissiveIntensity:0});
  materiaisArq();
}

/* ---------- MALHA: junta peças ---------- */
const GEO = {};
/* arbusto: nove ramos recortados em volta de uma bola. Custa menos triângulos que a bola facetada e parece planta */
function moita() { const r = semente('moita'), p = [], no = [], u = [], n = 9; for (let i=0;i<n;i++) { const fi = Math.acos(1-1.35*(i+.5)/n), th = i*2.4, d = V3(Math.sin(fi)*Math.cos(th),Math.cos(fi),Math.sin(fi)*Math.sin(th)), c = d.clone().multiplyScalar(.27), q = new T.Quaternion().setFromUnitVectors(V3(0,0,1), d.clone().add(V3((r()-.5)*.9,.25,(r()-.5)*.9)).normalize()), X = V3(.34,0,0).applyQuaternion(q), Y = V3(0,.34,0).applyQuaternion(q); for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]) { const v = c.clone().addScaledVector(X,a).addScaledVector(Y,b), s = v.clone().normalize(); s.y += .5; s.normalize(); p.push(v.x,v.y,v.z); no.push(s.x,s.y,s.z); u.push((a+1)/2,(b+1)/2); } } const g = new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setAttribute('normal',new T.Float32BufferAttribute(no,3)); g.setAttribute('uv',new T.Float32BufferAttribute(u,2)); return g; }
function geos() {
  GEO.cil = new T.CylinderGeometry(.5,.5,1,14); GEO.cone = new T.CylinderGeometry(0,.5,1,12); GEO.esf = new T.SphereGeometry(.5,14,10); GEO.tronco = new T.CylinderGeometry(.35,.5,1,8);
  /* versões leves para peças pequenas: ninguém vê a diferença e o celular agradece */ GEO.cilP = new T.CylinderGeometry(.5,.5,1,6); GEO.esfP = new T.IcosahedronGeometry(.5,1); GEO.esfM = new T.IcosahedronGeometry(.5,0); for (const g of [GEO.esfP,GEO.esfM]) { const p = g.attributes.position, n = g.attributes.normal; for (let i=0;i<p.count;i++) { _v.fromBufferAttribute(p,i).normalize(); n.setXYZ(i,_v.x,_v.y,_v.z); } }
  GEO.mini = new T.IcosahedronGeometry(.5,0); GEO.moita = moita(); GEO.anel = new T.TorusGeometry(.5,.09,8,20); GEO.cx = new T.BoxGeometry(1,1,1);
  const co = new T.IcosahedronGeometry(.5,2), p = co.attributes.position, r = semente('copa'), m = {};
  for (let i=0;i<p.count;i++) { const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(2)).join(); const s = m[k] ??= .78+r()*.42; p.setXYZ(i,p.getX(i)*s,p.getY(i)*s*.9,p.getZ(i)*s); } co.computeVertexNormals(); GEO.copa = co;
}
const _c = new T.Color(), _m = new T.Matrix4(), _n = new T.Matrix3(), _v = new T.Vector3(), _e = new T.Euler(), _q = new T.Quaternion(), _s = new T.Vector3();
/* lista de números que cresce sozinha: gasta um quarto da memória de uma lista comum */
class Lista { constructor() { this.a = new Float32Array(768); this.n = 0; } push(...v) { if (this.n+v.length > this.a.length) { const b = new Float32Array(Math.max(this.a.length*1.7|0, this.n+v.length)); b.set(this.a.subarray(0,this.n)); this.a = b; } for (let i=0;i<v.length;i++) this.a[this.n++] = v[i]; } }
class Malha {
  constructor(tag = '') { this.tag = tag; this.g = {}; this.pilha = [new T.Matrix4()]; }
  em(x, y, z, ry = 0) { this.pilha.push(this.pilha.at(-1).clone().multiply(new T.Matrix4().makeRotationY(ry).setPosition(x, y, z))); return this; }
  sai() { this.pilha.pop(); return this; }
  _b(m) { return this.g[m] ??= {p:new Lista(), n:new Lista(), c:new Lista(), u:new Lista()}; }
  _põe(geo, mat, cor, M, uv) { const b = this._b(mat), P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, I = geo.index; _m.multiplyMatrices(this.pilha.at(-1), M); _n.getNormalMatrix(_m); _c.set(cor);
    const n = I ? I.count : P.count; for (let i = 0; i < n; i++) { const k = I ? I.getX(i) : i; _v.fromBufferAttribute(P, k).applyMatrix4(_m); b.p.push(_v.x,_v.y,_v.z); _v.fromBufferAttribute(N, k).applyMatrix3(_n).normalize(); b.n.push(_v.x,_v.y,_v.z); b.c.push(_c.r,_c.g,_c.b); b.u.push(U ? U.getX(k)*(uv||1) : 0, U ? U.getY(k)*(uv||1) : 0); } return this; }
  /* caixa: x,z no centro, y na base; o desenho da textura acompanha o tamanho em metros */
  cx(x, y, z, w, h, d, cor, mat = 'liso', esc = .25, ry = 0) { const b = this._b(mat); _q.setFromEuler(_e.set(0, ry, 0)); _m.multiplyMatrices(this.pilha.at(-1), new T.Matrix4().compose(_v.set(x, y + h/2, z), _q, _s.set(1,1,1))); if (Pisos.on) Pisos.caixa(_m,w,h,d,mat); _n.getNormalMatrix(_m); _c.set(cor); const W=w/2,H=h/2,D=d/2;
    const F = [[[W,-H,D],[W,-H,-D],[W,H,-D],[W,H,D],[1,0,0],d,h],[[-W,-H,-D],[-W,-H,D],[-W,H,D],[-W,H,-D],[-1,0,0],d,h],[[-W,H,D],[W,H,D],[W,H,-D],[-W,H,-D],[0,1,0],w,d],[[-W,-H,D],[W,-H,D],[W,H,D],[-W,H,D],[0,0,1],w,h],[[W,-H,-D],[-W,-H,-D],[-W,H,-D],[W,H,-D],[0,0,-1],w,h]];
    const fach = mat.startsWith('fach');
    for (const f of F) { const nn = new T.Vector3(...f[4]).applyMatrix3(_n), a = f[5]*esc, e = f[6]*esc, topo = f[4][1] && fach, uv = topo ? [[0,0],[0,0],[0,0],[0,0]] : [[0,0],[a,0],[a,e],[0,e]]; for (const k of [0,1,2,0,2,3]) { _v.set(...f[k]).applyMatrix4(_m); b.p.push(_v.x,_v.y,_v.z); b.n.push(nn.x,nn.y,nn.z); b.c.push(_c.r,_c.g,_c.b); b.u.push(...uv[k]); } } return this; }
  f(tipo, x, y, z, w, h, d, cor, mat = 'liso', rx = 0, ry = 0, rz = 0) { const q = Math.max(w,d); if (tipo === 'esf') { const a = Math.max(q,h); if (a < .8) tipo = a < .24 ? 'esfM' : 'esfP'; } else if (tipo === 'mini' && mat === 'folha') { if (Math.max(q,h) < .22) tipo = 'esfM'; else { tipo = 'moita'; mat = 'ramo'; w *= 1.12; d *= 1.12; h *= 1.2; } } else if (tipo === 'cil' && q < .25) tipo = 'cilP'; return this._põe(GEO[tipo], mat, cor, new T.Matrix4().compose(V3(x,y,z), new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)), V3(w,h,d))); }
  /* objeto pronto da pasta obj */
  obj(n, x, y, z, ry = 0, e = 1, cor) { if (!this.tag && y > 0 && y < .05 && this.pilha.length === 1) y = Math.max(y, chao(x,z)); Obj.por(n, new T.Matrix4().multiplyMatrices(this.pilha.at(-1), new T.Matrix4().compose(V3(x,y,z), new T.Quaternion().setFromEuler(new T.Euler(0,ry,0)), V3(e,e,e))), this.tag, cor); return this; }
  cil(x, y, z, r, h, cor, mat) { if (Pisos.on && r > .9 && h < .6) Pisos.disco(this.pilha.at(-1),x,y,z,r,h); return this.f('cil', x, y+h/2, z, r*2, h, r*2, cor, mat); }
  fim(sombra = true, cel = 0) { const G = new T.Group(); for (const k in this.g) { const b = this.g[k]; delete this.g[k]; for (const q of cel && b.p.n > 9000 ? this._celas(b,cel) : [b]) { const g = new T.BufferGeometry(), n = q.p.n/3, no = new Int8Array(n*4), co = new Uint16Array(n*4); for (let i=0;i<n;i++) for (let k=0;k<3;k++) { no[i*4+k] = q.n.a[i*3+k]*127; co[i*4+k] = q.c.a[i*3+k]*65535; } for (let i=0;i<n;i++) co[i*4+3] = 65535;
      g.setAttribute('position', new T.BufferAttribute(q.p.a.slice(0,n*3),3)); g.setAttribute('normal', new T.BufferAttribute(no,4,true)); g.setAttribute('color', new T.BufferAttribute(co,4,true)); g.setAttribute('uv', new T.BufferAttribute(q.u.a.slice(0,n*2),2)); g.computeBoundingSphere(); if (!this.tag) for (const a in g.attributes) g.attributes[a].onUpload(solta);
      const m = new T.Mesh(g, MAT[k]); m.castShadow = sombra && k !== 'vidro' && k !== 'brilho'; m.receiveShadow = k !== 'brilho'; m.userData.meu = true; G.add(m); } } return G; }
  /* reparte uma malha grande em quadrados no chão: a placa de vídeo só desenha os que aparecem na tela */
  _celas(b, cel) { const L = {}; for (let t=0;t<b.p.n;t+=9) { const P = b.p.a, c = Math.floor((P[t]+P[t+3]+P[t+6])/3/cel)+'|'+Math.floor((P[t+2]+P[t+5]+P[t+8])/3/cel), q = L[c] ??= {p:new Lista(), n:new Lista(), c:new Lista(), u:new Lista()}; for (const k of ['p','n','c']) { const a = b[k].a; q[k].push(a[t],a[t+1],a[t+2],a[t+3],a[t+4],a[t+5],a[t+6],a[t+7],a[t+8]); } const u = t/3*2, a = b.u.a; q.u.push(a[u],a[u+1],a[u+2],a[u+3],a[u+4],a[u+5]); } return Object.values(L); }
}
const limpar = g => { g.traverse(o => { if (o.userData.meu) o.geometry.dispose(); if (o.userData.placa) { o.material.map.dispose(); o.material.dispose(); o.geometry.dispose(); } }); g.removeFromParent(); };
/* placa com texto */
function placa(txt, w, h, fundo = '#14202b', letra = '#ffffff', luz = true) { const pinta = (g, W, H) => { g.fillStyle = fundo; g.fillRect(0,0,W,H); let t = H*.62; g.font = `700 ${t}px Rubik, Arial`; const m = g.measureText(txt).width; if (m > W*.9) t *= W*.9/m; g.font = `700 ${t}px Rubik, Arial`; g.fillStyle = letra; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W/2, H/2+t*.04); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0,0,W,H*.5); g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = H*.05; g.strokeRect(0,0,W,H); }, c = tela(512, Math.round(512*h/w), pinta), tx = textura(c,false); if (!placa.fonte) document.fonts?.load('700 40px Rubik').then(() => { placa.fonte = 1; pinta(c.getContext('2d'), c.width, c.height); tx.needsUpdate = true; }).catch(() => {});
  const m = new T.Mesh(new T.PlaneGeometry(w,h), luz ? new T.MeshBasicMaterial({map:tx}) : new T.MeshStandardMaterial({map:tx})); m.userData.placa = true; return m; }

/* ---------- MÓVEIS E MÁQUINAS: cada estação usa um destes ---------- */
const MOVEL = {
  pc(m,c){ m.cx(0,0,0,2.6,.12,1.1,'#6b4d33','madeira'); m.cx(0,.82,0,2.6,.08,1.1,'#8a6544','madeira'); m.cx(-1.2,.1,0,.1,.75,1,'#2a2e33'); m.cx(1.2,.1,0,.1,.75,1,'#2a2e33'); m.obj('computer_monitor',-.5,.9,.15,Math.PI,1.5); m.obj('office_desk_chair',1.5,0,-.6,2.4); m.cx(.7,.9,.1,.5,.42,.5,'#22262b'); m.cx(0,.12,0,2.4,.6,.08,c); },
  arcade(m,c){ for(const x of[-.9,.9]){ m.cx(x,0,0,.95,1.1,.9,c,'pintura'); m.cx(x,1.1,.15,.95,.9,.6,'#15181c'); m.cx(x,1.2,-.16,.8,.6,.02,'#7ee0ff','brilho'); m.cx(x,2,.05,.95,.28,.75,c,'pintura'); m.cx(x,2.03,-.33,.85,.2,.02,'#ffe27a','brilho'); m.cx(x,1.05,-.45,.9,.08,.35,'#22262b'); m.f('esf',x-.2,1.2,-.45,.1,.1,.1,'#e33'); } },
  painel(m,c){ m.cx(0,.6,.3,3.2,1.9,.14,'#14181c'); m.cx(0,.68,.22,3.05,1.74,.02,'#123a55','brilho'); const r=semente(c); for(let i=0;i<9;i++) m.cx(-1.3+i*.32,.8,.2,.18,.3+r()*1.1,.02,i%3?'#38d6a0':'#ffb43a','brilho'); m.cx(-1.2,0,.3,.1,.6,.4,'#333'); m.cx(1.2,0,.3,.1,.6,.4,'#333'); },
  rack(m,c){ for(const x of[-1.05,-.35,.35,1.05])m.obj('data_center_server_rack',x,0,.1,Math.PI,1.05); m.cx(0,2.15,.1,3,.12,.9,c); },
  esteira(m,c){ for(const x of[-.9,.9]){ m.cx(x,.1,0,.85,.16,1.9,'#1b1f24'); m.cx(x,.26,0,.62,.02,1.7,'#3a4048'); m.cx(x-.4,.2,.8,.07,1.15,.07,'#aab2ba','metal'); m.cx(x+.4,.2,.8,.07,1.15,.07,'#aab2ba','metal'); m.cx(x,1.3,.8,.85,.32,.1,c); m.cx(x,1.36,.74,.5,.2,.02,'#7ee0ff','brilho'); } },
  capsula(m,c){ m.cil(0,0,.1,1.3,.25,'#2b3037','metal'); m.f('cil',0,1.35,.1,2.2,2.1,2.2,'#a7dcf0','vidro'); m.cil(0,2.35,.1,1.15,.25,c,'pintura'); m.f('anel',0,.35,.1,2.3,2.3,1.2,'#7ef5ff','brilho',Math.PI/2); m.cil(0,.25,.1,.7,.07,'#e9edf0','pintura'); m.f('anel',0,2.3,.1,2.2,2.2,1,'#7ef5ff','brilho',Math.PI/2); },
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
  banco(m,c){ /* deitado: cabeça em -z, quadril em +z, pés no chão dos dois lados. A almofada acaba no quadril para a perna não atravessar */ m.cx(0,.42,-.24,.34,.1,1.04,c); m.cx(0,.36,-.24,.26,.06,1,'#22262b'); m.cx(0,0,.08,.1,.36,.1,'#30363d'); m.cx(0,0,.08,.34,.05,.1,'#30363d'); m.cx(0,0,-.62,.1,.36,.1,'#30363d'); m.cx(0,0,-.62,1.3,.06,.1,'#30363d'); for(const x of[-.56,.56]){ m.cx(x,0,-.62,.08,1.06,.08,'#c9ced2','metal'); m.cx(x,1.0,-.56,.08,.05,.16,'#8b9298','metal'); } for(const x of[-.56,.56]){ m.f('cil',x*1.2,.34,-.62,.4,.06,.4,'#1b1f24','liso',0,0,Math.PI/2); m.f('cil',x*1.33,.34,-.62,.32,.06,.32,c,'liso',0,0,Math.PI/2); } },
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

const criarCarro = (f, cor, e = 1) => Obj.novo(f, cor, e);

/* ---------- árvores ---------- */
/* tipo 1: rua e praia (coqueiro misturado com árvore florida); tipo 0: parque (só árvore de copa) */
function arvore(m, x, z, s = 1, tipo = 1) { const r = semente(x * 31 + z), q = r(); if (tipo && q < .42) { m.obj(r() < .55 ? 'coconut_palm_tree' : 'date_palm_tree', x, 0, z, r()*6, s*(.85+r()*.3)); return; } plantar(m, ['oiti','manga','ipe','flamboia','oiti','roxo','manga'][r()*7|0], x, z, s*(.72+r()*.24)); }
const _pl = new T.Vector3(); function plantar(m, k, x, z, e = 1) { _pl.set(x,0,z).applyMatrix4(m.pilha.at(-1)); if (PARADAS.some(p => Math.hypot(p[1]-_pl.x, p[2]-_pl.z) < 2.9)) return; Arvores.por(k, _pl.x, _pl.y, _pl.z, e, m.tag); }

/* ---------- CIDADE ---------- */
const LOTES = []; [-90,-210].forEach(z0 => { for (let i=0;i<5;i++) LOTES.push({x:-112+i*56, z:z0-34, r:0}); for (let i=0;i<5;i++) LOTES.push({x:-112+i*56, z:z0+34, r:Math.PI}); });
const LOTE_W = 46, LOTE_D = 46;
const noLote = (i, x, z) => { const l = LOTES[i], s = l.r ? -1 : 1; return [l.x + s*x, l.z + s*z]; };
/* altura do chão em cada lugar: calçada, rua, piso da loja */
const COBERTOS = []; /* telhados baixos ao ar livre [x, z, meia largura, meia profundidade, altura do beiral, topo]: a câmera passa por baixo deles */ const CHAO = []; const chaoRet = (x,z,w,d,h) => CHAO.push([x-w/2,x+w/2,z-d/2,z+d/2,h]);
/* todo piso baixo desenhado na cidade (calçada, gramado, deque, degrau) entra aqui sozinho: o pé encosta no que se vê, sem afundar nem flutuar */
const Pisos = {on:false, lote:null, lotes:[], g:new Map(),
  por(x1, x2, z1, z2, h, r = 0, duro = 1) { const c = [x1,x2,z1,z2,h,r,duro]; if (this.lote) return this.lote.push(c); for (let i=Math.floor(x1/6);i<=Math.floor(x2/6);i++) for (let j=Math.floor(z1/6);j<=Math.floor(z2/6);j++) { const k = i*10007+j; let l = this.g.get(k); if (!l) this.g.set(k, l = []); l.push(c); } },
  caixa(M, w, h, d, mat) { const e = M.elements, y = e[13]+h/2; if (y < -.09 || y > .33 || e[13]-h/2 > .12 || Math.min(w,d) < .3 || w*d < .6 || e[5] < .99) return; const g = Math.abs(e[0]); if (g > .01 && g < .99) return; const a = (g > .5 ? w : d)/2, b = (g > .5 ? d : w)/2; this.por(e[12]-a,e[12]+a,e[14]-b,e[14]+b,y,0,mat === 'grama' ? 0 : 1); },
  /* piso duro por perto? aí não nasce capim */ duro(x, z, f = .3) { const l = this.g.get(Math.floor(x/6)*10007+Math.floor(z/6)); return !!l && l.some(c => c[6] && x > c[0]-f && x < c[1]+f && z > c[2]-f && z < c[3]+f); },
  disco(M, x, y, z, r, h) { const v = new T.Vector3(x,y+h,z).applyMatrix4(M); if (v.y > -.09 && v.y < .37) this.por(v.x-r,v.x+r,v.z-r,v.z+r,v.y,r); },
  em(x, z, h) { return this.maior(this.g.get(Math.floor(x/6)*10007+Math.floor(z/6)),x,z,h); },
  maior(l, x, z, h) { if (l) for (const c of l) if (c[4] > h && x >= c[0] && x <= c[1] && z >= c[2] && z <= c[3] && (!c[5] || (x-(c[0]+c[1])/2)**2+(z-(c[2]+c[3])/2)**2 < c[5]*c[5])) h = c[4]; return h; } };
function chao(x, z) { if (x > 1000) return Interior.a?.relevo?.(x,z) || 0; if (z > 100) { const i = NoMar.chao(x,z); if (i !== null) return i; } if (z > 106 && z < 190) return areia(z); let h = -.1; for (const c of CHAO) if (c[4] > h && x >= c[0] && x <= c[1] && z >= c[2] && z <= c[3]) h = c[4]; h = Pisos.em(x,z,h); if (x*x+(z-14)*(z-14) < 30 && h < .1) h = .1; for (let i = 0; i < LOTES.length; i++) { const l = LOTES[i], s = l.r ? -1 : 1, a = (x-l.x)*s, b = (z-l.z)*s; if (Math.abs(a) < 23 && Math.abs(b) < 23) { h = Pisos.maior(Pisos.lotes[i],x,z,Math.max(h,.04)); if (Lotes.v[i]?.e?.b[0] && Math.abs(a) < 21 && b > -19 && (b < 10 || Math.abs(a) < 4 && b < 20.5)) h = .1; break; } } return h; }
const PUBL = {}; /* prédios de serviço: posição da porta */
const ORDEM_PUBL = ['hotel','clinica','restaurante','mercado','roupas','academia','posto','concessionaria','prefeitura','corretora','estudio','usina'];
const PONTOS = {porto:[182,-52], casa:[-128,62], centro:[0,14], praia:[40,88]};
function ruas(m) {
  const via = (x, z, w, d) => { chaoRet(x,z,w,d,.02); m.cx(x, -.18, z, w, .2, d, '#74777d', 'asfalto', .09); };
  via(0,-90,336,14); via(0,0,336,14); via(0,70,336,14); via(0,-210,336,14); via(-161,-70,14,266); via(161,-70,14,266); via(0,35,12,56); via(182,-90,40,12);
  const fx = '#e9e4d2'; for (let x=-148;x<150;x+=8) for (const z of [-210,-90,0,70]) if (Math.abs(x) > 8 || z < -80) m.cx(x,.022,z,3.6,.012,.18,z?'#f0c542':fx); for (let z=-198;z<60;z+=8) for (const x of [-161,161]) if (Math.abs(z)>8 && Math.abs(z+90)>8) m.cx(x,.022,z,.18,.012,3.6,'#f0c542');
  for (const [x,z,v] of [[-151,0,1],[151,0,1],[-151,-90,1],[151,-90,1],[-151,-210,1],[151,-210,1],[0,-90,1],[0,-210,1],[9,0,1],[-9,0,1],[0,9,0],[0,61,0],[-151,70,1],[151,70,1]]) for (let k=-5;k<=5;k+=1.25) v ? m.cx(x,.026,z+k,2.6,.012,.6,'#f4f4f0') : m.cx(x+k,.026,z,.6,.012,2.6,'#f4f4f0');
  const cal = (x,z,w,d) => { chaoRet(x,z,w,d,.14); m.cx(x,-.1,z,w,.24,d,'#c9c6bf','piso',.5); };
  cal(0,-219,304,4); cal(0,-201,304,4); cal(-152,-150,4,98); cal(152,-150,4,98); cal(0,-99,304,4); cal(0,-81,304,4); cal(0,-9.8,304,5.6); cal(-79,9.8,146,5.6); cal(79,9.8,146,5.6); cal(-79,60.7,146,4.6); cal(79,60.7,146,4.6); cal(0,79.5,304,5); for (const s of [-1,1]) { cal(s*152,-45,4,68); cal(s*152,35,4,48); cal(s*8,35,4,46); cal(s*170,-70,4,264); }
}

/* ---------- CÉU, SOL E HORA DO DIA ---------- */
let pmrem, cenaCeu, _ultEnv = -1;
function criarCeu() {
  const mt = new T.ShaderMaterial({side:T.BackSide, depthWrite:false, fog:false, uniforms:{uS:{value:V3(0,1,0)},uT:{value:0},uTopo:{value:new T.Color()},uBase:{value:new T.Color()},uSol:{value:new T.Color()},uNoite:{value:0},uFog:{value:new T.Color()},uLiga:{value:1}},
    vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader:`varying vec3 d;uniform vec3 uS,uTopo,uBase,uSol;uniform float uT,uNoite,uLiga;uniform vec3 uFog;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(uBase,uTopo,pow(y,.55));float s=max(dot(v,uS),0.);c+=uSol*(pow(s,6.)*.18+pow(s,60.)*.35+smoothstep(.9994,.9998,s)*6.);
      if(v.y>.02){vec2 p=v.xz/(v.y+.12);float k=smoothstep(.5,.82,fb(p*1.1+uT*.006));vec3 nu=mix(uBase*1.05,vec3(1.),.55*(1.-uNoite))*(1.-uNoite*.75);nu+=uSol*pow(s,4.)*.22*(1.-uNoite);c=mix(c,nu,k*.8*smoothstep(.02,.2,v.y));vec2 q=v.xz/(v.y+.3)*90.,ce=floor(q);float e=h(ce);vec2 o=vec2(h(ce+3.1),h(ce+7.7))*.6+.2;float es=smoothstep(.16*fract(e*91.),0.,length(fract(q)-o))*step(.93,e);c+=uNoite*es*(.6+.4*sin(uT*2.+e*600.))*(1.-k)*mix(vec3(.75,.85,1.),vec3(1.,.9,.75),fract(e*57.))*1.5;}
      /* lua cheia com manchas e halo */ vec3 L=normalize(vec3(-.52,.42,-.74));float m=dot(v,L);if(uNoite>.05&&m>.9){vec3 X=normalize(cross(L,vec3(0,1,0)));vec2 u=vec2(dot(v,X),dot(v,cross(X,L)))*24.;float r=length(u);float di=smoothstep(1.,.93,r);vec3 lc=vec3(1.,.97,.88)*(.82+.3*fb(u*2.3+4.))*mix(.7,1.,smoothstep(1.,.2,r));c=mix(c,lc*1.5,di*uNoite);c+=uNoite*vec3(.45,.55,.8)*(pow(max(m,0.),260.)*.55+pow(max(m,0.),30.)*.1);}
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      /* rente ao chão o céu tem a cor exata da neblina: o fim do mapa não aparece */ gl_FragColor.rgb=mix(gl_FragColor.rgb,uFog,uLiga*(1.-smoothstep(.0,.16,v.y)));
      }`});
  ceu = new T.Mesh(new T.SphereGeometry(10,32,16), mt); ceu.frustumCulled = false; ceu.renderOrder = -1; ceu.onBeforeRender = () => mt.uniforms.uFog.value.copy(cena.fog.color).convertLinearToSRGB(); cena.add(ceu);
  sol = new T.DirectionalLight(0xffffff, 3); sol.castShadow = true; sol.shadow.mapSize.set(Q.leve ? 1024 : 2048, Q.leve ? 1024 : 2048); const c = sol.shadow.camera; c.left=c.bottom=-42; c.right=c.top=42; c.near=1; c.far=220; sol.shadow.bias=-.0004; sol.shadow.normalBias=.03; cena.add(sol, sol.target); farol = new T.SpotLight(0xffe9c0, 0, 46, .55, .6, 1.1); cena.add(farol, farol.target);
  ambiente = new T.HemisphereLight(0xcfe6ff, 0x8a7a5c, .7); cena.add(ambiente); cena.fog = new T.Fog(0xbfd6e4, 120, 420);
  pmrem = new T.PMREMGenerator(ren); cenaCeu = new T.Scene();
}
const DIA = 960; /* um dia do jogo = 16 minutos; 72% dele é dia claro */
const hora = () => { const t = (agoraMs()/1000 % DIA)/DIA; return t < .72 ? 6 + t/.72*12 : (18 + (t-.72)/.28*12) % 24; };
const eNoite = () => { const h = hora(); return h < 5.7 || h > 18.3; };
const PAL = [[0,'#070d2a','#1b2a55'],[5,'#0f1b45','#34406e'],[6.2,'#3a6cb8','#ffb488'],[8,'#1f78d6','#c4e4f7'],[12,'#1668cf','#b4dcf6'],[16,'#2072cc','#d3e6ee'],[17.6,'#4a5fb0','#ffa45e'],[18.6,'#2a2568','#e0685e'],[20,'#0b1236','#243163'],[24,'#070d2a','#0f1a33']];
const _a = new T.Color(), _b2 = new T.Color();
function atualizarCeu(alvo, t, hf) { const h = hf ?? hora(); let i = 0; while (h > PAL[i+1][0]) i++; const f = (h-PAL[i][0])/(PAL[i+1][0]-PAL[i][0]), u = ceu.material.uniforms;
  u.uTopo.value.copy(_a.set(PAL[i][1])).lerp(_b2.set(PAL[i+1][1]), f); u.uBase.value.copy(_a.set(PAL[i][2])).lerp(_b2.set(PAL[i+1][2]), f); u.uT.value = t;
  const a = (h-6)/12*Math.PI, dia = lim(Math.sin(a)*4+.35, 0, 1), d = V3(Math.cos(a)*.85, Math.max(Math.sin(a), .08), .42).normalize(); u.uS.value.copy(h>5.5&&h<18.5 ? d : V3(0,-1,0)); u.uNoite.value = 1-dia;
  const lua = V3(-.4,.8,.45).normalize(), dir = dia > .02 ? d : lua, quente = lim(Math.sin(a)*2.2,0,1); u.uSol.value.set('#ff9a50').lerp(_a.set('#fff3dc'), quente);
  sol.color.copy(u.uSol.value); if (dia <= .02) sol.color.set('#bcc8ea'); sol.intensity = dia > .02 ? 3.5*dia : 1.75; pocas.material.opacity = lim((.55-dia)*1.3,0,.62); pocas.visible = dia < .55; const gx = Math.round(alvo.x/2)*2, gz = Math.round(alvo.z/2)*2; sol.target.position.set(gx,0,gz); sol.position.set(gx+dir.x*90, dir.y*90, gz+dir.z*90);
  ambiente.intensity = mist(2.35,.72,dia); ambiente.color.set('#9ea6cc').lerp(_a.set('#d6e8fa'), dia); cena.fog.color.copy(u.uBase.value); const em = lim(1.25-dia*1.4,0,1.1); for (const k of ACENDEM) MAT[k].emissiveIntensity = em;
  cena.fog.near = Q.leve ? 70 : [120,120,95,60,45][Q.n]; cena.fog.far = Q.leve ? 260 : [420,420,340,230,180][Q.n]; if (Interior.a?.viagem && Jogo.ini) return Viagem.ceu(Interior.a, u, t);
  if (Interior.a && Jogo.ini && !Jogo.criando) { const s = Interior.a; sol.color.set(s.estilo?.luz || '#fff6e6'); sol.intensity = s.estilo?.sol || 1.7; sol.target.position.set(s.cx,0,s.cz); sol.position.set(s.cx+16, 60, s.cz+26); ambiente.intensity = s.estilo?.amb || 2.7; ambiente.color.set('#fffaf2'); pocas.visible = false; }
  const fase = Math.floor(h*1.5); if (fase !== _ultEnv) { _ultEnv = fase; const v = ceu.parent; cenaCeu.add(ceu); u.uLiga.value = 0; const rt = pmrem.fromScene(cenaCeu, 0, .1, 50); u.uLiga.value = 1; v.add(ceu); if (cena.environment) cena.environment.dispose?.(); cena.environment = rt.texture; for (const k in MAT) if ('envMapIntensity' in MAT[k]) MAT[k].envMapIntensity = .55; } }
function iniciar3D(canvas) {
  Desempenho.inicio();
  ren = new T.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'}); ren.shadowMap.enabled = true; canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); Reabre.ja('O vídeo do aparelho reiniciou'); }); /* a placa recusou o programa das pessoas? desenha do jeito simples */ ren.debug.onShaderError = (gl, p, vs, fs) => { const e = (gl.getShaderInfoLog(vs)||'')+(gl.getShaderInfoLog(fs)||'')+(gl.getProgramInfoLog(p)||''), gente = /tAnim/.test(gl.getShaderSource(vs)||''); console.error('Programa de vídeo:', e.slice(0,300)); if (gente) setTimeout(() => Gente3D.usaSimples(e.slice(0,120) || 'programa recusado'), 0); }; ren.shadowMap.type = T.PCFSoftShadowMap; ren.toneMapping = T.CustomToneMapping; ren.toneMappingExposure = .8; /* a curva de cor está em fx.js */
  cena = new T.Scene(); cam = new T.PerspectiveCamera(60, 1, .15, 900); criarMateriais(); geos(); prepararProdutos(); criarCeu(); Pisos.on = true; criarCidade(); Pisos.on = false; ajustarTela(); addEventListener('resize', ajustarTela); }
function ajustarTela() { if (document.activeElement?.tagName === 'INPUT' && matchMedia('(pointer:coarse)').matches) return; Tela.medir(); const w = Tela.w, h = Tela.h; ren.setPixelRatio(Math.min(devicePixelRatio || 1, Q.leve ? 1.5 : 1.75, [9,1.3,1.1,.85,.65][Q.n])); ren.setSize(w, h, false); cam.aspect = w/h; cam.fov = w < h ? 72 : h < 520 ? 52 : 56; cam.updateProjectionMatrix(); if (sol.castShadow !== Q.alto) { sol.castShadow = Q.alto; for (const k in MAT) MAT[k].needsUpdate = true; } }

/* TELA: o jogo é sempre deitado. Se o celular está em pé, giramos tudo 90 graus. */
const Tela = {w:1, h:1, gira:false, medir() { const W = innerWidth, H = innerHeight, toque = matchMedia('(pointer:coarse)').matches; this.gira = toque && H > W; this.w = this.gira ? H : W; this.h = this.gira ? W : H; const a = $('app'), s = a.style; s.width = this.w+'px'; s.height = this.h+'px'; s.transform = this.gira ? `rotate(90deg) translateY(-${W}px)` : ''; s.setProperty('--vh', this.h/100+'px'); s.setProperty('--vw', this.w/100+'px'); a.classList.toggle('baixo', this.h < 540); a.classList.toggle('largo', this.w > 900 && this.h >= 540); },
  ponto(e) { return this.gira ? {x:e.clientY, y:innerWidth-e.clientX} : {x:e.clientX, y:e.clientY}; } };
/* paredes giradas: cada objeto pronto (banco, carro parado, árvore...) ganha a sua sozinho */
const colisorGirado = (x, z, w, d, r, h, g) => COLS.push({x, z, a:w/2, b:d/2, s:Math.sin(r), k:Math.cos(r), h, g, gira:1, x1:x-Math.hypot(w,d)/2, x2:x+Math.hypot(w,d)/2, z1:z-Math.hypot(w,d)/2, z2:z+Math.hypot(w,d)/2});
function sairDoGirado(p, c, r) { const dx = p.x-c.x, dz = p.z-c.z, u = dx*c.k-dz*c.s, v = dx*c.s+dz*c.k, A = c.a+r, B = c.b+r; if (Math.abs(u) >= A || Math.abs(v) >= B) return; let nu = u, nv = v; if (A-Math.abs(u) < B-Math.abs(v)) nu = Math.sign(u||1)*A; else nv = Math.sign(v||1)*B; p.x = c.x+nu*c.k+nv*c.s; p.z = c.z-nu*c.s+nv*c.k; p.bateu = true; }
/* empurra um círculo para fora das paredes */
/* altura da tampa do objeto baixo (até 75 cm) que está debaixo dos pés */
function apoio(x, z, alt) { if (alt < .02) return 0; Mapa.monta(); let h = 0; for (const c of Mapa.perto(x,z)) { if (c.h > .75 || c.h < .1 || c.h <= h || alt < c.h-.3 || x < c.x1 || x > c.x2 || z < c.z1 || z > c.z2) continue; if (c.gira) { const dx = x-c.x, dz = z-c.z; if (Math.abs(dx*c.k-dz*c.s) > c.a || Math.abs(dx*c.s+dz*c.k) > c.b) continue; } h = c.h; } return h; }
function colidir(p, r, y = 0) { Mapa.monta(); if (r > .6) return colideCom(COLS, p, r, y); colideCom(Mapa.perto(p.x,p.z), p, r, y); colideCom(Mapa.grandes, p, r, y); }
function colideCom(L, p, r, y) { for (const c of L) { if (y > c.h-(c.h > .75 ? .04 : .3) || p.x < c.x1-r || p.x > c.x2+r || p.z < c.z1-r || p.z > c.z2+r) continue; if (c.gira) { sairDoGirado(p, c, r); continue; } const x = lim(p.x, c.x1, c.x2), z = lim(p.z, c.z1, c.z2), dx = p.x-x, dz = p.z-z, d2 = dx*dx+dz*dz; if (d2 >= r*r) continue;
    if (d2 > 1e-6) { const d = Math.sqrt(d2); p.x = x+dx/d*r; p.z = z+dz/d*r; } else { const e = [p.x-c.x1, c.x2-p.x, p.z-c.z1, c.z2-p.z], i = e.indexOf(Math.min(...e)); if (i===0) p.x=c.x1-r; else if (i===1) p.x=c.x2+r; else if (i===2) p.z=c.z1-r; else p.z=c.z2+r; } p.bateu = true; } }
