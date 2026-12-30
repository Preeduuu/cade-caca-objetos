// Vida do mapa: gente andando, trânsito com semáforo e, no modo Caos, os próprios objetos fugindo.
import * as T from './three.module.min.js';

const RUAS = [-12, -2, 8], QUADROS = ['0', 'w', '2', '3', 'i', 's', 'y']; // 4 poses de caminhada, parado, sentado e comemorando
const mat = new T.Matrix4(), giro = new T.Quaternion(), eixoY = new T.Vector3(0, 1, 0), eixoX = new T.Vector3(1, 0, 0), tombo = new T.Quaternion(), pos = new T.Vector3(), esc = new T.Vector3();

// Ritmo do mapa por dificuldade: 0 tudo parado, 1 gente passeia, 2 agitado e vizinhos fogem, 3 Caos: todos fogem do dedo.
const PASSO = [0, .85, 1.35, 2.3];
export class Vida {
  constructor(motor) { this.m = motor; this.raiz = new T.Group(); motor.cena.add(this.raiz); this.gente = []; this.carros = []; this.bichos = []; this.t = 0; this.ouve = null; }
  faz(som, x, z) { this.ouve?.(som, x, z); } // avisa o jogo que algo fez barulho aqui

  altura(x, z) { const p = this.p, i = Math.round((x + p.L) / p.pa), j = Math.round((z + p.L) / p.pa); return i < 0 || j < 0 || i >= p.G || j >= p.G ? -1e9 : p.alt[j * p.G + i]; }
  da(x, z, y) { const u = this.p.def.util; return Math.abs(x) < u && Math.abs(z) < u && Math.abs(this.altura(x, z) - y) < .05 && !this.p.def.nao?.(x, z); }

  // Dá para pisar aqui? Capim e coisa baixinha passam. Quem nada (nada = true) também entra na água.
  passa(x, z, y, sobe, nada = false) {
    const D = this.p.def, u = D.util; if (Math.abs(x) > u || Math.abs(z) > u) return false; const h = this.altura(x, z), w = D.agua?.(x, z) || 0;
    if (w === 3) return false; if (w === 1) return nada && h < D.nivel + .07; if (w === 2 && nada) return true;
    return h - y > -.06 && h - y < sobe && !D.nao?.(x, z);
  }
  livre(a, q, raio, sobe) { const s = Math.sin(q) * raio, c = Math.cos(q) * raio; return this.passa(a.x + s, a.z + c, a.y, sobe, a.nada) && this.passa(a.x + s * 2, a.z + c * 2, a.y, sobe, a.nada); }
  // Procura um chão livre por perto para pular por cima do obstáculo.
  salto(a) { for (let t = 0; t < 40; t++) { const q = Math.random() * 6.28, r = .7 + Math.random() * 2.1, x = a.x + Math.sin(q) * r, z = a.z + Math.cos(q) * r; let ok = !this.p.def.agua?.(x, z); for (let k = 0; k < 6 && ok; k++) ok = this.da(x + Math.cos(k * 1.047) * .2 * a.e, z + Math.sin(k * 1.047) * .2 * a.e, a.y); if (ok) { a.arco = { x0: a.x, z0: a.z, x1: x, z1: z, k: 0, alto: .55 + r * .25 }; this.faz('pulo', a.x, a.z); a.d = q; a.falhas = 0; a.sentado = a.desiste = 0; return true; } } return false; }
  desiste(a) { a.panico = 0; a.falhas = (a.falhas || 0) + 1; a.trava = 0; if (!a.bicho && a.falhas > 1 && Math.random() < .6 && this.salto(a)) return; a.sentado = 4 + Math.random() * 6; a.desiste = a.sentado; if (!a.bicho) this.faz('desiste', a.x, a.z); a.d0 = Math.PI / 4 + (Math.random() - .5); } // senta virado para o jogador

