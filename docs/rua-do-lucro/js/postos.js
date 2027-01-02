/* POSTOS.JS — o lugar exato de cada ação. Quem toca piano senta no banco do piano, quem faz supino deita no banco de supino,
   quem toma banho fica debaixo do chuveiro. Cada móvel ou aparelho avisa aqui onde o corpo fica quando é desenhado.
   Aparelho novo: uma linha em POSTO_MOVEL (feito em código, frente para -z) ou em POSTO_OBJ (modelo pronto, frente para +z):
   {uso, a:[gestos que valem ali], p:[[x, z, giro, altura], ...]}. Giro 0 = olhando para +z do móvel. */
const POSTO_MOVEL = {
  chuveiro:{uso:'banho', a:['banho'], p:[[0,.02,PIF,.08]]}, piscina:{uso:'banho', a:['banho','pulo'], p:[[0,0,PIF,0]]}, fogao:{uso:'fogao', a:['trab','mexe'], p:[[-.66,-.82,0],[.1,-.82,0]]}, estante:{uso:'estante', a:['zap'], p:[[-.4,-.72,PIF],[.45,-.72,PIF]]},
  halteres:{uso:'peso', a:['halter'], p:[[0,-1.45,PIF],[-1,-1.45,PIF],[1,-1.45,PIF]]}, banco:{uso:'banco', a:['supino'], p:[[0,.2,PIF,0]]}, esteira:{uso:'esteira', a:['corre','anda'], p:[[-.9,-.05,0,.28],[.9,-.05,0,.28]]}, arcade:{uso:'fliperama', a:['trab','joga'], p:[[-.9,-.82,0],[.9,-.82,0]]},
  ringue:{uso:'ringue', a:['soco'], p:[[0,-.75,0,.41],[-.9,.4,1.57,.41]]}, capsula:{uso:'capsula', a:[''], p:[[0,-.1,PIF,.32]]}, maca:{uso:'maca', a:['dorme'], p:[]}
};
const POSTO_OBJ = {
  grand_piano:{uso:'piano', a:['piano'], p:[[0,1.36,PIF,.5]]}, freestanding_bathtub:{uso:'banho', a:['banho'], g:'vaso', p:[[-.38,0,1.57,.13]]}, pedestal_sink:{uso:'pia', a:['pia'], p:[[0,.5,PIF]]}, washing_machine:{uso:'lavar', a:['trab'], p:[[0,.68,PIF]]},
  brass_refracting_telescope:{uso:'telescopio', a:[''], p:[[0,.85,PIF]]}, wooden_easel:{uso:'pintura', a:['pinta'], p:[[.1,.72,PIF]]}, stone_fireplace:{uso:'lareira', a:[''], p:[[0,1.25,PIF],[.7,1.25,PIF]]}
};
const Postos = { l:[],
  por(M, d, tag) { if (!d || /deco|prato/.test(tag||'')) return; const e = M.elements, g = Math.atan2(e[8], e[0]), v = new T.Vector3(); for (const [x,z,r,y] of d.p) { v.set(x,0,z).applyMatrix4(M); this.l.push({x:v.x, z:v.z, r:g+r, y:y||0, g:d.g, uso:d.uso, a:d.a, tag}); } },
  tirar(tag) { this.l = this.l.filter(p => p.tag !== tag); },
  livre: a => !Object.values(Rede.pessoas).some(q => Math.hypot(q.x-a.x, q.z-a.z) < .45) && !(Interior.a?.gente || []).some(q => Math.hypot(q.x-a.x, q.z-a.z) < .45),
  /* o toque no botão guarda o ponto; a ação que vier dele acontece ali */
  marca(u) { Jogo.ponto = {x:u.x, z:u.z, k:u.k, px:Jogo.p.x, pz:Jogo.p.z}; },
  ponto() { const a = Jogo.ponto, p = Jogo.p; if (a && Math.hypot(p.x-a.px, p.z-a.pz) > 1) Jogo.ponto = null; return Jogo.ponto; },
  /* gestos em que a pessoa fica de pé olhando para o que está usando */
  PE:new Set(['','trab','zap','pia','fala','bebe','come','cata','pinta','rega','varre','martela','mexe','pega','entrega','toca','caixa']),
  /* devolve {x,z,r,y} para o gesto, ou nada quando a pessoa pode ficar onde está */
  para(anim) { const g = String(anim||'').split(':')[0], a = this.ponto(), p = Jogo.p, o = a || p; let m = null, d = a ? 3.4 : 2.4; for (const q of this.l) { if (!q.a.includes(g) || a?.k && a.k !== q.uso || g === '' && a?.k !== q.uso) continue; if (!a?.k && ['trab','zap'].includes(g) && !a) continue; const k = Math.hypot(q.x-o.x, q.z-o.z)+(this.livre(q) ? 0 : 3); if (k < d) { d = k; m = q; } } if (m) return {x:m.x, z:m.z, r:m.r, y:m.y, g:m.g}; if (!a || !this.PE.has(g)) return; return this.frente(a); },
  /* sem aparelho cadastrado: fica no ponto da ação, fora dos móveis, virado para o móvel mais perto */
  frente(a) { const p = Jogo.p, q = {x:a.x, z:a.z}; colidir(q, .36, 0); if (Math.hypot(q.x-a.x, q.z-a.z) > .7 || Math.hypot(q.x-p.x, q.z-p.z) > 2.6) { q.x = p.x; q.z = p.z; } let m = null, d = 2.2; for (const c of COLS) { if (Interior.a && (c.x2-c.x1 > Interior.a.w || c.z2-c.z1 > Interior.a.d)) continue; const x = lim(q.x,c.x1,c.x2), z = lim(q.z,c.z1,c.z2), k = Math.hypot(x-q.x, z-q.z); if (k < d && k > .01) { d = k; m = [x,z]; } } if (!m) { if (Math.hypot(a.x-q.x, a.z-q.z) < .4) return {x:q.x, z:q.z, r:p.r}; m = [a.x,a.z]; } return {x:q.x, z:q.z, r:Math.atan2(m[0]-q.x, m[1]-q.z)}; },
  /* água e espuma da banheira */
  espuma(m, x, y, z, ry, e) { m.em(x,y,z,ry); m.f('cil',0,.44*e,0,1.36*e,.02,.56*e,'#a9dcea','espelho'); const r = semente('espuma'); for (let i=0;i<26;i++) { const a = r()*6.3, d = Math.sqrt(r()), s = .1+r()*.12; m.f('esfM',Math.cos(a)*d*.58*e,.47*e,Math.sin(a)*d*.2*e,s,s*.7,s,'#ffffff','tinta'); } m.sai(); },
  /* banquinho do piano, desenhado junto com ele */
  banquinho(m, x, y, z, ry, e) { m.em(x,y,z,ry); m.cx(0,.4,1.33*e,.74,.09,.36,'#7d1f2b','tinta'); m.cx(0,.34,1.33*e,.78,.07,.4,'#1b1512','madeira'); for (const a of [-.33,.33]) for (const b of [-.14,.14]) m.cx(a,0,1.33*e+b,.05,.35,.05,'#1b1512','madeira'); m.sai(); }
};
function ligarPostos() { for (const k in POSTO_MOVEL) { const f = MOVEL[k]; if (f) MOVEL[k] = (m, c, q) => { f(m, c, q); Postos.por(m.pilha.at(-1), POSTO_MOVEL[k], m.tag); }; } const o = Obj.por, t = Obj.tirar; Obj.por = function (n, M, tag = '', cor) { if (POSTO_OBJ[n]) Postos.por(M, POSTO_OBJ[n], tag); return o.call(this, n, M, tag, cor); }; Obj.tirar = function (tag) { Postos.tirar(tag); return t.call(this, tag); }; const b = Malha.prototype.obj; Malha.prototype.obj = function (n, x, y, z, ry = 0, e = 1, cor) { const r = b.call(this, n, x, y, z, ry, e, cor); if (n === 'grand_piano') Postos.banquinho(this, x, y, z, ry, e); if (n === 'freestanding_bathtub') Postos.espuma(this, x, y, z, ry, e); return r; }; }
