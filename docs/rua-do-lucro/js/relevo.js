/* RELEVO.JS — chão de verdade nas viagens: morros, dunas, crateras, lagos e montanhas no horizonte.
   Uma malha só, com textura fotografada (Poly Haven e ambientCG, CC0) pintada pelas cores de cada lugar.
   solo = {mat, tons:[baixo, alto, pedra], amp, esc, borda, alt, neve, crateras:[[x,z,raio]], morros:[[x,z,raio,altura]], picos:[[x,z,raio,altura,forma]], lagos:[[x,z,rx,rz]], planos:[[x,z,raio]]} */
const _h2 = (x, z) => { const s = Math.sin(x*127.1+z*311.7)*43758.5453; return s-Math.floor(s); };
const ruido2 = (x, z) => { const i = Math.floor(x), k = Math.floor(z), a = x-i, b = z-k, u = a*a*(3-2*a), v = b*b*(3-2*b); return (_h2(i,k)*(1-u)+_h2(i+1,k)*u)*(1-v)+(_h2(i,k+1)*(1-u)+_h2(i+1,k+1)*u)*v; };
const suave = (a, b, x) => { const t = lim((x-a)/(b-a),0,1); return t*t*(3-2*t); };
const Relevo = { mats:{},
  /* altura do chão no ponto x,z (0,0 = meio do mapa) */
  conta(o, w, d, x, z) {
    let h = (ruido2(x/o.esc+7,z/o.esc+3)-.45)*o.amp*1.5+(ruido2(x/o.esc*2.7,z/o.esc*2.7)-.5)*o.amp*.5;
    for (const [x0,x1,z0,z1] of o.chatos||[]) { const e = Math.max(x0-x,x-x1,z0-z,z-z1); h *= suave(0,8,e); }
    for (const [a,b,r,q] of o.morros||[]) { const k = Math.hypot(x-a,z-b)/r; if (k < 1) h += q*(1-k*k)**2; }
    for (const [a,b,r] of o.planos) h *= suave(r*.75, r*.75+7, Math.hypot(x-a,z-b));
    for (const [a,b,r] of o.crateras||[]) { const k = Math.hypot(x-a,z-b)/r; if (k < 1.8) h += (k < 1 ? (k*k-1)*r*.2 : 0)+Math.exp(-(((k-1.02)/.2)**2))*r*.085; }
    for (const [a,b,rx,rz] of o.lagos||[]) { const k = Math.hypot((x-a)/rx,(z-b)/rz); h = h*suave(1,1.5,k)-.75*(1-suave(.62,1.05,k)); }
    const e = Math.max(Math.abs(x)-w/2+3, Math.abs(z)-d/2+3); if (e > 0) { const t = suave(0,o.borda === 'dunas' ? 46 : 64,e), n = ruido2(x/34+20,z/34+9), c = 1-Math.abs(2*ruido2(x/41+5,z/41)-1), f = ruido2(x/11,z/11); h += t*o.alt*(o.borda === 'picos' ? .18+c*.75+f*.22 : o.borda === 'dunas' ? .2+c*.8 : .35+n*.65); }
    for (const [a,b,r,q,f] of o.picos||[]) { const k = Math.hypot(x-a,z-b)/r; if (k < 1) h += q*(f === 'mesa' ? suave(1,.72,k)*(.9+.1*ruido2(x/6,z/6)) : f === 'agulha' ? (1-suave(.35,1,k))*(.82+.18*ruido2(x/4,z/4)) : (1-k)**1.55*(.94+.12*ruido2(x/7,z/7))); }
    return h; },
  eixo(t) { const l = [], m = t/2+4, p = Q.n > 1 || Q.leve ? 2.6 : 1.7; for (let v=-m;v<=m+.01;v+=p) l.push(v); let a = l.at(-1), q = p; while (a < 240) { q *= 1.28; a += q; l.push(a); l.unshift(-a); } return l; },
  monta(s, o) { o.planos = o.planos||[]; const X = this.eixo(s.w), Z = this.eixo(s.d), nx = X.length, nz = Z.length, P = new Float32Array(nx*nz*3), C = new Float32Array(nx*nz*3), U = new Float32Array(nx*nz*2), I = [], H = s.alt = new Float32Array(nx*nz);
    for (let j=0;j<nz;j++) for (let i=0;i<nx;i++) { const k = j*nx+i, h = H[k] = this.conta(o,s.w,s.d,X[i],Z[j]); P.set([X[i],h,Z[j]],k*3); U.set([X[i]/3.4,Z[j]/3.4],k*2); if (i < nx-1 && j < nz-1) I.push(k,k+nx,k+1,k+1,k+nx,k+nx+1); }
    const g = new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(P,3)); g.setAttribute('uv',new T.BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal, T3 = o.tons.map(c => new T.Color(c)), br = new T.Color('#f4f8fc'), c = new T.Color(), c2 = new T.Color();
    for (let k=0;k<nx*nz;k++) { const x = P[k*3], y = P[k*3+1], z = P[k*3+2], n = N.getY(k); c.copy(T3[0]).lerp(T3[1], lim(ruido2(x/13+4,z/13)*.75+y*.05,0,1)); c.lerp(T3[2], suave(.9,.62,n)); if (o.musgo) c.lerp(c2.set(o.musgo), suave(.42,.62,ruido2(x/8+30,z/8+y/9))*suave(1,6,y)*.8); if (o.neve !== undefined) c.lerp(br, suave(o.neve-3,o.neve+4,y+ruido2(x/9,z/9)*7-3.5)*suave(.42,.7,n)); for (const [a,b,r] of o.crateras||[]) { const q = Math.hypot(x-a,z-b)/r; if (q < 1.25) c.multiplyScalar(q < .85 ? .8 : 1.07); } for (const [a,b,rx,rz] of o.lagos||[]) if (Math.hypot((x-a)/rx,(z-b)/rz) < 1.1) c.multiplyScalar(.72); C.set([c.r,c.g,c.b],k*3); }
    g.setAttribute('color',new T.BufferAttribute(C,3)); const m = new T.Mesh(g,this.mat(o.mat)); m.position.set(s.cx,0,s.cz); m.receiveShadow = true; m.userData.meu = true; s.extras.push(m);
    for (const [a,b,rx,rz] of o.lagos||[]) { if (!o.brilha) { s.extras.push(Agua.lago(s,o,[a,b,rx,rz])); continue; } const q = new T.Mesh(new T.CircleGeometry(1,40), this.agua(o.corAgua||'#2c7f92', o.brilha)); q.rotation.x = -Math.PI/2; q.scale.set(rx*1.12,rz*1.12,1); q.position.set(s.cx+a,-.22,s.cz+b); s.extras.push(q); q.geometry.userData.meu = q.userData.meu = true; }
    s.relevo = (x,z) => this.le(s,X,Z,x-s.cx,z-s.cz); },
  /* lê a altura na própria malha, para o pé encostar no que se vê */
  le(s, X, Z, x, z) { const nx = X.length, nz = Z.length, a = (L,v) => { let i = Math.floor((v-L[0])/1.7); if (i < 0 || i > L.length-2 || v < L[i] || v > L[i+1]) { i = 0; while (i < L.length-2 && L[i+1] < v) i++; } return i; }; x = lim(x,X[0],X[nx-1]); z = lim(z,Z[0],Z[nz-1]); const i = a(X,x), j = a(Z,z), u = (x-X[i])/(X[i+1]-X[i]), v = (z-Z[j])/(Z[j+1]-Z[j]), k = j*nx+i, H = s.alt; return u+v < 1 ? H[k]+(H[k+1]-H[k])*u+(H[k+nx]-H[k])*v : H[k+nx+1]+(H[k+nx]-H[k+nx+1])*(1-u)+(H[k+1]-H[k+nx+1])*(1-v); },
  tx(n, cor) { const t = new T.TextureLoader().load(`tex/${n}.webp`); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (cor) t.colorSpace = T.SRGBColorSpace; return t; },
  mat(n) { return this.mats[n] ??= (() => { const pre = n === 'grama' ? '' : 'ch_', m = new T.MeshStandardMaterial({vertexColors:true, roughness:n === 'neve' ? .72 : .96, map:this.tx(pre+n+'_d',1), normalMap:this.tx(pre+n+'_n'), normalScale:new T.Vector2(.9,.9)}), pedra = {value:this.tx('ch_rocha_d',1)};
    /* duas escalas da mesma foto escondem a repetição; no barranco entra a textura de rocha */
    m.onBeforeCompile = q => { q.uniforms.tPedra = pedra; q.vertexShader = q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vChP;varying float vChN;').replace('#include <begin_vertex>','#include <begin_vertex>\nvChP=position;vChN=normal.y;');
      q.fragmentShader = q.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tPedra;varying vec3 vChP;varying float vChN;').replace('#include <map_fragment>',`vec3 ch=texture2D(map,vMapUv).rgb*.55+texture2D(map,vMapUv*.17+.3).rgb*.45;float ba=1.-smoothstep(.66,.88,vChN);if(ba>0.)ch=mix(ch,(texture2D(tPedra,vChP.xy*.09).rgb+texture2D(tPedra,vChP.zy*.09).rgb)*.62,ba);diffuseColor.rgb*=ch*${n === 'grama' ? '1.5' : '1.45'};`); }; return m; })(); },
  agua(c, brilha) { return this.mats['a'+c] ??= new T.MeshStandardMaterial({color:c, roughness:.08, metalness:.35, transparent:true, opacity:.86, emissive:brilha ? c : '#000000', emissiveIntensity:brilha > 1 ? 1.1 : brilha ? .32 : 0}); }
};