  monta(extra, ritmo) {
    const caos = ritmo === 3; this.ritmo = ritmo; this.pintado = false;
    for (const o of [...this.raiz.children]) { this.raiz.remove(o); if (o.isInstancedMesh) o.dispose(); }
    this.p = this.m.pronto; this.caos = caos; this.gente = []; this.carros = []; this.bichos = []; const E = this.p.def.gente || 1, povo = this.p.def.povo || Array.from({ length: 12 }, (_, i) => 'g' + i), u = this.p.def.util, R = Math.random;
    const nasce = (x, z, y, e, nome, d, preso) => { const g = /^(g\d+|et\d|zu\d|ca\d)(.)$/.exec(nome), q = R();
      // Cada um tem seu jeito: folgado fica sentado, sossegado passeia e conversa, bagunceiro corre, pula e persegue os outros.
      const jeito = preso ? (g?.[2] === 's' ? 'senta' : 'danca') : g?.[2] === 's' ? 'senta' : !g ? (q < .5 ? 'bagunca' : 'anda') : g[2] === 'y' && q < .4 ? 'danca' : q < (caos ? .55 : .26) ? 'bagunca' : 'anda'; this.gente.push({ x, z, y, e, d: d ?? R() * 6.28, d0: d ?? 0, v: (.3 + R() * .22) * e * (g ? 1 : 1.25), tipo: g ? g[1] : nome, bicho: !g, jeito, preso, panico: 0, sentado: jeito === 'senta' ? 1e9 : 0, alvo: null, conversa: 0, f: R() * 4, para: 0, trava: 0, falhas: 0, desiste: 0, nada: !!g && !preso && R() < .6, rel: R() * 2, px: x, pz: z, lado: R() < .5 ? 1 : -1 }); };
    for (const s of this.p.seres) { const h = this.altura(s.x, s.z); nasce(s.x, s.z, Math.abs(h - s.y) < .12 ? h : s.y, s.e, s.nome, s.d, s.preso); }
    for (let t = 0, n = 0; t < 4000 && n < extra; t++) { // visitantes a mais, em lugar livre
      const x = (R() * 2 - 1) * u, z = (R() * 2 - 1) * u, y = this.altura(x, z); if (y < this.p.def.minY || y > .5) continue; let ok = true;
      for (let a = 0; a < 8 && ok; a++) ok = this.da(x + Math.cos(a * .785) * .24 * E, z + Math.sin(a * .785) * .24 * E, y);
      if (ok) { nasce(x, z, y, E, povo[n % povo.length] + 'w'); n++; }
    }
    if (!this.gPau) { this.gPau = new T.BoxGeometry(.022, .42, .022).translate(.13, .21, 0); this.gPano = new T.BoxGeometry(.24, .15, .014).translate(.26, .34, 0); this.gOnda = new T.RingGeometry(.8, 1, 26).rotateX(-Math.PI / 2); this.mPau = new T.MeshLambertMaterial({ color: '#8d5a3a' }); this.mPano = new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#777777' }); this.mOnda = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .55, depthWrite: false }); }
    const N = this.gente.length + 1; this.pau = this.inst(this.gPau, this.mPau, N); this.pano = this.inst(this.gPano, this.mPano, N); this.onda = this.inst(this.gOnda, this.mOnda, N); this.onda.renderOrder = 3;
    const conta = {}, solo = {}; for (const a of this.gente) { conta[a.tipo] = (conta[a.tipo] || 0) + 1; solo[a.tipo] = a.bicho; } this.im = {};
    for (const [t, n] of Object.entries(conta)) this.im[t] = solo[t] ? [this.inst(this.m.geometria(t), this.m.mat, n)] : QUADROS.map(q => this.inst(this.m.geometria(t + q), this.m.mat, n));
    if (this.p.carros) for (const c of this.p.carros) { const m = this.m.malha(c.nome); m.castShadow = false; this.raiz.add(m); this.carros.push({ ...c, m, v: 2, top: [0, 1.7, 2.4, 4.4][ritmo] + R() * .4 }); }
    if (ritmo === 0) { this.gente = this.gente.filter(a => a.preso || !this.tapa(a)); this.carros = this.carros.filter(c => { const x = c.eixo === 'x' ? c.s : c.fixo, z = c.eixo === 'x' ? c.fixo : c.s; if (!this.tapa({ x, z, y: .1, e: 2 })) return true; this.raiz.remove(c.m); return false; }); } // parado não pode tapar objeto
    this.chao = this.inst(this.disco ||= new T.CircleGeometry(1, 14).rotateX(-Math.PI / 2), this.matS ||= new T.MeshBasicMaterial({ color: 0x14202c, transparent: true, opacity: .26, depthWrite: false }), this.gente.length + 60 + this.carros.length); this.chao.renderOrder = 1;
  }
  inst(g, m, n) { const o = new T.InstancedMesh(g, m, n); o.frustumCulled = false; o.instanceMatrix.setUsage(T.DynamicDrawUsage); o.count = 0; o.receiveShadow = m === this.m.mat; this.raiz.add(o); return o; }

  // Acharam um objeto aqui: quem está por perto sai correndo e os objetos vizinhos trocam de esconderijo.
  espanta(x, z, itens, o = {}) {
    if (!this.ritmo) return []; this.corram(x, z, o.gente ?? [0, 2.6, 4, 6][this.ritmo]);
    const perto = itens.filter(i => !i.achado && i.y < .6 && !this.bichos.some(b => b.i === i)).map(i => [Math.hypot(i.x - x, i.z - z), i]).filter(p => p[0] < (o.raio ?? 8)).sort((a, b) => a[0] - b[0]).slice(0, o.max ?? 5), foram = [];
    for (const [, i] of perto) { const p = this.destino(i, x, z); if (p) { this.manda(i, ...p); foram.push([i, ...p]); } }
    this.assusta(x, z, o.raio ?? 5); return foram;
  }
  corram(x, z, alcance) { let n = 0; // as pessoas dentro do alcance saem correndo para longe do ponto
    for (const a of this.gente) { const q = Math.hypot(a.x - x, a.z - z); if (a.preso || q > alcance) continue; n++; a.foge = [x, z]; a.desvio = (Math.random() - .5) * .9; a.panico = 1.6 + Math.random() * 1.6; a.para = a.conversa = a.pula = 0; if (a.sentado > 0) a.sentado = 0; }
    if (n > 1) this.faz('grito', x, z);
  }
  // Procura um esconderijo novo por perto: caminho livre, chão plano e objeto bem visível lá.
  destino(i, fx, fz) {
    const foge = Math.atan2(i.x - fx, i.z - fz);
    for (let t = 0; t < 70; t++) {
      const a = foge + (Math.random() - .5) * (1 + t * .09), q = (t < 40 ? 1.3 : .8) + Math.random() * (t < 40 ? 2.8 : 1.4), x = i.x + Math.sin(a) * q, z = i.z + Math.cos(a) * q, y = i.y - .005, r = Math.max(.14, i.raio * .7); let ok = true;
      for (let k = 1; k <= 12 && ok; k++) ok = this.da(i.x + (x - i.x) * k / 12, i.z + (z - i.z) * k / 12, y);
      for (let k = 0; k < 6 && ok; k++) ok = this.da(x + Math.cos(k * 1.047) * r, z + Math.sin(k * 1.047) * r, y);
      if (ok && !this.m.itens.some(o => o !== i && !o.achado && Math.hypot(o.x - x, o.z - z) < .7) && this.m.visivel('i_' + i.id, x, i.y, z, a) > .8) return [+x.toFixed(2), +z.toFixed(2)];
    }
    return null;
  }
  manda(i, x, z) { this.bichos = this.bichos.filter(b => b.i !== i); const b = this.bicho(i); b.de = [i.x, i.z]; b.para = [x, z]; b.k = 0; b.d = Math.atan2(x - i.x, z - i.z); b.dur = .35 + Math.hypot(x - i.x, z - i.z) / 2.1; this.bichos.push(b); if (i.m.castShadow) { i.m.castShadow = false; this.m.sombra = true; } }
  // Esta pessoa está parada na frente de algum objeto ainda não achado?
  tapa(a) { const u = (a.x - a.z) * .7071, v = -(a.x + a.z) * .4255 + a.y * .7986, d = a.x + a.z; return this.m.itens.some(i => !i.achado && i.x + i.z < d + .05 && Math.abs((i.x - i.z) * .7071 - u) < .2 * a.e + i.raio && (q => q > v - .2 && q < v + .5 * a.e + .1)(i.c[1] * .7986 - (i.x + i.z) * .4255)); }
  bicho(i) { return { i, x: i.x, z: i.z, y: i.y - .005, d: Math.random() * 6.28, v: .65 + Math.random() * .45, f: Math.random() * 6, lado: Math.random() < .5 ? 1 : -1, susto: 0, r: Math.max(.16, i.raio * .75) }; }
  solta(itens) { this.bichos = itens.map(i => this.bicho(i)); for (const b of this.bichos) b.i.m.castShadow = false; this.m.sombra = true; }
  assusta(x, z, alcance = 1.8) { for (const b of this.bichos) { const a = Math.hypot(b.x - x, b.z - z); if (a < alcance) { b.susto = 1.5 + Math.random() * .6; b.foge = [x, z]; b.desvio = (Math.random() - .5) * .7; b.d = Math.atan2(b.x - x, b.z - z); } } }

  pousa(b) { const i = b.i; i.x = b.para[0]; i.z = b.para[1]; i.c[0] = i.x; i.c[2] = i.z; i.rot = b.d; i.m.position.set(i.x, i.y, i.z); i.m.rotation.set(0, b.d, 0); i.m.castShadow = true; this.m.sombra = true; return true; }
  anda(a, dt, raio, v, sobe = .2) { // segue em frente; se há obstáculo, escolhe a direção livre mais próxima. Sem saída, devolve false
    const foge = a.foge && (a.panico > 0 || a.susto > 0), f = foge ? Math.atan2(a.x - a.foge[0], a.z - a.foge[1]) + a.desvio : a.d;
    for (const g of [0, .4, -.4, .9, -.9, 1.5, -1.5, 2.2, -2.2, 3.1]) { const q = f + g * a.lado; if (!this.livre(a, q, raio, sobe)) continue; a.x += Math.sin(q) * v * dt; a.z += Math.cos(q) * v * dt; a.d = q + (foge ? 0 : Math.sin(this.t * .7 + a.f * 9) * dt * .5); if (Math.random() < dt * .3) a.lado = -a.lado; return true; }
    return false;
  }
  poe(o, x, y, z, d, s, sy = s, deita = 0) { giro.setFromAxisAngle(eixoY, d); if (deita) giro.multiply(tombo.setFromAxisAngle(eixoX, deita)); mat.compose(pos.set(x, y, z), giro, esc.set(s, sy, s)); o.setMatrixAt(o.count++, mat); }

  // Dois se encontram: correndo, um tomba e o outro passa; andando, um para e dá a vez.
  esbarros() {
    const G = this.gente, ok = a => !a.preso && !a.arco && !(a.caido > 0) && !(a.sentado > 0) && this.t > (a.imune || 0), D = this.p.def;
    for (let i = 0; i < G.length; i++) { const a = G[i]; if (!ok(a)) continue;
      for (let j = i + 1; j < G.length; j++) { const b = G[j], dx = b.x - a.x, dz = b.z - a.z, r = .15 * (a.e + b.e); if (dx > r || dx < -r || dz > r || dz < -r || dx * dx + dz * dz > r * r || !ok(b) || Math.abs(a.y - b.y) > .1 || a.conversa > 0 && b.conversa > 0) continue; if (D.agua?.(a.x, a.z) === 1) continue;
        const corre = a.panico > 0 || b.panico > 0 || (this.ritmo > 1 && (a.jeito === 'bagunca' || b.jeito === 'bagunca')), cai = Math.random() < .5 ? a : b, vai = cai === a ? b : a;
        if (corre && Math.random() < .4) { cai.caido = cai.duraQueda = 1 + Math.random() * .7; cai.d = Math.atan2(cai.x - vai.x, cai.z - vai.z) + Math.PI; cai.dv = cai.d; cai.panico = cai.conversa = cai.para = cai.pula = 0; } // cai de costas, para longe da pancada
        else if (!corre) { cai.para = .9 + Math.random() * .5; cai.conversa = 0; }
        if (corre && cai.caido > 0) this.faz('queda', cai.x, cai.z); cai.imune = this.t + 3.2; vai.imune = this.t + 1.2; break; } }
  }
  passo(dt) {
    if (!this.chao || (this.ritmo === 0 && this.pintado)) return; this.pintado = true; this.t += dt; const parado = this.ritmo === 0, ritmo = PASSO[this.ritmo]; const todos = [...Object.values(this.im).flat(), this.pau, this.pano, this.onda]; for (const o of todos) o.count = 0; this.chao.count = 0;
    if (!parado && (this.vez = (this.vez || 0) + 1) % 3 === 0) this.esbarros();
    for (const a of this.gente) {
      let deita = 0; const T_ = this.t * (this.caos ? 1.7 : 1) + a.f * 5; let q = 4, y = a.y, d = a.d, sy = a.e; const bicho = a.bicho;
      const D = this.p.def, molhado = D.agua?.(a.x, a.z) === 1; if (molhado !== !!a.dentro) { a.dentro = molhado; if (molhado && this.t > .5) this.faz('splash', a.x, a.z); } if (!parado && D.piso && a.y < .2) a.y += (D.piso(a.x, a.z) - a.y) * Math.min(1, dt * 8);
      const passeia = (vel, r = .16) => { if (molhado) vel *= .55; if (this.anda(a, dt, r * a.e, vel)) { a.trava = 0; a.f = (a.f + dt * Math.min(vel / a.e, 2.2) * 9) % 4; q = Math.floor(a.f); if (q % 2 === 0) y += .02 * a.e; if (bicho) y += Math.abs(Math.sin(this.t * 9 * vel / a.e + a.d0)) * .04 * a.e; } else a.trava += dt; };
      if (parado) { q = bicho ? 0 : a.jeito === 'senta' ? 5 : a.jeito === 'danca' ? 6 : 4; }
      else if (a.arco) { const o = a.arco; o.k = Math.min(1, o.k + dt / .75); a.x = o.x0 + (o.x1 - o.x0) * o.k; a.z = o.z0 + (o.z1 - o.z0) * o.k; y += Math.sin(o.k * Math.PI) * o.alto; q = 6; if (o.k >= 1) { a.arco = null; a.px = a.x; a.pz = a.z; a.rel = 2; } }
      else if (a.caido > 0) { a.caido -= dt; const f = a.duraQueda - a.caido; deita = -1.5 * Math.min(1, f / .22) * Math.min(1, a.caido / .3); y += .05 * a.e * Math.min(1, f / .2) + (f < .3 ? Math.sin(f / .3 * Math.PI) * .12 * a.e : 0); a.rel = 2.4; }
      else if (a.panico > 0) { a.panico -= dt; passeia(a.v * 3.4 * Math.max(1, ritmo * .8) + .5 * a.e); y += Math.abs(Math.sin(this.t * 13 + a.d0)) * .05 * a.e; if (a.trava > .35) this.desiste(a); else if (a.panico <= 0 && !molhado && a.jeito === 'senta') { a.sentado = 1e9; a.d0 = a.d; } }
      else if (a.sentado > 0) { a.sentado -= dt; if (a.desiste > 0) a.desiste -= dt; q = bicho ? 0 : 5; d = a.d0 + Math.sin(T_ * .9) * .4; sy *= 1 + Math.sin(T_ * 3.1) * .035; y += a.preso ? Math.sin(T_ * 2.2) * .06 + .03 : Math.abs(Math.sin(T_ * 1.55)) * .012 * a.e; }
      else if (a.jeito === 'danca') { q = Math.sin(T_ * 5) > 0 ? 6 : 4; d = a.d0 + Math.sin(T_ * 1.3) * .6; y += Math.abs(Math.sin(T_ * 5)) * .05 * a.e; }
      else if (a.conversa > 0) { a.conversa -= dt; d = a.d + Math.sin(T_ * 2) * .12; q = Math.sin(T_ * 1.1) > .35 ? 6 : 4; sy *= 1 + Math.sin(T_ * 4) * .03; }
      else if (a.para > 0) { a.para -= dt; d += Math.sin(T_ * 1.7) * .5; sy *= 1 + Math.sin(T_ * 4) * .035; } // para e olha em volta
      else if (a.jeito === 'bagunca' && this.ritmo > 1) { // escolhe alguém, persegue, alcança e dá pulos de provocação
        if (!a.alvo || (a.troca -= dt) < 0) { const v = this.gente.filter(o => o !== a && !o.preso && Math.abs(o.y - a.y) < .05 && Math.hypot(o.x - a.x, o.z - a.z) < 5); a.alvo = v[(Math.random() * v.length) | 0] || null; a.troca = 3 + Math.random() * 4; }
        if (a.pula > 0) { a.pula -= dt; q = 6; d = a.d + a.pula * 7; y += Math.abs(Math.sin(a.pula * 9)) * .16 * a.e; }
        else { if (a.alvo && a.trava < .05) { let g = Math.atan2(a.alvo.x - a.x, a.alvo.z - a.z) - a.d; g = Math.atan2(Math.sin(g), Math.cos(g)); a.d += Math.max(-4 * dt, Math.min(4 * dt, g)); if (Math.hypot(a.alvo.x - a.x, a.alvo.z - a.z) < .45 * a.e + .1) { a.pula = 1 + Math.random(); if (a.alvo.jeito !== 'senta' && Math.random() < .5) { a.alvo.panico = .9; a.alvo.foge = [a.x, a.z]; a.alvo.desvio = 0; a.alvo.conversa = a.alvo.para = 0; } a.alvo = null; } } passeia(a.v * ritmo * 1.6); }
      }
      else {
        passeia(a.v * ritmo); if (!this.caos && Math.random() < dt * .16) {
          const o = bicho ? null : this.gente.find(o => o !== a && o.jeito === 'anda' && !o.bicho && !(o.panico > 0) && !(o.sentado > 0) && !(o.conversa > 0) && Math.hypot(o.x - a.x, o.z - a.z) < 1.1 * a.e);
          if (o) { a.d = Math.atan2(o.x - a.x, o.z - a.z); o.d = a.d + Math.PI; a.conversa = o.conversa = 3 + Math.random() * 4; } else if (!molhado && Math.random() < .3) { a.sentado = 5 + Math.random() * 8; a.d0 = a.d; } else if (Math.random() < .5) a.para = 1 + Math.random() * 1.6;
        }
      }
      if (!parado && (a.conf = (a.conf ?? Math.random()) - dt) < 0) { a.conf = .8; if (!a.preso && !(a.panico > 0) && (a.sentado > 0 || a.conversa > 0 || a.para > 0 || a.jeito === 'danca') && this.tapa(a) && !this.salto(a)) { a.sentado = a.conversa = a.para = a.desiste = 0; if (a.jeito === 'danca') a.jeito = 'anda'; a.panico = .7 + Math.random() * .6; a.foge = null; a.d = Math.random() * 6.28; } } // ninguém fica parado tapando objeto
      // Está tentando andar e não sai do lugar? Desiste, senta e levanta a bandeira branca (ou pula o obstáculo).
      if (!parado && !a.preso && !a.arco && !(a.caido > 0) && !(a.sentado > 0) && !(a.conversa > 0) && !(a.para > 0) && !(a.pula > 0) && a.jeito !== 'danca') { if (a.trava > .5) this.desiste(a); else if ((a.rel -= dt) < 0) { a.rel = 2.4; if (Math.hypot(a.x - a.px, a.z - a.pz) < .32 * a.e) this.desiste(a); else a.falhas = 0; a.px = a.x; a.pz = a.z; } } else { a.rel = 2.4; a.px = a.x; a.pz = a.z; a.trava = 0; }
      if (d === a.d) { let g = a.d - (a.dv ?? a.d); g = Math.atan2(Math.sin(g), Math.cos(g)); a.dv = (a.dv ?? a.d) + g * Math.min(1, dt * 11); d = a.dv; } else a.dv = d; // vira suave, sem dar tranco
      if (molhado && !a.arco) { y = D.nivel - .27 * a.e + Math.sin(this.t * 4 + a.d0 * 3 + a.x) * .025; const k = (this.t * .9 + a.v * 9) % 1; this.poe(this.onda, a.x, D.nivel + .012, a.z, 0, (.12 + k * .2) * a.e, 1); }
      if (a.desiste > 0 && !bicho) { const g = d + Math.sin(this.t * 5 + a.v * 20) * .3; this.poe(this.pau, a.x, y, a.z, g, a.e); this.poe(this.pano, a.x, y, a.z, g, a.e); }
      const l = this.im[a.tipo]; this.poe(l[bicho ? 0 : q], a.x, y, a.z, d, a.e, sy, deita); if (!molhado) this.poe(this.chao, a.x, a.y + .012, a.z, 0, .15 * a.e, 1);
    }
    // Trânsito: cada sentido tem sua vez no semáforo e ninguém bate em quem está na frente.
    const ciclo = this.caos ? 9 : 18, k = this.t % ciclo / ciclo, verde = k < .36 ? 'z' : k >= .5 && k < .86 ? 'x' : '';
    for (const c of this.carros) {
      let livre = 99; for (const o of this.carros) if (o !== c && o.pista === c.pista) { let g = (o.s - c.s) * c.sent; if (g <= 0) g += 31; livre = Math.min(livre, g - 1.55); }
      if (verde !== c.eixo) for (const j of RUAS) { const g = (j - c.sent * 3.7 - c.s) * c.sent; if (g > -.12) livre = Math.min(livre, g); }
      // Mesmo no verde, espera quem ainda está atravessando o cruzamento.
      for (const j of RUAS) { const g = (j - c.sent * 2.6 - c.s) * c.sent; if (g > -.15 && g < 3 && this.carros.some(o => o.eixo !== c.eixo && Math.abs(o.s - RUAS.find(v => Math.abs(v - c.fixo) < 1)) < 2.55 && Math.abs(o.fixo - j) < 1.2)) livre = Math.min(livre, Math.max(0, g)); }
      if (parado) { livre = 0; c.v = 0; } if (!parado && livre < .3 && Math.random() < dt * .05) this.faz('buzina', c.eixo === 'x' ? c.s : c.fixo, c.eixo === 'x' ? c.fixo : c.s); const quer = Math.min(c.top, Math.max(0, livre * 2.2)); c.v += Math.max(-9 * dt, Math.min(3 * dt, quer - c.v)); c.s += c.sent * Math.min(c.v * dt, Math.max(0, livre)); if (Math.abs(c.s) > 15.5) c.s -= c.sent * 31;
      const x = c.eixo === 'x' ? c.s : c.fixo, z = c.eixo === 'x' ? c.fixo : c.s, e = Math.max(.001, Math.min(1, (15.1 - Math.abs(c.s)) * 2)); c.m.visible = Math.abs(c.s) < 15.1; c.m.position.set(x, .1, z); c.m.rotation.y = c.r; c.m.scale.setScalar(e);
      if (c.m.visible) { mat.compose(pos.set(x, .113, z), giro.setFromAxisAngle(eixoY, c.r), esc.set(.3 * e, 1, .58 * e)); this.chao.setMatrixAt(this.chao.count++, mat); }
    }
    this.bichos = this.bichos.filter(b => !b.i.achado && !(b.para && b.k >= 1 && this.pousa(b)));
    for (const b of this.bichos) { b.susto -= dt; const corre = b.susto > 0 || !!b.para, v = b.v * (corre ? 3.4 : 1); if (b.para) { b.k = Math.min(1, b.k + dt / b.dur); b.x = b.de[0] + (b.para[0] - b.de[0]) * b.k; b.z = b.de[1] + (b.para[1] - b.de[1]) * b.k; }
      else { // solto no Caos: se passar para trás de algo, volta ao último ponto em que dava para ver
        if ((b.olha = (b.olha || 0) - dt) <= 0) { b.olha = .22; if (this.m.visivel('i_' + b.i.id, b.x, b.y, b.z, b.d) > .7) { b.bom = [b.x, b.z]; b.volta = 0; } else if (b.bom) { b.volta = .7; } }
        if (b.volta > 0) { b.volta -= dt; const g = Math.hypot(b.bom[0] - b.x, b.bom[1] - b.z); if (g > .03) { const q = Math.min(g, v * 1.6 * dt); b.d = Math.atan2(b.bom[0] - b.x, b.bom[1] - b.z); b.x += Math.sin(b.d) * q; b.z += Math.cos(b.d) * q; } else { b.volta = 0; b.d += 2 + Math.random() * 2; } }
        else this.anda(b, dt, b.r, v, .12);
      } b.f += dt * (corre ? 17 : 8); const pulo = Math.abs(Math.sin(b.f)) * (corre ? .2 : .09), m = b.i.m; m.position.set(b.x, b.y + .005 + pulo, b.z); m.rotation.y = b.d; m.rotation.z = Math.sin(b.f) * .13; b.i.x = b.x; b.i.z = b.z; b.i.c[0] = b.x; b.i.c[2] = b.z; this.poe(this.chao, b.x, b.y + .014, b.z, 0, b.r * (.95 - pulo * 1.5), 1); }
    for (const o of todos) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; } this.chao.instanceMatrix.needsUpdate = true;
  }
}
export function transito(r) { // 3 carros por faixa, 12 faixas
  const nomes = ['carroA', 'carroB', 'carroC', 'taxi', 'carroP', 'vanA', 'pickup', 'entrega', 'corrida', 'lixeiro', 'ambulancia', 'carroA'], l = []; let n = 0, pista = 0;
  for (const eixo of ['z', 'x']) for (const v of RUAS) for (const sent of [1, -1]) { for (let i = 0; i < 3; i++) l.push({ nome: nomes[n++ * 5 % 12], eixo, sent, pista, s: -8 + i * 10 + r() * 1.6, fixo: v + (eixo === 'z' ? -.4 : .4) * sent, r: eixo === 'z' ? (sent > 0 ? 0 : Math.PI) : sent * Math.PI / 2 }); pista++; }
  return l;
}
export const naRua = (x, z) => RUAS.some(v => Math.abs(x - v) < 1.1 || Math.abs(z - v) < 1.1);
